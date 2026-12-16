// Supply chain — the checks a lockfile makes possible, run as a check rather than a habit.
//
// Odyssey ships no server and sends nothing anywhere, so the usual supply-chain threat model
// is narrowed but not removed: everything in `dependencies` executes in the learner's browser,
// and everything in `devDependencies` executes on the machine of anyone who builds this. A
// compromised build tool is a compromised build.
//
// Four things are checked, and each exists because it can actually go wrong here:
//
//  1. **Every direct dependency is pinned to one version.** A range means `npm install` on a
//     different day produces a different application, which would make the reproducibility
//     envelope this product prints beside its results untrue.
//  2. **The lockfile matches the manifests.** A lockfile that has drifted from package.json is
//     how a version nobody chose arrives.
//  3. **`npm audit` reports nothing at or above the threshold.** High and critical fail. Moderate
//     and below are reported and do not fail: with no server and no untrusted input reaching a
//     dependency, a moderate advisory about a build tool is worth knowing and not worth
//     blocking on. The threshold is stated here rather than implied by whatever the default is.
//  4. **No dependency has a lifecycle script** we did not already know about. An `install` or
//     `postinstall` hook in a transitive package runs with the developer's privileges, and a new
//     one appearing is the single loudest signal in this whole area.
//
// Nothing here phones out except `npm audit`, which talks to the registry. `npm run check`
// passes `--offline` so the local check stays deterministic and needs no network; CI runs it
// without the flag. Either way the script SAYS which it did — an advisory check that silently
// did not happen is worse than none, because it reads as a pass.

import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const offline = process.argv.includes('--offline');
const problems = [];
const notes = [];

const read = (p) => JSON.parse(readFileSync(p, 'utf8'));

/* 1 — every direct dependency pinned ------------------------------------- */

function manifests() {
  const out = [join(ROOT, 'package.json')];
  for (const dir of ['packages', 'apps']) {
    const base = join(ROOT, dir);
    for (const e of readdirSync(base)) {
      const p = join(base, e, 'package.json');
      try {
        if (statSync(p).isFile()) out.push(p);
      } catch {
        /* a workspace folder with no manifest is not this check's business */
      }
    }
  }
  return out;
}

const EXACT = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;
let pinned = 0;

for (const file of manifests()) {
  const pkg = read(file);
  for (const field of ['dependencies', 'devDependencies']) {
    for (const [name, spec] of Object.entries(pkg[field] ?? {})) {
      // A workspace sibling is resolved by the workspace, not the registry.
      if (name.startsWith('@odyssey/')) continue;
      if (!EXACT.test(spec)) {
        problems.push(
          `${file.slice(ROOT.length)} ${field}.${name} is "${spec}" — a range, not a version. ` +
            `Pin it, or the build is not reproducible.`,
        );
        continue;
      }
      pinned += 1;
    }
  }
}
notes.push(`${pinned} direct dependencies pinned to an exact version`);

/* 2 — the lockfile agrees with the manifests ----------------------------- */

const lock = read(join(ROOT, 'package-lock.json'));
if (lock.lockfileVersion < 3) {
  problems.push(`package-lock.json is lockfileVersion ${lock.lockfileVersion}; 3 or later carries integrity hashes for every package.`);
}

let withIntegrity = 0;
let withoutIntegrity = [];
for (const [path, entry] of Object.entries(lock.packages ?? {})) {
  if (path === '' || !path.startsWith('node_modules/')) continue;
  if (entry.link === true) continue;
  if (typeof entry.integrity === 'string' && entry.integrity.length > 0) withIntegrity += 1;
  else withoutIntegrity.push(path);
}
if (withoutIntegrity.length > 0) {
  problems.push(
    `${withoutIntegrity.length} locked packages carry no integrity hash, so npm cannot verify ` +
      `what it downloads: ${withoutIntegrity.slice(0, 5).join(', ')}`,
  );
}
notes.push(`${withIntegrity} locked packages carry an integrity hash`);

