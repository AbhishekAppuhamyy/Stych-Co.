import { API_VERSION, type ApiRootData, type ServiceStatusData } from "@stychco/shared";
import { Router, type Request, type Response } from "express";
import type { Logger } from "pino";
import type { EnvConfig } from "../config/env.js";
import { ServiceUnavailableError } from "../errors/AppError.js";
import type { PrismaClient } from "../generated/prisma/client.js";
import type { AuthServicePolicy } from "../services/auth.service.js";
import type { EmailProvider } from "../services/email/email.types.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { createAuthRouter } from "./auth.routes.js";

export interface ApiV1RouterOptions {
  env?: EnvConfig;
  prisma?: PrismaClient;
  logger?: Logger;
  emailProvider?: EmailProvider;
  enableAuthRateLimit?: boolean;
  authPolicyOverrides?: Partial<AuthServicePolicy>;
}

export function createApiV1Router(options: ApiV1RouterOptions = {}): Router {
  const router = Router();

  router.get("/", (_req: Request, res: Response) => {
    const data: ApiRootData = {
      service: "stychco-api",
      version: API_VERSION,
      status: "running",
    };
    sendSuccess(res, data);
  });

  router.get("/status", (_req: Request, res: Response) => {
    const data: ServiceStatusData = {
      service: "stychco-api",
      status: "running",
    };
    sendSuccess(res, data);
  });

  if (options.env && options.prisma) {
    router.use(
      "/auth",
      createAuthRouter({
        env: options.env,
        prisma: options.prisma,
        ...(options.logger ? { logger: options.logger } : {}),
        ...(options.emailProvider ? { emailProvider: options.emailProvider } : {}),
        ...(options.enableAuthRateLimit !== undefined
          ? { enableRateLimit: options.enableAuthRateLimit }
          : {}),
        ...(options.authPolicyOverrides
          ? { authPolicyOverrides: options.authPolicyOverrides }
          : {}),
      }),
    );
  } else {
    router.use("/auth", (_req, _res, next) => {
      next(new ServiceUnavailableError("Authentication service requires database configuration"));
    });
  }

  return router;
}
