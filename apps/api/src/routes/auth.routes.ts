import {
  changePasswordRequestSchema,
  idParamSchema,
  loginRequestSchema,
  passwordResetConfirmSchema,
  passwordResetRequestSchema,
  registerRequestSchema,
  resendVerificationRequestSchema,
  verifyEmailRequestSchema,
} from "@stychco/shared";
import { Router } from "express";
import type { Logger } from "pino";
import type { EnvConfig } from "../config/env.js";
import { AuthController } from "../controllers/auth.controller.js";
import type { PrismaClient } from "../generated/prisma/client.js";
import { createAuthenticateMiddleware } from "../middleware/authenticate.js";
import { createAuthRateLimiter } from "../middleware/authRateLimit.js";
import { createCsrfProtectionMiddleware } from "../middleware/csrf.js";
import { validateRequest } from "../middleware/validate.js";
import { AuditRepository } from "../repositories/audit.repository.js";
import { AuthorizationRepository } from "../repositories/authorization.repository.js";
import { SessionRepository } from "../repositories/session.repository.js";
import { UserRepository } from "../repositories/user.repository.js";
import { VerificationRepository } from "../repositories/verification.repository.js";
import { AuditService } from "../services/audit.service.js";
import { AuthService, type AuthServicePolicy } from "../services/auth.service.js";
import { createEmailService } from "../services/email/email.service.js";
import type { EmailProvider } from "../services/email/email.types.js";
import { SessionService } from "../services/session.service.js";
import type { SessionPolicyConfig } from "../types/auth.types.js";

export interface CreateAuthRouterOptions {
  env: EnvConfig;
  prisma: PrismaClient;
  logger?: Logger;
  emailProvider?: EmailProvider;
  enableRateLimit?: boolean;
  authPolicyOverrides?: Partial<AuthServicePolicy>;
}

export function createAuthRouter(options: CreateAuthRouterOptions): Router {
  const { env, prisma } = options;
  const isProduction = env.NODE_ENV === "production";
  const rateLimitEnabled = options.enableRateLimit !== false;

  const sessionPolicy: SessionPolicyConfig = {
    customerIdleMs: env.CUSTOMER_SESSION_IDLE_HOURS * 60 * 60 * 1000,
    customerAbsoluteMs: env.CUSTOMER_SESSION_ABSOLUTE_DAYS * 24 * 60 * 60 * 1000,
    customerRememberAbsoluteMs: env.CUSTOMER_SESSION_REMEMBER_DAYS * 24 * 60 * 60 * 1000,
    adminIdleMs: env.ADMIN_SESSION_IDLE_MINUTES * 60 * 1000,
    adminAbsoluteMs: env.ADMIN_SESSION_ABSOLUTE_HOURS * 60 * 60 * 1000,
    lastSeenTouchThresholdMs: 5 * 60 * 1000,
  };

  const userRepository = new UserRepository(prisma);
  const sessionRepository = new SessionRepository(prisma);
  const verificationRepository = new VerificationRepository(prisma);
  const authorizationRepository = new AuthorizationRepository(prisma);
  const auditRepository = new AuditRepository(prisma);

  const sessionService = new SessionService(sessionRepository, sessionPolicy);
  const auditService = new AuditService(auditRepository);
  const emailService = createEmailService(env, options.logger, options.emailProvider);

  const authService = new AuthService(
    {
      prisma,
      userRepository,
      sessionRepository,
      verificationRepository,
      authorizationRepository,
      sessionService,
      auditService,
      emailService,
    },
    {
      emailVerificationTtlMs: env.EMAIL_VERIFICATION_TTL_HOURS * 60 * 60 * 1000,
      passwordResetTtlMs: env.PASSWORD_RESET_TTL_MINUTES * 60 * 1000,
      ...options.authPolicyOverrides,
    },
  );

  const controller = new AuthController(authService, isProduction);

  const authOptional = createAuthenticateMiddleware({
    sessionService,
    context: "CUSTOMER",
    isProduction,
    mode: "optional",
  });
  const authRequired = createAuthenticateMiddleware({
    sessionService,
    context: "CUSTOMER",
    isProduction,
    mode: "required",
  });

  const csrfStrict = createCsrfProtectionMiddleware({
    allowedOrigins: [env.STOREFRONT_URL, env.ADMIN_URL],
    isProduction,
    requireTokenForAuthenticated: true,
    requireTokenForUnauthenticated: true,
  });

  // Independent per-endpoint rate-limiting policies
  const registerLimiter = createAuthRateLimiter({
    policy: "register",
    ipMax: 10,
    accountMax: 5,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const loginLimiter = createAuthRateLimiter({
    policy: "login",
    ipMax: 20,
    accountMax: 8,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const resendLimiter = createAuthRateLimiter({
    policy: "resend_verification",
    ipMax: 10,
    accountMax: 3,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const forgotLimiter = createAuthRateLimiter({
    policy: "forgot_password",
    ipMax: 10,
    accountMax: 3,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const resetLimiter = createAuthRateLimiter({
    policy: "reset_password",
    ipMax: 10,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const changePasswordLimiter = createAuthRateLimiter({
    policy: "change_password",
    ipMax: 10,
    accountMax: 5,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });
  const refreshLimiter = createAuthRateLimiter({
    policy: "session_refresh",
    ipMax: 30,
    accountMax: 20,
    windowMs: 15 * 60 * 1000,
    enabled: rateLimitEnabled,
  });

  const router = Router();

  // CSRF bootstrap (works for both unauthenticated and authenticated callers)
  router.get("/csrf", authOptional, controller.getCsrf);

  // Registration & email verification
  router.post(
    "/register",
    authOptional,
    csrfStrict,
    registerLimiter,
    validateRequest({ body: registerRequestSchema }),
    controller.register,
  );
  router.post(
    "/verify-email",
    authOptional,
    csrfStrict,
    resetLimiter,
    validateRequest({ body: verifyEmailRequestSchema }),
    controller.verifyEmail,
  );
  router.post(
    "/resend-verification",
    authOptional,
    csrfStrict,
    resendLimiter,
    validateRequest({ body: resendVerificationRequestSchema }),
    controller.resendVerification,
  );

  // Login & session lifecycle
  router.post(
    "/login",
    authOptional,
    csrfStrict,
    loginLimiter,
    validateRequest({ body: loginRequestSchema }),
    controller.login,
  );
  router.get("/me", authRequired, controller.me);
  router.post("/logout", authOptional, csrfStrict, controller.logout);
  router.post("/logout-all", authRequired, csrfStrict, controller.logoutAll);
  router.get("/sessions", authRequired, controller.listSessions);
  router.delete(
    "/sessions/:id",
    authRequired,
    csrfStrict,
    validateRequest({ params: idParamSchema }),
    controller.revokeSession,
  );
  router.post("/refresh", authRequired, csrfStrict, refreshLimiter, controller.refresh);

  // Password recovery & password change
  router.post(
    "/forgot-password",
    authOptional,
    csrfStrict,
    forgotLimiter,
    validateRequest({ body: passwordResetRequestSchema }),
    controller.forgotPassword,
  );
  router.post(
    "/reset-password",
    authOptional,
    csrfStrict,
    resetLimiter,
    validateRequest({ body: passwordResetConfirmSchema }),
    controller.resetPassword,
  );
  router.post(
    "/change-password",
    authRequired,
    csrfStrict,
    changePasswordLimiter,
    validateRequest({ body: changePasswordRequestSchema }),
    controller.changePassword,
  );

  return router;
}
