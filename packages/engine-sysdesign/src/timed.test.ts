/**
 * S-7 proof: the phase plan of all 18 prompts, every transition of the timer machine (with time
 * injected), pause accounting, overrun without skipping, JSON round-trip, and a summary built
 * only from real check() / rubricReport() results.
 */

import { describe, expect, it } from 'vitest';
import { check } from './check.js';
import { INTERVIEW } from './interview/index.js';
import { INTERVIEW_TARGETS } from './interview/targets.js';
import { modelAnswer, rubricReport } from './rubric.js';
import { DEFAULT_MINUTES, newTimedSession, parseTimed, PHASE_ORDER, phasePlan, serializeTimed, timedStep, timedSummary, timedView, type TimedEvent, type TimedState } from './timed.js';

const MIN = 60_000;
const fresh = (id = 'sdi-01'): TimedState => {
  const s = newTimedSession(id);
  if (s === undefined) throw new Error('no session');
  return s;
};
const play = (s: TimedState, events: ReadonlyArray<TimedEvent>): TimedState => events.reduce((st, e) => {
  const r = timedStep(st, e);
  if (!r.ok) throw new Error(`refused ${e.type}: ${r.reason ?? ''}`);
  return r.state;
}, s);

describe('phasePlan', () => {
  it('covers all 18 prompts, each summing to its total of 45 minutes, in order', () => {
    expect(INTERVIEW).toHaveLength(18);
    for (const p of INTERVIEW) {
      const plan = phasePlan(p.id);
      expect(plan, p.id).toBeDefined();
      if (plan === undefined) continue;
      expect(plan.phases.map((x) => x.id)).toEqual(PHASE_ORDER);
      expect(plan.phases.reduce((a, x) => a + x.minutes, 0)).toBe(plan.totalMinutes);
      expect(plan.totalMinutes).toBe(45);
      for (const ph of plan.phases) expect(ph.minutes).toBeGreaterThan(0);
    }
  });
  it('uses 5/5/20/15 unless a stated reason is given', () => {
    let adjusted = 0;
    for (const p of INTERVIEW) {
      const plan = phasePlan(p.id);
      if (plan === undefined) throw new Error(p.id);
      const mins = Object.fromEntries(plan.phases.map((x) => [x.id, x.minutes]));
      if (plan.adjustment === null) expect(mins).toEqual(DEFAULT_MINUTES);
      else {
        adjusted++;
        expect(plan.adjustment.length).toBeGreaterThan(20);
        expect(mins).not.toEqual(DEFAULT_MINUTES);
      }
    }
    expect(adjusted).toBe(3);
  });
  it('maps every rubric section 1..18 to exactly one phase', () => {
    const plan = phasePlan('sdi-01');
    const all = plan?.phases.flatMap((p) => p.rubricSections) ?? [];
    expect([...all].sort((a, b) => a - b)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });
  it('returns undefined for an unknown prompt', () => {
    expect(phasePlan('nope')).toBeUndefined();
    expect(newTimedSession('nope')).toBeUndefined();
  });
});

describe('timedStep transitions', () => {
  it('starts idle with planned times from the plan', () => {
    const s = fresh('sdi-03');
    expect(s.status).toBe('idle');
    expect(s.phases.map((p) => p.plannedMs)).toEqual([5 * MIN, 5 * MIN, 15 * MIN, 20 * MIN]);
    expect(s.plannedTotalMs).toBe(45 * MIN);
  });
  it('idle: only start is accepted', () => {
    const s = fresh();
    for (const type of ['tick', 'pause', 'resume', 'advance', 'finish', 'end'] as const) {
      const r = timedStep(s, { type, now: 10 });
      expect(r.ok).toBe(false);
      expect(r.state).toBe(s);
      expect(r.reason).toBeTruthy();
    }
    const r = timedStep(s, { type: 'start', now: 1000 });
    expect(r.ok).toBe(true);
    expect(r.state.status).toBe('running');
    expect(r.state.startedAt).toBe(1000);
  });
  it('running: tick charges time to the current phase; start and resume are refused', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'tick', now: 2 * MIN }]);
    expect(s.phases[0]?.elapsedMs).toBe(2 * MIN);
    expect(s.totalMs).toBe(2 * MIN);
    for (const type of ['start', 'resume'] as const) {
      const r = timedStep(s, { type, now: 3 * MIN });
      expect(r.ok).toBe(false);
      expect(r.state).toBe(s);
    }
  });
  it('advance moves to the next phase and charges the earlier phase up to that moment', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'advance', now: 4 * MIN }, { type: 'tick', now: 6 * MIN }]);
    expect(s.current).toBe(1);
    expect(s.phases[0]?.elapsedMs).toBe(4 * MIN);
    expect(s.phases[1]?.elapsedMs).toBe(2 * MIN);
  });
  it('advance on the last phase is refused; finish there is completed', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'advance', now: 1 }, { type: 'advance', now: 2 }, { type: 'advance', now: 3 }]);
    expect(s.current).toBe(3);
    const r = timedStep(s, { type: 'advance', now: 4 });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
    const f = timedStep(s, { type: 'finish', now: 10 });
    expect(f.state.status).toBe('finished');
    expect(f.state.finish).toBe('completed');
    expect(f.state.finishedAt).toBe(10);
    expect(f.state.totalMs).toBe(10);
  });
  it('finish before the last phase is ended-early; `end` is the same event', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }]);
    expect(timedStep(s, { type: 'finish', now: 5 }).state.finish).toBe('ended-early');
    expect(timedStep(s, { type: 'end', now: 5 }).state.finish).toBe('ended-early');
  });
  it('finished: every event is refused', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'finish', now: 5 }]);
    for (const type of ['start', 'tick', 'pause', 'resume', 'advance', 'finish'] as const) {
      const r = timedStep(s, { type, now: 9 });
      expect(r.ok).toBe(false);
      expect(r.state).toBe(s);
    }
  });
  it('refuses an event without a finite time', () => {
    const s = fresh();
    const r = timedStep(s, { type: 'start', now: Number.NaN });
    expect(r.ok).toBe(false);
    expect(r.state).toBe(s);
  });
  it('time going backwards charges nothing', () => {
    const s = play(fresh(), [{ type: 'start', now: 1000 }, { type: 'tick', now: 500 }]);
    expect(s.totalMs).toBe(0);
    expect(play(s, [{ type: 'tick', now: 1500 }]).totalMs).toBe(500);
  });
});

