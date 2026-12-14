/*
 * The contract of the API: every procedure of the router does its work on the fake lights, and it
 * does the same work in the page (the iPhone) and over HTTP (the laptop). A procedure without a
 * case here fails the last test.
 */
import { describe, expect, it } from 'vitest';
import type { HouseEvent, SoundLevel } from '@illumigoon/schemas';
import { appRouter, shippedLook } from '../src';
import { fakeLight, HOUR, lightOf, near, SHELF, startHarness, TRANSPORTS, until, type Harness } from './transports';

const COUNTER = 'AA0000000006';
const NEW_LIGHT = 'BB0000000001';

const received = (harness: Harness, id: string, type: string) => fakeLight(harness, id).received.some((message) => message.type === type);
const breathe = () => shippedLook('breathe').animation;

type Case = (harness: Harness) => Promise<void>;

const CASES: Readonly<Record<string, Case>> = {
  'house.get': async ({ client }) => {
    const house = await client.house.get.query();
    expect(house.lights).toHaveLength(7);
    expect(house.newLights).toEqual([{ mac: NEW_LIGHT, relayId: SHELF }]);
  },
  'house.watch': async ({ client }) => {
    const events: HouseEvent[] = [];
    const subscription = client.house.watch.subscribe(undefined, { onData: (event) => events.push(event) });
    await until(() => events.some((event) => event.kind === 'house' && event.house.lights.length === 7), 'the stream sends the house');
    subscription.unsubscribe();
  },
  'lights.change': async (harness) => {
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { is_on: false, brightness: 0.25 } }] });
    await until(() => !fakeLight(harness, SHELF).isOn && near(fakeLight(harness, SHELF).brightness, 0.25), 'the light is off at a quarter');
  },
  'lights.setValues': async (harness) => {
    await harness.client.lights.setValues.mutate({ ids: [COUNTER], values: { speed: 0.9 } });
    await until(() => near(Number(fakeLight(harness, COUNTER).animation.params['speed']), 0.9), 'the light plays at the new speed');
  },
  'lights.find': async (harness) => {
    await harness.client.lights.find.mutate({ ids: [SHELF], isOn: true });
    await until(() => fakeLight(harness, SHELF).flashing.has(SHELF), 'the light flashes');
    await harness.client.lights.find.mutate({ ids: [SHELF], isOn: false });
    await until(() => !fakeLight(harness, SHELF).flashing.has(SHELF), 'the light stops');
  },
  'lights.rename': async (harness) => {
    await harness.client.lights.rename.mutate({ id: SHELF, name: 'Ledge' });
    await until(() => fakeLight(harness, SHELF).name === 'Ledge', 'the light has its new name');
  },
  'lights.setRoom': async (harness) => {
    await harness.client.lights.setRoom.mutate({ id: SHELF, roomId: 'Hall' });
    await until(() => fakeLight(harness, SHELF).roomId === 'Hall', 'the light is in the new room');
  },
  'lights.setPlaces': async (harness) => {
    await harness.client.lights.setPlaces.mutate({ places: [{ id: SHELF, slot: 2, count: 4 }] });
    await until(() => fakeLight(harness, SHELF).roomSlot === 2 && fakeLight(harness, SHELF).roomCount === 4, 'the light has its place');
  },
  'lights.setTransition': async (harness) => {
    await harness.client.lights.setTransition.mutate({ ids: [SHELF], id: 'wipe', ms: 900 });
    await until(() => fakeLight(harness, SHELF).transition.id === 'wipe' && fakeLight(harness, SHELF).transition.ms === 900, 'the light has the transition');
  },
  'lights.setAutoUpdate': async (harness) => {
    await harness.client.lights.setAutoUpdate.mutate({ ids: [SHELF], isOn: false });
    await until(() => !fakeLight(harness, SHELF).otaAuto, 'the light does not update by itself');
  },
  'lights.update': async (harness) => {
    await harness.client.lights.update.mutate({ ids: [SHELF] });
    await until(() => received(harness, SHELF, 'ota_check'), 'the light looks for an update');
  },
  'lights.restart': async (harness) => {
    await harness.client.lights.restart.mutate({ id: SHELF });
    await until(() => received(harness, SHELF, 'device_reboot'), 'the light restarts');
  },
  'lights.lock': async (harness) => {
    await harness.client.lights.lock.mutate({ ids: [SHELF], until: Date.now() + HOUR, password: 'a made-up password' });
    await until(() => fakeLight(harness, SHELF).lockedBy !== '', 'the light is locked');
    const light = await lightOf(harness, SHELF);
    expect(light?.lock?.isMine).toBe(true);
  },
  'lights.unlock': async (harness) => {
    await harness.client.lights.lock.mutate({ ids: [SHELF], until: Date.now() + HOUR, password: 'a made-up password' });
    await until(() => fakeLight(harness, SHELF).lockedBy !== '', 'the light is locked');
    await harness.client.lights.unlock.mutate({ ids: [SHELF] });
    await until(() => fakeLight(harness, SHELF).lockedBy === '', 'the light is open again');
  },
  'lights.lockNightly': async (harness) => {
    await harness.client.lights.lockNightly.mutate({ ids: [SHELF], window: { start: 1320, end: 360 }, password: 'a made-up password' });
    await until(() => fakeLight(harness, SHELF).nightlyLock?.start === 1320, 'the light locks each night');
  },
  'lights.saveSchedule': async (harness) => {
    const entry = { id: 'evening001', at: 1080, days: 127, state: { is_on: true, brightness: 0.4 }, enabled: true };
    await harness.client.lights.saveSchedule.mutate({ ids: [COUNTER], entry });
    await until(() => fakeLight(harness, COUNTER).schedule.some(({ id }) => id === 'evening001'), 'the light keeps the time');
    const backup = await harness.world.store.read(`schedules/${COUNTER.toLowerCase()}`);
    expect(JSON.stringify(backup)).toContain(`"lightId":"${COUNTER}"`);
    expect(JSON.stringify(backup)).toContain('"id":"evening001"');
  },
  'lights.removeSchedule': async (harness) => {
    await harness.client.lights.removeSchedule.mutate({ ids: [COUNTER], entryId: 'wakeup0001' });
    await until(() => fakeLight(harness, COUNTER).schedule.length === 0, 'the light dropped the time');
  },
  'lights.search': async ({ client }) => {
    await client.lights.search.mutate();
    const house = await client.house.get.query();
    expect(house.isSearching).toBe(true);
  },
  'lights.forget': async (harness) => {
    await harness.client.lights.forget.mutate({ id: SHELF });
    expect(await lightOf(harness, SHELF)).toBeUndefined();
  },
  'lights.addByAddress': async (harness) => {
    await harness.client.lights.forget.mutate({ id: SHELF });
    await harness.client.lights.addByAddress.mutate({ address: '10.0.0.1' });
    await until(async () => {
      const light = await lightOf(harness, SHELF);
      return light?.isOnline === true;
    }, 'the light is back');
  },
  'lights.flashNew': async (harness) => {
    await harness.client.lights.flashNew.mutate({ mac: NEW_LIGHT, relayId: SHELF, isOn: true });
    await until(() => fakeLight(harness, SHELF).flashing.has(NEW_LIGHT), 'the new light flashes');
  },
  'lights.provision': async (harness) => {
    await harness.client.lights.provision.mutate({ mac: NEW_LIGHT, relayId: SHELF, name: 'Lamp', roomId: 'Hall' });
    await until(async () => {
      const light = await lightOf(harness, NEW_LIGHT);
      return light?.name === 'Lamp';
    }, 'the new light joins the house');
    const house = await harness.client.house.get.query();
    expect(house.newLights).toEqual([]);
  },
  'lights.sound': async ({ client }) => {
    const levels: SoundLevel[] = [];
    const subscription = client.lights.sound.subscribe({ lightId: SHELF }, { onData: (level) => levels.push(level) });
    await until(() => levels.length > 0, 'the light says what it hears');
    subscription.unsubscribe();
    expect(levels[0]?.lightId).toBe(SHELF);
    expect(levels[0]?.level).toBeGreaterThan(0);
  },
  'library.get': async ({ client }) => {
    const library = await client.library.get.query();
    expect(library.looks.length).toBeGreaterThanOrEqual(60);
    expect(library.palettes.length).toBeGreaterThan(0);
  },
  'library.saveLook': async ({ client }) => {
    const saved = await client.library.saveLook.mutate({ name: 'Slow breath', animation: breathe() });
    expect(saved.group).toBe('mine');
    const library = await client.library.get.query();
    expect(library.looks.find(({ id }) => id === saved.id)?.name).toBe('Slow breath');
  },
  'library.importLook': async ({ client }) => {
    const text = JSON.stringify({ ...breathe().params, name: 'From a file' });
    const saved = await client.library.importLook.mutate({ fileName: 'a-look.json', text });
    expect(saved.name).toBe('From a file');
    expect(saved.animation.type).toBe('patch');
  },
  'library.fetchPublished': async ({ client }) => {
    const added = await client.library.fetchPublished.mutate();
    expect(added.map(({ name }) => name)).toEqual(['Harbour light']);
    expect(await client.library.fetchPublished.mutate()).toEqual([]);
  },
  'library.deleteLook': async ({ client }) => {
    const saved = await client.library.saveLook.mutate({ name: 'Slow breath', animation: breathe() });
    await client.library.deleteLook.mutate({ id: saved.id });
    const library = await client.library.get.query();
    expect(library.looks.some(({ id }) => id === saved.id)).toBe(false);
  },
  'library.savePalette': async ({ client }) => {
    const saved = await client.library.savePalette.mutate({ name: 'Pool', colours: ['#00e5ff', '#1b3bff'] });
    const library = await client.library.get.query();
    expect(library.palettes.find(({ id }) => id === saved.id)?.colours).toEqual(['#00e5ff', '#1b3bff']);
  },
  'library.deletePalette': async ({ client }) => {
    const saved = await client.library.savePalette.mutate({ name: 'Pool', colours: ['#00e5ff', '#1b3bff'] });
    await client.library.deletePalette.mutate({ id: saved.id });
    const library = await client.library.get.query();
    expect(library.palettes.some(({ id }) => id === saved.id)).toBe(false);
  },
  'library.saveScene': async ({ client }) => {
    const lights = [{ id: SHELF, name: 'Shelf', room: 'Lounge', is_on: true, brightness: 0.3, animation: breathe() }];
    const saved = await client.library.saveScene.mutate({ name: 'Film', roomId: 'Lounge', lights });
    const library = await client.library.get.query();
    expect(library.scenes.find(({ id }) => id === saved.id)?.lights[0]?.brightness).toBeCloseTo(0.3);
  },
  'library.deleteScene': async ({ client }) => {
    const saved = await client.library.saveScene.mutate({ name: 'Film', roomId: null, lights: [] });
    await client.library.deleteScene.mutate({ id: saved.id });
    const library = await client.library.get.query();
    expect(library.scenes.some(({ id }) => id === saved.id)).toBe(false);
  },
  'library.savePreset': async ({ client }) => {
    const saved = await client.library.savePreset.mutate({ name: 'Calm', lookName: 'Aurora', values: { speed: 0.2 } });
    const library = await client.library.get.query();
    expect(library.presets.find(({ id }) => id === saved.id)?.values).toEqual({ speed: 0.2 });
  },
  'library.deletePreset': async ({ client }) => {
    const saved = await client.library.savePreset.mutate({ name: 'Calm', lookName: 'Aurora', values: { speed: 0.2 } });
    await client.library.deletePreset.mutate({ id: saved.id });
    const library = await client.library.get.query();
    expect(library.presets.some(({ id }) => id === saved.id)).toBe(false);
  },
  'library.saveFragment': async ({ client }) => {
    const document = { fragment: 'layer', name: 'Slow drift', layers: {}, modulators: {}, matrix: [] };
    const saved = await client.library.saveFragment.mutate({ document });
    expect(saved.isMine).toBe(true);
    const library = await client.library.get.query();
    expect(library.fragments.find(({ id }) => id === saved.id)?.document.name).toBe('Slow drift');
  },
  'library.deleteFragment': async ({ client }) => {
    const document = { fragment: 'layer', name: 'Slow drift', layers: {}, modulators: {}, matrix: [] };
    const saved = await client.library.saveFragment.mutate({ document });
    await client.library.deleteFragment.mutate({ id: saved.id });
    const library = await client.library.get.query();
    expect(library.fragments.some(({ id }) => id === saved.id)).toBe(false);
  },
  'settings.get': async ({ client }) => {
    expect(await client.settings.get.query()).toEqual({ roomNames: {}, roomOrder: [], lightOrders: {}, recentLooks: {}, lightAddresses: [] });
  },
  'settings.update': async ({ client }) => {
    await client.settings.update.mutate({ roomOrder: ['Study', 'Lounge'] });
    const after = await client.settings.update.mutate({ lightAddresses: ['10.0.0.9'] });
    expect(after.roomOrder).toEqual(['Study', 'Lounge']);
    const kept = await client.settings.get.query();
    expect(kept.lightAddresses).toEqual(['10.0.0.9']);
  },
};

const isReady = async ({ client }: Harness) => {
  const house = await client.house.get.query();
  return house.lights.length === 7 && house.lights.every((light) => light.isOnline && light.roomId !== '') && house.newLights.length === 1;
};

// Each case has its own house, so the cases of one transport run at the same time.
describe.each(TRANSPORTS)('the contract of the API %s', (transport) => {
  it.concurrent.each(Object.keys(CASES))('%s', async (name) => {
    const harness = await startHarness(transport);
    try {
      await until(() => isReady(harness), 'the house is ready');
      await CASES[name]?.(harness);
    } finally {
      await harness.close();
    }
  });
});

describe('the contract', () => {
  it('has a case for every procedure of the router', () => {
    const procedures = Object.keys(appRouter._def.procedures).toSorted((a, b) => a.localeCompare(b));
    expect(Object.keys(CASES).toSorted((a, b) => a.localeCompare(b))).toEqual(procedures);
  });
});
