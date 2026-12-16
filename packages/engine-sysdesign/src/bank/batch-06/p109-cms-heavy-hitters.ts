import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface HeavyInput {
  readonly width: number;
  /** One hash per row: column = ((a·key + b) mod 97) mod width. */
  readonly rows: ReadonlyArray<{ readonly a: number; readonly b: number }>;
  readonly stream: ReadonlyArray<number>;
  /** A key is heavy if its estimated count ≥ phi × stream length. */
  readonly phi: number;
}

export interface HeavyOutput {
  readonly threshold: number;
  readonly hitters: ReadonlyArray<{ readonly key: number; readonly estimate: number }>;
}

const P = 97;

export function solve(input: HeavyInput, rec: Recorder): HeavyOutput {
  const { width, rows, phi } = input;
  if (!Number.isInteger(width) || width < 1 || rows.length === 0) throw new Error('width ≥ 1 and at least one row are required');
  if (!(phi > 0 && phi <= 1)) throw new Error('phi must be in (0, 1]');
  const col = (r: { a: number; b: number }, key: number): number => ((r.a * key + r.b) % P) % width;
  const table = rows.map(() => Array.from({ length: width }, () => 0));
  const est = (key: number): number => Math.min(...rows.map((r, i) => table[i]?.[col(r, key)] ?? 0));
  const candidates = new Set<number>();
  let seen = 0;
  for (const key of input.stream) {
    if (!Number.isInteger(key) || key < 0) throw new Error('Keys must be non-negative whole numbers');
    rows.forEach((r, i) => {
      const row = table[i];
      if (row !== undefined) row[col(r, key)] = (row[col(r, key)] ?? 0) + 1;
    });
    seen++;
    const e = est(key);
    if (e >= phi * seen) candidates.add(key);
    rec.step(`${String(key)}: estimate ${String(e)} vs φ·${String(seen)} = ${(phi * seen).toFixed(2)} → candidates {${[...candidates].join(', ')}}`, { candidates: [...candidates] });
  }
  const threshold = phi * seen;
  const hitters = [...candidates]
    .map((key) => ({ key, estimate: est(key) }))
    .filter((h) => h.estimate >= threshold)
    .sort((x, y) => y.estimate - x.estimate || x.key - y.key);
  rec.step(`Final threshold ${threshold.toFixed(2)}: heavy [${hitters.map((h) => h.key).join(', ')}]`, { hitters });
  return { threshold, hitters };
}

const rows = [{ a: 1, b: 0 }, { a: 20, b: 3 }];
const stream = [3, 3, 8, 1, 3, 8];

