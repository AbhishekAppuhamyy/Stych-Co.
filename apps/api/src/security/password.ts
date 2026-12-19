import argon2 from "argon2";

/**
 * OWASP Password Storage Cheat Sheet aligned Argon2id parameters:
 * - memoryCost: 19,456 KiB (19 MiB)
 * - timeCost: 2 iterations
 * - parallelism: 1 thread
 * - hashLength: 32 bytes (256-bit)
 */
export const ARGON2_OPTIONS = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32,
} as const;

export async function hashPassword(plainPassword: string): Promise<string> {
  if (typeof plainPassword !== "string" || plainPassword.length === 0) {
    throw new Error("Password must be a non-empty string.");
  }
  return argon2.hash(plainPassword, ARGON2_OPTIONS);
}

export async function verifyPassword(
  storedHash: string,
  candidatePassword: string,
): Promise<boolean> {
  if (
    typeof storedHash !== "string" ||
    typeof candidatePassword !== "string" ||
    !storedHash.startsWith("$argon2id$") ||
    candidatePassword.length === 0
  ) {
    return false;
  }

  try {
    return await argon2.verify(storedHash, candidatePassword);
  } catch {
    return false;
  }
}

export function needsPasswordRehash(storedHash: string): boolean {
  if (typeof storedHash !== "string" || !storedHash.startsWith("$argon2id$")) {
    return true;
  }

  try {
    return argon2.needsRehash(storedHash, ARGON2_OPTIONS);
  } catch {
    return true;
  }
}
