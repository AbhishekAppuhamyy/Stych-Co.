import { z } from "zod";

const DEV_DEFAULTS = {
  HOST: "127.0.0.1",
  PORT: "5000",
  STOREFRONT_URL: "http://localhost:3000",
  ADMIN_URL: "http://localhost:5173",
  DB_POOL_MAX: "10",
  DB_CONNECTION_TIMEOUT_MS: "5000",
  DB_STATEMENT_TIMEOUT_MS: "30000",
  MFA_ENCRYPTION_KEY_VERSION: "v1",
  CUSTOMER_SESSION_IDLE_HOURS: "24",
  CUSTOMER_SESSION_ABSOLUTE_DAYS: "7",
  CUSTOMER_SESSION_REMEMBER_DAYS: "30",
  ADMIN_SESSION_IDLE_MINUTES: "30",
  ADMIN_SESSION_ABSOLUTE_HOURS: "8",
  EMAIL_VERIFICATION_TTL_HOURS: "24",
  PASSWORD_RESET_TTL_MINUTES: "30",
  EMAIL_PROVIDER: "local",
  EMAIL_FROM: "stych&co <no-reply@stychandco.lk>",
} as const;

export type EmailProviderType = "local" | "test" | "resend";

export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

function validateOriginUrl(
  value: string,
  nodeEnv: "development" | "test" | "production",
  ctx: z.RefinementCtx,
): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must be a valid URL origin",
    });
    return z.NEVER;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must use http or https protocol",
    });
    return z.NEVER;
  }

  if (parsed.username !== "" || parsed.password !== "") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must not include embedded credentials",
    });
    return z.NEVER;
  }

  if (parsed.pathname !== "/" || parsed.search !== "" || parsed.hash !== "") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must be an origin without path, query string, or fragment",
    });
    return z.NEVER;
  }

  if (nodeEnv === "production") {
    if (parsed.protocol !== "https:") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "must use https in production",
      });
      return z.NEVER;
    }

    if (isLoopbackHost(parsed.hostname)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "must not use a loopback origin in production",
      });
      return z.NEVER;
    }
  }

  return parsed.origin;
}

function validatePostgresUrl(
  value: string,
  nodeEnv: "development" | "test" | "production",
  ctx: z.RefinementCtx,
): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must be a valid PostgreSQL connection URL",
    });
    return z.NEVER;
  }

  if (parsed.protocol !== "postgresql:" && parsed.protocol !== "postgres:") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must use postgresql:// or postgres:// protocol",
    });
    return z.NEVER;
  }

  if (!parsed.hostname || !parsed.pathname || parsed.pathname === "/") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "must include hostname and database name",
    });
    return z.NEVER;
  }

  if (nodeEnv === "production") {
    const sslMode = parsed.searchParams.get("sslmode");
    if (sslMode === "disable") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "must not set sslmode=disable in production",
      });
      return z.NEVER;
    }
  }

  return value;
}

export interface EnvConfig {
  NODE_ENV: "development" | "test" | "production";
  HOST: string;
  PORT: number;
  STOREFRONT_URL: string;
  ADMIN_URL: string;
  LOG_LEVEL: LogLevel;
  DATABASE_URL?: string | undefined;
  MIGRATION_DATABASE_URL?: string | undefined;
  TEST_DATABASE_URL?: string | undefined;
  DB_POOL_MAX: number;
  DB_CONNECTION_TIMEOUT_MS: number;
  DB_STATEMENT_TIMEOUT_MS: number;
  MFA_ENCRYPTION_KEY?: string | undefined;
  MFA_ENCRYPTION_KEY_VERSION: string;
  CUSTOMER_SESSION_IDLE_HOURS: number;
  CUSTOMER_SESSION_ABSOLUTE_DAYS: number;
  CUSTOMER_SESSION_REMEMBER_DAYS: number;
  ADMIN_SESSION_IDLE_MINUTES: number;
  ADMIN_SESSION_ABSOLUTE_HOURS: number;
  EMAIL_VERIFICATION_TTL_HOURS: number;
  PASSWORD_RESET_TTL_MINUTES: number;
  EMAIL_PROVIDER: EmailProviderType;
  EMAIL_FROM: string;
  RESEND_API_KEY?: string | undefined;
}

