import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_ROOT = path.resolve(__dirname, "../..");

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
  "backups",
]);

function walkFiles(baseRoot, dir, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseRoot, fullPath).replaceAll("\\", "/");
    if (entry.isDirectory()) {
      if (IGNORED_DIRS.has(entry.name) || IGNORED_DIRS.has(relPath)) continue;
      walkFiles(baseRoot, fullPath, results);
    } else if (entry.isFile()) {
      results.push({ fullPath, relPath });
    }
  }
  return results;
}

export function runArchitectureCheck(rootDir = DEFAULT_ROOT) {
  const findings = [];
  const report = (severity, rule, file, detail) => {
    findings.push({ severity, rule, file, detail });
  };

  // 1. Frontend boundary checks (apps/web & apps/admin)
  const forbiddenFrontendDeps = new Set([
    "@stychco/api",
    "@prisma/client",
    "@prisma/adapter-pg",
    "prisma",
    "pg",
    "argon2",
  ]);

  const frontendChecks = [
    {
      root: "apps/web",
      forbiddenDeps: new Set([...forbiddenFrontendDeps, "@stychco/admin"]),
      forbiddenPatterns: [
        /from\s+["']@stychco\/(api|admin)(?:\/[^"']*)?["']/,
        /import\s*\(\s*["']@stychco\/(api|admin)(?:\/[^"']*)?["']\s*\)/,
        /from\s+["'][^"']*apps\/(api|admin)(?:\/[^"']*)?["']/,
        /from\s+["']\.\.\/.*\/(api|admin)\/src/,
        /require\s*\(\s*["']@stychco\/(api|admin)(?:\/[^"']*)?["']\s*\)/,
        /from\s+["'](@prisma\/client|@prisma\/adapter-pg|prisma|pg|argon2)["']/,
      ],
    },
    {
      root: "apps/admin",
      forbiddenDeps: new Set([...forbiddenFrontendDeps, "@stychco/web"]),
      forbiddenPatterns: [
        /from\s+["']@stychco\/(api|web)(?:\/[^"']*)?["']/,
        /import\s*\(\s*["']@stychco\/(api|web)(?:\/[^"']*)?["']\s*\)/,
        /from\s+["'][^"']*apps\/(api|web)(?:\/[^"']*)?["']/,
        /from\s+["']\.\.\/.*\/(api|web)\/src/,
        /require\s*\(\s*["']@stychco\/(api|web)(?:\/[^"']*)?["']\s*\)/,
        /from\s+["'](@prisma\/client|@prisma\/adapter-pg|prisma|pg|argon2)["']/,
      ],
    },
  ];

  for (const cfg of frontendChecks) {
    const pkgPath = path.join(rootDir, cfg.root, "package.json");
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
      const allDeps = { ...pkg.dependencies, ...pkg.devDependencies };
      for (const dep of cfg.forbiddenDeps) {
        if (dep in allDeps) {
          report(
            "HIGH",
            "FRONTEND_FORBIDDEN_DEPENDENCY",
            `${cfg.root}/package.json`,
            `Frontend declares forbidden dependency '${dep}'.`,
          );
        }
      }
    }

    for (const { fullPath, relPath } of walkFiles(rootDir, path.join(rootDir, cfg.root))) {
      if (!/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(relPath)) continue;
      const content = fs.readFileSync(fullPath, "utf8");
      for (const pattern of cfg.forbiddenPatterns) {
        if (pattern.test(content)) {
          report(
            "HIGH",
            "FRONTEND_BOUNDARY_IMPORT",
            relPath,
            `Prohibited cross-app or server-only import detected in ${cfg.root}.`,
          );
        }
      }
    }
  }

  // 2. Backend boundary checks (apps/api must never import frontend apps)
  const apiForbiddenPatterns = [
    /from\s+["']@stychco\/(web|admin)(?:\/[^"']*)?["']/,
    /from\s+["'][^"']*apps\/(web|admin)(?:\/[^"']*)?["']/,
    /from\s+["'](react|react-dom|next)["']/,
  ];
  for (const { fullPath, relPath } of walkFiles(rootDir, path.join(rootDir, "apps/api/src"))) {
    if (!/\.(ts|tsx|js|mjs)$/.test(relPath)) continue;
    const content = fs.readFileSync(fullPath, "utf8");
    for (const pattern of apiForbiddenPatterns) {
      if (pattern.test(content)) {
        report(
          "HIGH",
          "BACKEND_FRONTEND_IMPORT",
          relPath,
          "API imports frontend module or package.",
        );
      }
    }
  }

  // 3. packages/shared must remain framework-independent and browser-safe
  const sharedPkgPath = path.join(rootDir, "packages/shared/package.json");
  if (fs.existsSync(sharedPkgPath)) {
    const pkg = JSON.parse(fs.readFileSync(sharedPkgPath, "utf8"));
    const runtimeDeps = Object.keys(pkg.dependencies ?? {});
    for (const dep of runtimeDeps) {
      if (
        [
          "react",
          "react-dom",
          "next",
          "vite",
          "express",
          "prisma",
          "@prisma/client",
          "pg",
          "argon2",
        ].includes(dep)
      ) {
        report(
          "HIGH",
          "SHARED_FORBIDDEN_DEPENDENCY",
          "packages/shared/package.json",
          `Shared package declares forbidden runtime dependency '${dep}'.`,
        );
      }
    }
  }

  for (const { fullPath, relPath } of walkFiles(
    rootDir,
    path.join(rootDir, "packages/shared/src"),
  )) {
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
    if (
      /from\s+["'](express|react|react-dom|next|vite|@prisma\/client|@prisma\/adapter-pg|prisma|pg|argon2)["']/.test(
        content,
      ) ||
      /@stychco\/(api|web|admin)/.test(content)
    ) {
      report(
        "HIGH",
        "SHARED_FRAMEWORK_OR_APP_IMPORT",
        relPath,
        "Shared package imports framework-specific or application module.",
      );
    }
    if (/\bprocess\.env\b/.test(content)) {
      report(
        "HIGH",
        "SHARED_PROCESS_ENV",
        relPath,
        "Shared package accesses process.env directly.",
      );
    }
  }

  // 4. Check apps/web does not contain an admin route
  if (fs.existsSync(path.join(rootDir, "apps/web/src/app/admin"))) {
    report(
      "HIGH",
      "ADMIN_IN_STOREFRONT",
      "apps/web/src/app/admin",
      "Admin route must not live inside apps/web.",
    );
  }

  // 5. Check no forbidden nested lockfiles
  for (const { relPath } of walkFiles(rootDir, rootDir)) {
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

  // 6. Check public directories do not contain sensitive or source asset files
  const forbiddenPublicExt = /\.(env|key|pem|p12|pfx|sql|dump|sqlite|blend|map)$/i;
  for (const pubDir of ["apps/web/public", "apps/admin/public"]) {
    for (const { relPath } of walkFiles(rootDir, path.join(rootDir, pubDir))) {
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

  // 7. Check NEXT_PUBLIC_ / VITE_ variables in .env.example files for secret-like names
  const secretKeyPattern =
    /^(NEXT_PUBLIC_|VITE_).*(SECRET|PASSWORD|PRIVATE_KEY|API_KEY|TOKEN|DATABASE_URL|MERCHANT_SECRET)/i;
  for (const envExample of ["apps/web/.env.example", "apps/admin/.env.example"]) {
    const fullPath = path.join(rootDir, envExample);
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

  return findings;
}

const isDirectRun =
  typeof process.argv[1] === "string" &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const findings = runArchitectureCheck();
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
}
