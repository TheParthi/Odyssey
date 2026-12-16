import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns how many subarrays hold more 1s than 0s, modulo 1,000,000,007',
  'nums',
  'A plain function is enough: the input is one list and the answer one number.',
  'Counting windows whose balance of two kinds of event is positive (wins over losses, up days over down days).',
);

function parseBits(raw: string | undefined): Parsed<number[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('nums', 'Enter at least one bit (0 or 1), separated by commas or spaces.');
  if (parts.length > 12) return err('nums', `${S(parts.length)} bits is over the limit of 12.`);
  const bad = parts.find((p) => p !== '0' && p !== '1');
  if (bad !== undefined) return err('nums', `"${bad}" is not a 0 or a 1.`);
  return { ok: true, input: parts.map(Number) };
}

export const countSubarraysWithMoreOnesThanZeros = problem<In, number>({
  id: 'count-subarrays-with-more-ones-than-zeros',
  title: 'Count Subarrays With More Ones Than Zeros',
  source: restCredit(511, 'Count Subarrays With More Ones Than Zeros', [
    page('TakeUForward practice page: "Count Subarrays With More Ones Than Zeros"', 'https://takeuforward.org/practice/dsa/count-subarrays-with-more-ones-than-zeros'),
    doocs(2031, 'Count Subarrays With More Ones Than Zeros'),
    leetcode('count-subarrays-with-more-ones-than-zeros', 2031, 'Count Subarrays With More Ones Than Zeros'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0511'],
  fields: [{ name: 'nums', label: 'Bits', hint: '1 to 12 values, each 0 or 1, separated by commas or spaces.' }],
  limits: '1–12 bits. (The original allows up to 100,000 bits, which is why the count is taken modulo 1,000,000,007; twelve keeps every subarray visible.)',
  parse(raw): Parsed<In> {
    const a = parseBits(raw['nums']);
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const pre = [0];
    for (const x of nums) pre.push((pre[pre.length - 1] ?? 0) + (x === 1 ? 1 : -1));
    let total = 0;
    pre.forEach((b, j) => {
      total += pre.slice(0, j).filter((a) => a < b).length;
    });
    return total % 1000000007;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const range: [number, number] | null = marks['i'] !== undefined && marks['j'] !== undefined ? [marks['i'], marks['j']] : null;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow every subarray from every start',
    idea: 'Fix a start i and extend the end j one step at a time, keeping balance = ones minus zeros of nums[i..j]. Every time the balance is positive, that subarray counts. All n(n + 1)/2 subarrays are checked, each in O(1) thanks to the running balance.',
    watch: ['i', 'j', 'balance', 'count'],
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    let balance = 0;
    for (let j = i; j < nums.length; j++) {
      balance += nums[j] === 1 ? 1 : -1;
      if (balance > 0) {
        count = (count + 1) % MOD;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Names the modulus, 1,000,000,007.', 'With 100,000 bits there can be about 5·10^9 subarrays, so the count is reported modulo this prime.', 'A constant used every time count grows.', 'Taking the remainder only at the end risks overflow in fixed-width languages.', 'Problems whose answer can exceed a 32-bit integer.'),
      N(3, 'Starts the count of good subarrays at 0.', 'No subarray has been checked yet.', 'A plain number kept below MOD.', 'Storing the subarrays themselves would waste memory.', 'Counting matches during an exhaustive search.'),
      N(4, 'Picks the start of the subarray, i.', 'Every index can begin a good subarray.', 'i runs over every index.', 'Fixing the end and growing leftwards works the same way.', 'The outer loop of an all-subarrays scan.'),
      N(5, 'Resets the balance for a new start.', 'balance describes nums[i..j], so it begins empty for each new i.', 'Ones minus zeros of an empty subarray is 0.', 'Recounting ones and zeros from scratch for each j would add a third loop.', 'A running total per starting point.'),
      N(6, 'Extends the end of the subarray, j.', 'Each j makes the subarray nums[i..j] one element longer.', 'j runs from i to the last index.', 'Starting j at i + 1 would skip the one-element subarrays.', 'The inner loop of an all-subarrays scan.'),
      N(7, 'Adds +1 for a 1 or -1 for a 0 to the balance.', 'Ones exceed zeros exactly when ones minus zeros is positive.', 'A conditional expression maps each bit to +1 or -1.', 'Keeping two counters (ones, zeros) works but needs a comparison of both.', 'Turning a "more A than B" test into a sign test.'),
      N(8, 'Checks whether nums[i..j] has more 1s than 0s.', 'Only a strictly positive balance counts; an equal split does not.', 'A single comparison with 0.', 'Using >= 0 would also count balanced subarrays, which is wrong.', 'Filtering subarrays by a property.'),
      N(9, 'Counts this subarray, modulo MOD.', 'nums[i..j] is good, so the answer grows by one.', 'Adds 1, then keeps the remainder by MOD.', 'Taking the remainder rarely would be faster but needs care with overflow.', 'Modular counting.'),
      N(13, 'Returns the number of good subarrays.', 'Every subarray has been checked once.', 'count is already reduced modulo MOD.', 'Returning count + 1 or similar would count the empty subarray, which is not allowed.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are n(n + 1)/2 subarrays and the running balance makes each one O(1); only a few numbers are stored.' },
  },
  optimal: {
    name: 'Prefix balance + Fenwick tree of earlier balances',
    idea: 'Let P be the running balance (ones minus zeros) of each prefix, starting with P = 0 for the empty prefix. nums[a..b] is good exactly when P after b is greater than P before a. So for each new prefix, count the earlier prefixes with a smaller balance — a Fenwick tree over balance values answers that in O(log n).',
    watch: ['x', 'prefix', 'k', 'less', 'count', 'tree'],
    pic(v, input) {
      const tree = Array.isArray(v['tree']) ? (v['tree'] as number[]) : new Array<number>(2 * input.nums.length + 2).fill(0);
      const marks: Record<string, number> = {};
      if (typeof v['prefix'] === 'number' && v['prefix'] < tree.length) marks['prefix'] = v['prefix'];
      if (typeof v['k'] === 'number' && v['k'] > 0 && v['k'] < tree.length) marks['k'] = v['k'];
      return arrayViz(tree, { marks, highlight: marks['k'] === undefined ? [] : [marks['k']] });
    },
    listing: `function solve({ nums }) {
  const MOD = 1000000007;
  const n = nums.length;
  const tree = new Array(2 * n + 2).fill(0);
  let prefix = n + 1;
  let count = 0;
  let k = 0;
  let less = 0;
  for (k = prefix; k < tree.length; k += k & -k) {
    tree[k] += 1;
  }
  for (const x of nums) {
    prefix += x === 1 ? 1 : -1;
    less = 0;
    for (k = prefix - 1; k > 0; k -= k & -k) {
      less += tree[k];
    }
    count = (count + less) % MOD;
    for (k = prefix; k < tree.length; k += k & -k) {
      tree[k] += 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Names the modulus, 1,000,000,007.', 'The count of good subarrays can reach about 5·10^9 for 100,000 bits.', 'A constant applied whenever count grows.', 'A BigInt would avoid the modulus but the problem asks for the remainder.', 'Problems whose answer can exceed a 32-bit integer.'),
      N(3, 'Saves the length, n.', 'Balances range from -n to n, which sets the tree size and the shift.', 'Reads nums.length once into a constant.', 'Using a hash map of balances would avoid the shift but lose the prefix queries.', 'Sizing a Fenwick tree from the value range.'),
      N(4, 'Makes the Fenwick tree over shifted balances, all zeros.', 'Balance b is stored at index b + n + 1, so -n..n becomes 1..2n + 1 (index 0 unused).', '2n + 2 slots cover indices 0..2n + 1.', 'Sorting and compressing the balances is needed only when values are not a small range.', 'A Fenwick tree indexed by value (a counting tree).'),
      N(5, 'Starts the running balance at 0, shifted to index n + 1.', 'The empty prefix has balance 0 and must be counted as an earlier prefix.', 'prefix always holds the shifted balance, ready to use as a tree index.', 'Storing the raw balance and shifting at each use invites off-by-one errors.', 'Shifting negative values into a positive index range.'),
      N(6, 'Starts the count of good subarrays at 0.', 'Answers are added one prefix at a time.', 'A plain number kept below MOD.', 'Collecting the pairs would cost far more memory.', 'Accumulating counts while sweeping.'),
      N(7, 'Declares the tree index k once for all three loops.', 'The loops reuse one variable, which keeps the watched values readable.', 'let k = 0 before any loop; each loop sets its own start.', 'A separate let in each for header would hide k between loops.', 'Reusing a loop variable across several walks.'),
      N(8, 'Declares less, the number of earlier prefixes below the current one.', 'It is recomputed for each element and added to the count.', 'Starts at 0; reset before each query.', 'Returning the count from a helper function would split the listing.', 'Holding the result of a range query.'),
      N(9, 'Climbs the tree from the empty prefix\'s index.', 'The empty prefix (balance 0) must be in the tree before any element is read.', 'k starts at n + 1 and grows by its lowest set bit until it leaves the tree.', 'Walking every index above would be O(n).', 'The upward walk of a Fenwick point update.'),
      N(10, 'Adds one to the tree slot k.', 'Slot k covers a block of balances that includes this one, so its count grows.', 'A += 1 on one slot.', 'Writing only tree[prefix] would make queries O(n).', 'Recording one occurrence of a value.'),
      N(12, 'Takes the next bit, x.', 'Each bit ends a new prefix, and every good subarray ends at some bit.', 'A for…of loop over nums.', 'Indexing with a counter works the same.', 'A left-to-right sweep over prefixes.'),
      N(13, 'Moves the balance up for a 1 or down for a 0.', 'prefix now describes the prefix ending at this bit.', 'Adds +1 or -1 to the shifted balance.', 'Counting ones and zeros separately needs a subtraction each time.', 'Running prefix sums of ±1 values.'),
      N(14, 'Resets less for this prefix.', 'less counts earlier prefixes for this bit only.', 'Set to 0 before the query walk.', 'Forgetting the reset carries the last element\'s count over.', 'Preparing an accumulator for a query.'),
      N(15, 'Walks down the tree from the index just below prefix.', 'Earlier prefixes with a strictly smaller balance sit at indices 1..prefix - 1.', 'k starts at prefix - 1 and drops its lowest set bit until it reaches 0.', 'Starting at prefix would also count equal balances, which give balanced subarrays.', 'The downward walk of a Fenwick prefix query.'),
      N(16, 'Adds slot k\'s count to less.', 'The visited slots cover indices 1..prefix - 1 without overlap.', 'Reads one tree slot.', 'Scanning every smaller balance one by one would be O(n).', 'Summing disjoint blocks of a Fenwick tree.'),
      N(18, 'Adds the good subarrays ending here to the count.', 'Each earlier prefix with a smaller balance starts one good subarray ending at this bit.', 'Adds less, then keeps the remainder by MOD.', 'Adding before the query would count nothing new.', 'Counting pairs i < j with P[i] < P[j].'),
      N(19, 'Climbs the tree from the current prefix\'s index.', 'This prefix becomes an earlier prefix for every later bit.', 'k starts at prefix and grows by its lowest set bit.', 'Inserting before the query would let a prefix pair with itself (harmless here, but muddled).', 'Inserting a value into a counting Fenwick tree.'),
      N(20, 'Adds one to the tree slot k.', 'Every slot whose block contains this balance counts it now.', 'A += 1 on one slot.', 'A plain count array would make queries linear.', 'Recording one occurrence of a value.'),
      N(23, 'Returns the number of good subarrays.', 'Every bit has added the good subarrays that end at it.', 'count is already reduced modulo MOD.', 'Returning less would give only the last bit\'s share.', 'The end of a sweep-and-count.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n bits does one Fenwick query and one update, each O(log n); the tree holds 2n + 2 counters.' },
  },
  teaching: {
    statement: 'You are given a list of bits, each 0 or 1. Count the non-empty contiguous subarrays in which the number of 1s is strictly greater than the number of 0s. The count can be huge for long lists, so return it modulo 1,000,000,007.',
    inputFormat: 'nums: a list of bits, each 0 or 1.',
    outputFormat: 'One number: how many subarrays have more 1s than 0s, taken modulo 1,000,000,007.',
    intuition: 'Write each 1 as +1 and each 0 as -1. A subarray has more 1s exactly when its sum is positive, and a subarray sum is a difference of two prefix sums. So count pairs of prefixes (earlier, later) where the later prefix is larger — a classic job for a counting Fenwick tree.',
    bruteForce: 'Fix each start, extend the end one bit at a time with a running balance, and count positive balances: O(n²) time, O(1) memory.',
    optimal: 'Sweep the prefix balances; for each, ask a Fenwick tree how many earlier balances are smaller, then insert it: O(n log n) time, O(n) memory.',
    edgeCases: ['A single bit: 1 gives one good subarray, 0 gives none.', 'All zeros: no subarray qualifies, the answer is 0.', 'All ones: every one of the n(n + 1)/2 subarrays counts.', 'Equal numbers of 1s and 0s do not count; the excess must be strict.', 'Up to 100,000 bits: quadratic work is too slow and the count needs the modulus.'],
    mistakes: ['Counting balanced subarrays (sum 0) as good.', 'Forgetting the empty prefix (balance 0) before the first bit, which loses every good subarray that starts at index 0.', 'Indexing the tree with a negative balance instead of shifting it by n + 1.'],
    hints: ['If 0 becomes -1, what does "more 1s than 0s" say about the subarray\'s sum?', 'A subarray sum is prefix[end] - prefix[start]. For a fixed end, how many starts make it positive?'],
    interview: 'Say the ±1 mapping out loud, then reduce to counting pairs of prefix sums with P[i] < P[j] — like counting inversions. Give the O(n²) baseline, then the Fenwick tree (or merge sort). For extra credit: because the balance moves by exactly 1 per step, a count array and a running "smaller than current" total give O(n).',
  },
  examples: [
    { name: 'Mixed bits', raw: { nums: '1, 0, 1, 1, 0, 0, 1' }, why: 'Good subarrays start and end in many places, including some that start at index 0 (they need the empty prefix).' },
    { name: 'All zeros', raw: { nums: '0, 0, 0' }, why: 'No subarray has a single 1, so the answer is 0 and the count line never runs in the brute force.' },
    { name: 'All ones', raw: { nums: '1, 1, 1, 1' }, why: 'Every subarray counts: 4 · 5 / 2 = 10.' },
    { name: 'Single zero bit', raw: { nums: '0' }, why: 'The smallest input: the one subarray [0] has more zeros, so the answer is 0.' },
    { name: 'Alternating', raw: { nums: '0, 1, 0, 1, 0, 1, 1' }, why: 'Many subarrays are exactly balanced and must not be counted; only those with an extra 1 do.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const p = rand();
    return { nums: Array.from({ length: n }, () => (rand() < p ? '1' : '0')).join(', ') };
  },
});
