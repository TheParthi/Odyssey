// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveAttempts, streakDays, type AttemptRecord } from '../practice/model/attempts.js';
import { currentStreak, longestStreak, perDay } from '../profile/days.js';
import { readChoice, saveChoice, theirs, unnamedTries } from './choice.js';
import { EMPTY_SUMMARY, decodeSummary, encodeSummary, lastActive, merge, parseSummary, summarise } from './model.js';

const noon = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12).toISOString();
const a = (problemId: string, at: string, verdict: AttemptRecord['verdict'] = 'passed', by?: string): AttemptRecord => ({
  studio: 'sql',
  problemId,
  language: 'sql',
  at,
  timeMs: 5,
  hintsUsed: 2,
  verdict,
  mode: 'untimed',
  ...(by === undefined ? {} : { by }),
});

describe('the summary', () => {
  const s = summarise([a('p1', noon(2026, 3, 1), 'failed'), a('p1', noon(2026, 3, 2)), a('p2', noon(2026, 3, 2), 'failed')], { studio: 'sql', lesson: 'problem-p3', at: noon(2026, 3, 4) });

  it('holds days, problems passed, the last try at each problem and the last place, and nothing else', () => {
    expect(s).toEqual({
      days: { '2026-03-01': 1, '2026-03-02': 2 },
      won: ['2026-03-02'],
      solved: { sql: ['p1'] },
      recent: [
        { studio: 'sql', problem: 'p1', at: noon(2026, 3, 2), verdict: 'passed' },
        { studio: 'sql', problem: 'p2', at: noon(2026, 3, 2), verdict: 'failed' },
      ],
      opened: { studio: 'sql', lesson: 'problem-p3', at: noon(2026, 3, 4) },
    });
    expect(lastActive(s)).toBe(noon(2026, 3, 4));
    expect(lastActive(EMPTY_SUMMARY)).toBeNull();
  });

  it('comes back the same from its text, and the same facts always make the same text', () => {
    expect(parseSummary(encodeSummary(s))).toEqual(s);
    expect(encodeSummary(merge(s, s))).toBe(encodeSummary(s));
  });

  it('joins two browsers without counting a day twice or losing either', () => {
    const other = summarise([a('p1', noon(2026, 3, 2)), a('p9', noon(2026, 3, 5))], null);
    const both = merge(s, other);
    expect(both.days).toEqual({ '2026-03-01': 1, '2026-03-02': 2, '2026-03-05': 1 });
    expect(both.solved).toEqual({ sql: ['p1', 'p9'] });
    expect(both.recent[0]?.problem).toBe('p9');
    expect(both.opened).toEqual(s.opened);
    expect(encodeSummary(merge(other, s))).toBe(encodeSummary(both));
  });

  it('refuses text that is not a summary, and drops parts that are wrong', () => {
    for (const t of ['', 'x', '[]', '{}', '{"v":2}', '{"v":1,"off":"2026-03-01T00:00:00.000Z"}']) expect(parseSummary(t)).toBeNull();
    expect(
      decodeSummary({ v: 1, days: { '2026-03-01': 2, soon: 4, '2026-03-02': -1, '2026-03-03': 'x' }, won: ['2026-03-01', 'soon', 4], solved: { sql: ['p1', 7, ''] }, recent: [{ studio: 'sql', problem: 'p', at: 'never', verdict: 'passed' }], opened: { studio: 'sql' } }),
    ).toEqual({ ok: true, value: { days: { '2026-03-01': 2 }, won: ['2026-03-01'], solved: { sql: ['p1'] }, recent: [], opened: null } });
  });

  it('keeps a bounded size', () => {
    const many = summarise(Array.from({ length: 2000 }, (_, i) => a(`p${String(i)}`, new Date(2020, 0, 1 + i, 12).toISOString())), null);
    expect(Object.keys(many.days)).toHaveLength(730);
    expect(many.recent).toHaveLength(12);
    expect(encodeSummary(many).length).toBeLessThan(200_000);
  });
});

it('counts the streak from days alone exactly as from the tries', () => {
  const tries = [a('x', noon(2026, 2, 27)), a('x', noon(2026, 2, 28)), a('x', noon(2026, 3, 1)), a('x', noon(2026, 3, 1))];
  for (const now of [new Date(2026, 2, 1, 9), new Date(2026, 2, 2, 9), new Date(2026, 2, 3, 9), new Date(2026, 1, 28, 9)]) {
    expect(currentStreak(perDay(tries), now)).toBe(streakDays(tries, now));
  }
  expect(longestStreak(perDay(tries))).toBe(3);
});

