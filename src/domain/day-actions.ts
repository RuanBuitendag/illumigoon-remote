/* Times, timers and locks. A room keeps one entry on each of its lights under the same id. */
import type { ScheduleEntry, StateChange } from '@illumigoon/schemas';
import { TIMER_ID, type LightView, type SceneView, type ScheduleView } from './house-view';
import type { LookView } from './look-view';
import { idsOf } from './target';
import { maskOfDays, minutesOf, nextMoment } from './times';
import type { Tools } from './tools';

export type NewSchedule = {
  readonly roomId: string;
  readonly kind: 'on' | 'off' | 'between';
  readonly at: string;
  /** The end of a "between" time. */
  readonly until: string;
  readonly days: readonly number[];
  /** The look the time starts. Null keeps the look the room plays then. */
  readonly look: LookView | null;
  /** A scene the time starts, in place of a look. */
  readonly scene: SceneView | null;
};

const OFF: StateChange = { is_on: false };

function newEntryId() {
  return Math.random().toString(36).slice(2, 12).padEnd(10, '0');
}

function entryOf(input: NewSchedule, id: string, state: StateChange): ScheduleEntry {
  const base = { id, at: minutesOf(input.at), days: maskOfDays(input.days) };
  if (input.kind === 'off') return { ...base, state: OFF };
  return input.kind === 'between' ? { ...base, until: minutesOf(input.until), state, then: OFF } : { ...base, state };
}

function stateFor(input: NewSchedule, light: LightView): StateChange | null {
  if (!input.scene) return { is_on: true, ...(input.look ? { animation: input.look.animation } : {}) };
  const kept = input.scene.scene.lights.find((item) => item.id === light.id);
  return kept ? { is_on: kept.is_on, brightness: kept.brightness, animation: kept.animation } : null;
}

export function dayActions({ trpc, run, view }: Tools) {
  /** The lights of a room that keep times and answer now. */
  const keepers = (roomId: string) =>
    (view()?.lights ?? []).filter((light) => light.roomId === roomId && light.answering && light.keepsSchedules);
  const reachableIn = (roomId: string) => (view()?.lights ?? []).filter((light) => light.roomId === roomId && light.answering);
  const holders = (roomId: string, isEntry: (entry: ScheduleEntry) => boolean) =>
    keepers(roomId).flatMap((light) => light.light.schedule.filter((entry) => isEntry(entry)).map((entry) => ({ light, entry })));

  const save = (ids: readonly string[], entry: ScheduleEntry) => run(trpc.lights.saveSchedule.mutationOptions(), { ids: [...ids], entry });
  const remove = (ids: readonly string[], entryId: string) => run(trpc.lights.removeSchedule.mutationOptions(), { ids: [...ids], entryId });

  const lock = (roomId: string, until: string, password: string) => {
    const ids = idsOf(reachableIn(roomId));
    return ids.length > 0 ? run(trpc.lights.lock.mutationOptions(), { ids, until: nextMoment(until), password }) : Promise.resolve(undefined);
  };
  const unlock = (roomId: string) => {
    const ids = idsOf(reachableIn(roomId));
    return ids.length > 0 ? run(trpc.lights.unlock.mutationOptions(), { ids }) : Promise.resolve(undefined);
  };

  return {
    addSchedule: (input: NewSchedule) => {
      const id = newEntryId();
      for (const light of keepers(input.roomId)) {
        const state = stateFor(input, light);
        if (state) void save([light.id], entryOf(input, id, state));
      }
    },
    toggleSchedule: (schedule: ScheduleView) => {
      for (const { light, entry } of holders(schedule.roomId, (item) => item.id === schedule.id)) {
        void save([light.id], { ...entry, enabled: schedule.paused });
      }
    },
    removeSchedule: (schedule: ScheduleView) => {
      const ids = idsOf(holders(schedule.roomId, (item) => item.id === schedule.id).map(({ light }) => light));
      if (ids.length > 0) void remove(ids, schedule.id);
    },
    /** Switches the room off after some minutes. Null stops the timer. */
    setTimer: (roomId: string, minutes: number | null) => {
      for (const { light, entry } of holders(roomId, (item) => item.id.startsWith(TIMER_ID))) void remove([light.id], entry.id);
      const ids = idsOf(keepers(roomId));
      if (minutes === null || ids.length === 0) return;
      void save(ids, { id: `${TIMER_ID}${minutes}`, at_utc: Math.floor((Date.now() + minutes * 60_000) / 1000), state: OFF });
    },
    lock: (roomId: string, until: string, password: string) => void lock(roomId, until, password),
    unlock: (roomId: string) => void unlock(roomId),
    /** Ends the lock of another app: the password of the house takes the lock, then this app lets it go. */
    takeLock: (roomId: string, password: string) => void lock(roomId, '23:59', password).then(() => unlock(roomId)),
    /** Locks the room each night between two times. Null stops it. */
    lockNightly: (roomId: string, window: { readonly start: string; readonly end: string } | null, password: string) => {
      const ids = idsOf(reachableIn(roomId));
      if (ids.length === 0) return;
      const minutes = window ? { start: minutesOf(window.start), end: minutesOf(window.end) } : null;
      void run(trpc.lights.lockNightly.mutationOptions(), { ids, window: minutes, password });
    },
  };
}
