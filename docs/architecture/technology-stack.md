# Technology stack

Part 01 uses Node 24 LTS, pnpm 11, Turbo 2, TypeScript 5.9, ESLint 10 and Prettier 3. Next.js 16 and Vite 7 share React 19 and Tailwind 4. Express 5, Helmet and CORS form the API foundation. Node's optional environment-file loading avoids another startup dependency. Exact resolutions are recorded in the root lockfile and [report](../development/part-01-report.md).

The runtime choice follows the [Node release schedule](https://nodejs.org/en/about/previous-releases), [Next.js installation requirements](https://nextjs.org/docs/app/getting-started/installation), [Vite requirements](https://vite.dev/guide/) and the packages' published engine and peer ranges.

| Future scope               | Approved tools                                                                                                 |
| -------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Shopping UI                | Motion, Zustand, TanStack Query, React Hook Form, Zod, Lucide React, Embla Carousel, Sonner                    |
| Campaign                   | Three.js, React Three Fiber, Drei, GSAP ScrollTrigger, Lenis if justified                                      |
| Creative assets            | Blender, GLB/glTF, optimized PBR materials, compressed textures and meshes, GLSL when needed                   |
| Admin workflows            | shadcn/ui, React Router, TanStack Query and Table, Recharts, React Hook Form, Zod, Lucide React                |
| Backend                    | PostgreSQL, Prisma, Zod, Argon2id, jose, express-rate-limit, Pino, OpenAPI, Redis and BullMQ when required     |
| Infrastructure and testing | Docker Compose, GitHub, Vitest, Supertest, Playwright, React Testing Library                                   |
| Integrations               | Cloudinary, PayHere, cash on delivery, Resend, object storage/CDN, Sentry, Google Analytics and Search Console |
