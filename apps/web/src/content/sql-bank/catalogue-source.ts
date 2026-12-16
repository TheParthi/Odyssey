/**
 * The SQL problem bank's catalogue, parsed from the owner's Combined SQL Practice Checklist.
 *
 * **What the input is.** `source/combined-sql-checklist.transcribed.txt`: the 11-page PDF
 * transcribed row by row on 2026-12-07 (it reached Odyssey as page text inside the
 * conversation, not as a file). The checklist itself merges a TakeUForward list and a LeetCode
 * list and says so in its header. This module reads that text and nothing else.
 *
 * **What it refuses to do.** It does not invent a problem URL, a statement, a schema or an
 * expected output; it does not assign a topic to the 285 LeetCode rows the source left without
 * one; it does not "fix" a difficulty. Each record keeps the source ids as printed.
 *
 * **Odyssey's own classification, labelled as such.** `scope` says whether the row's source
 * section falls inside the approved first-release SQL curriculum (which ends at duplicate rows
 * in joins). It is derived only from the section heading the source printed, never from a
 * guess about the problem, and rows without a section are `unclassified`.
 *
 * No imports, so the generator runs it under Node's type stripping and the test under Vitest.
 */

export interface SourceRef {
  readonly platform: 'TakeUForward' | 'LeetCode';
  /** The platform's own number, as printed. */
  readonly number: number;
  /** As printed: Basic/Core/Pro for TakeUForward, Easy/Medium/Hard for LeetCode, or null. */
  readonly difficulty: string | null;
}

export type Scope = 'first-release' | 'future' | 'unclassified';

export interface SqlCatalogueEntry {
  /** Stable id: `lc<number>` when a LeetCode id is printed, otherwise `tuf<number>`. */
  readonly id: string;
  /** The checklist's own row number, 1..377. */
  readonly row: number;
  readonly title: string;
  /** The section heading the row sits under, or null when the source gave none. */
  readonly section: string | null;
  readonly sources: ReadonlyArray<SourceRef>;
  /** LeetCode acceptance rate as printed, or null when the row shows a dash. */
  readonly acceptance: string | null;
  readonly scope: Scope;
  /** Facts about the row the parser could not resolve, recorded instead of guessed. */
  readonly flags: ReadonlyArray<'no-topic-in-source' | 'incomplete-source-entry'>;
}

export interface ChecklistParse {
  readonly declared: {
    combined: number;
    merged: number;
    tuf: number;
    leetcode: number;
    tufByDifficulty: { basic: number; core: number; pro: number };
    lcByDifficulty: { easy: number; medium: number; hard: number };
  };
  readonly sections: ReadonlyArray<{ heading: string; declared: number; rows: number }>;
  readonly entries: ReadonlyArray<SqlCatalogueEntry>;
  readonly unparsed: ReadonlyArray<string>;
}

/**
 * The checklist's sections that the approved first-release curriculum covers (units 1–14 of the
 * SQL brief: through filtering, NULL, aggregation, grouping, joins and duplicate rows). The
 * others are recorded as future scope rather than dropped: window functions, CTEs, subqueries,
 * set operations, reshaping, string and date functions are outside the approved boundary until
 * the owner approves a change.
 */
export const FIRST_RELEASE_SECTIONS: ReadonlySet<string> = new Set([
  'Aggregation & Grouping',
  'Conditional Logic & NULL Handling',
  'Data Modification & Schema',
  'Filtering & Sorting',
  'Joins & Relationships',
]);

const NO_TOPIC = 'LeetCode — topic not provided in uploaded list';
const INCOMPLETE = 'LeetCode — incomplete source entry';

const HEADER =
  /^# Header as printed: Combined unique entries (\d+) · Duplicates merged (\d+) · TakeUForward entries (\d+) ·$/;
const HEADER2 =
  /^# LeetCode entries (\d+) · TUF Basic\/Core\/Pro (\d+)\/(\d+)\/(\d+) · LeetCode Easy\/Medium\/Hard (\d+)\/(\d+)\/(\d+)\.$/;
