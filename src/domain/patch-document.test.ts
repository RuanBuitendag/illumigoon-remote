/* A look goes from the document a light plays to the form Build changes, and back, without loss. */
import { patchDocumentSchema } from '@illumigoon/schemas';
import { beforeAll, describe, expect, it } from 'vitest';
import { fakeBackend } from './in-page';
import { LIMITS } from './patch';
import { animationOfPatch, documentOfPatch, patchBytes, patchOfDocument } from './patch-document';
import { blankPatch, type EditPatch } from './patch-edit';

const written = (patch: EditPatch) => patchDocumentSchema.parse(documentOfPatch(patch));

describe('the looks that ship with the app', () => {
  let patches: readonly { readonly name: string; readonly patch: EditPatch }[];
  beforeAll(async () => {
    const backend = fakeBackend();
    const library = await backend.client.library.get.query();
    backend.stop();
    patches = library.looks
      .filter((look) => look.animation.type === 'patch')
      .map((look) => ({ name: look.name, patch: patchOfDocument(patchDocumentSchema.parse(look.animation.params)) }));
  });

  it('are all there', () => {
    expect(patches.length).toBeGreaterThanOrEqual(60);
  });

  it('are the same document after Build reads what it wrote and writes it again', () => {
    for (const { name, patch } of patches) {
      const first = written(patch);
      expect(written(patchOfDocument(first)), name).toEqual(first);
    }
  });

  it('keep their name, layers, movers and links when Build writes them', () => {
    for (const { name, patch } of patches) {
      const document = written(patch);
      expect(document.name, name).toBe(name);
      expect(Object.keys(document.layers), name).toHaveLength(patch.layers.length);
      expect(Object.keys(document.modulators), name).toHaveLength(patch.movers.length);
      expect(document.matrix, name).toHaveLength(patch.links.length);
    }
  });

  it('have no more layers, movers and links than a light can play', () => {
    for (const { name, patch } of patches) {
      expect(patch.layers.length, name).toBeLessThanOrEqual(LIMITS.layers);
      expect(patch.movers.length, name).toBeLessThanOrEqual(LIMITS.modulators);
      expect(patch.links.length, name).toBeLessThanOrEqual(LIMITS.rows);
    }
  });
});

describe('a new look', () => {
  it('goes to a light as a patch with one layer and its name', () => {
    const animation = animationOfPatch(blankPatch('First try', ['#ff2d95', '#3b5bff']));
    const document = patchDocumentSchema.parse(animation.params);
    expect(animation.type).toBe('patch');
    expect(document.name).toBe('First try');
    expect(Object.keys(document.layers)).toHaveLength(1);
    expect(patchBytes(blankPatch('First try', ['#ff2d95', '#3b5bff']))).toBeLessThan(LIMITS.saveBytes);
  });
});

describe('a dark colour', () => {
  it('goes to the light as set, with palette multipliers that do not lift it', () => {
    const patch = blankPatch('Dark', ['#300804', '#000000']);
    const layer = written(patch).layers['0'];
    expect(layer?.colour?.palette?.entries).toEqual(['300804', '000000']);
    expect(layer?.colour?.palette?.params).toMatchObject({ saturation: 1, value: 1 });
    expect(patchOfDocument(written(patch)).layers[0]?.colours).toEqual(['#300804', '#000000']);
  });

  it('reads a look saved with value 2 as the colour the light shows', () => {
    const patch = blankPatch('Old', ['#400000']);
    const document = written(patch);
    const layer = document.layers['0'];
    const old = { ...document, layers: { '0': { ...layer, colour: { ...layer?.colour, palette: { entries: ['400000'], params: { saturation: 2, value: 2 } } } } } };
    expect(patchOfDocument(patchDocumentSchema.parse(old)).layers[0]?.colours).toEqual(['#800000']);
  });
});
