import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const COMPOSE_FILE = path.join(ROOT, "docker-compose.yml");
const TRIVY_IMAGE =
  "aquasec/trivy:0.77.0@sha256:6c905f47039ccead7e05e9c452b9a880e02d5a410d7eb6b70fa71fd9f7f54a36";
const TRIVY_CACHE_VOLUME = "stychco_trivy_cache";

if (!fs.existsSync(COMPOSE_FILE)) {
  console.error("Container security check FAILED: docker-compose.yml not found.");
  process.exit(1);
}

const composeContent = fs.readFileSync(COMPOSE_FILE, "utf8");

// 1. Static Docker Compose container security configuration checks
const configIssues = [];
const imageMatch = composeContent.match(/^\s*image:\s*([^\s#]+)/m);
const targetImage = imageMatch ? imageMatch[1].trim() : null;

if (!targetImage) {
  configIssues.push("No container image declared in docker-compose.yml.");
} else {
  if (/:latest(?:@|$)/.test(targetImage)) {
    configIssues.push(`Unversioned ':latest' tag is forbidden: ${targetImage}`);
  }
}

if (/privileged:\s*true/i.test(composeContent)) {
  configIssues.push("Privileged containers are forbidden.");
}
if (/\/var\/run\/docker\.sock/.test(composeContent)) {
  configIssues.push("Mounting the Docker socket is forbidden.");
}
if (!/no-new-privileges:true/.test(composeContent)) {
  configIssues.push("Container must enable security_opt: no-new-privileges:true.");
}
if (!/cap_drop:\s*\r?\n\s*-\s*ALL/.test(composeContent)) {
  configIssues.push("Container must drop all default Linux capabilities (cap_drop: [ALL]).");
}

const portLines = [...composeContent.matchAll(/^\s*-\s*["']?([^"'\r\n]+:\d+)["']?\s*$/gm)].map(
  (m) => m[1],
);
for (const portSpec of portLines) {
  if (!portSpec.startsWith("127.0.0.1:")) {
    configIssues.push(`Published port must bind to 127.0.0.1 only: ${portSpec}`);
  }
}

if (configIssues.length > 0) {
  console.error("Docker Compose container configuration check FAILED:");
  for (const issue of configIssues) {
    console.error(`  - ${issue}`);
  }
  process.exit(1);
}

console.log(`Docker Compose hardening check PASSED (target image: ${targetImage}).`);

// 2. Run Trivy vulnerability scan against the configured PostgreSQL image
function runTrivy(args) {
  const nativeCheck = spawnSync("trivy", ["--version"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (!nativeCheck.error && nativeCheck.status === 0) {
    return spawnSync("trivy", args, {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
      shell: false,
    });
  }

  const dockerCheck = spawnSync("docker", ["info", "--format", "{{.ServerVersion}}"], {
    cwd: ROOT,
    encoding: "utf8",
    shell: false,
  });

  if (dockerCheck.error || dockerCheck.status !== 0) {
    return { status: 2, error: new Error("BLOCKED"), stdout: "", stderr: "" };
  }

  return spawnSync(
    "docker",
    [
      "run",
      "--rm",
      "-v",
      `${TRIVY_CACHE_VOLUME}:/root/.cache/`,
      "-v",
      `${ROOT}:/src:ro`,
      TRIVY_IMAGE,
      ...args,
    ],
    {
      cwd: ROOT,
      encoding: "utf8",
      maxBuffer: 50 * 1024 * 1024,
      shell: false,
    },
  );
}

const verRes = runTrivy(["--version"]);
if (verRes.error && verRes.error.message === "BLOCKED") {
  console.error(
    "Container vulnerability scanning BLOCKED: neither trivy CLI nor Docker is available.",
  );
  process.exit(2);
}
const trivyVer = (verRes.stdout || "").split(/\r?\n/)[0]?.trim() || "installed";
console.log(`Running Trivy (${trivyVer}) image vulnerability scan on ${targetImage}...`);

const scanRes = runTrivy([
  "image",
  "--quiet",
  "--format",
  "json",
  "--scanners",
  "vuln",
  targetImage,
]);

if (scanRes.status !== 0 || !scanRes.stdout) {
  console.error(`Trivy image scan FAILED (exit ${scanRes.status}).`);
  if (scanRes.stderr) console.error(scanRes.stderr.slice(0, 1000));
  process.exit(scanRes.status ?? 1);
}

const report = JSON.parse(scanRes.stdout);
const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNKNOWN: 0 };
const blockingFindings = [];

for (const result of report.Results ?? []) {
  for (const vuln of result.Vulnerabilities ?? []) {
    const sev = String(vuln.Severity ?? "UNKNOWN").toUpperCase();
    if (sev in counts) {
      counts[sev] += 1;
    } else {
      counts.UNKNOWN += 1;
    }
    if (sev === "CRITICAL" || sev === "HIGH") {
      blockingFindings.push({
        severity: sev,
        id: vuln.VulnerabilityID,
        pkg: vuln.PkgName,
        installed: vuln.InstalledVersion,
        fixed: vuln.FixedVersion || "no upstream fix",
        target: result.Target,
      });
    }
  }
}

console.log(
  `Trivy image scan summary (${targetImage}): CRITICAL=${counts.CRITICAL}, HIGH=${counts.HIGH}, MEDIUM=${counts.MEDIUM}, LOW=${counts.LOW}, UNKNOWN=${counts.UNKNOWN}`,
);

if (blockingFindings.length > 0) {
  console.error("Blocking container vulnerabilities detected (CRITICAL/HIGH):");
  for (const f of blockingFindings) {
    console.error(
      `  [${f.severity}] ${f.id} | ${f.pkg}@${f.installed} (fixed: ${f.fixed}) in ${f.target}`,
    );
  }
  process.exit(1);
}

// 3. Run Trivy IaC misconfiguration scan on docker-compose.yml
console.log("Running Trivy IaC misconfiguration scan on docker-compose.yml...");
const cfgRes = runTrivy([
  "config",
  "--quiet",
  "--format",
  "json",
  "--severity",
  "HIGH,CRITICAL",
  "/src/docker-compose.yml",
]);

if (cfgRes.status !== 0 || !cfgRes.stdout) {
  console.error(`Trivy config scan FAILED (exit ${cfgRes.status}).`);
  if (cfgRes.stderr) console.error(cfgRes.stderr.slice(0, 1000));
  process.exit(cfgRes.status ?? 1);
}

const cfgReport = JSON.parse(cfgRes.stdout);
const misconfigs = [];
for (const r of cfgReport.Results ?? []) {
  for (const m of r.Misconfigurations ?? []) {
    if (m.Status === "FAIL") {
      misconfigs.push(`${m.Severity} ${m.ID}: ${m.Title}`);
    }
  }
}

if (misconfigs.length > 0) {
  console.error("Trivy docker-compose.yml misconfiguration check FAILED:");
  for (const m of misconfigs) console.error(`  - ${m}`);
  process.exit(1);
}

console.log(
  "Container security scanning PASSED (0 Critical/High image vulnerabilities, 0 High/Critical compose misconfigurations).",
);
