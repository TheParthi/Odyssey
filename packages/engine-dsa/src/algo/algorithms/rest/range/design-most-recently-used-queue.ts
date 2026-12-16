import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly n: number;
  readonly fetches: number[];
}

type Out = number[];

const header = solveNote(
  'builds one MRUQueue holding 1 to n, makes every fetch call in order and returns the value each call gave back',
  'n and fetches',
  'solve stands in for the judge of a design problem: it builds the object once and calls fetch line by line.',
  'Design questions where an object is built once and then asked many questions that also change it.',
);

/** The queue after the first `count` fetches, computed directly. */
function replay(input: In, count: number): number[] {
  const q = Array.from({ length: input.n }, (_, i) => i + 1);
  for (const k of input.fetches.slice(0, count)) {
    const [v] = q.splice(k - 1, 1);
    if (v !== undefined) q.push(v);
  }
  return q;
}

/** Slots (0-based, slot 1 → index 0) the Fenwick tree counts as removed. */
function removedSlots(tree: ReadonlyArray<number>, slots: number): number[] {
  const pre = (i: number): number => {
    let s = 0;
    for (let j = i; j > 0; j -= j & -j) s += tree[j] ?? 0;
    return s;
  };
  const out: number[] = [];
  for (let i = 1; i <= slots; i++) if (pre(i) - pre(i - 1) > 0) out.push(i - 1);
  return out;
}

function driverPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const done = Array.isArray(v['results']) ? v['results'].length : 0;
  return arrayViz(replay(input, done), {});
}

/** Notes for the driver lines 1–7 shared by both approaches. */
function driverNotes(): LineNote[] {
  return [
    header,
    N(2, 'Builds the MRUQueue holding 1, 2, …, n.', 'The judge creates the object once; every fetch works on the state it keeps.', 'new runs the constructor with n, which lays the numbers out in order.', 'Rebuilding the queue for every call would forget the earlier moves.', 'The first call of every design problem.'),
    N(3, 'Starts the list of answers, one per fetch.', 'The output is what each fetch returned, in the order the calls were made.', 'An empty array that grows by one value per call.', 'Printing each answer separately would lose the single list the judge compares.', 'Collecting the outputs of a sequence of calls.'),
    N(4, 'Takes the next position k from the list of calls.', 'Calls must run in order because each one moves an element and changes later positions.', 'A for…of loop over fetches; k is a 1-based position in the current queue.', 'Sorting or grouping the calls would give different answers.', 'Replaying a scripted sequence of method calls.'),
    N(5, 'Calls fetch(k) and records the value it returns.', 'fetch both answers (the k-th value) and changes the queue (moves it to the back).', 'The returned number is pushed onto results.', 'Reading the k-th value outside the class would skip the move.', 'Calling a method that queries and updates at once.'),
    N(7, 'Returns the value of every fetch, in call order.', 'All calls have run, so the list is complete.', 'results holds one number per fetch call.', 'Returning the final queue instead would answer a different question.', 'The end of a design-problem driver.'),
  ];
}

function classNote(choice: string): LineNote {
  return N(9, 'Declares the MRUQueue class before solve runs.', 'The problem asks for a class with a constructor and a fetch method.', 'The class body holds only methods; every field is set in the constructor.', choice, 'Design problems where state must survive between calls.');
}

const DRIVER = `function solve({ n, fetches }) {
  const queue = new MRUQueue(n);
  const results = [];
  for (const k of fetches) {
    results.push(queue.fetch(k));
  }
  return results;
}
`;

