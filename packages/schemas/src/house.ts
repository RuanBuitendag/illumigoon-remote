/*
 * The house as the app holds it: lights with their live state, the library of looks, palettes,
 * scenes, presets and fragments, and the settings the app keeps for the household.
 */
import { z } from 'zod';
import { fragmentDocumentSchema } from './patch';
import { animationSchema, manifestSchema, scheduleEntrySchema, transitionSchema } from './wire';

export const lockSchema = z.object({
  /** The app identity that holds the lock. */
  by: z.string(),
  /** Milliseconds since 1970 when the lock ends. */
  until: z.number(),
  isMine: z.boolean(),
});
export type Lock = z.infer<typeof lockSchema>;

export const nightlyLockSchema = z.object({ start: z.number(), end: z.number(), isMine: z.boolean() });
export type NightlyLock = z.infer<typeof nightlyLockSchema>;

export const lightSchema = z.object({
  /** The MAC of the light, 12 upper case hex digits. */
  id: z.string(),
  address: z.string(),
  name: z.string(),
  roomId: z.string(),
  /** Where the light is in the time of its room: `slot / count` of a cycle behind slot 0. */
  place: z.object({ slot: z.number(), count: z.number() }),
  isOnline: z.boolean(),
  isOn: z.boolean(),
  /** 0 to 1. */
  brightness: z.number(),
  firmwareVersion: z.string(),
  isMaster: z.boolean(),
  otaTag: z.string(),
  otaAuto: z.boolean(),
  /** A build newer than the one the light runs, when the firmware server has one. */
  updateVersion: z.string().nullable(),
  lock: lockSchema.nullable(),
  nightlyLock: nightlyLockSchema.nullable(),
  animation: animationSchema.nullable(),
  /** The built-in looks of a light without the patch engine. */
  manifests: z.array(manifestSchema),
  playsPatches: z.boolean(),
  keepsSchedules: z.boolean(),
  transitions: z.array(transitionSchema),
  transition: z.object({ id: z.string(), ms: z.number() }).nullable(),
  schedule: z.array(scheduleEntrySchema),
});
export type Light = z.infer<typeof lightSchema>;

/** A light that has power and no Wi-Fi yet, heard through a light that has. */
export const newLightSchema = z.object({ mac: z.string(), relayId: z.string() });
export type NewLight = z.infer<typeof newLightSchema>;

export const houseSchema = z.object({
  lights: z.array(lightSchema),
  newLights: z.array(newLightSchema),
  isSearching: z.boolean(),
});
export type House = z.infer<typeof houseSchema>;

export const lookGroupSchema = z.enum(['mine', 'gallery', 'examples']);
export type LookGroup = z.infer<typeof lookGroupSchema>;

export const lookSchema = z.object({
  id: z.string(),
  name: z.string(),
  group: lookGroupSchema,
  notes: z.string().optional(),
  animation: animationSchema,
});
export type Look = z.infer<typeof lookSchema>;
export const looksSchema = z.array(lookSchema);

export const paletteSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** The library folder: Fire, Neon, Ocean. "Mine" for kept palettes. */
  group: z.string(),
  /** `#rrggbb`. */
  colours: z.array(z.string()),
});
export type Palette = z.infer<typeof paletteSchema>;

export const sceneLightSchema = z.object({
  id: z.string(),
  name: z.string(),
  room: z.string(),
  is_on: z.boolean(),
  brightness: z.number(),
  animation: animationSchema,
});
export type SceneLight = z.infer<typeof sceneLightSchema>;

export const sceneSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** Null for a scene of the whole house. */
  roomId: z.string().nullable(),
  lights: z.array(sceneLightSchema),
});
export type Scene = z.infer<typeof sceneSchema>;

/** Saved control positions under one look. */
export const presetSchema = z.object({
  id: z.string(),
  name: z.string(),
  lookName: z.string(),
  values: z.record(z.string(), z.unknown()),
});
export type Preset = z.infer<typeof presetSchema>;

export const fragmentSchema = z.object({ id: z.string(), isMine: z.boolean(), document: fragmentDocumentSchema });
export type Fragment = z.infer<typeof fragmentSchema>;

export const librarySchema = z.object({
  looks: z.array(lookSchema),
  palettes: z.array(paletteSchema),
  scenes: z.array(sceneSchema),
  presets: z.array(presetSchema),
  fragments: z.array(fragmentSchema),
});
export type Library = z.infer<typeof librarySchema>;

export const settingsSchema = z.object({
  roomNames: z.record(z.string(), z.string()).default({}),
  roomOrder: z.array(z.string()).default([]),
  lightOrders: z.record(z.string(), z.array(z.string())).default({}),
  /** The ids of the last looks of each room, newest first. */
  recentLooks: z.record(z.string(), z.array(z.string())).default({}),
  /** Lights added by address, which the search does not find. */
  lightAddresses: z.array(z.string()).default([]),
});
export type Settings = z.infer<typeof settingsSchema>;

/** What the stream sends: the house on each change, a notice when a light refuses a look, and one when a light did not take a change in time. */
export const houseEventSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('house'), house: houseSchema }),
  z.object({ kind: z.literal('refused'), lightId: z.string(), name: z.string() }),
  z.object({ kind: z.literal('missed'), lightId: z.string(), name: z.string() }),
]);
export type HouseEvent = z.infer<typeof houseEventSchema>;

export const soundLevelSchema = z.object({ lightId: z.string(), level: z.number() });
export type SoundLevel = z.infer<typeof soundLevelSchema>;
