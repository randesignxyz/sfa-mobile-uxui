import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const admin = resolve(root, 'work/sfa-backend-uxui');
if (!existsSync(resolve(admin, 'node_modules/.bin/vite'))) {
  console.error('Run npm run setup:admin first.');
  process.exit(1);
}
const children = [];
let stopping = false;
const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  for (const child of children) if (!child.killed) child.kill('SIGTERM');
  process.exitCode = code;
};
for (const [command, args, cwd] of [
  [process.execPath, ['scripts/local-prototype/server.mjs'], root],
  [
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'dev',
      '--hostname',
      '127.0.0.1',
      '--port',
      '3000',
    ],
    root,
  ],
  [
    process.execPath,
    [
      'node_modules/vite/bin/vite.js',
      '--host',
      '127.0.0.1',
      '--port',
      '8771',
      '--strictPort',
    ],
    admin,
  ],
]) {
  const child = spawn(command, args, { cwd, stdio: 'inherit' });
  children.push(child);
  child.on('error', (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code || 1);
  });
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
console.log('Mobile: http://127.0.0.1:3000 — switch to Customer shop');
console.log(
  'Admin: http://127.0.0.1:8771 — Master Data > Customers > App Registrations',
);
