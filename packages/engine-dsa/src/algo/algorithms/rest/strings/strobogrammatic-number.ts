import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly num: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns true when num reads the same after turning it upside down',
  'num',
  'A plain function fits: one digit string goes in and one yes/no answer comes out.',
  'Display and label design: will a number printed on a tile still read correctly if the tile is flipped?',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const inside = (k: number | null, len: number): number[] => (k !== null && k >= 0 && k < len ? [k] : []);

/** Brute force: the digit being turned, and the turned string growing underneath. */
function turnPic(v: Vars, input: In): Viz {
  const rotated = typeof v['rotated'] === 'string' ? v['rotated'] : '';
  return textViz(
    [
      { label: 'num', text: input.num, hot: inside(at(v['k']), input.num.length) },
      { label: 'turned', text: rotated, hot: rotated.length > 0 ? [rotated.length - 1] : [] },
    ],
    'the digit being turned and its upside-down partner are lit',
  );
}

/** Optimal: the two ends being compared. */
function endsPic(v: Vars, input: In): Viz {
  const lo = at(v['lo']);
  const hi = at(v['hi']);
  const done: number[] = [];
  if (lo !== null && hi !== null) for (let k = 0; k < input.num.length; k++) if (k < lo || k > hi) done.push(k);
  return textViz([{ label: 'num', text: input.num, hot: [...inside(lo, input.num.length), ...inside(hi, input.num.length)], done }], 'lo and hi are lit; pairs already checked are marked done');
}

