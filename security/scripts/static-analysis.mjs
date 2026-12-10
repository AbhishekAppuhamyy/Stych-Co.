import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
const files = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter((path) => existsSync(path) && /\.[cm]?[jt]sx?$/.test(path));
if (!files.length) throw Error('No first-party sources selected.');
mkdirSync('.security-reports', { recursive: true });
const reportPath = '.security-reports/semgrep.json';
const result = spawnSync(
  'semgrep',
  [
    'scan',
    '--config',
    'security/config/semgrep/foundation.yml',
    '--metrics=off',
    '--disable-version-check',
    '--strict',
    '--error',
    '--no-git-ignore',
    '--no-rewrite-rule-ids',
    '--json',
    '--output',
    reportPath,
    ...files,
  ],
  { stdio: 'inherit', env: { ...process.env, SEMGREP_SEND_METRICS: 'off', PYTHONUTF8: '1' } },
);
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
const report = JSON.parse(readFileSync(reportPath, 'utf8'));
if (report.errors.length || !report.paths.scanned.length)
  throw Error('Incomplete SAST coverage; inspect private report.');
console.log('Semgrep scanned', report.paths.scanned.length, 'first-party files.');
