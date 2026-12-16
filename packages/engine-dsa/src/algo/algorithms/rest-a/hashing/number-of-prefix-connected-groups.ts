import { randWord, textViz, wordList, type TextRow } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly words: string[];
  readonly k: number;
}

const header = solveNote(
  'returns how many groups of two or more words share the same first k letters, ignoring words shorter than k',
  'words and k',
  'A plain function is enough: the work is grouping short strings by a key.',
  'Bucketing items by a derived key, such as a prefix, a sorted form or a code.',
);

export const numberOfPrefixConnectedGroups = problem<In, number>({
  id: 'number-of-prefix-connected-groups',
  title: 'Number of Prefix Connected Groups',
  source: restCredit(1326, 'Number of Prefix Connected Groups', [
    page('TakeUForward practice page: "Number of Prefix Connected Groups"', 'https://takeuforward.org/practice/dsa/number-of-prefix-connected-groups'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1326'],
  fields: [
    { name: 'words', label: 'Words', hint: '1 to 8 lowercase words of up to 8 letters, separated by spaces or commas.' },
    { name: 'k', label: 'Prefix length k', hint: 'A whole number from 1 to 8.' },
  ],
  limits: '1–8 words of 1–8 lowercase letters, 1 ≤ k ≤ 8. (The original allows 5,000 words of up to 100 letters and k up to 100; eight keeps every step readable.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: 8, maxLen: 8 });
    if (!w.ok) return w;
    const k = intValue(raw['k'], 'k', 1, 8);
    if (!k.ok) return k;
    return { ok: true, input: { words: w.input, k: k.input } };
  },
  oracle({ words, k }) {
    const keys = words.filter((w) => w.length >= k).map((w) => w.substring(0, k)).sort();
    let groups = 0;
    let run = 1;
    for (let q = 1; q <= keys.length; q++) {
      if (q < keys.length && keys[q] === keys[q - 1]) run += 1;
      else {
        if (run >= 2) groups += 1;
        run = 1;
      }
    }
    return groups;
  },
  format: (o) => S(o),
  pic(v, input) {
    const cur = typeof v['i'] === 'number' ? v['i'] : typeof v['w'] === 'string' ? input.words.indexOf(v['w']) : -1;
    const other = typeof v['j'] === 'number' ? v['j'] : -1;
    const pre = typeof v['pre'] === 'string' ? v['pre'] : null;
    const rows: TextRow[] = input.words.map((w, idx) => {
      const span = Array.from({ length: Math.min(input.k, w.length) }, (_, c): number => c);
      if (idx === cur || idx === other) return { label: `${S(idx)}`, text: w, hot: span };
      if (w.length < input.k) return { label: `${S(idx)}`, text: w, off: span };
      if (pre !== null && w.startsWith(pre)) return { label: `${S(idx)}`, text: w, done: span };
      return { label: `${S(idx)}`, text: w };
    });
    return textViz(rows, `words; first ${S(input.k)} letters marked`);
  },
  brute: {
    name: 'Compare every word with every other word',
    idea: 'For each long-enough word, compare its prefix with every other long-enough word. Count a group once, at its first member: a word starts a group when no earlier word has its prefix and at least one later word does.',
    watch: ['n', 'groups', 'i', 'pre', 'seenBefore', 'later', 'j'],
    listing: `function solve({ words, k }) {
  const n = words.length;
  let groups = 0;
  for (let i = 0; i < n; i++) {
    if (words[i].length < k) {
      continue;
    }
    const pre = words[i].slice(0, k);
    let seenBefore = false;
    let later = 0;
    for (let j = 0; j < n; j++) {
      if (j === i || words[j].length < k || words[j].slice(0, k) !== pre) {
        continue;
      }
      if (j < i) {
        seenBefore = true;
      } else {
        later++;
      }
    }
    if (!seenBefore && later > 0) {
      groups++;
    }
  }
  return groups;
}`,
    notes: [
      header,
      N(2, 'Stores the number of words as n.', 'Both loops run over all words.', 'Reads words.length once.', 'Reading words.length in each loop test works too.', 'Naming a size used by nested loops.'),
      N(3, 'Starts the group count at 0.', 'Each group will be counted exactly once, at its first word.', 'A plain counter that only grows.', 'Collecting the group prefixes in a list and counting at the end also works.', 'Counting with a neutral start.'),
      N(4, 'Takes each word i in turn as a possible first member of a group.', 'Every group has a first word in input order.', 'i runs from 0 to n - 1.', 'Sorting the words first would put each group side by side.', 'The outer loop of an all-pairs comparison.'),
      N(5, 'Checks whether word i is shorter than k.', 'A word without k letters has no k-letter prefix and joins no group.', 'Compares the word\'s length with k.', 'Filtering the short words out beforehand works too.', 'Skipping items the rule excludes.'),
      N(6, 'Skips word i because it is too short.', 'There is no prefix to compare.', 'continue moves to the next i.', 'Wrapping the rest of the body in an if works with deeper nesting.', 'Skipping an excluded item early.'),
      N(8, 'Takes the first k letters of word i as pre.', 'Two words are connected exactly when these letters are equal.', 'slice(0, k) copies the first k characters.', 'Comparing letter by letter avoids the copy but is longer.', 'Deriving the comparison key of an item.'),
      N(9, 'Starts with "no earlier word has this prefix".', 'If one does, the group was already counted at that earlier word.', 'A boolean flag set inside the inner loop.', 'Breaking out at the first earlier match is a small speed-up.', 'Counting each group only at its first member.'),
      N(10, 'Starts the number of later words with the same prefix at 0.', 'A group needs at least two words, so i needs at least one partner.', 'A counter raised inside the inner loop.', 'A boolean would do, since only "at least one" matters.', 'Counting partners of an item.'),
      N(11, 'Compares word i with every word j.', 'Partners can sit anywhere in the list.', 'j runs from 0 to n - 1.', 'A hash map of prefixes answers all of these comparisons at once.', 'The inner loop of an all-pairs comparison.'),
      N(12, 'Checks whether word j is not a partner of word i.', 'j is not a partner if it is i itself, too short, or has a different prefix.', 'Three tests joined with ||; the length test runs before slicing.', 'Three separate if statements say the same thing more slowly.', 'Filtering pairs before counting them.'),
      N(13, 'Skips word j because it is not a partner.', 'It neither starts nor extends i\'s group.', 'continue moves to the next j.', 'An else block around the rest works too.', 'Skipping a pair that does not match.'),
      N(15, 'Checks whether partner j comes before i.', 'An earlier partner means i is not the first member of its group.', 'Compares the two indices.', 'Scanning only j < i first and stopping early is equivalent.', 'Telling earlier and later matches apart.'),
      N(16, 'Records that an earlier word shares the prefix.', 'The group will not be counted again at word i.', 'Sets the flag to true.', 'Returning to the outer loop at once would also work.', 'Marking that something was found.'),
      N(18, 'Counts one more later word with the same prefix.', 'Any later partner makes i\'s group at least two words.', 'later grows by one.', 'Setting a boolean would do as well.', 'Counting matches.'),
      N(21, 'Checks whether i is the first word of a group of two or more.', 'Only then is a new group counted.', 'No earlier partner and at least one later partner.', 'Counting partners and dividing at the end is harder to get right.', 'Counting each group once.'),
      N(22, 'Counts one more group.', 'Word i starts a new group with its later partners.', 'groups grows by one.', 'Pushing pre into a list would also record which prefixes form groups.', 'Incrementing a result counter.'),
      N(25, 'Returns the number of groups.', 'Every group was counted at its first word.', 'groups is 0 when no prefix is shared.', 'Returning the prefixes themselves would answer a different question.', 'The end of an all-pairs count.'),
    ],
    complexity: { time: 'O(n²·k)', space: 'O(k)', reason: 'Every pair of words is compared through k-letter prefixes; only one prefix copy and a few counters are kept at a time.' },
  },
  optimal: {
    name: 'Count prefixes in a hash map',
    idea: 'Words are connected exactly when their k-letter prefixes are equal, so every group is one prefix shared by at least two words. Count how many words carry each prefix in a map, then count the prefixes whose count is 2 or more.',
    watch: ['count', 'w', 'pre', 'c', 'groups'],
    listing: `function solve({ words, k }) {
  const count = new Map();
  for (const w of words) {
    if (w.length < k) {
      continue;
    }
    const pre = w.slice(0, k);
    count.set(pre, (count.get(pre) ?? 0) + 1);
  }
  let groups = 0;
  for (const [pre, c] of count) {
    if (c >= 2) {
      groups++;
    }
  }
  return groups;
}`,
    notes: [
      header,
      N(2, 'Makes an empty map from prefix to the number of words carrying it.', 'Each group is one key with a count of at least 2.', 'A Map with string keys and number values.', 'A plain object works too; a Map keeps insertion order and any key safely.', 'Bucketing items by a derived key.'),
      N(3, 'Walks over every word w.', 'Each word adds one to its prefix\'s count.', 'A for...of loop over the list.', 'An index loop works too when positions matter; here they do not.', 'One pass that fills a frequency map.'),
      N(4, 'Checks whether w is shorter than k.', 'A word without k letters belongs to no group.', 'Compares the word\'s length with k.', 'Filtering short words out beforehand works too.', 'Skipping items the rule excludes.'),
      N(5, 'Skips w because it is too short.', 'Its prefix would be the whole word and could wrongly join a group.', 'continue moves to the next word.', 'An else block around the counting works too.', 'Skipping an excluded item early.'),
      N(7, 'Takes the first k letters of w as its key.', 'Equal keys mean connected words.', 'slice(0, k) copies the first k characters.', 'A trie keyed letter by letter avoids the copies for long prefixes.', 'Deriving the grouping key of an item.'),
      N(8, 'Adds one to the count of this prefix.', 'Duplicates count as separate words, so each one adds.', 'get with ?? 0 for a new key, then set the sum.', 'Storing a list of indices per key would also show the members.', 'Incrementing a frequency in a map.'),
      N(10, 'Starts the group count at 0.', 'Prefixes with two or more words will be counted.', 'A plain counter that only grows.', 'Filtering the map entries and taking the length works too.', 'Counting with a neutral start.'),
      N(11, 'Walks over every prefix and its count.', 'Each prefix with enough words is one group.', 'Destructures each [key, value] entry of the map.', 'Iterating count.values() is enough since the key is not needed.', 'Reading back a frequency map.'),
      N(12, 'Checks whether at least two words share this prefix.', 'A lone word does not form a group.', 'Compares the count with 2.', 'Testing c > 1 is the same.', 'Applying a minimum-size rule to buckets.'),
      N(13, 'Counts one more group.', 'This prefix is shared by two or more words.', 'groups grows by one.', 'Collecting the prefixes would also say which groups exist.', 'Incrementing a result counter.'),
      N(16, 'Returns the number of groups.', 'Each qualifying prefix was counted once.', 'groups is 0 when no prefix is shared.', 'Returning the map would answer a different question.', 'The end of a hash-map grouping.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n·k)', reason: 'Each word costs one k-letter slice and one map update; the map holds at most n prefixes of k letters each.' },
  },
  teaching: {
    statement: 'You are given a list of lowercase words and a number k. Two different words in the list are connected if their first k letters are the same. Words shorter than k are ignored, and repeated words count as separate words. A group is a set of words that are all connected to each other. Return how many groups contain at least two words.',
    inputFormat: 'words: lowercase words separated by spaces or commas; k: a whole number.',
    outputFormat: 'One number: the count of groups with two or more words.',
    intuition: 'Being connected is just "same k-letter prefix", which is an equivalence: groups are exactly the sets of words sharing a prefix. So the answer is the number of distinct prefixes that appear at least twice.',
    bruteForce: 'Compare every word with every other word, counting a group once at its first member: O(n²·k).',
    optimal: 'Count words per k-letter prefix in a hash map and count the prefixes with at least two words: O(n·k).',
    edgeCases: ['A single word: no group can form, so 0.', 'Every word shorter than k: all ignored, so 0.', 'The same word repeated: the copies form one group.', 'k = 1: words group by their first letter.', 'Words of length exactly k: the whole word is the prefix.'],
    mistakes: ['Letting a word shorter than k join a group through its whole text.', 'Counting pairs of connected words instead of groups.', 'Removing duplicate words before counting.', 'Counting prefixes that appear only once.'],
    hints: ['When are two words connected, in terms of a single key?', 'What does a group look like if you bucket words by that key?', 'Which buckets count?'],
    interview: 'Say that "same prefix" is an equivalence relation, so no graph or union-find is needed: a hash map of prefix counts suffices. Mention a trie as the alternative when k is large and many words share long prefixes.',
  },
  examples: [
    { name: 'Two groups and two loners', raw: { words: 'stone stove stack tree trek tram', k: '3' }, why: '"sto" and "tre" are each shared by two words; "sta" and "tra" by one, so the answer is 2.' },
    { name: 'Short word ignored', raw: { words: 'go gone good gold', k: '3' }, why: '"go" is shorter than 3 and is ignored; "gon", "goo" and "gol" are all different, so 0.' },
    { name: 'Repeated word', raw: { words: 'map map map', k: '2' }, why: 'The three copies all start with "ma" and form one group.' },
    { name: 'Grouped by first letter', raw: { words: 'ab ac ad', k: '1' }, why: 'With k = 1 all three share "a": one group.' },
    { name: 'One word', raw: { words: 'a', k: '1' }, why: 'The smallest case: one word cannot form a group, so 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 8);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const words = Array.from({ length: n }, (): string => randWord(rand, randInt(rand, 1, 5), letters));
    return { words: words.join(' '), k: S(randInt(rand, 1, 4)) };
  },
});
