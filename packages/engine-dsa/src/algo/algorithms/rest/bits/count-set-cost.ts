import type { Parsed, Viz } from '../../../types.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly k: number;
}

const header = solveNote(
  'returns the total cost of switching off every 1-bit of n when each switch costs k',
  'n and k',
  'A plain function is enough: two numbers in, one number out, nothing to keep between calls.',
  'Pricing work that is proportional to how many flags are on: bit flips, enabled features, set permissions.',
);

/** n in binary, plus the bit being tested (brute) or what is left to clear (optimal). */
function costPic(v: Vars, input: In): Viz {
  const rows = [{ label: 'n', value: input.n }];
  let width = Math.max(1, input.n.toString(2).length);
  if (typeof v['x'] === 'number') rows.push({ label: 'x (1-bits not yet counted)', value: v['x'] });
  if (typeof v['b'] === 'number' && v['b'] < 31) {
    rows.push({ label: `bit ${S(v['b'])} being tested`, value: 2 ** v['b'] });
    width = Math.max(width, v['b'] + 1);
  }
  return { kind: 'bits', width, rows, hot: rows.length > 1 ? rows.length - 1 : null };
}

export const countSetCost = problem<In, number>({
  id: 'count-set-cost',
  title: 'Count Set Cost',
  source: restCredit(740, 'Count Set Cost', [tufPage('count-set-cost', 'Count Set Cost')]),
  family: 'bits',
  catalogueIds: ['t0740'],
  fields: [
    { name: 'n', label: 'Number n', hint: 'A whole number from 0 to 2147483647 (2^31 - 1).' },
    { name: 'k', label: 'Cost per flip k', hint: 'A whole number from 0 to 10000: what one flip of a 1-bit costs.' },
  ],
  limits: 'n from 0 to 2^31 - 1, k from 0 to 10000 — the original limits; at most 31 bits keep every trace short.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, 2147483647);
    if (!n.ok) return n;
    const k = intValue(raw['k'], 'k', 0, 10000);
    if (!k.ok) return k;
    return { ok: true, input: { n: n.input, k: k.input } };
  },
  oracle({ n, k }) {
    return n.toString(2).split('').filter((c) => c === '1').length * k;
  },
  format: (o) => S(o),
  pic: costPic,
  brute: {
    name: 'Test all 31 bit positions',
    idea: 'n fits in 31 bits, so look at every position from 0 to 30 in turn, shift n right by that many places and check the last bit. Each 1 found adds one flip; multiply the count by k at the end. It always does 31 tests, even when n has only one 1-bit.',
    watch: ['b', 'count'],
    listing: `function solve({ n, k }) {
  let count = 0;
  let b = 0;
  for (b = 0; b < 31; b++) {
    if (((n >> b) & 1) === 1) {
      count++;
    }
  }
  return count * k;
}`,
    notes: [
      header,
      N(2, 'Starts the number of 1-bits found at zero.', 'Every 1-bit found adds one flip, so the tally must start empty.', 'A plain counter that only goes up.', 'Adding k straight into a cost total also works; counting first keeps the bit question separate from the price.', 'Any count-then-price calculation.'),
      N(3, 'Declares the bit position b before the loop.', 'b is watched on every step, so declaring it once outside the loop keeps it readable after the loop too.', 'let b = 0, reused by the for loop below.', 'Declaring it inside the for header would hide it once the loop ends.', 'Loop counters that the trace should keep showing.'),
      N(4, 'Visits every bit position from 0 up to 30.', 'Any n allowed here is below 2^31, so its 1-bits can only sit in positions 0 to 30.', 'b grows by one each pass, 31 passes in all.', 'Stopping once n >> b is 0 would save passes for small n; this version is the plain full scan.', 'Scanning a fixed-width number bit by bit.'),
      N(5, 'Checks whether bit b of n is a 1.', 'Only 1-bits need a flip, so only they add to the count.', 'n >> b moves bit b to the end; & 1 keeps just that bit.', 'n & (1 << b) tests the same bit without moving n.', 'Reading one bit out of a number.'),
      N(6, 'Counts this 1-bit as one more flip.', 'Bit b is on, so switching it off costs one flip.', 'count grows by one.', 'Nothing simpler records it.', 'Tallying matches inside a scan.'),
      N(9, 'Returns the number of flips times the cost of one flip.', 'Each flip costs k and there is one flip per 1-bit, so the total is count × k.', 'One multiplication; at most 31 × 10000 = 310000, far from any overflow.', 'Returning count alone would answer how many flips, not what they cost.', 'Turning a count into a price.'),
    ],
    complexity: { time: 'O(31)', space: 'O(1)', reason: 'Exactly 31 positions are tested whatever n is — constant, but always the full width; two counters are stored.' },
  },
  optimal: {
    name: 'Clear the lowest 1-bit until none is left',
    idea: 'x & (x - 1) switches off the lowest 1-bit of x and leaves the rest alone. Repeat it until x is 0 and count the rounds: the loop runs once per 1-bit, never over the 0-bits. Then multiply that count by k.',
    watch: ['x', 'count'],
    listing: `function solve({ n, k }) {
  let x = n;
  let count = 0;
  while (x !== 0) {
    x = x & (x - 1);
    count++;
  }
  return count * k;
}`,
    notes: [
      header,
      N(2, 'Copies n into x, the bits still to be counted.', 'The loop wipes bits out of x; n stays as given for the picture and the reader.', 'A plain copy of a number.', 'Changing n directly would also work but loses the original value.', 'Working on a copy of an input you will consume.'),
      N(3, 'Starts the flip count at zero.', 'Each round of the loop removes one 1-bit and adds one flip here.', 'A counter that only goes up.', 'Summing k each round would give the cost directly; counting keeps the trick and the price apart.', 'Counting rounds of a shrinking loop.'),
      N(4, 'Keeps going while x still has a 1-bit.', 'x is 0 exactly when every 1-bit has been switched off.', 'Compares x with 0 before each round.', 'A for loop over 31 positions would also stop, but always after 31 passes.', 'Loops that consume a number until nothing is left.'),
      N(5, 'Switches off the lowest 1-bit of x.', 'Subtracting 1 turns the lowest 1-bit into 0 and the 0s below it into 1s; ANDing with x keeps only the higher bits that both share.', 'x - 1 then a bitwise AND with x (Brian Kernighan\'s trick).', 'x - (x & -x) removes the same bit in a different way.', 'Popcount, checking powers of two, walking the set bits of a mask.'),
      N(6, 'Counts the bit just switched off as one flip.', 'One loop round removed exactly one 1-bit.', 'count grows by one.', 'Nothing simpler records it.', 'Counting rounds of a shrinking loop.'),
      N(8, 'Returns the number of flips times the cost of one flip.', 'There is one flip per 1-bit of n and each one costs k.', 'One multiplication, at most 310000.', 'Returning count alone answers a different question.', 'Turning a count into a price.'),
    ],
    complexity: { time: 'O(s)', space: 'O(1)', reason: 'The loop runs once per 1-bit of n (s of them, at most 31), skipping the 0-bits entirely; two numbers are stored.' },
  },
  teaching: {
    statement: 'Every 1 in the binary form of a number n has to be flipped to 0, and each flip costs k. Return the total cost of flipping all of them. For example, n = 22 is 10110 in binary: three 1s, so with k = 4 the cost is 12.',
    inputFormat: 'n: a whole number from 0 to 2^31 - 1. k: a whole number from 0 to 10000, the cost of one flip.',
    outputFormat: 'One whole number: the count of 1-bits in n multiplied by k.',
    intuition: 'The cost is just (number of 1-bits) × k, so the whole problem is counting 1-bits. Testing every position works; switching off the lowest 1-bit again and again touches only the 1-bits.',
    bruteForce: 'Shift n right by each of the 31 positions and test the last bit, counting the 1s: always 31 tests, O(1) memory.',
    optimal: 'Repeat x = x & (x - 1) until x is 0, counting the rounds; the answer is that count times k. One round per 1-bit, O(1) memory.',
    edgeCases: ['n = 0 has no 1-bits, so the cost is 0 whatever k is.', 'k = 0 makes every flip free: the answer is 0 even for a large n.', 'n = 2^31 - 1 has 31 ones, the most possible: 31 × k.', 'A power of two has exactly one 1-bit, so the answer is k.'],
    mistakes: ['Counting the 0-bits, or all bits, instead of only the 1s.', 'Writing x & (x - 1) == 0 without outer brackets: == binds tighter than &, so it compares first and ANDs the result.', 'Using a signed shift on a value with the top bit set and looping forever; n here stays below 2^31, but say so.'],
    hints: ['What is the cost if you know how many 1s n has?', 'Write a number and the same number minus 1 in binary, one under the other. What does AND-ing them do to the lowest 1?'],
    interview: 'State that cost = popcount(n) × k. Give the 31-position scan first, then Kernighan\'s x & (x - 1) loop that runs once per set bit; mention that most languages also offer a built-in popcount (Integer.bitCount, __builtin_popcount).',
  },
  examples: [
    { name: 'Four 1-bits', raw: { n: '45', k: '3' }, why: '45 is 101101 in binary: four 1s at three each cost 12.' },
    { name: 'Zero has nothing to flip', raw: { n: '0', k: '7' }, why: 'Edge case n = 0: no 1-bits, so the loop never runs and the cost is 0.' },
    { name: 'All 31 bits set', raw: { n: '2147483647', k: '10000' }, why: 'The largest n with the largest k: 31 ones give the largest possible answer, 310000.' },
    { name: 'Free flips', raw: { n: '96', k: '0' }, why: '96 is 1100000, two 1-bits, but each flip costs nothing, so the answer is 0.' },
  ],
  generate(rand) {
    const r = rand();
    const n = r < 0.15 ? 0 : r < 0.5 ? randInt(rand, 1, 255) : r < 0.65 ? 2 ** randInt(rand, 0, 30) : randInt(rand, 0, 2147483647);
    const k = rand() < 0.1 ? 0 : randInt(rand, 0, 10000);
    return { n: S(n), k: S(k) };
  },
});
