/* What the app before the rebuild left on a phone, and the file that names the newest build of the app. */
import { z } from 'zod';
import { sceneLightSchema } from './house';

/** `latest.json` on the newest release: the build a phone must run, and the SHA-256 of its `update.zip`. */
export const latestAppSchema = z.object({ version: z.string(), checksum: z.string() });

/** One file of the old library, as its browser database kept it. */
export const oldFileSchema = z.object({ text: z.string() });

export const oldSceneSchema = z.object({
  name: z.string(),
  lights: z.array(sceneLightSchema.extend({ room: z.string().nullable() })),
});

/** The colours have no `#`. */
export const oldPaletteSchema = z.object({ name: z.string(), entries: z.array(z.string()) });

/** The settings the old app kept in `localStorage` under `household`. */
export const oldHouseholdSchema = z.object({
  state: z.object({
    lightOrders: z.record(z.string(), z.array(z.string())).default({}),
    lightAddresses: z.array(z.string()).default([]),
  }),
});
