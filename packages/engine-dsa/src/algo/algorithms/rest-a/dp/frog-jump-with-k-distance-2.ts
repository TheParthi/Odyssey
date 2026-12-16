import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly heights: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the smallest possible "worst single jump" on a route from the first stone to the last, jumping forward up to k stones at a time',
  'heights (the stone heights in order) and k (the longest jump allowed)',
  'A plain function is enough; the brute-force helper reads heights and k from the outer scope.',
  'Bottleneck routes: crossing a river on stones, or a network path judged only by its weakest link.',
);

const MAX = 8;
const MAX_K = 8;

export const frogJumpWithKDistance2 = problem<In, number>({
  id: 'frog-jump-with-k-distance-2',
  title: 'Frog Jump with K distance 2',
  source: restCredit(1113, 'Frog Jump with K distance 2', [tufPage('frog-jump-with-k-distance-2', 'Frog Jump with K distance 2')]),
  family: 'dp',
  catalogueIds: ['t1113'],
  fields: [
    { name: 'heights', label: 'Stone heights', hint: `2 to ${String(MAX)} whole numbers from 1 to 1000, separated by commas.` },
    { name: 'k', label: 'Longest jump k', hint: `A whole number from 1 to ${String(MAX_K)}: the frog may move 1 to k stones forward.` },
  ],
  limits: `2–${String(MAX)} stones, heights 1–1000, k from 1 to ${String(MAX_K)}. (The original allows 10,000 stones, k up to 100 and heights up to 10^9; eight stones keep the plain recursion within the step budget.)`,
  parse(raw): Parsed<In> {
    const h = intList(raw['heights'], 'heights', { min: 2, max: MAX, lo: 1, hi: 1000 });
    if (!h.ok) return h;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    return { ok: true, input: { heights: h.input, k: k.input } };
  },
  oracle({ heights, k }) {
    const n = heights.length;
    const caps = new Set<number>([0]);
    for (let i = 0; i < n; i++) for (let j = i + 1; j <= i + k && j < n; j++) caps.add(Math.abs((heights[i] ?? 0) - (heights[j] ?? 0)));
    const sorted = [...caps].sort((x, y) => x - y);
    let lo = 0;
    let hi = sorted.length - 1;
    const can = (cap: number): boolean => {
      const seen = new Set<number>([0]);
      const stack = [0];
      while (stack.length > 0) {
        const i = stack.pop() ?? 0;
        for (let j = i + 1; j <= i + k && j < n; j++) {
          if (!seen.has(j) && Math.abs((heights[j] ?? 0) - (heights[i] ?? 0)) <= cap) {
            seen.add(j);
            stack.push(j);
          }
        }
      }
      return seen.has(n - 1);
    };
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (can(sorted[mid] ?? 0)) hi = mid;
      else lo = mid + 1;
    }
    return sorted[lo] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.heights.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.heights.length) marks['j'] = v['j'];
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const range: [number, number] | null = i > 0 ? [Math.max(0, i - input.k), i - 1] : null;
    const done = Array.isArray(v['best']) ? (v['best'] as unknown[]).map((_, x) => x) : [];
    return arrayViz(input.heights, { marks, highlight: Object.values(marks), range, settled: done });
  },
  brute: {
    name: 'Try every route by recursion',
    idea: 'The last jump into stone i comes from one of the k stones before it. Recursively find the best route to each of those, extend it by the last jump (taking the max), and keep the smallest; nothing is remembered, so the same stones are solved many times.',
    watch: ['i', 'j', 'cost', 'best'],
    listing: `function solve({ heights, k }) {
  function worst(i) {
    if (i === 0) return 0;
    let best = Infinity;
    for (let j = Math.max(0, i - k); j < i; j++) {
      const cost = Math.max(worst(j), Math.abs(heights[i] - heights[j]));
      best = Math.min(best, cost);
    }
    return best;
  }
  return worst(heights.length - 1);
}`,
    notes: [
      header,
      N(2, 'Defines worst(i): the smallest worst jump on any route from stone 0 to stone i.', 'The answer for the last stone is built from answers for the stones that can jump into it.', 'It reads heights and k from solve and calls itself for earlier stones.', 'A table filled left to right (the optimal approach) avoids the repeated calls.', 'Turning a recurrence into code before optimising it.'),
      N(3, 'Stops at the first stone, where no jump has been made yet.', 'The frog starts there, so its worst jump so far is 0.', 'Returns 0 at once when i is 0.', 'Returning Infinity here would make every route look impossible.', 'The base case of a "reach from the start" recursion.'),
      N(4, 'Starts best at Infinity, worse than any real route.', 'The first arrival tried must replace it.', 'Infinity compares larger than every number, so Math.min always prefers a real cost.', 'Starting at the first arrival\'s cost needs a special case for the first pass.', 'Seeding a running minimum.'),
      N(5, 'Tries every stone j that can reach stone i in one jump.', 'Only the k stones just before i are in range, and none before stone 0.', 'j runs from max(0, i - k) up to i - 1.', 'Looping j from 0 and skipping far stones wastes passes.', 'Enumerating the predecessors of a state in a DP.'),
      N(6, 'Scores the route that reaches j, then jumps to i.', 'A route\'s cost is its largest jump, so adding one jump takes a maximum.', 'Math.max of worst(j), solved recursively, and the height difference between j and i.', 'Summing the jumps would solve the classic "total effort" frog problem instead.', 'Extending a bottleneck path by one edge.'),
      N(7, 'Keeps the cheapest arrival found so far.', 'Any predecessor is a valid route; the smallest worst jump wins.', 'Math.min of best and cost.', 'An if (cost < best) best = cost; does the same.', 'Updating a running minimum over choices.'),
      N(9, 'Returns the best arrival at stone i.', 'Every in-range predecessor has been tried.', 'best holds the smallest worst jump over all of them.', 'Returning the route itself would need it tracked alongside.', 'Finishing a minimum-over-choices recursion.'),
      N(11, 'Asks for the answer at the last stone and returns it.', 'The frog must finish on the last stone.', 'Calls worst with heights.length - 1.', 'Recursing forwards from stone 0 towards the end works too.', 'Launching a top-down recursion from the goal.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'With k large, every stone calls every earlier stone and nothing is remembered, so calls double with each stone; recursion depth is at most n.' },
  },
  optimal: {
    name: 'Fill a table, checking k stones back',
    idea: 'best[i] is the smallest worst jump to reach stone i. Fill it left to right: for each stone look back at most k stones, extend each of their routes by one jump, and keep the cheapest. Every stone is solved once.',
    watch: ['i', 'j', 'cost', 'low', 'best'],
    listing: `function solve({ heights, k }) {
  const best = [0];
  for (let i = 1; i < heights.length; i++) {
    let low = Infinity;
    for (let j = Math.max(0, i - k); j < i; j++) {
      const cost = Math.max(best[j], Math.abs(heights[i] - heights[j]));
      if (cost < low) {
        low = cost;
      }
    }
    best.push(low);
  }
  return best[heights.length - 1];
}`,
    notes: [
      header,
      N(2, 'Starts the table with best[0] = 0.', 'Standing on the first stone needs no jump.', 'An array with the one known entry; later entries are pushed on.', 'A full-length array of Infinity is the same idea with a fixed size.', 'Seeding a bottom-up DP table.'),
      N(3, 'Visits every later stone in order.', 'Each stone needs the answers of earlier stones only, already in the table.', 'i runs from 1 to the last index.', 'Filling right to left would read entries not computed yet.', 'Ordering a DP so its dependencies come first.'),
      N(4, 'Starts this stone\'s best arrival at Infinity.', 'The first in-range predecessor must replace it.', 'Infinity is larger than any jump cost.', 'Starting at the arrival from i - 1 would need that one handled separately.', 'Seeding a running minimum per DP cell.'),
      N(5, 'Looks back at each stone j within k of stone i.', 'Only those stones can reach i in a single jump.', 'j runs from max(0, i - k) to i - 1.', 'A sliding-window structure could speed this up for a sum, but max-then-min needs every candidate here.', 'Scanning a bounded window of earlier DP cells.'),
      N(6, 'Scores reaching i from j: the worse of j\'s best route and this jump.', 'A route is judged by its single largest jump.', 'Math.max of best[j] and the height difference between j and i.', 'Adding instead of taking the max answers the total-cost version.', 'A bottleneck transition in a DP.'),
      N(7, 'Checks whether this arrival beats the best one so far.', 'Only a smaller worst jump improves the route to i.', 'A strict comparison, so ties keep the earlier arrival.', 'Math.min would update without showing the decision.', 'Comparing a candidate against a running minimum.'),
      N(8, 'Records this arrival as the best so far for stone i.', 'It has the smallest worst jump seen for i.', 'A plain assignment to low.', 'Recording j as well would let the route be rebuilt later.', 'Updating a running minimum.'),
      N(11, 'Stores stone i\'s answer in the table.', 'Stones further on read it as best[j].', 'push appends at index i, since the table has i entries.', 'Writing best[i] = low into a pre-sized array is equivalent.', 'Saving a finished DP cell.'),
      N(13, 'Returns the answer for the last stone.', 'The frog must end on the last stone.', 'Reads the final table entry.', 'Returning low would also work after the loop, but this names the goal.', 'Reading the goal cell of a DP table.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n stones looks back at most k stones once; the table stores one answer per stone.' },
  },
  teaching: {
    statement: 'A frog starts on the first of n stones in a row; stone i has height heights[i]. From any stone it may jump forward 1, 2, … or k stones, as long as it lands on a stone. A jump costs the absolute difference of the two heights. Find the route to the last stone whose most expensive single jump is as cheap as possible, and return that cost.',
    inputFormat: 'heights: 2 to 8 whole numbers (stone heights in order). k: the longest jump allowed, 1 to 8.',
    outputFormat: 'One number: the smallest possible largest jump on a route from the first to the last stone.',
    intuition: 'The last jump into stone i comes from one of the k stones before it. If the best route to each of those is known, the best route to i is the cheapest of max(route to j, jump j→i).',
    bruteForce: 'Recurse worst(i) = min over j in [i - k, i - 1] of max(worst(j), |h[i] - h[j]|) with no memory: exponential calls.',
    optimal: 'Fill best[] from left to right with the same rule: O(n·k) time, O(n) memory.',
    edgeCases: ['k = 1 → only one route exists: the answer is the largest neighbouring difference.', 'k at least n - 1 → the frog can jump straight to the end, so the answer is at most |h[last] - h[first]|.', 'Two stones → one jump.', 'All heights equal → the answer is 0.'],
    mistakes: ['Summing jump costs instead of taking the maximum.', 'Looking back to j < 0 when i < k.', 'Looking back only k - 1 stones (an off-by-one in the window start).'],
    hints: ['Which stones can make the final jump into stone i?', 'If you know the best route to stone j, what is the cost of that route extended by one jump to i?'],
    interview: 'State the recurrence with (max, min) instead of (+, min). For large k mention that the window can be processed with binary search on the answer plus reachability, but O(n·k) is what the limits ask for.',
  },
  examples: [
    { name: 'A long jump avoids two spikes', raw: { heights: '4, 40, 45, 6, 30, 5', k: '3' }, why: 'Jumping 4 → 6 → 5 keeps every jump at 2 or less; shorter jumps would have to touch a tall stone.' },
    { name: 'k = 1: one route only', raw: { heights: '3, 8, 2, 9', k: '1' }, why: 'With k = 1 the frog must visit every stone; the answer is the largest step, 7.' },
    { name: 'Two stones', raw: { heights: '10, 4', k: '2' }, why: 'The smallest input: one jump costing 6, even though k allows more.' },
    { name: 'Later arrival is not better', raw: { heights: '5, 6, 20, 7', k: '3' }, why: 'At the last stone the arrivals cost 2, then 1, then 14, so the comparison both succeeds and fails.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX);
    const top = rand() < 0.5 ? 15 : 1000;
    const heights = Array.from({ length: n }, () => randInt(rand, 1, top));
    return { heights: heights.join(', '), k: S(randInt(rand, 1, MAX_K)) };
  },
});
