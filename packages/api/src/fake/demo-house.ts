/* The house of fake lights that the browser preview, Storybook and the tests start from. */
import { shippedLook } from '../library';
import type { FakeLightSeed } from './fake-light';
import { FAKE_MANIFESTS, type FakeWorldOptions } from './fake-world';

const look = (id: string) => shippedLook(id).animation;

const LIGHTS: readonly FakeLightSeed[] = [
  { id: 'AA0000000001', address: '10.0.0.1', name: 'Shelf', roomId: 'Lounge', kind: 'patch', animation: look('lava-lamp'), isMaster: true },
  { id: 'AA0000000002', address: '10.0.0.2', name: 'Window', roomId: 'Lounge', kind: 'patch', animation: look('lava-lamp') },
  { id: 'AA0000000003', address: '10.0.0.3', name: 'Sofa', roomId: 'Lounge', kind: 'patch', animation: look('breathe'), brightness: 0.5 },
  { id: 'AA0000000004', address: '10.0.0.4', name: 'Desk', roomId: 'Study', kind: 'patch', animation: look('gradient'), isOn: false },
  { id: 'AA0000000005', address: '10.0.0.5', name: 'Bed', roomId: 'Bedroom', kind: 'patch', animation: look('candle'), firmwareVersion: '1.2.470' },
  {
    id: 'AA0000000006',
    address: '10.0.0.6',
    name: 'Counter',
    roomId: 'Kitchen',
    kind: 'manifest',
    manifests: FAKE_MANIFESTS,
    animation: { type: 'aurora', params: { scale: 1, speed: 0.6 } },
    schedule: [{ id: 'wakeup0001', at: 390, days: 62, state: { is_on: true, brightness: 0.6 }, enabled: true }],
  },
  {
    id: 'AA0000000007',
    address: '10.0.0.7',
    name: 'Cupboard',
    roomId: 'Kitchen',
    kind: 'manifest',
    manifests: FAKE_MANIFESTS,
    animation: { type: 'aurora', params: { scale: 1, speed: 0.6 } },
  },
];

/** A published look that is not in the app yet, so "fetch published" has something to bring. */
const PUBLISHED = [{ ...shippedLook('searchlight').animation.params, name: 'Harbour light' }];

export const demoHouse = (): FakeWorldOptions => ({
  lights: LIGHTS,
  newLights: ['BB0000000001'],
  publishedLooks: PUBLISHED,
  latestVersions: { stable: '1.2.478' },
});
