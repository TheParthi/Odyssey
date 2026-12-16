import type { LineNote, Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Query = [string, string];

interface In {
  readonly wordsDict: string[];
  readonly queries: Query[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const MAX_WORDS = 10;
const MAX_Q = 4;

const header = solveNote(
  'builds one WordDistance from the word list, asks shortest for every query pair and returns the distances',
  'wordsDict, the list of words, and queries, a list of [word1, word2] pairs',
  'solve stands in for the judge: it builds the object once and makes one method call per query.',
  'Design questions where one fixed text is asked many "how close are these two terms" questions.',
);

function parseQueries(raw: string | undefined, words: ReadonlyArray<string>): Parsed<Query[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one query as "word1 word2", one per line (or separated by ;).');
  if (lines.length > MAX_Q) return err('queries', `${S(lines.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Query ${S(i + 1)} ("${line}")`;
    if (parts.length !== 2) return err('queries', `${at} needs exactly two words.`);
    const [a, b] = parts as [string, string];
    if (!words.includes(a)) return err('queries', `${at}: "${a}" is not in the word list.`);
    if (!words.includes(b)) return err('queries', `${at}: "${b}" is not in the word list.`);
    if (a === b) return err('queries', `${at}: the two words must be different.`);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

/** The word list as one row: the query's words marked, the two positions being compared lit. */
function wordsPic(input: In, v: Readonly<Record<string, unknown>>, p1: unknown, p2: unknown): Viz {
  const words = input.wordsDict;
  const w1 = v['word1'];
  const w2 = v['word2'];
  const tones: Tone[] = words.map((w) => (w === w1 || w === w2 ? 'done' : 'muted'));
  const lit: number[] = [];
  for (const p of [p1, p2]) if (typeof p === 'number' && p >= 0 && p < words.length) lit.push(p);
  for (const p of lit) tones[p] = 'on';
  const first = lit[0];
  return gridViz([words], {
    tones: [tones],
    rowLabels: ['word'],
    current: first === undefined ? null : [0, first],
    deps: lit.slice(1).map((p) => [0, p] as const),
    depsLabel: 'the other position being compared',
  });
}

function driverNotes(store: string): LineNote[] {
  return [
    header,
    N(2, 'Creates the WordDistance object from the word list.', `The constructor runs once and ${store}, so every query reuses it.`, 'new calls the constructor with wordsDict.', 'Building it again for each query would repeat the same work.', 'Design problems: build once, query many times.'),
    N(3, 'Starts the empty list out for the distances.', 'The judge compares one number per query.', 'Each pass of the loop pushes one distance.', 'Printing them one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
    N(4, 'Takes the next query: word1 and word2.', 'Queries are answered in the order given.', 'Array destructuring splits each [word1, word2] pair.', 'Indexing q[0] and q[1] works but reads worse.', 'Replaying a script of method calls.'),
    N(5, 'Asks for the shortest distance between the two words and keeps it.', 'This is the number the judge grades.', 'shortest returns the smallest index gap, which push appends to out.', 'Returning the positions too would answer more than asked.', 'Running one query against prepared state.'),
    N(7, 'Returns the distances, one per query.', 'Every query has been asked.', 'out holds a number for each query, in order.', 'Returning only the smallest of them would drop the rest.', 'The end of a replayed sequence of calls.'),
  ];
}

const DRIVER = `function solve({ wordsDict, queries }) {
  const wd = new WordDistance(wordsDict);
  const out = [];
  for (const [word1, word2] of queries) {
    out.push(wd.shortest(word1, word2));
  }
  return out;
}`;

export const shortestWordDistanceIi = problem<In, number[]>({
  id: 'shortest-word-distance-ii',
  title: 'Shortest Word Distance II',
  source: restCredit(469, 'Shortest Word Distance II', [
    tufPage('shortest-word-distance-ii', 'Shortest Word Distance II'),
    doocs(244, 'Shortest Word Distance II'),
    page('Code360: "Shortest Word Distance II" (similar)', 'https://www.naukri.com/code360/problems/shortest-word-distance-ii_1459114', 'related'),
    leetcode('shortest-word-distance-ii', 244, 'Shortest Word Distance II'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0469'],
  fields: [
    { name: 'wordsDict', label: 'Words', hint: `Lowercase words separated by spaces or commas. 2 to ${S(MAX_WORDS)} words, each 1 to 10 letters.` },
    { name: 'queries', label: 'Queries', hint: `One query per line (or separated by ;): two different words from the list, e.g. "go home". 1 to ${S(MAX_Q)} queries.`, multiline: true },
  ],
  limits: `2–${S(MAX_WORDS)} words of 1–10 lowercase letters; 1–${S(MAX_Q)} queries of two different listed words. (The original allows 3·10⁴ words and 5,000 queries.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['wordsDict'], 'wordsDict', { min: 2, max: MAX_WORDS, maxLen: 10 });
    if (!w.ok) return w;
    if (new Set(w.input).size < 2) return err('wordsDict', 'The list needs at least two different words, since every query names two.');
    const q = parseQueries(raw['queries'], w.input);
    if (!q.ok) return q;
    return { ok: true, input: { wordsDict: w.input, queries: q.input } };
  },
  oracle({ wordsDict, queries }) {
    const at = (x: string): number[] => wordsDict.flatMap((y, k) => (y === x ? [k] : []));
    return queries.map(([a, b]) => Math.min(...at(a).flatMap((p) => at(b).map((q) => Math.abs(p - q)))));
  },
  format: (o) => o.map((d) => S(d)).join(', '),
  pic: (v, input) => wordsPic(input, v, v['i'], v['j']),
  brute: {
    name: 'Try every pair of positions on each query',
    idea: 'Keep the list as it is. For a query, look at every pair of positions (i, j), and whenever position i holds word1 and position j holds word2, keep the smallest |i - j|. Each query costs O(n²).',
    watch: ['word1', 'word2', 'out', 'best', 'i', 'j'],
    listing: `${DRIVER}
class WordDistance {
  constructor(wordsDict) {
    this.words = wordsDict;
  }
  shortest(word1, word2) {
    let best = Infinity;
    for (let i = 0; i < this.words.length; i++) {
      for (let j = 0; j < this.words.length; j++) {
        if (this.words[i] === word1 && this.words[j] === word2) {
          best = Math.min(best, Math.abs(i - j));
        }
      }
    }
    return best;
  }
}`,
    notes: [
      ...driverNotes('keeps the word list'),
      N(9, 'Declares the WordDistance class.', 'The problem asks for an object built from a word list and then queried.', 'The class body holds only methods; the state is set in the constructor.', 'A closure over the list would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs once, with the word list.', 'This version does no preparation.', 'It receives wordsDict.', 'Indexing the positions here (the optimal version) makes queries cheaper.', 'Setting up an object\'s state once.'),
      N(11, 'Keeps the list as this.words.', 'Every query scans it.', 'Stores a reference; nothing is copied.', 'Copying would guard against outside changes at O(n) cost.', 'Storing raw data for later scans.'),
      N(13, 'Defines shortest(word1, word2).', 'This is the question the judge asks for each query.', 'It returns the smallest gap between a position of word1 and one of word2.', 'Returning the pair of positions would answer more than asked.', 'The query side of a build-then-query design.'),
      N(14, 'Starts best at Infinity.', 'Any real gap is smaller, so the first matching pair replaces it.', 'Infinity is larger than every number.', 'Starting at the list length also works, since no gap reaches it.', 'A running minimum with a sentinel.'),
      N(15, 'Picks a position i for word1.', 'word1 may appear anywhere.', 'i runs over every index.', 'Jumping straight to word1\'s positions needs an index (the optimal version).', 'The outer loop of an all-pairs search.'),
      N(16, 'Picks a position j for word2.', 'word2 may appear before or after i.', 'j runs over every index, not only those after i.', 'Starting j after i would miss word2 appearing earlier than word1.', 'The inner loop of an all-pairs search.'),
      N(17, 'Checks that i holds word1 and j holds word2.', 'Only such pairs measure the distance asked for.', 'Two string comparisons joined by &&.', 'Checking i first in the outer loop would skip the inner loop for most i.', 'Filtering candidate pairs.'),
      N(18, 'Keeps the smaller of best and this gap.', 'The answer is the smallest gap over all matching pairs.', 'Math.abs makes the gap positive whichever word comes first.', 'An if (gap < best) best = gap does the same.', 'Updating a running minimum.'),
      N(22, 'Returns the smallest gap found.', 'Every pair of positions was tried.', 'Both words are in the list, so best is a real number here.', 'Returning -1 for "not found" is never needed under the rules.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²) per query', space: 'O(1) extra', reason: 'Each query tries all n² ordered pairs of positions; the object stores only a reference to the list.' },
  },
  optimal: {
    name: 'Index each word\'s positions, then merge two sorted lists',
    idea: 'The constructor maps every word to the sorted list of positions where it appears. A query walks the two position lists with two pointers, always advancing the smaller position, because only a larger one can come closer to the other.',
    watch: ['word1', 'word2', 'out', 'k', 'w', 'this.pos', 'a', 'b', 'i', 'j', 'best'],
    pic(v, input) {
      const a = Array.isArray(v['a']) ? (v['a'] as number[]) : [];
      const b = Array.isArray(v['b']) ? (v['b'] as number[]) : [];
      const i = typeof v['i'] === 'number' ? a[v['i']] : undefined;
      const j = typeof v['j'] === 'number' ? b[v['j']] : undefined;
      return wordsPic(input, v, typeof v['k'] === 'number' && a.length === 0 ? v['k'] : i, j);
    },
    listing: `${DRIVER}
class WordDistance {
  constructor(wordsDict) {
    this.pos = new Map();
    for (let k = 0; k < wordsDict.length; k++) {
      const w = wordsDict[k];
      if (!this.pos.has(w)) {
        this.pos.set(w, []);
      }
      this.pos.get(w).push(k);
    }
  }
  shortest(word1, word2) {
    const a = this.pos.get(word1);
    const b = this.pos.get(word2);
    let i = 0;
    let j = 0;
    let best = Infinity;
    while (i < a.length && j < b.length) {
      best = Math.min(best, Math.abs(a[i] - b[j]));
      if (a[i] < b[j]) {
        i++;
      } else {
        j++;
      }
    }
    return best;
  }
}`,
    notes: [
      ...driverNotes('records where each word appears'),
      N(9, 'Declares the WordDistance class.', 'The problem asks for an object built from a word list and then queried.', 'The class body holds only methods; the map is set in the constructor.', 'A closure over the map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs once, with the word list.', 'All the preparation happens here, so many queries stay cheap.', 'It receives wordsDict.', 'Indexing lazily on the first query only moves the same cost.', 'Indexing a fixed collection up front.'),
      N(11, 'Starts this.pos, a map from word to its list of positions.', 'A query only needs the positions of its two words.', 'A Map whose values are arrays of indices.', 'Caching every pair\'s answer would need O(distinct²) memory.', 'Building an inverted index.'),
      N(12, 'Walks the list by position k.', 'Each position must be recorded under its word.', 'k runs from 0 upward, so each word\'s list comes out sorted.', 'for…of would lose the index, which is what we store.', 'Building an index in one pass.'),
      N(13, 'Reads the word w at position k.', 'It decides which list k joins.', 'A plain array read.', 'Nothing simpler is possible.', 'Reading the key of an item being indexed.'),
      N(14, 'Checks whether w has no list yet.', 'The first time a word appears it needs an empty list.', 'Map.has is an O(1) average lookup.', 'get followed by an undefined test does the same.', 'Creating a bucket on first use.'),
      N(15, 'Creates an empty position list for w.', 'Later positions of w are appended to it.', 'set stores a new array under w.', 'A Set would lose the order the merge relies on.', 'Initialising a bucket in a grouping map.'),
      N(17, 'Appends position k to w\'s list.', 'The query will need every place w appears.', 'push keeps the list in increasing order because k only grows.', 'Sorting later would cost extra; appending in order is free.', 'Filling an inverted index.'),
      N(20, 'Defines shortest(word1, word2).', 'This is the question the judge asks for each query.', 'It returns the smallest gap between the two words\' positions.', 'Returning the positions would answer more than asked.', 'The query side of a build-then-query design.'),
      N(21, 'Fetches word1\'s positions as a.', 'Only these positions can be the word1 end of the answer.', 'One map lookup; the list is already sorted.', 'Scanning the whole text again is the brute force.', 'Using an inverted index.'),
      N(22, 'Fetches word2\'s positions as b.', 'Only these positions can be the word2 end of the answer.', 'One map lookup; the list is already sorted.', 'Scanning the whole text again is the brute force.', 'Using an inverted index.'),
      N(23, 'Puts pointer i on a\'s first position.', 'The merge starts from the smallest positions of both lists.', 'i indexes into a.', 'Binary searching for each a[i] in b costs O(|a| log |b|) instead.', 'Opening a two-list merge.'),
      N(24, 'Puts pointer j on b\'s first position.', 'The merge starts from the smallest positions of both lists.', 'j indexes into b.', 'Starting at the ends and walking down works too, mirrored.', 'Opening a two-list merge.'),
      N(25, 'Starts best at Infinity.', 'The first compared pair always replaces it.', 'Infinity is larger than any gap.', 'Starting at the list length also works.', 'A running minimum with a sentinel.'),
      N(26, 'Keeps going while both lists have positions left.', 'Once one list is used up, no remaining pair can be closer.', 'Each pass moves one pointer, so at most |a| + |b| passes.', 'Trying all |a|·|b| pairs is correct but slower.', 'The loop of a two-pointer merge.'),
      N(27, 'Keeps the smaller of best and the current gap.', 'The current pair is a candidate for the answer.', 'Math.abs makes the gap positive whichever word comes first.', 'Storing the pair as well would allow showing where it is.', 'Updating a running minimum.'),
      N(28, 'Checks which current position is smaller.', 'The smaller one can only get closer to the other by moving forward.', 'Compares the two positions; they are never equal since the words differ.', 'Moving the larger one would only widen the gap.', 'The branch of every sorted-list merge.'),
      N(29, 'Advances i to word1\'s next position.', 'a[i] has met its nearest b-position from below; a larger a[i] may do better.', 'i grows by one, to the next index of a.', 'Advancing both pointers would skip pairs.', 'Advancing one side of a merge.'),
      N(31, 'Advances j to word2\'s next position.', 'b[j] is the smaller one, so only a later b-position can come closer.', 'j grows by one, to the next index of b.', 'Advancing i here would skip a closer pair.', 'Advancing the other side of a merge.'),
      N(34, 'Returns the smallest gap found.', 'Every pair that could be closest was compared.', 'Both words are in the list, so best is a real number.', 'Returning -1 for "not found" is never needed under the rules.', 'The end of a two-pointer merge.'),
    ],
    complexity: { time: 'O(n) build, O(|a| + |b|) per query', space: 'O(n)', reason: 'The constructor records each of the n positions once; a query walks the two position lists once each. The map stores every position.' },
  },
  teaching: {
    statement: 'Build an object from a list of words. Each later query names two different words of the list and asks for the smallest distance between a position of the first and a position of the second, the distance being the difference of their indices. The same word may appear many times. Here the output lists the answers to the queries in order.',
    inputFormat: 'wordsDict: lowercase words in order. queries: lines of two different words, both present in the list.',
    outputFormat: 'One whole number per query, the smallest index distance, separated by commas.',
    intuition: 'Queries are many and the list never changes, so do the scanning once: record where each word appears. Two sorted position lists can then be merged with two pointers, always moving the smaller position forward.',
    bruteForce: 'On each query, try every pair of positions: O(n²) per query (a single left-to-right scan gets this to O(n) per query).',
    optimal: 'Map each word to its sorted positions once (O(n)); each query merges two lists in O(|a| + |b|).',
    edgeCases: ['The smallest list has two words: "yes no" with query "no yes" gives 1.', 'Words that repeat a lot: only the nearest pair of occurrences counts.', 'word2 may come before word1 in the list; the distance is still positive.', 'Asking the same pair twice gives the same answer (the object does not change).'],
    mistakes: ['Scanning the whole list on every query when queries are many.', 'Advancing the larger position in the merge, which skips the closest pair.', 'Only looking at the first occurrence of each word.'],
    hints: ['What does every query have to rediscover in the brute force, and could it be found once?', 'With two sorted lists of positions, which pointer should move to make the gap smaller?'],
    interview: 'Ask how many queries come per list: that justifies the index. Mention caching answers per word pair when the same pairs repeat, and binary search as an alternative when one list is much shorter than the other.',
  },
  examples: [
    { name: 'Repeated words, three queries', raw: { wordsDict: 'go to the shop then go home to rest', queries: 'go home\nto go\nshop rest' }, why: 'go appears twice and to appears twice; the merge must find the nearest pairs (1, 1 and 5).' },
    { name: 'Smallest list', raw: { wordsDict: 'yes no', queries: 'no yes' }, why: 'Two words only; word1 comes after word2, and the distance is still 1.' },
    { name: 'Alternating words', raw: { wordsDict: 'a b a b a', queries: 'a b\nb a' }, why: 'Many occurrences on both sides; every neighbouring pair is 1 apart.' },
  ],
  generate(rand) {
    const vocab = Array.from({ length: randInt(rand, 2, 4) }, (_, k) => `${'wxyz'[k] ?? 'w'}${randWord(rand, randInt(rand, 0, 2), 'ab')}`);
    const n = randInt(rand, 2, MAX_WORDS);
    const words = Array.from({ length: n }, (_, k) => (k < 2 ? vocab[k] ?? 'w' : vocab[randInt(rand, 0, vocab.length - 1)] ?? 'w'));
    const present = [...new Set(words)];
    const qs: string[] = [];
    for (let k = randInt(rand, 1, MAX_Q); k > 0; k--) {
      const a = randInt(rand, 0, present.length - 1);
      let b = randInt(rand, 0, present.length - 2);
      if (b >= a) b++;
      qs.push(`${present[a] ?? ''} ${present[b] ?? ''}`);
    }
    return { wordsDict: words.join(' '), queries: qs.join('\n') };
  },
});
