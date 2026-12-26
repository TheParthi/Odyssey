import { describe, expect, it } from 'vitest';
import { EMPTY_BANK, type BankState, type Submission } from '../../studios/dsa/bank/bankStore.js';
import type { AttemptRecord } from '../../practice/model/attempts.js';
import { EMPTY as EMPTY_PROFILE, type Profile } from '../../profile/model.js';
import { attemptsOf, attemptsText, digestOf, fp, isMerged, merge, ownAttempts, readable, savedAtOf, withOwnAttempts } from './merge.js';

const bank = (over: Partial<BankState> = {}): string => JSON.stringify({ ...EMPTY_BANK, ...over });
const bankOf = (text: string | null | undefined): BankState => JSON.parse(text ?? 'null') as BankState;
const sub = (n: number, code = `print(${String(n)})`): Submission => ({ at: new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString(), lang: 'python', verdict: 'accepted', passed: 3, total: 3, code });
const long = (word: string): string => `${word} `.repeat(12).trim();

describe('a fingerprint', () => {
  it('is the same for the same text and different for another', () => {
    expect(fp('select 1')).toBe(fp('select 1'));
    expect(fp('select 1')).not.toBe(fp('select 2'));
    expect(fp('')).not.toBe(fp(' '));
  });

  it('tells apart texts that differ only in the order of their letters', () => {
    expect(fp('ab')).not.toBe(fp('ba'));
  });
});

