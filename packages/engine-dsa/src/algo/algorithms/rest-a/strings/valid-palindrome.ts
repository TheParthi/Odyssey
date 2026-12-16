import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'decides whether the text reads the same both ways once only letters and digits are kept, ignoring case',
  's',
  'A plain function is enough; the check is a single pass over the text.',
  'Checking phrases, codes or IDs that should mirror themselves despite spacing and punctuation.',
);

const POOL = 'abcAB12';
const JUNK = ' ,.!?#-';
const pick = (rand: () => number, from: string): string => from[randInt(rand, 0, from.length - 1)] ?? 'a';

export const validPalindrome = problem<In, boolean>({
  id: 'valid-palindrome',
  title: 'Valid Palindrome',
  source: xCredit('x008', 'Valid Palindrome', [
    page('TakeUForward article: "Valid Palindrome"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/valid-palindrome'),
    doocs(125, 'Valid Palindrome'),
    leetcode('valid-palindrome', 125, 'Valid Palindrome'),
  ]),
  family: 'string',
  catalogueIds: ['x008'],
  fields: [{ name: 's', label: 'Text', hint: 'Up to 20 printable characters: letters, digits, spaces and punctuation. Spaces at the ends are kept.' }],
  limits: '1–20 printable ASCII characters. (The original allows up to 200,000.)',
  parse(raw): Parsed<In> {
    const s = raw['s'] ?? '';
    if (s.length === 0) return err('s', 'Enter some text: at least one character.');
    if (s.length > 20) return err('s', `${S(s.length)} characters is over the limit of 20.`);
    if (!/^[\x20-\x7e]+$/.test(s)) return err('s', 'Only printable ASCII characters (letters, digits, spaces, punctuation) are accepted.');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const codes: number[] = [];
    for (const ch of s) {
      const c = ch.charCodeAt(0);
      if (c >= 65 && c <= 90) codes.push(c + 32);
      else if ((c >= 97 && c <= 122) || (c >= 48 && c <= 57)) codes.push(c);
    }
    return codes.every((c, k) => c === codes[codes.length - 1 - k]);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (typeof v['lo'] === 'number' || typeof v['hi'] === 'number') {
      const lo = typeof v['lo'] === 'number' ? v['lo'] : -1;
      const hi = typeof v['hi'] === 'number' ? v['hi'] : input.s.length;
      const done = Array.from({ length: input.s.length }, (_, k): number => k).filter((k) => k < lo || k > hi);
      return textViz([{ label: 's', text: input.s, hot: [lo, hi].filter((k) => k >= 0 && k < input.s.length), done }]);
    }
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const clean = typeof v['clean'] === 'string' ? v['clean'] : '';
    const back = typeof v['back'] === 'string' ? v['back'] : '';
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    return textViz([
      { label: 's', text: input.s, hot: i >= 0 && i < input.s.length ? [i] : [] },
      { label: 'clean', text: clean, hot: j >= 0 && j < clean.length ? [j] : [] },
      { label: 'back', text: back },
    ]);
  },
  brute: {
    name: 'Clean the text, reverse it, compare',
    idea: 'Build a cleaned copy holding only the letters and digits, in lower case. Build its reverse character by character. The text is a palindrome exactly when the two strings are equal. Simple, but it uses two extra strings as long as the text.',
    watch: ['clean', 'back', 'c', 'i', 'j'],
    listing: `function solve({ s }) {
  let clean = '';
  let back = '';
  let c = '';
  for (let i = 0; i < s.length; i++) {
    c = s[i].toLowerCase();
    if (/[a-z0-9]/.test(c)) {
      clean += c;
    }
  }
  for (let j = clean.length - 1; j >= 0; j--) {
    back += clean[j];
  }
  return clean === back;
}`,
    notes: [
      header,
      N(2, 'Starts the cleaned copy clean as an empty string.', 'Only letters and digits, in lower case, will be copied into it.', 'An empty string literal that grows one character at a time.', 'Collecting characters in an array and joining once is faster in big inputs.', 'Normalising text before comparing it.'),
      N(3, 'Starts the reversed copy back as an empty string.', 'The cleaned text will be copied into it from the end.', 'Declared here so it is visible for the whole function.', 'clean.split(\'\').reverse().join(\'\') builds it in one line.', 'Preparing a reversed copy to compare with.'),
      N(4, 'Declares c, the current character in lower case.', 'Each pass of the loop overwrites it with the next character.', 'Starts as the empty string.', 'Declaring it inside the loop also works.', 'Holding one normalised character.'),
      N(5, 'Visits every character of the text, index i.', 'Each character is either kept or skipped.', 'i runs from 0 to the last index.', 'for...of over the string gives the characters without an index.', 'A single left-to-right pass over text.'),
      N(6, 'Turns the character into lower case.', 'Upper and lower case must count as the same letter.', 'toLowerCase leaves digits and punctuation unchanged.', 'Upper-casing everything would work equally well.', 'Case-insensitive comparisons.'),
      N(7, 'Checks whether the character is a letter or a digit.', 'Spaces and punctuation are ignored by the rule.', 'The pattern /[a-z0-9]/ matches one lower-case letter or digit.', 'Comparing char codes against the ranges avoids the regular expression.', 'Filtering characters by class.'),
      N(8, 'Appends the kept character to clean.', 'clean collects the characters that count, in their original order.', 'String concatenation with +=.', 'Pushing to an array then joining avoids rebuilding strings.', 'Building a filtered copy.'),
      N(11, 'Walks clean from its last character to its first, index j.', 'Reading it backwards produces the reversed copy.', 'j starts at clean.length - 1 and counts down to 0.', 'The built-in reverse on an array does the same.', 'Reversing a sequence by hand.'),
      N(12, 'Appends the character at j to back.', 'Characters arrive last-first, so back ends up reversed.', 'String concatenation with +=.', 'Comparing clean[j] with its mirror here would avoid building back.', 'Building a reversed copy.'),
      N(14, 'Compares the cleaned text with its reverse.', 'A palindrome reads the same both ways, so the two must be equal.', 'Strict string equality.', 'Comparing only the first half with the last half saves half the work.', 'The final test of a reverse-and-compare check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to clean, one pass to reverse, one comparison; the two copies can each be as long as the text.' },
  },
  optimal: {
    name: 'Two pointers that skip what does not count',
    idea: 'Put lo at the start and hi at the end. Move lo forward past any character that is not a letter or digit, and hi backward likewise. When both sit on characters that count, compare them ignoring case; a mismatch means no, a match moves both inward.',
    watch: ['lo', 'hi'],
    listing: `function solve({ s }) {
  let lo = 0;
  let hi = s.length - 1;
  while (lo < hi) {
    if (!/[a-z0-9]/i.test(s[lo])) {
      lo++;
    } else if (!/[a-z0-9]/i.test(s[hi])) {
      hi--;
    } else if (s[lo].toLowerCase() !== s[hi].toLowerCase()) {
      return false;
    } else {
      lo++;
      hi--;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Puts lo on the first character.', 'lo walks forward through the text from the left.', 'Index 0 of the original text, which is not copied.', 'Cleaning first and then using pointers needs the extra copy again.', 'Opening a squeeze from both ends.'),
      N(3, 'Puts hi on the last character.', 'hi walks backward through the text from the right.', 'Index s.length - 1.', 'Comparing s[k] with s[n - 1 - k] fails once skipped characters shift the pairs.', 'Opening a squeeze from both ends.'),
      N(4, 'Keeps going while the pointers have not met.', 'When they meet or cross, every pair that counts has been compared.', 'Each pass moves at least one pointer inward.', 'Stopping at lo <= hi would compare the middle character with itself, harmless but useless.', 'The loop of a two-pointer palindrome check.'),
      N(5, 'Checks whether the character at lo should be ignored.', 'Spaces and punctuation do not take part in the comparison.', 'The pattern with the i flag matches a letter of either case or a digit; ! flips the result.', 'A char-code range test avoids the regular expression.', 'Skipping characters that do not count.'),
      N(6, 'Moves lo past the ignored character.', 'It has no partner to compare with.', 'lo grows by one with lo++.', 'An inner while loop could skip several at once, in the same total time.', 'Advancing the left pointer.'),
      N(7, 'Checks whether the character at hi should be ignored.', 'Only reached when lo already sits on a letter or digit.', 'Same pattern test, applied to s[hi].', 'Testing both ends in one condition would make it harder to tell which to move.', 'Skipping characters that do not count.'),
      N(8, 'Moves hi past the ignored character.', 'It has no partner to compare with.', 'hi shrinks by one with hi--.', 'Moving lo here would skip a character that counts.', 'Advancing the right pointer.'),
      N(9, 'Compares the two characters, ignoring case.', 'Both count now; a palindrome needs them to be the same.', 'Both are lower-cased before the strict comparison.', 'Comparing char codes after folding A–Z down by 32 does the same.', 'The core test of a palindrome check.'),
      N(10, 'Reports that the text is not a palindrome.', 'One mismatched pair is enough to say no.', 'Returns false straight out of the loop.', 'Counting mismatches answers a different question (how many changes).', 'Early exit on the first counterexample.'),
      N(12, 'Moves lo inward after a matching pair.', 'This pair is settled.', 'lo grows by one with lo++.', 'Moving only one pointer would compare a character with the wrong partner.', 'Advancing after a match.'),
      N(13, 'Moves hi inward after a matching pair.', 'This pair is settled.', 'hi shrinks by one with hi--.', 'Same reasoning as for lo.', 'Advancing after a match.'),
      N(16, 'Reports that the text is a palindrome.', 'The pointers met without a mismatch.', 'Returns true after the loop.', 'Text with no letters or digits also lands here: empty reads the same both ways.', 'The fall-through of a palindrome check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every pass moves at least one pointer one place inward, so at most n passes; only the two indices are stored.' },
  },
  teaching: {
    statement: 'You get a piece of text. Ignore every character that is not a letter or a digit, and treat upper and lower case as the same. Decide whether what remains reads the same from left to right as from right to left.',
    inputFormat: 's: a string of printable characters (letters, digits, spaces, punctuation).',
    outputFormat: 'true if the cleaned text is a palindrome, otherwise false.',
    intuition: 'A palindrome pairs its first character that counts with its last one, the second with the second-to-last, and so on. Two pointers can walk in from both ends, stepping over anything that does not count, and compare those pairs directly.',
    bruteForce: 'Copy the letters and digits in lower case, build the reverse of that copy, and compare: O(n) time but O(n) extra memory.',
    optimal: 'Two pointers from both ends, skipping characters that are not letters or digits and comparing the rest case-insensitively: O(n) time, O(1) extra memory.',
    edgeCases: ['A single character is always a palindrome.', 'Text with no letters or digits (" ?") cleans to the empty string, which counts as a palindrome.', 'Digits count and must match too: "ab-12" is not a palindrome.', 'Long text (up to 200,000 characters): building extra copies costs memory the pointer version avoids.'],
    mistakes: ['Forgetting that digits count, or treating punctuation as a character that counts.', 'Comparing without folding case, so "T" and "t" differ.', 'Pointer loops that skip characters without checking lo < hi, running past each other.'],
    hints: ['Which characters take part in the comparison, and which are just noise?', 'Could you compare from both ends without building a cleaned copy?'],
    interview: 'Pin down what "counts" (letters and digits only, case ignored) and what an empty cleaned string should return. Start from clean-and-reverse, then show the two-pointer version with O(1) extra memory.',
  },
  examples: [
    { name: 'Punctuation at both ends', raw: { s: '#Top spot!' }, why: 'lo skips "#", hi skips "!", the space in the middle is skipped, and the letters match ignoring case.' },
    { name: 'Digits that do not match', raw: { s: 'ab-12' }, why: 'The first pair already differs ("a" against "2"), so the answer is false.' },
    { name: 'Nothing that counts', raw: { s: ' ?' }, why: 'With no letters or digits, the cleaned text is empty and reads the same both ways: true.' },
    { name: 'One character', raw: { s: 'Z' }, why: 'The smallest input: a single character is a palindrome.' },
    { name: 'A digit in the middle', raw: { s: 'Stats 4 stats' }, why: 'Cleans to "stats4stats", which mirrors around the 4.' },
  ],
  generate(rand) {
    const half = Array.from({ length: randInt(rand, 0, 4) }, (): string => pick(rand, POOL));
    const mid = rand() < 0.5 ? [pick(rand, POOL)] : [];
    const core: string[] = [...half, ...mid, ...[...half].reverse()];
    if (core.length > 0 && rand() < 0.4) core[randInt(rand, 0, core.length - 1)] = pick(rand, POOL);
    const out: string[] = [];
    for (const ch of core) {
      if (rand() < 0.3) out.push(pick(rand, JUNK));
      out.push(rand() < 0.5 ? ch.toUpperCase() : ch.toLowerCase());
    }
    if (rand() < 0.3 || out.length === 0) out.push(pick(rand, JUNK));
    return { s: out.join('').slice(0, 20) };
  },
});
