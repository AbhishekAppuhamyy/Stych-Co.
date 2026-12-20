import "dotenv/config";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { EnvValidationError, loadEnv, type EnvConfig } from "./config/env.js";
import { createLogger, redactConnectionStrings } from "./lib/logger.js";
import { getOrCreateManagedPrismaClient, type ManagedPrismaClient } from "./lib/prisma.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

export interface RunningServer {
  server: http.Server;
  env: EnvConfig;
  shutdown: (signal?: string) => Promise<void>;
}

export async function startServer(rawEnv: NodeJS.ProcessEnv = process.env): Promise<RunningServer> {
  const env = loadEnv(rawEnv);
  const logger = createLogger({ level: env.LOG_LEVEL, environment: env.NODE_ENV });

  let managedDb: ManagedPrismaClient | undefined;
  if (env.DATABASE_URL) {
    managedDb = getOrCreateManagedPrismaClient(
      {
        connectionString: env.DATABASE_URL,
        poolMax: env.DB_POOL_MAX,
        connectionTimeoutMs: env.DB_CONNECTION_TIMEOUT_MS,
        statementTimeoutMs: env.DB_STATEMENT_TIMEOUT_MS,
      },
      env.NODE_ENV,
    );
  }

  const app = createApp(env, {
    logger,
    ...(managedDb
      ? {
          prisma: managedDb.prisma,
          checkDatabaseReadiness: () => managedDb.checkReadiness(2_000),
        }
      : {}),
  });
  const server = http.createServer(app);

  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;

  await new Promise<void>((resolve, reject) => {
    const onError = (error: NodeJS.ErrnoException) => {
      server.off("listening", onListening);
      reject(error);
    };

    const onListening = () => {
      server.off("error", onError);
      resolve();
    };

    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(env.PORT, env.HOST);
  });

  logger.info(
    {
      event: "server_started",
      host: env.HOST,
      port: env.PORT,
      databaseConfigured: Boolean(managedDb),
    },
    "stychco-api server started",
  );

  let shuttingDown = false;

  const shutdown = async (signal = "MANUAL"): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;

    logger.info({ event: "server_shutting_down", signal }, "stychco-api server shutting down");

    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          server.closeAllConnections();
          reject(new Error("Graceful shutdown timed out"));
        }, SHUTDOWN_TIMEOUT_MS);
        timer.unref();

        server.close((err) => {
          clearTimeout(timer);
          if (err) {
            reject(err);
            return;
          }
          resolve();
        });
      });
    } finally {
      if (managedDb) {
        await managedDb.disconnect();
        logger.info({ event: "database_disconnected" }, "Database connection pool closed");
      }
    }
  };

  return { server, env, shutdown };
}

function isMainModule(): boolean {
  if (!process.argv[1]) {
    return false;
  }
  return fileURLToPath(import.meta.url) === process.argv[1];
}

if (isMainModule()) {
  startServer()
    .then(({ shutdown }) => {
      const handleSignal = (signal: NodeJS.Signals) => {
        shutdown(signal)
          .then(() => {
            process.exit(0);
          })
          .catch((error: unknown) => {
            const message =
              error instanceof Error
                ? redactConnectionStrings(error.message)
                : "Unknown shutdown error";
            console.error(
              JSON.stringify({
                level: "error",
                event: "server_shutdown_failed",
                service: "stychco-api",
                message,
              }),
            );
            process.exit(1);
          });
      };

      process.once("SIGINT", () => handleSignal("SIGINT"));
      process.once("SIGTERM", () => handleSignal("SIGTERM"));
    })
    .catch((error: unknown) => {
      const message =
        error instanceof EnvValidationError
          ? error.message
          : error instanceof Error
            ? `Failed to start API server (${(error as NodeJS.ErrnoException).code ?? "STARTUP_ERROR"})`
            : "Failed to start API server";

      console.error(
        JSON.stringify({
          level: "error",
          event: "server_startup_failed",
          service: "stychco-api",
          message: redactConnectionStrings(message),
        }),
      );
      process.exit(1);
    });
}
