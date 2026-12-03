import esbuild from 'esbuild';
import { rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outfile = path.join(root, 'api-build', 'index.mjs');

rmSync(path.dirname(outfile), { recursive: true, force: true });

await esbuild.build({
  entryPoints: [path.join(root, 'api', 'index.ts')],
  outfile,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  logLevel: 'info',
});

console.log(`API bundle written to ${path.relative(root, outfile)}`);