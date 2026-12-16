import { describe, expect, it } from 'vitest';
import { ALGORITHMS } from '../algo/registry.js';
import { drawInterview, interviewStep, newInterview, postMortem, remainingMs, type InterviewEvent, type InterviewState, type PoolProblem } from './interview.js';
import { DAY_MS, nextDue, revisionQueue, scheduleOf } from './revision.js';

const MIN = 60_000;
const diffs = ['easy', 'medium', 'hard'] as const;
/** A pool built from the real bank: topic = engine family; difficulty assigned by index (the catalogue owns the real labels). */
const POOL: PoolProblem[] = ALGORITHMS.map((a, i) => ({ id: a.id, topics: [a.family], difficulty: diffs[i % 3] ?? 'easy' }));

const play = (s: InterviewState, es: ReadonlyArray<InterviewEvent>): InterviewState => es.reduce(interviewStep, s);

describe('drawInterview', () => {
  it('is seeded, distinct, honours topic and mix, and spreads across topics', () => {
    const req = { count: 6, topics: ['graph', 'dp'], mix: { easy: 2, medium: 2, hard: 2 }, seed: 7 };
    const a = drawInterview(POOL, req);
    const b = drawInterview(POOL, req);
    if (!a.ok || !b.ok) throw new Error('draw failed');
    expect(a.picks.map((p) => p.id)).toEqual(b.picks.map((p) => p.id));
    expect(new Set(a.picks.map((p) => p.id)).size).toBe(6);
    expect(a.picks.every((p) => p.topics.some((t) => t === 'graph' || t === 'dp'))).toBe(true);
    for (const d of diffs) expect(a.picks.filter((p) => p.difficulty === d)).toHaveLength(2);
    expect(new Set(a.picks.map((p) => p.topics[0])).size).toBe(2);
    const c = drawInterview(POOL, { ...req, seed: 8 });
    expect(c.ok && c.picks.map((p) => p.id).join() !== a.picks.map((p) => p.id).join()).toBe(true);
  });
  it('avoids recent problems while others remain, and says when it had to reuse', () => {
    const small: PoolProblem[] = ['a', 'b', 'c', 'd'].map((id) => ({ id, topics: ['x'], difficulty: 'easy' }));
    const r = drawInterview(small, { count: 2, seed: 1, avoid: ['a', 'b'] });
    expect(r.ok && r.picks.map((p) => p.id).sort()).toEqual(['c', 'd']);
    expect(r.ok && r.reusedAvoided).toBe(0);
    const r3 = drawInterview(small, { count: 3, seed: 1, avoid: ['a', 'b'] });
    expect(r3.ok && r3.reusedAvoided).toBe(1);
  });
  it('refuses plainly when the bank cannot meet the request', () => {
    const small: PoolProblem[] = [{ id: 'a', topics: ['x'], difficulty: 'easy' }];
    expect(drawInterview(small, { count: 2, seed: 1 })).toEqual({ ok: false, reason: 'asked for 2 any-difficulty problems, the bank has 1' });
    expect(drawInterview(small, { count: 1, seed: 1, mix: { hard: 1 } })).toMatchObject({ ok: false, reason: expect.stringContaining('the bank has 0') });
    expect(drawInterview(small, { count: 2, seed: 1, mix: { easy: 1 } })).toMatchObject({ ok: false, reason: 'the difficulty mix adds up to 1, not 2' });
    expect(drawInterview(small, { count: 0, seed: 1 }).ok).toBe(false);
  });
});

