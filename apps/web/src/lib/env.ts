import { validateApiBaseUrl } from "@stychco/shared";

const DEV_API_FALLBACK = "http://localhost:5000/api/v1";

export function getPublicApiUrl(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("NEXT_PUBLIC_API_URL must be configured in production.");
    }
    return DEV_API_FALLBACK;
  }

  return validateApiBaseUrl(raw);
}

/**
 * Server-only API base URL resolver for Next.js Server Components / Route Handlers.
 * Falls back to NEXT_PUBLIC_API_URL when an internal API_INTERNAL_URL is not configured.
 */
export function getServerApiUrl(): string {
  if (typeof window !== "undefined") {
    throw new Error("getServerApiUrl() cannot be called in a browser environment.");
  }

  const internal = process.env.API_INTERNAL_URL?.trim();
  if (internal) {
    return validateApiBaseUrl(internal);
  }

  return getPublicApiUrl();
}
