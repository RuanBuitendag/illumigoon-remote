/*
 * How the lights of a room run in time against each other. Each light keeps a place in the time of
 * its room, `slot / count` of a cycle behind slot 0, and the patterns here are ways to deal out
 * those places in the order of the lights. Only the parts of a look that repeat on the room clock
 * follow it. Every function here is plain.
 */
import type { LightView } from './house-view';

export const PATTERNS = ['together', 'chase', 'reverse', 'centre', 'alternate'] as const;
export type PatternKind = (typeof PATTERNS)[number];

/** How far apart the lights are: 1 spreads them over a whole cycle, 4 over a quarter. */
export const SPREADS = [1, 2, 4] as const;
type Spread = (typeof SPREADS)[number];

export type Pattern = { readonly kind: PatternKind; readonly spread: Spread };
export type Place = { readonly slot: number; readonly count: number };

const TOGETHER: Place = { slot: 0, count: 1 };

/** The step of each light in a pattern, and how many steps the pattern has. */
function stepsOf(kind: Exclude<PatternKind, 'together'>, size: number): { readonly steps: readonly number[]; readonly length: number } {
  const order = Array.from({ length: size }, (_, index) => index);
  const half = Math.ceil(size / 2);
  if (kind === 'chase') return { steps: order, length: size };
  if (kind === 'reverse') return { steps: order.map((index) => size - 1 - index), length: size };
  if (kind === 'centre') return { steps: order.map((index) => Math.floor(Math.abs(index - (size - 1) / 2))), length: half };
  return { steps: order.map((index) => (index % 2 === 0 ? index / 2 : half + Math.floor(index / 2))), length: size };
}

/** The place of each light, in the order of the lights. */
export function placesOf(pattern: Pattern, size: number): readonly Place[] {
  if (pattern.kind === 'together' || size < 2) return Array.from({ length: size }, () => TOGETHER);
  const { steps, length } = stepsOf(pattern.kind, size);
  return steps.map((slot) => ({ slot, count: length * pattern.spread }));
}

/** The part of a cycle a light runs behind slot 0, as the firmware reads its place. */
const lagOf = ({ slot, count }: Place) => (count <= 1 ? 0 : (slot % count) / count);

/**
 * The pattern the places of a room make, or null when they make none of these, for example after
 * a light joined the room. `places` holds null for a light that does not answer.
 */
export function patternOfPlaces(places: readonly (Place | null)[]): Pattern | null {
  const known = places.filter((place): place is Place => place !== null);
  if (known.every((place) => lagOf(place) === 0)) return { kind: 'together', spread: 1 };
  for (const kind of PATTERNS) {
    for (const spread of SPREADS) {
      const wanted = placesOf({ kind, spread }, places.length);
      const isSame = places.every((place, index) => place === null || lagOf(place) === lagOf(wanted[index] ?? TOGETHER));
      if (isSame) return { kind, spread };
    }
  }
  return null;
}

/** The pattern of the lights of a room, in their order. A light that does not answer counts for its place only. */
export const patternOfLights = (lights: readonly LightView[]) =>
  patternOfPlaces(lights.map((light) => (light.answering ? light.light.place : null)));
