/* What the API remembers of one light, and how that becomes the `Light` the app shows. */
import {
  deviceInfoSchema,
  heartbeatSchema,
  lightStateSchema,
  manifestsResponseSchema,
  scheduleResponseSchema,
  surfaceSchema,
  transitionsResponseSchema,
  type Animation,
  type DeviceInfo,
  type Heartbeat,
  type Light,
  type Manifest,
  type ScheduleEntry,
  type Transition,
} from '@illumigoon/schemas';

export type LightRecord = {
  readonly address: string;
  /** The name the search gave, shown until the light sends its own. */
  foundName: string;
  foundId: string;
  isOnline: boolean;
  info: DeviceInfo | null;
  heartbeat: Heartbeat | null;
  animation: Animation | null;
  manifests: readonly Manifest[];
  transitions: readonly Transition[];
  transition: { id: string; ms: number } | null;
  schedule: readonly ScheduleEntry[];
  updateServer: string;
  /** The marks of the heartbeat that the last read of state and schedule answered. */
  stateMark: string;
  scheduleMark: number | undefined;
  /** When this app last changed what the light shows. The app already holds that state. */
  ownWriteAt: number;
  /** The changes of this app that the light has not reported yet. */
  held: HeldChanges;
  /** A held change ran out before the light reported it: the light did not take it. */
  isMissed: boolean;
};

/** How long a change of this app wins over what the light reports, while the light is slow to take it. */
const HOLD_MS = 5000;

type Held<Value> = { readonly value: Value; readonly until: number };
/** A held look, with the keys of the controls the app moved in it. */
type HeldLook = Held<Animation> & { readonly keys: readonly string[] };
type HeldChanges = { isOn?: Held<boolean> | undefined; brightness?: Held<number> | undefined; animation?: HeldLook | undefined };
type HeldState = { readonly is_on?: boolean | undefined; readonly brightness?: number | undefined; readonly animation?: Animation | undefined };

const hold = <Value,>(value: Value): Held<Value> => ({ value, until: Date.now() + HOLD_MS });
const isSameLevel = (a: number, b: number) => Math.abs(a - b) < 0.005;
const isSameLook = (a: Animation, b: Animation) => a.type === b.type && a.params['name'] === b.params['name'];

/** The position of one control: in the `surface` of a patch, in the params of a built-in look. */
function controlValue({ type, params }: Animation, key: string): unknown {
  const values = new Map(Object.entries(params));
  const surface = surfaceSchema.safeParse(values.get('surface'));
  if (type !== 'patch' || !surface.success) return values.get(key);
  return surface.data.find((parameter) => parameter.key === key)?.default;
}

function isSameValue(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 0.001 * Math.max(1, Math.abs(a));
  return JSON.stringify(a) === JSON.stringify(b);
}

/** The light plays the held look, with the controls the app moved where the app put them. */
const isTakenLook = (held: HeldLook, reported: Animation) =>
  isSameLook(held.value, reported) && held.keys.every((key) => isSameValue(controlValue(held.value, key), controlValue(reported, key)));

/** Remembers a change this app sent, so a report the light sent before it took the change does not undo it. */
export function holdChange(record: LightRecord, { is_on: isOn, brightness, animation }: HeldState) {
  const { held } = record;
  if (isOn !== undefined) held.isOn = hold(isOn);
  if (brightness !== undefined) held.brightness = hold(brightness);
  if (animation !== undefined) held.animation = { ...hold(animation), keys: [] };
}

/** Remembers the new positions of some controls of the look the light plays. */
export function holdValues(record: LightRecord, animation: Animation, keys: readonly string[]) {
  const before = record.held.animation?.keys ?? [];
  record.held.animation = { ...hold(animation), keys: [...new Set([...before, ...keys])] };
}

/** The light refused the look, so what it reports is the truth again. */
export function dropHeldLook(record: LightRecord) {
  record.held.animation = undefined;
}

/** True once, after a held change ran out: the app then tells that the light did not take it. */
export function takeMissed(record: LightRecord): boolean {
  const { isMissed } = record;
  record.isMissed = false;
  return isMissed;
}

