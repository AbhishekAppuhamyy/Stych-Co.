import type { RequestHandler } from "express";
import { ForbiddenError } from "../errors/AppError.js";
import { getPreAuthCsrfCookieName, parseCookieHeader } from "../security/cookie-config.js";
import { hashToken, isWellFormedOpaqueToken, verifySessionCsrfToken } from "../security/tokens.js";
import { getAuthContext } from "./authenticate.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface CsrfMiddlewareOptions {
  allowedOrigins: readonly string[];
  isProduction?: boolean;
  requireTokenForAuthenticated?: boolean;
  requireTokenForUnauthenticated?: boolean;
}

function extractRequestOrigin(
  originHeader: string | undefined,
  refererHeader: string | undefined,
): string | null {
  if (originHeader) {
    try {
      return new URL(originHeader).origin;
    } catch {
      return null;
    }
  }

  if (refererHeader) {
    try {
      return new URL(refererHeader).origin;
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * Defense-in-depth CSRF protection for state-changing requests:
 * 1. Rejects `Sec-Fetch-Site: cross-site`.
 * 2. Requires a valid `Origin` (or `Referer` origin) matching the explicit allowlist.
 * 3. For authenticated sessions, verifies the session-bound `X-CSRF-Token` header.
 * 4. For unauthenticated auth mutations (when enabled), verifies `X-CSRF-Token`
 *    against the `HttpOnly` pre-auth CSRF cookie digest.
 */
export function createCsrfProtectionMiddleware(options: CsrfMiddlewareOptions): RequestHandler {
  const allowedOriginSet = new Set(options.allowedOrigins);
  const isProduction = options.isProduction ?? false;
  const requireTokenForAuthenticated = options.requireTokenForAuthenticated ?? true;
  const requireTokenForUnauthenticated = options.requireTokenForUnauthenticated ?? false;
  const preAuthCookieName = getPreAuthCsrfCookieName(isProduction);

  return (req, res, next) => {
    if (SAFE_METHODS.has(req.method.toUpperCase())) {
      next();
      return;
    }

    const secFetchSite = req.headers["sec-fetch-site"];
    if (typeof secFetchSite === "string" && secFetchSite.toLowerCase() === "cross-site") {
      next(new ForbiddenError("Cross-site state-changing request rejected"));
      return;
    }

    const originHeader = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    const refererHeader = typeof req.headers.referer === "string" ? req.headers.referer : undefined;
    const requestOrigin = extractRequestOrigin(originHeader, refererHeader);

    if (!requestOrigin || !allowedOriginSet.has(requestOrigin)) {
      next(new ForbiddenError("Untrusted or missing request origin"));
      return;
    }

    const csrfHeader = req.headers["x-csrf-token"];
    const providedToken = typeof csrfHeader === "string" ? csrfHeader : "";
    const auth = getAuthContext(res);

    if (auth) {
      if (requireTokenForAuthenticated) {
        if (!providedToken || !verifySessionCsrfToken(auth.sessionTokenHash, providedToken)) {
          next(new ForbiddenError("Invalid or missing CSRF token"));
          return;
        }
      }
      next();
      return;
    }

    if (requireTokenForUnauthenticated) {
      const cookies = parseCookieHeader(req.headers.cookie);
      const rawNonce = cookies[preAuthCookieName];
      if (!rawNonce || !isWellFormedOpaqueToken(rawNonce)) {
        next(new ForbiddenError("Invalid or missing CSRF context"));
        return;
      }

      const nonceHash = hashToken("csrf", rawNonce);
      if (!providedToken || !verifySessionCsrfToken(nonceHash, providedToken)) {
        next(new ForbiddenError("Invalid or missing CSRF token"));
        return;
      }
    }

    next();
  };
}
