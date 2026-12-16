import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the smallest number of towers the cubes can end up in when they are placed in the given order',
  'nums (the cube sizes, in arrival order)',
  'A plain function is enough; the only state is the list of tower tops.',
  'Any "stack items in order, each on something strictly bigger" puzzle, such as nesting boxes or loading plates.',
);

function picture(v: Vars, input: In): Viz {
  const tops = Array.isArray(v['tops']) ? (v['tops'] as number[]) : [];
  const marks: Record<string, number> = {};
  for (const name of ['lo', 'hi', 'mid', 'pick', 't']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < Math.max(tops.length, 1)) marks[name] = x;
  }
  if (tops.length === 0) return arrayViz(input.nums, { marks: {}, highlight: [] });
  return arrayViz(tops, { marks, highlight: Object.values(marks).filter((x) => x < tops.length) });
}

export const tower = problem<In, number>({
  id: 'tower',
  title: 'Tower',
  source: restCredit(1127, 'Tower', [
    tufPage('tower', 'Tower'),
    page('CSES Problem Set: "Towers" (a related statement)', 'https://cses.fi/problemset/task/1073', 'related'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1127'],
  fields: [{ name: 'nums', label: 'Cube sizes', hint: 'Whole numbers from 1 to 1,000,000,000, in arrival order, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 cubes, each size 1 to 10^9. (The original allows up to 2 × 10^5 cubes; ten keeps every tower top visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 1, hi: 1000000000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const longest = nums.map(() => 1);
    for (let i = 0; i < nums.length; i++) for (let j = 0; j < i; j++) if ((nums[j] ?? 0) <= (nums[i] ?? 0)) longest[i] = Math.max(longest[i] ?? 1, (longest[j] ?? 1) + 1);
    return Math.max(...longest);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Scan every tower for the best fit',
    idea: 'Keep the top cube of every tower. For each new cube, look at all tops and choose the smallest top that is still bigger than the cube; if none is bigger, open a new tower. Each cube scans every tower, so the work is cubes × towers.',
    watch: ['tops', 'x', 'pick', 't'],
    listing: `function solve({ nums }) {
  const tops = [];
  for (const x of nums) {
    let pick = -1;
    for (let t = 0; t < tops.length; t++) {
      if (tops[t] > x && (pick === -1 || tops[t] < tops[pick])) {
        pick = t;
      }
    }
    if (pick === -1) {
      tops.push(x);
    } else {
      tops[pick] = x;
    }
  }
  return tops.length;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of tower tops.', 'Only the top cube of a tower matters for where the next cube may go.', 'tops[t] is the size of the cube currently on top of tower t.', 'Storing whole towers would work but nothing below the top is ever read.', 'Greedy stacking problems that only need each pile\'s top.'),
      N(3, 'Takes the next cube x in arrival order.', 'Cubes must be handled in the given order; no cube can be held back.', 'for…of walks nums from the first cube to the last.', 'Sorting the cubes first would answer a different question.', 'Online placement, where items arrive one at a time.'),
      N(4, 'Marks that no tower has been chosen yet for x.', 'pick = -1 means "open a new tower" unless a fitting top turns up.', 'A sentinel index that no real tower has.', 'A separate boolean flag would say the same with one more variable.', 'Searching for a best candidate that may not exist.'),
      N(5, 'Looks at tower t, one tower at a time.', 'Every tower could be the best fit, so all of them are checked.', 't runs from 0 to the number of towers minus 1.', 'The tops stay sorted, so a binary search could skip most of them; this version does not use that.', 'A linear scan for the best candidate.'),
      N(6, 'Checks if tower t accepts x and beats the current choice.', 'x may only sit on a strictly bigger cube, and the smallest such top wastes the least room.', 'The first part tests fit; the second keeps the smaller fitting top.', 'Taking the first fitting tower instead of the smallest can create extra towers later.', 'Best-fit greedy: the tightest container that still fits.'),
      N(7, 'Chooses tower t as the best fit so far.', 'Its top is bigger than x and smaller than any fitting top seen before.', 'Stores the index, so the top can be read and replaced later.', 'Storing the top value alone would lose which tower to update.', 'Keeping the index of a running minimum.'),
      N(10, 'Checks whether no tower could take x.', 'If every top is x or smaller, x cannot go anywhere and needs a new tower.', 'pick is still the sentinel -1 after the scan.', 'Comparing with tops.length works too when the scan records an index.', 'The "nothing fits" branch of a best-fit search.'),
      N(11, 'Opens a new tower with x as its top.', 'No existing tower accepts x, so the count of towers grows by one.', 'push appends x to the list of tops.', 'Inserting x in sorted position is not needed here; the scan reads every top anyway.', 'Opening a new pile, bin or lane.'),
      N(13, 'Puts x on the chosen tower, making x its new top.', 'The old top is now covered; only x matters for later cubes.', 'Overwrites tops[pick] with x.', 'Keeping the old top too would only waste memory.', 'Updating a pile after placing an item on it.'),
      N(16, 'Returns the number of towers.', 'Each entry of tops is one tower, and best-fit placement gives the fewest.', 'tops.length counts them.', 'Returning tops would show the final top cubes instead.', 'Reading the answer off the greedy structure.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n cubes scans up to n tower tops; the list of tops can hold n entries.' },
  },
  optimal: {
    name: 'Sorted tops plus binary search',
    idea: 'The tower tops always stay in increasing order, because a cube only replaces the first top that is bigger than it. So binary search finds the first top greater than x; replace it with x, or append x when every top is x or smaller.',
    watch: ['tops', 'x', 'lo', 'hi', 'mid'],
    listing: `function solve({ nums }) {
  const tops = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tops.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tops[mid] > x) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    if (lo === tops.length) {
      tops.push(x);
    } else {
      tops[lo] = x;
    }
  }
  return tops.length;
}`,
    notes: [
      header,
      N(2, 'Starts an empty, sorted list of tower tops.', 'The search below relies on tops being in increasing order at all times.', 'Every update keeps the order, so no sorting is ever needed.', 'A balanced tree or multiset gives the same search in other languages.', 'Patience-sorting style problems that keep pile tops in order.'),
      N(3, 'Takes the next cube x in arrival order.', 'The cubes have to be placed in the order given.', 'for…of visits nums from first to last.', 'Reordering the cubes would change the answer.', 'Online processing of a stream of items.'),
      N(4, 'Starts the search range at the first top.', 'The answer index can be anywhere from 0 to tops.length.', 'lo is the lowest index still possible.', 'A closed range [lo, hi] needs a different loop test and update.', 'The left end of a lower/upper-bound search.'),
      N(5, 'Ends the search range just past the last top.', 'Index tops.length stands for "no top is bigger: open a new tower".', 'hi is exclusive, so the range is [lo, hi).', 'Using tops.length - 1 would make the "new tower" case need its own check.', 'The right end of a half-open binary search.'),
      N(6, 'Keeps halving while the range holds more than one place.', 'When lo meets hi, it is the first index whose top is bigger than x.', 'Each pass cuts the range roughly in half.', 'A linear scan finds the same index in O(towers) instead of O(log towers).', 'Upper-bound search in a sorted list.'),
      N(7, 'Picks the middle index of the range.', 'Testing the middle rules out half the range in one comparison.', 'The shift by 1 halves the sum and drops the fraction.', 'Math.floor((lo + hi) / 2) is the same for these small indices.', 'The midpoint of any binary search.'),
      N(8, 'Checks whether the middle top is bigger than x.', 'A bigger top can take x, and the first such top is wanted.', 'Strictly greater, because x needs a strictly bigger cube below it.', 'Using >= would put a cube on an equal cube, which the rule forbids.', 'Upper bound: first element strictly greater than the key.'),
      N(9, 'Keeps mid as a candidate and searches to its left.', 'mid fits, but an earlier, smaller top might fit too.', 'hi moves down to mid; mid stays inside [lo, hi].', 'hi = mid - 1 would risk skipping the answer itself.', 'Shrinking the right side of a lower/upper-bound search.'),
      N(11, 'Rules out mid and everything left of it.', 'tops[mid] is x or smaller, and so is every top before it.', 'lo jumps to mid + 1.', 'lo = mid could loop forever when lo and hi are neighbours.', 'Shrinking the left side of a binary search.'),
      N(14, 'Checks whether the search ran off the end.', 'lo equal to tops.length means no top is bigger than x.', 'A plain comparison of the found index with the length.', 'Checking tops[lo] === undefined works too but reads less clearly.', 'Telling "found" from "not found" after an upper-bound search.'),
      N(15, 'Opens a new tower with x on top.', 'x is at least as big as every top, so the list stays sorted after appending.', 'push adds x at the end.', 'Inserting anywhere else would break the sorted order.', 'Extending the pile list in patience sorting.'),
      N(17, 'Places x on the tower at index lo.', 'x is smaller than tops[lo] and at least tops[lo - 1], so the order still holds.', 'Overwrites the old top with x.', 'Choosing a later tower would leave a bigger top covered and waste room.', 'Replacing the first bigger element, as in the LIS tails trick.'),
      N(20, 'Returns the number of towers.', 'Each entry of tops is one tower.', 'tops.length counts them.', 'The final tops themselves are not asked for.', 'Reading the answer off the greedy structure.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n cubes runs one binary search over at most n sorted tops; the list of tops holds up to n values.' },
  },
  teaching: {
    statement: 'Cubes arrive one at a time, each with a size. A cube can be put on top of an existing tower only if the cube now on top of that tower is strictly larger. Otherwise it starts a new tower. Cubes must be placed in the order they arrive. What is the smallest number of towers you can end with?',
    inputFormat: 'nums: the cube sizes as positive whole numbers, in arrival order.',
    outputFormat: 'One number: the fewest towers possible.',
    intuition: 'Put each cube on the tower whose top is the smallest top still bigger than it: that keeps the big tops free for big cubes that may come later. With that rule the tops stay sorted, so the right tower is found by binary search.',
    bruteForce: 'For each cube scan all tops and take the smallest bigger one, else open a tower: O(n²) time in the worst case.',
    optimal: 'Keep the tops sorted and binary search for the first top bigger than the cube; replace it or append: O(n log n) time, O(n) memory.',
    edgeCases: ['One cube → one tower.', 'Equal cubes can never share a tower: three cubes of size 4 need three towers.', 'Sizes that only grow → every cube needs its own tower.', 'Sizes near 10^9 are fine: only comparisons are made, nothing is added, so nothing overflows.'],
    mistakes: ['Searching for the first top that is greater than or equal to the cube; equal cubes cannot stack.', 'Putting the cube on the first fitting tower found rather than the one with the smallest fitting top.', 'Sorting the cubes first, which ignores the arrival order.'],
    hints: ['When several towers can take the cube, which one is the least wasteful choice?', 'After each placement, are the tower tops still in some order you can exploit?'],
    interview: 'Ask whether "smaller" is strict. Explain best-fit greedy, notice the sorted tops, and switch to a binary search or a multiset. Mention that the answer equals the longest non-decreasing subsequence, which is a good check.',
  },
  examples: [
    { name: 'Tops get replaced', raw: { nums: '3, 8, 2, 1, 5' }, why: 'Small cubes land on bigger tops; 5 replaces 8, so two towers are enough.' },
    { name: 'Equal sizes never stack', raw: { nums: '4, 4, 4' }, why: 'A cube needs a strictly bigger cube below, so each 4 opens its own tower.' },
    { name: 'One cube', raw: { nums: '7' }, why: 'The smallest input: one cube, one tower.' },
    { name: 'Large sizes', raw: { nums: '1000000000, 999999999, 1000000000, 5, 6' }, why: 'Values near the 32-bit limit; only comparisons are made, so nothing overflows.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.7 ? 9 : 1000000000;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
