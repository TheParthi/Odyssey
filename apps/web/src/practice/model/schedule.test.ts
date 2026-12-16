import { describe, expect, it } from 'vitest';
import type { AttemptRecord } from './attempts.js';
import { intervalDays, outcomeOf, revisionSchedule, splitByDue } from './schedule.js';

// Noon UTC keeps the local calendar date the same in every zone from UTC-11 to UTC+11.
const at = (day: string) => `${day}T12:00:00.000Z`;
const rec = (p: Partial<AttemptRecord> & { problemId: string; at: string }): AttemptRecord => ({
  studio: 'dsa',
  language: 'js',
  timeMs: 60_000,
  hintsUsed: 0,
  verdict: 'passed',
  mode: 'untimed',
  ...p,
});

describe('the plain revision schedule', () => {
  it('maps each outcome to its stated interval', () => {
    expect(intervalDays('failed', null)).toBe(1);
    expect(intervalDays('passed-with-hints', null)).toBe(3);
    expect(intervalDays('clean', null)).toBe(7);
    expect(intervalDays('clean', 'failed')).toBe(7);
    expect(intervalDays('clean', 'passed-with-hints')).toBe(7);
    expect(intervalDays('clean', 'clean')).toBe(21);
  });

  it('classifies an attempt from its verdict and hints, and skips unjudged ones', () => {
    expect(outcomeOf(rec({ problemId: 'a', at: at('2026-12-01'), verdict: 'failed', hintsUsed: 2 }))).toBe('failed');
    expect(outcomeOf(rec({ problemId: 'a', at: at('2026-12-01'), hintsUsed: 1 }))).toBe('passed-with-hints');
    expect(outcomeOf(rec({ problemId: 'a', at: at('2026-12-01') }))).toBe('clean');
    expect(outcomeOf(rec({ problemId: 'a', at: at('2026-12-01'), verdict: 'not-judged' }))).toBeNull();
  });

  it('schedules from the latest judged attempt per problem, across month ends', () => {
    const items = revisionSchedule([
      rec({ problemId: 'fail', at: at('2026-12-31'), verdict: 'failed' }),
      rec({ problemId: 'hint', at: at('2026-12-30'), hintsUsed: 3 }),
      rec({ problemId: 'clean', at: at('2026-12-01') }),
      rec({ problemId: 'twice', at: at('2026-11-01') }),
      rec({ problemId: 'twice', at: at('2026-11-20') }),
      // An unjudged attempt after a clean one does not move the schedule.
      rec({ problemId: 'clean', at: at('2026-12-05'), verdict: 'not-judged' }),
    ]);
    const due = Object.fromEntries(items.map((i) => [i.problemId, i.due]));
    expect(due).toEqual({ fail: '2027-01-01', hint: '2027-01-02', clean: '2026-12-08', twice: '2026-12-11' });
    expect(items.map((i) => i.problemId)).toEqual(['clean', 'twice', 'fail', 'hint']);
  });

  it('a fail after two clean passes resets to one day', () => {
    const [item] = revisionSchedule([
      rec({ problemId: 'x', at: at('2026-12-01') }),
      rec({ problemId: 'x', at: at('2026-12-02') }),
      rec({ problemId: 'x', at: at('2026-12-03'), verdict: 'failed' }),
    ]);
    expect(item?.due).toBe('2026-12-04');
  });

  it('keeps the same problem id in two studios apart, and can filter to one', () => {
    const all = [rec({ problemId: 'p', at: at('2026-12-01') }), rec({ problemId: 'p', studio: 'sql', at: at('2026-12-01'), verdict: 'failed' })];
    expect(revisionSchedule(all)).toHaveLength(2);
    expect(revisionSchedule(all, 'sql').map((i) => i.due)).toEqual(['2026-12-02']);
  });

  it('splits into due now (on or before today) and upcoming', () => {
    const items = revisionSchedule([
      rec({ problemId: 'late', at: at('2026-12-01'), verdict: 'failed' }),
      rec({ problemId: 'today', at: at('2026-12-07'), verdict: 'failed' }),
      rec({ problemId: 'later', at: at('2026-12-07') }),
    ]);
    const { due, upcoming } = splitByDue(items, '2026-12-08');
    expect(due.map((i) => i.problemId)).toEqual(['late', 'today']);
    expect(upcoming.map((i) => i.problemId)).toEqual(['later']);
  });
});
