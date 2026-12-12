import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const OUT_REL = "sbom/cyclonedx-sbom.json";
const OUT_FILE = path.join(ROOT, OUT_REL);

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
const isWin = process.platform === "win32";

console.log("Generating CycloneDX 1.6 SBOM from pnpm workspace dependency graph...");

const listResult = spawnSync(pnpmCmd, ["list", "-r", "--json", "--depth", "Infinity"], {
  cwd: ROOT,
  encoding: "utf8",
  maxBuffer: 50 * 1024 * 1024,
  shell: isWin,
});

if (listResult.status !== 0 || !listResult.stdout) {
  console.error(`Failed to query pnpm workspace dependency graph (exit ${listResult.status}).`);
  if (listResult.stderr) console.error(listResult.stderr);
  process.exit(listResult.status ?? 1);
}

const projects = JSON.parse(listResult.stdout);
const componentsMap = new Map();

function toPurl(name, version) {
  const encoded = name.startsWith("@")
    ? `%40${encodeURIComponent(name.slice(1)).replaceAll("%2F", "/")}`
    : encodeURIComponent(name);
  return `pkg:npm/${encoded}@${encodeURIComponent(version)}`;
}

function collectDeps(depsObj, scope) {
  if (!depsObj || typeof depsObj !== "object") return;
  for (const [name, info] of Object.entries(depsObj)) {
    if (!info || typeof info !== "object") continue;
    const version = String(info.version ?? "");
    if (!version || version.startsWith("link:")) continue;
    const key = `${name}@${version}`;
    if (!componentsMap.has(key)) {
      componentsMap.set(key, {
        type: "library",
        "bom-ref": toPurl(name, version),
        name,
        version,
        purl: toPurl(name, version),
        scope,
      });
    }
    if (info.dependencies) {
      collectDeps(info.dependencies, scope);
    }
  }
}

for (const project of projects) {
  collectDeps(project.dependencies, "required");
  collectDeps(project.devDependencies, "optional");
  collectDeps(project.optionalDependencies, "optional");
}

const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const components = [...componentsMap.values()].sort((a, b) =>
  `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`),
);

const sbom = {
  $schema: "http://cyclonedx.org/schema/bom-1.6.schema.json",
  bomFormat: "CycloneDX",
  specVersion: "1.6",
  serialNumber: `urn:uuid:${crypto.randomUUID()}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    tools: {
      components: [
        {
          type: "application",
          name: "stychco-pnpm-cyclonedx-sbom",
          version: "0.1.0",
        },
      ],
    },
    component: {
      type: "application",
      name: rootPkg.name,
      version: rootPkg.version,
    },
  },
  components,
};

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, `${JSON.stringify(sbom, null, 2)}\n`, "utf8");

console.log(
  `CycloneDX SBOM generation PASSED (${sbom.bomFormat} ${sbom.specVersion}, ${components.length} unique packages -> ${OUT_REL}).`,
);
