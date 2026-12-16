import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SkewInput { readonly reducers: number; readonly counts: Readonly<Record<string, number>> }

export interface SkewOutput {
  readonly loads: ReadonlyArray<number>;
  readonly maxReducer: number;
  readonly skew: number;
  readonly hotKeys: ReadonlyArray<string>;
}

const fnv1a = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
};

export function solve(input: SkewInput, rec: Recorder): SkewOutput {
  if (!Number.isInteger(input.reducers) || input.reducers < 1) throw new Error('Need at least one reducer');
  const loads: number[] = Array.from({ length: input.reducers }, () => 0);
  let total = 0;
  for (const [key, n] of Object.entries(input.counts)) {
    const r = fnv1a(key) % input.reducers;
    loads[r] = (loads[r] ?? 0) + n;
    total += n;
    rec.step(`${key} (${String(n)} records) → reducer ${String(r)}`, { loads: [...loads] });
  }
  const mean = total / input.reducers;
  const max = Math.max(...loads);
  const hotKeys = Object.entries(input.counts).filter(([, n]) => n > mean).map(([k]) => k).sort();
  const skew = mean === 0 ? 1 : Math.round((max / mean) * 100) / 100;
  rec.step(`max ${String(max)} vs mean ${mean.toFixed(2)} → skew ${String(skew)}`, { skew });
  return { loads, maxReducer: loads.indexOf(max), skew, hotKeys };
}

const counts = { the: 50, a: 30, cat: 5, dog: 5, sat: 4, mat: 3, on: 3 };

export const p121: BankProblem<SkewInput, SkewOutput> = {
  id: 'sd-121',
  source: { number: 121, title: 'Analyze MapReduce Reducer Skew', section: 'Big Data Processing', topics: ['MapReduce', 'Partitioning', 'Data Skew'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(121, 'Analyze MapReduce Reducer Skew', 'Big Data Processing'),
  statement:
    'Map output has a record count per key. The partitioner sends key k to reducer FNV-1a-32(k) mod R. Return each reducer’s load, the index of the most loaded reducer (lowest on ties), the skew max/mean rounded to 2 decimals (1 when there is no data), and the hot keys — keys whose count alone exceeds the mean reducer load — sorted.',
  scenario: 'A word-count job finishes 99% of reducers in two minutes and then waits forty minutes for one. That reducer got “the”.',
  requirements: ['Deterministic partitioning.', 'Skew and hot keys reported.', 'At least one reducer.'],
  constraints: ['A key cannot be split by the partitioner.'],
  input: '{ reducers, counts }',
  output: '{ loads, maxReducer, skew, hotKeys }',
  concepts: ['hash partitioning', 'data skew', 'stragglers', 'key salting and combiners'],
  prerequisites: ['Problem 119 (MapReduce word count)'],
  intuition: 'A job is only as fast as its slowest reducer. Hashing spreads keys, not records — one enormous key lands on one reducer no matter what.',
  algorithm: ['Sum counts per reducer.', 'Compare the max with the mean.', 'Flag keys bigger than the mean.'],
  pseudocode: ['loads[fnv(k) % R] += n', 'skew = max(loads) / mean', 'hot = keys with n > mean'],
  solve,
  code: [
    { src: 'const r = fnv1a(key) % input.reducers;', what: 'Partitioner.', why: 'All records of a key must meet at one reducer.', how: 'Hash modulo R.' },
    { src: 'loads[r] = (loads[r] ?? 0) + n;', what: 'Reducer load.', why: 'Work is proportional to records, not keys.', how: 'Add the key’s count.' },
    { src: 'const hotKeys = Object.entries(input.counts).filter(([, n]) => n > mean).map(([k]) => k).sort();', what: 'Finds hot keys.', why: 'A key larger than the mean makes balance impossible without splitting it.', how: 'Count above mean load.' },
    { src: 'const skew = mean === 0 ? 1 : Math.round((max / mean) * 100) / 100;', what: 'Skew ratio.', why: '1.0 is perfect; 3.0 means the slowest reducer does three times its share.', how: 'Max over mean.', alternative: 'Salting hot keys (k#0..k#n) and merging later spreads them across reducers.' },
  ],
  sample: { reducers: 3, counts },
  cases: [
    { name: 'word counts', kind: 'example', input: { reducers: 3, counts }, expected: { loads: [4, 85, 11], maxReducer: 1, skew: 2.55, hotKeys: ['the'] }, why: '"the" and "a" happen to hash to the same reducer.' },
    { name: 'one reducer', kind: 'edge', input: { reducers: 1, counts: { k: 4, j: 6 } }, expected: { loads: [10], maxReducer: 0, skew: 1, hotKeys: [] }, why: 'Trivially balanced.' },
    { name: 'one dominant key', kind: 'failure', input: { reducers: 3, counts: { x: 90, y: 5, z: 5 } }, expected: { loads: [90, 10, 0], maxReducer: 0, skew: 2.7, hotKeys: ['x'] }, why: 'Even a perfect partitioner cannot split x; it needs salting or a combiner.' },
  ],
  invalid: [{ name: 'no reducers', input: { reducers: 0, counts }, error: 'at least one reducer', why: 'Nowhere to send data.' }],
  failureScenarios: ['A single hot key creates a straggler (the failure case).', 'Unlucky hashing can co-locate several big keys.'],
  alternatives: [
    { name: 'Range partitioning with sampled boundaries', tradeoff: 'Balances by records; still cannot split one key.' },
    { name: 'Map-side combiners', tradeoff: 'Shrinks hot keys before the shuffle; only for associative aggregations.' },
  ],
  complexity: { time: 'O(keys)', space: 'O(R)', note: '' },
  mistakes: ['Balancing key counts instead of record counts.', 'Expecting more reducers to fix one hot key.', 'Forgetting empty reducers.'],
  hints: ['Where does each key go?', 'What is the mean load?', 'Which single key is bigger than that?'],
  practice: ['Salt "the" into 3 sub-keys and recompute.', 'Find R in 2..6 with the lowest skew for the sample.'],
  assessment: [
    { competency: 'predictive', prompt: 'R = 4, one key has 80 of 100 records. Minimum possible skew?', options: ['3.2', '1', '0.8'], answer: 0, why: '80 / 25.' },
    { competency: 'conceptual', prompt: 'Why can adding reducers not fix a hot key?', answer: 'All records of one key must go to one reducer, so its load stays the same while the mean shrinks.', why: 'Key granularity.' },
  ],
};
