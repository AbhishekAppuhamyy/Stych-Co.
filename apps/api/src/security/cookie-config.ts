import type { SessionContext } from "@stychco/shared";
import type { CookieOptions } from "express";

export function getSessionCookieName(context: SessionContext, isProduction: boolean): string {
  const base = context === "ADMIN" ? "stychco_admin_session" : "stychco_session";
  return isProduction ? `__Host-${base}` : base;
}

export function getPreAuthCsrfCookieName(isProduction: boolean): string {
  return isProduction ? "__Host-stychco_csrf" : "stychco_csrf";
}

export function buildSessionCookieOptions(params: {
  context: SessionContext;
  isProduction: boolean;
  expiresAt: Date;
}): CookieOptions {
  return {
    httpOnly: true,
    secure: params.isProduction,
    sameSite: params.context === "ADMIN" ? "strict" : "lax",
    path: "/",
    expires: params.expiresAt,
  };
}

export function buildClearSessionCookieOptions(
  context: SessionContext,
  isProduction: boolean,
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: context === "ADMIN" ? "strict" : "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  };
}

export function buildPreAuthCsrfCookieOptions(
  isProduction: boolean,
  expiresAt: Date,
): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  };
}

export function buildClearPreAuthCsrfCookieOptions(isProduction: boolean): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  };
}

/**
 * Parses a raw Cookie header into a map without external dependencies.
 */
export function parseCookieHeader(rawHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!rawHeader) {
    return cookies;
  }

  for (const segment of rawHeader.split(";")) {
    const idx = segment.indexOf("=");
    if (idx <= 0) continue;
    const key = segment.slice(0, idx).trim();
    const val = segment.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}
