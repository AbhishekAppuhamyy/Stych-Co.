import "dotenv/config";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { runSeed } from "../../prisma/seed.js";
import { createApp } from "../../src/app.js";
import { loadEnv } from "../../src/config/env.js";
import {
  createManagedPrismaClient,
  getOrCreateManagedPrismaClient,
  resetGlobalManagedPrismaClient,
  type ManagedPrismaClient,
} from "../../src/lib/prisma.js";

const testDbUrl = process.env.TEST_DATABASE_URL;
const describeWithDb = testDbUrl ? describe : describe.skip;

describeWithDb("Isolated PostgreSQL integration & role security (stychco_test)", () => {
  let managed: ManagedPrismaClient;

  beforeAll(() => {
    managed = createManagedPrismaClient({
      connectionString: testDbUrl!,
      poolMax: 4,
      connectionTimeoutMs: 5_000,
      statementTimeoutMs: 15_000,
    });
  });

  afterAll(async () => {
    await managed.prisma.systemMetadata.deleteMany({
      where: { key: { startsWith: "test." } },
    });
    await managed.disconnect();
    await resetGlobalManagedPrismaClient();
  });

  it("verifies UTF-8 encoding, UTC timezone, and live readiness against stychco_test", async () => {
    const isReady = await managed.checkReadiness(2_000);
    expect(isReady).toBe(true);

    const [meta] = await managed.prisma.$queryRaw<
      Array<{ current_db: string; encoding: string; tz: string }>
    >`SELECT current_database() AS current_db, pg_encoding_to_char(encoding) AS encoding, current_setting('TimeZone') AS tz FROM pg_database WHERE datname = current_database()`;

    expect(meta?.current_db).toBe("stychco_test");
    expect(meta?.encoding).toBe("UTF8");
    expect(meta?.tz).toBe("UTC");
  });

  it("enforces least-privilege application role (non-superuser, no DDL/CREATE TABLE rights)", async () => {
    const [roleInfo] = await managed.prisma.$queryRaw<
      Array<{ rolname: string; rolsuper: boolean; rolcreatedb: boolean; rolcreaterole: boolean }>
    >`SELECT rolname, rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname = current_user`;

    expect(roleInfo?.rolsuper).toBe(false);
    expect(roleInfo?.rolcreatedb).toBe(false);
    expect(roleInfo?.rolcreaterole).toBe(false);

    await expect(
      managed.prisma.$executeRawUnsafe("CREATE TABLE unauthorized_ddl_test (id INT PRIMARY KEY)"),
    ).rejects.toThrow(/permission denied/i);

    await expect(managed.prisma.$executeRawUnsafe("DROP TABLE system_metadata")).rejects.toThrow(
      /must be owner/i,
    );
  });

  it("executes seed idempotently without duplicates and refuses NODE_ENV=production", async () => {
    await expect(runSeed(testDbUrl!, "production")).rejects.toThrow(/NODE_ENV=production/);

    const firstResult = await runSeed(testDbUrl!, "test");
    const secondResult = await runSeed(testDbUrl!, "test");
    expect(firstResult).toEqual({
      metadataRecords: 4,
      roles: 9,
      permissions: 11,
      rolePermissions: 37,
    });
    expect(secondResult).toEqual(firstResult);

    const rows = await managed.prisma.systemMetadata.findMany({
      where: { key: { startsWith: "platform." } },
    });
    expect(rows).toHaveLength(4);
  });

  it("rolls back failed transactions cleanly without leaving partial records", async () => {
    const rollbackKey = "test.rollback.sentinel";

    await expect(
      managed.prisma.$transaction(async (tx) => {
        await tx.systemMetadata.create({
          data: {
            key: rollbackKey,
            value: "should-not-persist",
          },
        });
        throw new Error("Intentional transaction rollback");
      }),
    ).rejects.toThrow("Intentional transaction rollback");

    const found = await managed.prisma.systemMetadata.findUnique({
      where: { key: rollbackKey },
    });
    expect(found).toBeNull();
  });

  it("reuses the global Prisma singleton in development/test and handles unreachable DB errors safely", async () => {
    const a = getOrCreateManagedPrismaClient(
      {
        connectionString: testDbUrl!,
        poolMax: 2,
        connectionTimeoutMs: 2_000,
        statementTimeoutMs: 5_000,
      },
      "development",
    );
    const b = getOrCreateManagedPrismaClient(
      {
        connectionString: testDbUrl!,
        poolMax: 2,
        connectionTimeoutMs: 2_000,
        statementTimeoutMs: 5_000,
      },
      "development",
    );
    expect(a).toBe(b);

    const broken = createManagedPrismaClient({
      connectionString: "postgresql://invalid:invalid@127.0.0.1:5999/nonexistent",
      poolMax: 1,
      connectionTimeoutMs: 500,
      statementTimeoutMs: 1_000,
    });
    try {
      expect(await broken.checkReadiness(1_000)).toBe(false);
    } finally {
      await broken.disconnect();
    }
  });

  it("serves HTTP 200 on /health/ready when wired to real PostgreSQL", async () => {
    const env = loadEnv({ NODE_ENV: "test", DATABASE_URL: testDbUrl });
    const app = createApp(env, {
      enableRateLimit: false,
      checkDatabaseReadiness: () => managed.checkReadiness(2_000),
    });

    const res = await request(app).get("/health/ready");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      data: {
        service: "stychco-api",
        status: "ready",
        database: "connected",
      },
    });
  });

  it("handles concurrent database queries cleanly across the connection pool", async () => {
    const queries = Array.from(
      { length: 15 },
      (_, idx) => managed.prisma.$queryRaw<Array<{ n: number }>>`SELECT ${idx + 1}::int AS n`,
    );
    const results = await Promise.all(queries);

    expect(results).toHaveLength(15);
    expect(results.map((r) => r[0]?.n)).toEqual(Array.from({ length: 15 }, (_, idx) => idx + 1));
  });

  it("enforces migration role non-superuser restrictions and dev/test database isolation", async () => {
    const devDbUrl = process.env.DATABASE_URL;
    if (devDbUrl) {
      expect(new URL(devDbUrl).pathname).toBe("/stychco_dev");
      expect(new URL(testDbUrl!).pathname).toBe("/stychco_test");
      expect(devDbUrl).not.toBe(testDbUrl);
    }

    const [migRole] = await managed.prisma.$queryRaw<
      Array<{ rolname: string; rolsuper: boolean; rolcreatedb: boolean; rolcreaterole: boolean }>
    >`SELECT rolname, rolsuper, rolcreatedb, rolcreaterole FROM pg_roles WHERE rolname = 'stychco_migrator'`;

    expect(migRole?.rolname).toBe("stychco_migrator");
    expect(migRole?.rolsuper).toBe(false);
    expect(migRole?.rolcreatedb).toBe(false);
    expect(migRole?.rolcreaterole).toBe(false);
  });
});
