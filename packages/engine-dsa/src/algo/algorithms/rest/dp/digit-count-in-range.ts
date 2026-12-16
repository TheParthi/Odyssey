import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly d: number;
  readonly low: number;
  readonly high: number;
}

const MAX_HIGH = 200_000_000;
const MAX_SPAN = 50;

const header = solveNote(
  'returns how many times the digit d is written in total when every whole number from low to high is written out',
  'd, low and high',
  'A plain function is enough; the work is arithmetic on the numbers.',
  'Counting how often a symbol appears across a numbered range, like house numbers or page numbers.',
);

function draw(v: Vars, input: In): Viz {
  const x = typeof v['x'] === 'number' ? v['x'] : typeof v['v'] === 'number' ? v['v'] : input.high;
  const digits = S(Math.max(0, x)).split('');
  const p = typeof v['p'] === 'number' ? v['p'] : null;
  const col = p === null ? -1 : digits.length - 1 - Math.round(Math.log10(p));
  const tones = [digits.map((_, c) => (c === col ? ('on' as const) : c < col ? ('muted' as const) : ('plain' as const)))];
  return gridViz([digits], {
    rowLabels: [p === null ? 'digits left to read' : `x = ${S(x)}`],
    colLabels: digits.map((_, c) => `10^${S(digits.length - 1 - c)}`),
    tones,
    current: col >= 0 && col < digits.length ? [0, col] : null,
    depsLabel: 'the digit position being counted',
  });
}

