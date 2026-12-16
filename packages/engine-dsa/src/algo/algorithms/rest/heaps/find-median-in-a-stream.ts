import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gfg, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the median of the numbers seen so far, once after every new number arrives',
  'arr (the numbers in the order they arrive)',
  'A plain function; the numbers are read one at a time, exactly as a stream would deliver them.',
  'Live statistics: the middle response time, the middle price, the middle score as data keeps coming.',
);

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

function medianPic(v: Vars, input: In): Viz {
  if (!Array.isArray(v['low'])) {
    const row = Array.isArray(v['sorted']) ? nums(v['sorted']) : input.arr;
    const marks: Record<string, number> = {};
    if (typeof v['pos'] === 'number' && v['pos'] <= row.length && row.length > 0) marks['pos'] = Math.min(v['pos'], row.length - 1);
    return arrayViz(row, { marks, highlight: Object.values(marks) });
  }
  const low = nums(v['low']);
  const high = nums(v['high']);
  const heap = Array.isArray(v['heap']) ? nums(v['heap']) : low;
  const highlight: number[] = [];
  for (const key of ['c', 'p']) {
    const at = v[key];
    if (Array.isArray(v['heap']) && typeof at === 'number' && at >= 0 && at < heap.length && !highlight.includes(at)) highlight.push(at);
  }
  const pending = [`low half, max-heap: [${low.join(', ')}]`, `high half, min-heap: [${high.join(', ')}]`];
  if (typeof v['x'] === 'number') pending.push(`arrived: ${S(v['x'])}`);
  return { kind: 'heap', values: [...heap], highlight, pending, output: nums(v['medians']) };
}

