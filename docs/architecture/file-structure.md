# File structure

## Implemented in Part 01

The tree includes source, configuration and documentation. Framework-generated types, dependency directories, build outputs, caches and Git internals are omitted.

```text
Stych-co/
├── .editorconfig
├── .gitattributes
├── .gitignore
├── .npmrc
├── .nvmrc
├── .prettierignore
├── .prettierrc.json
├── AGENTS.md
├── README.md
├── apps
│   ├── admin
│   │   ├── .env.example
│   │   ├── README.md
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── public
│   │   │   └── .gitkeep
│   │   ├── src
│   │   │   ├── App.tsx
│   │   │   ├── index.css
│   │   │   ├── main.tsx
│   │   │   └── vite-env.d.ts
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   ├── api
│   │   ├── .env.example
│   │   ├── README.md
│   │   ├── package.json
│   │   ├── src
│   │   │   ├── app.ts
│   │   │   ├── config
│   │   │   │   └── env.ts
│   │   │   ├── middleware
│   │   │   │   ├── error-handler.ts
│   │   │   │   └── not-found.ts
│   │   │   ├── routes
│   │   │   │   └── index.ts
│   │   │   └── server.ts
│   │   └── tsconfig.json
│   └── storefront
│       ├── .env.example
│       ├── AGENTS.md
│       ├── README.md
│       ├── eslint.config.mjs
│       ├── next.config.ts
│       ├── package.json
│       ├── postcss.config.mjs
│       ├── public
│       │   ├── brand
│       │   │   └── .gitkeep
│       │   ├── environments
│       │   │   └── .gitkeep
│       │   ├── images
│       │   │   └── .gitkeep
│       │   ├── models
│       │   │   └── .gitkeep
│       │   ├── textures
│       │   │   └── .gitkeep
│       │   └── videos
│       │       └── .gitkeep
│       ├── src
│       │   ├── app
│       │   │   ├── globals.css
│       │   │   ├── layout.tsx
│       │   │   └── page.tsx
│       │   └── experience
│       │       └── README.md
│       └── tsconfig.json
├── assets
│   ├── animations
│   │   └── README.md
│   ├── blender
│   │   └── README.md
│   ├── brand
│   │   └── README.md
│   ├── photography
│   │   └── README.md
│   ├── source-models
│   │   └── README.md
│   └── source-textures
│       └── README.md
├── docs
│   ├── 3d-experience
│   │   └── architecture.md
│   ├── api
│   │   └── README.md
│   ├── architecture
│   │   ├── file-structure.md
│   │   ├── overview.md
│   │   └── technology-stack.md
│   ├── database
│   │   └── README.md
│   ├── design
│   │   └── README.md
│   ├── development
│   │   ├── part-01-report.md
│   │   ├── roadmap.md
│   │   └── standards.md
│   ├── requirements
│   │   └── README.md
│   ├── security
│   │   └── README.md
│   └── testing
│       └── README.md
├── eslint.config.mjs
├── infrastructure
│   └── README.md
├── package.json
├── packages
│   ├── api-client
│   │   ├── package.json
│   │   ├── src
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   ├── eslint-config
│   │   ├── index.mjs
│   │   └── package.json
│   ├── tsconfig
│   │   ├── base.json
│   │   └── package.json
│   ├── types
│   │   ├── package.json
│   │   ├── src
│   │   │   └── index.ts
│   │   └── tsconfig.json
│   └── validation
│       ├── package.json
│       ├── src
│       │   └── index.ts
│       └── tsconfig.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── scripts
│   └── clean.mjs
└── turbo.json
```

## Planned additions

| Location                                    | Intended contents                                                                                                                                                        | First relevant parts                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| infrastructure/                             | Local Compose services, later deployment configuration                                                                                                                   | 02, 24                              |
| apps/api/prisma/                            | Schema and migrations owned by the API                                                                                                                                   | 02                                  |
| packages/{types,validation,api-client}/src/ | Public transport types, input schemas and typed HTTP calls                                                                                                               | 03                                  |
| apps/api/src/modules/                       | Auth, users, staff, products, collections, variants, inventory, media, carts, promotions, reservations, payments, orders, shipping, returns, notifications and reporting | 04–08, 17–22                        |
| apps/api/src/middleware/                    | Authorization, throttling and request validation                                                                                                                         | 04 onward                           |
| apps/admin/src/                             | Feature routes, layouts, shared controls, forms, charts and tables                                                                                                       | 09–11, 22                           |
| apps/storefront/src/app/                    | Shop and collection routes, product details, account, cart, wishlist, checkout and support                                                                               | 12, 16–21                           |
| apps/storefront/src/experience/             | Core, scenes, models, camera, lighting, materials, shaders, animation, effects, performance, hooks and config                                                            | 13–15                               |
| apps/storefront/public/                     | Approved runtime media grouped by format and purpose                                                                                                                     | 12–16                               |
| assets/                                     | Versioned references for creative masters and licensing                                                                                                                  | 13                                  |
| docs/                                       | Evolving requirements, API, database, design, security, testing and release records                                                                                      | Each relevant part                  |
| Application tests and end-to-end suites     | Unit, integration, accessibility and browser verification                                                                                                                | With features, system testing in 23 |

Future paths describe ownership and intended organization. Individual route and module filenames will follow the requirements of their assigned parts.
