/*
 * A light that exists only in memory. It speaks the same messages as a real light, so the fleet
 * code runs through the same path in a test, in Storybook and in the browser preview.
 */
import {
  commandPayloadSchema,
  outboundSchema,
  scheduleEntrySchema,
  stateChangeSchema,
  type Animation,
  type CommandPayload,
  type Manifest,
  type Outbound,
  type ScheduleEntry,
  type Transition,
} from '@illumigoon/schemas';
import { animationWithValues } from '../light-writes';

export type FakeLightSeed = {
  readonly id: string;
  readonly address: string;
  readonly name: string;
  readonly roomId: string;
  /** A patch light plays patch documents. The other kind plays the looks built into its firmware. */
  readonly kind: 'patch' | 'manifest';
  readonly isOn?: boolean;
  readonly brightness?: number;
  readonly animation?: Animation;
  readonly firmwareVersion?: string;
  readonly otaTag?: string;
  readonly isMaster?: boolean;
  readonly manifests?: readonly Manifest[];
  readonly schedule?: readonly ScheduleEntry[];
  readonly lockedBy?: string;
  readonly lockUntil?: number;
};

const SEED_DEFAULTS = {
  isOn: true,
  brightness: 0.8,
  firmwareVersion: '1.2.478',
  otaTag: 'stable',
  isMaster: false,
  manifests: [],
  schedule: [],
  lockedBy: '',
  lockUntil: 0,
} satisfies Partial<FakeLightSeed>;

/** The fields of a command. Empty when a field has a type that no command of the app has. */
function payloadOf(message: Outbound): CommandPayload {
  const payload = commandPayloadSchema.safeParse(message.payload);
  return payload.success ? payload.data : {};
}

const isReadType = (type: string) => type.endsWith('_req') || type.endsWith('_get') || type === 'light_get_manifests';

const FAKE_TRANSITIONS: readonly Transition[] = [
  { id: 'crossfade', name: 'Crossfade' },
  { id: 'dip_to_black', name: 'Dip to black' },
  { id: 'dissolve', name: 'Dissolve' },
  { id: 'wipe', name: 'Wipe', supportsDirection: true },
];

/** A light plays a look only when it has the memory for it. Every look of the app is far below this. */
const LOOK_BYTES = 12_000;
const UPDATE_SERVER = 'https://updates.example';

type Send = (text: string) => void;

function hashOf(value: unknown) {
  let hash = 0;
  for (const character of JSON.stringify(value ?? null)) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) % 1_000_000_007;
  return hash;
}

type Handler = (message: Outbound, reply: Send) => void;

export class FakeLight {
  readonly id: string;
  readonly address: string;
  readonly kind: 'patch' | 'manifest';
  name: string;
  roomId: string;
  isOn: boolean;
  brightness: number;
  animation: Animation;
  firmwareVersion: string;
  otaTag: string;
  otaAuto = true;
  roomSlot = 0;
  roomCount = 1;
  isMaster: boolean;
  lockedBy: string;
  lockUntil: number;
  lockKey = '';
  nightlyLock: { start: number; end: number; owner: string } | null = null;
  transition = { id: 'crossfade', ms: 300 };
  schedule: ScheduleEntry[];
  /** False for a light that lost power: it opens no socket and sends nothing. */
  isPowered = true;
  /** How long a write takes to land, as on a busy mesh. The heartbeats go on with the old state. */
  writeDelayMs = 0;
  /** A light that loses each write, as when a message is lost on the mesh. Reads still work. */
  dropsWrites = false;
  /** Every message the light got, for a test to read. */
  readonly received: Outbound[] = [];
  /** The new lights this light hears, which it announces on its own socket. */
  readonly hears = new Set<string>();
  readonly flashing = new Set<string>();
  private readonly manifests: readonly Manifest[];
  private readonly sockets = new Set<Send>();
  private readonly soundListeners = new Set<Send>();
  private heartbeatTimer: ReturnType<typeof setInterval> | undefined;
  private soundTimer: ReturnType<typeof setInterval> | undefined;

  constructor(
    seed: FakeLightSeed,
    private readonly world: { readonly provision: (mac: string, name: string, roomId: string) => void },
  ) {
    this.id = seed.id;
    this.address = seed.address;
    this.kind = seed.kind;
    this.name = seed.name;
    this.roomId = seed.roomId;
    const full = { ...SEED_DEFAULTS, ...seed };
    this.isOn = full.isOn;
    this.brightness = full.brightness;
    this.animation = seed.animation ?? { type: seed.kind === 'patch' ? 'patch' : 'static', params: {} };
    this.firmwareVersion = full.firmwareVersion;
    this.otaTag = full.otaTag;
    this.isMaster = full.isMaster;
    this.manifests = full.manifests;
    this.schedule = [...full.schedule];
    this.lockedBy = full.lockedBy;
    this.lockUntil = full.lockUntil;
  }

