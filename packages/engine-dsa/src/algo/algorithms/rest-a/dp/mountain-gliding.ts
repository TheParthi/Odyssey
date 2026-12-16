import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly heights: number[];
}

const header = solveNote(
  'returns the most mountains one gliding route can visit, where each glide goes to a strictly lower mountain with only lower mountains in between',
  'heights',
  'A plain function; the rule only depends on heights and positions.',
  'Longest chains under a "visible and lower" rule: jumps over lower bars, nesting by nearest taller neighbours, Cartesian-tree depth.',
);

function marksOf(v: Readonly<Record<string, unknown>>, n: number): Record<string, number> {
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < n) marks['j'] = v['j'];
  return marks;
}

export const mountainGliding = problem<In, number>({
  id: 'mountain-gliding',
  title: 'Mountain Gliding',
  source: restCredit(1141, 'Mountain Gliding', [
    page('TakeUForward practice page: "Mountain Gliding"', 'https://takeuforward.org/practice/dsa/mountain-gliding'),
  ]),
  family: 'dp',
  catalogueIds: ['t1141'],
  fields: [
    { name: 'heights', label: 'Heights', hint: 'Whole numbers from 1 to 100, left to right, separated by commas. 1 to 10 mountains.' },
  ],
  limits: '1–10 mountains, heights 1 to 100. (The original allows 2·10^5 mountains with heights up to 10^9.)',
  parse(raw): Parsed<In> {
    const h = intList(raw['heights'], 'heights', { min: 1, max: 10, lo: 1, hi: 100 });
    if (!h.ok) return h;
    return { ok: true, input: { heights: h.input } };
  },
  oracle({ heights }) {
    const n = heights.length;
    const canGlide = (a: number, b: number): boolean => {
      const ha = heights[a] ?? 0;
      if ((heights[b] ?? 0) >= ha) return false;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      for (let t = lo + 1; t < hi; t++) if ((heights[t] ?? 0) >= ha) return false;
      return true;
    };
    const route = (a: number): number => {
      let most = 1;
      for (let b = 0; b < n; b++) if (b !== a && canGlide(a, b)) most = Math.max(most, 1 + route(b));
      return most;
    };
    let answer = 0;
    for (let a = 0; a < n; a++) answer = Math.max(answer, route(a));
    return answer;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks = marksOf(v, input.heights.length);
    const dp = Array.isArray(v['dp']) ? (v['dp'] as number[]) : [];
    const settled = dp.flatMap((d, k) => (d > 0 ? [k] : []));
    return arrayViz(input.heights, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Lowest mountain first, scan each glide range',
    idea: 'Handle mountains from lowest to highest. From mountain i you can reach exactly the mountains in the stretch around it that is strictly lower than i, stopping at the first one that is not. Those are all lower, so their best routes are already known: scan the stretch both ways and take the best. A long stretch is scanned in full each time, O(n²) in the worst case.',
    watch: ['n', 'order', 'dp', 'answer', 'i', 'best', 'j'],
    listing: `function solve({ heights }) {
  const n = heights.length;
  const order = heights.map((_, i) => i);
  order.sort((a, b) => heights[a] - heights[b]);
  const dp = new Array(n).fill(0);
  let answer = 0;
  for (const i of order) {
    let best = 0;
    for (let j = i - 1; j >= 0 && heights[j] < heights[i]; j--) {
      best = Math.max(best, dp[j]);
    }
    for (let j = i + 1; j < n && heights[j] < heights[i]; j++) {
      best = Math.max(best, dp[j]);
    }
    dp[i] = best + 1;
    answer = Math.max(answer, dp[i]);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of mountains in n.', 'The scans to the right stop at n.', 'heights.length, read once.', 'Writing heights.length in each bound works too.', 'Naming a size used several times.'),
      N(3, 'Lists the mountain indices 0..n-1.', 'They are sorted by height next, keeping each mountain\'s position.', 'map turns each height into its own index.', 'Sorting [height, index] pairs works the same way.', 'Sorting by key while keeping positions (argsort).'),
      N(4, 'Sorts the indices from lowest mountain to highest.', 'A glide always goes lower, so a mountain\'s best route only uses lower mountains, which are then already solved.', 'The comparator subtracts heights; ties may come in any order because equal mountains never glide to each other.', 'A recursion with memory needs no sort but does the same work.', 'Ordering DP states so every dependency comes first.'),
      N(5, 'Creates dp, all 0: dp[i] will be the longest route starting at mountain i.', 'Each mountain\'s answer is stored once and reused by higher mountains.', 'n zeros from new Array(n).fill(0).', 'A Map from index to length works but an array is simpler.', 'A DP table indexed by position.'),
      N(6, 'Starts the overall answer at 0.', 'A route may start anywhere, so the answer is the largest dp value.', 'Every dp value is at least 1, so 0 is replaced at once.', 'Taking Math.max(...dp) at the end works as well.', 'A running maximum.'),
      N(7, 'Takes the mountains from lowest to highest.', 'When i is handled, every strictly lower mountain already has its dp value.', 'for...of over the sorted index list.', 'An index loop over order does the same.', 'Processing states in dependency order.'),
      N(8, 'Starts best at 0: the longest route among mountains reachable from i.', 'If nothing is reachable, the route from i is just i itself.', 'best only grows.', 'Starting at 1 and adding nothing later would mix up the + 1 below.', 'A running maximum over neighbours.'),
      N(9, 'Walks left from i while the mountains stay strictly lower than i.', 'Every mountain in that stretch can be reached directly: all mountains between it and i are lower than i.', 'j counts down and stops at the first mountain at least as high as i, or the edge.', 'Precomputing the nearest higher-or-equal mountain with a stack finds the same edge in O(1).', 'Scanning a reachable range up to a blocker.'),
      N(10, 'Keeps the longest route found among the reachable mountains.', 'Gliding to j first, the route can continue as j\'s best route.', 'Math.max of best and dp[j].', 'Checking only the tallest reachable mountain is enough, but finding it still needs the scan here.', 'Taking the best of the DP values in range.'),
      N(12, 'Walks right from i while the mountains stay strictly lower.', 'Gliding works in both directions under the same rule.', 'j counts up and stops at the first blocker or the end.', 'A second sorted structure for the right side would not make this simpler.', 'Scanning a reachable range up to a blocker.'),
      N(13, 'Keeps the longest route among the reachable mountains on the right.', 'The best next glide may be on either side.', 'Math.max of best and dp[j].', 'Collecting candidates in an array first would only add memory.', 'Taking the best of the DP values in range.'),
      N(15, 'Stores the longest route from i: i itself plus the best continuation.', 'Higher mountains that can reach i will read this value.', 'dp[i] = best + 1.', 'Storing best without the + 1 would need adding 1 everywhere it is read.', 'Writing a DP state once its inputs are final.'),
      N(16, 'Updates the overall answer.', 'The best route can start from any mountain.', 'Math.max of answer and dp[i].', 'Waiting until the end and scanning dp also works.', 'Keeping the best over all starting points.'),
      N(18, 'Returns the most mountains one route can visit.', 'Every mountain has been handled, so answer is the maximum dp value.', 'At least 1, since standing on one mountain counts.', 'Returning the route itself would need a parent array.', 'Reading the answer after the DP.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting is O(n log n), but each mountain may scan almost the whole row, so the scans are O(n²) in the worst case; dp and order take O(n).' },
  },
  optimal: {
    name: 'Monotonic stacks find each mountain\'s direct children, then memoised depth',
    idea: 'Among the mountains reachable from i, the tallest ones always give the longest continuation, because each of them can reach every shorter one on its side. A decreasing stack finds them: when i arrives, it pops exactly the left-side mountains it towers over; a second pass from the right does the same for the right side. Call those i\'s children. Then route(i) = 1 + best route among its children, each computed once.',
    watch: ['n', 'stack', 'kids', 'dp', 'i', 'best', 'answer'],
    listing: `function solve({ heights }) {
  const n = heights.length;
  const kids = heights.map(() => []);
  const stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length > 0 && heights[stack[stack.length - 1]] < heights[i]) {
      kids[i].push(stack.pop());
    }
    stack.push(i);
  }
  stack.length = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (stack.length > 0 && heights[stack[stack.length - 1]] < heights[i]) {
      kids[i].push(stack.pop());
    }
    stack.push(i);
  }
  const dp = new Array(n).fill(0);
  function reach(i) {
    if (dp[i] === 0) {
      let best = 0;
      for (const j of kids[i]) {
        best = Math.max(best, reach(j));
      }
      dp[i] = best + 1;
    }
    return dp[i];
  }
  let answer = 0;
  for (let i = 0; i < n; i++) {
    answer = Math.max(answer, reach(i));
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Stores the number of mountains in n.', 'Both stack passes and the final loop run over n positions.', 'heights.length, read once.', 'Repeating heights.length everywhere works too.', 'Naming a size used several times.'),
      N(3, 'Creates an empty child list for every mountain.', 'kids[i] will hold the mountains i can glide to that matter: the ones it pops from a stack.', 'map gives each index its own new array.', 'new Array(n).fill([]) would share one array between all mountains, a classic bug.', 'Adjacency lists for a tree built on the fly.'),
      N(4, 'Creates the stack of mountain indices.', 'It keeps mountains whose heights do not increase from bottom to top.', 'A plain array used with push and pop.', 'A linked list would work; an array stack is the usual choice.', 'A monotonic stack.'),
      N(5, 'Sweeps the mountains from left to right.', 'Each mountain looks back over the mountains on its left.', 'i counts up from 0 to n - 1.', 'Comparing i with every earlier mountain is the O(n²) way.', 'A left-to-right monotonic-stack pass.'),
      N(6, 'Keeps going while the top of the stack is strictly lower than mountain i.', 'Those mountains are lower than i with nothing as high in between, so i can glide to them.', 'Reads the top index and compares heights; equal heights stay, since gliding needs strictly lower.', 'Using <= would pop equal mountains and let i glide to an equal one.', 'Popping smaller items from a monotonic stack.'),
      N(7, 'Moves the popped mountain into i\'s child list.', 'The popped ones include the tallest mountains left of i that i can reach, whose routes cover every other left target.', 'stack.pop() removes the top and push stores it in kids[i].', 'Keeping only the last popped would miss ties among the tallest.', 'Recording parent-child links of a Cartesian tree.'),
      N(9, 'Pushes mountain i onto the stack.', 'Later mountains may glide to i or be blocked by it.', 'stack.push(i) puts it on top.', 'Pushing heights instead of indices would lose positions.', 'Maintaining a monotonic stack.'),
      N(11, 'Empties the stack for the right-to-left pass.', 'The second pass must start fresh.', 'Setting length to 0 clears the array in place.', 'Declaring a second stack variable works equally.', 'Reusing a buffer between passes.'),
      N(12, 'Sweeps the mountains from right to left.', 'Gliding also works to the right, so each mountain looks over its right side too.', 'i counts down from n - 1.', 'Reversing the array and reusing the first loop needs index translation.', 'A right-to-left monotonic-stack pass.'),
      N(13, 'Keeps going while the top of the stack is strictly lower than mountain i.', 'Those mountains lie to the right of i with nothing as high in between.', 'Same test as the left pass, mirrored by the direction of the sweep.', 'Using a separate list for right children is possible; one list per mountain is enough.', 'Popping smaller items from a monotonic stack.'),
      N(14, 'Moves the popped mountain into i\'s child list.', 'These are the tallest reachable mountains on i\'s right side.', 'pop then push into kids[i].', 'Storing only the maximum height would lose which mountain it was.', 'Recording parent-child links.'),
      N(16, 'Pushes mountain i onto the stack.', 'Mountains further left will be compared with it.', 'stack.push(i) puts it on top.', 'Skipping it would let mountains glide past a blocker.', 'Maintaining a monotonic stack.'),
      N(18, 'Creates dp, all 0: dp[i] will be the longest route starting at i.', '0 means "not worked out yet", since every real route has length at least 1.', 'new Array(n).fill(0) gives n zeros.', 'A separate visited array would also work.', 'A memo table with a sentinel for "unknown".'),
      N(19, 'Declares reach(i): the longest route that starts at mountain i.', 'The route goes to the best child next, and that child\'s best route continues it.', 'It recurses into the children and remembers the result in dp.', 'Processing mountains from lowest to highest avoids recursion but needs a sort.', 'Memoised recursion over a tree (tree depth).'),
      N(20, 'Checks whether mountain i still needs working out.', 'Each mountain\'s value is computed once and reused after that.', 'dp[i] is 0 only before the first visit.', 'Without this check the same mountain could be recomputed many times.', 'The memo check of top-down DP.'),
      N(21, 'Starts best at 0: the longest child route found so far.', 'A mountain with no children has a route of just itself.', 'best only grows.', 'Using -Infinity would need a special case for no children.', 'A running maximum over children.'),
      N(22, 'Visits each child j of mountain i.', 'The next glide goes to one of these, or to a mountain one of them also reaches.', 'for...of over kids[i].', 'Visiting every reachable mountain would be correct but O(n) per mountain.', 'Iterating over a node\'s children.'),
      N(23, 'Keeps the longest route among the children.', 'Starting the rest of the route at the best child gives the longest route.', 'Math.max of best and reach(j); reach(j) is computed once and then remembered.', 'Comparing heights instead of route lengths would pick the wrong child.', 'Combining child results in a tree DP.'),
      N(25, 'Stores the longest route from i.', 'Later calls read it instead of recomputing.', 'dp[i] = best + 1 counts mountain i itself.', 'Returning best + 1 without storing it loses the memo.', 'Writing a memo entry.'),
      N(27, 'Returns the longest route from i.', 'The caller adds it to its own route or compares it with the answer.', 'dp[i] is now set either way.', 'Returning inside the if and again below would repeat code.', 'Returning a memoised value.'),
      N(29, 'Starts the overall answer at 0.', 'Any mountain can be the starting point.', 'Replaced by the first route, which is at least 1.', 'Only the roots (mountains no one glides to) are needed, but trying all is simpler.', 'A running maximum.'),
      N(30, 'Tries every mountain as a start.', 'The best route might start anywhere, not only at the highest mountain (ties block each other).', 'i counts up over all positions.', 'Starting only at the tallest mountain fails when two equal peaks block each other.', 'Checking every starting point with memoised work.'),
      N(31, 'Keeps the longest route seen.', 'This is the answer to the question.', 'Math.max of answer and reach(i).', 'Taking Math.max(...dp) after one pass works too.', 'Keeping the best over all starting points.'),
      N(33, 'Returns the most mountains one route can visit.', 'Every start has been tried.', 'answer is at least 1.', 'Returning the route itself would need the chosen children recorded.', 'Reading the answer after the DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every mountain is pushed and popped at most once per pass, so the child lists hold at most 2n entries; reach visits each mountain and each child link once. Stack, lists and dp are O(n).' },
  },
  teaching: {
    statement: 'Mountains stand in a row with given heights. From mountain a you may glide to mountain b (left or right) when b is strictly lower than a and every mountain strictly between them is also lower than a. You may start on any mountain and keep gliding. What is the largest number of mountains a single route can visit, counting the start?',
    inputFormat: 'heights: the heights of the mountains from left to right (n = their count).',
    outputFormat: 'One number: the most mountains one route can visit.',
    intuition: 'From mountain i you can reach exactly the stretch around it of strictly lower mountains, up to the nearest mountain on each side that is at least as high. Every glide goes lower, so solve mountains from low to high, or recurse with memory. The tallest reachable mountains on each side are the only ones worth gliding to first, because they can reach every other target on their side; a monotonic stack hands them to i directly.',
    bruteForce: 'Sort by height, then for each mountain scan its reachable stretch both ways and take the best known route: O(n²) time, O(n) memory.',
    optimal: 'Two monotonic-stack passes give each mountain its tallest reachable mountains (children); a memoised recursion takes 1 + the best child route: O(n) time and memory.',
    edgeCases: ['One mountain: the route is just that mountain, answer 1.', 'Equal neighbouring heights block each other: you can never glide to an equal mountain or past it.', 'Strictly increasing heights: from the last mountain you glide down step by step and visit all n.', 'All heights equal: no glide is possible, answer 1.'],
    mistakes: ['Allowing glides to an equal-height mountain (using <= instead of <).', 'Only gliding to neighbours, missing long glides over lower mountains.', 'Gliding past a mountain at least as high as the start.', 'Recursing without memory, which can take exponential time.'],
    hints: ['Which mountains can i reach? Describe them using the nearest mountain at least as high on each side.', 'Among the mountains i can reach on one side, which one gives the longest continuation?'],
    interview: 'State the reachable range with nearest higher-or-equal neighbours, give the O(n²) lowest-first DP, then build the Cartesian-tree children with two monotonic stacks and take tree depth for O(n). Point out the tie rule; with 2·10^5 mountains, an iterative depth pass avoids deep recursion.',
  },
  examples: [
    { name: 'Long glide over lower mountains', raw: { heights: '9, 4, 6, 2, 7, 1' }, why: 'From 9 the best route glides over lower mountains to 7, then back to 6 and on to 4; scans must look past neighbours.' },
    { name: 'Equal peaks block', raw: { heights: '5, 1, 5, 2, 3' }, why: 'The two 5s cannot glide to each other, and neither can glide past the other.' },
    { name: 'One mountain', raw: { heights: '4' }, why: 'The smallest case: the answer is 1.' },
    { name: 'Rising row', raw: { heights: '1, 2, 3, 4' }, why: 'From the highest end every glide goes one step down, visiting all four.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 100;
    const heights = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { heights: heights.join(', ') };
  },
});
