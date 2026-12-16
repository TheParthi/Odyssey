import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

export interface SearchInput {
  readonly docs: ReadonlyArray<{ readonly id: string; readonly text: string }>;
  readonly query: string;
}

export type SearchOutput = ReadonlyArray<{ readonly id: string; readonly score: number }>;

export const tokens = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

export function solve(input: SearchInput, rec: Recorder): SearchOutput {
  const index = new Map<string, Map<string, number>>();
  for (const d of input.docs) {
    for (const t of tokens(d.text)) {
      const postings = index.get(t) ?? new Map<string, number>();
      postings.set(d.id, (postings.get(d.id) ?? 0) + 1);
      index.set(t, postings);
    }
  }
  rec.step(`Indexed ${String(input.docs.length)} documents, ${String(index.size)} distinct terms`, { terms: [...index.keys()].sort() });
  const n = input.docs.length;
  const scores = new Map<string, number>();
  for (const term of new Set(tokens(input.query))) {
    const postings = index.get(term);
    if (postings === undefined) { rec.step(`"${term}": in no document`, { term }); continue; }
    const idf = Math.log(n / postings.size);
    for (const [doc, tf] of postings) scores.set(doc, (scores.get(doc) ?? 0) + tf * idf);
    rec.step(`"${term}": in ${String(postings.size)} of ${String(n)} docs → idf ln(${String(n)}/${String(postings.size)}) = ${idf.toFixed(4)}`, { term, idf, postings: Object.fromEntries(postings) });
  }
  const ranked = [...scores].filter(([, s]) => s > 0).map(([id, score]) => ({ id, score }));
  ranked.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
  rec.step(`Ranked: ${ranked.map((r) => `${r.id} ${r.score.toFixed(3)}`).join(', ') || 'no match'}`, { ranked });
  return ranked;
}

const docs = [
  { id: 'd1', text: 'Refund policy: refunds take five days.' },
  { id: 'd2', text: 'Shipping takes two days.' },
  { id: 'd3', text: 'How to request a refund for a damaged item' },
];

