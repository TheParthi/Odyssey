import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly heights: number[];
}

const header = solveNote(
  'returns the most calories a jumper can burn landing on every block once, starting from the ground',
  'heights',
  'A plain function fits: the answer is one number built from the heights.',
  'Ordering items to maximise the sum of squared gaps between neighbours.',
);

function allOrders(n: number): number[][] {
  const p = Array.from({ length: n }, (_, i) => i);
  const out: number[][] = [p.slice()];
  const c = new Array<number>(n).fill(0);
  let i = 0;
  while (i < n) {
    if ((c[i] ?? 0) < i) {
      const a = i % 2 === 0 ? 0 : (c[i] ?? 0);
      const tmp = p[a] ?? 0;
      p[a] = p[i] ?? 0;
      p[i] = tmp;
      out.push(p.slice());
      c[i] = (c[i] ?? 0) + 1;
      i = 0;
    } else {
      c[i] = 0;
      i++;
    }
  }
  return out;
}

export const maximumCaloriesBurntFromJumps = problem<In, number>({
  id: 'maximum-calories-burnt-from-jumps',
  title: 'Maximum Calories Burnt from Jumps',
  source: restCredit(1088, 'Maximum Calories Burnt from Jumps', [
    page('TakeUForward practice page: "Maximum Calories Burnt from Jumps"', 'https://takeuforward.org/practice/dsa/maximum-calories-burnt-from-jumps'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1088'],
  fields: [{ name: 'heights', label: 'Block heights', hint: 'Whole numbers from 1 to 30, separated by commas. 1 to 4 blocks.' }],
  limits: '1–4 blocks, each 1–30 high. (The original allows up to 100,000 blocks up to 100,000 high; four keeps every jump order countable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['heights'], 'heights', { min: 1, max: 4, lo: 1, hi: 30 });
    if (!a.ok) return a;
    return { ok: true, input: { heights: a.input } };
  },
  oracle({ heights }) {
    let most = 0;
    for (const order of allOrders(heights.length)) {
      let prev = 0;
      let sum = 0;
      for (const idx of order) {
        const h = heights[idx] ?? 0;
        sum += (prev - h) * (prev - h);
        prev = h;
      }
      if (sum > most) most = sum;
    }
    return most;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['h'])) {
      const h = v['h'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['lo'] === 'number' && v['lo'] < h.length) marks['lo'] = v['lo'];
      if (typeof v['hi'] === 'number' && v['hi'] >= 0) marks['hi'] = v['hi'];
      const lo = typeof v['lo'] === 'number' ? v['lo'] : 0;
      const hi = typeof v['hi'] === 'number' ? v['hi'] : h.length - 1;
      const settled = h.map((_, k) => k).filter((k) => k < lo || k > hi);
      return arrayViz(h, { marks, highlight: Object.values(marks), settled });
    }
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.heights.length) marks['i'] = v['i'];
    const settled = used.flatMap((u, k) => (u ? [k] : []));
    return arrayViz(input.heights, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every landing order',
    idea: 'Recursively choose which unused block to land on next, add the squared height difference of that jump, and keep the largest total over all n! orders.',
    watch: ['from', 'left', 'i', 'used', 'gain', 'best'],
    listing: `function solve({ heights }) {
  const n = heights.length;
  const used = new Array(n).fill(false);
  function tour(from, left) {
    if (left === 0) return 0;
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (used[i]) continue;
      used[i] = true;
      const gain = (from - heights[i]) ** 2 + tour(heights[i], left - 1);
      used[i] = false;
      best = Math.max(best, gain);
    }
    return best;
  }
  return tour(0, n);
}`,
    notes: [
      header,
      N(2, 'Stores the number of blocks as n.', 'The loops and the "blocks left" counter all need it.', 'heights.length read once.', 'Reading heights.length each time is equally correct, just noisier.', 'Naming a size used in several places.'),
      N(3, 'Marks every block as not yet landed on.', 'Each block must be visited exactly once, so the search must know which are taken.', 'An array of n false values, one per block.', 'A Set of used indices works too; a boolean array is simpler to undo.', 'Permutation search with a used-marker array.'),
      N(4, 'Declares tour(from, left): the most calories still burnable.', 'The rest of the route only depends on the current height and which blocks remain.', 'from is the height the jumper stands on; left counts the blocks not yet visited.', 'Passing the partial order as a list would carry more than needed.', 'Every "try all orders" recursion.'),
      N(5, 'Stops once every block has been landed on.', 'With no blocks left there are no more jumps, so nothing more is burnt.', 'Returns 0 when left reaches 0.', 'Checking used for all false would cost O(n) at every leaf.', 'The base case of a permutation search.'),
      N(6, 'Starts this call\'s best total at zero.', 'Any real route burns at least zero calories, so zero is a safe floor.', 'A running maximum for the choices made in this call.', 'Starting at -Infinity also works but zero is already a lower bound.', 'Keeping the best branch of a search.'),
      N(7, 'Tries every block as the next landing spot.', 'The next jump may go to any block not yet visited.', 'i runs over all block indices.', 'Sorting first does not prune anything here; every order is tried.', 'The choice loop of a permutation search.'),
      N(8, 'Skips blocks that were already landed on.', 'Each block may be visited exactly once.', 'continue jumps to the next i when used[i] is true.', 'Keeping a list of unused indices avoids the check but costs copying.', 'Excluding taken items in a search.'),
      N(9, 'Marks block i as landed on.', 'Deeper calls must not land on it again.', 'Sets used[i] to true before recursing.', 'Copying the whole used array per call is slower than mark and undo.', 'The "choose" step of backtracking.'),
      N(10, 'Scores the jump to block i plus the best of the rest.', 'Total calories = this jump\'s burn + whatever the remaining route can add.', 'Squares the height difference, then recurses from heights[i] with one block fewer.', 'Math.abs is not needed: squaring removes the sign.', 'Splitting a route into first move + rest.'),
      N(11, 'Unmarks block i after exploring it.', 'Other orders at this level must be free to use block i later.', 'Sets used[i] back to false.', 'Forgetting this undo makes later branches miss blocks.', 'The "un-choose" step of backtracking.'),
      N(12, 'Keeps the larger of best and this branch\'s total.', 'Only the most calorie-burning order matters.', 'Math.max of the two numbers.', 'An if comparing gain with best does the same.', 'Taking the best branch of a search.'),
      N(14, 'Returns the most calories from this position.', 'The caller adds its own jump on top of this value.', 'best holds the largest branch total.', 'Memoising on (from, used) would help for larger n.', 'Finishing one call of a recursive search.'),
      N(16, 'Starts from the ground (height 0) with all blocks left.', 'The first jump goes from the ground to the first chosen block.', 'Calls tour(0, n).', 'Starting from the first block would drop the ground jump\'s calories.', 'The entry call of a top-down search.'),
    ],
    complexity: { time: 'O(n · n!)', space: 'O(n)', reason: 'Every one of the n! landing orders is built, each step looping over n blocks; recursion depth and the used array are O(n).' },
  },
  optimal: {
    name: 'Sort, then zig-zag between the tallest and the shortest',
    idea: 'Big squared gaps come from alternating extremes. From the ground jump to the tallest block, then to the shortest, then the next tallest, then the next shortest, and so on, consuming the sorted list from both ends.',
    watch: ['h', 'lo', 'hi', 'at', 'next', 'total', 'takeHigh'],
    listing: `function solve({ heights }) {
  const h = heights.slice().sort((a, b) => a - b);
  let lo = 0;
  let hi = h.length - 1;
  let at = 0;
  let total = 0;
  let takeHigh = true;
  while (lo <= hi) {
    const next = takeHigh ? h[hi] : h[lo];
    total += (at - next) ** 2;
    at = next;
    if (takeHigh) {
      hi--;
    } else {
      lo++;
    }
    takeHigh = !takeHigh;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the heights from shortest to tallest.', 'The zig-zag needs the remaining tallest and shortest blocks at the two ends.', 'slice copies; the comparator a - b sorts numbers by value.', 'The default sort compares as text and would put 10 before 9.', 'Two-ended greedy over sorted values.'),
      N(3, 'Points lo at the shortest unused block.', 'The low end of the zig-zag is taken from here.', 'Index 0 of the sorted copy.', 'A deque would hold the same two ends.', 'Opening a two-pointer walk.'),
      N(4, 'Points hi at the tallest unused block.', 'The first jump from the ground goes to the tallest block.', 'The last index of the sorted copy.', 'Taking the shortest first would waste the big first jump from 0.', 'Opening a two-pointer walk.'),
      N(5, 'Starts the jumper on the ground at height 0.', 'The first jump is measured from the ground.', 'at holds the height currently stood on.', 'Prepending a 0 block would do the same but changes the data.', 'Tracking the current position in a route.'),
      N(6, 'Starts the calorie total at zero.', 'Nothing has been burnt before the first jump.', 'A running sum of squared jump heights.', 'A 64-bit type is needed in languages with 32-bit int at full limits.', 'Accumulating a score along a route.'),
      N(7, 'Says the next jump goes to the tall end.', 'From the ground the farthest block is the tallest one.', 'A boolean that flips after each jump.', 'Using the jump number\'s parity (even or odd) gives the same alternation.', 'Alternating between two ends.'),
      N(8, 'Repeats while any block is still unused.', 'Every block must be landed on exactly once.', 'lo and hi cross once all blocks are taken.', 'A for loop over n jumps works as well.', 'Draining a sorted list from both ends.'),
      N(9, 'Picks the next block from the end whose turn it is.', 'Alternating ends keeps every jump as long as possible.', 'Reads h[hi] on a high turn and h[lo] on a low turn.', 'Choosing the farther end each time can be shown to give the same route here.', 'Zig-zag ordering.'),
      N(10, 'Adds this jump\'s calories to the total.', 'A jump from height a to b burns (a - b) squared.', 'Squares the difference between the current and next height.', 'Squaring removes the sign, so no Math.abs is needed.', 'Scoring one move of a route.'),
      N(11, 'Moves the jumper onto the new block.', 'The following jump starts from here.', 'at takes the height just landed on.', 'Keeping only the index would need one more lookup each time.', 'Advancing the position in a route.'),
      N(12, 'Checks which end was just used.', 'That end\'s pointer must move inward so the block is not reused.', 'Branches on takeHigh.', 'Two separate loops would duplicate the scoring code.', 'Advancing the right pointer after a choice.'),
      N(13, 'Removes the tallest unused block from play.', 'It has just been landed on.', 'hi moves one step down.', 'Splicing the array would cost O(n) per jump.', 'Shrinking a two-ended range.'),
      N(15, 'Removes the shortest unused block from play.', 'It has just been landed on.', 'lo moves one step up.', 'Shifting the array would cost O(n) per jump.', 'Shrinking a two-ended range.'),
      N(17, 'Switches to the other end for the next jump.', 'Alternating tall and short keeps every gap large.', 'Negates the boolean.', 'Counting jumps and testing parity does the same.', 'Toggling between two choices.'),
      N(19, 'Returns the total calories burnt.', 'Every block has been landed on exactly once.', 'total after the last jump.', 'Returning the route as well would need a list of heights.', 'Ending a greedy walk.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting dominates; the zig-zag walk itself visits each block once. The sorted copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'A jumper starts on the ground (height 0) and must land on each of n blocks exactly once, in any order, never returning to the ground. A jump from height a to height b burns (a - b)² calories. Choose the landing order that burns the most calories in total and return that total.',
    inputFormat: 'heights: a list of positive whole numbers, the block heights.',
    outputFormat: 'One whole number: the largest possible total of calories (it can need 64 bits at the full limits).',
    intuition: 'Squares reward big gaps, so every jump should cross as much height as possible. Going ground → tallest → shortest → second tallest → second shortest … keeps pairing extremes, and sorting makes the extremes sit at the two ends of a list.',
    bruteForce: 'Try all n! landing orders with backtracking and keep the best total: O(n · n!) time.',
    optimal: 'Sort, then walk inward from both ends alternately, starting with the tallest: O(n log n) time, O(n) memory.',
    edgeCases: ['One block → a single jump from the ground: height².', 'All blocks the same height → only the first jump burns anything.', 'Two blocks → ground to the taller, then to the shorter.', 'With 10^5 blocks the total exceeds 32-bit integers; use 64-bit.'],
    mistakes: ['Starting with the shortest block, which wastes the large first jump from the ground.', 'Sorting numbers with the default (text) sort.', 'Adding absolute differences instead of squares.'],
    hints: ['Which block should the very first jump from height 0 go to?', 'After landing high, which block gives the biggest drop next?'],
    interview: 'Show the n! baseline, then the zig-zag greedy, and justify it by the exchange argument: swapping any non-alternating pair never increases the sum of squared gaps. Mention 64-bit totals.',
  },
  examples: [
    { name: 'Three different heights', raw: { heights: '2, 7, 4' }, why: 'Ground → 7 → 2 → 4 burns 49 + 25 + 4 = 78, more than any other order.' },
    { name: 'A single block', raw: { heights: '6' }, why: 'The smallest case: one jump from the ground, 36 calories.' },
    { name: 'Equal heights', raw: { heights: '5, 5, 5' }, why: 'Only the first jump burns anything; the others are level.' },
    { name: 'Four blocks', raw: { heights: '1, 9, 3, 8' }, why: 'The zig-zag takes 9, 1, 8, 3 and moves both pointers twice.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const hi = rand() < 0.4 ? 6 : 30;
    return { heights: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
