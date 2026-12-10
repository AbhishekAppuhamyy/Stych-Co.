# File structure

## Implemented in Part 01

The tree includes source, configuration and documentation. Framework-generated types, dependency directories, build outputs, caches and Git internals are omitted.

```text
.editorconfig
.gitattributes
.gitignore
.npmrc
.nvmrc
.prettierignore
.prettierrc.json
admin/
  .env.example
  index.html
  package.json
  public/
    .gitkeep
  README.md
  src/
    App.tsx
    index.css
    main.tsx
    vite-env.d.ts
  tsconfig.json
  vite.config.ts
AGENTS.md
assets/
  3d/
    animations/
      README.md
    blender/
      README.md
    models/
      README.md
    textures/
      README.md
  brand/
    README.md
  photography/
    README.md
backend/
  .env.example
  package.json
  README.md
  src/
    app.ts
    config/
      env.ts
    middleware/
      error-handler.ts
      not-found.ts
    routes/
      index.ts
    server.ts
  tests/
    security/
      api.test.mjs
  tsconfig.json
docs/
  3d-experience/
    architecture.md
  api/
    README.md
  architecture/
    file-structure.md
    overview.md
    technology-stack.md
  database/
    README.md
  design/
    README.md
  development/
    part-01-report.md
    reports/
      project-restructuring-report.md
    roadmap.md
    standards.md
  requirements/
    README.md
  security/
    3d-experience-security.md
    api-security.md
    architecture-security.md
    asvs-traceability.md
    audits/
      part-01-security-audit.md
      restructuring.md
    authentication-security.md
    authorization-matrix.md
    backup-and-recovery.md
    data-classification.md
    database-security.md
    dependency-security.md
    deployment-security.md
    frontend-security.md
    incident-response.md
    infrastructure-security.md
    logging-and-monitoring.md
    media-security.md
    payment-security.md
    pre-launch-checklist.md
    README.md
    risk-register.md
    secrets-management.md
    secure-coding-standards.md
    security-maintenance.md
    security-policy.md
    security-requirements.md
    security-testing.md
    standards.md
    threat-model.md
    vulnerability-management.md
  testing/
    README.md
eslint.config.mjs
frontend/
  .env.example
  AGENTS.md
  eslint.config.mjs
  next.config.ts
  package.json
  postcss.config.mjs
  public/
    brand/
      .gitkeep
    environments/
      .gitkeep
    images/
      .gitkeep
    models/
      .gitkeep
    textures/
      .gitkeep
    videos/
      .gitkeep
  README.md
  src/
    app/
      globals.css
      layout.tsx
      page.tsx
    proxy.ts
    three/
      README.md
  tsconfig.json
infrastructure/
  README.md
package.json
pnpm-lock.yaml
pnpm-workspace.yaml
README.md
scripts/
  clean.mjs
security/
  config/
    gitleaks.toml
    semgrep/
      foundation.yml
  README.md
  scripts/
    check.mjs
    configuration.mjs
    static-analysis.mjs
SECURITY.md
shared/
  api-client/
    package.json
    src/
      index.ts
    tsconfig.json
  config/
    eslint/
      index.mjs
      package.json
    typescript/
      base.json
      package.json
  types/
    package.json
    src/
      index.ts
    tsconfig.json
  validation/
    package.json
    src/
      index.ts
    tsconfig.json
turbo.json
```

## Planned additions

| Location                                  | Intended contents                                                                                                                                                        | First relevant parts                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| infrastructure/                           | Local Compose services, later deployment configuration                                                                                                                   | 02, 24                              |
| backend/prisma/                           | Schema and migrations owned by the API                                                                                                                                   | 02                                  |
| shared/{types,validation,api-client}/src/ | Public transport types, input schemas and typed HTTP calls                                                                                                               | 03                                  |
| backend/src/modules/                      | Auth, users, staff, products, collections, variants, inventory, media, carts, promotions, reservations, payments, orders, shipping, returns, notifications and reporting | 04–08, 17–22                        |
| backend/src/middleware/                   | Authorization, throttling and request validation                                                                                                                         | 04 onward                           |
| admin/src/                                | Feature routes, layouts, shared controls, forms, charts and tables                                                                                                       | 09–11, 22                           |
| frontend/src/app/                         | Shop and collection routes, product details, account, cart, wishlist, checkout and support                                                                               | 12, 16–21                           |
| frontend/src/three/                       | Core, scenes, models, camera, lighting, materials, shaders, animation, effects, performance, hooks and config                                                            | 13–15                               |
| frontend/public/                          | Approved runtime media grouped by format and purpose                                                                                                                     | 12–16                               |
| assets/                                   | Versioned references for creative masters and licensing                                                                                                                  | 13                                  |
| docs/                                     | Evolving requirements, API, database, design, security, testing and release records                                                                                      | Each relevant part                  |
| Application tests and end-to-end suites   | Unit, integration, accessibility and browser verification                                                                                                                | With features, system testing in 23 |

Future paths describe ownership and intended organization. Individual route and module filenames will follow the requirements of their assigned parts.
