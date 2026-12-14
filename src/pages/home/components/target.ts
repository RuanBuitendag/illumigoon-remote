import {
  lightsOfTarget,
  nameOfTarget,
  playOfTarget,
  usePreview,
  type HouseView,
  type LightView,
  type LockView,
  type Play,
  type RoomView,
  type StripSource,
  type Target,
} from '../../../domain';
import { targetOfView, type View } from './view';

export type Reading = {
  readonly target: Target;
  /** The room, or null when the target is the whole house. */
  readonly room: RoomView | null;
  /** The rooms the target holds: every room for the house, else one. */
  readonly rooms: readonly RoomView[];
  readonly lights: readonly LightView[];
  /** What the target plays. Null for the house, where each room plays its own. */
  readonly play: Play | null;
  readonly lock: LockView | null;
  /** Another app holds the room, so this app cannot change it. */
  readonly locked: boolean;
  /** "Lounge", "Front Left", "the house". */
  readonly name: string;
};

/** What the controls act on now. */
export function readTarget(house: HouseView, view: View): Reading {
  const target = targetOfView(view);
  const room = house.rooms.find((item) => item.id === target.roomId) ?? null;
  if (!room) {
    const whole = { roomId: null, lightId: null };
    return { target: whole, room: null, rooms: house.rooms, lights: house.lights, play: null, lock: null, locked: false, name: 'The house' };
  }
  const lock = house.locks[room.id] ?? null;
  return {
    target,
    room,
    rooms: [room],
    lights: lightsOfTarget(house, target),
    play: playOfTarget(house, target),
    lock,
    locked: lock !== null && !lock.isMine,
    name: nameOfTarget(house, target),
  };
}

/** The strip source for what a room or a light plays. Null when it is off, so the strip shows dark. */
export function usePlaySource(play: Play | null | undefined, seed = 0): StripSource | null {
  return usePreview(play?.on ? play.animation : null, seed, play?.colours);
}

export function listNames(list: readonly string[]): string {
  if (list.length <= 1) return list.join('');
  return `${list.slice(0, -1).join(', ')} and ${list.at(-1) ?? ''}`;
}

/** A line of colour for a row. One colour alone still makes a line. */
export const paintOf = (colours: readonly string[]) => `linear-gradient(to right, ${[...colours, ...colours].slice(0, Math.max(2, colours.length)).join(', ')})`;
