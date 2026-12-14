/*
 * The looks, scenes, palettes and settings that the app before the rebuild kept on a phone, copied
 * once into the library. The copy changes nothing old, so the old app still finds its data.
 */
import { oldHouseholdSchema, oldPaletteSchema, oldSceneSchema } from '@illumigoon/schemas';
import type { LibraryService } from './library';

export type OldPhoneData = {
  /** The text of each file of the old library by path: `/home/.modulight/patches/Ember.json`. */
  readonly files: ReadonlyMap<string, string>;
  /** The text under `household` in `localStorage`. */
  readonly household: string | null;
};

const DONE = 'old-phone-data-imported';

const folderOf = (path: string) => /\/\.modulight\/([a-z]+)\//.exec(path)?.[1];
const fileNameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1);

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

async function copyScene(library: LibraryService, text: string) {
  const scene = oldSceneSchema.safeParse(parsed(text));
  if (!scene.success) return;
  const lights = scene.data.lights.map((light) => ({ ...light, room: light.room ?? '' }));
  const rooms = [...new Set(lights.map((light) => light.room))];
  const only = rooms.length === 1 ? rooms[0] : undefined;
  await library.saveScene({ name: scene.data.name, roomId: only === undefined || only === '' ? null : only, lights });
}

async function copyPalette(library: LibraryService, text: string) {
  const palette = oldPaletteSchema.safeParse(parsed(text));
  if (!palette.success) return;
  await library.savePalette(
    palette.data.name,
    palette.data.entries.map((entry) => `#${entry.replace(/^#/, '')}`),
  );
}

async function copyFile(library: LibraryService, path: string, text: string) {
  const folder = folderOf(path);
  if (folder === 'patches') await library.importLook(fileNameOf(path), text);
  if (folder === 'scenes') await copyScene(library, text);
  if (folder === 'palettes') await copyPalette(library, text);
}

async function copySettings(library: LibraryService, household: string | null) {
  const old = oldHouseholdSchema.safeParse(parsed(household ?? ''));
  if (!old.success) return;
  const now = await library.settings();
  await library.updateSettings({
    lightAddresses: [...new Set([...now.lightAddresses, ...old.data.state.lightAddresses])],
    lightOrders: { ...old.data.state.lightOrders, ...now.lightOrders },
  });
}

/** Copies the old data once. A file that is not what its folder says is left out. */
export async function importOldPhoneData(library: LibraryService, data: OldPhoneData): Promise<void> {
  if ((await library.store.read(DONE)) === true) return;
  for (const [path, text] of data.files) await copyFile(library, path, text).catch(() => undefined);
  await copySettings(library, data.household);
  await library.store.write(DONE, true);
}
