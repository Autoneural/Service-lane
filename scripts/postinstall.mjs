import { spawnSync } from 'node:child_process';

// Hostinger's Git pipeline runs `npm install` and then starts the entry file
// without a build step, so the storefront and the server bundle are produced
// here. Vercel already runs `npm run build` on its own.
if (process.env.VERCEL) process.exit(0);

const build = spawnSync('npm', ['run', 'build'], { stdio: 'inherit', shell: process.platform === 'win32' });
process.exit(build.status ?? 1);