export const p049: BankProblem<SearchInput, SearchOutput> = {
  id: 'sd-049',
  source: { number: 49, title: 'Rank Documents with an Inverted Index', section: 'Databases', topics: ['Full Text Search', 'Inverted Index', 'Ranking'], difficulty: 'Medium', access: 'free' },
  credit: credit(49, 'Rank Documents with an Inverted Index', 'Databases'),
  statement:
    'Build an inverted index (term → documents and term counts) from documents, tokenised as lower-case runs of letters and digits. Score a query by summing, over its distinct terms, term frequency × inverse document frequency, with idf = ln(N / documents containing the term). ' +
    'Return documents with a positive score, highest first, ties by id.',
  scenario: 'A help centre’s search ranks "refund" articles by how often the word appears, but every article mentions "days". TF-IDF makes rare, specific words count more than common ones.',
  requirements: ['Duplicate query terms count once.', 'A term in every document scores 0 (idf = ln 1).', 'Unknown terms are ignored.'],
  constraints: ['No stemming: "refund" and "refunds" are different terms (an extension).'],
  input: '{ docs: [{ id, text }], query }',
  output: '[{ id, score }]',
  concepts: ['inverted index', 'postings lists', 'TF-IDF', 'tokenisation'],
  prerequisites: ['Hash maps', 'Logarithms'],
  intuition: 'The index answers "which documents contain this word?" instantly; idf says how much a match on that word is worth.',
  algorithm: ['Tokenise each document and add (doc, count) to each term’s postings.', 'For each distinct query term, compute idf and add tf × idf to each posting’s document.', 'Drop zero scores, sort.'],
  pseudocode: ['for d in docs: for t in tokens(d): index[t][d] += 1', 'for t in set(tokens(q)): idf = ln(N / |index[t]|); for d, tf in index[t]: score[d] += tf * idf', 'sort score desc, id'],
  solve,
  code: [
    { src: 'export const tokens = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];', what: 'Tokenisation.', why: 'Index and query must split text the same way, or matches are missed.', how: 'Lower-case, then runs of letters and digits; punctuation separates.' },
    { src: 'postings.set(d.id, (postings.get(d.id) ?? 0) + 1);', what: 'Builds the postings with term counts.', why: 'Counts give term frequency for scoring.', how: 'term → (doc → count).' },
    { src: 'const idf = Math.log(n / postings.size);', what: 'Inverse document frequency.', why: 'A term in every document says nothing about relevance.', how: 'Natural log of N over document frequency.', alternative: 'BM25 saturates term frequency and normalises by document length — the usual default in search engines.' },
    { src: 'for (const [doc, tf] of postings) scores.set(doc, (scores.get(doc) ?? 0) + tf * idf);', what: 'Accumulates scores from postings.', why: 'Only documents containing a query term are touched — the point of the index.', how: 'Term-at-a-time scoring.' },
  ],
  sample: { docs, query: 'refund days' },
  cases: [
    { name: 'two matching terms beat one', kind: 'example', input: { docs, query: 'refund days' }, expected: [{ id: 'd1', score: 2 * Math.log(1.5) }, { id: 'd2', score: Math.log(1.5) }, { id: 'd3', score: Math.log(1.5) }], why: '"refund" is in d1 and d3, "days" in d1 and d2: each has idf ln(3/2). d1 matches both; d2 and d3 tie and are ordered by id. "refunds" in d1 is a different term.' },
    { name: 'a rare term outweighs a common one', kind: 'example', input: { docs: [{ id: 'a', text: 'days days' }, { id: 'b', text: 'warranty days' }, { id: 'c', text: 'days' }], query: 'warranty days' }, expected: [{ id: 'b', score: Math.log(3) }], why: '"days" is in every document (idf 0); only the rare "warranty" scores.' },
    { name: 'word in every document', kind: 'edge', input: { docs: [{ id: 'a', text: 'the cat' }, { id: 'b', text: 'the dog' }], query: 'the' }, expected: [], why: 'idf = ln 1 = 0.' },
    { name: 'no stemming misses plurals', kind: 'failure', input: { docs: [{ id: 'a', text: 'refunds' }, { id: 'b', text: 'shipping' }], query: 'refund' }, expected: [], why: '"refunds" ≠ "refund" without stemming — a recall gap.' },
  ],
  invalid: [],
  failureScenarios: ['Long documents that repeat a word win under raw tf (keyword stuffing); BM25 limits this.', 'Tokeniser mismatch between indexing and querying silently drops matches.'],
  alternatives: [
    { name: 'BM25', tradeoff: 'Better ranking with two tuning parameters.' },
    { name: 'Vector search (problem 47)', tradeoff: 'Matches meaning, not words; misses exact codes and names that keyword search finds.' },
  ],
  complexity: { time: 'Index O(total tokens); query O(sum of postings for query terms)', space: 'O(total distinct (term, doc) pairs)', note: '' },
  mistakes: ['Counting duplicate query terms twice.', 'idf without the log (rare terms then dominate absurdly).', 'Different tokenisation for docs and queries.'],
  hints: ['Which documents contain each query word?', 'Which words are informative?', 'How do you combine words?'],
  practice: ['Add a simple stemmer that strips a trailing "s" and rerun the failure case.', 'Implement BM25 with k1 = 1.2, b = 0.75.'],
  assessment: [
    { competency: 'predictive', prompt: '4 docs; "cache" is in 1 of them. idf?', options: ['ln 4', 'ln 1', '4', '1/4'], answer: 0, why: 'ln(4 / 1).' },
    { competency: 'conceptual', prompt: 'What makes an inverted index fast for search?', answer: 'It maps each term to the documents containing it, so a query touches only matching documents instead of scanning all text.', why: 'Core structure.' },
  ],
  equal: approx(1e-9),
};
