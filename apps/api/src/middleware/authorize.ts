import type { RequestHandler } from "express";
import { ForbiddenError, UnauthorizedError } from "../errors/AppError.js";
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hasRole,
} from "../services/permission.service.js";
import { getAuthContext } from "./authenticate.js";

/**
 * Deny-by-default authentication guard.
 */
export const requireAuthenticated: RequestHandler = (_req, res, next) => {
  const auth = getAuthContext(res);
  if (!auth) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }
  next();
};

/**
 * Requires an active session authenticated in the ADMIN session context.
 * Prevents customer storefront sessions from accessing administrative endpoints.
 */
export const requireAdminContext: RequestHandler = (_req, res, next) => {
  const auth = getAuthContext(res);
  if (!auth) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }
  if (auth.sessionContext !== "ADMIN") {
    next(new ForbiddenError("Administrative session context required"));
    return;
  }
  next();
};

export const requireVerifiedEmail: RequestHandler = (_req, res, next) => {
  const auth = getAuthContext(res);
  if (!auth) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }
  if (!auth.emailVerifiedAt) {
    next(new ForbiddenError("Verified email address required"));
    return;
  }
  next();
};

export const requireMfa: RequestHandler = (_req, res, next) => {
  const auth = getAuthContext(res);
  if (!auth) {
    next(new UnauthorizedError("Authentication required"));
    return;
  }
  if (auth.authenticationLevel !== "MFA" || !auth.mfaVerifiedAt) {
    next(new ForbiddenError("Multi-factor authentication verification required"));
    return;
  }
  next();
};

export function requireRole(roleCode: string): RequestHandler {
  return (_req, res, next) => {
    const auth = getAuthContext(res);
    if (!auth) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!hasRole(auth, roleCode)) {
      next(new ForbiddenError("Access denied"));
      return;
    }
    next();
  };
}

export function requirePermission(permissionCode: string): RequestHandler {
  return (_req, res, next) => {
    const auth = getAuthContext(res);
    if (!auth) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!hasPermission(auth, permissionCode)) {
      next(new ForbiddenError("Access denied"));
      return;
    }
    next();
  };
}

export function requireAllPermissions(permissionCodes: readonly string[]): RequestHandler {
  return (_req, res, next) => {
    const auth = getAuthContext(res);
    if (!auth) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!hasAllPermissions(auth, permissionCodes)) {
      next(new ForbiddenError("Access denied"));
      return;
    }
    next();
  };
}

export function requireAnyPermission(permissionCodes: readonly string[]): RequestHandler {
  return (_req, res, next) => {
    const auth = getAuthContext(res);
    if (!auth) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }
    if (!hasAnyPermission(auth, permissionCodes)) {
      next(new ForbiddenError("Access denied"));
      return;
    }
    next();
  };
}
