# Central REST API

Run `pnpm dev:api` from the root. Node loads the optional local `.env` and watches TypeScript via tsx. Development and test defaults match `.env.example`. HOST accepts an IP address or localhost. PORT is an integer from 1 to 65535. Set NODE_ENV explicitly for staging or production and supply both frontend URLs as exact HTTPS origins without a trailing slash. See the [route limits and response policy](../../docs/security/api-security.md).

| GET path       | Response data                                |
| -------------- | -------------------------------------------- |
| /              | Service name and API prefix                  |
| /api/v1        | Service name and API version                 |
| /api/v1/status | Service name, running status and part number |

The status endpoint reports on this process. JSON errors carry a code and public message. The JSON body limit is 32 KiB. CORS grants browser access to the two configured origins. Authentication is planned for Part 04.

Import `app` from `src/app.ts` for future integration tests. `src/server.ts` owns the HTTP listener and drains connections on SIGINT/SIGTERM. Build with `pnpm --filter @stychco/api build` and run compiled ESM with `pnpm --filter @stychco/api start`.
