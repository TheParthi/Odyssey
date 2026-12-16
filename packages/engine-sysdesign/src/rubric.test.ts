/**
 * S-5 proof. The model answer of each of the 18 prompts, entered as a learner's answer, has no
 * computed section `not-met`; each planted mistake, applied to every prompt where it applies, is
 * reported `not-met` in the right section with what it saw; an empty answer is all `missing`.
 */

import { describe, expect, it } from 'vitest';
import { INTERVIEW } from './interview/index.js';
import { INTERVIEW_TARGETS, type PromptTargets } from './interview/targets.js';
import type { InterviewPrompt } from './interview/types.js';
import { modelAnswer, rubricReport, type SdAnswer } from './rubric.js';
import { evaluate } from './evaluate.js';

const T = (p: InterviewPrompt): PromptTargets => {
  const t = INTERVIEW_TARGETS[p.id];
  if (t === undefined) throw new Error(`no targets for ${p.id}`);
  return t;
};
const section = (p: InterviewPrompt, a: SdAnswer, n: number) => {
  const s = rubricReport(p, T(p), a).sections.find((x) => x.n === n);
  if (s === undefined) throw new Error(`no section ${String(n)}`);
  return s;
};

describe('the model answer of every prompt passes every computed check', () => {
  for (const p of INTERVIEW)
    it(p.id, () => {
      const r = rubricReport(p, T(p), modelAnswer(p, T(p)));
      expect(r.sections.map((s) => s.n)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
      const failed = r.sections.filter((s) => s.status === 'not-met').map((s) => `§${String(s.n)}: ${s.checks.filter((c) => c.status === 'not-met').map((c) => c.saw).join(' | ')}`);
      expect(failed).toEqual([]);
      expect(r.counts.missing).toBe(0);
      for (const n of [5, 6, 7, 8, 9]) expect(section(p, modelAnswer(p, T(p)), n).status, `§${String(n)}`).toBe('met');
      for (const s of r.sections) expect(s.couldNotCheck.length).toBeGreaterThan(20);
    });
});

describe('an empty answer is missing everywhere except the self-rating', () => {
  it('sdi-01', () => {
    const p = INTERVIEW[0] as InterviewPrompt;
    const r = rubricReport(p, T(p), {});
    expect(r.counts).toEqual({ met: 0, 'not-met': 0, note: 0, missing: 17, self: 1 });
  });
});

interface Plant {
  readonly name: string;
  readonly section: number;
  /** null when it does not apply to this prompt. */
  readonly apply: (a: SdAnswer, p: InterviewPrompt) => SdAnswer | null;
}

const PLANTS: ReadonlyArray<Plant> = [
  { name: 'average rate off by ×10', section: 5, apply: (a) => ({ ...a, capacity: { ...a.capacity, averageRps: (a.capacity?.averageRps ?? 0) * 10 } }) },
  // Not a mistake where the prompt's own peak factor is 1 (steady traffic), so it does not apply there.
  { name: 'peak factor forgotten (peak = average)', section: 5, apply: (a, p) => (p.capacity.input.peakFactor === 1 ? null : { ...a, capacity: { ...a.capacity, peakRps: a.capacity?.averageRps ?? 0 } }) },
  // Not applicable where a request stores nothing (0 bytes).
  { name: 'daily storage off by ×1000', section: 5, apply: (a, p) => (p.capacity.input.bytesPerRequest === 0 ? null : { ...a, capacity: { ...a.capacity, dailyStorageBytes: p.capacity.input.users * p.capacity.input.requestsPerUserPerDay * p.capacity.input.bytesPerRequest * 1000 } }) },
  { name: 'a stated latency misread ×10', section: 3, apply: (a) => (a.nonFunctional?.latencyMs === undefined ? null : { ...a, nonFunctional: { ...a.nonFunctional, latencyMs: a.nonFunctional.latencyMs * 10 } }) },
  { name: 'an endpoint with no method', section: 6, apply: (a) => ({ ...a, api: [...(a.api ?? []), { method: ' ', path: '/x', purpose: 'x' }] }) },
  { name: 'a path without a leading slash', section: 6, apply: (a) => ({ ...a, api: [...(a.api ?? []), { method: 'GET', path: 'items', purpose: 'list items' }] }) },
  { name: 'the same endpoint twice', section: 6, apply: (a) => ({ ...a, api: [...(a.api ?? []), ...(a.api ?? []).slice(0, 1)] }) },
  { name: 'an entity with no fields', section: 7, apply: (a) => ({ ...a, dataModel: [...(a.dataModel ?? []), { entity: 'ghost', fields: [], store: 'somewhere' }] }) },
  {
    name: 'an entity stored in a service',
    section: 7,
    apply: (a) => {
      const svc = a.design?.components.find((c) => c.kind === 'service');
      return svc === undefined ? null : { ...a, dataModel: (a.dataModel ?? []).map((d, i) => (i === 0 ? { ...d, storeComponent: svc.id } : d)) };
    },
  },
  { name: "the prompt's broken variant as the design", section: 8, apply: (a, p) => ({ ...a, design: T(p).brokenVariant.design }) },
  { name: 'a link to a component that does not exist', section: 8, apply: (a) => (a.design === undefined ? null : { ...a, design: { ...a.design, links: [...a.design.links, { from: a.design.entry, to: 'ghost' }] } }) },
  { name: 'a component without a responsibility', section: 9, apply: (a) => ({ ...a, components: (a.components ?? []).slice(1) }) },
  {
    name: 'a flow through a link the design does not have',
    section: 11,
    apply: (a) => {
      const d = a.design;
      const last = d?.links[d.links.length - 1];
      return d === undefined || last === undefined ? null : { ...a, flows: [...(a.flows ?? []), { name: 'backwards', steps: ['x'], path: [last.to, d.entry] }] };
    },
  },
  {
    name: 'one instance of a component on the request path',
    section: 13,
    apply: (a, p) => {
      const d = a.design;
      if (d === undefined) return null;
      // Pick a component every request passes through (reach 1 on the synchronous path), other than the client.
      const e = evaluate({ ...d, arrivalRate: T(p).targets.peakRps });
      const target = d.components.find((c) => c.kind !== 'client' && c.replicas > 1 && (e.components.find((x) => x.id === c.id)?.reach ?? 0) >= 1);
      return target === undefined ? null : { ...a, design: { ...d, components: d.components.map((c) => (c.id === target.id ? { ...c, replicas: 1 } : c)) } };
    },
  },
];

describe('each planted mistake is reported not-met, in its section, on every prompt it applies to', () => {
  const tally = { applied: 0, caught: 0 };
  for (const plant of PLANTS)
    it(`${plant.name} → §${String(plant.section)}`, () => {
      let applied = 0;
      for (const p of INTERVIEW) {
        const a = plant.apply(modelAnswer(p, T(p)), p);
        if (a === null) continue;
        applied += 1;
        const s = section(p, a, plant.section);
        expect(s.status, `${p.id}: ${plant.name}`).toBe('not-met');
        expect(s.checks.find((c) => c.status === 'not-met')?.saw.length ?? 0).toBeGreaterThan(15);
        tally.applied += 1;
        tally.caught += 1;
      }
      expect(applied, 'applies to at least one prompt').toBeGreaterThan(0);
    });
  it('reports the tally', () => {
    console.log(`S-5 planted mistakes: ${String(PLANTS.length)} kinds, applied ${String(tally.applied)} times, caught ${String(tally.caught)}`);
    expect(tally.caught).toBe(tally.applied);
  });
});
