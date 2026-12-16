import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly num: number;
}

const MAX_NUM = 150;
const WIDTH = 8;

const header = solveNote(
  'returns the code string for num under the "binary of num + 1 without its leading 1" scheme',
  'num',
  'A plain function; the code is built in a string or an array of digits.',
  'Bijective numbering: listing every binary string by length, then by value.',
);

function bitsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows: { label: string; value: number }[] = [{ label: `num + 1 = ${S(input.num + 1)}`, value: input.num + 1 }];
  let hot: number | null = null;
  if (typeof v['v'] === 'number') {
    const code = typeof v['code'] === 'string' ? v['code'] : '';
    rows.push({ label: `still to read: v = ${S(v['v'])}; code so far "${code}"`, value: v['v'] });
    hot = 1;
  }
  return { kind: 'bits', width: WIDTH, rows, hot };
}

function codePic(v: Readonly<Record<string, unknown>>): Viz {
  const code = nums(v['code']);
  const k = v['k'];
  const marks: Record<string, number> = {};
  if (typeof k === 'number' && k >= 0 && k < code.length) marks['k'] = k;
  return arrayViz(code, { marks, highlight: Object.values(marks) });
}

export const encodeNumber = problem<In, string>({
  id: 'encode-number',
  title: 'Encode Number',
  source: restCredit(636, 'Encode Number', [tufPage('encode-number', 'Encode Number'), doocs(1256, 'Encode Number'), leetcode('encode-number', 1256, 'Encode Number')]),
  family: 'bits',
  catalogueIds: ['t0636'],
  fields: [{ name: 'num', label: 'num', hint: `A whole number from 0 to ${S(MAX_NUM)}.` }],
  limits: `num from 0 to ${S(MAX_NUM)}. (The original allows up to 10^9; ${S(MAX_NUM)} keeps the count-through-every-code method short enough to watch.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['num'], 'num', 0, MAX_NUM);
    if (!n.ok) return n;
    return { ok: true, input: { num: n.input } };
  },
  oracle({ num }) {
    return (num + 1).toString(2).slice(1);
  },
  format: (o) => JSON.stringify(o),
  pic: bitsPic,
  brute: {
    name: 'Count through the codes in order',
    idea: 'The codes run "", "0", "1", "00", "01", "10", "11", "000", … : shortest first, then in binary order. Start from the empty code and step to the next code num times, adding one in binary and growing by a digit whenever all digits were 1.',
    watch: ['i', 'k', 'code'],
    pic: codePic,
    listing: `function solve({ num }) {
  const code = [];
  let i = 0;
  let k = 0;
  for (i = 0; i < num; i++) {
    k = code.length - 1;
    while (k >= 0 && code[k] === 1) {
      code[k] = 0;
      k--;
    }
    if (k < 0) {
      code.unshift(0);
    } else {
      code[k] = 1;
    }
  }
  return code.join('');
}`,
    notes: [
      header,
      N(2, 'Starts with the empty code, the code of 0.', 'Number 0 is encoded as the empty string, the first code in the order.', 'An empty array of digits.', 'A string would need rebuilding on every change; an array lets single digits flip.', 'Building the first item of an enumeration.'),
      N(3, 'Declares i, how many codes have been stepped past.', 'After i steps the array holds the code of i.', 'It is declared before the loop so the trace can show it.', 'A while loop with a counter would read the same.', 'Counting steps of an enumeration.'),
      N(4, 'Declares k, the digit position being changed.', 'Adding one in binary works from the rightmost digit leftward.', 'Declared once and reset on every step.', 'Declaring it inside the loop would hide it between steps.', 'A cursor for carry propagation.'),
      N(5, 'Steps to the next code, num times.', 'The code of num is the num-th code after the empty one.', 'i runs from 0 up to num - 1.', 'Jumping straight to the answer is what the optimal method does.', 'Walking an enumeration to a target position.'),
      N(6, 'Puts k on the rightmost digit.', 'Binary +1 starts at the lowest digit.', 'code.length - 1 is -1 when the code is empty.', 'Reversing the array to work from index 0 would add copying.', 'Starting a carry from the right.'),
      N(7, 'Moves left over trailing 1s.', 'Each trailing 1 becomes 0 and passes the carry on.', 'k >= 0 is tested first so code[-1] is never read.', 'Checking code[k] alone would read past the left end.', 'Carry propagation in binary increment.'),
      N(8, 'Turns this 1 into 0.', '1 + 1 is 0 with a carry to the left.', 'A plain assignment at position k.', 'Flipping with ^ 1 works too, but the value is known to be 1.', 'Clearing trailing ones.'),
      N(9, 'Moves the carry one digit left.', 'The next digit to the left receives the carry.', 'k drops by one position.', 'Nothing simpler moves the cursor.', 'Walking a carry leftward.'),
      N(11, 'Checks whether every digit was 1 (the carry fell off the left).', 'After the last code of a length comes the first code of the next length.', 'k < 0 means the while loop cleared every digit.', 'Comparing against a stored "all ones" string is slower and wordier.', 'Detecting overflow of a fixed-width counter.'),
      N(12, 'Adds one more 0 at the front.', 'The code grows to the next length and starts at all zeros, not at 1 followed by zeros.', 'unshift puts a 0 at index 0.', 'Putting a 1 in front would copy ordinary binary, which is a different order.', 'The bijective-numbering twist on binary counting.'),
      N(14, 'Turns the first 0 found into 1.', 'That digit absorbs the carry, so the increment is done.', 'A plain assignment at position k.', 'Adding 1 to the digit gives the same 1.', 'Finishing a binary increment.'),
      N(17, 'Returns the code as a string of digits.', 'After num steps the array holds the code of num.', 'join(\'\') glues the digits with no separator.', 'Returning the array would not match the expected string.', 'Turning a digit array back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(log n)', reason: 'num steps, each an amortised constant number of digit changes (as with any binary counter); the code holds about log2(num) digits.' },
  },
  optimal: {
    name: 'Binary of num + 1, leading 1 dropped',
    idea: 'There are 2^L codes of length L, and codes of length L start right after 2^L - 1 shorter ones. So num + 1 written in binary is a 1 followed by exactly the code of num. Read the bits of num + 1 from the lowest up, and stop before the top 1.',
    watch: ['v', 'code'],
    listing: `function solve({ num }) {
  let v = num + 1;
  let code = '';
  while (v > 1) {
    code = String(v % 2) + code;
    v = Math.floor(v / 2);
  }
  return code;
}`,
    notes: [
      header,
      N(2, 'Shifts the number up by one, v = num + 1.', 'Codes of length L occupy the numbers 2^L - 1 to 2^(L+1) - 2; adding one moves that block to 2^L to 2^(L+1) - 1, the L+1-bit numbers.', 'A single addition before reading bits.', 'Counting codes by length first is the slower route.', 'Bijective base-2: shift by one, then read binary.'),
      N(3, 'Starts the code as an empty string.', 'Bits are prepended as they are read from the low end.', 'An empty string grows from the right end leftward.', 'Collecting into an array and reversing works equally well.', 'Building a binary string from the lowest bit.'),
      N(4, 'Reads bits while more than the leading 1 remains.', 'The leading 1 of num + 1 is not part of the code, so the loop stops when only it is left.', 'v > 1 is false exactly when v has been reduced to that single 1.', 'Converting fully with toString(2) and slicing off the first character does the same in one call.', 'Peeling bits off the low end.'),
      N(5, 'Puts the lowest bit of v in front of the code.', 'Bits come out lowest first, so each new one belongs on the left.', 'v % 2 is the lowest bit; String turns it into "0" or "1".', 'v & 1 gives the same bit but is limited to 32-bit values in JavaScript.', 'Extracting binary digits.'),
      N(6, 'Drops the lowest bit of v.', 'The next bit up becomes the lowest one.', 'Math.floor(v / 2) halves and rounds down.', 'v >> 1 works for small values but overflows past 2^31.', 'Shifting right without 32-bit limits.'),
      N(8, 'Returns the code.', 'Every bit except the leading 1 of num + 1 has been copied.', 'For num = 0 the loop never ran and the code is empty.', 'Trimming leading zeros would be wrong: zeros at the front are part of the code.', 'The end of a base conversion.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(log n)', reason: 'One pass per bit of num + 1, about log2(num) passes; the code string holds that many characters.' },
  },
  teaching: {
    statement: 'Numbers are encoded as binary strings in a fixed order: 0 gets the empty string, then 1 and 2 get "0" and "1", then 3 to 6 get "00", "01", "10", "11", and so on — all codes of one length in binary order before any longer code. Given num, return its code.',
    inputFormat: 'num: one whole number from 0 (here up to 150; the original allows up to 10^9).',
    outputFormat: 'One string of 0s and 1s (possibly empty): the code of num, shown in quotes.',
    intuition: 'Count how many codes are shorter than length L: 1 + 2 + … + 2^(L-1) = 2^L - 1. So the codes of length L belong to num from 2^L - 1 to 2^(L+1) - 2. Adding one maps that range exactly onto the (L+1)-bit numbers, whose binary form is a 1 followed by the code.',
    bruteForce: 'Start from the empty code and step to the next code num times, like a binary counter that grows by a 0 when it overflows: O(num) steps.',
    optimal: 'Write num + 1 in binary and drop its leading 1: O(log num) time and space.',
    edgeCases: ['num = 0 → the empty string.', 'num = 2^L - 1 (such as 7) → a code of all zeros ("000"), the first of a new length.', 'num = 2^(L+1) - 2 (such as 6) → a code of all ones, the last of its length.'],
    mistakes: ['Returning ordinary binary of num, which loses codes with leading zeros.', 'Trimming leading zeros from the result.', 'Forgetting the empty string for 0.', 'Using >> or & on values above 2^31 in JavaScript.'],
    hints: ['How many codes are there of each length, and how many come before the first code of length 3?', 'Write num + 1 in binary for a few small num and compare with the codes.'],
    interview: 'Guess the rule from the first few codes, then justify it by counting codes per length. Mention the step-by-step counter as the baseline, and the one-line answer (num + 1 in binary without its first digit).',
  },
  examples: [
    { name: 'Zero', raw: { num: '0' }, why: 'The first code is the empty string; the loop never runs.' },
    { name: 'Last code of length 2', raw: { num: '6' }, why: 'num + 1 = 7 = 111, so the code is "11"; the counter grows twice on the way.' },
    { name: 'First code of length 4', raw: { num: '15' }, why: 'num + 1 = 16 = 10000, so the code is four zeros.' },
    { name: 'Mixed digits', raw: { num: '41' }, why: 'num + 1 = 42 = 101010, so the code is "01010", with a leading zero kept.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.2) return { num: S(Math.max(0, 2 ** randInt(rand, 0, 7) - randInt(rand, 1, 2))) };
    if (r < 0.35) return { num: S(randInt(rand, 0, 4)) };
    return { num: S(randInt(rand, 0, MAX_NUM)) };
  },
});