  /** Opens one socket to this light. Returns the function that takes a message from the app. */
  attach(send: Send, heartbeatMs: number): Send {
    this.sockets.add(send);
    this.heartbeatTimer ??= setInterval(() => {
      this.beat();
    }, heartbeatMs);
    return (text) => {
      this.receive(text, send);
    };
  }

  detach(send: Send) {
    this.sockets.delete(send);
    this.soundListeners.delete(send);
    if (this.sockets.size > 0) return;
    clearInterval(this.heartbeatTimer);
    clearInterval(this.soundTimer);
    this.heartbeatTimer = undefined;
    this.soundTimer = undefined;
  }

  /** Sends a heartbeat now, to every socket. */
  beat() {
    if (!this.isPowered) return;
    this.emit('heartbeat_ws', this.heartbeat());
    for (const mac of this.hears) this.emitFrom(mac, 'unprovisioned_heartbeat', {});
  }

  private heartbeat() {
    const isPatch = this.kind === 'patch';
    return {
      device_name: this.name,
      room_id: this.roomId,
      room_slot: this.roomSlot,
      room_count: this.roomCount,
      is_on: this.isOn,
      brightness: this.brightness,
      is_master: this.isMaster,
      firmware_version: this.firmwareVersion,
      ota_tag: this.otaTag,
      ota_auto: this.otaAuto,
      utc: Date.now(),
      lock_nonce: `nonce-${this.id}`,
      ...(this.lockedBy ? { locked_by: this.lockedBy, lock_until: this.lockUntil } : {}),
      ...(this.nightlyLock ? { lock_sched: { ...this.nightlyLock, enabled: true } } : {}),
      ...(isPatch
        ? { vh: hashOf(this.animation.params['surface']), pv: hashOf(this.animation) }
        : { state_hash: hashOf([this.animation, this.isOn]), light_sched_hash: hashOf(this.schedule) }),
    };
  }

  private emit(type: string, payload: unknown, only?: Send) {
    this.emitFrom(this.id, type, payload, only);
  }

  private emitFrom(source: string, type: string, payload: unknown, only?: Send) {
    const text = JSON.stringify({ type, version: 1, payloadVersion: 1, source, target: '', payload });
    for (const send of only ? [only] : this.sockets) send(text);
  }

  private receive(text: string, reply: Send) {
    if (!this.isPowered) return;
    const frame = outboundSchema.safeParse(JSON.parse(text));
    if (!frame.success) return;
    const message = frame.data;
    this.received.push(message);
    if (message.target !== '' && message.target !== this.id) {
      this.relay(message);
      return;
    }
    const handler = this.handlers[message.type];
    if (!handler) return;
    const isRead = isReadType(message.type);
    // A light drops every write of an app that does not hold its lock.
    const isOpen = isRead || message.type === 'device_lock' || !this.isLockedFor(message.source);
    if (isOpen) this.handle(handler, message, reply);
  }

  /** A read gets its answer at once. A write lands after the delay of the light. */
  private handle(handler: Handler, message: Outbound, reply: Send) {
    const land = () => {
      handler(message, reply);
      if (!isReadType(message.type)) this.beat();
    };
    if (this.dropsWrites && !isReadType(message.type)) return;
    if (isReadType(message.type) || this.writeDelayMs === 0) land();
    else setTimeout(land, this.writeDelayMs);
  }

  private isLockedFor(source: string) {
    return this.lockedBy !== '' && this.lockedBy !== source && this.lockUntil > Date.now();
  }

  /** A message for a new light goes through this light, as over the mesh of the house. */
  private relay(message: Outbound) {
    const payload = payloadOf(message);
    if (message.type !== 'light_identify') return;
    if (payload.enable === false) this.flashing.delete(message.target);
    else this.flashing.add(message.target);
  }

  private setState(message: Outbound, reply: Send) {
    const change = stateChangeSchema.safeParse(message.payload);
    if (!change.success) return;
    const { animation, brightness, is_on: isOn } = change.data;
    if (animation) {
      const isKnown =
        this.kind === 'patch' ? animation.type === 'patch' : this.manifests.some(({ id }) => id === animation.type);
      if (!isKnown) return;
      const { values, ...look } = animation;
      const size = JSON.stringify(look.params).length;
      if (size > LOOK_BYTES) {
        this.emit('light_refused', { reason: 'memory', need: size, free_heap: LOOK_BYTES }, reply);
        return;
      }
      this.animation = values ? animationWithValues(look, values) : look;
    }
    if (brightness !== undefined) this.brightness = brightness;
    if (isOn !== undefined) this.isOn = isOn;
  }

