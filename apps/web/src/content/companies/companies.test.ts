import { describe, expect, it } from 'vitest';
import { lldBank } from '@odyssey/engine-lld';
import { CATALOGUE } from '../dsa-bank/catalogue.generated.js';
import { SQL_CATALOGUE } from '../sql-bank/catalogue.generated.js';
import { ANY_PRODUCT, askedBy, companyFields, companyFilter } from './companies.js';
import { ASKED_DATA } from './companies.generated.js';

/** What a company name on a problem must never be: unproved, attached to nothing, or said twice. */
describe('which companies asked a problem', () => {
  it('names only problems that exist', () => {
    const ids = new Set([
      ...CATALOGUE.map((e) => `dsa:${e.id}`),
      ...SQL_CATALOGUE.map((e) => `sql:${e.id}`),
      ...lldBank.LLD_BANK.map((p) => `lld:${p.id}`),
      ...Array.from({ length: 18 }, (_, i) => `sd:sdi-${String(i + 1).padStart(2, '0')}`),
    ]);
    expect(Object.keys(ASKED_DATA.asked).filter((k) => !ids.has(k))).toEqual([]);
    expect(Object.keys(ASKED_DATA.asked).length).toBeGreaterThan(300);
  });

  it('gives every company one entry per problem, with a link pinned to the version that was read', () => {
    for (const [key, rows] of Object.entries(ASKED_DATA.asked)) {
      expect(new Set(rows.map(([c]) => c)).size, key).toBe(rows.length);
      const [bank, id] = key.split(':') as ['dsa' | 'sql' | 'sd' | 'lld', string];
      const asked = askedBy(bank, [id]);
      expect(asked.length, key).toBe(rows.length);
      for (const a of asked) {
        const links = [...a.reports, ...a.lists];
        expect(links.length, `${key} ${a.company.name}`).toBeGreaterThan(0);
        for (const l of links) expect(l).toMatch(/^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/[0-9a-f]{40}\/\S+$/);
      }
    }
  });

  it('puts product-based companies first and lets the filter pick all of them at once', () => {
    const kinds = askedBy('dsa', ['t0006']).map((a) => a.company.kind);
    expect(kinds).toContain('finance');
    expect(kinds.lastIndexOf('product')).toBeLessThan(kinds.indexOf('finance'));
    expect(companyFields('dsa', ['t0006']).tags?.company[0]).toBe(ANY_PRODUCT);
    // Yamaha and Schneider asked merge sort in campus rounds: on record, and not product-based.
    expect(companyFields('dsa', ['t1020']).tags?.company).not.toContain(ANY_PRODUCT);
  });

  it('says nothing for a problem with no record', () => {
    expect(askedBy('dsa', ['t0001'])).toEqual([]);
    expect(companyFields('dsa', ['t0001'])).toEqual({});
  });

  it('joins the rows a sheet position stands for without repeating a company', () => {
    const names = askedBy('dsa', ['t0002', 't0006']).map((a) => a.company.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('offers the companies with most problems first', () => {
    const f = companyFilter([{ companies: ['B'] }, { companies: ['A', 'B'] }]);
    expect(f.order).toEqual([ANY_PRODUCT, 'B', 'A']);
  });
});
