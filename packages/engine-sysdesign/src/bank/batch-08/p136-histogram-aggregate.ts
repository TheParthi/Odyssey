import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface Bucket { readonly le: number; readonly count: number }

export interface HistogramInput {
  /** Cumulative buckets per instance (count of observations ≤ le), last le = Infinity. */
  readonly instances: ReadonlyArray<ReadonlyArray<Bucket>>;
}

export interface HistogramOutput {
  readonly cumulative: ReadonlyArray<Bucket>;
  readonly perBucket: ReadonlyArray<number>;
  readonly total: number;
  /** The smallest bucket bound below which at least half the observations fall. */
  readonly p50Bucket: number;
}

export function solve(input: HistogramInput, rec: Recorder): HistogramOutput {
  const first = input.instances[0];
  if (first === undefined) throw new Error('At least one instance is needed');
  const bounds = first.map((b) => b.le);
  if (bounds[bounds.length - 1] !== Infinity) throw new Error('The last bucket must be le = +Inf');
  const sums = bounds.map(() => 0);
  input.instances.forEach((inst, k) => {
    if (inst.length !== bounds.length || inst.some((b, i) => b.le !== bounds[i])) throw new Error(`Instance ${String(k)} has different bucket boundaries`);
    inst.forEach((b, i) => {
      if (i > 0 && b.count < (inst[i - 1]?.count ?? 0)) throw new Error(`Instance ${String(k)}: buckets must be cumulative`);
      sums[i] = (sums[i] ?? 0) + b.count;
    });
    rec.step(`Add instance ${String(k)} → [${sums.join(', ')}]`, { sums: [...sums] });
  });
  const cumulative = bounds.map((le, i) => ({ le, count: sums[i] ?? 0 }));
  const perBucket = sums.map((c, i) => c - (i === 0 ? 0 : (sums[i - 1] ?? 0)));
  const total = sums[sums.length - 1] ?? 0;
  const p50Bucket = cumulative.find((b) => b.count >= total / 2)?.le ?? Infinity;
  rec.step(`Per bucket [${perBucket.join(', ')}], total ${String(total)}, median falls in le ≤ ${String(p50Bucket)}`, { perBucket, p50Bucket });
  return { cumulative, perBucket, total, p50Bucket };
}

const A: Bucket[] = [{ le: 0.1, count: 5 }, { le: 0.5, count: 8 }, { le: 1, count: 9 }, { le: Infinity, count: 10 }];
const B: Bucket[] = [{ le: 0.1, count: 2 }, { le: 0.5, count: 6 }, { le: 1, count: 9 }, { le: Infinity, count: 9 }];

