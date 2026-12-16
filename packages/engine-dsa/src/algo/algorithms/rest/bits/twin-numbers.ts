import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the one value that appears exactly twice when every other value appears exactly three times',
  'nums',
  'A plain function is enough: the list is only read and one number comes back.',
  'Spotting the odd one out in data where every record is normally repeated a fixed number of times.',
);

/** The list with the scan positions (brute, hash map), or the bit columns being counted (bit counting). */
function twinPic(v: Vars, input: In): Viz {
  if (typeof v['b'] === 'number') {
    const ans = typeof v['ans'] === 'number' ? v['ans'] : 0;
    const top = Math.max(1, ...input.nums.map((x) => x.toString(2).length));
    const rows = [...input.nums.map((x, k) => ({ label: `nums[${S(k)}]`, value: x })), { label: 'ans (bits decided so far)', value: ans }];
    return { kind: 'bits', width: Math.max(top, Math.min(14, v['b'] + 1)), rows, hot: rows.length - 1 };
  }
  const marks: Record<string, number> = {};
  for (const name of ['i', 'j', 'k']) {
    const p = v[name];
    if (typeof p === 'number' && p >= 0 && p < input.nums.length) marks[name] = p;
  }
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const twinNumbers = problem<In, number>({
  id: 'twin-numbers',
  title: 'Twin Numbers',
  source: restCredit(856, 'Twin Numbers', [tufPage('twin-numbers', 'Twin Numbers')]),
  family: 'bits',
  catalogueIds: ['t0856'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 10000, separated by commas. One value exactly twice, every other value exactly three times: 2, 5, 8 or 11 numbers.' }],
  limits: '2–11 numbers, each 0–10000; one value appears twice and every other value three times. (The original allows 100000 numbers; eleven keep the brute force\'s pair checks readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 2, max: 11, lo: 0, hi: 10000 });
    if (!a.ok) return a;
    const freq = new Map<number, number>();
    for (const x of a.input) freq.set(x, (freq.get(x) ?? 0) + 1);
    const twice = [...freq].filter(([, c]) => c === 2).length;
    for (const [x, c] of freq) {
      if (c !== 2 && c !== 3) return err('nums', `${S(x)} appears ${S(c)} time${c === 1 ? '' : 's'}; every value must appear exactly three times, except one value that appears exactly twice.`);
    }
    if (twice !== 1) return err('nums', twice === 0 ? 'No value appears exactly twice; exactly one value must.' : `${S(twice)} values appear exactly twice; exactly one value may.`);
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const sorted = [...nums].sort((p, q) => p - q);
    let k = 0;
    while (k < sorted.length) {
      let e = k;
      while (e < sorted.length && sorted[e] === sorted[k]) e++;
      if (e - k === 2) return sorted[k] ?? -1;
      k = e;
    }
    return -1;
  },
  format: (o) => S(o),
  pic: twinPic,
  brute: {
    name: 'Count each value by rescanning',
    idea: 'Take the values one at a time from the left and count how often each appears by scanning the whole list again. The first value whose count is 2 is the twin. Every check costs a full pass, so the work grows with n².',
    watch: ['i', 'j', 'count'],
    listing: `function solve({ nums }) {
  let i = -1;
  let j = 0;
  let count = 0;
  while (count !== 2) {
    i++;
    count = 0;
    for (j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
  }
  return nums[i];
}`,
    notes: [
      header,
      N(2, 'Starts the candidate index i just before the list.', 'The loop moves i forward first, so the first candidate checked is index 0.', 'i = -1 is a "not started" position.', 'A for loop with a break would also work but needs a return after it.', 'Loops that step first and test afterwards.'),
      N(3, 'Declares the scanning index j before the loops.', 'j is watched on every step, so it is declared once up front.', 'let j = 0, reused by the inner loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(4, 'Starts the count at 0 so the outer loop runs at least once.', 'The loop stops only when a count of exactly 2 has been seen.', 'Any value other than 2 would start the loop.', 'A separate "found" flag says the same thing with one more variable.', 'Search loops that stop on a measured value.'),
      N(5, 'Keeps trying candidates until one appears exactly twice.', 'The input promises exactly one such value, so the loop always ends inside the list.', 'Compares the last count with 2.', 'Checking count === 2 inside a for loop needs a break and a return after the loop.', 'Linear search for the first item that passes a test.'),
      N(6, 'Moves to the next candidate value.', 'The previous candidate appeared three times, so it is not the twin.', 'i grows by one, to the next index.', 'Skipping values already checked would save time but needs memory.', 'Advancing a search pointer.'),
      N(7, 'Resets the count for the new candidate.', 'Each candidate is counted from scratch.', 'count = 0 before the inner scan.', 'Keeping counts from earlier scans is what the hash map version does.', 'Counting afresh in nested loops.'),
      N(8, 'Scans the whole list to count the candidate.', 'Copies can sit anywhere, before or after i.', 'j runs from 0 to the last index.', 'Starting j at i would miss earlier copies of the value.', 'The inner pass of an all-pairs comparison.'),
      N(9, 'Checks whether nums[j] equals the candidate.', 'Only copies of the candidate count.', 'A strict equality between two numbers.', 'Nothing simpler compares them.', 'Counting matches in a scan.'),
      N(10, 'Counts one more copy of the candidate.', 'nums[j] is the same value as nums[i].', 'count grows by one.', 'Nothing simpler records a match.', 'Tallying matches inside a scan.'),
      N(14, 'Returns the value that appeared exactly twice.', 'The loop stopped because count reached 2 for nums[i].', 'Reads the candidate value at index i.', 'Returning i would give a position, not the value asked for.', 'End of a linear search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each candidate costs a full scan of n values, and up to n candidates may be tried; only three counters are kept.' },
  },
  better: {
    name: 'Count with a hash map',
    idea: 'One pass fills a map from value to how many times it was seen. A second pass walks the list and stops at the first value whose count is 2. Linear time, but the map grows with the number of different values.',
    watch: ['freq', 'x', 'k'],
    listing: `function solve({ nums }) {
  const freq = new Map();
  let x = 0;
  let k = 0;
  for (x of nums) {
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  while (freq.get(nums[k]) !== 2) {
    k++;
  }
  return nums[k];
}`,
    notes: [
      header,
      N(2, 'Makes an empty map from value to count.', 'Counting every value once replaces the repeated rescans of the brute force.', 'A Map keeps number keys as numbers.', 'An array of 10001 slots indexed by value also works here.', 'Frequency counting.'),
      N(3, 'Declares x, the value being counted.', 'x is watched, so it is declared before the loop.', 'let x = 0, reused by the for...of loop.', 'A for-header const hides it after the loop.', 'Loop variables that the trace should show.'),
      N(4, 'Declares k, the index of the second pass.', 'k is watched as the lookup pass moves.', 'let k = 0, starting at the first value.', 'A for loop with a break works too but needs a return after it.', 'Loop counters that the trace should show.'),
      N(5, 'Takes every value of the list once.', 'Each value must be counted.', 'for...of writes each value into x.', 'An index loop does the same with more code.', 'Single pass over a list.'),
      N(6, 'Adds one to this value\'s count.', 'After the pass, every value maps to how many times it appears.', 'get returns undefined for a new value; ?? 0 makes it 0 before adding 1.', 'Checking has(x) first does the same in two steps.', 'Frequency counting with a map.'),
      N(8, 'Moves through the list until the value at k has count 2.', 'Exactly one value has count 2, so this stops inside the list.', 'One map lookup per position.', 'Looping over the map\'s entries finds the same value.', 'Lookup pass after a counting pass.'),
      N(9, 'Moves to the next position.', 'The value at k appears three times, so it is not the twin.', 'k grows by one, to the next index.', 'Nothing simpler advances the pass.', 'Advancing a search pointer.'),
      N(11, 'Returns the value whose count is 2.', 'The lookup pass stopped on it.', 'Reads the value at index k.', 'Returning k would give a position, not the value.', 'End of a lookup pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes of n steps with constant-time map operations; the map holds one entry per different value, about n / 3 of them.' },
  },
  optimal: {
    name: 'Count each bit column modulo 3',
    idea: 'Look at one bit position at a time and count how many numbers have a 1 there. Values that appear three times add a multiple of 3; the twin adds 2 if it has that bit and 0 if not. So the count modulo 3 is 2 exactly on the twin\'s 1-bits. Values are below 2^14, so 14 columns are enough.',
    watch: ['b', 'x', 'ones', 'ans'],
    listing: `function solve({ nums }) {
  let ans = 0;
  let b = 0;
  let ones = 0;
  let x = 0;
  for (b = 0; b < 14; b++) {
    ones = 0;
    for (x of nums) {
      ones += (x >> b) & 1;
    }
    if (ones % 3 === 2) {
      ans |= 1 << b;
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer with no bits set.', 'The twin\'s bits are switched on one position at a time.', 'ans = 0, the value with every bit off.', 'Building a string of bits and parsing it at the end is longer.', 'Assembling a number bit by bit.'),
      N(3, 'Declares the bit position b before the loops.', 'b is watched on every step, so it is declared once up front.', 'let b = 0, reused by the outer loop.', 'A for-header let hides it after the loop.', 'Loop counters that the trace should show.'),
      N(4, 'Declares ones, the count of 1s in the current column.', 'It is reset and refilled for every bit position.', 'let ones = 0, refilled per bit.', 'An array of 14 counts filled in one pass is the other common layout.', 'Counting set bits per position.'),
      N(5, 'Declares x, the number being read.', 'x is watched, so it is declared before the loops.', 'let x = 0, reused by the inner for...of.', 'A for-header const hides it after the loop.', 'Loop variables that the trace should show.'),
      N(6, 'Visits bit positions 0 to 13.', 'Every value is at most 10000, below 2^14 = 16384, so higher bits are always 0.', 'b grows by one, 14 passes in all.', 'Going to 31 is safe for any int but does needless work here.', 'Fixed-width scans of numbers.'),
      N(7, 'Resets the column count for this bit.', 'Each bit position is counted on its own.', 'ones = 0 before the inner pass.', 'Keeping all counts in an array avoids the reset but uses 14 slots.', 'Counting per bit position.'),
      N(8, 'Takes every number in the list.', 'Every number may have a 1 in this column.', 'for...of writes each value into x.', 'An index loop does the same with more code.', 'Single pass over a list.'),
      N(9, 'Adds bit b of x to the column count.', 'The column\'s total is what reveals the twin\'s bit.', 'x >> b moves bit b to the end; & 1 keeps only it, giving 0 or 1.', 'if (x & (1 << b)) ones++ does the same with a branch.', 'Reading one bit out of a number.'),
      N(11, 'Checks whether the column count leaves remainder 2 when divided by 3.', 'Triples add multiples of 3, so a remainder of 2 can only come from the twin\'s two copies.', 'ones % 3 is 0 or 2 for valid input.', 'Testing !== 0 is equivalent here, but === 2 states the reason.', 'Separating a value repeated k times from values repeated m times.'),
      N(12, 'Switches on bit b in the answer.', 'The twin has a 1 in this column.', 'OR with 1 shifted left by b.', 'ans += 2 ** b gives the same number.', 'Assembling a number bit by bit.'),
      N(15, 'Returns the twin value.', 'Every bit position has been decided.', 'ans now has exactly the twin\'s 1-bits.', 'Nothing else is needed: no second pass over the list.', 'End of a bit-by-bit reconstruction.'),
    ],
    complexity: { time: 'O(n · B)', space: 'O(1)', reason: 'B = 14 passes over n numbers, so linear in n for this value range; only four numbers are stored, whatever n is.' },
  },
  teaching: {
    statement: 'You get a list of numbers in which every value appears exactly three times, except one value that appears exactly twice. Return that value. Try to use only a fixed amount of extra memory.',
    inputFormat: 'nums: whole numbers from 0 to 10000. One value occurs twice and every other value three times, so the length is 2 more than a multiple of 3.',
    outputFormat: 'One whole number: the value that occurs exactly twice in the list.',
    intuition: 'Split the numbers into bit columns. Every tripled value adds 3 or 0 to a column; the twin adds 2 or 0. Count each column modulo 3: a 2 means the twin has that bit.',
    bruteForce: 'For each value, rescan the whole list to count it and stop at the first count of 2: O(n²) time, O(1) memory. A hash map of counts brings it to O(n) time but O(n) memory.',
    optimal: 'For each of the 14 bit positions, count the 1s across the list; where the count modulo 3 is 2, set that bit in the answer. O(14n) time and O(1) memory.',
    edgeCases: ['The list can be just the twin pair, such as [6, 6].', 'The twin can be 0: no column then has remainder 2, and the answer stays 0.', 'Values up to 10000 need bits 0 to 13, so 14 columns cover them.', 'The twin may appear anywhere, not next to its copy.'],
    mistakes: ['XOR-ing everything: the twin\'s two copies cancel out and the tripled values survive, the opposite of what is wanted.', 'Testing ones % 3 === 1, the rule for "appears once" problems.', 'Scanning too few bit positions and losing the high bits of large values.'],
    hints: ['Write the numbers in binary under each other. What can a single column\'s count of 1s be?', 'If a value appears three times, what does it add to a column count modulo 3? And a value that appears twice?'],
    interview: 'Mention the hash-map count first (O(n) time, O(n) memory), then the per-bit count modulo 3 for O(1) memory. The ones/twos state-machine trick from "Single Number II" adapts as well; ask about the value range to pick the number of bits.',
  },
  examples: [
    { name: 'Twin at the end', raw: { nums: '7, 4, 7, 4, 7, 4, 13, 13' }, why: 'Two tripled values then the twin; 13 = 1101 sets the columns where the count leaves remainder 2.' },
    { name: 'Just the pair', raw: { nums: '6, 6' }, why: 'The smallest valid list: no tripled values at all.' },
    { name: 'Twin is zero', raw: { nums: '0, 5, 5, 0, 5' }, why: 'Edge case: the twin has no 1-bits, so no column leaves remainder 2 and the answer stays 0.' },
    { name: 'Large values mixed in', raw: { nums: '9999, 2, 10000, 9999, 2, 31, 10000, 2, 9999, 31, 31' }, why: 'Eleven numbers with the twin 10000 using the highest bit position, 13.' },
  ],
  generate(rand) {
    const groups = randInt(rand, 0, 3);
    const hi = rand() < 0.5 ? 15 : 10000;
    const vals = new Set<number>();
    while (vals.size < groups + 1) vals.add(randInt(rand, 0, hi));
    const [twin = 0, ...rest] = [...vals];
    const out = [twin, twin, ...rest.flatMap((v) => [v, v, v])];
    for (let a = out.length - 1; a > 0; a--) {
      const c = randInt(rand, 0, a);
      [out[a], out[c]] = [out[c] ?? 0, out[a] ?? 0];
    }
    return { nums: out.join(', ') };
  },
});
