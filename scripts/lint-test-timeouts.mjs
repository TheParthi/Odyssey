/**
 * An assertion may not wait longer than the test it runs inside.
 *
 * Playwright's TEST timeout kills the test; an assertion's own timeout only governs how long
 * that one assertion polls. So `expect(...).toBeVisible({ timeout: 120_000 })` inside a test
 * budgeted at 30s can never reach 120s — the test dies first. The suite then passes on an idle
 * machine and fails under load, and the failure reads like a product defect rather than a
 * misconfigured budget. That happened: five accessibility tests failed this way.
 *
 * This lint makes the mistake impossible to reintroduce. It reads the test timeout out of
 * playwright.config.ts and fails if any assertion in e2e/ asks for more, unless that test or
 * describe block raises its own budget high enough.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const CONFIG = 'playwright.config.ts';
const DIR = 'e2e';

const config = readFileSync(CONFIG, 'utf8');
// The top-level `timeout:` — the per-test budget. The webServer block has one too, so take the
// first match that is not indented inside another object.
const configured = /^\s{2}timeout:\s*([\d_]+)/m.exec(config);
if (configured === null) {
  console.error(`FAIL ${CONFIG} declares no top-level test timeout.`);
  console.error('      Without one Playwright uses 30s and every long assertion below is a lie.');
  process.exit(1);
}
const budget = Number(configured[1].replaceAll('_', ''));

const failures = [];
for (const name of readdirSync(DIR)) {
  if (!name.endsWith('.spec.ts')) continue;
  const rel = join(DIR, name);
  const lines = readFileSync(rel, 'utf8').split('\n');

  // A file- or block-level override, if any, raises the budget for everything after it. This is
  // deliberately coarse: it over-permits rather than under-permits, because a false failure in
  // a lint is worse than a missed edge case here.
  let local = budget;
  lines.forEach((line, i) => {
    const override = /(?:describe\.configure\(\{\s*timeout:|setTimeout\()\s*([\d_]+)/.exec(line);
    if (override !== null) local = Math.max(local, Number(override[1].replaceAll('_', '')));

    // Only assertion/action timeouts, and never the one inside a comment.
    if (/^\s*(\*|\/\/)/.test(line)) return;
    const asked = /\btimeout:\s*([\d_]+)/.exec(line);
    if (asked === null) return;
    const value = Number(asked[1].replaceAll('_', ''));
    if (value > local) {
      failures.push(`${rel}:${String(i + 1)}  asks ${String(value)}ms inside a ${String(local)}ms test`);
    }
  });
}

if (failures.length > 0) {
  for (const f of failures) console.error(`FAIL ${f}`);
  console.error(`\nlint:timeouts — ${String(failures.length)} unreachable assertion budget(s).`);
  console.error('Raise the test timeout in playwright.config.ts, or lower the assertion.');
  process.exit(1);
}
console.log(`lint:timeouts — every assertion budget fits inside its ${String(budget)}ms test`);