export const strobogrammaticNumber = problem<In, boolean>({
  id: 'strobogrammatic-number',
  title: 'Strobogrammatic Number',
  source: restCredit(501, 'Strobogrammatic Number', [
    tufPage('strobogrammatic-number', 'Strobogrammatic Number'),
    doocs(246, 'Strobogrammatic Number'),
    leetcode('strobogrammatic-number', 246, 'Strobogrammatic Number'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0501'],
  fields: [{ name: 'num', label: 'Number', hint: `Digits 0–9, 1 to ${S(MAX_LEN)} of them, no leading zero (except the number 0 itself).` }],
  limits: `1–${S(MAX_LEN)} digits, no leading zeros. (The original allows 50 digits; twelve keeps both ends on screen.)`,
  parse(raw): Parsed<In> {
    const n = word(raw['num'], 'num', { min: 1, max: MAX_LEN, alphabet: /^[0-9]+$/, describe: 'digits 0–9' });
    if (!n.ok) return n;
    if (n.input.length > 1 && n.input.startsWith('0')) return err('num', 'A number may not start with 0 (only the number 0 itself may).');
    return { ok: true, input: { num: n.input } };
  },
  oracle({ num }) {
    const flips = new Map<string, string>([
      ['0', '0'],
      ['1', '1'],
      ['6', '9'],
      ['8', '8'],
      ['9', '6'],
    ]);
    const turned = num
      .split('')
      .map((d) => flips.get(d) ?? 'x')
      .reverse()
      .join('');
    return turned === num;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: endsPic,
  brute: {
    name: 'Turn the whole number, then compare',
    idea: 'Build the upside-down number in full: read the digits from the last to the first and replace each by its turned shape (0, 1 and 8 stay, 6 and 9 swap). A digit with no turned shape fails at once. Then compare the result with the original.',
    watch: ['turn', 'rotated', 'k', 'd'],
    pic: turnPic,
    listing: `function solve({ num }) {
  const turn = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };
  let rotated = '';
  for (let k = num.length - 1; k >= 0; k--) {
    const d = num[k];
    if (!(d in turn)) {
      return false;
    }
    rotated += turn[d];
  }
  return rotated === num;
}`,
    notes: [
      header,
      N(2, 'Lists each digit that survives turning, with what it becomes.', '0, 1 and 8 look the same upside down, 6 and 9 become each other, and the rest become nothing readable.', 'A small object maps digit text to digit text.', 'A switch or a chain of ifs says the same but is longer.', 'A lookup table for a fixed set of symbols.'),
      N(3, 'Starts the turned number as an empty string.', 'It will be built one digit at a time.', 'Appending to a string; at most twelve characters here.', 'An array joined at the end is the usual choice for long strings.', 'Building a transformed copy of a string.'),
      N(4, 'Reads num from the last digit to the first, k.', 'Turning the number upside down also reverses the order: the last digit ends up first.', 'k counts down from num.length - 1 to 0.', 'Mapping left to right and reversing afterwards does the same in two passes.', 'Walking a string backwards.'),
      N(5, 'Takes the digit at k, d.', 'Naming it keeps the next two lines short.', 'num[k] is a one-character string.', 'charAt(k) gives the same value.', 'Reading the next character.'),
      N(6, 'Checks whether d has an upside-down shape.', 'A 2, 3, 4, 5 or 7 turned over is not a digit at all.', 'The in operator asks whether the key exists in the table.', 'turn[d] === undefined says the same thing.', 'Validating a symbol against a table.'),
      N(7, 'Returns false: a digit cannot be turned.', 'One unreadable digit spoils the whole number.', 'The function stops at once.', 'Writing a placeholder and comparing later also gives false, with more work.', 'Failing fast on an invalid symbol.'),
      N(9, 'Appends the turned shape of d.', 'Its partner goes into the next place of the turned number.', 'turn[d] looks the partner up.', 'Pushing into an array and joining later suits long strings.', 'Building a transformed copy.'),
      N(11, 'Returns whether the turned number equals the original.', 'The number is strobogrammatic exactly when flipping it changes nothing.', 'A plain string comparison.', 'Comparing digit by digit gives the same answer.', 'Checking a transformation for a fixed point.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each digit is turned once and the two strings are compared once; the turned copy takes n characters of memory.' },
  },
  optimal: {
    name: 'Compare turned partners from both ends',
    idea: 'After turning, the first digit lands where the last one was. So the number is strobogrammatic when every digit at lo turns into the digit at the mirrored position hi. Walk lo and hi inward and check each pair, without building any copy. The middle digit of an odd length pairs with itself.',
    watch: ['turn', 'lo', 'hi'],
    listing: `function solve({ num }) {
  const turn = { '0': '0', '1': '1', '6': '9', '8': '8', '9': '6' };
  let lo = 0;
  let hi = num.length - 1;
  while (lo <= hi) {
    if (turn[num[lo]] !== num[hi]) {
      return false;
    }
    lo++;
    hi--;
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Lists each digit that survives turning, with what it becomes.', 'The check needs the turned shape of a digit in one step.', 'A missing key gives undefined, which never equals a digit, so bad digits fail on their own.', 'A switch statement says the same at greater length.', 'A lookup table for a fixed set of symbols.'),
      N(3, 'Puts lo on the first digit.', 'lo walks right, checking the left half.', 'lo = 0, the leftmost index of num.', 'One index plus n - 1 - lo for its partner works too.', 'Opening a squeeze from both ends.'),
      N(4, 'Puts hi on the last digit.', 'hi walks left, holding the partner of lo.', 'The last index of num.', 'Computing the partner each time avoids this variable.', 'Opening a squeeze from both ends.'),
      N(5, 'Continues while lo has not passed hi.', 'lo == hi is the middle digit of an odd length, and it must be checked too.', 'Using <= rather than < keeps the middle digit in.', 'Stopping at lo < hi would accept a lone 6 or 9 in the middle.', 'The squeeze loop, including the centre.'),
      N(6, 'Checks whether the turned digit at lo differs from the digit at hi.', 'After turning, num[lo] lands at position hi, so it must become num[hi].', 'turn[num[lo]] is undefined for 2, 3, 4, 5, 7, which never equals a digit.', 'A separate validity check per digit would repeat the table lookup.', 'Comparing mirrored pairs under a mapping.'),
      N(7, 'Returns false: this pair breaks the rotation.', 'One wrong pair is enough to change the number when turned.', 'The function stops at once.', 'Counting bad pairs would be needless work.', 'Failing at the first counterexample.'),
      N(9, 'Moves lo one step right.', 'The pair at lo and hi is settled.', 'lo++ steps to the next digit from the left.', 'A for loop over lo with hi computed would do the same.', 'Advancing the left pointer of a squeeze.'),
      N(10, 'Moves hi one step left.', 'Its partner moves inward too.', 'hi-- steps to the next digit from the right.', 'Same as above, kept on its own line.', 'Advancing the right pointer of a squeeze.'),
      N(12, 'Returns true: every mirrored pair turns into its partner.', 'The pointers met, so the whole number was checked.', 'Reached only when no pair failed.', 'Returning a flag set in the loop says the same with more code.', 'Confirming after a full check.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pair is checked once, about n/2 checks in all; only two indices and a fixed five-entry table are stored.' },
  },
  teaching: {
    statement: 'A number is strobogrammatic when turning it upside down (a half turn) leaves the very same number. Only 0, 1 and 8 keep their shape, while 6 and 9 turn into each other; any other digit is unreadable upside down. Given num as a string of digits, decide whether it is strobogrammatic.',
    inputFormat: 'num: a string of digits with no leading zero (the number 0 itself is allowed).',
    outputFormat: 'true if num reads the same after a half turn, otherwise false.',
    intuition: 'A half turn does two things at once: it reverses the order of the digits and replaces each digit by its upside-down shape. So the first digit, turned, must equal the last digit, the second must match the second-to-last, and so on into the middle.',
    bruteForce: 'Build the turned number from the last digit backwards, failing on any unturnable digit, and compare it with num: O(n) time and O(n) memory.',
    optimal: 'Squeeze two pointers inward and check that each digit turns into its mirrored partner: O(n) time, O(1) memory.',
    edgeCases: ['A single digit → true only for 0, 1 and 8.', 'An odd length → the middle digit must map to itself, so a 6 or 9 there fails.', 'Any of 2, 3, 4, 5, 7 anywhere → false.', '69 and 96 are true, but 66 and 99 are false.'],
    mistakes: ['Checking only that the digits are turnable, forgetting the order reverses.', 'Stopping the squeeze at lo < hi, which never checks the middle digit.', 'Mapping 6 to 6 and 9 to 9 as if the number were a mirror image.'],
    hints: ['Where does the first digit end up after a half turn?', 'Which digit must the last one be if the first one is 6?'],
    interview: 'Make the rotation rule explicit (0, 1, 8 fixed; 6 and 9 swap). Start with building the turned string, then move to the two-pointer check with O(1) memory; mention the follow-ups that generate all such numbers of a length.',
  },
  examples: [
    { name: 'Six and nine swap', raw: { num: '6889' }, why: 'The outer pair 6 and 9 turn into each other and the inner 8s keep their shape: true.' },
    { name: 'Odd length with a valid middle', raw: { num: '818' }, why: 'The middle 1 pairs with itself and survives turning: true.' },
    { name: 'Unturnable digit', raw: { num: '25' }, why: 'A 5 (and a 2) has no upside-down digit, so the number fails at once: false.' },
    { name: 'Right digits, wrong pairing', raw: { num: '6996' }, why: 'Every digit can be turned, but the outer 6 becomes 9, not the 6 at the other end: false.' },
    { name: 'The number zero', raw: { num: '0' }, why: 'The smallest input: a single 0 looks the same upside down, so true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const digits: string[] = [];
    if (rand() < 0.5) {
      const pairs: ReadonlyArray<readonly [string, string]> = [
        ['1', '1'],
        ['6', '9'],
        ['8', '8'],
        ['9', '6'],
        ['0', '0'],
      ];
      const self = ['0', '1', '8'];
      const left: string[] = [];
      const right: string[] = [];
      for (let k = 0; k < Math.floor(n / 2); k++) {
        const p = pairs[randInt(rand, 0, k === 0 ? 3 : 4)] ?? (['1', '1'] as const);
        left.push(p[0]);
        right.unshift(p[1]);
      }
      const mid = n % 2 === 1 ? [self[randInt(rand, 0, 2)] ?? '1'] : [];
      digits.push(...left, ...mid, ...right);
      if (rand() < 0.3) digits[randInt(rand, 0, digits.length - 1)] = S(randInt(rand, 1, 9));
    } else {
      for (let k = 0; k < n; k++) digits.push(S(randInt(rand, 0, 9)));
    }
    if (digits.length > 1 && digits[0] === '0') digits[0] = '1';
    return { num: digits.join('') };
  },
});
