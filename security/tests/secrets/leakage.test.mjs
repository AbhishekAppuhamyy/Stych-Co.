import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");

describe("Secret leakage prevention", () => {
  it("keeps Gitleaks config narrowly scoped without excluding first-party source code or static bundles", () => {
    const config = fs.readFileSync(path.join(ROOT, "security/config/gitleaks.toml"), "utf8");

    expect(config).toContain("useDefault = true");
    expect(config).not.toContain("apps/web/src");
    expect(config).not.toContain("apps/api/src");
    expect(config).not.toContain("apps/admin/src");
    expect(config).not.toContain(".next/static");
    expect(config).not.toContain("packages/");
  });

  it("ensures apps/web and apps/admin public directories contain no sensitive files", () => {
    for (const dir of ["apps/web/public", "apps/admin/public"]) {
      const full = path.join(ROOT, dir);
      if (!fs.existsSync(full)) continue;
      for (const entry of fs.readdirSync(full)) {
        expect(entry).not.toMatch(/\.(env|key|pem|sql|blend|map)$/i);
      }
    }
  });

  it("detects an intentionally introduced synthetic credential with Gitleaks", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "stychco-gitleaks-synth-"));
    try {
      const synthFile = path.join(tmpDir, "synthetic.env");
      const syntheticAwsKey = ["AKIA", "Z9Q7M4X2L8K5R3T6W1VP"].join("");
      fs.writeFileSync(synthFile, `SYNTHETIC_TEST_KEY=${syntheticAwsKey}\n`, "utf8");

      const result = spawnSync(
        "gitleaks",
        [
          "dir",
          tmpDir,
          "--config",
          path.join(ROOT, "security/config/gitleaks.toml"),
          "--redact",
          "--no-banner",
        ],
        { cwd: ROOT, encoding: "utf8", shell: false },
      );

      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