export const p136: BankProblem<HistogramInput, HistogramOutput> = {
  id: 'sd-136',
  source: { number: 136, title: 'Aggregate Histogram Buckets', section: 'Observability', topics: ['Metrics', 'Histograms', 'Prometheus', 'Aggregation'], difficulty: 'Medium', access: 'free' },
  credit: credit(136, 'Aggregate Histogram Buckets', 'Observability'),
  statement:
    'Each instance exports a cumulative latency histogram: for each bound le, how many requests took ≤ le seconds, ending with le = +Inf. Aggregate the fleet by summing counts bucket by bucket (all instances must use the same bounds). ' +
    'Return the cumulative buckets, the count inside each bucket, the total and the smallest bound covering at least half of all requests.',
  scenario: 'Ten API servers each report request latency. The dashboard needs one fleet-wide latency distribution — averaging each server’s median would be wrong.',
  requirements: ['Same bounds everywhere; last is +Inf.', 'Inputs must be cumulative (non-decreasing).', 'perBucket = differences of cumulative counts.'],
  constraints: ['Counts are for one time window (rates are out of scope).'],
  input: '{ instances: [{ le, count }][] }',
  output: '{ cumulative[], perBucket[], total, p50Bucket }',
  concepts: ['cumulative histograms', 'mergeability', 'bucket boundaries as resolution', 'why percentiles cannot be averaged'],
  prerequisites: ['Problem 137 (percentiles)'],
  intuition: 'Counts add up across machines; percentiles do not. So ship counts per bucket and compute percentiles after adding.',
  algorithm: ['Check bounds match.', 'Sum each bucket across instances.', 'Differences give per-bucket counts; find the median bucket.'],
  pseudocode: ['for inst: for i: S[i] += inst[i].count', 'per[i] = S[i] - S[i-1]', 'p50 = first le with S >= total/2'],
  solve,
  code: [
    { src: 'if (inst.length !== bounds.length || inst.some((b, i) => b.le !== bounds[i])) throw new Error', what: 'Same layout everywhere.', why: 'Buckets with different bounds cannot be added.', how: 'Compared with the first instance.' },
    { src: 'sums[i] = (sums[i] ?? 0) + b.count;', what: 'The fleet-wide merge.', why: 'Counts are additive, so histograms merge exactly.', how: 'Bucket by bucket.' },
    { src: 'const perBucket = sums.map((c, i) => c - (i === 0 ? 0 : (sums[i - 1] ?? 0)));', what: 'Undo the cumulative form.', why: 'Shows where requests actually fall.', how: 'Differences of neighbours.' },
    { src: 'const p50Bucket = cumulative.find((b) => b.count >= total / 2)?.le ?? Infinity;', what: 'Locates the median.', why: 'Percentiles come from the merged counts, not from per-instance percentiles.', how: 'First bucket reaching half.', alternative: 'histogram_quantile interpolates linearly inside the bucket to estimate a value.' },
  ],
  sample: { instances: [A, B] },
  cases: [
    { name: 'two instances', kind: 'example', input: { instances: [A, B] }, expected: { cumulative: [{ le: 0.1, count: 7 }, { le: 0.5, count: 14 }, { le: 1, count: 18 }, { le: Infinity, count: 19 }], perBucket: [7, 7, 4, 1], total: 19, p50Bucket: 0.5 }, why: '14 ≥ 9.5.' },
    { name: 'one instance', kind: 'edge', input: { instances: [A] }, expected: { cumulative: A, perBucket: [5, 3, 1, 1], total: 10, p50Bucket: 0.1 }, why: '5 ≥ 5.' },
    { name: 'buckets too narrow', kind: 'failure', input: { instances: [[{ le: 0.1, count: 0 }, { le: 1, count: 0 }, { le: Infinity, count: 10 }]] }, expected: { cumulative: [{ le: 0.1, count: 0 }, { le: 1, count: 0 }, { le: Infinity, count: 10 }], perBucket: [0, 0, 10], total: 10, p50Bucket: Infinity }, why: 'Everything is slower than the largest bound: all you know is “over 1 s”. Choose bounds around your SLO.' },
  ],
  invalid: [{ name: 'different bounds', input: { instances: [A, [{ le: 0.2, count: 1 }, { le: Infinity, count: 1 }]] }, error: 'different bucket boundaries', why: 'Not addable.' }],
  failureScenarios: ['Bounds that do not cover real latencies hide everything in +Inf (the failure case).', 'Changing bounds in a deploy breaks aggregation across old and new instances.'],
  alternatives: [
    { name: 'Summaries (pre-computed quantiles)', tradeoff: 'Accurate per instance; cannot be merged.' },
    { name: 'Exponential / native histograms', tradeoff: 'Automatic bounds; newer tooling.' },
  ],
  complexity: { time: 'O(instances × buckets)', space: 'O(buckets)', note: '' },
  mistakes: ['Averaging per-instance percentiles.', 'Summing non-cumulative and cumulative buckets together.', 'Forgetting +Inf.'],
  hints: ['Can counts be added?', 'How many fall inside each bucket?', 'Where is the halfway point?'],
  practice: ['Estimate p50 inside the bucket by linear interpolation.', 'Pick bounds for an SLO of 300 ms.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why can you not average two servers’ p99 values?', answer: 'Percentiles depend on the whole distribution; the fleet p99 depends on how many requests each server handled and their shapes, which an average ignores.', why: 'Non-additive statistics.' },
    { competency: 'predictive', prompt: 'Cumulative [3, 7, 10]. Count in the second bucket?', options: ['4', '7', '3'], answer: 0, why: '7 − 3.' },
  ],
};
