// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptRecord } from '../practice/model/attempts.js';
import { wonDays } from '../profile/days.js';
import { ownTries, saveChoice } from '../share/choice.js';
import { claimTodaysFire, lightsToday } from './StreakFire.js';
import { streakWords } from './StreakParty.js';

const a = (problemId: string, verdict: AttemptRecord['verdict'], at = new Date(), by?: string): AttemptRecord => ({
  studio: 'sql', problemId, language: null, at: at.toISOString(), timeMs: 1, hintsUsed: 0, verdict, mode: 'untimed', ...(by === undefined ? {} : { by }),
});

describe('what lights the fire', () => {
  it('is the first problem solved today, and nothing else', () => {
    const lost = a('p1', 'failed');
    const first = a('p1', 'passed');
    const second = a('p2', 'passed');
    const old = a('p0', 'passed', new Date(Date.now() - 2 * 86_400_000));
    expect(lightsToday(lost, [lost])).toBe(false);
    expect(lightsToday(first, [old, lost, first])).toBe(true);
    expect(lightsToday(second, [first, second])).toBe(false);
    expect(lightsToday(old, [old])).toBe(false);
  });
  it('counts only days with a solved problem', () => {
    expect([...wonDays([a('p', 'failed', new Date(2026, 2, 1, 12)), a('p', 'passed', new Date(2026, 2, 2, 12))])]).toEqual(['2026-03-02']);
  });
});

it('plays once a day', () => {
  localStorage.clear();
  expect(claimTodaysFire()).toBe(true);
  expect(claimTodaysFire()).toBe(false);
  localStorage.setItem('odyssey:fire:here', '"2026-01-01"');
  expect(claimTodaysFire()).toBe(true);
});

describe('each person has their own streak', () => {
  beforeEach(() => localStorage.clear());
  it('even in one browser', () => {
    const list = [a('p1', 'passed'), a('p2', 'passed', new Date(), 'me'), a('p3', 'passed', new Date(), 'you')];
    const ids = (uid: string | null) => ownTries(list, uid).map((x) => x.problemId);
    expect(ids('me')).toEqual(['p1', 'p2']);
    saveChoice('you', { on: true, old: true });
    expect(ids('me')).toEqual(['p2']);
    expect(ids('you')).toEqual(['p1', 'p3']);
    expect(ids(null)).toEqual(['p1', 'p2', 'p3']);
  });
});

it('says something true at each length', () => {
  expect(streakWords(0, false)).toContain('light the fire');
  expect(streakWords(5, false)).toContain('keep it burning');
  expect(streakWords(1, true)).toContain('make it 2');
  expect(streakWords(7, true)).toContain('whole week');
  expect(streakWords(707, true)).toContain('make it 708');
});
