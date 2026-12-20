import { ERROR_CODES, normalizeEmail } from "@stychco/shared";
import type { Request, RequestHandler, Response } from "express";
import { sendError } from "../utils/apiResponse.js";
import { getAuthContext } from "./authenticate.js";

interface WindowEntry {
  count: number;
  resetAt: number;
}

export interface AuthRateLimitOptions {
  /** Logical policy name (e.g. "login", "register", "forgot_password") */
  policy: string;
  /** Maximum requests per IP within windowMs */
  ipMax: number;
  /** Optional maximum requests per normalized email or userId within windowMs */
  accountMax?: number;
  /** Window duration in milliseconds */
  windowMs: number;
  /** When false, limiter acts as a pass-through (e.g., disabled in specific tests) */
  enabled?: boolean;
}

const MAX_STORE_ENTRIES = 10_000;

/**
 * Bounded single-instance in-memory fixed-window rate limiter supporting
 * independent IP-based and account-based (normalized email or userId) quotas.
 *
 * Production multi-instance scaling will replace the backing store with Redis
 * per the approved roadmap without changing the route/middleware interface.
 */
export function createAuthRateLimiter(options: AuthRateLimitOptions): RequestHandler {
  const store = new Map<string, WindowEntry>();

  const pruneExpired = (now: number): void => {
    if (store.size < MAX_STORE_ENTRIES) {
      return;
    }
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt <= now) {
        store.delete(key);
      }
    }
    // Hard cap safety net if table is still full under high-cardinality traffic
    if (store.size >= MAX_STORE_ENTRIES) {
      const oldestKey = store.keys().next().value;
      if (oldestKey) {
        store.delete(oldestKey);
      }
    }
  };

  const checkBucket = (
    key: string,
    max: number,
    now: number,
  ): { allowed: boolean; retryAfterSec: number } => {
    const existing = store.get(key);
    if (!existing || existing.resetAt <= now) {
      pruneExpired(now);
      store.set(key, { count: 1, resetAt: now + options.windowMs });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (existing.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      return { allowed: false, retryAfterSec };
    }

    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  };

  const extractAccountKey = (req: Request, res: Response): string | null => {
    const auth = getAuthContext(res);
    if (auth?.userId) {
      return `uid:${auth.userId}`;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (body && typeof body.email === "string" && body.email.trim().length > 0) {
      return `email:${normalizeEmail(body.email)}`;
    }

    return null;
  };

  return (req, res, next) => {
    if (options.enabled === false) {
      next();
      return;
    }

    const now = Date.now();
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const ipResult = checkBucket(`${options.policy}:ip:${clientIp}`, options.ipMax, now);
    if (!ipResult.allowed) {
      res.setHeader("Retry-After", String(ipResult.retryAfterSec));
      sendError(
        res,
        429,
        ERROR_CODES.RATE_LIMIT_EXCEEDED,
        "Too many authentication requests, please try again later",
      );
      return;
    }

    if (options.accountMax !== undefined) {
      const accountKey = extractAccountKey(req, res);
      if (accountKey) {
        const acctResult = checkBucket(
          `${options.policy}:acct:${accountKey}`,
          options.accountMax,
          now,
        );
        if (!acctResult.allowed) {
          res.setHeader("Retry-After", String(acctResult.retryAfterSec));
          sendError(
            res,
            429,
            ERROR_CODES.RATE_LIMIT_EXCEEDED,
            "Too many authentication requests, please try again later",
          );
          return;
        }
      }
    }

    next();
  };
}
