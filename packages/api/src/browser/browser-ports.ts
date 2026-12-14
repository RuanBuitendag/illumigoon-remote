/*
 * The iPhone adapters of the ports. The app on the phone has no server: the router runs in the
 * page, the sockets are browser WebSockets, the search is the mDNS of iOS, the store is IndexedDB.
 */
import { ZeroConf } from '@mhaberler/capacitor-zeroconf-nsd';
import { oldFileSchema } from '@illumigoon/schemas';
import { createStore, del, entries, get, keys, set } from 'idb-keyval';
import { cloudStore } from '../cloud-store';
import type { Discovery, LightNetwork, Ports, Store } from '../ports';
import { fetchFirmware } from '../fetch-firmware';
import type { OldPhoneData } from '../old-phone-data';

const SERVICE_TYPES = ['_modulight._tcp.', '_illumigoon._tcp.'] as const;
const DOMAIN = 'local.';
/** The key the app has always used, so a phone keeps its name and its locks after the rebuild. */
const IDENTITY_KEY = 'app-identity';

export const browserNetwork: LightNetwork = {
  open: (address, handlers) => {
    const socket = new WebSocket(`ws://${address}/ws`);
    socket.addEventListener('open', handlers.onOpen);
    socket.addEventListener('message', (event: MessageEvent<unknown>) => {
      if (typeof event.data === 'string') handlers.onMessage(event.data);
    });
    socket.addEventListener('close', handlers.onClose);
    return {
      send: (text) => {
        if (socket.readyState === WebSocket.OPEN) socket.send(text);
      },
      close: () => {
        socket.close();
      },
    };
  },
};

export const phoneDiscovery: Discovery = {
  start: (onFound) => {
    for (const type of SERVICE_TYPES) {
      const request = { type, domain: DOMAIN };
      // A watch that is still open from the last search keeps its old results, so close it first.
      void ZeroConf.unwatch(request)
        .catch(() => undefined)
        .then(() =>
          ZeroConf.watch(request, (result) => {
            const address = result.service.ipv4Addresses[0];
            if (result.action !== 'resolved' || address === undefined) return;
            const id = result.service.txtRecord['id'];
            onFound({ address, name: result.service.name, id: typeof id === 'string' ? id : '' });
          }),
        )
        .catch(() => undefined);
    }
    return stopWatches;
  },
};

function stopWatches() {
  for (const type of SERVICE_TYPES) void ZeroConf.unwatch({ type, domain: DOMAIN }).catch(() => undefined);
}

export const browserStore: Store = {
  read: (key) => get<unknown>(key),
  write: (key, value) => set(key, value),
  remove: (key) => del(key),
  list: async (folder) => {
    const all = await keys();
    return all.filter((key): key is string => typeof key === 'string' && key.startsWith(`${folder}/`)).toSorted((a, b) => a.localeCompare(b));
  },
};

function browserIdentity() {
  const kept = localStorage.getItem(IDENTITY_KEY);
  if (kept?.startsWith('app-') === true) return kept;
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const identity = `app-${[...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  localStorage.setItem(IDENTITY_KEY, identity);
  return identity;
}

/** With the key of the cloud store, the household's things live there and this phone keeps a copy (LIFE-2107). */
export function phonePorts(cloudKey?: string): Ports {
  return {
    network: browserNetwork,
    discovery: phoneDiscovery,
    store: cloudKey ? cloudStore({ key: cloudKey, local: browserStore }) : browserStore,
    firmware: fetchFirmware,
    identity: browserIdentity(),
  };
}

/** Reads what the app before the rebuild kept on this phone. It changes nothing there. */
export async function readOldPhoneData(): Promise<OldPhoneData> {
  const kept = await entries<IDBValidKey, unknown>(createStore('illumigoon-editor', 'files'));
  const files = new Map<string, string>();
  for (const [path, value] of kept) {
    const file = oldFileSchema.safeParse(value);
    if (typeof path === 'string' && file.success) files.set(path, file.data.text);
  }
  return { files, household: localStorage.getItem('household') };
}
