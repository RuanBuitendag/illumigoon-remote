/* What the API reads from a light when it connects, and how gently it reads. */
import { afterEach, describe, expect, it } from 'vitest';
import type { Light } from '@illumigoon/schemas';
import { startHarness, until, type Harness } from './transports';

describe('the reads on connect', () => {
  let harness: Harness;
  afterEach(() => harness.close());

  const lightNamed = async (name: string) => {
    const house = await harness.client.house.get.query();
    return house.lights.find((light) => light.name === name);
  };
  /** True when the light of that name passes the check. */
  const light = async (name: string, check: (found: Light) => boolean) => {
    const found = await lightNamed(name);
    return found !== undefined && check(found);
  };

  it('asks one light for the built-in looks and shares the answer with the lights of the same firmware', async () => {
    harness = await startHarness('in the page');
    await until(() => light('Counter', (found) => found.manifests.length === 3), 'Counter has its looks');
    await until(() => light('Cupboard', (found) => found.manifests.length === 3), 'Cupboard has its looks');
    const asked = [...harness.world.lights.values()].filter((fake) => fake.received.some(({ type }) => type === 'light_get_manifests'));
    expect(asked).toHaveLength(1);
    expect(harness.world.files.has('manifests/0')).toBe(true);
  });

  it('reads the schedule of a light that keeps one, and the transitions of a patch light', async () => {
    harness = await startHarness('in the page');
    await until(() => light('Counter', (found) => found.schedule.length === 1), 'Counter has its schedule');
    await until(() => light('Shelf', (found) => found.transitions.length === 4), 'Shelf has its transitions');
    expect(await light('Shelf', (found) => found.playsPatches)).toBe(true);
    expect(await light('Counter', (found) => found.playsPatches)).toBe(false);
  });

  it('never has two reads out to one light at the same time', async () => {
    harness = await startHarness('in the page');
    await until(() => light('Counter', (found) => found.schedule.length === 1), 'Counter has its schedule');
    const counter = [...harness.world.lights.values()].find(({ name }) => name === 'Counter');
    const reads = counter?.received.filter(({ type }) => type !== 'device_info_req').map(({ type }) => type);
    expect(reads?.slice(0, 2)).toEqual(['light_state_req', 'device_config_get']);
  });
});
