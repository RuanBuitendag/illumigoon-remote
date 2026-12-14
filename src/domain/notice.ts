/* The one short message the app shows after a change, with a way back for some seconds. */
import { useSyncExternalStore } from 'react';

export type Notice = { readonly text: string; readonly undo?: () => void };

/** A person can undo for ten seconds. A message without a way back leaves sooner. */
const UNDO_MS = 10_000;
const PLAIN_MS = 4000;

let current: Notice | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(next: Notice | null) {
  current = next;
  for (const listener of listeners) listener();
}

function clearNotice() {
  clearTimeout(timer);
  set(null);
}

export function showNotice(text: string, undo?: () => void) {
  clearTimeout(timer);
  const back = undo
    ? () => {
        clearNotice();
        undo();
      }
    : undefined;
  set(back ? { text, undo: back } : { text });
  timer = setTimeout(clearNotice, undo ? UNDO_MS : PLAIN_MS);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useNotice(): Notice | null {
  return useSyncExternalStore(subscribe, () => current);
}
