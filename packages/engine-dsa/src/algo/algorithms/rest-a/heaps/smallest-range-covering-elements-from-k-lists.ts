import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly lists: number[][];
}

const LISTS = 4;
const LEN = 4;
const LO = -50;
const HI = 50;
const INT = /^-?\d+$/;

const header = solveNote(
  'returns the narrowest range [a, b] that contains at least one number from every list (the smaller start wins a tie)',
  'lists, the sorted lists of whole numbers',
  'A plain function; the heap version keeps its push and pop helpers inside it so the listing stands alone.',
  'Covering every group at once: one sensor reading per sensor, one item per category, one meeting time per person.',
);

function parseLists(raw: string | undefined): Parsed<In> {
  const rows = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (rows.length === 0) return err('lists', 'Enter at least one list, one per line or separated by ;. Numbers in a list are separated by commas.');
  if (rows.length > LISTS) return err('lists', `${S(rows.length)} lists is over the limit of ${S(LISTS)}.`);
  const lists: number[][] = [];
  for (const row of rows) {
    const parts = row.split(/[\s,]+/).filter((x) => x.length > 0);
    if (!parts.every((x) => INT.test(x))) return err('lists', `"${row}" should be whole numbers separated by commas.`);
    if (parts.length > LEN) return err('lists', `"${row}" has ${S(parts.length)} numbers; each list may hold 1 to ${S(LEN)}.`);
    const vals = parts.map(Number);
    const bad = vals.find((x) => x < LO || x > HI);
    if (bad !== undefined) return err('lists', `${S(bad)} is outside ${S(LO)} to ${S(HI)}.`);
    for (let i = 1; i < vals.length; i++) {
      if ((vals[i] ?? 0) < (vals[i - 1] ?? 0)) return err('lists', `"${row}" must be sorted from smallest to largest.`);
    }
    lists.push(vals);
  }
  return { ok: true, input: { lists } };
}

function rangePic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['all'])) {
    const all = (v['all'] as unknown[]).map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? e[0] : 0));
    const marks: Record<string, number> = {};
    const lo = v['lo'];
    const hi = v['hi'];
    if (typeof lo === 'number' && lo < all.length) marks['lo'] = lo;
    if (typeof hi === 'number' && hi < all.length) marks['hi'] = hi;
    const range: readonly [number, number] | null = typeof lo === 'number' && typeof hi === 'number' && lo <= hi && hi < all.length ? [lo, hi] : null;
    return arrayViz(all, { marks, highlight: Object.values(marks), range });
  }
  const width = Math.max(...input.lists.map((l) => l.length));
  const cells = input.lists.map((l) => Array.from({ length: width }, (_, j): string => (j < l.length ? S(l[j]) : '')));
  const tones = input.lists.map(() => Array.from({ length: width }, (): 'plain' | 'on' | 'done' => 'plain'));
  const deps: Array<readonly [number, number]> = [];
  const heap = Array.isArray(v['heap']) ? (v['heap'] as unknown[]) : [];
  const heads: Array<number | null> = input.lists.map((): number | null => null);
  for (const e of heap) {
    if (Array.isArray(e) && typeof e[1] === 'number' && typeof e[2] === 'number') {
      heads[e[1]] = e[2];
      deps.push([e[1], e[2]]);
    }
  }
  const item = v['item'];
  let current: readonly [number, number] | null = null;
  if (Array.isArray(item) && typeof item[1] === 'number' && typeof item[2] === 'number') {
    current = [item[1], item[2]];
    if (heads[item[1]] === null) heads[item[1]] = item[2] + 1;
  }
  heads.forEach((h, g) => {
    const row = tones[g];
    if (h === null || row === undefined) return;
    for (let j = 0; j < Math.min(h, row.length); j++) row[j] = 'done';
    if (h < row.length) row[h] = 'on';
  });
  return gridViz(cells, { tones, current, deps, rowLabels: input.lists.map((_, g) => `list ${S(g)}`), depsLabel: 'heads held in the heap' });
}

