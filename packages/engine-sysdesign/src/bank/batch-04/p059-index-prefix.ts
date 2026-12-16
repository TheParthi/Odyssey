import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PrefixInput {
  /** The composite index's columns, in order. */
  readonly indexColumns: ReadonlyArray<string>;
  /** The query's predicates: equality or a range, per column. */
  readonly predicates: Readonly<Record<string, 'eq' | 'range'>>;
}

export interface PrefixOutput {
  /** Leading index columns the query can use to narrow the search. */
  readonly usable: ReadonlyArray<string>;
  /** Predicates the index cannot narrow (filtered after the index lookup). */
  readonly filteredAfter: ReadonlyArray<string>;
  readonly indexUseful: boolean;
}

export function solve(input: PrefixInput, rec: Recorder): PrefixOutput {
  if (new Set(input.indexColumns).size !== input.indexColumns.length) throw new Error('An index cannot list a column twice');
  const usable: string[] = [];
  for (const col of input.indexColumns) {
    const p = input.predicates[col];
    if (p === undefined) { rec.step(`${col}: no predicate → the prefix stops here`, { usable: [...usable] }); break; }
    usable.push(col);
    if (p === 'range') { rec.step(`${col}: range → usable, but columns after it cannot narrow further`, { usable: [...usable] }); break; }
    rec.step(`${col}: equality → usable, continue`, { usable: [...usable] });
  }
  const used = new Set(usable);
  const filteredAfter = Object.keys(input.predicates).filter((c) => !used.has(c)).sort();
  rec.step(`Usable prefix (${usable.join(', ') || 'none'}); filtered afterwards: ${filteredAfter.join(', ') || 'none'}`, { usable, filteredAfter });
  return { usable, filteredAfter, indexUseful: usable.length > 0 };
}

const idx = ['tenant_id', 'status', 'created_at'];

export const p059: BankProblem<PrefixInput, PrefixOutput> = {
  id: 'sd-059',
  source: { number: 59, title: 'Match a Composite Index Prefix', section: 'Database Scaling Techniques', topics: ['Indexing', 'Databases', 'Hash Set'], difficulty: 'Medium', access: 'free' },
  credit: credit(59, 'Match a Composite Index Prefix', 'Database Scaling Techniques'),
  statement:
    'A composite B-tree index on columns (c1, c2, …) can narrow a search using a leftmost prefix of its columns: each column with an equality predicate, then at most one column with a range, stopping at the first column with no predicate. ' +
    'Given the index columns and a query’s predicates, return the usable prefix, the predicates left to filter afterwards, and whether the index helps at all.',
  scenario: 'An index on (tenant_id, status, created_at) makes one dashboard fast and another slow. The slow query filters on status and created_at but not tenant_id.',
  requirements: ['Walk index columns in order.', 'Stop after the first range, or at the first column without a predicate.', 'Report leftover predicates sorted.'],
  constraints: ['Equality and range only; skip-scan and index-only tricks are extensions.'],
  input: '{ indexColumns, predicates: { column: eq | range } }',
  output: '{ usable, filteredAfter, indexUseful }',
  concepts: ['composite indexes', 'leftmost-prefix rule', 'equality before range', 'index column order'],
  prerequisites: ['Problem 46 (B-tree)'],
  intuition: 'A composite index is sorted like a phone book: by surname, then first name. You can find all "Smith"s, or "Smith, John", but not every "John".',
  algorithm: ['For each index column in order: no predicate → stop; equality → use and continue; range → use and stop.', 'Everything else is filtered afterwards.'],
  pseudocode: ['for c in index:', '  if c not in preds: break', '  usable.add(c)', '  if preds[c] == range: break', 'after = preds - usable'],
  solve,
  code: [
    { src: "if (p === undefined) { rec.step(`${col}: no predicate → the prefix stops here`", what: 'A gap ends the prefix.', why: 'Without a value for this column, the entries for later columns are scattered across the index.', how: 'Breaks out of the loop.' },
    { src: "if (p === 'range') {", what: 'A range ends the prefix after using it.', why: 'Within a range of c2, c3 values are not sorted as a whole, so c3 cannot narrow further.', how: 'Pushes the column, then stops.', alternative: 'Put equality columns first when designing the index, so ranges come last.' },
    { src: 'const filteredAfter = Object.keys(input.predicates).filter((c) => !used.has(c)).sort();', what: 'Leftover predicates.', why: 'They still apply, but row by row after the index lookup.', how: 'Set difference, sorted for a stable answer.' },
    { src: 'indexUseful: usable.length > 0', what: 'Whether the index narrows anything.', why: 'No usable prefix means a full scan (or another index).', how: 'Empty prefix → false.' },
  ],
  sample: { indexColumns: idx, predicates: { tenant_id: 'eq', created_at: 'range' } },
  cases: [
    { name: 'equality then range', kind: 'example', input: { indexColumns: idx, predicates: { tenant_id: 'eq', status: 'eq', created_at: 'range' } }, expected: { usable: ['tenant_id', 'status', 'created_at'], filteredAfter: [], indexUseful: true }, why: 'The ideal query for this index.' },
    { name: 'a gap in the middle', kind: 'example', input: { indexColumns: idx, predicates: { tenant_id: 'eq', created_at: 'range' } }, expected: { usable: ['tenant_id'], filteredAfter: ['created_at'], indexUseful: true }, why: 'No status predicate: created_at must be filtered.' },
    { name: 'range first', kind: 'edge', input: { indexColumns: idx, predicates: { tenant_id: 'range', status: 'eq' } }, expected: { usable: ['tenant_id'], filteredAfter: ['status'], indexUseful: true }, why: 'After a range, later columns cannot narrow.' },
    { name: 'missing leading column', kind: 'failure', input: { indexColumns: idx, predicates: { status: 'eq', created_at: 'range' } }, expected: { usable: [], filteredAfter: ['created_at', 'status'], indexUseful: false }, why: 'The slow dashboard: no tenant_id, no index use.' },
  ],
  invalid: [{ name: 'column listed twice', input: { indexColumns: ['a', 'a'], predicates: {} }, error: 'twice', why: 'Not a valid index.' }],
  failureScenarios: ['Adding an index for each query shape slows writes and wastes memory.', 'Some engines can skip-scan a missing low-cardinality leading column; relying on it is fragile.'],
  alternatives: [
    { name: 'A second index on (status, created_at)', tradeoff: 'Serves the slow query; costs write amplification and storage.' },
    { name: 'Reorder the index', tradeoff: 'Helps one query shape and may hurt another.' },
  ],
  complexity: { time: 'O(index columns + predicates)', space: 'O(predicates)', note: '' },
  mistakes: ['Assuming any indexed column helps on its own.', 'Putting range columns before equality columns in the index.', 'Forgetting leftover predicates still apply.'],
  hints: ['Think of a phone book sorted by surname then first name.', 'Which lookups can you do without a surname?', 'What stops you after a range of surnames?'],
  practice: ['Design one index that serves both dashboards in the scenario.', 'Add IN-lists (several equality values) and decide how they behave.'],
  assessment: [
    { competency: 'predictive', prompt: 'Index (a, b, c). WHERE a = 1 AND c = 5. Usable prefix?', options: ['a', 'a, c', 'a, b, c', 'none'], answer: 0, why: 'b is missing.' },
    { competency: 'applicative', prompt: 'Queries filter on user_id = ? and a date range. Which column order?', options: ['(date, user_id)', '(user_id, date)'], answer: 1, why: 'Equality first, range last.' },
  ],
};
