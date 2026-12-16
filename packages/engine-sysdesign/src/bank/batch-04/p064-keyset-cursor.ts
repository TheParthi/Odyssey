import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface Row { readonly createdAt: number; readonly id: number }

export interface KeysetInput {
  /** Rows sorted newest first: createdAt descending, then id descending. */
  readonly rows: ReadonlyArray<Row>;
  /** The last row of the previous page, or null for the first page. */
  readonly after: Row | null;
  readonly limit: number;
}

export interface KeysetOutput {
  readonly page: ReadonlyArray<number>;
  readonly nextCursor: Row | null;
}

/** True when a sorts strictly after b in (createdAt desc, id desc) order. */
export const comesAfter = (a: Row, b: Row): boolean => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);

export function solve(input: KeysetInput, rec: Recorder): KeysetOutput {
  const { rows, after, limit } = input;
  if (!Number.isInteger(limit) || limit < 1) throw new Error('limit must be a whole number ≥ 1');
  for (let i = 1; i < rows.length; i++) {
    const prev = rows[i - 1];
    const cur = rows[i];
    if (prev !== undefined && cur !== undefined && !comesAfter(cur, prev)) throw new Error('rows must be sorted by (createdAt desc, id desc) with no duplicates');
  }
  let lo = 0;
  if (after !== null) {
    let hi = rows.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const r = rows[mid];
      if (r !== undefined && !comesAfter(r, after)) lo = mid + 1;
      else hi = mid;
    }
  }
  const pageRows = rows.slice(lo, lo + limit);
  const last = pageRows.at(-1);
  const nextCursor = last !== undefined && lo + limit < rows.length ? { createdAt: last.createdAt, id: last.id } : null;
  rec.step(`${after === null ? 'First page' : `After (${String(after.createdAt)}, ${String(after.id)})`}: binary search → index ${String(lo)}; page ${pageRows.map((r) => r.id).join(', ') || '(empty)'}; next cursor ${nextCursor === null ? 'none' : `(${String(nextCursor.createdAt)}, ${String(nextCursor.id)})`}`, { lo, page: pageRows.map((r) => r.id), nextCursor });
  return { page: pageRows.map((r) => r.id), nextCursor };
}

const rows: Row[] = [
  { createdAt: 500, id: 9 }, { createdAt: 500, id: 7 }, { createdAt: 500, id: 4 },
  { createdAt: 400, id: 8 }, { createdAt: 300, id: 6 }, { createdAt: 300, id: 5 },
];

