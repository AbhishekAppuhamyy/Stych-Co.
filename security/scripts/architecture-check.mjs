import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  ".next",
  "dist",
  "out",
  ".turbo",
  "coverage",
  "security/reports",
  "sbom",
]);

function walkFiles(dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(ROOT, fullPath).replaceAll("\\", "/");
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name) || IGNORED_DIRS.has(relPath)) continue;
      walkFiles(fullPath, results);
    } else if (entry.isFile()) {
      results.push({ fullPath, relPath });
    }
  }
  return results;
}

const findings = [];

function report(severity, rule, file, detail) {
  findings.push({ severity, rule, file, detail });
}

// 1. Check frontend apps do not import private API code or @stychco/api
const frontendRoots = ["apps/web", "apps/admin"];
const apiImportPatterns = [
  /from\s+["']@stychco\/api(?:\/[^"']*)?["']/,
  /import\s*\(\s*["']@stychco\/api(?:\/[^"']*)?["']\s*\)/,
  /from\s+["'][^"']*apps\/api(?:\/[^"']*)?["']/,
  /from\s+["']\.\.\/.*\/api\/src/,
  /require\s*\(\s*["']@stychco\/api(?:\/[^"']*)?["']\s*\)/,
  /from\s+["'](@prisma\/client|@prisma\/adapter-pg|prisma|pg)["']/,
];

const forbiddenFrontendDeps = new Set([
  "@stychco/api",
  "@prisma/client",
  "@prisma/adapter-pg",
  "prisma",
  "pg",
]);

for (const appRoot of frontendRoots) {
  const pkgPath = path.join(ROOT, appRoot, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const dep of forbiddenFrontendDeps) {
      if (dep in allDeps) {
        report(
          "HIGH",
          "FRONTEND_BACKEND_DEPENDENCY",
          `${appRoot}/package.json`,
          `Frontend declares forbidden server-only dependency '${dep}'.`,
        );
      }
    }
  }

  for (const { fullPath, relPath } of walkFiles(path.join(ROOT, appRoot))) {
    if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(relPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const pattern of apiImportPatterns) {
      if (pattern.test(content)) {
        report(
          "HIGH",
          "FRONTEND_API_IMPORT",
          relPath,
          "Frontend imports from backend API package or source.",
        );
      }
    }
  }
}

// 2. Check packages/shared remains browser-safe (no node:* imports, no express, no process.env)
for (const { fullPath, relPath } of walkFiles(path.join(ROOT, "packages/shared/src"))) {
  if (!/\.(ts|tsx|js|mjs)$/.test(relPath)) continue;
  const content = fs.readFileSync(fullPath, "utf8");
  if (/from\s+["']node:/.test(content) || /require\s*\(\s*["']node:/.test(content)) {
    report(
      "HIGH",
      "SHARED_NODE_BUILTIN",
      relPath,
      "Shared package imports Node.js built-in module.",
    );
  }
  if (/from\s+["']express["']/.test(content) || /@stychco\/api/.test(content)) {
    report("HIGH", "SHARED_BACKEND_IMPORT", relPath, "Shared package imports backend dependency.");
  }
  if (/\bprocess\.env\b/.test(content)) {
    report("HIGH", "SHARED_PROCESS_ENV", relPath, "Shared package accesses process.env directly.");
  }
}

// 3. Check apps/web does not contain an admin route
const webAdminRoute = path.join(ROOT, "apps/web/src/app/admin");
if (fs.existsSync(webAdminRoute)) {
  report(
    "HIGH",
    "ADMIN_IN_STOREFRONT",
    "apps/web/src/app/admin",
    "Admin route must not live inside apps/web.",
  );
}

// 4. Check no forbidden nested lockfiles
for (const { relPath } of walkFiles(ROOT)) {
  const base = path.basename(relPath);
  if (base === "package-lock.json" || base === "yarn.lock") {
    report(
      "MEDIUM",
      "FORBIDDEN_LOCKFILE",
      relPath,
      "Only a single root pnpm-lock.yaml is permitted.",
    );
  }
  if (base === "pnpm-lock.yaml" && relPath !== "pnpm-lock.yaml") {
    report("MEDIUM", "NESTED_PNPM_LOCKFILE", relPath, "Nested pnpm-lock.yaml is not permitted.");
  }
}

// 5. Check public directories do not contain sensitive or source asset files
const forbiddenPublicExt = /\.(env|key|pem|p12|pfx|sql|dump|sqlite|blend|map)$/i;
for (const pubDir of ["apps/web/public", "apps/admin/public"]) {
  for (const { relPath } of walkFiles(path.join(ROOT, pubDir))) {
    if (forbiddenPublicExt.test(relPath) || path.basename(relPath).startsWith(".env")) {
      report(
        "HIGH",
        "SENSITIVE_PUBLIC_FILE",
        relPath,
        "Forbidden sensitive or source file in public directory.",
      );
    }
  }
}

// 6. Check NEXT_PUBLIC_ / VITE_ variables in .env.example files for secret-like names
const secretKeyPattern =
  /^(NEXT_PUBLIC_|VITE_).*(SECRET|PASSWORD|PRIVATE_KEY|API_KEY|TOKEN|DATABASE_URL|MERCHANT_SECRET)/i;
for (const envExample of ["apps/web/.env.example", "apps/admin/.env.example"]) {
  const fullPath = path.join(ROOT, envExample);
  if (!fs.existsSync(fullPath)) continue;
  const lines = fs.readFileSync(fullPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const key = trimmed.split("=")[0]?.trim() ?? "";
    if (secretKeyPattern.test(key)) {
      report(
        "HIGH",
        "PUBLIC_ENV_SECRET_NAME",
        envExample,
        `Public env key '${key}' looks sensitive.`,
      );
    }
  }
}

if (findings.length > 0) {
  console.error("Architecture security check FAILED:");
  for (const f of findings) {
    console.error(`  [${f.severity}] ${f.rule} (${f.file}): ${f.detail}`);
  }
  process.exit(1);
}

console.log(
  "Architecture security check PASSED (0 boundary violations across apps/web, apps/api, apps/admin, packages/shared).",
);
