// Packs everything the API server needs into deploy/api/out/odyssey-api.tgz:
// the compiled program, the same node_modules the tests ran against (the ones the program needs,
// nothing for development), and the server files from deploy/api.
//
// Nothing is built or downloaded on the server: what was tested here is what runs there.
//
//   node scripts/make-api-bundle.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const api = join(root, 'apps/api');
const deploy = join(root, 'deploy/api');
const outDir = join(deploy, 'out');
const stop = (why) => {
  console.error(`make-api-bundle stopped: ${why}`);
  process.exit(1);
};
const node = (args, cwd) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit' });

/* 1. Build the program from a clean folder, so nothing stale is packed. */
rmSync(join(api, 'dist'), { recursive: true, force: true });
node([join(root, 'node_modules/typescript/bin/tsc'), '-p', join(api, 'tsconfig.build.json')], root);
const built = readdirSync(join(api, 'dist'));
for (const need of ['server.js', 'app.js', 'db.js', 'auth.js']) if (!built.includes(need)) stop(`the build did not produce dist/${need}`);
if (built.some((f) => f.includes('.test.') || f.startsWith('testServer'))) stop('a test file is in dist');

/* 2. Which installed packages does the program need? Walk the lockfile from apps/api. */
const packages = JSON.parse(readFileSync(join(root, 'package-lock.json'), 'utf8')).packages;
const startAt = 'apps/api';
if (packages[startAt] === undefined) stop('apps/api is not in package-lock.json');
const needed = new Set();
function find(name, from) {
  // Node looks in the asking package's own node_modules first, then each folder above it.
  let at = from;
  for (;;) {
    const candidate = `${at === '' ? '' : `${at}/`}node_modules/${name}`;
    if (packages[candidate] !== undefined) return candidate;
    if (at === '') return null;
    const cut = at.lastIndexOf('/node_modules/');
    at = cut === -1 ? '' : at.slice(0, cut);
  }
}
function walk(path) {
  const p = packages[path];
  const optional = new Set([...Object.keys(p.optionalDependencies ?? {}), ...Object.entries(p.peerDependenciesMeta ?? {}).filter(([, m]) => m.optional).map(([n]) => n)]);
  for (const name of new Set([...Object.keys(p.dependencies ?? {}), ...Object.keys(p.optionalDependencies ?? {}), ...Object.keys(p.peerDependencies ?? {})])) {
    const found = find(name, path);
    if (found === null || !existsSync(join(root, found))) {
      if (optional.has(name)) continue;
      stop(`${name}, needed by ${path}, is not installed. Run npm ci first.`);
    }
    if (needed.has(found)) continue;
    const entry = packages[found];
    if (entry.dev === true) stop(`${found} is marked development-only in the lockfile but the program needs it`);
    if (entry.os !== undefined || entry.cpu !== undefined) stop(`${found} is built for one kind of machine; the bundle must run on any`);
    needed.add(found);
    walk(found);
  }
}
walk(startAt);
const top = [...needed].filter((p) => !p.slice('node_modules/'.length).includes('/node_modules/'));
if (top.some((p) => !p.startsWith('node_modules/'))) stop('a needed package is not in the root node_modules; this script does not handle that layout');

/* 3. Lay it out in a folder outside the repository, so the check in step 5 cannot be helped by the repository's own node_modules. */
const stage = mkdtempSync(join(tmpdir(), 'odyssey-api-'));
const app = join(stage, 'app');
mkdirSync(join(app, 'node_modules'), { recursive: true });
cpSync(join(api, 'dist'), join(app, 'dist'), { recursive: true });
const apiPkg = JSON.parse(readFileSync(join(api, 'package.json'), 'utf8'));
writeFileSync(join(app, 'package.json'), `${JSON.stringify({ name: apiPkg.name, version: apiPkg.version, private: true, type: 'module' }, null, 2)}\n`);
for (const p of top) cpSync(join(root, p), join(app, p), { recursive: true });
const native = [];
const scan = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) scan(path);
    else if (name.endsWith('.node')) native.push(path);
  }
};
scan(join(app, 'node_modules'));
if (native.length > 0) stop(`compiled code for one kind of machine is in the bundle: ${native[0]}`);

