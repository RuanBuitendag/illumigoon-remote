/* The view of the house, from what the API of the fake lights gives. */
import type { House, Library, Settings } from '@illumigoon/schemas';
import { beforeAll, describe, expect, it } from 'vitest';
import { viewOfHouse } from './house-view';
import { demoHouse, fakeBackend, type FakeWorldOptions } from './in-page';
import { lightsOfTarget, nameOfTarget, playOfTarget, reachable, WHOLE_HOUSE } from './target';
import { withChanges, withLight, withSettings, withoutItem } from './optimistic';

type Loaded = { readonly house: House; readonly library: Library; readonly settings: Settings };

const HOUR = 60 * 60 * 1000;

/** Starts the API on fake lights, waits until every light has said where it is, and reads all of it. */
async function load(options: FakeWorldOptions = demoHouse(), isSettled: (house: House) => boolean = () => true): Promise<Loaded> {
  const backend = fakeBackend({ ...options, heartbeatMs: 20 });
  try {
    for (let tries = 0; tries < 200; tries += 1) {
      const house = await backend.client.house.get.query();
      const isReady = house.lights.length === options.lights.length && house.lights.every((light) => light.isOnline && light.roomId !== '' && light.animation !== null);
      if (isReady && isSettled(house)) return { house, library: await backend.client.library.get.query(), settings: await backend.client.settings.get.query() };
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    throw new Error('The fake house did not get ready');
  } finally {
    backend.stop();
  }
}

describe('the view of the house', () => {
  let loaded: Loaded;
  const view = (settings: Partial<Settings> = {}, now = Date.now()) => viewOfHouse(loaded.house, loaded.library, { ...loaded.settings, ...settings }, now);
  beforeAll(async () => {
    // The update server and the times of a light come some messages after its state.
    loaded = await load(demoHouse(), ({ lights }) => lights.some((light) => light.updateVersion !== null) && lights.some((light) => light.schedule.length > 0));
  });

  it('lists the rooms by name, and the lights of a room by name', () => {
    expect(view().rooms.map((room) => room.name)).toEqual(['Bedroom', 'Kitchen', 'Lounge', 'Study']);
    expect(lightsOfTarget(view(), { roomId: 'Lounge', lightId: null }).map((light) => light.name)).toEqual(['Shelf', 'Sofa', 'Window']);
  });

  it('puts the rooms and the lights in the order that the household chose', () => {
    const ordered = view({ roomOrder: ['Study', 'Lounge'], lightOrders: { Lounge: ['AA0000000003'] } });
    expect(ordered.rooms.map((room) => room.name)).toEqual(['Study', 'Lounge', 'Bedroom', 'Kitchen']);
    expect(lightsOfTarget(ordered, { roomId: 'Lounge', lightId: null }).map((light) => light.name)).toEqual(['Sofa', 'Shelf', 'Window']);
  });

  it('keeps a room without a light out of the rooms to press, and in the rooms to move a light to', () => {
    const withAttic = view({ roomOrder: ['Attic'] });
    expect(withAttic.rooms.some((room) => room.id === 'Attic')).toBe(false);
    expect(withAttic.allRooms.some((room) => room.id === 'Attic')).toBe(true);
  });

  it('gives a light without a room a room with a name', () => {
    const house = withLight(loaded.house, 'AA0000000004', { roomId: '' });
    const rooms = viewOfHouse(house, loaded.library, loaded.settings, Date.now()).rooms;
    expect(rooms.find((room) => room.id === '')?.name).toBe('No room');
  });

  it('says what a room plays, with its level from 0 to 100', () => {
    const lounge = view().plays['Lounge'];
    expect(lounge?.look.name).toBe('Lava lamp');
    expect(lounge?.on).toBe(true);
    expect(lounge?.level).toBe(80);
    expect(view().plays['Study']?.on).toBe(false);
  });

  it('says what one light plays when it differs from its room', () => {
    expect(view().lightPlays['AA0000000003']?.look.name).toBe('Breathe');
    expect(playOfTarget(view(), { roomId: 'Lounge', lightId: 'AA0000000003' })?.level).toBe(50);
  });

  it('shows the house as on when one room is on', () => {
    expect(playOfTarget(view(), WHOLE_HOUSE)?.on).toBe(true);
  });

  it('marks the light that waits for an update, and the lights that play layers', () => {
    const lights = new Map(view().lights.map((light) => [light.name, light]));
    expect(lights.get('Bed')?.updateVersion).toBe('1.2.478');
    expect(lights.get('Shelf')?.updateVersion).toBeNull();
    expect(lights.get('Shelf')?.playsPatches).toBe(true);
    expect(lights.get('Counter')?.playsPatches).toBe(false);
    expect(lights.get('Counter')?.keepsSchedules).toBe(true);
  });

  it('shows the time that a light keeps, with the days it runs', () => {
    const [wakeUp] = view().schedules;
    expect(wakeUp).toMatchObject({ roomId: 'Kitchen', kind: 'on', at: '06:30', days: [1, 2, 3, 4, 5], paused: false });
  });

  it('names a target as a person says it', () => {
    expect(nameOfTarget(view(), WHOLE_HOUSE)).toBe('the house');
    expect(nameOfTarget(view(), { roomId: 'Lounge', lightId: null })).toBe('Lounge');
    expect(nameOfTarget(view(), { roomId: 'Lounge', lightId: 'AA0000000002' })).toBe('Window');
  });

  it('leaves a light that does not answer out of what a change can reach', () => {
    const house = withLight(loaded.house, 'AA0000000002', { isOnline: false });
    const silent = viewOfHouse(house, loaded.library, loaded.settings, Date.now());
    const lounge = { roomId: 'Lounge', lightId: null };
    expect(lightsOfTarget(silent, lounge)).toHaveLength(3);
    expect(reachable(silent, lounge).map((light) => light.name)).toEqual(['Shelf', 'Sofa']);
  });
});

const lockedHouse = (): FakeWorldOptions => ({
  ...demoHouse(),
  lights: demoHouse().lights.map((light) => (light.roomId === 'Lounge' ? { ...light, lockedBy: 'app-0000beef', lockUntil: Date.now() + 2 * HOUR } : light)),
});

describe('a lock of another phone', () => {
  it('shows on the room while it runs, and not after it ended', async () => {
    const { house, library, settings } = await load(lockedHouse());
    const during = viewOfHouse(house, library, settings, Date.now());
    expect(during.locks['Lounge']?.isMine).toBe(false);
    expect(during.locks['Kitchen']).toBeUndefined();
    const after = viewOfHouse(house, library, settings, Date.now() + 3 * HOUR);
    expect(after.locks['Lounge']).toBeUndefined();
  });
});

describe('a change that shows before the light answers', () => {
  let loaded: Loaded;
  beforeAll(async () => {
    loaded = await load();
  });

  it('changes only the lights that the change names', () => {
    const next = withChanges(loaded.house, [{ id: 'AA0000000001', state: { is_on: false, brightness: 0.1 } }]);
    const byId = new Map(next.lights.map((light) => [light.id, light]));
    expect(byId.get('AA0000000001')).toMatchObject({ isOn: false, brightness: 0.1 });
    expect(byId.get('AA0000000002')).toMatchObject({ isOn: true, brightness: 0.8 });
  });

  it('keeps the settings that a change does not name', () => {
    const before: Settings = { ...loaded.settings, roomOrder: ['Study'], lightAddresses: ['10.0.0.9'] };
    expect(withSettings(before, { roomOrder: ['Lounge'] })).toMatchObject({ roomOrder: ['Lounge'], lightAddresses: ['10.0.0.9'] });
  });

  it('takes one item out of one folder of the library', () => {
    const [first] = loaded.library.palettes;
    if (!first) throw new Error('The library has no palette');
    const next = withoutItem(loaded.library, 'palettes', first.id);
    expect(next.palettes).toHaveLength(loaded.library.palettes.length - 1);
    expect(next.looks).toHaveLength(loaded.library.looks.length);
  });
});
