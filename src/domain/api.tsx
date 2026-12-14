/*
 * How the pages reach the API. The laptop calls it over HTTP with a stream for the live house; the
 * phone and the fake house call the same router in the page. Every query key comes from `useTRPC`.
 */
import type { AppRouter } from '@illumigoon/api';
import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createTRPCClient, routerType, httpBatchLink, httpSubscriptionLink, splitLink, type TRPCClient } from '@trpc/client';
import { createTRPCContext } from '@trpc/tanstack-react-query';
import { useState, type ReactNode } from 'react';
import { showNotice } from './notice';

export type ApiClient = TRPCClient<AppRouter>;

/** The API in one place, and how to stop it. */
export type Backend = { readonly client: ApiClient; readonly stop: () => void };

const context = createTRPCContext<AppRouter>();
/** The one place query keys and mutations come from. */
export const useTRPC = context.useTRPC;

/** A client for the API that the laptop app serves, at `<url>/trpc`. */
export function httpClient(url: string): ApiClient {
  return createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      splitLink({
        condition: (operation) => operation.type === 'subscription',
        true: httpSubscriptionLink({ url }),
        false: httpBatchLink({ url }),
      }),
    ],
  });
}

/** The live house comes from the stream, so a query never goes stale by time. A change that fails says why. */
function newQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { staleTime: Number.POSITIVE_INFINITY, retry: 1 }, mutations: { retry: 0 } },
    mutationCache: new MutationCache({
      onError: (error) => {
        showNotice(error.message);
      },
    }),
  });
}

export function ApiProvider({ client, children }: { readonly client: ApiClient; readonly children: ReactNode }) {
  const [queryClient] = useState(newQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <context.TRPCProvider trpcClient={client} queryClient={queryClient}>
        {children}
      </context.TRPCProvider>
    </QueryClientProvider>
  );
}
