/* The laptop side of the API: the real lights of the house behind an HTTP server. */
import { readdir, readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createApi, type Api } from '../create-api';
import { createFakeWorld } from '../fake/fake-world';
import { demoHouse } from '../fake/demo-house';
import { serveApi, type RunningServer } from './http-server';
import { nodePorts } from './node-ports';

export { serveApi, type RunningServer } from './http-server';
export { fileStore, nodeDiscovery, nodeNetwork, nodePorts } from './node-ports';

export type LaptopOptions = {
  readonly port?: number;
  readonly staticRoot?: string;
  /** Where the looks, scenes and settings of the household live. */
  readonly home?: string;
  /** Fake lights in memory, for work on the app without a house. */
  readonly isFake?: boolean;
};

export const defaultHome = () => process.env['ILLUMIGOON_HOME'] ?? join(homedir(), '.illumigoon');

/** Copies the looks of the app before the rebuild into Mine, once. */
async function importOldLooks(api: Api, folder: string) {
  const { store } = api.library;
  if ((await store.read('old-looks-imported')) === true) return;
  const names = await readdir(folder).catch(() => []);
  for (const name of names.filter((candidate) => candidate.endsWith('.json'))) {
    const text = await readFile(join(folder, name), 'utf8').catch(() => null);
    if (text !== null) await api.library.importLook(name, text).catch(() => undefined);
  }
  await store.write('old-looks-imported', true);
}

export async function startLaptop(options: LaptopOptions = {}): Promise<RunningServer & { readonly api: Api }> {
  const ports = options.isFake ? createFakeWorld(demoHouse()) : await nodePorts(options.home ?? defaultHome());
  const api = createApi(ports);
  if (!options.isFake) await importOldLooks(api, join(homedir(), '.modulight', 'patches'));
  await api.start();
  const server = await serveApi(api, {
    ...(options.port === undefined ? {} : { port: options.port }),
    ...(options.staticRoot === undefined ? {} : { staticRoot: options.staticRoot }),
  });
  return {
    port: server.port,
    api,
    close: async () => {
      api.stop();
      await server.close();
    },
  };
}
