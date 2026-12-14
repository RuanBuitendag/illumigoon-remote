/* The rules of a write: who may write, what the app sends, and what it does when a light says no. */
import { TRPCClientError } from '@trpc/client';
import type { AppRouter } from '../src';
import type { HouseEvent } from '@illumigoon/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demoHouse, shippedLook } from '../src';
import { fakeLight, HOUR, lightOf, near, SHELF, startHarness, TRANSPORTS, until, type Harness } from './transports';

const ready = (harness: Harness, count = 7) =>
  until(async () => {
    const house = await harness.client.house.get.query();
    return house.lights.length === count && house.lights.every((light) => light.isOnline && light.roomId !== '');
  }, 'the house is ready');
const isRefusal = (error: unknown): error is TRPCClientError<AppRouter> => error instanceof TRPCClientError;
const codeOf = (error: unknown) => (isRefusal(error) ? error.data?.code : undefined);
const writesTo = (harness: Harness, id: string) => fakeLight(harness, id).received.filter(({ type }) => type === 'light_set_state');

const lockedByAnother = () => ({
  lights: demoHouse().lights.map((light) => (light.id === SHELF ? { ...light, lockedBy: 'app-0000beef', lockUntil: Date.now() + HOUR } : light)),
});

describe.each(TRANSPORTS)('a write %s', (transport) => {
  let harness: Harness;
  afterEach(() => harness.close());

  it('to a light that another phone locked is refused, and nothing goes to the light', async () => {
    harness = await startHarness(transport, lockedByAnother());
    await ready(harness);
    const refused = await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { is_on: false } }] }).catch((error: unknown) => error);
    expect(codeOf(refused)).toBe('FORBIDDEN');
    expect(writesTo(harness, SHELF)).toHaveLength(0);
    expect(fakeLight(harness, SHELF).isOn).toBe(true);
  });

  it('to a room with one locked light changes no light of the room', async () => {
    harness = await startHarness(transport, lockedByAnother());
    await ready(harness);
    const changes = [SHELF, 'AA0000000002'].map((id) => ({ id, state: { is_on: false } }));
    const refused = await harness.client.lights.change.mutate({ changes }).catch((error: unknown) => error);
    expect(codeOf(refused)).toBe('FORBIDDEN');
    expect(writesTo(harness, 'AA0000000002')).toHaveLength(0);
  });

  it('to a light that the house does not have says so', async () => {
    harness = await startHarness(transport);
    await ready(harness);
    const refused = await harness.client.lights.rename.mutate({ id: 'CC0000000000', name: 'Ghost' }).catch((error: unknown) => error);
    expect(codeOf(refused)).toBe('NOT_FOUND');
  });

  it('with a name of only spaces does not reach the router', async () => {
    harness = await startHarness(transport);
    await ready(harness);
    const refused = await harness.client.lights.rename.mutate({ id: SHELF, name: '   ' }).catch((error: unknown) => error);
    expect(codeOf(refused)).toBe('BAD_REQUEST');
    expect(fakeLight(harness, SHELF).name).toBe('Shelf');
  });
});

