import { afterEach, describe, expect, it, vi } from 'vitest';

const calls = vi.hoisted(() => ({
  list: vi.fn(() => Promise.resolve({ bundles: [] })),
  download: vi.fn(() => Promise.resolve({ id: 'new-bundle' })),
  next: vi.fn(() => Promise.resolve()),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => true },
  CapacitorHttp: {
    get: () => Promise.resolve({ status: 200, data: { version: 'web-2', checksum: 'abc\n' } }),
  },
}));

// Like a real Capacitor plugin: every other property is a method, also `then`, and the phone
// never answers a method it does not have.
vi.mock('@capgo/capacitor-updater', () => ({
  CapacitorUpdater: new Proxy(new Map<PropertyKey, unknown>(Object.entries(calls)), {
    get: (methods, name) => methods.get(name) ?? (() => new Promise(() => undefined)),
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('the update of the phone app', () => {
  it('downloads a newer build and keeps it for the next start', async () => {
    vi.stubEnv('VITE_APP_VERSION', 'web-1');
    vi.stubGlobal('document', { addEventListener: () => undefined });
    const { startAppUpdate } = await import('./app-update');
    startAppUpdate();
    await vi.waitFor(() => {
      expect(calls.next).toHaveBeenCalledWith({ id: 'new-bundle' });
    });
    expect(calls.download).toHaveBeenCalledWith({
      url: 'https://github.com/RuanBuitendag/illumigoon-remote/releases/download/web-2/update.zip',
      version: 'web-2',
      checksum: 'abc',
    });
  });
});
