import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, nums, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly stones: number[];
}

const MAX = 8;

const header = solveNote(
  'smashes the two heaviest stones together until at most one is left, and returns that stone\'s weight (0 if none is left)',
  'stones, the list of weights',
  'A plain function; the brute version keeps a list, the heap version keeps a max-heap inside the same function.',
  'Repeatedly taking the two largest items: merging, matching, or any "fight the two strongest" simulation.',
);

function stonePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const pending: string[] = [];
  if (typeof v['y'] === 'number' && v['y'] > 0) pending.push(`y = ${S(v['y'])}`);
  if (typeof v['x'] === 'number' && v['x'] > 0) pending.push(`x = ${S(v['x'])}`);
  if (Array.isArray(v['heap'])) {
    const heap = nums(v['heap']);
    const hl: number[] = [];
    for (const k of ['c', 'p', 'm']) {
      const at = v[k];
      if (typeof at === 'number' && at >= 0 && at < heap.length) hl.push(at);
    }
    return { kind: 'heap', values: heap, highlight: hl, pending, output: [] };
  }
  if (Array.isArray(v['left'])) {
    const left = nums(v['left']);
    const top = left.length >= 2 ? [left.length - 2, left.length - 1] : [];
    return arrayViz(left, { highlight: top });
  }
  return arrayViz(input.stones);
}

