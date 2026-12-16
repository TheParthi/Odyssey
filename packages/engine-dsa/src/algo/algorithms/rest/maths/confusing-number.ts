import { textViz } from '../../basics/kit.js';
import type { Parsed } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX = 1_000_000_000;

const header = solveNote(
  'returns true when turning n upside down gives a valid number that differs from n',
  'n',
  'A plain function: the rotation is one pass over the digits, with no state to keep between calls.',
  'Checking printed codes, labels or seven-segment readouts that may be read upside down.',
);

export const confusingNumber = problem<In, boolean>({
  id: 'confusing-number',
  title: 'Confusing Number',
  source: restCredit(503, 'Confusing Number', [
    tufPage('confusing-number', 'Confusing Number'),
    doocs(1056, 'Confusing Number'),
    leetcode('confusing-number', 1056, 'Confusing Number'),
  ]),
  family: 'math',
  catalogueIds: ['t0503'],
  fields: [{ name: 'n', label: 'n', hint: 'One whole number from 0 to 1,000,000,000, for example 1806.' }],
  limits: '0 ≤ n ≤ 10⁹, the same as the original: at most 10 digits, so every step stays visible.',
  parse(raw): Parsed<In> {
    const v = intValue(raw['n'], 'n', 0, MAX);
    if (!v.ok) return v;
    return { ok: true, input: { n: v.input } };
  },
  oracle({ n }) {
    const flip: Record<string, string> = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };
    const chars = S(n).split('').reverse();
    if (chars.some((ch) => flip[ch] === undefined)) return false;
    const turned = chars.map((ch) => flip[ch] ?? '').join('').replace(/^0+(?=.)/, '');
    return turned !== S(n);
  },
  format: (o) => S(o),
  pic(v, input) {
    const text = S(input.n);
    const hot = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < text.length ? [v['i']] : [];
    const rows = [{ label: 'n', text, hot, done: [] as number[] }];
    if (typeof v['m'] === 'number') rows.push({ label: 'm', text: S(v['m']), hot: [], done: [] });
    if (typeof v['digit'] === 'number') rows.push({ label: 'digit', text: S(v['digit']), hot: [], done: [] });
    if (typeof v['rotated'] === 'string' || typeof v['rotated'] === 'number') rows.push({ label: 'rotated', text: S(v['rotated']), hot: [], done: [] });
    return textViz(rows, 'n, the digit being turned and the upside-down number built so far');
  },
  brute: {
    name: 'Turn the text around, character by character',
    idea: 'Write n as text and walk it from the last character to the first (turning a number upside down also reverses the order). Look each character up in the list of digits that survive a half turn; if one is missing, n cannot be turned. Otherwise append its turned form, and finally compare the turned text, read as a number, with n.',
    watch: ['text', 'i', 'j', 'rotated'],
    listing: `function solve({ n }) {
  const text = String(n);
  const from = '01689';
  const to = '01986';
  let rotated = '';
  let i = 0;
  let j = 0;
  for (i = text.length - 1; i >= 0; i--) {
    j = from.indexOf(text[i]);
    if (j === -1) {
      return false;
    }
    rotated = rotated + to[j];
  }
  return Number(rotated) !== n;
}`,
    notes: [
      header,
      N(2, 'Writes n as decimal text.', 'The characters are the digits that will be turned, in order.', 'String(n) gives the digits, most significant first.', 'Peeling digits with % 10 avoids the text copy.', 'Working on a number\'s digits as characters.'),
      N(3, 'Lists the digits that still read as a digit when turned upside down.', 'Only 0, 1, 6, 8 and 9 survive a half turn; 2, 3, 4, 5 and 7 do not.', 'A short string searched with indexOf.', 'An object or array lookup is faster per digit.', 'A small lookup table stored as a string.'),
      N(4, 'Lists what each of those digits becomes, in the same order.', '6 and 9 swap, while 0, 1 and 8 stay the same.', 'Position j in to matches position j in from.', 'Two parallel strings read easily; a map from digit to digit is the alternative.', 'Parallel lookup tables.'),
      N(5, 'Starts the turned text empty.', 'It is built one character at a time below.', 'An empty string grows by concatenation.', 'Collecting characters in an array and joining once is the same in the end.', 'Building a string piece by piece.'),
      N(6, 'Declares i, the position being read.', 'Declared before the loop so each step can show it.', 'The loop below runs it from the last index down to 0.', 'A let inside the for header works the same.', 'Loop counters shown in a step-by-step trace.'),
      N(7, 'Declares j, the digit\'s place in the table.', 'Declared before the loop so each step can show it.', 'indexOf fills it in for each character.', 'Keeping it inside the loop would hide it between steps.', 'Holding a lookup result.'),
      N(8, 'Walks the text from its last character to its first.', 'A half turn puts the last digit first, so the turned number is read in reverse.', 'i starts at text.length - 1 and goes down to 0.', 'Building in normal order and reversing at the end gives the same text.', 'Reversing while transforming.'),
      N(9, 'Looks the character up in the list of turnable digits.', 'Its position says what it turns into, and -1 means it cannot be turned.', 'indexOf scans the five-character string.', 'An array indexed by the digit answers in one step.', 'Table lookup by searching.'),
      N(10, 'Checks whether the digit has no upside-down form.', 'One such digit means n is not a number when turned, so it cannot be confusing.', 'indexOf returns -1 when the character is missing.', 'Checking every digit first and building afterwards needs two passes.', 'Rejecting input early.'),
      N(11, 'Answers false: n cannot be turned upside down.', 'The rules say such an n is not a confusing number.', 'A return ends the function at once.', 'Carrying on would build a meaningless result.', 'Early exit on an invalid item.'),
      N(13, 'Appends the turned digit.', 'Read from the back, these characters form the upside-down number.', 'to[j] is the turned form; + joins it on.', 'Pushing to an array and joining once avoids repeated copying.', 'Building the transformed string.'),
      N(15, 'Answers whether the turned number differs from n.', 'A number that turns into itself (like 818) is not confusing.', 'Number(...) drops leading zeros (0019 is 19) before the comparison.', 'Comparing text would wrongly treat leading zeros as a difference.', 'Comparing a transformed value with the original.'),
    ],
    complexity: { time: 'O(d)', space: 'O(d)', reason: 'One pass over the d digits, each a lookup in a five-character table; the text copy and the turned text take O(d) characters.' },
  },
  optimal: {
    name: 'Peel digits with arithmetic, build the turned number',
    idea: 'Peel digits off the right of n with % 10. The last digit of n becomes the first digit of the turned number, so building rotated = rotated · 10 + turned digit reverses the order on its own. A ten-slot table answers each lookup at once (-1 for digits that cannot turn), and leading zeros vanish naturally because 0 · 10 + 0 is still 0.',
    watch: ['m', 'digit', 'rotated'],
    listing: `function solve({ n }) {
  const turn = [0, 1, -1, -1, -1, -1, 9, -1, 8, 6];
  let m = n;
  let rotated = 0;
  let digit = 0;
  while (m > 0) {
    digit = m % 10;
    if (turn[digit] === -1) {
      return false;
    }
    rotated = rotated * 10 + turn[digit];
    m = Math.floor(m / 10);
  }
  return rotated !== n;
}`,
    notes: [
      header,
      N(2, 'Builds a table from each digit 0–9 to its upside-down digit.', '6 and 9 swap, 0, 1 and 8 stay, and -1 marks the digits that cannot be turned.', 'The digit itself is the index, so each lookup is one step.', 'Searching a list of pairs costs a scan per digit.', 'Direct-address lookup tables.'),
      N(3, 'Copies n into m, the digits not yet turned.', 'The loop takes m apart, and n is needed for the final comparison.', 'A plain copy into a let.', 'Reusing n would lose the value to compare with.', 'Working on a copy of the input.'),
      N(4, 'Starts the turned number at 0.', 'Digits are appended to it one at a time.', 'A number, not text, so leading zeros never appear.', 'Building text needs a conversion at the end to drop leading zeros.', 'Building a number digit by digit.'),
      N(5, 'Declares digit, the digit being turned.', 'Declared before the loop so each step can show it.', 'Overwritten in each pass.', 'A const inside the loop would hide it between passes.', 'Holding the current item of a scan.'),
      N(6, 'Repeats while digits are left in m.', 'Each pass turns one digit and removes it; n = 0 skips the loop and turns into 0.', 'The loop ends when m reaches 0.', 'A for loop over a text copy is the brute-force alternative.', 'Walking a number\'s digits from the right.'),
      N(7, 'Takes the last digit of m.', 'The last digit of n becomes the first digit of the turned number.', 'm % 10 is the units digit.', 'Reading a character of a text copy works too.', 'Extracting a decimal digit.'),
      N(8, 'Checks whether this digit has no upside-down form.', 'One unturnable digit makes n not confusing.', 'The table holds -1 for 2, 3, 4, 5 and 7.', 'Checking all digits before building needs a second pass.', 'Rejecting input early.'),
      N(9, 'Answers false: n cannot be turned upside down.', 'The rules say such an n is not a confusing number.', 'A return ends the function at once.', 'Continuing would build a meaningless number.', 'Early exit on an invalid item.'),
      N(11, 'Appends the turned digit to the right of rotated.', 'Shifting left by one place and adding reverses the digit order as it goes.', 'rotated * 10 + turn[digit].', 'Collecting digits in an array and reversing it uses O(d) memory.', 'Reversing a number arithmetically.'),
      N(12, 'Drops the digit just used.', 'The next pass should see the next digit to the left.', 'Whole-number division by 10.', 'Nothing simpler removes the last digit.', 'Walking a number\'s digits from the right.'),
      N(14, 'Answers whether the turned number differs from n.', 'A number that turns into itself is not confusing.', 'A strict comparison of two numbers.', 'Comparing text would need leading zeros stripped first.', 'Comparing a transformed value with the original.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'One pass over the d digits with a constant-time table lookup each; only a few numbers are stored, no text copy.' },
  },
  teaching: {
    statement: 'Turn a whole number n upside down (a half turn). The digits 0, 1 and 8 stay the same, 6 and 9 swap, and 2, 3, 4, 5 and 7 stop being digits. The digit order also reverses, and leading zeros of the result are ignored. n is confusing when every digit survives the turn and the turned number is different from n. Return whether n is confusing.',
    inputFormat: 'n: one whole number from 0 to 1,000,000,000.',
    outputFormat: 'true when n is a confusing number, otherwise false.',
    intuition: 'Turning is a reversal plus a digit-by-digit swap. Walk the digits from the right, turn each one (or give up on a digit that cannot turn), build the reversed number, and compare it with n.',
    bruteForce: 'Work on a text copy, search a list of turnable digits for each character, build the turned text and convert it back to a number: O(d) time, O(d) memory.',
    optimal: 'Peel digits with % 10, turn each with a ten-slot table and build rotated = rotated · 10 + turned digit: O(d) time, O(1) memory.',
    edgeCases: ['n = 0 turns into 0, the same number: false.', 'A number with an unturnable digit, like 47: false.', 'Trailing zeros turn into leading zeros, which disappear: 9100 turns into 16.', 'A number that turns into itself, like 818 or 916: false.'],
    mistakes: ['Turning each digit but forgetting to reverse the order.', 'Treating 6 and 9 as staying the same instead of swapping.', 'Comparing text with leading zeros still attached.', 'Forgetting that a number equal to its turned form is not confusing.'],
    hints: ['When a sheet with 1806 written on it is turned upside down, which digit comes first?', 'How can you build a number with its digits in reverse order without using text?'],
    interview: 'Confirm the digit map, that order reverses and that leading zeros are dropped. The arithmetic reversal with a lookup table is the expected answer; the follow-up "count confusing numbers up to N" (LeetCode 1088) needs a search over turnable digits instead.',
  },
  examples: [
    { name: 'Confusing', raw: { n: '1806' }, why: 'Turned, it reads 9081, which differs from 1806: true.' },
    { name: 'Leading zeros vanish', raw: { n: '9100' }, why: 'The turned digits are 0, 0, 1, 6, which is the number 16: different, so true.' },
    { name: 'Turns into itself', raw: { n: '916' }, why: '6 → 9, 1 → 1, 9 → 6 read in reverse gives 916 again: false.' },
    { name: 'Digit that cannot turn', raw: { n: '47' }, why: '7 has no upside-down form, so the answer is false at once.' },
    { name: 'Zero', raw: { n: '0' }, why: 'The smallest input turns into 0 itself: false.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.15) return { n: S(randInt(rand, 0, 120)) };
    if (r < 0.35) return { n: S(randInt(rand, 0, MAX)) };
    const len = randInt(rand, 1, 9);
    const good = '01689';
    let text = '';
    for (let k = 0; k < len; k++) text += good.charAt(randInt(rand, 0, 4));
    if (len < 9 && rand() < 0.2) text = text + '0';
    return { n: S(Number(text)) };
  },
});
