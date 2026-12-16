import { sdInterview } from '@odyssey/engine-sysdesign';
import { describe, expect, it } from 'vitest';
import { FIRST } from './first.js';
import { SECOND } from './second.js';
import { columnsOf, solutionView } from './solutionView.js';
import { THIRD } from './third.js';

const ALL = { ...FIRST, ...SECOND, ...THIRD };
const prompts = (Object.values(sdInterview).find((v) => Array.isArray(v) && v.length === 18) ?? []) as ReadonlyArray<sdInterview.InterviewPrompt>;

describe('the finished designs', () => {
  it('has one for each of the 18 prompts', () => {
    expect(prompts).toHaveLength(18);
    expect(Object.keys(ALL).sort()).toEqual(prompts.map((p) => p.id).sort());
  });

  it.each(prompts.map((p) => [p.source.title, p] as const))('%s: explains every part and tells at least two stories that use them all', (_, p) => {
    const sol = ALL[p.id]!;
    const ids = Object.keys(sol.parts);
    // Every part of the design is explained, and nothing is explained that is neither in it nor marked as outside it.
    expect(ids.filter((id) => sol.parts[id]!.outsideAfter === undefined).sort()).toEqual(p.architecture.components.map((c) => c.id).sort());
    expect(columnsOf(p.architecture, sol).flat().sort()).toEqual([...ids].sort());
    for (const x of Object.values(sol.parts)) {
      expect(x.name.length, x.name).toBeLessThanOrEqual(20);
      expect(x.does.length).toBeGreaterThan(20);
      expect(x.without.length).toBeGreaterThan(15);
    }
    expect(sol.runs.length).toBeGreaterThanOrEqual(2);
    const seen = new Set<string>();
    for (const r of sol.runs) {
      for (const st of r.steps) {
        for (const id of [st.from, st.to ?? st.from, ...Object.keys(st.holds)]) expect(ids, `${r.name}: ${id}`).toContain(id);
        seen.add(st.from).add(st.to ?? st.from);
        expect(st.what, r.name).not.toBe('');
        expect(st.carries.length, st.carries).toBeLessThanOrEqual(24);
        expect(st.from).not.toBe(st.to);
        for (const rows of Object.values(st.holds)) for (const t of rows) expect(t.length, t).toBeLessThanOrEqual(26);
      }
      for (const id of Object.keys(r.start)) expect(ids).toContain(id);
    }
    const never = ids.filter((id) => !seen.has(id));
    // A part that no story reaches would be explained and never shown at work.
    expect(never).toEqual([]);
  });

  it('draws the whole design first, then one picture for each step, with what each part holds', () => {
    const p = prompts.find((x) => x.id === 'sdi-02')!;
    const view = solutionView(p.architecture, ALL['sdi-02']!, ALL['sdi-02']!.runs[0]!);
    expect(view.frames).toHaveLength(ALL['sdi-02']!.runs[0]!.steps.length + 1);
    expect(view.frames[3]!.summary).toContain('Delivery queue has Shoe shop: order 71, Toy shop: order 71');
    expect(view.frames[3]!.summary).not.toContain('Event intake has');
    expect(view.frames.at(-1)!.summary).toContain('Delivery log has Shoe shop, try 1: 200');
  });
});