export const designMostRecentlyUsedQueue = problem<In, Out>({
  id: 'design-most-recently-used-queue',
  title: 'Design Most Recently Used Queue',
  source: restCredit(457, 'Design Most Recently Used Queue', [
    page('TakeUForward practice page: "Design Most Recently Used Queue"', 'https://takeuforward.org/practice/dsa/design-most-recently-used-queue'),
    doocs(1756, 'Design Most Recently Used Queue'),
    leetcode('design-most-recently-used-queue', 1756, 'Design Most Recently Used Queue'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0457'],
  fields: [
    { name: 'n', label: 'Queue size n', hint: 'A whole number from 1 to 8. The queue starts as 1, 2, …, n.' },
    { name: 'fetches', label: 'fetch calls (k values)', hint: '1 to 6 whole numbers, each from 1 to n, separated by commas: fetch(k) for each, in order.' },
  ],
  limits: 'n from 1 to 8; 1–6 fetch calls, each k from 1 to n. (The original allows n up to 2000 and 2000 calls; eight keeps every slot visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    const f = intList(raw['fetches'], 'fetches', { min: 1, max: 6, lo: 1, hi: 8 });
    if (!f.ok) return f;
    const bad = f.input.find((k) => k > n.input);
    if (bad !== undefined) return err('fetches', `fetch(${S(bad)}) asks for a position past the end of a queue of ${S(n.input)} values.`);
    return { ok: true, input: { n: n.input, fetches: f.input } };
  },
  oracle({ n, fetches }) {
    let q = Array.from({ length: n }, (_, i) => i + 1);
    return fetches.map((k) => {
      const v = q[k - 1] ?? -1;
      q = [...q.slice(0, k - 1), ...q.slice(k), v];
      return v;
    });
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['this.items'])) {
      const items = v['this.items'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < items.length && typeof v['value'] === 'number') marks['i'] = v['i'];
      return arrayViz(items, { marks, highlight: Object.values(marks) });
    }
    return driverPic(v, input);
  },
  brute: {
    name: 'Shift everything after position k',
    idea: 'Keep the queue as a plain array. To fetch the k-th value, remember it, slide every later value one place to the left, and drop the remembered value into the last slot. Simple, but one call can move all n values.',
    watch: ['k', 'i', 'value', 'results', 'this.items'],
    listing: `${DRIVER}class MRUQueue {
  constructor(n) {
    this.items = [];
    for (let i = 1; i <= n; i++) {
      this.items.push(i);
    }
  }
  fetch(k) {
    const value = this.items[k - 1];
    for (let i = k - 1; i < this.items.length - 1; i++) {
      this.items[i] = this.items[i + 1];
    }
    this.items[this.items.length - 1] = value;
    return value;
  }
}`,
    notes: [
      ...driverNotes(),
      classNote('A bare array with a helper function would work too, but the problem asks for a class.'),
      N(10, 'Starts the constructor with the queue size n.', 'The object must lay out 1 to n before any fetch arrives.', 'n is the only argument; the queue length never changes after this.', 'Passing the list of calls in too would let the class cheat by looking ahead.', 'Every class that keeps state between calls.'),
      N(11, 'Creates the empty array this.items.', 'The array holds the queue front to back: index 0 is position 1.', 'A plain JavaScript array set as a field.', 'A linked list makes the move O(1) but finding position k is still O(k).', 'Storing a sequence that will be reordered.'),
      N(12, 'Walks the numbers 1 to n, i.', 'The queue starts as 1, 2, …, n in increasing order.', 'i runs from 1 up to and including n.', 'Array.from with a length would build the same array in one line.', 'Filling a starting sequence.'),
      N(13, 'Appends i to the back of the queue.', 'Each number takes the next position in order.', 'push adds at the end of the array.', 'Writing this.items[i - 1] = i does the same on a sized array.', 'Building an array element by element.'),
      N(16, 'Enters fetch with the 1-based position k.', 'The call must hand back the k-th value and move it to the back.', 'k counts from 1 at the front of the current queue.', 'Treating k as 0-based picks the wrong value every time.', 'Positional access with 1-based numbering.'),
      N(17, 'Remembers the value at position k.', 'Its slot is about to be overwritten by the shift, so it must be saved first.', 'k - 1 turns the 1-based position into an array index.', 'splice(k - 1, 1) would remove and return it in one call but hides the shifting cost.', 'Saving a value before overwriting its slot.'),
      N(18, 'Walks the slots from position k to the second-last, i.', 'Every value behind the fetched one moves one place toward the front.', 'i starts at the fetched index and stops before the last slot.', 'Running i to the very end would read past the array.', 'Closing a gap by shifting left.'),
      N(19, 'Copies the next value one slot to the left.', 'This closes the hole left by the fetched value, one slot at a time.', 'items[i] takes items[i + 1]; the last slot is left for the fetched value.', 'Shifting right-to-left here would copy one value over the whole range.', 'In-place left shift of an array segment.'),
      N(21, 'Puts the fetched value in the last slot.', 'Fetching makes the value the most recently used, so it goes to the back.', 'The last index is length - 1, now free after the shift.', 'Pushing would grow the array; the size must stay n.', 'Moving an element to the end of a sequence.'),
      N(22, 'Returns the fetched value.', 'The caller asked which value sat at position k.', 'value was saved before the shift began.', 'Returning items[k - 1] now would give the value that slid into its place.', 'A method that both changes state and answers.'),
    ],
    complexity: { time: 'O(n) per fetch', space: 'O(n)', reason: 'A fetch of the front value slides all n - 1 others one place; the array of n values is all that is stored.' },
  },
  optimal: {
    name: 'Append instead of shifting; count removed slots with a Fenwick tree',
    idea: 'Never close the gap. A fetched value is copied to a new slot at the end and its old slot is marked removed in a Fenwick tree. The k-th live value is the first slot whose "slots so far minus removed so far" reaches k, found by binary search with Fenwick prefix sums.',
    watch: ['k', 'lo', 'hi', 'mid', 'live', 'j', 's', 'value', 'results', 'this.vals', 'this.tree'],
    pic(v, input) {
      if (Array.isArray(v['this.vals']) && Array.isArray(v['this.tree'])) {
        const vals = (v['this.vals'] as number[]).slice(1);
        const settled = removedSlots(v['this.tree'] as number[], vals.length);
        const marks: Record<string, number> = {};
        for (const key of ['lo', 'mid', 'hi']) {
          const x = v[key];
          if (typeof x === 'number' && x >= 1 && x <= vals.length) marks[key] = x - 1;
        }
        return arrayViz(vals, { marks, highlight: Object.values(marks), settled });
      }
      return driverPic(v, input);
    },
    listing: `${DRIVER}class MRUQueue {
  constructor(n) {
    this.size = n + 6;
    this.vals = [0];
    for (let i = 1; i <= n; i++) {
      this.vals.push(i);
    }
    this.tree = new Array(this.size + 1).fill(0);
  }
  removedUpTo(i) {
    let s = 0;
    for (let j = i; j > 0; j -= j & -j) {
      s += this.tree[j];
    }
    return s;
  }
  markRemoved(i) {
    for (let j = i; j <= this.size; j += j & -j) {
      this.tree[j] += 1;
    }
  }
  fetch(k) {
    let lo = 1;
    let hi = this.vals.length - 1;
    let mid = 0;
    let live = 0;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      live = mid - this.removedUpTo(mid);
      if (live >= k) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    const value = this.vals[lo];
    this.markRemoved(lo);
    this.vals.push(value);
    return value;
  }
}`,
    notes: [
      ...driverNotes(),
      classNote('A sqrt-decomposition of buckets also gives fast fetches; the Fenwick tree is shorter to write.'),
      N(10, 'Starts the constructor with the queue size n.', 'The object must hold 1 to n and room for every value a fetch will append.', 'n is the only argument the problem gives the constructor.', 'Knowing the exact call list would let the size be tight, but a design class cannot see it.', 'Every class that keeps state between calls.'),
      N(11, 'Sets the number of slots: n starting ones plus one per possible fetch.', 'Every fetch appends one slot, and this playground allows at most 6 calls.', 'The original problem allows 2000 calls, so it would use n + 2000.', 'A tree that grows on demand avoids the cap but complicates the Fenwick indices.', 'Sizing a Fenwick tree for the most positions it will ever see.'),
      N(12, 'Starts this.vals with a dummy entry at index 0.', 'Fenwick trees count from index 1, so slot numbers start at 1 too.', 'Index 0 holds 0 and is never read as a queue value.', 'Shifting every index by one in the code works too but is easy to get wrong.', '1-based arrays that line up with a Fenwick tree.'),
      N(13, 'Walks the numbers 1 to n, i.', 'The queue starts as 1, 2, …, n, one per slot.', 'i runs from 1 up to and including n.', 'Array.from would build the same slots in one line.', 'Filling a starting sequence.'),
      N(14, 'Puts value i into slot i.', 'Slot order is queue order; removed slots are only marked, never deleted.', 'push adds at the end, so value i lands at index i.', 'Writing into a pre-sized array would do the same.', 'Building the slot array.'),
      N(16, 'Creates the Fenwick tree of removed-slot counts, all zero.', 'At the start no slot has been removed.', 'size + 1 entries so index size is valid; fill(0) sets every count.', 'A plain prefix array would need O(size) work per change.', 'Starting a Fenwick tree over a fixed range.'),
      N(18, 'Enters removedUpTo: how many of slots 1..i are removed.', 'Live slots up to i = i minus this count, which drives the search.', 'A Fenwick prefix sum over the removed marks.', 'Scanning slots 1..i one by one would cost O(i).', 'Prefix-count queries on a changing set.'),
      N(19, 'Starts the count s at 0.', 'The prefix sum is built from a few tree entries.', 'A plain number added to as j walks down.', 'Nothing simpler starts a sum.', 'Accumulating a Fenwick prefix sum.'),
      N(20, 'Walks j down from i by dropping its lowest set bit.', 'Each tree[j] covers a block ending at j; these blocks tile 1..i exactly.', 'j & -j is the lowest set bit of j, the length of j\'s block.', 'Subtracting 1 each time would visit every slot, losing the speed-up.', 'The query loop of every Fenwick tree.'),
      N(21, 'Adds the removed count of j\'s block to s.', 'Together the visited blocks count every removed slot in 1..i once.', 'tree[j] holds the removed marks in (j - lowbit(j), j].', 'Reading a separate flag array would need a loop over all slots.', 'Summing Fenwick blocks.'),
      N(23, 'Returns the number of removed slots up to i.', 'The search subtracts it from i to get the live count.', 's is a small whole number, at most the number of fetches so far.', 'Returning i - s here would merge two ideas into one helper.', 'The end of a Fenwick prefix query.'),
      N(25, 'Enters markRemoved: slot i no longer holds a live value.', 'A fetched value leaves its slot for a new one at the end.', 'Adds 1 at position i of the Fenwick tree.', 'Physically deleting the slot would shift every later slot, which is the brute force.', 'Point updates in a Fenwick tree.'),
      N(26, 'Walks j up from i by adding its lowest set bit.', 'Every block that contains slot i must have its count raised.', 'j += j & -j moves to the next block that covers i, up to size.', 'Adding 1 each time would touch every slot after i.', 'The update loop of every Fenwick tree.'),
      N(27, 'Raises the removed count of block j by one.', 'Slot i lies inside this block, so the block now has one more removed slot.', 'A plain += 1 on the tree entry.', 'Storing booleans would lose the ability to sum blocks.', 'Fenwick point update.'),
      N(30, 'Enters fetch with the 1-based position k.', 'The k-th live slot holds the answer; finding it is the whole job.', 'k counts live values only, never the removed slots.', 'Indexing this.vals[k] directly would count removed slots too.', 'Order-statistic lookups on a set with deletions.'),
      N(31, 'Starts the search range at slot 1, lo.', 'The answer slot is somewhere from the first slot onward.', 'lo is the smallest slot still possible.', 'A Fenwick descent by powers of two finds it without a binary search, at O(log n).', 'The lower end of a binary search.'),
      N(32, 'Ends the search range at the last slot, hi.', 'The last slot\'s live count is n, which is at least k, so the answer is at or before it.', 'this.vals.length - 1 is the highest slot index.', 'Using this.size would include empty slots never filled.', 'The upper end of a binary search.'),
      N(33, 'Declares mid before the loop.', 'mid is the slot tested in each round of the search.', 'Set to 0 now so the panel shows it from the start.', 'Declaring it inside the loop works but hides it between rounds.', 'Loop variables declared up front.'),
      N(34, 'Declares live before the loop.', 'live is the number of live slots up to mid.', 'Set to 0 now; each round overwrites it.', 'Computing it inside the condition would run the Fenwick query twice.', 'Holding a computed value for a test.'),
      N(35, 'Keeps searching while more than one slot is possible.', 'When lo meets hi the answer slot is pinned down.', 'Each round halves the range from lo to hi.', 'A linear scan of slots works but costs O(n) per fetch.', 'Binary search for the first slot meeting a condition.'),
      N(36, 'Takes the middle slot of the range.', 'Testing the middle discards half the range either way.', '>> 1 halves the sum and rounds down.', '(lo + hi) / 2 would need Math.floor.', 'The midpoint of a binary search.'),
      N(37, 'Counts the live slots from 1 to mid.', 'If at least k values are still live up to mid, the k-th one is at or before mid.', 'mid minus the removed count from the Fenwick tree.', 'Keeping a live-count tree instead of a removed-count tree works the same.', 'Turning a prefix sum into a rank.'),
      N(38, 'Checks whether the k-th live value is at or before mid.', 'This decides which half of the range keeps the answer.', 'Compares the live count with k.', 'Using > k would stop one live slot too late.', 'The test of a first-true binary search.'),
      N(39, 'Moves hi down to mid.', 'mid already has k live slots up to it, so the answer is at mid or earlier.', 'hi keeps mid because mid itself may be the answer.', 'hi = mid - 1 could skip the answer.', 'Shrinking a first-true search from the right.'),
      N(41, 'Moves lo past mid.', 'Fewer than k values are live up to mid, so the answer lies after it.', 'lo becomes mid + 1.', 'lo = mid would loop forever when lo + 1 = hi.', 'Shrinking a first-true search from the left.'),
      N(44, 'Reads the value in the answer slot.', 'The first slot whose live count reaches k is live and holds the k-th value.', 'this.vals[lo] with lo = hi after the search.', 'Checking that the slot is live is unnecessary: the count only grows at live slots.', 'Reading the result of a search.'),
      N(45, 'Marks the old slot as removed.', 'The value is moving to the back, so its old slot must stop counting.', 'A Fenwick point update of +1 at slot lo.', 'Leaving it would make the value appear twice.', 'Deleting from a rank structure.'),
      N(46, 'Appends the value in a new last slot.', 'Being fetched makes it the most recently used, at the back of the queue.', 'push adds one slot; the tree already has room for it.', 'Shifting values left, as the brute force does, costs O(n).', 'Moving an element to the end without shifting.'),
      N(47, 'Returns the fetched value.', 'The caller asked which value was at position k.', 'value was read before the slot was marked removed.', 'Returning the slot number would expose an internal detail.', 'A method that both changes state and answers.'),
    ],
    complexity: { time: 'O(log² n) per fetch', space: 'O(n + c)', reason: 'The binary search takes O(log(n + c)) rounds, each a Fenwick prefix query of O(log(n + c)); c is the number of fetch calls, each adding one slot.' },
  },
  teaching: {
    statement: 'A queue starts holding 1, 2, …, n in that order. Each call fetch(k) takes the value at position k (counting from 1 at the front), moves it to the back of the queue, and returns it. Build the class and return the values of a sequence of fetch calls.',
    inputFormat: 'n: the queue size. fetches: the k of each fetch call, in order, each between 1 and n.',
    outputFormat: 'A list with one number per fetch call: the value that call returned.',
    intuition: 'The cost of the simple version is closing the gap a fetched value leaves. Leave the gap open instead: mark the slot removed and append the value at the end. Then position k means "the k-th slot that is not removed", which a Fenwick tree of removed marks answers by binary search.',
    bruteForce: 'Keep an array; on fetch, save the k-th value, shift every later value left by one, and put the saved value last: O(n) per call.',
    optimal: 'Append-only slots plus a Fenwick tree counting removed slots; binary search for the first slot with k live slots up to it: O(log² n) per call.',
    edgeCases: ['n = 1: every fetch(1) returns 1 and the queue never changes.', 'k = n fetches the last value, which is already at the back: nothing moves.', 'The same position fetched repeatedly walks through different values.', 'Fetching position 1 moves every other value forward by one.'],
    mistakes: ['Treating k as a 0-based index.', 'Counting removed slots as positions when finding the k-th value.', 'Returning the value that slid into position k after the shift instead of the saved one.'],
    hints: ['What if a fetched value is simply copied to a new slot at the end instead of shifting the others?', 'Once some slots are marked removed, how do you find the slot holding the k-th live value?'],
    interview: 'Start with the O(n) array shift and say it is fine for small limits. For the follow-up, explain the append-and-mark idea, then the Fenwick tree with binary search (or a Fenwick descent for O(log n)); a sqrt-bucket list is a valid alternative.',
  },
  examples: [
    { name: 'Five values, mixed positions', raw: { n: '5', fetches: '2, 4, 1, 2' }, why: 'Values move to the back in turn, so later positions refer to a reordered queue.' },
    { name: 'Smallest queue', raw: { n: '1', fetches: '1, 1' }, why: 'n = 1: the only value is fetched twice and the queue never changes.' },
    { name: 'Last position and repeats', raw: { n: '6', fetches: '6, 3, 3, 1, 6' }, why: 'fetch(6) takes the value already at the back; repeated fetch(3) returns different values.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const c = randInt(rand, 1, 6);
    const fetches = Array.from({ length: c }, () => randInt(rand, 1, n));
    return { n: S(n), fetches: fetches.join(', ') };
  },
});