describe('the problem bank, merged three ways', () => {
  it('keeps a tick made on each of two devices', () => {
    const base = digestOf('bank', bank({ done: ['a'] }));
    const m = merge('bank', bank({ done: ['a', 'b'] }), bank({ done: ['a', 'c'] }), base);
    expect(bankOf(m?.value).done).toEqual(['a', 'b', 'c']);
    expect(m?.lossy).toBe(false);
  });

  it('does not bring back a tick the other device took away', () => {
    const base = digestOf('bank', bank({ done: ['a', 'b'] }));
    const m = merge('bank', bank({ done: ['a', 'b'], bookmarked: ['x'] }), bank({ done: ['a'] }), base);
    expect(bankOf(m?.value).done).toEqual(['a']);
    expect(bankOf(m?.value).bookmarked).toEqual(['x']);
  });

  it('does not bring back a tick taken away here', () => {
    const base = digestOf('bank', bank({ done: ['a', 'b'] }));
    const m = merge('bank', bank({ done: ['a'] }), bank({ done: ['a', 'b'], bookmarked: ['y'] }), base);
    expect(bankOf(m?.value).done).toEqual(['a']);
    expect(bankOf(m?.value).bookmarked).toEqual(['y']);
  });

  it('keeps what either side has when nothing is remembered of the last agreement', () => {
    const m = merge('bank', bank({ done: ['a'], code: { p: 'mine' } }), bank({ done: ['b'], code: { q: 'theirs' } }), undefined);
    expect(bankOf(m?.value).done).toEqual(['a', 'b']);
    expect(bankOf(m?.value).code).toEqual({ p: 'mine', q: 'theirs' });
    expect(m?.lossy).toBe(false);
  });

  it('takes the program changed on the other device when this one left it alone', () => {
    const base = digestOf('bank', bank({ code: { p: long('old') } }));
    const m = merge('bank', bank({ code: { p: long('old') }, done: ['a'] }), bank({ code: { p: long('theirs') } }), base);
    expect(bankOf(m?.value).code).toEqual({ p: long('theirs') });
    expect(m?.lossy).toBe(false);
  });

  it('keeps the program changed here when the other device left it alone', () => {
    const base = digestOf('bank', bank({ code: { p: long('old') } }));
    const m = merge('bank', bank({ code: { p: long('mine') } }), bank({ code: { p: long('old') }, done: ['a'] }), base);
    expect(bankOf(m?.value).code).toEqual({ p: long('mine') });
    expect(m?.lossy).toBe(false);
  });

  it('keeps this browser\'s program when both changed it, and says the other was replaced', () => {
    const base = digestOf('bank', bank({ code: { p: long('old') } }));
    const m = merge('bank', bank({ code: { p: long('mine') } }), bank({ code: { p: long('theirs') } }), base);
    expect(bankOf(m?.value).code).toEqual({ p: long('mine') });
    expect(m?.lossy).toBe(true);
  });

  it('keeps a program edited here although the other device removed it', () => {
    const base = digestOf('bank', bank({ code: { p: 'v1' } }));
    const m = merge('bank', bank({ code: { p: 'v2' } }), bank({ done: ['a'] }), base);
    expect(bankOf(m?.value).code).toEqual({ p: 'v2' });
  });

  it('takes the review schedule that is further along', () => {
    const m = merge('bank', bank({ revision: { a: '2027-01-10#2', b: '2027-01-10#2' } }), bank({ revision: { a: '2027-01-05#3', b: '2027-01-12#2' } }), undefined);
    expect(bankOf(m?.value).revision).toEqual({ a: '2027-01-05#3', b: '2027-01-12#2' });
    expect(m?.lossy).toBe(false);
  });

  it('takes the later pass and the higher hint count', () => {
    const m = merge('bank', bank({ passed: { a: '2026-12-01T10:00:00.000Z' }, hints: { a: 1, b: 4 } }), bank({ passed: { a: '2026-12-02T10:00:00.000Z' }, hints: { a: 3, b: 2 } }), undefined);
    expect(bankOf(m?.value).passed).toEqual({ a: '2026-12-02T10:00:00.000Z' });
    expect(bankOf(m?.value).hints).toEqual({ a: 3, b: 4 });
    expect(m?.lossy).toBe(false);
  });

  it('unites the submissions of both devices, oldest first, without repeating one', () => {
    const m = merge('bank', bank({ submissions: { p: [sub(1), sub(3)] } }), bank({ submissions: { p: [sub(1), sub(2)], q: [sub(4)] } }), undefined);
    expect(bankOf(m?.value).submissions).toEqual({ p: [sub(1), sub(2), sub(3)], q: [sub(4)] });
  });

  it('keeps the newest twenty submissions of a problem and two hundred in all', () => {
    const many = (from: number, n: number): Submission[] => Array.from({ length: n }, (_, i) => sub(from + i));
    const m = merge('bank', bank({ submissions: { p: many(0, 20) } }), bank({ submissions: { p: many(10, 20) } }), undefined);
    expect(bankOf(m?.value).submissions['p']).toEqual(many(10, 20));

    const wide = (from: number): Record<string, Submission[]> => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`k${String(i)}`, many(from + i * 30, 15)]));
    const local = wide(0);
    const remote = Object.fromEntries(Object.entries(wide(1000)).map(([k, v]) => [`r${k}`, v]));
    const all = merge('bank', bank({ submissions: local }), bank({ submissions: remote }), undefined);
    const kept = Object.values(bankOf(all?.value).submissions).flat();
    expect(kept).toHaveLength(200);
    // Three hundred went in, so the hundred oldest are the ones dropped.
    const oldest = [...Object.values(local).flat(), ...Object.values(remote).flat()].map((s) => s.at).sort()[100];
    expect(kept.map((s) => s.at).sort()[0]).toBe(oldest);
  });

  it('never lowers the count of submissions the limits dropped', () => {
    const m = merge('bank', bank({ submissionsDropped: 4, submissionsDroppedBy: { a: 4 } }), bank({ submissionsDropped: 2, submissionsDroppedBy: { a: 1, b: 1 } }), undefined);
    expect(bankOf(m?.value).submissionsDropped).toBe(4);
    expect(bankOf(m?.value).submissionsDroppedBy).toEqual({ a: 4, b: 1 });
  });

  it('keeps only what changed here when the copy on the server was removed', () => {
    const base = digestOf('bank', bank({ done: ['a'], code: { p: 'v1' } }));
    const m = merge('bank', bank({ done: ['a'], code: { p: 'v2' } }), null, base);
    expect(bankOf(m?.value).done).toEqual([]);
    expect(bankOf(m?.value).code).toEqual({ p: 'v2' });
    expect(merge('bank', bank({ done: ['a'], code: { p: 'v1' } }), null, base)).toEqual({ value: null, lossy: false, lost: false });
  });

  it('hands back the server\'s own text when the merge changed nothing about it', () => {
    const remote = JSON.stringify(JSON.parse(bank({ done: ['a', 'b'] })), null, 2);
    const m = merge('bank', bank({ done: ['a'] }), remote, digestOf('bank', bank({ done: ['a'] })));
    expect(m?.value).toBe(remote);
  });

  it('hands back this browser\'s own text when the merge changed nothing about it', () => {
    const local = JSON.stringify(JSON.parse(bank({ done: ['a', 'b'] })), null, 2);
    const m = merge('bank', local, bank({ done: ['a'] }), digestOf('bank', bank({ done: ['a'] })));
    expect(m?.value).toBe(local);
  });

  it('reads marks stored before notes and submissions existed', () => {
    const old = JSON.stringify({ done: ['a'], bookmarked: [], revision: {}, code: {}, lastOpened: null });
    const m = merge('bank', old, bank({ done: ['b'] }), undefined);
    expect(bankOf(m?.value).done).toEqual(['a', 'b']);
  });

  it('answers nothing when either copy cannot be read, so neither is replaced', () => {
    expect(merge('bank', '{"done":"all of them"}', bank(), undefined)).toBeNull();
    expect(merge('bank', bank(), 'not json', undefined)).toBeNull();
    expect(merge('bank', 'not json', null, undefined)).toBeNull();
  });
});

