import { describe, expect, it } from "vitest";
import {
  changePasswordRequestSchema,
  loginRequestSchema,
  normalizeEmail,
  PASSWORD_POLICY,
  passwordResetConfirmSchema,
  passwordSchema,
  registerRequestSchema,
  resendVerificationRequestSchema,
  toPublicSessionDto,
  toPublicSessionListItemDto,
  toPublicUserDto,
} from "../src/index.js";

describe("shared auth contracts and password policy", () => {
  it("normalizes email addresses consistently (trim + lowercase)", () => {
    expect(normalizeEmail("  Studio.Owner@StychAndCo.LK  ")).toBe("studio.owner@stychandco.lk");
  });

  it("enforces OWASP/NIST password length, preserves spaces and Unicode, and rejects common passwords", () => {
    expect(PASSWORD_POLICY.MIN_LENGTH).toBe(15);
    expect(PASSWORD_POLICY.MAX_LENGTH).toBe(128);

    // Too short (< 15)
    expect(passwordSchema.safeParse("ShortPass123!").success).toBe(false);

    // Too long (> 128)
    expect(passwordSchema.safeParse("a".repeat(129)).success).toBe(false);

    // Common breached password (even if >= 15 chars)
    expect(passwordSchema.safeParse("correcthorsebatterystaple").success).toBe(false);
    expect(passwordSchema.safeParse("1234567890123456").success).toBe(false);

    // Valid passphrase with leading/trailing spaces and Unicode must NOT be trimmed
    const unicodePassphrase = "  colombo linen studio 🇱🇰 2026  ";
    const parsed = passwordSchema.safeParse(unicodePassphrase);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toBe(unicodePassphrase);
    }
  });

  it("rejects unknown mass-assignment fields such as roles or isAdmin on auth schemas", () => {
    const regResult = registerRequestSchema.safeParse({
      email: "customer@example.com",
      password: "a very strong synthetic passphrase 2026",
      confirmPassword: "a very strong synthetic passphrase 2026",
      roles: ["super_admin"],
      isAdmin: true,
    });
    expect(regResult.success).toBe(false);

    // Mismatched password confirmation rejected
    expect(
      registerRequestSchema.safeParse({
        email: "customer@example.com",
        password: "a very strong synthetic passphrase 2026",
        confirmPassword: "different synthetic passphrase 2026",
      }).success,
    ).toBe(false);

    // Change password rejects reusing the current password
    expect(
      changePasswordRequestSchema.safeParse({
        currentPassword: "a very strong synthetic passphrase 2026",
        newPassword: "a very strong synthetic passphrase 2026",
        confirmPassword: "a very strong synthetic passphrase 2026",
      }).success,
    ).toBe(false);

    expect(
      resendVerificationRequestSchema.safeParse({
        email: "customer@example.com",
      }).success,
    ).toBe(true);

    const loginResult = loginRequestSchema.safeParse({
      email: "customer@example.com",
      password: "any-password",
      accountStatus: "ACTIVE",
    });
    expect(loginResult.success).toBe(false);

    const resetResult = passwordResetConfirmSchema.safeParse({
      token: "a".repeat(32),
      newPassword: "a very strong new synthetic passphrase 2026",
      confirmPassword: "a very strong new synthetic passphrase 2026",
      userId: "00000000-0000-0000-0000-000000000000",
    });
    expect(resetResult.success).toBe(false);
  });

  it("maps user and session records to safe public DTOs without leaking passwordHash or tokenHash", () => {
    const now = new Date("2026-12-19T00:00:00.000Z");
    const rawUser = {
      id: "11111111-1111-4111-8111-111111111111",
      email: "member@stychandco.lk",
      accountStatus: "ACTIVE" as const,
      emailVerifiedAt: now,
      createdAt: now,
      roles: ["customer"],
      permissions: [],
      passwordHash: "$argon2id$v=19$m=19456,t=2,p=1$fake$hash",
    };

    const publicUser = toPublicUserDto(rawUser);
    expect(publicUser).toEqual({
      id: rawUser.id,
      email: rawUser.email,
      accountStatus: "ACTIVE",
      emailVerifiedAt: now.toISOString(),
      roles: ["customer"],
      permissions: [],
      createdAt: now.toISOString(),
    });
    expect("passwordHash" in publicUser).toBe(false);

    const rawSession = {
      id: "22222222-2222-4222-8222-222222222222",
      context: "CUSTOMER" as const,
      authenticationLevel: "PASSWORD" as const,
      mfaVerifiedAt: null,
      createdAt: now,
      lastSeenAt: now,
      expiresAt: now,
      tokenHash: "deadbeef".repeat(8),
    };

    const publicSession = toPublicSessionDto(rawSession);
    expect("tokenHash" in publicSession).toBe(false);
    expect(publicSession.mfaVerifiedAt).toBeNull();

    const listItem = toPublicSessionListItemDto(
      { ...rawSession, userAgentSummary: "Chrome / Windows" },
      rawSession.id,
    );
    expect(listItem.isCurrent).toBe(true);
    expect(listItem.userAgentSummary).toBe("Chrome / Windows");
    expect("tokenHash" in listItem).toBe(false);
  });
});
