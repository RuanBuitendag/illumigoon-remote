/* What each procedure of the API takes. The router and the frontend share these objects. */
import { z } from 'zod';
import { animationSchema, scheduleEntrySchema, stateChangeSchema } from './wire';
import { fragmentDocumentSchema } from './patch';
import { sceneLightSchema } from './house';

const idsSchema = z.array(z.string()).min(1);

/** One light and what it changes to. `inPlace` keeps a patch running through an edit. */
export const lightChangeSchema = z.object({
  id: z.string(),
  state: stateChangeSchema,
  inPlace: z.boolean().optional(),
});
export type LightChange = z.infer<typeof lightChangeSchema>;
/** A change as a caller writes it, before the schema fills what the caller left out. */
export type LightChangeInput = z.input<typeof lightChangeSchema>;

export const applyInputSchema = z.object({ changes: z.array(lightChangeSchema).min(1) });
export const valuesInputSchema = z.object({ ids: idsSchema, values: z.record(z.string(), z.unknown()) });
export const findInputSchema = z.object({ ids: idsSchema, isOn: z.boolean() });
export const renameInputSchema = z.object({ id: z.string(), name: z.string().trim().min(1).max(32) });
export const roomInputSchema = z.object({ id: z.string(), roomId: z.string().trim().min(1).max(32) });
/** The place of each light in the time of its room. The firmware stores whole numbers. */
export const placesInputSchema = z.object({
  places: z
    .array(z.object({ id: z.string(), slot: z.number().int().min(0).max(255), count: z.number().int().min(1).max(256) }))
    .min(1),
});
export type PlacesInput = z.infer<typeof placesInputSchema>;
export const transitionInputSchema = z.object({ ids: idsSchema, id: z.string(), ms: z.number().min(0).max(10_000) });
export const autoUpdateInputSchema = z.object({ ids: idsSchema, isOn: z.boolean() });
export const idsInputSchema = z.object({ ids: idsSchema });
export const idInputSchema = z.object({ id: z.string() });

export const lockInputSchema = z.object({
  ids: idsSchema,
  /** Milliseconds since 1970. */
  until: z.number(),
  password: z.string(),
});
export const nightlyLockInputSchema = z.object({
  ids: idsSchema,
  /** Minutes after midnight, or null to switch the nightly lock off. */
  window: z.object({ start: z.number(), end: z.number() }).nullable(),
  password: z.string(),
});

export const scheduleInputSchema = z.object({ ids: idsSchema, entry: scheduleEntrySchema });
export const scheduleRemoveInputSchema = z.object({ ids: idsSchema, entryId: z.string() });

export const addressInputSchema = z.object({ address: z.string().trim().min(1).max(64) });
export const flashNewInputSchema = z.object({ mac: z.string(), relayId: z.string(), isOn: z.boolean() });
export const provisionInputSchema = z.object({
  mac: z.string(),
  relayId: z.string(),
  name: z.string().trim().min(1).max(32),
  roomId: z.string().trim().min(1).max(32),
});
export const soundInputSchema = z.object({ lightId: z.string() });

export const saveLookInputSchema = z.object({
  /** The look this one replaces, when it is an edit of a look in Mine. */
  id: z.string().optional(),
  name: z.string().trim().min(1).max(48),
  notes: z.string().optional(),
  animation: animationSchema,
});
export const importLookInputSchema = z.object({ fileName: z.string(), text: z.string().max(200_000) });
export const savePaletteInputSchema = z.object({ name: z.string().trim().min(1).max(48), colours: z.array(z.string()).min(1).max(32) });
export const saveSceneInputSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(48),
  roomId: z.string().nullable(),
  lights: z.array(sceneLightSchema),
});
export const savePresetInputSchema = z.object({
  name: z.string().trim().min(1).max(48),
  lookName: z.string(),
  values: z.record(z.string(), z.unknown()),
});
export const saveFragmentInputSchema = z.object({ document: fragmentDocumentSchema });
/** Only the fields that change. A field with a default would reset the others, so none has one. */
export const settingsInputSchema = z.object({
  roomNames: z.record(z.string(), z.string()).optional(),
  roomOrder: z.array(z.string()).optional(),
  lightOrders: z.record(z.string(), z.array(z.string())).optional(),
  recentLooks: z.record(z.string(), z.array(z.string())).optional(),
  lightAddresses: z.array(z.string()).optional(),
});
export type SettingsChange = z.infer<typeof settingsInputSchema>;
