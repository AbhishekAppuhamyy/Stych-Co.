import { createApiClient, type ApiClientConfig } from "@stychco/shared";
import { getAdminApiUrl } from "./env";

export function createAdminApiClient(overrides?: Partial<ApiClientConfig>) {
  return createApiClient({
    baseUrl: getAdminApiUrl(),
    timeoutMs: 15_000,
    credentials: "include",
    ...overrides,
  });
}
