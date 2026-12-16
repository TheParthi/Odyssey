// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import type { AttemptRecord } from '../practice/model/attempts.js';
import { submittedWords } from '../app/DayTip.js';
import { longestStreak, perDay, problemsPerDay } from './days.js';
import { EMPTY, decodeProfile, readBasics, readLink, readPhone, readProfile, saveProfile, studyLine } from './model.js';

describe('a phone number', () => {
  it('reads an Indian mobile however it is written', () => {
    for (const t of ['9876543210', '98765 43210', '098765-43210', '+91 98765 43210', '919876543210']) expect(readPhone(t)).toBe('+91 98765 43210');
  });
  it('takes another country with its code, and nothing else', () => {
    expect(readPhone('+44 20 7946 0958')).toBe('+442079460958');
    for (const t of ['', '12345', '1234567890', '98765432101', '+91 12345 67890', 'abcdefghij']) expect(readPhone(t)).toBeNull();
  });
});

describe('a link', () => {
  it('takes a user name for a known site, or the whole address', () => {
    expect(readLink('@asha', 'github.com/')).toBe('https://github.com/asha');
    expect(readLink('https://github.com/asha/', 'github.com/')).toBe('https://github.com/asha');
    expect(readLink('in.linkedin.com/in/asha', 'linkedin.com/in/')).toBe('https://in.linkedin.com/in/asha');
    expect(readLink('asha.dev')).toBe('https://asha.dev');
    expect(readLink('')).toBe('');
  });
  it('refuses another site, and anything that is not a web address', () => {
    expect(readLink('https://evil.example/asha', 'github.com/')).toBeNull();
    expect(readLink('https://notgithub.com/asha', 'github.com/')).toBeNull();
    for (const t of ['javascript:alert(1)', 'data:text/html,x', 'plain words here', 'localhost']) expect(readLink(t)).toBeNull();
  });
});

describe('the answers every account gives', () => {
  const ok = { status: 'college', college: ' Anna University ', year: '3rd year', phone: '9876543210' };
  it('tidies good ones', () => {
    expect(readBasics(ok)).toEqual({ status: 'college', college: 'Anna University', year: '3rd year', phone: '+91 98765 43210' });
    expect(readBasics({ ...ok, status: 'other', college: '' })).toMatchObject({ college: '', year: '' });
  });
  it('names the first one that is wrong', () => {
    expect(readBasics({ ...ok, status: '' })).toMatchObject({ field: 'status' });
    expect(readBasics({ ...ok, college: ' ' })).toMatchObject({ field: 'college' });
    expect(readBasics({ ...ok, year: '2026' })).toMatchObject({ field: 'year' });
    expect(readBasics({ ...ok, status: 'fresher', year: '3rd year' })).toMatchObject({ field: 'year' });
    expect(readBasics({ ...ok, status: 'working', year: '1900' })).toMatchObject({ field: 'year' });
    expect(readBasics({ ...ok, phone: '1' })).toMatchObject({ field: 'phone' });
  });
  it('says where somebody is in one line', () => {
    expect(studyLine({ ...EMPTY, college: 'PSG Tech', year: '3rd year' })).toBe('3rd year, PSG Tech');
    expect(studyLine({ ...EMPTY, status: 'fresher', college: 'PSG Tech', year: '2026' })).toBe('Fresher, PSG Tech, finished 2026');
  });
});

describe('what is kept', () => {
  beforeEach(() => localStorage.clear());
  it('is one profile for each account in this browser', () => {
    expect(readProfile('a')).toBeNull();
    expect(saveProfile('a', { ...EMPTY, college: 'A' })).toBe(true);
    expect(readProfile('a')?.college).toBe('A');
    expect(readProfile('b')).toBeNull();
  });
  it('reads damaged data as no profile, and drops fields of the wrong kind', () => {
    localStorage.setItem('odyssey:profile:a', '{"status":"nonsense"}');
    expect(readProfile('a')).toBeNull();
    expect(decodeProfile({ status: 'college', college: 4, skills: ['Java', 7] })).toMatchObject({ value: { college: '', skills: ['Java'] } });
  });
});

describe('days', () => {
  const at = (y: number, m: number, d: number, h = 12) => ({ at: new Date(y, m - 1, d, h).toISOString() }) as AttemptRecord;
  it('counts attempts by the learner’s own calendar day', () => {
    expect([...perDay([at(2026, 3, 1, 0), at(2026, 3, 1, 23), at(2026, 3, 2)])]).toEqual([
      ['2026-03-01', 2],
      ['2026-03-02', 1],
    ]);
  });
  it('counts different problems apart from submissions, and says both when they differ', () => {
    const a = (problemId: string) => ({ ...at(2026, 3, 1), studio: 'sql', problemId }) as AttemptRecord;
    expect(problemsPerDay([a('p1'), a('p1'), a('p2')]).get('2026-03-01')).toBe(2);
    expect(submittedWords(0)).toBe('Nothing submitted');
    expect(submittedWords(1, 1)).toBe('1 problem submitted');
    expect(submittedWords(3, 2)).toBe('2 problems, 3 submissions');
    expect(submittedWords(1)).toBe('1 submission');
  });
  it('finds the longest run, across a month end, in any order', () => {
    expect(longestStreak(new Map())).toBe(0);
    expect(longestStreak(perDay([at(2026, 3, 2), at(2026, 2, 27), at(2026, 3, 1), at(2026, 2, 28), at(2026, 3, 9), at(2026, 3, 10)]))).toBe(4);
  });
});