export const digitCountInRange = problem<In, number>({
  id: 'digit-count-in-range',
  title: 'Digit Count in Range',
  source: restCredit(612, 'Digit Count in Range', [
    tufPage('digit-count-in-range', 'Digit Count in Range'),
    doocs(1067, 'Digit Count in Range'),
    page('Code360: "Digit Count in Range" (similar problem; check details by hand)', 'https://www.naukri.com/code360/problems/digit-count-in-range_1234691', 'related'),
    leetcode('digit-count-in-range', 1067, 'Digit Count in Range'),
  ]),
  family: 'dp',
  catalogueIds: ['t0612'],
  fields: [
    { name: 'd', label: 'Digit d', hint: 'One digit from 0 to 9.' },
    { name: 'low', label: 'Low', hint: `A whole number from 1 to ${S(MAX_HIGH)}.` },
    { name: 'high', label: 'High', hint: `A whole number from low to low + ${S(MAX_SPAN)}, at most ${S(MAX_HIGH)}.` },
  ],
  limits: `d from 0 to 9; 1 ≤ low ≤ high ≤ 200,000,000 as in the original, but here high - low ≤ ${S(MAX_SPAN)} so the number-by-number count stays inside the step budget.`,
  parse(raw): Parsed<In> {
    const d = intValue(raw['d'], 'd', 0, 9);
    if (!d.ok) return d;
    const low = intValue(raw['low'], 'low', 1, MAX_HIGH);
    if (!low.ok) return low;
    const high = intValue(raw['high'], 'high', 1, MAX_HIGH);
    if (!high.ok) return high;
    if (high.input < low.input) return err('high', `high (${S(high.input)}) must not be below low (${S(low.input)}).`);
    if (high.input - low.input > MAX_SPAN) return err('high', `high - low is ${S(high.input - low.input)}; keep it at most ${S(MAX_SPAN)} so every number can be shown.`);
    return { ok: true, input: { d: d.input, low: low.input, high: high.input } };
  },
  oracle({ d, low, high }) {
    let total = 0;
    const ch = S(d);
    for (let v = low; v <= high; v++) total += S(v).split('').filter((c) => c === ch).length;
    return total;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Read the digits of every number',
    idea: 'Walk through every number from low to high and peel off its digits with % 10 and integer division, counting the ones equal to d. Simple and obviously right, but the work grows with the size of the range, which can be hundreds of millions.',
    watch: ['v', 'x', 'count'],
    listing: `function solve({ d, low, high }) {
  let count = 0;
  let x = 0;
  for (let v = low; v <= high; v++) {
    x = v;
    while (x > 0) {
      if (x % 10 === d) {
        count++;
      }
      x = Math.floor(x / 10);
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of digit d at 0.', 'Every matching digit found adds one.', 'A plain counter.', 'Summing per-number counts in a list would only add memory.', 'Counting occurrences across many items.'),
      N(3, 'Declares x, the part of the number not read yet.', 'Digits are peeled off x one at a time.', 'Starts at 0; set for each number.', 'Converting to text and scanning characters also works.', 'Keeping a working copy of a value.'),
      N(4, 'Goes through every number v from low to high.', 'Each number in the range is written out once.', 'v counts up, both ends included.', 'Counting 1..high minus 1..low - 1 is the same and leads to the fast method.', 'Visiting every value in a closed range.'),
      N(5, 'Copies v into x.', 'x is destroyed while reading digits; v must stay for the loop.', 'Plain assignment.', 'Changing v itself would break the for loop.', 'Working on a copy of a loop variable.'),
      N(6, 'Keeps reading while digits remain.', 'When x reaches 0 every written digit has been seen.', 'x above 0; leading zeros are never written, so they never count.', 'A fixed nine passes would count leading zeros as 0 digits.', 'Peeling digits from the right.'),
      N(7, 'Checks whether the last digit of x is d.', 'That digit is one occurrence of d in this number.', 'x % 10 is the last digit.', 'S(x).endsWith(S(d)) works but builds strings.', 'Inspecting the lowest digit of a number.'),
      N(8, 'Counts the occurrence.', 'Each matching digit adds one to the answer.', 'count grows by one.', 'Adding to a per-number count first changes nothing.', 'Incrementing a counter.'),
      N(10, 'Drops the last digit of x.', 'The next digit to the left becomes the last.', 'Integer division by 10.', 'x = (x - x % 10) / 10 is the same.', 'Moving to the next digit of a number.'),
      N(13, 'Returns the total count.', 'Every number in the range has been read.', 'count holds the sum.', 'Returning per-number counts is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O((high - low + 1)·log high)', space: 'O(1)', reason: 'Every number in the range is visited and has about log10(high) digits; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Count each digit position with arithmetic',
    idea: 'upTo(x) counts d in 1..x one position p (1, 10, 100, …) at a time. Split x around that position into left, cur and right. The numbers whose left part is smaller than left each put d there p times; with the left part equal to left, it depends on cur versus d. For d = 0 the left part must not be 0 (that would be a leading zero). Answer: upTo(high) - upTo(low - 1).',
    watch: ['x', 'p', 'left', 'cur', 'right', 'total'],
    listing: `function solve({ d, low, high }) {
  function upTo(x) {
    let total = 0;
    let left = 0;
    let cur = 0;
    let right = 0;
    for (let p = 1; p <= x; p *= 10) {
      left = Math.floor(x / (p * 10));
      cur = Math.floor(x / p) % 10;
      right = x % p;
      if (d > 0) {
        total += left * p;
      } else if (left > 0) {
        total += (left - 1) * p;
      }
      if (d === 0 && left === 0) {
        continue;
      }
      if (cur > d) {
        total += p;
      } else if (cur === d) {
        total += right + 1;
      }
    }
    return total;
  }
  return upTo(high) - upTo(low - 1);
}`,
    notes: [
      header,
      N(2, 'Declares upTo(x): how many times d is written in 1..x.', 'A count over low..high is a count up to high minus a count up to low - 1.', 'One number in, one count out.', 'Counting low..high directly needs care at both ends; the difference handles it.', 'Prefix counts turned into range counts.'),
      N(3, 'Starts the total for 1..x at 0.', 'Each digit position adds its share.', 'A plain counter.', 'Returning a sum of per-position values in a list is the same.', 'Accumulating per-position counts.'),
      N(4, 'Declares left, the digits to the left of the position.', 'It says how many full cycles of this position have passed.', 'Starts at 0; set for each position.', 'Declaring it inside the loop also works.', 'Keeping loop values visible to the tracer.'),
      N(5, 'Declares cur, the digit at the position.', 'It decides how the last, partial cycle counts.', 'Starts at 0; set for each position.', 'Declaring it inside the loop also works.', 'Keeping loop values visible to the tracer.'),
      N(6, 'Declares right, the number formed by the digits to the right.', 'When cur equals d, only 0..right finish the cycle.', 'Starts at 0; set for each position.', 'Declaring it inside the loop also works.', 'Keeping loop values visible to the tracer.'),
      N(7, 'Moves the position p through 1, 10, 100, … while it fits in x.', 'Each written digit sits at exactly one position.', 'p is multiplied by 10 each pass; positions above x hold no digits.', 'Looping over the characters of S(x) gives the same positions.', 'Walking the place values of a number.'),
      N(8, 'Takes left: x with this position and everything right of it removed.', 'For each left part below left, the position runs through all ten digits once per p numbers.', 'Integer division by p · 10.', 'Using string slices works but mixes text and arithmetic.', 'Splitting a number around one digit.'),
      N(9, 'Takes cur: the digit of x at position p.', 'It tells whether the final cycle reached d, passed it, or stopped on it.', 'Divide by p, then take % 10.', 'Reading S(x)[k] needs index arithmetic from the right.', 'Reading one digit of a number.'),
      N(10, 'Takes right: the number below position p.', 'If cur equals d, d appears for right + 1 numbers in the last cycle.', 'x % p, the remainder below the place value.', 'Subtracting the other parts gives the same value.', 'Splitting a number around one digit.'),
      N(11, 'Checks whether d is a non-zero digit.', 'Zero needs a different count because leading zeros are not written.', 'd above 0 means digits 1 to 9.', 'One formula with a special case inside reads worse.', 'Separating the zero digit case.'),
      N(12, 'Adds left · p: every full cycle puts d here p times.', 'Left parts 0..left - 1 each run the position through d for p numbers.', 'Multiplies left by p.', 'Counting cycles one by one is the slow way.', 'Counting complete cycles of a place value.'),
      N(13, 'For d = 0, checks that there is a non-zero left part at all.', 'A zero with nothing to its left is a leading zero, not written.', 'left above 0 means a real digit sits to the left.', 'Without this guard the count would include leading zeros.', 'Excluding leading zeros in digit counting.'),
      N(14, 'Adds (left - 1) · p for a zero digit.', 'Only left parts 1..left - 1 are real; left part 0 would make the zero a leading zero.', 'Multiplies left - 1 by p.', 'Using left · p would count leading zeros.', 'The zero correction of digit counting.'),
      N(16, 'Checks for a zero digit with nothing to its left.', 'The partial cycle would also be a leading zero there.', 'd equal to 0 and left equal to 0.', 'Folding this into the later checks would make them longer.', 'Skipping positions where the digit is not written.'),
      N(17, 'Skips the partial cycle at this position.', 'No written zero can appear there.', 'continue moves to the next position.', 'An else around the rest does the same.', 'Leaving a pass early.'),
      N(19, 'Checks whether the digit here is above d.', 'Then the last cycle passed d completely, giving p more.', 'cur greater than d.', 'Comparing text digits works the same way.', 'Handling the last, partial cycle.'),
      N(20, 'Adds p: the whole block with d at this position.', 'All p numbers of that block are at most x.', 'total grows by p.', 'Adding p · 1 written out changes nothing.', 'Counting a complete block.'),
      N(21, 'Checks whether the digit here equals d.', 'Then the block with d is cut off at x.', 'cur equal to d, compared as numbers.', 'Missing this case undercounts.', 'Handling a cut-off block.'),
      N(22, 'Adds right + 1: the numbers from the block start up to x.', 'The digits to the right run 0..right.', 'total grows by right + 1.', 'Adding p would count numbers above x.', 'Counting a partial block.'),
      N(25, 'Returns the count for 1..x.', 'Every position has been counted.', 'total holds the sum.', 'Returning per-position counts is a different question.', 'Ending a prefix count.'),
      N(27, 'Returns count(1..high) minus count(1..low - 1).', 'That leaves exactly the numbers low..high.', 'Two calls to upTo; upTo(0) is 0.', 'A digit DP with tight flags is the general alternative.', 'Range answers from prefix answers.'),
    ],
    complexity: { time: 'O(log high)', space: 'O(1)', reason: 'upTo looks at each of the about log10(high) digit positions once, and it is called twice; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Given a digit d (0 to 9) and two whole numbers low ≤ high, imagine writing out every number from low to high in ordinary decimal (no leading zeros). How many times do you write the digit d in total?',
    inputFormat: 'd: one digit 0–9. low and high: the first and last number of the range, both included.',
    outputFormat: 'One whole number: how many times d is written across all the numbers in the range.',
    intuition: 'Look at one digit position at a time, like the tens place. As numbers count up, that place cycles 0, 1, …, 9, staying on each digit for a block of p numbers. Counting full cycles and the last partial one gives the count for that place without listing numbers.',
    bruteForce: 'Write out every number from low to high and count matching digits: O((high - low)·log high), far too slow for 200 million numbers.',
    optimal: 'upTo(x) counts per place value from left, cur and right in O(log x); the answer is upTo(high) - upTo(low - 1). A digit DP gives the same in a more general form.',
    edgeCases: ['d = 0 → zeros only count when something non-zero is to their left (10 has one zero, 7 has none).', 'low = high → just count the digit in one number.', 'A range with no d at all → 0.', 'A number full of d, like 333 → each copy counts.'],
    mistakes: ['Counting leading zeros when d = 0.', 'Using upTo(high) - upTo(low) and losing low itself.', 'Forgetting the cut-off block when the current digit equals d (right + 1, not p).'],
    hints: ['Can you count only for 1..x and subtract?', 'For the tens place, how many numbers in 1..x have a 7 there? Think of the place cycling through 0–9.'],
    interview: 'Reduce to a prefix count, then count per place value with left / cur / right; spell out the zero case. Mention the general digit-DP template as the fallback for harder digit-counting variants.',
  },
  examples: [
    { name: 'Fives in the fifties', raw: { d: '5', low: '48', high: '62' }, why: '50 to 59 give ten 5s in the tens place, and 55 adds one more in the ones place: 11.' },
    { name: 'Zeros around 100', raw: { d: '0', low: '95', high: '110' }, why: 'Zeros only count with something to their left: 100 has two, 101 to 109 one each, 110 one: 12.' },
    { name: 'One number', raw: { d: '7', low: '7717', high: '7717' }, why: 'low = high: just the three sevens of 7717.' },
    { name: 'Digit never appears', raw: { d: '8', low: '120', high: '127' }, why: 'No number from 120 to 127 contains an 8: 0.' },
    { name: 'Big numbers, small span', raw: { d: '1', low: '199999990', high: '200000000' }, why: 'Near the top limit: each 199,999,99x has a leading 1, and 199,999,991 has a second one.' },
  ],
  generate(rand) {
    const d = randInt(rand, 0, 9);
    const size = [9, 99, 999, 99_999, MAX_HIGH][randInt(rand, 0, 4)] ?? 99;
    const low = randInt(rand, 1, size);
    const high = Math.min(MAX_HIGH, low + randInt(rand, 0, rand() < 0.3 ? 3 : MAX_SPAN));
    return { d: S(d), low: S(low), high: S(high) };
  },
});