/** The held value while the light reports another one, until the light agrees or the hold ends. */
function settle<Value>(record: LightRecord, held: Held<Value> | undefined, reported: Value, isSame: (a: Value, b: Value) => boolean) {
  if (!held || isSame(held.value, reported)) return { value: reported, held: undefined };
  if (Date.now() <= held.until) return { value: held.value, held };
  record.isMissed = true;
  return { value: reported, held: undefined };
}

export function newRecord(address: string, foundName = '', foundId = ''): LightRecord {
  return {
    address,
    foundName,
    foundId: foundId.toUpperCase(),
    isOnline: false,
    info: null,
    heartbeat: null,
    animation: null,
    manifests: [],
    transitions: [],
    transition: null,
    schedule: [],
    updateServer: '',
    stateMark: '',
    scheduleMark: undefined,
    ownWriteAt: 0,
    held: {},
    isMissed: false,
  };
}

export const idOf = (record: LightRecord) => record.info?.device_id.toUpperCase() ?? (record.foundId || record.address);

/** The heartbeat fields that move when what the light shows changed, from here or elsewhere. */
export function stateMarkOf(heartbeat: Heartbeat) {
  return [heartbeat.state_hash, heartbeat.patch, heartbeat.pv, heartbeat.vh].join('/');
}

const versionParts = (version: string) => /^v?(\d[\d.]*)/.exec(version.trim())?.[1]?.split('.').map(Number);

function isOlderVersion(version: string, latest: string) {
  const mine = versionParts(version);
  const theirs = versionParts(latest);
  if (!mine || !theirs) return false;
  for (let index = 0; index < Math.max(mine.length, theirs.length); index += 1) {
    const difference = (mine.at(index) ?? 0) - (theirs.at(index) ?? 0);
    if (difference !== 0) return difference < 0;
  }
  return false;
}

export type Projection = {
  readonly identity: string;
  readonly now: number;
  readonly latestVersions: ReadonlyMap<string, ReadonlyMap<string, string>>;
};

function lockOf(heartbeat: Heartbeat | null, { identity, now }: Projection) {
  const by = heartbeat?.locked_by ?? '';
  const until = heartbeat?.lock_until ?? 0;
  return by !== '' && until > now ? { by, until, isMine: by === identity } : null;
}

function nightlyLockOf(heartbeat: Heartbeat | null, identity: string) {
  const nightly = heartbeat?.lock_sched;
  if (!nightly || nightly.enabled === false) return null;
  return { start: nightly.start, end: nightly.end, isMine: nightly.owner === identity };
}

const versionOf = (record: LightRecord) => record.heartbeat?.firmware_version ?? record.info?.firmware_version ?? '';

function updateVersionOf(record: LightRecord, { latestVersions }: Projection) {
  const version = versionOf(record);
  const latest = latestVersions.get(record.updateServer)?.get(record.heartbeat?.ota_tag ?? '');
  return latest !== undefined && isOlderVersion(version, latest) ? latest : null;
}

/** Who the light is and where it is. */
const placeOf = (record: LightRecord) => ({
  id: idOf(record),
  address: record.address,
  name: record.heartbeat?.device_name ?? record.foundName,
  roomId: record.heartbeat?.room_id ?? '',
  place: { slot: record.heartbeat?.room_slot ?? 0, count: record.heartbeat?.room_count ?? 1 },
  isOnline: record.isOnline,
});

const powerOf = (heartbeat: LightRecord['heartbeat']) => ({
  isOn: heartbeat?.is_on ?? false,
  brightness: heartbeat?.brightness ?? 0,
  isMaster: heartbeat?.is_master ?? false,
});

const firmwareOf = (record: LightRecord, projection: Projection) => ({
  firmwareVersion: versionOf(record),
  otaTag: record.heartbeat?.ota_tag ?? '',
  otaAuto: record.heartbeat?.ota_auto ?? false,
  updateVersion: updateVersionOf(record, projection),
});

/** What the light plays and what it can play. */
const playOf = (record: LightRecord) => ({
  animation: record.animation,
  manifests: [...record.manifests],
  playsPatches: record.info?.catalog_hash !== undefined || record.animation?.type === 'patch',
  keepsSchedules: record.heartbeat?.light_sched_hash !== undefined,
  transitions: [...record.transitions],
  transition: record.transition,
  schedule: [...record.schedule],
});

