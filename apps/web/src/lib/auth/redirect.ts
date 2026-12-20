const DISALLOWED_AUTH_LOOP_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/check-email",
];

/**
 * Validates a post-authentication redirect target strictly against open-redirect
 * vectors and authentication redirect loops.
 *
 * Rejects:
 * - External URLs (https://..., http://..., javascript:..., data:...)
 * - Protocol-relative URLs (//evil.example)
 * - Backslashes or control characters
 * - Redirects back into auth routes
 */
export function getSafeRedirectPath(rawTarget: string | null | undefined, fallback = "/"): string {
  if (!rawTarget || typeof rawTarget !== "string") {
    return fallback;
  }

  const trimmed = rawTarget.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }

  if (/[\\\r\n\t]/.test(trimmed)) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://stychandco.invalid");
    if (parsed.origin !== "https://stychandco.invalid") {
      return fallback;
    }

    const normalizedPath = parsed.pathname.toLowerCase();
    if (
      DISALLOWED_AUTH_LOOP_PREFIXES.some(
        (prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
      )
    ) {
      return fallback;
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}
