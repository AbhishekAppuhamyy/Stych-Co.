# Administration

Run `pnpm dev:admin` from the root and open http://localhost:5173. Vite binds to IPv4 loopback and exits on a port conflict. React mounts the temporary administration page from `src/main.tsx`. Vite and TypeScript both map `@/*` to `src/`. The Tailwind Vite plugin produces the stylesheet.

Copy `.env.example` to `.env` to customize `VITE_API_URL`. Values prefixed with `VITE_` are public at build time. Build with `pnpm --filter @stychco/admin build`; the static bundle is written to `dist/`.
