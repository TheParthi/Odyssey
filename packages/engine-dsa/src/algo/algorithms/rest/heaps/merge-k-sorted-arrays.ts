import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gfg, intList, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly arr: number[][];
}

const header = solveNote(
  'merges k sorted rows of k numbers each into one sorted list',
  'arr, the k rows',
  'A plain function is enough; the rows are only read, never changed.',
  'Combining several already-sorted sources: log files, shard results, sorted runs of an external sort.',
);

function parseRows(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('arr', 'Enter the rows, one per line, each a sorted list of numbers separated by commas.');
  if (lines.length > 4) return err('arr', `${S(lines.length)} rows is too many here; use 1 to 4 rows.`);
  const rows: number[][] = [];
  for (const [k, line] of lines.entries()) {
    const r = intList(line, 'arr', { min: 1, max: 4, lo: -50, hi: 50 });
    if (!r.ok) return err('arr', `Row ${S(k + 1)}: ${r.errors.map((e) => e.message).join(' ')}`);
    if (r.input.length !== lines.length) return err('arr', `Row ${S(k + 1)} has ${S(r.input.length)} numbers, but with ${S(lines.length)} rows each row needs exactly ${S(lines.length)} (the input is k × k).`);
    for (let t = 1; t < r.input.length; t++) {
      if ((r.input[t] ?? 0) < (r.input[t - 1] ?? 0)) return err('arr', `Row ${S(k + 1)} is not sorted: ${S(r.input[t] ?? 0)} comes after ${S(r.input[t - 1] ?? 0)}. Each row must be in ascending order.`);
    }
    rows.push(r.input);
  }
  return { ok: true, input: rows };
}

type Entry = [number, number, number];

function entries(v: unknown): Entry[] {
  return Array.isArray(v) ? v.filter((e): e is Entry => Array.isArray(e) && e.length === 3 && e.every((x) => typeof x === 'number')) : [];
}

function heapPic(v: Vars): Viz {
  const heap = entries(v['heap']);
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  return {
    kind: 'heap',
    values: heap.map((e) => e[0]),
    highlight,
    pending: heap.map((e) => `${S(e[0])} from row ${S(e[1])}, place ${S(e[2])}`),
    output: nums(v['out']),
  };
}

