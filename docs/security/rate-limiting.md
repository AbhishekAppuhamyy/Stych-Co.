# Authentication Rate Limiting & Abuse Prevention (`stych&co`)

> **Stage:** Part 04.2 — Authentication APIs & Account Recovery

## 1. Independent Endpoint Policies

Implemented in [authRateLimit.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/middleware/authRateLimit.ts) and wired in [auth.routes.ts](file:///c:/Users/ROG%20STRIX/Desktop/PROJECTS/Stych-co/apps/api/src/routes/auth.routes.ts):

| Policy                | IP Limit (15 min) | Account Limit (15 min) | Additional Cooldown / Lockout                         |
| --------------------- | ----------------- | ---------------------- | ----------------------------------------------------- |
| `register`            | 10                | 5 per normalized email | Generic anti-enumeration response                     |
| `login`               | 20                | 8 per normalized email | Temporary 15-min lockout after 5 consecutive failures |
| `resend_verification` | 10                | 3 per normalized email | 60-second per-account resend cooldown                 |
| `forgot_password`     | 10                | 3 per normalized email | 60-second per-account reset cooldown                  |
| `reset_password`      | 10                | —                      | Single-use atomic token consumption                   |
| `change_password`     | 10                | 5 per userId           | Current password verification                         |
| `session_refresh`     | 30                | 20 per userId          | Absolute session expiration preserved                 |

## 2. Operational Controls & Scaling Note

- Exceeded limits return HTTP `429` with `Retry-After` (seconds) and `{ success: false, error: { code: "RATE_LIMIT_EXCEEDED", ... } }`.
- `app.set("trust proxy", false)` prevents untrusted `X-Forwarded-For` spoofing in local/direct deployments.
- In-memory bucket storage is capped at `10,000` entries with expired-key pruning to prevent unbounded memory growth.
- **Single-instance limitation:** Current rate limiting uses in-memory storage; multi-instance production deployments will migrate the backing store to Upstash Redis per the approved roadmap.
