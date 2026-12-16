import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intList, intValue, nums, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';
import { formatSets } from './odd-subsets.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const MAX_N = 6;
const WIDTH = 10;

const header = solveNote(
  'returns every non-empty subset of nums whose XOR equals k',
  'nums and k',
  'A plain function; each subset is chosen by the bits of a counter.',
  'Finding groups of values whose bits cancel out to a target pattern.',
);

function bitsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
  const rows = input.nums.map((x, j) => ({ label: `nums[${S(j)}] = ${S(x)}${(mask >> j) & 1 ? ' (chosen)' : ''}`, value: x }));
  rows.push({ label: `k = ${S(input.k)}`, value: input.k });
  let hot: number | null = null;
  const table = nums(v['xr']);
  const x = typeof v['x'] === 'number' ? v['x'] : mask > 0 && mask < table.length ? table[mask] : undefined;
  if (typeof x === 'number') {
    rows.push({ label: `XOR of the chosen numbers = ${S(x)}`, value: x });
    hot = rows.length - 1;
  }
  return { kind: 'bits', width: WIDTH, rows, hot };
}

export const combinationXor = problem<In, number[][]>({
  id: 'combination-xor',
  title: 'Combination XOR',
  source: restCredit(721, 'Combination XOR', [tufPage('combination-xor', 'Combination XOR')]),
  family: 'bits',
  catalogueIds: ['t0721'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `1 to ${S(MAX_N)} different whole numbers from 0 to 1000, separated by commas.` },
    { name: 'k', label: 'Target k', hint: 'A whole number from 0 to 1000.' },
  ],
  limits: `1–${S(MAX_N)} different numbers, each 0 to 1000; k from 0 to 1000. (The original allows up to 10 numbers; ${S(MAX_N)} keeps all 2^n subsets short enough to watch.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: 1000 });
    if (!a.ok) return a;
    if (new Set(a.input).size !== a.input.length) return err('nums', 'The numbers must all be different.');
    const k = intValue(raw['k'], 'k', 0, 1000);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums: list, k }) {
    const out: number[][] = [];
    const walk = (at: number, chosen: number[]): void => {
      if (at === list.length) {
        if (chosen.length > 0 && chosen.reduce((s, x) => s ^ x, 0) === k) out.push([...chosen]);
        return;
      }
      walk(at + 1, [...chosen, list[at] ?? 0]);
      walk(at + 1, chosen);
    };
    walk(0, []);
    return out;
  },
  format: formatSets,
  pic: bitsPic,
  brute: {
    name: 'Every subset, XOR it from scratch',
    idea: 'Each counter value from 1 to 2^n - 1 names one non-empty subset: bit j set means nums[j] is in. For each, XOR the chosen numbers together and keep the subset if the result is k. Every subset rereads all n positions.',
    watch: ['mask', 'i', 'x', 'pick', 'result'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const result = [];
  let mask = 0;
  let i = 0;
  let x = 0;
  let pick = [];
  for (mask = 1; mask < (1 << n); mask++) {
    x = 0;
    pick = [];
    for (i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        x ^= nums[i];
        pick.push(nums[i]);
      }
    }
    if (x === k) result.push(pick);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are, n.', 'The counter runs up to 2^n and the inner loop over n positions.', 'Read once from nums.length.', 'Reading nums.length each time is fine too; n is shorter to read.', 'Sizing a bitmask enumeration.'),
      N(3, 'Creates the list of matching subsets.', 'Every subset whose XOR is k is added here.', 'An empty array of arrays.', 'Counting instead of listing would answer a different question.', 'Collecting the output of an enumeration.'),
      N(4, 'Declares mask, the counter whose bits pick a subset.', 'Declared before the loop so the trace can show it on every step.', 'It runs from 1 to 2^n - 1.', 'Recursion (take / skip) lists the same subsets.', 'Bitmask subset enumeration.'),
      N(5, 'Declares i, the position being looked at.', 'Each bit of mask is read by position.', 'Reset by the inner loop for each mask.', 'A const inside the loop would hide it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares x, the XOR of the chosen numbers.', 'The match test compares this with k.', 'Reset to 0 for each subset, since 0 is the identity for XOR.', 'Reusing the XOR of a smaller subset is what the optimal method does.', 'Accumulating a subset XOR.'),
      N(7, 'Declares pick, the chosen numbers of the current subset.', 'A matching subset is stored as this list.', 'A fresh array is made for each mask.', 'Reusing one array would make every stored subset the same object.', 'Building one output item.'),
      N(8, 'Walks the counter through every non-empty subset.', 'Masks 1 to 2^n - 1 are exactly the non-empty subsets; the empty one never counts, even when k is 0.', '1 << n is 2^n; small n keeps it inside 32 bits.', 'Starting at 0 would wrongly report the empty subset when k is 0.', 'The outer loop of bitmask enumeration.'),
      N(9, 'Resets the XOR for this subset.', 'Each subset is combined from scratch.', 'x = 0, the value that changes nothing under XOR.', 'Carrying it over from the last mask needs a rule for which number changed.', 'Starting a fresh fold.'),
      N(10, 'Starts an empty list for this subset.', 'A new array per subset keeps stored results separate.', 'A fresh empty array.', 'Clearing the old array would change already-stored results.', 'Starting a fresh output item.'),
      N(11, 'Looks at every position i.', 'Each bit of mask says whether nums[i] is chosen.', 'i runs from 0 to n - 1.', 'Peeling only the set bits is faster but harder to read.', 'Reading the bits of a mask.'),
      N(12, 'Checks whether bit i of mask is set.', 'Only chosen numbers take part in the XOR.', 'Shift right by i, then & 1 keeps the lowest bit.', 'mask & (1 << i) is the same test written the other way.', 'Testing one bit.'),
      N(13, 'XORs the chosen number into x.', 'A bit of x ends up 1 when an odd number of chosen values have it.', 'x ^= nums[i] flips the bits nums[i] has.', 'Adding would mix carries in; XOR is bitwise without carries.', 'Accumulating a XOR.'),
      N(14, 'Adds the chosen number to this subset\'s list.', 'If the subset matches, its numbers are needed.', 'push appends at the end, in input order.', 'Building the list only for matches would need a second pass.', 'Recording a chosen element.'),
      N(17, 'Keeps the subset if its XOR equals k.', 'That is the condition the problem asks for.', 'A strict comparison of two small numbers.', 'Comparing x ^ k === 0 is the same test.', 'Filtering enumerated candidates.'),
      N(19, 'Returns all matching subsets.', 'Every non-empty subset was tested.', 'The list may be empty when nothing matches.', 'Returning a count would answer a different question.', 'The end of an exhaustive enumeration.'),
    ],
    complexity: { time: 'O(n · 2^n)', space: 'O(n · 2^n)', reason: 'All 2^n masks are tried and each reads n bits; the output can hold up to 2^n subsets of up to n numbers.' },
  },
  optimal: {
    name: 'XOR of each subset from a smaller one',
    idea: 'Removing the lowest set bit of mask gives a smaller mask, already handled. So the XOR of mask is the XOR of that smaller subset with one more number. A table xr fills every subset\'s XOR in one step each, and a subset\'s list is built only when it matches k.',
    watch: ['mask', 'low', 'bit', 'xr', 'result'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const xr = new Array(1 << n).fill(0);
  const result = [];
  let mask = 0;
  let low = 0;
  let bit = 0;
  for (mask = 1; mask < (1 << n); mask++) {
    low = mask & -mask;
    bit = 31 - Math.clz32(low);
    xr[mask] = xr[mask ^ low] ^ nums[bit];
    if (xr[mask] === k) {
      result.push(nums.filter((v, j) => (mask >> j) & 1));
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Stores how many numbers there are, n.', 'The table has one entry per subset, 2^n of them.', 'Read once from nums.length.', 'Reading nums.length each time is fine too.', 'Sizing a subset table.'),
      N(3, 'Creates xr, the XOR of every subset, indexed by mask.', 'Each entry is computed from a smaller mask that is already filled.', 'xr[0] = 0 is the XOR of the empty subset.', 'Recomputing each XOR from scratch is the brute force.', 'Dynamic programming over subsets.'),
      N(4, 'Creates the list of matching subsets.', 'Only subsets whose XOR is k are added.', 'An empty array of arrays.', 'Storing masks and converting at the end works too.', 'Collecting the output of an enumeration.'),
      N(5, 'Declares mask, the subset being filled in.', 'Declared before the loop so the trace can show it.', 'It runs from 1 to 2^n - 1.', 'Recursion would reach the same subsets in another order.', 'Bitmask subset enumeration.'),
      N(6, 'Declares low, the lowest set bit of mask.', 'Removing it names the smaller, already-known subset.', 'Reset for each mask.', 'Any set bit would do; the lowest is the cheapest to find.', 'Peeling one element off a subset.'),
      N(7, 'Declares bit, the position of that lowest set bit.', 'It says which number the smaller subset lacks.', 'Reset for each mask.', 'Looping to find the position is slower.', 'Turning a bit value into an index.'),
      N(8, 'Walks through every non-empty subset in increasing mask order.', 'A smaller mask always comes first, so xr[mask ^ low] is ready when needed.', '1 << n is 2^n; small n keeps it inside 32 bits.', 'Starting at 0 would report the empty subset when k is 0.', 'Filling a table in an order that respects dependencies.'),
      N(9, 'Isolates the lowest set bit of mask.', 'In two\'s complement, -mask flips every bit above the lowest 1, so the AND keeps only that bit.', 'mask & -mask, for example 12 & -12 = 4.', 'mask & (mask - 1) removes the bit instead of keeping it.', 'The lowbit trick from Fenwick trees.'),
      N(10, 'Finds the position of that bit.', 'nums[bit] is the number this subset adds to the smaller one.', 'Math.clz32 counts leading zeros in 32 bits; 31 minus it is the bit position.', 'Math.log2(low) gives the same for powers of two.', 'Index of a single set bit.'),
      N(11, 'Computes this subset\'s XOR from the smaller subset\'s.', 'XOR of the subset = XOR of the subset without nums[bit], XORed with nums[bit].', 'mask ^ low clears that bit; its entry is already filled.', 'Looping over all n bits again is what this replaces.', 'Subset DP: one transition per mask.'),
      N(12, 'Checks whether this subset\'s XOR is k.', 'Only matching subsets go into the answer.', 'A strict comparison of two small numbers.', 'Building every list first and filtering later wastes work.', 'Filtering table entries.'),
      N(13, 'Builds the matching subset\'s list and stores it.', 'The answer needs the numbers, not just the mask.', 'filter keeps nums[j] for every set bit j of mask.', 'Building the list for every mask would cost n per subset again.', 'Turning a mask back into elements, only when needed.'),
      N(16, 'Returns all matching subsets.', 'Every non-empty subset\'s XOR was computed and compared.', 'The list may be empty.', 'A count would just be the number of matches.', 'The end of a subset DP.'),
    ],
    complexity: { time: 'O(2^n + m · n)', space: 'O(2^n)', reason: 'Each of the 2^n masks costs one step; only the m matching subsets are turned into lists of up to n numbers. The table holds 2^n values.' },
  },
  teaching: {
    statement: 'You have a list of different whole numbers and a target k. Return every non-empty subset whose numbers, combined with bitwise XOR, give exactly k. Each number is used at most once per subset. Subsets may be listed in any order; here each is shown sorted and the list is sorted.',
    inputFormat: 'nums: 1 to 6 different whole numbers from 0 to 1000 (the original allows up to 10). k: a whole number from 0 to 1000.',
    outputFormat: 'A list of lists: every subset whose XOR is k, each sorted, the whole list sorted; [] if none.',
    intuition: 'With at most 10 numbers there are at most 1024 subsets, so trying them all is the plan. The only saving is in how each XOR is found: a subset is a smaller subset plus one number, so its XOR is one XOR away from one already known.',
    bruteForce: 'For each of the 2^n masks, XOR the chosen numbers from scratch: O(n · 2^n).',
    optimal: 'Fill a table xr[mask] = xr[mask without its lowest bit] XOR that number, one step per mask, and build lists only for masks that match: O(2^n + m · n) for m matches.',
    edgeCases: ['k = 0 → subsets whose numbers cancel out, such as 3, 5, 6; the empty subset does not count.', 'A single number → it matches only when it equals k.', 'A 0 in nums → it can join any matching subset without changing the XOR.', 'No subset matches → the empty list.'],
    mistakes: ['Counting the empty subset as an answer when k is 0.', 'Reusing one array for every subset, so all stored answers change together.', 'Using + instead of ^, or confusing ^ with a power operator.'],
    hints: ['How many subsets can 10 numbers have? Is trying all of them affordable?', 'If you know the XOR of a subset, what is the XOR of that subset with one more number added?'],
    interview: 'Point out the small n and go straight to bitmask enumeration; then show the lowbit DP so each subset costs O(1). Mention that the answer can be exponential in size, so no method beats listing it.',
  },
  examples: [
    { name: 'Target 0', raw: { nums: '3, 5, 6', k: '0' }, why: '3 XOR 5 XOR 6 is 0; the empty subset would also be 0 but must not be listed.' },
    { name: 'Several matches', raw: { nums: '1, 2, 3, 4, 7', k: '4' }, why: 'Different-sized subsets reach 4, such as [4], [3, 7] and [1, 2, 7].' },
    { name: 'Single number, no match', raw: { nums: '9', k: '4' }, why: 'The smallest input: the only subset is [9], and 9 is not 4.' },
    { name: 'Six numbers with a zero', raw: { nums: '12, 0, 7, 25, 30, 1', k: '18' }, why: 'The largest size here; 0 doubles every match because adding it changes nothing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.6 ? 15 : 1000;
    const set = new Set<number>();
    while (set.size < n) set.add(randInt(rand, 0, hi));
    const list = [...set];
    const k = rand() < 0.6 ? list.filter(() => rand() < 0.5).reduce((s, x) => s ^ x, 0) : randInt(rand, 0, hi);
    return { nums: list.join(', '), k: S(k) };
  },
});
