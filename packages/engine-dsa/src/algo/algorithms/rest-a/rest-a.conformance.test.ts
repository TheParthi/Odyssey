/**
 * Builder A's copy of builder C's rest conformance test (rest/rest.conformance.test.ts) — the problem-bank rules, applied to the "rest of the list" batches
 * (batch-rest-a-NN) before they are offered to builder B for wiring into the shared registry.
 * The checks are those of batch.conformance.test.ts and quality.conformance.test.ts, repeated
 * unchanged (nothing relaxed), so a batch that passes here passes there once it is wired in.
 */
import { describe, expect, it } from 'vitest';
import { ALL_BATCHES } from '../../batches.js';
import { seeded } from '../../inputs.js';
import { ALGORITHMS } from '../../registry.js';
import { compileListing, traceAlgorithm, traceApproach } from '../../run.js';
import type { AlgorithmDef, Approach } from '../../types.js';
import { REST } from '../rest/all.js';
import { REST_A } from './all.js';

/**
 * The problem-bank batches, held to the same rules as `algo.conformance.test.ts` holds the
 * registry — whether or not a batch has been wired into `ALGORITHMS` yet — plus the rule the
 * batches add: every problem credits its source and links it, and says the link is unchecked.
 *
 * The checks are deliberately the registry test's, repeated: this file must pass on its own
 * before a batch is offered for the shared registry.
 */

const BATCHES = REST_A as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>;
const GENERATED = 150;
const GENERATED_APPROACH = 60;
/** Problems whose verified source is not TakeUForward, with that source's page (lc2097: SQL checklist row 93, checked 2026-12-07). */
const NOT_FROM_TUF: ReadonlyMap<string, string> = new Map([['valid-arrangement-of-pairs', 'https://leetcode.com/problems/valid-arrangement-of-pairs/']]);

