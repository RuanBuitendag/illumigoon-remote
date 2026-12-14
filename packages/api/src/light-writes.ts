/*
 * Every change the app makes to a light. Each one writes to the light and to the record, so the
 * stream shows the change at once and the next heartbeat confirms it.
 */
import type { Animation, LightChange, Parameter, PlacesInput, ScheduleEntry } from '@illumigoon/schemas';
import type { Fleet } from './fleet';
import { holdChange, holdValues, idOf, type LightRecord } from './light-record';
import { lockKey, lockProof } from './lock-keys';

export class LightError extends Error {
  constructor(
    readonly reason: 'unknown' | 'locked',
    message: string,
  ) {
    super(message);
  }
}

const nameOf = (record: LightRecord) => record.heartbeat?.device_name ?? record.foundName;

function entryOf(fleet: Fleet, id: string) {
  const entry = fleet.entry(id);
  if (!entry) throw new LightError('unknown', `No light has the id ${id}`);
  return entry;
}

/** A light drops every write of an app that does not hold its lock, so refuse before the write. */
function writableEntry(fleet: Fleet, id: string, identity: string) {
  const entry = entryOf(fleet, id);
  const { heartbeat } = entry.record;
  const isHeld = (heartbeat?.locked_by ?? '') !== '' && (heartbeat?.lock_until ?? 0) > Date.now();
  if (isHeld && heartbeat?.locked_by !== identity) {
    throw new LightError('locked', `${nameOf(entry.record)} is locked`);
  }
  return entry;
}

function keyOfChange({ state }: LightChange) {
  if (state.animation) return 'look';
  return state.brightness !== undefined && state.is_on === undefined ? 'brightness' : 'power';
}

function withValue(parameter: Parameter, values: Readonly<Record<string, unknown>>): Parameter {
  return parameter.key in values ? { ...parameter, default: values[parameter.key] } : parameter;
}

/** The animation with new control positions: in the `surface` of a patch, in the params of a built-in look. */
export function animationWithValues(animation: Animation, values: Readonly<Record<string, unknown>>): Animation {
  if (animation.type !== 'patch') return { ...animation, params: { ...animation.params, ...values } };
  const { surface } = animation.params;
  if (!Array.isArray(surface)) return animation;
  const next = (surface as Parameter[]).map((parameter) => withValue(parameter, values));
  return { ...animation, params: { ...animation.params, surface: next } };
}

function rememberChange(record: LightRecord, { state }: LightChange) {
  record.ownWriteAt = Date.now();
  holdChange(record, state);
  if (!record.heartbeat) return;
  record.heartbeat = {
    ...record.heartbeat,
    ...(state.is_on === undefined ? {} : { is_on: state.is_on }),
    ...(state.brightness === undefined ? {} : { brightness: state.brightness }),
  };
  if (state.animation) {
    const { values, ...animation } = state.animation;
    record.animation = values ? animationWithValues(animation, values) : animation;
  }
}

export function applyChanges(fleet: Fleet, identity: string, changes: readonly LightChange[]) {
  const entries = changes.map((change) => ({ change, entry: writableEntry(fleet, change.id, identity) }));
  for (const { change, entry } of entries) {
    const key = keyOfChange(change);
    const payload = { ...change.state, ...(change.inPlace ? { in_place: true } : {}) };
    if (key === 'brightness') entry.link.sendSampled(key, 'light_set_state', payload);
    else entry.link.sendState(key, 'light_set_state', payload);
    rememberChange(entry.record, change);
  }
  fleet.changed();
}

export function setValues(fleet: Fleet, identity: string, ids: readonly string[], values: Readonly<Record<string, unknown>>) {
  const entries = ids.map((id) => writableEntry(fleet, id, identity));
  for (const { link, record } of entries) {
    for (const [key, value] of Object.entries(values)) {
      link.sendSampled(`value-${key}`, 'light_apply_params', { params: { [key]: value } });
    }
    record.ownWriteAt = Date.now();
    if (!record.animation) continue;
    record.animation = animationWithValues(record.animation, values);
    holdValues(record, record.animation, Object.keys(values));
  }
  fleet.changed();
}

/** A flash is never saved and ends by itself, so the light goes back to what it showed. */
const flash = (isOn: boolean) => ({ enable: isOn, color: { r: 255, g: 255, b: 255 }, effect: 'breathe', ttl_ms: 4000 });

export function findLights(fleet: Fleet, ids: readonly string[], isOn: boolean) {
  for (const id of ids) entryOf(fleet, id).link.send('light_identify', flash(isOn));
}

export function flashNewLight(fleet: Fleet, relayId: string, mac: string, isOn: boolean) {
  entryOf(fleet, relayId).link.send('light_identify', flash(isOn), mac);
}

