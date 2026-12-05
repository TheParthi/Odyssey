// ADR-0008 V2 — `mintReal` asserts "a real engine said this". Only an engine adapter may make
// that claim, so only packages/engine-* may import the restricted module.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    if (e === 'node_modules' || e === 'dist' || e === '.git') continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(p)) out.push(p);
  }
  return out;
}

// Matches an IMPORT of the restricted module or a CALL to mintReal. A prose mention in a
// comment is not a claim, so `mintReal` inside a comment does not trip the rule.
const IMPORTS_MINT = /from\s+['"][^'"]*\/mint(?:\.js)?['"]|\bmintReal\s*\(/;
let failed = 0;
let allowedHits = 0;

for (const file of walk(ROOT)) {
  const rel = relative(ROOT, file).replaceAll(String.fromCharCode(92), '/');
  if (rel === 'packages/provenance/src/mint.ts') continue;
  const src = readFileSync(file, 'utf8');
  if (!IMPORTS_MINT.test(src)) continue;
  const allowed = rel.startsWith('packages/engine-') || rel.endsWith('.test.ts');
  if (allowed) { allowedHits++; continue; }
  console.error(`FAIL ${rel} imports mintReal. Only packages/engine-* may assert a real claim.`);
  failed++;
}

// Vacuity guard (ADR-0011): a rule that matches nothing anywhere is not enforcing anything.
if (failed === 0 && allowedHits === 0) {
  console.error('FAIL lint:provenance matched no mintReal usage at all — the rule is vacuous.');
  process.exit(1);
}
console.log(failed === 0 ? `lint:provenance — mintReal confined; ${allowedHits} permitted use(s)` : `\nlint:provenance — ${failed} violation(s)`);
process.exit(failed === 0 ? 0 : 1);