  private lock(message: Outbound) {
    const { until = 0, key = '', auth } = payloadOf(message);
    const isHeldByOther = this.lockedBy !== '' && this.lockedBy !== message.source && this.lockUntil > Date.now();
    // Another app takes the lock only with the proof that it knows the password of the house.
    if (isHeldByOther && (auth === undefined || key !== this.lockKey)) return;
    if (until === 0) {
      this.lockedBy = '';
      this.lockUntil = 0;
      return;
    }
    this.lockedBy = message.source;
    this.lockUntil = until;
    this.lockKey = key;
  }

  private setConfig(payload: CommandPayload) {
    if (payload.room_id !== undefined) this.roomId = payload.room_id;
    if (payload.ota_auto !== undefined) this.otaAuto = payload.ota_auto;
    if (payload.room_slot !== undefined) this.roomSlot = payload.room_slot;
    if (payload.room_count !== undefined) this.roomCount = payload.room_count;
  }

  private streamSound(payload: CommandPayload, reply: Send) {
    if (payload.enable === false) {
      this.soundListeners.delete(reply);
      return;
    }
    this.soundListeners.add(reply);
    let sequence = 0;
    this.soundTimer ??= setInterval(() => {
      sequence += 5;
      const samples = [0, 1, 2, 3, 4].map((step) => Math.round(20_000 + 15_000 * Math.sin((sequence + step) / 4)));
      for (const send of this.soundListeners) this.emit('audio_level', { seq: sequence, rate: 50, samples }, send);
    }, 100);
  }

  private readonly handlers: Readonly<Record<string, Handler>> = {
    device_info_req: (_message, reply) => {
      const patchFacts = { catalog_hash: 77, defaultTransition: this.transition.id, defaultTransitionMs: this.transition.ms };
      const info = { device_id: this.id, firmware_version: this.firmwareVersion, ...(this.kind === 'patch' ? patchFacts : {}) };
      this.emit('device_info_res', info, reply);
    },
    light_state_req: (_message, reply) => {
      this.emit('light_state_res', { is_on: this.isOn, brightness: this.brightness, animation: this.animation }, reply);
    },
    device_config_get: (message, reply) => {
      const { key } = payloadOf(message);
      if (key === 'ota_url') this.emit('device_config_res', { key, value: UPDATE_SERVER }, reply);
    },
    light_get_manifests: (_message, reply) => {
      if (this.kind !== 'manifest') return;
      const answer = {
        manifests: this.manifests,
        transitions: FAKE_TRANSITIONS,
        defaultTransition: this.transition.id,
        defaultTransitionMs: this.transition.ms,
      };
      this.emit('light_manifests_res', answer, reply);
    },
    light_transitions_req: (_message, reply) => {
      if (this.kind === 'patch') this.emit('light_transitions_res', { transitions: FAKE_TRANSITIONS }, reply);
    },
    light_schedule_get: (_message, reply) => {
      if (this.kind === 'manifest') this.emit('light_schedule_res', { entries: this.schedule }, reply);
    },
    light_set_state: (message, reply) => {
      this.setState(message, reply);
    },
    light_apply_params: (message) => {
      const { params = {} } = payloadOf(message);
      this.animation = animationWithValues(this.animation, params);
    },
    light_set_transition: (message) => {
      const { id = 'crossfade', ms = 300 } = payloadOf(message);
      this.transition = { id, ms };
    },
    light_identify: (message) => {
      const { enable = true } = payloadOf(message);
      if (enable) this.flashing.add(this.id);
      else this.flashing.delete(this.id);
    },
    device_rename: (message) => {
      this.name = payloadOf(message).name ?? this.name;
    },
    device_config: (message) => {
      this.setConfig(payloadOf(message));
    },
    ota_check: () => {
      this.firmwareVersion = '9.9.9';
    },
    device_reboot: () => {
      this.beat();
    },
    light_schedule_set: (message) => {
      const entry = scheduleEntrySchema.safeParse(message.payload);
      if (!entry.success || this.kind !== 'manifest') return;
      this.schedule = [...this.schedule.filter(({ id }) => id !== entry.data.id), { ...entry.data, owner: message.source }];
    },
    light_schedule_delete: (message) => {
      const { id } = payloadOf(message);
      this.schedule = this.schedule.filter((entry) => entry.id !== id);
    },
    device_lock: (message) => {
      this.lock(message);
    },
    device_lock_schedule: (message) => {
      const { enabled, start = 0, end = 0 } = payloadOf(message);
      this.nightlyLock = enabled ? { start, end, owner: message.source } : null;
    },
    audio_stream_req: (message, reply) => {
      this.streamSound(payloadOf(message), reply);
    },
    provision_req: (message) => {
      const { unprovisioned_mac: mac, device_name: name, room_id: roomId } = payloadOf(message);
      if (mac === undefined || !this.hears.has(mac)) return;
      this.hears.delete(mac);
      this.world.provision(mac, name ?? 'Light', roomId ?? this.roomId);
    },
    time_set: () => undefined,
  };
}
