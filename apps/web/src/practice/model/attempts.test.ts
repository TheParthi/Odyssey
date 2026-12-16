// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  ATTEMPTS_KEY,
  MAX_ATTEMPTS,
  countsByStudio,
  decodeAttempts,
  lastAttempted,
  loadAttempts,
  nextRecommended,
  saveAttempts,
  streakDays,
  withAttempt,
  EMPTY_LOG,
  type AttemptRecord,
} from './attempts.js';

const rec = (p: Partial<AttemptRecord> = {}): AttemptRecord => ({
  studio: 'dsa',
  problemId: 'two-sum',
  language: 'js',
  at: '2026-12-08T10:00:00.000Z',
  timeMs: 90_000,
  hintsUsed: 0,
  verdict: 'passed',
  mode: 'untimed',
  ...p,
});

beforeEach(() => localStorage.clear());

describe('attempt store: versioning and corruption', () => {
  it('reports a first visit as empty', () => {
    expect(loadAttempts().kind).toBe('empty');
  });

  it('round-trips a saved log', () => {
    const log = withAttempt(EMPTY_LOG, rec());
    expect(saveAttempts(log)).toBe('written');
    const back = loadAttempts();
    expect(back.kind).toBe('restored');
    expect(back.log.attempts).toEqual([rec()]);
  });

  it('treats unparseable JSON as unreadable, and leaves it in place', () => {
    localStorage.setItem(ATTEMPTS_KEY, '{not json');
    const l = loadAttempts();
    expect(l.kind).toBe('unreadable');
    expect(l.log.attempts).toEqual([]);
    expect(localStorage.getItem(ATTEMPTS_KEY)).toBe('{not json');
  });

  it.each([
    ['a bare array', []],
    ['no version', { attempts: [] }],
    ['no attempts list', { version: 1 }],
    ['an unknown studio', { version: 1, attempts: [{ ...rec(), studio: 'chess' }] }],
    ['a negative time', { version: 1, attempts: [{ ...rec(), timeMs: -1 }] }],
    ['an unknown verdict', { version: 1, attempts: [{ ...rec(), verdict: 'great' }] }],
    ['an unreadable date', { version: 1, attempts: [{ ...rec(), at: 'yesterday' }] }],
    ['fractional hints', { version: 1, attempts: [{ ...rec(), hintsUsed: 1.5 }] }],
  ])('rejects %s with a reason', (_name, raw) => {
    const r = decodeAttempts(raw);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.why.length).toBeGreaterThan(0);
  });

  it('says plainly when a newer build wrote the history, instead of calling it damage', () => {
    const r = decodeAttempts({ version: 2, attempts: [] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.why).toMatch(/newer version/);
  });

  it('keeps at most MAX_ATTEMPTS, dropping the oldest', () => {
    let log = EMPTY_LOG;
    for (let i = 0; i < MAX_ATTEMPTS + 3; i++) log = withAttempt(log, rec({ problemId: `p${String(i)}` }));
    expect(log.attempts).toHaveLength(MAX_ATTEMPTS);
    expect(log.attempts[0]?.problemId).toBe('p3');
  });
});

describe('selectors', () => {
  const log = [
    rec({ problemId: 'a', at: '2026-12-01T10:00:00.000Z', verdict: 'failed' }),
    rec({ problemId: 'a', at: '2026-12-02T10:00:00.000Z' }),
    rec({ problemId: 'b', at: '2026-12-03T10:00:00.000Z', verdict: 'failed' }),
    rec({ studio: 'sql', problemId: 'q1', at: '2026-12-04T10:00:00.000Z', language: null }),
  ];

  it('counts attempts, problems tried and problems passed per studio', () => {
    const c = countsByStudio(log);
    expect(c.dsa).toEqual({ attempts: 3, problemsTried: 2, problemsPassed: 1 });
    expect(c.sql).toEqual({ attempts: 1, problemsTried: 1, problemsPassed: 1 });
    expect(c.lld).toEqual({ attempts: 0, problemsTried: 0, problemsPassed: 0 });
  });

  it('finds the last attempt overall and per studio', () => {
    expect(lastAttempted(log)?.problemId).toBe('q1');
    expect(lastAttempted(log, 'dsa')?.problemId).toBe('b');
    expect(lastAttempted(log, 'lld')).toBeNull();
  });

  it('recommends the first unpassed problem in the caller’s catalogue order, never inventing one', () => {
    expect(nextRecommended(log, 'dsa', ['a', 'b', 'c'])).toBe('b');
    expect(nextRecommended(log, 'dsa', ['c', 'a'])).toBe('c');
    expect(nextRecommended(log, 'dsa', ['a'])).toBeNull();
    expect(nextRecommended(log, 'dsa', [])).toBeNull();
    // A pass in another studio does not count.
    expect(nextRecommended(log, 'dsa', ['q1'])).toBe('q1');
  });

  it('counts a streak of local days ending today or yesterday', () => {
    const day = (d: number, h = 12) => new Date(2026, 11, d, h).toISOString();
    const days = [6, 7, 8].map((d) => rec({ at: day(d) }));
    expect(streakDays(days, new Date(2026, 11, 8, 20))).toBe(3);
    // Today has no attempt yet: the streak still stands through yesterday.
    expect(streakDays(days, new Date(2026, 11, 9, 8))).toBe(3);
    expect(streakDays(days, new Date(2026, 11, 10, 8))).toBe(0);
    expect(streakDays([rec({ at: day(8, 0) }), rec({ at: day(8, 23) })], new Date(2026, 11, 8, 23))).toBe(1);
    expect(streakDays([], new Date())).toBe(0);
    // A day with only failed tries does not count, and breaks the run.
    expect(streakDays([rec({ at: day(6) }), rec({ at: day(7), verdict: 'failed' }), rec({ at: day(8) })], new Date(2026, 11, 8, 20))).toBe(1);
  });
});
