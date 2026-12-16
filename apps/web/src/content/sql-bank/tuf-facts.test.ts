import { describe, expect, it } from 'vitest';
import { SQL_PROBLEMS } from '@odyssey/engine-sql';
import { SQL_CATALOGUE } from './catalogue.generated.js';
import { TUF_FACTS } from './tuf-facts.js';

/**
 * The record of the TakeUForward SQL pages opened in the owner's browser (8 December 2026).
 *
 * Every TakeUForward reference of the checklist has one record; the record names the same
 * problem as the checklist (same number and title), links its own practice page, carries a note
 * of the rules in Odyssey's words and, for a row whose workspace was not built from that page,
 * says how the two compare.
 */
const tufRefs = SQL_CATALOGUE.flatMap((e) => e.sources.filter((s) => s.platform === 'TakeUForward').map((s) => ({ entry: e, number: s.number })));
const tufOnly = SQL_CATALOGUE.filter((e) => e.sources.length > 0 && e.sources.every((s) => s.platform === 'TakeUForward'));
const FIRST_EIGHTEEN = new Set([6, 28, 31, 33, 34, 39, 41, 43, 44, 52, 56, 59, 65, 71, 73, 74, 80, 86]);

describe('TakeUForward source facts', () => {
  it('has one record for each of the 91 TakeUForward references, and no duplicate', () => {
    expect(tufRefs).toHaveLength(91);
    const numbers = TUF_FACTS.map((f) => f.tuf);
    expect(new Set(numbers).size).toBe(numbers.length);
    for (const r of tufRefs) expect(numbers, r.entry.id).toContain(r.number);
    expect(TUF_FACTS).toHaveLength(91);
  });

  it('the 18 TakeUForward-only rows outside the first release are the first records', () => {
    const future = tufOnly.filter((e) => e.scope !== 'first-release').map((e) => e.sources[0]?.number);
    expect(new Set(future)).toEqual(FIRST_EIGHTEEN);
  });

  it('every record names the checklist row it was opened for, with the same title and difficulty', () => {
    for (const f of TUF_FACTS) {
      const row = SQL_CATALOGUE.find((e) => e.sources.some((s) => s.platform === 'TakeUForward' && s.number === f.tuf));
      expect(row, String(f.tuf)).toBeDefined();
      expect(row?.title, String(f.tuf)).toBe(f.title);
      expect(row?.sources.find((s) => s.platform === 'TakeUForward')?.difficulty, String(f.tuf)).toBe(f.difficulty);
    }
  });

  it('every record was opened on a stated date, links a TakeUForward SQL practice page and has its own note', () => {
    for (const f of TUF_FACTS) {
      expect(f.checked, String(f.tuf)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(f.how, String(f.tuf)).toMatch(/opened in owner's browser/);
      expect(f.url, String(f.tuf)).toMatch(/^https:\/\/takeuforward\.org\/practice\/sql\/[a-z0-9()-]+$/);
      expect(f.note.length, String(f.tuf)).toBeGreaterThan(60);
    }
  });

  it('every row whose workspace was not built from its page says how the two compare', () => {
    for (const f of TUF_FACTS) {
      if (FIRST_EIGHTEEN.has(f.tuf)) continue;
      expect(f.workspace, String(f.tuf)).toBeDefined();
      expect(f.workspace?.detail.length ?? 0, String(f.tuf)).toBeGreaterThan(5);
    }
  });

  it('every TakeUForward row opens a workspace, and the rows moved on 8 December open the one that follows the page', () => {
    const ws = (n: number) => SQL_PROBLEMS.find((p) => p.catalogueIds.includes(`tuf${String(n)}`))?.id;
    for (const f of TUF_FACTS) {
      const row = SQL_CATALOGUE.find((e) => e.sources.some((s) => s.platform === 'TakeUForward' && s.number === f.tuf));
      if (row !== undefined) expect(SQL_PROBLEMS.some((p) => p.catalogueIds.includes(row.id)), row.id).toBe(true);
    }
    expect(ws(51)).toBe('sale-product-names');
    expect(ws(79)).toBe('people-and-addresses');
  });
});
