import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface PercentileInput {
  readonly values: ReadonlyArray<number>;
  /** Percentiles to report, each in (0, 100]. */
  readonly ps: ReadonlyArray<number>;
}

export interface PercentileOutput {
  readonly percentiles: ReadonlyArray<{ readonly p: number; readonly rank: number; readonly value: number }>;
  readonly mean: number;
}

export function solve(input: PercentileInput, rec: Recorder): PercentileOutput {
  const n = input.values.length;
  if (n === 0) throw new Error('No values');
  const sorted = [...input.values].sort((a, b) => a - b);
  rec.step(`Sorted: [${sorted.join(', ')}]`, { sorted });
  const percentiles = input.ps.map((p) => {
    if (!(p > 0 && p <= 100)) throw new Error('Each percentile must be in (0, 100]');
    const rank = Math.ceil((p / 100) * n);
    const value = sorted[rank - 1] ?? Number.NaN;
    rec.step(`p${String(p)}: rank ⌈${String(p)}/100 × ${String(n)}⌉ = ${String(rank)} → ${String(value)}`, { p, rank, value });
    return { p, rank, value };
  });
  const mean = sorted.reduce((s, v) => s + v, 0) / n;
  rec.step(`Mean ${mean.toFixed(1)} — compare with the percentiles`, { mean });
  return { percentiles, mean };
}

const latencies = [120, 35, 48, 250, 60, 90, 41, 77, 1500, 52];

export const p137: BankProblem<PercentileInput, PercentileOutput> = {
  id: 'sd-137',
  source: { number: 137, title: 'Calculate Nearest-Rank Latency Percentiles', section: 'Observability', topics: ['Observability', 'Metrics', 'Percentiles', 'Sorting'], difficulty: 'Medium', access: 'free' },
  credit: credit(137, 'Calculate Nearest-Rank Latency Percentiles', 'Observability'),
  statement:
    'Compute latency percentiles with the nearest-rank method: sort the n values; the p-th percentile is the value at rank ⌈p/100 × n⌉ (1-based). Also return the mean. Refuse an empty list and percentiles outside (0, 100].',
  scenario: 'An API’s average latency looks fine at 227 ms, yet users complain. The p99 shows that one request in a hundred takes 1.5 seconds.',
  requirements: ['Nearest-rank, no interpolation.', 'Report rank and value.', 'Mean for comparison.'],
  constraints: ['All values in memory (no streaming sketch).'],
  input: '{ values[], ps[] }',
  output: '{ percentiles: [{ p, rank, value }], mean }',
  concepts: ['percentiles vs mean', 'tail latency', 'nearest-rank definition', 'sorting'],
  prerequisites: ['Sorting'],
  intuition: 'p90 is "90% of requests were at least this fast". Means mix one huge value into everything; percentiles show the tail separately.',
  algorithm: ['Sort.', 'For each p: rank = ⌈p/100·n⌉, take sorted[rank − 1].', 'Mean = sum / n.'],
  pseudocode: ['s = sorted(values)', 'for p: r = ceil(p/100 * n); out.append(s[r-1])'],
  solve,
  code: [
    { src: 'const sorted = [...input.values].sort((a, b) => a - b);', what: 'Orders the values.', why: 'Percentiles are positions in the sorted order.', how: 'Numeric comparator; the input is not changed.' },
    { src: 'const rank = Math.ceil((p / 100) * n);', what: 'The nearest rank.', why: 'The smallest rank covering at least p% of values.', how: 'Ceiling, 1-based.', alternative: 'Linear interpolation between ranks gives smoother values for small samples.' },
    { src: 'const value = sorted[rank - 1] ?? Number.NaN;', what: 'Reads the value.', why: 'Always a real observed latency with this method.', how: 'Index = rank − 1.' },
    { src: 'const mean = sorted.reduce((s, v) => s + v, 0) / n;', what: 'The average.', why: 'Shown to contrast with the percentiles.', how: 'Sum ÷ count.' },
  ],
  sample: { values: latencies, ps: [50, 90, 99] },
  cases: [
    { name: 'ten requests', kind: 'example', input: { values: latencies, ps: [50, 90, 99] }, expected: { percentiles: [{ p: 50, rank: 5, value: 60 }, { p: 90, rank: 9, value: 250 }, { p: 99, rank: 10, value: 1500 }], mean: 227.3 }, why: 'Sorted: 35 41 48 52 60 77 90 120 250 1500.' },
    { name: 'single value', kind: 'edge', input: { values: [42], ps: [1, 100] }, expected: { percentiles: [{ p: 1, rank: 1, value: 42 }, { p: 100, rank: 1, value: 42 }], mean: 42 }, why: 'Every percentile is the value.' },
    { name: 'mean hides the tail', kind: 'failure', input: { values: [10, 10, 10, 10, 1000], ps: [50, 99] }, expected: { percentiles: [{ p: 50, rank: 3, value: 10 }, { p: 99, rank: 5, value: 1000 }], mean: 208 }, why: 'A mean of 208 describes no actual request: most took 10, one took 1000.' },
  ],
  invalid: [{ name: 'p = 0', input: { values: [1], ps: [0] }, error: 'must be in (0, 100]', why: 'Rank 0 does not exist.' }],
  failureScenarios: ['Alerting on the mean misses tail problems (the failure case).', 'p99 over 10 requests is just the maximum — small samples make high percentiles noisy.'],
  alternatives: [
    { name: 'Histograms (problem 136)', tradeoff: 'Mergeable, bounded memory; approximate.' },
    { name: 't-digest / DDSketch', tradeoff: 'Streaming, accurate tails; more complex.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', note: 'Quickselect gives O(n) per percentile.' },
  mistakes: ['Using floor instead of ceil.', '0-based rank off-by-one.', 'Averaging percentiles across servers.'],
  hints: ['Sort first.', 'Which rank covers p% of values?', 'Compare with the mean.'],
  practice: ['Compute p75 for the example.', 'Implement linear interpolation and compare.'],
  assessment: [
    { competency: 'predictive', prompt: 'n = 20, p95. Rank?', options: ['19', '20', '18'], answer: 0, why: '⌈0.95 × 20⌉ = 19.' },
    { competency: 'conceptual', prompt: 'Why do SLOs use p99 rather than the mean?', answer: 'They describe what nearly all users experience, including the slow tail that a mean blurs.', why: 'Tail latency.' },
  ],
  equal: approx(1e-9),
};
