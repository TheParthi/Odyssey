import { describe, expect, it } from 'vitest';
import { findCycles, review } from '../design.js';
import { LLD_BANK as RAW, LLD_SOURCE_TEXT } from './index.js';
import type { LldProblem } from './types.js';

const BANK = RAW as unknown as ReadonlyArray<LldProblem>;

/**
 * Every built LLD problem is held to the same rules:
 *
 * - the reference classes really run: every case's script gives the expected output and every
 *   invalid script is refused with the promised message;
 * - every line the explanation quotes appears, in order, in the code that actually runs;
 * - the class diagram is well-formed (unique ids, references resolve, no dependency cycle) and
 *   names every entity, and the relationships connect entities that exist;
 * - none of the brief's parts is empty, and the problem is credited to its list row.
 *
 * These are machine checks of consistency. Whether the design teaches well needs a human.
 */
describe.each(BANK.map((p) => [p.id, p] as const))('%s', (_id, p) => {
  it('passes every case with the reference classes', () => {
    for (const c of p.cases) expect(p.simulate(c.input), c.name).toEqual(c.expected);
  });

  it('refuses every invalid script with the promised message', () => {
    for (const bad of p.invalid) expect(() => p.simulate(bad.input), bad.name).toThrow(bad.error);
  });

  it('has example, edge and failure cases, and its sample runs', () => {
    expect([...new Set(p.cases.map((c) => c.kind))].sort()).toEqual(['edge', 'example', 'failure']);
    expect(() => p.simulate(p.sample)).not.toThrow();
    expect(p.simulate(p.sample)).toEqual(p.simulate(p.sample));
  });

  it('explains lines that really exist, in order, above its spec object', () => {
    const whole = LLD_SOURCE_TEXT[p.id] ?? '';
    const specAt = whole.search(/\nexport const l\d{2}: LldProblem</);
    expect(specAt, 'spec object found').toBeGreaterThan(0);
    const text = whole.slice(0, specAt);
    let from = 0;
    for (const line of p.code) {
      const at = text.indexOf(line.src, from);
      expect(at, `"${line.src}" not found after offset ${String(from)} in ${p.id}`).toBeGreaterThanOrEqual(0);
      from = at + line.src.length;
      for (const part of [line.what, line.why, line.how]) expect(part.length).toBeGreaterThan(10);
    }
    expect(p.code.length).toBeGreaterThanOrEqual(5);
  });

  it('has a well-formed class diagram that matches its entities', () => {
    const ids = p.model.types.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of p.model.types) {
      for (const f of x.fields) if (f.type !== null) expect(ids, `${x.name}.${f.name}`).toContain(f.type);
      for (const par of x.parents) expect(ids, `${x.name} parent`).toContain(par);
      expect(x.methods.length, `${x.name} methods`).toBeGreaterThan(0);
    }
    expect(findCycles(p.model)).toEqual([]);
    const names = new Set(p.model.types.map((x) => x.name));
    for (const e of p.entities) expect(names.has(e.name), `entity ${e.name} in model`).toBe(true);
    const entityNames = new Set(p.entities.map((e) => e.name));
    for (const r of p.relationships) {
      expect(entityNames.has(r.from), `${r.from}`).toBe(true);
      expect(entityNames.has(r.to), `${r.to}`).toBe(true);
      expect(r.why.length).toBeGreaterThan(10);
    }
    // The review runs on the reference like on a learner's model; it must not crash.
    expect(review(p.model).metrics.length).toBe(p.model.types.length);
  });

  it('fills every part the brief asks for', () => {
    expect(p.statement.length).toBeGreaterThan(80);
    expect(p.functional.length).toBeGreaterThanOrEqual(3);
    expect(p.nonFunctional.length).toBeGreaterThanOrEqual(2);
    expect(p.clarifying.length).toBeGreaterThanOrEqual(3);
    expect(p.entities.length).toBeGreaterThanOrEqual(3);
    expect(p.relationships.length).toBeGreaterThanOrEqual(3);
    expect(p.patterns.length).toBeGreaterThanOrEqual(1);
    for (const x of p.patterns) expect(x.why.length).toBeGreaterThan(10);
    for (const l of [p.edgeCases, p.extensions, p.alternatives, p.tradeoffs, p.requirementChanges]) expect(l.length).toBeGreaterThanOrEqual(2);
    expect(p.invalid.length).toBeGreaterThanOrEqual(1);
    expect(p.hints.length).toBeGreaterThanOrEqual(3);
    expect(p.rubric.length).toBeGreaterThanOrEqual(4);
  });

  it('assessment answers are valid and cover more than one competency', () => {
    expect(p.assessment.length).toBeGreaterThanOrEqual(2);
    for (const q of p.assessment) {
      if (q.options !== undefined) {
        expect(typeof q.answer).toBe('number');
        expect(q.options[q.answer as number]).toBeDefined();
      } else expect(String(q.answer).length).toBeGreaterThan(10);
    }
    expect(new Set(p.assessment.map((q) => q.competency)).size).toBeGreaterThanOrEqual(2);
  });

  it('is credited to its list row and labelled honestly', () => {
    expect(p.id).toBe(`lld-${String(p.source.number).padStart(2, '0')}`);
    expect(p.credit.text).toContain(`"${p.source.title}"`);
    expect(p.credit.opened).toBe(false);
    expect(p.credit.basis).toBe('odyssey-own-design');
    expect(p.source.origin).toBe(p.source.number <= 34 ? 'owner-brief' : 'added-from-public-list');
    expect(p.credit.links.length).toBeGreaterThan(0);
    for (const l of p.credit.links) expect(l.url).toMatch(/^https:\/\//);
  });
});

describe('the LLD bank as a whole', () => {
  it('has unique ids in catalogue order', () => {
    const nums = BANK.map((p) => p.source.number);
    expect(new Set(nums).size).toBe(nums.length);
    expect([...nums].sort((a, b) => a - b)).toEqual(nums);
  });
});
