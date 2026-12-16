import type { Parsed } from '../../../types.js';
import { hashViz, randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, gfg, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly strings: string[];
}

const MAX_WORDS = 8;
const MAX_LEN = 6;

const header = solveNote(
  'returns the words grouped so that each group holds the words that are letter-shifts of one another',
  'strings, a list of lowercase words',
  'A plain function fits: a list of words goes in and a list of groups comes out.',
  'Grouping things that share a shape rather than exact values: Caesar-cipher variants, melodies played in another key.',
);

/** Letter positions 0–25 of a word, for the hash picture. */
const letters = (s: string): number[] => [...s].map((ch) => ch.charCodeAt(0) - 97);

/** Groups with each group sorted and the groups ordered by their first word, so any grouping order prints the same. */
function canonical(groups: ReadonlyArray<ReadonlyArray<string>>): string[][] {
  return groups.map((g) => [...g].sort()).sort((a, b) => (a.join(' ') < b.join(' ') ? -1 : a.join(' ') > b.join(' ') ? 1 : 0));
}

export const groupShiftedStrings = problem<In, string[][]>({
  id: 'group-shifted-strings',
  title: 'Group Shifted Strings',
  source: restCredit(370, 'Group Shifted Strings', [
    tufPage('group-shifted-strings', 'Group Shifted Strings'),
    doocs(249, 'Group Shifted Strings'),
    gfg('group-shifted-string', 'Group Shifted String', 'related'),
    leetcode('group-shifted-strings', 249, 'Group Shifted Strings'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0370'],
  fields: [
    { name: 'strings', label: 'Words', hint: `Lowercase words a–z separated by spaces or commas. 1 to ${S(MAX_WORDS)} words of 1 to ${S(MAX_LEN)} letters.` },
  ],
  limits: `1–${S(MAX_WORDS)} words, each 1–${S(MAX_LEN)} lowercase letters. (The original allows 200 words of up to 50 letters; fewer keep the groups readable.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['strings'], 'strings', { min: 1, max: MAX_WORDS, maxLen: MAX_LEN });
    if (!w.ok) return w;
    return { ok: true, input: { strings: w.input } };
  },
  oracle({ strings }) {
    const byForm = new Map<string, string[]>();
    for (const s of strings) {
      const back = s.charCodeAt(0) - 97;
      const form = [...s].map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 97 - back + 26) % 26) + 97)).join('');
      byForm.set(form, [...(byForm.get(form) ?? []), s]);
    }
    return [...byForm.values()];
  },
  format: (o) => JSON.stringify(canonical(o)),
  pic(v) {
    const s = typeof v['s'] === 'string' ? v['s'] : '';
    const c = typeof v['c'] === 'number' && v['c'] < s.length ? v['c'] : null;
    const groups = v['groups'] instanceof Map ? (v['groups'] as Map<string, string[]>) : new Map<string, string[]>();
    const table = [...groups].map(([key, words]) => [key === '' ? '(one letter)' : key, words.join(' ')] as const);
    const key = typeof v['key'] === 'string' ? v['key'] : null;
    return hashViz(letters(s), table, c, key === null ? null : key === '' ? '(one letter)' : key, key === null ? null : groups.has(key));
  },
  brute: {
    name: 'Compare every pair of words',
    idea: 'Take the first word not yet in a group and start a group with it. Compare it with every later unused word of the same length: work out the shift from the first letters, then check that every letter moves by that same shift (wrapping z to a). Matching words join the group. Up to n²/2 comparisons of L letters each.',
    watch: ['i', 'j', 'shift', 'c', 'match', 'used', 'group', 'groups'],
    listing: `function solve({ strings }) {
  const used = strings.map(() => false);
  const groups = [];
  for (let i = 0; i < strings.length; i++) {
    if (used[i]) {
      continue;
    }
    const group = [strings[i]];
    used[i] = true;
    for (let j = i + 1; j < strings.length; j++) {
      if (used[j] || strings[j].length !== strings[i].length) {
        continue;
      }
      const shift = (strings[j].charCodeAt(0) - strings[i].charCodeAt(0) + 26) % 26;
      let match = true;
      for (let c = 1; c < strings[i].length; c++) {
        if ((strings[i].charCodeAt(c) - 97 + shift) % 26 !== strings[j].charCodeAt(c) - 97) {
          match = false;
          break;
        }
      }
      if (match) {
        group.push(strings[j]);
        used[j] = true;
      }
    }
    groups.push(group);
  }
  return groups;
}`,
    pic(v, input) {
      const i = typeof v['i'] === 'number' && v['i'] < input.strings.length ? v['i'] : null;
      const j = typeof v['j'] === 'number' && v['j'] < input.strings.length ? v['j'] : null;
      const c = typeof v['c'] === 'number' ? v['c'] : null;
      const a = i === null ? '' : input.strings[i] ?? '';
      const b = j === null ? '' : input.strings[j] ?? '';
      const rows = [{ label: `word ${i === null ? '-' : S(i)}`, text: a === '' ? ' ' : a, hot: c !== null && c < a.length ? [c] : [] }];
      if (b !== '') rows.push({ label: `word ${S(j ?? 0)}`, text: b, hot: c !== null && c < b.length ? [c] : [] });
      return textViz(rows, 'the two words being compared, letter by letter');
    },
    notes: [
      header,
      N(2, 'Marks every word as not yet placed in a group.', 'A word that has joined a group must not start or join another one.', 'map builds one false per word, in the same order as strings.', 'A Set of used indices works too; an array of flags is simpler to read.', 'Partitioning items into groups one group at a time.'),
      N(3, 'Creates the empty list of groups.', 'Each finished group is appended here.', 'A plain array of arrays of words.', 'A Map would need a key, which this version deliberately does not compute.', 'Collecting the result of a partition.'),
      N(4, 'Takes word i as a possible start of a new group.', 'Every word belongs to some group; the first unused word opens the next one.', 'i walks every index from left to right.', 'Walking from the right would only change the order of the groups.', 'The outer loop of a pairwise grouping.'),
      N(5, 'Checks whether word i is already in a group.', 'A placed word must not open a second group.', 'Reads the flag for index i.', 'Removing placed words from the list would shift the indices.', 'Skipping items that an earlier pass already handled.'),
      N(6, 'Skips to the next i.', 'Word i was placed by an earlier group.', 'continue jumps to the next pass of the outer loop.', 'Wrapping the rest of the body in an else block does the same with more nesting.', 'Skipping finished items in a loop.'),
      N(8, 'Opens a new group holding word i.', 'Word i is unused, so it starts a group of its own.', 'An array literal with the one word.', 'Storing indices instead of words would need a lookup when printing.', 'Starting a new bucket in a partition.'),
      N(9, 'Marks word i as placed.', 'It now belongs to the group just opened.', 'Sets the flag at index i to true.', 'Leaving it unmarked is harmless here, since j always starts after i.', 'Recording that an item has been assigned.'),
      N(10, 'Takes a later word j to compare with word i.', 'Any later unused word may be a shift of word i.', 'j runs from i + 1 to the last index.', 'Starting at 0 would revisit words that are already placed.', 'Comparing one item against all later ones.'),
      N(11, 'Checks whether word j is placed already or has a different length.', 'A placed word cannot join, and a shift never changes the length.', 'Two cheap tests joined by ||; the second is skipped if the first is true.', 'Checking the length inside the letter loop would waste letter comparisons.', 'Rejecting a candidate early with cheap tests.'),
      N(12, 'Skips word j and moves to the next one.', 'It cannot belong to this group.', 'continue moves on to the next j.', 'An if block around the rest of the body would nest the code deeper.', 'Early skip in a comparison loop.'),
      N(14, 'Works out how far word i must shift to start like word j.', 'If j is a shift of i, every letter moves by this same amount.', 'The difference of the first letters, plus 26, modulo 26, so it is always 0–25.', 'Without + 26 a negative difference would give a negative remainder in JavaScript.', 'Measuring a cyclic offset between two letters.'),
      N(15, 'Assumes the words match until a letter disagrees.', 'One wrong letter is enough to rule word j out.', 'A boolean flag that only ever turns false.', 'A helper function returning early would avoid the flag.', 'An "every letter agrees" check with a flag.'),
      N(16, 'Moves to letter c of both words.', 'Letter 0 matched by construction; the rest must move by the same shift.', 'c runs from 1 to the last letter.', 'Starting at 0 also works but repeats a comparison that always passes.', 'Comparing two sequences position by position.'),
      N(17, 'Checks whether letter c of word i, shifted, differs from letter c of word j.', 'Every letter must move by exactly the same amount for j to be a shift of i.', 'Letter positions 0–25 are shifted and wrapped with % 26, then compared.', 'Comparing differences between neighbouring letters is another way to say the same thing.', 'Testing a cyclic shift letter by letter.'),
      N(18, 'Marks word j as not a shift of word i.', 'Letter c moved by a different amount.', 'The flag turns false and stays false.', 'Returning from a helper would skip the flag.', 'Recording that a check failed.'),
      N(19, 'Stops comparing letters.', 'One mismatch already decides the answer for word j.', 'break leaves only the letter loop.', 'Carrying on would compare letters for nothing.', 'Early exit from an "every element" check.'),
      N(22, 'Checks whether every letter matched.', 'Only a true shift of word i joins its group.', 'Reads the flag, still true if no letter disagreed.', 'Counting matched letters and comparing with the length does the same.', 'Acting on the result of a check.'),
      N(23, 'Adds word j to the group.', 'Word j is a letter-shift of word i.', 'push appends it to the open group.', 'Collecting indices and mapping to words later is equivalent.', 'Filling a bucket in a partition.'),
      N(24, 'Marks word j as placed.', 'It must not open or join another group later.', 'Sets the flag at index j to true.', 'Without the mark, word j would later start a duplicate group.', 'Recording that an item has been assigned.'),
      N(27, 'Adds the finished group to the answer.', 'Every later word has been compared with word i.', 'push appends the group array.', 'Pushing the group when it is opened also works, since arrays are shared by reference.', 'Closing a bucket in a partition.'),
      N(29, 'Returns the groups.', 'Every word is now in exactly one group.', 'groups holds the groups in the order their first words appear.', 'The order of the groups does not matter to the problem; the display sorts them.', 'The end of a pairwise grouping.'),
    ],
    complexity: { time: 'O(n² · L)', space: 'O(n)', reason: 'Each of up to n²/2 pairs of words may compare all L letters; the flags take n slots besides the answer.' },
  },
  optimal: {
    name: 'Group by the pattern of letter gaps',
    idea: 'Shifting a word moves every letter by the same amount, so the gaps between neighbouring letters (taken modulo 26) do not change. Build that list of gaps as a text key and put each word in the map bucket for its key: words with the same key are exactly the shifts of each other. Every letter is read once.',
    watch: ['s', 'c', 'key', 'groups'],
    listing: `function solve({ strings }) {
  const groups = new Map();
  for (const s of strings) {
    let key = '';
    for (let c = 1; c < s.length; c++) {
      key += ((s.charCodeAt(c) - s.charCodeAt(c - 1) + 26) % 26) + ',';
    }
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(s);
  }
  return [...groups.values()];
}`,
    notes: [
      header,
      N(2, 'Creates the map from a gap pattern to the words that have it.', 'Words with the same gap pattern are shifts of each other, so they share a bucket.', 'A Map keyed by text; each value is a list of words.', 'A plain object works as well, but a Map keeps insertion order and any key safely.', 'Grouping items by a computed signature.'),
      N(3, 'Takes the next word s.', 'Every word must be put into some bucket.', 'for…of walks the words in input order.', 'An index loop works but the index is never needed.', 'Visiting every item once.'),
      N(4, 'Starts the empty key for this word.', 'The key is built letter gap by letter gap.', 'An empty string; a one-letter word keeps it, so all one-letter words group together.', 'Joining an array of gaps at the end gives the same key.', 'Building a signature incrementally.'),
      N(5, 'Moves to letter c, paired with the letter before it.', 'Each neighbouring pair contributes one gap to the key.', 'c runs from 1 to the last letter, so there are length - 1 gaps.', 'Measuring every letter against the first letter instead also gives a valid key.', 'Walking neighbouring pairs of a sequence.'),
      N(6, 'Appends the gap from letter c - 1 to letter c, then a comma.', 'Shifting the word moves both letters equally, so this gap never changes.', 'The difference plus 26, modulo 26, gives 0–25 even across z → a; the comma keeps 1,12 apart from 11,2.', 'Without a separator, different gap lists could spell the same key.', 'Encoding a list of numbers into an unambiguous text key.'),
      N(8, 'Checks whether this gap pattern has no bucket yet.', 'The first word with a new pattern must create its bucket.', 'has tells whether the key is stored.', 'groups.get(key) ?? [] followed by set avoids the check at the cost of a rewrite.', 'Creating a bucket on first use.'),
      N(9, 'Creates an empty bucket for the new pattern.', 'The word is pushed into it on the next line.', 'set stores an empty array under key.', 'A default-dict structure does this automatically in some languages.', 'Initialising a group in a hash map.'),
      N(11, 'Adds the word to its pattern\'s bucket.', 'All words with this gap pattern are shifts of one another.', 'get returns the bucket array; push appends s to it in place.', 'Storing counts instead of words would only say how big each group is.', 'Filling a bucket in a hash grouping.'),
      N(13, 'Returns the buckets as a list of groups.', 'Each bucket is one group of shifted words.', 'values() gives the arrays in the order their patterns first appeared; spreading makes a list.', 'The order does not matter to the problem; the display sorts the groups.', 'Turning a grouping map into the answer.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Every letter of every word is read once to build the keys, L letters in total; the keys and the buckets hold O(L) characters.' },
  },
  teaching: {
    statement: 'Shifting a word means moving every one of its letters forward by the same number of places in the alphabet, wrapping from z back to a (so "az" shifted by 1 is "ba"). Given a list of lowercase words, put the words into groups so that any two words in the same group can be turned into each other by a shift, and words in different groups cannot. Return the groups in any order.',
    inputFormat: 'strings: a list of lowercase words (a–z), each at least one letter long. Repeated words are allowed.',
    outputFormat: 'A list of groups, each a list of words. Shown here with each group sorted and the groups ordered by their first word.',
    intuition: 'A shift moves every letter by the same amount, so the distance from each letter to the next (counted forward around the alphabet) stays the same. Two words of the same length are shifts of each other exactly when those distances agree, which makes the distance list a perfect hash key.',
    bruteForce: 'Compare each unused word with every later unused word letter by letter and grow a group from it: O(n² · L) time.',
    optimal: 'Build the modulo-26 gap list of each word as a key and bucket the words in a hash map: O(L) time and memory, L being the total number of letters.',
    edgeCases: ['A single word: one group holding just that word.', 'One-letter words are all shifts of one another, so they share one group (empty gap list).', 'Wrap-around: "za" and "ab" have the same gap (1), so they are in one group.', 'Words of different lengths are never in one group.'],
    mistakes: ['Taking the gap without + 26 before % 26, so a gap across z → a turns negative and splits a group.', 'Joining gaps without a separator, so the gap lists 1, 12 and 11, 2 build the same key.', 'Grouping by sorted letters (the anagram trick), which is a different problem.'],
    hints: ['When every letter moves forward by the same amount, what stays the same between neighbouring letters?', 'Could that unchanged quantity, written as text, serve as a map key?'],
    interview: 'Clarify the wrap-around and whether output order matters. Name the invariant (gaps modulo 26, or every letter measured from the first one), build it as a key with a separator, and mention that the cost is linear in the total number of letters.',
  },
  examples: [
    { name: 'Several groups with a wrap-around', raw: { strings: 'ace, bdf, xzb, ab, za, c, q, abd' }, why: 'ace, bdf and xzb share gaps 2,2 (x → z → b wraps); ab and za share gap 1; c and q are single letters; abd stands alone.' },
    { name: 'Same length, different pattern', raw: { strings: 'aa, bb, ab' }, why: 'aa and bb have gap 0, ab has gap 1, so the brute force must find a mismatch letter.' },
    { name: 'One word', raw: { strings: 'hello' }, why: 'The smallest input: one word makes one group.' },
    { name: 'One-letter words', raw: { strings: 'm, k, mm' }, why: 'All one-letter words form one group; mm has a different length, so it is alone.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const words: string[] = [];
    for (let k = 0; k < n; k++) {
      const prev = words[randInt(rand, 0, Math.max(0, words.length - 1))];
      if (prev !== undefined && rand() < 0.5) {
        const shift = randInt(rand, 0, 25);
        words.push([...prev].map((ch) => String.fromCharCode(((ch.charCodeAt(0) - 97 + shift) % 26) + 97)).join(''));
      } else {
        words.push(randWord(rand, randInt(rand, 1, rand() < 0.5 ? 3 : MAX_LEN), rand() < 0.5 ? 'abc' : 'abcdefghijklmnopqrstuvwxyz'));
      }
    }
    return { strings: words.join(', ') };
  },
});
