import type { Parsed } from '../../../types.js';
import { textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly words: string[];
  readonly order: string;
}

const MAXW = 6;
const MAXL = 6;
const ABC = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns true when the words are sorted under the alien alphabet order, otherwise false',
  'words and order',
  'A plain function is enough: the words are only read and one yes/no comes back.',
  'Checking that data is sorted under a custom collation: locale rules, custom ranks, versioned keys.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const verifyingAnAlienDictionary = problem<In, boolean>({
  id: 'verifying-an-alien-dictionary',
  title: 'Verifying an Alien Dictionary',
  source: xCredit('x017', 'Verifying an Alien Dictionary', [
    page('TakeUForward article: "Verifying an Alien Dictionary"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/verifying-an-alien-dictionary'),
    doocs(953, 'Verifying an Alien Dictionary'),
    leetcode('verifying-an-alien-dictionary', 953, 'Verifying an Alien Dictionary'),
  ]),
  family: 'string',
  catalogueIds: ['x017'],
  fields: [
    { name: 'words', label: 'Words', hint: `1 to ${S(MAXW)} words of lowercase letters, 1 to ${S(MAXL)} letters each, separated by spaces or commas.` },
    { name: 'order', label: 'Alien alphabet', hint: 'All 26 lowercase letters, each exactly once, from the first letter of the alien alphabet to the last.' },
  ],
  limits: `1–${S(MAXW)} words of 1–${S(MAXL)} lowercase letters; the order is a rearrangement of all 26 letters. (The original allows 100 words of up to 20 letters; six short words keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: MAXW, maxLen: MAXL });
    if (!w.ok) return w;
    const order = (raw['order'] ?? '').trim();
    if (order === '') return err('order', 'Enter the alien alphabet: all 26 lowercase letters, each once.');
    if (!/^[a-z]+$/.test(order)) return err('order', 'The alien alphabet may contain lowercase letters a–z only, with no spaces.');
    if (order.length !== 26) return err('order', `The alien alphabet has ${S(order.length)} letters; it needs exactly 26.`);
    const missing = [...ABC].find((c) => !order.includes(c));
    if (missing !== undefined) return err('order', `The letter "${missing}" is missing (another letter must appear twice).`);
    return { ok: true, input: { words: w.input, order } };
  },
  oracle({ words, order }) {
    const translate = (s: string): string => [...s].map((c) => ABC[order.indexOf(c)] ?? '').join('');
    for (let x = 0; x < words.length; x++) {
      for (let y = x + 1; y < words.length; y++) {
        if (translate(words[x] ?? '') > translate(words[y] ?? '')) return false;
      }
    }
    return true;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic(v, input) {
    const w = at(v['w']);
    const j = at(v['j']);
    const rows = input.words.map((word, k) => ({
      label: `words[${S(k)}]`,
      text: word,
      hot: w !== null && j !== null && (k === w || k === w + 1) ? [j] : [],
      done: w !== null && k < w ? [...word].map((_, c) => c) : [],
    }));
    return textViz([...rows, { label: 'order', text: input.order }], 'compared letters (highlighted)');
  },
  brute: {
    name: 'Translate to normal letters, sort, compare',
    idea: 'Rewrite every word in ordinary letters: the alien alphabet\'s first letter becomes a, its second b, and so on. Then sort a copy of the rewritten words normally; the list was sorted exactly when the sorted copy matches it. The sort costs O(N log N) comparisons of words.',
    watch: ['rank', 'i', 'w', 'keys', 'sorted'],
    pic(v, input) {
      const keys = Array.isArray(v['keys']) ? (v['keys'] as unknown[]).map((x) => S(x)) : [];
      const sorted = Array.isArray(v['sorted']) ? (v['sorted'] as unknown[]).map((x) => S(x)) : [];
      const i = at(v['i']);
      const rows = input.words.map((word, k) => ({ label: `words[${S(k)}]`, text: word }));
      const keyRows = keys.map((t, k) => ({ label: `keys[${S(k)}]`, text: t, hot: sorted.length > 0 && i === k ? [...t].map((_, c) => c) : [] }));
      const sortedRows = sorted.map((t, k) => ({ label: `sorted[${S(k)}]`, text: t, hot: i === k ? [...t].map((_, c) => c) : [] }));
      return textViz([...rows, ...keyRows, ...sortedRows], 'words, their translations, and the sorted copy');
    },
    listing: `function solve({ words, order }) {
  const rank = {};
  for (let i = 0; i < 26; i++) {
    rank[order[i]] = i;
  }
  const keys = [];
  for (const w of words) {
    keys.push(w.split('').map((c) => String.fromCharCode(97 + rank[c])).join(''));
  }
  const sorted = [...keys].sort();
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] !== sorted[i]) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Starts an empty table rank from letter to position.', 'Translating a letter needs its place in the alien alphabet.', 'A plain object used as a lookup table.', 'order.indexOf(c) works without a table but costs 26 steps per letter.', 'Building a lookup before a scan.'),
      N(3, 'Visits the 26 positions of the alien alphabet.', 'Every letter needs its rank recorded.', 'i runs from 0 to 25.', 'for...of over order would need a separate counter.', 'Inverting a permutation.'),
      N(4, 'Records that letter order[i] is the i-th alien letter.', 'Later lookups need letter → position, the reverse of order.', 'One table write per letter.', 'A 26-slot array indexed by char code is the faster form.', 'Inverting a permutation.'),
      N(6, 'Starts an empty list keys for the translated words.', 'Each word gets a version in ordinary letters.', 'An array, one entry per word, same order.', 'Translating inside a sort comparator would repeat the work.', 'Precomputing sort keys.'),
      N(7, 'Visits each word w in the given order.', 'Every word must be translated.', 'for...of over the words.', 'words.map would build keys in one line with a callback.', 'Transforming every item of a list.'),
      N(8, 'Appends w translated into ordinary letters.', 'Ordinary comparison of translated words equals alien comparison of the originals.', 'Each letter c becomes the letter at its rank: rank 0 → a, rank 1 → b.', 'Translating into arrays of ranks needs a custom comparison instead.', 'Mapping data to a key whose natural order is the wanted order.'),
      N(10, 'Sorts a copy of the keys in ordinary order.', 'If the words were sorted, sorting changes nothing.', 'The default string sort compares letter by letter, and a prefix comes first.', 'Sorting keys itself would destroy the order being tested.', 'Checking order by sorting a copy.'),
      N(11, 'Walks both lists position by position.', 'Any difference means the original order was not sorted.', 'i runs over every index.', 'JSON.stringify of both lists compares them in one line.', 'Comparing two lists element by element.'),
      N(12, 'Checks whether position i differs between the two lists.', 'A difference means some word is out of place.', 'Plain string inequality.', 'Equal words compare equal, so repeated words are fine.', 'Detecting a mismatch.'),
      N(13, 'Answers false: the words are not in alien order.', 'Sorting moved at least one word.', 'An early return ends the function.', 'Finishing the loop first gives the same answer later.', 'Stopping at the first counterexample.'),
      N(16, 'Answers true: sorting changed nothing.', 'Every position matched, so the words were already sorted.', 'Reached only when no mismatch was found.', 'Counting mismatches would answer a different question.', 'The success exit of a verification.'),
    ],
    complexity: { time: 'O(N log N · M)', space: 'O(N · M)', reason: 'Translating costs O(N·M); sorting makes O(N log N) word comparisons of up to M letters each. The keys and their sorted copy take O(N·M) memory.' },
  },
  optimal: {
    name: 'Check each neighbouring pair at its first difference',
    idea: 'A list is sorted when every word is at most the next one. For each neighbouring pair, skip the shared prefix; at the first differing letter compare alien ranks. If no letter differs, the shorter word must come first. O(N·M) time, a 26-entry rank table.',
    watch: ['rank', 'i', 'w', 'a', 'b', 'j'],
    listing: `function solve({ words, order }) {
  const rank = new Array(26).fill(0);
  for (let i = 0; i < 26; i++) {
    rank[order.charCodeAt(i) - 97] = i;
  }
  for (let w = 0; w + 1 < words.length; w++) {
    const a = words[w];
    const b = words[w + 1];
    let j = 0;
    while (j < a.length && j < b.length && a[j] === b[j]) {
      j++;
    }
    if (j === a.length) {
      continue;
    }
    if (j === b.length) {
      return false;
    }
    if (rank[a.charCodeAt(j) - 97] > rank[b.charCodeAt(j) - 97]) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes a 26-slot table rank, one slot per letter.', 'Comparing two letters needs their alien positions in O(1).', 'Slot c - 97 will hold the position of letter c.', 'An object or Map works too; an array is the lightest.', 'A fixed-size lookup for a small alphabet.'),
      N(3, 'Visits the 26 positions of the alien alphabet.', 'Every letter\'s position must be recorded.', 'i runs from 0 to 25.', 'order.indexOf per comparison would skip this but cost 26 steps each time.', 'Inverting a permutation.'),
      N(4, 'Records that the letter at order[i] has rank i.', 'Later we need letter → position, the reverse of order.', 'charCodeAt(i) - 97 turns a..z into 0..25.', 'A Map from letter to rank reads more naturally but is slower.', 'Inverting a permutation.'),
      N(6, 'Visits each neighbouring pair (words[w], words[w + 1]).', 'Sorted means every word is at most the next; checking neighbours is enough.', 'w stops one before the end so w + 1 exists.', 'Checking every pair is also correct but O(N²) comparisons.', 'Verifying order by adjacent pairs.'),
      N(7, 'Names the first word of the pair a.', 'Short names keep the comparison lines readable.', 'A read of words[w].', 'Indexing words[w] everywhere works but reads worse.', 'Naming the two items being compared.'),
      N(8, 'Names the second word of the pair b.', 'b must not come before a in the alien order.', 'A read of words[w + 1].', 'Same as the line before.', 'Naming the two items being compared.'),
      N(9, 'Starts j at the first letter.', 'j will find the first position where a and b differ.', 'A fresh index per pair.', 'A for loop with break does the same.', 'Scanning a common prefix.'),
      N(10, 'Moves on while both words have a letter at j and the letters match.', 'Shared letters say nothing about the order; only the first difference decides.', 'Stops at the end of either word or at a mismatch.', 'Comparing every letter would let a later letter wrongly decide.', 'Finding the first difference of two sequences.'),
      N(11, 'Steps j to the next letter.', 'Letter j was shared by both words.', 'j grows by one, toward the first mismatch.', 'Nothing simpler moves the scan.', 'Advancing a common-prefix scan.'),
      N(13, 'Checks whether a ran out: a is a prefix of b (or equal to it).', 'A prefix comes before the longer word, so this pair is fine.', 'j reached a\'s length without a mismatch.', 'Testing b first would wrongly reject equal words.', 'The prefix rule of dictionary order.'),
      N(14, 'Skips to the next pair; this one is in order.', 'Nothing else needs checking for this pair.', 'continue jumps to the next w.', 'An else block around the rest works the same.', 'Accepting a pair early.'),
      N(16, 'Checks whether b ran out first: b is a proper prefix of a.', 'Then the longer word a comes before its own prefix b: out of order.', 'j reached b\'s length but not a\'s.', 'Comparing letters here would read past the end of b.', 'The prefix rule of dictionary order.'),
      N(17, 'Answers false: a longer word is before its prefix.', 'A prefix must come first in any dictionary order.', 'An early return ends the check.', 'Nothing can rescue the list once one pair is wrong.', 'Stopping at the first counterexample.'),
      N(19, 'Compares the alien ranks of the first differing letters.', 'The first differing letter alone decides which word comes first.', 'Looks both letters up in the rank table.', 'Comparing a[j] > b[j] directly would use the normal alphabet.', 'Comparing by a custom key.'),
      N(20, 'Answers false: a\'s letter comes later in the alien alphabet.', 'Then a belongs after b, so the list is not sorted.', 'An early return ends the check.', 'Finishing the loop first gives the same answer later.', 'Stopping at the first counterexample.'),
      N(23, 'Answers true: every neighbouring pair is in order.', 'Order between neighbours carries through the whole list.', 'Reached only when no pair failed.', 'A flag variable would do the same with more lines.', 'The success exit of a verification.'),
    ],
    complexity: { time: 'O(N · M)', space: 'O(1)', reason: 'Each neighbouring pair is scanned once up to its first difference (at most M letters), N - 1 pairs in all. The rank table has a fixed 26 slots.' },
  },
  teaching: {
    statement: 'An alien language uses the 26 lowercase English letters, but in a different order, given as a 26-letter string. Given a list of words, decide whether they are sorted the way an alien dictionary would sort them: compare words letter by letter using the alien order, and when one word is a prefix of the other, the shorter one comes first.',
    inputFormat: 'words: a list of lowercase words. order: the 26 letters in alien-alphabet order.',
    outputFormat: 'true if the words are in alien dictionary order, otherwise false.',
    intuition: 'Only neighbours need checking: if each word is at most the next, the whole list is sorted. Two words are compared at their first differing letter by alien rank; if there is no difference, the shorter word must be first.',
    bruteForce: 'Translate every word into normal letters by rank, sort a copy, and check it matches: O(N log N · M) time, O(N · M) memory.',
    optimal: 'Build a 26-entry rank table, then for each neighbouring pair find the first differing letter and compare ranks (or apply the prefix rule): O(N · M) time, O(1) extra memory.',
    edgeCases: ['A single word is always sorted.', 'One-letter words compare by rank alone.', 'A word followed by its own prefix ("apple", "app") is not sorted.', 'Equal neighbouring words are fine.', 'With the normal alphabet as order this is plain dictionary order.'],
    mistakes: ['Comparing every letter instead of stopping at the first difference.', 'Forgetting the prefix rule, so "abc" before "ab" is accepted.', 'Comparing letters with the normal alphabet (a[j] < b[j]) instead of by alien rank.'],
    hints: ['Is it enough to check each word against the next one?', 'Where do two words first differ, and what decides their order there?', 'What if one word runs out of letters before any difference?'],
    interview: 'Clarify the prefix rule and that equal words are allowed. Mention the translate-and-sort check, then the adjacent-pair check with a rank array. Related: "Alien Dictionary" asks the reverse — build the order from sorted words with a topological sort.',
  },
  examples: [
    { name: 'Sorted under a reversed alphabet', raw: { words: 'tea, sun, sea, pie, pea', order: 'zyxwvutsrqponmlkjihgfedcba' }, why: 'Backwards alphabet: t before s before p; sun and sea differ at the 2nd letter, where u comes before e.' },
    { name: 'First difference decides', raw: { words: 'dog, dot, cat', order: 'abcdefghijklmnopqrstuvwxyz' }, why: 'dog ≤ dot by g < t, but dot and cat differ at d vs c, and d comes later: false.' },
    { name: 'Prefix after the longer word', raw: { words: 'bake, bake, bak', order: 'qwertyuiopasdfghjklzxcvbnm' }, why: 'Equal words pass; then bak, a prefix of bake, comes after it: false.' },
    { name: 'Prefix first, keyboard order', raw: { words: 'w, we, rat', order: 'qwertyuiopasdfghjklzxcvbnm' }, why: 'w is a prefix of we (fine), and w comes before r in this keyboard-row order: true.' },
    { name: 'Single word', raw: { words: 'x', order: 'mnbvcxzlkjhgfdsapoiuytrewq' }, why: 'The smallest input: one one-letter word is always sorted.' },
  ],
  generate(rand) {
    const letters = [...ABC];
    for (let i = letters.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = letters[i] ?? 'a';
      letters[i] = letters[j] ?? 'a';
      letters[j] = t;
    }
    const order = letters.join('');
    const pool = order.slice(0, randInt(rand, 2, 4));
    const n = randInt(rand, 1, MAXW);
    const words = Array.from({ length: n }, (): string => {
      const len = randInt(rand, 1, rand() < 0.5 ? 3 : MAXL);
      let s = '';
      for (let c = 0; c < len; c++) s += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
      return s;
    });
    if (rand() < 0.5) {
      const key = (s: string): string => [...s].map((ch) => ABC[order.indexOf(ch)] ?? '').join('');
      words.sort((x, y) => (key(x) < key(y) ? -1 : key(x) > key(y) ? 1 : 0));
    }
    return { words: words.join(' '), order };
  },
});
