import { describe, expect, it } from 'vitest';
import { SQL_CATALOGUE } from './catalogue.generated.js';
import { LEETCODE_FACTS } from './leetcode-facts.js';
// `?raw`, so the record can be compared with the file it is generated from.
import factsRaw from './source/leetcode-facts.jsonl?raw';

/**
 * The record of the LeetCode pages opened in the owner's browser (7 December 2026).
 *
 * Every LeetCode reference in the checklist must have exactly one record; a record may claim
 * `source-verified` only with a link, a title and Odyssey's own note, and a `locked` record must
 * carry no note, because nothing about a locked problem's rules was seen.
 */
const lcRefs = [...new Set(SQL_CATALOGUE.flatMap((e) => e.sources.filter((s) => s.platform === 'LeetCode').map((s) => s.number)))].sort((a, b) => a - b);

describe('LeetCode source facts', () => {
  it('the generated module holds exactly the JSONL records', () => {
    const fromFile = factsRaw
      .split('\n')
      .filter((l) => l.trim() !== '')
      .map((l) => JSON.parse(l) as { lc: number })
      .map((r) => r.lc)
      .sort((a, b) => a - b);
    expect(LEETCODE_FACTS.map((f) => f.lc)).toEqual(fromFile);
  });

  it('has one record for each of the 324 LeetCode references, and no other', () => {
    expect(lcRefs).toHaveLength(324);
    expect(LEETCODE_FACTS.map((f) => f.lc)).toEqual(lcRefs);
  });

  it('every record was opened on a stated date and links the problem page it names', () => {
    for (const f of LEETCODE_FACTS) {
      expect(f.checked, String(f.lc)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(f.how, String(f.lc)).toMatch(/opened in owner's browser/);
      expect(f.url, String(f.lc)).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
      expect(f.title.trim().length, String(f.lc)).toBeGreaterThan(0);
    }
  });

  it('a source-verified record is free and carries a note; a locked record is premium and carries none', () => {
    for (const f of LEETCODE_FACTS) {
      if (f.status === 'source-verified') {
        expect(f.premium, String(f.lc)).toBe(false);
        expect((f.note ?? '').length, String(f.lc)).toBeGreaterThan(40);
      } else {
        expect(f.status, String(f.lc)).toBe('locked');
        expect(f.premium, String(f.lc)).toBe(true);
        expect(f.note, String(f.lc)).toBeNull();
      }
    }
  });

  it('counts what the browsing found: 106 readable, 218 for subscribers only', () => {
    expect(LEETCODE_FACTS.filter((f) => f.status === 'source-verified')).toHaveLength(106);
    expect(LEETCODE_FACTS.filter((f) => f.status === 'locked')).toHaveLength(218);
  });
});
