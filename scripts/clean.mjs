import { rm, realpath, lstat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(join(dirname(fileURLToPath(import.meta.url)), '..'));
const targets = new Map([
  [root, ['.turbo']],
  [join(root, 'apps', 'storefront'), ['.next', '.turbo', 'tsconfig.tsbuildinfo']],
  [join(root, 'apps', 'admin'), ['dist', '.turbo']],
  [join(root, 'apps', 'api'), ['dist', '.turbo']],
]);
const cwd = await realpath(process.cwd());
const artifacts = targets.get(cwd);
if (!artifacts) throw new Error('Run clean from the root or an application workspace.');
for (const artifact of artifacts) {
  const target = join(cwd, artifact);
  const stat = await lstat(target).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (!stat) continue;
  if (stat.isSymbolicLink() || (await realpath(target)) !== target)
    throw new Error('Unexpected linked artifact.');
  await rm(target, { recursive: true, force: true });
}
