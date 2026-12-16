import type { Parsed } from '../../../types.js';
import { lower, randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly wordsDict: string[];
  readonly word1: string;
  readonly word2: string;
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const header = solveNote(
  'returns the smallest gap between a position holding word1 and a position holding word2',
  'wordsDict, word1 and word2',
  'A plain function is enough: the list is only read and one distance comes back.',
  'Measuring how close two different terms appear in a text, as a search engine ranks matches.',
);

export const shortestWordDistance = problem<In, number>({
  id: 'shortest-word-distance',
  title: 'Shortest Word Distance',
  source: restCredit(355, 'Shortest Word Distance', [
    tufPage('shortest-word-distance', 'Shortest Word Distance'),
    doocs(243, 'Shortest Word Distance'),
    leetcode('shortest-word-distance', 243, 'Shortest Word Distance'),
  ]),
  family: 'array',
  catalogueIds: ['t0355'],
  fields: [
    { name: 'wordsDict', label: 'Words', hint: 'Lowercase words separated by spaces or commas. 2 to 10 words, each 1 to 10 letters.' },
    { name: 'word1', label: 'word1', hint: 'A word that appears in the list.' },
    { name: 'word2', label: 'word2', hint: 'A different word that also appears in the list.' },
  ],
  limits: '2–10 words of 1–10 lowercase letters; word1 and word2 differ and both appear in the list. (The original allows up to 30,000 words; ten keep every comparison visible.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['wordsDict'], 'wordsDict', { min: 2, max: 10, maxLen: 10 });
    if (!w.ok) return w;
    const a = lower(raw['word1'], 'word1', 10);
    if (!a.ok) return a;
    const b = lower(raw['word2'], 'word2', 10);
    if (!b.ok) return b;
    if (!w.input.includes(a.input)) return err('word1', `"${a.input}" is not in the word list.`);
    if (!w.input.includes(b.input)) return err('word2', `"${b.input}" is not in the word list.`);
    if (a.input === b.input) return err('word2', 'word2 must be a different word from word1.');
    return { ok: true, input: { wordsDict: w.input, word1: a.input, word2: b.input } };
  },
  oracle({ wordsDict, word1, word2 }) {
    const at = (x: string): number[] => wordsDict.flatMap((y, k) => (y === x ? [k] : []));
    const b = at(word2);
    return Math.min(...at(word1).map((p) => Math.min(...b.map((q) => Math.abs(p - q)))));
  },
  format: (o) => S(o),
  pic(v, input) {
    const words = input.wordsDict;
    const role = words.map((w) => (w === input.word1 ? 'word1' : w === input.word2 ? 'word2' : ''));
    const tones: Tone[] = words.map((w) => (w === input.word1 || w === input.word2 ? 'plain' : 'muted'));
    for (const key of ['p1', 'p2']) {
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
      depsLabel: 'latest position of each word',
    });
  },
  brute: {
    name: 'Pair every word1 with every word2',
    idea: 'For each position holding word1, scan the whole list for positions holding word2 and measure each gap, keeping the smallest. With many copies of both words, this compares up to n² pairs.',
    watch: ['i', 'j', 'best'],
    listing: `function solve({ wordsDict, word1, word2 }) {
  let best = wordsDict.length;
  for (let i = 0; i < wordsDict.length; i++) {
    if (wordsDict[i] === word1) {
      for (let j = 0; j < wordsDict.length; j++) {
        if (wordsDict[j] === word2) {
          best = Math.min(best, Math.abs(i - j));
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best gap at the list length.', 'Any real gap is smaller than the number of words, so the first one replaces it.', 'wordsDict.length is a safe upper bound on every gap.', 'Infinity would also work but prints less clearly.', 'Seeding a running minimum with a bound.'),
      N(3, 'Visits each position i, looking for word1.', 'Any copy of word1 could be in the closest pair.', 'i runs over every index from 0.', 'Collecting word1\'s positions first would skip other words faster.', 'The outer loop of an all-pairs search.'),
      N(4, 'Checks whether position i holds word1.', 'Only word1 positions start a pair.', 'A string equality test.', 'Testing both words here would mix up the roles of i and j.', 'Filtering the outer loop.'),
      N(5, 'Visits each position j, looking for word2.', 'word2 may come before or after word1, so the whole list is scanned.', 'j runs over every index from 0.', 'Starting j at i + 1 would miss a word2 that comes first.', 'The inner loop of an all-pairs search.'),
      N(6, 'Checks whether position j holds word2.', 'Only word2 positions complete a pair.', 'A string equality test; j can never equal i, since the words differ.', 'Without the test every word would count as a partner.', 'Filtering the inner loop.'),
      N(7, 'Keeps the smaller of the best gap and this pair\'s gap.', 'This is a valid word1–word2 pair.', 'Math.abs makes the gap positive whichever word comes first.', 'An if (gap < best) update does the same.', 'Updating a running minimum.'),
      N(12, 'Returns the smallest gap found.', 'Every word1 copy has been paired with every word2 copy.', 'Both words exist, so best holds a real gap.', 'Returning the two positions would answer "where" instead of "how far".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each word1 position scans all n words; with about n/2 copies of each word that is O(n²) comparisons, and only the best gap is kept.' },
  },
  optimal: {
    name: 'One pass with the latest position of each word',
    idea: 'Walk the list once, remembering where word1 and word2 were seen most recently. Each time one of them appears, its closest earlier partner is the latest copy of the other word, so one subtraction per step is enough.',
    watch: ['i', 'p1', 'p2', 'best'],
    listing: `function solve({ wordsDict, word1, word2 }) {
  let p1 = -1;
  let p2 = -1;
  let best = wordsDict.length;
  for (let i = 0; i < wordsDict.length; i++) {
    if (wordsDict[i] === word1) {
      p1 = i;
    } else if (wordsDict[i] === word2) {
      p2 = i;
    }
    if (p1 !== -1 && p2 !== -1) {
      best = Math.min(best, Math.abs(p1 - p2));
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the latest position of word1, p1, at -1 for "not seen".', 'Nothing has been read yet.', '-1 can never be a real index, so it works as a marker.', 'null would also work but needs a different check.', 'Remembering the last occurrence of something.'),
      N(3, 'Starts the latest position of word2, p2, at -1 for "not seen".', 'Nothing has been read yet.', 'Same marker as p1.', 'One array of two slots would work but reads worse.', 'Remembering the last occurrence of something.'),
      N(4, 'Starts the best gap at the list length.', 'Every real gap is smaller, so the first one replaces it.', 'A safe upper bound.', 'Infinity also works but prints less clearly.', 'Seeding a running minimum with a bound.'),
      N(5, 'Visits each position i from left to right.', 'Walking in order makes the remembered positions the nearest earlier ones.', 'i runs from 0 to the last index.', 'Lists of positions merged afterwards also work, with O(n) extra memory.', 'A single scan with remembered state.'),
      N(6, 'Checks whether position i holds word1.', 'A new word1 replaces the older copy, which can only be further away.', 'A string equality test.', 'Testing word2 first would work just as well.', 'Recognising the items that matter.'),
      N(7, 'Records i as the latest word1 position.', 'Any later word2 is closer to this copy than to older ones.', 'p1 = i overwrites the older position.', 'Keeping the first position instead would miss closer pairs.', 'Updating remembered state.'),
      N(8, 'Checks whether position i holds word2 instead.', 'A new word2 replaces its older copy.', 'Reached only when the word is not word1.', 'A separate if would be fine, since the two words differ.', 'Recognising the items that matter.'),
      N(9, 'Records i as the latest word2 position.', 'Any later word1 is closer to this copy than to older ones.', 'p2 = i overwrites the older position.', 'Keeping every position is the slower list-merge method.', 'Updating remembered state.'),
      N(11, 'Checks that both words have been seen at least once.', 'A gap needs a position for each word.', 'Neither marker may still be -1.', 'Skipping it would measure from index -1.', 'Guarding against an empty memory.'),
      N(12, 'Keeps the smaller of the best gap and the gap between the latest copies.', 'If position i just updated one word, the other\'s latest copy is its closest earlier partner.', 'Math.abs because either word may be the later one.', 'Measuring only when i matched would skip a few repeat checks but add a condition.', 'Updating a running minimum.'),
      N(15, 'Returns the smallest gap found.', 'Every pair was measured when its later word was reached.', 'Both words exist, so best holds a real gap.', 'Returning positions would answer "where", not "how far".', 'The end of a single-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n words with a constant number of comparisons each (words are at most 10 letters); only two positions and the best gap are kept.' },
  },
  teaching: {
    statement: 'You are given a list of words and two different words, word1 and word2, both of which appear in the list. Return the smallest distance between a position holding word1 and a position holding word2, where distance is the difference of the two positions.',
    inputFormat: 'wordsDict: a list of lowercase words. word1, word2: two different words that each appear in the list.',
    outputFormat: 'One number: the smallest distance.',
    intuition: 'For any copy of word1, the nearest word2 before it is the most recent one. So while walking left to right, remembering just the latest position of each word is enough to see every useful pair.',
    bruteForce: 'Pair every position of word1 with every position of word2: O(n²) time, O(1) memory.',
    optimal: 'One pass keeping the latest positions of both words, measuring the gap whenever both are known: O(n) time, O(1) memory.',
    edgeCases: ['The two words are next to each other → the answer is 1.', 'word2 appears before word1 → the gap must be taken as a positive number.', 'One-letter words are compared like any other word.', 'Many copies of both words → the brute force slows down badly.'],
    mistakes: ['Only measuring gaps where word1 comes before word2.', 'Keeping the first position of a word instead of the latest.', 'Measuring before both words have been seen, using the -1 marker as a position.'],
    hints: ['When you meet word1, which copy of word2 seen so far is the closest?', 'How much do you need to remember about the words you have already passed?'],
    interview: 'Clarify that the words differ and both exist. Give the pair search, then the one-pass method. Mention the follow-ups: many queries (store sorted position lists and merge two of them), and word1 equal to word2.',
  },
  examples: [
    { name: 'Closest pair in reverse order', raw: { wordsDict: 'red blue green blue red pink', word1: 'red', word2: 'green' }, why: 'Both copies of "red" are 2 away from "green", one before it and one after: answer 2.' },
    { name: 'Neighbours', raw: { wordsDict: 'a b', word1: 'b', word2: 'a' }, why: 'The smallest list: word2 comes first, and the gap is 1.' },
    { name: 'Later copy is closer', raw: { wordsDict: 'cat dog fish dog bird cat', word1: 'cat', word2: 'bird' }, why: 'The first "cat" is 4 away from "bird", the last "cat" only 1: the latest copy matters.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const vocab = Array.from({ length: randInt(rand, 2, 4) }, (_, k) => randWord(rand, randInt(rand, 1, 3), 'abc') + 'xyzw'.charAt(k));
    const words = Array.from({ length: n }, () => vocab[randInt(rand, 0, vocab.length - 1)] ?? 'a');
    const i = randInt(rand, 0, n - 1);
    let j = randInt(rand, 0, n - 2);
    if (j >= i) j++;
    const w1 = vocab[0] ?? 'ax';
    const w2 = vocab[1] ?? 'by';
    words[i] = w1;
    words[j] = w2;
    return { wordsDict: words.join(' '), word1: w1, word2: w2 };
  },
});