describe('interview timer', () => {
  const fresh = (): InterviewState => newInterview(['p1', 'p2', 'p3'], { limitMs: 45 * MIN, pauses: 1 });
  it('counts only running time, charges it to the open problem, and pauses only as allowed', () => {
    let s = play(fresh(), [{ type: 'start', now: 1000 }, { type: 'tick', now: 1000 + 5 * MIN }]);
    expect(remainingMs(s, 1000 + 5 * MIN)).toBe(40 * MIN);
    expect(remainingMs(s, 1000 + 6 * MIN)).toBe(39 * MIN);
    s = play(s, [{ type: 'pause', now: 1000 + 6 * MIN }]);
    expect(s.phase).toBe('paused');
    expect(remainingMs(s, 1000 + 60 * MIN)).toBe(39 * MIN);
    s = play(s, [{ type: 'resume', now: 1000 + 60 * MIN }, { type: 'pause', now: 1000 + 61 * MIN }]);
    expect(s.phase).toBe('running'); // no pauses left
    expect(s.problems[0]?.spentMs).toBe(7 * MIN);
    expect(s.problems.slice(1).every((p) => p.spentMs === 0)).toBe(true);
  });
  it('moves on after a pass, keeps the problem open after a fail, and finishes when all are solved', () => {
    let s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'submit', passed: false, now: 2 * MIN }]);
    expect(s.current).toBe(0);
    expect(s.problems[0]).toMatchObject({ state: 'open', submissions: 1 });
    s = play(s, [{ type: 'submit', passed: true, now: 4 * MIN }]);
    expect(s.current).toBe(1);
    expect(s.problems[0]).toMatchObject({ state: 'solved', submissions: 2, solvedAtMs: 4 * MIN, spentMs: 4 * MIN });
    s = play(s, [{ type: 'skip', now: 5 * MIN }]);
    expect(s.problems[1]?.state).toBe('skipped');
    expect(s.current).toBe(2);
    s = play(s, [{ type: 'submit', passed: true, now: 9 * MIN }, { type: 'submit', passed: true, now: 12 * MIN }]);
    expect(s.phase).toBe('finished');
    expect(s.finish).toBe('all-solved');
    expect(s.usedMs).toBe(12 * MIN);
    // A finished interview ignores every event.
    expect(interviewStep(s, { type: 'tick', now: 99 * MIN })).toBe(s);
  });
  it('stops exactly at the limit, however late the next event comes', () => {
    const s = play(fresh(), [{ type: 'start', now: 0 }, { type: 'open', index: 2, now: MIN }, { type: 'tick', now: 3 * 60 * MIN }]);
    expect(s.phase).toBe('finished');
    expect(s.finish).toBe('time-up');
    expect(s.usedMs).toBe(45 * MIN);
    expect(s.problems.map((p) => p.spentMs)).toEqual([MIN, 0, 44 * MIN]);
    expect(s.problems.map((p) => p.state)).toEqual(['skipped', 'skipped', 'skipped']);
  });
  it('ignores events that make no sense, returning the same state', () => {
    const s0 = fresh();
    expect(interviewStep(s0, { type: 'submit', passed: true, now: 0 })).toBe(s0);
    const s1 = play(s0, [{ type: 'start', now: 0 }]);
    expect(interviewStep(s1, { type: 'start', now: 5 })).toBe(s1);
    expect(play(s1, [{ type: 'open', index: 9, now: 0 }]).current).toBe(0);
    expect(() => newInterview([], { limitMs: 1 })).toThrow();
  });
});

describe('post-mortem', () => {
  it('names what happened to each problem and what to revise first', () => {
    const s = play(newInterview(['a', 'b', 'c', 'd'], { limitMs: 40 * MIN }), [
      { type: 'start', now: 0 },
      { type: 'submit', passed: true, now: 3 * MIN }, // a: fast (fair = 10 min)
      { type: 'submit', passed: false, now: 10 * MIN }, // b: wrong
      { type: 'skip', now: 11 * MIN },
      { type: 'submit', passed: true, now: 25 * MIN }, // c: slow (14 min), and suboptimal
      { type: 'tick', now: 50 * MIN }, // d open when time runs out, never submitted
    ]);
    const pm = postMortem(s, {
      a: { passed: 40, total: 40, failure: null },
      b: { passed: 31, total: 40, failure: 'wrong' },
      c: { passed: 40, total: 40, failure: null, slowerThanOptimal: true },
    });
    expect(pm.finish).toBe('time-up');
    expect(pm.solved).toBe(2);
    expect(pm.problems.map((p) => p.finding)).toEqual(['solved-fast', 'wrong-answer', 'solved-slowly', 'ran-out-of-time']);
    expect(pm.problems[2]?.suboptimal).toBe(true);
    expect(pm.problems[1]?.score).toEqual({ passed: 31, total: 40 });
    expect(pm.revise).toEqual(['d', 'b', 'c']);
  });
  it('is only written once the interview has finished', () => {
    expect(() => postMortem(newInterview(['a'], { limitMs: MIN }), {})).toThrow();
  });
  it('tells compile errors, crashes and time limits apart', () => {
    const s = play(newInterview(['x', 'y', 'z'], { limitMs: 30 * MIN }), [
      { type: 'start', now: 0 },
      { type: 'submit', passed: false, now: MIN },
      { type: 'skip', now: MIN },
      { type: 'submit', passed: false, now: 2 * MIN },
      { type: 'skip', now: 2 * MIN },
      { type: 'submit', passed: false, now: 3 * MIN },
      { type: 'end', now: 4 * MIN },
    ]);
    const pm = postMortem(s, { x: { passed: 0, total: 0, failure: 'compile-error' }, y: { passed: 3, total: 40, failure: 'error' }, z: { passed: 20, total: 40, failure: 'limit' } });
    expect(pm.finish).toBe('ended-early');
    expect(pm.problems.map((p) => p.finding)).toEqual(['did-not-compile', 'runtime-error', 'too-slow']);
  });
});

