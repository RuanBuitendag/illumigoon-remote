/*
 * The cloud store (LIFE-2107): every device keeps what the household saves in one place, the
 * Worker `illumigoon-cloud`. It wraps the store of the device, which keeps a copy, so the app
 * still opens with no internet. A write that the cloud refuses fails, so the app shows it.
 */
import type { Store } from './ports';

/** The Worker of the house. The key is not here: it comes from the build or the laptop. */
const CLOUD_URL = 'https://illumigoon-cloud.crouton-clone.workers.dev';

type CloudOptions = {
  readonly key: string;
  /** The store of this device. It keeps a copy of each shared document, and everything else. */
  readonly local: Store;
  readonly url?: string;
  readonly fetch?: typeof fetch;
};

/** The folders that the household shares. Every other key belongs to one device. */
const SHARED_FOLDERS = ['looks', 'palettes', 'scenes', 'presets', 'fragments', 'schedules'] as const;
const SHARED_KEYS = new Set(['settings']);
/** Set on a device once it copied up what it saved before the cloud store. */
const COPIED_KEY = 'cloud-copied';
const TIMEOUT_MS = 8000;

class CloudError extends Error {}

type CloudDocument = { readonly key: string; readonly value: unknown };

const folderOf = (key: string) => key.split('/')[0] ?? '';
const isShared = (key: string) =>
  SHARED_KEYS.has(key) || (key.includes('/') && (SHARED_FOLDERS as readonly string[]).includes(folderOf(key)));

function documentsOf(body: unknown): readonly CloudDocument[] | undefined {
  if (typeof body !== 'object' || body === null || !('documents' in body)) return undefined;
  const documents: unknown = body.documents;
  return Array.isArray(documents) ? (documents as CloudDocument[]) : undefined;
}

function valueIn(body: unknown): unknown {
  return typeof body === 'object' && body !== null && 'value' in body ? body.value : undefined;
}

export function cloudStore(options: CloudOptions): Store {
  const { local } = options;
  const send = options.fetch ?? fetch;
  const base = (options.url ?? CLOUD_URL).replace(/\/$/, '');

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const response = await send(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${options.key}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok && response.status !== 404) throw new CloudError(`The cloud store answered ${String(response.status)}`);
    return response;
  }

  async function listCloud(folder: string): Promise<readonly CloudDocument[]> {
    const response = await call('GET', `/docs?folder=${encodeURIComponent(folder)}`);
    const documents = documentsOf(await response.json());
    if (!documents) throw new CloudError('The cloud store sent a list it should not');
    return documents;
  }

  /**
   * Copies what this device saved before the cloud store up to the cloud, once per device. Once
   * only, so that a thing removed on another device does not come back from an old copy here.
   */
  async function copyUp(): Promise<void> {
    if ((await local.read(COPIED_KEY)) === true) return;
    for (const folder of SHARED_FOLDERS) {
      const inCloud = await listCloud(folder);
      const known = new Set(inCloud.map(({ key }) => key));
      for (const key of await local.list(folder)) {
        if (!known.has(key)) await call('PUT', `/docs/${key}`, await local.read(key));
      }
    }
    const settings = await local.read('settings');
    const cloudSettings = await call('GET', '/docs/settings');
    if (settings !== undefined && cloudSettings.status === 404) await call('PUT', '/docs/settings', settings);
    await local.write(COPIED_KEY, true);
  }

  // Started at most once at a time. A failure (no internet) lets the next read try again.
  let copying: Promise<void> | undefined;
  const copied = () => {
    copying ??= copyUp().catch((error: unknown) => {
      copying = undefined;
      throw error;
    });
    return copying;
  };

  // What the last list fetched, so the reads that follow a list need no call each.
  const fresh = new Map<string, unknown>();

  return {
    read: async (key) => {
      if (!isShared(key)) return local.read(key);
      if (fresh.has(key)) {
        const value = fresh.get(key);
        fresh.delete(key);
        return value;
      }
      try {
        await copied();
        const response = await call('GET', `/docs/${key}`);
        if (response.status === 404) return undefined;
        const value = valueIn(await response.json());
        await local.write(key, value);
        return value;
      } catch {
        return local.read(key);
      }
    },
    write: async (key, value) => {
      await local.write(key, value);
      fresh.delete(key);
      if (!isShared(key)) return;
      await call('PUT', `/docs/${key}`, value).catch((error: unknown) => {
        throw new CloudError(`The cloud store did not save ${key}: ${String(error)}`);
      });
    },
    remove: async (key) => {
      await local.remove(key);
      fresh.delete(key);
      if (!isShared(key)) return;
      await call('DELETE', `/docs/${key}`).catch((error: unknown) => {
        throw new CloudError(`The cloud store did not remove ${key}: ${String(error)}`);
      });
    },
    list: async (folder) => {
      if (!(SHARED_FOLDERS as readonly string[]).includes(folder)) return local.list(folder);
      let documents: readonly CloudDocument[];
      try {
        await copied();
        documents = await listCloud(folder);
      } catch {
        return local.list(folder);
      }
      // Keep the copy of this device the same as the cloud, so the next start with no internet sees it.
      const cloudKeys = new Set(documents.map(({ key }) => key));
      for (const { key, value } of documents) fresh.set(key, value);
      await Promise.all(documents.map(({ key, value }) => local.write(key, value)));
      const onDevice = await local.list(folder);
      const stale = onDevice.filter((key) => !cloudKeys.has(key));
      await Promise.all(stale.map((key) => local.remove(key)));
      return [...cloudKeys].toSorted((a, b) => a.localeCompare(b));
    },
  };
}