describe('small maps and lists, merged three ways', () => {
  const map = (o: Record<string, string>): string => JSON.stringify(o);

  it('merges a map of texts entry by entry', () => {
    const base = digestOf('textmap', map({ a: 'one', b: 'two', c: 'three' }));
    const m = merge('textmap', map({ a: 'one', b: 'two changed here', d: 'new here' }), map({ a: 'one changed there', b: 'two', c: 'three', e: 'new there' }), base);
    expect(JSON.parse(m?.value ?? 'null')).toEqual({ a: 'one changed there', b: 'two changed here', d: 'new here', e: 'new there' });
    expect(m?.lossy).toBe(false);
  });

  it('keeps this browser\'s entry when both changed it, and says so', () => {
    const base = digestOf('textmap', map({ a: 'one' }));
    const m = merge('textmap', map({ a: 'mine' }), map({ a: 'theirs' }), base);
    expect(JSON.parse(m?.value ?? 'null')).toEqual({ a: 'mine' });
    expect(m?.lossy).toBe(true);
  });

  it('leaves nothing when the last entry was removed on both sides', () => {
    const base = digestOf('textmap', map({ a: 'one' }));
    expect(merge('textmap', map({ a: 'one' }), null, base)?.value).toBeNull();
  });

  it('merges a list of ids as a set, with removals', () => {
    const list = (ids: string[]): string => JSON.stringify(ids);
    const base = digestOf('idset', list(['a', 'b']));
    const m = merge('idset', list(['a', 'b', 'c']), list(['a']), base);
    expect(JSON.parse(m?.value ?? 'null')).toEqual(['a', 'c']);
    expect(merge('idset', '{"a":1}', list([]), undefined)).toBeNull();
  });
});

