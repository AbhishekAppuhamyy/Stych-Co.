# Intended Repository & Application File Structure

This document records the finalized long-term folder structure for **stych&co**. Directories and files marked as future parts are **not** created during Part 01 to avoid empty placeholder files.

## Root Repository Layout

```text
stych-and-co/
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
├── turbo.json
├── .gitignore
├── .gitattributes
├── .editorconfig
├── .prettierrc
├── .prettierignore
├── .npmrc
├── .nvmrc
├── docker-compose.yml          # Planned: Part 02
├── README.md
├── AGENTS.md
├── SECURITY.md
├── packages/shared/
├── apps/
│   ├── web/
│   ├── api/
│   └── admin/
├── assets/                     # Planned: Part 13 (brand/, photography/, blender/)
├── security/
│   ├── config/
│   ├── scripts/
│   └── tests/
├── docs/
│   ├── architecture/
│   ├── development/
│   ├── database/               # Planned: Part 02
│   ├── api/                    # Planned: Part 03
│   ├── design/
│   └── security/
└── .github/workflows/          # Planned: CI/CD & deployment parts
```

## Storefront (`apps/web`) Intended Structure

```text
apps/web/
├── package.json, next.config.ts, tsconfig.json, eslint.config.mjs, postcss.config.mjs, components.json, .env.example
├── public/                     # brand/, images/, models/, textures/, environments/, fonts/, videos/
├── src/
│   ├── app/
│   │   ├── layout.tsx, page.tsx, globals.css, loading.tsx, error.tsx, not-found.tsx, sitemap.ts, robots.ts
│   │   ├── (shop)/             # products/, collections/, category/[slug]/, new-arrivals/, sale/, cart/, wishlist/, search/
│   │   ├── (checkout)/         # checkout/, order-success/, payment-failed/
│   │   ├── (account)/          # login/, register/, forgot-password/, reset-password/, account/
│   │   └── (brand)/            # about/, contact/, lookbook/, size-guide/, track-order/, shipping/, returns/, faq/, privacy-policy/, terms/
│   ├── components/             # ui/, layout/, home/, product/, cart/, checkout/, account/, common/, three/
│   ├── providers/              # QueryProvider.tsx, AuthProvider.tsx, SmoothScroll.tsx
│   ├── hooks/                  # useCart.ts, useAuth.ts, useProducts.ts, useWishlist.ts, useScrollProgress.ts, useReducedMotion.ts
│   ├── store/                  # cartStore.ts, wishlistStore.ts, uiStore.ts
│   ├── shaders/                # fabric.vert, fabric.frag, transition.frag
│   └── lib/                    # api.ts, auth.ts, payhere.ts, seo.ts, env.ts, utils.ts
└── tests/                      # unit/, integration/, security/, e2e/
```

No `admin/` route is permitted inside `apps/web`.

## Backend (`apps/api`) Intended Structure

```text
apps/api/
├── package.json, tsconfig.json, eslint.config.mjs, .env.example
├── prisma/                     # Planned: Part 02 (schema.prisma, seed.ts, migrations/)
├── src/
│   ├── server.ts, app.ts
│   ├── config/                 # env.ts, cors.ts, payhere.ts, cloudinary.ts, constants.ts
│   ├── routes/                 # index.ts, auth.routes.ts, product.routes.ts, order.routes.ts, ...
│   ├── controllers/            # auth.controller.ts, product.controller.ts, order.controller.ts, ...
│   ├── services/               # auth.service.ts, product.service.ts, inventory.service.ts, ...
│   ├── repositories/           # user.repository.ts, product.repository.ts, order.repository.ts, ...
│   ├── middleware/             # auth.ts, authorize.ts, validate.ts, csrf.ts, rateLimit.ts, requestId.ts, upload.ts, errorHandler.ts, notFound.ts
│   ├── security/               # roles.ts, permissions.ts, policies.ts, sessions.ts, password.ts, tokens.ts
│   ├── integrations/           # payhere/, cloudinary/, resend/, courier/
│   ├── lib/                    # prisma.ts, redis.ts, mailer.ts, logger.ts
│   ├── jobs/                   # emailQueue.ts, abandonedCarts.ts, expiredReservations.ts, paymentReconciliation.ts
│   ├── utils/                  # asyncHandler.ts, pagination.ts, currency.ts, apiResponse.ts
│   └── types/                  # express.d.ts
└── tests/                      # unit/, integration/, security/, fixtures/
```

Do not introduce `src/modules/` feature directories.

## Admin Dashboard (`apps/admin`) Intended Structure

```text
apps/admin/
├── package.json, vite.config.ts, tsconfig.json, eslint.config.mjs, components.json, index.html, .env.example
├── public/brand/
├── src/
│   ├── App.tsx, main.tsx, index.css
│   ├── pages/                  # auth/, dashboard/, products/, categories/, collections/, variants/, inventory/, orders/, customers/, payments/, shipping/, returns/, refunds/, promotions/, reviews/, analytics/, marketing/, cms/, media/, staff/, permissions/, audit-logs/, settings/
│   ├── components/             # ui/, layout/, forms/, tables/, charts/, common/
│   ├── routes/                 # AppRoutes.tsx, ProtectedRoute.tsx, PermissionRoute.tsx
│   ├── providers/              # AuthProvider.tsx, QueryProvider.tsx
│   ├── hooks/, store/, services/
│   └── lib/                    # api.ts, auth.ts, permissions.ts, utils.ts
└── tests/                      # unit/, integration/, security/
```

## Shared Package (`packages/shared`) Intended Structure

```text
packages/shared/
├── package.json, tsconfig.json, eslint.config.mjs
├── src/
│   ├── index.ts
│   ├── schemas/                # Planned: Part 03+ (auth.ts, product.ts, order.ts, ...)
│   ├── types/                  # api.ts (Part 01), auth.ts, user.ts, product.ts, ...
│   └── constants/              # Planned: Part 03+ (roles.ts, permissions.ts, orderStatus.ts, paymentStatus.ts)
└── tests/
```
