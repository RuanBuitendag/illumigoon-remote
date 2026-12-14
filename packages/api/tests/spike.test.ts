/* The spike of LIFE-2085: one call and one subscription work the same over both transports. */
import { afterEach, describe, expect, it } from 'vitest';
import type { HouseEvent } from '@illumigoon/schemas';
import { startHarness, TRANSPORTS, until, type Harness } from './transports';

describe.each(TRANSPORTS)('the router %s', (transport) => {
  let harness: Harness;
  afterEach(() => harness.close());

  it('answers a call', async () => {
    harness = await startHarness(transport);
    await until(async () => {
      const now = await harness.client.house.get.query();
      return now.lights.length === 7;
    }, 'seven lights answer');
    const house = await harness.client.house.get.query();
    expect(house.lights.map(({ name }) => name).toSorted((a, b) => a.localeCompare(b))).toEqual(['Bed', 'Counter', 'Cupboard', 'Desk', 'Shelf', 'Sofa', 'Window']);
  });

  it('streams the house when a light changes', async () => {
    harness = await startHarness(transport);
    const events: HouseEvent[] = [];
    const subscription = harness.client.house.watch.subscribe(undefined, { onData: (event) => events.push(event) });
    await until(() => events.length > 0, 'the first event arrives');
    await until(async () => {
      const now = await harness.client.house.get.query();
      return now.lights.length === 7;
    }, 'seven lights answer');
    await harness.client.lights.change.mutate({ changes: [{ id: 'AA0000000001', state: { brightness: 0.25 } }] });
    const shelfLevel = () => {
      const last = events.at(-1);
      return last?.kind === 'house' ? last.house.lights.find(({ id }) => id === 'AA0000000001')?.brightness : undefined;
    };
    await until(() => shelfLevel() === 0.25, 'the stream shows the new level');
    expect([...harness.world.lights.values()].find(({ id }) => id === 'AA0000000001')?.brightness).toBe(0.25);
    subscription.unsubscribe();
  });
});
