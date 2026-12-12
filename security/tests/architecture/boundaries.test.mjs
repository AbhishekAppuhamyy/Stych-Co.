import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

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
});
