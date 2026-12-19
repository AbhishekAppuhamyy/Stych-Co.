import { ERROR_CODES, type ErrorCode, type ValidationFieldError } from "@stychco/shared";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: ErrorCode | (string & {});
  public readonly isOperational: boolean;
  public readonly details?: ValidationFieldError[] | undefined;

  constructor(params: {
    message: string;
    statusCode: number;
    code: ErrorCode | (string & {});
    isOperational?: boolean;
    details?: ValidationFieldError[] | undefined;
  }) {
    super(params.message);
    this.name = new.target.name;
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.isOperational = params.isOperational ?? true;
    this.details = params.details;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid request data", details?: ValidationFieldError[]) {
    super({
      message,
      statusCode: 400,
      code: ERROR_CODES.VALIDATION_ERROR,
      details,
    });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required") {
    super({
      message,
      statusCode: 401,
      code: ERROR_CODES.UNAUTHORIZED,
    });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Access denied") {
    super({
      message,
      statusCode: 403,
      code: ERROR_CODES.FORBIDDEN,
    });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super({
      message,
      statusCode: 404,
      code: ERROR_CODES.NOT_FOUND,
    });
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super({
      message,
      statusCode: 409,
      code: ERROR_CODES.CONFLICT,
    });
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = "Service temporarily unavailable") {
    super({
      message,
      statusCode: 503,
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
    });
  }
}

interface PrismaLikeError {
  code?: unknown;
  name?: unknown;
}

/**
 * Maps known Prisma client error codes into safe operational HTTP errors without
 * leaking database schema, table names, constraint internals, or raw SQL.
 */
export function mapPrismaError(error: unknown): AppError | null {
  if (typeof error !== "object" || error === null) {
    return null;
  }

  const candidate = error as PrismaLikeError;
  const code = typeof candidate.code === "string" ? candidate.code : "";
  const name = typeof candidate.name === "string" ? candidate.name : "";

  if (code === "P2002") {
    return new ConflictError("A record with the provided unique value already exists");
  }
  if (code === "P2025") {
    return new NotFoundError("Requested record was not found");
  }
  if (code === "P2003") {
    return new ValidationError("Referenced resource does not exist");
  }
  if (code === "P2024" || name === "PrismaClientInitializationError") {
    return new ServiceUnavailableError("Database service is temporarily unavailable");
  }

  return null;
}
