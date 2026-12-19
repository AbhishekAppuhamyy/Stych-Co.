# Password Security Standard (`stych&co`)

> **Stage:** Part 04.1 — Authentication Database & Security Foundations

## 1. Password Policy (OWASP & NIST SP 800-63B Aligned)

Defined in [auth.schema.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/packages/shared/src/schemas/auth.schema.ts):

- **Minimum length:** `15` characters for password-only accounts.
- **Maximum length:** `128` characters (supports long passphrases while bounding Argon2id CPU/memory input).
- **Character support:** Accepts spaces and full Unicode characters; **never trimmed or silently mutated**.
- **No arbitrary composition rules:** Does not force brittle symbol/number patterns that encourage predictable substitutions.
- **Breached/common password rejection:** Rejects a baseline denylist of common passwords/passphrases (case-insensitive trimmed check without altering the stored value).

## 2. Argon2id Hashing Configuration

Implemented in [password.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/security/password.ts) using `argon2@^0.45.3`:

| Parameter     | Configured Value                  | Reference                                        |
| ------------- | --------------------------------- | ------------------------------------------------ |
| Algorithm     | `argon2id`                        | OWASP Password Storage Cheat Sheet               |
| `memoryCost`  | `19,456` KiB (19 MiB)             | OWASP minimum recommendation for `t=2, p=1`      |
| `timeCost`    | `2` iterations                    | OWASP recommendation                             |
| `parallelism` | `1` thread                        | Predictable concurrency under Node.js libuv pool |
| `hashLength`  | `32` bytes (256-bit)              | Standard output length                           |
| Salt          | Library-generated CSPRNG per hash | Unique salt per password                         |

## 3. Local Performance Benchmark

Measured on the Windows 11 development host (`Node.js v22.24.0`, 5 iterations):

- **Average `hashPassword()` duration:** `22.49 ms`
- **Average `verifyPassword()` duration:** `22.19 ms`
- **Event-loop impact:** Executes asynchronously on Node.js libuv worker threads, keeping HTTP health checks and concurrent requests responsive.

## 4. Safe Failure & Rehash Upgrades

- `verifyPassword` returns `false` safely (never throws) for empty strings or malformed stored hashes.
- `needsPasswordRehash` uses `argon2.needsRehash(storedHash, ARGON2_OPTIONS)` so future parameter increases seamlessly upgrade hashes on the next successful login (Part 04.2).
