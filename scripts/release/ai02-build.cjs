// Local build evidence only. Never upload this output to Vercel.
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const sha = '8b46e706c22f83d6666656712ca6eca072bd029e';
const dir = path.join(root, '.scratch', 'ai02-release', `build-${Date.now()}`);
fs.mkdirSync(dir, { recursive: true });
const env = {};
for (const key of ['PATH', 'Path', 'SystemRoot', 'SYSTEMROOT', 'WINDIR', 'TEMP', 'TMP', 'COMSPEC', 'PATHEXT', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA']) {
  if (process.env[key]) env[key] = process.env[key];
}
Object.assign(env, {
  NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
  DATABASE_URL: 'postgresql://build_only:invalid@127.0.0.1:1/build_only',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:1',
  SUPABASE_SERVICE_ROLE_KEY: 'build-only-invalid',
  OPENAI_BASE_URL: 'http://127.0.0.1:1/v1',
});
const log = fs.openSync(path.join(dir, 'build.log'), 'a');
function run(exe, args, cwd = dir) {
  const result = cp.spawnSync(exe, args, { cwd, env, windowsHide: true, stdio: ['ignore', log, log] });
  if (result.error || result.status !== 0) throw Error(`Command failed: ${path.basename(exe)} (see ${dir}/build.log)`);
}
console.log(`Isolated source ${sha}; evidence ${dir}`);
run('git', ['archive', '--format=tar', `--output=${path.join(dir, 'source.tar')}`, sha], root);
run('tar', ['-xf', 'source.tar']);
if (fs.readdirSync(dir).some(name => name === '.env' || name.startsWith('.env.'))) throw Error('Environment file in archive');
fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
run(process.execPath, [path.join(root, 'node_modules/prisma/build/index.js'), 'generate']);
// Documented Next.js production builder; webpack avoids Turbopack crossing the dependency junction.
run(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'build', '--webpack']);
fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify({ source: sha, result: 'PASS', bundler: 'webpack', productionDeployment: false, secrets: false, finishedAt: new Date().toISOString() }, null, 2));
fs.closeSync(log);
console.log('PASS: full isolated Next.js build. This is not a Vercel deployment artifact.');
