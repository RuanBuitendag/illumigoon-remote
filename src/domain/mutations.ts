/* Runs a change as a TanStack Query mutation from an action, so one hook holds every action of the app. */
import { useQueryClient, type MutationOptions } from '@tanstack/react-query';
import { useCallback } from 'react';

export type Run = <Data, Failure, Variables, Context>(options: MutationOptions<Data, Failure, Variables, Context>, variables: Variables) => Promise<Data | undefined>;

/** The mutation cache shows the failure to the person, so a caller needs no catch. */
export function useRun(): Run {
  const queryClient = useQueryClient();
  return useCallback(
    (options, variables) =>
      queryClient
        .getMutationCache()
        .build(queryClient, options)
        .execute(variables)
        .catch(() => undefined),
    [queryClient],
  );
}
