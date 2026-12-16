import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 7;

const header = solveNote(
  'returns the fewest moves that sort the items, with the empty space (0) ending at the front or at the back',
  'nums',
  'solve only tries the two allowed finishing layouts and keeps the cheaper one; the counting lives in a helper.',
  'Puzzles where the only legal move is sliding something into a single free slot (parking, 15-puzzle style rows).',
);

function parseNums(raw: string | undefined): Parsed<number[]> {
  const a = intList(raw, 'nums', { min: 2, max: MAX_N, lo: 0, hi: MAX_N - 1 });
  if (!a.ok) return a;
  const n = a.input.length;
  const seen = new Set<number>();
  for (const x of a.input) {
    if (x >= n) return err('nums', `${S(x)} is too big: with ${S(n)} numbers every value must be from 0 to ${S(n - 1)}.`);
    if (seen.has(x)) return err('nums', `${S(x)} appears twice; every value from 0 to ${S(n - 1)} must appear exactly once.`);
    seen.add(x);
  }
  return { ok: true, input: a.input };
}

/** Indices whose `seen` flag is set, for the cycle picture. */
function seenIdx(v: unknown): number[] {
  return Array.isArray(v) ? v.flatMap((x, i) => (x === true ? [i] : [])) : [];
}

export const sortArrayByMovingItemsToEmptySpace = problem<In, number>({
  id: 'sort-array-by-moving-items-to-empty-space',
  title: 'Sort Array By Moving Items to Empty Space',
  source: restCredit(608, 'Sort Array By Moving Items to Empty Space', [
    page('TakeUForward practice page: "Sort Array By Moving Items to Empty Space"', 'https://takeuforward.org/practice/dsa/sort-array-by-moving-items-to-empty-space'),
    doocs(2459, 'Sort Array by Moving Items to Empty Space'),
    leetcode('sort-array-by-moving-items-to-empty-space', 2459, 'Sort Array by Moving Items to Empty Space'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0608'],
  fields: [
    { name: 'nums', label: 'Row of slots', hint: `2 to ${S(MAX_N)} numbers: each value from 0 to n - 1 exactly once. 0 is the empty space.` },
  ],
  limits: `2–${S(MAX_N)} slots holding 0 … n - 1, each once. (The original allows up to 10⁵ slots; seven keeps every move visible and lets the checker search every arrangement.)`,
  parse(raw): Parsed<In> {
    const a = parseNums(raw['nums']);
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const n = nums.length;
    const goalA = Array.from({ length: n }, (_, i) => i).join(',');
    const goalB = [...Array.from({ length: n - 1 }, (_, i) => i + 1), 0].join(',');
    const dist = new Map<string, number>([[nums.join(','), 0]]);
    const queue: number[][] = [nums.slice()];
    for (let h = 0; h < queue.length; h++) {
      const cur = queue[h] ?? [];
      const key = cur.join(',');
      const d = dist.get(key) ?? 0;
      if (key === goalA || key === goalB) return d;
      const z = cur.indexOf(0);
      for (let p = 0; p < n; p++) {
        if (p === z) continue;
        const next = cur.slice();
        next[z] = next[p] ?? 0;
        next[p] = 0;
        const nk = next.join(',');
        if (!dist.has(nk)) {
          dist.set(nk, d + 1);
          queue.push(next);
        }
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const values = Array.isArray(v['arr']) ? (v['arr'] as number[]) : input.nums;
    const marks: Record<string, number> = {};
    for (const name of ['hole', 'j', 'from', 'i', 'k']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < values.length) marks[name] = x;
    }
    return arrayViz(values, { marks, highlight: Object.values(marks), settled: seenIdx(v['seen']) });
  },
  brute: {
    name: 'Simulate the moves',
    idea: 'Play the game for each finishing layout. While the empty space is away from its home, move in the item that belongs where the space is (found by scanning). When the space is home, move any misplaced item into it to open its cycle. Count the moves; every search is a scan, so it is O(n²).',
    watch: ['s', 'n', 'home', 'arr', 'hole', 'j', 'want', 'from', 'moves', 'a', 'b'],
    listing: `function solve({ nums }) {
  const a = countMoves(nums, 0);
  const b = countMoves(nums, 1);
  return Math.min(a, b);
}
function countMoves(nums, s) {
  const n = nums.length;
  const arr = nums.slice();
  const home = (n - s) % n;
  let moves = 0;
  let hole = arr.indexOf(0);
  let j = 0;
  let want = 0;
  let from = 0;
  while (j < n) {
    if (hole !== home) {
      want = (hole + s) % n;
      from = arr.indexOf(want);
      arr[hole] = want;
      arr[from] = 0;
      hole = from;
      moves++;
    } else if (arr[j] !== (j + s) % n) {
      arr[hole] = arr[j];
      arr[j] = 0;
      hole = j;
      moves++;
    } else {
      j++;
    }
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Counts the moves when the empty space must end at the front (layout 0, 1, …, n - 1).', 'That is one of the two layouts the problem accepts as sorted.', 's = 0 tells the helper that slot i should hold the value i.', 'Writing two separate helpers would repeat the same logic twice.', 'Trying each allowed goal and keeping the best.'),
      N(3, 'Counts the moves when the empty space must end at the back (layout 1, …, n - 1, 0).', 'The second accepted layout may be cheaper, so it must be tried too.', 's = 1 shifts every item one slot left: slot i should hold i + 1.', 'Skipping this layout gives wrong answers whenever the back is closer.', 'Trying each allowed goal and keeping the best.'),
      N(4, 'Returns the cheaper of the two counts.', 'The problem asks for the fewest moves to reach either sorted layout.', 'Math.min picks the smaller number.', 'Returning a alone would ignore the back layout.', 'Combining the results of several goals.'),
      N(6, 'Defines countMoves, which plays the game for one target layout.', 'Both layouts are played the same way, only the target slots differ.', 'It takes the row and the shift s (0 = space at front, 1 = space at back).', 'A flag per layout with two code paths would be longer and easier to get wrong.', 'One helper reused for several variants of a goal.'),
      N(7, 'Stores the number of slots, n.', 'Every index computation wraps around with % n.', 'Read once from the array length.', 'Reading nums.length each time works but is noisier.', 'Naming a size used in many formulas.'),
      N(8, 'Copies the row into arr, which the simulation will change.', 'The other layout must start from the original row, so nums stays untouched.', 'slice() with no arguments copies the whole array.', 'Moving inside nums would spoil the second call.', 'Working on a private copy during a simulation.'),
      N(9, 'Works out home, the slot where the empty space must finish.', 'The space at home means the current cycle has been closed.', 'For s = 0 it is slot 0; for s = 1 it is slot n - 1.', 'An if on s would also work; the formula keeps it one line.', 'Locating the goal slot of a special item.'),
      N(10, 'Starts the move counter at 0.', 'Every item slid into the space adds one move.', 'A plain number incremented on each move.', 'Counting afterwards from a log of moves would need more memory.', 'Counting operations in a simulation.'),
      N(11, 'Finds where the empty space (value 0) is now.', 'Every move puts an item into the space, so its position must be known.', 'indexOf scans for the value 0.', 'Keeping a value → slot table would avoid later scans; that is the faster idea.', 'Tracking a moving cursor in a simulation.'),
      N(12, 'Starts j, the scan pointer for misplaced items, at slot 0.', 'When the space is home, j finds the next item that is still out of place.', 'j only moves forward, past slots already correct.', 'Rescanning from 0 each time would still work but waste passes.', 'A forward-only cursor over unfinished work.'),
      N(13, 'Declares want, the value that belongs in the space\'s current slot.', 'Declared before the loop so the variables panel can show it at every step.', 'Set inside the loop whenever the space is away from home.', 'A const inside the loop would hide it from the panel between passes.', 'Declaring loop working variables up front.'),
      N(14, 'Declares from, the slot where that wanted value is sitting.', 'Its slot becomes the new empty space after the move.', 'Set inside the loop by a scan.', 'A const inside the loop would hide it from the panel between passes.', 'Declaring loop working variables up front.'),
      N(15, 'Keeps playing until j has passed every slot.', 'j only moves past a slot once that slot holds its correct value and the space is home.', 'Each pass either makes one move or advances j.', 'Checking "is the whole row sorted?" each pass would cost a full scan per move.', 'A simulation loop with a progress cursor.'),
      N(16, 'Checks whether the empty space is away from its home slot.', 'Then the item that belongs in that slot can go there directly, fixing one item per move.', 'hole is compared with home.', 'Moving some random item in would waste moves.', 'The greedy rule of cycle sorting with a blank.'),
      N(17, 'Works out which value belongs in the empty slot.', 'That value is the one to slide in now.', 'Slot hole should hold (hole + s) % n under this layout.', 'A table of targets would also work but takes memory.', 'Inverting "value → slot" into "slot → value".'),
      N(18, 'Scans for the slot holding that value.', 'The item has to be moved from wherever it is.', 'indexOf returns the first (only) slot holding want.', 'A position table updated on each move would make this O(1).', 'The scan that makes this method O(n²).'),
      N(19, 'Moves the wanted item into the empty slot.', 'That slot is now correct for good.', 'Assigns want to arr[hole].', 'Swapping with a temporary works too; here 0 is written next.', 'One move of the game.'),
      N(20, 'Marks the item\'s old slot as the new empty space.', 'Moving an item leaves its old place empty.', 'Writes 0 into arr[from].', 'Forgetting this would leave the item in two places.', 'Keeping the simulated row consistent.'),
      N(21, 'Records that the space is now at from.', 'The next move fills this slot.', 'hole takes the value of from.', 'Calling indexOf(0) again would find the same slot slowly.', 'Updating a cursor after a move.'),
      N(22, 'Counts the move.', 'One item was slid into the space.', 'moves goes up by one.', 'Counting only at the end would need a move log.', 'Counting operations.'),
      N(23, 'Space is home: checks whether slot j holds the wrong item.', 'A wrong item there belongs to a cycle the space is not part of yet.', 'Compares arr[j] with the value slot j should hold.', 'Picking the misplaced item by another rule costs the same; scanning in order is simplest.', 'Opening a new cycle once the current one is closed.'),
      N(24, 'Moves that misplaced item into the empty home slot.', 'This "spends" one extra move to bring the space into the item\'s cycle.', 'arr[hole] takes arr[j].', 'There is no cheaper way: the space has to enter the cycle somehow.', 'The extra move each cycle without the blank costs.'),
      N(25, 'Marks slot j as empty.', 'The item has left it.', 'Writes 0 into arr[j].', 'Forgetting it would duplicate the item.', 'Keeping the simulated row consistent.'),
      N(26, 'Records that the space is now at j.', 'The next passes fill slot j and close the cycle.', 'hole takes the value of j.', 'indexOf(0) would find it too, but slower.', 'Updating a cursor after a move.'),
      N(27, 'Counts this move.', 'Entering a cycle is a real move.', 'moves goes up by one.', 'Not counting it gives the classic off-by-one-per-cycle bug.', 'Counting operations.'),
      N(29, 'Moves j past a slot that is already correct.', 'Space is home and slot j is fine, so there is nothing to do here.', 'j goes up by one.', 'Moving j in other branches could skip a misplaced slot.', 'Advancing a cursor over finished work.'),
      N(32, 'Returns the number of moves for this layout.', 'Every slot is correct and the space is home.', 'moves holds the total.', 'Returning the final row would answer a different question.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'At most about 1.5·n moves happen, and each one scans the row with indexOf, so the total is O(n²). The working copy of the row takes O(n) memory.' },
  },
  optimal: {
    name: 'Count the cycles',
    idea: 'For a target layout, send every slot to the slot its item belongs in; the row breaks into cycles. A misplaced cycle of length m costs m - 1 moves if the empty space is inside it (each move fixes one item) and m + 1 if not (one move to bring the space in, one to take it out). Add the costs, do it for both layouts, keep the smaller.',
    watch: ['s', 'n', 'seen', 'i', 'k', 'len', 'hasHole', 'total', 'a', 'b'],
    listing: `function solve({ nums }) {
  const a = cycleCost(nums, 0);
  const b = cycleCost(nums, 1);
  return Math.min(a, b);
}
function cycleCost(nums, s) {
  const n = nums.length;
  const seen = new Array(n).fill(false);
  let total = 0;
  let len = 0;
  let hasHole = false;
  let k = 0;
  for (let i = 0; i < n; i++) {
    if (seen[i] || nums[i] === (i + s) % n) {
      continue;
    }
    len = 0;
    hasHole = false;
    k = i;
    while (!seen[k]) {
      seen[k] = true;
      hasHole = hasHole || nums[k] === 0;
      len++;
      k = (nums[k] - s + n) % n;
    }
    total += hasHole ? len - 1 : len + 1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Prices the layout with the empty space at the front.', 'It is one of the two accepted sorted layouts.', 's = 0 means slot i should hold value i.', 'Two copies of the counting code would drift apart.', 'Trying each allowed goal and keeping the best.'),
      N(3, 'Prices the layout with the empty space at the back.', 'The back layout can need fewer moves, so both are priced.', 's = 1 means slot i should hold value i + 1, and the last slot holds 0.', 'Only pricing the front layout is the most common wrong answer here.', 'Trying each allowed goal and keeping the best.'),
      N(4, 'Returns the smaller of the two prices.', 'The puzzle is solved by reaching either layout.', 'Math.min picks the smaller number.', 'Returning one price alone ignores half the goals.', 'Combining the results of several goals.'),
      N(6, 'Defines cycleCost, which prices one target layout without moving anything.', 'The answer only depends on the cycle structure, not on playing the moves out.', 'It takes the row and the shift s.', 'Simulating the moves gives the same number but needs searches.', 'Counting by structure instead of by simulation.'),
      N(7, 'Stores the number of slots, n.', 'The target formulas wrap around with % n.', 'Read once from the array length.', 'Reading nums.length each time works but is noisier.', 'Naming a size used in many formulas.'),
      N(8, 'Makes a seen flag for every slot, all false.', 'Each slot belongs to exactly one cycle and must be counted once.', 'new Array(n).fill(false) builds n flags.', 'A Set of indices works too; an array is cheaper.', 'Visited marks for walking a permutation.'),
      N(9, 'Starts the total number of moves at 0.', 'Each misplaced cycle adds its price.', 'A plain running sum.', 'Keeping a list of cycle lengths first would need more memory.', 'Summing costs over parts.'),
      N(10, 'Declares len, the length of the cycle being walked.', 'Declared before the loop so the panel can show it at every step.', 'Reset to 0 at the start of each cycle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(11, 'Declares hasHole: does this cycle contain the empty space?', 'The price of a cycle depends on it.', 'Reset to false at the start of each cycle.', 'Checking separately where 0 sits would need another lookup.', 'Carrying one fact along a walk.'),
      N(12, 'Declares k, the slot currently visited in the walk.', 'Declared before the loop so the panel can show it at every step.', 'It jumps from slot to slot around a cycle.', 'A let inside the loop would hide it between passes.', 'Declaring loop working variables up front.'),
      N(13, 'Visits every slot as a possible start of a new cycle.', 'Every misplaced cycle has to be found and priced.', 'i runs from 0 to n - 1.', 'Starting only from the empty space would miss cycles without it.', 'Finding all cycles of a permutation.'),
      N(14, 'Checks whether slot i is already counted or already correct.', 'Counted slots belong to a priced cycle; a correct slot is a cycle of length 1 that needs no move.', 'seen[i] or nums[i] equal to the value slot i should hold.', 'Pricing a length-1 cycle with the m + 1 rule would add 2 wrong moves.', 'Skipping fixed points and finished cycles.'),
      N(15, 'Skips to the next slot.', 'Nothing here needs moves.', 'continue jumps straight to the next i.', 'Wrapping the rest in an else would nest the code deeper.', 'An early skip in a loop.'),
      N(17, 'Resets the cycle length to 0.', 'A new cycle starts at slot i.', 'len is reused for every cycle.', 'Forgetting the reset would add the previous cycle\'s length.', 'Resetting a counter per group.'),
      N(18, 'Resets hasHole to false.', 'The new cycle has not shown the empty space yet.', 'Set back before the walk.', 'Forgetting it would price later cycles as if they held the space.', 'Resetting a flag per group.'),
      N(19, 'Starts the walk at slot i.', 'The cycle is traced from its first unseen slot.', 'k takes the value of i.', 'Starting elsewhere would trace the same cycle, just rotated.', 'Starting a cycle walk.'),
      N(20, 'Walks until it comes back to a slot already seen.', 'Returning to a seen slot means the cycle is closed.', 'The flag of slot k is checked each pass.', 'Comparing k with i would also stop the walk for a permutation.', 'Following a permutation cycle.'),
      N(21, 'Marks slot k as counted.', 'It must not be priced again from a later start.', 'seen[k] becomes true.', 'Changing nums to mark it would damage the input for the other layout.', 'Visited marks while walking.'),
      N(22, 'Notes whether this slot holds the empty space.', 'A cycle with the space is cheaper by two moves.', 'hasHole stays true once a 0 is met.', 'Looking up the position of 0 once before the loop is an equal alternative.', 'Carrying one fact along a walk.'),
      N(23, 'Counts one more slot in the cycle.', 'The price depends on the cycle length.', 'len goes up by one.', 'Counting the seen flags afterwards would need another pass.', 'Measuring a group while walking it.'),
      N(24, 'Jumps to the slot where the item in slot k belongs.', 'That slot is the next one in the cycle.', 'Value v belongs in slot (v - s + n) % n; for s = 1 the 0 wraps to the last slot.', 'Building a full target table first costs O(n) memory for nothing.', 'Following "where does this item go?" links.'),
      N(26, 'Adds this cycle\'s price to the total.', 'With the space inside, m - 1 moves fix it; without, the space must enter and leave, m + 1.', 'A ternary picks len - 1 or len + 1.', 'Always adding len would miss the extra moves of cycles without the space.', 'The cycle-cost formula of sorting with a blank.'),
      N(28, 'Returns the total moves for this layout.', 'Every cycle has been found and priced.', 'total holds the sum.', 'Returning the cycle list would need the caller to price it.', 'The end of a cycle count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each slot is visited once by the outer loop and once by a cycle walk, for each of the two layouts. The seen flags take O(n) memory.' },
  },
  teaching: {
    statement: 'A row of n slots holds the numbers 0 to n - 1, each once. The 0 is an empty space; every other number is an item. One move slides any item into the empty space (its old slot becomes empty). The row is sorted when the items read 1, 2, … in increasing order and the empty space is at the very front or the very back. Return the fewest moves needed.',
    inputFormat: 'nums: n different whole numbers from 0 to n - 1 (2 to 7 of them here); the 0 is the empty space.',
    outputFormat: 'One whole number: the minimum number of moves to reach either sorted layout.',
    intuition: 'Fix a target layout and draw an arrow from each slot to the slot its item belongs in. The arrows form cycles. Inside a cycle that holds the empty space, each move puts one item home, so m slots cost m - 1 moves. A cycle without the space needs one move to bring the space in and ends with one more to take it out: m + 1.',
    bruteForce: 'Play it out: while the space is not home, scan for the item that belongs where the space is and move it; when the space is home, move any misplaced item into it. Each scan is O(n), so O(n²) overall, for each of the two layouts.',
    optimal: 'Count cycles instead of moving: walk each unvisited misplaced slot\'s cycle, note its length and whether it contains the 0, add m - 1 or m + 1. O(n) per layout; answer = the smaller of the two.',
    edgeCases: ['n = 2: both [0, 1] and [1, 0] are already sorted, so the answer is always 0.', 'Already sorted with the space at the back → 0, even though the front layout would cost moves.', 'Values are all different, so following "where does this item go" always forms clean cycles.', 'With 10⁵ slots the O(n²) simulation is too slow; the cycle count stays linear.'],
    mistakes: ['Pricing only the layout with the space at the front.', 'Charging a cycle without the space m moves instead of m + 1.', 'Counting fixed slots (already correct) as cycles of length 1 and charging them 2.'],
    hints: ['When the space is in some slot that is not its home, which item is it always safe to move in?', 'Draw arrows from each slot to where its item belongs. What shapes do you get, and what does one cycle cost?'],
    interview: 'Clarify that sorted means the space at either end, then explain the cycle decomposition and both cycle prices. Mention the simulation as a correctness check. Run the count twice, once per layout, and take the minimum: linear time.',
  },
  examples: [
    { name: 'Back layout is cheaper', raw: { nums: '2, 0, 1, 4, 3' }, why: 'Front layout: a 3-cycle with the space (2 moves) plus a 2-cycle without it (3 moves) = 5. Back layout: one 4-cycle with the space = 3 moves. Answer 3.' },
    { name: 'Front layout is cheaper', raw: { nums: '1, 0, 2, 3' }, why: 'Front layout: swap the space and the 1 in one move. Back layout needs a 3-cycle with the space: 2 moves. Answer 1.' },
    { name: 'A cycle without the space', raw: { nums: '0, 2, 1, 3' }, why: 'Front layout: the space is home but 1 and 2 are swapped, a 2-cycle without the space: 3 moves. The back layout costs only 2.' },
    { name: 'Already sorted, space at the back', raw: { nums: '1, 2, 3, 4, 0' }, why: 'The back layout is already reached, so the answer is 0 even though the front layout would need moves.' },
    { name: 'Two slots', raw: { nums: '1, 0' }, why: 'The smallest row: with two slots both arrangements are sorted.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = a[i] ?? 0;
      a[i] = a[j] ?? 0;
      a[j] = t;
    }
    return { nums: a.join(', ') };
  },
});
