import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly cost1: number;
  readonly cost2: number;
}

const header = solveNote(
  'returns the cheapest total price for s when any even-length piece may be cut into two equal halves, again and again',
  's, cost1 and cost2',
  'A function with an inner helper: the helper needs s and the two costs without passing them on every call.',
  'Halving decisions: storage blocks, quadtrees and any "split in two or keep whole" pricing.',
);

const N_BEST = (line: number, extra: string) =>
  N(line, 'Declares best, the cheapest price for the piece of length len starting at lo.', 'The whole answer is best for the full string; each piece decides the same way.', `It either keeps the piece whole or, if len is even, cuts it in half. ${extra}`, 'A memo table is unnecessary: each piece is reached by exactly one path.', 'Recursive "keep or split" decisions over halves.');

export const minimumCostToPartitionABinaryString = problem<In, number>({
  id: 'minimum-cost-to-partition-a-binary-string',
  title: 'Minimum Cost to Partition a Binary String',
  source: restCredit(1322, 'Minimum Cost to Partition a Binary String', [
    page('TakeUForward practice page: "Minimum Cost to Partition a Binary String"', 'https://takeuforward.org/practice/dsa/minimum-cost-to-partition-a-binary-string'),
  ]),
  family: 'recursion',
  catalogueIds: ['t1322'],
  fields: [
    { name: 's', label: 'Binary string s', hint: 'Only 0 and 1, 1 to 16 characters, e.g. 10010000.' },
    { name: 'cost1', label: 'cost1 (pieces with a 1)', hint: 'A whole number from 1 to 100000: a piece with ones costs length × ones × cost1.' },
    { name: 'cost2', label: 'cost2 (all-zero pieces)', hint: 'A whole number from 1 to 100000: the flat price of a piece with no ones.' },
  ],
  limits: 's has 1–16 characters; cost1 and cost2 from 1 to 100000. (The original allows 100,000 characters; sixteen keeps every piece visible.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 16, alphabet: /^[01]+$/, describe: 'the characters 0 and 1' });
    if (!s.ok) return s;
    const c1 = intValue(raw['cost1'], 'cost1', 1, 100000);
    if (!c1.ok) return c1;
    const c2 = intValue(raw['cost2'], 'cost2', 1, 100000);
    if (!c2.ok) return c2;
    return { ok: true, input: { s: s.input, cost1: c1.input, cost2: c2.input } };
  },
  oracle({ s, cost1, cost2 }) {
    const price = (piece: string): number => {
      const ones = piece.split('').filter((ch) => ch === '1').length;
      return ones === 0 ? cost2 : piece.length * ones * cost1;
    };
    let size = s.length;
    while (size % 2 === 0) size /= 2;
    let pieces: string[] = [];
    for (let k = 0; k < s.length; k += size) pieces.push(s.slice(k, k + size));
    let costs: number[] = pieces.map(price);
    while (pieces.length > 1) {
      const up: string[] = [];
      const upCost: number[] = [];
      for (let k = 0; k < pieces.length; k += 2) {
        const joined = (pieces[k] ?? '') + (pieces[k + 1] ?? '');
        up.push(joined);
        upCost.push(Math.min(price(joined), (costs[k] ?? 0) + (costs[k + 1] ?? 0)));
      }
      pieces = up;
      costs = upCost;
    }
    return costs[0] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const hot: number[] = [];
    if (typeof v['lo'] === 'number' && typeof v['len'] === 'number') {
      for (let k = v['lo']; k < v['lo'] + v['len']; k++) hot.push(k);
    } else if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
    const done: number[] = [];
    if (typeof v['i'] === 'number' && typeof v['lo'] === 'number') {
      for (let k = v['lo']; k < Math.min(v['i'], input.s.length); k++) done.push(k);
    }
    return textViz([{ label: 's', text: input.s, hot, done }], 'lit = the piece being priced');
  },
  brute: {
    name: 'Recurse on halves, counting ones each time',
    idea: 'For a piece, count its ones by reading it, price it whole, and if its length is even also price the best way to handle its two halves (recursively); keep the cheaper. Every level rereads its characters, so the counting costs n per level.',
    watch: ['lo', 'len', 'ones', 'i', 'own', 'half', 'split'],
    listing: `function solve({ s, cost1, cost2 }) {
  function best(lo, len) {
    let ones = 0;
    for (let i = lo; i < lo + len; i++) {
      if (s[i] === '1') ones++;
    }
    const own = ones === 0 ? cost2 : len * ones * cost1;
    if (len % 2 === 1) {
      return own;
    }
    const half = len / 2;
    const split = best(lo, half) + best(lo + half, half);
    return Math.min(own, split);
  }
  return best(0, s.length);
}`,
    notes: [
      header,
      N_BEST(2, 'The ones are counted by reading the piece.'),
      N(3, 'Starts the count of ones in this piece at zero.', 'The price of a piece depends on how many ones it holds.', 'ones grows by one for each 1 read below.', 'A prefix-sum array would answer this in one subtraction; that is the optimal version.', 'Counting inside a sub-range.'),
      N(4, 'Reads every character of the piece, positions lo to lo + len - 1.', 'Every 1 in the piece must be counted.', 'i walks the piece left to right.', 'Rereading pieces at every level is what costs O(n log n) in total.', 'Scanning a sub-range.'),
      N(5, 'Counts this character if it is a 1.', 'Only ones change the price.', 'One comparison with the character \'1\'.', 'ones += Number(s[i]) does the same arithmetically.', 'Counting matches in a scan.'),
      N(7, 'Prices the piece kept whole, own.', 'No ones: the flat cost2. Otherwise length × ones × cost1.', 'A conditional expression picks the rule.', 'Splitting the two rules into an if/else block is the same.', 'Applying a two-case price rule.'),
      N(8, 'Checks whether the piece has odd length.', 'Only even pieces may be cut into two equal halves.', 'len % 2 is 1 for odd lengths.', 'Testing len === 1 alone would miss pieces like 3 or 5 that also cannot be cut.', 'The base case of a halving recursion.'),
      N(9, 'Returns the whole-piece price for an odd piece.', 'There is no other option for it.', 'own was computed above.', 'Recursing on uneven parts would break the rules.', 'Returning from a base case.'),
      N(11, 'Works out the half length.', 'Both halves have this length.', 'len is even here, so len / 2 is whole.', 'Math.floor is unnecessary after the odd check.', 'Preparing a split into equal parts.'),
      N(12, 'Prices the best handling of the two halves, split.', 'A cut piece costs what its two halves cost, each chosen as cheaply as possible.', 'Two recursive calls: the left half at lo, the right half at lo + half.', 'Trying other cut points is not allowed by the rules.', 'Divide and conquer: solve both halves, combine.'),
      N(13, 'Returns the cheaper of keeping the piece whole or cutting it.', 'Each piece is free to choose either option.', 'Math.min compares the two totals.', 'Always cutting is wrong: an all-ones piece can be cheaper whole.', 'Choosing the better of two options.'),
      N(15, 'Prices the whole string.', 'The full string is the first piece.', 'best(0, s.length) starts the recursion.', 'Calling best without the length would need the length read inside.', 'Starting a recursion from the top.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(log n)', reason: 'Every level of halving rereads all n characters, and there are at most log2(n) + 1 levels; the recursion is log n deep.' },
  },
  optimal: {
    name: 'Prefix sums and stopping at all-zero pieces',
    idea: 'Build a prefix count of ones once, so any piece\'s ones are one subtraction. A piece with no ones always costs cost2 whole (cutting it costs at least 2 · cost2), so the recursion stops there. Every piece is then priced in O(1).',
    watch: ['pre', 'i', 'lo', 'len', 'ones', 'own', 'half', 'split'],
    listing: `function solve({ s, cost1, cost2 }) {
  const pre = [0];
  for (let i = 0; i < s.length; i++) {
    pre.push(pre[i] + (s[i] === '1' ? 1 : 0));
  }
  function best(lo, len) {
    const ones = pre[lo + len] - pre[lo];
    if (ones === 0) {
      return cost2;
    }
    const own = len * ones * cost1;
    if (len % 2 === 1) {
      return own;
    }
    const half = len / 2;
    const split = best(lo, half) + best(lo + half, half);
    return Math.min(own, split);
  }
  return best(0, s.length);
}`,
    notes: [
      header,
      N(2, 'Starts the prefix-count array pre with a 0.', 'pre[k] will be the number of ones among the first k characters.', 'The leading 0 makes pre[lo + len] - pre[lo] work even when lo is 0.', 'Recounting each piece is the brute force this removes.', 'Setting up prefix sums.'),
      N(3, 'Walks every character once.', 'Each character adds to the running count.', 'i runs from 0 to s.length - 1.', 'A reduce would hide the steps.', 'Building prefix sums in one pass.'),
      N(4, 'Appends the count of ones up to and including position i.', 'Later, any piece\'s ones come from two entries.', 'pre[i] is the count before i; add 1 if s[i] is a 1.', 'Storing counts of zeros instead would work with the length subtracted.', 'The prefix-sum update line.'),
      N_BEST(6, 'The ones come from the prefix array.'),
      N(7, 'Gets the ones in this piece from the prefix array.', 'One subtraction replaces reading the whole piece.', 'pre[lo + len] - pre[lo] counts ones in positions lo to lo + len - 1.', 'A loop over the piece gives the same number in len steps.', 'Range count with prefix sums.'),
      N(8, 'Checks whether the piece has no ones.', 'An all-zero piece costs cost2 whole and at least 2 · cost2 if cut, so keeping it is always best.', 'Its halves would also be all zero, so nothing below needs visiting.', 'Recursing anyway gives the same answer with more calls.', 'Pruning a branch whose answer is known.'),
      N(9, 'Returns the flat price cost2 for an all-zero piece.', 'Whole is always cheapest for it.', 'cost2 does not depend on the length.', 'Comparing with the split here would waste calls.', 'Returning early from a pruned branch.'),
      N(11, 'Prices the piece kept whole, own.', 'With at least one 1, the rule is length × ones × cost1.', 'Plain multiplication; it stays below 2^53 for the original limits.', 'Using the brute\'s conditional is unnecessary now that zero pieces returned.', 'Applying the price rule.'),
      N(12, 'Checks whether the piece has odd length.', 'Odd pieces cannot be cut.', 'len % 2 is 1 for odd lengths.', 'Testing len === 1 alone would miss lengths like 3.', 'The base case of a halving recursion.'),
      N(13, 'Returns the whole-piece price for an odd piece.', 'Keeping it whole is the only option.', 'own was computed on line 11.', 'Recursing on unequal parts would break the rules.', 'Returning from a base case.'),
      N(15, 'Works out the half length.', 'Both halves have this length.', 'len is even here, so len / 2 is whole.', 'A bit shift len >> 1 does the same.', 'Preparing a split into equal parts.'),
      N(16, 'Prices the best handling of both halves, split.', 'A cut piece costs the best price of each half.', 'Two recursive calls, left half at lo and right half at lo + half.', 'Other cut points are not allowed.', 'Divide and conquer: solve both halves, combine.'),
      N(17, 'Returns the cheaper of whole or cut.', 'Each piece chooses its better option.', 'Math.min compares the two totals.', 'Always cutting can cost more when ones are dense.', 'Choosing the better of two options.'),
      N(19, 'Prices the whole string.', 'The full string is the first piece.', 'best(0, s.length) starts the recursion.', 'An iterative bottom-up pass over levels gives the same result.', 'Starting a recursion from the top.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The prefix array takes one pass; there are fewer than 2n pieces in the halving tree and each is priced in O(1). The prefix array holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'A binary string s is priced piece by piece. A piece with no 1s costs a flat cost2. A piece with at least one 1 costs its length × its number of 1s × cost1. You start with the whole string as one piece. Any piece of even length may be cut into two equal halves, and each half may be cut again under the same rule, as often as you like. Return the smallest possible total price.',
    inputFormat: 's: a string of 0s and 1s. cost1 and cost2: positive whole numbers.',
    outputFormat: 'One whole number: the minimum total price.',
    intuition: 'Each piece faces the same choice: stay whole, or (if even) become two halves that each choose for themselves. That is a recursion on the halving tree. The only repeated work is counting ones, which prefix sums make instant, and all-zero pieces never benefit from cutting.',
    bruteForce: 'Recurse on halves and count ones by reading each piece: O(n log n) time.',
    optimal: 'Prefix sums of ones plus the same recursion, stopping at all-zero pieces: O(n) time, O(n) memory.',
    edgeCases: ['A single character cannot be cut: its price is cost1 for "1" or cost2 for "0".', 'An odd-length string cannot be cut at all, so the answer is its whole price.', 'An all-zero string costs exactly cost2, whatever its length.', 'Long strings (100,000 characters) make prices up to about 10^15: use 64-bit integers.'],
    mistakes: ['Allowing cuts of odd pieces, or cuts at positions other than the middle.', 'Forgetting that an all-zero piece costs a flat cost2, not length × cost2.', 'Always cutting as deep as possible: dense pieces of ones can be cheaper whole.'],
    hints: ['Which pieces can ever appear? Think of the string halved again and again.', 'How can you get the number of ones in a piece without reading it?', 'Is cutting an all-zero piece ever worth it?'],
    interview: 'Ask whether cuts must be exactly in the middle and whether odd pieces can be cut. Then describe the halving tree, the prefix-sum count and the all-zero pruning; mention 64-bit totals.',
  },
  examples: [
    { name: 'Single character', raw: { s: '1', cost1: '5', cost2: '3' }, why: 'Length 1 cannot be cut, so the price is 1 × 1 × 5 = 5.' },
    { name: 'All zeros', raw: { s: '0000', cost1: '4', cost2: '7' }, why: 'No ones: the whole string costs the flat 7, and cutting could only cost more.' },
    { name: 'Odd halves stop early', raw: { s: '110100', cost1: '1', cost2: '10' }, why: 'Whole costs 6 × 3 = 18; the halves 110 and 100 have odd length, cost 6 and 3: the answer is 9.' },
    { name: 'Deep cuts pay off', raw: { s: '10000000', cost1: '1', cost2: '1' }, why: 'Whole costs 8; cutting down to 10 | 00 | 0000 costs 2 + 1 + 1 = 4.' },
    { name: 'Mixed choices', raw: { s: '1001', cost1: '3', cost2: '2' }, why: 'Whole costs 24; each half 10 or 01 is cheaper cut (3 + 2 = 5 against 6): the answer is 10.' },
  ],
  generate(rand) {
    const len = rand() < 0.6 ? [1, 2, 4, 8, 16][randInt(rand, 0, 4)] ?? 8 : randInt(rand, 1, 16);
    const s = randWord(rand, len, rand() < 0.3 ? '0001' : '01');
    const hi = rand() < 0.7 ? 10 : 100000;
    return { s, cost1: S(randInt(rand, 1, hi)), cost2: S(randInt(rand, 1, hi)) };
  },
});
