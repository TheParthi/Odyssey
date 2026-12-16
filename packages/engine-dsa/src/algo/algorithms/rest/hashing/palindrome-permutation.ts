import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns true when the letters of s can be rearranged into a palindrome',
  's',
  'A plain function fits: one string goes in and a yes/no comes out.',
  'Checking whether a multiset can be laid out symmetrically: palindromes, pairing items around a centre.',
);

/** Brute force: the letter being counted (i) and the letter compared with it (j). */
function scanPic(v: Vars, input: In): Viz {
  const hot: number[] = [];
  if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
  if (typeof v['j'] === 'number' && v['j'] < input.s.length) hot.push(v['j']);
  return textViz([{ label: 's', text: input.s, hot }], 'the letter being counted (i) and the letter compared with it (j) are lit');
}

/** Optimal: the string, with the letters still waiting for a partner listed in the table. */
function setPic(v: Vars, input: In): Viz {
  const open = v['open'] instanceof Set ? (v['open'] as Set<string>) : new Set<string>();
  const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
  const hot = i === null ? null : (input.s[i] ?? null);
  return {
    kind: 'hash',
    values: input.s.split('').map((c) => (open.has(c) ? 1 : 0)),
    marks: i === null ? {} : { i },
    highlight: i === null ? [] : [i],
    table: [...open].map((c) => ({ key: c, value: 'waiting for a partner' })),
    hot,
    found: hot === null ? null : open.has(hot),
  };
}

