/* The copy of what the app before the rebuild kept on a phone. All data here is made up. */
import { describe, expect, it } from 'vitest';
import { createApi, createFakeWorld, importOldPhoneData, shippedLook, type OldPhoneData } from '../src';

const breathe = shippedLook('breathe');
const sceneLight = { id: 'AA0000000001', name: 'Shelf', room: 'Den', is_on: true, brightness: 0.4, animation: breathe.animation };

const old = (): OldPhoneData => ({
  files: new Map([
    ['/home/.modulight/patches/Ember.json', JSON.stringify({ name: 'Ember', animation: breathe.animation })],
    ['/home/.modulight/patches/broken.json', 'not a look'],
    ['/home/.modulight/scenes/evening.json', JSON.stringify({ name: 'Evening', lights: [sceneLight] })],
    ['/home/.modulight/scenes/all.json', JSON.stringify({ name: 'All', lights: [sceneLight, { ...sceneLight, id: 'AA0000000002', room: null }] })],
    ['/home/.modulight/palettes/sea.json', JSON.stringify({ name: 'Sea', entries: ['0044ff', '#00ffcc'] })],
    ['/home/.modulight/published/Ember.json', JSON.stringify({ name: 'Ember', animation: breathe.animation })],
  ]),
  household: JSON.stringify({ state: { lightAddresses: ['10.0.0.9'], lightOrders: { Den: ['AA0000000001'] }, scenes: [] } }),
});

const library = () => createApi(createFakeWorld({ lights: [] })).library;
async function mine(from: ReturnType<typeof library>) {
  const { looks } = await from.get();
  return looks.filter((look) => look.group === 'mine');
}

describe('the copy of the old phone data', () => {
  it('copies the looks, and leaves out a file that is not a look', async () => {
    const target = library();
    await importOldPhoneData(target, old());
    const looks = await mine(target);
    expect(looks.map((look) => look.name)).toEqual(['Ember']);
  });

  it('copies a scene of one room to that room, and a scene of more to the house', async () => {
    const target = library();
    await importOldPhoneData(target, old());
    const { scenes } = await target.get();
    const pairs = scenes.map((scene) => [scene.name, scene.roomId]);
    expect(pairs.toSorted((a, b) => String(a[0]).localeCompare(String(b[0])))).toEqual([
      ['All', null],
      ['Evening', 'Den'],
    ]);
  });

  it('copies a palette with a # on each colour', async () => {
    const target = library();
    await importOldPhoneData(target, old());
    const { palettes } = await target.get();
    expect(palettes.find((palette) => palette.name === 'Sea')?.colours).toEqual(['#0044ff', '#00ffcc']);
  });

  it('keeps the lights added by address and the order of the lights', async () => {
    const target = library();
    await target.updateSettings({ lightAddresses: ['10.0.0.4'] });
    await importOldPhoneData(target, old());
    const settings = await target.settings();
    expect(settings.lightAddresses).toEqual(['10.0.0.4', '10.0.0.9']);
    expect(settings.lightOrders).toEqual({ Den: ['AA0000000001'] });
  });

  it('copies only once', async () => {
    const target = library();
    await importOldPhoneData(target, old());
    await importOldPhoneData(target, old());
    expect(await mine(target)).toHaveLength(1);
  });

  it('copies nothing from a phone with no old data', async () => {
    const target = library();
    await importOldPhoneData(target, { files: new Map(), household: null });
    expect(await mine(target)).toHaveLength(0);
    const { scenes } = await target.get();
    expect(scenes).toHaveLength(0);
  });
});
