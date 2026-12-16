import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface LshInput {
  readonly docs: Readonly<Record<string, ReadonlyArray<number>>>;
  /** Hash functions h(x) = (a·x + b) mod p. */
  readonly hashes: ReadonlyArray<readonly [number, number]>;
  readonly p: number;
  readonly bands: number;
}

export interface LshPair { readonly a: string; readonly b: string; readonly estimate: number; readonly jaccard: number }

export function solve(input: LshInput, rec: Recorder): ReadonlyArray<LshPair> {
  const rows = input.hashes.length / input.bands;
  if (!Number.isInteger(rows) || rows < 1) throw new Error('The number of hashes must be a multiple of bands');
  const ids = Object.keys(input.docs).sort();
  const sig = new Map(ids.map((id) => [id, input.hashes.map(([a, b]) => Math.min(...(input.docs[id] ?? []).map((x) => (a * x + b) % input.p)))]));
  for (const [id, s] of sig) rec.step(`signature ${id} = [${s.join(', ')}]`, { id });
  const round = (x: number): number => Math.round(x * 1000) / 1000;
  const out: LshPair[] = [];
  ids.forEach((x, i) => {
    for (const y of ids.slice(i + 1)) {
      const sx = sig.get(x) ?? [];
      const sy = sig.get(y) ?? [];
      const band = [...Array(input.bands).keys()].find((k) => sx.slice(k * rows, (k + 1) * rows).join() === sy.slice(k * rows, (k + 1) * rows).join());
      if (band === undefined) continue;
      const estimate = sx.filter((v, j) => v === sy[j]).length / sx.length;
      const setX = new Set(input.docs[x]);
      const setY = new Set(input.docs[y]);
      const inter = [...setX].filter((v) => setY.has(v)).length;
      const jaccard = inter / new Set([...setX, ...setY]).size;
      rec.step(`${x}–${y} share band ${String(band)}: candidate`, { x, y });
      out.push({ a: x, b: y, estimate: round(estimate), jaccard: round(jaccard) });
    }
  });
  return out;
}

const docs = { A: [1, 2, 3, 4, 5], B: [1, 2, 3, 4, 6], C: [10, 20, 30, 40], D: [10, 20, 30, 41] };
const hashes: Array<readonly [number, number]> = [[3, 1], [5, 7], [7, 11], [11, 13], [13, 17], [17, 19]];

