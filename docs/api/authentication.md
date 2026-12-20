# Authentication API Reference (`/api/v1/auth`)

> **Stage:** Part 04.2 — Authentication APIs & Account Recovery  
> **Transport:** `HttpOnly` opaque session cookies + `X-CSRF-Token` + credentialed CORS (`credentials: "include"`)  
> **Cache Policy:** `Cache-Control: no-store` on all responses

## 1. Endpoint Summary

| Method   | Endpoint                           | Auth     | CSRF     | Rate Limit                          | Success Status |
| -------- | ---------------------------------- | -------- | -------- | ----------------------------------- | -------------- |
| `GET`    | `/api/v1/auth/csrf`                | Optional | No       | Global                              | `200 OK`       |
| `POST`   | `/api/v1/auth/register`            | Public   | Pre-Auth | 10/IP, 5/email (15m)                | `202 Accepted` |
| `POST`   | `/api/v1/auth/verify-email`        | Public   | Pre-Auth | 10/IP (15m)                         | `200 OK`       |
| `POST`   | `/api/v1/auth/resend-verification` | Public   | Pre-Auth | 10/IP, 3/email (15m) + 60s cooldown | `202 Accepted` |
| `POST`   | `/api/v1/auth/login`               | Public   | Pre-Auth | 20/IP, 8/email (15m) + lockout      | `200 OK`       |
| `GET`    | `/api/v1/auth/me`                  | Required | No       | Global                              | `200 OK`       |
| `POST`   | `/api/v1/auth/logout`              | Optional | Strict   | Global                              | `200 OK`       |
| `POST`   | `/api/v1/auth/logout-all`          | Required | Session  | Global                              | `200 OK`       |
| `GET`    | `/api/v1/auth/sessions`            | Required | No       | Global                              | `200 OK`       |
| `DELETE` | `/api/v1/auth/sessions/:id`        | Required | Session  | Global                              | `200 OK`       |
| `POST`   | `/api/v1/auth/refresh`             | Required | Session  | 30/IP, 20/user (15m)                | `200 OK`       |
| `POST`   | `/api/v1/auth/forgot-password`     | Public   | Pre-Auth | 10/IP, 3/email (15m) + 60s cooldown | `202 Accepted` |
| `POST`   | `/api/v1/auth/reset-password`      | Public   | Pre-Auth | 10/IP (15m)                         | `200 OK`       |
| `POST`   | `/api/v1/auth/change-password`     | Required | Session  | 10/IP, 5/user (15m)                 | `200 OK`       |

## 2. Frontend Integration Flow (Part 04.3)

1. Call `GET /api/v1/auth/csrf` with `credentials: "include"` before any unauthenticated mutation (`register`, `login`, `verify-email`, `resend-verification`, `forgot-password`, `reset-password`).
2. Send the returned `data.csrfToken` in the `X-CSRF-Token` header on every state-changing request.
3. After `POST /api/v1/auth/login` or `POST /api/v1/auth/refresh`, call `GET /api/v1/auth/csrf` again to obtain the new **session-bound** CSRF token (pre-auth tokens are rejected post-login).
4. Never persist session or CSRF tokens in `localStorage` or `sessionStorage`; keep CSRF tokens in React/memory state only.
5. Email verification links point to `<STOREFRONT_URL>/verify-email?token=<token>` and password reset links point to `<STOREFRONT_URL>/reset-password?token=<token>`. The frontend page MUST submit the token via `POST` (never `GET`) so email scanners cannot consume tokens.

## 3. PowerShell Local Testing Example

```powershell
$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$origin = "http://localhost:3000"

# 1. Fetch pre-auth CSRF token
$csrfRes = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/csrf" `
  -Method Get -Headers @{ Origin = $origin } -WebSession $session
$csrf = $csrfRes.data.csrfToken

# 2. Register a synthetic customer (verification email preview written to tmp/emails/)
$body = @{
  email = "studio.test@example.com"
  password = "a very strong synthetic passphrase 2026"
  confirmPassword = "a very strong synthetic passphrase 2026"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/register" `
  -Method Post -ContentType "application/json" `
  -Headers @{ Origin = $origin; "X-CSRF-Token" = $csrf } `
  -Body $body -WebSession $session
```