function heapNotes(o: number): LineNote[] {
  return [
    N(5 + o, 'Defines push, which adds an entry v to the min-heap.', 'Each list\'s current head enters the heap, and its next value replaces it later.', 'A nested function that changes heap from solve.', 'A class with push and pop methods is the same thing with more ceremony.', 'Inserting into a binary heap.'),
    N(6 + o, 'Appends v at the next free leaf.', 'The tree stays complete; only the path to the root may be out of order.', 'Array push puts it at the last index.', 'Inserting at the front would break the shape of the tree.', 'The first half of a heap insert.'),
    N(7 + o, 'Points c at the new leaf.', 'c is the position of the entry that may need to rise.', 'The last index of the array.', 'Tracking the value alone would lose where to swap.', 'Starting a sift-up.'),
    N(8 + o, 'Points p at the parent of c.', 'In a min-heap every parent holds a key no larger than its children.', '(c - 1) >> 1 is the parent index, rounding down.', 'Math.floor((c - 1) / 2) gives the same index for c > 0.', 'Moving from a child to its parent in an array heap.'),
    N(9 + o, 'Keeps rising while c is not the root and is smaller than its parent.', 'The key is [value, list]; the list number breaks ties so the order is fixed.', 'Compares values first and list numbers second.', 'Comparing values only would also be correct but less predictable to trace.', 'The loop of a sift-up with a two-part key.'),
    N(10 + o, 'Swaps the entry with its parent.', 'The smaller entry moves up one level.', 'Destructuring assignment swaps two cells in one line.', 'A temporary variable swap does the same in three lines.', 'Repairing heap order along a path.'),
    N(11 + o, 'Moves c up to where the entry now sits.', 'It may still be smaller than its new parent.', 'c takes the old parent index.', 'Restarting from the leaf would repeat finished comparisons.', 'Climbing one level in a sift-up.'),
    N(12 + o, 'Recomputes the parent of the new c.', 'The next comparison is with the next ancestor.', 'The same halving formula on the new c.', 'Computing it inside the condition would repeat the formula there.', 'Climbing one level in a sift-up.'),
    N(15 + o, 'Defines pop, which removes and returns the smallest head.', 'The smallest head is the left end of the current range and the one to advance.', 'A nested function working on the same heap.', 'Scanning all heads each time costs O(k) instead of O(log k).', 'Removing the minimum from a binary heap.'),
    N(16 + o, 'Saves the root entry as top.', 'The root is overwritten below, so it must be kept first.', 'heap[0] is the smallest entry.', 'Returning heap[0] at the end would return the wrong entry.', 'The first step of a heap pop.'),
    N(17 + o, 'Removes the last leaf and keeps it as last.', 'Only the last cell can go without leaving a hole in the tree.', 'Array pop removes and returns the final cell.', 'splice(0, 1) would shift every cell and break the layout.', 'Shrinking a heap from the end.'),
    N(18 + o, 'Checks whether entries remain in the heap.', 'If it is now empty, the removed leaf was the root and nothing needs fixing.', 'Tests the length after the removal.', 'Without the check, an empty heap would get the entry back.', 'Guarding the sift-down of a heap pop.'),
    N(19 + o, 'Moves the last leaf into the root slot.', 'The root is free; the last leaf fills it and keeps the tree complete.', 'A plain assignment to index 0.', 'Promoting children one by one would leave a hole to fill.', 'The classic heap delete-min step.'),
    N(20 + o, 'Starts c at the root.', 'The new root is probably too large and must sink.', 'c is the index of the sinking entry.', 'Starting elsewhere would skip the cell that broke the rule.', 'Starting a sift-down.'),
    N(21 + o, 'Points l at the left child of c.', 'The loop runs only while c still has a child.', 'For c = 0 the left child is index 1.', 'Computing 2 * c + 1 in the condition would repeat the formula.', 'Moving from a parent to its children in an array heap.'),
    N(22 + o, 'Prepares m, the smaller child.', 'The entry swaps with its smaller child so both children stay valid.', 'A let that each pass overwrites.', 'Declaring it inside the loop hides it between passes.', 'Choosing the child to swap with.'),
    N(23 + o, 'Keeps sinking while c has at least a left child.', 'A leaf has no children and cannot break the rule.', 'l < heap.length means the left child exists.', 'A while (true) with an inner break says the same thing less plainly.', 'The loop of a sift-down.'),
    N(24 + o, 'Picks the smaller child as m.', 'Swapping with the larger child would put it above a smaller sibling.', 'Uses the right child only if it exists and has the smaller [value, list] key.', 'Two ifs would do the same in more lines.', 'Choosing the child to swap with, by a two-part key.'),
    N(25 + o, 'Stops if the entry is already smaller than that child.', 'Then the entry is in a valid place and the heap is repaired.', 'Compares keys; list numbers differ, so there is never a full tie.', 'Comparing values only would stop on ties, which is also valid but less predictable.', 'The stopping rule of a sift-down.'),
    N(26 + o, 'Swaps the entry with that child.', 'The child moves up, fixing this parent-child pair.', 'Destructuring assignment swaps the two cells.', 'A temporary variable swap is equivalent.', 'Repairing heap order along a path.'),
    N(27 + o, 'Moves c down to where the entry now sits.', 'It may still be larger than its new children.', 'c takes the child index m.', 'Restarting from the root would repeat finished work.', 'Descending one level in a sift-down.'),
    N(28 + o, 'Points l at the left child of the new c.', 'The loop condition needs the next child index.', '2 * c + 1 is the left child in an array heap.', 'Computing it inside the condition would need c twice there.', 'Descending one level in a sift-down.'),
    N(31 + o, 'Returns the saved smallest entry.', 'The caller asked for the smallest head, the old root.', 'top was read before the root was overwritten.', 'Returning heap[0] now would give the new root instead.', 'The end of a heap pop.'),
  ];
}