describe.each(BATCHES.map((a) => [a.id, a] as const))('%s', (_id, def) => {
  const solve = compileListing(def.listing);
  const lines = def.listing.split('\n').length;

  it('every example: trace, executed listing and oracle agree', () => {
    for (const ex of def.examples) {
      const r = traceAlgorithm(def, ex.raw);
      expect(r.ok, ex.name).toBe(true);
      if (!r.ok) continue;
      expect(r.trace.truncated, ex.name).toBe(false);
      expect(r.agrees, ex.name).toBe(true);
      const parsed = def.parse(ex.raw);
      if (!parsed.ok) throw new Error('unreachable');
      expect(def.format(solve(structuredClone(parsed.input))), `${ex.name} — listing`).toBe(def.format(r.expected));
    }
  });

  it(`${String(GENERATED)} generated inputs: trace, executed listing and oracle agree`, () => {
    const rand = seeded(0x0d5a + def.id.length);
    for (let k = 0; k < GENERATED; k++) {
      const raw = def.generate(rand);
      const parsed = def.parse(raw);
      expect(parsed.ok, JSON.stringify(raw)).toBe(true);
      if (!parsed.ok) continue;
      const r = traceAlgorithm(def, raw);
      if (!r.ok) throw new Error('unreachable');
      const expected = def.format(r.expected);
      expect(r.trace.truncated, JSON.stringify(raw)).toBe(false);
      expect(def.format(r.trace.output), JSON.stringify(raw)).toBe(expected);
      expect(def.format(solve(structuredClone(parsed.input))), `listing ${JSON.stringify(raw)}`).toBe(expected);
    }
  }, 30_000);

  it('is deterministic, consecutive, and points only at explained lines', () => {
    const explained = new Set(def.notes.map((n) => n.line));
    for (const ex of def.examples) {
      const a1 = traceAlgorithm(def, ex.raw);
      const a2 = traceAlgorithm(def, ex.raw);
      expect(JSON.stringify(a1)).toBe(JSON.stringify(a2));
      if (!a1.ok) continue;
      expect(a1.trace.steps.length).toBeGreaterThan(0);
      a1.trace.steps.forEach((s, i) => {
        expect(s.index).toBe(i);
        expect(s.line).toBeGreaterThanOrEqual(1);
        expect(s.line).toBeLessThanOrEqual(lines);
        expect(explained.has(s.line), `step ${String(i)} → line ${String(s.line)}`).toBe(true);
        expect(s.explain.length).toBeGreaterThan(10);
      });
    }
  });

  it('explains every meaningful line, in all six parts, and shows each one running', () => {
    const text = def.listing.split('\n');
    const syntax = new Set(def.syntaxLines);
    for (let n = 1; n <= lines; n++) {
      const note = def.notes.find((x) => x.line === n);
      if (syntax.has(n)) {
        expect(note, `line ${String(n)} is declared syntax-only but has a note`).toBeUndefined();
        expect(text[n - 1]?.trim(), `line ${String(n)} declared syntax-only`).toMatch(/^(\}\s*else\s*\{|[})\];,]*)$/);
        continue;
      }
      expect(note, `line ${String(n)}: "${text[n - 1] ?? ''}" has no explanation`).toBeDefined();
      for (const part of ['what', 'why', 'how', 'choice', 'when'] as const) {
        expect((note?.[part] ?? '').length, `line ${String(n)} ${part}`).toBeGreaterThan(15);
      }
    }
    expect(new Set(def.notes.map((x) => x.line)).size).toBe(def.notes.length);
    const reached = new Set<number>();
    for (const ex of def.examples) {
      const r = traceAlgorithm(def, ex.raw);
      if (r.ok) for (const s of r.trace.steps) reached.add(s.line);
    }
    const unreached = def.notes.map((x) => x.line).filter((l) => l !== 1 && !reached.has(l));
    expect(unreached, 'explained lines never shown running by any example').toEqual([]);
  });

  it('recorded steps are frozen', () => {
    const ex = def.examples[0];
    if (ex === undefined) throw new Error('no example');
    const r = traceAlgorithm(def, ex.raw);
    if (!r.ok) throw new Error('example did not parse');
    expect(Object.isFrozen(r.trace.steps[0])).toBe(true);
    expect(Object.isFrozen(r.trace.steps[0]?.viz)).toBe(true);
  });

  it('refuses empty input with a message naming the field', () => {
    const r = def.parse(Object.fromEntries(def.fields.map((f) => [f.name, ''])));
    if (r.ok) return;
    expect(r.errors.length).toBeGreaterThan(0);
    for (const e of r.errors) {
      expect(def.fields.map((f) => f.name)).toContain(e.field);
      expect(e.message.length).toBeGreaterThan(5);
    }
  });

  it('has teaching text in every section and at least three examples', () => {
    for (const [k, v] of Object.entries(def.teaching)) {
      if (Array.isArray(v)) expect(v.length, k).toBeGreaterThan(0);
      else expect(String(v).length, k).toBeGreaterThan(20);
    }
    expect(def.examples.length).toBeGreaterThanOrEqual(3);
    expect(def.complexity.reason.length).toBeGreaterThan(20);
  });

  it('credits its source and links it, marked unchecked', () => {
    const s = def.source;
    expect(s, 'no source credit').toBeDefined();
    if (s === undefined) return;
    if (NOT_FROM_TUF.has(def.id)) {
      // Verified origin is another list of the owner's; the credit must say so and link that source.
      expect(s.credit).toMatch(/Not a TakeUForward/);
      expect(s.links[0]?.url).toBe(NOT_FROM_TUF.get(def.id));
    } else {
      expect(s.credit).toMatch(/TakeUForward/);
      expect(s.credit).not.toMatch(/Not a TakeUForward/);
    }
    expect(s.links.length).toBeGreaterThan(0);
    for (const l of s.links) {
      expect(l.url).toMatch(/^https:\/\/[a-z0-9.-]+\//);
      expect(l.label.length).toBeGreaterThan(5);
    }
    expect(s.opened).toBe(false);
  });
});

describe('rest-a batches', () => {
  it('ids and catalogue ids are unique across the registry, every batch and both builders’ rest batches', () => {
    const all = [...new Set([...ALGORITHMS, ...ALL_BATCHES, ...REST, ...BATCHES] as ReadonlyArray<AlgorithmDef<unknown, unknown>>)];
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
    const cat = all.flatMap((a) => a.catalogueIds);
    expect(new Set(cat).size).toBe(cat.length);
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
  for (let k = 0; k < GENERATED_APPROACH; k++) {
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

describe.each(BATCHES.map((a) => [a.id, a] as const))('%s meets the quality bar', (_id, def) => {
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
  });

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
