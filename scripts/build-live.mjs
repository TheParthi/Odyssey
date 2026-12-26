// The build that goes on the internet: accounts on, no source maps, in apps/web/dist-live.
// It refuses to finish if anything that must not be public is in it.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { withServer } from '../apps/web/build/withServer.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const web = join(root, 'apps/web');
const out = join(web, 'dist-live');
const values = (file) =>
  existsSync(join(web, file))
    ? Object.fromEntries([...readFileSync(join(web, file), 'utf8').matchAll(/^([A-Z_]+)=(.*)$/gm)].map((m) => [m[1], m[2].trim()]))
    : {};
const stop = (why) => {
  console.error(`build:live stopped: ${why}`);
  process.exit(1);
};

const live = values('.env.live.local');
for (const key of ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'])
  if (!live[key]) stop(`${key} is missing from apps/web/.env.live.local`);
for (const key of Object.keys(live)) if (/EMULATOR|ADMIN|SHARING/.test(key)) stop(`${key} does not belong in the live build`);
// The server that keeps saved work (ADR-0019). From the environment for one build, or the file.
const apiBase = process.env.VITE_API_BASE ?? live.VITE_API_BASE ?? '';
if (apiBase !== '' && !apiBase.startsWith('https://')) stop('VITE_API_BASE must be an https address');
const sent = withServer(JSON.parse(readFileSync(join(root, 'deploy/headers.json'), 'utf8')), apiBase);

// Firebase Authentication only at launch (owner, 2026-12-21): no Firestore, and progress sharing
// off. The code already leaves sharing out of production builds; these checks make sure of it.
const csp = JSON.parse(readFileSync(join(root, 'deploy/headers.json'), 'utf8'))['Content-Security-Policy'] ?? '';
if (/firestore/i.test(csp)) stop('deploy/headers.json still lets the page reach Firestore');

const node = (args, cwd, env = {}) => execFileSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
node(['scripts/gen-sim-refs.mjs'], root);
node(['scripts/gen-licences.mjs'], root);
node([join(root, 'node_modules/vite/bin/vite.js'), 'build', '--mode', 'live', '--outDir', 'dist-live', '--emptyOutDir'], web, { VITE_API_BASE: apiBase });
node(['scripts/check-budget.mjs'], root, { ODYSSEY_DIST: 'dist-live' });

const owner = values('.env.development.local').ODYSSEY_ADMIN_EMAIL;
const secret = [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, /firebase-adminsdk-/];
/** Progress sharing and the admin page's local server, which must not be in a live build: endpoints, words on screen, and their code. */
const sharing = [
  [/firestore\.googleapis\.com/i, 'the Firestore address'],
  [/\/documents\/summaries/, 'the shared-summary request'],
  [/FIRESTORE_EMULATOR/, 'the Firestore stand-in setting'],
  [/Share my progress/, 'the share-progress button'],
  [/share your progress/i, 'text offering to share progress'],
  [/summary you shared/, 'text about a shared summary'],
  [/Firestore Database/, 'the Firestore setup steps'],
  [/\/admin-api\//, 'the local admin server'],
];
let files = 0;
let bytes = 0;
for (const name of readdirSync(out, { recursive: true })) {
  const path = join(out, name);
  if (!statSync(path).isFile()) continue;
  files += 1;
  bytes += statSync(path).size;
  if (name.endsWith('.map')) stop(`a source map is in the build: ${name}`);
  if (!/\.(js|html|css|json|txt|svg)$/.test(name)) continue;
  const text = readFileSync(path, 'utf8');
  if (owner && text.toLowerCase().includes(owner.toLowerCase())) stop(`the administrator's email is in ${name}`);
  for (const s of secret) if (s.test(text)) stop(`something like a private key is in ${name}`);
  for (const [re, what] of sharing) if (re.test(text)) stop(`${what} is in ${name}; progress sharing must not be in the live build`);
}
// The static host (Cloudflare Pages) takes no file over 25 MiB; the build keeps a 1 MiB margin.
const LIMIT = 24 * 1024 * 1024;
for (const name of readdirSync(out, { recursive: true })) {
  const path = join(out, name);
  if (statSync(path).isFile() && statSync(path).size >= LIMIT) stop(`${name} is ${String(statSync(path).size)} bytes, too big for the host`);
}
// The C++ toolchain's split files must put back together into exactly what @yowasp/clang ships.
const sha = (buf) => createHash('sha256').update(buf).digest('hex');
const gen = join(root, 'node_modules/@yowasp/clang/gen');
const manifests = readdirSync(join(out, 'assets')).filter((n) => n.endsWith('.parts.json'));
if (manifests.length !== 2) stop(`expected 2 parts lists for the C++ toolchain, found ${String(manifests.length)}`);
for (const m of manifests) {
  const list = JSON.parse(readFileSync(join(out, 'assets', m), 'utf8'));
  const whole = Buffer.concat(list.parts.map((p) => {
    const b = readFileSync(join(out, 'assets', p.name));
    if (b.length !== p.size || sha(b) !== p.sha256) stop(`${p.name} does not match its parts list`);
    return b;
  }));
  const original = readFileSync(join(gen, list.file.startsWith('llvm.core-') ? 'llvm.core.wasm' : 'llvm-resources.tar'));
  if (whole.length !== list.size || sha(whole) !== list.sha256 || !whole.equals(original)) stop(`the parts of ${list.file} do not rebuild the original file`);
  if (existsSync(join(out, 'assets', list.file))) stop(`${list.file} is still in the build whole`);
}
// Cloudflare Pages reads its headers from _headers: it must carry every header in deploy/headers.json,
// with the server added to what the page may call when there is one.
const headerFile = join(out, '_headers');
if (!existsSync(headerFile)) stop('_headers is missing');
const headerText = readFileSync(headerFile, 'utf8');
for (const [k, v] of Object.entries(sent)) if (!headerText.includes(`  ${k}: ${v}\n`)) stop(`_headers does not send ${k} as deploy/headers.json says`);

console.log(`build:live: ${files} files, ${(bytes / 1e6).toFixed(0)} MB, no source maps, no keys, no Firestore or progress sharing; no file over 24 MiB; C++ parts rebuild the originals; _headers matches; ${apiBase === '' ? 'work stays in the browser (no server)' : `work is saved to ${apiBase}`}.`);
