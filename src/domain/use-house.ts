/*
 * The live house for the pages: three queries, the stream that keeps the house current, and every
 * action a person can take. A page reads `view` and calls `actions`; it never calls the API itself.
 */
import { skipToken, useIsMutating, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSubscription } from '@trpc/tanstack-react-query';
import { useEffect, useMemo, useState } from 'react';
import { useTRPC } from './api';
import { dayActions } from './day-actions';
import { viewOfHouse, type HouseView } from './house-view';
import { libraryActions } from './library-actions';
import { lightActions } from './light-actions';
import { useRun } from './mutations';
import { showNotice } from './notice';
import { setupActions } from './setup-actions';
import type { Tools } from './tools';

/** A lock or a timer ends by the clock, so the view is made again each half minute. */
const CLOCK_MS = 30_000;

function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, CLOCK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return now;
}

function actionsOf(tools: Tools) {
  return { ...lightActions(tools), ...dayActions(tools), ...setupActions(tools), ...libraryActions(tools) };
}

export type HouseActions = ReturnType<typeof actionsOf>;
export type LiveHouse = { readonly view: HouseView | null; readonly actions: HouseActions; readonly isUnreachable: boolean };

/** An action reads the house at the moment it runs, from the same cache the page draws. */
function viewNow(trpc: Tools['trpc'], queryClient: Tools['queryClient']): HouseView | null {
  const house = queryClient.getQueryData(trpc.house.get.queryKey());
  const library = queryClient.getQueryData(trpc.library.get.queryKey());
  const settings = queryClient.getQueryData(trpc.settings.get.queryKey());
  return house && library && settings ? viewOfHouse(house, library, settings, Date.now()) : null;
}

export function useHouse(): LiveHouse {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const run = useRun();
  const now = useNow();
  const house = useQuery(trpc.house.get.queryOptions());
  const library = useQuery(trpc.library.get.queryOptions());
  const settings = useQuery(trpc.settings.get.queryOptions());

  const houseKey = trpc.house.get.queryKey();
  const lightsKey = trpc.lights.pathKey();
  // A house that left the API before a change got there would undo the change for a moment. While a
  // change is on its way the page keeps its own house, and reads the house once all changes ended.
  const changing = useIsMutating({ mutationKey: lightsKey });
  const [skipped] = useState(skipMark);
  useSubscription(
    trpc.house.watch.subscriptionOptions(undefined, {
      onData: (event) => {
        if (event.kind === 'refused') showNotice(`${event.name} cannot play this look`);
        else if (event.kind === 'missed') showNotice(`${event.name} did not take the change`);
        else if (queryClient.isMutating({ mutationKey: lightsKey }) > 0) skipped.set();
        else queryClient.setQueryData(houseKey, event.house);
      },
    }),
  );
  useEffect(() => {
    if (changing === 0 && skipped.take()) void queryClient.invalidateQueries({ queryKey: houseKey });
  }, [changing, skipped, queryClient, houseKey]);

  const view = useMemo(
    () => (house.data && library.data && settings.data ? viewOfHouse(house.data, library.data, settings.data, now) : null),
    [house.data, library.data, settings.data, now],
  );
  const actions = useMemo(() => actionsOf({ trpc, queryClient, run, view: () => viewNow(trpc, queryClient) }), [trpc, queryClient, run]);
  return { view, actions, isUnreachable: house.isError || library.isError || settings.isError };
}

/** Whether the page let a house from the stream go by. Lives outside React, like the sound level. */
function skipMark() {
  let isSet = false;
  return {
    set: () => {
      isSet = true;
    },
    take: () => {
      const was = isSet;
      isSet = false;
      return was;
    },
  };
}

/** How loud the room is at one light, 0 to 1, while a page shows it. Null stops the stream. */
export function useSound(lightId: string | null): () => number {
  const trpc = useTRPC();
  const [meter] = useState(soundMeter);
  useSubscription(
    trpc.lights.sound.subscriptionOptions(lightId === null ? skipToken : { lightId }, {
      onData: (sound) => {
        meter.set(sound.level);
      },
    }),
  );
  return meter.read;
}

/** Holds the last level outside React, so a new level costs no render. */
function soundMeter() {
  let level = 0;
  return {
    set: (next: number) => {
      level = next;
    },
    read: () => level,
  };
}
