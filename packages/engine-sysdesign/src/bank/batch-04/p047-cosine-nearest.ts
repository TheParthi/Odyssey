import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface VectorInput {
  readonly items: ReadonlyArray<{ readonly id: string; readonly vector: ReadonlyArray<number> }>;
  readonly query: ReadonlyArray<number>;
  readonly k: number;
}

export type VectorOutput = ReadonlyArray<{ readonly id: string; readonly score: number }>;

const norm = (v: ReadonlyArray<number>): number => Math.sqrt(v.reduce((s, x) => s + x * x, 0));

export function solve(input: VectorInput, rec: Recorder): VectorOutput {
  const qn = norm(input.query);
  if (qn === 0) throw new Error('The query vector is all zeros; cosine similarity is undefined');
  if (!Number.isInteger(input.k) || input.k < 1) throw new Error('k must be a whole number ≥ 1');
  const scored = input.items.map(({ id, vector }) => {
    if (vector.length !== input.query.length) throw new Error(`${id}: dimension ${String(vector.length)} ≠ query dimension ${String(input.query.length)}`);
    const vn = norm(vector);
    if (vn === 0) throw new Error(`${id} is all zeros`);
    const dot = vector.reduce((s, x, i) => s + x * (input.query[i] ?? 0), 0);
    const score = dot / (vn * qn);
    rec.step(`${id}: dot ${dot.toFixed(3)} / (|v| ${vn.toFixed(3)} × |q| ${qn.toFixed(3)}) = ${score.toFixed(4)}`, { id, score });
    return { id, score };
  });
  scored.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const top = scored.slice(0, input.k);
  rec.step(`Top ${String(input.k)}: ${top.map((t) => `${t.id} (${t.score.toFixed(3)})`).join(', ')}`, { top });
  return top;
}

