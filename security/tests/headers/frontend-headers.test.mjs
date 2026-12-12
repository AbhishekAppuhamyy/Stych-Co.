import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../../..");

describe("Independent frontend security header configuration", () => {
  it("configures Next.js storefront security headers and disables poweredByHeader and source maps", () => {
    const nextConfig = fs.readFileSync(path.join(ROOT, "apps/web/next.config.ts"), "utf8");

    expect(nextConfig).toContain("poweredByHeader: false");
    expect(nextConfig).toContain("productionBrowserSourceMaps: false");
    expect(nextConfig).toContain("Content-Security-Policy");
    expect(nextConfig).toContain("X-Content-Type-Options");
    expect(nextConfig).toContain("Referrer-Policy");
    expect(nextConfig).toContain("X-Frame-Options");
    expect(nextConfig).toContain("Permissions-Policy");
    expect(nextConfig).toContain("Strict-Transport-Security");
  });

  it("configures Vite admin dev/preview security headers and disables production source maps", () => {
    const viteConfig = fs.readFileSync(path.join(ROOT, "apps/admin/vite.config.ts"), "utf8");

    expect(viteConfig).toContain("sourcemap: false");
    expect(viteConfig).toContain("strictPort: true");
    expect(viteConfig).toContain("Content-Security-Policy");
    expect(viteConfig).toContain("X-Content-Type-Options");
    expect(viteConfig).toContain("Referrer-Policy");
    expect(viteConfig).toContain("X-Frame-Options");
    expect(viteConfig).toContain("Permissions-Policy");
    expect(viteConfig).toContain("Cache-Control");
  });
});
