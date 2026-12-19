import { validateApiBaseUrl } from "@stychco/shared";

const DEV_API_FALLBACK = "http://localhost:5000/api/v1";

export function getAdminApiUrl(): string {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) {
    if (import.meta.env.PROD) {
      throw new Error("VITE_API_URL must be configured for production admin builds.");
    }
    return DEV_API_FALLBACK;
  }

  return validateApiBaseUrl(raw);
}