describe('the profile', () => {
  const profile = (over: Partial<Profile> = {}): string => JSON.stringify({ ...EMPTY_PROFILE, ...over });
  const read = (text: string | null | undefined): Profile => JSON.parse(text ?? 'null') as Profile;

  it('never lets a blank answer replace one given elsewhere', () => {
    const m = merge('profile', profile({ college: '', city: 'Chennai' }), profile({ college: 'Anna University', skills: ['sql'] }), undefined);
    expect(read(m?.value)).toMatchObject({ college: 'Anna University', city: 'Chennai', skills: ['sql'] });
    expect(m?.lossy).toBe(false);
  });

  it('keeps the answer given here when both gave one, and says the other was replaced', () => {
    const m = merge('profile', profile({ headline: 'Backend learner' }), profile({ headline: 'Data learner' }), undefined);
    expect(read(m?.value).headline).toBe('Backend learner');
    expect(m?.lossy).toBe(true);
  });

  it('lets an answer be cleared on purpose', () => {
    const base = digestOf('profile', profile({ phone: '99999 00000', city: 'Salem' }));
    const m = merge('profile', profile({ phone: '', city: 'Salem' }), profile({ phone: '99999 00000', city: 'Erode' }), base);
    expect(read(m?.value)).toMatchObject({ phone: '', city: 'Erode' });
  });

  it('stays whole when the copy on the server was removed', () => {
    const mine = profile({ college: 'Anna University', city: 'Chennai' });
    expect(merge('profile', mine, null, digestOf('profile', mine))?.value).toBe(mine);
  });

  it('is always a profile this build can read', () => {
    const m = merge('profile', profile({ status: 'working', skills: ['git', 'sql'] }), profile({ status: 'college', about: 'x' }), undefined);
    expect(m?.value !== null && m?.value !== undefined && readable('profile', m.value)).toBe(true);
    expect(merge('profile', '{"status":"astronaut"}', profile(), undefined)).toBeNull();
  });
});

describe('the attempt log', () => {
  const at = (n: number): string => new Date(Date.UTC(2026, 5, 1, 12, 0, n)).toISOString();
  const rec = (n: number, over: Partial<AttemptRecord> = {}): AttemptRecord => ({ studio: 'dsa', problemId: `p${String(n)}`, language: 'python', at: at(n), timeMs: 1000, hintsUsed: 0, verdict: 'passed', mode: 'untimed', ...over });
  const log = (list: AttemptRecord[]): string => attemptsText(list);

  it('unites two devices\' attempts in the order they happened', () => {
    const m = merge('attempts', log([rec(1), rec(4)]), log([rec(1), rec(2), rec(3)]), undefined);
    expect(attemptsOf(m?.value ?? '')).toEqual([rec(1), rec(2), rec(3), rec(4)]);
    expect(m).toMatchObject({ lossy: false, lost: false });
  });

  it('keeps two attempts at one problem that differ only in their outcome', () => {
    const m = merge('attempts', log([rec(1, { verdict: 'failed' })]), log([rec(1)]), undefined);
    expect(attemptsOf(m?.value ?? '')).toHaveLength(2);
  });

  it('keeps the newest two thousand', () => {
    const local = Array.from({ length: 1500 }, (_, i) => rec(i * 2));
    const remote = Array.from({ length: 1500 }, (_, i) => rec(i * 2 + 1));
    const merged = attemptsOf(merge('attempts', log(local), log(remote), undefined)?.value ?? '');
    expect(merged).toHaveLength(2000);
    expect(merged?.[0]).toEqual(rec(1000));
    expect(merged?.[1999]).toEqual(rec(2999));
  });

  it('comes to the same log whichever device merges', () => {
    const a = log([rec(1), rec(5), rec(9)]);
    const b = log([rec(2), rec(5), rec(7)]);
    expect(merge('attempts', a, b, undefined)?.value).toBe(merge('attempts', b, a, undefined)?.value);
  });

  it('refuses a log written by a newer version', () => {
    expect(merge('attempts', JSON.stringify({ version: 2, attempts: [] }), log([]), undefined)).toBeNull();
  });

  describe('where two accounts use one browser', () => {
    const mixed = log([rec(1, { by: 'ann' }), rec(2, { by: 'bob' }), rec(3)]);

    it('saves only a person\'s own records, and names the ones nobody was named on', () => {
      expect(attemptsOf(ownAttempts(mixed, 'ann', null) ?? '')).toEqual([rec(1, { by: 'ann' }), rec(3, { by: 'ann' })]);
      expect(attemptsOf(ownAttempts(mixed, 'bob', 'ann') ?? '')).toEqual([rec(2, { by: 'bob' })]);
      expect(ownAttempts(log([rec(2, { by: 'bob' })]), 'ann', null)).toBeNull();
      expect(ownAttempts(null, 'ann', null)).toBeNull();
      expect(ownAttempts('not json', 'ann', null)).toBeUndefined();
    });

    it('puts a person\'s records back without touching the other person\'s', () => {
      const own = log([rec(1, { by: 'ann' }), rec(3, { by: 'ann' }), rec(4, { by: 'ann' })]);
      expect(attemptsOf(withOwnAttempts(mixed, own, 'ann', null) ?? '')).toEqual([rec(1, { by: 'ann' }), rec(2, { by: 'bob' }), rec(3, { by: 'ann' }), rec(4, { by: 'ann' })]);
    });

    it('takes a person\'s records out and leaves the rest', () => {
      expect(attemptsOf(withOwnAttempts(mixed, null, 'ann', null) ?? '')).toEqual([rec(2, { by: 'bob' })]);
      expect(withOwnAttempts(log([rec(1, { by: 'ann' })]), null, 'ann', null)).toBeNull();
      expect(withOwnAttempts('not json', null, 'ann', null)).toBeUndefined();
    });
  });
});

