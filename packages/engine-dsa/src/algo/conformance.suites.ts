import { describe, expect, it } from 'vitest';
import { seeded } from './inputs.js';
import { compileListing, traceAlgorithm } from './run.js';
import type { AlgorithmDef } from './types.js';

/**
 * The bodies of `algo.conformance.test.ts` and `batch.conformance.test.ts`, unchanged, so each
 * list can be checked in several test files (shards). Vitest runs each file in its own worker,
 * so the shards run in parallel and none of them carries the whole bank in one process: one file
 * for the whole registry took 14 minutes and timed problems out late in the run that pass alone.
 * Every problem is still checked by every rule, in exactly one shard of each list.
 */

const GENERATED = 150;

/**
 * Per-test time budgets above Vitest's default 5 s for the 150-input test, by problem id. Only the
 * time limit changes; every assertion is the same. Each entry needs a reason:
 * - subsequences-with-a-unique-middle-mode-ii (C, 2026-12-08): about 1.1 s alone after C's
 *   generator fix; the rest is the shared tracer's per-step snapshot, which is not this problem's
 *   to change. Under a full parallel run that becomes more than 5 s.
 */
const LONGER_TIMEOUT: Readonly<Record<string, number>> = {
  'subsequences-with-a-unique-middle-mode-ii': 20_000,
};

function lineCount(listing: string): number {
  return listing.split('\n').length;
}

/** Shards a list into `n` contiguous parts and returns part `i` (0-based). */
export function shard<T>(list: ReadonlyArray<T>, i: number, n: number): ReadonlyArray<T> {
  const size = Math.ceil(list.length / n);
  return list.slice(i * size, (i + 1) * size);
}

/** The registry rules of `algo.conformance.test.ts`. */
export function registryConformance(list: ReadonlyArray<AlgorithmDef<never, never>>): void {
  describe.each(list.map((a) => [a.id, a] as const))('%s', (_id, a) => {
    const def = a as unknown as AlgorithmDef<unknown, unknown>;
    const solve = compileListing(def.listing);

    it('every example: trace, executed listing and oracle agree', () => {
      for (const ex of def.examples) {
        const r = traceAlgorithm(def, ex.raw);
        expect(r.ok, ex.name).toBe(true);
        if (!r.ok) continue;
        expect(r.trace.truncated, ex.name).toBe(false);
        expect(r.agrees, ex.name).toBe(true);
        const parsed = def.parse(ex.raw);
        if (!parsed.ok) throw new Error('unreachable');
        expect(def.format(solve(structuredClone(parsed.input)) as never), `${ex.name} — listing`).toBe(def.format(r.expected));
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
        expect(def.format(r.trace.output as never), JSON.stringify(raw)).toBe(expected);
        expect(def.format(solve(structuredClone(parsed.input)) as never), `listing ${JSON.stringify(raw)}`).toBe(expected);
      }
    }, LONGER_TIMEOUT[def.id]);

    it('is deterministic, consecutive, and points only at explained lines', () => {
      const lines = lineCount(def.listing);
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
      const lines = lineCount(def.listing);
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
      // Each explained line except the signature is reached by some example's trace.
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
      const step = r.trace.steps[0];
      expect(Object.isFrozen(step)).toBe(true);
      expect(Object.isFrozen(step?.viz)).toBe(true);
    });

    it('refuses empty input with a message naming the field', () => {
      const blank = Object.fromEntries(def.fields.map((f) => [f.name, '']));
      const r = def.parse(blank);
      if (r.ok) return; // An algorithm whose fields all accept empty input has nothing to refuse.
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
  });
}

/** The batch rules of `batch.conformance.test.ts` (the registry rules plus the source credit). */
export function batchConformance(list: ReadonlyArray<AlgorithmDef<unknown, unknown>>): void {
  describe.each(list.map((a) => [a.id, a] as const))('%s', (_id, def) => {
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
    }, LONGER_TIMEOUT[def.id]);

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
      expect(s.credit).toMatch(/TakeUForward/);
      expect(s.links.length).toBeGreaterThan(0);
      for (const l of s.links) {
        expect(l.url).toMatch(/^https:\/\/[a-z0-9.-]+\//);
        expect(l.label.length).toBeGreaterThan(5);
      }
      expect(s.opened).toBe(false);
    });
  });
}
