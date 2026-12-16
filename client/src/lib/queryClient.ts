import { QueryClient } from '@tanstack/react-query';

/**
 * One shared query cache for the whole app.
 *
 * The cache must be wiped whenever the signed-in account changes, otherwise a
 * freshly logged-in user briefly sees the previous account's dashboard,
 * analytics, missions, notifications and resume data.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function resetQueryCache() {
  queryClient.clear();
}
