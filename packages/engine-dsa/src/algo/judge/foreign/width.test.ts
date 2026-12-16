import { expect, it } from 'vitest';

import { ALGORITHMS } from '../../registry.js';
import { foreignSupport } from './judge-foreign.js';
import { judgeTests } from '../judge.js';

const INT_MAX = 2147483647;
/** The widest whole number in a value that a declared int would have to hold. */
function widest(v: unknown, depth = 0): number {
  if (depth > 14) return 0;
  if (typeof v === 'number') return Number.isFinite(v) && Number.isInteger(v) ? Math.abs(v) : 0;
  if (Array.isArray(v)) { let m = 0; for (const x of v) m = Math.max(m, widest(x, depth + 1)); return m; }
  if (v !== null && typeof v === 'object') { let m = 0; for (const x of Object.values(v)) m = Math.max(m, widest(x, depth + 1)); return m; }
  return 0;
}
const holdsInt = (t: any): boolean => JSON.stringify(t).includes('"int"');

/**
 * No declared int, in a PARAMETER or in the RESULT, may meet a judged value past 2^31. This is the
 * whole failure class road-reparation belonged to: the harness's own types overflowing. (A value
 * a learner parses out of a STRING, as in convert-octal-to-binary, has no declared type, so no
 * signature can protect it: that is the learner's — or a reference's — own arithmetic.)
 */
it('every judged value fits the type the harness declares for it', () => {
  const bad: any[] = [];
  let problems = 0, paramChecks = 0, resultChecks = 0;
  for (const d of ALGORITHMS as any[]) {
    let s: any;
    try { s = foreignSupport(d); } catch { continue; }
    if (!s.ok || s.signature.design !== undefined) continue;
    problems++;
    const sig = s.signature;
    const tests = judgeTests(d, 40);
    for (const p of sig.params) {
      if (!holdsInt(p.type)) continue;
      paramChecks++;
      let worst = 0;
      for (const t of tests) { const q = d.parse(t.raw); if (q.ok) worst = Math.max(worst, widest(q.input[p.field])); }
      if (worst > INT_MAX) bad.push([d.id, `param ${p.field}`, worst]);
    }
    if (holdsInt(sig.returns)) {
      resultChecks++;
      let worst = 0;
      for (const t of tests) {
        const q = d.parse(t.raw); if (!q.ok) continue;
        try { worst = Math.max(worst, widest(d.oracle(structuredClone(q.input)))); } catch { /* not a width fact */ }
      }
      if (worst > INT_MAX) bad.push([d.id, 'result', worst]);
    }
  }
  console.log(`width guard: ${String(problems)} problems, ${String(paramChecks)} int parameters, ${String(resultChecks)} int results checked against the judge's own tests; overflowing: ${String(bad.length)}`);
  expect(bad).toEqual([]);
}, 1800000);