export function provisionLight(fleet: Fleet, input: { mac: string; relayId: string; name: string; roomId: string }) {
  const provision = { unprovisioned_mac: input.mac, room_id: input.roomId, device_name: input.name };
  entryOf(fleet, input.relayId).link.send('provision_req', provision);
  fleet.forgetNewLight(input.mac);
}

function patchHeartbeat(record: LightRecord, patch: Readonly<Record<string, unknown>>) {
  if (record.heartbeat) record.heartbeat = { ...record.heartbeat, ...patch };
}

export function renameLight(fleet: Fleet, identity: string, id: string, name: string) {
  const { link, record } = writableEntry(fleet, id, identity);
  link.send('device_rename', { name });
  patchHeartbeat(record, { device_name: name });
  fleet.changed();
}

export function setRoom(fleet: Fleet, identity: string, id: string, roomId: string) {
  const { link, record } = writableEntry(fleet, id, identity);
  link.send('device_config', { room_id: roomId });
  patchHeartbeat(record, { room_id: roomId });
  fleet.changed();
}

export function setPlaces(fleet: Fleet, identity: string, places: PlacesInput['places']) {
  for (const { id, slot, count } of places) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.send('device_config', { room_slot: slot, room_count: count });
    patchHeartbeat(record, { room_slot: slot, room_count: count });
  }
  fleet.changed();
}

export function setTransition(fleet: Fleet, identity: string, ids: readonly string[], transition: { id: string; ms: number }) {
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.sendSampled('transition', 'light_set_transition', transition);
    record.transition = transition;
  }
  fleet.changed();
}

export function setAutoUpdate(fleet: Fleet, identity: string, ids: readonly string[], isOn: boolean) {
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.send('device_config', { ota_auto: isOn });
    patchHeartbeat(record, { ota_auto: isOn });
  }
  fleet.changed();
}

export function updateLights(fleet: Fleet, identity: string, ids: readonly string[]) {
  for (const id of ids) writableEntry(fleet, id, identity).link.send('ota_check');
}

export function restartLight(fleet: Fleet, identity: string, id: string) {
  writableEntry(fleet, id, identity).link.send('device_reboot');
}

/** The schedule of each light after a change, by light id, for the backup in the store. */
type Schedules = ReadonlyMap<string, readonly ScheduleEntry[]>;

export function saveSchedule(fleet: Fleet, identity: string, ids: readonly string[], entry: ScheduleEntry): Schedules {
  const schedules = new Map<string, readonly ScheduleEntry[]>();
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.send('light_schedule_set', entry);
    record.schedule = [...record.schedule.filter((kept) => kept.id !== entry.id), entry];
    schedules.set(id, record.schedule);
  }
  fleet.changed();
  return schedules;
}

export function removeSchedule(fleet: Fleet, identity: string, ids: readonly string[], entryId: string): Schedules {
  const schedules = new Map<string, readonly ScheduleEntry[]>();
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.send('light_schedule_delete', { id: entryId });
    record.schedule = record.schedule.filter((kept) => kept.id !== entryId);
    schedules.set(id, record.schedule);
  }
  fleet.changed();
  return schedules;
}

type LockInput = { readonly ids: readonly string[]; readonly until: number; readonly password: string };

/** Locks the lights, or takes a lock back from another app with the password of the house. */
export async function lockLights(fleet: Fleet, identity: string, { ids, until, password }: LockInput) {
  for (const id of ids) {
    const { link, record } = entryOf(fleet, id);
    const key = await lockKey(password, idOf(record));
    const heldBy = record.heartbeat?.locked_by ?? '';
    const isTakeBack = heldBy !== '' && heldBy !== identity;
    const auth = isTakeBack ? await lockProof(key, record.heartbeat?.lock_nonce ?? '') : undefined;
    link.send('device_lock', { until, key, ...(auth === undefined ? {} : { auth }) });
    if (!isTakeBack) patchHeartbeat(record, { locked_by: identity, lock_until: until });
  }
  fleet.changed();
}

export function unlockLights(fleet: Fleet, identity: string, ids: readonly string[]) {
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    link.send('device_lock', { until: 0 });
    patchHeartbeat(record, { locked_by: '', lock_until: 0 });
  }
  fleet.changed();
}

type NightlyInput = {
  readonly ids: readonly string[];
  readonly window: { readonly start: number; readonly end: number } | null;
  readonly password: string;
};

export async function setNightlyLock(fleet: Fleet, identity: string, { ids, window, password }: NightlyInput) {
  for (const id of ids) {
    const { link, record } = writableEntry(fleet, id, identity);
    if (window) {
      link.send('device_lock_schedule', { enabled: true, ...window, key: await lockKey(password, idOf(record)) });
      patchHeartbeat(record, { lock_sched: { ...window, owner: identity, enabled: true } });
    } else {
      link.send('device_lock_schedule', { enabled: false });
      patchHeartbeat(record, { lock_sched: undefined });
    }
  }
  fleet.changed();
}
