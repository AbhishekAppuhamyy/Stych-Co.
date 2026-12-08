# Architecture

The storefront serves customer HTML and will progressively enhance campaign routes with 3D. The separate admin bundle serves staff workflows. Both clients will call the versioned REST API. The API owns authorization, price calculation, inventory changes, promotions, payment verification and order transitions. It will be the only application with database credentials.

Maintain one modular Express process. As features arrive, organize each business capability around its routes, application services and persistence adapters. Clients consume shared transport contracts and never import backend internals. The database, queues and third-party integrations arrive only in their scheduled parts.

The root lockfile coordinates independently deployable builds. NodeNext preserves valid compiled ESM imports in the API. Bundler resolution supports Next.js and Vite. A shared strict base keeps the compiler guarantees consistent across those environments. Local loopback listeners and explicit browser origins keep the default development surface small.
