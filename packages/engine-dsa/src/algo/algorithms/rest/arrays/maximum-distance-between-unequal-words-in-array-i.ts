import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly words: string[];
}

const MAX_N = 10;

const header = solveNote(
  'returns the largest j - i + 1 over positions i < j holding different words, or 0 if there is none',
  'words',
  'A plain function is enough: the list is only read and a single count is returned.',
  'Finding how far apart two differing entries can sit, such as two different readings in a log.',
);

/** The words in one row, with the positions being compared lit. */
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
    depsLabel: 'the positions being compared',
  });
}

export const maximumDistanceBetweenUnequalWordsInArrayI = problem<In, number>({
  id: 'maximum-distance-between-unequal-words-in-array-i',
  title: 'Maximum Distance Between Unequal Words in Array I',
  source: restCredit(1079, 'Maximum Distance Between Unequal Words in Array I', [
    tufPage('maximum-distance-between-unequal-words-in-array-i', 'Maximum Distance Between Unequal Words in Array I'),
  ]),
  family: 'array',
  catalogueIds: ['t1079'],
  fields: [{ name: 'words', label: 'Words', hint: '1 to 10 words of lowercase letters a–z, each 1 to 8 letters, separated by spaces or commas.' }],
  limits: '1–10 words, each 1–8 lowercase letters. (The original allows up to 100 words of up to 20 letters; ten keeps every pair on screen.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: MAX_N, maxLen: 8 });
    if (!w.ok) return w;
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    const n = words.length;
    for (let width = n; width >= 2; width--) {
      for (let start = 0; start + width <= n; start++) {
        if (words[start] !== words[start + width - 1]) return width;
      }
    }
    return 0;
  },
  format: (o) => S(o),
  pic: wordsViz,
  brute: {
    name: 'Compare every pair of positions',
    idea: 'Look at every pair i < j. When the two words differ, j - i + 1 is a candidate distance; keep the largest. With at most 100 words that is under 5,000 comparisons, so this is already fast enough for the original limits.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ words }) {
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if (words[i] !== words[j]) {
        best = Math.max(best, j - i + 1);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Sets best to 0 before any pair is seen.', 'The answer for a list with no differing pair is 0, so that is the safe start.', 'Every real candidate is at least 2, so the first one found replaces it.', 'Starting at -1 would need a final fix to turn "nothing" into 0.', 'A running maximum whose starting value is the "none found" answer.'),
      N(3, 'Chooses the left position i of the pair.', 'Any position might be the left end of the widest differing pair.', 'i walks from 0 up to the last index of the list.', 'Reordering the words is not allowed, since distance depends on position.', 'The outer loop of a check-every-pair search.'),
      N(4, 'Chooses the right position j, always after i.', 'Only pairs with i < j count, and each pair should be looked at once.', 'j walks from i + 1 up to the last index.', 'Starting j at 0 would repeat pairs and compare a word with itself.', 'Listing unordered pairs without repeats.'),
      N(5, 'Tests whether the two words differ.', 'Equal words do not form a valid pair, so they give no candidate.', 'Whole strings are compared with !==, letter for letter.', 'Comparing only lengths or first letters would let equal-looking words through.', 'Filtering pairs by the rule of the problem.'),
      N(6, 'Keeps the larger of best and this pair\'s distance.', 'A differing pair is a candidate, and only the widest one is wanted.', 'The distance counts both ends, so it is j - i + 1.', 'Writing j - i would come out one short of the defined distance.', 'Updating a running maximum with a new candidate.'),
      N(10, 'Returns the widest distance found, or 0.', 'Every pair has now been checked, so best is final.', 'best is still 0 when all the words were the same.', 'Returning the pair itself would answer a different question.', 'The end of an exhaustive pair search.'),
    ],
    complexity: { time: 'O(n²·L)', space: 'O(1)', reason: 'About n²/2 pairs, each compared in up to L letters (L ≤ 20, a small constant); only best is stored.' },
  },
  optimal: {
    name: 'Anchor at the first or the last word',
    idea: 'The widest differing pair can always be chosen to start at index 0 or end at index n - 1. So scan from the right for the last word unlike words[0], and from the left for the first word unlike words[n - 1], and take the wider of the two. This is O(n) instead of O(n²); with only 100 words the saving is small in practice, but the argument is the real lesson.',
    watch: ['n', 'j', 'fromLeft', 'i', 'fromRight'],
    listing: `function solve({ words }) {
  const n = words.length;
  let fromLeft = 0;
  for (let j = n - 1; j > 0; j--) {
    if (words[j] !== words[0]) {
      fromLeft = j + 1;
      break;
    }
  }
  let fromRight = 0;
  for (let i = 0; i < n - 1; i++) {
    if (words[i] !== words[n - 1]) {
      fromRight = n - i;
      break;
    }
  }
  return Math.max(fromLeft, fromRight);
}`,
    notes: [
      header,
      N(2, 'Stores the number of words in n.', 'Both scans and both distance formulas need the length.', 'words.length is read once into a short name.', 'Repeating words.length everywhere works but is harder to read.', 'Naming a size that several lines use.'),
      N(3, 'Sets fromLeft, the best pair that starts at index 0, to 0.', 'If no word differs from the first one, this pair does not exist.', 'It stays 0 unless the scan below finds a differing word.', 'One shared best would also work; two names show where each answer came from.', 'Keeping one candidate per anchored end.'),
      N(4, 'Walks j from the last index down towards index 1.', 'The first differing word met from the right is the farthest partner for index 0.', 'j starts at n - 1, moves left, and stops before reaching 0.', 'Scanning left to right would have to finish the list to know the farthest.', 'Searching from the far end so the first hit is the best.'),
      N(5, 'Tests whether words[j] differs from the first word.', 'The pair (0, j) only counts when its two words are different.', 'Whole strings are compared with !==.', 'Comparing with words[j - 1] would test neighbours, a different question.', 'Checking a partner for a fixed end.'),
      N(6, 'Records the distance from index 0 to j.', 'This is the widest valid pair that uses the first word.', 'Distance counts both ends: j - 0 + 1 = j + 1.', 'Storing j alone would be one short of the distance.', 'Scoring the best pair for a fixed left end.'),
      N(7, 'Stops the first scan early.', 'Any j further left can only give a narrower pair.', 'break leaves the loop immediately.', 'Letting it run on would only see smaller distances.', 'Early exit once the best candidate is known.'),
      N(10, 'Sets fromRight, the best pair that ends at index n - 1, to 0.', 'If no word differs from the last one, this pair does not exist.', 'It stays 0 unless the scan below finds a differing word.', 'Reusing fromLeft would lose the first scan\'s result.', 'Keeping one candidate per anchored end.'),
      N(11, 'Walks i from index 0 towards index n - 2.', 'The first differing word met from the left is the farthest partner for the last word.', 'i starts at 0, moves right, and stops before n - 1.', 'Scanning from the right would have to finish the list to know the farthest.', 'Searching from the far end so the first hit is the best.'),
      N(12, 'Tests whether words[i] differs from the last word.', 'The pair (i, n - 1) only counts when its two words are different.', 'Whole strings are compared with !==.', 'Checking against words[0] again would repeat the first scan.', 'Checking a partner for a fixed end.'),
      N(13, 'Records the distance from i to the last index.', 'This is the widest valid pair that uses the last word.', 'Distance counts both ends: (n - 1) - i + 1 = n - i.', 'Writing n - 1 - i would be one short of the distance.', 'Scoring the best pair for a fixed right end.'),
      N(14, 'Stops the second scan early.', 'Any i further right can only give a narrower pair.', 'break leaves the loop immediately.', 'Letting it run on would only see smaller distances.', 'Early exit once the best candidate is known.'),
      N(17, 'Returns the wider of the two anchored pairs.', 'The overall widest pair always uses the first or the last word.', 'Math.max of two numbers; both are 0 when all words are equal.', 'Returning fromLeft alone would miss cases where the right end wins.', 'Combining two candidate answers at the end.'),
    ],
    complexity: { time: 'O(n·L)', space: 'O(1)', reason: 'Each scan visits each word at most once and compares up to L letters (L ≤ 20, a small constant); two counters are stored.' },
  },
  teaching: {
    statement: 'You are given a list of lowercase words. Pick two positions i < j whose words are not the same; their distance is j - i + 1, so both ends are counted. Return the largest distance any such pair reaches. If every word in the list is identical, no pair qualifies and the answer is 0.',
    inputFormat: 'words: a list of lowercase words, at least one.',
    outputFormat: 'One number: the largest distance between two different words, or 0.',
    intuition: 'Suppose the best pair is (i, j). If words[0] differs from words[j], then (0, j) is at least as wide. If not, words[0] equals words[j] and so differs from words[i]; then either words[i] differs from the last word, making (i, n - 1) at least as wide, or the first and last words differ and (0, n - 1) is the widest possible. Either way one end can be moved to the edge of the list.',
    bruteForce: 'Check every pair i < j and keep the largest j - i + 1 among differing pairs: O(n²) comparisons, O(1) memory. For n ≤ 100 this is perfectly fine.',
    optimal: 'Find the last word unlike the first word and the first word unlike the last word; answer the wider span. O(n) time, O(1) memory.',
    edgeCases: ['A single word → no pair exists, answer 0.', 'Every word one letter long → compared like any other strings.', 'All words the same → 0.', 'First and last words differ → the answer is the whole length n.'],
    mistakes: ['Using j - i instead of j - i + 1.', 'Only testing the pair (0, n - 1) and returning 0 when those two match.', 'Scanning from the near side and keeping the first difference, which finds the narrowest pair.'],
    hints: ['If the first and last words are different, what is the answer straight away?', 'Can the widest valid pair avoid both the first and the last position? Try to move one of its ends outward.'],
    interview: 'Confirm the distance includes both ends and that the answer is 0 with no valid pair. The O(n²) loop is acceptable for 100 words; offer the two anchored scans as the O(n) follow-up and explain why one end can always sit at the edge.',
  },
  examples: [
    { name: 'Right end gives the wider pair', raw: { words: 'red, blue, red, red' }, why: 'First and last match; anchored at 0 the best is 2, anchored at the end (1, 3) gives 3.' },
    { name: 'Ends differ', raw: { words: 'sun, moon, star' }, why: 'sun and star differ, so the whole list counts: 3.' },
    { name: 'All the same', raw: { words: 'go, go, go' }, why: 'No two words differ, so the answer is 0 and neither scan stops early.' },
    { name: 'One word of one letter', raw: { words: 'a' }, why: 'The smallest input: there is no pair at all, so 0.' },
    { name: 'Repeats inside, ends differ', raw: { words: 'tree, leaf, leaf, tree, bark' }, why: 'tree and bark at the two ends differ, so the answer is 5 even though tree appears twice.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pool = rand() < 0.3 ? [randWord(rand, randInt(rand, 1, 3))] : Array.from({ length: randInt(rand, 2, 3) }, () => randWord(rand, randInt(rand, 1, 8), 'ab'));
    const words = Array.from({ length: n }, () => pool[randInt(rand, 0, pool.length - 1)] ?? 'a');
    return { words: words.join(' ') };
  },
});
