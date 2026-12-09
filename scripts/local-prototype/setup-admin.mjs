import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const admin = resolve(root, 'work/sfa-backend-uxui');
const run = (cmd, args, cwd = root) => {
  const result = spawnSync(cmd, args, { cwd, stdio: 'inherit' });
  if (result.error || result.status !== 0)
    throw new Error(`${cmd} failed: ${result.error?.message ?? result.status}`);
};
if (!existsSync(admin)) {
  mkdirSync(resolve(root, 'work'), { recursive: true });
  run('git', [
    'clone',
    'https://github.com/randesignxyz/sfa-backend-uxui.git',
    admin,
  ]);
  run('git', ['checkout', 'a5a5bdd9a99c414b65a24c6d0e66050a5964e1e6'], admin);
}
const patch = resolve(root, 'integrations/admin/workspace.patch');
const check = spawnSync('git', ['apply', '--check', patch], {
  cwd: admin,
  stdio: 'ignore',
});
if (check.status === 0) run('git', ['apply', patch], admin);
else if (
  spawnSync('git', ['apply', '--reverse', '--check', patch], {
    cwd: admin,
    stdio: 'ignore',
  }).status !== 0
) {
  throw new Error(
    'The local admin checkout has incompatible changes. Resolve them before applying the integration patch.',
  );
}
for (const file of [
  'CustomerRegistrations.jsx',
  'CustomerRegistrations.css',
  'RegistrationDetail.jsx',
  'ProfileUpdates.jsx',
  'components/RequestLocationMap.jsx',
]) {
  mkdirSync(resolve(admin, 'src', file, '..'), { recursive: true });
  copyFileSync(
    resolve(root, 'integrations/admin', file),
    resolve(admin, 'src', file),
  );
}
run('npm', ['ci', '--no-audit', '--no-fund'], admin);
run(process.execPath, ['scripts/demo/sync-admin-customers.mjs']);
console.log(
  'Admin integration prepared locally. Run npm run dev:prototype. No GitHub changes were pushed.',
);