describe('lesson progress', () => {
  const exercise = (over: Record<string, unknown> = {}) => ({ exerciseId: 'e1', attempts: [], prediction: null, hintsRevealed: 0, settled: false, ...over });
  const lesson = (id: string, over: Record<string, unknown> = {}) => ({ lessonId: id, firstOpenedAt: '2026-12-01T10:00:00.000Z', lastOpenedAt: '2026-12-01T10:00:00.000Z', firstExecutedAt: null, exercises: {}, ...over });
  const progress = (lessons: Record<string, unknown>): string => JSON.stringify({ version: 1, lessons });
  const read = (text: string | null | undefined) => JSON.parse(text ?? 'null') as { lessons: Record<string, ReturnType<typeof lesson> & { exercises: Record<string, ReturnType<typeof exercise>> }> };

  it('keeps the lessons opened on either device', () => {
    const m = merge('progress', progress({ a: lesson('a') }), progress({ b: lesson('b') }), undefined);
    expect(Object.keys(read(m?.value).lessons)).toEqual(['a', 'b']);
  });

  it('takes the earliest first visit, the latest last visit and the earliest first run', () => {
    const here = lesson('a', { firstOpenedAt: '2026-12-02T00:00:00.000Z', lastOpenedAt: '2026-12-09T00:00:00.000Z', firstExecutedAt: '2026-12-05T00:00:00.000Z' });
    const there = lesson('a', { firstOpenedAt: '2026-12-01T00:00:00.000Z', lastOpenedAt: '2026-12-03T00:00:00.000Z', firstExecutedAt: null });
    const a = read(merge('progress', progress({ a: here }), progress({ a: there }), undefined)?.value).lessons['a'];
    expect(a).toMatchObject({ firstOpenedAt: '2026-12-01T00:00:00.000Z', lastOpenedAt: '2026-12-09T00:00:00.000Z', firstExecutedAt: '2026-12-05T00:00:00.000Z' });
  });

  it('unites attempts, keeps the first prediction locked, and never un-settles or hides a hint', () => {
    const here = exercise({ attempts: [{ at: '2026-12-02T00:00:00.000Z', result: 'incorrect' }], prediction: { value: 3, at: '2026-12-02T00:00:00.000Z', afterExecution: false }, hintsRevealed: 2, settled: false });
    const there = exercise({ attempts: [{ at: '2026-12-01T00:00:00.000Z', result: 'incorrect' }, { at: '2026-12-03T00:00:00.000Z', result: 'correct' }], prediction: { value: 7, at: '2026-12-01T00:00:00.000Z', afterExecution: true }, hintsRevealed: 1, settled: true });
    const m = merge('progress', progress({ a: lesson('a', { exercises: { e1: here } }) }), progress({ a: lesson('a', { exercises: { e1: there } }) }), undefined);
    const e = read(m?.value).lessons['a']?.exercises['e1'];
    expect(e?.attempts.map((x: { at: string }) => x.at)).toEqual(['2026-12-01T00:00:00.000Z', '2026-12-02T00:00:00.000Z', '2026-12-03T00:00:00.000Z']);
    expect(e).toMatchObject({ prediction: { value: 7, afterExecution: true }, hintsRevealed: 2, settled: true });
  });

  it('changes nothing when both copies say the same', () => {
    const one = progress({ a: lesson('a', { exercises: { e1: exercise({ settled: true }) } }) });
    expect(merge('progress', one, one, undefined)?.value).toBe(one);
  });

  it('refuses progress in a version this build does not read', () => {
    expect(merge('progress', JSON.stringify({ version: 2, lessons: {} }), progress({}), undefined)).toBeNull();
  });
});

