/*
 * The API in the page, with no server: on the phone with the real lights, and in Storybook and
 * the tests with lights that exist only in memory. The laptop page does not load this file.
 */
import {
  appRouter,
  createApi,
  createFakeWorld,
  demoHouse,
  importOldPhoneData,
  type Api,
  type AppRouter,
  type FakeWorldOptions,
} from '@illumigoon/api';
import { createTRPCClient, localLink, routerType } from '@trpc/client';
import type { Backend } from './api';

/** The copy of the old data must not hold the start of the app for longer than this. */
const OLD_DATA_MS = 4000;

function inPageBackend(api: Api): Backend {
  void api.start();
  const client = createTRPCClient({
    router: routerType<AppRouter>(),
    links: [localLink({ router: appRouter, createContext: () => Promise.resolve(api) })],
  });
  return { client, stop: api.stop };
}

export function fakeBackend(options: FakeWorldOptions = demoHouse()): Backend {
  return inPageBackend(createApi(createFakeWorld(options)));
}

/** The made-up house, with lights that take each change this many milliseconds late. */
export function fakeHouse(writeDelayMs: number): Backend {
  return fakeBackend({ ...demoHouse(), writeDelayMs });
}

/** The adapters of the phone load only here: a house of fake lights never loads the plugins of the phone. */
export async function phoneBackend(): Promise<Backend> {
  const { phonePorts, readOldPhoneData } = await import('@illumigoon/api/browser');
  // The key of the cloud store comes with the build (LIFE-2107). With none, the phone keeps things alone.
  const cloudKey: unknown = import.meta.env['VITE_CLOUD_KEY'];
  const api = createApi(phonePorts(typeof cloudKey === 'string' && cloudKey !== '' ? cloudKey : undefined));
  const copied = readOldPhoneData()
    .then((data) => importOldPhoneData(api.library, data))
    .catch(() => undefined);
  await Promise.race([copied, new Promise((resolve) => setTimeout(resolve, OLD_DATA_MS))]);
  // iOS closes the sockets while the app is in the background. Look again the moment the app is back.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') api.fleet.search();
  });
  return inPageBackend(api);
}

export { demoHouse, shippedLook, type FakeWorldOptions } from '@illumigoon/api';
