/*
 * Every light of the house: one connection each, what each light last said, and the stream of
 * changes. A read goes out only when the heartbeat shows that something moved.
 */
import { fieldOf, listOf, type House, type HouseEvent, type Light, type NewLight } from '@illumigoon/schemas';
import { LightLink } from './light-link';
import { adopt, adoptManifests, dropHeldLook, idOf, newRecord, stateMarkOf, takeMissed, toLight, type LightRecord } from './light-record';
import type { FoundLight, Ports } from './ports';

const EMIT_MS = 40;
const MANIFEST_RETRY_MS = 10_000;
/** Lights with the same looks share one answer, kept under this folder of the store. */
const MANIFEST_FOLDER = 'manifests';
const SEARCH_MS = 6000;
/** The marks of a heartbeat settle within this time after a write. */
const OWN_WRITE_MS = 3000;

type Entry = { readonly record: LightRecord; readonly link: LightLink };
type Listener = (event: HouseEvent) => void;

/** `<+02>-2` for a clock two hours ahead of UTC: the POSIX form a light reads. */
function posixZone(offsetMinutes: number) {
  const ahead = -offsetMinutes;
  const hours = Math.trunc(Math.abs(ahead) / 60);
  const minutes = Math.abs(ahead) % 60;
  const sign = ahead >= 0 ? '+' : '-';
  const clock = `${String(hours).padStart(2, '0')}${minutes === 0 ? '' : String(minutes).padStart(2, '0')}`;
  const past = minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`;
  const posix = `${ahead >= 0 ? '-' : ''}${hours}${past}`;
  return `<${sign}${clock}>${posix}`;
}

const nameOf = (record: LightRecord) => record.heartbeat?.device_name ?? record.foundName;

export class Fleet {
  private readonly entries = new Map<string, Entry>();
  private readonly listeners = new Set<Listener>();
  private readonly soundListeners = new Map<string, Set<(level: number) => void>>();
  private readonly newLights = new Map<string, NewLight>();
  private readonly latestVersions = new Map<string, ReadonlyMap<string, string>>();
  private readonly askedServers = new Set<string>();
  private emitTimer: ReturnType<typeof setTimeout> | undefined;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;
  private stopSearch: (() => void) | null = null;
  private lastSent = '';
  /** The built-in looks of each firmware, by `schema_hash`. One light answers for all with that hash. */
  private readonly manifestAnswers = new Map<number, unknown>();
  private readonly manifestAskedAt = new Map<number, number>();
  private readonly manifestMisses = new Set<number>();
  /** The lights already asked for their looks. A light that restarts on the question is not asked twice. */
  private readonly manifestAsked = new Set<string>();

  constructor(private readonly ports: Ports) {}

  start(addresses: readonly string[] = []) {
    for (const address of addresses) this.connect({ address, name: '', id: '' });
    this.search();
  }

  stop() {
    this.stopSearch?.();
    clearTimeout(this.emitTimer);
    clearTimeout(this.searchTimer);
    for (const { link } of this.entries.values()) link.stop();
    this.entries.clear();
  }

  /** Looks for lights again, and tries every light that does not answer. */
  search() {
    this.stopSearch?.();
    clearTimeout(this.searchTimer);
    this.stopSearch = this.ports.discovery.start((found) => {
      this.connect(found);
    });
    for (const { link } of this.entries.values()) link.retryNow();
    this.searchTimer = setTimeout(() => {
      this.searchTimer = undefined;
      this.changed();
    }, SEARCH_MS);
    this.changed();
  }

  connect(found: FoundLight) {
    const existing = this.entries.get(found.address);
    if (existing) {
      if (found.name) existing.record.foundName = found.name;
      return;
    }
    const record = newRecord(found.address, found.name, found.id);
    const link = new LightLink(found.address, this.ports.network, this.ports.identity, {
      onMessage: (type, payload) => {
        this.receive(record, link, type, payload);
      },
      onNewLight: (mac) => {
        if (this.newLights.has(mac)) return;
        this.newLights.set(mac, { mac, relayId: idOf(record) });
        this.changed();
      },
      onDown: () => {
        record.isOnline = false;
        this.changed();
      },
    });
    this.entries.set(found.address, { record, link });
    link.start();
    this.changed();
  }

  forget(id: string) {
    const entry = this.entry(id);
    if (!entry) return;
    entry.link.stop();
    this.entries.delete(entry.record.address);
    this.changed();
  }

  forgetNewLight(mac: string) {
    this.newLights.delete(mac);
    this.changed();
  }

  entry(id: string): Entry | undefined {
    for (const entry of this.entries.values()) if (idOf(entry.record) === id) return entry;
    return undefined;
  }

  light(id: string): Light | undefined {
    const entry = this.entry(id);
    return entry ? toLight(entry.record, this.projection()) : undefined;
  }

  house(): House {
    const projection = this.projection();
    // A light is in the house when it has said who it is. Before that its room is not known.
    const lights = [...this.entries.values()]
      .filter(({ record }) => record.info !== null)
      .map(({ record }) => toLight(record, projection));
    return { lights, newLights: [...this.newLights.values()], isSearching: this.searchTimer !== undefined };
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Streams the microphone level of one light for as long as somebody listens. */
  listenSound(id: string, listener: (level: number) => void) {
    const listeners = this.soundListeners.get(id) ?? new Set();
    this.soundListeners.set(id, listeners);
    listeners.add(listener);
    const ask = () => this.entry(id)?.link.send('audio_stream_req', { enable: true, ttl_ms: 10_000 });
    ask();
    const renew = setInterval(ask, 4000);
    return () => {
      clearInterval(renew);
      listeners.delete(listener);
      if (listeners.size === 0) this.entry(id)?.link.send('audio_stream_req', { enable: false });
    };
  }

  /** Call after a write changed a record, so the stream shows it before the light confirms. */
  changed() {
    this.emitTimer ??= setTimeout(() => {
      this.emitTimer = undefined;
      const house = this.house();
      const text = JSON.stringify(house);
      if (text === this.lastSent) return;
      this.lastSent = text;
      this.emit({ kind: 'house', house });
    }, EMIT_MS);
  }

  private emit(event: HouseEvent) {
    for (const listener of this.listeners) listener(event);
  }

  private projection() {
    return { identity: this.ports.identity, now: Date.now(), latestVersions: this.latestVersions };
  }

  private receive(record: LightRecord, link: LightLink, type: string, payload: unknown) {
    if (type === 'audio_level') {
      this.hearSound(idOf(record), payload);
      return;
    }
    if (type === 'light_refused') {
      dropHeldLook(record);
      this.emit({ kind: 'refused', lightId: idOf(record), name: nameOf(record) });
      link.ask('light_state_req', 'light_state_res');
      return;
    }
    if (!adopt(record, type, payload)) return;
    if (takeMissed(record)) this.emit({ kind: 'missed', lightId: idOf(record), name: nameOf(record) });
    if (type === 'device_info_res') this.readAll(record, link);
    if (type === 'heartbeat_ws') this.followHeartbeat(record, link);
    if (type === 'device_config_res') this.loadVersions(record.updateServer);
    if (type === 'light_manifests_res') this.shareManifests(record, payload);
    this.changed();
  }

  private readAll(record: LightRecord, link: LightLink) {
    record.stateMark = '';
    record.scheduleMark = undefined;
    link.ask('light_state_req', 'light_state_res');
    link.ask('device_config_get', 'device_config_res', { key: 'ota_url' });
    if (record.info?.catalog_hash === undefined) void this.readManifests(record, link);
    else link.ask('light_transitions_req', 'light_transitions_res');
  }

  /**
   * A light without the patch engine lists its looks. The answer is long, and it made a light
   * with little free memory restart (13 Dec 2026). So one light answers for every light with the
   * same `schema_hash`, and the answer is kept in the store for the next start of the app.
   */
  private async readManifests(record: LightRecord, link: LightLink) {
    const hash = record.info?.schema_hash ?? 0;
    const known = this.manifestAnswers.get(hash) ?? (await this.keptManifests(hash));
    if (known !== undefined) {
      this.manifestAnswers.set(hash, known);
      adoptManifests(record, known);
      this.changed();
      return;
    }
    const isAsked = Date.now() - (this.manifestAskedAt.get(hash) ?? 0) < MANIFEST_RETRY_MS;
    if (isAsked || this.manifestAsked.has(record.address) || !link.isReady) return;
    this.manifestAskedAt.set(hash, Date.now());
    this.manifestAsked.add(record.address);
    link.ask('light_get_manifests', 'light_manifests_res');
  }

  /** Reads the store once for each hash. */
  private async keptManifests(hash: number) {
    if (this.manifestMisses.has(hash)) return undefined;
    const kept = await this.ports.store.read(`${MANIFEST_FOLDER}/${hash}`);
    if (kept === undefined) this.manifestMisses.add(hash);
    return kept;
  }

  private shareManifests(from: LightRecord, payload: unknown) {
    const hash = from.info?.schema_hash ?? 0;
    this.manifestAnswers.set(hash, payload);
    void this.ports.store.write(`${MANIFEST_FOLDER}/${hash}`, payload).catch(() => undefined);
    for (const { record } of this.entries.values()) {
      const isSame = record.info?.catalog_hash === undefined && (record.info?.schema_hash ?? 0) === hash;
      if (isSame && record.manifests.length === 0) adoptManifests(record, payload);
    }
  }

  private followHeartbeat(record: LightRecord, link: LightLink) {
    const { heartbeat } = record;
    if (!heartbeat) return;
    record.isOnline = true;
    const needsLooks = record.info?.catalog_hash === undefined && record.manifests.length === 0;
    if (needsLooks) void this.readManifests(record, link);
    const mark = stateMarkOf(heartbeat);
    // The answer for a long look can need more memory than a light has in one piece. After a write
    // from this app the app already holds the state, so only a change from elsewhere is read.
    const isOwnChange = Date.now() - record.ownWriteAt < OWN_WRITE_MS;
    if (record.stateMark !== '' && record.stateMark !== mark && !isOwnChange) link.ask('light_state_req', 'light_state_res');
    record.stateMark = mark;
    followSchedule(record, link);
    // A light without a clock cannot run a schedule or end a lock. The app always knows the time.
    if (heartbeat.utc === undefined) {
      link.send('time_set', { utc: Date.now(), tz: posixZone(new Date().getTimezoneOffset()) });
    }
  }

  private hearSound(id: string, payload: unknown) {
    const listeners = this.soundListeners.get(id);
    const samples = listOf(fieldOf(payload, 'samples'));
    if (!listeners || samples.length === 0) return;
    const peak = Math.max(...samples.map((sample) => (typeof sample === 'number' ? sample : 0)));
    for (const listener of listeners) listener(Math.min(1, peak / 65_535));
  }

  private loadVersions(server: string) {
    if (server === '' || this.askedServers.has(server)) return;
    this.askedServers.add(server);
    this.ports.firmware
      .latestVersions(server)
      .then((versions) => {
        this.latestVersions.set(server, versions);
        this.changed();
      })
      .catch(() => {
        this.askedServers.delete(server);
      });
  }
}

/** Reads the schedule again when the light says that it changed. */
function followSchedule(record: LightRecord, link: LightLink) {
  const mark = record.heartbeat?.light_sched_hash;
  if (mark === undefined || mark === record.scheduleMark) return;
  record.scheduleMark = mark;
  link.ask('light_schedule_get', 'light_schedule_res');
}