describe('notes, submissions and the small lists', () => {
  const notes = (data: Record<string, unknown>): string => JSON.stringify({ v: 1, data });
  const note = (text: string, updatedAt: number, hints = 0) => ({ text, hints, updatedAt });

  it('keeps the note written later, and the most hints revealed', () => {
    const m = merge('notes', notes({ a: note('mine', 200, 1), b: note('only here', 50) }), notes({ a: note('theirs', 100, 3), c: note('only there', 60) }), undefined);
    expect(JSON.parse(m?.value ?? 'null')).toEqual({ v: 1, data: { a: note('mine', 200, 3), b: note('only here', 50), c: note('only there', 60) } });
    expect(m).toMatchObject({ lossy: true, lost: false });
  });

  it('says so when a note written here gives way to a later one', () => {
    const m = merge('notes', notes({ a: note('mine', 100) }), notes({ a: note('theirs', 200) }), undefined);
    expect(JSON.parse(m?.value ?? 'null')).toEqual({ v: 1, data: { a: note('theirs', 200) } });
    expect(m).toMatchObject({ lossy: false, lost: true });
  });

  it('refuses notes in another version or shape', () => {
    expect(merge('notes', JSON.stringify({ v: 2, data: {} }), notes({}), undefined)).toBeNull();
    expect(merge('notes', notes({ a: { text: 1 } }), notes({}), undefined)).toBeNull();
  });

  const subs = (data: Record<string, unknown>): string => JSON.stringify({ v: 1, data });
  const s = (at: number, content = 'select 1') => ({ at, lang: 'sql', verdict: 'accepted', passed: 1, total: 1, code: [{ name: 'main.sql', content }] });

  it('unites submissions, newest first, without repeating one', () => {
    const m = merge('submissions', subs({ 'sql:a': [s(30), s(10)] }), subs({ 'sql:a': [s(20), s(10)], 'sql:b': [s(5)] }), undefined);
    expect(JSON.parse(m?.value ?? 'null')).toEqual({ v: 1, data: { 'sql:a': [s(30), s(20), s(10)], 'sql:b': [s(5)] } });
  });

  it('keeps two submissions made at the same moment with different code', () => {
    const m = merge('submissions', subs({ 'sql:a': [s(10, 'select 1')] }), subs({ 'sql:a': [s(10, 'select 2')] }), undefined);
    expect((JSON.parse(m?.value ?? 'null') as { data: Record<string, unknown[]> }).data['sql:a']).toHaveLength(2);
  });

  it('keeps the newest twenty of a problem and two hundred in all', () => {
    const run = (from: number, n: number) => Array.from({ length: n }, (_, i) => s(from + n - 1 - i));
    const one = merge('submissions', subs({ a: run(0, 20) }), subs({ a: run(10, 20) }), undefined);
    expect((JSON.parse(one?.value ?? 'null') as { data: Record<string, unknown[]> }).data['a']).toEqual(run(10, 20));

    const wide = (prefix: string, from: number) => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`${prefix}${String(i)}`, run(from + i * 100, 15)]));
    const all = merge('submissions', subs(wide('l', 0)), subs(wide('r', 5000)), undefined);
    const kept = Object.values((JSON.parse(all?.value ?? 'null') as { data: Record<string, { at: number }[]> }).data).flat();
    expect(kept).toHaveLength(200);
    // Three hundred went in; the hundred oldest are times 0-14, 100-114 ... 500-514 and 600-609.
    expect(Math.min(...kept.map((x) => x.at))).toBe(610);
  });

  it('unites dismissed walkthroughs and finished git steps', () => {
    expect(JSON.parse(merge('dismissed', '{"dismissed":["a","b"]}', '{"dismissed":["b","c"]}', undefined)?.value ?? 'null')).toEqual({ dismissed: ['a', 'b', 'c'] });
    expect(JSON.parse(merge('words', '"init add"', '"add commit"', undefined)?.value ?? 'null')).toBe('init add commit');
    expect(merge('words', '["init"]', '"add"', undefined)).toBeNull();
  });

  it('keeps this browser\'s copy whole when the server\'s was removed', () => {
    const mine = notes({ a: note('mine', 100) });
    expect(merge('notes', mine, null, undefined)).toEqual({ value: mine, lossy: false, lost: false });
    expect(merge('notes', 'not json', null, undefined)).toBeNull();
  });
});

