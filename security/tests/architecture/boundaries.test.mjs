import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { runArchitectureCheck } from "../../scripts/architecture-check.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");

describe("Architecture boundary security", () => {
  it("passes the centralized architecture boundary verification script", () => {
    const result = spawnSync(
      process.execPath,
      [path.join(ROOT, "security/scripts/architecture-check.mjs")],
      { cwd: ROOT, encoding: "utf8" },
    );

    expect(result.status).toBe(0);
    expect(result.stdout).toContain("PASSED");
  });

  it("keeps admin dashboard separate from customer storefront", () => {
    expect(fs.existsSync(path.join(ROOT, "apps/admin/package.json"))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, "apps/web/src/app/admin"))).toBe(false);
  });

  it("uses a single root pnpm-lock.yaml and workspace manifests", () => {
    expect(fs.existsSync(path.join(ROOT, "pnpm-lock.yaml"))).toBe(true);
    expect(fs.existsSync(path.join(ROOT, "package-lock.json"))).toBe(false);
    expect(fs.existsSync(path.join(ROOT, "yarn.lock"))).toBe(false);
  });

  it("detects prohibited cross-app, database, and framework imports in negative fixtures", () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "stychco-arch-neg-"));
    try {
      const write = (rel, content) => {
        const full = path.join(tmpRoot, rel);
        fs.mkdirSync(path.dirname(full), { recursive: true });
        fs.writeFileSync(full, content, "utf8");
      };

      write(
        "apps/web/src/bad.ts",
        'import { x } from "@stychco/api";\nimport { y } from "@stychco/admin";\n',
      );
      write("apps/admin/src/bad.ts", 'import { PrismaClient } from "@prisma/client";\n');
      write(
        "packages/shared/src/bad.ts",
        'import React from "react";\nexport const secret = process.env.SECRET;\n',
      );
      write("apps/api/src/bad.ts", 'import Page from "@stychco/web";\n');

      const findings = runArchitectureCheck(tmpRoot);
      const rules = new Set(findings.map((f) => f.rule));

      expect(rules.has("FRONTEND_BOUNDARY_IMPORT")).toBe(true);
      expect(rules.has("SHARED_FRAMEWORK_OR_APP_IMPORT")).toBe(true);
      expect(rules.has("SHARED_PROCESS_ENV")).toBe(true);
      expect(rules.has("BACKEND_FRONTEND_IMPORT")).toBe(true);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
