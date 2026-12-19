import type { RequestHandler } from "express";
import { ForbiddenError } from "../errors/AppError.js";
import { verifySessionCsrfToken } from "../security/tokens.js";
import { getAuthContext } from "./authenticate.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export interface CsrfMiddlewareOptions {
  allowedOrigins: readonly string[];
  requireTokenForAuthenticated?: boolean;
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
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests:
 * 1. Rejects `Sec-Fetch-Site: cross-site`.
 * 2. Requires a valid `Origin` (or `Referer` origin) matching the explicit allowlist.
 * 3. For authenticated sessions, verifies the session-bound `X-CSRF-Token` header.
 */
export function createCsrfProtectionMiddleware(options: CsrfMiddlewareOptions): RequestHandler {
  const allowedOriginSet = new Set(options.allowedOrigins);
  const requireTokenForAuthenticated = options.requireTokenForAuthenticated ?? true;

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

    const auth = getAuthContext(res);
    if (requireTokenForAuthenticated && auth) {
      const csrfHeader = req.headers["x-csrf-token"];
      const providedToken = typeof csrfHeader === "string" ? csrfHeader : "";
      if (!providedToken || !verifySessionCsrfToken(auth.sessionTokenHash, providedToken)) {
        next(new ForbiddenError("Invalid or missing CSRF token"));
        return;
      }
    }

    next();
  };
}
