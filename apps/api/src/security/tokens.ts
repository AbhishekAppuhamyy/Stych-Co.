import crypto from "node:crypto";

export type TokenPurpose =
  "session" | "email_verification" | "password_reset" | "mfa_recovery" | "csrf";

const BASE64URL_TOKEN_REGEX = /^[A-Za-z0-9_-]{16,256}$/;

/**
 * Generates a cryptographically secure URL-safe opaque token (default: 256 bits).
 */
export function generateOpaqueToken(byteLength = 32): string {
  if (!Number.isInteger(byteLength) || byteLength < 16 || byteLength > 64) {
    throw new RangeError("Token byteLength must be an integer between 16 and 64.");
  }
  return crypto.randomBytes(byteLength).toString("base64url");
}

/**
 * Computes a domain-separated SHA-256 hex digest so tokens from one purpose
 * (e.g., email verification) can never be replayed in another (e.g., password reset).
 */
export function hashToken(purpose: TokenPurpose, rawToken: string): string {
  if (typeof rawToken !== "string" || rawToken.length < 8) {
    throw new Error("Invalid token input.");
  }
  return crypto.createHash("sha256").update(`${purpose}:${rawToken}`, "utf8").digest("hex");
}

export function isWellFormedOpaqueToken(rawToken: string): boolean {
  return typeof rawToken === "string" && BASE64URL_TOKEN_REGEX.test(rawToken);
}

export function verifyTokenDigest(
  purpose: TokenPurpose,
  rawToken: string,
  expectedDigestHex: string,
): boolean {
  if (!rawToken || !expectedDigestHex || !/^[0-9a-f]{64}$/i.test(expectedDigestHex)) {
    return false;
  }
  try {
    const computed = Buffer.from(hashToken(purpose, rawToken), "hex");
    const expected = Buffer.from(expectedDigestHex, "hex");
    if (computed.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(computed, expected);
  } catch {
    return false;
  }
}

/**
 * Generates high-entropy human-enterable recovery codes (10 bytes = 80 bits each)
 * paired with their domain-separated SHA-256 digests.
 */
export function generateRecoveryCodes(count = 10): Array<{ code: string; codeHash: string }> {
  const results: Array<{ code: string; codeHash: string }> = [];
  for (let i = 0; i < count; i += 1) {
    const hex = crypto.randomBytes(8).toString("hex").toUpperCase();
    const formatted = `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
    results.push({
      code: formatted,
      codeHash: hashToken("mfa_recovery", formatted),
    });
  }
  return results;
}

export function normalizeRecoveryCode(rawCode: string): string {
  return rawCode.trim().toUpperCase();
}

export function deriveSessionCsrfToken(sessionTokenHash: string): string {
  return crypto.createHash("sha256").update(`csrf:${sessionTokenHash}`, "utf8").digest("base64url");
}

export function verifySessionCsrfToken(sessionTokenHash: string, candidateToken: string): boolean {
  if (typeof candidateToken !== "string" || candidateToken.length === 0) {
    return false;
  }
  const expected = Buffer.from(deriveSessionCsrfToken(sessionTokenHash), "utf8");
  const candidate = Buffer.from(candidateToken, "utf8");
  if (expected.length !== candidate.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, candidate);
}
