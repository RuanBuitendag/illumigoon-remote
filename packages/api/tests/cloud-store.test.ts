/* The cloud store (LIFE-2107) against a Worker in memory. No test reaches the real Worker. */
import { describe, expect, it } from 'vitest';
import { cloudStore } from '../src/cloud-store';
import { memoryStore } from '../src/fake/fake-world';

const KEY = 'a-made-up-key';

const answer = (body: unknown, status = 200) => Promise.resolve(Response.json(body, { status }));
const urlOf = (input: RequestInfo | URL) => new URL(input instanceof Request ? input.url : input);

/** The routes of the Worker `illumigoon-cloud`, kept in a map, with a switch to go offline. */
function fakeWorker() {
  const documents = new Map<string, unknown>();
  const state = { isOffline: false, calls: 0 };
  const handle = (method: string, url: URL, body: unknown) => {
    if (url.pathname === '/docs') {
      const folder = url.searchParams.get('folder') ?? '';
      const listed = [...documents].filter(([key]) => key.startsWith(`${folder}/`)).map(([key, value]) => ({ key, value }));
      return answer({ documents: listed });
    }
    const key = url.pathname.slice('/docs/'.length);
    if (method === 'PUT') documents.set(key, body);
    if (method === 'DELETE') documents.delete(key);
    if (method !== 'GET') return answer({ key });
    return documents.has(key) ? answer({ key, value: documents.get(key) }) : answer({ error: 'none' }, 404);
  };
  const fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    state.calls += 1;
    if (state.isOffline) return Promise.reject(new TypeError('offline'));
    const headers = new Headers(init?.headers);
    if (headers.get('authorization') !== `Bearer ${KEY}`) return answer({ error: 'Not allowed' }, 401);
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    return handle(init?.method ?? 'GET', urlOf(input), body);
  };
  return { documents, state, fetch };
}

const device = (worker: ReturnType<typeof fakeWorker>, local = memoryStore()) => ({
  local,
  store: cloudStore({ key: KEY, local, url: 'https://cloud.test', fetch: worker.fetch }),
});

describe('the cloud store', () => {
  it('shows a palette saved on one device on another', async () => {
    const worker = fakeWorker();
    const phone = device(worker);
    const laptop = device(worker);
    await phone.store.write('palettes/sea-1', { name: 'Sea' });
    expect(await laptop.store.list('palettes')).toEqual(['palettes/sea-1']);
    expect(await laptop.store.read('palettes/sea-1')).toEqual({ name: 'Sea' });
  });

  it('opens from the copy on the device when there is no internet', async () => {
    const worker = fakeWorker();
    const phone = device(worker);
    await phone.store.write('looks/ember-1', { name: 'Ember' });
    expect(await phone.store.list('looks')).toEqual(['looks/ember-1']);
    worker.state.isOffline = true;
    expect(await phone.store.list('looks')).toEqual(['looks/ember-1']);
    expect(await phone.store.read('looks/ember-1')).toEqual({ name: 'Ember' });
  });

  it('fails a write that the cloud does not take, so the app can say so', async () => {
    const worker = fakeWorker();
    const phone = device(worker);
    worker.state.isOffline = true;
    await expect(phone.store.write('scenes/evening-1', { name: 'Evening' })).rejects.toThrow('did not save scenes/evening-1');
  });

  it('copies up what a device saved before, once, and then follows the cloud', async () => {
    const worker = fakeWorker();
    const local = memoryStore(new Map<string, unknown>([['palettes/old-1', { name: 'Old' }], ['settings', { roomOrder: ['Den'] }]]));
    const phone = device(worker, local);
    expect(await phone.store.list('palettes')).toEqual(['palettes/old-1']);
    expect(worker.documents.get('settings')).toEqual({ roomOrder: ['Den'] });
    // Removed on another device: it must not come back from the old copy here.
    worker.documents.delete('palettes/old-1');
    expect(await phone.store.list('palettes')).toEqual([]);
    expect(await local.read('palettes/old-1')).toBeUndefined();
  });

  it('keeps the keys of one device on that device', async () => {
    const worker = fakeWorker();
    const phone = device(worker);
    await phone.store.write('identity', 'app-0001');
    await phone.store.write('manifests/abc', { size: 1 });
    expect(worker.state.calls).toBe(0);
    expect(await phone.store.read('identity')).toBe('app-0001');
  });
});
