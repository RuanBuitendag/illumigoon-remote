/* Builds a client for each way the app reaches the router: in the page, and over HTTP. */
import { createTRPCClient, httpBatchLink, httpSubscriptionLink, splitLink, localLink, routerType, type TRPCClient } from '@trpc/client';
import { EventSource } from 'eventsource';
import { appRouter, createApi, createFakeWorld, demoHouse, type Api, type AppRouter, type FakeWorld, type FakeWorldOptions } from '../src';
import { serveApi } from '../src/node/http-server';

export type Harness = {
  readonly client: TRPCClient<AppRouter>;
  readonly world: FakeWorld;
  readonly api: Api;
  readonly close: () => Promise<void>;
};

export const TRANSPORTS = ['in the page', 'over HTTP'] as const;
export type Transport = (typeof TRANSPORTS)[number];

export async function startHarness(transport: Transport, options: Partial<FakeWorldOptions> = {}): Promise<Harness> {
  const world = createFakeWorld({ ...demoHouse(), heartbeatMs: 25, ...options });
  const api = createApi(world);
  await api.start();
  if (transport === 'in the page') {
    const link = localLink({ router: appRouter, createContext: () => Promise.resolve(api) });
    const close = () => {
      api.stop();
      return Promise.resolve();
    };
    return { client: createTRPCClient({ router: routerType<AppRouter>(), links: [link] }), world, api, close };
  }
  const server = await serveApi(api);
  const url = `http://127.0.0.1:${server.port}/trpc`;
  const client = createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      splitLink({
        condition: (operation) => operation.type === 'subscription',
        true: httpSubscriptionLink({ url, EventSource }),
        false: httpBatchLink({ url }),
      }),
    ],
  });
  const close = async () => {
    api.stop();
    await server.close();
  };
  return { client, world, api, close };
}

/** Waits until the check passes, for at most two seconds. */
export async function until(check: () => boolean | Promise<boolean>, what: string, waitMs = 2000) {
  const deadline = Date.now() + waitMs;
  while (Date.now() < deadline) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Timed out: ${what}`);
}

/** The fake light with this id, as the tests look at it from the side of the light. */
export function fakeLight({ world }: Harness, id: string) {
  const found = [...world.lights.values()].find((light) => light.id === id);
  if (!found) throw new Error(`No fake light has the id ${id}`);
  return found;
}

/** The light as the API gives it to the app. */
export async function lightOf({ client }: Harness, id: string) {
  const house = await client.house.get.query();
  return house.lights.find((light) => light.id === id);
}

/** A level is a fraction, so two levels are the same when they are this near. */
export const near = (value: number, wanted: number) => Math.abs(value - wanted) < 0.001;

export const SHELF = 'AA0000000001';
export const HOUR = 60 * 60 * 1000;