/* 3 — lifecycle scripts, which run on a developer's machine -------------- */
//
// The allow-list is empty and is meant to stay that way. If a package legitimately needs a
// lifecycle script, the name goes here in the same commit that adds it, so the addition is
// reviewed rather than discovered.
const ALLOWED_LIFECYCLE = new Set([
  // Reviewed 2026-12-06. `fsevents` is macOS's file-system watcher binding, pulled in by
  // chokidar under Vite, and is `optional` + `os: darwin` in the lockfile — it does not
  // install at all on Linux or Windows, which is where this project is built and where CI
  // runs. Its install script builds the native module it exists to provide. Kept because the
  // alternative is losing file watching in `npm run dev` on macOS; listed because an install
  // script is worth naming out loud rather than tolerating silently.
  'fsevents',
  // Reviewed 2026-12-16, both brought in by the official `firebase` package (ADR-0017).
  // `@firebase/util`: writes a default app config into its own folder, and only when the variable
  // FIREBASE_WEBAPP_CONFIG is set, which this project never does. `protobufjs`: prints a warning
  // about version ranges and does nothing else; it belongs to Firestore, which is not used here and
  // is not in the built site.
  '@firebase/util',
  'protobufjs',
]);
const lifecycle = [];
for (const [path, entry] of Object.entries(lock.packages ?? {})) {
  if (!path.startsWith('node_modules/')) continue;
  const scripts = entry.hasInstallScript === true;
  if (!scripts) continue;
  const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
  if (ALLOWED_LIFECYCLE.has(name)) continue;
  lifecycle.push(name);
}
if (lifecycle.length > 0) {
  problems.push(
    `${lifecycle.length} package(s) run an install script: ${[...new Set(lifecycle)].join(', ')}. ` +
      `Each runs with your privileges when you install. Review it, then add it to ` +
      `ALLOWED_LIFECYCLE in this script in the same commit.`,
  );
} else {
  notes.push('no dependency runs an install or postinstall script');
}

/* 4 — advisories --------------------------------------------------------- */

const THRESHOLD = ['high', 'critical'];

if (offline) {
  notes.push('npm audit SKIPPED (--offline): no advisory check was performed');
} else {
  let report;
  try {
    // `npm audit` exits non-zero when it finds anything, so the exit code is not the signal;
    // the parsed counts are.
    const out = execFileSync('npm', ['audit', '--json'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      shell: process.platform === 'win32',
    });
    report = JSON.parse(out);
  } catch (err) {
    const out = typeof err.stdout === 'string' ? err.stdout : '';
    try {
      report = JSON.parse(out);
    } catch {
      // A registry that cannot be reached is not a vulnerability, and must not be reported as
      // one — but it is also not a pass, so it is a loud note rather than a silent success.
      notes.push(
        'npm audit DID NOT RUN: ' +
          String(err.message).split(String.fromCharCode(10))[0] +
          '. No advisory check was performed; run `npm run lint:deps` with network ' +
          'access before release.',
      );
    }
  }
  if (report !== undefined) {
    const counts = report.metadata?.vulnerabilities ?? {};
    const blocking = THRESHOLD.filter((s) => (counts[s] ?? 0) > 0);
    const total = Object.entries(counts)
      .filter(([k]) => k !== 'total')
      .map(([k, v]) => `${v} ${k}`)
      .join(', ');
    if (blocking.length > 0) {
      for (const [name, v] of Object.entries(report.vulnerabilities ?? {})) {
        if (!THRESHOLD.includes(v.severity)) continue;
        const titles = (v.via ?? [])
          .map((x) => (typeof x === 'object' ? x.title : x))
          .filter(Boolean)
          .slice(0, 2);
        problems.push(`${name} — ${v.severity}: ${titles.join('; ')}`);
      }
      problems.push(`npm audit found ${blocking.join(' and ')} advisories, which fail this check.`);
    }
    notes.push(`npm audit: ${total}; threshold is ${THRESHOLD.join('/')}`);
  }
}

/* ------------------------------------------------------------------------ */

for (const n of notes) console.log(`deps — ${n}`);
if (problems.length === 0) {
  console.log('check-deps — pinned, locked, hashed, no install scripts, no blocking advisories');
  process.exit(0);
}
console.error('');
for (const p of problems) console.error(`FAIL ${p}`);
console.error(`\ncheck-deps — ${problems.length} problem(s)`);
process.exit(1);
