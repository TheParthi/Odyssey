import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const TITLE = 'Palindrome String - I';
const MAX = 100;
/** Characters the generator draws from: letters of both cases, digits, a space and punctuation. */
const POOL = 'abAB 1!.';

const header = solveNote(
  'returns true when s reads exactly the same from left to right as from right to left, and false otherwise',
  's, the text to test (spaces, digits and punctuation included)',
  'A plain function: the text is only read, and a single true or false comes back.',
  'Exact symmetry checks: mirrored codes, test data, and the first step of every palindrome problem.',
);

const show = (t: string): string => t.replace(/ /g, '␣');

/** The text with the two compared positions lit, and the reversed copy when one is being built. */
function picture(v: Vars, input: In): Viz {
  const rows = [];
  const i = typeof v['i'] === 'number' ? v['i'] : -1;
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const hot = [i, j].filter((p) => p >= 0 && p < input.s.length);
  const checked = Array.from({ length: input.s.length }, (_, k): number => k).filter((k) => i >= 0 && (k < i || k > j));
  rows.push({ label: 's', text: show(input.s), hot, done: checked });
  if (typeof v['rev'] === 'string') rows.push({ label: 'reversed', text: show(v['rev']) });
  return textViz(rows, 'characters by index (␣ is a space)');
}

