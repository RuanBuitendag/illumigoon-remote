/* What a person points the app at: the whole house, one room, or one light of a room. */
import type { LightChange } from '@illumigoon/schemas';
import type { HouseView, LightView, Play } from './house-view';

export type Target = { readonly roomId: string | null; readonly lightId: string | null };

export const WHOLE_HOUSE: Target = { roomId: null, lightId: null };

/** The lights of a target, with the ones that do not answer. */
export function lightsOfTarget(view: HouseView, target: Target): readonly LightView[] {
  if (target.lightId !== null) return view.lights.filter((light) => light.id === target.lightId);
  return target.roomId === null ? view.lights : view.lights.filter((light) => light.roomId === target.roomId);
}

/** The lights of a target that a change can reach. */
export function reachable(view: HouseView, target: Target): readonly LightView[] {
  return lightsOfTarget(view, target).filter((light) => light.answering);
}

export function nameOfTarget(view: HouseView, target: Target): string {
  if (target.lightId !== null) return view.lights.find((light) => light.id === target.lightId)?.name ?? 'the light';
  return target.roomId ?? 'the house';
}

/** What a target plays: its light, its room, or for the house the first room that is on. */
export function playOfTarget(view: HouseView, target: Target): Play | null {
  const light = target.lightId === null ? undefined : view.lights.find((item) => item.id === target.lightId);
  if (light) return view.lightPlays[light.id] ?? null;
  if (target.roomId !== null) return view.plays[target.roomId] ?? null;
  const plays = view.rooms.flatMap((room) => view.plays[room.id] ?? []);
  const first = plays.find((play) => play.on) ?? plays[0];
  return first ? { ...first, on: plays.some((play) => play.on) } : null;
}

/** The change that puts each light back to what it shows now. */
export function changesBack(lights: readonly LightView[]): readonly LightChange[] {
  return lights.map(({ light }) => ({
    id: light.id,
    state: { is_on: light.isOn, brightness: light.brightness, ...(light.animation ? { animation: light.animation } : {}) },
  }));
}

export const idsOf = (lights: readonly { readonly id: string }[]) => lights.map((light) => light.id);
