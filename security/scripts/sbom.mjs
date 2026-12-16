import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const LOCKFILE_PATH = path.join(ROOT, "pnpm-lock.yaml");
const OUT_REL = "sbom/cyclonedx-sbom.json";
const OUT_FILE = path.join(ROOT, OUT_REL);

function toPurl(name, version) {
  const encoded = name.startsWith("@")
    ? `%40${encodeURIComponent(name.slice(1)).replaceAll("%2F", "/")}`
    : encodeURIComponent(name);
  return `pkg:npm/${encoded}@${encodeURIComponent(version)}`;
}

function parsePackageKey(rawKey) {
  const cleaned = rawKey.trim().replace(/^['"]|['"]$/g, "");
  const withoutPeers = cleaned.split("(")[0] ?? cleaned;
  const lastAt = withoutPeers.lastIndexOf("@");
  if (lastAt <= 0) return null;
  const name = withoutPeers.slice(0, lastAt);
  const version = withoutPeers.slice(lastAt + 1);
  if (!name || !version) return null;
  return { name, version };
}

function parsePnpmLockfile(lockContent) {
  const lines = lockContent.split(/\r?\n/);

  let section = "";
  let currentImporter = null;
  let currentImporterGroup = null;
  let currentSnapshot = null;
  let currentSnapshotGroup = null;
  let currentPackage = null;

  const importers = new Map();
  const packages = new Map();
  const snapshots = new Map();

  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith("#")) continue;

    if (/^[a-zA-Z0-9_-]+:\s*$/.test(line)) {
      section = line.trim().slice(0, -1);
      currentImporter = null;
      currentImporterGroup = null;
      currentSnapshot = null;
      currentSnapshotGroup = null;
      currentPackage = null;
      continue;
    }

    if (section === "importers") {
      const impMatch = line.match(/^  ([^:\s][^:]*):\s*$/);
      if (impMatch) {
        currentImporter = impMatch[1].trim().replace(/^['"]|['"]$/g, "");
        currentImporterGroup = null;
        if (!importers.has(currentImporter)) {
          importers.set(currentImporter, {
            dependencies: [],
            devDependencies: [],
            optionalDependencies: [],
          });
        }
        continue;
      }

      const grpMatch = line.match(/^    (dependencies|devDependencies|optionalDependencies):\s*$/);
      if (grpMatch && currentImporter) {
        currentImporterGroup = grpMatch[1];
        continue;
      }

      const depNameMatch = line.match(/^      ([^:\s][^:]*):\s*$/);
      if (depNameMatch && currentImporter && currentImporterGroup) {
        const depName = depNameMatch[1].trim().replace(/^['"]|['"]$/g, "");
        importers.get(currentImporter)[currentImporterGroup].push({ name: depName, version: null });
        continue;
      }

      const verMatch = line.match(/^        version:\s*(.+)$/);
      if (verMatch && currentImporter && currentImporterGroup) {
        const list = importers.get(currentImporter)[currentImporterGroup];
        const last = list[list.length - 1];
        if (last) {
          last.version = verMatch[1].trim().replace(/^['"]|['"]$/g, "");
        }
        continue;
      }
    }

    if (section === "packages") {
      const pkgMatch = line.match(/^  ([^:\s].+):\s*$/);
      if (pkgMatch) {
        const parsed = parsePackageKey(pkgMatch[1]);
        if (parsed) {
          const key = `${parsed.name}@${parsed.version}`;
          currentPackage = key;
          if (!packages.has(key)) {
            packages.set(key, {
              name: parsed.name,
              version: parsed.version,
              integrity: null,
              optional: false,
            });
          }
        }
        continue;
      }

      if (currentPackage && packages.has(currentPackage)) {
        const intMatch = line.match(/integrity:\s*([^\s,}]+)/);
        if (intMatch) {
          packages.get(currentPackage).integrity = intMatch[1].trim().replace(/^['"]|['"]$/g, "");
        }
      }
    }

    if (section === "snapshots") {
      const snapMatch = line.match(/^  ([^:\s].+):\s*(?:\{\})?$/);
      if (snapMatch) {
        const parsed = parsePackageKey(snapMatch[1]);
        if (parsed) {
          currentSnapshot = `${parsed.name}@${parsed.version}`;
          currentSnapshotGroup = null;
          if (!snapshots.has(currentSnapshot)) {
            snapshots.set(currentSnapshot, new Set());
          }
        }
        continue;
      }

      const sGrpMatch = line.match(/^    (dependencies|optionalDependencies):\s*$/);
      if (sGrpMatch && currentSnapshot) {
        currentSnapshotGroup = sGrpMatch[1];
        continue;
      }

      const sDepMatch = line.match(/^      ([^:\s][^:]*):\s*(.+)$/);
      if (sDepMatch && currentSnapshot && currentSnapshotGroup) {
        const depName = sDepMatch[1].trim().replace(/^['"]|['"]$/g, "");
        const depVerRaw = sDepMatch[2].trim().replace(/^['"]|['"]$/g, "");
        const depVer = depVerRaw.split("(")[0] ?? depVerRaw;
        if (depName && depVer && !depVer.startsWith("link:")) {
          snapshots.get(currentSnapshot).add(`${depName}@${depVer}`);
        }
      }
    }
  }

  return { importers, packages, snapshots };
}

function validateCycloneDx16(sbom) {
  const errors = [];
  if (sbom.bomFormat !== "CycloneDX") errors.push("bomFormat must be 'CycloneDX'");
  if (sbom.specVersion !== "1.6") errors.push("specVersion must be '1.6'");
  if (!/^urn:uuid:[0-9a-f-]{36}$/i.test(sbom.serialNumber))
    errors.push("invalid serialNumber UUID");
  if (!Number.isInteger(sbom.version) || sbom.version < 1) errors.push("version must be >= 1");
  if (!sbom.metadata?.timestamp || !sbom.metadata?.component?.name) {
    errors.push("metadata.timestamp and metadata.component.name are required");
  }

  const refs = new Set([sbom.metadata.component["bom-ref"]]);
  for (const c of sbom.components) {
    if (!c["bom-ref"] || !c.name || !c.version || !c.type) {
      errors.push(`incomplete component: ${JSON.stringify(c)}`);
      continue;
    }
    if (refs.has(c["bom-ref"])) {
      errors.push(`duplicate bom-ref: ${c["bom-ref"]}`);
    }
    refs.add(c["bom-ref"]);
    if (c.type === "library" && c.purl && !c.purl.startsWith("pkg:npm/")) {
      errors.push(`invalid npm purl: ${c.purl}`);
    }
  }

  for (const dep of sbom.dependencies) {
    if (!refs.has(dep.ref)) {
      errors.push(`dependency ref not found in components: ${dep.ref}`);
    }
    for (const target of dep.dependsOn ?? []) {
      if (!refs.has(target)) {
        errors.push(`dependsOn ref not found in components: ${target}`);
      }
    }
  }

  return errors;
}

if (!fs.existsSync(LOCKFILE_PATH)) {
  console.error("SBOM generation FAILED: pnpm-lock.yaml not found.");
  process.exit(1);
}

const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const lockContent = fs.readFileSync(LOCKFILE_PATH, "utf8");
const { importers, packages, snapshots } = parsePnpmLockfile(lockContent);

// Collect workspace packages
const workspaceMeta = new Map();
const rootRef = `pkg:npm/${encodeURIComponent(rootPkg.name)}@${encodeURIComponent(rootPkg.version)}`;

for (const importerPath of importers.keys()) {
  if (importerPath === ".") {
    workspaceMeta.set(".", { ref: rootRef, name: rootPkg.name, version: rootPkg.version });
    continue;
  }
  const pkgJsonPath = path.join(ROOT, importerPath, "package.json");
  if (fs.existsSync(pkgJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8"));
    workspaceMeta.set(importerPath, {
      ref: toPurl(pkg.name, pkg.version),
      name: pkg.name,
      version: pkg.version,
      type: importerPath.startsWith("apps/") ? "application" : "library",
    });
  }
}

// Compute production-reachable packages (scope: required) vs dev/optional-only (scope: optional)
const requiredKeys = new Set();
const queue = [];

for (const [importerPath, groups] of importers.entries()) {
  for (const dep of groups.dependencies) {
    if (!dep.version || dep.version.startsWith("link:")) continue;
    const key = `${dep.name}@${dep.version.split("(")[0]}`;
    if (packages.has(key) && !requiredKeys.has(key)) {
      requiredKeys.add(key);
      queue.push(key);
    }
  }
  void importerPath;
}

while (queue.length > 0) {
  const current = queue.shift();
  const children = snapshots.get(current);
  if (!children) continue;
  for (const childKey of children) {
    if (packages.has(childKey) && !requiredKeys.has(childKey)) {
      requiredKeys.add(childKey);
      queue.push(childKey);
    }
  }
}

const components = [];

// Add internal workspace packages
for (const [importerPath, meta] of workspaceMeta.entries()) {
  if (importerPath === ".") continue;
  components.push({
    type: meta.type,
    "bom-ref": meta.ref,
    name: meta.name,
    version: meta.version,
    purl: meta.ref,
    scope: "required",
  });
}

// Add all external lockfile packages
const externalRefs = new Map();
for (const [key, pkg] of packages.entries()) {
  const ref = toPurl(pkg.name, pkg.version);
  externalRefs.set(key, ref);
  const comp = {
    type: "library",
    "bom-ref": ref,
    name: pkg.name,
    version: pkg.version,
    purl: ref,
    scope: requiredKeys.has(key) ? "required" : "optional",
  };
  if (pkg.integrity && pkg.integrity.startsWith("sha512-")) {
    const hex = Buffer.from(pkg.integrity.slice("sha512-".length), "base64").toString("hex");
    comp.hashes = [{ alg: "SHA-512", content: hex }];
  }
  components.push(comp);
}

components.sort((a, b) => a["bom-ref"].localeCompare(b["bom-ref"]));

// Build dependency graph
const dependencies = [];
const rootDependsOn = new Set();

for (const [importerPath, groups] of importers.entries()) {
  const meta = workspaceMeta.get(importerPath);
  if (!meta) continue;
  const dependsOn = new Set();

  if (importerPath !== ".") {
    rootDependsOn.add(meta.ref);
  }

  for (const groupName of ["dependencies", "devDependencies", "optionalDependencies"]) {
    for (const dep of groups[groupName]) {
      if (!dep.version) continue;
      if (dep.version.startsWith("link:")) {
        const targetRel = path
          .normalize(path.join(importerPath === "." ? "" : importerPath, dep.version.slice(5)))
          .replaceAll("\\", "/");
        const targetMeta = workspaceMeta.get(targetRel);
        if (targetMeta) dependsOn.add(targetMeta.ref);
        continue;
      }
      const key = `${dep.name}@${dep.version.split("(")[0]}`;
      const extRef = externalRefs.get(key);
      if (extRef) dependsOn.add(extRef);
    }
  }

  if (importerPath === ".") {
    for (const r of dependsOn) rootDependsOn.add(r);
  } else {
    dependencies.push({ ref: meta.ref, dependsOn: [...dependsOn].sort() });
  }
}

dependencies.push({ ref: rootRef, dependsOn: [...rootDependsOn].sort() });

for (const [key, ref] of externalRefs.entries()) {
  const children = snapshots.get(key) ?? new Set();
  const childRefs = [...children]
    .map((c) => externalRefs.get(c))
    .filter(Boolean)
    .sort();
  dependencies.push({ ref, dependsOn: childRefs });
}

dependencies.sort((a, b) => a.ref.localeCompare(b.ref));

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
          version: "0.2.0",
        },
      ],
    },
    component: {
      type: "application",
      "bom-ref": rootRef,
      name: rootPkg.name,
      version: rootPkg.version,
      purl: rootRef,
    },
  },
  components,
  dependencies,
};

const validationErrors = validateCycloneDx16(sbom);
if (validationErrors.length > 0) {
  console.error("CycloneDX 1.6 SBOM validation FAILED:");
  for (const err of validationErrors.slice(0, 20)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, `${JSON.stringify(sbom, null, 2)}\n`, "utf8");

console.log(
  `CycloneDX SBOM generation PASSED (${sbom.bomFormat} ${sbom.specVersion}, ${packages.size} external lockfile packages + ${workspaceMeta.size - 1} workspace packages = ${components.length} components, ${dependencies.length} dependency graph entries -> ${OUT_REL}).`,
);
