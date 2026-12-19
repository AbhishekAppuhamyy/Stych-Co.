import { createApiClient, type ApiClientConfig } from "@stychco/shared";
import { getPublicApiUrl, getServerApiUrl } from "./env";

export function createBrowserApiClient(overrides?: Partial<ApiClientConfig>) {
  return createApiClient({
    baseUrl: getPublicApiUrl(),
    timeoutMs: 15_000,
    credentials: "include",
    ...overrides,
  });
}

export function createServerApiClient(overrides?: Partial<ApiClientConfig>) {
  return createApiClient({
    baseUrl: getServerApiUrl(),
    timeoutMs: 10_000,
    credentials: "omit",
    ...overrides,
  });
}