export const palindromeStringExact = problem<In, boolean>({
  id: 'palindrome-string-exact',
  title: TITLE,
  source: restCredit(1446, TITLE, [tufPage('palindrome-string-i', TITLE)]),
  family: 'string',
  catalogueIds: ['t1446'],
  fields: [{ name: 's', label: 'Text s', hint: `0 to ${S(MAX)} printable characters; spaces, digits and punctuation all count, and upper and lower case differ.` }],
  limits: `0–${S(MAX)} printable ASCII characters (codes 32–126), spaces included; the empty text is allowed. (The original allows up to 100,000 characters; ${S(MAX)} keeps every comparison inside one readable trace.)`,
  parse(raw): Parsed<In> {
    const s = raw['s'] ?? '';
    if (s.length > MAX) return err('s', `${S(s.length)} characters is over the limit of ${S(MAX)}.`);
    if (!/^[\x20-\x7E]*$/.test(s)) return err('s', 'Only printable ASCII characters (letters, digits, symbols and spaces) on one line are accepted.');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return s.split('').reverse().join('') === s;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Build the reversed copy and compare it with the original',
    idea: 'Copy the characters of s from last to first into a new string, then check whether that copy equals s. It always reads every character twice and keeps a second string as long as s, even when the very first pair already differs.',
    watch: ['k', 'rev'],
    listing: `function solve({ s }) {
  let rev = '';
  for (let k = s.length - 1; k >= 0; k--) {
    rev += s[k];
  }
  return rev === s;
}`,
    notes: [
      header,
      N(2, 'Starts the reversed copy empty.', 'Characters are added to it one at a time, last character first.', 'An empty string that grows by one character per pass.', 'Collecting characters in an array and joining them is the same idea.', 'Building a reversed copy of a sequence.'),
      N(3, 'Walks s from its last position back to its first.', 'The last character of s must become the first character of the copy.', 'k starts at s.length - 1 and decreases to 0; for empty s the loop never runs.', 's.split(\'\').reverse().join(\'\') does this walk inside library calls.', 'A backwards pass over a string.'),
      N(4, 'Appends the character at position k to the copy.', 'Taking characters from the end first puts them in reverse order.', 'Spaces and punctuation are copied like any other character.', 'Skipping spaces here would answer a different, looser question.', 'Copying characters in reverse order.'),
      N(6, 'Returns whether the reversed copy equals s exactly.', 'A palindrome is precisely a text equal to its own reverse.', '=== compares the two strings character by character, case included.', 'Comparing in lower case would ignore case, which this task does not allow.', 'Testing a property by building the transformed copy.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n characters copied into a new n-character string, then up to n compared; no early exit.' },
  },
  optimal: {
    name: 'Two pointers moving inwards',
    idea: 'Put one pointer on the first character and one on the last. If they differ, the text is not a palindrome and you can stop at once. Otherwise move both one step inwards and repeat until they meet. No copy is made, and a mismatch near the ends is found immediately.',
    watch: ['i', 'j'],
    listing: `function solve({ s }) {
  let i = 0;
  let j = s.length - 1;
  while (i < j) {
    if (s[i] !== s[j]) {
      return false;
    }
    i++;
    j--;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Puts the left pointer i on the first character.', 'The first character must match the last one.', 'i only ever moves right.', 'Starting both pointers in the middle and moving outwards also works.', 'The left end of a two-pointer scan.'),
      N(3, 'Puts the right pointer j on the last character.', 'It is the partner of position i in the mirror image.', 'For empty s, j is -1, so the loop below never runs.', 'Using s.length - 1 - i instead of a second variable is the same pairing.', 'The right end of a two-pointer scan.'),
      N(4, 'Keeps comparing while the pointers have not met.', 'Once i reaches or passes j, every mirrored pair has been checked.', 'For odd lengths the middle character is never compared: it is its own mirror.', 'i <= j would also be correct, just one extra self-comparison.', 'The stopping rule of an inward two-pointer scan.'),
      N(5, 'Checks whether the two mirrored characters differ.', 'One differing pair is enough to prove s is not a palindrome.', 'Exact comparison: "A" and "a" differ, and a space only matches a space.', 'Lower-casing both sides first would ignore case, which this task does not allow.', 'Early exit on the first counterexample.'),
      N(6, 'Returns false: s is not a palindrome.', 'A mirrored pair differs, so s and its reverse differ at that position.', 'No later characters are read.', 'Recording the mismatch and continuing would waste the rest of the scan.', 'Stopping as soon as the answer is known.'),
      N(8, 'Moves the left pointer one step right.', 'This pair matched; the next pair is one step further in.', 'i increases by one.', 'Forgetting either move makes the loop compare the same pair forever.', 'Advancing a pointer in a two-pointer scan.'),
      N(9, 'Moves the right pointer one step left.', 'It stays the mirror partner of i.', 'j decreases by one.', 'Moving only one pointer would pair the wrong characters.', 'Advancing the other pointer in step.'),
      N(11, 'Returns true: every mirrored pair matched.', 'The pointers met without finding a difference, so s equals its reverse.', 'Also the answer for the empty text and for a single character.', 'Returning i >= j here would say the same thing indirectly.', 'Concluding after the whole check passed.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n / 2 pair comparisons, stopping at the first mismatch, with only two indices kept.' },
  },
  teaching: {
    statement: 'You are given a text s. Return true if s reads exactly the same from left to right as from right to left, and false otherwise. Every character counts as it is: upper and lower case are different, and spaces, digits and punctuation are compared like letters. The empty text counts as a palindrome.',
    inputFormat: 's: 0 to 100 printable ASCII characters (codes 32–126), spaces allowed anywhere.',
    outputFormat: 'true if s is a palindrome under the exact rules above, otherwise false.',
    intuition: 'Reading backwards puts the last character first. So the text is a palindrome exactly when its first character equals its last, its second equals its second-to-last, and so on into the middle.',
    bruteForce: 'Build the reversed copy and compare it with s: O(n) time and O(n) extra memory, with no early exit.',
    optimal: 'Two pointers from both ends, moving inwards and stopping at the first mismatch: O(n) time, O(1) memory.',
    edgeCases: ['The empty text: true, and the loop never runs.', 'A single character: true.', 'Case matters: "Abba" is false because "A" and "a" differ.', 'Spaces count: "a ba" is false, while "a b a" is true.', 'Odd length: the middle character needs no partner.'],
    mistakes: ['Ignoring case or removing spaces, which answers the looser "valid palindrome" question instead.', 'Moving only one pointer per pass.', 'Trimming the input, which changes the text being tested.', 'Looping while i <= j and reading s[-1] on empty text (in languages where that throws).'],
    hints: ['Which character must the first one equal?', 'Once a pair differs, do you need to look any further?', 'What should the empty text return, and does your loop handle it without a special case?'],
    interview: 'State the exact rules (case-sensitive, every character counts), give the two-pointer scan with early exit, and contrast it with the cleaned-up variant that skips non-alphanumerics and ignores case.',
  },
  examples: [
    { name: 'A plain palindrome', raw: { s: 'racecar' }, why: 'Three matching pairs; the middle "e" needs no partner.' },
    { name: 'Case counts', raw: { s: 'Abba' }, why: 'The first pair is "A" and "a", which differ, so the answer is false at once.' },
    { name: 'Spaces and punctuation count', raw: { s: 'a b!b a' }, why: 'Spaces mirror spaces and "!" is its own middle, so the answer is true.' },
    { name: 'Empty text', raw: { s: '' }, why: 'Nothing to compare: the empty text is a palindrome.' },
    { name: 'Mismatch inside', raw: { s: 'ab cd ba' }, why: 'The outer pairs match, then "c" and "d" differ: false.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.06 ? MAX : r < 0.12 ? 0 : randInt(rand, 1, rand() < 0.8 ? 12 : MAX);
    const pick = (): string => POOL[randInt(rand, 0, POOL.length - 1)] ?? 'a';
    if (rand() < 0.5) {
      const half = Array.from({ length: Math.floor(n / 2) }, pick);
      const middle = n % 2 === 1 ? [pick()] : [];
      const chars = [...half, ...middle, ...[...half].reverse()];
      if (chars.length > 1 && rand() < 0.3) chars[randInt(rand, 0, chars.length - 1)] = pick();
      return { s: chars.join('') };
    }
    return { s: Array.from({ length: n }, pick).join('') };
  },
});
