import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly costs: number[];
}

const MAX_N = 8;

const header = solveNote(
  'returns the cheapest total cost of jumps that carries you from index 0 to the last index',
  'nums (the heights) and costs (the price of landing on each index)',
  'A plain function is enough; no state has to survive between calls.',
  'Shortest-path questions where the edges come from a "next taller / next shorter" rule.',
);

export const jumpGameViii = problem<In, number>({
  id: 'jump-game-viii',
  title: 'Jump Game VIII',
  source: restCredit(643, 'Jump Game VIII', [
    tufPage('jump-game-viii', 'Jump Game VIII'),
    doocs(2297, 'Jump Game VIII'),
    leetcode('jump-game-viii', 2297, 'Jump Game VIII'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0643'],
  fields: [
    { name: 'nums', label: 'Heights (nums)', hint: `Whole numbers from 0 to 100, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'costs', label: 'Landing costs (costs)', hint: 'Whole numbers from 0 to 100, one per height, separated by commas.' },
  ],
  limits: `1–${S(MAX_N)} positions; heights and costs from 0 to 100; both lists the same length. (The original allows 10⁵ positions and values up to 10⁵.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const c = intList(raw['costs'], 'costs', { min: 1, max: MAX_N, lo: 0, hi: 100 });
    if (!c.ok) return c;
    if (c.input.length !== a.input.length) return err('costs', `costs has ${S(c.input.length)} values but nums has ${S(a.input.length)}; give one cost per height.`);
    return { ok: true, input: { nums: a.input, costs: c.input } };
  },
  oracle({ nums, costs }) {
    const memo = new Map<number, number>();
    const legal = (i: number, j: number): boolean => {
      const a = nums[i] ?? 0;
      const b = nums[j] ?? 0;
      const mid = nums.slice(i + 1, j);
      return a <= b ? mid.every((x) => x < a) : mid.every((x) => x >= a);
    };
    const reach = (j: number): number => {
      if (j === 0) return 0;
      const seen = memo.get(j);
      if (seen !== undefined) return seen;
      let low = Number.POSITIVE_INFINITY;
      for (let i = 0; i < j; i++) if (legal(i, j)) low = Math.min(low, reach(i) + (costs[j] ?? 0));
      memo.set(j, low);
      return low;
    };
    return reach(nums.length - 1);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const n = input.nums.length;
    if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < n) marks['j'] = v['j'];
    const tall = Array.isArray(v['tall']) ? (v['tall'] as unknown[]).filter((x): x is number => typeof x === 'number') : [];
    const best = Array.isArray(v['best']) ? (v['best'] as unknown[]) : [];
    const settled = best.flatMap((x, k) => (typeof x === 'number' && Number.isFinite(x) ? [k] : []));
    return arrayViz(input.nums, { marks, highlight: tall.length > 0 && best.length === 0 ? tall : Object.values(marks), settled });
  },
  brute: {
    name: 'Check every forward jump with running max and min',
    idea: 'For each start i, walk j to the right while tracking the tallest and the lowest height strictly between i and j. Those two numbers decide in O(1) whether i → j is a legal jump; if it is, relax best[j]. Every pair is visited once, so the work is O(n²).',
    watch: ['i', 'j', 'tallest', 'lowest', 'up', 'down', 'best'],
    listing: `function solve({ nums, costs }) {
  const n = nums.length;
  const best = new Array(n).fill(Infinity);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    let tallest = -Infinity;
    let lowest = Infinity;
    for (let j = i + 1; j < n; j++) {
      const up = nums[i] <= nums[j] && tallest < nums[i];
      const down = nums[i] > nums[j] && lowest >= nums[i];
      if (up || down) {
        best[j] = Math.min(best[j], best[i] + costs[j]);
      }
      tallest = Math.max(tallest, nums[j]);
      lowest = Math.min(lowest, nums[j]);
    }
  }
  return best[n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of positions, n.', 'The loops and the final index all depend on it.', 'Reads nums.length once.', 'Writing nums.length everywhere works but is noisier.', 'Naming a size that is used many times.'),
      N(3, 'Makes best, the cheapest known cost to reach each index, all Infinity.', 'Nothing is known to be reachable until a jump reaches it.', 'new Array(n).fill(Infinity) gives n "unreached" slots.', 'Using -1 for "unreached" would need a special case in every Math.min.', 'Initialising a shortest-path table.'),
      N(4, 'Sets best[0] = 0.', 'You start on index 0 and pay nothing for standing there.', 'A direct write to slot 0.', 'Charging costs[0] would count a landing that never happens.', 'The source of a shortest-path search.'),
      N(5, 'Picks the jump\'s starting index i, left to right.', 'Jumps only go right, so best[i] is final before i jumps anywhere.', 'i runs from 0 to n - 1.', 'Going right to left would use best values that are not final yet.', 'DP over a graph whose edges all point forward.'),
      N(6, 'Starts tallest, the highest height strictly between i and j, at -Infinity.', 'With nothing between yet, no height can block an upward jump.', '-Infinity is below every real height.', 'Scanning the gap again for every j would cost an extra factor of n.', 'A running maximum over a growing window.'),
      N(7, 'Starts lowest, the smallest height strictly between i and j, at Infinity.', 'With nothing between yet, no height can block a downward jump.', 'Infinity is above every real height.', 'A second scan per j would cost more.', 'A running minimum over a growing window.'),
      N(8, 'Picks the landing index j, to the right of i.', 'Every j > i is a candidate jump.', 'j runs from i + 1 to n - 1.', 'Stopping early once both jumps are blocked is possible, but this keeps the brute plain.', 'Enumerating forward pairs.'),
      N(9, 'Tests the upward rule: nums[j] is at least nums[i] and everything between is lower than nums[i].', 'That is the first legal kind of jump.', 'tallest < nums[i] says every height in the gap is lower.', 'Using <= in the gap test would allow equal heights in between, which the rule forbids.', 'Checking a range condition with a running maximum.'),
      N(10, 'Tests the downward rule: nums[j] is below nums[i] and everything between is at least nums[i].', 'That is the second legal kind of jump.', 'lowest >= nums[i] says every height in the gap is that high or higher.', 'Using > in the gap test would forbid gap heights equal to nums[i], which the rule allows.', 'Checking a range condition with a running minimum.'),
      N(11, 'Checks whether either rule allows i → j.', 'Only legal jumps may improve best[j].', 'up || down is true when one of the two rules holds.', 'The two rules exclude each other, so || never double-counts.', 'Gating a relaxation on an edge test.'),
      N(12, 'Relaxes best[j] with the route through i.', 'Reaching i cheaply and paying costs[j] may beat what j had.', 'Math.min keeps the smaller of the old cost and best[i] + costs[j].', 'Overwriting without Math.min would forget a cheaper earlier route.', 'The relaxation step of any shortest-path method.'),
      N(14, 'Adds nums[j] to the running tallest of the gap.', 'For the next j, this index sits strictly between.', 'Math.max keeps the larger value.', 'Updating before the test would wrongly put j inside its own gap.', 'Growing a window by one element.'),
      N(15, 'Adds nums[j] to the running lowest of the gap.', 'For the next j, this index sits strictly between.', 'Math.min keeps the smaller value.', 'Updating before the test would wrongly put j inside its own gap.', 'Growing a window by one element.'),
      N(18, 'Returns the cheapest cost to reach the last index.', 'Every legal jump has been relaxed in order.', 'best[n - 1]; for n = 1 it is the starting 0.', 'Returning the path would need a parent array as well.', 'Reading the answer off a DP table.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair i < j is visited once with O(1) work thanks to the running max and min; best holds n costs.' },
  },
  optimal: {
    name: 'Two monotonic stacks find the only two jumps, then DP',
    idea: 'From any i only two jumps are legal: to the nearest index on the right with height ≥ nums[i], and to the nearest with height < nums[i]. Two monotonic stacks scanned right to left find both for every i in O(n). Then a left-to-right DP relaxes just those 2n edges.',
    watch: ['i', 'tall', 'low', 'up', 'down', 'best'],
    listing: `function solve({ nums, costs }) {
  const n = nums.length;
  const up = new Array(n).fill(-1);
  const down = new Array(n).fill(-1);
  const tall = [];
  const low = [];
  for (let i = n - 1; i >= 0; i--) {
    while (tall.length > 0 && nums[tall[tall.length - 1]] < nums[i]) {
      tall.pop();
    }
    if (tall.length > 0) {
      up[i] = tall[tall.length - 1];
    }
    tall.push(i);
    while (low.length > 0 && nums[low[low.length - 1]] >= nums[i]) {
      low.pop();
    }
    if (low.length > 0) {
      down[i] = low[low.length - 1];
    }
    low.push(i);
  }
  const best = new Array(n).fill(Infinity);
  best[0] = 0;
  for (let i = 0; i < n; i++) {
    if (up[i] !== -1) {
      best[up[i]] = Math.min(best[up[i]], best[i] + costs[up[i]]);
    }
    if (down[i] !== -1) {
      best[down[i]] = Math.min(best[down[i]], best[i] + costs[down[i]]);
    }
  }
  return best[n - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of positions, n.', 'The scans and the final index all depend on it.', 'Reads nums.length once.', 'Writing nums.length everywhere works but is noisier.', 'Naming a size that is used many times.'),
      N(3, 'Makes up, the upward jump target of each index, all -1.', 'Some indices have no taller-or-equal index to their right.', '-1 means "no such jump".', 'Storing Infinity or null would also work but -1 is a clear index sentinel.', 'Next-greater-element tables.'),
      N(4, 'Makes down, the downward jump target of each index, all -1.', 'Some indices have no lower index to their right.', '-1 means "no such jump".', 'One combined list of edges would work but two arrays read more simply.', 'Next-smaller-element tables.'),
      N(5, 'Starts tall, a stack of indices with non-increasing heights from bottom to top.', 'It answers "nearest index to the right with height at least nums[i]".', 'Indices are pushed while scanning from the right; shorter ones are popped.', 'Scanning right from every i would cost O(n²).', 'The monotonic stack for next-greater-or-equal.'),
      N(6, 'Starts low, a stack for the nearest index to the right with a smaller height.', 'It answers the downward rule for every i.', 'Indices whose height is not lower than nums[i] are popped.', 'A second O(n²) scan would cost much more.', 'The monotonic stack for next-smaller.'),
      N(7, 'Scans i from the last index down to 0.', 'The stacks must already hold the indices to the right of i.', 'i counts down from n - 1.', 'A left-to-right scan can fill the same tables by popping into them, but reads less directly.', 'Right-to-left monotonic stack scans.'),
      N(8, 'Keeps popping while the top of tall is lower than nums[i].', 'A lower index can never be the first index at least as tall as i, or as any index left of i that it hides behind.', 'Compares the height at the top index with nums[i].', 'Popping on <= would throw away an equal height, which is a legal upward target.', 'Maintaining a monotonic stack.'),
      N(9, 'Pops the lower index off tall.', 'It is hidden behind i for every later (further left) query.', 'pop removes the top.', 'Leaving it would make the top wrong for this i.', 'Discarding dominated candidates.'),
      N(11, 'Checks whether any index at least as tall remains.', 'If tall is empty, i has no upward jump.', 'A non-empty stack has the answer on top.', 'Reading the top of an empty array would give undefined.', 'Reading a next-greater answer.'),
      N(12, 'Records the top of tall as i\'s upward target.', 'It is the nearest index to the right with height ≥ nums[i]; everything between was lower.', 'tall[tall.length - 1] is the top.', 'A search for it would cost O(n) per index.', 'Filling a next-greater table.'),
      N(14, 'Pushes i onto tall.', 'Indices further left may need i as their target.', 'push puts i on top.', 'Pushing before popping would compare i with itself.', 'The last step of a monotonic stack pass.'),
      N(15, 'Keeps popping while the top of low is at least as high as nums[i].', 'Such an index cannot be the first lower index for i or anything left of i that it hides behind.', 'Compares the height at the top index with nums[i].', 'Popping only on > would keep equal heights, which are not lower and so not legal downward targets.', 'Maintaining a monotonic stack.'),
      N(16, 'Pops that index off low.', 'It is shadowed by i for all later queries.', 'pop removes the top.', 'Leaving it would give a wrong downward target.', 'Discarding dominated candidates.'),
      N(18, 'Checks whether any lower index remains.', 'If low is empty, i has no downward jump.', 'A non-empty stack has the answer on top.', 'Reading the top of an empty array would give undefined.', 'Reading a next-smaller answer.'),
      N(19, 'Records the top of low as i\'s downward target.', 'It is the nearest lower index; everything between was at least nums[i].', 'low[low.length - 1] is the top.', 'A search for it would cost O(n) per index.', 'Filling a next-smaller table.'),
      N(21, 'Pushes i onto low.', 'Indices further left may need i as their downward target.', 'push puts i on top.', 'Pushing before popping would compare i with itself.', 'The last step of a monotonic stack pass.'),
      N(23, 'Makes best, the cheapest cost to reach each index, all Infinity.', 'Nothing is known to be reachable until a jump lands there.', 'fill(Infinity) marks every slot as unreached.', 'Using -1 for "unreached" would need special cases in Math.min.', 'Initialising a shortest-path table.'),
      N(24, 'Sets best[0] = 0.', 'You start on index 0 for free.', 'A direct write to slot 0.', 'Charging costs[0] would count a landing that never happens.', 'The source of a shortest-path search.'),
      N(25, 'Visits i from left to right.', 'All jumps go right, so best[i] is final before i is used.', 'i runs from 0 to n - 1.', 'Dijkstra with a heap also works, but the forward order makes it unnecessary.', 'DP on a graph with forward edges.'),
      N(26, 'Checks that i has an upward jump.', 'Only an existing jump can be relaxed.', '-1 means there was none.', 'Relaxing with index -1 would write to a wrong slot.', 'Skipping a missing edge.'),
      N(27, 'Relaxes the upward target with the route through i.', 'Reaching i and paying the landing cost may beat the target\'s current best.', 'Math.min keeps the cheaper of the two.', 'Overwriting would forget a cheaper earlier route.', 'Shortest-path relaxation.'),
      N(29, 'Checks that i has a downward jump.', 'Only an existing jump can be relaxed.', '-1 means there was none.', 'Relaxing with index -1 would write to a wrong slot.', 'Skipping a missing edge.'),
      N(30, 'Relaxes the downward target with the route through i.', 'Reaching i and paying the landing cost may beat the target\'s current best.', 'Math.min keeps the cheaper of the two.', 'Overwriting would forget a cheaper earlier route.', 'Shortest-path relaxation.'),
      N(33, 'Returns the cheapest cost to reach the last index.', 'All 2n possible jumps have been relaxed.', 'best[n - 1]; for n = 1 it is the starting 0.', 'Returning the path would need a parent array as well.', 'Reading the answer off a DP table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed and popped at most once per stack, and the DP relaxes at most two jumps per index; the stacks and tables hold n entries.' },
  },
  teaching: {
    statement: 'You stand on index 0 of an array of heights nums and want to reach the last index. From i you may jump to a later j in two cases: nums[j] is at least nums[i] and every height strictly between them is lower than nums[i]; or nums[j] is lower than nums[i] and every height strictly between is at least nums[i]. Landing on j costs costs[j]. Return the smallest total cost to reach the last index.',
    inputFormat: 'nums: the heights. costs: the landing cost of each index; the two lists have the same length.',
    outputFormat: 'One number: the cheapest total landing cost from index 0 to the last index (0 when there is only one index).',
    intuition: 'Write down which j are legal for a fixed i: once the first height ≥ nums[i] appears, every later upward jump is blocked, and once the first lower height appears, every later downward jump is blocked. So each index has at most two outgoing jumps, the next taller-or-equal and the next lower: exactly what monotonic stacks find.',
    bruteForce: 'For every pair i < j decide legality with a running max and min of the gap and relax best[j]: O(n²).',
    optimal: 'Two right-to-left monotonic stacks give each index its two jump targets; a forward DP relaxes those 2n edges. O(n) time and memory.',
    edgeCases: ['n = 1: you are already at the end, so the answer is 0.', 'Neighbouring indices are always a legal jump (the gap is empty), so the end is always reachable.', 'Equal heights: an equal height counts as an upward target, and an equal height in the gap blocks an upward jump but not a downward one.', 'With n up to 100,000 the O(n²) check of every pair is too slow.'],
    mistakes: ['Mixing up < and <= in the two gap rules, which changes which equal heights block a jump.', 'Charging costs[0] for the starting index.', 'Relaxing every pair after finding the targets, which brings back the O(n²) work.'],
    hints: ['For a fixed i, after which j can no upward jump be legal any more?', 'So how many jumps can leave any index? Which classic stack problems find them?'],
    interview: 'Start by proving each index has at most two outgoing jumps; the rest is "next greater or equal" and "next smaller" with monotonic stacks plus a forward DP. Mention that Dijkstra is not needed because every edge points right.',
  },
  examples: [
    { name: 'Mixed heights', raw: { nums: '3, 1, 4, 2, 5', costs: '0, 4, 2, 7, 1' }, why: 'Index 0 can jump straight to 4 (the first height ≥ 3) or down to 1; the cheap route skips the expensive index 3.' },
    { name: 'One position', raw: { nums: '7', costs: '5' }, why: 'The smallest case: the start is the end, so nothing is paid.' },
    { name: 'Falling heights', raw: { nums: '6, 5, 4, 2', costs: '1, 2, 3, 4' }, why: 'Every index only has its right neighbour as a downward jump, so all costs after the start are paid.' },
    { name: 'Equal heights block', raw: { nums: '2, 2, 2', costs: '0, 5, 1' }, why: 'The middle 2 is not lower than 2, so 0 → 2 is illegal and the route must land on index 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 4 : 30;
    const nums = Array.from({ length: n }, () => randInt(rand, 0, hi));
    const costs = Array.from({ length: n }, () => randInt(rand, 0, 20));
    return { nums: nums.join(', '), costs: costs.join(', ') };
  },
});
