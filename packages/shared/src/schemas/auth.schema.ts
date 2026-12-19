import { z } from "zod";
import { emailSchema } from "./common.schema.js";

export const PASSWORD_POLICY = {
  MIN_LENGTH: 15,
  MAX_LENGTH: 128,
} as const;

const COMMON_COMPROMISED_PASSWORDS = new Set([
  "password1234567",
  "password12345678",
  "123456789012345",
  "1234567890123456",
  "qwertyuiopasdfg",
  "qwertyuiop12345",
  "letmein12345678",
  "welcome12345678",
  "admin1234567890",
  "stychandco12345",
  "correcthorsebatterystaple",
  "aaaaaaaaaaaaaaaa",
]);

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * OWASP / NIST SP 800-63B aligned password policy:
 * - Minimum 15 characters, maximum 128 characters (protects against DoS).
 * - Accepts spaces and Unicode; never automatically trims or truncates.
 * - Rejects commonly compromised passwords and trivial single-character repetition.
 */
export const passwordSchema = z
  .string()
  .min(
    PASSWORD_POLICY.MIN_LENGTH,
    `Password must be at least ${PASSWORD_POLICY.MIN_LENGTH} characters`,
  )
  .max(
    PASSWORD_POLICY.MAX_LENGTH,
    `Password must be at most ${PASSWORD_POLICY.MAX_LENGTH} characters`,
  )
  .refine(
    (val) => !COMMON_COMPROMISED_PASSWORDS.has(val.toLowerCase()),
    "This password is too common and cannot be used",
  )
  .refine((val) => new Set(val).size >= 4, "Password must contain more character variety");

export const opaqueTokenInputSchema = z
  .string()
  .min(16, "Invalid token format")
  .max(256, "Invalid token format")
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid token format");

export const registerRequestSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const loginRequestSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Password is required").max(PASSWORD_POLICY.MAX_LENGTH),
    rememberMe: z.boolean().optional().default(false),
  })
  .strict();

export const verifyEmailRequestSchema = z
  .object({
    token: opaqueTokenInputSchema,
  })
  .strict();

export const passwordResetRequestSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const passwordResetConfirmSchema = z
  .object({
    token: opaqueTokenInputSchema,
    newPassword: passwordSchema,
  })
  .strict();

export type RegisterRequest = z.infer<typeof registerRequestSchema>;
export type LoginRequest = z.infer<typeof loginRequestSchema>;
export type VerifyEmailRequest = z.infer<typeof verifyEmailRequestSchema>;
export type PasswordResetRequest = z.infer<typeof passwordResetRequestSchema>;
export type PasswordResetConfirm = z.infer<typeof passwordResetConfirmSchema>;
