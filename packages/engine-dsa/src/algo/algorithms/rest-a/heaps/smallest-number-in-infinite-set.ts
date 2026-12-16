import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Op = ['pop'] | ['add', number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 20;
const MAX_NUM = 20;

const header = solveNote(
  'creates one SmallestInfiniteSet, replays every operation on it and returns every number that popSmallest removed',
  'ops, a list such as ["pop"] or ["add", 3]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions that hand out the smallest free id and take ids back, like seat or ticket numbers.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "pop" or "add 3".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    if (p[0] === 'pop' || p[0] === 'popsmallest') {
      if (p.length !== 1) return err('ops', `${at}: pop takes nothing after it.`);
      ops.push(['pop']);
    } else if (p[0] === 'add' || p[0] === 'addback') {
      const t = p[1];
      if (p.length !== 2 || t === undefined || !/^\d+$/.test(t) || Number(t) < 1 || Number(t) > MAX_NUM) return err('ops', `${at}: write add <num> with num a whole number from 1 to ${S(MAX_NUM)}.`);
      ops.push(['add', Number(t)]);
    } else {
      return err('ops', `${at}: start with pop or add.`);
    }
  }
  return { ok: true, input: { ops } };
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? (x as unknown[]).filter((y): y is number => typeof y === 'number') : []);

function heapPic(v: Readonly<Record<string, unknown>>): Viz {
  const heap = nums(v['a'] ?? v['this.heap'] ?? v['s.heap']);
  const next = v['this.next'] ?? v['s.next'];
  const gone = v['this.gone'] ?? v['s.gone'];
  const pending: string[] = [];
  if (typeof next === 'number') pending.push(`every number from ${S(next)} up`);
  if (gone instanceof Set) pending.push(`removed: ${[...(gone as Set<number>)].sort((x, y) => x - y).join(', ') || '(none)'}`);
  const highlight: number[] = ['i', 'p', 'c'].flatMap((k): number[] => (typeof v[k] === 'number' && (v[k] as number) < heap.length ? [v[k] as number] : []));
  return { kind: 'heap', values: heap, highlight, pending, output: nums(v['out']) };
}

