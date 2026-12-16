import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, nums, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the median of the numbers: the middle value of the sorted order, or the average of the two middle values when the count is even',
  'arr',
  'A plain function is enough; the input is only read, never changed.',
  'Summary statistics: the "typical" value that one extreme number cannot drag away.',
);

function heapPic(v: Vars): Viz {
  const heap = nums(v['heap']);
  const highlight: number[] = [];
  for (const key of ['i', 'p', 'j', 'c']) {
    const at = v[key];
    if (typeof at === 'number' && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  return {
    kind: 'heap',
    values: heap,
    highlight,
    pending: [`keeps the ${S(typeof v['keep'] === 'number' ? v['keep'] : 0)} smallest`, ...(typeof v['v'] === 'number' ? [`visiting ${S(v['v'])}`] : [])],
    output: [],
  };
}

export const findMedianOfAnUnsortedArray = problem<In, number>({
  id: 'find-median-of-an-unsorted-array',
  title: 'Find Median of an Unsorted Array',
  source: restCredit(757, 'Find Median of an Unsorted Array', [
    page('TakeUForward practice page: "Find Median of an Unsorted Array"', 'https://takeuforward.org/practice/dsa/find-median-of-an-unsorted-array'),
  ]),
  family: 'heap',
  catalogueIds: ['t0757'],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from -50 to 50, separated by commas, in any order. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from -50 to 50. (The original allows 10^5 numbers between -10^6 and 10^6; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: -50, hi: 50 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const s = [...arr].sort((x, y) => x - y);
    const n = s.length;
    return n % 2 === 1 ? (s[(n - 1) / 2] ?? 0) : ((s[n / 2 - 1] ?? 0) + (s[n / 2] ?? 0)) / 2;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.arr.length) marks['i'] = v['i'];
    if (typeof v['j'] === 'number' && v['j'] < input.arr.length) marks['j'] = v['j'];
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Count the rank of every value',
    idea: 'The median sits at sorted position (n - 1) / 2, or between positions n/2 - 1 and n/2. For each value, count how many values are smaller and how many are equal: that range of sorted positions is where its copies would land. The values whose range covers the middle positions are the answer. O(n²) comparisons, no sorting.',
    watch: ['i', 'j', 'less', 'same', 'a', 'b', 'lo', 'hi'],
    listing: `function solve({ arr }) {
  const n = arr.length;
  const lo = (n - 1) >> 1;
  const hi = n >> 1;
  let a = 0;
  let b = 0;
  let i = 0;
  let j = 0;
  let less = 0;
  let same = 0;
  for (i = 0; i < n; i++) {
    less = 0;
    same = 0;
    for (j = 0; j < n; j++) {
      if (arr[j] < arr[i]) less++;
      if (arr[j] === arr[i]) same++;
    }
    if (less <= lo && lo < less + same) a = arr[i];
    if (less <= hi && hi < less + same) b = arr[i];
  }
  return (a + b) / 2;
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers, n.', 'The middle positions depend only on n.', 'arr.length read once.', 'Reading arr.length in every loop test works the same.', 'Naming a size used several times.'),
      N(3, 'Works out the lower middle position, lo.', 'For odd n it is the exact middle; for even n it is the left of the two middles.', '(n - 1) >> 1 halves n - 1, rounding down.', 'Math.floor((n - 1) / 2) gives the same number.', 'Locating a median by sorted position.'),
      N(4, 'Works out the upper middle position, hi.', 'For odd n it equals lo; for even n it is the right middle.', 'n >> 1 halves n, rounding down.', 'Handling odd and even with separate code paths also works.', 'Locating a median by sorted position.'),
      N(5, 'Prepares a, the value at position lo.', 'It is found during the scan below.', 'Starts at 0 and is overwritten once.', 'Starting at undefined would need care in the final average.', 'Holding a search result.'),
      N(6, 'Prepares b, the value at position hi.', 'For odd n it ends equal to a, so their average is a itself.', 'Starts at 0 and is overwritten once.', 'A separate odd branch could skip b entirely.', 'Holding a search result.'),
      N(7, 'Declares i, the value being ranked.', 'Declared before the loop so the trace can show it at every step.', 'Set by the outer for loop.', 'Declaring it in the for header is the usual style.', 'Preparing a loop counter.'),
      N(8, 'Declares j, the value compared against arr[i].', 'Declared before the loop so the trace can show it at every step.', 'Set by the inner for loop.', 'Declaring it in the for header is the usual style.', 'Preparing a loop counter.'),
      N(9, 'Declares less, how many values are smaller than arr[i].', 'That count is the first sorted position arr[i] could take.', 'Reset for every i.', 'Counting larger values instead works from the other end.', 'Preparing a counter.'),
      N(10, 'Declares same, how many values equal arr[i].', 'Equal values share a run of positions, so the run length matters.', 'Reset for every i; it includes arr[i] itself.', 'Ignoring duplicates would miss the middle when values repeat.', 'Preparing a counter.'),
      N(11, 'Picks each value in turn to rank it.', 'Any value might be the one at a middle position.', 'i runs over every index.', 'Stopping once a and b are both found would save a little work.', 'The outer loop of an all-pairs count.'),
      N(12, 'Resets the smaller-than count.', 'Each value is ranked from scratch.', 'A plain assignment of 0.', 'A fresh variable per pass works too.', 'Starting a fresh tally.'),
      N(13, 'Resets the equal count.', 'Each value is ranked from scratch.', 'A plain assignment of 0.', 'A fresh variable per pass works too.', 'Starting a fresh tally.'),
      N(14, 'Compares arr[i] with every value, including itself.', 'The rank needs all n comparisons.', 'j runs over every index.', 'Sorting once instead would make each rank a lookup.', 'The inner loop of an all-pairs count.'),
      N(15, 'Counts arr[j] if it is smaller than arr[i].', 'Each smaller value pushes arr[i] one position to the right in sorted order.', 'less grows by one when the test holds.', 'Using <= would mix equal values into the smaller count.', 'Computing a rank by counting.'),
      N(16, 'Counts arr[j] if it equals arr[i].', 'Equal values occupy a block of positions starting at less.', 'same grows by one when the test holds.', 'A frequency map would count duplicates in one pass.', 'Handling ties in a rank.'),
      N(18, 'Takes arr[i] as a if its block of positions covers lo.', 'The block runs from less up to less + same - 1 in the sorted order.', 'Both ends of the block are checked against lo.', 'Testing only less === lo would fail when a repeated value covers lo.', 'Selecting by rank.'),
      N(19, 'Takes arr[i] as b if its block covers hi.', 'For odd n this picks the same value as a.', 'Both ends of the block are checked against hi.', 'Testing only less === hi would fail with duplicates.', 'Selecting by rank.'),
      N(21, 'Returns the average of the two middle values.', 'For odd n, a and b are equal, so the average is the middle value itself.', 'Division by 2 can give a .5 result, as the median allows.', 'Integer division would drop the half.', 'Combining the two middles of a median.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every value is compared with every value, n × n comparisons; only a few counters are stored.' },
  },
  optimal: {
    name: 'Max-heap of the smallest half',
    idea: 'Keep a max-heap holding the n/2 + 1 smallest values seen so far (rounded down). A new value smaller than the heap top replaces it. At the end the top is the upper middle value, and for an even count the larger child of the root is the lower middle.',
    watch: ['v', 'keep', 'heap', 'i', 'p', 'j', 'c', 'second'],
    pic: heapPic,
    listing: `function solve({ arr }) {
  const n = arr.length;
  const keep = (n >> 1) + 1;
  const heap = [];
  let v = 0;
  let i = 0;
  let p = 0;
  let j = 0;
  let c = 0;
  for (v of arr) {
    if (heap.length < keep) {
      heap.push(v);
      i = heap.length - 1;
      while (i > 0 && heap[(i - 1) >> 1] < heap[i]) {
        p = (i - 1) >> 1;
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      }
    } else if (v < heap[0]) {
      heap[0] = v;
      j = 0;
      while (2 * j + 1 < heap.length) {
        c = 2 * j + 1;
        if (c + 1 < heap.length && heap[c + 1] > heap[c]) c++;
        if (heap[j] >= heap[c]) break;
        [heap[j], heap[c]] = [heap[c], heap[j]];
        j = c;
      }
    }
  }
  if (n % 2 === 1) return heap[0];
  const second = heap.length === 2 ? heap[1] : Math.max(heap[1], heap[2]);
  return (heap[0] + second) / 2;
}`,
    notes: [
      header,
      N(2, 'Stores the count of numbers, n.', 'The heap size and the odd/even rule both depend on n.', 'arr.length read once.', 'Reading arr.length each time works the same.', 'Naming a size used several times.'),
      N(3, 'Decides how many of the smallest values to keep.', 'With the floor(n/2) + 1 smallest kept, the largest of them sits at the upper middle position.', '(n >> 1) + 1 is half of n rounded down, plus one.', 'Keeping all n values in a heap would cost more memory for nothing.', 'Bounding a heap to the k smallest values.'),
      N(4, 'Creates the empty max-heap.', 'Its top is the largest of the kept values, the one a smaller newcomer should push out.', 'A plain array laid out as a binary heap: the parent of slot s is (s - 1) >> 1.', 'A sorted array would cost O(k) per insert.', 'Keeping the k smallest of a stream.'),
      N(5, 'Declares v, the value being visited.', 'Declared before the loop so the trace can show it at every step.', 'The for-of loop below assigns each value to it.', 'const v in the loop header is the usual style.', 'Preparing a loop variable.'),
      N(6, 'Declares i, the slot used while lifting a value.', 'Declared once so the trace can show it.', 'Set when a value is pushed.', 'Declaring it inside the branch works the same.', 'Preparing a sift-up index.'),
      N(7, 'Declares p, the parent slot during a lift.', 'Declared once so the trace can show it.', 'Set inside the sift-up loop.', 'Computing the parent inline twice avoids the name.', 'Preparing a sift-up index.'),
      N(8, 'Declares j, the slot used while sinking the root.', 'Declared once so the trace can show it.', 'Set when the top is replaced.', 'Declaring it inside the branch works the same.', 'Preparing a sift-down index.'),
      N(9, 'Declares c, the child slot during a sink.', 'Declared once so the trace can show it.', 'Set inside the sift-down loop.', 'Two child names would need more comparisons.', 'Preparing a sift-down index.'),
      N(10, 'Visits every value once, in any order.', 'The median does not depend on the order, so one pass is enough.', 'A for-of loop over arr.', 'An index loop works too; the index is never needed.', 'A single pass over a list.'),
      N(11, 'Checks whether the heap still has room.', 'The first keep values are all taken in without question.', 'Compares the heap size with keep.', 'Filling with the first keep values via a bulk heapify would be O(k) instead.', 'Filling a bounded heap.'),
      N(12, 'Adds v at the end of the heap.', 'It is one of the smallest values so far, since few have been seen.', 'Array push, then the value is lifted.', 'Inserting into sorted position would shift many values.', 'First step of a heap insert.'),
      N(13, 'Points i at the new value\'s slot.', 'The lift starts where the value landed.', 'The last index of the heap.', 'A recursive lift would carry i as an argument.', 'Starting a sift-up.'),
      N(14, 'Lifts while the parent is smaller than this value.', 'A max-heap needs every parent at least as large as its children.', 'Stops at the root or once the parent is big enough.', 'Using <= would swap equal values for nothing.', 'The loop of a max-heap sift-up.'),
      N(15, 'Finds the parent slot of i.', 'The value is compared with and swapped toward its parent.', 'A right shift of i - 1 halves it, rounding down.', 'Math.floor((i - 1) / 2) gives the same index.', 'Navigating an array-shaped heap.'),
      N(16, 'Swaps the value with its parent.', 'The larger value rises toward the root.', 'Array destructuring swaps two slots at once.', 'A temporary variable does the same in three lines.', 'One step of sift-up.'),
      N(17, 'Moves i up to the parent slot.', 'The value now sits there and may rise again.', 'i takes the parent index p.', 'Recursing on p would do the same.', 'Advancing a sift-up.'),
      N(19, 'Checks whether v is smaller than the largest kept value.', 'Then v belongs among the smallest values and the top does not.', 'Reached only when the heap is full; compares v with heap[0].', 'Using <= would swap in an equal value for no change.', 'Keeping the k smallest of a stream.'),
      N(20, 'Replaces the top with v.', 'The old top is no longer among the smallest keep values.', 'Overwrites heap[0]; v must now sink to its place.', 'A pop followed by a push does the same with two sifts.', 'Replace-top on a bounded heap.'),
      N(21, 'Starts sinking from the root.', 'The new root may be smaller than its children.', 'j is the slot being repaired.', 'A recursive sift-down works the same.', 'Starting a sift-down.'),
      N(22, 'Keeps going while slot j has a left child.', 'A slot without children cannot break the order.', 'The left child of j is 2j + 1.', 'Testing only the right child misses heaps of even size.', 'The loop of a heap sift-down.'),
      N(23, 'Takes the left child as the larger one for now.', 'The value must swap with its larger child.', 'c starts at 2j + 1.', 'Starting from the right child needs the same test mirrored.', 'Choosing a child in sift-down.'),
      N(24, 'Switches to the right child if it exists and is larger.', 'Swapping with the smaller child would put it above a larger sibling.', 'Checks the right child is inside the heap first.', 'Skipping the bounds check compares with undefined.', 'Picking the larger child in a max-heap.'),
      N(25, 'Stops if the value is at least as large as that child.', 'The heap order then holds below this slot.', 'break leaves the sift-down loop.', 'Continuing would swap equal values for nothing.', 'The stopping test of sift-down.'),
      N(26, 'Swaps the value with its larger child.', 'The larger value rises, restoring the parent rule here.', 'Array destructuring swaps two slots.', 'A temporary variable works the same way.', 'One step of sift-down.'),
      N(27, 'Moves j down to the child slot.', 'The value now sits there and may sink further.', 'j takes the child index c.', 'Recursing on c would do the same.', 'Advancing a sift-down.'),
      N(31, 'Returns the top at once when the count is odd.', 'The heap holds the (n + 1)/2 smallest values, so its largest is the exact middle.', 'n % 2 === 1 tests for an odd count.', 'Averaging the top with itself gives the same number in a roundabout way.', 'Reading a median from a bounded heap.'),
      N(32, 'Finds the second largest kept value, the lower middle.', 'With n/2 + 1 values kept, the top is the upper middle and the next largest is the lower one.', 'In a max-heap the second largest is one of the root\'s children; with two values there is only one child.', 'Popping the top and reading the new top would also work, at O(log n).', 'Reading the runner-up of a max-heap.'),
      N(33, 'Returns the average of the two middle values.', 'An even count has two middles, and the median is their mean.', 'Division by 2 can give a .5 result.', 'Integer division would drop the half.', 'Combining the two middles of a median.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n values costs at most one sift of O(log n) in a heap of about n/2 values, which is also the memory used. (Quickselect reaches O(n) on average without a heap.)' },
  },
  teaching: {
    statement: 'Given a list of whole numbers in no particular order, return its median. Imagine the list sorted: with an odd count the median is the single middle value; with an even count it is the average of the two middle values, which may end in .5.',
    inputFormat: 'arr: a list of whole numbers, in any order; repeats and negative values are allowed.',
    outputFormat: 'One number: the median, written as a whole number when it is one and with .5 otherwise.',
    intuition: 'Only the values up to the middle matter. If you hold the smallest half (plus one) of the values, its largest member is the upper middle of the whole list, and its second largest is the lower middle. A max-heap holds such a group and can swap out its largest member cheaply when a smaller value turns up.',
    bruteForce: 'For each value count how many values are smaller and equal; that gives the block of sorted positions it occupies, so the values covering the middle positions are found in O(n²) time. Sorting a copy and reading the middle is the familiar O(n log n) step up.',
    optimal: 'Keep a max-heap of the floor(n/2) + 1 smallest values: O(n log n) time, O(n) memory. Quickselect gets O(n) on average if a heap is not required.',
    edgeCases: ['A single value: it is its own median.', 'Two values: the median is their average, which may end in .5.', 'Repeated values around the middle: several equal values can share the middle positions.', 'Negative values: averages like -2.5 must keep their sign.'],
    mistakes: ['Returning the lower middle for an even count instead of the average of both middles.', 'Using integer division, which drops the .5.', 'Sorting with the default sort, which compares numbers as text (10 comes before 9).', 'Keeping n/2 values instead of n/2 + 1, which leaves the upper middle out of the heap.'],
    hints: ['Which values do you actually need in order to know the middle ones?', 'If you hold the smallest half, where in that group is the median?', 'In a max-heap, where can the second largest value be?'],
    interview: 'Confirm the even-count rule (average of the two middles) and the output type. Start with sort-and-pick, then offer the bounded max-heap, and mention quickselect for O(n) average time and median-of-medians for a guaranteed O(n).',
  },
  examples: [
    { name: 'Odd count', raw: { arr: '7, -3, 12, 5, 0' }, why: 'Sorted it reads -3, 0, 5, 7, 12, so the median is the single middle value 5. The heap keeps the 3 smallest: 12 gets in early, then 5 and 0 push out the larger tops.' },
    { name: 'Even count with a half', raw: { arr: '4, -6, 9, 1, 15, -2, 3, 11' }, why: 'Sorted: -6, -2, 1, 3, 4, 9, 11, 15. The middles are 3 and 4, so the median is 3.5; smaller late values replace larger ones at the top.' },
    { name: 'Two values', raw: { arr: '8, 2' }, why: 'The root has only one child, so the second middle is read directly; (8 + 2) / 2 = 5.' },
    { name: 'One negative value', raw: { arr: '-42' }, why: 'The smallest input: a single value is its own median.' },
    { name: 'Repeats around the middle', raw: { arr: '5, 5, 1, 5' }, why: 'Sorted: 1, 5, 5, 5. Equal values share the middle positions, so the median is 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 50;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { arr: values.join(', ') };
  },
});
