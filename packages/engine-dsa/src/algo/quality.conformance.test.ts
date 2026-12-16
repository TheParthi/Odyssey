import { describe, expect, it } from 'vitest';
import { ALL_BATCHES } from './batches.js';
import { seeded } from './inputs.js';
import { ALGORITHMS } from './registry.js';
import { compileListing, traceApproach } from './run.js';
import type { AlgorithmDef, Approach } from './types.js';

/**
 * The owner's quality bar (2026-12-07), on top of the batch rules in `batch.conformance.test.ts`:
 * every problem shows a brute-force approach (and a better one where there is a real middle
 * step) before the optimal one, and each approach is code that runs and is right, traced, with
 * every meaningful line explained and its own complexity.
 *
 * It applies to every algorithm that declares `approaches`. `QUALITY_REQUIRED` lists the ones
 * that must: everything in the batches from batch 3 on, plus each older problem as it is
 * upgraded. When every problem is upgraded the list becomes "all".
 */

const ALL = [...new Set([...ALGORITHMS, ...ALL_BATCHES])] as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>;
const GENERATED = 60;
/**
 * Cases whose traced brute is slow by design. change-every-letter-with-the-next-lexicographic
 * scans the alphabet for every character (that O(26n) scan is the lesson), so the tracer records
 * about 26 steps per character and the case takes ~3.3 s alone, which goes past the 5 s default
 * on a loaded machine. Only the time limit changes; every assertion is the same.
 */
const SLOW_CASE_TIMEOUT_MS: Readonly<Record<string, number>> = {
  'change-every-letter-with-the-next-lexicographic': 30_000,
};

/**
 * Problems built before the bar existed and not yet upgraded. This list only ever shrinks: each
 * one leaves it when its approaches are added. A new problem may never be added here.
 */
const LEGACY_NOT_YET_UPGRADED = new Set<string>([
 
 
]);
const REQUIRED = ALL.filter((a) => !LEGACY_NOT_YET_UPGRADED.has(a.id));

describe('legacy list', () => {
  it('only names problems that exist and have not been upgraded yet', () => {
    const byId = new Map(ALL.map((a) => [a.id, a]));
    for (const id of LEGACY_NOT_YET_UPGRADED) {
      expect(byId.has(id), `${id} is not a problem`).toBe(true);
      expect(byId.get(id)?.approaches, `${id} is upgraded: remove it from the legacy list`).toBeUndefined();
    }
  });
});

