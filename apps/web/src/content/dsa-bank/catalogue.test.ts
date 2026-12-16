import { describe, expect, it } from 'vitest';
import { CATALOGUE } from './catalogue.generated.js';
// `?raw` (Vite and Vitest) rather than node:fs, so the test typechecks with the browser's types.
import committedGenerated from './catalogue.generated.ts?raw';
import a2zRaw from './source/a2z.raw.txt?raw';
import tufRaw from './source/tuf.raw.txt?raw';
import sourcesRaw from './sources/dsa-sources.jsonl?raw';
import {
  A2Z_STEPS,
  buildCatalogue,
  normaliseTitle,
  parseA2z,
  parseTuf,
  renderGenerated,
  withSqlChecklistMoves,
  withTufCheckRows,
} from './catalogue-source.js';

/**
 * Coverage checks for the problem bank (brief §1 and §9).
 *
 * Every number here is counted from the extracted source text on every run. The figures in the
 * expectations are the ones the PDFs print about themselves — 1,476 / 299 / 861 / 316 on the
 * TakeUForward checklist's first page, 495 in the A2Z checklist's source note — so a parser
 * that dropped a row fails here rather than shrinking the bank quietly.
 */

const tuf = parseTuf(tufRaw);
const a2z = parseA2z(a2zRaw);
const built = buildCatalogue(tuf, a2z);
const withSiteRows = withTufCheckRows(built, sourcesRaw);
const served = withSqlChecklistMoves(withSiteRows);

describe('TakeUForward checklist — every row, as printed', () => {
  const rows = tuf.sections.flatMap((s) => s.rows);

  it('reads the totals the PDF prints about itself', () => {
    expect(tuf.declared).toEqual({ total: 1476, basic: 299, core: 861, pro: 316 });
  });

  it('extracts exactly that many rows, with exactly those difficulties', () => {
    expect(rows).toHaveLength(1476);
    expect(rows.filter((r) => r.difficulty === 'Basic')).toHaveLength(299);
    expect(rows.filter((r) => r.difficulty === 'Core')).toHaveLength(861);
    expect(rows.filter((r) => r.difficulty === 'Pro')).toHaveLength(316);
  });

  it('every topic heading holds the number of rows it declares', () => {
    expect(tuf.sections).toHaveLength(30);
    for (const s of tuf.sections) expect(s.rows.length, s.topic).toBe(s.declared);
  });

  it('source orders are 1..1476 with none missing or repeated, and equal the No. column', () => {
    const orders = rows.map((r) => r.order).sort((a, b) => a - b);
    expect(orders).toEqual(Array.from({ length: 1476 }, (_, i) => i + 1));
    expect(rows.every((r) => r.no === r.order)).toBe(true);
  });

  it('leaves no line unaccounted for', () => {
    expect(tuf.unparsed).toEqual([]);
  });
});

describe("Striver's A2Z checklist — every identifiable entry, in order", () => {
  it('reads the 495 the source note reports, and finds 474 entries the PDF actually prints', () => {
    // The gap is the PDF's own: its note says it "preserves all identifiable entries in that
    // export and does not invent missing titles". Two of its headings have nothing under them.
    expect(a2z.declaredTotal).toBe(495);
    expect(a2z.entries).toHaveLength(474);
    expect(a2z.emptySections).toEqual([
      { step: 'Beginner Problems', section: 'Patterns' },
      { step: 'Beginner Problems', section: 'Time Complexity' },
    ]);
  });

  it('keeps every label as printed', () => {
    const count = (l: string) => a2z.entries.filter((e) => e.label === l).length;
    expect([count('Basic'), count('Core'), count('Pro'), count('Unlabelled')]).toEqual([67, 284, 111, 12]);
  });

  it('positions run 1..474 in source order', () => {
    expect(a2z.entries.map((e) => e.position)).toEqual(Array.from({ length: 474 }, (_, i) => i + 1));
  });

  it('every step name in the hand-written list is a heading line in the source', () => {
    const lines = new Set(a2zRaw.split('\n'));
    for (const step of A2Z_STEPS) expect(lines.has(step), step).toBe(true);
  });

  it('leaves no line unaccounted for', () => {
    expect(a2z.unparsed).toEqual([]);
  });
});

