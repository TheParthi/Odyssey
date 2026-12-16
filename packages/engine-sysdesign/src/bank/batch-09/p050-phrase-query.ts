import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PhraseInput {
  readonly docs: Readonly<Record<string, string>>;
  readonly phrase: string;
}

export type PhraseOutput = ReadonlyArray<{ readonly doc: string; readonly positions: ReadonlyArray<number> }>;

const words = (s: string): string[] => s.toLowerCase().match(/[a-z0-9]+/g) ?? [];

export function solve(input: PhraseInput, rec: Recorder): PhraseOutput {
  const q = words(input.phrase);
  if (q.length === 0) throw new Error('The phrase has no words');
  const index = new Map<string, Map<string, number[]>>();
  for (const [doc, text] of Object.entries(input.docs)) {
    words(text).forEach((w, pos) => {
      const postings = index.get(w) ?? new Map<string, number[]>();
      postings.set(doc, [...(postings.get(doc) ?? []), pos]);
      index.set(w, postings);
    });
  }
  rec.step(`Positional index built for ${String(index.size)} words`, { words: index.size });
  const first = index.get(q[0] ?? '') ?? new Map<string, number[]>();
  const out: Array<{ doc: string; positions: number[] }> = [];
  for (const [doc, starts] of [...first].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const positions = starts.filter((p) => q.every((w, i) => index.get(w)?.get(doc)?.includes(p + i) === true));
    rec.step(`${doc}: "${q[0] ?? ''}" at [${starts.join(', ')}] → phrase at [${positions.join(', ')}]`, { doc, positions });
    if (positions.length > 0) out.push({ doc, positions });
  }
  return out;
}

const docs = { d1: 'New York is big', d2: 'York? New is new. New York!', d3: 'new car in york' };

export const p050: BankProblem<PhraseInput, PhraseOutput> = {
  id: 'sd-050',
  source: { number: 50, title: 'Execute a Positional Phrase Query', section: 'Databases', topics: ['Full Text Search', 'Positional Index', 'Phrase Queries'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(50, 'Execute a Positional Phrase Query', 'Databases'),
  statement:
    'Build a positional inverted index: for each word (lower-case letters and digits), the documents it appears in and the word positions (0-based). Answer a phrase query: documents where the phrase’s words appear consecutively, with the start positions of each occurrence. ' +
    'Return matches sorted by document id. Refuse a phrase with no words.',
  scenario: 'A support search for "reset password" should not return every article that mentions "reset" somewhere and "password" somewhere else.',
  requirements: ['Positions per word per document.', 'Consecutive positions for a match.', 'Punctuation ignored.'],
  constraints: ['No stemming or stop words.'],
  input: '{ docs: { id: text }, phrase }',
  output: '[{ doc, positions[] }]',
  concepts: ['positional indexes', 'phrase matching', 'posting lists', 'index size vs query power'],
  prerequisites: ['Problem 49 (inverted index)'],
  intuition: 'Store where each word occurs, not only whether. A phrase is the first word at p, the second at p + 1, and so on.',
  algorithm: ['Index word → doc → positions.', 'For each doc of the first word and each start p: check word i at p + i.'],
  pseudocode: ['for doc, starts in index[q0]:', '  hits = [p for p in starts if all(p+i in index[qi][doc])]'],
  solve,
  code: [
    { src: 'postings.set(doc, [...(postings.get(doc) ?? []), pos]);', what: 'Records a position.', why: 'Positions make phrase and proximity queries possible.', how: 'Appended in order.' },
    { src: 'const first = index.get(q[0] ?? \'\') ?? new Map<string, number[]>();', what: 'Candidates from the first word.', why: 'Every match must start with it.', how: 'Its posting list.', alternative: 'Starting from the rarest word in the phrase shrinks the candidate set.' },
    { src: 'q.every((w, i) => index.get(w)?.get(doc)?.includes(p + i) === true)', what: 'The adjacency check.', why: 'Words must appear in order with no gaps.', how: 'Word i at p + i.' },
    { src: 'if (positions.length > 0) out.push({ doc, positions });', what: 'Keeps matching documents.', why: 'Docs that have the words apart are not phrase matches.', how: 'At least one start.' },
  ],
  sample: { docs, phrase: 'new york' },
  cases: [
    { name: 'phrase in two documents', kind: 'example', input: { docs, phrase: 'new york' }, expected: [{ doc: 'd1', positions: [0] }, { doc: 'd2', positions: [4] }], why: 'd2 has "york new" too, which does not count.' },
    { name: 'single word', kind: 'edge', input: { docs, phrase: 'York' }, expected: [{ doc: 'd1', positions: [1] }, { doc: 'd2', positions: [0, 5] }, { doc: 'd3', positions: [3] }], why: 'Every occurrence.' },
    { name: 'words present but apart', kind: 'failure', input: { docs, phrase: 'car york' }, expected: [], why: 'd3 has both words; a plain word index would wrongly return it.' },
  ],
  invalid: [{ name: 'punctuation only', input: { docs, phrase: '?!' }, error: 'no words', why: 'Nothing to search.' }],
  failureScenarios: ['A non-positional index returns documents with the words far apart (the failure case).', 'Positional indexes are several times larger than plain ones.'],
  alternatives: [
    { name: 'Bigram (two-word) index', tradeoff: 'Fast two-word phrases; huge for longer phrases.' },
    { name: 'Scan matching documents', tradeoff: 'No positions stored; slow on long documents.' },
  ],
  complexity: { time: 'O(postings of first word × phrase length)', space: 'O(total words)', note: 'Position lists can be merged in sorted order instead of includes().' },
  mistakes: ['Ignoring order.', 'Off-by-one positions.', 'Forgetting repeated occurrences in one document.'],
  hints: ['Where does the first word appear?', 'Where must the second word be?', 'What about later words?'],
  practice: ['Support "NEAR/2": words within two positions in either order.', 'Start from the rarest word.'],
  assessment: [
    { competency: 'predictive', prompt: 'Doc "a b a b". Phrase "a b" positions?', options: ['0, 2', '0', '1, 3'], answer: 0, why: 'Starts at 0 and 2.' },
    { competency: 'conceptual', prompt: 'What does a positional index cost?', answer: 'More storage (a position per occurrence) and slower indexing, in exchange for phrase and proximity queries.', why: 'Trade-off.' },
  ],
};
