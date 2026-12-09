import { spawnSync } from 'node:child_process';
const cli = process.env.npm_execpath;
if (!cli) throw Error('Run through pnpm security:check.');
for (const step of ['sbom', 'deps', 'secrets', 'sast', 'config', 'test']) {
  const result = spawnSync(process.execPath, [cli, 'run', 'security:' + step], {
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    console.error('Gate incomplete or failed:', step);
    process.exitCode = 1;
  }
}
