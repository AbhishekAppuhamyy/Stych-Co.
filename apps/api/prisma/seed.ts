import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../src/generated/prisma/client.js";

const FOUNDATION_RECORDS = [
  {
    key: "platform.brand",
    value: "stych&co",
    description: "Brand identifier initialized during Part 02 database foundation.",
  },
  {
    key: "platform.market.initial",
    value: "LK",
    description: "Initial target market ISO 3166-1 alpha-2 code (Sri Lanka).",
  },
  {
    key: "platform.currency.default",
    value: "LKR",
    description: "Initial default currency ISO 4217 code.",
  },
  {
    key: "platform.schema.stage",
    value: "part-02-foundation",
    description: "Foundation schema milestone marker (synthetic seed record).",
  },
] as const;

export async function runSeed(connectionString: string, nodeEnv: string): Promise<number> {
  if (nodeEnv === "production") {
    throw new Error("Refusing to execute development seed against NODE_ENV=production.");
  }

  if (!connectionString) {
    throw new Error("Database connection URL is required for seeding.");
  }

  const pool = new Pool({
    connectionString,
    max: 2,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 15_000,
  });

  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    await prisma.$transaction(async (tx) => {
      for (const record of FOUNDATION_RECORDS) {
        await tx.systemMetadata.upsert({
          where: { key: record.key },
          update: {
            value: record.value,
            description: record.description,
          },
          create: {
            key: record.key,
            value: record.value,
            description: record.description,
          },
        });
      }
    });

    return FOUNDATION_RECORDS.length;
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

async function main(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const connectionString = process.env.DATABASE_URL ?? process.env.MIGRATION_DATABASE_URL ?? "";

  const count = await runSeed(connectionString, nodeEnv);
  console.info(
    JSON.stringify({
      level: "info",
      event: "db_seed_completed",
      service: "stychco-api",
      environment: nodeEnv,
      recordsUpserted: count,
    }),
  );
}

const isDirectExecution =
  typeof process.argv[1] === "string" &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isDirectExecution) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Database seed failed";
    console.error(
      JSON.stringify({
        level: "error",
        event: "db_seed_failed",
        service: "stychco-api",
        message,
      }),
    );
    process.exit(1);
  });
}