export const p109: BankProblem<HeavyInput, HeavyOutput> = {
  id: 'sd-109',
  source: { number: 109, title: 'Find Count-Min Sketch Heavy Hitters', section: 'Distributed Data Structures', topics: ['Count Min Sketch', 'Streaming', 'Heavy Hitters', 'Hashing'], difficulty: 'Hard', access: 'free' },
  credit: credit(109, 'Find Count-Min Sketch Heavy Hitters', 'Distributed Data Structures'),
  statement:
    'Find the keys that make up at least a fraction φ of a stream, using a count-min sketch (hashes as in problem 104) plus a small candidate set: after adding each key, if its estimate ≥ φ × (items so far), keep it as a candidate. ' +
    'At the end, report candidates whose estimate ≥ φ × N, sorted by estimate (descending) then key, with the final threshold.',
  scenario: 'A DDoS monitor must flag any source IP sending more than 30% of traffic in a window, at line rate, without a counter per IP.',
  requirements: ['Update the sketch, then test the key just added.', 'Final filter against φ·N.', 'Validate φ and keys.'],
  constraints: ['Sketch overestimates mean some reported keys may be false positives; no true heavy hitter is ever missed.'],
  input: '{ width, rows, stream[], phi }',
  output: '{ threshold, hitters: [{ key, estimate }] }',
  concepts: ['heavy hitters', 'streaming with bounded memory', 'false positives vs false negatives', 'candidate tracking'],
  prerequisites: ['Problem 104'],
  intuition: 'A truly heavy key keeps passing its running threshold, so it is caught when it arrives. The sketch never under-counts, so none is missed — but crowded counters can make light keys look heavy.',
  algorithm: ['For each key: update sketch; if estimate ≥ φ·seen, add to candidates.', 'Filter candidates by φ·N.', 'Sort.'],
  pseudocode: ['for x in stream: add(x); seen += 1; if est(x) >= phi*seen: C.add(x)', 'return sorted([x in C if est(x) >= phi*N])'],
  solve,
  code: [
    { src: 'const est = (key: number): number => Math.min(...rows.map((r, i) => table[i]?.[col(r, key)] ?? 0));', what: 'Count-min estimate.', why: 'An upper bound on the true count.', how: 'Minimum across rows.' },
    { src: 'if (e >= phi * seen) candidates.add(key);', what: 'Admits a candidate on arrival.', why: 'A key heavy at the end must have been heavy at its own last arrival, so it is caught then.', how: 'Running threshold.' },
    { src: '.filter((h) => h.estimate >= threshold)', what: 'Final check.', why: 'A key heavy early may have faded.', how: 'Against φ·N.' },
    { src: '.sort((x, y) => y.estimate - x.estimate || x.key - y.key);', what: 'Report order.', why: 'Most suspicious first; ties stable.', how: 'Estimate, then key.', alternative: 'Misra–Gries keeps k counters and gives deterministic guarantees without hashing.' },
  ],
  sample: { width: 5, rows, stream, phi: 0.5 },
  cases: [
    { name: 'half the stream', kind: 'example', input: { width: 5, rows, stream, phi: 0.5 }, expected: { threshold: 3, hitters: [{ key: 3, estimate: 4 }] }, why: 'Key 3 (true 3, estimate 4) passes; 8 (2) does not.' },
    { name: 'lower threshold', kind: 'edge', input: { width: 5, rows, stream, phi: 0.3 }, expected: { threshold: 0.3 * 6, hitters: [{ key: 3, estimate: 4 }, { key: 8, estimate: 2 }] }, why: '8 becomes a candidate on its second arrival.' },
    { name: 'one counter for everyone', kind: 'failure', input: { width: 1, rows: [{ a: 1, b: 0 }], stream: [1, 2, 3, 4], phi: 0.5 }, expected: { threshold: 2, hitters: [{ key: 1, estimate: 4 }, { key: 2, estimate: 4 }, { key: 3, estimate: 4 }, { key: 4, estimate: 4 }] }, why: 'Every key is reported: an undersized sketch floods the alert with false positives.' },
  ],
  invalid: [{ name: 'phi above 1', input: { width: 5, rows, stream, phi: 1.5 }, error: 'phi must be', why: 'No key can exceed the whole stream.' }],
  failureScenarios: ['Undersized sketches report everything (the failure case).', 'An attacker spreading traffic over many keys stays under φ for each.'],
  alternatives: [
    { name: 'Misra–Gries / Space-Saving', tradeoff: 'Deterministic bounds, k counters; no hashing.' },
    { name: 'Exact counting per window', tradeoff: 'Exact; memory grows with distinct keys.' },
  ],
  complexity: { time: 'O(N · d)', space: 'O(d · w + candidates)', note: 'Candidates ≤ about 1/φ heavy keys plus false positives.' },
  mistakes: ['Testing only at the end without candidates (you must remember keys somewhere).', 'Using the final threshold during the stream.', 'Expecting no false positives.'],
  hints: ['When is a heavy key last seen?', 'What threshold applies at that moment?', 'Why re-check at the end?'],
  practice: ['Run φ = 0.5 on stream [5, 5, 5, 6] with the same rows.', 'Bound the candidate set to k entries; what do you evict?'],
  assessment: [
    { competency: 'conceptual', prompt: 'Can this method miss a true heavy hitter?', answer: 'No: estimates never fall below true counts, so a heavy key passes its running threshold on its last arrival and the final check.', why: 'One-sided error.' },
    { competency: 'predictive', prompt: 'N = 10, φ = 0.2. Threshold?', options: ['2', '5', '0.2'], answer: 0, why: 'φ·N.' },
  ],
};
