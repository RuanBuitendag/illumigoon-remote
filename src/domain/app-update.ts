/*
 * The update of the phone app. A build is a web bundle on a GitHub release. The app reads which
 * build is the newest, downloads it, and starts it when the app next goes to the background or
 * when a person asks. The laptop app and the browser have no update here.
 */
import { Capacitor, CapacitorHttp } from '@capacitor/core';
// A static import, as in the old app. A plugin answers every property, also `then`, so an async
// function that returns it never settles: web-13.35 to web-13.38 hung here and never updated.
import { CapacitorUpdater as plugin } from '@capgo/capacitor-updater';
import { latestAppSchema } from '@illumigoon/schemas';
import { useSyncExternalStore } from 'react';

const REPOSITORY = 'RuanBuitendag/illumigoon-remote';
// A file on the newest release. The phone reads it natively, so it needs no CORS headers and follows the redirect.
const LATEST_URL = `https://github.com/${REPOSITORY}/releases/latest/download/latest.json`;
const CHECK_TIMEOUT_MS = 20_000;

const built: unknown = import.meta.env['VITE_APP_VERSION'];
/** The build that runs. A build made without a version never updates: it would take every release as new. */
const APP_VERSION = typeof built === 'string' && built !== '' ? built : 'dev';

type UpdateState = {
  /** A newer build that is downloaded and waits for a restart. */
  readonly ready: { readonly version: string; readonly id: string } | null;
  readonly problem: string | null;
};

let state: UpdateState = { ready: null, problem: null };
let isChecking = false;
const listeners = new Set<() => void>();

function put(next: UpdateState) {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function readLatest() {
  // The plugin types the body as any. The schema below decides what it is.
  const response: { readonly status: number; readonly data: unknown } = await CapacitorHttp.get({
    url: LATEST_URL,
    connectTimeout: CHECK_TIMEOUT_MS,
    readTimeout: CHECK_TIMEOUT_MS,
  });
  if (response.status !== 200) throw new Error(`GitHub replied ${String(response.status)}`);
  const body = response.data;
  return latestAppSchema.parse(typeof body === 'string' ? JSON.parse(body) : body);
}

async function fetchUpdate() {
  const { version, checksum } = await readLatest();
  if (version === APP_VERSION) return;
  const { bundles } = await plugin.list();
  const known = bundles.find((bundle) => bundle.version === version);
  // The plugin went back from this build after it failed to start. Download it again: the fault may be gone.
  if (known?.status === 'error') await plugin.delete({ id: known.id });
  const bundle = (known?.status === 'error' ? undefined : known) ?? (await plugin.download({ url: `https://github.com/${REPOSITORY}/releases/download/${version}/update.zip`, version, checksum: checksum.trim() }));
  await plugin.next({ id: bundle.id });
  put({ ready: { version, id: bundle.id }, problem: null });
}

const canUpdate = () => Capacitor.isNativePlatform() && APP_VERSION !== 'dev';

async function check() {
  isChecking = true;
  put({ ...state, problem: null });
  try {
    await fetchUpdate();
  } catch (error: unknown) {
    put({ ...state, problem: error instanceof Error ? error.message : String(error) });
  } finally {
    isChecking = false;
  }
}

function checkForUpdate() {
  if (canUpdate() && !isChecking) void check();
}

function installUpdate() {
  const { ready } = state;
  if (ready) void plugin.set({ id: ready.id });
}

/** Checks now and each time the app comes back to the front. Starts before the lights, so a build with a fault can still update. */
export function startAppUpdate() {
  if (!canUpdate()) return;
  checkForUpdate();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkForUpdate();
  });
}

type AppUpdateView = {
  readonly running?: { readonly version: string; readonly problem: string | null; readonly onCheck: () => void };
  readonly waiting?: { readonly version: string; readonly onInstall: () => void };
};

/** The build that runs, and a newer one when it waits. Both are absent where the app does not update itself. */
export function useAppUpdate(): AppUpdateView {
  const { ready, problem } = useSyncExternalStore(subscribe, () => state);
  if (!canUpdate()) return {};
  return {
    running: { version: APP_VERSION, problem, onCheck: checkForUpdate },
    ...(ready ? { waiting: { version: ready.version, onInstall: installUpdate } } : {}),
  };
}
