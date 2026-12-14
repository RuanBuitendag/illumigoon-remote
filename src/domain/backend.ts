/*
 * Where the API runs. The laptop app serves it over HTTP from the origin of the page. The iPhone
 * app runs it in the page. `?house=fake` gives a house of fake lights, for work on the app
 * without a house. `&slow=600` makes each fake light take a change 600 ms late, as on a busy mesh.
 */
import { Capacitor } from '@capacitor/core';
import { httpClient, type Backend } from './api';

type Place = 'laptop' | 'phone' | 'fake';

function place(): Place {
  const asked: unknown = new URLSearchParams(location.search).get('house') ?? import.meta.env['VITE_HOUSE'];
  if (asked === 'fake' || asked === 'phone') return asked;
  return Capacitor.isNativePlatform() ? 'phone' : 'laptop';
}

/** The laptop page never loads the router: the import of the API in the page happens only when asked for. */
export async function startBackend(): Promise<Backend> {
  const where = place();
  if (where === 'laptop') return { client: httpClient('/trpc'), stop: () => undefined };
  const { fakeHouse, phoneBackend } = await import('./in-page');
  if (where === 'phone') return phoneBackend();
  const slow = Number(new URLSearchParams(location.search).get('slow') ?? 0);
  return fakeHouse(Number.isFinite(slow) && slow > 0 ? slow : 0);
}

/** True in the iPhone app. */
export const isPhone = () => Capacitor.isNativePlatform();

/** A live update of the phone app goes back to the last version unless the new one says it started. */
export async function confirmStart(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const { CapacitorUpdater } = await import('@capgo/capacitor-updater');
  await CapacitorUpdater.notifyAppReady();
}
