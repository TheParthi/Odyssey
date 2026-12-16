import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CmsInput {
  readonly width: number;
  /** One hash per row: column = ((a·key + b) mod 97) mod width. */
  readonly rows: ReadonlyArray<{ readonly a: number; readonly b: number }>;
  readonly stream: ReadonlyArray<number>;
  readonly queries: ReadonlyArray<number>;
}

export interface CmsOutput {
  readonly estimates: ReadonlyArray<number>;
  readonly table: ReadonlyArray<ReadonlyArray<number>>;
}

const P = 97;

export function solve(input: CmsInput, rec: Recorder): CmsOutput {
  const { width, rows } = input;
  if (!Number.isInteger(width) || width < 1) throw new Error('width must be a whole number ≥ 1');
  if (rows.length === 0) throw new Error('At least one hash row is needed');
  for (const k of [...input.stream, ...input.queries]) if (!Number.isInteger(k) || k < 0) throw new Error('Keys must be non-negative whole numbers');
  const col = (r: { a: number; b: number }, key: number): number => ((r.a * key + r.b) % P) % width;
  const table = rows.map(() => Array.from({ length: width }, () => 0));
  for (const key of input.stream) {
    rows.forEach((r, i) => {
      const row = table[i];
      if (row !== undefined) row[col(r, key)] = (row[col(r, key)] ?? 0) + 1;
    });
    rec.step(`add ${String(key)} → columns [${rows.map((r) => col(r, key)).join(', ')}]`, { table: table.map((t) => [...t]) });
  }
  const estimates = input.queries.map((key) => {
    const cells = rows.map((r, i) => table[i]?.[col(r, key)] ?? 0);
    const est = Math.min(...cells);
    rec.step(`estimate ${String(key)} = min(${cells.join(', ')}) = ${String(est)}`, { key, est });
    return est;
  });
  return { estimates, table };
}

const rows = [{ a: 1, b: 0 }, { a: 20, b: 3 }];

export const p104: BankProblem<CmsInput, CmsOutput> = {
  id: 'sd-104',
  source: { number: 104, title: 'Estimate Frequencies with Count-Min Sketch', section: 'Distributed Data Structures', topics: ['Count Min Sketch', 'Probabilistic Data Structures', 'Hashing', 'Streaming'], difficulty: 'Medium', access: 'free' },
  credit: credit(104, 'Estimate Frequencies with Count-Min Sketch', 'Distributed Data Structures'),
  statement:
    'A count-min sketch is a table of d rows × w counters. Adding a key increments, in every row, the counter at that row’s hash of the key; the estimate for a key is the minimum of its d counters. Row hashes here are ((a·key + b) mod 97) mod width so results can be checked by hand. ' +
    'Process the stream, then return the estimate for each query and the final table.',
  scenario: 'A CDN edge counts requests per URL to spot hot objects, but cannot keep a counter for every URL ever seen. A few kilobytes of sketch give estimates that are never too low.',
  requirements: ['Every row is updated per key.', 'Estimate = minimum over rows.', 'Keys are non-negative integers.'],
  constraints: ['Insert-only (no decrements).'],
  input: '{ width, rows: [{ a, b }], stream[], queries[] }',
  output: '{ estimates[], table[][] }',
  concepts: ['sketches', 'one-sided error (overestimates only)', 'hash collisions', 'memory vs accuracy (w, d)'],
  prerequisites: ['Hashing', 'Modulo'],
  intuition: 'Each counter is shared by several keys, so it can only over-count. Taking the smallest of several independent counters picks the least polluted one.',
  algorithm: ['For each key and row: increment table[row][hash(key)].', 'For a query: min over rows of table[row][hash(key)].'],
  pseudocode: ['add(x): for i: T[i][h_i(x)] += 1', 'est(x) = min_i T[i][h_i(x)]'],
  solve,
  code: [
    { src: 'const col = (r: { a: number; b: number }, key: number): number => ((r.a * key + r.b) % P) % width;', what: 'The row hash.', why: 'Different rows must scatter keys differently so collisions differ.', how: 'Mod a prime first, then the width.' },
    { src: 'if (row !== undefined) row[col(r, key)] = (row[col(r, key)] ?? 0) + 1;', what: 'Counts the key in every row.', why: 'Each row gives an independent upper bound.', how: 'One counter per row.' },
    { src: 'const est = Math.min(...cells);', what: 'The estimate.', why: 'All cells over-count or are exact; the minimum is the tightest bound.', how: 'Minimum of d cells.', alternative: 'Conservative update increments only the cells equal to the current minimum, reducing over-counting.' },
    { src: 'return { estimates, table };', what: 'Answers and the table.', why: 'The table shows where collisions happened.', how: 'Table rows in hash order.' },
  ],
  sample: { width: 5, rows, stream: [3, 3, 8, 1, 3, 8], queries: [3, 8, 1, 4] },
  cases: [
    { name: 'collision inflates one key', kind: 'example', input: { width: 5, rows, stream: [3, 3, 8, 1, 3, 8], queries: [3, 8, 1, 4] }, expected: { estimates: [4, 2, 1, 0], table: [[0, 1, 0, 5, 0], [0, 2, 0, 4, 0]] }, why: '3 really occurs 3 times; both of its cells are shared (with 8, then with 1), so the best bound is 4.' },
    { name: 'empty stream', kind: 'edge', input: { width: 3, rows, stream: [], queries: [7] }, expected: { estimates: [0], table: [[0, 0, 0], [0, 0, 0]] }, why: 'Nothing counted.' },
    { name: 'a sketch that is too small', kind: 'failure', input: { width: 1, rows: [{ a: 1, b: 0 }], stream: [1, 2, 3, 4], queries: [1, 9] }, expected: { estimates: [4, 4], table: [[4]] }, why: 'One counter: every key looks like the whole stream, even one never seen.' },
  ],
  invalid: [{ name: 'zero width', input: { width: 0, rows, stream: [], queries: [] }, error: 'width must be', why: 'No counters.' }],
  failureScenarios: ['Undersized sketches report every key as hot (the failure case).', 'Correlated hash functions make the rows collide together, so the minimum does not help.'],
  alternatives: [
    { name: 'Exact hash map', tradeoff: 'Exact; memory grows with distinct keys.' },
    { name: 'Space-Saving / Misra–Gries', tradeoff: 'Tracks top keys directly with bounded memory.' },
  ],
  complexity: { time: 'O(d) per add and query', space: 'O(d × w)', note: 'Error ≤ εN with probability 1 − δ for w = ⌈e/ε⌉, d = ⌈ln 1/δ⌉.' },
  mistakes: ['Averaging rows instead of taking the minimum.', 'Using one hash for all rows.', 'Expecting underestimates.'],
  hints: ['Which counters does key 3 touch?', 'Who else touches them?', 'Which one is least polluted?'],
  practice: ['Change row 2 to a = 7, b = 1 and recompute.', 'Pick w and d for error 1% of the stream at 99% confidence.'],
  assessment: [
    { competency: 'predictive', prompt: 'A key’s cells are 9, 4, 6. Estimate?', options: ['4', '6', '19/3'], answer: 0, why: 'Minimum.' },
    { competency: 'conceptual', prompt: 'Why can a count-min sketch never underestimate?', answer: 'Each of the key’s counters received all of its increments plus possibly others’, so every cell — and their minimum — is at least the true count.', why: 'One-sided error.' },
  ],
};
