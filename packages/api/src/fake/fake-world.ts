/* The fake adapters of every port: a house of fake lights, a store in memory, a firmware server. */
import type { Manifest } from '@illumigoon/schemas';
import type { Discovery, FirmwareServer, FoundLight, LightNetwork, Ports, Store } from '../ports';
import { FakeLight, type FakeLightSeed } from './fake-light';

export const FAKE_MANIFESTS: readonly Manifest[] = [
  {
    id: 'aurora',
    name: 'Perlin Aurora',
    parameters: [
      {
        key: 'colors',
        label: 'Colours',
        type: 'palette',
        min: 2,
        max: 8,
        default: [
          { r: 0, g: 255, b: 160 },
          { r: 0, g: 120, b: 255 },
          { r: 190, g: 0, b: 255 },
        ],
      },
      { key: 'scale', label: 'Scale', type: 'slider', min: 0.1, max: 4, step: 0.1, default: 1 },
      { key: 'speed', label: 'Speed', type: 'slider', min: 0, max: 3, step: 0.05, default: 0.6 },
    ],
  },
  {
    id: 'static',
    name: 'Static',
    parameters: [{ key: 'color', label: 'Colour', type: 'color_picker', default: { r: 255, g: 0, b: 170 } }],
  },
  {
    id: 'sine',
    name: 'Sine',
    parameters: [
      {
        key: 'colors',
        label: 'Colours',
        type: 'palette',
        min: 2,
        max: 8,
        default: [
          { r: 255, g: 0, b: 200 },
          { r: 0, g: 200, b: 255 },
        ],
      },
      { key: 'speed', label: 'Speed', type: 'slider', min: 0, max: 3, step: 0.05, default: 1 },
      { key: 'mirror', label: 'Mirror', type: 'toggle', default: false },
    ],
  },
];

export type FakeWorldOptions = {
  readonly lights: readonly FakeLightSeed[];
  /** New lights that wait to be added, by MAC. The first light of the house hears them. */
  readonly newLights?: readonly string[];
  readonly heartbeatMs?: number;
  /** How long a write takes to land on each light, as on a busy mesh. */
  readonly writeDelayMs?: number;
  readonly identity?: string;
  readonly publishedLooks?: readonly unknown[];
  readonly latestVersions?: Readonly<Record<string, string>>;
};

export type FakeWorld = Ports & {
  readonly lights: Map<string, FakeLight>;
  readonly files: Map<string, unknown>;
  /** Makes a light appear on the network, as when somebody plugs it in. */
  readonly plugIn: (seed: FakeLightSeed) => FakeLight;
  /** Cuts the power of a light: its sockets close with no goodbye. */
  readonly unplug: (id: string) => void;
};

export function memoryStore(files = new Map<string, unknown>()): Store {
  return {
    read: (key) => Promise.resolve(structuredClone(files.get(key))),
    write: (key, value) => {
      files.set(key, structuredClone(value));
      return Promise.resolve();
    },
    remove: (key) => {
      files.delete(key);
      return Promise.resolve();
    },
    list: (folder) => Promise.resolve([...files.keys()].filter((key) => key.startsWith(`${folder}/`)).toSorted((a, b) => a.localeCompare(b))),
  };
}

export function createFakeWorld(options: FakeWorldOptions): FakeWorld {
  const heartbeatMs = options.heartbeatMs ?? 500;
  const lights = new Map<string, FakeLight>();
  const files = new Map<string, unknown>();
  const finders = new Set<(light: FoundLight) => void>();
  let nextAddress = 200;

  const announce = (light: FakeLight) => {
    for (const onFound of finders) onFound({ address: light.address, name: light.name, id: light.id });
  };

  const plugIn = (seed: FakeLightSeed) => {
    const light = new FakeLight(seed, {
      provision: (mac, name, roomId) => {
        nextAddress += 1;
        plugIn({ id: mac, address: `10.0.0.${nextAddress}`, name, roomId, kind: 'patch' });
      },
    });
    light.writeDelayMs = options.writeDelayMs ?? 0;
    lights.set(light.address, light);
    announce(light);
    return light;
  };

  for (const seed of options.lights) plugIn(seed);
  const [first] = lights.values();
  for (const mac of options.newLights ?? []) first?.hears.add(mac);

  const network: LightNetwork = {
    open: (address, handlers) => {
      const light = lights.get(address);
      let isClosed = false;
      const close = () => {
        if (isClosed) return;
        isClosed = true;
        if (toLight) light?.detach(toApp);
        handlers.onClose();
      };
      const toApp = (text: string) => {
        queueMicrotask(() => {
          if (!isClosed) handlers.onMessage(text);
        });
      };
      let toLight: ((text: string) => void) | null = null;
      queueMicrotask(() => {
        if (isClosed) return;
        if (!light?.isPowered) {
          close();
          return;
        }
        toLight = light.attach(toApp, heartbeatMs);
        handlers.onOpen();
      });
      return {
        send: (text) => {
          queueMicrotask(() => {
            if (!isClosed) toLight?.(text);
          });
        },
        close,
      };
    },
  };

  const discovery: Discovery = {
    start: (onFound) => {
      finders.add(onFound);
      for (const light of lights.values()) if (light.isPowered) announce(light);
      return () => {
        finders.delete(onFound);
      };
    },
  };

  const firmware: FirmwareServer = {
    latestVersions: () => Promise.resolve(new Map(Object.entries(options.latestVersions ?? {}))),
    publishedLooks: () => Promise.resolve(options.publishedLooks ?? []),
  };

  return {
    network,
    discovery,
    store: memoryStore(files),
    firmware,
    identity: options.identity ?? 'app-fake0001',
    lights,
    files,
    plugIn,
    unplug: (id) => {
      // A light that loses power sends no close, so the app sees only silence.
      for (const light of lights.values()) if (light.id === id) light.isPowered = false;
    },
  };
}
