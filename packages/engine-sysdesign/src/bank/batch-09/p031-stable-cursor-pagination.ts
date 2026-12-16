import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface FeedItem { readonly id: string; readonly createdAt: number }

export interface PaginationInput {
  readonly items: ReadonlyArray<FeedItem>;
  readonly pageSize: number;
  /** Items inserted just before page k (0-based) is fetched. */
  readonly insertBeforePage: ReadonlyArray<{ readonly page: number; readonly items: ReadonlyArray<FeedItem> }>;
}

export interface PaginationOutput {
  readonly cursorPages: ReadonlyArray<ReadonlyArray<string>>;
  readonly offsetPages: ReadonlyArray<ReadonlyArray<string>>;
  readonly duplicatesWithOffset: ReadonlyArray<string>;
}

const newestFirst = (a: FeedItem, b: FeedItem): number => b.createdAt - a.createdAt || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);

export function solve(input: PaginationInput, rec: Recorder): PaginationOutput {
  if (!Number.isInteger(input.pageSize) || input.pageSize < 1) throw new Error('pageSize must be ≥ 1');
  const list = [...input.items];
  if (new Set(list.map((i) => i.id)).size !== list.length) throw new Error('Item ids must be unique');
  const cursorPages: string[][] = [];
  const offsetPages: string[][] = [];
  let cursor: FeedItem | null = null;
  for (let page = 0; page < 1000; page++) {
    for (const ins of input.insertBeforePage) if (ins.page === page) list.push(...ins.items);
    const sorted = [...list].sort(newestFirst);
    const c: FeedItem | null = cursor;
    const after: FeedItem[] = c === null ? sorted : sorted.filter((i) => newestFirst(c, i) < 0);
    const byCursor: FeedItem[] = after.slice(0, input.pageSize);
    const byOffset = sorted.slice(page * input.pageSize, (page + 1) * input.pageSize);
    if (byCursor.length === 0) break;
    cursorPages.push(byCursor.map((i) => i.id));
    offsetPages.push(byOffset.map((i) => i.id));
    rec.step(`page ${String(page)}: cursor → [${byCursor.map((i) => i.id).join(', ')}], offset ${String(page * input.pageSize)} → [${byOffset.map((i) => i.id).join(', ')}]`, { page });
    cursor = byCursor[byCursor.length - 1] ?? null;
    if (byCursor.length < input.pageSize) break;
  }
  const seen = new Map<string, number>();
  for (const id of offsetPages.flat()) seen.set(id, (seen.get(id) ?? 0) + 1);
  const duplicatesWithOffset = [...seen].filter(([, n]) => n > 1).map(([id]) => id).sort();
  return { cursorPages, offsetPages, duplicatesWithOffset };
}

const it5: FeedItem[] = [{ id: 'a', createdAt: 50 }, { id: 'b', createdAt: 40 }, { id: 'c', createdAt: 30 }, { id: 'd', createdAt: 20 }, { id: 'e', createdAt: 10 }];