export const smallestRangeCoveringElementsFromKLists = problem<In, number[]>({
  id: 'smallest-range-covering-elements-from-k-lists',
  title: 'Smallest Range Covering Elements from K Lists',
  source: xCredit('x056', 'Smallest Range Covering Elements from K Lists', [
    page('TakeUForward article: "Smallest Range Covering Elements from K Lists"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/smallest-range-covering-elements-from-k-lists'),
    doocs(632, 'Smallest Range Covering Elements from K Lists'),
    leetcode('smallest-range-covering-elements-from-k-lists', 632, 'Smallest Range Covering Elements from K Lists'),
  ]),
  family: 'heap',
  catalogueIds: ['x056'],
  fields: [{ name: 'lists', label: 'Sorted lists', hint: `One list per line (or separated by ;), numbers separated by commas, each list sorted smallest first. 1 to ${S(LISTS)} lists of 1 to ${S(LEN)} numbers from ${S(LO)} to ${S(HI)}.` }],
  limits: `1–${S(LISTS)} lists of 1–${S(LEN)} numbers each, from ${S(LO)} to ${S(HI)}, each list sorted. (The original allows 3,500 lists of up to 50 numbers from -10^5 to 10^5.)`,
  parse: (raw) => parseLists(raw['lists']),
  oracle({ lists }) {
    const values = [...new Set(lists.flat())].sort((a, b) => a - b);
    let best: number[] = [];
    for (const a of values) {
      for (const b of values) {
        if (b < a) continue;
        if (!lists.every((l) => l.some((x) => x >= a && x <= b))) continue;
        const [ba, bb] = best;
        if (ba === undefined || bb === undefined || b - a < bb - ba || (b - a === bb - ba && a < ba)) best = [a, b];
      }
    }
    return best;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: rangePic,
  brute: {
    name: 'Merge everything, then slide a window',
    idea: 'Put every number in one list tagged with the list it came from, and sort it. A range covers every list exactly when a window of this merged list holds at least one tag of each list. Grow the window on the right; whenever it covers every list, record it and shrink it from the left.',
    watch: ['g', 'x', 'all', 'seen', 'covered', 'lo', 'hi', 'best'],
    listing: `function solve({ lists }) {
  const all = [];
  const seen = new Array(lists.length).fill(0);
  let covered = 0;
  let lo = 0;
  let best = null;
  for (let g = 0; g < lists.length; g++) {
    for (const x of lists[g]) {
      all.push([x, g]);
    }
  }
  all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  best = [all[0][0], all[all.length - 1][0]];
  for (let hi = 0; hi < all.length; hi++) {
    if (seen[all[hi][1]] === 0) {
      covered++;
    }
    seen[all[hi][1]]++;
    while (covered === lists.length) {
      if (all[hi][0] - all[lo][0] < best[1] - best[0]) {
        best = [all[lo][0], all[hi][0]];
      }
      seen[all[lo][1]]--;
      if (seen[all[lo][1]] === 0) {
        covered--;
      }
      lo++;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the merged list, all.', 'Every number must be considered together, in one sorted order.', 'Each entry will be [value, list number].', 'Keeping only values would lose which list a number covers.', 'Flattening several lists while remembering their origin.'),
      N(3, 'Makes a counter per list for the current window.', 'The window covers list g while seen[g] is above 0.', 'An array of k zeros.', 'A Map keyed by list number works the same for sparse labels.', 'Counting categories inside a sliding window.'),
      N(4, 'Starts the count of lists the window covers.', 'The window is valid exactly when covered equals k.', 'A number that rises when a counter goes 0 → 1 and falls on 1 → 0.', 'Recounting all k counters each step would cost O(k) per move.', 'Tracking "how many categories are present" in O(1).'),
      N(5, 'Puts the left edge lo at the start.', 'The window is all[lo..hi].', 'An index into the merged list.', 'Starting the window anywhere else would skip candidate ranges.', 'The left pointer of a sliding window.'),
      N(6, 'Prepares best, the narrowest range found.', 'It is set once the merged list exists.', 'A let starting at null.', 'Using [-Infinity, Infinity] would print badly and needs care in the comparison.', 'Holding the best answer of a search.'),
      N(7, 'Visits every list g.', 'Each number needs its list number as a tag.', 'A counting loop over the lists.', 'lists.flatMap could do this in one expression, but less visibly.', 'Merging several inputs.'),
      N(8, 'Visits every number x of list g.', 'All numbers go into the merged list.', 'for…of over the list.', 'A counting loop would also work.', 'Merging several inputs.'),
      N(9, 'Adds [x, g] to the merged list.', 'The value orders it and the tag says which list it covers.', 'Pushes a two-number array.', 'Pushing objects { x, g } reads well too but is longer.', 'Tagging items with their source.'),
      N(12, 'Sorts the merged list by value, then by list number.', 'Ranges are about values, so the window must move through values in order.', 'The comparator falls through to the tag only on equal values.', 'A k-way merge would produce the same order without a full sort.', 'Preparing data for a sliding window.'),
      N(13, 'Starts best as the full span, smallest to largest value.', 'That range always covers every list, so it is a safe first answer.', 'Reads the first and last values of the sorted list.', 'Starting with an impossible range needs a special case in the comparison.', 'Seeding a minimum with a valid answer.'),
      N(14, 'Moves the right edge hi across the merged list.', 'Every right end of a candidate range is tried.', 'A counting loop from 0 to the end.', 'Trying every left end with a fresh scan is the slower all-pairs search.', 'The right pointer of a sliding window.'),
      N(15, 'Checks whether this number\'s list was missing from the window.', 'Then the window now covers one more list.', 'seen of its list is still 0.', 'Checking after the increment would test for 1 instead.', 'Detecting a new category entering a window.'),
      N(16, 'Counts one more covered list.', 'The window gained a list it did not have.', 'covered grows by one.', 'Recounting every list would give the same number slowly.', 'Maintaining a category count.'),
      N(18, 'Adds the number to its list\'s counter.', 'The window now holds one more number from that list.', 'seen of its list grows by one.', 'Storing positions instead of counts would cost more memory.', 'Counting items inside a window.'),
      N(19, 'Shrinks while the window still covers every list.', 'A covering window can only get narrower by dropping numbers on the left.', 'covered equal to k means every list is present.', 'Stopping after one shrink would miss narrower windows.', 'The shrink loop of a minimum-window search.'),
      N(20, 'Checks whether this window is narrower than the best.', 'A narrower covering range is a better answer.', 'Compares widths; strict < keeps the earlier range on a tie, which has the smaller start.', 'Using <= would replace a range with a later one of the same width.', 'Improving a minimum with a tie rule.'),
      N(21, 'Records the window\'s values as the best range.', 'It is the narrowest covering range so far.', 'Stores [left value, right value].', 'Storing the indices would need translating back to values later.', 'Updating the best answer.'),
      N(23, 'Removes the leftmost number from its counter.', 'The window is about to lose it.', 'seen of its list drops by one.', 'Forgetting this would make the window look valid when it is not.', 'Shrinking a counted window.'),
      N(24, 'Checks whether that list just disappeared from the window.', 'Then the window no longer covers every list.', 'Its counter fell to 0.', 'Checking before the decrement would test for 1 instead.', 'Detecting a category leaving a window.'),
      N(25, 'Counts one fewer covered list.', 'The shrink loop must stop after this pass.', 'covered drops by one.', 'Breaking out directly would skip moving lo past the removed number.', 'Maintaining a category count.'),
      N(27, 'Moves the left edge one step right.', 'The leftmost number is now outside the window.', 'lo grows by one.', 'Jumping lo further could skip a valid narrower window.', 'Advancing the left pointer of a window.'),
      N(30, 'Returns the narrowest covering range.', 'Every minimal window was compared with the best.', 'best holds [start, end].', 'Returning the width alone would drop where the range is.', 'The end of a minimum-window search.'),
    ],
    complexity: { time: 'O(N log N)', space: 'O(N + k)', reason: 'Sorting the N merged numbers costs O(N log N); the two pointers then move at most N steps each. The merged list holds N entries and the counters k.' },
  },
  optimal: {
    name: 'Min-heap of the k list heads',
    idea: 'Keep one pointer per list and a min-heap of the values they point at, plus the largest of them, hi. The range [heap minimum, hi] covers every list. Pop the minimum, compare the range, and advance that list\'s pointer, pushing its next value and raising hi if needed. Stop when a list runs out: the minimum can no longer move.',
    watch: ['g', 'item', 'heap', 'hi', 'best', 'v', 'c', 'p', 'top', 'last', 'l', 'm'],
    listing: `function solve({ lists }) {
  const heap = [];
  let hi = lists[0][0];
  let best = null;
  let item = null;
  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && (heap[c][0] < heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] < heap[p][1]))) {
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
        m = l + 1 < heap.length && (heap[l + 1][0] < heap[l][0] || (heap[l + 1][0] === heap[l][0] && heap[l + 1][1] < heap[l][1])) ? l + 1 : l;
        if (heap[c][0] < heap[m][0] || (heap[c][0] === heap[m][0] && heap[c][1] < heap[m][1])) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }
  for (let g = 0; g < lists.length; g++) {
    push([lists[g][0], g, 0]);
    hi = Math.max(hi, lists[g][0]);
  }
  best = [heap[0][0], hi];
  while (heap.length === lists.length) {
    item = pop();
    if (hi - item[0] < best[1] - best[0]) {
      best = [item[0], hi];
    }
    if (item[2] + 1 < lists[item[1]].length) {
      push([lists[item[1]][item[2] + 1], item[1], item[2] + 1]);
      hi = Math.max(hi, lists[item[1]][item[2] + 1]);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates the empty min-heap of list heads.', 'The smallest head is the left end of the current range, wanted in O(log k).', 'Entries are [value, list number, position in that list].', 'Scanning k pointers each time costs O(k) per step.', 'Keeping one candidate per stream ordered by value.'),
      N(3, 'Starts hi, the largest head, at the first list\'s first value.', 'The range is [smallest head, largest head]; the largest is tracked separately because a min-heap does not give it.', 'A number raised whenever a larger head appears.', 'A max-heap alongside would also work at more cost.', 'Tracking a maximum beside a min-heap.'),
      N(4, 'Prepares best, the narrowest range found.', 'It is set once the heap is seeded.', 'A let starting at null.', 'Starting with [-Infinity, Infinity] prints badly and needs care when comparing.', 'Holding the best answer of a search.'),
      N(5, 'Prepares item, the popped head.', 'Declaring it once keeps it visible in every step of the loop.', 'A let starting at null.', 'A const inside the loop would hide it between passes.', 'Holding the current candidate of a search.'),
      ...heapNotes(1),
      N(34, 'Visits every list g to seed the heap.', 'The first range uses the first value of every list.', 'A counting loop over the lists.', 'Seeding only some lists would give a range that misses a list.', 'Starting a k-way merge.'),
      N(35, 'Pushes list g\'s first value as [value, g, 0].', 'Each list has exactly one head in the heap.', 'The position 0 says which number of the list it is.', 'Pushing the value alone would lose which list to advance.', 'Seeding a priority queue with one head per stream.'),
      N(36, 'Raises hi if this head is larger.', 'hi must be the largest head for the range to cover every list.', 'Math.max keeps the bigger number.', 'Recomputing the maximum of the heap later would cost O(k).', 'Tracking a running maximum.'),
      N(38, 'Starts best as [smallest head, largest head].', 'This range covers every list, so it is a valid first answer.', 'heap[0] is the smallest head; hi the largest.', 'Starting with an impossible range needs a special case in the comparison.', 'Seeding a minimum with a valid answer.'),
      N(39, 'Repeats while every list still has a head in the heap.', 'Only then does [smallest head, hi] cover every list.', 'A list that ran out was not pushed back, so the heap shrank.', 'A while (true) with a break when a list runs out says the same thing.', 'The main loop of a k-way merge with a stopping rule.'),
      N(40, 'Pops the smallest head into item.', 'Its value is the left end of the current range.', 'pop returns [value, list, position] and repairs the heap.', 'Peeking would leave it in the heap and stop the pointer from moving.', 'Taking the minimum of a k-way merge.'),
      N(41, 'Checks whether [item value, hi] is narrower than the best.', 'Every such range covers all lists, so a narrower one is better.', 'Strict < keeps the earlier range on a tie; left ends only grow, so it has the smaller start.', 'Using <= would replace a range with a later one of the same width.', 'Improving a minimum with a tie rule.'),
      N(42, 'Records [item value, hi] as the best range.', 'It is the narrowest covering range so far.', 'Stores the two values.', 'Storing the width alone would lose where the range sits.', 'Updating the best answer.'),
      N(44, 'Checks whether the popped list has a next value.', 'Moving the smallest head forward is the only way the range can get narrower.', 'Compares the next position with the list length.', 'Advancing a different list could only widen the range.', 'Advancing one stream of a k-way merge.'),
      N(45, 'Pushes the list\'s next value as its new head.', 'The list stays represented in the heap.', 'Builds [value, list, position + 1] and calls push.', 'Replacing the root in place and sifting down would save one step.', 'Advancing one stream of a k-way merge.'),
      N(46, 'Raises hi if the new head is larger.', 'The right end of the range is the largest head.', 'Math.max keeps the bigger number.', 'Forgetting this would report ranges that miss the advanced list.', 'Tracking a running maximum.'),
      N(49, 'Returns the narrowest covering range.', 'Once a list runs out, its last value is the smallest head forever and no narrower range is left.', 'best holds [start, end].', 'Returning the width alone would drop where the range is.', 'The end of a k-way merge search.'),
    ],
    complexity: { time: 'O(N log k)', space: 'O(k)', reason: 'Each of the N numbers is pushed and popped at most once on a heap of k heads, O(log k) each; the heap holds one entry per list.' },
  },
  teaching: {
    statement: 'You are given k lists of whole numbers, each sorted from smallest to largest. Find the narrowest range [a, b] such that every list has at least one number between a and b inclusive. A range is narrower when b - a is smaller; if two ranges are equally wide, the one with the smaller a is the answer.',
    inputFormat: 'lists: one sorted list per line (or separated by semicolons); the numbers in a list are separated by commas.',
    outputFormat: 'Two numbers [a, b]: the narrowest covering range.',
    intuition: 'Pick one number from each list; the range they span is [smallest pick, largest pick]. To make it narrower, the only useful move is to replace the smallest pick by the next number of its list, since raising any other pick can only widen it. Repeating that move visits every range worth checking.',
    bruteForce: 'Merge all numbers with their list tags, sort, and slide a window that keeps at least one tag of every list, shrinking it from the left whenever it covers all lists: O(N log N) for N numbers. Checking every pair of values as a range would be slower still.',
    optimal: 'A min-heap of one head per list plus the largest head: pop the smallest, compare [smallest, largest], push that list\'s next number. Stop when a list runs out. O(N log k) time, O(k) space.',
    edgeCases: ['A single list: any one number covers it, so the answer is [x, x] for its smallest number x.', 'Lists of one number each: the answer spans the smallest and largest of them.', 'Negative numbers: nothing in the method depends on the sign.', 'The same number in every list: the answer is [x, x].', 'Two ranges of the same width: the smaller start wins.'],
    mistakes: ['Advancing a list other than the one with the smallest head.', 'Continuing after a list runs out, which reports ranges that miss that list.', 'Forgetting to raise the maximum when a new head is pushed.'],
    hints: ['Take one number from each list. Which pick limits how narrow the range can be?', 'Which single move can possibly make the range narrower?'],
    interview: 'Describe the range as [min of picks, max of picks] and argue that only advancing the minimum can help. Then a min-heap of k heads plus a running maximum gives O(N log k). The merge-and-slide window is a good stepping stone and reuses the minimum-window-substring pattern.',
  },
  examples: [
    { name: 'Three lists', raw: { lists: '4, 10, 15; 1, 9, 12; 8, 18, 22' }, why: 'The first heads 4, 1, 8 span [1, 8]. Advancing the smallest head twice reaches heads 10, 9, 8 and the range [8, 10], width 2, which nothing later beats.' },
    { name: 'Equal widths, smaller start wins', raw: { lists: '1, 10; 4, 13' }, why: 'Both [1, 4] and [10, 13] have width 3; the smaller start makes [1, 4] the answer.' },
    { name: 'One list', raw: { lists: '3, 7' }, why: 'The smallest case: one number covers the only list, so the answer is [3, 3].' },
    { name: 'Single numbers, negatives', raw: { lists: '-5; 2; 0' }, why: 'Each list has one number, so the range must span all of them: [-5, 2].' },
    { name: 'Shared number', raw: { lists: '1, 2, 3; 1, 2, 3; 1, 2, 3' }, why: 'Every list holds 1, so the range [1, 1] has width 0.' },
  ],
  generate(rand) {
    const k = rand() < 0.2 ? 1 : randInt(rand, 1, LISTS);
    const span = rand() < 0.5 ? 6 : HI;
    const rows = Array.from({ length: k }, (): string => {
      const len = randInt(rand, 1, LEN);
      return Array.from({ length: len }, (): number => randInt(rand, -span, span))
        .sort((a, b) => a - b)
        .join(', ');
    });
    return { lists: rows.join('; ') };
  },
});