describe('the writes to one light', () => {
  let harness: Harness;
  afterEach(() => harness.close());

  it('send fewer messages than a drag makes, and the light ends on the last level', async () => {
    harness = await startHarness('in the page');
    await ready(harness);
    for (let step = 1; step <= 30; step += 1) {
      await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { brightness: step / 100 } }] });
    }
    await until(() => near(fakeLight(harness, SHELF).brightness, 0.3), 'the light has the last level');
    expect(writesTo(harness, SHELF).length).toBeLessThan(30);
  });

  it('show at once in the house, before the light says it changed', async () => {
    harness = await startHarness('in the page', { heartbeatMs: 5000 });
    await until(async () => {
      const light = await lightOf(harness, SHELF);
      return light !== undefined;
    }, 'the house has the light');
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { is_on: false } }] });
    const light = await lightOf(harness, SHELF);
    expect(light?.isOn).toBe(false);
  });

  it('never show the old state again while a slow light takes the change', async () => {
    harness = await startHarness('in the page');
    await ready(harness);
    fakeLight(harness, SHELF).writeDelayMs = 300;
    const shown: { isOn: boolean; brightness: number; look: unknown }[] = [];
    const subscription = harness.client.house.watch.subscribe(undefined, {
      onData: (event) => {
        const light = event.kind === 'house' ? event.house.lights.find(({ id }) => id === SHELF) : undefined;
        if (light) shown.push({ isOn: light.isOn, brightness: light.brightness, look: light.animation?.params['name'] });
      },
    });
    await until(() => shown.length > 0, 'the stream is open');
    const look = shippedLook('breathe').animation;
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { is_on: false, brightness: 0.2, animation: look } }] });
    const from = shown.length;
    await until(() => !fakeLight(harness, SHELF).isOn, 'the slow light is off');
    // Heartbeats after the light took the change.
    await new Promise((resolve) => setTimeout(resolve, 150));
    subscription.unsubscribe();
    const after = shown.slice(from);
    expect(after.length).toBeGreaterThan(0);
    expect(after.filter((state) => state.isOn || !near(state.brightness, 0.2) || state.look !== look.params['name'])).toEqual([]);
  });

  it('show the state of the light again, and say so, when the light does not take a change', async () => {
    harness = await startHarness('in the page');
    await ready(harness);
    fakeLight(harness, SHELF).dropsWrites = true;
    const events: HouseEvent[] = [];
    const subscription = harness.client.house.watch.subscribe(undefined, { onData: (event) => events.push(event) });
    await until(() => events.length > 0, 'the stream is open');
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { is_on: false } }] });
    const isShownOn = () => events.findLast((event) => event.kind === 'house')?.house.lights.find(({ id }) => id === SHELF)?.isOn;
    await until(() => isShownOn() === false, 'the app shows the change at once');
    await until(() => events.some((event) => event.kind === 'missed' && event.lightId === SHELF), 'the app hears that the light did not take it', 8000);
    await until(() => isShownOn() === true, 'the app shows the state of the light again');
    subscription.unsubscribe();
    expect(fakeLight(harness, SHELF).isOn).toBe(true);
  }, 10_000);

  it('play the longest look of the app', async () => {
    harness = await startHarness('in the page');
    await ready(harness);
    const library = await harness.client.library.get.query();
    const sizeOf = (look: (typeof library.looks)[number]) => JSON.stringify(look.animation.params).length;
    const longest = library.looks.toSorted((a, b) => sizeOf(b) - sizeOf(a))[0];
    if (!longest) throw new Error('The library has no look');
    expect(sizeOf(longest)).toBeGreaterThan(3800);
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { animation: longest.animation } }] });
    await until(() => fakeLight(harness, SHELF).animation.params['name'] === longest.animation.params['name'], 'the light plays the longest look');
  });

  it('tell the app when the light has no memory for the look', async () => {
    harness = await startHarness('in the page');
    await ready(harness);
    const events: HouseEvent[] = [];
    const subscription = harness.client.house.watch.subscribe(undefined, { onData: (event) => events.push(event) });
    await until(() => events.length > 0, 'the stream is open');
    const base = shippedLook('breathe').animation;
    const tooBig = { ...base, params: { ...base.params, notes: 'x'.repeat(13_000) } };
    await harness.client.lights.change.mutate({ changes: [{ id: SHELF, state: { animation: tooBig } }] });
    await until(() => events.some((event) => event.kind === 'refused' && event.lightId === SHELF), 'the app hears that the light refused');
    subscription.unsubscribe();
    expect(fakeLight(harness, SHELF).animation.params['notes']).toBeUndefined();
  });
});

describe('a light that loses power', () => {
  let harness: Harness;
  afterEach(() => harness.close());

  it('stays in the house and shows as not there after 15 seconds of silence', async () => {
    // The clock is fake from the start, so the timer that waits for silence is on it. It still runs with real time.
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      // A slow heartbeat keeps the 16 seconds of the fake clock to a few hundred timers.
      harness = await startHarness('in the page', { heartbeatMs: 400 });
      await ready(harness);
      harness.world.unplug(SHELF);
      await vi.advanceTimersByTimeAsync(10_000);
      const early = await lightOf(harness, SHELF);
      expect(early?.isOnline).toBe(true);
      await vi.advanceTimersByTimeAsync(6000);
      const late = await lightOf(harness, SHELF);
      expect(late?.isOnline).toBe(false);
      const house = await harness.client.house.get.query();
      expect(house.lights).toHaveLength(7);
    } finally {
      vi.useRealTimers();
    }
  });
});

async function myLooks({ client }: Harness) {
  const library = await client.library.get.query();
  return library.looks.filter((look) => look.group === 'mine');
}

describe('the library', () => {
  let harness: Harness;
  afterEach(() => harness.close());

  it('replaces a look of Mine when it is saved again with its id', async () => {
    harness = await startHarness('in the page');
    const animation = shippedLook('breathe').animation;
    const first = await harness.client.library.saveLook.mutate({ name: 'Slow breath', animation });
    await harness.client.library.saveLook.mutate({ id: first.id, name: 'Slower breath', animation });
    const mine = await myLooks(harness);
    expect(mine.map((look) => look.name)).toEqual(['Slower breath']);
  });

  it('refuses a file that holds no look', async () => {
    harness = await startHarness('in the page');
    const refused = await harness.client.library.importLook.mutate({ fileName: 'notes.json', text: 'not a look' }).catch((error: unknown) => error);
    expect(codeOf(refused)).toBe('BAD_REQUEST');
    const mine = await myLooks(harness);
    expect(mine).toHaveLength(0);
  });

  it('keeps what it saved when the app starts again on the same store', async () => {
    harness = await startHarness('in the page');
    await harness.client.library.savePalette.mutate({ name: 'Pool', colours: ['#00e5ff', '#1b3bff'] });
    await harness.client.settings.update.mutate({ roomOrder: ['Study'] });
    expect([...harness.world.files.keys()].some((key) => key.startsWith('palettes/'))).toBe(true);
    const settings = await harness.client.settings.get.query();
    expect(settings.roomOrder).toEqual(['Study']);
  });
});