describe('pause accounting', () => {
  it('paused time is not charged to any phase and is counted separately', () => {
    const s = play(fresh(), [
      { type: 'start', now: 0 },
      { type: 'pause', now: 1 * MIN },
      { type: 'tick', now: 3 * MIN },
      { type: 'resume', now: 11 * MIN },
      { type: 'tick', now: 12 * MIN },
    ]);
    expect(s.status).toBe('running');
    expect(s.phases[0]?.elapsedMs).toBe(2 * MIN);
    expect(s.totalMs).toBe(2 * MIN);
    expect(s.pausedMs).toBe(10 * MIN);
    expect(s.pauses).toBe(1);
  });
  it('while paused: pause, start, advance refused; tick accepted and unchanged; finish counts the pause', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'pause', now: 100 }]);
    expect(s.status).toBe('paused');
    for (const type of ['pause', 'start', 'advance'] as const) {
      const r = timedStep(s, { type, now: 200 });
      expect(r.ok).toBe(false);
      expect(r.state).toBe(s);
    }
    const t = timedStep(s, { type: 'tick', now: 500 });
    expect(t.ok).toBe(true);
    expect(t.state).toBe(s);
    const f = timedStep(s, { type: 'finish', now: 400 }).state;
    expect(f.status).toBe('finished');
    expect(f.pausedMs).toBe(300);
    expect(f.totalMs).toBe(100);
  });
  it('timedView does not move time while paused', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'pause', now: MIN }]);
    expect(timedView(s, 50 * MIN).totalMs).toBe(MIN);
    expect(timedView(s, 50 * MIN).phaseRemainingMs).toBe(4 * MIN);
  });
});

describe('overrun', () => {
  it('a phase past its plan turns overrun, keeps counting and is never skipped', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'tick', now: 5 * MIN }]);
    expect(s.status).toBe('running');
    expect(s.phases[0]?.overrun).toBe(false);
    const o = play(s, [{ type: 'tick', now: 5 * MIN + 1 }]);
    expect(o.status).toBe('overrun');
    expect(o.current).toBe(0);
    const later = play(o, [{ type: 'tick', now: 30 * MIN }]);
    expect(later.status).toBe('overrun');
    expect(later.current).toBe(0);
    expect(later.phases[0]?.elapsedMs).toBe(30 * MIN);
  });
  it('the overrun flag stays on the phase; the next phase starts running', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'tick', now: 6 * MIN }, { type: 'advance', now: 7 * MIN }]);
    expect(s.status).toBe('running');
    expect(s.phases[0]?.overrun).toBe(true);
    expect(s.phases[0]?.elapsedMs).toBe(7 * MIN);
    expect(s.phases[1]?.overrun).toBe(false);
  });
  it('advance from overrun is accepted, as are pause and resume (back to overrun)', () => {
    const o = play(fresh(), [{ type: 'start', now: 0 }, { type: 'tick', now: 6 * MIN }]);
    const p = play(o, [{ type: 'pause', now: 7 * MIN }]);
    expect(p.status).toBe('paused');
    expect(play(p, [{ type: 'resume', now: 8 * MIN }]).status).toBe('overrun');
    expect(timedStep(o, { type: 'advance', now: 7 * MIN }).ok).toBe(true);
  });
  it('overrun is detected on advance itself if the last stretch crossed the plan', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'advance', now: 6 * MIN }]);
    expect(s.phases[0]?.overrun).toBe(true);
  });
  it('timedView reports overrun at a later time without changing the state', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }]);
    const v = timedView(s, 6 * MIN);
    expect(v.overrun).toBe(true);
    expect(v.phaseRemainingMs).toBe(0);
    expect(s.status).toBe('running');
  });
});

