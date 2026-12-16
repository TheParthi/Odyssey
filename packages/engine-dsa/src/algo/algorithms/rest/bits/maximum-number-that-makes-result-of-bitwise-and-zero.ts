import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
}

const MAX_N = 60;
const WIDTH = 6;

const header = solveNote(
  'returns the largest x for which the AND of every whole number from x up to n is zero',
  'n',
  'A plain function; the answer is one number, so no helper structure is needed.',
  'Range-AND questions: when do all the numbers in a stretch lose every shared bit?',
);

function bitsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows: { label: string; value: number }[] = [{ label: `n = ${S(input.n)}`, value: input.n }];
  let hot: number | null = null;
  for (const [name, label] of [['p', 'power of two p'], ['x', 'start x'], ['j', 'next number j'], ['acc', 'AND so far']] as const) {
    const val = v[name];
    if (typeof val === 'number' && val >= 0 && val <= MAX_N + 1) {
      rows.push({ label: `${label} = ${S(val)}`, value: val });
      hot = rows.length - 1;
    }
  }
  return { kind: 'bits', width: WIDTH, rows, hot };
}

export const maximumNumberThatMakesResultOfBitwiseAndZero = problem<In, number>({
  id: 'maximum-number-that-makes-result-of-bitwise-and-zero',
  title: 'Maximum Number That Makes Result of Bitwise AND Zero',
  source: restCredit(578, 'Maximum Number That Makes Result of Bitwise AND Zero', [
    tufPage('maximum-number-that-makes-result-of-bitwise-and-zero', 'Maximum Number That Makes Result of Bitwise AND Zero'),
    doocs(3125, 'Maximum Number That Makes Result of Bitwise AND Zero'),
    leetcode('maximum-number-that-makes-result-of-bitwise-and-zero', 3125, 'Maximum Number That Makes Result of Bitwise AND Zero'),
  ]),
  family: 'bits',
  catalogueIds: ['t0578'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `n from 1 to ${S(MAX_N)}. (The original allows n up to 10^15; ${S(MAX_N)} keeps the try-every-start method short enough to watch. The power-of-two method works unchanged for huge n because it uses only multiplication.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    let best = 0;
    for (let start = 0; start <= n; start++) {
      const range = Array.from({ length: n - start + 1 }, (_, t) => start + t);
      if (range.reduce((a, b) => a & b) === 0) best = start;
    }
    return best;
  },
  format: (o) => S(o),
  pic: bitsPic,
  brute: {
    name: 'Try each start, AND the whole range again',
    idea: 'Walk the start x down from n. For every start, AND together all numbers from x to n from scratch, and stop at the first start whose AND is zero. Simple, but each start redoes the whole range, so the work grows with the square of the distance walked.',
    watch: ['x', 'j', 'acc'],
    listing: `function solve({ n }) {
  let x = n + 1;
  let acc = -1;
  let j = 0;
  while (acc !== 0) {
    x = x - 1;
    acc = x;
    for (j = x + 1; j <= n; j++) {
      acc = acc & j;
    }
  }
  return x;
}`,
    notes: [
      header,
      N(2, 'Starts x one above n, so the first pass tries x = n.', 'The loop lowers x before using it, so it begins one higher than the first real start.', 'n + 1 is never a real candidate; it is lowered at once.', 'Lowering x at the end of the pass instead would need a separate first check.', 'Counting down through candidates from the largest.'),
      N(3, 'Sets acc to -1 so the loop runs at least once.', 'acc holds the AND of the current range; -1 (every bit set) is not zero, so the while test passes the first time.', 'In JavaScript -1 has all 32 bits set, the identity for AND.', 'A separate "first" flag would do the same with one more variable.', 'Priming a loop whose test depends on work done inside it.'),
      N(4, 'Declares j, the number being ANDed in next.', 'Declaring it before the loops keeps it watchable at every step.', 'It is reset by the for loop on every pass.', 'Declaring it inside the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Keeps trying starts while the last range still shared a bit.', 'The first start (from the top) whose range ANDs to zero is the largest such start.', 'acc !== 0 means some bit survived in every number of the range.', 'Testing from x = 0 upward would need to scan all starts and keep the last success.', 'Searching downward for the first success.'),
      N(6, 'Lowers the start x by one.', 'Starts are tried from the largest down, so the first hit is the answer.', 'One subtraction.', 'x-- does the same; the assignment reads more plainly in the trace.', 'Stepping a candidate down.'),
      N(7, 'Begins the range AND with x itself.', 'The range x..n always contains x, and AND starts from its first member.', 'acc becomes x before the inner loop adds the rest.', 'Starting from -1 and looping from x would add one more step per start.', 'Folding a range with a binary operator.'),
      N(8, 'Runs j over every number after x up to n.', 'Every number in the range must take part in the AND.', 'j starts at x + 1 and stops after n.', 'Reusing the previous start\'s AND would avoid this repeat, which is exactly the better method.', 'The inner loop of a recompute-from-scratch brute force.'),
      N(9, 'ANDs j into the running result.', 'A bit survives only if every number so far has it.', 'acc & j keeps the bits set in both.', 'Math cannot do this cheaply; & is the direct tool.', 'Accumulating a bitwise AND.'),
      N(12, 'Returns the first start, from the top, whose range ANDs to zero.', 'Starts above x all left a shared bit, so x is the largest that works.', 'The loop ended because acc became 0 for this x.', 'Returning acc would return 0, not the start asked for.', 'Reporting where a downward search stopped.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to about n/2 starts are tried and each ANDs up to n/2 numbers again from scratch; only three numbers are stored.' },
  },
  better: {
    name: 'Extend the AND one number at a time',
    idea: 'Moving the start from x to x - 1 only adds one number to the range, so keep the AND from the previous range and AND in the new number. Stop as soon as the running AND reaches zero. One pass, linear in the distance walked.',
    watch: ['x', 'acc'],
    listing: `function solve({ n }) {
  let x = n;
  let acc = n;
  while (acc !== 0) {
    x = x - 1;
    acc = acc & x;
  }
  return x;
}`,
    notes: [
      header,
      N(2, 'Starts with the range holding only n.', 'The range x..n begins as the single number n.', 'x = n is the first start considered.', 'Starting below n would skip a candidate.', 'Opening a growing window from one end.'),
      N(3, 'Sets the running AND to n.', 'The AND of a one-number range is that number.', 'acc takes the value of n itself.', 'Starting acc at -1 and ANDing n in would take one more step.', 'Initialising a fold with its first member.'),
      N(4, 'Grows the range while some bit is still shared by all of it.', 'When acc reaches zero, the current start is the largest that works.', 'acc !== 0 is checked before each extension.', 'A for loop counting x down reads the same; while shows the stop rule directly.', 'Extending until a condition breaks.'),
      N(5, 'Moves the start one lower, adding x - 1 to the range.', 'Each lower start adds exactly one new number.', 'One subtraction.', 'Walking upward from 0 would give the smallest start, not the largest.', 'Growing a window by one.'),
      N(6, 'ANDs the new number into the running result.', 'The AND of x..n equals the AND of (x+1)..n with x, so nothing is recomputed.', 'acc & x keeps the bits every number so far shares.', 'Recomputing from scratch is the brute force this replaces.', 'Reusing a fold as the range grows.'),
      N(8, 'Returns the start at which the AND first became zero.', 'Every higher start left a shared bit, so this x is the largest valid one.', 'The loop has just stopped with acc = 0.', 'Returning x + 1 would be off by one: that range still shared a bit.', 'Reporting the stop point of a scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pass adds one number to the range and the start moves down at most about n/2 times; two numbers are stored.' },
  },
  optimal: {
    name: 'Highest power of two, minus one',
    idea: 'Let p be the largest power of two not above n. Every number from p to n has that top bit, so any start at or above p fails. Starting at p - 1 puts p - 1 and p side by side, and they share no bit, so the AND is zero. The answer is p - 1.',
    watch: ['p'],
    listing: `function solve({ n }) {
  let p = 1;
  while (p * 2 <= n) {
    p = p * 2;
  }
  return p - 1;
}`,
    notes: [
      header,
      N(2, 'Starts p at 1, the smallest power of two.', 'p climbs through powers of two until the next would pass n.', 'Since n is at least 1, p = 1 is always allowed.', 'Using 31 - Math.clz32(n) finds the top bit in one step, but only for n below 2^31.', 'Finding the highest set bit by doubling.'),
      N(3, 'Keeps doubling while the next power still fits under n.', 'p must end as the largest power of two that is at most n.', 'p * 2 <= n checks the next power before taking it.', 'Multiplication works for n up to 10^15, where << would overflow 32 bits.', 'Climbing powers of two.'),
      N(4, 'Doubles p to the next power of two.', 'The next power of two still fits, so take it.', 'p * 2 instead of p << 1 keeps exact values past 2^31.', 'Shifting is fine for small n but breaks for the original limits.', 'Stepping to the next power of two.'),
      N(6, 'Returns p - 1, the number just below the top power.', 'p - 1 has all lower bits set and p has only the top bit, so p - 1 AND p is 0, and any start of p or more keeps the top bit.', 'One subtraction.', 'Returning p would be one of the starts that still share the top bit.', 'All-ones-below-a-power tricks in bit problems.'),
    ],
    complexity: { time: 'O(log n)', space: 'O(1)', reason: 'p doubles each pass, so it reaches n in about log2(n) passes; one number is stored.' },
  },
  teaching: {
    statement: 'You are given a positive whole number n. Find the largest whole number x, with x at most n, such that the bitwise AND of all the numbers x, x + 1, …, n is zero.',
    inputFormat: 'n: one positive whole number (here 1 to 60; the original allows up to 10^15).',
    outputFormat: 'One whole number: the largest start x whose range x..n ANDs to zero.',
    intuition: 'Look at the top bit of n, worth p. Every number from p up to n carries that bit, so a range starting at p or higher can never AND to zero. A range starting at p - 1 contains both p - 1 (all lower bits set, top bit clear) and p (only the top bit set), which share nothing, so the AND is zero.',
    bruteForce: 'Try starts from n downward and, for each, AND the whole range again: O(n²). Keeping the running AND as the start moves down brings it to O(n).',
    optimal: 'Find the largest power of two p with p <= n by doubling, and return p - 1: O(log n) time, O(1) memory.',
    edgeCases: ['n = 1 → the answer is 0 (AND of 0 and 1 is 0, but 1 alone is 1).', 'n is itself a power of two, such as 32 → the answer is n - 1 = 31.', 'n = 2^k - 1 (all ones, such as 31) → the answer is only 15, half way down.', 'For the original limit n up to 10^15, shifts like 1 << k overflow 32 bits; use multiplication.'],
    mistakes: ['Returning p (the power of two) instead of p - 1.', 'Using << or Math.clz32 on values above 2^31, where JavaScript bitwise operators work on 32 bits only.', 'Stopping the downward scan one step late or early and returning x + 1.'],
    hints: ['Which bit do all the numbers from the top power of two up to n have in common?', 'What do p - 1 and p look like in binary, and what is their AND?'],
    interview: 'Say the brute force first, then point out that the AND only gets smaller as the range grows, then argue from the highest set bit. Mention the 64-bit concern: in Java or C++ use long; in JavaScript avoid 32-bit bitwise operators for n above 2^31.',
  },
  examples: [
    { name: 'Smallest n', raw: { n: '1' }, why: 'The range must reach down to 0; the answer is 0.' },
    { name: 'Just below a power of two', raw: { n: '31' }, why: 'All five low bits are set; the answer drops to 15, far below n.' },
    { name: 'A power of two', raw: { n: '32' }, why: 'n - 1 = 31 and 32 share no bit, so the answer is right below n.' },
    { name: 'In between', raw: { n: '45' }, why: 'The top bit of 45 is 32, so the answer is 31.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.2) return { n: S(2 ** randInt(rand, 0, 5)) };
    if (r < 0.3) return { n: S(randInt(rand, 1, 3)) };
    return { n: S(randInt(rand, 1, MAX_N)) };
  },
});
