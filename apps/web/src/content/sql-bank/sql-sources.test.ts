import { describe, expect, it } from 'vitest';
import { LEETCODE_FACTS } from './leetcode-facts.js';
// The doocs alternate-source record and the structured per-problem facts, read as raw JSONL.
import doocsRaw from './source/doocs-facts.jsonl?raw';
import structuredRaw from './source/sql-structured.jsonl?raw';

/**
 * Two records added on 7 December 2026:
 *
 * - doocs-facts.jsonl: for every LeetCode problem that is for subscribers only, the free doocs page
 *   (CC BY-SA 4.0) opened in the owner's browser, with its title checked against LeetCode's.
 * - sql-structured.jsonl: for every LeetCode SQL problem, the schema and output columns as the page's
 *   own tables show them, plus Odyssey's own analysis (concepts, edge cases, PostgreSQL notes).
 */
const parse = <T>(raw: string): T[] =>
  raw
    .split('\n')
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as T);

interface Doocs {
  lc: number;
  title: string;
  url: string;
  titleMatches: boolean;
  note: string | null;
  status: string;
  license: string;
}
interface Structured {
  lc: number;
  title: string;
  sql: boolean;
  schema?: { tables: { name: string; columns: { name: string; type: string | null }[] }[]; keys: string[] };
  output?: { columns: string[]; order: string; format: string | null };
  concepts?: string[];
  edgeCases?: string[];
  postgresNotes?: string[];
  complexity?: string | null;
}

const doocs = parse<Doocs>(doocsRaw);
const structured = parse<Structured>(structuredRaw);
const locked = LEETCODE_FACTS.filter((f) => f.status === 'locked').map((f) => f.lc).sort((a, b) => a - b);

describe('doocs alternate-source facts', () => {
  it('has one record for each of the 218 locked LeetCode problems, and no other', () => {
    expect(locked).toHaveLength(218);
    expect(doocs.map((d) => d.lc).sort((a, b) => a - b)).toEqual(locked);
  });

  it('every record matches the LeetCode title, links doocs, credits the licence and carries a note', () => {
    for (const d of doocs) {
      expect(d.titleMatches, `lc${d.lc}`).toBe(true);
      expect(d.status).toBe('verified-alternate');
      expect(d.url).toBe(`https://leetcode.doocs.org/en/lc/${d.lc}/`);
      expect(d.license).toBe('CC BY-SA 4.0');
      expect((d.note ?? '').length, `lc${d.lc} note`).toBeGreaterThan(40);
    }
  });
});

describe('structured SQL source facts', () => {
  it('covers every LeetCode reference exactly once', () => {
    expect(structured.map((s) => s.lc)).toEqual(LEETCODE_FACTS.map((f) => f.lc).sort((a, b) => a - b));
  });

  it('only lc2097 is flagged as not a database problem', () => {
    expect(structured.filter((s) => !s.sql).map((s) => s.lc)).toEqual([2097]);
  });

  it('every SQL row has tables with columns, output columns, an order rule and at least one concept', () => {
    for (const s of structured.filter((r) => r.sql)) {
      expect(s.schema?.tables.length, `lc${s.lc}`).toBeGreaterThan(0);
      for (const t of s.schema?.tables ?? []) expect(t.columns.length, `lc${s.lc} ${t.name}`).toBeGreaterThan(0);
      expect(s.output?.columns.length, `lc${s.lc}`).toBeGreaterThan(0);
      expect(s.output?.order, `lc${s.lc}`).toBeTruthy();
      expect(s.concepts?.length, `lc${s.lc}`).toBeGreaterThan(0);
      // No source states a complexity for these problems; the field stays empty rather than guessed.
      expect(s.complexity ?? null).toBeNull();
    }
  });

  it('titles agree with the LeetCode record', () => {
    const titles = new Map(LEETCODE_FACTS.map((f) => [f.lc, f.title]));
    for (const s of structured) expect(s.title, `lc${s.lc}`).toBe(titles.get(s.lc));
  });
});
