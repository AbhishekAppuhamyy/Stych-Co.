import pino, { type DestinationStream, type Logger } from "pino";
import type { LogLevel } from "../config/env.js";

const REDACT_PATHS = [
  "password",
  "pass",
  "secret",
  "token",
  "accessToken",
  "refreshToken",
  "apiKey",
  "authorization",
  "cookie",
  "setCookie",
  "databaseUrl",
  "connectionString",
  "DATABASE_URL",
  "MIGRATION_DATABASE_URL",
  "TEST_DATABASE_URL",
  "email",
  "phone",
  "address",
  "cardNumber",
  "cvv",
  "*.password",
  "*.pass",
  "*.secret",
  "*.token",
  "*.accessToken",
  "*.refreshToken",
  "*.apiKey",
  "*.authorization",
  "*.cookie",
  "*.databaseUrl",
  "*.connectionString",
  "*.email",
  "*.phone",
  "*.cardNumber",
  "*.cvv",
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
];

export function redactConnectionStrings(message: string): string {
  return message.replace(
    /\b(postgres(?:ql)?:\/\/)([^:\s/@]+):([^@\s/]+)@/gi,
    "$1[REDACTED]:[REDACTED]@",
  );
}

export interface CreateLoggerOptions {
  level: LogLevel;
  environment: string;
  destination?: DestinationStream;
}

export function createLogger(options: CreateLoggerOptions): Logger {
  const pinoOptions: pino.LoggerOptions = {
    level: options.level,
    timestamp: pino.stdTimeFunctions.isoTime,
    base: {
      service: "stychco-api",
      environment: options.environment,
    },
    redact: {
      paths: REDACT_PATHS,
      censor: "[REDACTED]",
    },
    formatters: {
      level: (label) => ({ level: label }),
    },
  };

  return options.destination ? pino(pinoOptions, options.destination) : pino(pinoOptions);
}
