import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const RULES_REL = "security/config/semgrep/foundation.yml";
const RULES_ABS = path.join(ROOT, RULES_REL);
const DOCKER_IMAGE =
  "semgrep/semgrep:1.188.0@sha256:6b9720fe4840fd9469f9189ce61a8cfa5ff6200c786e7ef5a822c3ec58f880c8";

const SCAN_TARGETS = [
  "apps/web/src",
  "apps/web/tests",
  "apps/web/next.config.ts",
  "apps/web/eslint.config.mjs",
  "apps/web/postcss.config.mjs",
  "apps/web/vitest.config.ts",
  "apps/api/src",
  "apps/api/tests",
  "apps/api/prisma/seed.ts",
  "apps/api/prisma.config.ts",
  "apps/api/eslint.config.mjs",
  "apps/admin/src",
  "apps/admin/tests",
  "apps/admin/vite.config.ts",
  "apps/admin/eslint.config.mjs",
  "apps/admin/vitest.config.ts",
  "packages/shared/src",
  "packages/shared/tests",
  "packages/shared/eslint.config.mjs",
  "scripts/db",
  "security/scripts",
  "security/tests",
  "security/vitest.config.mjs",
];

const EXCLUDE_DIRS = new Set([
  "node_modules",
  ".next",
  "dist",
  "out",
  ".turbo",
  "generated",
  "sbom",
  "reports",
]);

function copyTargetIntoStaging(relPath, stagingRoot) {
  const src = path.join(ROOT, relPath);
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isFile()) {
    const dest = path.join(stagingRoot, relPath);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    return;
  }
  if (stat.isDirectory()) {
    for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
      if (entry.isDirectory() && EXCLUDE_DIRS.has(entry.name)) continue;
      copyTargetIntoStaging(path.join(relPath, entry.name).replaceAll("\\", "/"), stagingRoot);
    }
  }
}

function runNativeSemgrep() {
  const versionCheck = spawnSync("semgrep", ["--version"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (versionCheck.error || versionCheck.status !== 0) {
    return null;
  }

  const version = versionCheck.stdout.trim();
  console.log(`Running native Semgrep (${version}) with ${RULES_REL}...`);
  const result = spawnSync(
    "semgrep",
    [
      "scan",
      "--config",
      RULES_ABS,
      "--error",
      "--metrics=off",
      "--exclude",
      "apps/api/src/generated",
      ...SCAN_TARGETS,
    ],
    {
      cwd: ROOT,
      stdio: "inherit",
      shell: false,
    },
  );
  return result.status ?? 1;
}

function runDockerSemgrep() {
  const dockerCheck = spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (dockerCheck.error || dockerCheck.status !== 0) {
    return null;
  }

  // Stage only first-party target files + rules into an isolated temp directory
  // so Docker bind-mount scanning never traverses node_modules or build artifacts.
  const stagingRoot = fs.mkdtempSync(path.join(os.tmpdir(), "stychco-semgrep-"));
  try {
    copyTargetIntoStaging(RULES_REL, stagingRoot);
    for (const target of SCAN_TARGETS) {
      copyTargetIntoStaging(target, stagingRoot);
    }

    console.log(
      `Running Semgrep (1.188.0) via pinned Docker image (read-only mount) with ${RULES_REL}...`,
    );

    const result = spawnSync(
      "docker",
      [
        "run",
        "--rm",
        "-v",
        `${stagingRoot}:/src:ro`,
        "-w",
        "/src",
        DOCKER_IMAGE,
        "semgrep",
        "scan",
        "--config",
        RULES_REL,
        "--error",
        "--metrics=off",
        "--no-git-ignore",
        ".",
      ],
      {
        cwd: ROOT,
        stdio: "inherit",
        shell: false,
      },
    );
    return result.status ?? 1;
  } finally {
    fs.rmSync(stagingRoot, { recursive: true, force: true });
  }
}

let exitCode = runNativeSemgrep();
if (exitCode === null) {
  exitCode = runDockerSemgrep();
}

if (exitCode === null) {
  console.error(
    "Static analysis (SAST) BLOCKED: neither native semgrep CLI nor a running Docker daemon with semgrep/semgrep is available.",
  );
  process.exit(2);
}

if (exitCode !== 0) {
  console.error(`Static analysis (Semgrep) FAILED (exit code ${exitCode}).`);
  process.exit(exitCode);
}

console.log("Static analysis (Semgrep) PASSED.");
