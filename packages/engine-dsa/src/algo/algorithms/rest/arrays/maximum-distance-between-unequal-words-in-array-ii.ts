import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly words: string[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the widest span j - i + 1 between two different words, or 0 when all words are equal',
  'words',
  'A plain function fits: the list is read and one number comes back.',
  'Farthest-pair questions where the pair only has to differ, not match a target.',
);

/** The words in one row, with the two indices being compared lit. */
function wordsViz(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.words.length;
  const lit = new Set<number>();
  for (const key of ['i', 'j']) {
    const x = v[key];
    if (typeof x === 'number' && x >= 0 && x < n) lit.add(x);
  }
  return gridViz([input.words], {
    tones: [input.words.map((_, k) => (lit.has(k) ? ('on' as const) : ('plain' as const)))],
    rowLabels: ['words'],
    colLabels: input.words.map((_, k) => S(k)),
    depsLabel: 'the two words being compared',
  });
}

export const maximumDistanceBetweenUnequalWordsInArrayIi = problem<In, number>({
  id: 'maximum-distance-between-unequal-words-in-array-ii',
  title: 'Maximum Distance Between Unequal Words in Array II',
  source: restCredit(1084, 'Maximum Distance Between Unequal Words in Array II', [
    tufPage('maximum-distance-between-unequal-words-in-array-ii', 'Maximum Distance Between Unequal Words in Array II'),
  ]),
  family: 'array',
  catalogueIds: ['t1084'],
  fields: [{ name: 'words', label: 'Words', hint: '1 to 10 words of lowercase letters a–z, each 1 to 6 letters, separated by spaces or commas.' }],
  limits: '1–10 words, each 1–6 lowercase letters. (The original allows 100,000 words of up to 10 letters; ten keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: MAX_N, maxLen: 6 });
    if (!w.ok) return w;
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    const n = words.length;
    for (let d = n; d >= 2; d--) {
      for (let s = 0; s + d - 1 < n; s++) {
        if (words[s] !== words[s + d - 1]) return d;
      }
    }
    return 0;
  },
  format: (o) => S(o),
  pic: wordsViz,
  brute: {
    name: 'Try every pair',
    idea: 'Compare every pair i < j; whenever the two words differ, the span j - i + 1 is a candidate, and the largest candidate is the answer. Correct and simple, but about n²/2 comparisons.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ words }) {
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if (words[i] !== words[j] && j - i + 1 > best) {
        best = j - i + 1;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no two words differ.', 'The problem asks for 0 when every pair is equal.', 'Any real span is at least 2, so the first unequal pair replaces it.', 'Starting at -1 would need a fix-up for the "no pair" answer.', 'A running maximum whose start is the "none" answer.'),
      N(3, 'Picks the left word of the pair, i.', 'Any index may be the left end of the widest unequal pair.', 'i runs from 0 to the last index.', 'Sorting would destroy the positions the span is measured on.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the right word of the pair, j, after i.', 'Starting after i visits each pair once and never pairs a word with itself.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would test every pair twice.', 'Enumerating unordered pairs.'),
      N(5, 'Checks that the words differ and the span beats the best.', 'Only unequal pairs count, and only a wider span improves the answer.', 'The span counts both ends: j - i + 1.', 'Using j - i would be one short of the problem\'s distance.', 'Filtering candidates and keeping the best in one test.'),
      N(6, 'Records this span as the new best.', 'It is the widest unequal pair seen so far.', 'A plain assignment of j - i + 1.', 'Saving i and j too would allow showing the pair.', 'Updating a running maximum.'),
      N(10, 'Returns the widest span, or 0.', 'Every pair has been compared.', 'best stays 0 when all words are equal.', 'Returning the pair is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²·L)', space: 'O(1)', reason: 'About n²/2 pairs, each compared in up to L letters (L ≤ 10, so effectively O(n²)); only best is stored.' },
  },
  optimal: {
    name: 'One end is always the first or last word',
    idea: 'The widest unequal pair can always use index 0 or index n - 1. So find the last word that differs from words[0] (span j + 1), and the first word that differs from words[n - 1] (span n - i); the larger is the answer. Two scans that stop early: O(n).',
    watch: ['n', 'j', 'i', 'best'],
    listing: `function solve({ words }) {
  const n = words.length;
  let best = 0;
  for (let j = n - 1; j > 0; j--) {
    if (words[j] !== words[0]) {
      best = j + 1;
      break;
    }
  }
  for (let i = 0; i < n - 1; i++) {
    if (words[i] !== words[n - 1]) {
      best = Math.max(best, n - i);
      break;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of words as n.', 'Both scans and the span formula use it.', 'words.length read once into a short name.', 'Writing words.length everywhere works but reads worse.', 'Naming a size used several times.'),
      N(3, 'Starts best at 0, the answer when all words are equal.', 'If neither scan finds a different word, 0 is returned.', 'Any found span is at least 2 and replaces it.', 'A found flag plus a number would do the same with more code.', 'A running maximum whose start is the "none" answer.'),
      N(4, 'Scans from the right end towards index 1, j.', 'The first differing word met from the right gives the widest pair with index 0.', 'j starts at n - 1 and moves left; it stops before 0.', 'Scanning left to right would have to finish the whole list.', 'Searching from the far end so the first hit is the best.'),
      N(5, 'Checks whether words[j] differs from the first word.', 'A pair (0, j) only counts if its words differ.', 'Strings are compared whole with !==.', 'Comparing letter sets would answer a different "unequal".', 'Testing a candidate partner for a fixed end.'),
      N(6, 'Records the span from index 0 to j.', 'This is the widest pair that uses the first word.', 'The span counts both ends: j - 0 + 1.', 'Using j alone would be one short.', 'Scoring the best pair with a fixed left end.'),
      N(7, 'Stops the first scan.', 'Any j further left gives a narrower span, so nothing better is left.', 'break leaves the for loop at once.', 'Letting the loop run on would only find smaller spans.', 'Early exit once the best candidate is found.'),
      N(10, 'Scans from the left end towards index n - 2, i.', 'The first word that differs from the last word gives the widest pair with index n - 1.', 'i starts at 0 and moves right; it stops before n - 1.', 'Scanning right to left would have to finish the whole list.', 'Searching from the far end so the first hit is the best.'),
      N(11, 'Checks whether words[i] differs from the last word.', 'A pair (i, n - 1) only counts if its words differ.', 'Strings are compared whole with !==.', 'Comparing only first letters would accept equal-looking pairs wrongly.', 'Testing a candidate partner for a fixed end.'),
      N(12, 'Keeps the larger of best and the span from i to the end.', 'The answer is the wider of the two scans\' pairs.', 'The span counts both ends: (n - 1) - i + 1 = n - i.', 'Returning straight away would ignore the first scan\'s result.', 'Combining two candidate answers.'),
      N(13, 'Stops the second scan.', 'Any i further right gives a narrower span.', 'break leaves the for loop at once.', 'Letting the loop run on would only find smaller spans.', 'Early exit once the best candidate is found.'),
      N(16, 'Returns the widest span, or 0.', 'The best pair uses the first or the last word, and both were checked.', 'best stays 0 only when all words are equal.', 'An all-pairs check would give the same number in O(n²).', 'The end of a two-ended scan.'),
    ],
    complexity: { time: 'O(n·L)', space: 'O(1)', reason: 'Each scan visits each word at most once and compares up to L letters (L ≤ 10, so effectively O(n)); only best is stored.' },
  },
  teaching: {
    statement: 'You get a list of words. For two positions i < j whose words are different, their distance is j - i + 1 (both ends count). Return the largest such distance, or 0 if every word in the list is the same.',
    inputFormat: 'words: a list of lowercase words.',
    outputFormat: 'One number: the largest distance between two different words, or 0.',
    intuition: 'Take the best pair (i, j). If words[0] differs from words[j], then (0, j) is at least as wide. Otherwise words[0] equals words[j], which differs from words[i]; if words[i] differs from the last word, (i, n - 1) is at least as wide. If it equals the last word too, then the first and last words differ and (0, n - 1) is the widest of all. So one end of the best pair is always the first or the last word.',
    bruteForce: 'Compare every pair and keep the widest unequal one: O(n²) comparisons, O(1) memory.',
    optimal: 'Scan from the right for the last word unlike words[0], and from the left for the first word unlike words[n - 1]; take the wider span. O(n) time, O(1) memory.',
    edgeCases: ['A single word → no pair, answer 0.', 'All words equal → 0.', 'First and last words differ → the answer is n.', 'Single-letter words compare like any other strings.', 'With 100,000 words the O(n²) pair check is too slow.'],
    mistakes: ['Measuring the distance as j - i, one short of the problem\'s j - i + 1.', 'Only checking the pair (0, n - 1) and returning 0 when it is equal, missing pairs that use just one end.', 'Scanning from the near end and keeping the first difference found, which gives the narrowest pair instead of the widest.'],
    hints: ['If the first and last words differ, what is the answer at once?', 'Can the widest unequal pair avoid both the first and the last position? Try to argue that it never has to.'],
    interview: 'Give the brute force, then the exchange argument that one end is index 0 or n - 1. Confirm the distance definition (j - i + 1) and the 0 answer before coding.',
  },
  examples: [
    { name: 'Ends differ', raw: { words: 'apple, banana, banana, cherry' }, why: 'apple and cherry differ, so the whole list counts: 4.' },
    { name: 'Best pair uses only one end', raw: { words: 'cat, cat, dog, cat' }, why: 'First and last are equal; (0, 2) gives 3, (2, 3) only 2: answer 3.' },
    { name: 'All equal', raw: { words: 'a, a, a' }, why: 'No two words differ, so the answer is 0 and neither scan finds anything.' },
    { name: 'One word', raw: { words: 'z' }, why: 'The smallest input: there is no pair at all.' },
    { name: 'Right end wins', raw: { words: 'one, one, two, one, one, one' }, why: 'From the left end the best is (0, 2) = 3; from the right end (2, 5) = 4 is wider.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pool = rand() < 0.3 ? [randWord(rand, randInt(rand, 1, 3))] : Array.from({ length: randInt(rand, 2, 3) }, () => randWord(rand, randInt(rand, 1, 6), 'ab'));
    const words = Array.from({ length: n }, () => pool[randInt(rand, 0, pool.length - 1)] ?? 'a');
    return { words: words.join(' ') };
  },
});
