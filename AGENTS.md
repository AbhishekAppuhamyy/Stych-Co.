# stych&co engineering instructions

For Parts 01–24 and maintenance, read [the security policy](docs/security/security-policy.md), the [risk register](docs/security/risk-register.md) and previous audits before editing. Identify affected trust boundaries and risks, review changed and dependent first-party code, protect sensitive data and implement controls with each feature. Add negative and regression tests, run the applicable gates, update the threat model and ASVS matrix, and publish a sanitized part-specific report locally. Record blocked, unverified and deferred checks. Resolve release blockers or obtain explicit time-limited human mitigation where policy permits. Never bypass a failed gate or claim complete security. Stop at the assigned part.

Implement only the assigned part of the [24-part roadmap](docs/development/roadmap.md). Inspect the working tree, versions and existing instructions before editing. Preserve user changes and Git history. Never automatically stage, commit, push, stash or reset. The developer handles publication and repository management.

Keep the applications in frontend/, admin/ and backend/, browser-safe packages in shared/, and repository security tooling in security/. Keep the pnpm workspace and single root lockfile. Use the [approved stack](docs/architecture/technology-stack.md) and install dependencies only when required by the current part. Keep TypeScript strict. Use browser module resolution for frontends and Node ESM imports for the API. Declare dependencies in the consuming package and reference internal packages with the workspace protocol.

The Next.js storefront and Vite admin consume the centralized Express REST API. Keep pricing, authorization, inventory, order and payment decisions in backend modules. Only the backend may access PostgreSQL. Validate inputs and configuration, restrict CORS, limit request bodies, and return safe JSON errors. Keep credentials and private environment values out of browser code, logs and source control.

Isolate future WebGL in the experience directory. Preserve semantic HTML shopping flows, keyboard access, reduced motion and a static fallback. Budget GPU memory and mobile rendering cost, release resources, and defer large assets until needed.

Run formatting, lint, strict type checks, builds and relevant runtime tests. Exercise failure paths when changing API behavior. Report actual results and unverified items. Update architecture, commands, requirements and phase reports when behavior changes. Review large assets and their rights before delivery.
