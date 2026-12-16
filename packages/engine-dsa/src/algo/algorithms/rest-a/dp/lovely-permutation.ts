import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the fewest one-unit changes that turn nums into a permutation whose every value sits within k of its index',
  'nums and k',
  'A plain function holds the search; the state needed is small enough to keep in local variables.',
  'Assignment problems: give each slot one item from an allowed window at the lowest total cost.',
);

function costOf(nums: ReadonlyArray<number>, b: ReadonlyArray<number>): number {
  return nums.reduce((s, x, i) => s + Math.abs(x - (b[i] ?? 0)), 0);
}

export const lovelyPermutation = problem<In, number>({
  id: 'lovely-permutation',
  title: 'Lovely Permutation',
  source: restCredit(947, 'Lovely Permutation', [page('TakeUForward practice page: "Lovely Permutation"', 'https://takeuforward.org/practice/dsa/lovely-permutation')]),
  family: 'dp',
  catalogueIds: ['t0947'],
  fields: [
    { name: 'nums', label: 'Permutation', hint: 'The numbers 0 to n - 1, each exactly once, in any order. n from 1 to 5.' },
    { name: 'k', label: 'Allowed distance k', hint: 'A whole number from 0 to 5. Each final value must be within k of its index.' },
  ],
  limits: 'n from 1 to 5 here (the original allows up to 20, which the bitmask approach handles but the brute force could not show step by step); nums holds 0..n-1 once each; k from 0 to 5 (the original: 0 to n).',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 5, lo: 0, hi: 4 });
    if (!a.ok) return a;
    const sorted = [...a.input].sort((x, y) => x - y);
    if (sorted.some((x, i) => x !== i)) return err('nums', `nums must use each of 0 to ${S(a.input.length - 1)} exactly once.`);
    const k = intValue(raw['k'], 'k', 0, 5);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const n = nums.length;
    let perms: number[][] = [[]];
    for (let step = 0; step < n; step++) {
      perms = perms.flatMap((p) => Array.from({ length: n }, (_, v) => v).filter((v) => !p.includes(v)).map((v) => [...p, v]));
    }
    const lovely = perms.filter((b) => b.every((x, i) => Math.abs(x - i) <= k));
    return Math.min(...lovely.map((b) => costOf(nums, b)));
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.nums.length) marks['i'] = v['i'];
    return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try every allowed permutation',
    idea: 'Fill positions 0, 1, 2, … in turn, trying every unused value within k of the position, and add the cost |nums[i] - v| as you go. When all positions are filled, keep the cheapest total. Correct but the number of permutations explodes with n.',
    watch: ['n', 'used', 'best', 'i', 'cost', 'v'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const used = new Array(n).fill(false);
  let best = Infinity;
  function place(i, cost) {
    if (i === n) {
      best = Math.min(best, cost);
      return;
    }
    for (let v = Math.max(0, i - k); v <= Math.min(n - 1, i + k); v++) {
      if (!used[v]) {
        used[v] = true;
        place(i + 1, cost + Math.abs(nums[i] - v));
        used[v] = false;
      }
    }
  }
  place(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'n is both the number of positions and the number of values 0..n-1.', 'nums.length, read once.', 'Writing nums.length each time works but is noisier.', 'Naming a size used in several places.'),
      N(3, 'Marks every value 0..n-1 as not yet used.', 'The result must be a permutation, so each value may be placed only once.', 'A boolean array indexed by value.', 'A Set of used values does the same with more overhead.', 'Backtracking over permutations.'),
      N(4, 'Starts the best total at Infinity.', 'Any finished arrangement is cheaper than Infinity, so the first one replaces it.', 'A running minimum with a sentinel.', 'The cost of the original order is not a safe start, since it may not be lovely.', 'Exhaustive search for a minimum.'),
      N(5, 'Declares place(i, cost): fill positions i..n-1 given the cost so far.', 'Recursion mirrors the choice "which value goes at position i?".', 'i is the next position, cost the pennies already spent on positions 0..i-1.', 'An explicit stack would do the same with more bookkeeping.', 'Depth-first search over choices.'),
      N(6, 'Checks whether every position has been filled.', 'A full arrangement is a candidate answer.', 'i equals n once positions 0..n-1 all hold a value.', 'Checking used.every(Boolean) would cost O(n).', 'The base case of a backtracking search.'),
      N(7, 'Keeps the smaller of best and this arrangement\'s cost.', 'The answer is the cheapest lovely permutation.', 'Math.min of the two totals.', 'Storing the arrangement too would let it be printed.', 'Updating a running minimum.'),
      N(8, 'Returns from this finished branch.', 'Nothing more can be placed.', 'An empty return hands control back to the caller.', 'Falling through to the loop would also stop, but returning is clearer.', 'Ending a recursive branch.'),
      N(10, 'Tries each value v within k of position i.', 'Only those values keep the arrangement lovely at i.', 'v runs from max(0, i - k) to min(n - 1, i + k).', 'Trying all n values and rejecting far ones would waste steps.', 'Pruning choices by a window.'),
      N(11, 'Checks that v has not been placed already.', 'A permutation uses each value once.', 'used[v] is true while v sits at an earlier position.', 'Scanning the earlier positions would cost O(n) per check.', 'Skipping taken values in backtracking.'),
      N(12, 'Places v at position i.', 'Deeper positions must not reuse it.', 'Sets the used flag for v.', 'Copying the used array for each call would avoid the undo but costs memory.', 'Choose step of choose / explore / unchoose.'),
      N(13, 'Fills the remaining positions with the cost of this choice added.', 'Changing nums[i] into v costs |nums[i] - v| pennies.', 'A recursive call with i + 1 and the larger total.', 'Adding the cost at the leaf would need the whole arrangement stored.', 'Explore step of backtracking.'),
      N(14, 'Frees v again for later choices.', 'The next value tried at position i must be able to use v later on.', 'Clears the used flag.', 'Forgetting this undo makes later branches miss valid arrangements.', 'Unchoose step of backtracking.'),
      N(18, 'Starts the search at position 0 with nothing spent.', 'The whole arrangement is built from the left.', 'One call explores every lovely permutation.', 'Starting from the right works equally well.', 'Launching a recursive search.'),
      N(19, 'Returns the cheapest total found.', 'Every lovely permutation has been priced.', 'The sorted order 0..n-1 is always lovely, so best is never left at Infinity.', 'Returning the arrangement would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'In the worst case (k ≥ n - 1) every one of the n! permutations is built; the recursion and the used array take O(n) memory.' },
  },
  optimal: {
    name: 'Bitmask DP over the set of used values',
    idea: 'The next position to fill is always the number of values already used, so the set of used values (a bitmask) is the whole state. dp[mask] is the cheapest way to place exactly those values in the first |mask| positions; extend each reachable mask by one allowed value.',
    watch: ['n', 'full', 'dp', 'cnt', 'mask', 'i', 'v', 'next'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const full = (1 << n) - 1;
  const dp = new Array(full + 1).fill(Infinity);
  const cnt = new Array(full + 1).fill(0);
  dp[0] = 0;
  for (let mask = 0; mask < full; mask++) {
    if (dp[mask] === Infinity) continue;
    const i = cnt[mask];
    for (let v = Math.max(0, i - k); v <= Math.min(n - 1, i + k); v++) {
      if ((mask >> v) & 1) continue;
      const next = mask | (1 << v);
      cnt[next] = i + 1;
      dp[next] = Math.min(dp[next], dp[mask] + Math.abs(nums[i] - v));
    }
  }
  return dp[full];
}`,
    notes: [
      header,
      N(2, 'Stores the length n.', 'n is the number of positions and of values, and the number of bits in a mask.', 'nums.length, read once.', 'Repeating nums.length is possible but noisier.', 'Naming a size used in several places.'),
      N(3, 'Builds the mask with all n bits set.', 'It means "every value used", the finished state.', '(1 << n) - 1 has bits 0..n-1 set.', 'Comparing popcounts with n would need extra work each time.', 'Bitmask DP over subsets.'),
      N(4, 'Creates dp with every subset marked unreachable.', 'Only subsets that a lovely prefix can produce get a real cost.', 'One slot per mask, each set to Infinity.', 'A Map of reachable masks would save memory on sparse cases.', 'Initialising a minimum DP.'),
      N(5, 'Creates cnt to remember each mask\'s size.', 'The size of the mask is the next position to fill.', 'cnt[mask] is written when the mask is first reached.', 'Counting set bits with a loop per mask also works.', 'Caching a per-state value.'),
      N(6, 'Sets dp[0] = 0: no values used, nothing spent.', 'Every arrangement grows from the empty prefix.', 'The base case of the DP.', 'Starting from the full mask and working backward is equivalent.', 'Base case of a subset DP.'),
      N(7, 'Visits every mask below full in increasing order.', 'Adding a bit always makes a larger number, so a mask is final before it is extended.', 'mask runs from 0 to full - 1; full itself has nothing to extend.', 'A queue of reachable masks would skip dead ones but needs more code.', 'Iterating subsets in numeric order.'),
      N(8, 'Skips masks that no lovely prefix can reach.', 'Extending an impossible state cannot give a valid answer.', 'dp[mask] still being Infinity means unreachable.', 'Extending anyway would only produce Infinity again, wasting steps.', 'Pruning dead DP states.'),
      N(9, 'Reads i, the position to fill next.', 'With |mask| values placed, positions 0..|mask|-1 are full.', 'cnt[mask] was set when the mask was reached.', 'Recomputing the popcount would cost O(n).', 'Deriving the position from the subset size.'),
      N(10, 'Tries each value v within k of position i.', 'Only those keep position i lovely.', 'v runs from max(0, i - k) to min(n - 1, i + k).', 'Looping over all n values and rejecting far ones wastes steps.', 'Restricting transitions to a window.'),
      N(11, 'Skips v if it is already in the mask.', 'A permutation cannot use a value twice.', 'Bit v of mask is 1 when v is used.', 'A separate used array would duplicate what the mask already says.', 'Testing membership in a bitmask.'),
      N(12, 'Forms the mask with v added.', 'It is the state after placing v at position i.', 'mask | (1 << v) sets bit v.', 'Using + would break if the bit were already set (it is not here).', 'Adding an element to a bitmask.'),
      N(13, 'Records that next holds i + 1 values.', 'When next is processed it will fill position i + 1.', 'Every way of reaching next gives the same count, so overwriting is safe.', 'A popcount at read time would also work.', 'Propagating a derived value along transitions.'),
      N(14, 'Relaxes dp[next] with the cost of putting v at position i.', 'The cheapest way to reach next may come through this mask.', 'dp[mask] plus |nums[i] - v|, kept if smaller.', 'Pushing (as here) or pulling from smaller masks gives the same table.', 'Forward relaxation in a DP.'),
      N(17, 'Returns the cost of the full mask.', 'Every value placed once, every position lovely: that is the answer.', 'dp[full] is finite because the sorted order is always lovely.', 'Scanning all masks for the best would be wrong; only the full one is a permutation.', 'Reading the answer from the final DP state.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n)', reason: 'There are 2^n masks and each tries at most n values (fewer, 2k + 1, when k is small); dp and cnt each hold 2^n entries.' },
    pic(v) {
      if (Array.isArray(v['dp'])) {
        const dp = v['dp'] as Array<number | null>;
        const n = typeof v['n'] === 'number' ? v['n'] : 1;
        const cells = [dp.map((x) => (x === null || x === Infinity ? '∞' : S(x)))];
        const mask = typeof v['mask'] === 'number' && v['mask'] < dp.length ? v['mask'] : null;
        const next = typeof v['next'] === 'number' && v['next'] < dp.length ? v['next'] : null;
        const tones = [dp.map((_, m) => (m === mask ? ('on' as const) : m === next ? ('done' as const) : ('plain' as const)))];
        return gridViz(cells, {
          tones,
          rowLabels: ['dp'],
          colLabels: dp.map((_, m) => m.toString(2).padStart(n, '0')),
          current: mask === null ? null : [0, mask],
          deps: next === null ? [] : [[0, next] as const],
          depsLabel: 'mask being extended (lit) and the mask it extends to',
        });
      }
      return arrayViz([]);
    },
  },
  teaching: {
    statement: 'You get a permutation nums of the numbers 0 to n - 1 and a whole number k. A permutation is lovely when the value at every index i lies between i - k and i + k. You may raise or lower any value by 1 for one penny each, and the end result must again be a permutation of 0 to n - 1 that is lovely. Return the fewest pennies needed.',
    inputFormat: 'nums: the numbers 0..n-1 in some order. k: the allowed distance between a value and its index.',
    outputFormat: 'One number: the minimum total change, the sum of |nums[i] - final[i]|.',
    intuition: 'The final array is just some lovely permutation b, and the price is Σ|nums[i] - b[i]|. So this is an assignment: give each position one value from its window, each value once, at least total cost. Placing positions from the left, the only thing that matters about the past is which values are used, which fits in a bitmask of n ≤ 20 bits.',
    bruteForce: 'Backtrack over every lovely permutation, pricing each one: O(n! · n) in the worst case, fine for 5 values and impossible for 20.',
    optimal: 'Bitmask DP: dp[mask] = cheapest cost to place exactly the values in mask into the first |mask| positions; extend by each unused value within k of the next position. O(2^n · n) time, O(2^n) memory, about 20 million steps at n = 20.',
    edgeCases: ['n = 1: the only permutation is [0], already lovely, cost 0.', 'k = 0: only the sorted order 0, 1, …, n - 1 is lovely, so the cost is Σ|nums[i] - i|.', 'k ≥ n - 1: every permutation is lovely, including nums itself, so the cost is 0.', 'An already lovely nums costs 0.'],
    mistakes: ['Clamping each value into its own window independently: that can produce repeated values, which is not a permutation, and undercounts.', 'Forgetting that the result must be a permutation of 0..n-1 again.', 'Using the popcount wrongly: the next position is the number of used values, not the highest bit.', 'Starting the minimum at the original order\'s cost, which may not be lovely.'],
    hints: ['Whatever you do, the result is some permutation b. What does it cost to turn nums into a given b?', 'If you fill positions from the left, what do you need to remember about the positions already filled?', 'With n ≤ 20, can a set of used values be stored as a number?'],
    interview: 'State the reduction first: minimum-cost assignment of values to positions under a window constraint. Offer backtracking as the baseline, then the bitmask DP with its O(2^n · n) bound, which is fine for n ≤ 20. Mention that for large n with small k a DP over a window of 2k + 1 values, or a min-cost matching, would scale further.',
  },
  examples: [
    { name: 'Swap needed at the edges', raw: { nums: '2, 1, 0, 3', k: '1' }, why: 'Clamping alone would cost 2 but repeats a value; the cheapest lovely permutation is [1, 0, 2, 3] at cost 4.' },
    { name: 'Last value far away', raw: { nums: '2, 1, 3, 0', k: '1' }, why: 'The 0 at the end must become 2 and the front pair shifts: [1, 0, 3, 2] costs 4.' },
    { name: 'Single value', raw: { nums: '0', k: '0' }, why: 'n = 1: [0] is already lovely, cost 0.' },
    { name: 'k = 0 forces the sorted order', raw: { nums: '4, 3, 2, 1, 0', k: '0' }, why: 'Only 0, 1, 2, 3, 4 is lovely, so the cost is 4 + 2 + 0 + 2 + 4 = 12; many masks stay unreachable.' },
    { name: 'Wide window, nothing to do', raw: { nums: '1, 2, 0', k: '2' }, why: 'With k = 2 every permutation of three values is lovely, so nums itself costs 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      [a[i], a[j]] = [a[j] ?? 0, a[i] ?? 0];
    }
    return { nums: a.join(', '), k: S(randInt(rand, 0, rand() < 0.3 ? 5 : 2)) };
  },
});
