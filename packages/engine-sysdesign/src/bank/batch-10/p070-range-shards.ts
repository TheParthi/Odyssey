import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RangeShardInput {
  /** Load of each consecutive key range, in key order. */
  readonly weights: ReadonlyArray<number>;
  readonly shards: number;
}

export interface RangeShardOutput {
  readonly maxLoad: number;
  readonly starts: ReadonlyArray<number>;
  readonly loads: ReadonlyArray<number>;
}

export function solve(input: RangeShardInput, rec: Recorder): RangeShardOutput {
  const w = input.weights;
  const k = input.shards;
  if (!Number.isInteger(k) || k < 1 || k > w.length) throw new Error('Shard count must be between 1 and the number of ranges');
  if (w.some((x) => x < 0)) throw new Error('Loads must be non-negative');
  const fits = (cap: number): boolean => {
    let used = 1;
    let sum = 0;
    for (const x of w) { if (sum + x > cap) { used++; sum = x; } else sum += x; }
    return used <= k;
  };
  let lo = Math.max(...w);
  let hi = w.reduce((a, b) => a + b, 0);
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    const ok = fits(mid);
    rec.step(`cap ${String(mid)}: ${ok ? 'fits' : 'needs more shards'}`, { lo, hi, mid });
    if (ok) hi = mid; else lo = mid + 1;
  }
  const starts: number[] = [];
  const loads: number[] = [];
  let sum = 0;
  w.forEach((x, i) => {
    const mustCut = w.length - i === k - starts.length;
    if (starts.length === 0 || sum + x > lo || mustCut) { if (starts.length > 0) loads.push(sum); starts.push(i); sum = 0; }
    sum += x;
  });
  loads.push(sum);
  rec.step(`Minimum max load ${String(lo)}; shards start at [${starts.join(', ')}]`, { starts, loads });
  return { maxLoad: lo, starts, loads };
}

export const p070: BankProblem<RangeShardInput, RangeShardOutput> = {
  id: 'sd-070',
  source: { number: 70, title: 'Balance Contiguous Range Shards', section: 'Databases', topics: ['Sharding', 'Range Partitioning', 'Binary Search', 'Greedy'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(70, 'Balance Contiguous Range Shards', 'Databases'),
  statement:
    'Key ranges in order have measured loads. Split them into exactly `shards` contiguous groups (each a range shard) so that the heaviest shard is as light as possible. Binary-search the smallest capacity a greedy left-to-right packing can meet, then cut greedily at that capacity, also cutting whenever the ranges left equal the shards still to open. ' +
    'Return the minimum maximum load, the index where each shard starts, and each shard’s load.',
  scenario: 'A range-partitioned table has hot recent months and cold old ones. Rebalancing boundaries so no server carries much more than the others keeps tail latency flat.',
  requirements: ['Contiguous shards only.', 'Exactly the requested number of shards.', 'Invalid counts refused.'],
  constraints: ['Integer loads; a single range cannot be split.'],
  input: '{ weights, shards }',
  output: '{ maxLoad, starts, loads }',
  concepts: ['range partitioning', 'hot spots', 'binary search on the answer', 'greedy feasibility'],
  prerequisites: ['Binary search', 'Problem 66'],
  intuition: 'Guess a capacity and pack ranges left to right until the next would overflow. If that needs too many shards the guess is too small. The answer is the smallest guess that works.',
  algorithm: ['lo = max load, hi = total.', 'Binary search with greedy feasibility.', 'Pack once more at the answer, forcing cuts so exactly k shards exist.'],
  pseudocode: ['while lo < hi: mid; if fits(mid): hi = mid else lo = mid + 1', 'pack with cap lo; cut if overflow or remaining == shards left'],
  solve,
  code: [
    { src: 'for (const x of w) { if (sum + x > cap) { used++; sum = x; } else sum += x; }', what: 'Greedy feasibility.', why: 'Filling each shard as much as allowed uses the fewest shards.', how: 'Open a new shard on overflow.' },
    { src: 'let lo = Math.max(...w);', what: 'Lower bound.', why: 'A shard must hold at least the heaviest single range.', how: 'Max weight.' },
    { src: 'if (ok) hi = mid; else lo = mid + 1;', what: 'Binary search step.', why: 'Feasibility is monotone in capacity.', how: 'Shrink towards the smallest feasible cap.' },
    { src: 'const mustCut = w.length - i === k - starts.length;', what: 'Exactly k shards.', why: 'Greedy may use fewer; empty servers would waste capacity.', how: 'Cut when each remaining range must start its own shard.', alternative: 'Dynamic programming gives the same optimum in O(k·n²) and can optimise other objectives.' },
  ],
  sample: { weights: [7, 2, 5, 10, 8], shards: 3 },
  cases: [
    { name: 'five ranges, three shards', kind: 'example', input: { weights: [7, 2, 5, 10, 8], shards: 3 }, expected: { maxLoad: 14, starts: [0, 3, 4], loads: [14, 10, 8] }, why: 'Cap 13 would need four shards.' },
    { name: 'one shard', kind: 'edge', input: { weights: [3, 4], shards: 1 }, expected: { maxLoad: 7, starts: [0], loads: [7] }, why: 'Everything together.' },
    { name: 'one hot range', kind: 'failure', input: { weights: [1, 1, 1, 30, 1], shards: 3 }, expected: { maxLoad: 30, starts: [0, 3, 4], loads: [3, 30, 1] }, why: 'Boundaries cannot fix a single hot range; it must be split into finer ranges or cached.' },
  ],
  invalid: [{ name: 'more shards than ranges', input: { weights: [1, 2], shards: 3 }, error: 'between 1 and', why: 'A shard would be empty.' }],
  failureScenarios: ['A single hot range caps how even the split can be (the failure case).', 'Loads shift over time, so boundaries need periodic rebalancing.'],
  alternatives: [
    { name: 'Hash partitioning', tradeoff: 'Even load; loses range scans.' },
    { name: 'Automatic split on size/load (Bigtable, CockroachDB)', tradeoff: 'Adapts; more moving parts.' },
  ],
  complexity: { time: 'O(n log S)', space: 'O(k)', note: 'S = total load.' },
  mistakes: ['Starting lo at 0 instead of the max range.', 'Returning fewer than k shards.', 'Off-by-one in the binary search.'],
  hints: ['What is the smallest possible answer?', 'Given a cap, how many shards does greedy need?', 'Is “fits” monotone?'],
  practice: ['Return all optimal splits.', 'Minimise moves from an existing split instead.'],
  assessment: [
    { competency: 'predictive', prompt: 'Loads [5, 5, 5, 5], 2 shards. Max load?', options: ['10', '15', '5'], answer: 0, why: '[5,5] and [5,5].' },
    { competency: 'conceptual', prompt: 'Why can we binary-search the capacity?', answer: 'If a capacity works, every larger capacity also works, so feasibility is monotone.', why: 'Monotone predicate.' },
  ],
};