for (const f of ['Dockerfile', 'docker-compose.yml', 'Caddyfile', 'install.sh', 'backup.sh', 'restore.sh', 'env.example']) {
  const text = readFileSync(join(deploy, f), 'utf8');
  if (text.includes('\r')) stop(`deploy/api/${f} has Windows line endings; the server needs Unix ones`);
  writeFileSync(join(stage, f), text);
}

/* 4. The first-boot script is written out twice (bootstrap.sh and inside aws-stack.yml): they must say the same. */
const code = (text) => text.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
const stack = readFileSync(join(deploy, 'aws-stack.yml'), 'utf8');
const userData = stack.slice(stack.indexOf('Fn::Base64: |') + 'Fn::Base64: |'.length, stack.indexOf('\n      Tags:', stack.indexOf('Fn::Base64: |')));
if (JSON.stringify(code(userData)) !== JSON.stringify(code(readFileSync(join(deploy, 'bootstrap.sh'), 'utf8')))) {
  stop('deploy/api/bootstrap.sh and the UserData in deploy/api/aws-stack.yml have drifted apart');
}

/* 5. Prove the staged program starts with only what is in the bundle. */
const check = `
  const { buildApp } = await import(${JSON.stringify(pathToFileURL(join(app, 'dist/app.js')).href)});
  await import(${JSON.stringify(pathToFileURL(join(app, 'dist/db.js')).href)});
  const where = (name) => import.meta.resolve(name);
  for (const name of ['fastify', '@fastify/cors', 'pg', 'jose']) {
    const at = where(name);
    if (!at.includes('odyssey-api-')) throw new Error(name + ' resolved outside the bundle: ' + at);
    await import(name);
  }
  const db = { query: async () => [], tx: async (fn) => fn(async () => []), close: async () => {} };
  const app = buildApp({ db, verify: async () => null, adminEmails: [], origins: [] });
  const r = await app.inject({ method: 'GET', url: '/health' });
  if (r.statusCode !== 200) throw new Error('health answered ' + r.statusCode);
  const denied = await app.inject({ method: 'POST', url: '/v1/kv', payload: {} });
  if (denied.statusCode !== 401) throw new Error('an unsigned request answered ' + denied.statusCode);
  await app.close();
`;
writeFileSync(join(app, 'bundle-check.mjs'), check);
try {
  node(['bundle-check.mjs'], app);
} catch {
  stop('the packed program does not start on its own');
}
rmSync(join(app, 'bundle-check.mjs'));

/* 6. Name the version and pack. */
const git = (args) => {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
};
const hash = createHash('sha256');
for (const f of readdirSync(join(app, 'dist')).sort()) hash.update(f).update(readFileSync(join(app, 'dist', f)));
const commit = git(['rev-parse', '--short', 'HEAD']) || 'no-git';
const dirty = git(['status', '--porcelain', '--', 'apps/api', 'deploy/api']) === '' ? '' : '+changes';
const version = `${commit}${dirty} code:${hash.digest('hex').slice(0, 12)}`;
writeFileSync(join(stage, 'VERSION'), `${version}\n`);

mkdirSync(outDir, { recursive: true });
const tgz = join(outDir, 'odyssey-api.tgz');
rmSync(tgz, { force: true });
// Relative paths only, so both GNU tar and Windows tar read the arguments the same way.
execFileSync('tar', ['-czf', 'odyssey-api.tgz', 'app', 'Dockerfile', 'docker-compose.yml', 'Caddyfile', 'install.sh', 'backup.sh', 'restore.sh', 'env.example', 'VERSION'], { cwd: stage, stdio: 'inherit' });
cpSync(join(stage, 'odyssey-api.tgz'), tgz);
rmSync(stage, { recursive: true, force: true });

const size = statSync(tgz).size;
const sum = createHash('sha256').update(readFileSync(tgz)).digest('hex');
console.log(`make-api-bundle: ${String(needed.size)} packages, ${(size / 1e6).toFixed(1)} MB, version ${version}`);
console.log(`  file:   deploy/api/out/odyssey-api.tgz`);
console.log(`  sha256: ${sum}`);