const SECTION = /^## (.+) \((\d+)\)$/;
const ROW = /^(\d+)\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)$/;

function refs(ids: string, difficulty: string): SourceRef[] {
  const parts = ids.split(' / ').map((s) => s.trim());
  const diffs = difficulty.split(' / ').map((s) => s.trim());
  return parts.map((p, i) => {
    const m = /^(TUF|LC) (\d+)$/.exec(p);
    if (m === null) throw new Error(`Unrecognised source id "${p}"`);
    const d = diffs.length === parts.length ? diffs[i] : diffs[0];
    return {
      platform: m[1] === 'TUF' ? 'TakeUForward' : 'LeetCode',
      number: Number(m[2]),
      difficulty: d === undefined || d === 'Not provided in source' ? null : d,
    } satisfies SourceRef;
  });
}

export function parseChecklist(text: string): ChecklistParse {
  const declared = {
    combined: 0, merged: 0, tuf: 0, leetcode: 0,
    tufByDifficulty: { basic: 0, core: 0, pro: 0 },
    lcByDifficulty: { easy: 0, medium: 0, hard: 0 },
  };
  const sections: Array<{ heading: string; declared: number; rows: number }> = [];
  const entries: SqlCatalogueEntry[] = [];
  const unparsed: string[] = [];
  for (const line of text.split('\n')) {
    if (line.trim() === '') continue;
    const h = HEADER.exec(line);
    if (h !== null) {
      declared.combined = Number(h[1]); declared.merged = Number(h[2]); declared.tuf = Number(h[3]);
      continue;
    }
    const h2 = HEADER2.exec(line);
    if (h2 !== null) {
      declared.leetcode = Number(h2[1]);
      declared.tufByDifficulty = { basic: Number(h2[2]), core: Number(h2[3]), pro: Number(h2[4]) };
      declared.lcByDifficulty = { easy: Number(h2[5]), medium: Number(h2[6]), hard: Number(h2[7]) };
      continue;
    }
    if (line.startsWith('#') && !line.startsWith('## ')) continue;
    const s = SECTION.exec(line);
    if (s !== null) {
      sections.push({ heading: s[1] ?? '', declared: Number(s[2]), rows: 0 });
      continue;
    }
    const r = ROW.exec(line);
    const current = sections.at(-1);
    if (r === null || current === undefined) {
      unparsed.push(line);
      continue;
    }
    current.rows++;
    const sources = refs(r[2] ?? '', r[4] ?? '');
    const lc = sources.find((x) => x.platform === 'LeetCode');
    const tuf = sources.find((x) => x.platform === 'TakeUForward');
    const id = lc !== undefined ? `lc${String(lc.number)}` : `tuf${String(tuf?.number ?? 0)}`;
    const heading = current.heading;
    const section = heading === NO_TOPIC || heading === INCOMPLETE ? null : heading;
    const flags: Array<SqlCatalogueEntry['flags'][number]> = [];
    if (heading === NO_TOPIC) flags.push('no-topic-in-source');
    if (heading === INCOMPLETE) flags.push('incomplete-source-entry');
    const acceptance = (r[5] ?? '').trim();
    entries.push({
      id,
      row: Number(r[1]),
      title: (r[3] ?? '').trim(),
      section,
      sources,
      acceptance: acceptance === '—' ? null : acceptance,
      scope: section === null ? 'unclassified' : FIRST_RELEASE_SECTIONS.has(section) ? 'first-release' : 'future',
      flags,
    });
  }
  return { declared, sections, entries, unparsed };
}

export function renderGenerated(entries: ReadonlyArray<SqlCatalogueEntry>): string {
  return (
    '// GENERATED by scripts/sql-bank/build-catalogue.mjs from source/combined-sql-checklist.transcribed.txt. Do not edit.\n' +
    '// catalogue.test.ts fails if this file differs from what the script would write.\n' +
    "import type { SqlCatalogueEntry } from './catalogue-source.js';\n\n" +
    `export const SQL_CATALOGUE: ReadonlyArray<SqlCatalogueEntry> = JSON.parse(${JSON.stringify(JSON.stringify(entries))});\n`
  );
}
