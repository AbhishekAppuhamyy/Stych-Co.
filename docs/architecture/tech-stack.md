# Approved Technology Stack

This document distinguishes between technologies **implemented in Part 01** and technologies **approved for future parts**.

## Implemented in Part 01

| Layer                   | Technology                                                        | Purpose                                          |
| ----------------------- | ----------------------------------------------------------------- | ------------------------------------------------ |
| Runtime                 | Node.js 22 LTS (`>=22.12.0`)                                      | Server and build runtime                         |
| Package Manager         | pnpm 11 (`pnpm@11.25.0`) + workspaces                             | Monorepo dependency and lockfile management      |
| Orchestration           | Turborepo 2.x                                                     | Workspace task execution and build graph         |
| Language                | TypeScript 5.9 (strict mode)                                      | Static typing across all apps and shared package |
| Storefront (`apps/web`) | Next.js 16 (App Router), React 19, Tailwind CSS 4                 | Customer storefront foundation                   |
| Admin (`apps/admin`)    | React 19, Vite 8, Tailwind CSS 4                                  | Separate administrative dashboard foundation     |
| Backend (`apps/api`)    | Express 5, Helmet 9, CORS, express-rate-limit, Zod 4, tsx         | REST API foundation and HTTP security            |
| Testing                 | Vitest 5, Supertest 7, React Testing Library, jsdom               | Functional, integration, and security tests      |
| Code Quality            | ESLint 9 (flat config), Prettier 3                                | Linting and consistent formatting                |
| Security Tooling        | Gitleaks, pnpm audit, OSV-Scanner, CycloneDX SBOM, Semgrep config | Automated security verification                  |

## Approved for Future Parts (Not Installed in Part 01)

- **Storefront UI & State**: shadcn/ui, Zustand, TanStack Query, React Hook Form, Zod, Lucide React, Embla Carousel, Sonner, Motion.
- **3D Experience (Parts 13–15)**: Three.js, React Three Fiber, React Three Drei, GSAP, GSAP ScrollTrigger, Lenis (when justified), GLSL shaders (when required), Blender (GLB/glTF authoring).
- **Admin UI (Parts 09–11)**: shadcn/ui, React Router, TanStack Query, TanStack Table, Recharts, React Hook Form, Zod, Lucide React, Sonner, date-fns, dnd-kit (when required).
- **Backend Data & Auth (Parts 02, 04+)**: PostgreSQL, Prisma ORM, Argon2id, HTTP-only cookie sessions / `jose` (if JWT selected in Part 04), Pino, Swagger/OpenAPI, Redis & BullMQ (when justified).
- **External Services**: PayHere (initial payment gateway; no Stripe), Cash on Delivery, Cloudinary, Resend, Sentry, Google Analytics 4, Google Search Console, courier integrations.
- **Additional Testing & Security**: Playwright, axe-core, Lighthouse, k6, Trivy, OWASP ZAP, CodeQL.