describe('what is remembered and what can be read', () => {
  it('remembers a digest only for the kinds merged three ways', () => {
    expect(digestOf('bank', bank({ done: ['a'], code: { p: long('x') } }))).toEqual({ 'd/a': '=1', 'c/p': `#${fp(long('x'))}` });
    expect(digestOf('textmap', '{"a":"one"}')).toEqual({ a: '=one' });
    expect(digestOf('idset', '["a"]')).toEqual({ a: '=1' });
    expect(digestOf('attempts', attemptsText([]))).toBeUndefined();
    expect(digestOf('doc', 'anything')).toBeUndefined();
    expect(digestOf('bank', 'not json')).toBeUndefined();
  });

  it('knows which values this build can read as their kind', () => {
    expect(readable('doc', 'anything at all')).toBe(true);
    expect(readable('bank', bank())).toBe(true);
    expect(readable('bank', '[]')).toBe(false);
    expect(readable('notes', '{"v":1,"data":{}}')).toBe(true);
    expect(readable('notes', '{"v":3,"data":{}}')).toBe(false);
    expect(readable('words', '"a b"')).toBe(true);
    expect(readable('dismissed', '{"dismissed":[1]}')).toBe(false);
  });

  it('knows which kinds are merged and which win or lose whole', () => {
    expect(isMerged('bank')).toBe(true);
    expect(isMerged('doc')).toBe(false);
    expect(isMerged('clocked')).toBe(false);
  });

  it('reads the save time of a workspace', () => {
    expect(savedAtOf('{"lessonId":"a","sql":"select 1","savedAt":"2026-12-01T10:00:00.000Z"}')).toBe(Date.parse('2026-12-01T10:00:00.000Z'));
    expect(savedAtOf('{"lessonId":"a"}')).toBeNull();
    expect(savedAtOf('{"savedAt":"yesterday"}')).toBeNull();
    expect(savedAtOf('"text"')).toBeNull();
    expect(savedAtOf('not json')).toBeNull();
  });
});
