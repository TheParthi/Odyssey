import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the bitwise OR of the sums of every subsequence of nums',
  'nums',
  'A plain function: the answer is one number built from simple loops.',
  'Finding which bits any total of chosen items can switch on, e.g. which flags a combination of weights can reach.',
);

function orPic(v: Vars, input: In): Viz {
  const total = input.nums.reduce((a, x) => a + x, 0);
  const width = Math.max(4, Math.ceil(Math.log2(total + 1)) + 1);
  const rows = input.nums.map((x, i) => ({ label: `nums[${S(i)}]`, value: x }));
  if (typeof v['s'] === 'number') rows.push({ label: 'this sum s', value: v['s'] });
  if (typeof v['v'] === 'number' && typeof v['x'] === 'number') rows.push({ label: `left of ${S(v['x'])} to count`, value: v['v'] });
  rows.push({ label: 'answer so far', value: typeof v['ans'] === 'number' ? v['ans'] : 0 });
  return { kind: 'bits', width, rows, hot: rows.length - 1 };
}

export const bitwiseOrOfAllSubsequenceSums = problem<In, number>({
  id: 'bitwise-or-of-all-subsequence-sums',
  title: 'Bitwise OR of All Subsequence Sums',
  source: restCredit(496, 'Bitwise OR of All Subsequence Sums', [
    page('TakeUForward practice page: "Bitwise OR of All Subsequence Sums"', 'https://takeuforward.org/practice/dsa/bitwise-or-of-all-subsequence-sums'),
    doocs(2505, 'Bitwise OR of All Subsequence Sums'),
    leetcode('bitwise-or-of-all-subsequence-sums', 2505, 'Bitwise OR of All Subsequence Sums'),
  ]),
  family: 'bits',
  catalogueIds: ['t0496'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 1000, separated by commas. 1 to 8 of them.' }],
  limits: '1–8 numbers, each 0–1000. (The original allows 10^5 numbers up to 10^9, so the answer needs 64 bits; eight numbers keep all 2⁸ subsequence sums visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const total = nums.reduce((a, x) => a + x, 0);
    const reach = new Array<boolean>(total + 1).fill(false);
    reach[0] = true;
    for (const x of nums) for (let t = total; t >= x; t--) if (reach[t - x] === true) reach[t] = true;
    let out = 0;
    reach.forEach((ok, t) => {
      if (ok) out |= t;
    });
    return out;
  },
  format: (o) => S(o),
  pic: orPic,
  brute: {
    name: 'List every subsequence sum, OR them together',
    idea: 'Start with the empty subsequence (sum 0). For each number, every sum so far either skips it or takes it, so the list of sums doubles. At the end OR all 2ⁿ sums together. Correct by definition, but 2ⁿ sums is hopeless for large n.',
    watch: ['x', 'sums', 's', 'ans'],
    listing: `function solve({ nums }) {
  let sums = [0];
  let ans = 0;
  for (const x of nums) {
    sums = sums.concat(sums.map((s) => s + x));
  }
  for (const s of sums) {
    ans |= s;
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts sums with 0, the sum of the empty subsequence.', 'Every subsequence is built by choosing, for each number, to skip it or take it, starting from nothing.', 'A one-element array.', 'Starting from [] would make every later step produce nothing.', 'Seeding a list of subset sums.'),
      N(3, 'Starts the answer ans at 0.', 'OR with 0 changes nothing, so 0 is the neutral start.', 'A plain number variable.', 'Starting from nums[0] would skip the general rule.', 'Accumulating with OR.'),
      N(4, 'Takes each number x in turn.', 'Each number doubles the set of subsequences: without x and with x.', 'A plain for … of loop.', 'Looping over bitmasks 0 … 2ⁿ − 1 lists the same subsequences.', 'Building all subsets one element at a time.'),
      N(5, 'Doubles the list: the old sums, then each old sum plus x.', 'Old sums are the subsequences without x; old sums + x are those with x.', 'map builds the "with x" sums; concat joins both halves into a new list.', 'Recomputing each subsequence\'s sum from scratch costs n per sum.', 'Subset sums by doubling.'),
      N(7, 'Takes each subsequence sum s.', 'Every sum contributes its bits to the answer.', 'There are 2ⁿ of them, including repeats.', 'Removing repeats first (a set of sums) is the dynamic-programming middle way.', 'Folding a list into one value.'),
      N(8, 'ORs s into the answer.', 'A bit is in the answer when at least one sum has it.', 'ans |= s keeps every bit already set and adds those of s; safe here because sums stay far below 2^31.', 'With the original limits the sums need 64 bits, and | in JavaScript works on 32 bits only.', 'Combining values with bitwise OR.'),
      N(10, 'Returns the OR of all sums.', 'Every subsequence sum has been ORed in.', 'ans is returned as it stands.', 'Returning the list of sums would answer a different question.', 'The end of an exhaustive fold.'),
    ],
    complexity: { time: 'O(2ⁿ)', space: 'O(2ⁿ)', reason: 'The list of sums doubles once per number, reaching 2ⁿ entries; each is ORed once and all are held at the end.' },
  },
  optimal: {
    name: 'Count the 1s at each bit, carry pairs upwards',
    idea: 'Count how many numbers have a 1 at each bit position. A bit can show up in some sum if at least one 1 lands there; two 1s at bit b can be added into one 1 at bit b + 1, so half the count carries upwards, like long addition. Scan the bits from low to high: every position with a positive count (after carries) is in the answer.',
    watch: ['x', 'v', 'b', 'cnt', 'ans'],
    listing: `function solve({ nums }) {
  const cnt = [];
  let v = 0;
  let b = 0;
  let ans = 0;
  for (const x of nums) {
    v = x;
    b = 0;
    while (v > 0) {
      cnt[b] = (cnt[b] ?? 0) + (v % 2);
      v = Math.floor(v / 2);
      b++;
    }
  }
  for (b = 0; b < cnt.length; b++) {
    if (cnt[b] > 0) {
      ans += 2 ** b;
    }
    if (cnt[b] > 1) {
      cnt[b + 1] = (cnt[b + 1] ?? 0) + Math.floor(cnt[b] / 2);
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Creates cnt, where cnt[b] counts the 1s available at bit b.', 'Which bits a sum can have depends only on how many 1s each position holds.', 'An array that grows as higher bits are seen.', 'A fixed array of 64 zeros works too but shows many empty places.', 'Counting bits per position.'),
      N(3, 'Declares v, the part of the current number not yet counted.', 'Bits are peeled off the number one at a time.', 'Declared up front so every step can show it.', 'Using x >> b would use 32-bit signed maths, unsafe for large inputs.', 'Loop variables declared up front.'),
      N(4, 'Declares b, the bit position.', 'It indexes cnt in both loops.', 'Declared once and reset by each loop.', 'Two separate counters would say the same.', 'Loop variables declared up front.'),
      N(5, 'Starts the answer ans at 0.', 'Bits are added to it as they are confirmed.', 'A plain number; it grows by powers of two.', 'Using |= would limit the answer to 32 bits.', 'Building a number bit by bit.'),
      N(6, 'Takes each number x.', 'Every number adds its 1s to the counts.', 'A plain for … of loop.', 'Order does not matter: counts only add up.', 'Scanning every input once.'),
      N(7, 'Copies x into v.', 'v will be divided down to 0 while x stays readable.', 'A plain assignment.', 'Changing x itself would make the step text confusing.', 'Working on a copy.'),
      N(8, 'Starts at bit 0, the lowest bit.', 'Division by 2 reveals bits from the lowest up.', 'b is reset for each number.', 'Starting from the highest bit needs the length first.', 'Resetting a position counter.'),
      N(9, 'Keeps going while v has bits left.', 'When v is 0 every 1 of this number has been counted.', 'v > 0 stops at the highest set bit.', 'Looping a fixed 32 times would waste steps on zeros.', 'Peeling bits off a number.'),
      N(10, 'Adds v\'s lowest bit to the count at position b.', 'That bit is one 1 available at position b.', 'v % 2 is the lowest bit; ?? 0 starts a new position at 0.', 'v & 1 is the same for values below 2^31.', 'Reading the lowest bit arithmetically.'),
      N(11, 'Drops the lowest bit of v.', 'The next bit becomes the lowest.', 'Math.floor(v / 2) is a right shift that stays exact for large values.', 'v >>= 1 breaks for values of 2^31 and above.', 'Shifting right with arithmetic.'),
      N(12, 'Moves to the next bit position.', 'The new lowest bit of v belongs one position higher.', 'b grows by one each pass.', 'Computing b from a logarithm would be fragile.', 'Advancing a position counter.'),
      N(15, 'Scans the bit positions from low to high.', 'Carries only move upwards, so each position is final once the ones below are done.', 'cnt.length grows when a carry reaches a new position, so the loop follows it.', 'A fixed limit of 64 positions is also safe.', 'Processing positions in carry order, like long addition.'),
      N(16, 'Checks whether any 1 is available at bit b.', 'With at least one 1 here, some subsequence sum has this bit set.', 'cnt[b] > 0 after carries from below.', 'Testing before adding the carry would miss bits made only by carries.', 'Deciding a bit of the answer.'),
      N(17, 'Adds bit b to the answer.', 'Some subsequence sum has this bit, so the OR does.', 'ans += 2 ** b sets the bit without 32-bit limits; each b is added at most once.', 'ans |= 1 << b fails from bit 31 up.', 'Setting a bit with arithmetic.'),
      N(19, 'Checks whether bit b has a pair of 1s to carry.', 'Two 1s at bit b add up to one 1 at bit b + 1.', 'Only counts of 2 or more carry.', 'Always writing cnt[b + 1] would grow cnt forever.', 'Carrying in binary addition.'),
      N(20, 'Carries half the count to bit b + 1.', 'Each pair of 1s at bit b can become one 1 at bit b + 1 in some sum.', 'Math.floor(cnt[b] / 2) pairs; ?? 0 creates the next position if needed.', 'Carrying the whole count would overstate the higher bits.', 'Propagating carries upwards.'),
      N(23, 'Returns the answer.', 'Every reachable bit has been added.', 'ans is a plain number, exact up to 2^53.', 'Returning cnt would not be the OR.', 'Returning a number built bit by bit.'),
    ],
    complexity: { time: 'O(n log M)', space: 'O(log M)', reason: 'Each of the n numbers is peeled bit by bit (log M bits for the largest value M); the scan visits about log(n·M) positions, and cnt holds one count per position.' },
  },
  teaching: {
    statement: 'A subsequence of nums is any choice of its entries (keeping order, possibly none). Each subsequence has a sum. Return the bitwise OR of the sums of all subsequences.',
    inputFormat: 'nums: a list of whole numbers, each 0 or more.',
    outputFormat: 'One whole number: the bitwise OR of every subsequence sum.',
    intuition: 'A bit is in the answer if some sum has it. Think of adding numbers in binary: 1s at the same position pair up and carry one position higher. So count the 1s per position, carry half of each count up, and every position left with a 1 available is reachable.',
    bruteForce: 'Build all 2ⁿ subsequence sums by doubling the list once per number, then OR them: O(2ⁿ) time and memory.',
    optimal: 'Count 1s per bit position, then sweep upwards adding half of each count to the next position; set every bit whose count is positive: O(n log M).',
    edgeCases: ['A single number → the answer is that number (the empty sum 0 adds nothing).', 'All zeros → 0.', 'Repeated numbers create carries: three 6s give sums 6, 12 and 18, so the answer is 30, more than the OR of the numbers.', 'With the original limits sums reach about 10^14, beyond 32 bits.'],
    mistakes: ['Answering with the OR of the numbers only, missing carries.', 'Using 32-bit operators (|, <<, >>) for values that need 64 bits.', 'Carrying the whole count instead of half of it.'],
    hints: ['Which bits can 5 + 5 have that 5 alone does not?', 'If bit b has k ones among the numbers, how many 1s can reach bit b + 1?'],
    interview: 'Confirm the empty subsequence does not matter (sum 0). Mention 2ⁿ enumeration, then the per-bit count with carries, and say why the answer needs 64 bits under the original limits.',
  },
  examples: [
    { name: 'Two numbers', raw: { nums: '3, 5' }, why: 'Sums 0, 3, 5 and 8: their OR is 15, which has bit 3 set only by the sum 3 + 5.' },
    { name: 'A single zero', raw: { nums: '0' }, why: 'The smallest input: no bit is ever set, so the answer is 0.' },
    { name: 'Carries from repeats', raw: { nums: '6, 6, 6' }, why: 'Three 1s at bits 1 and 2 carry upwards; the answer 30 is far more than 6.' },
    { name: 'Powers of two', raw: { nums: '1, 2, 4, 8, 16, 32, 64, 128' }, why: 'Eight numbers make every sum from 0 to 255, so the answer is 255.' },
    { name: 'Large values', raw: { nums: '1000, 999, 7' }, why: 'Many bits per number, overlapping 1s and carries at several positions.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.4 ? 15 : 1000;
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
