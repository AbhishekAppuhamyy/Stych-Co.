import type {
  AuthCsrfData,
  AuthMessageData,
  AuthSessionData,
  AuthSessionListData,
  ChangePasswordRequest,
  IdParam,
  LoginRequest,
  PasswordResetConfirm,
  PasswordResetRequest,
  RegisterRequest,
  ResendVerificationRequest,
  VerifyEmailRequest,
} from "@stychco/shared";
import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/AppError.js";
import { getAuthContext } from "../middleware/authenticate.js";
import type { ValidatedRequestData } from "../middleware/validate.js";
import {
  buildClearPreAuthCsrfCookieOptions,
  buildClearSessionCookieOptions,
  buildPreAuthCsrfCookieOptions,
  buildSessionCookieOptions,
  getPreAuthCsrfCookieName,
  getSessionCookieName,
  parseCookieHeader,
} from "../security/cookie-config.js";
import { deriveSessionCsrfToken, generateOpaqueToken, hashToken } from "../security/tokens.js";
import type { AuthRequestMeta, AuthService } from "../services/auth.service.js";
import { sendAccepted, sendSuccess } from "../utils/apiResponse.js";

const PRE_AUTH_CSRF_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

function extractMeta(req: Request, res: Response): AuthRequestMeta {
  return {
    requestId: typeof res.locals.requestId === "string" ? res.locals.requestId : null,
    clientIp: req.ip || req.socket.remoteAddress || null,
    userAgent: typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : null,
  };
}

function getValidated<TBody = unknown, TParams = unknown>(
  res: Response,
): ValidatedRequestData<TBody, TParams> {
  return res.locals.validated as ValidatedRequestData<TBody, TParams>;
}

export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly isProduction: boolean,
  ) {}

  getCsrf = (_req: Request, res: Response): void => {
    const auth = getAuthContext(res);
    if (auth) {
      const data: AuthCsrfData = {
        csrfToken: deriveSessionCsrfToken(auth.sessionTokenHash),
      };
      sendSuccess(res, data);
      return;
    }

    const rawNonce = generateOpaqueToken();
    const nonceHash = hashToken("csrf", rawNonce);
    const expiresAt = new Date(Date.now() + PRE_AUTH_CSRF_TTL_MS);

    res.cookie(
      getPreAuthCsrfCookieName(this.isProduction),
      rawNonce,
      buildPreAuthCsrfCookieOptions(this.isProduction, expiresAt),
    );

    const data: AuthCsrfData = {
      csrfToken: deriveSessionCsrfToken(nonceHash),
    };
    sendSuccess(res, data);
  };

  register = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<RegisterRequest>(res);
      const result: AuthMessageData = await this.authService.registerCustomer(
        body,
        extractMeta(req, res),
      );
      sendAccepted(res, result);
    } catch (error) {
      next(error);
    }
  };

  verifyEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<VerifyEmailRequest>(res);
      const result: AuthMessageData = await this.authService.verifyEmail(
        body.token,
        extractMeta(req, res),
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };

  resendVerification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<ResendVerificationRequest>(res);
      const result: AuthMessageData = await this.authService.resendVerification(
        body.email,
        extractMeta(req, res),
      );
      sendAccepted(res, result);
    } catch (error) {
      next(error);
    }
  };

  login = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<LoginRequest>(res);
      const cookieName = getSessionCookieName("CUSTOMER", this.isProduction);
      const cookies = parseCookieHeader(req.headers.cookie);
      const priorSessionToken = cookies[cookieName];

      const result = await this.authService.loginCustomer(
        body,
        extractMeta(req, res),
        priorSessionToken,
      );

      // Clear pre-auth CSRF cookie so pre-auth CSRF tokens cannot be reused post-login
      res.clearCookie(
        getPreAuthCsrfCookieName(this.isProduction),
        buildClearPreAuthCsrfCookieOptions(this.isProduction),
      );

      res.cookie(
        cookieName,
        result.rawToken,
        buildSessionCookieOptions({
          context: "CUSTOMER",
          isProduction: this.isProduction,
          expiresAt: result.expiresAt,
        }),
      );

      const data: AuthSessionData = {
        user: result.user,
        session: result.session,
      };
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  me = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      const data: AuthSessionData = await this.authService.getCurrentUser(auth);
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  logout = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      await this.authService.logout(auth, extractMeta(req, res));

      res.clearCookie(
        getSessionCookieName("CUSTOMER", this.isProduction),
        buildClearSessionCookieOptions("CUSTOMER", this.isProduction),
      );
      res.clearCookie(
        getPreAuthCsrfCookieName(this.isProduction),
        buildClearPreAuthCsrfCookieOptions(this.isProduction),
      );

      const data: AuthMessageData = { message: "Signed out successfully." };
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  logoutAll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      await this.authService.logoutAll(auth, extractMeta(req, res));

      res.clearCookie(
        getSessionCookieName("CUSTOMER", this.isProduction),
        buildClearSessionCookieOptions("CUSTOMER", this.isProduction),
      );
      res.clearCookie(
        getPreAuthCsrfCookieName(this.isProduction),
        buildClearPreAuthCsrfCookieOptions(this.isProduction),
      );

      const data: AuthMessageData = { message: "Signed out from all devices successfully." };
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  listSessions = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      const sessions = await this.authService.listActiveSessions(auth);
      const data: AuthSessionListData = { sessions };
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  revokeSession = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      const { params } = getValidated<unknown, IdParam>(res);
      const result = await this.authService.revokeSessionById(
        auth,
        params.id,
        extractMeta(req, res),
      );

      if (result.revokedCurrent) {
        res.clearCookie(
          getSessionCookieName("CUSTOMER", this.isProduction),
          buildClearSessionCookieOptions("CUSTOMER", this.isProduction),
        );
      }

      const data: AuthMessageData = { message: "Session revoked successfully." };
      sendSuccess(res, data);
    } catch (error) {
      next(error);
    }
  };

  refresh = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      const result = await this.authService.refreshSession(auth, extractMeta(req, res));

      res.cookie(
        getSessionCookieName("CUSTOMER", this.isProduction),
        result.rawToken,
        buildSessionCookieOptions({
          context: "CUSTOMER",
          isProduction: this.isProduction,
          expiresAt: result.expiresAt,
        }),
      );

      sendSuccess(res, { session: result.session });
    } catch (error) {
      next(error);
    }
  };

  forgotPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<PasswordResetRequest>(res);
      const result: AuthMessageData = await this.authService.forgotPassword(
        body.email,
        extractMeta(req, res),
      );
      sendAccepted(res, result);
    } catch (error) {
      next(error);
    }
  };

  resetPassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { body } = getValidated<PasswordResetConfirm>(res);
      const result: AuthMessageData = await this.authService.resetPassword(
        body,
        extractMeta(req, res),
      );
      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };

  changePassword = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auth = getAuthContext(res);
      if (!auth) {
        next(new UnauthorizedError("Authentication required"));
        return;
      }
      const { body } = getValidated<ChangePasswordRequest>(res);
      const result: AuthMessageData = await this.authService.changePassword(
        auth,
        body,
        extractMeta(req, res),
      );

      res.clearCookie(
        getSessionCookieName("CUSTOMER", this.isProduction),
        buildClearSessionCookieOptions("CUSTOMER", this.isProduction),
      );

      sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  };
}
