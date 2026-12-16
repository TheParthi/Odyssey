// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ATTEMPTS_KEY, loadAttempts, type AttemptRecord } from './model/attempts.js';
import { ATTEMPT_RECORDED_EVENT, recordAttempt } from './record.js';

const a: AttemptRecord = { studio: 'lld', problemId: 'lld-01', language: 'java', at: '2026-12-08T10:00:00.000Z', timeMs: 1000, hintsUsed: 0, verdict: 'failed', mode: 'timed' };

beforeEach(() => localStorage.clear());

describe('recordAttempt', () => {
  it('appends, persists and announces the record', () => {
    const seen = vi.fn();
    addEventListener(ATTEMPT_RECORDED_EVENT, (e) => seen((e as CustomEvent<AttemptRecord>).detail));
    expect(recordAttempt(a)).toBe('written');
    expect(recordAttempt({ ...a, verdict: 'passed' })).toBe('written');
    expect(loadAttempts().log.attempts.map((x) => x.verdict)).toEqual(['failed', 'passed']);
    expect(seen).toHaveBeenCalledTimes(2);
  });

  it('refuses, and leaves the stored value alone, when the history cannot be read', () => {
    localStorage.setItem(ATTEMPTS_KEY, '{"version":1,"attempts":"no"}');
    expect(recordAttempt(a)).toBe('refused');
    expect(localStorage.getItem(ATTEMPTS_KEY)).toBe('{"version":1,"attempts":"no"}');
  });
});