export const p064: BankProblem<KeysetInput, KeysetOutput> = {
  id: 'sd-064',
  source: { number: 64, title: 'Page with a Compound Keyset Cursor', section: 'Databases', topics: ['Query Optimization', 'Pagination', 'Binary Search', 'Databases'], difficulty: 'Medium', access: 'free' },
  credit: credit(64, 'Page with a Compound Keyset Cursor', 'Databases'),
  statement:
    'Rows are ordered newest first by (createdAt descending, id descending); several rows can share a createdAt. Return the page of up to `limit` row ids that come strictly after the cursor row (or the first page when the cursor is null), and the next cursor — the last row returned — or null if nothing follows. ' +
    'Find the start with binary search on the compound key.',
  scenario: 'A feed paged with OFFSET skips and repeats posts when new ones arrive, and gets slower on every page. Paging by "after (createdAt, id)" is stable and uses the index directly.',
  requirements: ['Strictly after the cursor in compound order.', 'The id breaks createdAt ties, so no row is skipped or repeated.', 'nextCursor null on the last page.'],
  constraints: ['Rows are already in index order; the cursor row itself may have been deleted.'],
  input: '{ rows: [{ createdAt, id }], after: { createdAt, id } | null, limit }',
  output: '{ page: id[], nextCursor }',
  concepts: ['keyset (seek) pagination', 'compound sort keys', 'tie-breakers', 'OFFSET cost'],
  prerequisites: ['Problem 38 (cursor long polling)', 'Problem 59 (index prefixes)'],
  intuition: 'A timestamp alone is not a unique bookmark when many rows share it. Add the id and the bookmark points to exactly one place.',
  algorithm: ['Binary-search the first row strictly after the cursor in (createdAt desc, id desc) order.', 'Take limit rows.', 'Cursor = last row if more remain.'],
  pseudocode: ['i = first index where row comes after cursor', 'page = rows[i : i + limit]', 'next = page.last if i + limit < len(rows) else null'],
  solve,
  code: [
    { src: 'export const comesAfter = (a: Row, b: Row): boolean => a.createdAt < b.createdAt || (a.createdAt === b.createdAt && a.id < b.id);', what: 'The compound order.', why: 'Both columns together make each position unique.', how: 'In SQL: WHERE (created_at, id) < (:c, :id) ORDER BY created_at DESC, id DESC.' },
    { src: 'if (prev !== undefined && cur !== undefined && !comesAfter(cur, prev))', what: 'Checks the rows really are in index order.', why: 'Binary search on unsorted rows returns wrong pages silently.', how: 'Each row must come strictly after the one before it.' },
    { src: 'if (r !== undefined && !comesAfter(r, after)) lo = mid + 1;', what: 'Binary search for the first row after the cursor.', why: 'An index seek, not a scan of skipped rows.', how: 'Works even if the cursor row was deleted.', alternative: 'OFFSET n reads and discards n rows every time, and shifts when rows are inserted.' },
    { src: 'const nextCursor = last !== undefined && lo + limit < rows.length ? { createdAt: last.createdAt, id: last.id } : null;', what: 'The bookmark for the next page.', why: 'The client returns it to continue exactly here.', how: 'null signals the end.' },
  ],
  sample: { rows, after: null, limit: 2 },
  cases: [
    { name: 'tie on createdAt across a page boundary', kind: 'example', input: { rows, after: { createdAt: 500, id: 7 }, limit: 2 }, expected: { page: [4, 8], nextCursor: { createdAt: 400, id: 8 } }, why: 'Row 4 shares createdAt 500 with the cursor and is still returned.' },
    { name: 'first page', kind: 'edge', input: { rows, after: null, limit: 3 }, expected: { page: [9, 7, 4], nextCursor: { createdAt: 500, id: 4 } }, why: 'No cursor.' },
    { name: 'last page', kind: 'edge', input: { rows, after: { createdAt: 400, id: 8 }, limit: 5 }, expected: { page: [6, 5], nextCursor: null }, why: 'Nothing after.' },
    { name: 'cursor row was deleted', kind: 'failure', input: { rows, after: { createdAt: 450, id: 1 }, limit: 1 }, expected: { page: [8], nextCursor: { createdAt: 400, id: 8 } }, why: 'Seek still lands correctly — OFFSET would have shifted.' },
  ],
  invalid: [{ name: 'unsorted rows', input: { rows: [{ createdAt: 1, id: 1 }, { createdAt: 2, id: 2 }], after: null, limit: 1 }, error: 'sorted', why: 'Order is required.' }],
  failureScenarios: ['Paging by createdAt alone skips rows that share the boundary timestamp.', 'Changing sort order between requests invalidates cursors; encode the sort in the cursor.'],
  alternatives: [
    { name: 'OFFSET/LIMIT', tradeoff: 'Allows jumping to page 50; slow for deep pages and unstable under inserts.' },
    { name: 'Opaque encoded cursor', tradeoff: 'Same mechanism, hidden from clients so the format can change.' },
  ],
  complexity: { time: 'O(log n + limit)', space: 'O(limit)', note: 'With an index on (created_at, id).' },
  mistakes: ['Cursor on createdAt only.', 'Using ≤ instead of strictly after (repeats the boundary row).', 'Sorting by one direction and comparing in the other.'],
  hints: ['Why is createdAt alone ambiguous?', 'Write the comparison for "comes after" with two columns.', 'Where does the next page begin?'],
  practice: ['Write the SQL row-value comparison for this cursor.', 'Add backwards paging (newer than the cursor).'],
  assessment: [
    { competency: 'predictive', prompt: 'Cursor (500, 9) on the sample, limit 1. Page?', options: ['[9]', '[7]', '[4]', '[8]'], answer: 1, why: 'Next in (desc, desc) order.' },
    { competency: 'conceptual', prompt: 'Why does keyset pagination stay fast on deep pages?', answer: 'It seeks directly to the cursor in the index instead of reading and discarding all earlier rows.', why: 'Seek vs offset.' },
  ],
};