export const palindromePermutation = problem<In, boolean>({
  id: 'palindrome-permutation',
  title: 'Palindrome Permutation',
  source: restCredit(349, 'Palindrome Permutation', [
    tufPage('palindrome-permutation', 'Palindrome Permutation'),
    doocs(266, 'Palindrome Permutation'),
    leetcode('palindrome-permutation', 266, 'Palindrome Permutation'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0349'],
  fields: [{ name: 's', label: 'Text s', hint: `0 to ${S(MAX_LEN)} lowercase letters a–z. Leave it empty for the empty string.` }],
  limits: `0–${S(MAX_LEN)} lowercase letters. (The original allows 5,000 letters; twelve keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s.length > MAX_LEN) return err('s', `${S(s.length)} letters is over the limit of ${S(MAX_LEN)}.`);
    if (!/^[a-z]*$/.test(s)) return err('s', 'Use lowercase letters a–z only, with no spaces.');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const counts = new Array<number>(26).fill(0);
    for (const c of s) counts[c.charCodeAt(0) - 97] = (counts[c.charCodeAt(0) - 97] ?? 0) + 1;
    return counts.filter((c) => c % 2 === 1).length <= 1;
  },
  format: (o) => S(o),
  pic: setPic,
  brute: {
    name: 'Count each letter, count the odd ones',
    idea: 'A palindrome mirrors around its centre, so every letter must come in pairs except at most one in the middle. Count each different letter by rescanning the string and count how many have an odd total; the answer is yes when there is at most one.',
    watch: ['odd', 'i', 'count', 'j'],
    pic: scanPic,
    listing: `function solve({ s }) {
  let odd = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.indexOf(s[i]) === i) {
      let count = 0;
      for (let j = 0; j < s.length; j++) {
        if (s[j] === s[i]) {
          count++;
        }
      }
      if (count % 2 === 1) {
        odd++;
      }
    }
  }
  return odd <= 1;
}`,
    notes: [
      header,
      N(2, 'Starts the number of odd-count letters at 0.', 'The answer depends only on how many letters have an odd total.', 'A plain counter raised once per odd letter.', 'Stopping as soon as it reaches 2 would save time; the full count is clearer.', 'Reducing a question to one number.'),
      N(3, 'Picks the letter at position i.', 'Every different letter has to be counted once.', 'i runs over every index from 0 to the last.', 'Looping over a–z instead would count letters that are absent.', 'The outer loop of a nested count.'),
      N(4, 'Checks that this is the first place this letter appears.', 'Counting the same letter twice would count its odd total twice.', 'indexOf returns the first position; equal to i means first time.', 'A set of letters already counted does the same with memory.', 'Handling each distinct value once.'),
      N(5, 'Resets the counter for this letter.', 'Each letter needs its own total.', 'count starts at 0 and the inner loop raises it.', 'A frequency map would hold every total at once.', 'Counting matches inside a nested loop.'),
      N(6, 'Walks over the whole string with j.', 'Copies may sit anywhere in s.', 'j runs from 0 to the last index.', 'Starting j at i would also work, since i is the first copy.', 'The inner loop of an all-pairs count.'),
      N(7, 'Checks whether the letter at j equals the letter at i.', 'Only equal letters add to the total.', 'A strict equality test of two one-letter strings.', 'Comparing char codes says the same.', 'Testing a candidate match.'),
      N(8, 'Adds one to this letter\'s total.', 'Another copy was found.', 'The ++ operator raises count by one.', 'Flipping a true/false flag would track only the parity, which is all that matters.', 'Tallying matches.'),
      N(11, 'Checks whether the letter\'s total is odd.', 'An odd letter cannot be split into mirrored pairs; one copy must sit in the middle.', 'count % 2 is the remainder after halving; 1 means odd.', 'Testing the lowest bit, count & 1, is the same.', 'Checking parity.'),
      N(12, 'Adds one to the number of odd letters.', 'Only one letter may use the single middle place.', 'The ++ operator raises odd by one.', 'Returning false at the second odd letter would end early.', 'Tallying a property across groups.'),
      N(16, 'Returns whether at most one letter has an odd total.', 'With at most one odd letter, the pairs go on both sides and the odd one in the middle.', 'A comparison that yields true or false.', 'odd < 2 says the same.', 'Turning a count into a yes/no answer.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each first occurrence triggers a full rescan, up to n² comparisons; only counters are kept.' },
  },
  optimal: {
    name: 'Toggle letters in a set',
    idea: 'Walk the string once. Put a letter into a set when it arrives without a partner and take it out when its partner arrives. At the end the set holds exactly the letters with an odd count; a palindrome allows at most one.',
    watch: ['open', 'i'],
    listing: `function solve({ s }) {
  const open = new Set();
  for (let i = 0; i < s.length; i++) {
    if (open.has(s[i])) {
      open.delete(s[i]);
    } else {
      open.add(s[i]);
    }
  }
  return open.size <= 1;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set of letters still waiting for a partner.', 'A letter is in the set exactly when it has been seen an odd number of times.', 'new Set() starts empty; add and delete flip a letter in and out.', 'A 26-bit number with XOR per letter does the same in one integer.', 'Tracking parity per key.'),
      N(3, 'Walks over every position of s once.', 'Each letter has to flip its parity once per copy.', 'i runs from 0 to the last index.', 'for (const ch of s) does the same without an index.', 'A single pass over the input.'),
      N(4, 'Checks whether this letter already waits for a partner.', 'If it does, this copy completes a pair.', 'has is a constant-time lookup.', 'Keeping full counts and checking parity at the end is equivalent.', 'Pairing items as they arrive.'),
      N(5, 'Removes the letter: its pair is complete.', 'Paired letters can sit on both sides of a palindrome.', 'delete takes the letter out of the set.', 'Decrementing a count would keep more information than needed.', 'Closing a pending pair.'),
      N(7, 'Adds the letter: it now waits for a partner.', 'Its count so far is odd.', 'add puts the letter into the set.', 'Storing the position would only matter if the palindrome had to be built.', 'Opening a pending pair.'),
      N(10, 'Returns whether at most one letter is left unpaired.', 'One unpaired letter can go in the middle; two cannot.', 'size is the number of letters with an odd count.', 'Returning early when size passes 1 is wrong, since later letters can pair it again.', 'Turning a count into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(|Σ|)', reason: 'One pass with constant-time set work; the set holds at most one entry per letter of the alphabet Σ (26).' },
  },
  teaching: {
    statement: 'Given a string of lowercase letters, decide whether its letters could be shuffled into some order that reads the same forwards and backwards. You do not have to build that order, only say whether one exists.',
    inputFormat: 's: zero or more lowercase letters a–z.',
    outputFormat: 'true if some rearrangement of s is a palindrome, otherwise false.',
    intuition: 'A palindrome is a mirror: every letter on the left has a twin on the right. So each letter must appear an even number of times, except possibly one letter that sits alone in the middle. Only the parity (odd or even) of each count matters.',
    bruteForce: 'Generating every rearrangement is hopeless (n! orders). The plain counting version rescans the string for each different letter and counts odd totals: O(n²) time.',
    optimal: 'One pass toggling each letter in a set (or a bit in a 26-bit mask); at the end at most one letter may remain. O(n) time, O(|Σ|) memory.',
    edgeCases: ['The empty string is a palindrome already → true.', 'A single letter → true.', 'A letter with an odd count of 3 or 5 is fine if it is the only odd one.', 'Two different letters each appearing once → false.'],
    mistakes: ['Requiring every count to be even, which wrongly rejects odd-length palindromes.', 'Checking whether s itself is a palindrome instead of some rearrangement of it.', 'Returning false the moment the set has two letters, before later copies pair them up.'],
    hints: ['In a palindrome, how many copies of each letter can sit away from the middle?', 'Do you need the exact count of each letter, or only whether it is odd or even?'],
    interview: 'State the parity rule first, then give the counting solution and the set (or bitmask) toggle. Mention that the empty string counts as a palindrome and ask whether case or spaces matter.',
  },
  examples: [
    { name: 'Rearranges into a palindrome', raw: { s: 'xnoon' }, why: 'n and o pair up and x can sit in the middle (for example "noxon"), so the answer is true.' },
    { name: 'Too many single letters', raw: { s: 'pqrs' }, why: 'Four letters each appear once; only one may be unpaired, so the answer is false.' },
    { name: 'Odd count above one', raw: { s: 'zzzyy' }, why: 'z appears three times, the only odd letter, so "zyzyz" works: true.' },
    { name: 'Empty string', raw: { s: '' }, why: 'Nothing to arrange; the empty string reads the same both ways, so true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX_LEN);
    const letters = rand() < 0.5 ? 'ab' : 'abcdef';
    return { s: randWord(rand, n, letters) };
  },
});
