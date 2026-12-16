import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface MapReduceInput {
  /** Each split is the list of documents one mapper reads. */
  readonly splits: ReadonlyArray<ReadonlyArray<string>>;
}

export interface MapReduceOutput {
  readonly word: string | null;
  readonly count: number;
  /** Distinct (word, count) pairs each mapper emits after its combiner. */
  readonly perMapper: ReadonlyArray<number>;
}

export function solve(input: MapReduceInput, rec: Recorder): MapReduceOutput {
  if (input.splits.length === 0) throw new Error('At least one split (mapper) is needed');
  const perMapper: number[] = [];
  const shuffled = new Map<string, number[]>();
  input.splits.forEach((docs, m) => {
    const local = new Map<string, number>();
    for (const doc of docs) for (const w of doc.toLowerCase().match(/[a-z']+/g) ?? []) local.set(w, (local.get(w) ?? 0) + 1);
    perMapper.push(local.size);
    for (const [w, c] of local) shuffled.set(w, [...(shuffled.get(w) ?? []), c]);
    rec.step(`mapper ${String(m)} (with combiner) emits ${[...local].map(([w, c]) => `${w}:${String(c)}`).join(' ')}`, { mapper: m, emitted: local.size });
  });
  let word: string | null = null;
  let count = 0;
  for (const [w, cs] of [...shuffled].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const total = cs.reduce((s, c) => s + c, 0);
    if (total > count) { word = w; count = total; }
  }
  rec.step(`reduce: highest total ${word === null ? 'none' : `${word} = ${String(count)}`} (ties go to the alphabetically first word)`, { word, count });
  return { word, count, perMapper };
}

export const p119: BankProblem<MapReduceInput, MapReduceOutput> = {
  id: 'sd-119',
  source: { number: 119, title: 'Find the Most Frequent Word with MapReduce', section: 'Big Data Processing', topics: ['MapReduce', 'Hash Map', 'String'], difficulty: 'Easy', access: 'free' },
  credit: credit(119, 'Find the Most Frequent Word with MapReduce', 'Big Data Processing'),
  statement:
    'Each mapper reads one split of documents, lower-cases them, extracts words (letters and apostrophes) and, using a combiner, emits one (word, local count) pair per distinct word. The shuffle groups pairs by word; reducers sum them. ' +
    'Return the most frequent word (ties → alphabetically first; null if there are no words), its count, and how many pairs each mapper emitted.',
  scenario: 'A search team wants the most common query term across a month of logs spread over hundreds of machines.',
  requirements: ['Tokenise: lower-case, [a-z\']+.', 'Combiner sums within a mapper.', 'Deterministic tie-break.'],
  constraints: ['One process simulates all mappers and reducers.'],
  input: '{ splits: string[][] }',
  output: '{ word | null, count, perMapper[] }',
  concepts: ['map, shuffle, reduce', 'combiners cut network traffic', 'data locality', 'deterministic output'],
  prerequisites: ['Hash maps', 'String tokenising'],
  intuition: 'Count locally, ship the small summaries, add them up by word.',
  algorithm: ['Map + combine per split.', 'Group by word.', 'Sum and pick the max (ties alphabetical).'],
  pseudocode: ['for split: local = count(words(split)); emit(local)', 'for word, counts in group_by_word: total = sum(counts)', 'answer = max by (total, then alphabetical)'],
  solve,
  code: [
    { src: "doc.toLowerCase().match(/[a-z']+/g)", what: 'Splits text into words.', why: '"The" and "the" must count as one word.', how: 'Lower-case, then runs of letters and apostrophes.' },
    { src: 'local.set(w, (local.get(w) ?? 0) + 1);', what: 'The combiner.', why: 'Emitting ("the", 50) once is far cheaper over the network than ("the", 1) fifty times.', how: 'Per mapper counts.' },
    { src: 'for (const [w, c] of local) shuffled.set(w, [...(shuffled.get(w) ?? []), c]);', what: 'The shuffle.', why: 'All counts for a word must meet at one reducer.', how: 'Group by key.', alternative: 'Real systems partition keys across many reducers by hash(word) mod R.' },
    { src: 'if (total > count) { word = w; count = total; }', what: 'Picks the winner.', why: 'Strict ">" over alphabetical order keeps the first word on a tie.', how: 'Iterates words sorted.' },
  ],
  sample: { splits: [['to be or not to be'], ['to do']] },
  cases: [
    { name: 'two mappers', kind: 'example', input: { splits: [['to be or not to be'], ['to do']] }, expected: { word: 'to', count: 3, perMapper: [4, 2] }, why: 'to: 2 + 1.' },
    { name: 'no words', kind: 'edge', input: { splits: [['']] }, expected: { word: null, count: 0, perMapper: [0] }, why: 'Nothing to count.' },
    { name: 'a tie across mappers', kind: 'failure', input: { splits: [['the cat'], ['The dog the end'], ['cat cat']] }, expected: { word: 'cat', count: 3, perMapper: [2, 3, 1] }, why: 'the and cat both total 3; without a tie rule, different runs could answer differently.' },
  ],
  invalid: [{ name: 'no mappers', input: { splits: [] }, error: 'At least one split', why: 'Nothing to run.' }],
  failureScenarios: ['A very common word sends huge volumes to one reducer (skew) — combiners help, salting helps more.', 'Non-deterministic tie-breaking makes reruns disagree (the failure case).'],
  alternatives: [
    { name: 'Single machine with a hash map', tradeoff: 'Simplest when data fits.' },
    { name: 'Streaming top-k with sketches (problem 109)', tradeoff: 'Continuous, approximate.' },
  ],
  complexity: { time: 'O(total words)', space: 'O(distinct words)', note: 'Network ≈ Σ distinct words per mapper with a combiner.' },
  mistakes: ['Case-sensitive counting.', 'Emitting 1 per occurrence without a combiner.', 'Unstable tie-breaks.'],
  hints: ['What does each mapper emit?', 'Where do counts for one word meet?', 'How are ties settled?'],
  practice: ['Count how many pairs would be emitted without the combiner.', 'Return the top 3 words.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why is a combiner safe for word counting?', answer: 'Addition is associative and commutative, so partial sums can be added later without changing the result.', why: 'Combiner requirements.' },
    { competency: 'predictive', prompt: 'Mapper text "a a b". Pairs emitted with a combiner?', options: ['2', '3', '1'], answer: 0, why: '(a,2), (b,1).' },
  ],
};
