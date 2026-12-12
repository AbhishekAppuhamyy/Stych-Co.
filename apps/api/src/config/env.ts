import { z } from "zod";

const DEV_DEFAULTS = {
  HOST: "127.0.0.1",
  PORT: "5000",
  STOREFRONT_URL: "http://localhost:3000",
  ADMIN_URL: "http://localhost:5173",
} as const;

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

export interface EnvConfig {
  NODE_ENV: "development" | "test" | "production";
  HOST: string;
  PORT: number;
  STOREFRONT_URL: string;
  ADMIN_URL: string;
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
  };

  const schema = z.object({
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
