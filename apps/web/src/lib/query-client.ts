import { ApiClientError } from "@stychco/shared";
import { QueryClient } from "@tanstack/react-query";

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) {
    return false;
  }

  if (error instanceof ApiClientError) {
    if (error.isAborted) {
      return false;
    }
    // Never retry client validation, auth, permission, conflict, or rate-limit errors.
    if (error.status >= 400 && error.status < 500) {
      return false;
    }
  }

  return true;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: shouldRetryQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
