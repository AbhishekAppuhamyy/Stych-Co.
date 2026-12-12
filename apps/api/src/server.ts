import http from "node:http";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { EnvValidationError, loadEnv, type EnvConfig } from "./config/env.js";

const SHUTDOWN_TIMEOUT_MS = 10_000;

export interface RunningServer {
  server: http.Server;
  env: EnvConfig;
  shutdown: (signal?: string) => Promise<void>;
}

export async function startServer(rawEnv: NodeJS.ProcessEnv = process.env): Promise<RunningServer> {
  const env = loadEnv(rawEnv);
  const app = createApp(env);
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

  console.info(
    JSON.stringify({
      level: "info",
      event: "server_started",
      service: "stychco-api",
      host: env.HOST,
      port: env.PORT,
      environment: env.NODE_ENV,
    }),
  );

  let shuttingDown = false;

  const shutdown = async (signal = "MANUAL"): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;

    console.info(
      JSON.stringify({
        level: "info",
        event: "server_shutting_down",
        service: "stychco-api",
        signal,
      }),
    );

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
            const message = error instanceof Error ? error.message : "Unknown shutdown error";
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
          message,
        }),
      );
      process.exit(1);
    });
}