export const p111: BankProblem<LshInput, ReadonlyArray<LshPair>> = {
  id: 'sd-111',
  source: { number: 111, title: 'Find MinHash LSH Candidates', section: 'Distributed Data Structures', topics: ['MinHash', 'Locality-Sensitive Hashing', 'Hash Table', 'Similarity Search'], difficulty: 'Hard', access: 'premium' },
  credit: premiumCredit(111, 'Find MinHash LSH Candidates', 'Distributed Data Structures'),
  statement:
    'Each document is a set of integer shingles. Its MinHash signature has one entry per hash function h(x) = (a·x + b) mod p: the minimum over its shingles. Split signatures into `bands` equal bands; two documents are candidates if any band is identical. ' +
    'For every candidate pair (ids sorted) report the signature agreement (estimated Jaccard) and the true Jaccard similarity, both rounded to 3 decimals.',
  scenario: 'A news site wants to group near-duplicate articles out of millions without comparing every pair. LSH buckets likely-similar ones together cheaply.',
  requirements: ['Hashes divisible into bands.', 'Pairs in sorted id order.', 'Only candidates reported.'],
  constraints: ['Small integer shingles.'],
  input: '{ docs, hashes: [a, b][], p, bands }',
  output: '[{ a, b, estimate, jaccard }]',
  concepts: ['Jaccard similarity', 'MinHash', 'banding', 'false positives vs negatives'],
  prerequisites: ['Problem 104 (count-min sketch)'],
  intuition: 'The chance that two sets share a minimum hash equals their Jaccard similarity. Banding turns “agree on many entries” into “collide in at least one bucket”, which a hash table finds instantly.',
  algorithm: ['Compute signatures.', 'Compare bands; any match → candidate.', 'Report estimate and truth.'],
  pseudocode: ['sig[d][i] = min((a_i·x + b_i) mod p for x in d)', 'candidate if any band slice equal'],
  solve,
  code: [
    { src: 'const sig = new Map(ids.map((id) => [id, input.hashes.map(([a, b]) => Math.min(...(input.docs[id] ?? []).map((x) => (a * x + b) % input.p)))]));', what: 'MinHash signatures.', why: 'P(min equal) = Jaccard similarity.', how: 'One minimum per hash function.' },
    { src: 'const band = [...Array(input.bands).keys()].find((k) => sx.slice(k * rows, (k + 1) * rows).join() === sy.slice(k * rows, (k + 1) * rows).join());', what: 'Band match.', why: 'In production each band is hashed into a bucket table, so only colliding pairs are compared.', how: 'Any identical band slice.' },
    { src: 'const estimate = sx.filter((v, j) => v === sy[j]).length / sx.length;', what: 'Estimated similarity.', why: 'Cheap check before any expensive comparison.', how: 'Fraction of equal entries.' },
    { src: 'const jaccard = inter / new Set([...setX, ...setY]).size;', what: 'Ground truth.', why: 'Shows how close the estimate is.', how: 'Intersection over union.', alternative: 'SimHash approximates cosine similarity instead of Jaccard.' },
  ],
  sample: { docs, hashes, p: 101, bands: 3 },
  cases: [
    { name: 'three bands of two rows', kind: 'example', input: { docs, hashes, p: 101, bands: 3 }, expected: [{ a: 'A', b: 'B', estimate: 0.833, jaccard: 0.667 }, { a: 'C', b: 'D', estimate: 0.5, jaccard: 0.6 }], why: 'Unrelated pairs never collide.' },
    { name: 'one document', kind: 'edge', input: { docs: { A: [1, 2] }, hashes, p: 101, bands: 3 }, expected: [], why: 'No pairs.' },
    { name: 'one band of six rows', kind: 'failure', input: { docs, hashes, p: 101, bands: 1 }, expected: [], why: 'Requiring all six entries to match misses both similar pairs: too few bands cause false negatives.' },
  ],
  invalid: [{ name: 'bands do not divide hashes', input: { docs, hashes, p: 101, bands: 4 }, error: 'multiple of bands', why: 'Rows per band must be whole.' }],
  failureScenarios: ['Too few bands miss similar pairs (the failure case).', 'Too many bands flood the system with false candidates.'],
  alternatives: [
    { name: 'All-pairs comparison', tradeoff: 'Exact; O(n²).' },
    { name: 'Inverted index on shingles', tradeoff: 'Exact candidates; common shingles explode.' },
  ],
  complexity: { time: 'O(n·k·s + candidates)', space: 'O(n·k)', note: 'k hashes, s shingles per doc; pair loop here is O(n²) for clarity.' },
  mistakes: ['Using max instead of min.', 'Comparing whole signatures for candidacy.', 'Confusing the estimate with the truth.'],
  hints: ['What is each document’s signature?', 'Does any band match?', 'How many entries agree overall?'],
  practice: ['Compute the S-curve 1 − (1 − s^r)^b for s = 0.6, b = 3, r = 2.', 'Bucket bands in a hash map instead of comparing pairs.'],
  assessment: [
    { competency: 'predictive', prompt: 'More bands with fewer rows each make candidates…', options: ['more likely', 'less likely'], answer: 0, why: 'More chances to collide, each easier.' },
    { competency: 'conceptual', prompt: 'Why does a MinHash entry agree with probability equal to Jaccard similarity?', answer: 'The element with the smallest hash in the union is equally likely to be any element, and both minima agree exactly when it lies in the intersection.', why: 'MinHash property.' },
  ],
};