export function toLight(record: LightRecord, projection: Projection): Light {
  return {
    ...placeOf(record),
    ...powerOf(record.heartbeat),
    ...firmwareOf(record, projection),
    lock: lockOf(record.heartbeat, projection),
    nightlyLock: nightlyLockOf(record.heartbeat, projection.identity),
    ...playOf(record),
  };
}

/** The built-in looks that only the firmware uses. A person never picks them. */
const INTERNAL_LOOKS = new Set(['identify', 'progress_line', 'wifi_strength']);

function adoptInfo(record: LightRecord, payload: unknown) {
  const info = deviceInfoSchema.safeParse(payload);
  if (!info.success) return;
  record.info = info.data;
  record.isOnline = true;
  if (info.data.defaultTransition !== undefined) {
    record.transition = { id: info.data.defaultTransition, ms: info.data.defaultTransitionMs ?? 0 };
  }
}

export function adoptManifests(record: LightRecord, payload: unknown) {
  const answer = manifestsResponseSchema.safeParse(payload);
  if (!answer.success) return;
  record.manifests = answer.data.manifests.filter(({ id }) => !INTERNAL_LOOKS.has(id));
  if (answer.data.transitions) record.transitions = answer.data.transitions;
  if (answer.data.defaultTransition !== undefined && record.transition === null) {
    record.transition = { id: answer.data.defaultTransition, ms: answer.data.defaultTransitionMs ?? 0 };
  }
}

function adoptState(record: LightRecord, payload: unknown) {
  const state = lightStateSchema.safeParse(payload);
  if (!state.success) return;
  const reported = state.data.animation ?? null;
  const look = record.held.animation;
  const isTaken = look === undefined || (reported !== null && isTakenLook(look, reported));
  if (!isTaken && Date.now() <= look.until) return;
  if (!isTaken) record.isMissed = true;
  record.held.animation = undefined;
  record.animation = reported;
}

function adoptHeartbeat(record: LightRecord, payload: unknown) {
  const heartbeat = heartbeatSchema.safeParse(payload);
  if (!heartbeat.success) return;
  const { held } = record;
  const isOn = settle(record, held.isOn, heartbeat.data.is_on, (a, b) => a === b);
  const brightness = settle(record, held.brightness, heartbeat.data.brightness, isSameLevel);
  held.isOn = isOn.held;
  held.brightness = brightness.held;
  record.heartbeat = { ...heartbeat.data, is_on: isOn.value, brightness: brightness.value };
}

function adoptTransitions(record: LightRecord, payload: unknown) {
  const answer = transitionsResponseSchema.safeParse(payload);
  if (answer.success) record.transitions = answer.data.transitions;
}

function adoptSchedule(record: LightRecord, payload: unknown) {
  const answer = scheduleResponseSchema.safeParse(payload);
  if (answer.success) record.schedule = answer.data.entries;
}

function adoptConfig(record: LightRecord, payload: unknown) {
  if (typeof payload !== 'object' || payload === null) return;
  const { key, value } = payload as { key?: unknown; value?: unknown };
  if (key === 'ota_url' && typeof value === 'string') record.updateServer = withoutEndSlashes(value);
}

const ADOPTERS = new Map<string, (record: LightRecord, payload: unknown) => void>(Object.entries({
  device_info_res: adoptInfo,
  heartbeat_ws: adoptHeartbeat,
  light_state_res: adoptState,
  light_manifests_res: adoptManifests,
  light_transitions_res: adoptTransitions,
  light_schedule_res: adoptSchedule,
  device_config_res: adoptConfig,
}));

/** Writes one message of a light into its record. Returns false for a type the record does not keep. */
export function adopt(record: LightRecord, type: string, payload: unknown): boolean {
  const adopter = ADOPTERS.get(type);
  if (!adopter) return false;
  adopter(record, payload);
  return true;
}

function withoutEndSlashes(text: string): string {
  let end = text.length;
  while (end > 0 && text[end - 1] === '/') end -= 1;
  return text.slice(0, end);
}