function checkApproach(def: AlgorithmDef<unknown, unknown>, ap: Approach<unknown, unknown>, index: number): void {
  const label = `${def.id}#${ap.key}`;
  const solve = compileListing(ap.listing);
  const lines = ap.listing.split('\n').length;

  // runs and agrees, on the examples …
  const reached = new Set<number>();
  const explained = new Set(ap.notes.map((n) => n.line));
  for (const ex of def.examples) {
    const r = traceApproach(def, index, ex.raw);
    expect(r.ok, `${label} ${ex.name}`).toBe(true);
    if (!r.ok) continue;
    expect(r.trace.truncated, `${label} ${ex.name} truncated`).toBe(false);
    expect(r.agrees, `${label} ${ex.name} trace vs oracle`).toBe(true);
    const parsed = def.parse(ex.raw);
    if (!parsed.ok) throw new Error('unreachable');
    expect(def.format(solve(structuredClone(parsed.input))), `${label} ${ex.name} listing`).toBe(def.format(r.expected));
    expect(JSON.stringify(traceApproach(def, index, ex.raw)), `${label} deterministic`).toBe(JSON.stringify(r));
    expect(r.trace.steps.length, `${label} ${ex.name} has steps`).toBeGreaterThan(0);
    r.trace.steps.forEach((s, i) => {
      expect(s.index).toBe(i);
      expect(explained.has(s.line), `${label} step ${String(i)} → line ${String(s.line)}`).toBe(true);
      expect(s.explain.length, `${label} step ${String(i)} explain`).toBeGreaterThan(10);
      reached.add(s.line);
    });
  }
  // … and on generated inputs
  const rand = seeded(0x51a7 + def.id.length + index);
  for (let k = 0; k < GENERATED; k++) {
    const raw = def.generate(rand);
    const r = traceApproach(def, index, raw);
    if (!r.ok) throw new Error(`${label}: generated input did not parse ${JSON.stringify(raw)}`);
    const expected = def.format(r.expected);
    expect(r.trace.truncated, `${label} ${JSON.stringify(raw)} truncated`).toBe(false);
    expect(def.format(r.trace.output), `${label} trace ${JSON.stringify(raw)}`).toBe(expected);
    const parsed = def.parse(raw);
    if (!parsed.ok) throw new Error('unreachable');
    expect(def.format(solve(structuredClone(parsed.input))), `${label} listing ${JSON.stringify(raw)}`).toBe(expected);
  }

  // every meaningful line explained, in all parts, and shown running
  const text = ap.listing.split('\n');
  const syntax = new Set(ap.syntaxLines);
  for (let n = 1; n <= lines; n++) {
    const note = ap.notes.find((x) => x.line === n);
    if (syntax.has(n)) {
      expect(note, `${label} line ${String(n)} is syntax-only but has a note`).toBeUndefined();
      expect(text[n - 1]?.trim(), `${label} line ${String(n)} declared syntax-only`).toMatch(/^(\}\s*else\s*\{|[})\];,]*)$/);
      continue;
    }
    expect(note, `${label} line ${String(n)}: "${text[n - 1] ?? ''}" has no explanation`).toBeDefined();
    for (const part of ['what', 'why', 'how', 'choice', 'when'] as const) {
      expect((note?.[part] ?? '').length, `${label} line ${String(n)} ${part}`).toBeGreaterThan(15);
    }
  }
  expect(new Set(ap.notes.map((x) => x.line)).size).toBe(ap.notes.length);
  const unreached = ap.notes.map((x) => x.line).filter((l) => l !== 1 && !reached.has(l));
  expect(unreached, `${label}: explained lines never shown running by any example`).toEqual([]);

  expect(ap.name.length, `${label} name`).toBeGreaterThan(3);
  expect(ap.idea.length, `${label} idea`).toBeGreaterThan(30);
  expect(ap.complexity.reason.length, `${label} complexity reason`).toBeGreaterThan(20);
  expect(ap.complexity.time, `${label} time`).toMatch(/^O\(/);
  expect(ap.complexity.space, `${label} space`).toMatch(/^O\(/);
}

describe.each(REQUIRED.map((a) => [a.id, a] as const))('%s meets the quality bar', (_id, def) => {
  it('has brute → (better) → optimal, in teaching order, each named', () => {
    const aps = def.approaches ?? [];
    expect(aps.length, 'no approaches: a brute-force approach is required').toBeGreaterThan(0);
    expect(aps[0]?.key, 'the first approach must be brute force').toBe('brute');
    expect(aps.filter((a) => a.key === 'brute').length).toBe(1);
    expect(aps.filter((a) => a.key === 'better').length).toBeLessThanOrEqual(1);
    expect((def.optimalName ?? '').length, 'optimalName').toBeGreaterThan(3);
    for (const a of aps) expect(a.listing, `${a.key} listing must differ from the optimal one`).not.toBe(def.listing);
  });

  it('every approach runs, agrees with the oracle, and is explained line by line', () => {
    (def.approaches ?? []).forEach((ap, i) => {
      checkApproach(def, ap, i);
    });
  }, SLOW_CASE_TIMEOUT_MS[def.id]);

  it('has the teaching parts the bar asks for', () => {
    expect(def.examples.length).toBeGreaterThanOrEqual(3);
    expect(def.teaching.edgeCases.length).toBeGreaterThanOrEqual(2);
    expect(def.teaching.hints.length).toBeGreaterThanOrEqual(2);
    expect(def.teaching.mistakes.length).toBeGreaterThanOrEqual(2);
    expect(def.complexity.time).toMatch(/^O\(/);
    expect(def.complexity.space).toMatch(/^O\(/);
    expect(def.source, 'credit and links').toBeDefined();
  });
});
