import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client.js";

export interface DatabaseClientOptions {
  connectionString: string;
  poolMax: number;
  connectionTimeoutMs: number;
  statementTimeoutMs: number;
}

export interface ManagedPrismaClient {
  prisma: PrismaClient;
  pool: Pool;
  checkReadiness: (timeoutMs?: number) => Promise<boolean>;
  disconnect: () => Promise<void>;
}

const globalForPrisma = globalThis as unknown as {
  __stychcoManagedPrisma?: ManagedPrismaClient;
};

export function createManagedPrismaClient(options: DatabaseClientOptions): ManagedPrismaClient {
  const pool = new Pool({
    connectionString: options.connectionString,
    max: options.poolMax,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: options.connectionTimeoutMs,
    statement_timeout: options.statementTimeoutMs,
  });

  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  const checkReadiness = async (timeoutMs = 2_000): Promise<boolean> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error("Database readiness check timed out")),
          timeoutMs,
        );
        timer.unref();
      });

      await Promise.race([prisma.$queryRaw`SELECT 1`, timeoutPromise]);
      return true;
    } catch {
      return false;
    } finally {
      if (timer) {
        clearTimeout(timer);
      }
    }
  };

  let disconnected = false;
  const disconnect = async (): Promise<void> => {
    if (disconnected) {
      return;
    }
    disconnected = true;
    await prisma.$disconnect();
    await pool.end();
  };

  return { prisma, pool, checkReadiness, disconnect };
}

export function getOrCreateManagedPrismaClient(
  options: DatabaseClientOptions,
  nodeEnv: "development" | "test" | "production",
): ManagedPrismaClient {
  if (nodeEnv !== "production" && globalForPrisma.__stychcoManagedPrisma) {
    return globalForPrisma.__stychcoManagedPrisma;
  }

  const managed = createManagedPrismaClient(options);

  if (nodeEnv !== "production") {
    globalForPrisma.__stychcoManagedPrisma = managed;
  }

  return managed;
}

export async function resetGlobalManagedPrismaClient(): Promise<void> {
  if (globalForPrisma.__stychcoManagedPrisma) {
    const client = globalForPrisma.__stychcoManagedPrisma;
    delete globalForPrisma.__stychcoManagedPrisma;
    await client.disconnect();
  }
}
