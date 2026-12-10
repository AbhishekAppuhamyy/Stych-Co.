# REST security inventory

| Method and resource | Audience and permission         | Input         | Successful data       |
| ------------------- | ------------------------------- | ------------- | --------------------- |
| GET /               | Public; no account or ownership | No parameters | service, api          |
| GET /api/v1         | Public; no account or ownership | No parameters | service, version      |
| GET /api/v1/status  | Public; no account or ownership | No parameters | service, status, part |

Express also supplies HEAD for each GET. CORS handles preflight. Each route ignores query values and returns selected constants. The 32 KiB JSON parser rejects malformed or compressed JSON. Unexpected routes have a JSON 404. No cookies, database or payment calls exist. Per-process limit is 120 requests per client IP in one minute, shared by routes, before parsing. Proxy trust is disabled. Configure a reviewed edge limit and shared state before multi-instance production. Rate-limit responses use 429.

Timeouts are 15 seconds for headers, 30 seconds for request receipt and socket inactivity, and five seconds for idle keep-alive. Startup failures and unexpected server errors emit fixed messages. Routine public status reads need no identity audit trail. See the [API regression suite](../../backend/tests/security/api.test.mjs). For each new route, add validation, actor, permission, ownership, response fields, bounds, audit events and negative cases here before release.
