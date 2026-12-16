import { check, INTERVIEW_TARGETS, sdInterview, validateDesign, type Design } from '@odyssey/engine-sysdesign';
import { describe, expect, it } from 'vitest';
import { coach, type Advice } from './coach.js';
import { emptyDesign } from './edit.js';
import { closesLoop, join, putPart } from './parts.js';
import { nines, pct } from './verdicts.js';

const advise = (d: Design, starter: Design, id: string): Advice => {
  const t = INTERVIEW_TARGETS[id]!.targets;
  const v = validateDesign(d);
  return coach(d, starter, t, v, v.ok ? check(d, t) : null);
};

describe('the studio guide', () => {
  it('asks for the first part, then for a connection, in that order', () => {
    const p = sdInterview.INTERVIEW[0]!;
    let d = emptyDesign(p.architecture, INTERVIEW_TARGETS[p.id]!.targets.peakRps);
    expect(advise(d, p.architecture, p.id).say).toContain('Add the first part');
    d = putPart(d, p.architecture, 'load-balancer', null).design;
    expect(advise(d, p.architecture, p.id).say).toMatch(/^Connect /);
  });

  for (const p of sdInterview.INTERVIEW) {
    it(`${p.id}: a design built part by part on an empty board reaches every goal by following the guide`, () => {
      const starter = p.architecture;
      const targets = INTERVIEW_TARGETS[p.id]!.targets;
      let d = emptyDesign(starter, targets.peakRps);
      const is = new Map([[starter.entry, d.entry]]);
      for (const c of starter.components) {
        if (c.id === starter.entry) continue;
        const r = putPart(d, starter, c.kind, null);
        d = r.design;
        is.set(c.id, r.id);
      }
      for (const l of starter.links) d = join(d, starter, is.get(l.from)!, is.get(l.to)!);
      const said: string[] = [];
      for (let i = 0; i < 80; i++) {
        const a = advise(d, starter, p.id);
        said.push(a.say);
        expect(`${a.say} ${a.why}`).not.toMatch(/undefined|NaN|Infinity|unbounded/);
        if (a.fix === undefined) break;
        d = a.fix.design;
      }
      expect(said.at(-1)).toBe('Your design meets every goal.');
      expect(check(d, targets).verdicts.filter((v) => v.status === 'not-met')).toEqual([]);
    });
  }

  it('a worker can stand in for an app server, at this problem’s own work time', () => {
    const p = sdInterview.INTERVIEW.find((x) => x.id === 'sdi-08')!;
    const t = INTERVIEW_TARGETS['sdi-08']!.targets;
    let d = emptyDesign(p.architecture, t.peakRps);
    let from = d.entry;
    for (const kind of ['gateway', 'queue', 'worker', 'database'] as const) {
      const r = putPart(d, p.architecture, kind, from);
      [d, from] = [r.design, r.id];
    }
    for (let i = 0; i < 40; i++) {
      const a = advise(d, p.architecture, p.id);
      if (a.fix === undefined) break;
      d = a.fix.design;
    }
    expect(advise(d, p.architecture, p.id).tone).toBe('done');
  });

  it('writes whole percentages whole', () => {
    expect([pct(0.8, 0), pct(1, 0), pct(0.1, 0), pct(0.995), pct(0.5), nines(0.9999)]).toEqual(['80%', '100%', '10%', '99.5%', '50%', '99.99%']);
  });

  it('sees a loop before it is made', () => {
    const p = sdInterview.INTERVIEW[0]!;
    let d = emptyDesign(p.architecture, 100);
    const a = putPart(d, p.architecture, 'service', d.entry);
    const b = putPart(a.design, p.architecture, 'database', a.id);
    d = b.design;
    expect(closesLoop(d, b.id, a.id)).toBe(true);
    expect(closesLoop(d, d.entry, b.id)).toBe(false);
  });
});
