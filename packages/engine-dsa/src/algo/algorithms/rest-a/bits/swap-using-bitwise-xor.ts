import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const LIMIT = 100;

const header = solveNote(
  'exchanges the two values and returns them as [new a, new b]',
  'a and b',
  'A plain function; the swap itself is three assignments, so no helper is needed.',
  'Exchanging two registers or two array cells when no spare slot is available.',
);

/** The low 8 bits of a value (two's complement), so negative numbers show their real bit pattern. */
const low8 = (x: number): number => x & 0xff;

function bitsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const x = typeof v['x'] === 'number' ? v['x'] : input.a;
  const y = typeof v['y'] === 'number' ? v['y'] : input.b;
  const rows: Array<{ readonly label: string; readonly value: number }> = [
    { label: `x = ${S(x)}`, value: low8(x) },
    { label: `y = ${S(y)}`, value: low8(y) },
  ];
  if (typeof v['temp'] === 'number') rows.push({ label: `temp = ${S(v['temp'])}`, value: low8(v['temp']) });
  return { kind: 'bits', width: 8, rows, hot: null };
}

export const swapUsingBitwiseXor = problem<In, [number, number]>({
  id: 'swap-using-bitwise-xor',
  title: 'Swap Using Bitwise XOR',
  source: restCredit(1178, 'Swap Using Bitwise XOR', [tufPage('variable-exchange-3', 'Swap Using Bitwise XOR')]),
  family: 'bits',
  catalogueIds: ['t1178'],
  fields: [
    { name: 'a', label: 'a', hint: `A whole number from -${S(LIMIT)} to ${S(LIMIT)}.` },
    { name: 'b', label: 'b', hint: `A whole number from -${S(LIMIT)} to ${S(LIMIT)}.` },
  ],
  limits: `a and b are whole numbers from -${S(LIMIT)} to ${S(LIMIT)} (the original limits). The picture shows the lowest 8 bits of each value in two's complement.`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -LIMIT, LIMIT);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -LIMIT, LIMIT);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const pair: [number, number] = [b, a];
    return pair;
  },
  format: (o) => `a = ${S(o[0])}, b = ${S(o[1])}`,
  pic: bitsPic,
  brute: {
    name: 'Swap through a spare variable',
    idea: 'Copy x into a spare variable temp, overwrite x with y, then put the saved copy into y. It always works and is what real code should do, but the task forbids the extra variable.',
    watch: ['x', 'y', 'temp'],
    listing: `function solve({ a, b }) {
  let x = a;
  let y = b;
  const temp = x;
  x = y;
  y = temp;
  return [x, y];
}`,
    notes: [
      header,
      N(2, 'Copies a into the working variable x.', 'The swap changes its variables; working copies keep the input object untouched.', 'A plain assignment of a number, which is copied by value.', 'Swapping the destructured names directly would also work in JavaScript.', 'Mirroring a function that receives two variables by reference.'),
      N(3, 'Copies b into the working variable y.', 'y is the second slot that has to end up holding the old x.', 'A plain assignment of a number, copied by value.', 'Destructuring [x, y] = [b, a] would do the whole swap at once, hiding the idea.', 'Setting up the two slots of a swap.'),
      N(4, 'Saves the old value of x in temp.', 'The next line overwrites x, so its old value must be kept somewhere first.', 'temp receives a copy of the number in x.', 'Saving y instead works too if the next two lines are mirrored.', 'The classic three-step swap with a spare variable.'),
      N(5, 'Overwrites x with the value of y.', 'x must end up holding the old y; the old x is safe in temp.', 'A plain assignment; x now equals y.', 'Doing this before saving x would lose the old x for good.', 'The middle step of a three-step swap.'),
      N(6, 'Puts the saved old x into y.', 'y must end up holding the old x, which only temp still has.', 'A plain assignment from temp.', 'Reading x here would give the new value, so the swap would fail.', 'The last step of a three-step swap.'),
      N(7, 'Returns the swapped pair [x, y].', 'The caller prints a and b after the swap; returning both shows the result.', 'An array literal with x first and y second.', 'Returning an object { a, b } would carry the same information.', 'Ending a function that stands in for in-place changes.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three assignments regardless of the values; one extra variable, temp, is used.' },
  },
  better: {
    name: 'Swap with addition and subtraction',
    idea: 'Store the sum x + y in x. Then sum minus y is the old x, which goes into y, and sum minus the new y is the old y, which goes into x. No spare variable, but the sum can overflow in fixed-size integers.',
    watch: ['x', 'y'],
    listing: `function solve({ a, b }) {
  let x = a;
  let y = b;
  x = x + y;
  y = x - y;
  x = x - y;
  return [x, y];
}`,
    notes: [
      header,
      N(2, 'Copies a into the working variable x.', 'The swap rewrites its variables; working copies keep the input unchanged.', 'A plain assignment of a number, copied by value.', 'Working on the destructured names directly would also work here.', 'Setting up the two slots of a swap.'),
      N(3, 'Copies b into the working variable y.', 'y is the second slot that has to end up with the old x.', 'A plain assignment of a number, copied by value.', 'Destructuring [x, y] = [b, a] would hide the arithmetic idea.', 'Setting up the two slots of a swap.'),
      N(4, 'Stores the sum of both values in x.', 'The sum remembers both numbers at once, so neither is lost when one slot is reused.', 'x becomes old x + old y; y still holds old y.', 'Storing the difference x - y instead also works with matching later steps.', 'Packing two values into one slot with arithmetic.'),
      N(5, 'Recovers the old x into y.', 'The sum minus old y leaves old x, which is what y must hold.', 'x - y is (old x + old y) - old y.', 'Using a temp would be clearer; this version shows it can be avoided.', 'Unpacking one value from a stored sum.'),
      N(6, 'Recovers the old y into x.', 'The sum minus the new y (old x) leaves old y, which x must hold.', 'x - y is (old x + old y) - old x.', 'Writing y = x - y here instead would undo the previous step.', 'Finishing an arithmetic swap.'),
      N(7, 'Returns the swapped pair [x, y].', 'The caller prints a and b after the swap; returning both shows the result.', 'An array literal with x first and y second.', 'Returning an object { a, b } would carry the same information.', 'Ending a function that stands in for in-place changes.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three arithmetic assignments whatever the values; no extra variable, but the sum may overflow fixed-size integers.' },
  },
  optimal: {
    name: 'Swap with three XORs',
    idea: 'XOR is its own inverse: (p ^ q) ^ q = p. Store x ^ y in x; XOR that with y to get the old x into y; XOR it with the new y to get the old y into x. Each bit is handled separately, so nothing can overflow.',
    watch: ['x', 'y'],
    listing: `function solve({ a, b }) {
  let x = a;
  let y = b;
  x = x ^ y;
  y = x ^ y;
  x = x ^ y;
  return [x, y];
}`,
    notes: [
      header,
      N(2, 'Copies a into the working variable x.', 'The swap rewrites its variables; working copies keep the input unchanged.', 'A plain assignment of a number, copied by value.', 'Working on the destructured names directly would also work here.', 'Setting up the two slots of a swap.'),
      N(3, 'Copies b into the working variable y.', 'y is the second slot that has to end up with the old x.', 'A plain assignment of a number, copied by value.', 'Destructuring [x, y] = [b, a] would hide the bitwise idea.', 'Setting up the two slots of a swap.'),
      N(4, 'Stores x XOR y in x.', 'x ^ y marks every bit where the two values differ, enough to rebuild either one from the other.', 'Bitwise XOR on 32-bit two\'s complement integers; negatives work bit by bit.', 'Addition packs the same information but can overflow; XOR never carries.', 'The first step of the XOR swap.'),
      N(5, 'Turns y into the old x.', '(old x ^ old y) ^ old y cancels old y, leaving old x.', 'XOR of the packed value with y; equal bits cancel to 0.', 'Writing x = x ^ y here instead would just undo the first step.', 'The middle step of the XOR swap.'),
      N(6, 'Turns x into the old y.', '(old x ^ old y) ^ old x cancels old x, leaving old y.', 'XOR of the packed value with the new y, which is old x.', 'A temp variable would be clearer; XOR avoids it as the task demands.', 'Finishing the XOR swap.'),
      N(7, 'Returns the swapped pair [x, y].', 'The caller prints a and b after the swap; returning both shows the result.', 'An array literal with x first and y second.', 'Returning an object { a, b } would carry the same information.', 'Ending a function that stands in for in-place changes.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three XOR assignments whatever the values; no extra variable and no risk of overflow.' },
  },
  teaching: {
    statement: 'You are given two whole numbers a and b. Exchange their values so that a holds what b held and b holds what a held, without using a third variable: use the bitwise XOR operation. Report the two values after the exchange.',
    inputFormat: 'a and b: whole numbers from -100 to 100.',
    outputFormat: 'The values after the swap, shown as "a = …, b = …".',
    intuition: 'XOR undoes itself: anything XORed with the same value twice comes back unchanged. So x ^ y holds "the difference" between the two numbers, and XORing it with one of them gives back the other.',
    bruteForce: 'Use a spare variable: temp = x; x = y; y = temp. Constant time, one extra variable, which the task does not allow. The middle step x = x + y; y = x - y; x = x - y avoids the spare variable, but in fixed-size integers the sum can overflow.',
    optimal: 'x = x ^ y, then y = x ^ y, then x = x ^ y. Constant time, no extra memory, no overflow, and negative numbers work because XOR acts on the two\'s complement bits.',
    edgeCases: ['a and b equal → every XOR step keeps the values right; the pair is unchanged.', 'Negative values such as -25 → XOR works on two\'s complement bits, so they swap correctly.', 'One value is 0 → x ^ 0 = x, and the swap still works.', 'If both names refer to the same memory slot, the first XOR sets it to 0 and the value is lost.'],
    mistakes: ['Calling the XOR swap on the same variable twice (for example swap(arr[i], arr[j]) with i = j), which zeroes it.', 'Writing x = x ^ y twice in a row, which undoes the first step instead of swapping.', 'Using the arithmetic version with large values in a fixed-size type, which overflows.'],
    hints: ['What is p ^ p? And p ^ 0?', 'If x holds x ^ y, which single XOR gives back the old x?'],
    interview: 'Show the three XOR lines and prove them with p ^ p = 0 and p ^ 0 = p. Mention the aliasing trap (same slot) and that in real code a temp variable is clearer and just as fast; the trick matters for puzzles and register-level code.',
  },
  examples: [
    { name: 'Two positive values', raw: { a: '6', b: '11' }, why: '6 is 0110 and 11 is 1011; the picture shows each XOR step bit by bit before they end up exchanged.' },
    { name: 'A negative value', raw: { a: '-13', b: '7' }, why: 'Negative numbers are stored in two\'s complement; XOR still swaps them exactly.' },
    { name: 'Equal values', raw: { a: '42', b: '42' }, why: 'x ^ y is 0 here; the steps still give back 42 and 42 because x and y are separate variables.' },
    { name: 'The extremes', raw: { a: '-100', b: '100' }, why: 'Both limits at once: the arithmetic sum is 0 in the middle, and the XOR swap is unaffected.' },
  ],
  generate(rand) {
    const a = randInt(rand, -LIMIT, LIMIT);
    const b = rand() < 0.15 ? a : randInt(rand, -LIMIT, LIMIT);
    return { a: S(a), b: S(b) };
  },
});