export const lastStoneWeight = problem<In, number>({
  id: 'last-stone-weight',
  title: 'Last Stone Weight',
  source: xCredit('x057', 'Last Stone Weight', [
    page('TakeUForward article: "Last Stone Weight"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/last-stone-weight'),
    doocs(1046, 'Last Stone Weight'),
    leetcode('last-stone-weight', 1046, 'Last Stone Weight'),
  ]),
  family: 'heap',
  catalogueIds: ['x057'],
  fields: [{ name: 'stones', label: 'Stone weights', hint: `Whole numbers from 1 to 1000, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} stones, each weighing 1–1000. (The original allows up to 30 stones; ${S(MAX)} keep every round readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['stones'], 'stones', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { stones: a.input } };
  },
  oracle({ stones }) {
    const pool = [...stones];
    while (pool.length > 1) {
      const i = pool.indexOf(Math.max(...pool));
      const heavy = pool.splice(i, 1)[0] ?? 0;
      const j = pool.indexOf(Math.max(...pool));
      const light = pool.splice(j, 1)[0] ?? 0;
      if (heavy !== light) pool.push(heavy - light);
    }
    return pool[0] ?? 0;
  },
  format: (o) => S(o),
  pic: stonePic,
  brute: {
    name: 'Sort before every smash',
    idea: 'Keep the stones in a list. Each round, sort the list so the two heaviest stones sit at the end, take them off, and put back their difference if it is not zero. Simple, but the whole list is sorted again every round.',
    watch: ['left', 'y', 'x'],
    listing: `function solve({ stones }) {
  const left = stones.slice();
  let y = 0;
  let x = 0;
  while (left.length > 1) {
    left.sort((a, b) => a - b);
    y = left.pop();
    x = left.pop();
    if (y > x) {
      left.push(y - x);
    }
  }
  return left.length === 1 ? left[0] : 0;
}`,
    notes: [
      header,
      N(2, 'Copies the stones into a working list called left.', 'The rounds remove and add stones; the caller\'s list must stay untouched.', 'slice() with no arguments makes a shallow copy of the whole array.', 'Working on stones directly would change the input the tests compare against.', 'Any simulation that destroys its working data.'),
      N(3, 'Prepares y, the heavier stone of the current round.', 'Declaring it once outside the loop keeps it visible in every step.', 'A let starting at 0; each round overwrites it.', 'A const inside the loop works too but hides the value between rounds.', 'Holding the two picks of a pairwise simulation.'),
      N(4, 'Prepares x, the lighter stone of the current round.', 'The difference y - x is what survives the smash.', 'A let starting at 0; each round overwrites it.', 'Naming them heavy and light would read just as well.', 'Holding the two picks of a pairwise simulation.'),
      N(5, 'Keeps smashing while at least two stones remain.', 'A smash needs two stones; with one or none the game is over.', 'Checks the list length before every round.', 'Counting rounds instead would need to know in advance how many there are.', 'Repeat-until-one-left simulations.'),
      N(6, 'Sorts the list from lightest to heaviest.', 'After sorting, the two heaviest stones are the last two entries.', 'sort with a - b compares numbers by value; the default would compare them as text.', 'Two linear scans for the largest values would avoid the full sort.', 'Re-establishing order after the list changed.'),
      N(7, 'Takes the heaviest stone off the end as y.', 'The heaviest stone always takes part in the smash.', 'pop removes and returns the last entry.', 'Reading left[left.length - 1] would leave the stone in the list.', 'Removing the maximum of a sorted list.'),
      N(8, 'Takes the next heaviest stone as x.', 'It is the second stone of the smash, and x <= y.', 'Another pop, now on the shorter list.', 'Sorting in descending order and using shift would cost more per removal.', 'Removing the second largest of a sorted list.'),
      N(9, 'Checks whether the two stones had different weights.', 'Equal stones destroy each other and nothing goes back.', 'Compares y with x; y is never smaller.', 'Pushing 0 for equal stones would leave a weightless stone in the game.', 'Branching on whether a merge leaves a remainder.'),
      N(10, 'Puts the leftover stone of weight y - x back.', 'The heavier stone survives with its weight reduced by x.', 'push appends it; the next round\'s sort moves it into place.', 'Inserting it at its sorted position would save the next sort.', 'Returning a reduced item to the pool.'),
      N(13, 'Returns the last stone\'s weight, or 0 if no stone is left.', 'The game ends with one stone or none.', 'A ternary chooses between left[0] and 0.', 'Returning left[0] alone would give undefined for an empty list.', 'Reading the result of a simulation.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'Every round removes at least one stone, so there are at most n - 1 rounds, and each round sorts up to n stones in O(n log n).' },
  },
  optimal: {
    name: 'Max-heap of stones',
    idea: 'Put every stone in a max-heap, a tree stored in an array where each parent is at least as heavy as its children, so the heaviest stone is always at index 0. Each round pops the two heaviest in O(log n) each and pushes the difference back if it is not zero.',
    watch: ['heap', 'v', 'c', 'p', 'top', 'last', 'l', 'm', 's', 'y', 'x'],
    listing: `function solve({ stones }) {
  const heap = [];
  let y = 0;
  let x = 0;
  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && heap[p] < heap[c]) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let c = 0;
      let l = 1;
      let m = 1;
      while (l < heap.length) {
        m = l + 1 < heap.length && heap[l + 1] > heap[l] ? l + 1 : l;
        if (heap[m] <= heap[c]) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }
  for (const s of stones) {
    push(s);
  }
  while (heap.length > 1) {
    y = pop();
    x = pop();
    if (y > x) {
      push(y - x);
    }
  }
  return heap.length === 1 ? heap[0] : 0;
}`,
    notes: [
      header,
      N(2, 'Creates the empty max-heap array.', 'The heap gives the heaviest stone in O(1) and removes it in O(log n).', 'Index 0 is the root; the children of index i sit at 2i + 1 and 2i + 2.', 'A library priority queue would hide the sifting; JavaScript has none built in.', 'Any time the largest item must be taken again and again.'),
      N(3, 'Prepares y, the heavier stone of the current round.', 'Declaring it before the loop keeps its value visible in every step.', 'A let starting at 0; each round overwrites it.', 'A const inside the loop would hide it between rounds.', 'Holding the two picks of a pairwise simulation.'),
      N(4, 'Prepares x, the lighter stone of the current round.', 'The difference y - x is the only thing that can survive the smash.', 'A let starting at 0; each round overwrites it.', 'Naming them heavy and light would read just as well.', 'Holding the two picks of a pairwise simulation.'),
      N(5, 'Defines push, which adds a weight v to the heap.', 'Stones enter at the start and leftovers enter after smashes.', 'A nested function that reads and changes the heap array from solve.', 'A class with push and pop methods is the same thing with more ceremony.', 'Inserting into a binary heap.'),
      N(6, 'Appends v at the end of the array, the next free leaf.', 'The tree stays complete; only the order along one path may now be wrong.', 'Array push puts it at index heap.length - 1.', 'Inserting at the front would break the shape of the whole tree.', 'The first half of a heap insert.'),
      N(7, 'Points c at the new leaf.', 'c is the position of the stone that may need to rise.', 'The last index of the array.', 'Tracking the value instead of its index would lose where to swap.', 'Starting a sift-up.'),
      N(8, 'Points p at the parent of c.', 'A max-heap needs every parent at least as heavy as its child.', '(c - 1) >> 1 halves c - 1, rounding down: the parent index.', 'Math.floor((c - 1) / 2) gives the same index for c > 0.', 'Moving from a child to its parent in an array heap.'),
      N(9, 'Keeps rising while c is not the root and its parent is lighter.', 'A lighter parent breaks the heap rule, so the two must swap.', 'c > 0 is checked first, so heap[p] is never read for the root.', 'Comparing with <= would swap equal stones for no reason.', 'The loop of a sift-up.'),
      N(10, 'Swaps the stone with its lighter parent.', 'The heavier stone moves up one level, fixing this parent-child pair.', 'Destructuring assignment swaps two array cells in one line.', 'A temporary variable swap does the same in three lines.', 'Repairing heap order along a path.'),
      N(11, 'Moves c up to where the stone now sits.', 'The stone may still be heavier than its new parent.', 'c takes the old parent index.', 'Restarting from the leaf would repeat finished comparisons.', 'Climbing one level in a sift-up.'),
      N(12, 'Recomputes the parent of the new c.', 'The next comparison is with the next ancestor.', 'The same halving as before, on the new c.', 'Computing it in the loop condition would repeat the formula there.', 'Climbing one level in a sift-up.'),
      N(15, 'Defines pop, which removes and returns the heaviest stone.', 'Each round needs the two heaviest stones taken out.', 'A nested function working on the same heap array.', 'Sorting would also find them but costs O(n log n) per round.', 'Removing the maximum from a binary heap.'),
      N(16, 'Remembers the root, the heaviest stone, as top.', 'The root is overwritten below, so its value must be saved first.', 'heap[0] is the maximum in a max-heap.', 'Returning heap[0] at the end would return the wrong stone.', 'The first step of a heap pop.'),
      N(17, 'Removes the last leaf and keeps it as last.', 'The array must shrink by one, and the last leaf is the only cell that can go without leaving a hole.', 'Array pop removes and returns the final cell.', 'Using splice(0, 1) would shift every cell and break the tree layout.', 'Shrinking a heap from the end.'),
      N(18, 'Checks whether any stones are left in the heap.', 'If the heap is now empty, the removed leaf was the root itself and nothing needs fixing.', 'Tests the length after the removal.', 'Skipping this check would put the stone back into an empty heap.', 'Guarding the sift-down of a heap pop.'),
      N(19, 'Moves the last leaf up into the root slot.', 'The root is free; filling it with the last leaf keeps the tree complete.', 'A plain assignment to index 0.', 'Promoting the bigger child repeatedly also works but leaves a hole to fill.', 'The classic heap delete-max step.'),
      N(20, 'Starts c at the root.', 'The new root may be too light and must sink.', 'c is the index of the sinking stone.', 'Starting elsewhere would skip the cell that broke the rule.', 'Starting a sift-down.'),
      N(21, 'Points l at the left child of c.', 'The loop runs only while c still has a child.', 'For c = 0 the left child is index 1.', 'Computing 2 * c + 1 in the loop condition would repeat the formula.', 'Moving from a parent to its children in an array heap.'),
      N(22, 'Prepares m, the heavier child of c.', 'The stone must swap with its heavier child to keep the rule for both children.', 'A let that each pass of the loop overwrites.', 'Declaring it inside the loop works but hides it between passes.', 'Choosing the child to swap with.'),
      N(23, 'Keeps sinking while c has at least a left child.', 'A leaf has no children and cannot break the rule.', 'l < heap.length means the left child exists.', 'A while (true) with an inner break says the same thing less plainly.', 'The loop of a sift-down.'),
      N(24, 'Picks the heavier of the two children as m.', 'Swapping with the lighter child would put it above a heavier sibling.', 'Uses the right child only if it exists and is heavier; otherwise the left child.', 'Two ifs would do the same in more lines.', 'Choosing the child to swap with.'),
      N(25, 'Stops if the heavier child is not heavier than the stone.', 'Then the stone is in a valid place and the heap is repaired.', 'A one-line if with break leaves the loop.', 'Using < would swap equal stones for nothing.', 'The stopping rule of a sift-down.'),
      N(26, 'Swaps the stone with its heavier child.', 'The heavier child moves up, fixing this parent-child pair.', 'Destructuring assignment swaps the two cells.', 'A temporary variable swap is equivalent.', 'Repairing heap order along a path.'),
      N(27, 'Moves c down to where the stone now sits.', 'The stone may still be lighter than its new children.', 'c takes the child index m.', 'Restarting from the root would repeat finished work.', 'Descending one level in a sift-down.'),
      N(28, 'Points l at the left child of the new c.', 'The loop condition needs the next child index.', '2 * c + 1 is the left child in an array heap.', 'Computing it in the condition would need c twice there.', 'Descending one level in a sift-down.'),
      N(31, 'Returns the saved heaviest stone.', 'The caller asked for the maximum, which was the old root.', 'top was read before the root was overwritten.', 'Returning heap[0] here would return the new root instead.', 'The end of a heap pop.'),
      N(33, 'Visits every starting stone.', 'Each stone has to be in the heap before the game starts.', 'for…of over the input list.', 'Building the heap bottom-up in O(n) is faster but longer to show.', 'Loading items into a priority queue.'),
      N(34, 'Pushes stone s into the heap.', 'push keeps the heaviest stone at the root as stones arrive.', 'Each push costs at most log n swaps.', 'Pushing everything and sorting once would be the brute approach again.', 'Building a heap by repeated insertion.'),
      N(36, 'Keeps smashing while at least two stones remain.', 'A smash needs two stones; one or zero ends the game.', 'Checks the heap size before each round.', 'Counting rounds would need the number in advance.', 'Repeat-until-one-left simulations.'),
      N(37, 'Pops the heaviest stone into y.', 'The heaviest stone always takes part in the smash.', 'pop removes the root and repairs the heap.', 'Peeking without removing would leave it in the heap.', 'Taking the maximum from a priority queue.'),
      N(38, 'Pops the next heaviest stone into x.', 'It is the second stone of the smash, and x <= y.', 'A second pop on the repaired heap.', 'Reading the larger child of the root is possible but needs special cases.', 'Taking the second largest from a priority queue.'),
      N(39, 'Checks whether the two stones had different weights.', 'Equal stones destroy each other and nothing returns to the heap.', 'Compares y with x; y is never smaller.', 'Pushing a 0 for equal stones would leave a weightless stone behind.', 'Branching on whether a merge leaves a remainder.'),
      N(40, 'Pushes the leftover weight y - x back.', 'The heavier stone survives, reduced by the lighter one.', 'push places it where the heap rule says.', 'Appending to the array without sifting would break the heap.', 'Returning a reduced item to a priority queue.'),
      N(43, 'Returns the last stone\'s weight, or 0 if none is left.', 'The game ends with one stone or none.', 'A ternary chooses between heap[0] and 0.', 'Returning heap[0] alone would give undefined for an empty heap.', 'Reading the result of a simulation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Building the heap takes n pushes of O(log n); there are at most n - 1 rounds, each with two pops and at most one push of O(log n). The heap holds at most n stones.' },
  },
  teaching: {
    statement: 'You are given the weights of some stones. In each round, take the two heaviest stones, of weights y and x with x <= y, and smash them together. If they weigh the same, both are destroyed; otherwise the lighter one is destroyed and the heavier one survives with weight y - x. Repeat until at most one stone is left. Return the weight of that stone, or 0 if no stone is left.',
    inputFormat: 'stones: a list of positive whole numbers, the stone weights.',
    outputFormat: 'One number: the weight of the last stone, or 0.',
    intuition: 'The rules always pick the two heaviest stones, so the whole task is "find the two largest values, quickly, many times, while values are added". That is exactly what a max-heap is for.',
    bruteForce: 'Sort the list before every round and take the last two: up to n rounds of an O(n log n) sort, O(n² log n) in total.',
    optimal: 'Keep the stones in a max-heap: two pops and maybe one push per round, each O(log n), so O(n log n) in total.',
    edgeCases: ['One stone: no smash happens and its own weight is the answer.', 'Two equal stones: both are destroyed and the answer is 0.', 'All stones equal and an even count: every pair cancels and the answer is 0.'],
    mistakes: ['Sorting with the default sort, which compares numbers as text (10 before 9).', 'Pushing a 0 back when two equal stones meet.', 'Returning heap[0] for an empty heap instead of 0.'],
    hints: ['Which two stones does every round use?', 'Which data structure hands you the largest value in O(log n), even after insertions?'],
    interview: 'State the rule (two heaviest each round), give the sort-every-round baseline, then the max-heap. In languages with only a min-heap, push negated weights. Mention that each round removes at least one stone, which bounds the number of rounds.',
  },
  examples: [
    { name: 'Five stones down to one', raw: { stones: '3, 9, 5, 2, 6' }, why: 'Several rounds leave a remainder that goes back in: 9 vs 6 leaves 3, 5 vs 3 leaves 2, 3 vs 2 leaves 1, 2 vs 1 leaves 1. The answer is 1.' },
    { name: 'One stone', raw: { stones: '7' }, why: 'The smallest case: no smash happens, so the answer is the stone itself, 7.' },
    { name: 'Equal pair', raw: { stones: '4, 4' }, why: 'Both stones are destroyed in the first round, so nothing is left: 0.' },
    { name: 'Everything cancels', raw: { stones: '10, 4, 4, 2' }, why: '10 vs 4 leaves 6, 6 vs 4 leaves 2, then 2 vs 2 destroys both: 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 10 : 1000;
    return { stones: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
