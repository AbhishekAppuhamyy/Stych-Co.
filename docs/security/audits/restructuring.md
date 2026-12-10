# Architecture restructuring security regression

On 10 December 2026 the migrated local foundation passed the complete security command with exit 0. The [Part 01 audit](part-01-security-audit.md) remains the baseline.

| Control                             | Evidence                                                                                                                                                                                                                                       |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dependency advisories and inventory | pnpm audit returned no known vulnerabilities. OSV scanned 411 locked packages with no issues. CycloneDX generation succeeded.                                                                                                                  |
| Secret detection                    | Gitleaks reported no outstanding matches in 40 scanned commits or the working directory. The generated-key exception now targets the private frontend build manifests.                                                                         |
| Public and browser boundaries       | Configuration checks passed on both public directories, production bundles, source maps, shared imports, synthetic forbidden imports and ignored private paths. Private Next build values were compared locally with client-deliverable files. |
| Static analysis                     | Semgrep applied six rules to 26 first-party files, including 17 TypeScript and nine JavaScript files. Zero findings. Removed paths in the unstaged Git index are filtered before scanning.                                                     |
| HTTP and startup regression         | Five tests passed covering CORS, public response fields, headers, malformed and oversized requests, sanitized errors, production settings and bind failure. Independent frontend production responses retained frame restrictions.             |

No new confirmed vulnerabilities or unresolved critical or high findings were identified in this migration. The local production checks use loopback servers. Actual hosting, proxy topology, log access and cache protection require their own verification. See the [risk register](../risk-register.md).
