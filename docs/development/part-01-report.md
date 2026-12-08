# Part 01 implementation report

## A. Implementation status

Completed and verified on Windows. The storefront, administration page and versioned API run independently and together. The roadmap and 3D architecture are documented.

## B. Environment

Windows NT 10.0.26300.0, PowerShell, workspace `C:\Users\ROG STRIX\Desktop\PROJECTS\Stych-co`. The default shell initially resolved Node v22.13.0 and npm 11.6.2. The selected project runtime was the available Node v24.22.3 LTS with pnpm 11.25.0. All three requested ports were available on inspection.

## C. Installed technologies

| Area      | Resolved packages                                                           |
| --------- | --------------------------------------------------------------------------- |
| Workspace | pnpm 11.25.0, Turbo 2.11.14                                                 |
| Frontends | Next.js 16.5.1, Vite 7.3.8, React and React DOM 19.3.1, Tailwind CSS 4.3.5  |
| Backend   | Express 5.3.0, Helmet 8.3.0, CORS 2.8.6, tsx 4.23.15                        |
| Quality   | TypeScript 5.9.3, ESLint 10.16.0, typescript-eslint 8.74.0, Prettier 3.10.2 |

## D. Important files created

- Root package, workspace manifest, lockfile and Turbo configuration coordinate dependencies and tasks.
- Storefront layout, page, stylesheet and Next/PostCSS configuration serve the customer foundation.
- Admin entry, App component and Vite configuration build the administration interface.
- API app, server, environment, routes and middleware separate HTTP behavior from process lifecycle.
- Shared package manifests and entry points expose response types, strict compiler defaults, lint rules and the planned Part 03 boundaries.
- The three environment examples describe the public URLs and API configuration.
- Root AGENTS.md, area READMEs, architecture documents, roadmap and development standards guide future work.
- The clean script restricts deletion to named generated artifacts under recognized workspace paths.

## E. Existing files modified

The checkout contained Git metadata and zero tracked project files. All source and configuration delivered here are new.

## F. Final source tree

The [actual file tree](../architecture/file-structure.md) lists all deliverables and identifies planned paths separately.

## G. Verification

| Command or probe                | Result                                                                       | Status |
| ------------------------------- | ---------------------------------------------------------------------------- | ------ |
| node --version / pnpm --version | v24.22.3 / 11.25.0 in selected toolchain                                     | Pass   |
| pnpm install                    | Generated a single root lockfile                                             | Pass   |
| pnpm install --frozen-lockfile  | Already up to date                                                           | Pass   |
| pnpm list -r --depth 0          | Root, three apps and five shared packages                                    | Pass   |
| pnpm format:check               | Source and documentation follow root settings                                | Pass   |
| pnpm lint                       | Six workspace checks and root scripts                                        | Pass   |
| pnpm typecheck                  | Six strict projects including Next route type generation                     | Pass   |
| pnpm build                      | Next static route, Vite bundle and compiled Node ESM                         | Pass   |
| Compiled stylesheets            | Both contain the Tailwind utility used for viewport height                   | Pass   |
| pnpm dev                        | Three loopback services started together                                     | Pass   |
| GET storefront and admin        | Both HTTP 200; storefront HTML and admin entry/module content checked        | Pass   |
| GET /, /api/v1, /api/v1/status  | HTTP 200 JSON with expected envelopes                                        | Pass   |
| GET /missing                    | HTTP 404 JSON with NOT_FOUND                                                 | Pass   |
| CORS GET and OPTIONS            | Both configured origins echoed; unlisted origin lacked permission header     | Pass   |
| Malformed and oversized JSON    | HTTP 400 and 413 with safe JSON messages                                     | Pass   |
| Unexpected error handler        | Direct compiled-handler check returned 500 and a generic envelope            | Pass   |
| Response headers                | nosniff present; framework identification header absent                      | Pass   |
| Compiled API startup            | NODE_ENV=production on temporary loopback port 5091 returned expected status | Pass   |
| Configuration review            | Three public-safe examples; credential-pattern scan produced zero matches    | Pass   |
| Read-only Git inspection        | New project files untracked, index empty                                     | Pass   |

## H. Confirmed local addresses

[Customer storefront](http://localhost:3000), [administration](http://localhost:5173), [API root](http://localhost:5000), [API version](http://localhost:5000/api/v1) and [API status](http://localhost:5000/api/v1/status). Start the servers to revisit them.

## I. Development commands

```sh
pnpm install --frozen-lockfile
pnpm dev
```

For individual apps use `pnpm dev:storefront`, `pnpm dev:admin` or `pnpm dev:api`. Run `pnpm format` to apply formatting. Verify with `pnpm format:check`, `pnpm lint`, `pnpm typecheck` and `pnpm build`. After stopping the applications, `pnpm clean` removes designated generated artifacts.

## J. Implementation decisions

Selected Node 24 LTS and compatible framework release lines. Used Node's built-in environment loading, IPv4 loopback binding, a 32 KiB JSON limit and a ten-second connection drain window. Tailwind integrates through PostCSS for Next and the Vite plugin for admin. The shared types package exposes source declarations through type-only imports. Validation and client packages have minimal entry points until Part 03. Temporary pages use local system fonts and require no downloaded media. Raw creative assets are ignored by default.

## K. Environment notes and limitations

Select Node 24 before running workspace commands in a fresh shell. Registry access and host-network loopback testing required permission outside the sandbox. The initial sandbox-only HTTP check timed out; the host-network run passed. Turbo's sandbox terminal emitted a raw-mode cleanup error during the first interrupted run. The host run exited successfully after stopping the three test tasks. Only the Windows environment was exercised.

## L. Git safety

The checkout began clean on master tracking origin/master. All Git operations were read-only. Existing history, remotes and user changes were preserved. Staging, commits and pushes remain manual.

## M. Next part

Part 02 — PostgreSQL, Prisma and Docker Infrastructure is planned.
