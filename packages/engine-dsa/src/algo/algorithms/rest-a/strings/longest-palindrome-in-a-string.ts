import { word } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, gfg, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the length of the longest palindrome that can be built from the letters of s',
  's',
  'A plain function is enough: one string in, one number out.',
  'Counting problems where only how many of each item matter, not their order.',
);

const MAX = 16;

export const longestPalindromeInAString = problem<In, number>({
  id: 'longest-palindrome-in-a-string',
  title: 'Longest Palindrome in a String',
  source: restCredit(1071, 'Longest Palindrome in a String', [
    tufPage('longest-palindrome-in-a-string', 'Longest Palindrome in a String'),
    gfg('longest-palindrome-in-a-string3411', 'Longest Palindrome in a String (similar title; may ask for a substring instead)', 'related'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1071'],
  fields: [{ name: 's', label: 'Letters s', hint: `Upper- and lowercase letters A–Z, a–z, 1 to ${String(MAX)} of them. Case matters.` }],
  limits: `1–${String(MAX)} letters, upper or lower case. (The original allows up to 2000; sixteen keeps the brute force's counting passes short.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX, alphabet: /^[A-Za-z]+$/, describe: 'letters A–Z and a–z' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const counts: Record<string, number> = {};
    for (const ch of s) counts[ch] = (counts[ch] ?? 0) + 1;
    const values = Object.values(counts);
    const paired = values.reduce((acc, c) => acc + 2 * Math.floor(c / 2), 0);
    return paired + (values.some((c) => c % 2 === 1) ? 1 : 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const ch = typeof v['ch'] === 'string' ? v['ch'] : null;
    const hot = ch === null ? [] : [...input.s].flatMap((x, k) => (x === ch ? [k] : []));
    const held = v['unpaired'];
    const open = held instanceof Set ? [...held].map(String).join('') : Array.isArray(held) ? held.map(String).join('') : '';
    return textViz(
      [
        { label: 's', text: input.s, hot },
        { label: 'unpaired', text: open },
      ],
      'the letter being looked at, everywhere it appears',
    );
  },
  brute: {
    name: 'Count each letter with a full scan',
    idea: 'For each different letter, scan the whole string to count it. Every pair of a letter can sit on both sides of the palindrome, so add the even part of each count; one leftover letter, if any, goes in the middle. A full scan per letter makes it O(n²) for n different letters.',
    watch: ['ch', 'seen', 'times', 'total', 'odd'],
    listing: `function solve({ s }) {
  let total = 0;
  let odd = false;
  const seen = [];
  for (const ch of s) {
    if (seen.includes(ch)) {
      continue;
    }
    seen.push(ch);
    let times = 0;
    for (const other of s) {
      if (other === ch) {
        times++;
      }
    }
    total += times - (times % 2);
    if (times % 2 === 1) {
      odd = true;
    }
  }
  if (odd) {
    total++;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the palindrome\'s length at zero.', 'Letters are added in pairs as their counts are found.', 'A plain counter.', 'Building the palindrome itself is unnecessary: only its length is asked.', 'Accumulating an answer while scanning.'),
      N(3, 'Notes that no letter with an odd count has been seen yet.', 'One leftover letter may go in the middle, but only if some count is odd.', 'A boolean flag, false for now.', 'Counting the odd letters works too; only "any or none" matters.', 'Remembering a yes/no fact during a pass.'),
      N(4, 'Starts the list of letters already counted.', 'Each different letter must be counted once, not once per appearance.', 'An array; includes checks it.', 'A Set would make the check O(1); the array keeps the slow version honest.', 'Avoiding repeated work for duplicates.'),
      N(5, 'Takes the letters of s one at a time, as ch.', 'Each new letter needs its count.', 'for-of walks the string.', 'Looping over the 52 possible letters instead would also work.', 'Finding the distinct items of a list.'),
      N(6, 'Checks whether this letter was already counted.', 'Counting it again would add its pairs twice.', 'includes scans the seen list.', 'A Set lookup would be faster.', 'Skipping duplicates.'),
      N(7, 'Skips a letter that was already counted.', 'Its pairs and its oddness are already recorded.', 'continue moves to the next letter.', 'Wrapping the rest in an else block is equivalent but nests deeper.', 'Early exit from one loop pass.'),
      N(9, 'Marks this letter as counted.', 'Later copies of it will be skipped.', 'push adds it to seen.', 'Nothing simpler remembers it.', 'Recording that an item was handled.'),
      N(10, 'Starts this letter\'s count at zero.', 'The scan below counts its copies.', 'A plain counter.', 'A frequency table filled in one pass avoids this scan entirely.', 'Counting occurrences.'),
      N(11, 'Scans the whole string again, letter by letter.', 'Every copy of ch must be counted.', 'for-of over s, with other as the letter.', 'split(ch).length - 1 counts it in one call, doing the same scan.', 'A full pass to count one value.'),
      N(12, 'Checks whether this letter is a copy of ch.', 'Only copies of ch count; case matters, so A and a differ.', 'A strict string comparison.', 'Lowercasing first would merge A and a, which this problem does not allow.', 'Matching an item during a count.'),
      N(13, 'Counts one more copy of ch.', 'It is one more of this letter.', 'times grows by one.', 'Nothing simpler counts it.', 'Counting occurrences.'),
      N(16, 'Adds the even part of the count to the length.', 'Each pair can sit symmetrically, one on each side.', 'times minus its remainder mod 2 rounds it down to even.', 'Math.floor(times / 2) * 2 gives the same number.', 'Using items in pairs.'),
      N(17, 'Checks whether this letter has a copy left over.', 'A leftover may become the middle letter.', 'An odd count leaves one copy unpaired.', 'Checking times & 1 is the same test with bits.', 'Spotting an odd count.'),
      N(18, 'Notes that a middle letter is available.', 'At most one leftover can be used, so a flag is enough.', 'odd becomes true and stays true.', 'Adding 1 here directly would add one per odd letter, which is wrong.', 'Remembering a yes/no fact.'),
      N(21, 'Checks whether any letter had a copy left over.', 'Only then can a letter sit in the middle.', 'Tests the odd flag set in the loop.', 'Checking total < s.length is an equivalent test.', 'Applying a one-time bonus.'),
      N(22, 'Adds one letter for the middle.', 'A palindrome may have one unpaired letter at its centre.', 'total grows by one.', 'Adding one per odd letter would break the mirror.', 'Placing the centre of an odd-length palindrome.'),
      N(24, 'Returns the longest palindrome\'s length.', 'All pairs and at most one middle letter are counted.', 'total is between 1 and the length of s.', 'Returning the palindrome itself would need the letters arranged.', 'Handing back the final count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each distinct letter (up to n of them) triggers a full scan of the n letters; the seen list can hold n letters.' },
  },
  optimal: {
    name: 'Pair letters as they arrive',
    idea: 'Walk the string once keeping a set of letters still waiting for a partner. When a letter arrives that is already waiting, the two form a pair: remove it and add 2. At the end, if anything is still waiting, one of those can go in the middle.',
    watch: ['ch', 'unpaired', 'total'],
    listing: `function solve({ s }) {
  const unpaired = new Set();
  let total = 0;
  for (const ch of s) {
    if (unpaired.has(ch)) {
      unpaired.delete(ch);
      total += 2;
    } else {
      unpaired.add(ch);
    }
  }
  if (unpaired.size > 0) {
    total++;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts an empty set of letters waiting for a partner.', 'A letter waits until its next copy arrives to make a pair.', 'A Set checks, adds and removes in O(1).', 'An array of 52 counts would work as well, with an index per letter.', 'Matching items into pairs as they stream in.'),
      N(3, 'Starts the palindrome\'s length at zero.', 'It grows by 2 for every pair formed.', 'A plain counter.', 'Counting pairs and doubling at the end is the same.', 'Accumulating an answer while scanning.'),
      N(4, 'Takes the letters of s one at a time, as ch.', 'One pass is enough to pair everything.', 'for-of walks the string.', 'An index loop works too; the index is not needed.', 'A single pass over the input.'),
      N(5, 'Checks whether a copy of this letter is waiting.', 'If so, the two make a pair for the palindrome.', 'has looks the letter up in the set; case matters.', 'A count table checked for odd values does the same.', 'Pairing by toggling membership.'),
      N(6, 'Takes the waiting copy out of the set.', 'It is now paired and no longer waiting.', 'delete removes the letter.', 'Keeping counts instead would need a check for odd later.', 'Toggling an item out of a set.'),
      N(7, 'Adds the pair\'s two letters to the length.', 'One goes on each side of the palindrome.', 'total grows by 2.', 'Counting pairs and doubling at the end works too.', 'Using items in pairs.'),
      N(9, 'Puts this letter in the set to wait for a partner.', 'It has no partner yet.', 'add inserts the letter.', 'Nothing simpler records a waiting letter.', 'Toggling an item into a set.'),
      N(12, 'Checks whether any letter is left without a partner.', 'One of them can sit in the middle of the palindrome.', 'size tells how many are waiting.', 'Comparing total with s.length is an equivalent test.', 'Applying a one-time bonus.'),
      N(13, 'Adds one letter for the middle.', 'A palindrome can have exactly one unpaired letter, at its centre.', 'total grows by one.', 'Adding unpaired.size would break the mirror.', 'Placing the centre of an odd-length palindrome.'),
      N(15, 'Returns the longest palindrome\'s length.', 'Every possible pair and at most one middle letter are counted.', 'total is between 1 and the length of s.', 'Returning the palindrome itself would need the letters arranged.', 'Handing back the final count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n letters with O(1) set operations; the set never holds more than the 52 possible letters.' },
  },
  teaching: {
    statement: 'You are given a string of English letters, upper and lower case. Rearrange any of its letters (each used at most as many times as it appears) to build the longest possible palindrome, and return its length. Upper- and lowercase versions of a letter are different letters.',
    inputFormat: 's: a string of letters A–Z and a–z.',
    outputFormat: 'One number: the length of the longest palindrome that can be built.',
    intuition: 'A palindrome is pairs of equal letters mirrored around the middle, plus possibly one lone letter in the very centre. So use every letter in pairs, and add one if any letter is left over.',
    bruteForce: 'For each distinct letter scan the whole string to count it; sum the even parts and add 1 if some count is odd. O(n²) time.',
    optimal: 'One pass with a set of unpaired letters: a repeat forms a pair (+2), and a non-empty set at the end allows one middle letter (+1). O(n) time, O(1) memory (at most 52 letters).',
    edgeCases: ['A single letter → length 1.', 'Every letter different → only one can be used: length 1.', 'Upper- and lowercase forms do not pair (A with a).', 'All counts even → no middle letter; the whole string is used.'],
    mistakes: ['Adding 1 for every letter with an odd count instead of once.', 'Treating A and a as the same letter.', 'Dropping letters with odd counts entirely, instead of using their even part.'],
    hints: ['What does a palindrome look like if you fold it in half?', 'How many letters can sit in the very middle without a partner?'],
    interview: 'Clarify whether this asks for a rearranged palindrome (count-based) or a substring (expand around centres) — the titles are often confused. Then give the pairing argument and the one-pass set or count-table solution.',
  },
  examples: [
    { name: 'Pairs and one leftover', raw: { s: 'aabbbcd' }, why: 'aa and bb are pairs, and one of the leftover b, c or d sits in the middle: 5.' },
    { name: 'Case matters', raw: { s: 'Aa' }, why: 'A and a are different letters, so no pair forms: 1.' },
    { name: 'Single letter', raw: { s: 'x' }, why: 'The smallest input: the letter alone is a palindrome.' },
    { name: 'Everything pairs', raw: { s: 'abab' }, why: 'All counts are even, so every letter is used and nothing sits alone: 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 4 : MAX);
    return { s: randWord(rand, n, rand() < 0.5 ? 'abAB' : 'abcdeXYZ') };
  },
});