describe('serialization', () => {
  it('round-trips through JSON at every stage and keeps stepping identically', () => {
    const events: TimedEvent[] = [
      { type: 'start', now: 0 },
      { type: 'tick', now: 3 * MIN },
      { type: 'pause', now: 4 * MIN },
      { type: 'resume', now: 6 * MIN },
      { type: 'advance', now: 9 * MIN },
      { type: 'advance', now: 15 * MIN },
      { type: 'tick', now: 40 * MIN },
      { type: 'advance', now: 41 * MIN },
      { type: 'finish', now: 50 * MIN },
    ];
    let a = fresh('sdi-11');
    let b = fresh('sdi-11');
    for (const e of events) {
      a = timedStep(a, e).state;
      const parsed = parseTimed(serializeTimed(b));
      if (!parsed.ok) throw new Error(parsed.reason);
      b = timedStep(parsed.state, e).state;
      expect(b).toEqual(a);
    }
    const final = parseTimed(serializeTimed(a));
    expect(final.ok && final.state).toEqual(a);
  });
  it('rejects malformed input without throwing', () => {
    const good = JSON.parse(serializeTimed(fresh())) as Record<string, unknown>;
    const bad = [
      'not json',
      'null',
      JSON.stringify({ ...good, kind: 'other' }),
      JSON.stringify({ ...good, promptId: 'nope' }),
      JSON.stringify({ ...good, status: 'flying' }),
      JSON.stringify({ ...good, phases: [] }),
      JSON.stringify({ ...good, current: 9 }),
      JSON.stringify({ ...good, totalMs: -1 }),
      JSON.stringify({ ...good, finish: 'won' }),
    ];
    for (const j of bad) expect(parseTimed(j).ok, j.slice(0, 40)).toBe(false);
  });
});

describe('timedSummary uses only real results', () => {
  const p = INTERVIEW[0];
  if (p === undefined) throw new Error('no prompt');
  const t = INTERVIEW_TARGETS[p.id];
  if (t === undefined) throw new Error('no targets');
  const done = play(fresh(p.id), [{ type: 'start', now: 0 }, { type: 'advance', now: 4 * MIN }, { type: 'advance', now: 10 * MIN }, { type: 'advance', now: 30 * MIN }, { type: 'finish', now: 44 * MIN }]);

  it('with nothing submitted: both not checked, times still reported, no score field', () => {
    const s = timedSummary(done);
    expect(s.check).toEqual({ checked: false, reason: 'no design was submitted' });
    expect(s.rubric).toEqual({ checked: false, reason: 'no answer was submitted' });
    expect(s.phases.map((x) => x.elapsedMs)).toEqual([4 * MIN, 6 * MIN, 20 * MIN, 14 * MIN]);
    expect(s.phases[1]?.overrun).toBe(true);
    for (const ph of s.phases) expect(ph.rubric).toEqual({ checked: false, reason: 'no answer was submitted' });
    expect(JSON.stringify(s)).not.toMatch(/score/i);
  });
  it('with the model answer: check and rubric equal the real functions’ output', () => {
    const answer = modelAnswer(p, t);
    const s = timedSummary(done, { answer });
    if (!s.check.checked || !s.rubric.checked) throw new Error('expected checked');
    const real = rubricReport(p, t, answer);
    expect(s.rubric.sections).toEqual(real.sections);
    expect(s.rubric.counts).toEqual(real.counts);
    const design = answer.design;
    if (design === undefined) throw new Error('model answer has a design');
    expect(s.check.verdicts).toEqual(check(design, t.targets).verdicts);
    const perPhase = s.phases.flatMap((x) => (Array.isArray(x.rubric) ? x.rubric : []));
    expect(perPhase).toHaveLength(18);
  });
  it('an invalid design is reported as not checked with the validator’s reason', () => {
    const s = timedSummary(done, { design: { entry: 'ghost', arrivalRate: 1, components: [], links: [] } });
    expect(s.check.checked).toBe(false);
    if (!s.check.checked) expect(s.check.reason).toMatch(/cannot be evaluated/);
    expect(s.rubric.checked).toBe(false);
  });
  it('a summary for an unfinished session still reports only computed things', () => {
    const s = timedSummary(fresh(p.id));
    expect(s.status).toBe('idle');
    expect(s.totalMs).toBe(0);
    expect(s.check.checked).toBe(false);
  });
});