export const findMedianInAStream = problem<In, number[]>({
  id: 'find-median-in-a-stream',
  title: 'Find Median in a Stream',
  source: restCredit(231, 'Find Median in a Stream', [
    tufPage('find-median-in-a-stream', 'Find Median in a Stream'),
    gfg('find-median-in-a-stream-1587115620', 'Find median in a stream', 'related'),
  ]),
  family: 'heap',
  catalogueIds: ['t0231'],
  fields: [{ name: 'arr', label: 'Stream of numbers', hint: 'Whole numbers from 1 to 1000, separated by commas, in arrival order. 1 to 10 of them.' }],
  limits: '1–10 numbers, each 1–1000. (The original allows 100,000 numbers up to 10^6 and asks for O(log n) work per number; ten keeps every heap step readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const out: number[] = [];
    for (let k = 1; k <= arr.length; k++) {
      const s = arr.slice(0, k).sort((a, b) => a - b);
      const mid = Math.floor(k / 2);
      out.push(k % 2 === 1 ? (s[mid] ?? 0) : ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2);
    }
    return out;
  },
  format: (o) => o.map((m) => S(m)).join(', '),
  pic: medianPic,
  brute: {
    name: 'Keep a sorted list (insertion)',
    idea: 'Keep every number seen so far in a sorted list. Each new number is slid into its place from the right, and the median is then read straight from the middle of the list. Reading is instant, but each insertion may shift the whole list, so n numbers cost O(n²).',
    watch: ['x', 'pos', 'sorted', 'm', 'medians'],
    listing: `function solve({ arr }) {
  const sorted = [];
  const medians = [];
  let pos = 0;
  let m = 0;
  for (const x of arr) {
    pos = sorted.length;
    while (pos > 0 && sorted[pos - 1] > x) {
      pos--;
    }
    sorted.splice(pos, 0, x);
    m = sorted.length;
    if (m % 2 === 1) {
      medians.push(sorted[(m - 1) / 2]);
    } else {
      medians.push((sorted[m / 2 - 1] + sorted[m / 2]) / 2);
    }
  }
  return medians;
}`,
    notes: [
      header,
      N(2, 'Creates the sorted list of everything seen so far.', 'With the numbers in order, the median is simply the middle entry (or the middle two).', 'Starts empty; every arriving number is inserted in its place.', 'Re-sorting the whole list after each arrival would also work but costs O(n log n) per number.', 'Keeping a collection ordered as items arrive one by one.'),
      N(3, 'Creates the list of answers, one median per arrival.', 'The problem wants the median after every insertion, not just at the end.', 'Each pass of the loop pushes exactly one value here.', 'Printing each median instead of storing it would lose the answer list.', 'Collecting one result per step of a stream.'),
      N(4, 'Declares pos, where the new number will be inserted.', 'Declaring it before the loop keeps it readable on every step of the trace.', 'Starts at 0; each pass resets it to the end of the list.', 'A const inside the loop would work in plain code but is hidden before its first use.', 'Holding a search position across loop passes.'),
      N(5, 'Declares m, the size of the sorted list after an insertion.', 'Odd and even sizes need different median rules, so the size is checked every pass.', 'Starts at 0 and is set from sorted.length after each insert.', 'Reading sorted.length directly each time works too; a name makes the formulas shorter.', 'Naming a quantity that several formulas use.'),
      N(6, 'Takes the next number from the stream.', 'The stream is processed strictly in arrival order, one number at a time.', 'for...of walks arr from the first number to the last.', 'An index loop would also work; the index itself is never needed here.', 'Consuming a stream element by element.'),
      N(7, 'Starts the insertion position at the end of the sorted list.', 'The new number is slid leftwards from the end until it is in order.', 'pos becomes the current length, one past the last entry.', 'A binary search would find the spot in O(log n), but the insert still shifts O(n) entries.', 'The first step of insertion sort for one element.'),
      N(8, 'Checks whether the entry just left of pos is bigger than the new number.', 'A bigger neighbour must stay to the right of x, so x has to move further left.', 'Stops at the front of the list or at the first entry not bigger than x.', 'Using >= would place equal numbers before older ones; either order gives the same median.', 'Scanning for an insertion point in a sorted list.'),
      N(9, 'Moves the insertion position one place to the left.', 'The entry at pos - 1 is bigger than x, so x belongs before it.', 'pos goes down by one.', 'Swapping entries one by one, as insertion sort does, would move the same amount of data.', 'Walking left through a sorted list.'),
      N(11, 'Inserts the new number at its position.', 'Now the list is sorted again and contains every number seen so far.', 'splice(pos, 0, x) shifts the later entries one place right and puts x at pos.', 'push followed by sort would also restore order but does more work.', 'Inserting into an array at an index.'),
      N(12, 'Records the new size of the list.', 'The parity of the size decides which median formula applies.', 'm becomes sorted.length.', 'Counting arrivals with a separate counter gives the same number.', 'Reading a collection\'s size after a change.'),
      N(13, 'Checks whether an odd number of values has been seen.', 'An odd-sized list has one middle entry; an even-sized one has two.', 'm % 2 is 1 for odd sizes.', 'Testing (m & 1) does the same with a bit operation.', 'Splitting the median rule into its two cases.'),
      N(14, 'Records the single middle entry as the median.', 'With m odd, exactly (m - 1) / 2 entries lie on each side of it.', 'Indexes the sorted list at (m - 1) / 2, a whole number because m is odd.', 'Math.floor(m / 2) is the same index written another way.', 'Reading the median of an odd-sized sorted list.'),
      N(16, 'Records the average of the two middle entries as the median.', 'With m even there is no single middle; the median is defined as the mean of the two central values.', 'Adds the entries at m / 2 - 1 and m / 2 and halves the sum.', 'Integer division would drop the .5 the problem expects to keep.', 'Reading the median of an even-sized sorted list.'),
      N(19, 'Returns the list of medians, one per arrival.', 'Every number has been inserted and its median recorded.', 'medians has exactly as many entries as arr.', 'Returning only the last median would answer a different question.', 'Ending a stream computation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n insertions may scan and shift every number already in the list, so the work adds up to about n²/2 moves; the sorted copy holds all n numbers.' },
  },
  optimal: {
    name: 'Two heaps: a max-heap for the low half, a min-heap for the high half',
    idea: 'Split the numbers seen so far into a low half and a high half. The low half lives in a max-heap, so its largest value is on top; the high half lives in a min-heap, so its smallest value is on top. Keep the halves equal in size, or the low half one bigger, and the median is always one or both of the two tops. Each arrival costs one or two heap operations of O(log n).',
    watch: ['x', 'low', 'high', 'heap', 'c', 'p', 'top', 'last', 'medians'],
    listing: `function solve({ arr }) {
  const low = [];
  const high = [];
  const medians = [];
  let x = 0;
  let c = 0;
  let p = 0;
  let top = 0;
  let last = 0;
  function push(heap, x, sign) {
    heap.push(x);
    c = heap.length - 1;
    p = (c - 1) >> 1;
    while (c > 0 && sign * heap[c] < sign * heap[p]) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop(heap, sign) {
    top = heap[0];
    last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      p = 0;
      c = 1;
      while (c < heap.length) {
        if (c + 1 < heap.length && sign * heap[c + 1] < sign * heap[c]) {
          c = c + 1;
        }
        if (sign * heap[p] <= sign * heap[c]) {
          break;
        }
        [heap[c], heap[p]] = [heap[p], heap[c]];
        p = c;
        c = 2 * p + 1;
      }
    }
    return top;
  }
  for (x of arr) {
    if (low.length === 0 || x <= low[0]) {
      push(low, x, -1);
    } else {
      push(high, x, 1);
    }
    if (low.length > high.length + 1) {
      push(high, pop(low, -1), 1);
    } else if (high.length > low.length) {
      push(low, pop(high, 1), -1);
    }
    if (low.length > high.length) {
      medians.push(low[0]);
    } else {
      medians.push((low[0] + high[0]) / 2);
    }
  }
  return medians;
}`,
    notes: [
      header,
      N(2, 'Creates low, a max-heap holding the smaller half of the numbers.', 'The median sits at the top edge of the smaller half, so that edge must be quick to read.', 'An array laid out as a binary heap: the children of index i are at 2i + 1 and 2i + 2, and the largest value is at index 0.', 'A sorted list would also expose the edge but costs O(n) per insertion.', 'Keeping the largest of a changing group on top.'),
      N(3, 'Creates high, a min-heap holding the larger half of the numbers.', 'The bottom edge of the larger half is the other candidate for the median.', 'The same array layout, but the smallest value is at index 0.', 'Storing high as negated numbers in a max-heap would also work, at the cost of readability.', 'Keeping the smallest of a changing group on top.'),
      N(4, 'Creates the list of answers, one median per arrival.', 'The problem asks for the median after every insertion.', 'Each pass of the main loop pushes exactly one value.', 'Printing as we go would lose the answer list the tests compare.', 'Collecting one result per element of a stream.'),
      N(5, 'Declares x, the number that has just arrived.', 'Declaring it before the loop keeps it readable on every step of the trace.', 'Starts at 0; the main loop sets it to each arrival in turn.', 'for (const x of arr) is the usual style; it hides x outside the loop.', 'Declaring loop variables before a traced loop.'),
      N(6, 'Declares c, the child index used by the heap repairs.', 'push and pop share it, so the trace shows it in either one.', 'Starts at 0; push and pop set it before using it.', 'A local let inside each function is the usual style; the trace would lose it outside them.', 'Sharing scratch variables between helper functions.'),
      N(7, 'Declares p, the parent index used by the heap repairs.', 'push and pop share it, so the trace shows it in either one.', 'Starts at 0; push and pop set it before using it.', 'A local let inside each function is the usual style; the trace would lose it outside them.', 'Sharing scratch variables between helper functions.'),
      N(8, 'Declares top, the value pop is about to return.', 'Kept outside pop so the trace can show which number moves between the heaps.', 'Starts at 0; pop overwrites it first thing.', 'A const inside pop is the usual style and works the same.', 'Declaring a helper result where the trace can see it.'),
      N(9, 'Declares last, the value taken from the end of a heap array.', 'Kept outside pop so the trace can show it being moved to the top.', 'Starts at 0; pop overwrites it before use.', 'A const inside pop is the usual style and works the same.', 'Declaring a helper scratch value where the trace can see it.'),
      N(10, 'Declares push, which adds x to a heap and restores heap order.', 'Both heaps need inserts; sign lets one function serve the max-heap and the min-heap.', 'sign is 1 for the min-heap and -1 for the max-heap: multiplying by -1 flips every comparison.', 'Two separate functions would repeat the same lines with < and > swapped.', 'Writing one heap routine for both orders.'),
      N(11, 'Puts the new value in the first free slot at the bottom of the heap.', 'The array shape stays a complete binary tree; only the order may now be broken.', 'push appends x at index heap.length - 1.', 'Inserting at the top would break the shape and need far more repair work.', 'The first half of a heap insert.'),
      N(12, 'Sets c to the index of the value that just arrived.', 'This value may be out of order with its parent, so it is tracked as it climbs.', 'c is the last index of the array.', 'Tracking the value instead of its index would not tell us where to swap.', 'Starting a sift-up.'),
      N(13, 'Sets p to the index of c\'s parent.', 'Heap order only compares a node with its parent during sift-up.', '(c - 1) >> 1 halves c - 1 and drops the remainder: the parent index.', 'Math.floor((c - 1) / 2) is the same index written with division.', 'Finding a parent in an array-based heap.'),
      N(14, 'Checks whether the new value should rise above its parent.', 'Heap order says a parent must come first (larger in low, smaller in high); if it does not, they swap.', 'c > 0 stops at the root; multiplying both sides by sign turns "<" into ">" for the max-heap.', 'Comparing without sign would need two different loops.', 'The test of every sift-up step.'),
      N(15, 'Swaps the value with its parent.', 'The child should come first, so it moves up one level.', 'Destructuring assigns both cells at once without a temporary variable.', 'A temp variable swap takes three lines but is just as correct.', 'Moving an element one level up in a heap.'),
      N(16, 'Follows the value to its new position, the parent\'s old index.', 'The value may still be out of order with its new parent.', 'c takes the value of p.', 'Restarting from the bottom would repeat comparisons already settled.', 'Climbing a heap path.'),
      N(17, 'Recomputes the parent of the new position.', 'The next comparison is one level higher.', 'Same formula, (c - 1) >> 1; at the root it gives -1, but c > 0 stops the loop first.', 'Computing it in the loop condition would hide it from the trace.', 'Climbing a heap path.'),
      N(20, 'Declares pop, which removes and returns the top of a heap.', 'Rebalancing moves the top of one heap into the other.', 'sign again picks max-heap (-1) or min-heap (1) behaviour.', 'Two separate pop functions would duplicate every line.', 'Writing one heap routine for both orders.'),
      N(21, 'Saves the top value, the one being removed.', 'It is the answer of pop and must be kept before the array changes.', 'heap[0] is the largest (low) or smallest (high) value.', 'Shifting from the front would break the array\'s tree shape.', 'The first step of a heap removal.'),
      N(22, 'Removes the last value from the array.', 'The last slot is the only one that can be removed without breaking the tree shape.', 'pop() shortens the array by one and returns the old last value.', 'Removing index 0 directly would shift every other index.', 'Taking the bottom-right leaf of a heap.'),
      N(23, 'Checks whether anything is left in the heap.', 'If the heap had one value, it is now empty and there is nothing to repair.', 'Compares heap.length with 0.', 'Skipping the check would put undefined at index 0 of an empty heap.', 'Guarding a heap repair.'),
      N(24, 'Moves the old last value into the vacant top slot.', 'The shape is complete again; only the order at the top may be wrong.', 'heap[0] is overwritten with last.', 'Leaving a hole at the top would break the tree shape.', 'The second step of a heap removal.'),
      N(25, 'Starts p at the root, where the moved value now sits.', 'The moved value must sink until both its children come after it.', 'p is set to index 0, the root.', 'Sinking from the bottom would be a different, slower repair.', 'Starting a sift-down.'),
      N(26, 'Sets c to the root\'s left child.', 'A node is compared with its children during sift-down.', 'The left child of index p is 2p + 1, which is 1 for the root.', 'Computing it inside the loop condition would hide it from the trace.', 'Finding a child in an array-based heap.'),
      N(27, 'Keeps sinking while the current node has at least a left child.', 'A node with no children is a leaf and is always in order.', 'Compares c with the heap length.', 'Looping forever with a break at the leaves works too but hides the stop rule.', 'The loop of a sift-down.'),
      N(28, 'Checks whether the right child exists and comes before the left one.', 'The node must be compared with the child that should be on top, the better of the two.', 'c + 1 is the right child; sign flips the comparison for the max-heap.', 'Swapping with the wrong child would break order between the two siblings.', 'Choosing a child during sift-down.'),
      N(29, 'Picks the right child as the one to compare with.', 'It should come first between the two children.', 'c becomes c + 1.', 'Keeping the left child here would let the swap place a worse value above a better one.', 'Choosing a child during sift-down.'),
      N(31, 'Checks whether the node already comes before its better child.', 'Then heap order holds below this node and the repair is finished.', 'sign * heap[p] <= sign * heap[c] means the parent is not worse than the child.', 'Using < would also stop correctly but would swap equal values for nothing.', 'The stop test of a sift-down.'),
      N(32, 'Stops sinking the moved value.', 'Order is already correct from here down.', 'break leaves the while loop.', 'Continuing would only make useless comparisons.', 'Ending a sift-down early.'),
      N(34, 'Swaps the node with its better child.', 'The child should be above, so the moved value sinks one level.', 'Destructuring swaps both cells at once.', 'A temporary variable would do the same in three lines.', 'Moving an element one level down in a heap.'),
      N(35, 'Follows the sinking value to its new index.', 'It may still be out of order with its new children.', 'p takes the value of c.', 'Restarting from the root would repeat comparisons already settled.', 'Descending a heap path.'),
      N(36, 'Sets c to the left child of the new position.', 'The next comparison is one level lower.', '2p + 1 is the left child.', 'Starting with the right child would need the same pick-the-better test anyway.', 'Descending a heap path.'),
      N(39, 'Returns the value that was on top.', 'The caller moves it to the other heap.', 'top was saved before the array changed.', 'Returning heap[0] now would give the new top, not the removed one.', 'Finishing a heap removal.'),
      N(41, 'Takes the next number from the stream.', 'Each arrival is placed, the halves are balanced, and the median is read.', 'for...of walks arr in arrival order.', 'Reading all numbers first would make this an offline problem.', 'Consuming a stream element by element.'),
      N(42, 'Checks whether the number belongs to the low half.', 'Anything not above the low half\'s largest value belongs there; an empty low half takes the first number.', 'Compares x with low[0], the top of the max-heap.', 'Comparing with high[0] instead works too, with the empty case on the other side.', 'Routing a new element to the correct half.'),
      N(43, 'Adds the number to the low half (max-heap, sign -1).', 'It is not larger than the low half\'s maximum, so it is a low number.', 'Calls push with sign -1 so larger values rise.', 'Pushing everything into low and fixing it later would need more moves.', 'Inserting into a max-heap.'),
      N(45, 'Adds the number to the high half (min-heap, sign 1).', 'It is larger than every low number, so it belongs with the high ones.', 'Calls push with sign 1 so smaller values rise.', 'Putting it in low would break the rule that every low number is at most every high number.', 'Inserting into a min-heap.'),
      N(47, 'Checks whether low has grown two bigger than high.', 'The halves may differ by at most one, with low allowed the extra number.', 'Compares low.length with high.length + 1.', 'Allowing high to hold the extra number is an equally valid convention.', 'Detecting an imbalance between two heaps.'),
      N(48, 'Moves low\'s largest number into high.', 'That number is the smallest candidate for the high half, so the order between halves stays right.', 'pop removes low\'s top; push puts it into high.', 'Moving any other number would break the rule between the halves.', 'Rebalancing two heaps.'),
      N(49, 'Checks whether high has become bigger than low.', 'low must hold the extra number when the count is odd.', 'Compares the two lengths; this branch runs only when the first test failed.', 'Letting high be bigger would change which top is the odd median.', 'Detecting the other imbalance.'),
      N(50, 'Moves high\'s smallest number into low.', 'It is the largest candidate for the low half, so the halves stay ordered.', 'pop removes high\'s top; push puts it into low.', 'Moving a different number would mix the halves.', 'Rebalancing two heaps.'),
      N(52, 'Checks whether an odd number of values has been seen.', 'Then low holds one extra number, and its top is the exact middle.', 'Compares the two heap sizes.', 'Counting arrivals with an index gives the same parity.', 'Choosing between the odd and even median rules.'),
      N(53, 'Records low\'s top as the median.', 'Half the other numbers are below or equal to it and half above.', 'low[0] is the largest of the low half.', 'Reading high[0] here would give the number just after the middle.', 'Reading an odd-count median from two heaps.'),
      N(55, 'Records the average of the two tops as the median.', 'With an even count the median is the mean of the two central values, one on top of each heap.', 'Adds low[0] and high[0] and halves the sum.', 'Integer division would drop a .5 the answer needs.', 'Reading an even-count median from two heaps.'),
      N(58, 'Returns the list of medians, one per arrival.', 'Every number has been placed and its median recorded.', 'medians has one entry per number in arr.', 'Returning just the final median would answer a different question.', 'Ending a stream computation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each arrival does at most three heap operations, each walking one path of height log n; the two heaps together store all n numbers.' },
  },
  teaching: {
    statement: 'Numbers arrive one at a time. After each arrival, report the median of all the numbers received so far: the middle value when the count is odd, or the average of the two middle values when it is even. Return the list of these medians in arrival order.',
    inputFormat: 'arr: whole numbers separated by commas, in the order they arrive.',
    outputFormat: 'The medians after each arrival, separated by commas; an even count can give a value ending in .5.',
    intuition: 'The median only depends on the boundary between the smaller half and the larger half. A max-heap shows the top of the small half and a min-heap shows the bottom of the large half, so if the two halves stay balanced, the median is always visible at the tops.',
    bruteForce: 'Keep a sorted list and insert each arrival in its place, then read the middle: O(n) per arrival, O(n²) in total.',
    optimal: 'Two heaps holding the low and high halves, rebalanced after every arrival so their sizes differ by at most one: O(log n) per arrival, O(n log n) in total, O(n) memory.',
    edgeCases: ['A single number → its median is itself.', 'Repeated values → they can sit on both sides of the boundary without harm.', 'Numbers arriving in increasing order → each new one lands in high and the halves must be rebalanced often.', 'An even count → the median is an average and may end in .5.'],
    mistakes: ['Using integer division for the even case and losing the .5.', 'Forgetting to rebalance, so the tops no longer straddle the middle.', 'Putting the new number into the wrong heap without comparing with the low top first.'],
    hints: ['Which numbers can be the median? Only those right at the boundary between the lower and the upper half.', 'Which structure keeps the largest of a group on top, and which keeps the smallest?'],
    interview: 'State the two-heap invariant out loud: every low number ≤ every high number, and size(low) − size(high) is 0 or 1. Mention the follow-ups: with values in a small range, counting buckets answer in O(range); with deletions, use balanced trees or lazy deletion.',
  },
  examples: [
    { name: 'Mixed arrivals', raw: { arr: '41, 7, 29, 63, 15, 88, 3, 52' }, why: 'Numbers land on both sides, the halves are rebalanced both ways, and both median rules appear.' },
    { name: 'Rising stream', raw: { arr: '2, 4, 6, 8, 10, 12, 14' }, why: 'Every new number is the largest so far, so high keeps overflowing and its top moves back into low.' },
    { name: 'Falling stream', raw: { arr: '90, 80, 70, 60, 50, 40, 30, 20, 10' }, why: 'Every new number is the smallest so far, so low overflows and its largest value is moved into high many times.' },
    { name: 'One number', raw: { arr: '500' }, why: 'The smallest stream: the median of one value is the value itself.' },
    { name: 'Repeats', raw: { arr: '5, 5, 9, 5, 1, 9' }, why: 'Equal values sit on both sides of the boundary and the medians repeat.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 10 : 1000;
    return { arr: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
