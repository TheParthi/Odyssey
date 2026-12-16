import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly heights: number[];
  readonly drinks: number;
  readonly ropes: number;
}

const header = solveNote(
  'returns the furthest peak index the climber can stand on, paying each upward step with drinks or with one rope',
  'heights, drinks and ropes',
  'A plain function; the heights are only read, never changed.',
  'Resource planning: two kinds of budget, one paid by size and one paid per use.',
);

function reachFrom(h: number[], i: number, d: number, r: number): number {
  if (i === h.length - 1) return i;
  const up = (h[i + 1] ?? 0) - (h[i] ?? 0);
  if (up <= 0) return reachFrom(h, i + 1, d, r);
  let best = i;
  if (d >= up) best = Math.max(best, reachFrom(h, i + 1, d - up, r));
  if (r > 0) best = Math.max(best, reachFrom(h, i + 1, d, r - 1));
  return best;
}

export const furthestReachableMountain = problem<In, number>({
  id: 'furthest-reachable-mountain',
  title: 'Furthest Reachable Mountain',
  source: restCredit(884, 'Furthest Reachable Mountain', [
    tufPage('furthest-reachable-mountain', 'Furthest Reachable Mountain'),
    leetcode('furthest-building-you-can-reach', 1642, 'Furthest Building You Can Reach', 'related', 'buildings, bricks and ladders instead of peaks, drinks and ropes; the same rules'),
  ]),
  family: 'heap',
  catalogueIds: ['t0884'],
  fields: [
    { name: 'heights', label: 'Peak heights', hint: 'Whole numbers from 1 to 60, separated by commas. 1 to 10 of them.' },
    { name: 'drinks', label: 'Energy drinks', hint: 'A whole number from 0 to 1000000000. A climb of size c costs c drinks.' },
    { name: 'ropes', label: 'Climbing ropes', hint: 'A whole number from 0 to the number of peaks. One rope covers one climb of any size.' },
  ],
  limits: '1–10 peaks, each 1–60; drinks 0 to 10^9; ropes 0 to the number of peaks. (The original allows 10^5 peaks up to 10^6 high; ten keeps every step visible.)',
  parse(raw): Parsed<In> {
    const h = intList(raw['heights'], 'heights', { min: 1, max: 10, lo: 1, hi: 60 });
    if (!h.ok) return h;
    const d = intValue(raw['drinks'], 'drinks', 0, 1_000_000_000);
    if (!d.ok) return d;
    const r = intValue(raw['ropes'], 'ropes', 0, h.input.length);
    if (!r.ok) return r;
    return { ok: true, input: { heights: h.input, drinks: d.input, ropes: r.input } };
  },
  oracle({ heights, drinks, ropes }) {
    return reachFrom(heights, 0, drinks, ropes);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const at = typeof v['i'] === 'number' ? v['i'] : typeof v['j'] === 'number' ? v['j'] : null;
    if (at !== null && at < input.heights.length) marks[typeof v['i'] === 'number' ? 'i' : 'j'] = at;
    const best = typeof v['best'] === 'number' ? v['best'] : null;
    return arrayViz(input.heights, { marks, highlight: Object.values(marks), range: at === null ? null : [0, Math.min(at, input.heights.length - 1)], best: best === null ? null : [0, best] });
  },
  brute: {
    name: 'Check every target peak',
    idea: 'For each peak j, list the climbs on the way there, give the ropes to the biggest ones and add up the rest. If those drinks fit the budget, j is reachable; the first j that does not fit ends the walk.',
    watch: ['j', 'climbs', 'cost', 'best', 't'],
    listing: `function solve({ heights, drinks, ropes }) {
  let best = 0;
  let j = 0;
  let t = 0;
  let climbs = [];
  let cost = 0;
  for (j = 1; j < heights.length; j++) {
    climbs = [];
    for (t = 1; t <= j; t++) {
      if (heights[t] > heights[t - 1]) climbs.push(heights[t] - heights[t - 1]);
    }
    climbs.sort((a, b) => b - a);
    cost = 0;
    for (t = ropes; t < climbs.length; t++) {
      cost += climbs[t];
    }
    if (cost > drinks) break;
    best = j;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the answer at peak 0, where the climber already stands.', 'Peak 0 needs no climb at all, so it is always reachable.', 'A plain assignment of index 0.', 'Starting at -1 would need a special case for a single peak.', 'A running answer that only grows.'),
      N(3, 'Declares j, the target peak being tested.', 'Declaring it once outside the loop keeps it visible in every step.', 'It is set by the for loop just below.', 'A let inside the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares t, the index used by the two inner loops.', 'Both inner loops reuse one counter, declared once.', 'Each inner loop gives it a fresh start value.', 'Two separate counters would work and cost one more name.', 'Reusing a scratch counter.'),
      N(5, 'Declares climbs, the list of upward steps on the way to j.', 'The rope choice depends on the sizes of all the climbs so far.', 'An empty array, refilled for every target.', 'Keeping it between targets would avoid rebuilding it; the brute force rebuilds it on purpose.', 'Collecting the costs before choosing what to pay with.'),
      N(6, 'Declares cost, the drinks the walk to j would need.', 'The test for each target compares this with the budget.', 'Starts at 0 and is reset per target.', 'Returning early from inside the sum is harder to read.', 'Summing what remains after the free items.'),
      N(7, 'Tries each target peak j from 1 to the last.', 'If j is reachable, every peak before j is too, so the first failure ends the search.', 'j goes up by one per pass.', 'Testing targets in any order would need to keep the largest reachable one.', 'Searching a monotone yes/no question by scanning.'),
      N(8, 'Empties the climb list for this target.', 'Each target is checked from scratch, so the list starts empty.', 'A new empty array replaces the old one.', 'climbs.length = 0 would reuse the same array.', 'Starting a fresh collection per candidate.'),
      N(9, 'Walks every step t from peak t - 1 to peak t, up to j.', 'Every step on the way to j may be a climb that needs paying for.', 't runs from 1 to j inclusive.', 'Starting at 0 would read heights[-1].', 'Scanning neighbouring pairs.'),
      N(10, 'Records the step as a climb when the next peak is higher.', 'Only going up costs anything; level and downhill steps are free.', 'The climb size is the height difference, pushed onto the list.', 'Pushing zeros for free steps would waste rope choices on nothing.', 'Filtering the costly steps.'),
      N(12, 'Sorts the climbs from biggest to smallest.', 'A rope saves the whole size of a climb, so ropes should go to the biggest ones.', 'sort with b - a orders numbers from large to small.', 'The default sort would order the numbers as text.', 'Greedy: spend the flexible resource on the biggest costs.'),
      N(13, 'Resets the drink cost for this target.', 'The sum below starts over for every target peak.', 'A plain assignment of 0.', 'Carrying it from the last target would double-count.', 'Resetting an accumulator.'),
      N(14, 'Visits every climb that does not get a rope.', 'The first ropes climbs (the biggest) are covered; the rest need drinks.', 't starts at ropes, skipping the roped climbs.', 'Summing everything and subtracting the top ones is the same work.', 'Skipping the k largest items of a sorted list.'),
      N(15, 'Adds this climb to the drink cost.', 'Without a rope, a climb of size c takes c drinks.', 'A running addition.', 'reduce on a slice would do it in one line.', 'Summing a range.'),
      N(17, 'Stops when the walk to j needs more drinks than there are.', 'j cannot be reached, so no later peak can be either.', 'break leaves the target loop; best still holds the last reachable peak.', 'Continuing would test peaks that are certainly out of reach.', 'Stopping a monotone search at the first failure.'),
      N(18, 'Records j as reachable.', 'Its cost fits the budget, so it is the furthest peak so far.', 'A plain assignment.', 'Math.max is not needed because j only grows.', 'Updating the answer in a scan.'),
      N(20, 'Returns the furthest reachable peak index.', 'Either every peak fitted or the loop stopped at the first one that did not.', 'best is an index, not a count of steps.', 'Returning j would be one too far after a break.', 'The end of a scan for the last success.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'Each of the n targets rebuilds and sorts a list of up to n climbs; the list takes O(n) memory.' },
  },
  optimal: {
    name: 'Min-heap of the roped climbs',
    idea: 'Walk forward and give every climb a rope for now, keeping the roped climbs in a min-heap. When there are more climbs than ropes, take back the rope from the smallest roped climb and pay it in drinks. Stop the moment the drinks spent pass the budget.',
    watch: ['i', 'climb', 'heap', 'spent', 'h', 'k'],
    listing: `function solve({ heights, drinks, ropes }) {
  const heap = [];
  let spent = 0;
  let i = 0;
  let climb = 0;
  for (i = 0; i + 1 < heights.length; i++) {
    climb = heights[i + 1] - heights[i];
    if (climb <= 0) continue;
    heapPush(heap, climb);
    if (heap.length > ropes) {
      spent += heapPop(heap);
    }
    if (spent > drinks) {
      return i;
    }
  }
  return heights.length - 1;
}
function heapPush(h, x) {
  h.push(x);
  let k = h.length - 1;
  while (k > 0 && h[(k - 1) >> 1] > h[k]) {
    const p = (k - 1) >> 1;
    [h[p], h[k]] = [h[k], h[p]];
    k = p;
  }
}
function heapPop(h) {
  const top = h[0];
  const last = h.pop();
  if (h.length > 0) {
    h[0] = last;
    let k = 0;
    while (2 * k + 1 < h.length) {
      let c = 2 * k + 1;
      if (c + 1 < h.length && h[c + 1] < h[c]) c++;
      if (h[k] <= h[c]) break;
      [h[k], h[c]] = [h[c], h[k]];
      k = c;
    }
  }
  return top;
}`,
    notes: [
      header,
      N(2, 'Creates the min-heap of climbs that currently hold a rope.', 'Its smallest climb is the one whose rope is cheapest to take back.', 'An array laid out as a binary heap: the parent of slot k is slot (k - 1) >> 1.', 'A sorted array would also work but costs O(ropes) per insert.', 'Keeping the k largest items seen so far.'),
      N(3, 'Starts the drinks spent at 0.', 'Nothing has been paid for before the first step.', 'A plain assignment.', 'Counting the drinks left downward would work just as well.', 'A running total compared against a budget.'),
      N(4, 'Declares i, the peak the climber stands on.', 'Declaring it outside the loop keeps it in every step of the trace.', 'The for loop below sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares climb, the height gain of the next step.', 'Each step is judged by this one number.', 'Set fresh on every pass.', 'Recomputing the difference in every use repeats the subtraction.', 'Naming a value that is used several times.'),
      N(6, 'Steps from peak i towards peak i + 1, while a next peak exists.', 'Every step forward may cost something, so each is checked in order.', 'i + 1 < heights.length stops at the last peak.', 'Looping to heights.length would read past the end.', 'Walking neighbouring pairs left to right.'),
      N(7, 'Measures how much higher the next peak is.', 'Only a positive gain costs drinks or a rope.', 'Next height minus current height.', 'Math.max(0, ...) would also turn free steps into 0.', 'Turning a pair into a cost.'),
      N(8, 'Skips level and downhill steps.', 'They are free, so they need neither drinks nor a rope.', 'continue moves straight to the next step.', 'Pushing a 0 onto the heap would waste a rope on it.', 'Ignoring items that cost nothing.'),
      N(9, 'Gives this climb a rope for now by adding it to the heap.', 'Until the ropes run out, every climb can be roped; the choice is revisited later.', 'heapPush adds it and sifts it up to its place.', 'Deciding now between drinks and rope could be wrong once a bigger climb shows up.', 'Greedy with regret: choose now, swap the worst choice later.'),
      N(10, 'Checks whether more climbs are roped than there are ropes.', 'Then one roped climb must be paid with drinks instead.', 'The heap size counts the roped climbs.', 'Comparing with >= would take a rope back too early.', 'Keeping a heap at a fixed size.'),
      N(11, 'Pays the smallest roped climb with drinks.', 'Taking the rope back from the smallest climb costs the fewest drinks.', 'heapPop removes the minimum and returns it; it is added to spent.', 'Paying the newest climb instead could waste a rope on a small step.', 'Top-k with a min-heap: evict the smallest.'),
      N(13, 'Checks whether the drinks spent passed the budget.', 'Then the step from i to i + 1 cannot be paid for.', 'spent is the least any plan needs to get past this step.', 'Checking before paying would need the same comparison with the popped value.', 'Detecting the first unaffordable step.'),
      N(14, 'Returns i: the climber is stuck on this peak.', 'The step to the next peak costs more than any plan can afford.', 'The answer is an index, so i itself is returned.', 'Returning i + 1 would claim a peak that cannot be reached.', 'Early exit when a budget runs out.'),
      N(17, 'Returns the last peak: every step was affordable.', 'The loop finished without running out of drinks.', 'heights.length - 1 is the last index.', 'Returning i would be the same value here, but this states the meaning.', 'The success path of a walk.'),
      N(19, 'Enters heapPush with the heap h and the new climb x.', 'Adding to a heap needs care to keep the smallest value at the front.', 'h is the same array as heap; it is changed in place.', 'A library priority queue would hide these steps.', 'Inserting into a binary heap.'),
      N(20, 'Puts x at the end of the heap.', 'The last slot is the only one that keeps the tree shape complete.', 'push appends the value.', 'Inserting at the front would break the parent/child layout.', 'The first half of a heap insert.'),
      N(21, 'Starts k at the slot x landed in.', 'x now moves up until its parent is not bigger.', 'The last index of the array.', 'Recursion would also sift up, with more calls.', 'Tracking a value while it moves.'),
      N(22, 'Keeps sifting while x has a parent bigger than it.', 'A min-heap needs every parent to be no bigger than its children.', 'The parent of slot k is (k - 1) >> 1, a halving rounded down.', 'Math.floor((k - 1) / 2) is the same.', 'Restoring the heap order upward.'),
      N(23, 'Finds the parent slot p.', 'It is the slot that x swaps with.', 'A right shift by one halves and rounds down.', 'Writing the formula twice in the swap would be harder to read.', 'Moving between parent and child slots.'),
      N(24, 'Swaps x with its bigger parent.', 'After the swap the parent slot holds the smaller of the two.', 'A destructuring assignment swaps two array cells.', 'A temporary variable does the same in three lines.', 'The swap step of sifting.'),
      N(25, 'Moves k up to the parent slot.', 'x now sits there and may need to rise further.', 'k takes the value p.', 'Recomputing p next pass gives the same result.', 'Following a value as it rises.'),
      N(28, 'Enters heapPop with the heap h.', 'Taking out the smallest climb needs the heap mended afterwards.', 'h is the heap array, changed in place.', 'Sorting the array every time would be slower.', 'Removing the minimum of a binary heap.'),
      N(29, 'Remembers the smallest climb, at the front.', 'That is the value handed back to the caller.', 'h[0] is the minimum of a min-heap.', 'Reading it after the mending would get the wrong value.', 'Saving the answer before restructuring.'),
      N(30, 'Takes the last value off the end.', 'Removing the last slot keeps the tree shape complete.', 'pop removes and returns it.', 'Shifting the array left would cost O(n).', 'The standard first move of a heap delete.'),
      N(31, 'Checks whether any values are left.', 'If the heap held one value, there is nothing to mend.', 'A size check after the pop.', 'Skipping it would write the last value back into an empty heap.', 'Guarding the empty case.'),
      N(32, 'Moves the last value to the front.', 'The front slot is empty; the last value fills it and then sinks.', 'A plain assignment to h[0].', 'Moving a child up instead leaves a hole elsewhere.', 'The second move of a heap delete.'),
      N(33, 'Starts k at the front slot.', 'The moved value sinks from here.', 'k = 0, the root of the heap tree.', 'A recursive sift-down works too.', 'Tracking a value while it sinks.'),
      N(34, 'Keeps sinking while slot k has a left child.', 'Without children the value is at the bottom and must be in place.', 'The left child of k is 2k + 1.', 'Checking both children each time is done inside the loop.', 'Restoring the heap order downward.'),
      N(35, 'Picks the left child c first.', 'The value must swap with the smaller child, so both are compared.', 'The left child of slot k sits at 2k + 1.', 'Starting from the right child needs the same comparison.', 'Choosing a child to sift towards.'),
      N(36, 'Switches to the right child when it exists and is smaller.', 'Swapping with the smaller child keeps both subtrees in order.', 'c++ moves from the left child to the right one.', 'Swapping with the bigger child would put a big value above a small one.', 'The child choice in sift-down.'),
      N(37, 'Stops when the value is no bigger than its smaller child.', 'Then the heap order holds everywhere again.', 'break leaves the sinking loop.', 'Using < would make equal values swap for nothing.', 'Ending sift-down early.'),
      N(38, 'Swaps the value with its smaller child.', 'The smaller child moves up, which keeps that slot no bigger than its children.', 'A destructuring swap of two cells.', 'A temporary variable does the same in three lines.', 'The swap step of sifting.'),
      N(39, 'Moves k down to the child slot.', 'The value now sits there and may sink further.', 'k takes the value c.', 'Recomputing from the array would need a search.', 'Following a value as it sinks.'),
      N(42, 'Hands back the smallest climb.', 'The caller pays this climb with drinks.', 'top was saved before the heap changed.', 'Returning h[0] now would give the next smallest.', 'Returning the removed minimum.'),
    ],
    complexity: { time: 'O(n log k)', space: 'O(k)', reason: 'Each of the n steps does one push and at most one pop on a heap of at most k + 1 = ropes + 1 climbs, each O(log k).' },
  },
  teaching: {
    statement: 'Peaks stand in a row with the given heights, and a climber starts on peak 0, moving one peak to the right at a time. Going down or staying level is free. Going up by c metres costs either c energy drinks or one climbing rope (a rope covers any climb, but only one). With the given numbers of drinks and ropes, what is the index of the furthest peak the climber can reach?',
    inputFormat: 'heights: the peak heights in order. drinks: the drinks available (0 or more). ropes: the ropes available (0 to the number of peaks).',
    outputFormat: 'One number: the 0-based index of the furthest reachable peak (0 when even the first climb cannot be paid).',
    intuition: 'A rope is worth the most on the tallest climbs. Rope everything as you go, remembering the roped climbs; when you have used more ropes than you own, swap the smallest roped climb to drinks. The drinks spent are then the least possible for the walk so far.',
    bruteForce: 'For every target peak, collect the climbs, sort them, rope the biggest and add up the rest; the first target that costs too much ends the search. O(n² log n).',
    optimal: 'One walk with a min-heap holding the roped climbs (at most ropes + 1 of them). Each climb is pushed once and at most one smallest climb is popped and paid. O(n log k) time, O(k) memory.',
    edgeCases: ['drinks = 0: only free steps and roped climbs are possible.', 'drinks near 10^9 (past the 32-bit range when added up in some languages): use a 64-bit total, or stop as soon as the total passes the budget.', 'One peak only: the answer is 0.', 'All steps downhill or level: the last peak is reachable with nothing.'],
    mistakes: ['Using a rope on the first climb that seems big: a bigger one may come later.', 'Returning the number of steps or i + 1 instead of the index of the peak reached.', 'Charging for level or downhill steps.'],
    hints: ['If you knew all the climbs up to some peak, which ones would you give the ropes to?', 'Can you rope every climb now and change your mind later, cheaply?'],
    interview: 'Say the brute force (per target: rope the largest climbs) first, then the regret trick with a min-heap of size ropes. Mention the order: push, pop if over, then check the budget. Binary searching the answer with the per-target check is a good middle step if asked.',
  },
  examples: [
    { name: 'Stuck before the last climb', raw: { heights: '3, 9, 5, 14, 14, 20, 11, 26', drinks: '8', ropes: '2' }, why: 'The climbs are 6, 9, 6 and 15; two ropes cannot save the walk to the last peak, so the answer is 6.' },
    { name: 'No ropes', raw: { heights: '10, 4, 7, 7, 15, 2', drinks: '3', ropes: '0' }, why: 'Every climb is paid with drinks: the 3 fits, the 8 does not, so the climber stops on peak 3.' },
    { name: 'A huge budget', raw: { heights: '5, 12, 8, 30, 31, 1, 40', drinks: '1000000000', ropes: '1' }, why: 'Drinks near the top of the range: the whole row is reachable.' },
    { name: 'Rope moves from a small climb to a big one', raw: { heights: '2, 12, 11, 20, 22, 30, 31, 40, 41', drinks: '14', ropes: '3' }, why: 'Many climbs: the heap keeps the three biggest roped and pays the small ones; the answer is the last peak, 8.' },
    { name: 'No drinks, all downhill', raw: { heights: '9, 7, 7, 3', drinks: '0', ropes: '0' }, why: 'Zero drinks still reach the end when nothing goes up.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const top = rand() < 0.5 ? 15 : 60;
    const heights = Array.from({ length: n }, () => randInt(rand, 1, top));
    const drinks = rand() < 0.1 ? randInt(rand, 0, 1_000_000_000) : randInt(rand, 0, 40);
    return { heights: heights.join(', '), drinks: S(drinks), ropes: S(randInt(rand, 0, Math.min(n, 3))) };
  },
});
