import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** n with each digit replaced by its English word. */
function spell(n: number): string {
  return String(n)
    .split('')
    .map((d) => WORDS[Number(d)] ?? '')
    .join('');
}

const header = solveNote(
  'spells n digit by digit in English and returns how many different letters appear an odd number of times',
  'n',
  'A plain function is enough: spelling the digits and counting letters needs no class.',
  'Parity questions over text, such as checking which symbols are unpaired.',
);

function oddPic(n: number, hot: ReadonlyArray<number>, odd: unknown): Viz {
  const letters = odd instanceof Set ? [...(odd as Set<string>)].sort().join('') : '';
  return textViz([
    { label: 'digits', text: String(n) },
    { label: 'spelled', text: spell(n), hot },
    { label: 'odd now', text: letters },
  ]);
}

export const findOddCharactersOfNumber = problem<In, number>({
  id: 'find-odd-characters-of-number',
  title: 'Find Odd Characters Of Number',
  source: restCredit(1080, 'Find Odd Characters Of Number', [tufPage('find-odd-characters-of-number', 'Find Odd Characters Of Number')]),
  family: 'hashing',
  catalogueIds: ['t1080'],
  fields: [{ name: 'n', label: 'Number n', hint: 'A whole number from 1 to 999999.' }],
  limits: 'n from 1 to 999,999. (The original allows up to 1,000,000,000; six digits keep the letter-by-letter rescans of the brute force inside the step budget.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 999999);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const counts: Record<string, number> = {};
    for (const c of spell(n)) counts[c] = (counts[c] ?? 0) + 1;
    return Object.values(counts).filter((c) => c % 2 === 1).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const before = String(input.n)
      .split('')
      .slice(0, typeof v['p'] === 'number' ? v['p'] : 0)
      .map((d) => WORDS[Number(d)] ?? '')
      .join('').length;
    const hot = typeof v['c'] === 'number' ? [before + v['c']] : [];
    return oddPic(input.n, hot, v['odd']);
  },
  brute: {
    name: 'Spell it out, then count each distinct letter by rescanning',
    idea: 'Build the spelled string. For each position whose letter has not appeared earlier, count that letter by scanning the whole string, and add one to the answer when the count is odd. Every distinct letter costs a full scan.',
    watch: ['d', 's', 'odd', 'i', 'count', 'j'],
    pic(v, input) {
      const hot = [v['i'], v['j']].filter((x): x is number => typeof x === 'number');
      return textViz([
        { label: 'digits', text: String(input.n) },
        { label: 's', text: typeof v['s'] === 'string' ? v['s'] : '', hot },
      ]);
    },
    listing: `function solve({ n }) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  let s = '';
  for (const d of String(n)) {
    s += words[Number(d)];
  }
  let odd = 0;
  for (let i = 0; i < s.length; i++) {
    if (s.indexOf(s[i]) !== i) {
      continue;
    }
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
  return odd;
}`,
    notes: [
      header,
      N(2, 'Lists the English word for each digit, indexed by the digit.', 'words[d] gives the spelling of digit d directly.', 'An array of ten strings, position 0 holding "zero".', 'A map from digit characters to words would also work, just more verbosely.', 'Translating codes through a lookup table.'),
      N(3, 'Starts the spelled string s empty.', 'Each digit\'s word is appended to it in order.', 'let, because s grows digit by digit.', 'Mapping and joining in one expression is shorter but hides the steps.', 'Building a string piece by piece.'),
      N(4, 'Visits the digits of n from left to right as characters.', 'The spelling follows the digits in their written order.', 'String(n) turns the number into text and for...of yields each digit character.', 'Peeling digits with % 10 would give them right to left.', 'Walking over the digits of a number.'),
      N(5, 'Appends the word for this digit to s.', 's must hold the full spelling before letters are counted.', 'Number(d) turns the digit character into an index into words.', 'Pushing words into an array and joining also works.', 'Concatenating translated pieces.'),
      N(7, 'Starts the answer odd at zero.', 'It counts distinct letters whose total is odd.', 'let, because it grows when such a letter is found.', 'Collecting the letters in a list and taking its length is equivalent.', 'A running counter for a final answer.'),
      N(8, 'Visits each position i of the spelled string.', 'Each distinct letter is judged at its first position.', 'i runs from 0 to the last index of s.', 'Looping over the 26 letters a to z instead would also cover every letter.', 'The outer loop of a count-by-rescan solution.'),
      N(9, 'Checks whether this letter already appeared earlier in s.', 'Each distinct letter must be counted only once, at its first position.', 'indexOf returns the first position of the letter; if that is not i, this is a repeat.', 'A Set of seen letters would avoid this extra scan.', 'Skipping duplicates by comparing with the first occurrence.'),
      N(10, 'Skips this position because its letter was already judged.', 'Counting the same letter twice would double count it in the answer.', 'continue jumps straight to the next i.', 'Wrapping the rest of the body in an if would do the same with more nesting.', 'Early skip inside a loop.'),
      N(12, 'Resets count for the letter at position i.', 'Each distinct letter gets its own fresh tally.', 'count is set to 0 before the inner scan.', 'Keeping all counts in a map is the idea the faster version uses.', 'Starting a tally inside a nested loop.'),
      N(13, 'Walks over the whole spelled string with j.', 'Copies of the letter can be anywhere in s.', 'j runs from 0 to the last index.', 'Starting at i is enough because i is the first copy, but scanning all is simpler to trust.', 'Counting occurrences with a linear scan.'),
      N(14, 'Checks whether position j holds the same letter as position i.', 'Only matching letters add to this letter\'s count.', 'A strict comparison of two one-letter strings.', 'Comparing character codes works the same way.', 'Matching items during a counting scan.'),
      N(15, 'Adds one to this letter\'s count.', 'Another copy of the letter has been found.', 'The ++ operator raises count by one.', 'count += 1 spells out the same step.', 'Tallying matches.'),
      N(18, 'Checks whether the letter occurs an odd number of times.', 'Only odd totals are counted in the answer.', 'The remainder after dividing by 2 is 1 exactly for odd numbers.', 'Testing (count & 1) === 1 is the bitwise way to ask the same.', 'Testing whether a count is odd or even.'),
      N(19, 'Adds one to the answer for this letter.', 'This distinct letter has an odd total.', 'The ++ operator raises odd by one.', 'odd += 1 would read the same.', 'Counting items that pass a test.'),
      N(22, 'Returns how many distinct letters had an odd count.', 'Every distinct letter has been judged once.', 'odd holds the final tally.', 'Returning the letters themselves would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(L²)', space: 'O(L)', reason: 'L is the spelled length (at most 5 letters per digit); each distinct letter triggers a scan of all L letters, plus an indexOf scan per position.' },
  },
  optimal: {
    name: 'Flip letters in and out of a set',
    idea: 'Keep a set of letters seen an odd number of times so far. Each new copy of a letter flips its parity: remove it if present, add it if absent. After the last letter, the set holds exactly the odd letters, so its size is the answer.',
    watch: ['p', 'd', 'w', 'c', 'odd'],
    listing: `function solve({ n }) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const digits = String(n);
  const odd = new Set();
  for (let p = 0; p < digits.length; p++) {
    const d = Number(digits[p]);
    const w = words[d];
    for (let c = 0; c < w.length; c++) {
      if (odd.has(w[c])) {
        odd.delete(w[c]);
      } else {
        odd.add(w[c]);
      }
    }
  }
  return odd.size;
}`,
    notes: [
      header,
      N(2, 'Lists the English word for each digit, indexed by the digit.', 'words[d] gives the spelling of digit d in one lookup.', 'An array of ten strings, position 0 holding "zero".', 'A switch on the digit would be longer and harder to scan.', 'Translating codes through a lookup table.'),
      N(3, 'Turns n into its digit characters.', 'The digits are read left to right, in written order.', 'String(n) gives the decimal text of the number.', 'Peeling digits with % 10 gives the same digits in reverse, which also works since order does not affect counts.', 'Getting the digits of a number as text.'),
      N(4, 'Creates the set odd of letters seen an odd number of times.', 'Only the parity of each count matters, not the count itself.', 'new Set() starts empty: every letter has been seen zero (even) times.', 'A 26-bit number toggled with XOR stores the same parities in one integer.', 'Tracking parity by membership.'),
      N(5, 'Visits each digit position p.', 'Every digit contributes the letters of its word.', 'p runs from 0 to the last digit.', 'for...of over the digit string reads the same without an index.', 'The outer loop over digits.'),
      N(6, 'Reads the digit at position p as a number d.', 'The digit is used as an index into words.', 'Number turns the digit character into 0–9.', 'Subtracting the code of "0" does the same conversion.', 'Converting a digit character to its value.'),
      N(7, 'Looks up the word w for digit d.', 'Its letters are what gets counted; the spelled string is never built.', 'An array lookup by index.', 'Building the whole spelled string first costs extra memory for no gain.', 'Streaming pieces instead of concatenating them.'),
      N(8, 'Visits each letter of the word w.', 'Every single copy of a letter flips that letter\'s parity.', 'c runs over the positions of w.', 'for...of over w reads the letters without an index.', 'The inner loop over a word\'s letters.'),
      N(9, 'Checks whether this letter is currently in the odd set.', 'If it is, one more copy makes its total even; if not, it becomes odd.', 'Set.has answers in constant time.', 'A counts map plus a final parity test works too, with one more pass.', 'Toggling membership based on presence.'),
      N(10, 'Removes the letter: its count just became even.', 'Letters with even totals must not be in the answer.', 'Set.delete removes it in constant time.', 'Storing a true/false flag per letter would need a second pass to count.', 'Flipping parity from odd to even.'),
      N(12, 'Adds the letter: its count just became odd.', 'Letters with odd totals are exactly what the answer counts.', 'Set.add inserts it in constant time.', 'An XOR on a bitmask would flip the same bit either way.', 'Flipping parity from even to odd.'),
      N(16, 'Returns how many letters are left in the set.', 'The set holds exactly the letters with odd totals.', 'size is kept by the Set, so reading it is constant time.', 'Counting with a loop over a counts map gives the same number.', 'Reading the answer straight off a data structure.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'Each of the d digits adds at most 5 letters, each handled in constant time; the set never holds more than 26 letters.' },
  },
  teaching: {
    statement: 'Given a positive whole number n, write each of its digits as its English word (0 → "zero", 1 → "one", … 9 → "nine") and join the words in order into one string. Return how many different letters appear an odd number of times in that string.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'One whole number: the count of distinct letters with an odd number of occurrences.',
    intuition: 'Only the parity of each letter\'s count matters. Every copy of a letter flips its parity, so a set that gains a letter on odd and loses it on even ends up holding exactly the odd letters.',
    bruteForce: 'Build the spelled string and, for each distinct letter, rescan the whole string to count it: O(L²) for spelled length L.',
    optimal: 'Walk the letters of each digit\'s word once, toggling them in a set (or a 26-bit mask); the answer is the set\'s size. O(number of digits) time, O(1) memory.',
    edgeCases: ['n = 1 → "one" has three different letters once each: answer 3.', 'A repeated digit, e.g. 11 → "oneone": every letter appears twice, so the answer is 0.', 'Large n up to 10⁹ → at most 10 digits and 50 letters, so the work stays tiny.'],
    mistakes: ['Counting letters with odd counts but forgetting to count each letter once (counting positions instead).', 'Spelling digits right to left after peeling with % 10 — harmless here, but wrong in any order-sensitive variant.', 'Counting digits rather than the letters of their words.'],
    hints: ['Do you need the exact count of each letter, or only whether it is odd?', 'What happens to a letter\'s parity each time one more copy appears?'],
    interview: 'Confirm the spellings and that the answer counts distinct letters. Mention the count map, then the parity toggle with a set or a bitmask and popcount.',
  },
  examples: [
    { name: 'Single digit seven', raw: { n: '7' }, why: '"seven" has e twice and s, v, n once each, so three letters are odd.' },
    { name: 'Repeated digit cancels out', raw: { n: '11' }, why: '"oneone" has every letter exactly twice, so no letter is odd: 0.' },
    { name: 'Smallest n', raw: { n: '1' }, why: '"one" has o, n, e once each: 3.' },
    { name: 'Mixed digits', raw: { n: '908' }, why: '"ninezeroeight" mixes repeats across words: n and i appear twice (even), e three times (odd); the answer is 7.' },
  ],
  generate(rand) {
    const digits = randInt(rand, 1, 6);
    const lo = digits === 1 ? 1 : 10 ** (digits - 1);
    return { n: S(randInt(rand, lo, 10 ** digits - 1)) };
  },
});
