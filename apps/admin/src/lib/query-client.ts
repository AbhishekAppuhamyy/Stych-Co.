import { ApiClientError } from "@stychco/shared";
import { QueryClient } from "@tanstack/react-query";

export function shouldRetryAdminQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= 2) {
    return false;
  }

  if (error instanceof ApiClientError) {
    if (error.isAborted) {
      return false;
    }
    if (error.status >= 400 && error.status < 500) {
      return false;
    }
  }

  return true;
}

export function createAdminQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 15_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: shouldRetryAdminQuery,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
