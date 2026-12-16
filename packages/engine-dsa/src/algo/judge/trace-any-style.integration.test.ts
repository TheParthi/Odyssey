import { describe, expect, it } from 'vitest';
import { runTraced } from '@odyssey/learner-js';
import { ALGORITHMS, ALGORITHM_BY_ID } from '../registry.js';
import type { AlgorithmDef } from '../types.js';
import { traceLearner, traceLearnerAnyStyle } from './trace-learner.js';

/**
 * Any-style tracing (P2), through learner-js's acorn tracer. It is an integration test because
 * learner-js already depends on engine-dsa for its own tests; engine-dsa takes the tracer as an
 * argument and does not depend back (this file is left out of the package's tsc build, as in
 * learner-js).
 *
 * The rule proven here is the same as for the line tracer: never trace wrongly. A trace that
 * finishes agrees with the oracle; a trace that hits the step cap claims no answer.
 */

type Def = AlgorithmDef<unknown, unknown>;
const def = (id: string): Def => {
  const d = ALGORITHM_BY_ID.get(id);
  if (d === undefined) throw new Error(`no problem ${id}`);
  return d as unknown as Def;
};

describe('any-style learner tracing', () => {
  it('traces a line the line tracer refuses (two statements, a loop body without braces)', () => {
    const d = def('average-of-all-elements-in-an-array');
    const src = 'function solve({ nums }) {\n  let s = 0; for (const x of nums) s += x;\n  return s / nums.length;\n}';
    expect(traceLearner(d, src, { nums: '1, 2' })).toMatchObject({ ok: false, line: 2 });
    const r = traceLearnerAnyStyle(d, src, { nums: '1, 2, 3, 6' }, runTraced);
    if (!r.ok || !('trace' in r)) throw new Error(JSON.stringify(r));
    expect(r.agrees).toBe(true);
    expect(r.listing).toBe(src);
    expect(r.trace.steps.some((s) => s.line === 2)).toBe(true);
    expect(r.trace.steps.every((s) => s.line >= 1 && s.line <= 4)).toBe(true);
    const lastSum = [...r.trace.steps].reverse().find((s) => s.vars.some(([k]) => k === 's'));
    expect(lastSum?.vars.find(([k]) => k === 's')?.[1]).toBe('12');
  });
  it('says a wrong answer disagrees, and refuses code that does not parse with its line', () => {
    const d = def('average-of-all-elements-in-an-array');
    const wrong = traceLearnerAnyStyle(d, 'function solve({ nums }) { let s = 0; for (let i = 1; i < nums.length; i++) s += nums[i]; return s / nums.length; }', { nums: '4, 2' }, runTraced);
    expect(wrong).toMatchObject({ ok: true, agrees: false });
    expect(traceLearnerAnyStyle(d, 'function solve({ nums }) {\n  return (nums;\n}', { nums: '1' }, runTraced)).toMatchObject({ ok: false, line: 2 });
  });
  it('claims no answer when the step cap stops the run', () => {
    const d = def('average-of-all-elements-in-an-array');
    const r = traceLearnerAnyStyle(d, 'function solve({ nums }) { let k = 0; while (true) { k++; } }', { nums: '1' }, runTraced);
    expect(r).toMatchObject({ ok: true, agrees: false, trace: { truncated: true, output: null } });
  });
});

describe('every reference listing, traced any-style as learner code', () => {
  it('finishes and agrees with the oracle on the first example, or stops at the cap without claiming an answer', () => {
    let agreed = 0;
    let capped = 0;
    let lineTracerRefused = 0;
    let nowTraced = 0;
    const wrong: string[] = [];
    for (const a of ALGORITHMS) {
      const d = a as unknown as Def;
      const ex = d.examples[0];
      if (ex === undefined) throw new Error(`${d.id}: no example`);
      const r = traceLearnerAnyStyle(d, d.listing, ex.raw, runTraced);
      if (!r.ok || !('trace' in r)) {
        wrong.push(`${d.id}: not traced: ${JSON.stringify(r)}`);
        continue;
      }
      const lines = d.listing.split('\n').length;
      if (!r.trace.steps.every((s) => s.line >= 1 && s.line <= lines)) wrong.push(`${d.id}: a step points outside the code`);
      if (r.trace.truncated) {
        capped++;
        if (r.trace.output !== null || r.agrees) wrong.push(`${d.id}: capped but claims an answer`);
      } else if (r.agrees) agreed++;
      else wrong.push(`${d.id}: finished but disagrees${r.threw === null ? '' : ` (${r.threw})`}`);
      const old = traceLearner(d, d.listing, ex.raw);
      if (!old.ok && 'refused' in old) {
        lineTracerRefused++;
        if (!r.trace.truncated && r.agrees) nowTraced++;
      }
    }
    console.log(`any-style: ${String(agreed)} agree, ${String(capped)} capped, of ${String(ALGORITHMS.length)}; line tracer refused ${String(lineTracerRefused)}, of which ${String(nowTraced)} now trace and agree`);
    expect(wrong).toEqual([]);
    expect(agreed + capped).toBe(ALGORITHMS.length);
  }, 120_000);
});
