# stych&co

Part 01 establishes three independently runnable applications for the stych&co clothing platform. Both frontends display temporary foundation pages. The Express API exposes service information. The implementation report records build and runtime evidence.

## Getting started

Use Node.js 24 LTS (tested with 24.22.3), pnpm 11.25.0 and Git. Select the Node version in `.nvmrc` with your version manager. If pnpm is missing, install the pinned CLI with `npm install --global pnpm@11.25.0`. From the repository root:

```sh
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm dev
```

| Application                   | Development address                 | Independent startup |
| ----------------------------- | ----------------------------------- | ------------------- |
| Next.js App Router storefront | http://localhost:3000               | `pnpm dev:frontend` |
| Vite + React administration   | http://localhost:5173               | `pnpm dev:admin`    |
| Express REST API              | http://localhost:5000/api/v1/status | `pnpm dev:backend`  |

The defaults work with no environment files. To customize, copy each app's `.env.example` to `.env` beside it and restart. The frontend examples point to the API's `/api/v1` prefix. Next.js exposes `NEXT_PUBLIC_*` and Vite exposes `VITE_*` to browsers. Keep secrets in server-side configuration. Open the frontend using the configured origin, including the hostname and port.

## Workspace

`frontend/`, `admin/` and `backend/` hold the three applications. `shared/` holds shared response types, compiler and lint settings, and entry points reserved for validation and the API client. `assets/` organizes creative sources, `infrastructure/` reserves the deployment boundary, `scripts/` contains the generated-artifact cleaner, and `docs/` records decisions and the phased plan. Both interfaces use Tailwind CSS. Turbo orchestrates pnpm workspace scripts.

## Build and quality checks

For a security review, build the applications and run `pnpm security:check` with the [audit tools](security/README.md) available on PATH. The [security index](docs/security/README.md) links the current audit, threat model and verification matrix.

```sh
pnpm list -r --depth 0
pnpm format:check
pnpm lint
pnpm typecheck
pnpm build
```

Use `pnpm format` to apply formatting and `pnpm clean` after stopping running applications to clear generated outputs. After building, run `pnpm --filter @stychco/storefront start`, `pnpm --filter @stychco/admin preview`, or `pnpm --filter @stychco/api start`. Use an available port or stop the corresponding development process first.

## Project status and workflow

Shopping, administration workflows, persistence and WebGL are scheduled for later parts. Stage, commit and push manually after reviewing the working tree. Preserve existing changes. See the [file structure](docs/architecture/file-structure.md), [architecture](docs/architecture/overview.md), [roadmap](docs/development/roadmap.md) and [Part 01 report](docs/development/part-01-report.md).