describe('whose tries they are', () => {
  beforeEach(() => localStorage.clear());

  it('counts only this account’s, and those with no name only if they said so', () => {
    const list = [a('p1', noon(2026, 3, 1)), a('p2', noon(2026, 3, 1), 'passed', 'me'), a('p3', noon(2026, 3, 1), 'passed', 'other')];
    const ids = (old: boolean) => theirs(list, 'me', { old }).map((x) => x.problemId);
    expect(ids(false)).toEqual(['p2']);
    expect(ids(true)).toEqual(['p1', 'p2']);
  });

  it('lets one account only take the tries with no name', () => {
    saveAttempts({ version: 1, attempts: [a('p1', noon(2026, 3, 1)), a('p2', noon(2026, 3, 1), 'passed', 'other')] });
    expect(unnamedTries()).toBe(1);
    expect(readChoice('me')).toBeNull();
    saveChoice('me', { on: true, old: true });
    expect(readChoice('me')).toMatchObject({ on: true, old: true });
    expect(readChoice('other')).toBeNull();
    expect(unnamedTries()).toBe(0);
  });
});

describe('sending', () => {
  const calls: Array<{ method: string; url: string; body: string }> = [];
  let kept: string | null = null;
  const load = async () => {
    vi.resetModules();
    for (const n of ['API_KEY', 'AUTH_DOMAIN', 'PROJECT_ID', 'APP_ID']) vi.stubEnv(`VITE_FIREBASE_${n}`, 'p');
    vi.doMock('../account/session.js', () => ({ loadClient: () => Promise.resolve({ token: () => Promise.resolve('t') }), currentUid: () => null }));
    return import('./send.js');
  };
  beforeEach(() => {
    localStorage.clear();
    calls.length = 0;
    kept = null;
    vi.stubGlobal('fetch', (url: string, init: RequestInit) => {
      const body = typeof init.body === 'string' ? init.body : '';
      calls.push({ method: init.method ?? '', url, body });
      if (init.method === 'PATCH') kept = body;
      return Promise.resolve(new Response(kept ?? '{}', { status: init.method === 'GET' && kept === null ? 404 : 200 }));
    });
    saveAttempts({ version: 1, attempts: [a('p1', noon(2026, 3, 1), 'passed', 'me')] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.doUnmock('../account/session.js');
  });

  it('makes no request without a yes', async () => {
    const { sendSummary } = await load();
    await sendSummary('me', null);
    saveChoice('me', { on: false, old: false });
    await sendSummary('me', null);
    expect(calls).toEqual([]);
  });

  it('sends to that person’s own document, and not again when nothing changed', async () => {
    const { sendSummary } = await load();
    saveChoice('me', { on: true, old: false });
    await sendSummary('me', null);
    await sendSummary('me', null);
    expect(calls.map((c) => c.method)).toEqual(['GET', 'PATCH', 'GET']);
    expect(new Set(calls.map((c) => c.url))).toEqual(new Set(['https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/summaries/me']));
    expect(calls[1]?.body).not.toMatch(/timeMs|hintsUsed|language/);
  });

  it('stops in every browser after a later no, and starts again after a later yes', async () => {
    const { sendSummary } = await load();
    const off = JSON.stringify({ fields: { data: { stringValue: '{"v":1,"off":"2026-03-02T00:00:00.000Z"}' } } });
    kept = off;
    saveChoice('me', { on: true, old: false, at: '2026-03-01T00:00:00.000Z' });
    await sendSummary('me', null);
    expect(kept).toBe(off);
    expect(readChoice('me')).toMatchObject({ on: false, cleared: true });
    saveChoice('me', { on: true, old: false, at: '2026-03-03T00:00:00.000Z' });
    await sendSummary('me', null);
    expect(kept).toContain('p1');
  });

  it('never lets a summary on its way outlive the request that removes it', async () => {
    const { removeSummary, sendSummary } = await load();
    saveChoice('me', { on: true, old: false });
    const sent = sendSummary('me', null);
    saveChoice('me', { on: false, old: false });
    await Promise.all([sent, removeSummary('me')]);
    expect(kept).toContain('off');
    expect(kept).not.toContain('p1');
  });
});
