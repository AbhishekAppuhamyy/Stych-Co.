# Transactional Email Delivery Architecture (`stych&co`)

> **Stage:** Part 04.2 — Authentication APIs & Account Recovery

## 1. Provider Abstraction

Implemented in [email.service.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/services/email/email.service.ts):

| Provider (`EMAIL_PROVIDER`) | Intended Environment    | Behavior                                                                                                        |
| --------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `resend`                    | `production` (required) | Sends via Resend HTTP API (`https://api.resend.com/emails`) using Node.js native `fetch` and `RESEND_API_KEY`.  |
| `local`                     | `development`           | Writes rendered `.html` and `.txt` previews into gitignored `tmp/emails/` without logging raw tokens to stdout. |
| `test`                      | `test`                  | Captures emails in `InMemoryTestEmailProvider` so automated tests never send external emails.                   |

`apps/api/src/config/env.ts` strictly rejects `local` and `test` email providers when `NODE_ENV=production` and requires `RESEND_API_KEY` whenever `EMAIL_PROVIDER=resend`.

## 2. Editorial Templates (`templates.ts`)

- **Verify your email** (`renderEmailVerificationTemplate`): minimal black/white editorial layout linking to `<STOREFRONT_URL>/verify-email?token=...` with expiration note and fallback URL.
- **Reset your password** (`renderPasswordResetTemplate`): links to `<STOREFRONT_URL>/reset-password?token=...` with 30-minute expiration and session-revocation notice.
- **Your password has been changed** (`renderPasswordChangedTemplate`): security notification with UTC timestamp and account-protection guidance.

## 3. Security Guarantees

- All dynamic strings are escaped via `escapeHtml()`.
- All links are constructed strictly from the validated `STOREFRONT_URL` environment variable — never from untrusted `Host` or `X-Forwarded-Host` headers.
- Application logs record only `{ event: "email_dispatched", kind, provider, messageId }` — never raw verification/reset tokens or email bodies.
- Provider delivery failures are caught and logged safely without leaving partial database state or leaking internal provider errors to callers.
