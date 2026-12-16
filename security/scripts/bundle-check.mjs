import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const targets = [
  { name: "@stychco/web client bundle", dir: path.join(ROOT, "apps/web/.next/static") },
  { name: "@stychco/admin client bundle", dir: path.join(ROOT, "apps/admin/dist") },
  { name: "@stychco/shared output", dir: path.join(ROOT, "packages/shared/dist") },
];

const forbiddenMarkers = [
  "STOREFRONT_URL",
  "ADMIN_URL",
  "DATABASE_URL",
  "MIGRATION_DATABASE_URL",
  "POSTGRES_APP_PASSWORD",
  "express-rate-limit",
  "@prisma/client",
  "apps/api/src",
  ...(process.env.STYCHCO_SYNTHETIC_LEAK_MARKER ? [process.env.STYCHCO_SYNTHETIC_LEAK_MARKER] : []),
];

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, files);
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

const failures = [];
let scannedFiles = 0;

for (const target of targets) {
  if (!fs.existsSync(target.dir)) {
    failures.push(
      `Missing build output for ${target.name} (${path.relative(ROOT, target.dir)}). Run pnpm build first.`,
    );
    continue;
  }

  for (const file of walk(target.dir)) {
    const rel = path.relative(ROOT, file).replaceAll("\\", "/");

    if (file.endsWith(".map") && !rel.startsWith("packages/shared/dist/")) {
      failures.push(`Browser source map exposed in build output: ${rel}`);
      continue;
    }

    if (!/\.(js|mjs|cjs|css|html|json|txt)$/.test(file)) continue;
    scannedFiles += 1;

    const content = fs.readFileSync(file, "utf8");
    for (const marker of forbiddenMarkers) {
      if (content.includes(marker)) {
        failures.push(`Forbidden backend marker '${marker}' found in ${rel}`);
      }
    }
  }
}

if (failures.length > 0) {
  console.error("Browser bundle leakage check FAILED:");
  for (const msg of failures) {
    console.error(`  - ${msg}`);
  }
  process.exit(1);
}

console.log(
  `Browser bundle leakage check PASSED (${scannedFiles} built files scanned across web, admin, and shared).`,
);