export const smallestNumberInInfiniteSet = problem<In, number[]>({
  id: 'smallest-number-in-infinite-set',
  title: 'Smallest Number in Infinite Set',
  source: restCredit(1375, 'Smallest Number in Infinite Set', [
    page('TakeUForward practice page: "Smallest Number in Infinite Set"', 'https://takeuforward.org/practice/dsa/smallest-number-in-infinite-set'),
    doocs(2336, 'Smallest Number in Infinite Set'),
    leetcode('smallest-number-in-infinite-set', 2336, 'Smallest Number in Infinite Set'),
  ]),
  family: 'heap',
  catalogueIds: ['t1375'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "pop" or "add <num>" with num from 1 to ${S(MAX_NUM)}. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; add takes 1–${S(MAX_NUM)}. (The original allows numbers up to 1000 and 1000 calls.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const present: number[] = Array.from({ length: MAX_OPS + MAX_NUM + 2 }, (_, k): number => k + 1);
    const popped: number[] = [];
    for (const op of ops) {
      if (op[0] === 'pop') popped.push(present.shift() ?? 0);
      else if (!present.includes(op[1])) {
        present.push(op[1]);
        present.sort((x, y) => x - y);
      }
    }
    return popped;
  },
  format: (o) => (o.length === 0 ? '(no pops)' : o.map(S).join(', ')),
  pic: (v) => heapPic(v),
  brute: {
    name: 'Remember what was removed; count up from 1',
    idea: 'Keep the set of numbers that are currently missing. popSmallest counts 1, 2, 3, … until it finds a number not missing, removes it and returns it; addBack simply un-misses the number. Easy, but each pop walks past every missing number below the answer.',
    watch: ['s', 'out', 'op', 'num', 'x', 'this.gone'],
    listing: `function solve({ ops }) {
  const s = new SmallestInfiniteSet();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'pop') {
      out.push(s.popSmallest());
    } else {
      s.addBack(op[1]);
    }
  }
  return out;
}
class SmallestInfiniteSet {
  constructor() {
    this.gone = new Set();
  }
  popSmallest() {
    let x = 1;
    while (this.gone.has(x)) {
      x++;
    }
    this.gone.add(x);
    return x;
  }
  addBack(num) {
    this.gone.delete(num);
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SmallestInfiniteSet object, s.', 'Every operation must reach the same object, which remembers what is missing.', 'new runs the constructor once, before any operation.', 'Loose sets inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of popped numbers.', 'popSmallest returns a number the judge checks; addBack returns nothing.', 'Each pop pushes one number.', 'Recording null for every add would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a pop sees every earlier pop and add.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is a pop.', 'The first word decides which method to call.', 'op[0] is "pop" or "add".', 'A table from name to method would avoid the if.', 'Dispatching on a command name.'),
      N(6, 'Pops the smallest number and saves it.', 'The judge checks the popped numbers in order.', 'The returned number is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(8, 'Puts the number back into the set.', 'A later pop may return it again.', 'Passes the number; nothing comes back.', 'Passing a list would change the required interface.', 'Running a void method of a design class.'),
      N(11, 'Returns every popped number, in order.', 'All operations have been replayed.', 'out holds one number per pop.', 'Returning only the last pop would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(13, 'Declares the SmallestInfiniteSet class.', 'The problem asks for an object that keeps its contents between calls.', 'The class body holds only methods; the set is made in the constructor.', 'A closure over a set would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new SmallestInfiniteSet is created.', 'The set starts holding every positive whole number.', 'It takes no arguments.', 'Storing the numbers themselves is impossible: there are infinitely many.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.gone, the numbers currently removed, as empty.', 'An infinite set is described by what it lacks.', 'A Set of removed numbers; everything else is present.', 'A boolean array up to the largest possible pop works for bounded calls.', 'Storing the complement of a huge set.'),
      N(17, 'Defines popSmallest().', 'The judge calls it to take the smallest number out.', 'It takes nothing and returns that number.', 'Returning it without removing it would be a peek, not a pop.', 'A remove-minimum method of a design class.'),
      N(18, 'Starts the candidate x at 1, the smallest positive number.', 'The answer is the first number not removed.', 'x counts upward from 1.', 'Remembering where the last search stopped breaks when numbers are added back.', 'A linear search for the first free value.'),
      N(19, 'Keeps going while x is removed.', 'A removed number cannot be popped again.', 'has is an O(1) set test.', 'Checking a sorted list would need a search.', 'Skipping taken values.'),
      N(20, 'Moves on to the next number.', 'x was removed, so the answer is larger.', 'x grows by one each pass.', 'Jumping by more could skip the answer.', 'Advancing a linear search.'),
      N(22, 'Marks x as removed.', 'The next pop must not return it again.', 'add puts x into the removed set.', 'Forgetting this would return 1 forever.', 'Recording that a value is taken.'),
      N(23, 'Returns x, the smallest number that was present.', 'It is the pop\'s answer.', 'x is the first number not in the removed set.', 'Returning the set would leak internal state.', 'The end of a linear search for a free value.'),
      N(25, 'Defines addBack(num).', 'The judge calls it to put a number back.', 'It receives the number.', 'Returning whether anything changed would go beyond the interface.', 'An insert method of a design class.'),
      N(26, 'Forgets that num was removed.', 'num is present again; if it was never removed, nothing changes.', 'delete on a Set ignores missing values.', 'Checking has first is not needed.', 'Undoing a removal.'),
    ],
    complexity: { time: 'O(k) per pop, O(1) per addBack', space: 'O(k)', reason: 'A pop counts up past every removed number below its answer, up to the k numbers removed so far; the set stores those k numbers.' },
  },
  optimal: {
    name: 'A counter for the untouched tail plus a min-heap of returned numbers',
    idea: 'Every number from next upward has never been popped. Numbers below next that were added back sit in a min-heap (with a set to avoid duplicates). popSmallest takes the heap\'s top if the heap is not empty — it is always smaller than next — otherwise it hands out next and moves the counter. addBack ignores numbers that are already present (at least next, or already in the heap).',
    watch: ['s', 'out', 'op', 'num', 'x', 'a', 'i', 'p', 'last', 'c', 'this.next', 'this.heap', 'this.inHeap'],
    listing: `function solve({ ops }) {
  const s = new SmallestInfiniteSet();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'pop') {
      out.push(s.popSmallest());
    } else {
      s.addBack(op[1]);
    }
  }
  return out;
}
class SmallestInfiniteSet {
  constructor() {
    this.next = 1;
    this.heap = [];
    this.inHeap = new Set();
  }
  popSmallest() {
    if (this.heap.length === 0) {
      this.next++;
      return this.next - 1;
    }
    const x = this.heap[0];
    this.inHeap.delete(x);
    this.removeTop();
    return x;
  }
  addBack(num) {
    if (num >= this.next || this.inHeap.has(num)) {
      return;
    }
    this.inHeap.add(num);
    this.insert(num);
  }
  insert(x) {
    const a = this.heap;
    a.push(x);
    let i = a.length - 1;
    while (i > 0 && a[(i - 1) >> 1] > a[i]) {
      const p = (i - 1) >> 1;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  removeTop() {
    const a = this.heap;
    const last = a.pop();
    if (a.length > 0) {
      a[0] = last;
    }
    let i = 0;
    while (2 * i + 1 < a.length) {
      let c = 2 * i + 1;
      if (c + 1 < a.length && a[c + 1] < a[c]) {
        c++;
      }
      if (a[i] <= a[c]) {
        break;
      }
      [a[i], a[c]] = [a[c], a[i]];
      i = c;
    }
  }
}`,
    notes: [
      header,
      N(2, 'Creates the SmallestInfiniteSet object, s.', 'Every operation must reach the same object, which holds the counter and the heap.', 'new runs the constructor once, before any operation.', 'Loose variables inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of popped numbers.', 'popSmallest returns a number the judge checks; addBack returns nothing.', 'Each pop pushes one number.', 'Recording null for every add would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations run in order: a pop sees every earlier pop and add.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is a pop.', 'The first word decides which method to call.', 'op[0] is "pop" or "add".', 'A table from name to method would avoid the if.', 'Dispatching on a command name.'),
      N(6, 'Pops the smallest number and saves it.', 'The judge checks the popped numbers in order.', 'The returned number is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(8, 'Puts the number back into the set.', 'A later pop may return it again.', 'Passes the number; nothing comes back.', 'Passing a list would change the required interface.', 'Running a void method of a design class.'),
      N(11, 'Returns every popped number, in order.', 'All operations have been replayed.', 'out holds one number per pop.', 'Returning only the last pop would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(13, 'Declares the SmallestInfiniteSet class.', 'The problem asks for an object that keeps its contents between calls.', 'The class body holds only methods; the fields are set in the constructor.', 'A closure over the fields would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs when a new SmallestInfiniteSet is created.', 'The set starts holding every positive whole number.', 'It takes no arguments.', 'Storing the numbers themselves is impossible: there are infinitely many.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.next at 1: every number from 1 up is present.', 'The untouched tail of the set is described by where it starts.', 'next only grows, when a pop takes it.', 'Storing a list 1..1000 works for bounded calls but wastes memory.', 'Describing an infinite range by its start.'),
      N(16, 'Starts this.heap, the added-back numbers below next.', 'These are the only present numbers smaller than next, and the smallest must come out first.', 'An array kept in min-heap order.', 'A sorted array or an ordered set (TreeSet) also works.', 'A priority queue for "smallest first".'),
      N(17, 'Starts this.inHeap, the numbers currently in the heap.', 'Adding back a number already in the heap must not create a duplicate.', 'A Set gives O(1) membership tests.', 'Searching the heap array would cost O(k).', 'A membership index beside a heap.'),
      N(19, 'Defines popSmallest().', 'The judge calls it to take the smallest number out.', 'It takes nothing and returns that number.', 'Returning it without removing it would be a peek, not a pop.', 'A remove-minimum method of a design class.'),
      N(20, 'Checks whether no number was added back below next.', 'Then the smallest present number is next itself.', 'heap.length is 0 when nothing waits in the heap.', 'Comparing heap[0] with next is not needed: heap numbers are always below next.', 'Choosing between two sources of the minimum.'),
      N(21, 'Moves next on by one.', 'The old next is being handed out and leaves the set.', 'A plain increment.', 'Pushing it into some list would be wasted work.', 'Consuming the head of a range.'),
      N(22, 'Returns the number just handed out.', 'next was already moved, so the answer is one less.', 'The answer is this.next - 1.', 'Saving the old value first reads the same.', 'Returning the consumed value.'),
      N(24, 'Takes x, the smallest added-back number, from the heap top.', 'It is smaller than next, so it is the smallest present number.', 'heap[0] is the minimum of a min-heap.', 'Scanning an unsorted list would cost O(k).', 'Peeking at a heap\'s minimum.'),
      N(25, 'Removes x from the membership set.', 'x is no longer present; adding it back later must work again.', 'delete on a Set is O(1).', 'Forgetting this would make a later addBack of x do nothing.', 'Keeping an index in step with a heap.'),
      N(26, 'Removes the top from the heap.', 'x is leaving the set.', 'removeTop moves the last entry up and sinks it.', 'shift() would destroy the heap layout.', 'Popping the top of a heap.'),
      N(27, 'Returns x, the number removed.', 'It was the smallest present number.', 'x is the value read before the removal.', 'Reading heap[0] now would give the next one.', 'The end of a heap pop.'),
      N(29, 'Defines addBack(num).', 'The judge calls it to put a number back.', 'It receives the number.', 'Returning whether anything changed would go beyond the interface.', 'An insert method of a design class.'),
      N(30, 'Checks whether num is already present.', 'Numbers from next up were never popped, and heap numbers are already back.', 'Either test is enough; || stops at the first true one.', 'Skipping the set test would let the heap hold duplicates.', 'Ignoring a duplicate insert.'),
      N(31, 'Leaves without changing anything.', 'num is already in the set, so adding it is a no-op.', 'A bare return ends the method.', 'Throwing an error would break the required behaviour.', 'Early exit from a write method.'),
      N(33, 'Records num as being in the heap.', 'A second addBack of num must now be ignored.', 'add on a Set is O(1).', 'Checking the heap itself each time would cost O(k).', 'Keeping an index in step with a heap.'),
      N(34, 'Inserts num into the heap.', 'It is present again and smaller than next, so the heap must offer it.', 'insert pushes it at the bottom and lets it rise.', 'Sorting the whole array after a push costs O(k log k).', 'Pushing onto a heap.'),
      N(36, 'Defines insert(x), a min-heap push.', 'JavaScript has no built-in priority queue.', 'x starts at the bottom and rises while its parent is larger.', 'A sorted array would make inserts O(k).', 'Insertion into a binary heap.'),
      N(37, 'Takes a short name a for the heap array.', 'The sift lines read it many times.', 'a is the same array as this.heap, not a copy.', 'Writing this.heap each time is longer to read.', 'A local alias for a field.'),
      N(38, 'Appends x at the end of the array.', 'The new value starts at the bottom and moves up if needed.', 'push puts it at index a.length - 1.', 'Inserting at the right place directly would shift elements.', 'The first step of a sift-up.'),
      N(39, 'Sets i to the new value\'s index.', 'i follows the value as it rises.', 'The last index of the array.', 'Tracking it by value works here too, since values are distinct.', 'Starting a sift-up.'),
      N(40, 'Keeps rising while i has a parent with a larger value.', 'A parent must never be larger than its child.', 'The parent of i is (i - 1) >> 1.', 'Swapping on equal values would only waste moves.', 'The loop of a sift-up.'),
      N(41, 'Sets p to the parent\'s index.', 'The swap and the next step both need it.', '(i - 1) >> 1 halves i - 1, rounding down.', 'Math.floor((i - 1) / 2) is the same.', 'Navigating to a parent in an array heap.'),
      N(42, 'Swaps the value with its parent.', 'The smaller value belongs higher up.', 'Destructuring swaps the two array cells.', 'A temporary variable does the same in three lines.', 'The swap of a sift-up.'),
      N(43, 'Moves i up to the parent\'s position.', 'The value now sits there and may need to rise again.', 'i becomes p, the parent index.', 'Recomputing from scratch would lose the value\'s place.', 'Following a value up a heap.'),
      N(46, 'Defines removeTop(), which deletes the heap\'s minimum.', 'popSmallest has just read the top and now removes it.', 'The last value replaces the top and sinks to its place.', 'shift() would destroy the heap layout.', 'Removal from a binary heap.'),
      N(47, 'Takes a short name a for the heap array.', 'The sift lines read it many times.', 'a is the same array as this.heap, not a copy.', 'Writing this.heap each time is longer to read.', 'A local alias for a field.'),
      N(48, 'Removes the last value and keeps it as last.', 'It will fill the hole left by the top.', 'pop shortens the array by one.', 'Removing the top first would leave a hole at index 0.', 'The first step of a heap pop.'),
      N(49, 'Checks that values remain after the removal.', 'If the removed value was the only one, the heap is simply empty now.', 'a.length after the pop.', 'Skipping the check would put the removed value back.', 'Guarding the one-element case of a pop.'),
      N(50, 'Moves the last value into the top slot.', 'The old top is overwritten, which removes it.', 'A plain assignment at index 0.', 'Swapping first and last before popping is the same idea.', 'Filling the root of a heap after a pop.'),
      N(52, 'Sets i to 0, the position of the value to sink.', 'The moved value may be larger than its children.', 'Sinking starts at the root.', 'Starting elsewhere would leave the root unchecked.', 'Starting a sift-down.'),
      N(53, 'Keeps sinking while i has at least one child.', 'A leaf has nothing below it to compare with.', 'The left child of i is 2i + 1.', 'Checking the right child alone would miss lone left children.', 'The loop of a sift-down.'),
      N(54, 'Sets c to the left child.', 'The smaller child is the one that may move up.', 'c is 2 * i + 1, the left child.', 'Starting with the right child works with the test flipped.', 'Navigating to a child in an array heap.'),
      N(55, 'Checks for a right child with a smaller value.', 'The value must swap with the smaller child to keep both subtrees in order.', 'Both tests; && stops before reading past the array.', 'Swapping with the larger child would break the heap.', 'Picking the smaller child.'),
      N(56, 'Moves c to the right child.', 'Its value is smaller than the left child\'s.', 'c grows by one, from 2i + 1 to 2i + 2.', 'Assigning 2 * i + 2 is the same.', 'Choosing the child to swap with.'),
      N(58, 'Checks whether the value is already no larger than its smaller child.', 'Then the heap order holds and sinking stops.', 'A single comparison of two numbers.', 'Using < works too here, since heap values are distinct.', 'The stopping test of a sift-down.'),
      N(59, 'Stops sinking the value here.', 'Nothing below is smaller.', 'break leaves the while loop.', 'A flag variable would do the same with more lines.', 'Ending a sift-down early.'),
      N(61, 'Swaps the value with its smaller child.', 'The smaller value belongs higher up.', 'Destructuring swaps the two array cells.', 'A temporary variable does the same in three lines.', 'The swap of a sift-down.'),
      N(62, 'Moves i down to the child\'s position.', 'The value now sits there and may need to sink again.', 'i becomes c, the child index.', 'Recomputing from scratch would lose the value\'s place.', 'Following a value down a heap.'),
    ],
    complexity: { time: 'O(log k) per call', space: 'O(k)', reason: 'A pop either moves the counter (O(1)) or removes the heap top (O(log k)); addBack does an O(1) set test and an O(log k) push. Only the k added-back numbers below next are stored. Over n calls that is O(n log n).' },
  },
  teaching: {
    statement: 'Design SmallestInfiniteSet, a set that starts out holding every positive whole number 1, 2, 3, …. popSmallest() removes the smallest number in the set and returns it. addBack(num) puts num back into the set if it is not already there; otherwise nothing happens. Here the input is a script of operations and the output lists every popped number in order.',
    inputFormat: 'ops: lines such as "pop" or "add 3".',
    outputFormat: 'The popped numbers, in order, separated by commas; "(no pops)" if there are none.',
    intuition: 'The set is infinite, but only a little of it ever changes: numbers from some point next upward have never been touched. Below next, the only present numbers are the ones added back, and the smallest of those must come out first, which is exactly what a min-heap gives.',
    bruteForce: 'Remember the removed numbers and count up from 1 on every pop: O(k) per pop for k removed numbers.',
    optimal: 'A counter for the untouched tail plus a min-heap (with a membership set) of added-back numbers: O(log k) per call, O(n log n) in total.',
    edgeCases: ['addBack of a number that was never popped does nothing.', 'addBack of the same number twice must not put two copies in the heap.', 'Popping right after adding back a small number returns that number before next.', 'A script with no pops returns nothing.'],
    mistakes: ['Pushing every added-back number into the heap, including ones at or above next, which then come out twice.', 'Forgetting the membership set, so a repeated addBack duplicates a number.', 'Forgetting to remove a popped number from the membership set, so adding it back later is ignored.'],
    hints: ['Which numbers can have changed after k pops? What do all the others have in common?', 'Among the numbers below that point, which data structure always gives the smallest?'],
    interview: 'Describe the infinite set by a counter plus exceptions. Explain why heap values are always below next and why the duplicate check is needed. An ordered set (TreeSet) of added-back numbers is the equally good alternative.',
  },
  examples: [
    { name: 'Add-backs that change nothing', raw: { ops: 'pop\npop\npop\nadd 2\nadd 2\nadd 7\npop\npop' }, why: 'The second add 2 is a duplicate and add 7 was never popped, so both are ignored; then 2 comes back before 4.' },
    { name: 'Heap reorders added-back numbers', raw: { ops: 'pop\npop\npop\npop\npop\nadd 4\nadd 1\nadd 2\nadd 3\npop\npop' }, why: 'Numbers come back in a scrambled order; the heap still returns 1 then 2, rising and sinking values on the way.' },
    {
      name: 'A sink that stops part way',
      raw: { ops: 'pop\npop\npop\npop\npop\npop\npop\npop\npop\npop\npop\nadd 1\nadd 5\nadd 2\nadd 6\nadd 7\nadd 9\nadd 10\nadd 8\npop' },
      why: 'Eight numbers come back; removing 1 moves 8 to the top, which sinks one level and stops above 9 and 10.',
    },
    { name: 'A single pop', raw: { ops: 'pop' }, why: 'The smallest script: the answer is 1.' },
    { name: 'No pops', raw: { ops: 'add 3' }, why: 'Nothing is popped, and 3 is already present anyway.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.5 ? 8 : MAX_OPS);
    const lines: string[] = [];
    let pops = 0;
    for (let k = 0; k < n; k++) {
      if (rand() < 0.55) {
        lines.push('pop');
        pops++;
      } else lines.push(`add ${S(randInt(rand, 1, Math.min(MAX_NUM, pops + 2)))}`);
    }
    return { ops: lines.join('\n') };
  },
});
