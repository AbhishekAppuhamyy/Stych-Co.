import {
  ApiClientError,
  type AuthMessageData,
  type AuthSessionData,
  type ChangePasswordRequest,
  type LoginRequest,
  type PasswordResetConfirm,
  type PasswordResetRequest,
  type PublicSessionDto,
  type RegisterRequest,
  type ResendVerificationRequest,
  type VerifyEmailRequest,
} from "@stychco/shared";
import { createBrowserApiClient } from "@/lib/api";
import { clearCsrfToken, ensureCsrfToken, refreshCsrfToken } from "./csrf";

async function postWithCsrf<TResponse>(endpoint: string, body?: unknown): Promise<TResponse> {
  const client = createBrowserApiClient();
  const csrfToken = await ensureCsrfToken();

  try {
    return await client.post<TResponse>(endpoint, body, {
      headers: { "X-CSRF-Token": csrfToken },
    });
  } catch (error) {
    // Single controlled CSRF recovery if the pre-auth/session CSRF context rotated
    if (error instanceof ApiClientError && error.status === 403 && /csrf/i.test(error.message)) {
      const freshToken = await refreshCsrfToken();
      return await client.post<TResponse>(endpoint, body, {
        headers: { "X-CSRF-Token": freshToken },
      });
    }
    throw error;
  }
}

export async function fetchCurrentUser(): Promise<AuthSessionData | null> {
  const client = createBrowserApiClient();
  try {
    return await client.get<AuthSessionData>("/auth/me");
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 401) {
      return null;
    }
    throw error;
  }
}

export async function registerAccount(input: RegisterRequest): Promise<AuthMessageData> {
  return postWithCsrf<AuthMessageData>("/auth/register", input);
}

export async function verifyEmailAddress(input: VerifyEmailRequest): Promise<AuthMessageData> {
  return postWithCsrf<AuthMessageData>("/auth/verify-email", input);
}

export async function resendVerificationEmail(
  input: ResendVerificationRequest,
): Promise<AuthMessageData> {
  return postWithCsrf<AuthMessageData>("/auth/resend-verification", input);
}

export async function loginAccount(input: LoginRequest): Promise<AuthSessionData> {
  const data = await postWithCsrf<AuthSessionData>("/auth/login", input);
  // Rotate CSRF token immediately after login so authenticated mutations use the session-bound token
  clearCsrfToken();
  await refreshCsrfToken().catch(() => {
    // Non-fatal: next mutation will re-fetch CSRF token
  });
  return data;
}

export async function logoutAccount(): Promise<AuthMessageData> {
  try {
    return await postWithCsrf<AuthMessageData>("/auth/logout");
  } finally {
    clearCsrfToken();
  }
}

export async function refreshAuthSession(): Promise<{ session: PublicSessionDto }> {
  const data = await postWithCsrf<{ session: PublicSessionDto }>("/auth/refresh");
  clearCsrfToken();
  await refreshCsrfToken().catch(() => {});
  return data;
}

export async function requestPasswordReset(input: PasswordResetRequest): Promise<AuthMessageData> {
  return postWithCsrf<AuthMessageData>("/auth/forgot-password", input);
}

export async function confirmPasswordReset(input: PasswordResetConfirm): Promise<AuthMessageData> {
  const data = await postWithCsrf<AuthMessageData>("/auth/reset-password", input);
  clearCsrfToken();
  return data;
}

export async function changeAccountPassword(
  input: ChangePasswordRequest,
): Promise<AuthMessageData> {
  const data = await postWithCsrf<AuthMessageData>("/auth/change-password", input);
  clearCsrfToken();
  return data;
}

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiClientError) {
    if (error.status === 429) {
      return "Too many attempts. Please wait a moment before trying again.";
    }
    if (error.status === 503) {
      return "Our authentication service is temporarily unavailable. Please try again shortly.";
    }
    if (error.code === "MFA_REQUIRED") {
      return "Multi-factor authentication is enabled on this account. Additional verification is required to sign in.";
    }
    if (error.code === "EMAIL_NOT_VERIFIED") {
      return "Please verify your email address before signing in.";
    }
    if (error.code === "ACCOUNT_SUSPENDED" || error.code === "ACCOUNT_DISABLED") {
      return "This account is currently unable to sign in. Please contact support.";
    }
    if (error.code === "INVALID_CREDENTIALS") {
      return "The email address or password you entered is incorrect.";
    }
    if (error.code === "TOKEN_INVALID_OR_EXPIRED") {
      return "This link is invalid or has expired. Please request a new one.";
    }
    return error.message || fallback;
  }
  return fallback;
}
