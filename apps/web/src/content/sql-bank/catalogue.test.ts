import { describe, expect, it } from 'vitest';
import { SQL_CATALOGUE } from './catalogue.generated.js';
// `?raw` (Vite and Vitest) rather than node:fs, so the test typechecks with the browser's types.
import committedGenerated from './catalogue.generated.ts?raw';
import checklistRaw from './source/combined-sql-checklist.transcribed.txt?raw';
import { parseChecklist, renderGenerated } from './catalogue-source.js';

/**
 * Coverage checks for the SQL problem bank (SQL brief §4 and §13).
 *
 * The expected figures are the ones the checklist prints about itself in its header, so a
 * parser that dropped or doubled a row fails here instead of quietly changing the bank's size.
 */
const parsed = parseChecklist(checklistRaw);
const rows = parsed.entries;
const refs = rows.flatMap((r) => r.sources);

describe('Combined SQL checklist — every row, as printed', () => {
  it('reads the totals the checklist prints about itself', () => {
    expect(parsed.declared).toEqual({
      combined: 377,
      merged: 38,
      tuf: 91,
      leetcode: 324,
      tufByDifficulty: { basic: 59, core: 29, pro: 3 },
      lcByDifficulty: { easy: 113, medium: 144, hard: 66 },
    });
  });

  it('parses every line, and finds 377 rows numbered 1..377 without gaps', () => {
    expect(parsed.unparsed).toEqual([]);
    expect(rows.map((r) => r.row)).toEqual(Array.from({ length: 377 }, (_, i) => i + 1));
  });

  it('holds in every section the number its heading declares', () => {
    for (const s of parsed.sections) expect(s.rows, s.heading).toBe(s.declared);
  });

  it('counts the same TakeUForward and LeetCode totals the header prints', () => {
    const tuf = refs.filter((r) => r.platform === 'TakeUForward');
    const lc = refs.filter((r) => r.platform === 'LeetCode');
    expect(tuf).toHaveLength(91);
    expect(lc).toHaveLength(324);
    expect(rows.filter((r) => r.sources.length === 2)).toHaveLength(38);
    expect(tuf.filter((r) => r.difficulty === 'Basic')).toHaveLength(59);
    expect(tuf.filter((r) => r.difficulty === 'Core')).toHaveLength(29);
    expect(tuf.filter((r) => r.difficulty === 'Pro')).toHaveLength(3);
    expect(lc.filter((r) => r.difficulty === 'Easy')).toHaveLength(113);
    expect(lc.filter((r) => r.difficulty === 'Medium')).toHaveLength(144);
    expect(lc.filter((r) => r.difficulty === 'Hard')).toHaveLength(66);
    // The one LeetCode row the source left without a difficulty (LC 3832, printed note).
    expect(lc.filter((r) => r.difficulty === null).map((r) => r.number)).toEqual([3832]);
  });

  it('never repeats a source id, so the canonical ids are unique', () => {
    const keys = refs.map((r) => `${r.platform}:${String(r.number)}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(rows.map((r) => r.id)).size).toBe(377);
  });
});

describe('Odyssey classification — derived from the source headings only', () => {
  it('leaves the 285 rows without a source topic unclassified, and flags them', () => {
    const none = rows.filter((r) => r.section === null);
    expect(none).toHaveLength(286);
    expect(none.every((r) => r.scope === 'unclassified')).toBe(true);
    expect(rows.filter((r) => r.flags.includes('no-topic-in-source'))).toHaveLength(285);
    expect(rows.filter((r) => r.flags.includes('incomplete-source-entry')).map((r) => r.id)).toEqual(['lc3832']);
  });

  it('puts exactly the first-release sections in scope and records the rest as future', () => {
    const first = rows.filter((r) => r.scope === 'first-release');
    const future = rows.filter((r) => r.scope === 'future');
    // 25 grouping + 5 NULL + 2 data modification + 5 filtering + 19 joins.
    expect(first).toHaveLength(56);
    // 2 CTEs + 3 reshaping + 2 dates + 5 set operations + 2 strings + 7 subqueries + 14 windows.
    expect(future).toHaveLength(35);
  });

  it('carries no URL, statement or expected output: none was supplied by the source', () => {
    for (const r of SQL_CATALOGUE) {
      expect(Object.keys(r).sort()).toEqual(['acceptance', 'flags', 'id', 'row', 'scope', 'section', 'sources', 'title']);
    }
  });
});

describe('the generated file', () => {
  it('is exactly what the generator would write today', () => {
    expect(committedGenerated).toBe(renderGenerated(parsed.entries));
    expect(SQL_CATALOGUE).toEqual(parsed.entries);
  });
});
