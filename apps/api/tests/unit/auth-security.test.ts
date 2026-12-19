import { describe, expect, it } from "vitest";
import { ForbiddenError } from "../../src/errors/AppError.js";
import {
  buildClearSessionCookieOptions,
  buildSessionCookieOptions,
  getSessionCookieName,
  parseCookieHeader,
} from "../../src/security/cookie-config.js";
import {
  decryptMfaSecret,
  encryptMfaSecret,
  type MfaKeyRing,
} from "../../src/security/mfa-encryption.js";
import {
  ARGON2_OPTIONS,
  hashPassword,
  needsPasswordRehash,
  verifyPassword,
} from "../../src/security/password.js";
import {
  deriveSessionCsrfToken,
  generateOpaqueToken,
  generateRecoveryCodes,
  hashToken,
  verifySessionCsrfToken,
  verifyTokenDigest,
} from "../../src/security/tokens.js";
import { maskIpPrefix, sanitizeAuditMetadata } from "../../src/services/audit.service.js";
import {
  assertCanAssignRole,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  hasRole,
} from "../../src/services/permission.service.js";
import type { AuthenticatedContext } from "../../src/types/auth.types.js";

describe("Part 04.1 authentication security primitives", () => {
  it("hashes and verifies passwords with Argon2id, unique salts, safe failure on malformed hashes, and rehash detection", async () => {
    const password = "stychco synthetic passphrase 2026!";
    const hashA = await hashPassword(password);
    const hashB = await hashPassword(password);

    expect(hashA).toContain("$argon2id$");
    expect(hashA).not.toBe(hashB); // unique salts
    expect(hashA).toContain(`m=${ARGON2_OPTIONS.memoryCost}`);
    expect(hashA).toContain(`t=${ARGON2_OPTIONS.timeCost}`);

    expect(await verifyPassword(hashA, password)).toBe(true);
    expect(await verifyPassword(hashA, "wrong synthetic passphrase 2026!")).toBe(false);

    // Malformed hashes fail safely without throwing
    expect(await verifyPassword("not-a-valid-hash", password)).toBe(false);
    expect(await verifyPassword("", password)).toBe(false);

    // Current hash does not need rehash; legacy weak hash triggers rehash
    expect(needsPasswordRehash(hashA)).toBe(false);
    expect(needsPasswordRehash("$argon2id$v=19$m=4096,t=1,p=1$abc$def")).toBe(true);
  });

  it("generates high-entropy opaque tokens with purpose-separated SHA-256 digests and CSRF bindings", () => {
    const tokenA = generateOpaqueToken();
    const tokenB = generateOpaqueToken();
    expect(tokenA).not.toBe(tokenB);
    expect(tokenA.length).toBeGreaterThanOrEqual(43);

    const sessionDigest = hashToken("session", tokenA);
    const resetDigest = hashToken("password_reset", tokenA);
    const verifyDigest = hashToken("email_verification", tokenA);

    // Same raw token hashed under different purposes produces distinct digests
    expect(sessionDigest).not.toBe(resetDigest);
    expect(sessionDigest).not.toBe(verifyDigest);
    expect(verifyTokenDigest("session", tokenA, sessionDigest)).toBe(true);
    expect(verifyTokenDigest("password_reset", tokenA, sessionDigest)).toBe(false);

    // Session-bound CSRF tokens verify cleanly and reject tampering
    const csrfToken = deriveSessionCsrfToken(sessionDigest);
    expect(verifySessionCsrfToken(sessionDigest, csrfToken)).toBe(true);
    expect(verifySessionCsrfToken(sessionDigest, "tampered-csrf-token")).toBe(false);
    expect(verifySessionCsrfToken(hashToken("session", tokenB), csrfToken)).toBe(false);

    // Recovery codes are unique and normalized
    const codes = generateRecoveryCodes(8);
    expect(codes).toHaveLength(8);
    expect(new Set(codes.map((c) => c.code)).size).toBe(8);
    expect(codes[0]?.code).toMatch(/^[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
  });

  it("encrypts and decrypts MFA TOTP secrets with AES-256-GCM, unique nonces, tamper detection, and key rotation", () => {
    const keyV1 = "a".repeat(64);
    const keyV2 = "b".repeat(64);
    const ring: MfaKeyRing = { v1: keyV1, v2: keyV2 };

    const syntheticTotpSecret = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    const enc1 = encryptMfaSecret(syntheticTotpSecret, keyV1, "v1");
    const enc2 = encryptMfaSecret(syntheticTotpSecret, keyV1, "v1");

    expect(enc1.encryptionKeyVersion).toBe("v1");
    expect(enc1.encryptedSecret).not.toContain(syntheticTotpSecret);
    expect(enc1.encryptedSecret).not.toBe(enc2.encryptedSecret); // unique IV per call

    expect(decryptMfaSecret(enc1.encryptedSecret, ring)).toBe(syntheticTotpSecret);

    // Key rotation: v1 ciphertext still decrypts while v2 encrypts new records
    const encV2 = encryptMfaSecret(syntheticTotpSecret, keyV2, "v2");
    expect(encV2.encryptionKeyVersion).toBe("v2");
    expect(decryptMfaSecret(encV2.encryptedSecret, ring)).toBe(syntheticTotpSecret);

    // Tampered ciphertext or wrong key fails authentication tag verification
    const tampered = `${enc1.encryptedSecret.slice(0, -4)}AAAA`;
    expect(() => decryptMfaSecret(tampered, ring)).toThrow();
    expect(() => decryptMfaSecret(enc1.encryptedSecret, { v1: keyV2 })).toThrow();
  });

  it("builds secure HttpOnly session cookie options for dev vs prod and separates customer/admin cookies", () => {
    expect(getSessionCookieName("CUSTOMER", true)).toBe("__Host-stychco_session");
    expect(getSessionCookieName("ADMIN", true)).toBe("__Host-stychco_admin_session");
    expect(getSessionCookieName("CUSTOMER", false)).toBe("stychco_session");
    expect(getSessionCookieName("ADMIN", false)).toBe("stychco_admin_session");

    const prodOpts = buildSessionCookieOptions({
      isProduction: true,
      context: "ADMIN",
      expiresAt: new Date("2027-01-01T00:00:00.000Z"),
    });
    expect(prodOpts.httpOnly).toBe(true);
    expect(prodOpts.secure).toBe(true);
    expect(prodOpts.sameSite).toBe("strict");
    expect(prodOpts.path).toBe("/");

    const clearOpts = buildClearSessionCookieOptions("CUSTOMER", true);
    expect(clearOpts.httpOnly).toBe(true);
    expect(clearOpts.secure).toBe(true);
    expect(clearOpts.maxAge).toBe(0);

    const parsed = parseCookieHeader("foo=bar; __Host-stychco_session=tok123; theme=dark");
    expect(parsed["__Host-stychco_session"]).toBe("tok123");
  });

  it("sanitizes audit metadata to strip secrets and masks IP addresses to privacy prefixes", () => {
    const sanitized = sanitizeAuditMetadata({
      reason: "login_failed",
      password: "raw-secret-password",
      sessionToken: "raw-session-token",
      nested: {
        totpSecret: "raw-totp-secret",
        safeCount: 3,
      },
    }) as Record<string, unknown>;

    expect(sanitized.reason).toBe("login_failed");
    expect(sanitized.password).toBe("[REDACTED]");
    expect(sanitized.sessionToken).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).totpSecret).toBe("[REDACTED]");
    expect((sanitized.nested as Record<string, unknown>).safeCount).toBe(3);

    expect(maskIpPrefix("203.94.12.88")).toBe("203.94.12.0/24");
    expect(maskIpPrefix("::ffff:192.168.1.42")).toBe("192.168.1.0/24");
    expect(maskIpPrefix("2001:db8:85a3::8a2e:370:7334")).toBe("2001:db8:85a3::/48");
  });

  it("enforces deny-by-default RBAC helper checks and blocks non-admin privileged role assignment", () => {
    expect(hasRole(undefined, "CUSTOMER")).toBe(false);
    expect(hasPermission(undefined, "orders.read")).toBe(false);
    expect(hasAllPermissions(undefined, [])).toBe(false);
    expect(hasAnyPermission(undefined, [])).toBe(false);

    const customerCtx: AuthenticatedContext = {
      userId: "u1",
      email: "c@example.com",
      accountStatus: "ACTIVE",
      emailVerifiedAt: new Date(),
      sessionId: "s1",
      sessionTokenHash: "h1",
      sessionContext: "CUSTOMER",
      authenticationLevel: "PASSWORD",
      mfaVerifiedAt: null,
      roles: ["CUSTOMER"],
      permissions: [],
    };

    const staffAdminCtx: AuthenticatedContext = {
      ...customerCtx,
      sessionContext: "ADMIN",
      roles: ["SUPER_ADMIN"],
      permissions: ["staff.manage", "orders.read"],
    };

    // Public/customer actors cannot assign privileged roles
    expect(() => assertCanAssignRole(undefined, "SUPER_ADMIN")).toThrow(ForbiddenError);
    expect(() => assertCanAssignRole(customerCtx, "ORDER_MANAGER")).toThrow(ForbiddenError);

    // Public registration assigning CUSTOMER role is permitted
    expect(() => assertCanAssignRole(undefined, "CUSTOMER")).not.toThrow();

    // Admin with staff.manage can assign privileged roles
    expect(() => assertCanAssignRole(staffAdminCtx, "ORDER_MANAGER")).not.toThrow();
    expect(hasAllPermissions(staffAdminCtx, ["staff.manage", "orders.read"])).toBe(true);
    expect(hasAnyPermission(staffAdminCtx, ["catalogue.manage", "orders.read"])).toBe(true);
  });
});
