import esbuild from 'esbuild';
import { rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const outfile = path.join(root, 'api', 'index.mjs');

rmSync(outfile, { force: true });

await esbuild.build({
  entryPoints: [path.join(root, 'api-entry', 'index.ts')],
  outfile,
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'esm',
  packages: 'external',
  logLevel: 'info',
});

console.log(`API bundle written to ${path.relative(root, outfile)}`);