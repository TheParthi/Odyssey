import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly sentence1: string[];
  readonly sentence2: string[];
  readonly similarPairs: [string, string][];
}

const MAX_WORDS = 6;
const MAX_LEN = 10;
const MAX_PAIRS = 6;

const header = solveNote(
  'returns true when the two sentences match word by word, each pair of words being equal or listed as similar',
  'sentence1, sentence2 and similarPairs',
  'A plain function keeps the comparison visible; nothing needs to persist between calls.',
  'Checking that two phrasings say the same thing using a fixed synonym list, without chaining synonyms.',
);

const WORD = /^[A-Za-z]+$/;

function sentence(raw: string | undefined, field: string): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err(field, 'Enter at least one word, separated by spaces.');
  if (parts.length > MAX_WORDS) return err(field, `${S(parts.length)} words is over the limit of ${S(MAX_WORDS)}.`);
  for (const p of parts) {
    if (!WORD.test(p)) return err(field, `"${p}" must be made of English letters only.`);
    if (p.length > MAX_LEN) return err(field, `"${p}" is longer than ${S(MAX_LEN)} letters.`);
  }
  return { ok: true, input: parts };
}

function pairList(raw: string | undefined, field: string): Parsed<[string, string][]> {
  const parts = (raw ?? '').split(',').map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > MAX_PAIRS) return err(field, `${S(parts.length)} pairs is over the limit of ${S(MAX_PAIRS)}.`);
  const out: [string, string][] = [];
  const keys = new Set<string>();
  for (const p of parts) {
    const ws = p.split(':').map((w) => w.trim());
    if (ws.length !== 2) return err(field, `"${p}" should be two words joined by a colon, like happy:glad.`);
    const [x, y] = ws as [string, string];
    for (const w of [x, y]) {
      if (!WORD.test(w)) return err(field, `"${w}" in pair "${p}" must be made of English letters only.`);
      if (w.length > MAX_LEN) return err(field, `"${w}" in pair "${p}" is longer than ${S(MAX_LEN)} letters.`);
    }
    if (keys.has(`${x}:${y}`)) return err(field, `The pair "${p}" is listed twice; every pair must be different.`);
    keys.add(`${x}:${y}`);
    out.push([x, y]);
  }
  return { ok: true, input: out };
}

function wordsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const width = Math.max(input.sentence1.length, input.sentence2.length);
  const cells = [input.sentence1, input.sentence2].map((row) => Array.from({ length: width }, (_, j) => row[j] ?? ''));
  const i = typeof v['i'] === 'number' && v['i'] < width ? v['i'] : null;
  const tones = cells.map((row) => row.map((_, j) => (i === null ? ('plain' as const) : j === i ? ('on' as const) : j < i ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, { tones, rowLabels: ['sentence1', 'sentence2'], colLabels: Array.from({ length: width }, (_, j) => S(j)), current: i === null ? null : ([0, i] as const), depsLabel: 'words compared at the same position' });
}

function pairsPic(v: Readonly<Record<string, unknown>>): Viz {
  const seen = v['seen'] instanceof Set ? [...(v['seen'] as Set<string>)] : [];
  const hot = typeof v['x'] === 'string' && typeof v['y'] === 'string' ? `${v['x']}#${v['y']}` : null;
  return {
    kind: 'hash',
    values: seen.map((k) => k.length),
    marks: {},
    highlight: [],
    table: seen.map((k) => ({ key: k, value: 'similar' })),
    hot,
    found: null,
  };
}

export const sentenceSimilarity = problem<In, boolean>({
  id: 'sentence-similarity',
  title: 'Sentence Similarity',
  source: restCredit(603, 'Sentence Similarity', [
    page('TakeUForward practice page: "Sentence Similarity"', 'https://takeuforward.org/practice/dsa/sentence-similarity'),
    doocs(734, 'Sentence Similarity'),
    leetcode('sentence-similarity', 734, 'Sentence Similarity'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0603'],
  fields: [
    { name: 'sentence1', label: 'Sentence 1', hint: 'Words of English letters, separated by spaces. 1 to 6 words, each up to 10 letters.' },
    { name: 'sentence2', label: 'Sentence 2', hint: 'Words of English letters, separated by spaces. 1 to 6 words, each up to 10 letters.' },
    { name: 'similarPairs', label: 'Similar pairs', hint: 'Pairs written word:word, separated by commas, e.g. quick:fast, car:auto. 0 to 6 pairs; may be left empty.' },
  ],
  limits: 'Each sentence 1–6 words of up to 10 English letters; 0–6 distinct similar pairs. (The original allows 1000 words per sentence, words up to 20 letters and 1000 pairs.)',
  parse(raw): Parsed<In> {
    const a = sentence(raw['sentence1'], 'sentence1');
    if (!a.ok) return a;
    const b = sentence(raw['sentence2'], 'sentence2');
    if (!b.ok) return b;
    const p = pairList(raw['similarPairs'], 'similarPairs');
    if (!p.ok) return p;
    return { ok: true, input: { sentence1: a.input, sentence2: b.input, similarPairs: p.input } };
  },
  oracle({ sentence1, sentence2, similarPairs }) {
    if (sentence1.length !== sentence2.length) return false;
    const partners = new Map<string, Set<string>>();
    const link = (p: string, q: string): void => {
      const set = partners.get(p) ?? new Set<string>();
      set.add(q);
      partners.set(p, set);
    };
    for (const [x, y] of similarPairs) {
      link(x, y);
      link(y, x);
    }
    return sentence1.every((w, k) => w === sentence2[k] || (partners.get(w)?.has(sentence2[k] ?? '') ?? false));
  },
  format: (o) => S(o),
  pic: (v, input) => wordsPic(v, input),
  brute: {
    name: 'Search the pair list for every position',
    idea: 'After checking that both sentences have the same number of words, compare position by position. When the two words differ, walk the whole pair list looking for them in either order. Each position may cost a full pass over the pairs.',
    watch: ['i', 'a', 'b', 'ok', 'x', 'y'],
    listing: `function solve({ sentence1, sentence2, similarPairs }) {
  if (sentence1.length !== sentence2.length) {
    return false;
  }
  for (let i = 0; i < sentence1.length; i++) {
    const a = sentence1[i];
    const b = sentence2[i];
    let ok = a === b;
    for (const [x, y] of similarPairs) {
      if ((x === a && y === b) || (x === b && y === a)) {
        ok = true;
      }
    }
    if (!ok) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Checks whether the sentences have different word counts.', 'Similar sentences must line up word for word, so the counts must match.', 'Compares the two array lengths.', 'Skipping this would read past the end of the shorter sentence.', 'A cheap rejection before any real work.'),
      N(3, 'Returns false: the sentences cannot be similar.', 'A word with no partner position can never be matched.', 'Leaves solve straight away.', 'Comparing only the shared prefix would wrongly accept extra words.', 'Early exit on a shape mismatch.'),
      N(5, 'Walks the word positions with i.', 'Every position must pass the test for the sentences to be similar.', 'i runs from 0 to the last word.', 'Zipping the arrays first would add memory for no gain.', 'A position-by-position comparison.'),
      N(6, 'Reads the word a from sentence1 at position i.', 'a is one side of the comparison at this position.', 'A plain array read.', 'Indexing sentence1[i] everywhere would make the test harder to read.', 'Naming the values a check needs.'),
      N(7, 'Reads the word b from sentence2 at position i.', 'b is the other side of the comparison.', 'A plain array read.', 'Indexing sentence2[i] everywhere would make the test harder to read.', 'Naming the values a check needs.'),
      N(8, 'Starts ok as true when the two words are identical.', 'A word is always similar to itself, even if no pair says so.', 'The comparison a === b is stored directly.', 'Adding self-pairs to the list would be clumsier.', 'Seeding a flag with the easy case.'),
      N(9, 'Takes each similar pair [x, y] in turn.', 'Any pair in the list might link a and b.', 'for…of with array destructuring names the two words.', 'A hash set of pairs avoids this scan; the optimal approach does that.', 'A linear search over a list of facts.'),
      N(10, 'Checks whether this pair links a and b in either order.', 'Similarity is symmetric: x:y also means y is similar to x.', 'Two equality pairs joined by ||.', 'Testing only x === a && y === b would miss pairs written the other way round.', 'Matching an unordered pair.'),
      N(11, 'Marks this position as matched.', 'A pair linking the two words was found.', 'ok becomes true; the loop simply carries on.', 'A break here would save the rest of the scan.', 'Setting a found flag during a search.'),
      N(14, 'Checks whether this position failed.', 'One unmatched position is enough to reject the sentences.', 'Reads the flag ok.', 'Counting failures first would do extra work for the same answer.', 'Stopping at the first counter-example.'),
      N(15, 'Returns false: these two words are not similar.', 'They differ and no pair links them.', 'Leaves solve without checking later positions.', 'Continuing would not change the answer.', 'Early exit on a failed check.'),
      N(18, 'Returns true: every position matched.', 'All words were equal or linked by a listed pair.', 'Reached only when the loop never returned false.', 'Returning a count of matches would answer a different question.', 'The "all passed" end of a check.'),
    ],
    complexity: { time: 'O(n · p · L)', space: 'O(1)', reason: 'Each of the n positions may scan all p pairs, comparing words of length up to L; nothing extra is stored.' },
  },
  optimal: {
    name: 'Put the pairs in a hash set',
    idea: 'Store every pair once in a hash set as the text "x#y". Then each position needs at most two set lookups (a#b and b#a) instead of a scan of the whole pair list.',
    watch: ['seen', 'x', 'y', 'i', 'a', 'b'],
    pic: (v, input) => (v['i'] === undefined ? pairsPic(v) : wordsPic(v, input)),
    listing: `function solve({ sentence1, sentence2, similarPairs }) {
  if (sentence1.length !== sentence2.length) {
    return false;
  }
  const seen = new Set();
  for (const [x, y] of similarPairs) {
    seen.add(x + '#' + y);
  }
  for (let i = 0; i < sentence1.length; i++) {
    const a = sentence1[i];
    const b = sentence2[i];
    if (a === b) {
      continue;
    }
    if (!seen.has(a + '#' + b) && !seen.has(b + '#' + a)) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Checks whether the sentences have different word counts.', 'Different lengths can never line up word for word.', 'Compares the two array lengths.', 'Building the set first would waste work on an obvious "no".', 'A cheap rejection before any real work.'),
      N(3, 'Returns false: the sentences cannot be similar.', 'A leftover word has no partner position.', 'Leaves solve straight away.', 'There is nothing cheaper than stopping here.', 'Early exit on a shape mismatch.'),
      N(5, 'Creates an empty hash set, seen, for the pairs.', 'A set answers "is this pair listed?" in about constant time.', 'new Set() starts empty; strings go in as keys.', 'A Map from word to a set of partners also works and handles symmetry once.', 'Turning a list of facts into a lookup table.'),
      N(6, 'Takes each similar pair [x, y] in turn.', 'Every listed pair must be stored once.', 'for…of with array destructuring names the two words.', 'Storing both orders here would let the check do one lookup instead of two.', 'One pass to build an index.'),
      N(7, 'Adds the key "x#y" to the set.', 'Joining the two words into one string lets a plain set hold a pair.', 'The # cannot appear in a word, so different pairs never give the same key.', 'Joining without a separator would let ab+c and a+bc collide.', 'Encoding a pair as a single hash key.'),
      N(9, 'Walks the word positions with i.', 'Every position must pass for the sentences to be similar.', 'i runs from 0 to the last word.', 'An every() call with a callback would hide the steps.', 'A position-by-position comparison.'),
      N(10, 'Reads the word a from sentence1 at position i.', 'a is one side of the comparison.', 'A plain array read.', 'Repeating sentence1[i] in the keys would be harder to read.', 'Naming the values a check needs.'),
      N(11, 'Reads the word b from sentence2 at position i.', 'b is the other side of the comparison.', 'A plain array read.', 'Repeating sentence2[i] in the keys would be harder to read.', 'Naming the values a check needs.'),
      N(12, 'Checks whether the two words are identical.', 'A word is always similar to itself, with or without a pair.', 'Strict string equality, so case matters.', 'Lowercasing first would accept pairs the problem treats as different.', 'Handling the trivial match first.'),
      N(13, 'Skips to the next position.', 'Identical words need no lookup.', 'continue jumps to the next pass of the loop.', 'An else block around the lookup would nest the code deeper.', 'Skipping work that is already decided.'),
      N(15, 'Checks that neither order of the pair is in the set.', 'Pairs work both ways, but each was stored in one order only.', 'Two set lookups joined by &&; both must miss.', 'Checking only a#b would miss pairs written as b:a.', 'Looking up an unordered pair in a set of ordered keys.'),
      N(16, 'Returns false: these two words are not similar.', 'They differ and no listed pair links them.', 'Leaves solve without checking later positions.', 'Continuing would not change the answer.', 'Early exit on a failed check.'),
      N(19, 'Returns true: every position matched.', 'All words were equal or linked by a listed pair.', 'Reached only when the loop never returned false.', 'Returning the number of matches would answer a different question.', 'The "all passed" end of a check.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the total length of all words in the sentences and pairs: each is read once to build a key or do a lookup, and the set stores the pair keys.' },
  },
  teaching: {
    statement: 'Two sentences are given as lists of words, along with a list of word pairs that count as similar. The sentences are similar when they have the same number of words and, at every position, the two words are either identical or appear together as a listed pair (in either order). Similarity does not chain: if a is similar to b and b to c, a is not automatically similar to c. Return whether the sentences are similar.',
    inputFormat: 'sentence1 and sentence2: lists of words made of English letters. similarPairs: a list of two-word pairs, possibly empty, all different.',
    outputFormat: 'true if the two sentences are similar under the listed pairs, otherwise false.',
    intuition: 'The test is local: each position is judged on its own two words. The only slow part is asking "is this pair listed?", so put the pairs in a hash set and that question becomes a quick lookup.',
    bruteForce: 'For each position whose words differ, scan the whole pair list for a match in either order: O(n · p) word comparisons, O(1) extra memory.',
    optimal: 'Load every pair into a hash set as one joined string, then do at most two lookups per position: O(L) time and space, where L is the total length of the words.',
    edgeCases: ['Different word counts → false straight away.', 'No pairs at all → similar only if the sentences are identical.', 'A pair written y:x still links x and y.', 'a:b and b:c do not make a similar to c.', 'Case matters: "Car" and "car" are different words.'],
    mistakes: ['Forgetting that identical words are always similar.', 'Checking only one order of a pair.', 'Chaining pairs (that is the follow-up problem, which needs union-find or a graph search).', 'Joining words into keys without a separator, so different pairs collide.'],
    hints: ['Can a position ever be helped by the words at another position?', 'What data structure answers "have I seen this exact pair?" quickly?'],
    interview: 'Ask whether similarity is symmetric and whether it chains. Here it is symmetric but not transitive, so a hash set of pairs is enough; mention that the transitive version needs union-find or a graph search.',
  },
  examples: [
    { name: 'Matched by pairs both ways', raw: { sentence1: 'we bake fresh bread', sentence2: 'we cook new bread', similarPairs: 'bake:cook, new:fresh, loaf:bread' }, why: 'Position 1 matches bake:cook as written; position 2 needs new:fresh read the other way round.' },
    { name: 'Similarity does not chain', raw: { sentence1: 'big dog', sentence2: 'huge dog', similarPairs: 'big:large, large:huge' }, why: 'big is similar to large and large to huge, but big and huge are not a listed pair, so the answer is false.' },
    { name: 'Different lengths', raw: { sentence1: 'run home', sentence2: 'run', similarPairs: '' }, why: 'The word counts differ, so the answer is false before any word is compared.' },
    { name: 'One word, no pairs', raw: { sentence1: 'Sky', sentence2: 'Sky', similarPairs: '' }, why: 'The smallest case: identical words are similar even with an empty pair list.' },
    { name: 'Case matters', raw: { sentence1: 'red Apple', sentence2: 'red apple', similarPairs: 'red:crimson' }, why: '"Apple" and "apple" differ and are not a listed pair, so the answer is false.' },
  ],
  generate(rand) {
    const vocab = ['ox', 'yak', 'Elk', 'ant', 'bee', 'cat', 'B'];
    const pick = (): string => vocab[randInt(rand, 0, vocab.length - 1)] ?? 'ox';
    const n = randInt(rand, 1, MAX_WORDS);
    const m = rand() < 0.85 ? n : randInt(rand, 1, MAX_WORDS);
    const s1 = Array.from({ length: n }, pick);
    const s2 = Array.from({ length: m }, (_, k) => (rand() < 0.4 && k < n ? (s1[k] ?? pick()) : pick()));
    const keys = new Set<string>();
    const pairs: string[] = [];
    const want = randInt(rand, 0, MAX_PAIRS);
    for (let k = 0; k < want; k++) {
      const key = `${pick()}:${pick()}`;
      if (keys.has(key)) continue;
      keys.add(key);
      pairs.push(key);
    }
    return { sentence1: s1.join(' '), sentence2: s2.join(' '), similarPairs: pairs.join(', ') };
  },
});