export const mergeKSortedArrays = problem<In, number[]>({
  id: 'merge-k-sorted-arrays',
  title: 'Merge K Sorted Arrays',
  source: restCredit(205, 'Merge K Sorted Arrays', [
    page('TakeUForward practice page: "Merge K Sorted Arrays"', 'https://takeuforward.org/practice/dsa/merge-k-sorted-arrays'),
    gfg('merge-k-sorted-arrays', 'Merge k Sorted Arrays'),
  ]),
  family: 'heap',
  catalogueIds: ['t0205'],
  fields: [{ name: 'arr', label: 'Sorted rows', hint: 'k rows, one per line, each with exactly k numbers from -50 to 50 in ascending order, separated by commas. k from 1 to 4.', multiline: true }],
  limits: 'k from 1 to 4 (a k × k input); numbers from -50 to 50; each row ascending. (The original allows k up to 100; four rows keep every heap step readable.)',
  parse(raw): Parsed<In> {
    const rows = parseRows(raw['arr']);
    if (!rows.ok) return rows;
    return { ok: true, input: { arr: rows.input } };
  },
  oracle({ arr }) {
    const at = arr.map(() => 0);
    const out: number[] = [];
    for (;;) {
      let pick = -1;
      for (let r = 0; r < arr.length; r++) {
        const row = arr[r] ?? [];
        const head = row[at[r] ?? 0];
        if (head === undefined) continue;
        const best = pick < 0 ? undefined : (arr[pick] ?? [])[at[pick] ?? 0];
        if (best === undefined || head < best) pick = r;
      }
      if (pick < 0) return out;
      out.push((arr[pick] ?? [])[at[pick] ?? 0] ?? 0);
      at[pick] = (at[pick] ?? 0) + 1;
    }
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['all']) && v['all'].length > 0) {
      return arrayViz(nums(v['all']), {});
    }
    return arrayViz(input.arr.flat(), {});
  },
  brute: {
    name: 'Pour everything together and sort',
    idea: 'Ignore that the rows are sorted: copy all N = k² numbers into one list and sort it. Simple and correct, but the sort costs O(N log N) and throws away the order the rows already had.',
    watch: ['row', 'v', 'all'],
    listing: `function solve({ arr }) {
  const all = [];
  let row = [];
  let v = 0;
  for (row of arr) {
    for (v of row) {
      all.push(v);
    }
  }
  all.sort((a, b) => a - b);
  return all;
}`,
    notes: [
      header,
      N(2, 'Creates all, one list for every number.', 'Every number from every row ends up in the answer.', 'An empty array that grows with push.', 'arr.flat() would build the same list in one call.', 'Gathering items before processing them together.'),
      N(3, 'Declares row, the row being copied.', 'Declared before the loop so the trace can show it at every step.', 'The outer for-of loop assigns each row to it.', 'const row in the loop header is the usual style.', 'Preparing a loop variable.'),
      N(4, 'Declares v, the number being copied.', 'Declared before the loop so the trace can show it at every step.', 'The inner for-of loop assigns each number to it.', 'const v in the loop header is the usual style.', 'Preparing a loop variable.'),
      N(5, 'Visits the rows one after another.', 'Every row has to be copied.', 'A for-of loop over arr.', 'An index loop works the same.', 'Walking a 2-D input row by row.'),
      N(6, 'Visits each number of the row.', 'Every number has to be copied.', 'A for-of loop over the row.', 'Spreading the row into push would copy it in one call.', 'Walking a 2-D input row by row.'),
      N(7, 'Appends the number to all.', 'The order does not matter yet; the sort fixes it.', 'Array push at the end.', 'Inserting in sorted position would turn this into insertion sort.', 'Collecting values.'),
      N(10, 'Sorts all the numbers in ascending order.', 'The answer is every number in sorted order.', 'The comparator a - b sorts numbers by value, not as text.', 'The default sort compares as text and puts 10 before 9.', 'Sorting a gathered list.'),
      N(11, 'Returns the sorted list.', 'It holds every number exactly once, in order.', 'all after the sort.', 'Returning a copy would cost extra memory for nothing.', 'Finishing a gather-and-sort.'),
    ],
    complexity: { time: 'O(N log N)', space: 'O(N)', reason: 'Sorting N = k² numbers costs O(N log N); the gathered list holds all N of them.' },
  },
  optimal: {
    name: 'Min-heap of the k row heads',
    idea: 'Each row is sorted, so the next number of the answer is always one of the k row heads. Keep those heads in a min-heap of [value, row, place]. Take the root, write it out and replace it with the next number of its row (or with the last heap entry when the row is used up), then sink it. N steps of O(log k).',
    watch: ['r', 'top', 'heap', 'out', 'i', 'p', 'j', 'c'],
    pic: heapPic,
    listing: `function solve({ arr }) {
  const k = arr.length;
  const heap = [];
  const out = [];
  let r = 0;
  let top = null;
  let i = 0;
  let p = 0;
  let j = 0;
  let c = 0;
  for (r = 0; r < k; r++) {
    heap.push([arr[r][0], r, 0]);
    i = heap.length - 1;
    while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) {
      p = (i - 1) >> 1;
      [heap[i], heap[p]] = [heap[p], heap[i]];
      i = p;
    }
  }
  while (heap.length > 0) {
    top = heap[0];
    out.push(top[0]);
    if (top[2] + 1 < arr[top[1]].length) {
      heap[0] = [arr[top[1]][top[2] + 1], top[1], top[2] + 1];
    } else {
      heap[0] = heap[heap.length - 1];
      heap.pop();
    }
    j = 0;
    while (2 * j + 1 < heap.length) {
      c = 2 * j + 1;
      if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
      if (heap[j][0] <= heap[c][0]) break;
      [heap[j], heap[c]] = [heap[c], heap[j]];
      j = c;
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rows, k.', 'The heap starts with one head per row.', 'arr.length read once.', 'Reading arr.length in the loop test works the same.', 'Naming a size used several times.'),
      N(3, 'Creates the empty min-heap of row heads.', 'The smallest remaining head must be found quickly, again and again.', 'Each entry is [value, row, place]; the parent of slot s is (s - 1) >> 1.', 'Scanning all k heads each time costs O(k) per number instead of O(log k).', 'k-way merging with a priority queue.'),
      N(4, 'Creates out, the merged answer.', 'Numbers are written in the order the heap releases them, which is sorted order.', 'An empty array that grows with push.', 'Filling a preallocated array by index works the same.', 'Collecting a merge result.'),
      N(5, 'Declares r, the row being seeded.', 'Declared before the loop so the trace can show it at every step.', 'Set by the seeding for loop.', 'Declaring it in the for header is the usual style.', 'Preparing a loop counter.'),
      N(6, 'Declares top, the entry just taken from the heap.', 'Declared once so the trace can show it.', 'Starts as null; set on every pass of the merge loop.', 'Reading heap[0] repeatedly instead would be harder to follow.', 'Holding the item being processed.'),
      N(7, 'Declares i, the slot used while lifting an entry.', 'Declared once so the trace can show it.', 'Set when a head is pushed.', 'Declaring it inside the loop works the same.', 'Preparing a sift-up index.'),
      N(8, 'Declares p, the parent slot during a lift.', 'Declared once so the trace can show it.', 'Set inside the sift-up loop.', 'Computing the parent inline twice avoids the name.', 'Preparing a sift-up index.'),
      N(9, 'Declares j, the slot used while sinking the root.', 'Declared once so the trace can show it.', 'Set after each number is taken.', 'Declaring it inside the loop works the same.', 'Preparing a sift-down index.'),
      N(10, 'Declares c, the child slot during a sink.', 'Declared once so the trace can show it.', 'Set inside the sift-down loop.', 'Two child names would need more comparisons.', 'Preparing a sift-down index.'),
      N(11, 'Visits each row once to seed the heap.', 'Every row\'s first number is a candidate for the smallest overall.', 'r runs from 0 to k - 1.', 'Heapifying all k heads at once would cost O(k) instead of O(k log k).', 'Seeding a k-way merge.'),
      N(12, 'Adds row r\'s first number to the heap.', 'The entry remembers its row and place so the next number of that row can follow it.', 'Pushes [value, row, place 0] at the end.', 'Storing only the value would lose where to continue.', 'Carrying a back-reference in a heap entry.'),
      N(13, 'Points i at the new entry\'s slot.', 'The lift starts where the entry landed.', 'The last index of the heap.', 'A recursive lift would carry i as an argument.', 'Starting a sift-up.'),
      N(14, 'Lifts while the parent\'s value is larger.', 'A min-heap needs every parent no larger than its children.', 'Compares the value fields [0] of parent and child.', 'Comparing whole entries would compare arrays, not numbers.', 'The loop of a min-heap sift-up.'),
      N(15, 'Finds the parent slot of i.', 'The entry is compared with and swapped toward its parent.', 'A right shift of i - 1 halves it, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(16, 'Swaps the entry with its parent.', 'The smaller value rises toward the root.', 'Array destructuring swaps two slots at once.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(17, 'Moves i up to the parent slot.', 'The entry now sits there and may rise again.', 'i takes the parent index p.', 'Recursing on p would do the same.', 'Advancing a sift-up.'),
      N(20, 'Keeps merging while any row has numbers left.', 'The heap holds exactly one entry per row that is not used up.', 'Stops when the heap is empty, after all N numbers.', 'Counting to N would need the total computed first.', 'The main loop of a k-way merge.'),
      N(21, 'Takes the root entry, the smallest remaining head.', 'No number left anywhere is smaller, because every row is sorted.', 'heap[0] is the minimum of a min-heap.', 'Popping it at once and pushing later would sift twice.', 'Reading the next item of a merge.'),
      N(22, 'Writes its value to the answer.', 'Numbers leave the heap in ascending order.', 'Pushes top[0] onto out.', 'Writing into out[index] works the same with a counter.', 'Emitting merged output.'),
      N(23, 'Checks whether that row has another number.', 'If so, it replaces the taken head; if not, the row drops out.', 'Compares the next place with the row\'s length.', 'Rows here all have k numbers, but checking the length works for any row size.', 'Advancing one source of a merge.'),
      N(24, 'Puts the row\'s next number in the root slot.', 'It is the new head of that row and must compete with the other heads.', 'A fresh entry [value, row, place + 1] overwrites slot 0, then sinks.', 'A pop followed by a push would sift twice instead of once.', 'Replace-top in a heap.'),
      N(26, 'Moves the last entry into the root slot.', 'The row is used up, so its slot must be filled from elsewhere.', 'heap[0] takes the last entry, which then sinks.', 'Shifting every entry left would cost O(k).', 'First step of a heap pop.'),
      N(27, 'Drops the last slot, now a duplicate.', 'Its entry already sits at the root (or the heap is now empty).', 'Array pop removes the final entry.', 'splice at 0 would renumber every slot.', 'Second step of a heap pop.'),
      N(29, 'Starts sinking from the root.', 'The new root may be larger than its children.', 'j is the slot being repaired.', 'A recursive sift-down works the same.', 'Starting a sift-down.'),
      N(30, 'Keeps going while slot j has a left child.', 'A slot without children cannot break the order.', 'The left child of j is 2j + 1.', 'Testing only the right child misses heaps of even size.', 'The loop of a heap sift-down.'),
      N(31, 'Takes the left child as the smaller one for now.', 'The entry must swap with its smaller child.', 'c starts at 2j + 1.', 'Starting from the right child needs the same test mirrored.', 'Choosing a child in sift-down.'),
      N(32, 'Switches to the right child if it exists and is smaller.', 'Swapping with the larger child would put it above a smaller sibling.', 'Checks the right child is inside the heap first, then compares values.', 'Skipping the bounds check reads undefined.', 'Picking the smaller child in a min-heap.'),
      N(33, 'Stops if the entry is no larger than that child.', 'The heap order then holds below this slot.', 'break leaves the sift-down loop.', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(34, 'Swaps the entry with its smaller child.', 'The smaller value rises, restoring the parent rule here.', 'Array destructuring swaps two slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(35, 'Moves j down to the child slot.', 'The entry now sits there and may sink further.', 'j takes the child index c.', 'Recursing on c would do the same.', 'Advancing a sift-down.'),
      N(38, 'Returns the merged list.', 'Every number was emitted exactly once, smallest first.', 'out holds all N = k² numbers.', 'Returning the heap would return nothing useful; it is empty now.', 'Finishing a k-way merge.'),
    ],
    complexity: { time: 'O(N log k)', space: 'O(N + k)', reason: 'Each of the N = k² numbers enters and leaves the heap once, and the heap never holds more than k entries, so each sift is O(log k). The output holds N numbers; the heap k.' },
  },
  teaching: {
    statement: 'You are given k rows of whole numbers, each row holding k numbers in ascending order. Combine all of them into a single list in ascending order and return it. Repeated values appear as many times as they occur.',
    inputFormat: 'arr: k rows, one per line, each with k numbers separated by commas and already sorted from small to large.',
    outputFormat: 'One list holding all k × k numbers in ascending order.',
    intuition: 'Because each row is sorted, the smallest number not yet written must be at the front of some row. So you only ever need to compare the k current row heads. A min-heap of those heads gives the smallest in O(log k), and after taking it you just let that row\'s next number take its place.',
    bruteForce: 'Copy all N = k² numbers into one list and sort it: O(N log N) time, O(N) memory. Merging the rows one into another, two at a time, is a middle step at O(N · k).',
    optimal: 'A min-heap of the k row heads: take the root, emit it, replace it by the next number of its row or drop the row, sink. O(N log k) time, O(N + k) memory including the output.',
    edgeCases: ['k = 1: a single row of one number is already the answer.', 'Rows that overlap fully (all equal numbers) must keep every copy.', 'Negative numbers mixed with positive ones in different rows.', 'One row entirely smaller than another: that row is emptied first and drops out of the heap.'],
    mistakes: ['Storing only values in the heap, then not knowing which row to continue from.', 'Comparing heap entries as whole arrays instead of by their value field.', 'Forgetting to drop a row when its last number has been taken (reading past the end).', 'Sorting with the default sort, which compares numbers as text.'],
    hints: ['Where must the smallest number not yet written be?', 'How many candidates do you really need to compare at each step?', 'After taking a number, which single new candidate appears?'],
    interview: 'Note that N = k² here. Start with gather-and-sort, mention pairwise merging, then the k-way merge with a heap and its O(N log k) cost. The same idea merges k sorted linked lists; divide-and-conquer pairwise merging gives the same bound without a heap.',
  },
  examples: [
    { name: 'Three interleaved rows', raw: { arr: '2, 9, 14\n-1, 6, 20\n3, 4, 11' }, why: 'The heads keep changing rows, so the heap sinks a fresh entry after almost every number; the result is -1, 2, 3, 4, 6, 9, 11, 14, 20.' },
    { name: 'Rows used up at different times', raw: { arr: '30, 31, 32, 33\n-8, -5, 0, 1\n10, 12, 25, 40\n-20, -9, 2, 7' }, why: 'The second and fourth rows run out early; their slots are filled from the end of the heap.' },
    { name: 'k = 1', raw: { arr: '17' }, why: 'The smallest input: one row with one number.' },
    { name: 'Equal values everywhere', raw: { arr: '5, 5\n5, 5' }, why: 'Every copy must be kept; equal values never need a swap.' },
  ],
  generate(rand) {
    const k = randInt(rand, 1, 4);
    const hi = rand() < 0.5 ? 6 : 50;
    const rows = Array.from({ length: k }, () => Array.from({ length: k }, () => randInt(rand, -hi, hi)).sort((a, b) => a - b));
    return { arr: rows.map((r) => r.join(', ')).join('\n') };
  },
});