export const p047: BankProblem<VectorInput, VectorOutput> = {
  id: 'sd-047',
  source: { number: 47, title: 'Find Nearest Vectors by Cosine Similarity', section: 'Databases', topics: ['Vector Databases', 'Cosine Similarity', 'Ranking'], difficulty: 'Medium', access: 'free' },
  credit: credit(47, 'Find Nearest Vectors by Cosine Similarity', 'Databases'),
  statement:
    'Given stored vectors with ids and a query vector, return the k most similar by cosine similarity — dot(v, q) / (|v| · |q|) — highest first, ties broken by id. Refuse zero vectors and mismatched dimensions.',
  scenario: 'A support site embeds every help article as a vector. A customer’s question is embedded the same way; the nearest articles by angle are the best candidates to show.',
  requirements: ['Exact (brute-force) search.', 'Scores in [−1, 1].', 'Deterministic tie order.'],
  constraints: ['Small collections; approximate indexes are an alternative, not required.'],
  input: '{ items: [{ id, vector }], query, k }',
  output: '[{ id, score }] best first',
  concepts: ['embeddings', 'cosine similarity', 'k-nearest neighbours', 'exact vs approximate search'],
  prerequisites: ['Dot product, vector length'],
  intuition: 'Cosine compares direction, not length: two documents about the same thing point the same way even if one is longer.',
  algorithm: ['Compute the query norm once.', 'For each item: dot product over both norms.', 'Sort by score, then id.', 'Take k.'],
  pseudocode: ['for v in items: s = dot(v, q) / (|v| |q|)', 'sort by (-s, id)', 'return first k'],
  solve,
  code: [
    { src: "if (qn === 0) throw new Error('The query vector is all zeros; cosine similarity is undefined');", what: 'Guards the division.', why: 'A zero vector has no direction.', how: 'Checked once for the query.' },
    { src: 'const dot = vector.reduce((s, x, i) => s + x * (input.query[i] ?? 0), 0);', what: 'The dot product.', why: 'It measures how much the vectors point the same way.', how: 'Sum of element-wise products.' },
    { src: 'const score = dot / (vn * qn);', what: 'Normalises by both lengths.', why: 'Removes the effect of vector magnitude.', how: 'Equals cos θ.', alternative: 'Store unit vectors and use the plain dot product — same ranking, less work per query.' },
    { src: 'scored.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));', what: 'Ranks the scored items.', why: 'Highest similarity first, stable ties.', how: 'O(n log n); a size-k heap does O(n log k).', alternative: 'Approximate indexes (HNSW, IVF) skip most vectors — far faster on millions, with some recall loss.' },
  ],
  sample: { items: [{ id: 'refunds', vector: [0.9, 0.1, 0] }, { id: 'shipping', vector: [0.1, 0.9, 0.2] }, { id: 'returns', vector: [0.8, 0.3, 0.1] }], query: [1, 0.2, 0], k: 2 },
  cases: [
    { name: 'same direction, different length', kind: 'example', input: { items: [{ id: 'long', vector: [2, 2] }, { id: 'short', vector: [1, 1] }, { id: 'other', vector: [1, 0] }], query: [3, 3], k: 3 }, expected: [{ id: 'long', score: 1 }, { id: 'short', score: 1 }, { id: 'other', score: Math.SQRT1_2 }], why: 'Equal scores, ordered by id; length does not matter.' },
    { name: 'opposite direction', kind: 'edge', input: { items: [{ id: 'a', vector: [1, 0] }, { id: 'b', vector: [-1, 0] }], query: [1, 0], k: 1 }, expected: [{ id: 'a', score: 1 }], why: 'b scores −1.' },
    { name: 'k larger than the collection', kind: 'edge', input: { items: [{ id: 'x', vector: [0, 1] }], query: [1, 1], k: 5 }, expected: [{ id: 'x', score: Math.SQRT1_2 }], why: 'Returns what exists.' },
    { name: 'orthogonal results only', kind: 'failure', input: { items: [{ id: 'p', vector: [0, 1] }, { id: 'q', vector: [0, 2] }], query: [1, 0], k: 2 }, expected: [{ id: 'p', score: 0 }, { id: 'q', score: 0 }], why: 'Nothing relevant: the top results score 0. A threshold should hide them.' },
  ],
  invalid: [{ name: 'zero query', input: { items: [], query: [0, 0], k: 1 }, error: 'all zeros', why: 'Undefined angle.' }, { name: 'dimension mismatch', input: { items: [{ id: 'a', vector: [1] }], query: [1, 0], k: 1 }, error: 'dimension', why: 'Different embedding models.' }, { name: 'stored zero vector', input: { items: [{ id: 'ok', vector: [1, 0] }, { id: 'blank', vector: [0, 0] }], query: [1, 0], k: 1 }, error: 'blank is all zeros', why: 'A stored vector with no direction has no cosine with anything.' }],
  failureScenarios: ['Mixing vectors from two embedding models gives meaningless scores even with matching dimensions.', 'Top-k always returns k results; without a minimum score, irrelevant items are shown confidently.'],
  alternatives: [
    { name: 'Euclidean distance', tradeoff: 'Sensitive to magnitude; equivalent ranking for unit vectors.' },
    { name: 'HNSW graph index', tradeoff: 'Sub-linear search on millions of vectors; approximate and memory-heavy.' },
  ],
  complexity: { time: 'O(n·d + n log n)', space: 'O(n)', note: 'n vectors of dimension d.' },
  mistakes: ['Forgetting to normalise.', 'Not handling zero vectors.', 'Returning results with no relevance threshold.'],
  hints: ['What does the dot product measure?', 'How do you remove the effect of length?', 'How do you pick the best k?'],
  practice: ['Add a minScore filter.', 'Keep a size-k min-heap instead of sorting everything.'],
  assessment: [
    { competency: 'predictive', prompt: 'Cosine of [1, 0] and [0, 5]?', options: ['0', '1', '5', '−1'], answer: 0, why: 'Perpendicular.' },
    { competency: 'conceptual', prompt: 'Why cosine rather than raw dot product for text embeddings?', answer: 'It ignores vector length, which often reflects document length rather than meaning.', why: 'Direction vs magnitude.' },
  ],
  equal: approx(1e-9),
};
