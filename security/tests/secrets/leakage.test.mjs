import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");
const DIR_CONFIG = path.join(ROOT, "security/config/gitleaks.toml");
const GIT_CONFIG = path.join(ROOT, "security/config/gitleaks-git.toml");

// Constructed at runtime from parts so no literal credential string exists in source
const SYNTHETIC_CREDENTIAL = ["AKIA", "Z7Q7M4X2L3K5R3T6"].join("");

describe("Secret leakage prevention & Gitleaks regression suite", () => {
  it("keeps Gitleaks working-tree and Git-history configs strictly scoped", () => {
    const dirConfig = fs.readFileSync(DIR_CONFIG, "utf8");
    const gitConfig = fs.readFileSync(GIT_CONFIG, "utf8");

    expect(dirConfig).toContain("useDefault = true");
    expect(dirConfig).not.toContain("apps/web/src");
    expect(dirConfig).not.toContain("apps/api/src");
    expect(dirConfig).not.toContain("apps/admin/src");
    expect(dirConfig).not.toContain(".next/static");
    expect(dirConfig).not.toContain("packages/");

    // Git-history config must NEVER exclude .env, backups/, or .next/
    expect(gitConfig).toContain("useDefault = true");
    expect(gitConfig).not.toContain(".env");
    expect(gitConfig).not.toContain("backups");
    expect(gitConfig).not.toContain(".next");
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

  it("detects synthetic credentials in .env.example, source code, config, and client bundle fixtures", () => {
    const fixtures = [
      { rel: ".env.example", content: `PUBLIC_LIVE_KEY=${SYNTHETIC_CREDENTIAL}\n` },
      { rel: "src/app.ts", content: `export const leaked = "${SYNTHETIC_CREDENTIAL}";\n` },
      { rel: "config.json", content: `{"key":"${SYNTHETIC_CREDENTIAL}"}\n` },
      { rel: "client.bundle.js", content: `window.__k="${SYNTHETIC_CREDENTIAL}";\n` },
    ];

    for (const fixture of fixtures) {
      const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "stychco-gl-dir-"));
      try {
        const target = path.join(tmpDir, fixture.rel);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, fixture.content, "utf8");

        const result = spawnSync(
          "gitleaks",
          ["dir", tmpDir, "--config", DIR_CONFIG, "--redact", "--no-banner"],
          { cwd: ROOT, encoding: "utf8", shell: false },
        );

        expect(result.error).toBeUndefined();
        expect(result.status, `Gitleaks failed to detect synthetic secret in ${fixture.rel}`).toBe(
          1,
        );
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  it("detects accidentally committed .env and backup files in disposable Git history using gitleaks-git.toml", () => {
    const committedFixtures = [
      { rel: ".env", content: `SYNTHETIC_SECRET=${SYNTHETIC_CREDENTIAL}\n` },
      { rel: "apps/api/.env", content: `SYNTHETIC_SECRET=${SYNTHETIC_CREDENTIAL}\n` },
      { rel: "backups/leaked.sql", content: `-- key=${SYNTHETIC_CREDENTIAL}\n` },
    ];

    for (const fixture of committedFixtures) {
      const tmpRepo = fs.mkdtempSync(path.join(os.tmpdir(), "stychco-gl-git-"));
      try {
        spawnSync("git", ["init", "-q"], { cwd: tmpRepo, shell: false });
        spawnSync("git", ["config", "user.email", "test@stychco.local"], {
          cwd: tmpRepo,
          shell: false,
        });
        spawnSync("git", ["config", "user.name", "Stychco Test"], { cwd: tmpRepo, shell: false });

        const target = path.join(tmpRepo, fixture.rel);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, fixture.content, "utf8");

        spawnSync("git", ["add", "-f", fixture.rel], { cwd: tmpRepo, shell: false });
        spawnSync("git", ["commit", "-q", "-m", "synthetic test fixture"], {
          cwd: tmpRepo,
          shell: false,
        });

        const result = spawnSync(
          "gitleaks",
          ["git", tmpRepo, "--config", GIT_CONFIG, "--redact", "--no-banner"],
          { cwd: ROOT, encoding: "utf8", shell: false },
        );

        expect(result.error).toBeUndefined();
        expect(result.status, `Gitleaks failed to detect synthetic secret in ${fixture.rel}`).toBe(
          1,
        );
      } finally {
        fs.rmSync(tmpRepo, { recursive: true, force: true });
      }
    }
  });
});
