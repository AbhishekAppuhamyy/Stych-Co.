import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH_BYTES = 12;
const AUTH_TAG_LENGTH_BYTES = 16;

export type MfaKeyRing = Readonly<Record<string, string>>;

function parseHexKey(hexKey: string): Buffer {
  if (!/^[0-9a-f]{64}$/i.test(hexKey)) {
    throw new Error("MFA encryption key must be a 64-character hex string (256-bit).");
  }
  return Buffer.from(hexKey, "hex");
}

/**
 * Encrypts a TOTP secret using AES-256-GCM with a unique 96-bit random IV per call.
 * Output format: `<keyVersion>:<iv_b64url>:<authTag_b64url>:<ciphertext_b64url>`
 */
export function encryptMfaSecret(
  plaintextSecret: string,
  keyHex: string,
  keyVersion = "v1",
): { encryptedSecret: string; encryptionKeyVersion: string } {
  if (!plaintextSecret || typeof plaintextSecret !== "string") {
    throw new Error("MFA secret must be a non-empty string.");
  }

  const key = parseHexKey(keyHex);
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH_BYTES,
  });

  const ciphertext = Buffer.concat([cipher.update(plaintextSecret, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const payload = [
    keyVersion,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(":");

  return {
    encryptedSecret: payload,
    encryptionKeyVersion: keyVersion,
  };
}

/**
 * Decrypts and authenticates an AES-256-GCM encrypted MFA secret using the versioned key ring.
 */
export function decryptMfaSecret(encryptedPayload: string, keyRing: MfaKeyRing): string {
  const parts = encryptedPayload.split(":");
  if (parts.length !== 4) {
    throw new Error("Malformed encrypted MFA payload.");
  }

  const [keyVersion, ivB64, tagB64, dataB64] = parts;
  if (!keyVersion || !ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted MFA payload.");
  }

  const keyHex = keyRing[keyVersion];
  if (!keyHex) {
    throw new Error(`MFA decryption key version '${keyVersion}' is not configured.`);
  }

  const key = parseHexKey(keyHex);
  const iv = Buffer.from(ivB64, "base64url");
  const authTag = Buffer.from(tagB64, "base64url");
  const ciphertext = Buffer.from(dataB64, "base64url");

  if (iv.length !== IV_LENGTH_BYTES || authTag.length !== AUTH_TAG_LENGTH_BYTES) {
    throw new Error("Invalid MFA ciphertext metadata.");
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH_BYTES,
  });
  decipher.setAuthTag(authTag);

  const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return plaintext.toString("utf8");
}
