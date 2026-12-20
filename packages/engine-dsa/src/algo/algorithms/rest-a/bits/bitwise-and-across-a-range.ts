import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly left: number;
  readonly right: number;
}

const MAX_V = 2147483647;
const MAX_GAP = 40;

const header = solveNote(
  'returns the bitwise AND of every whole number from left to right, both ends included',
  'left and right',
  'A plain function is enough: the answer is one number built from a few local values.',
  'Finding which bits stay fixed across a block of ids, addresses or timestamps.',
);

/** The numbers involved, drawn bit by bit; the row the step changed is hot. */
function picture(v: Vars, input: In, line: number): Viz {
  const rows: Array<{ label: string; value: number }> = [
    { label: 'left', value: input.left },
    { label: 'right', value: input.right },
  ];
  let hot: number | null = null;
  for (const name of ['x', 'res', 'a', 'b'] as const) {
    const val = v[name];
    if (typeof val === 'number' && val >= 0) {
      rows.push({ label: name, value: val });
      if ((name === 'res' && (line === 2 || line === 4)) || (name === 'x' && line === 3) || (name === 'a' && line === 6) || (name === 'b' && line === 7)) hot = rows.length - 1;
    }
  }
  const width = Math.max(1, Math.ceil(Math.log2(input.right + 1)));
  return { kind: 'bits', width, rows, hot };
}