describe('revision queue', () => {
  const T0 = Date.UTC(2026, 11, 1, 9);
  it('grows the interval on passes (1, 3, then × ease) and resets it on a fail', () => {
    const at = (d: number, passed: boolean) => ({ at: T0 + d * DAY_MS, passed });
    expect(scheduleOf('p', [at(0, true)])).toMatchObject({ intervalDays: 1, streak: 1, ease: 2.6 });
    expect(scheduleOf('p', [at(0, true), at(1, true)])).toMatchObject({ intervalDays: 3, streak: 2 });
    expect(scheduleOf('p', [at(0, true), at(1, true), at(4, true)])).toMatchObject({ intervalDays: 8, streak: 3, ease: 2.8 });
    const lapsed = scheduleOf('p', [at(0, true), at(1, true), at(4, false)]);
    expect(lapsed).toMatchObject({ intervalDays: 1, streak: 0, lapses: 1, ease: 2.5 });
    expect(lapsed?.dueAt).toBe(T0 + 5 * DAY_MS);
    expect(scheduleOf('p', [])).toBeNull();
  });
  it('counts one review per day: the day ends on its last attempt, and only a first-try pass is clean', () => {
    const s = scheduleOf('p', [{ at: T0, passed: false }, { at: T0 + 3_600_000, passed: true }]);
    expect(s).toMatchObject({ reviews: 1, streak: 1, intervalDays: 1, ease: 2.35 });
    // The same two attempts either side of midnight are two reviews.
    const late = Date.UTC(2026, 11, 1, 23, 30);
    expect(scheduleOf('p', [{ at: late, passed: false }, { at: late + 3_600_000, passed: true }])?.reviews).toBe(2);
    // …unless the learner's clock is behind UTC enough to keep them on one day.
    expect(scheduleOf('p', [{ at: late, passed: false }, { at: late + 3_600_000, passed: true }], { tzOffsetMin: -120 })?.reviews).toBe(1);
  });
  it('queues what is due, never-passed first, then most overdue; says when the next one is due', () => {
    const h = {
      solidOld: [{ at: T0, passed: true }, { at: T0 + DAY_MS, passed: true }], // due T0 + 4d
      failed: [{ at: T0 + 5 * DAY_MS, passed: false }], // due T0 + 6d, never passed
      fresh: [{ at: T0 + 9 * DAY_MS, passed: true }], // due T0 + 10d
      lateOne: [{ at: T0 + 2 * DAY_MS, passed: true }], // due T0 + 3d
    };
    const now = T0 + 7 * DAY_MS;
    expect(revisionQueue(h, now).map((q) => q.schedule.id)).toEqual(['failed', 'lateOne', 'solidOld']);
    expect(revisionQueue(h, now, { limit: 1 }).map((q) => q.schedule.id)).toEqual(['failed']);
    expect(revisionQueue(h, now)[1]?.overdue).toBe(4);
    expect(nextDue(h, now)).toBe(T0 + 10 * DAY_MS);
  });
});
