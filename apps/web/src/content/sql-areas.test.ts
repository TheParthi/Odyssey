import { SQL_PROBLEMS } from '@odyssey/engine-sql';
import { describe, expect, it } from 'vitest';
import { SQL_AREAS } from './sql-areas.js';
import { SQL_CURRICULUM } from './sql-curriculum.js';

const lessonIds = new Set(SQL_CURRICULUM.units.flatMap((u) => u.lessons.map((l) => l.id)));

describe('the 14 SQL curriculum areas', () => {
  it('are exactly areas 1 to 14, in order', () => {
    expect(SQL_AREAS.map((a) => a.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  });

  it('name only lessons that exist, and every lesson belongs to some area', () => {
    const named = new Set(SQL_AREAS.flatMap((a) => a.lessons));
    for (const id of named) expect(lessonIds.has(id), id).toBe(true);
    for (const id of lessonIds) expect(named.has(id), id).toBe(true);
  });

  it('name real areas as prerequisites, never themselves', () => {
    // Area 4 (changing data) follows the brief's numbering but needs WHERE (area 6): a forward
    // reference is allowed, a self-reference or an unknown area is not.
    for (const a of SQL_AREAS)
      for (const p of a.prerequisites) {
        expect(p, `area ${String(a.n)}`).not.toBe(a.n);
        expect(SQL_AREAS.some((b) => b.n === p), `area ${String(a.n)}`).toBe(true);
      }
  });

  it('state a gap wherever an area has no lesson or no problem', () => {
    for (const a of SQL_AREAS) {
      const problems = SQL_PROBLEMS.filter((p) => p.area === a.n).length;
      if (a.lessons.length === 0 || problems === 0) expect(a.gap, `area ${String(a.n)}`).not.toBeNull();
    }
  });

  it('give every area objectives, terms, mistakes and a competency statement', () => {
    for (const a of SQL_AREAS) {
      expect(a.objectives.length).toBeGreaterThan(0);
      expect(a.terms.length).toBeGreaterThan(0);
      expect(a.mistakes.length).toBeGreaterThan(0);
      expect(a.competency.length).toBeGreaterThan(30);
    }
  });
});
