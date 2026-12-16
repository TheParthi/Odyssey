import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const header = solveNote(
  'returns the fewest removals that leave elements whose XOR is target, or -1 if no choice works',
  'nums and target',
  'A plain function is enough; the state is a mask or one map.',
  'Picking a subset with an exact XOR, as in parity checks and nim-style games.',
);

export const achievingTargetXor = problem<In, number>({
  id: 'achieving-target-xor',
  title: 'Achieving Target XOR',
  source: restCredit(1338, 'Achieving Target XOR', [
    page('TakeUForward practice page: "Achieving Target XOR"', 'https://takeuforward.org/practice/dsa/achieving-target-xor'),
  ]),
  family: 'dp',
  catalogueIds: ['t1338'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 15, separated by commas. 1 to 5 of them.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 0 to 15: the XOR the kept numbers must give.' },
  ],
  limits: '1–5 numbers, each 0–15; target 0–15. (The original allows 40 numbers and values up to 10^4; five small numbers keep all 2^n choices of the brute force on screen.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 5, lo: 0, hi: 15 });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', 0, 15);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    const go = (i: number, acc: number): number => {
      if (i === nums.length) return acc === target ? 0 : Number.POSITIVE_INFINITY;
      return Math.min(go(i + 1, acc ^ (nums[i] ?? 0)), 1 + go(i + 1, acc));
    };
    const r = go(0, 0);
    return Number.isFinite(r) ? r : -1;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    if (v['most'] instanceof Map) {
      const hot = typeof v['joined'] === 'number' ? S(v['joined']) : null;
      return hashViz(input.nums, v['most'] as Map<number, number>, null, hot);
    }
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const kept = input.nums.flatMap((_, k): number[] => ((mask >> k) & 1 ? [k] : []));
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: kept });
  },
  brute: {
    name: 'Try every set of kept elements',
    idea: 'Each element is either kept or removed, so a bit mask of n bits describes one choice. For all 2^n masks, XOR the kept elements; among the masks that hit target, keep the one that keeps the most elements. Fewest removals = n minus that.',
    watch: ['n', 'best', 'mask', 'xor', 'kept', 'i'],
    listing: `function solve({ nums, target }) {
  const n = nums.length;
  let best = -1;
  for (let mask = 0; mask < (1 << n); mask++) {
    let xor = 0;
    let kept = 0;
    for (let i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        xor ^= nums[i];
        kept++;
      }
    }
    if (xor === target && kept > best) best = kept;
  }
  return best === -1 ? -1 : n - best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of elements, n.', 'The masks have n bits and the answer is n minus the most kept.', 'nums.length read once.', 'Reading nums.length everywhere works too, just more noisily.', 'Naming a size used several times.'),
      N(3, 'Starts the most-kept count at -1, meaning "no choice works yet".', 'If no mask reaches target, -1 survives to the end.', 'Any real choice keeps at least 0 elements, so it beats -1.', 'Starting at 0 would hide the "impossible" case.', 'A running maximum with a sentinel.'),
      N(4, 'Walks every mask from 0 to 2^n - 1.', 'Each mask is one choice of elements to keep: bit i set means nums[i] stays.', '1 << n is 2^n; mask counts up through every subset.', 'A recursive include/exclude search visits the same choices.', 'Enumerating subsets with a bit mask.'),
      N(5, 'Starts the XOR of the kept elements at 0.', 'XOR of nothing is 0, the neutral value.', 'xor collects one kept element at a time.', 'Starting at nums[0] would wrongly assume it is kept.', 'Accumulating with a neutral start.'),
      N(6, 'Starts the count of kept elements at 0.', 'The choice that keeps the most elements needs the fewest removals.', 'kept goes up by one per set bit.', 'A popcount of mask gives the same number in one go.', 'Counting set bits.'),
      N(7, 'Looks at each position i.', 'Bit i of mask says whether nums[i] is kept.', 'i runs from 0 to n - 1.', 'Peeling the lowest set bit visits only kept positions.', 'Decoding a subset mask.'),
      N(8, 'Checks whether bit i of the mask is set.', 'Only kept elements join the XOR.', '(mask >> i) & 1 is 1 when the bit is set.', 'mask & (1 << i) is the same test.', 'Testing one bit of a mask.'),
      N(9, 'XORs the kept element in.', 'The result must be the XOR of all kept elements.', 'xor ^= nums[i] updates it in place.', 'Building a list and reducing it later costs more.', 'Accumulating with XOR.'),
      N(10, 'Counts the kept element.', 'The best choice keeps as many elements as possible.', 'kept grows by one.', 'Nothing simpler.', 'Counting chosen items.'),
      N(13, 'Records this choice if it hits target and keeps more.', 'Among choices with the right XOR, more kept means fewer removals.', 'Two conditions joined by &&; both must hold.', 'Tracking removals directly and taking a minimum is equivalent.', 'Keeping the best valid candidate.'),
      N(15, 'Returns n minus the most kept, or -1 if nothing worked.', 'Removals are the elements not kept.', 'A conditional expression keeps -1 for the impossible case.', 'Returning best itself would answer "most kept" instead.', 'Turning a maximum into the asked quantity.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(1)', reason: 'There are 2^n masks and each is decoded in n steps; only a few numbers are stored.' },
  },
  optimal: {
    name: 'DP over reachable XOR values',
    idea: 'The XOR of any kept set stays below 2^14 when values are at most 10^4, so there are few possible XOR values. Keep a map from each reachable XOR to the most elements that reach it. Each new element either stays out (map unchanged) or joins (every value v becomes v ^ x with one more kept). At the end, the answer is n minus the entry for target.',
    watch: ['most', 'x', 'next', 'value', 'kept', 'joined'],
    listing: `function solve({ nums, target }) {
  let most = new Map([[0, 0]]);
  for (const x of nums) {
    const next = new Map(most);
    for (const [value, kept] of most) {
      const joined = value ^ x;
      if ((next.get(joined) ?? -1) < kept + 1) next.set(joined, kept + 1);
    }
    most = next;
  }
  if (!most.has(target)) return -1;
  return nums.length - most.get(target);
}`,
    notes: [
      header,
      N(2, 'Starts with XOR 0 reachable by keeping nothing.', 'Before any element is seen, the only kept set is empty, whose XOR is 0.', 'The map goes from XOR value to the most elements that produce it.', 'An array of size 2^14 indexed by XOR is faster for the full limits.', 'Seeding a DP over states.'),
      N(3, 'Takes the elements one at a time.', 'Each one is either removed or kept; the map is updated for both.', 'for...of over nums.', 'The order of elements does not change the answer, since XOR is commutative.', 'Item-by-item DP, like 0/1 knapsack.'),
      N(4, 'Copies the map for the "remove x" option.', 'Removing x leaves every reachable XOR and its count unchanged.', 'new Map(most) makes an independent copy.', 'Updating most in place would let x be kept twice in one round.', 'Rolling DP with a copy.'),
      N(5, 'Visits every XOR value reachable before x.', 'Each one can be extended by keeping x.', 'Destructuring gives the XOR value and its most-kept count.', 'Looping over all 2^14 values and skipping unreachable ones also works.', 'Expanding DP states.'),
      N(6, 'Computes the XOR after keeping x as well.', 'Keeping x changes the XOR from value to value ^ x.', 'One XOR of the old value with x.', 'Nothing simpler.', 'Transition of a XOR-subset DP.'),
      N(7, 'Records the larger kept count for that XOR.', 'We want the most kept elements for each XOR, so fewer removals.', 'A missing entry counts as -1, so any real count replaces it.', 'Math.max with a default value does the same in one set call.', 'Taking a maximum in a DP cell.'),
      N(9, 'Moves on with the updated map.', 'It now covers every choice over the elements seen so far.', 'most now refers to next.', 'Keeping all old maps would only use memory.', 'Rolling DP rows.'),
      N(11, 'Answers -1 when target is not reachable at all.', 'No set of kept elements has that XOR.', 'has checks whether target ever appeared as a key.', 'Reading get(target) and testing undefined does the same.', 'Detecting the impossible case.'),
      N(12, 'Returns n minus the most kept elements for target.', 'Every element not kept was removed.', 'most.get(target) is the largest kept count with XOR target.', 'Storing removals in the map and taking minimums is equivalent.', 'Reading the answer from the final DP row.'),
    ],
    complexity: { time: 'O(n · 2^B)', space: 'O(2^B)', reason: 'Each of the n elements updates at most 2^B reachable XOR values, B = 14 bits for values up to 10^4; the map holds at most 2^B entries.' },
  },
  teaching: {
    statement: 'You have a list of non-negative whole numbers and a target. You may delete any of them (none, some or all). Find the smallest number of deletions after which the XOR of the numbers left equals target. The XOR of an empty list is 0. Return -1 if no choice of deletions works.',
    inputFormat: 'nums: a list of whole numbers (here 1–5 values, each 0–15). target: a whole number (here 0–15).',
    outputFormat: 'One number: the fewest deletions, or -1 when target cannot be reached.',
    intuition: 'Deleting the fewest means keeping the most. The XOR of what you keep can only take a few thousand values, so track, for each reachable XOR, the most elements that produce it, adding the elements one at a time.',
    bruteForce: 'Try all 2^n subsets of kept elements and keep the largest one whose XOR is target: O(2^n · n).',
    optimal: 'A DP over reachable XOR values, updated per element like a 0/1 knapsack: O(n · 2^B) with B = 14 bits.',
    edgeCases: ['target = 0 → always reachable: deleting everything leaves XOR 0, so the answer is never -1.', 'A single number equal to target → 0 deletions.', 'A target with a bit that no number has → -1.', 'Duplicate numbers cancel each other in XOR, so keeping both can be free.'],
    mistakes: ['Updating the map in place, which lets one element be used twice in the same round.', 'Forgetting that the empty set (XOR 0) is allowed, and returning -1 for target 0.', 'Returning the number kept instead of the number deleted.'],
    hints: ['How many different values can the XOR of numbers up to 10^4 take?', 'Deleting the fewest is the same as keeping the most: what should the DP store?', 'What does keeping one more element do to the XOR?'],
    interview: 'Mention the 2^40 brute force is impossible, then note the XOR range is bounded by 2^14, which makes the knapsack-style DP small. Meet in the middle is a valid alternative when values are huge but n is around 40.',
  },
  examples: [
    { name: 'One number equal to target', raw: { nums: '9', target: '9' }, why: 'The smallest input: keeping the single number already works, so 0 deletions.' },
    { name: 'Target zero needs deletions', raw: { nums: '9', target: '0' }, why: 'target = 0: deleting the only number leaves an empty list with XOR 0.' },
    { name: 'Unreachable target', raw: { nums: '1, 2', target: '4' }, why: 'Bit 4 appears in no number, so the answer is -1.' },
    { name: 'Five numbers', raw: { nums: '6, 3, 5, 12, 10', target: '9' }, why: 'Several subsets reach 9; the one keeping the most decides the answer.' },
    { name: 'Parity blocks the target', raw: { nums: '6, 3, 5', target: '7' }, why: 'Every number has an even count of 1 bits, so any XOR of them does too; 7 has three, so -1.' },
    { name: 'Duplicates cancel', raw: { nums: '4, 4, 7', target: '7' }, why: 'Keeping both 4s costs nothing because they cancel, so 0 deletions.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const hi = rand() < 0.5 ? 7 : 15;
    const nums = Array.from({ length: n }, (): number => randInt(rand, 0, hi));
    return { nums: nums.join(', '), target: S(randInt(rand, 0, 15)) };
  },
});
