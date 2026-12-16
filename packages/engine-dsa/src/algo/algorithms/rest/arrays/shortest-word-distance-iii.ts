import type { Parsed } from '../../../types.js';
import { lower, randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly wordsDict: string[];
  readonly word1: string;
  readonly word2: string;
}

const header = solveNote(
  'returns the smallest index gap between an occurrence of word1 and a different occurrence of word2',
  'wordsDict, word1 and word2',
  'A plain function; the list is only read, never changed.',
  'Proximity search: how close two terms appear in a document, even when the two terms are the same.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

export const shortestWordDistanceIII = problem<In, number>({
  id: 'shortest-word-distance-iii',
  title: 'Shortest Word Distance III',
  source: restCredit(446, 'Shortest Word Distance III', [
    page('TakeUForward practice page: "Shortest Word Distance III"', 'https://takeuforward.org/practice/dsa/shortest-word-distance-iii'),
    doocs(245, 'Shortest Word Distance III'),
    leetcode('shortest-word-distance-iii', 245, 'Shortest Word Distance III'),
  ]),
  family: 'array',
  catalogueIds: ['t0446'],
  fields: [
    { name: 'wordsDict', label: 'Words', hint: 'Lowercase words separated by spaces or commas. 2 to 10 words, each at most 10 letters.' },
    { name: 'word1', label: 'word1', hint: 'A word that appears in the list.' },
    { name: 'word2', label: 'word2', hint: 'A word that appears in the list. It may equal word1; then the list must hold it at least twice.' },
  ],
  limits: '2–10 words of 1–10 lowercase letters; word1 and word2 must appear in the list (twice, if they are the same word). (The original allows up to 100,000 words; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['wordsDict'], 'wordsDict', { min: 2, max: 10, maxLen: 10 });
    if (!w.ok) return w;
    const a = lower(raw['word1'], 'word1', 10);
    if (!a.ok) return a;
    const b = lower(raw['word2'], 'word2', 10);
    if (!b.ok) return b;
    const count = (x: string): number => w.input.filter((y) => y === x).length;
    if (count(a.input) === 0) return err('word1', `"${a.input}" is not in the word list.`);
    if (count(b.input) === 0) return err('word2', `"${b.input}" is not in the word list.`);
    if (a.input === b.input && count(a.input) < 2) return err('word2', `word1 and word2 are both "${a.input}", so it must appear at least twice in the list.`);
    return { ok: true, input: { wordsDict: w.input, word1: a.input, word2: b.input } };
  },
  oracle({ wordsDict, word1, word2 }) {
    const at = (x: string): number[] => wordsDict.flatMap((y, k) => (y === x ? [k] : []));
    const gaps = at(word1).flatMap((p) => at(word2).filter((q) => q !== p).map((q) => Math.abs(p - q)));
    return Math.min(...gaps);
  },
  format: (o) => S(o),
  pic(v, input) {
    const words = input.wordsDict;
    const role = words.map((w) => (w === input.word1 && w === input.word2 ? 'w1 = w2' : w === input.word1 ? 'word1' : w === input.word2 ? 'word2' : ''));
    const tones: Tone[] = words.map(() => 'plain');
    for (const key of ['last1', 'last2']) {
      const k = v[key];
      if (typeof k === 'number' && k >= 0 && k < words.length) tones[k] = 'done';
    }
    let current: readonly [number, number] | null = null;
    for (const key of ['j', 'i']) {
      const k = v[key];
      if (typeof k === 'number' && k >= 0 && k < words.length) {
        tones[k] = 'on';
        current = [0, k];
      }
    }
    return gridViz([words, role], {
      rowLabels: ['word', 'role'],
      colLabels: words.map((_, k) => S(k)),
      tones: [tones, words.map((): Tone => 'plain')],
      current,
      depsLabel: 'latest occurrence remembered',
    });
  },
  brute: {
    name: 'Compare every pair of positions',
    idea: 'Try every ordered pair of different positions (i, j). When position i holds word1 and position j holds word2, their gap |i - j| is a candidate; keep the smallest. Requiring i ≠ j handles word1 = word2 for free, but n words make n² pairs.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ wordsDict, word1, word2 }) {
  let best = wordsDict.length;
  for (let i = 0; i < wordsDict.length; i++) {
    for (let j = 0; j < wordsDict.length; j++) {
      if (i !== j && wordsDict[i] === word1 && wordsDict[j] === word2) {
        best = Math.min(best, Math.abs(i - j));
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best gap at the list length.', 'Every real gap is smaller than the number of words, so the first match replaces it.', 'wordsDict.length is a safe upper bound.', 'Infinity also works but prints less clearly.', 'Seeding a running minimum with a bound.'),
      N(3, 'Picks a position i for word1.', 'Any occurrence of word1 could be part of the closest pair.', 'i runs over every index.', 'Collecting word1\'s positions first would skip the other words.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks a position j for word2.', 'Any occurrence of word2, before or after i, could be the closest partner.', 'j runs over every index, so pairs are tried in both orders.', 'Starting j at i + 1 would miss word2 appearing before word1.', 'The inner loop of an all-pairs search.'),
      N(5, 'Checks that the positions differ and hold word1 and word2.', 'When word1 equals word2, a word must not be paired with itself; i !== j rules that out.', 'Three tests joined by &&; the first false one stops the check.', 'Testing i !== j only when the words are equal gives the same result with more code.', 'Filtering candidate pairs.'),
      N(6, 'Keeps the smaller of the best gap and this one.', 'This pair is a valid word1–word2 pair at distance |i - j|.', 'Math.abs makes the gap positive whichever comes first; Math.min keeps the smaller.', 'An if (gap < best) best = gap; does the same.', 'Updating a running minimum.'),
      N(10, 'Returns the smallest gap found.', 'Every pair of positions has been compared.', 'best holds the answer; the input guarantees at least one valid pair.', 'Returning the pair would answer "where", not "how far".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'The two nested loops compare all n² ordered pairs of positions; only the best gap is stored.' },
  },
  optimal: {
    name: 'One pass, remembering the latest occurrences',
    idea: 'Walk the list once, remembering where word1 and word2 were seen most recently. When word1 appears, the closest earlier word2 is the latest one, and the other way round. If the two words are the same, compare each occurrence with the previous one instead.',
    watch: ['i', 'w', 'last1', 'last2', 'best'],
    listing: `function solve({ wordsDict, word1, word2 }) {
  const same = word1 === word2;
  let last1 = -1;
  let last2 = -1;
  let best = wordsDict.length;
  for (let i = 0; i < wordsDict.length; i++) {
    const w = wordsDict[i];
    if (same && w === word1) {
      if (last1 !== -1) {
        best = Math.min(best, i - last1);
      }
      last1 = i;
    } else if (w === word1) {
      last1 = i;
      if (last2 !== -1) {
        best = Math.min(best, i - last2);
      }
    } else if (w === word2) {
      last2 = i;
      if (last1 !== -1) {
        best = Math.min(best, i - last1);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Notes whether the two words are the same word.', 'The same-word case needs its own rule: pair each occurrence with the previous one.', 'A boolean computed once, before the loop.', 'Comparing word1 and word2 on every step would give the same answer, just repeatedly.', 'Case analysis decided up front.'),
      N(3, 'Starts the latest position of word1 at -1, meaning "not seen".', 'No occurrence has been met before the walk begins.', '-1 cannot be a real index, so it works as a marker.', 'null would also work but needs a different check.', 'Remembering the last occurrence of something.'),
      N(4, 'Starts the latest position of word2 at -1, meaning "not seen".', 'Same reason as for word1: nothing has been seen yet.', 'Unused when the two words are the same.', 'One shared variable in the same-word case is why last2 can stay -1.', 'Remembering the last occurrence of something.'),
      N(5, 'Starts the best gap at the list length.', 'Every real gap is smaller, so the first one found replaces it.', 'A safe upper bound.', 'Infinity also works but prints less clearly.', 'Seeding a running minimum with a bound.'),
      N(6, 'Visits each position i from left to right.', 'Walking in order means the remembered positions are always the nearest earlier ones.', 'i runs from 0 to the last index.', 'A second pass from the right is not needed, because each pair is met when its later word is reached.', 'A single scan with remembered state.'),
      N(7, 'Reads the word at position i.', 'Each step compares it with word1 and word2.', 'A plain index lookup kept in w for the checks below.', 'Repeating wordsDict[i] in every check would work but read worse.', 'Naming the current item.'),
      N(8, 'Checks for the same-word case with a match here.', 'When word1 = word2, every occurrence pairs with the previous occurrence.', 'Both same and w === word1 must hold.', 'Without this branch, an occurrence would be paired with itself at gap 0.', 'Case analysis inside a scan.'),
      N(9, 'Checks whether an earlier occurrence exists.', 'The first occurrence has no earlier partner.', 'last1 is still -1 until the first one is recorded.', 'Skipping this check would measure a gap from index -1.', 'Guarding against an empty memory.'),
      N(10, 'Keeps the smaller of the best gap and the gap to the previous occurrence.', 'The previous occurrence is the closest one before i.', 'i - last1 is positive because last1 < i.', 'Math.abs is not needed: the earlier index is always smaller.', 'Updating a running minimum.'),
      N(12, 'Remembers this occurrence as the latest.', 'The next occurrence will be compared with this one.', 'last1 = i, after the comparison, so i is never paired with itself.', 'Updating before comparing would give a gap of 0.', 'Updating remembered state after using it.'),
      N(13, 'Takes the branch for word1 when the words differ.', 'A word1 here may close a pair with the latest word2 before it.', 'Reached only when same is false or the word is not word1.', 'Using separate if statements instead of else if would also work, since w cannot match both words.', 'Case analysis inside a scan.'),
      N(14, 'Remembers this word1 position.', 'A later word2 will pair with it.', 'last1 = i overwrites the older position.', 'Order with the check below does not matter here, because last1 and last2 are different variables.', 'Updating remembered state.'),
      N(15, 'Checks whether a word2 has been seen before.', 'Without an earlier word2 there is no pair to measure yet.', 'last2 is -1 until the first word2.', 'Skipping it would measure from index -1.', 'Guarding against an empty memory.'),
      N(16, 'Keeps the smaller of the best gap and the gap to the latest word2.', 'The latest word2 is the closest earlier one, so no older word2 can do better for this i.', 'i - last2 is positive.', 'Comparing with every earlier word2 is the O(n²) idea again.', 'Updating a running minimum.'),
      N(18, 'Takes the branch for word2 when the words differ.', 'A word2 here may close a pair with the latest word1 before it.', 'Reached only when w is not word1.', 'The mirror image of the word1 branch.', 'Case analysis inside a scan.'),
      N(19, 'Remembers this word2 position.', 'A later word1 will pair with it.', 'last2 = i overwrites the older position.', 'Order with the check below does not matter here.', 'Updating remembered state.'),
      N(20, 'Checks whether a word1 has been seen before.', 'Without an earlier word1 there is nothing to pair with.', 'last1 is -1 until the first word1.', 'Skipping it would measure from index -1.', 'Guarding against an empty memory.'),
      N(21, 'Keeps the smaller of the best gap and the gap to the latest word1.', 'The latest word1 is the closest earlier one.', 'i - last1 is positive.', 'Comparing with every earlier word1 is the slow way.', 'Updating a running minimum.'),
      N(25, 'Returns the smallest gap found.', 'Every pair was measured when its later word was reached.', 'best holds the answer; the input guarantees a valid pair.', 'Storing positions and merging two sorted lists is another O(n) way.', 'The end of a single-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n words, with constant work per word (string comparisons are bounded by 10 letters); only two positions and the best gap are kept.' },
  },
  teaching: {
    statement: 'You get a list of words and two query words, word1 and word2, both of which occur in the list. Return the smallest distance (difference of positions) between an occurrence of word1 and an occurrence of word2. The two query words may be the same word; then you need two different occurrences of it.',
    inputFormat: 'wordsDict: a list of lowercase words. word1, word2: words that appear in the list (word1 may equal word2, in which case it appears at least twice).',
    outputFormat: 'One number: the smallest index gap.',
    intuition: 'The closest partner of any occurrence is the nearest one before it or after it. Walking left to right and remembering only the latest position of each word, every pair is checked when its later word arrives. For the same-word case, the latest occurrence is the partner of the next one.',
    bruteForce: 'Compare every pair of different positions: O(n²) time, O(1) memory.',
    optimal: 'One pass, remembering the latest positions of word1 and word2 (or the previous occurrence when they are equal): O(n) time, O(1) memory.',
    edgeCases: ['word1 = word2 → pairs must be two different occurrences; adjacent duplicates give 1.', 'A list of one word can never be valid (it cannot hold two different occurrences), so lists start at two words here.', 'Words of a single letter behave like any other word.', 'With 100,000 words the all-pairs search is far too slow.'],
    mistakes: ['Pairing an occurrence with itself when word1 = word2, returning 0.', 'Updating the latest position before measuring the gap, which also gives 0.', 'Only measuring when word1 comes after word2 and missing the other order.'],
    hints: ['For one occurrence of word1, which occurrence of word2 before it can be closest?', 'What goes wrong with the usual two-variable method when word1 and word2 are the same word?', 'In the same-word case, which earlier occurrence is the best partner of the current one?'],
    interview: 'This is the third of a series: I is two different words, II has many queries (precompute position lists and merge), III allows the words to be equal. Say the case split out loud — same word vs different words — before coding, and test the adjacent-duplicate case.',
  },
  examples: [
    { name: 'Different words, both orders', raw: { wordsDict: 'sun moon star moon sun sky', word1: 'sun', word2: 'moon' }, why: 'word2 appears after and before word1; the closest pair is gap 1 either way.' },
    { name: 'Same word', raw: { wordsDict: 'a b a c b a', word1: 'a', word2: 'a' }, why: 'word1 = word2, so each "a" is compared with the previous "a"; the answer is 2, never 0.' },
    { name: 'Two words only', raw: { wordsDict: 'x y', word1: 'y', word2: 'x' }, why: 'The smallest valid list; word1 comes after word2, gap 1.' },
    { name: 'Far apart, then close', raw: { wordsDict: 'go to the shop to buy go', word1: 'to', word2: 'go' }, why: 'The first "to" is 1 from the first "go"; later pairs are further apart.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const vocab = Array.from({ length: randInt(rand, 2, 4) }, () => randWord(rand, randInt(rand, 1, 3), 'abc'));
    const words = Array.from({ length: n }, () => vocab[randInt(rand, 0, vocab.length - 1)] ?? 'a');
    const i = randInt(rand, 0, n - 1);
    let j = randInt(rand, 0, n - 2);
    if (j >= i) j++;
    if (rand() < 0.3) words[j] = words[i] ?? 'a';
    return { wordsDict: words.join(' '), word1: words[i] ?? 'a', word2: words[j] ?? 'a' };
  },
});
