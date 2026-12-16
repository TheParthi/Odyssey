import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface AmdahlInput {
  /** Share of the work that can run in parallel, 0–1. */
  readonly parallelFraction: number;
  /** Worker counts to evaluate, each ≥ 1. */
  readonly workers: ReadonlyArray<number>;
}

export interface AmdahlOutput {
  readonly speedups: ReadonlyArray<{ readonly workers: number; readonly speedup: number; readonly efficiency: number }>;
  /** The limit as workers grow without bound; null when everything is parallel (no limit). */
  readonly ceiling: number | null;
}

export function solve(input: AmdahlInput, rec: Recorder): AmdahlOutput {
  const p = input.parallelFraction;
  if (!(p >= 0 && p <= 1)) throw new Error('parallelFraction must be between 0 and 1');
  if (input.workers.length === 0) throw new Error('Give at least one worker count');
  const serial = 1 - p;
  rec.step(`Serial share ${serial.toFixed(4)} never speeds up; parallel share ${p.toFixed(4)} divides by n`, { serial, parallel: p });
  const speedups = input.workers.map((n) => {
    if (!Number.isInteger(n) || n < 1) throw new Error(`Worker count ${String(n)} must be a whole number of at least 1`);
    const speedup = 1 / (serial + p / n);
    rec.step(`n = ${String(n)}: 1 / (${serial.toFixed(4)} + ${p.toFixed(4)} / ${String(n)}) = ${speedup.toFixed(4)}`, { n, speedup, efficiency: speedup / n });
    return { workers: n, speedup, efficiency: speedup / n };
  });
  const ceiling = serial === 0 ? null : 1 / serial;
  rec.step(ceiling === null ? 'No serial part: speedup grows with n (on paper).' : `However many workers: never more than 1 / ${serial.toFixed(4)} = ${ceiling.toFixed(4)}×`, { ceiling });
  return { speedups, ceiling };
}

