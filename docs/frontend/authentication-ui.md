# Customer Authentication UI Architecture (`stych&co`)

> **Stage:** Part 04.3 — Premium Customer Authentication UI  
> **App:** `apps/web` (Next.js App Router)

## 1. Editorial Design System

- **Direction:** Contemporary minimalist fashion editorial (inspired by COS, Massimo Dutti, Represent, ARKET, and Saint Laurent) with an original `stych&co` visual identity.
- **Typography (`next/font/google`, self-hosted at build time for strict `font-src 'self'` CSP):**
  - Display / Headings / Wordmark: `Cormorant Garamond` (`400`, `500`, `600`)
  - Body / Labels / Inputs / CTAs: `Manrope` (`400`, `500`, `600`, `700`)
- **Color Tokens (`apps/web/src/app/globals.css`):**
  - Primary black `#111111`, Background `#FAFAF8`, Surface `#FFFFFF`, Primary text `#171717`, Secondary text `#666666`, Border `#DADAD7`, Warm neutral `#EDEBE6`, Muted `#F3F2EF`, Error `#A52A2A`, Success `#315B42`.
- **Layout Architecture (`AuthSplitShell`):**
  - **Desktop (`>= 1024px`):** Asymmetric `54%` full-bleed campaign photography left / `46%` warm-white form canvas right (no floating card, `max-w-[410px]` form column, minimal `← Back to store` navigation).
  - **Tablet & Mobile (`< 1024px`):** Single-column layout, compact top header bar with `stych&co` wordmark, optional shallow `160px` editorial strip on `sm:`–`md:`, immediate above-the-fold form access on `320px`–`390px` viewports, `16px` inputs (preventing iOS zoom), `48px` primary buttons, zero horizontal overflow.

## 2. Original Campaign Photography

Generated exclusively for `stych&co` (zero third-party campaign reuse, zero watermarks) and stored in `apps/web/public/images/auth/`:

- `sign-in.jpg` — oversized matte black wool tailoring in a sunlit architectural concrete studio (`/login`).
- `register.jpg` — oversized warm ivory cotton shirt & stone-grey wide trousers in a plaster gallery (`/register`, `/check-email`, `/verify-email`).
- `recovery.jpg` — oatmeal knit sweater & charcoal overcoat against warm limestone (`/forgot-password`, `/reset-password`, `/reset-password/success`).

## 3. Implemented Customer Routes (`apps/web/src/app/(auth)/`)

1. `/login` — Sign in (`Welcome back`)
2. `/register` — Create an account (`Create an account`)
3. `/check-email` — Verification instructions & 60s cooldown resend (`Check your email`)
4. `/verify-email` — Deliberate confirmation button (never auto-consumes on GET/render) + URL token scrubbing (`Verify your email` / `Your email is verified`)
5. `/forgot-password` — Generic anti-enumeration recovery request (`Forgot your password?`)
6. `/reset-password` — Token-scrubbed new password confirmation (`Choose a new password`)
7. `/reset-password/success` — Calm confirmation (`Password updated`)

All seven routes inherit `robots: { index: false, follow: false, nocache: true }` from `(auth)/layout.tsx`. `/verify-email` and `/reset-password` additionally send `Referrer-Policy: no-referrer` and `Cache-Control: no-store` via `next.config.ts`.
