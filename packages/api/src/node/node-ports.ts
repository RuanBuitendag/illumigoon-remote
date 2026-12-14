/* The Node adapters of the ports, for the laptop: `ws` sockets, mDNS, JSON files, `fetch`. */
import { fieldOf } from '@illumigoon/schemas';
import { Bonjour } from 'bonjour-service';
import { randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { WebSocket, type RawData } from 'ws';
import { cloudStore } from '../cloud-store';
import { fetchFirmware } from '../fetch-firmware';
import type { Discovery, FoundLight, LightNetwork, Ports, Store } from '../ports';

const SERVICE_TYPES = ['modulight', 'illumigoon'] as const;

function textOf(data: RawData): string {
  if (Buffer.isBuffer(data)) return data.toString('utf8');
  return Array.isArray(data) ? Buffer.concat(data).toString('utf8') : Buffer.from(data).toString('utf8');
}

export const nodeNetwork: LightNetwork = {
  open: (address, handlers) => {
    const socket = new WebSocket(`ws://${address}/ws`, { handshakeTimeout: 5000 });
    socket.on('open', handlers.onOpen);
    socket.on('message', (data) => {
      handlers.onMessage(textOf(data));
    });
    socket.on('close', handlers.onClose);
    // An error always comes with a close, and the close is what the link acts on.
    socket.on('error', () => undefined);
    return {
      send: (text) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(text);
      },
      close: () => {
        socket.terminate();
      },
    };
  },
};

const ipv4Addresses = () =>
  Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === 'IPv4' && !internal)
    .map(({ address }) => address);

/**
 * Browses on every IPv4 interface. The default interface of a laptop can be a virtual one, for
 * example WSL, where no light answers.
 */
export const nodeDiscovery: Discovery = {
  start: (onFound) => {
    const browsers = ipv4Addresses().map((address) => {
      // The types of bonjour-service leave out the options that it hands to the multicast socket.
      const options: { readonly interface: string; readonly name?: string } = { interface: address };
      const bonjour = new Bonjour(options);
      for (const type of SERVICE_TYPES) {
        bonjour.find({ type }, (service) => {
          const lightAddress = (service.addresses ?? []).find((candidate) => candidate.includes('.'));
          if (lightAddress === undefined) return;
          // The library types the text record of a service as `any`.
          const id = fieldOf(fieldOf(service, 'txt'), 'id');
          const found: FoundLight = { address: lightAddress, name: service.name, id: typeof id === 'string' ? id : '' };
          onFound(found);
        });
      }
      return bonjour;
    });
    return () => {
      for (const bonjour of browsers) bonjour.destroy();
    };
  },
};

const SAFE_WORD = /^[a-z0-9-]+$/;

function isSafeKey(key: string): boolean {
  const words = key.split('/');
  return words.length <= 2 && words.every((word) => SAFE_WORD.test(word));
}

/** Keeps each document as `<root>/<key>.json`. A key is lower-case words, with at most one folder. */
export function fileStore(root: string): Store {
  const pathOf = (key: string) => {
    if (!isSafeKey(key)) throw new Error(`Not a store key: ${key}`);
    return join(root, `${key}.json`);
  };
  return {
    read: async (key) => {
      try {
        return JSON.parse(await readFile(pathOf(key), 'utf8')) as unknown;
      } catch {
        return undefined;
      }
    },
    write: async (key, value) => {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
    },
    remove: async (key) => {
      await rm(pathOf(key), { force: true });
    },
    list: async (folder) => {
      try {
        const names = await readdir(join(root, folder));
        return names.filter((name) => name.endsWith('.json')).map((name) => `${folder}/${name.slice(0, -5)}`).toSorted((a, b) => a.localeCompare(b));
      } catch {
        return [];
      }
    },
  };
}

/** The name this app signs with. It is made once and kept, because a lock names it. */
async function identityOf(store: Store) {
  const kept = await store.read('identity');
  if (typeof kept === 'string' && kept.startsWith('app-')) return kept;
  const identity = `app-${randomBytes(4).toString('hex')}`;
  await store.write('identity', identity);
  return identity;
}

/** The key of the cloud store: `ILLUMIGOON_CLOUD_KEY`, or the file `cloud-key.json` in the home folder. */
async function cloudKeyOf(files: Store) {
  const kept = process.env['ILLUMIGOON_CLOUD_KEY'] ?? (await files.read('cloud-key'));
  return typeof kept === 'string' && kept !== '' ? kept : undefined;
}

export async function nodePorts(root: string): Promise<Ports> {
  const files = fileStore(root);
  const cloudKey = await cloudKeyOf(files);
  const store = cloudKey === undefined ? files : cloudStore({ key: cloudKey, local: files });
  return { network: nodeNetwork, discovery: nodeDiscovery, store, firmware: fetchFirmware, identity: await identityOf(store) };
}
