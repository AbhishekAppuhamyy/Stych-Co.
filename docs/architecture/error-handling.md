# Centralized Error Handling (`apps/api`)

## Operational Error Hierarchy (`src/errors/AppError.ts`)

- `AppError` (base operational error with `statusCode`, `code`, `isOperational`, optional `details`)
- `ValidationError` (`400`, `VALIDATION_ERROR`)
- `UnauthorizedError` (`401`, `UNAUTHORIZED`)
- `ForbiddenError` (`403`, `FORBIDDEN`)
- `NotFoundError` (`404`, `NOT_FOUND`)
- `ConflictError` (`409`, `CONFLICT`)
- `ServiceUnavailableError` (`503`, `SERVICE_UNAVAILABLE`)

## Prisma & Transport Error Sanitization

- `mapPrismaError()` converts known Prisma error codes (`P2002` → `409`, `P2025` → `404`, `P2003` → `400`, `P2024` → `503`) into generic operational messages without revealing table names, columns, or SQL.
- `errorHandler.ts` also handles `ZodError` (`400`), malformed JSON (`400 INVALID_JSON`), oversized bodies (`413 PAYLOAD_TOO_LARGE`), and unknown errors (`500 INTERNAL_SERVER_ERROR`), always propagating `requestId` and never leaking stack traces or file paths.
