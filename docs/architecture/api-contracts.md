# API Contracts & Future Commerce Conventions

## Standard Response Envelopes

### Success (`200`, `201`, `202`)

```json
{
  "success": true,
  "data": {},
  "meta": {
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 100,
      "totalPages": 5,
      "hasNextPage": true,
      "hasPreviousPage": false
    }
  },
  "requestId": "uuid-correlation-id"
}
```

- `204 No Content` returns an empty body with no JSON payload.

### Error (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `503`)

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body",
    "details": [{ "field": "email", "message": "Must be a valid email address" }]
  },
  "requestId": "uuid-correlation-id"
}
```

## Serialization & Future E-Commerce Conventions (Parts 06–22)

- **Identifiers**: UUIDs (`uuidSchema`) for internal resources; lowercase hyphenated slugs (`slugSchema`) for public storefront URLs; uppercase structured codes for SKUs and order numbers.
- **Dates & Times**: Always stored in PostgreSQL as `TIMESTAMPTZ` (UTC) and serialized as ISO-8601 UTC strings (`isoDateTimeSchema`).
- **Monetary Values**: Never use floating-point arithmetic for prices, discounts, shipping, or totals. Store and calculate in **integer minor units** (e.g., LKR cents where `125000` = `LKR 1,250.00`) or PostgreSQL `NUMERIC(12,2)` on the backend. Round half-to-even (banker's rounding) or explicit documented half-up rules on the backend only. Display formatting uses `formatMinorUnits()` in the UI.
- **Transport Independence**: Never expose raw Prisma database models directly as API contracts; map persistence records to explicit JSON-serializable DTOs in services/controllers.
- **API Versioning**: All business routes live under `/api/v1`; operational probes live under `/health/live` and `/health/ready`.
