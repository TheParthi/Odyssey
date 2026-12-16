import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface HllInput {
  /** Register arrays of two sketches with the same m (a power of two ≥ 16). */
  readonly a: ReadonlyArray<number>;
  readonly b: ReadonlyArray<number>;
}

export interface HllOutput {
  readonly merged: ReadonlyArray<number>;
  readonly estimate: number;
}

function alpha(m: number): number {
  if (m === 16) return 0.673;
  if (m === 32) return 0.697;
  if (m === 64) return 0.709;
  return 0.7213 / (1 + 1.079 / m);
}

export function solve(input: HllInput, rec: Recorder): HllOutput {
  const m = input.a.length;
  if (m !== input.b.length) throw new Error('Sketches must have the same number of registers');
  if (m < 16 || (m & (m - 1)) !== 0) throw new Error('m must be a power of two ≥ 16');
  for (const r of [...input.a, ...input.b]) if (!Number.isInteger(r) || r < 0) throw new Error('Registers are non-negative whole numbers');
  const merged = input.a.map((x, i) => Math.max(x, input.b[i] ?? 0));
  rec.step(`Register-wise max → [${merged.join(', ')}]`, { merged });
  const sum = merged.reduce((s, r) => s + 2 ** -r, 0);
  const raw = (alpha(m) * m * m) / sum;
  const zeros = merged.filter((r) => r === 0).length;
  let estimate = raw;
  if (raw <= 2.5 * m && zeros > 0) {
    estimate = m * Math.log(m / zeros);
    rec.step(`Raw ${raw.toFixed(2)} ≤ 2.5m with ${String(zeros)} empty registers → linear counting m·ln(m/V) = ${estimate.toFixed(2)}`, { raw, zeros, estimate });
  } else {
    rec.step(`Raw estimate α·m²/Σ2^-M = ${raw.toFixed(2)}`, { raw, estimate });
  }
  return { merged, estimate };
}

const A = [1, 0, 2, 0, 1, 0, 0, 3, 0, 1, 0, 0, 2, 0, 0, 1];
const B = [0, 2, 1, 0, 1, 0, 1, 0, 0, 0, 0, 4, 0, 0, 1, 1];
const big = Array.from({ length: 16 }, (_, i) => 4 + (i % 3));

export const p106: BankProblem<HllInput, HllOutput> = {
  id: 'sd-106',
  source: { number: 106, title: 'Merge HyperLogLog Sketches', section: 'Distributed Data Structures', topics: ['HyperLogLog', 'Probabilistic Data Structures', 'Distributed Systems', 'Arrays'], difficulty: 'Medium', access: 'free' },
  credit: credit(106, 'Merge HyperLogLog Sketches', 'Distributed Data Structures'),
  statement:
    'Two servers each keep a HyperLogLog sketch of m registers (the largest "leading zeros + 1" seen per bucket). Merge them by register-wise maximum, then estimate the number of distinct items: raw = α·m² / Σ 2^(−register) (α = 0.673 for m = 16); if raw ≤ 2.5m and V registers are 0, use m·ln(m/V) instead. ' +
    'Return the merged registers and the estimate.',
  scenario: 'Each web server counts unique visitors for the day. The dashboard needs the site-wide number without double-counting a visitor who hit several servers.',
  requirements: ['Register-wise max.', 'Same m on both sides, a power of two ≥ 16.', 'Small-range correction as stated.'],
  constraints: ['Registers are given; hashing items into registers is not part of this problem.'],
  input: '{ a: number[], b: number[] }',
  output: '{ merged[], estimate }',
  concepts: ['mergeable sketches', 'distinct counting', 'harmonic mean', 'small-range correction'],
  prerequisites: ['Problem 80 (max-merge is idempotent)', 'Logarithms'],
  intuition: 'A register remembers the rarest pattern seen in its bucket. The union of two streams saw whatever either saw, so take the max — duplicates across servers cost nothing.',
  algorithm: ['merged[i] = max(a[i], b[i]).', 'raw = α m² / Σ 2^−M.', 'If raw ≤ 2.5m and zeros > 0: m ln(m / zeros).'],
  pseudocode: ['M = [max(a_i, b_i)]', 'E = alpha*m*m / sum(2**-r for r in M)', 'if E <= 2.5*m and V > 0: E = m*ln(m/V)'],
  solve,
  code: [
    { src: 'const merged = input.a.map((x, i) => Math.max(x, input.b[i] ?? 0));', what: 'The register-wise merge.', why: 'Max of registers is exactly the sketch of the union of both streams.', how: 'Element by element.' },
    { src: 'const sum = merged.reduce((s, r) => s + 2 ** -r, 0);', what: 'Harmonic-mean denominator.', why: 'Damps the effect of a single unusually large register.', how: 'Σ 2^−register.' },
    { src: 'const raw = (alpha(m) * m * m) / sum;', what: 'The raw HyperLogLog estimate.', why: 'Scaled harmonic mean of 2^register across buckets.', how: 'α corrects a known bias.' },
    { src: 'estimate = m * Math.log(m / zeros);', what: 'Linear counting for small sets.', why: 'With many empty registers the raw formula is biased; empty buckets are a better signal.', how: 'Used when raw ≤ 2.5m.', alternative: 'HyperLogLog++ uses empirical bias tables and a sparse representation for small counts.' },
  ],
  sample: { a: A, b: B },
  cases: [
    { name: 'two servers', kind: 'example', input: { a: A, b: B }, expected: { merged: [1, 2, 2, 0, 1, 0, 1, 3, 0, 1, 0, 4, 2, 0, 1, 1], estimate: 16 * Math.log(16 / 5) }, why: '5 empty registers → linear counting.' },
    { name: 'the same visitors on both servers', kind: 'failure', input: { a: A, b: A }, expected: { merged: A, estimate: 16 * Math.log(16 / 9) }, why: 'Summing two servers’ counts would double them; merging gives the single-server estimate.' },
    { name: 'large counts use the raw formula', kind: 'edge', input: { a: big, b: big }, expected: { merged: big, estimate: (0.673 * 256) / big.reduce((s, r) => s + 2 ** -r, 0) }, why: 'No empty registers.' },
  ],
  invalid: [{ name: 'different sizes', input: { a: A, b: A.slice(0, 8) }, error: 'same number of registers', why: 'Buckets would not line up.' }],
  failureScenarios: ['Sketches built with different hash functions cannot be merged meaningfully.', 'm = 16 has about 26% standard error — fine for a lesson, too coarse for billing.'],
  alternatives: [
    { name: 'Exact set union', tradeoff: 'Exact; memory grows with distinct items.' },
    { name: 'Theta sketches', tradeoff: 'Support intersection and difference too; larger.' },
  ],
  complexity: { time: 'O(m)', space: 'O(m)', note: 'Standard error ≈ 1.04 / √m.' },
  mistakes: ['Adding registers.', 'Adding the two estimates.', 'Forgetting the small-range correction.'],
  hints: ['What does a register remember?', 'What would the union stream have seen?', 'How many registers are still zero?'],
  practice: ['Compute the raw estimate for the example and compare with linear counting.', 'What m gives about 2% error?'],
  assessment: [
    { competency: 'predictive', prompt: 'Registers [3, 0] and [1, 2]. Merged?', options: ['[3, 2]', '[4, 2]', '[1, 0]'], answer: 0, why: 'Max per position.' },
    { competency: 'conceptual', prompt: 'Why can HLL sketches from different servers be merged without double counting?', answer: 'A repeated item maps to the same register with the same value on every server, and max keeps it once.', why: 'Idempotent max.' },
  ],
  equal: approx(1e-9),
};
