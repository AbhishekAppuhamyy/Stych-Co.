# Multi-Factor Authentication (MFA) Security Foundations (`stych&co`)

> **Stage:** Part 04.1 — Authentication Database & Security Foundations  
> **Note:** TOTP enrollment and verification HTTP routes will be implemented in Part 04.2+.

## 1. Encrypted TOTP Secret Storage

Implemented in [mfa-encryption.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/security/mfa-encryption.ts):

- **Cipher:** `AES-256-GCM` (authenticated encryption with 128-bit authentication tag).
- **Nonce/IV:** Unique 96-bit (`12`-byte) CSPRNG IV generated per encryption call (`crypto.randomBytes(12)`).
- **Key management:** 256-bit (`64`-char hex) key supplied exclusively via `MFA_ENCRYPTION_KEY` environment variable (required in `NODE_ENV=production`, never stored in PostgreSQL or version control).
- **Payload format:** `<keyVersion>:<iv_b64url>:<authTag_b64url>:<ciphertext_b64url>`.
- **Key rotation:** Versioned key ring (`MfaKeyRing`) enables zero-downtime decryption of older `v1` records while encrypting newly enrolled/re-encrypted credentials under `v2`.
- **Replay prevention:** `mfa_credentials.last_accepted_time_step` (`BIGINT`) reserves monotonic TOTP time-step tracking so a single 30-second OTP cannot be replayed.
- **Pending vs enabled state:** Separate `verified_at`, `enabled_at`, and `disabled_at` timestamps distinguish unverified enrollment from active MFA.

## 2. Single-Use MFA Recovery Codes

- Generated via `generateRecoveryCodes()` using `crypto.randomBytes(8)` (64 bits per code, formatted `XXXX-XXXX-XXXX-XXXX`).
- Stored in `mfa_recovery_codes` strictly as domain-separated SHA-256 digests (`mfa_recovery:<code>`).
- Regenerating codes atomically marks all prior unconsumed codes as consumed before inserting new digests.
- Consumption uses a conditional `updateMany({ where: { userId, codeHash, consumedAt: null } })` preventing concurrent replay.