export class EnvValidationError extends Error {
  public readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid API environment configuration: ${issues.join("; ")}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

export function loadEnv(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const nodeEnvResult = z
    .enum(["development", "test", "production"])
    .default("development")
    .safeParse(rawEnv.NODE_ENV);

  if (!nodeEnvResult.success) {
    throw new EnvValidationError(["NODE_ENV: must be development, test, or production"]);
  }

  const nodeEnv = nodeEnvResult.data;
  const isProd = nodeEnv === "production";

  const candidate = {
    NODE_ENV: nodeEnv,
    HOST: rawEnv.HOST ?? (isProd ? undefined : DEV_DEFAULTS.HOST),
    PORT: rawEnv.PORT ?? (isProd ? undefined : DEV_DEFAULTS.PORT),
    STOREFRONT_URL: rawEnv.STOREFRONT_URL ?? (isProd ? undefined : DEV_DEFAULTS.STOREFRONT_URL),
    ADMIN_URL: rawEnv.ADMIN_URL ?? (isProd ? undefined : DEV_DEFAULTS.ADMIN_URL),
    LOG_LEVEL: rawEnv.LOG_LEVEL ?? (nodeEnv === "test" ? "error" : "info"),
    DATABASE_URL: rawEnv.DATABASE_URL?.trim() || undefined,
    MIGRATION_DATABASE_URL: rawEnv.MIGRATION_DATABASE_URL?.trim() || undefined,
    TEST_DATABASE_URL: rawEnv.TEST_DATABASE_URL?.trim() || undefined,
    DB_POOL_MAX: rawEnv.DB_POOL_MAX ?? DEV_DEFAULTS.DB_POOL_MAX,
    DB_CONNECTION_TIMEOUT_MS:
      rawEnv.DB_CONNECTION_TIMEOUT_MS ?? DEV_DEFAULTS.DB_CONNECTION_TIMEOUT_MS,
    DB_STATEMENT_TIMEOUT_MS: rawEnv.DB_STATEMENT_TIMEOUT_MS ?? DEV_DEFAULTS.DB_STATEMENT_TIMEOUT_MS,
    MFA_ENCRYPTION_KEY: rawEnv.MFA_ENCRYPTION_KEY?.trim() || undefined,
    MFA_ENCRYPTION_KEY_VERSION:
      rawEnv.MFA_ENCRYPTION_KEY_VERSION?.trim() || DEV_DEFAULTS.MFA_ENCRYPTION_KEY_VERSION,
    CUSTOMER_SESSION_IDLE_HOURS:
      rawEnv.CUSTOMER_SESSION_IDLE_HOURS ?? DEV_DEFAULTS.CUSTOMER_SESSION_IDLE_HOURS,
    CUSTOMER_SESSION_ABSOLUTE_DAYS:
      rawEnv.CUSTOMER_SESSION_ABSOLUTE_DAYS ?? DEV_DEFAULTS.CUSTOMER_SESSION_ABSOLUTE_DAYS,
    CUSTOMER_SESSION_REMEMBER_DAYS:
      rawEnv.CUSTOMER_SESSION_REMEMBER_DAYS ?? DEV_DEFAULTS.CUSTOMER_SESSION_REMEMBER_DAYS,
    ADMIN_SESSION_IDLE_MINUTES:
      rawEnv.ADMIN_SESSION_IDLE_MINUTES ?? DEV_DEFAULTS.ADMIN_SESSION_IDLE_MINUTES,
    ADMIN_SESSION_ABSOLUTE_HOURS:
      rawEnv.ADMIN_SESSION_ABSOLUTE_HOURS ?? DEV_DEFAULTS.ADMIN_SESSION_ABSOLUTE_HOURS,
    EMAIL_VERIFICATION_TTL_HOURS:
      rawEnv.EMAIL_VERIFICATION_TTL_HOURS ?? DEV_DEFAULTS.EMAIL_VERIFICATION_TTL_HOURS,
    PASSWORD_RESET_TTL_MINUTES:
      rawEnv.PASSWORD_RESET_TTL_MINUTES ?? DEV_DEFAULTS.PASSWORD_RESET_TTL_MINUTES,
    EMAIL_PROVIDER:
      rawEnv.EMAIL_PROVIDER?.trim() ??
      (isProd ? "resend" : nodeEnv === "test" ? "test" : DEV_DEFAULTS.EMAIL_PROVIDER),
    EMAIL_FROM: rawEnv.EMAIL_FROM?.trim() || (isProd ? undefined : DEV_DEFAULTS.EMAIL_FROM),
    RESEND_API_KEY: rawEnv.RESEND_API_KEY?.trim() || undefined,
  };

  const optionalPgUrl = z
    .string()
    .transform((val, ctx) => validatePostgresUrl(val, nodeEnv, ctx))
    .optional();

  const mfaKeyValidator = z
    .string({ error: "is required in production" })
    .regex(/^[0-9a-fA-F]{64}$/, "must be a 64-character hexadecimal string (32 bytes)");

  const boundedPositiveInt = (min: number, max: number) =>
    z
      .string()
      .regex(/^\d+$/, "must be a positive integer")
      .transform((val) => Number.parseInt(val, 10))
      .refine((n) => n >= min && n <= max, `must be between ${min} and ${max}`);

  const schema = z
    .object({
      NODE_ENV: z.enum(["development", "test", "production"]),
      HOST: z
        .string({ error: "is required" })
        .trim()
        .min(1, "must not be empty")
        .refine((host) => !/\s/.test(host), "must not contain whitespace"),
      PORT: z
        .string({ error: "is required" })
        .regex(/^\d+$/, "must be a positive integer")
        .transform((val) => Number.parseInt(val, 10))
        .refine((port) => port >= 1 && port <= 65535, "must be between 1 and 65535"),
      STOREFRONT_URL: z
        .string({ error: "is required" })
        .trim()
        .transform((val, ctx) => validateOriginUrl(val, nodeEnv, ctx)),
      ADMIN_URL: z
        .string({ error: "is required" })
        .trim()
        .transform((val, ctx) => validateOriginUrl(val, nodeEnv, ctx)),
      LOG_LEVEL: z.enum(["debug", "info", "warn", "error", "fatal"]),
      DATABASE_URL: isProd
        ? z
            .string({ error: "is required in production" })
            .transform((val, ctx) => validatePostgresUrl(val, nodeEnv, ctx))
        : optionalPgUrl,
      MIGRATION_DATABASE_URL: optionalPgUrl,
      TEST_DATABASE_URL: optionalPgUrl,
      DB_POOL_MAX: z
        .string()
        .regex(/^\d+$/, "must be a positive integer")
        .transform((val) => Number.parseInt(val, 10))
        .refine((n) => n >= 1 && n <= 100, "must be between 1 and 100"),
      DB_CONNECTION_TIMEOUT_MS: z
        .string()
        .regex(/^\d+$/, "must be a positive integer")
        .transform((val) => Number.parseInt(val, 10))
        .refine((n) => n >= 500 && n <= 30_000, "must be between 500 and 30000"),
      DB_STATEMENT_TIMEOUT_MS: z
        .string()
        .regex(/^\d+$/, "must be a positive integer")
        .transform((val) => Number.parseInt(val, 10))
        .refine((n) => n >= 1_000 && n <= 120_000, "must be between 1000 and 120000"),
      MFA_ENCRYPTION_KEY: isProd ? mfaKeyValidator : mfaKeyValidator.optional(),
      MFA_ENCRYPTION_KEY_VERSION: z
        .string()
        .regex(
          /^[a-zA-Z0-9_-]{1,32}$/,
          "must be 1-32 alphanumeric, underscore, or hyphen characters",
        ),
      CUSTOMER_SESSION_IDLE_HOURS: boundedPositiveInt(1, 168),
      CUSTOMER_SESSION_ABSOLUTE_DAYS: boundedPositiveInt(1, 30),
      CUSTOMER_SESSION_REMEMBER_DAYS: boundedPositiveInt(1, 90),
      ADMIN_SESSION_IDLE_MINUTES: boundedPositiveInt(5, 240),
      ADMIN_SESSION_ABSOLUTE_HOURS: boundedPositiveInt(1, 24),
      EMAIL_VERIFICATION_TTL_HOURS: boundedPositiveInt(1, 72),
      PASSWORD_RESET_TTL_MINUTES: boundedPositiveInt(5, 120),
      EMAIL_PROVIDER: z.enum(["local", "test", "resend"]),
      EMAIL_FROM: z
        .string({ error: "is required" })
        .trim()
        .min(3, "must be a valid sender address")
        .max(254, "must not exceed 254 characters"),
      RESEND_API_KEY: z.string().min(8, "must be a valid Resend API key").optional(),
    })
    .superRefine((data, ctx) => {
      if (data.NODE_ENV === "production" && data.EMAIL_PROVIDER !== "resend") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["EMAIL_PROVIDER"],
          message: "must use resend in production (development/test providers are prohibited)",
        });
      }
      if (data.EMAIL_PROVIDER === "resend" && !data.RESEND_API_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["RESEND_API_KEY"],
          message: "is required when EMAIL_PROVIDER=resend",
        });
      }
      if (data.NODE_ENV === "production" && data.TEST_DATABASE_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["TEST_DATABASE_URL"],
          message: "must not be configured in production",
        });
      }
      if (
        data.DATABASE_URL &&
        data.TEST_DATABASE_URL &&
        data.DATABASE_URL === data.TEST_DATABASE_URL
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["TEST_DATABASE_URL"],
          message: "must be isolated from DATABASE_URL",
        });
      }
    });

  const parsed = schema.safeParse(candidate);
  if (!parsed.success) {
    const safeIssues = parsed.error.issues.map((issue) => {
      const key = issue.path.length > 0 ? issue.path.join(".") : "CONFIG";
      return `${key}: ${issue.message}`;
    });
    throw new EnvValidationError(safeIssues);
  }

  return parsed.data;
}
