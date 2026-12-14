/*
 * The library: the looks, palettes and fragments that ship with the app, and what the household
 * saved. A light stores a look only up to 3800 bytes, so the app is where looks live.
 */
import {
  fragmentDocumentSchema,
  fragmentSchema,
  librarySchema,
  lookSchema,
  paletteSchema,
  patchDocumentSchema,
  presetSchema,
  sceneSchema,
  settingsSchema,
  type Animation,
  type Fragment,
  type Library,
  type Look,
  type Palette,
  type Preset,
  type ScheduleEntry,
  type Scene,
  type Settings,
  type SettingsChange,
} from '@illumigoon/schemas';
import type { z } from 'zod';
import type { FirmwareServer, Store } from './ports';
import shippedJson from './shipped/shipped.json' with { type: 'json' };

/** The firmware server of the house, where people publish looks. */
export const PUBLISHED_SERVER = 'https://lighting-firmware-server-wpht.onrender.com';

const shipped = librarySchema.pick({ looks: true, palettes: true, fragments: true }).parse(shippedJson);

/** One look that ships with the app, by id. */
export function shippedLook(id: string) {
  const look = shipped.looks.find((candidate) => candidate.id === id);
  if (!look) throw new Error(`No shipped look has the id ${id}`);
  return look;
}

export class LibraryError extends Error {}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '') || 'item';

let counter = 0;
/** An id that reads as the name, and stays unique when two things share a name. */
function newId(name: string) {
  counter += 1;
  return `${slug(name)}-${Date.now().toString(36)}${counter.toString(36)}`;
}

async function readAll<Schema extends z.ZodType>(store: Store, folder: string, schema: Schema) {
  const keys = await store.list(folder);
  const values = await Promise.all(keys.map((key) => store.read(key)));
  return values.flatMap((value) => {
    const parsed = schema.safeParse(value);
    return parsed.success ? [parsed.data] : [];
  });
}

/** A look file is a patch document, or a look that this app exported. */
function animationOfFile(text: string): { animation: Animation; name: string | undefined } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new LibraryError('The file is not a look: it is not JSON');
  }
  const exported = lookSchema.pick({ name: true, animation: true }).safeParse(raw);
  if (exported.success) return exported.data;
  const document = patchDocumentSchema.safeParse(raw);
  const hasLayers = document.success && Object.keys(document.data.layers).length > 0;
  if (!hasLayers) throw new LibraryError('The file is not a look: it has no layers');
  return { animation: { type: 'patch', params: document.data }, name: document.data.name };
}

export class LibraryService {
  constructor(
    readonly store: Store,
    private readonly firmware: FirmwareServer,
  ) {}

  async get(): Promise<Library> {
    const [looks, palettes, scenes, presets, fragments] = await Promise.all([
      readAll(this.store, 'looks', lookSchema),
      readAll(this.store, 'palettes', paletteSchema),
      readAll(this.store, 'scenes', sceneSchema),
      readAll(this.store, 'presets', presetSchema),
      readAll(this.store, 'fragments', fragmentSchema),
    ]);
    return {
      looks: [...looks, ...shipped.looks],
      palettes: [...palettes, ...shipped.palettes],
      scenes,
      presets,
      fragments: [...fragments, ...shipped.fragments],
    };
  }

  async saveLook(input: { id?: string | undefined; name: string; notes?: string | undefined; animation: Animation }): Promise<Look> {
    const id = input.id ?? newId(input.name);
    const animation =
      input.animation.type === 'patch'
        ? { ...input.animation, params: { ...input.animation.params, name: input.name } }
        : input.animation;
    const look: Look = { id, name: input.name, group: 'mine', animation, ...(input.notes ? { notes: input.notes } : {}) };
    await this.store.write(`looks/${id}`, look);
    return look;
  }

  async importLook(fileName: string, text: string): Promise<Look> {
    const { animation, name } = animationOfFile(text);
    return this.saveLook({ name: name ?? fileName.replace(/\.json$/i, ''), animation });
  }

  /** Copies the looks people published into Mine. Returns the looks that are new here. */
  async fetchPublished(): Promise<readonly Look[]> {
    const documents = await this.firmware.publishedLooks(PUBLISHED_SERVER);
    const mine = await readAll(this.store, 'looks', lookSchema);
    const known = new Set(mine.map(({ name }) => name));
    const added: Look[] = [];
    for (const raw of documents) {
      const document = patchDocumentSchema.safeParse(raw);
      const name = document.success ? document.data.name : undefined;
      if (!document.success || name === undefined || known.has(name)) continue;
      known.add(name);
      added.push(await this.saveLook({ name, animation: { type: 'patch', params: document.data } }));
    }
    return added;
  }

  async savePalette(name: string, colours: readonly string[]): Promise<Palette> {
    const palette: Palette = { id: newId(name), name, group: 'Mine', colours: [...colours] };
    await this.store.write(`palettes/${palette.id}`, palette);
    return palette;
  }

  async saveScene(input: Omit<Scene, 'id'> & { id?: string | undefined }): Promise<Scene> {
    const scene: Scene = { ...input, id: input.id ?? newId(input.name) };
    await this.store.write(`scenes/${scene.id}`, scene);
    return scene;
  }

  async savePreset(input: Omit<Preset, 'id'>): Promise<Preset> {
    const preset: Preset = { ...input, id: newId(input.name) };
    await this.store.write(`presets/${preset.id}`, preset);
    return preset;
  }

  async saveFragment(document: z.input<typeof fragmentDocumentSchema>): Promise<Fragment> {
    const parsed = fragmentDocumentSchema.parse(document);
    const fragment: Fragment = { id: newId(parsed.name), isMine: true, document: parsed };
    await this.store.write(`fragments/${fragment.id}`, fragment);
    return fragment;
  }

  /** Removes one thing the household saved. Shipped things have no key, so nothing happens to them. */
  async remove(folder: 'looks' | 'palettes' | 'scenes' | 'presets' | 'fragments', id: string) {
    await this.store.remove(`${folder}/${id}`);
  }

  /** Keeps a copy of the schedule of each light (LIFE-2107), so a light that loses it can get it back. */
  async backUpSchedules(schedules: ReadonlyMap<string, readonly ScheduleEntry[]>) {
    await Promise.all(
      [...schedules].map(([lightId, entries]) => this.store.write(`schedules/${lightId.toLowerCase()}`, { lightId, entries })),
    );
  }

  async settings(): Promise<Settings> {
    const parsed = settingsSchema.safeParse((await this.store.read('settings')) ?? {});
    return parsed.success ? parsed.data : settingsSchema.parse({});
  }

  async updateSettings(change: SettingsChange): Promise<Settings> {
    const given = Object.fromEntries(Object.entries(change).filter(([, value]) => value !== undefined));
    const next = settingsSchema.parse({ ...(await this.settings()), ...given });
    await this.store.write('settings', next);
    return next;
  }
}
