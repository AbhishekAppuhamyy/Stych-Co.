import { API_VERSION, API_VERSION_PREFIX, ERROR_CODES, type ApiRootData } from "@stychco/shared";
import cors from "cors";
import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import type { Logger } from "pino";
import type { EnvConfig } from "./config/env.js";
import { createLogger } from "./lib/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFoundHandler } from "./middleware/notFound.js";
import { createRequestContextMiddleware } from "./middleware/requestId.js";
import { createHealthRouter, type ReadinessChecker } from "./routes/health.routes.js";
import { createApiV1Router } from "./routes/index.js";
import { sendError, sendSuccess } from "./utils/apiResponse.js";

export interface CreateAppOptions {
  enableRateLimit?: boolean;
  rateLimitMax?: number;
  logger?: Logger;
  checkDatabaseReadiness?: ReadinessChecker;
}

export function createApp(env: EnvConfig, options: CreateAppOptions = {}): Express {
  const app = express();
  const isProduction = env.NODE_ENV === "production";
  const allowedOrigins = new Set<string>([env.STOREFRONT_URL, env.ADMIN_URL]);
  const logger =
    options.logger ?? createLogger({ level: env.LOG_LEVEL, environment: env.NODE_ENV });

  app.disable("x-powered-by");
  app.set("trust proxy", false);

  app.use(createRequestContextMiddleware(logger));

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginOpenerPolicy: { policy: "same-origin" },
      crossOriginResourcePolicy: { policy: "same-origin" },
      frameguard: { action: "deny" },
      hsts: isProduction ? { maxAge: 63072000, includeSubDomains: true, preload: true } : false,
      referrerPolicy: { policy: "no-referrer" },
    }),
  );

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, false);
          return;
        }

        if (allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }

        callback(null, false);
      },
      methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      credentials: false,
      optionsSuccessStatus: 204,
      maxAge: 600,
    }),
  );

  if (options.enableRateLimit !== false) {
    app.use(
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: options.rateLimitMax ?? 100,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler: (_req: Request, res: Response) => {
          sendError(
            res,
            429,
            ERROR_CODES.RATE_LIMIT_EXCEEDED,
            "Too many requests, please try again later",
          );
        },
      }),
    );
  }

  app.use(express.json({ limit: "16kb", strict: true }));
  app.use(express.urlencoded({ extended: false, limit: "16kb" }));

  app.get("/", (_req: Request, res: Response) => {
    const data: ApiRootData = {
      service: "stychco-api",
      version: API_VERSION,
      status: "running",
    };
    sendSuccess(res, data);
  });

  app.use("/health", createHealthRouter(options.checkDatabaseReadiness));
  app.use(API_VERSION_PREFIX, createApiV1Router());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
