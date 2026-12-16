import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");

describe("Repository configuration security", () => {
  it("ignores real environment files, keys, and raw security reports while retaining .env.example", () => {
    const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");

    expect(gitignore).toContain(".env");
    expect(gitignore).toContain(".env.local");
    expect(gitignore).toContain("!.env.example");
    expect(gitignore).toContain("*.key");
    expect(gitignore).toContain("*.pem");
    expect(gitignore).toContain("security/reports/");
    expect(gitignore).toContain("sbom/");
    expect(gitignore).not.toMatch(/^pnpm-lock\.yaml$/m);
  });

  it("does not cache test runs or development tasks in turbo.json", () => {
    const turbo = JSON.parse(fs.readFileSync(path.join(ROOT, "turbo.json"), "utf8"));

    expect(turbo.tasks.dev.cache).toBe(false);
    expect(turbo.tasks.dev.persistent).toBe(true);
    expect(turbo.tasks.test.cache).toBe(false);
  });

  it("keeps .env.example files free of real or database/payment credentials in Part 01", () => {
    const envFiles = ["apps/web/.env.example", "apps/admin/.env.example", "apps/api/.env.example"];

    for (const rel of envFiles) {
      const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
      expect(content).not.toMatch(/DATABASE_URL|JWT_SECRET|PAYHERE|CLOUDINARY|RESEND/i);
    }
  });

  it("restricts pnpm install-script execution via explicit allowBuilds allowlist", () => {
    const workspaceYaml = fs.readFileSync(path.join(ROOT, "pnpm-workspace.yaml"), "utf8");

    expect(workspaceYaml).toContain("allowBuilds:");
    expect(workspaceYaml).toContain("esbuild: true");
  });
});