export const bitwiseAndAcrossARange = problem<In, number>({
  id: 'bitwise-and-across-a-range',
  title: 'Bitwise AND Across a Range',
  source: restCredit(1232, 'Bitwise AND Across a Range', [tufPage('bitwise-and-across-a-range', 'Bitwise AND Across a Range')]),
  family: 'bits',
  catalogueIds: ['t1232'],
  fields: [
    { name: 'left', label: 'left', hint: `A whole number from 0 to ${S(MAX_V)} (2^31 - 1).` },
    { name: 'right', label: 'right', hint: `A whole number from left to ${S(MAX_V)}, at most ${S(MAX_GAP)} above left.` },
  ],
  limits: `0 ≤ left ≤ right ≤ 2^31 - 1, with right - left ≤ ${S(MAX_GAP)}. (The original allows any range up to 2^31 - 1 wide; the gap limit keeps the number-by-number version short enough to step through.)`,
  parse(raw): Parsed<In> {
    const l = intValue(raw['left'], 'left', 0, MAX_V);
    if (!l.ok) return l;
    const r = intValue(raw['right'], 'right', 0, MAX_V);
    if (!r.ok) return r;
    if (r.input < l.input) return err('right', `right (${S(r.input)}) must not be smaller than left (${S(l.input)}).`);
    if (r.input - l.input > MAX_GAP) return err('right', `right - left is ${S(r.input - l.input)}; keep it at most ${S(MAX_GAP)} so every number can be shown.`);
    return { ok: true, input: { left: l.input, right: r.input } };
  },
  oracle({ left, right }) {
    let ans = 0;
    for (let b = 0; b < 31; b++) {
      const p = 2 ** b;
      const hasBit = Math.floor(left / p) % 2 === 1;
      const lastWithBit = left - (left % p) + p - 1;
      if (hasBit && right <= lastWithBit) ans += p;
    }
    return ans;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'AND every number in turn',
    idea: 'Start from left and AND in left + 1, left + 2, … up to right. Once the running result reaches 0 nothing can bring a bit back, so stop early. Correct by definition, but a wide range means one step per number.',
    watch: ['res', 'x'],
    listing: `function solve({ left, right }) {
  let res = left;
  for (let x = left + 1; x <= right; x++) {
    res = res & x;
    if (res === 0) {
      break;
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Starts the running AND at left itself.', 'The AND of a range containing one number is that number.', 'res holds the AND of left..x after each pass.', 'Starting at all ones (2^31 - 1) and ANDing left too gives the same result with one more step.', 'Folding an associative operation over a sequence.'),
      N(3, 'Takes each next number x up to right.', 'Every number in the range must take part in the AND.', 'x runs from left + 1 to right inclusive.', 'Including left again would be harmless but wasted work.', 'Scanning a numeric range one value at a time.'),
      N(4, 'ANDs x into the running result.', 'A bit survives only if it is 1 in every number seen so far.', 'The & operator keeps the bits set in both res and x.', 'Using Math.min or + would compute something else entirely.', 'Accumulating the common set bits of several numbers.'),
      N(5, 'Checks whether every bit has already been cleared.', 'AND can only clear bits, so once res is 0 it stays 0.', 'A comparison with 0, no side effects.', 'Skipping the check still gives the right answer, just slower.', 'Early exit for an operation with an absorbing value.'),
      N(6, 'Stops scanning: the answer is already 0.', 'The remaining numbers cannot change a zero result.', 'break leaves the for loop at once.', 'return 0 here would work equally well.', 'Leaving a loop when the result is settled.'),
      N(9, 'Returns the AND of the whole range.', 'Either every number was folded in or the result hit 0 early.', 'res is the final running AND.', 'Nothing else needs computing.', 'The end of a fold.'),
    ],
    complexity: { time: 'O(right - left)', space: 'O(1)', reason: 'One AND per number in the range (fewer if the result reaches 0); only two numbers are kept.' },
  },
  optimal: {
    name: 'Keep the common binary prefix',
    idea: 'Counting from left to right flips every bit below the highest bit where left and right differ, so those bits all become 0 in the AND. Shift both numbers right until they are equal, counting the shifts; the common prefix, shifted back, is the answer.',
    watch: ['a', 'b', 'shift'],
    listing: `function solve({ left, right }) {
  let a = left;
  let b = right;
  let shift = 0;
  while (a !== b) {
    a = a >> 1;
    b = b >> 1;
    shift++;
  }
  return a * 2 ** shift;
}`,
    notes: [
      header,
      N(2, 'Copies left into a, which will lose its low bits.', 'The input stays untouched for the record; a is the working copy.', 'A plain assignment.', 'Shifting left directly would also work; a copy reads more clearly.', 'Preparing a working copy before reducing it.'),
      N(3, 'Copies right into b.', 'b will be shifted alongside a until the two agree.', 'A plain assignment.', 'The same reasoning applies as for a.', 'Preparing the second working copy.'),
      N(4, 'Counts how many low bits have been dropped, starting at 0.', 'Those bits are the ones that become 0 in the answer; the count rebuilds the position later.', 'A plain counter, at most 31.', 'Building a mask instead of counting works too.', 'Remembering how far two numbers were shifted.'),
      N(5, 'Keeps going while the two numbers still differ.', 'Equal values mean what is left is the bits every number in the range shares.', 'a !== b compares the shortened numbers.', 'Comparing the highest set bit only would miss lower shared bits.', 'Finding the longest common binary prefix.'),
      N(6, 'Drops the lowest bit of a.', 'That bit is not part of the common prefix yet.', '>> 1 shifts right by one, halving and discarding the low bit (safe for values below 2^31).', 'Math.floor(a / 2) gives the same for non-negative numbers.', 'Peeling bits off the low end of a number.'),
      N(7, 'Drops the lowest bit of b.', 'Both numbers must be shortened by the same amount to stay aligned.', 'The same right shift as for a.', 'Shifting only b would compare misaligned bits.', 'Peeling bits off in lockstep.'),
      N(8, 'Counts one more dropped bit.', 'The answer needs that many zeros put back on the right.', 'A plain increment.', 'Recomputing it from left and a later is possible but harder to read.', 'Counting shifts.'),
      N(10, 'Puts the dropped low bits back as zeros and returns the result.', 'The common prefix keeps its place value; every lower bit is 0 in the range AND.', 'Multiplying by 2^shift is the same as a left shift by shift bits.', 'a << shift gives the same here: the result is at most left, so it stays below 2^31 and never turns negative.', 'Rebuilding a number from its prefix.'),
    ],
    complexity: { time: 'O(log right)', space: 'O(1)', reason: 'Each pass drops one bit, so at most 31 passes for 31-bit numbers; three small counters are kept.' },
  },
  teaching: {
    statement: 'Given two whole numbers left ≤ right, compute the bitwise AND of all the whole numbers from left to right, both ends included.',
    inputFormat: 'left and right: whole numbers with 0 ≤ left ≤ right ≤ 2^31 - 1.',
    outputFormat: 'One number: the AND of every number in the range.',
    intuition: 'Look at left and right in binary. Above the highest bit where they differ, every number in between has exactly the same bits. At and below that bit, counting up passes through a number with that bit 0 and through numbers with every lower bit 0, so all those positions end up 0. The answer is the common prefix followed by zeros.',
    bruteForce: 'AND the numbers one by one from left to right, stopping early if the result becomes 0: O(right - left) time, which can be two billion steps.',
    optimal: 'Shift left and right right together until they are equal, counting the shifts, then shift the common part back: O(log right) time, O(1) memory.',
    edgeCases: ['left = right → the answer is that number itself (including 0 and 0).', 'A range crossing a power of two (for example 7 to 8) → the answer is 0.', 'Values near 2^31 - 1: shifting the prefix back with << is safe, because the result is a common prefix of left and right, so it is at most left ≤ 2^31 - 1 and never reaches the sign bit.'],
    mistakes: ['Looping over the whole range for wide inputs: up to 2^31 iterations.', 'Shifting only one of the two numbers.', 'Forgetting to shift the prefix back by the number of dropped bits.'],
    hints: ['If left and right have different highest bits, what can you say about the answer?', 'Which bits of left and right are the same in every number between them?'],
    interview: 'Start with the linear fold and its early exit, then argue why only the common binary prefix survives. Mention the alternative of repeatedly clearing the lowest set bit of right (right & (right - 1)) while it is above left; both are O(log n).',
  },
  examples: [
    { name: 'A short run inside one block', raw: { left: '12', right: '15' }, why: '12 to 15 share the prefix 11 in binary, so the answer is 12; the loop runs to the end without hitting 0.' },
    { name: 'Crossing a power of two', raw: { left: '5', right: '8' }, why: '7 and 8 share no bits, so the running AND hits 0 and the scan stops early.' },
    { name: 'Both zero', raw: { left: '0', right: '0' }, why: 'The smallest input: one number, no shifts at all.' },
    { name: 'Near the 32-bit limit', raw: { left: '2147483620', right: '2147483647' }, why: 'Large values: the prefix shifted back is at most left, so it still fits a signed 32-bit integer.' },
  ],
  generate(rand) {
    const big = rand() < 0.3;
    const left = big ? randInt(rand, MAX_V - 200, MAX_V) : randInt(rand, 0, 100);
    const gap = rand() < 0.2 ? 0 : randInt(rand, 0, MAX_GAP);
    const right = Math.min(MAX_V, left + gap);
    return { left: S(left), right: S(right) };
  },
});