export const p031: BankProblem<PaginationInput, PaginationOutput> = {
  id: 'sd-031',
  source: { number: 31, title: 'Implement Stable Cursor Pagination', section: 'Caching', topics: ['REST API', 'Pagination', 'Sorting'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(31, 'Implement Stable Cursor Pagination', 'Caching'),
  statement:
    'A feed is listed newest first (createdAt descending, then id descending). Page through it two ways: with a cursor (each page starts strictly after the last item of the previous page in that order) and with offsets (page k = positions k·size …). New items may be inserted before a page is fetched. ' +
    'Stop when a cursor page is short or empty. Return both page lists and the ids the offset method returned more than once.',
  scenario: 'A user scrolls a social feed while new posts arrive. With offset pagination they see the same post twice; with a cursor they do not.',
  requirements: ['Order (createdAt desc, id desc).', 'Cursor comparison uses the full order key.', 'Unique ids.'],
  constraints: ['Inserts only; no deletes.'],
  input: '{ items, pageSize, insertBeforePage: [{ page, items }] }',
  output: '{ cursorPages, offsetPages, duplicatesWithOffset }',
  concepts: ['cursor vs offset pagination', 'stable ordering with tie-breakers', 'consistency under concurrent inserts'],
  prerequisites: ['Problem 64 (keyset cursor)'],
  intuition: 'An offset counts positions, and positions shift when new items arrive. A cursor remembers a place in the order, which does not move.',
  algorithm: ['Before each page apply inserts.', 'Cursor page: items after the cursor, first size.', 'Offset page: slice at k·size.'],
  pseudocode: ['sorted = sort(list, newest first)', 'cursorPage = first size of [i in sorted if i after cursor]', 'offsetPage = sorted[k*size:(k+1)*size]'],
  solve,
  code: [
    { src: 'const newestFirst = (a: FeedItem, b: FeedItem): number => b.createdAt - a.createdAt', what: 'The total order.', why: 'A cursor only works on an order with no ties.', how: 'Time, then id.' },
    { src: 'const after: FeedItem[] = c === null ? sorted : sorted.filter((i) => newestFirst(c, i) < 0);', what: 'Items after the cursor.', why: 'Independent of how many items were inserted before it.', how: 'Strictly after in the same order.' },
    { src: 'const byOffset = sorted.slice(page * input.pageSize, (page + 1) * input.pageSize);', what: 'Offset paging.', why: 'Shown for contrast: positions shift on insert.', how: 'Slice by position.' },
    { src: 'const duplicatesWithOffset = [...seen].filter(([, n]) => n > 1)', what: 'Ids returned twice.', why: 'The visible symptom users notice.', how: 'Counts across offset pages.', alternative: 'Snapshotting the list at the first request also fixes offsets, at a storage cost.' },
  ],
  sample: { items: it5, pageSize: 2, insertBeforePage: [{ page: 1, items: [{ id: 'x', createdAt: 60 }] }] },
  cases: [
    { name: 'no inserts', kind: 'example', input: { items: it5, pageSize: 2, insertBeforePage: [] }, expected: { cursorPages: [['a', 'b'], ['c', 'd'], ['e']], offsetPages: [['a', 'b'], ['c', 'd'], ['e']], duplicatesWithOffset: [] }, why: 'Both agree when nothing changes.' },
    { name: 'a new post during scrolling', kind: 'failure', input: { items: it5, pageSize: 2, insertBeforePage: [{ page: 1, items: [{ id: 'x', createdAt: 60 }] }] }, expected: { cursorPages: [['a', 'b'], ['c', 'd'], ['e']], offsetPages: [['a', 'b'], ['b', 'c'], ['d', 'e']], duplicatesWithOffset: ['b'] }, why: 'x shifts every position by one; offsets repeat b.' },
    { name: 'equal timestamps', kind: 'edge', input: { items: [{ id: 'p', createdAt: 10 }, { id: 'q', createdAt: 10 }, { id: 'r', createdAt: 10 }], pageSize: 2, insertBeforePage: [] }, expected: { cursorPages: [['r', 'q'], ['p']], offsetPages: [['r', 'q'], ['p']], duplicatesWithOffset: [] }, why: 'Id breaks the tie so the cursor knows where it stopped.' },
  ],
  invalid: [{ name: 'zero page size', input: { items: it5, pageSize: 0, insertBeforePage: [] }, error: 'pageSize must be', why: 'No progress.' }],
  failureScenarios: ['Offset pagination duplicates or skips items under inserts/deletes (the failure case).', 'A cursor on createdAt alone skips items that share a timestamp.'],
  alternatives: [
    { name: 'Offset with a snapshot', tradeoff: 'Stable; must keep snapshots.' },
    { name: 'Page tokens encoding the cursor', tradeoff: 'Same as cursors, opaque to clients.' },
  ],
  complexity: { time: 'O(pages × n log n) here', space: 'O(n)', note: 'With an index on (createdAt, id) each page is O(log n + size).' },
  mistakes: ['Cursor on a non-unique key.', 'Using ≤ instead of < (repeats the last item).', 'Mixing sort orders between pages.'],
  hints: ['What changes when an item is inserted at the top?', 'What does a cursor remember?', 'How are ties ordered?'],
  practice: ['Add a delete before page 1 and compare.', 'Encode the cursor as an opaque base64 token.'],
  assessment: [
    { competency: 'predictive', prompt: 'Offset paging, size 10; 3 new items arrive before page 2. Effect?', options: ['3 items repeated', '3 skipped', 'none'], answer: 0, why: 'Everything shifts down by 3.' },
    { competency: 'conceptual', prompt: 'Why does a cursor need a tie-breaker?', answer: 'Without a unique order, items equal to the cursor on the sort key can be repeated or skipped.', why: 'Total order.' },
  ],
};
