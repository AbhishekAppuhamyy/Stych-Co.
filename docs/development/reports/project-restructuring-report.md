# Project restructuring

**Completed and verified on Windows, 10 December 2026.** The starting checkout was clean on master at 842e1b8. The prior Part 01 audit recorded a passing local gate with documented deployment limitations.

| Previous directory                                                              | Current directory                                                                                |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| apps/storefront, apps/api, apps/admin                                           | frontend, backend, admin respectively                                                            |
| storefront src/experience                                                       | frontend/src/three                                                                               |
| packages/types, packages/validation, packages/api-client                        | shared/types, shared/validation, shared/api-client                                               |
| packages/eslint-config, packages/tsconfig                                       | shared/config/eslint, shared/config/typescript                                                   |
| scripts/security                                                                | security/scripts, with the API test in backend/tests/security and the tooling README in security |
| security scanner rule files                                                     | security/config/gitleaks.toml and security/config/semgrep/foundation.yml                         |
| assets/blender, assets/source-models, assets/source-textures, assets/animations | assets/3d/blender, models, textures and animations under assets/3d                               |

The [complete current directory tree](../../architecture/file-structure.md) includes the source, tooling, policies and reports. The former apps and packages parents were removed after their contents moved. Infrastructure documentation, brand and photography sources, roadmap and security policies were retained. Future feature and CI directories will be created when they have content.

Workspace patterns, lockfile importer paths, Turbo inputs, clean allowlists, framework and ESLint configuration paths, security scans, test imports and documentation now use the new layout. Package names, external resolutions, deployment boundaries and app-specific environment examples were preserved. The root test command runs the compiled API security suite. The original dev:storefront and dev:api commands remain available alongside dev:frontend and dev:backend.

| Verification                                                     | Result                                                                                                         |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| pnpm install --prefer-offline and pnpm install --frozen-lockfile | Passed. No packages downloaded. The lockfile diff contains workspace path edits.                               |
| pnpm list -r --depth 0                                           | Root, three apps and five shared packages discovered once each.                                                |
| pnpm format:check, lint, typecheck, build                        | Each exited 0. All three production builds succeeded.                                                          |
| pnpm test and pnpm security:check                                | Both exited 0. Five API regressions passed. See the [security audit](../../security/audits/restructuring.md).  |
| Combined and individual development startup                      | HTTP 200 on frontend 3000, admin 5173 and backend status 5000, with nosniff present. Test harness exited 0.    |
| Frontend start, admin preview and compiled backend start         | Each returned 200. Frontend responses included CSP framing restrictions. Compiled API returned Part 01 status. |

The repository is ready for continued development within the local foundation scope. Runtime verification covered Windows. Live deployment and external integrations retain their existing verification gates. Git operations were read-only. All moves and edits remain available for manual review.