describe('canonical catalogue', () => {
  const entries = built.entries;

  it('is the committed generated file, byte for byte: the checklist records, then the site-check rows', () => {
    const committed = committedGenerated;
    expect(committed).toBe(renderGenerated(served));
    expect(CATALOGUE).toEqual(JSON.parse(JSON.stringify(served.entries)));
    expect(CATALOGUE.slice(0, entries.length)).toEqual(JSON.parse(JSON.stringify(entries)));
  });

  it('has one record per TUF row plus one per A2Z entry with no TUF row: 1,476 + 44', () => {
    expect(entries).toHaveLength(1520);
    expect(entries.filter((e) => e.tuf !== null)).toHaveLength(1476);
    expect(entries.filter((e) => e.tuf === null)).toHaveLength(44);
    expect(new Set(entries.map((e) => e.id)).size).toBe(1520);
  });

  it('places every A2Z entry in exactly one record, and loses none', () => {
    const positions = entries.flatMap((e) => e.a2z.map((a) => a.position)).sort((a, b) => a - b);
    expect(positions).toEqual(Array.from({ length: 474 }, (_, i) => i + 1));
    expect(built.a2zToCanonical.size).toBe(474);
  });

  it('merges only on equal normalised titles', () => {
    for (const e of entries) {
      if (e.tuf === null) continue;
      for (const a of e.a2z) expect(normaliseTitle(a.titleAsShown)).toBe(normaliseTitle(e.tuf.titleAsShown));
    }
  });

  it('keeps every source title verbatim on its ref', () => {
    const tufTitles = new Set(tuf.sections.flatMap((s) => s.rows.map((r) => r.titleAsShown)));
    for (const e of entries) if (e.tuf !== null) expect(tufTitles.has(e.tuf.titleAsShown)).toBe(true);
  });

  it('never invents a difficulty: null exactly where no source gives one', () => {
    for (const e of entries) {
      const sourceLabels = [
        ...(e.tuf !== null && e.tuf.difficulty !== 'Not shown in export' ? [e.tuf.difficulty] : []),
        ...e.a2z.map((a) => a.label).filter((l) => l !== 'Unlabelled'),
      ];
      if (sourceLabels.length === 0) expect(e.difficulty, e.id).toBeNull();
      else expect(sourceLabels, e.id).toContain(e.difficulty);
    }
  });

  it('counts kinds and flags the way the coverage report states them', () => {
    const kinds = (k: string) => entries.filter((e) => e.kind === k).length;
    expect([kinds('problem'), kinds('theory'), kinds('bundle'), kinds('heading')]).toEqual([1481, 35, 3, 1]);
    const flagged = (f: string) => entries.filter((e) => e.flags.includes(f as never)).length;
    expect(flagged('title-number-differs')).toBe(8);
    expect(flagged('topic-looks-like-a-title')).toBe(7);
    expect(flagged('topic-not-shown')).toBe(1);
    expect(flagged('same-title-twice-in-tuf')).toBe(4);
    expect(flagged('a2z-ambiguous-match')).toBe(2);
    expect(flagged('difficulty-differs')).toBe(0);
    expect(flagged('possible-duplicate')).toBe(0);
  });

  it('matches factorial in maths to the maths row and in recursion to the recursion row', () => {
    const byPos = (p: number) => built.a2zToCanonical.get(p);
    expect(entries.find((e) => e.id === byPos(26))?.topic).toBe('Mathematics');
    expect(entries.find((e) => e.id === byPos(52))?.topic).toBe('Recursion & Backtracking');
  });
});

describe('rows added by the TakeUForward site check (x001–x073)', () => {
  const added = withSiteRows.entries.slice(built.entries.length);
  const sourceRows = sourcesRaw
    .split(/\r?\n/)
    .filter((l) => l.trim() !== '')
    .map((l) => JSON.parse(l) as { id: string; title: string; catalogueFlags: string[]; best: { url: string; site: string; basis: string } | null });
  const flagged = sourceRows.filter((r) => r.catalogueFlags.includes('added-from-TUF-check'));

  it('adds exactly the 73 flagged dataset rows, x001 to x073, after the 1,520 checklist records', () => {
    expect(flagged).toHaveLength(73);
    expect(added.map((e) => e.id)).toEqual(Array.from({ length: 73 }, (_, i) => `x${String(i + 1).padStart(3, '0')}`));
    expect(new Set(withSiteRows.entries.map((e) => e.id)).size).toBe(1520 + 73);
  });

  it('keeps each row title and the page it was found on, word for word from the dataset', () => {
    for (const e of added) {
      const r = flagged.find((x) => x.id === e.id);
      expect(r, e.id).toBeDefined();
      expect(e.title, e.id).toBe(r?.title);
      expect(e.addedFrom?.url, e.id).toBe(r?.best?.url);
      expect(e.addedFrom?.site, e.id).toBe(r?.best?.site);
      expect(e.addedFrom?.basis, e.id).toBe(r?.best?.basis);
    }
  });

  it('claims nothing the checklists do not say: no difficulty, no checklist refs, flagged as added', () => {
    for (const e of added) {
      expect(e.difficulty, e.id).toBeNull();
      expect(e.tuf, e.id).toBeNull();
      expect(e.a2z, e.id).toEqual([]);
      expect(e.flags, e.id).toEqual(['added-from-tuf-check']);
    }
    for (const e of built.entries) expect(e.addedFrom, e.id).toBeUndefined();
  });
});

describe('rows moved from the SQL checklist', () => {
  const moved = served.entries.slice(withSiteRows.entries.length);

  it('files lc2097, the one non-database row of the SQL checklist, last, with its source', () => {
    expect(moved.map((e) => e.id)).toEqual(['lc2097']);
    const e = moved[0];
    expect(e?.title).toBe('Valid Arrangement of Pairs');
    expect(e?.flags).toEqual(['moved-from-sql-checklist']);
    expect(e?.difficulty).toBeNull();
    expect(e?.addedFrom?.url).toBe('https://leetcode.com/problems/valid-arrangement-of-pairs/');
    expect(new Set(served.entries.map((x) => x.id)).size).toBe(served.entries.length);
  });
});
