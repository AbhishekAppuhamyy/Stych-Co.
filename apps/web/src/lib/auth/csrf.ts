import type { AuthCsrfData } from "@stychco/shared";
import { createBrowserApiClient } from "@/lib/api";

/**
 * In-memory-only CSRF token manager.
 *
 * Security invariants:
 * - Never persists CSRF tokens in localStorage, sessionStorage, or cookies.
 * - Deduplicates concurrent bootstrap requests to GET /api/v1/auth/csrf.
 * - Must be rotated via refreshCsrfToken() after login, logout, or session refresh.
 */
let currentCsrfToken: string | null = null;
let inflightRequest: Promise<string> | null = null;

export async function refreshCsrfToken(): Promise<string> {
  if (inflightRequest) {
    return inflightRequest;
  }

  const client = createBrowserApiClient();
  inflightRequest = client
    .get<AuthCsrfData>("/auth/csrf")
    .then((res) => {
      currentCsrfToken = res.csrfToken;
      return res.csrfToken;
    })
    .finally(() => {
      inflightRequest = null;
    });

  return inflightRequest;
}

export async function ensureCsrfToken(): Promise<string> {
  if (currentCsrfToken) {
    return currentCsrfToken;
  }
  return refreshCsrfToken();
}

export function clearCsrfToken(): void {
  currentCsrfToken = null;
}

export function peekCsrfToken(): string | null {
  return currentCsrfToken;
}
