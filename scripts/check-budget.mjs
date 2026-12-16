// ADR-0010 — the READING path must not carry the engine. ADR-0007 made that separation real
// rather than hypothetical, so this check had to change with it.
//
// WHAT CHANGED, AND WHY (2026-12-05). The check used to sum every `.js` file in `dist` and
// compare that to the 180 KiB budget. That was a correct proxy for the initial download while
// there were no lazily-loaded chunks. Now there are: PGlite's glue and the engine worker are
// separate chunks that a learner reading a lesson never fetches, and summing them measured a
// download that nobody performs.
//
// So the budget is now applied to the INITIAL chunk set — the entry script plus everything
// `index.html` preloads, which is exactly what a first visit downloads. The lazy total is
// still printed, as information, and is deliberately NOT budgeted here: its cost is governed
// by ADR-0007 §3 and disclosed to the learner before they opt in.
//
// The budget NUMBER is unchanged at 180 KiB, and the forbidden-engine rule is unchanged for
// the initial set. A chunk a reading learner never downloads is now allowed to contain the
// engine, because that is the whole point of loading it on demand.
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const root = new URL(`../apps/web/${process.env.ODYSSEY_DIST ?? 'dist'}/`, import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const DIST = join(root, 'assets');
const INITIAL_BUDGET_KIB = 180; // gzip, excluding fonts

let files;
let html;
try {
  files = readdirSync(DIST).filter((f) => f.endsWith('.js'));
  html = readFileSync(join(root, 'index.html'), 'utf8');
} catch (err) {
  console.error(`check-budget: ${root} not readable — run the build first (${err.message})`);
  process.exit(1);
}

// The initial set, taken from the document itself rather than guessed from file names.
//
// The path is matched up to `assets/` rather than anchored at `/assets/`, because a deployment
// to a sub-path (`ODYSSEY_BASE=/Odyssey/`, which is what GitHub Pages needs) rewrites every
// URL in this document. Anchored, this check did not fail on such a build — it reported finding
// no entry scripts at all, and exited 1 with a message about being vacuous. It was right that
// it was vacuous; it was wrong about why.
const referenced = new Set(
  [...html.matchAll(/(?:src|href)="[^"]*assets\/([^"]+\.js)"/g)].map((m) => m[1]),
);
if (referenced.size === 0) {
  console.error('FAIL check-budget found no entry scripts in index.html — the check would be vacuous.');
  process.exit(1);
}

const FORBIDDEN = ['@electric-sql/pglite', 'sql.js', '@sqlite.org/sqlite-wasm'];
let failed = 0;
let initial = 0;
let lazy = 0;

for (const f of files.sort()) {
  const buf = readFileSync(join(DIST, f));
  const kib = gzipSync(buf).length / 1024;
  const isInitial = referenced.has(f);
  if (isInitial) {
    initial += kib;
    const src = buf.toString('utf8');
    for (const forbidden of FORBIDDEN) {
      if (src.includes(forbidden)) {
        console.error(`FAIL ${f} is downloaded on first visit and contains ${forbidden}.`);
        failed++;
      }
    }
  } else {
    lazy += kib;
  }
  console.log(`${isInitial ? 'initial' : 'on demand'}  ${f}  ${kib.toFixed(1)} KiB gzip`);
}

console.log(`\ninitial JS  ${initial.toFixed(1)} KiB gzip  (budget ${INITIAL_BUDGET_KIB})`);
console.log(`on demand   ${lazy.toFixed(1)} KiB gzip  (not budgeted; disclosed before opt-in)`);

if (initial > INITIAL_BUDGET_KIB) {
  console.error(`FAIL initial JS ${initial.toFixed(1)} KiB exceeds the ${INITIAL_BUDGET_KIB} KiB budget.`);
  failed++;
}
// A build where nothing is lazy would mean the engine came back into the reading path.
if (lazy === 0) {
  console.error('FAIL no on-demand chunks exist — the engine is no longer loaded on demand.');
  failed++;
}
process.exit(failed === 0 ? 0 : 1);
