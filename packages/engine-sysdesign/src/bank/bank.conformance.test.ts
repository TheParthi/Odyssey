import { describe, expect, it } from 'vitest';
import { BANK as RAW_BANK, SOURCE_TEXT } from './index.js';
import { Recorder, run, type BankProblem } from './types.js';

const BANK = RAW_BANK as unknown as ReadonlyArray<BankProblem>;

/**
 * Every built problem is held to the same rules (System Design brief §5, §6, §13):
 *
 * - the reference solution really runs and passes every case, and refuses every invalid input;
 * - a run records steps (the trace the studio plays), and the same input gives the same trace;
 * - every line the explanation quotes appears, in order, in the file that actually runs —
 *   so an explanation cannot describe code that is not there;
 * - none of the 19 parts is empty, hints come in at least three steps, and every problem is
 *   credited with its source row and labelled as interpreted from a title.
 *
 * These are machine checks of consistency, not a review of teaching quality: that still needs
 * a human, and the bank's status says so.
 */

const sameValue = (p: BankProblem, a: unknown, b: unknown): boolean => {
  if (p.equal !== undefined) return (p.equal as (x: unknown, y: unknown) => boolean)(a, b);
  try {
    expect(a).toEqual(b);
    return true;
  } catch {
    return false;
  }
};

describe.each(BANK.map((p) => [p.id, p] as const))('%s', (_id, p) => {
  it('passes every case with the reference solution', () => {
    for (const c of p.cases) {
      const out = p.solve(c.input, new Recorder());
      expect(sameValue(p, out, c.expected), `${c.name}: got ${JSON.stringify(out)}, expected ${JSON.stringify(c.expected)}`).toBe(true);
    }
  });

  it('refuses every invalid input with the promised message', () => {
    for (const bad of p.invalid) expect(() => p.solve(bad.input, new Recorder()), bad.name).toThrow(bad.error);
  });

  it('has example, edge and failure cases', () => {
    const kinds = new Set(p.cases.map((c) => c.kind));
    expect([...kinds].sort()).toEqual(['edge', 'example', 'failure']);
  });

  it('records a trace, and the same input gives the same trace', () => {
    const a = run(p, p.sample);
    const b = run(p, p.sample);
    expect(a.steps.length).toBeGreaterThan(0);
    expect(b).toEqual(a);
    for (const s of a.steps) expect(s.note.length).toBeGreaterThan(0);
  });

  it('explains lines that really exist, in order, in its own source file', () => {
    const whole = SOURCE_TEXT[p.id] ?? '';
    expect(whole.length, 'source text listed').toBeGreaterThan(0);
    // Search only the code above the problem's spec object: the spec quotes every line in its
    // own `src` strings, so searching the whole file would always succeed.
    const specAt = whole.search(/\nexport const p\d{3}: BankProblem</);
    expect(specAt, 'spec object found').toBeGreaterThan(0);
    const text = whole.slice(0, specAt);
    let from = 0;
    for (const line of p.code) {
      const at = text.indexOf(line.src, from);
      expect(at, `"${line.src}" not found after offset ${String(from)} in ${p.id}'s file`).toBeGreaterThanOrEqual(0);
      from = at + line.src.length;
      for (const part of [line.what, line.why, line.how]) expect(part.length).toBeGreaterThan(10);
    }
    expect(p.code.length).toBeGreaterThanOrEqual(4);
  });

  it('fills all nineteen parts', () => {
    const lists = [p.requirements, p.constraints, p.concepts, p.prerequisites, p.algorithm, p.pseudocode, p.failureScenarios, p.alternatives, p.mistakes, p.practice, p.assessment];
    for (const l of lists) expect(l.length).toBeGreaterThan(0);
    for (const s of [p.statement, p.scenario, p.input, p.output, p.intuition, p.complexity.time, p.complexity.space]) expect(s.trim().length).toBeGreaterThan(0);
    expect(p.hints.length).toBeGreaterThanOrEqual(3);
  });

  it('assessment answers are valid and cover more than one competency', () => {
    for (const q of p.assessment) {
      if (q.options !== undefined) {
        expect(typeof q.answer).toBe('number');
        expect(q.options[q.answer as number]).toBeDefined();
      } else expect(String(q.answer).length).toBeGreaterThan(10);
    }
    expect(new Set(p.assessment.map((q) => q.competency)).size).toBeGreaterThanOrEqual(2);
  });

  it('is credited to its checklist row and labelled honestly', () => {
    expect(p.id).toBe(`sd-${String(p.source.number).padStart(3, '0')}`);
    expect(p.credit.text).toContain(`"${p.source.title}"`);
    expect(p.credit.text).toContain(`problem ${String(p.source.number)} `);
    expect(p.credit.opened).toBe(false);
    if (p.source.access === 'free') expect(p.credit.statementBasis).toBe('interpreted-from-title');
    else {
      // Owner rule 2026-12-07: Premium rows are Odyssey originals inspired by the topic, never versions of the locked text.
      expect(p.credit.statementBasis).toBe('odyssey-original-inspired-by-topic');
      expect(p.credit.text.startsWith(`Odyssey original — inspired by the topic of AlgoMaster #${String(p.source.number)},`)).toBe(true);
      expect(p.credit.links.some((l) => l.relation === 'same-title')).toBe(false);
    }
    expect(p.credit.links.length).toBeGreaterThan(0);
    for (const l of p.credit.links) expect(l.url).toMatch(/^https:\/\//);
  });
});

describe('the bank as a whole', () => {
  it('has unique ids, and labels every Premium-marked row as an Odyssey original', () => {
    expect(new Set(BANK.map((p) => p.id)).size).toBe(BANK.length);
    // Owner rule 2026-12-07 (revised the same day): Premium rows are built as Odyssey originals.
    for (const p of BANK) {
      const original = p.credit.statementBasis === 'odyssey-original-inspired-by-topic';
      expect(original, p.id).toBe(p.source.access === 'premium');
    }
  });
});