export const p004: BankProblem<AmdahlInput, AmdahlOutput> = {
  id: 'sd-004',
  source: { number: 4, title: "Calculate Amdahl's Law Speedup", section: 'Core Concepts', topics: ['Scalability', 'Parallelism', 'Math'], difficulty: 'Easy', access: 'free' },
  credit: credit(4, "Calculate Amdahl's Law Speedup", 'Core Concepts'),
  statement:
    'A job has a parallel share p (0–1) that splits evenly across n workers, and a serial share 1 − p that does not. For each worker count given, ' +
    'compute the speedup 1 / ((1 − p) + p / n) and the efficiency (speedup ÷ n), and report the ceiling 1 / (1 − p) that no number of workers can pass.',
  scenario: 'A nightly report takes 10 hours; profiling says 90% of it is parallel. Finance asks whether 100 machines would finish it in 6 minutes.',
  requirements: ['Evaluate every worker count in order.', 'Report efficiency so diminishing returns are visible.', 'Report the ceiling, or null if there is no serial share.'],
  constraints: ['Assumes perfect splitting and no coordination cost — the real speedup is lower.', 'Worker counts are whole numbers ≥ 1.'],
  input: '{ parallelFraction, workers: number[] }',
  output: '{ speedups: [{ workers, speedup, efficiency }], ceiling | null }',
  concepts: ['Amdahl’s Law', 'serial bottleneck', 'diminishing returns', 'scale-out limits'],
  prerequisites: ['Fractions'],
  intuition: 'The serial part is a fixed toll. Adding workers shrinks only the other part, so time approaches the toll and the speedup approaches 1 / toll.',
  algorithm: ['Validate p and the worker list.', 'serial = 1 − p.', 'For each n: speedup = 1 / (serial + p / n); efficiency = speedup / n.', 'ceiling = 1 / serial unless serial is 0.'],
  pseudocode: ['s = 1 - p', 'for n in workers: S = 1 / (s + p / n); E = S / n', 'ceiling = s == 0 ? none : 1 / s'],
  solve,
  code: [
    { src: 'const serial = 1 - p;', what: 'The share no worker can help with.', why: 'Everything about the limit follows from it.', how: 'Complement of the parallel share.' },
    { src: 'const speedup = 1 / (serial + p / n);', what: 'Amdahl’s formula for n workers.', why: 'New time as a fraction of old time is serial + p / n; speedup is its reciprocal.', how: 'Normalises the original run time to 1.', alternative: 'Gustafson’s Law assumes the problem grows with n (fixed time, more work) and gives far more optimistic numbers; it answers a different question.' },
    { src: 'efficiency: speedup / n', what: 'How much of each added worker is actually used.', why: 'Shows the point where more machines are mostly wasted money.', how: '1.0 means perfect scaling; it falls as n grows when there is any serial share.' },
    { src: 'const ceiling = serial === 0 ? null : 1 / serial;', what: 'The limit as n grows.', why: 'Answers "can more hardware ever get us there?" directly.', how: 'p / n tends to 0, leaving 1 / serial; null avoids reporting Infinity.' },
  ],
  sample: { parallelFraction: 0.9, workers: [1, 2, 10, 100] },
  cases: [
    { name: '90% parallel', kind: 'example', input: { parallelFraction: 0.9, workers: [1, 10, 100] }, expected: { speedups: [{ workers: 1, speedup: 1, efficiency: 1 }, { workers: 10, speedup: 1 / 0.19, efficiency: 1 / 1.9 }, { workers: 100, speedup: 1 / 0.109, efficiency: 1 / 10.9 }], ceiling: 10 }, why: '100 machines give about 9.2×, not 100× — the report takes ~65 minutes, not 6.' },
    { name: 'fully serial', kind: 'edge', input: { parallelFraction: 0, workers: [8] }, expected: { speedups: [{ workers: 8, speedup: 1, efficiency: 0.125 }], ceiling: 1 }, why: 'More workers do nothing for serial work.' },
    { name: 'fully parallel', kind: 'edge', input: { parallelFraction: 1, workers: [4] }, expected: { speedups: [{ workers: 4, speedup: 4, efficiency: 1 }], ceiling: null }, why: 'No serial share means no ceiling, on paper.' },
    { name: 'a lock that serialises half the job', kind: 'failure', input: { parallelFraction: 0.5, workers: [2, 64] }, expected: { speedups: [{ workers: 2, speedup: 4 / 3, efficiency: 2 / 3 }, { workers: 64, speedup: 1 / (0.5 + 0.5 / 64), efficiency: 1 / (0.5 + 0.5 / 64) / 64 }], ceiling: 2 }, why: 'A contended lock caps the whole cluster at 2×.' },
  ],
  invalid: [
    { name: 'percent instead of fraction', input: { parallelFraction: 90, workers: [2] }, error: 'between 0 and 1', why: 'Common unit mistake.' },
    { name: 'zero workers', input: { parallelFraction: 0.5, workers: [0] }, error: 'at least 1', why: 'Division by zero.' },
  ],
  failureScenarios: [
    'Coordination costs (locks, network, merging results) grow with n, so real speedup peaks and then falls — Amdahl is an upper bound.',
    'A shared database turns "parallel" work serial under load, cutting p without anyone changing the code.',
  ],
  alternatives: [
    { name: 'Gustafson’s Law', tradeoff: 'Assumes work grows with workers; right for "process more data in the same time", wrong for "finish this job sooner".' },
    { name: 'Universal Scalability Law', tradeoff: 'Adds contention and coherency terms that model the drop-off, but needs measured coefficients.' },
  ],
  complexity: { time: 'O(k) for k worker counts', space: 'O(k)', note: 'One formula per count.' },
  mistakes: ['Expecting linear speedup.', 'Treating p as a percentage.', 'Forgetting coordination overhead makes the formula optimistic.'],
  hints: ['Normalise the original run time to 1.', 'Split it into a part that shrinks with n and a part that does not.', 'Speedup = old time ÷ new time.'],
  practice: ['What p is needed for 64 workers to reach 32×?', 'Plot efficiency for p = 0.95 from 1 to 128 workers and find where it falls below 50%.'],
  assessment: [
    { competency: 'predictive', prompt: 'p = 0.75. Maximum speedup with unlimited workers?', options: ['3×', '4×', '7.5×', 'unlimited'], answer: 1, why: '1 / 0.25 = 4.' },
    { competency: 'conceptual', prompt: 'Why does efficiency fall as workers are added?', answer: 'The serial part takes the same time no matter how many workers there are, so each extra worker shortens a smaller remaining share.', why: 'Explains diminishing returns.' },
  ],
  equal: approx(1e-9),
};
