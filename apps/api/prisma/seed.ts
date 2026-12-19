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
    value: "part-04-1-auth-foundations",
    description: "Foundation schema milestone marker (synthetic seed record).",
  },
] as const;

const SYSTEM_PERMISSIONS = [
  { code: "catalogue.read", description: "View products, categories, and collections" },
  { code: "catalogue.manage", description: "Create, update, and publish catalogue entities" },
  { code: "inventory.read", description: "View SKU stock levels and reservations" },
  { code: "inventory.manage", description: "Adjust stock quantities and inventory movements" },
  { code: "orders.read", description: "View customer orders and fulfillment state" },
  { code: "orders.manage", description: "Update order status, shipping, and returns" },
  { code: "customers.read", description: "View customer directory and order history" },
  { code: "customers.manage", description: "Manage customer account status and support actions" },
  { code: "staff.manage", description: "Provision staff accounts and assign RBAC roles" },
  { code: "settings.manage", description: "Modify store and security configuration" },
  { code: "reports.read", description: "View sales, inventory, and financial analytics" },
] as const;

const SYSTEM_ROLES = [
  {
    code: "CUSTOMER",
    name: "Customer",
    description: "Standard storefront customer account (no administrative permissions).",
    permissions: [] as string[],
  },
  {
    code: "SUPER_ADMIN",
    name: "Super Administrator",
    description: "Full administrative access across store operations, staff, and security.",
    permissions: SYSTEM_PERMISSIONS.map((p) => p.code),
  },
  {
    code: "STORE_MANAGER",
    name: "Store Manager",
    description: "Day-to-day store operations across catalogue, inventory, orders, and customers.",
    permissions: [
      "catalogue.read",
      "catalogue.manage",
      "inventory.read",
      "inventory.manage",
      "orders.read",
      "orders.manage",
      "customers.read",
      "customers.manage",
      "reports.read",
    ],
  },
  {
    code: "PRODUCT_MANAGER",
    name: "Product Manager",
    description: "Catalogue and collection management.",
    permissions: ["catalogue.read", "catalogue.manage", "inventory.read"],
  },
  {
    code: "INVENTORY_MANAGER",
    name: "Inventory Manager",
    description: "Stock and warehouse inventory control.",
    permissions: ["catalogue.read", "inventory.read", "inventory.manage"],
  },
  {
    code: "ORDER_MANAGER",
    name: "Order Manager",
    description: "Order fulfillment, shipping, and returns.",
    permissions: ["orders.read", "orders.manage", "customers.read", "inventory.read"],
  },
  {
    code: "FINANCE_MANAGER",
    name: "Finance Manager",
    description: "Financial reporting, payment reconciliation, and order review.",
    permissions: ["orders.read", "reports.read", "customers.read"],
  },
  {
    code: "CUSTOMER_SUPPORT",
    name: "Customer Support",
    description: "Customer inquiries and order lookup assistance.",
    permissions: ["orders.read", "customers.read"],
  },
  {
    code: "MARKETING_MANAGER",
    name: "Marketing Manager",
    description: "Campaign visibility, catalogue review, and analytics.",
    permissions: ["catalogue.read", "reports.read"],
  },
] as const;

export interface SeedResult {
  metadataRecords: number;
  roles: number;
  permissions: number;
  rolePermissions: number;
}

export async function runSeed(connectionString: string, nodeEnv: string): Promise<SeedResult> {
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
    return await prisma.$transaction(async (tx) => {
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

      const permissionIdByCode = new Map<string, string>();
      for (const perm of SYSTEM_PERMISSIONS) {
        const upserted = await tx.permission.upsert({
          where: { code: perm.code },
          update: { description: perm.description },
          create: { code: perm.code, description: perm.description },
        });
        permissionIdByCode.set(perm.code, upserted.id);
      }

      let mappingCount = 0;
      for (const role of SYSTEM_ROLES) {
        const upsertedRole = await tx.role.upsert({
          where: { code: role.code },
          update: {
            name: role.name,
            description: role.description,
            isSystem: true,
          },
          create: {
            code: role.code,
            name: role.name,
            description: role.description,
            isSystem: true,
          },
        });

        for (const permCode of role.permissions) {
          const permissionId = permissionIdByCode.get(permCode);
          if (!permissionId) continue;
          await tx.rolePermission.upsert({
            where: {
              roleId_permissionId: {
                roleId: upsertedRole.id,
                permissionId,
              },
            },
            update: {},
            create: {
              roleId: upsertedRole.id,
              permissionId,
            },
          });
          mappingCount += 1;
        }
      }

      return {
        metadataRecords: FOUNDATION_RECORDS.length,
        roles: SYSTEM_ROLES.length,
        permissions: SYSTEM_PERMISSIONS.length,
        rolePermissions: mappingCount,
      };
    });
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

async function main(): Promise<void> {
  const nodeEnv = process.env.NODE_ENV ?? "development";
  const connectionString = process.env.DATABASE_URL ?? process.env.MIGRATION_DATABASE_URL ?? "";

  const result = await runSeed(connectionString, nodeEnv);
  console.info(
    JSON.stringify({
      level: "info",
      event: "db_seed_completed",
      service: "stychco-api",
      environment: nodeEnv,
      ...result,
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
