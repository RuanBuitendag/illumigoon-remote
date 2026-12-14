/* What every group of actions needs: the API, the cache and the house as the pages show it now. */
import type { QueryClient } from '@tanstack/react-query';
import type { useTRPC } from './api';
import type { HouseView } from './house-view';
import type { Run } from './mutations';

export type Tools = {
  readonly trpc: ReturnType<typeof useTRPC>;
  readonly queryClient: QueryClient;
  readonly run: Run;
  /** The newest view. Null until the house is read. */
  readonly view: () => HouseView | null;
};

/** Reads the library again after a change to it. */
export function refreshLibrary({ trpc, queryClient }: Tools) {
  return { onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.library.get.queryKey() }) };
}
