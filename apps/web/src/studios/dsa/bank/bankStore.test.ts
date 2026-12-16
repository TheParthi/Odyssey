import { describe, expect, it } from 'vitest';
import { EMPTY_BANK, MAX_NOTE, MAX_SUBMISSIONS_ALL, MAX_SUBMISSIONS_EACH, decodeBank, withSubmission, type Submission } from './bankStore.js';

/** Marks exactly as a build before 2026-12-08 wrote them: no `notes`, no `submissions`. */
const OLD = { done: ['t0002'], bookmarked: ['t0003'], revision: { t0002: '2026-12-09#0' }, passed: { t0002: '2026-12-07T10:00:00Z' }, code: { 'two-sum': 'x' }, lastOpened: 't0002' };

const sub = (at: string, over: Partial<Submission> = {}): Submission => ({ at, lang: 'javascript', verdict: 'Accepted', passed: 4, total: 4, code: 'f()', ...over });

describe('the bank decoder', () => {
  it('still reads marks stored before notes and submissions existed', () => {
    const d = decodeBank(OLD);
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(d.value.done).toEqual(['t0002']);
    expect(d.value.notes).toEqual({});
    expect(d.value.submissions).toEqual({});
  });

  it('still reads the oldest shape, without `passed` either', () => {
    const { passed: _p, ...older } = OLD;
    const d = decodeBank(older);
    expect(d.ok).toBe(true);
  });

  it('reads notes and submissions when present', () => {
    const d = decodeBank({ ...OLD, notes: { t0002: 'hash map' }, submissions: { t0002: [sub('2026-12-08T09:00:00Z')] } });
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(d.value.notes['t0002']).toBe('hash map');
    expect(d.value.submissions['t0002']).toHaveLength(1);
  });

  it('refuses a note longer than this build keeps, and a malformed submission', () => {
    expect(decodeBank({ ...OLD, notes: { t0002: 'x'.repeat(MAX_NOTE + 1) } }).ok).toBe(false);
    expect(decodeBank({ ...OLD, notes: { t0002: 3 } }).ok).toBe(false);
    expect(decodeBank({ ...OLD, submissions: { t0002: [{ at: 1 }] } }).ok).toBe(false);
    expect(decodeBank({ ...OLD, submissions: { t0002: 'no' } }).ok).toBe(false);
  });

  it('the empty bank has the new fields', () => {
    expect(EMPTY_BANK.notes).toEqual({});
    expect(EMPTY_BANK.submissions).toEqual({});
  });
});

describe('withSubmission', () => {
  it('keeps the newest per problem and drops the oldest first', () => {
    let all: Record<string, ReadonlyArray<Submission>> = {};
    for (let i = 0; i < MAX_SUBMISSIONS_EACH + 3; i += 1) all = withSubmission(all, 'a', sub(`2026-12-08T00:00:${String(i).padStart(2, '0')}Z`));
    expect(all['a']).toHaveLength(MAX_SUBMISSIONS_EACH);
    expect(all['a']?.[0]?.at).toBe('2026-12-08T00:00:03Z');
  });

  it('caps the whole bank, dropping the oldest across every problem', () => {
    let all: Record<string, ReadonlyArray<Submission>> = {};
    let n = 0;
    for (let p = 0; p < 11; p += 1) {
      for (let i = 0; i < MAX_SUBMISSIONS_EACH; i += 1) {
        all = withSubmission(all, `p${String(p)}`, sub(new Date(Date.UTC(2026, 0, 1, 0, 0, n)).toISOString()));
        n += 1;
      }
    }
    const total = Object.values(all).reduce((k, v) => k + v.length, 0);
    expect(total).toBe(MAX_SUBMISSIONS_ALL);
    expect(all['p0']).toBeUndefined();
  });
});

describe('the dropped-submissions count and hint counts (added 2026-12-09)', () => {
  it('older marks without them still load, as 0 and none', () => {
    const d = decodeBank(OLD);
    expect(d.ok).toBe(true);
    if (!d.ok) return;
    expect(d.value.submissionsDropped).toBe(0);
    expect(d.value.hints).toEqual({});
    expect(EMPTY_BANK.submissionsDropped).toBe(0);
  });
  it('reads them when present and refuses nonsense', () => {
    const d = decodeBank({ ...OLD, submissionsDropped: 3, hints: { t0002: 2 } });
    expect(d.ok && d.value.submissionsDropped).toBe(3);
    expect(d.ok && d.value.hints['t0002']).toBe(2);
    expect(decodeBank({ ...OLD, submissionsDropped: -1 }).ok).toBe(false);
    expect(decodeBank({ ...OLD, hints: { t0002: 'two' } }).ok).toBe(false);
  });
});

describe('submissionsDroppedBy (added 2026-12-09)', () => {
  it('older marks load with none; present values load; nonsense is refused', () => {
    const d = decodeBank(OLD);
    expect(d.ok && d.value.submissionsDroppedBy).toEqual({});
    const e = decodeBank({ ...OLD, submissionsDroppedBy: { t0002: 2 } });
    expect(e.ok && e.value.submissionsDroppedBy['t0002']).toBe(2);
    expect(decodeBank({ ...OLD, submissionsDroppedBy: { t0002: -1 } }).ok).toBe(false);
  });
});
