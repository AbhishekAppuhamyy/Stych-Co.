import type { SessionContext } from "@stychco/shared";
import type { RequestHandler } from "express";
import { UnauthorizedError } from "../errors/AppError.js";
import { getSessionCookieName, parseCookieHeader } from "../security/cookie-config.js";
import type { SessionService } from "../services/session.service.js";
import type { AuthenticatedContext } from "../types/auth.types.js";

export interface AuthenticateMiddlewareOptions {
  sessionService: SessionService;
  context: SessionContext;
  isProduction: boolean;
  mode?: "required" | "optional";
}

export function getAuthContext(res: {
  locals: Record<string, unknown>;
}): AuthenticatedContext | undefined {
  return res.locals.auth as AuthenticatedContext | undefined;
}

export function createAuthenticateMiddleware(
  options: AuthenticateMiddlewareOptions,
): RequestHandler {
  const cookieName = getSessionCookieName(options.context, options.isProduction);
  const mode = options.mode ?? "required";

  return async (req, res, next) => {
    try {
      const cookies = parseCookieHeader(req.headers.cookie);
      const rawToken = cookies[cookieName];

      if (!rawToken) {
        if (mode === "required") {
          next(new UnauthorizedError("Authentication required"));
          return;
        }
        res.locals.auth = undefined;
        next();
        return;
      }

      const auth = await options.sessionService.validateSession(rawToken, options.context);

      if (!auth) {
        if (mode === "required") {
          next(new UnauthorizedError("Invalid or expired session"));
          return;
        }
        res.locals.auth = undefined;
        next();
        return;
      }

      res.locals.auth = auth;
      next();
    } catch (error) {
      next(error);
    }
  };
}
