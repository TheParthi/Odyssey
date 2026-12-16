import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const MAX_N = 12;

const header = solveNote(
  'returns one "size capacity" line per value appended to a growable array',
  'nums',
  'A plain function is enough: the growable array is simulated with a few local variables.',
  'Understanding why appending to a vector, ArrayList or JS array is cheap on average.',
);

/** The storage slots (filled ones shown done, empty ones muted), or the input with its cursor. */
function picture(v: Vars, input: In): Viz {
  if (Array.isArray(v['store'])) {
    const store = v['store'] as unknown[];
    const size = typeof v['size'] === 'number' ? v['size'] : 0;
    const cells = [store.map((x): string => (typeof x === 'number' ? S(x) : '·'))];
    const tones = [store.map((_, j): 'done' | 'muted' => (j < size ? 'done' : 'muted'))];
    if (cells[0]?.length === 0) return gridViz([['(no storage yet)']], { rowLabels: ['slots'], colLabels: ['-'], depsLabel: 'storage slots' });
    return gridViz(cells, { tones, rowLabels: ['slots'], depsLabel: 'filled slots are done, spare capacity is muted' });
  }
  const marks: Record<string, number> = {};
  if (typeof v['k'] === 'number' && v['k'] < input.nums.length) marks['k'] = v['k'];
  return arrayViz(input.nums, { marks, highlight: Object.values(marks) });
}

export const sizeVsCapacityTracker = problem<In, string[]>({
  id: 'size-vs-capacity-tracker',
  title: 'Size vs Capacity Tracker',
  source: restCredit(1228, 'Size vs Capacity Tracker', [tufPage('vector-stl-cpp-2', 'Size vs Capacity Tracker')]),
  family: 'array',
  catalogueIds: ['t1228'],
  fields: [{ name: 'nums', label: 'Values to append', hint: `Whole numbers from -100 to 100, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} values, each from -100 to 100. (The original allows up to 50 values; a dozen already shows the capacity doubling four times.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: -100, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    const out: string[] = [];
    for (let s = 1; s <= nums.length; s++) {
      const c = 2 ** Math.ceil(Math.log2(s));
      out.push(`${S(s)} ${S(c)}`);
    }
    return out;
  },
  format: (o) => o.join('\n'),
  pic: picture,
  brute: {
    name: 'Simulate the storage, copying on every growth',
    idea: 'Keep a real block of slots. When every slot is in use, allocate a block twice as big (one slot the first time), copy the old values across, and only then store the new value. Print size and capacity after each append.',
    watch: ['x', 'store', 'cap', 'size', 'bigger', 'i', 'lines'],
    listing: `function solve({ nums }) {
  let store = [];
  let cap = 0;
  let size = 0;
  const lines = [];
  for (const x of nums) {
    if (size === cap) {
      const bigger = new Array(cap === 0 ? 1 : cap * 2).fill(null);
      for (let i = 0; i < size; i++) {
        bigger[i] = store[i];
      }
      store = bigger;
      cap = bigger.length;
    }
    store[size] = x;
    size++;
    lines.push(size + ' ' + cap);
  }
  return lines;
}`,
    notes: [
      header,
      N(2, 'Starts with no storage block at all.', 'A freshly made vector owns no memory until the first value arrives.', 'An empty array stands for a block of zero slots.', 'Pre-reserving slots would change every capacity printed afterwards.', 'Modelling an empty dynamic array before its first append.'),
      N(3, 'Sets the capacity, the number of slots owned, to 0.', 'Capacity counts slots reserved, which can be more than slots used.', 'A plain counter that changes only when the block grows.', 'Reading store.length would work too; a named counter mirrors the real field.', 'Tracking reserved space separately from used space.'),
      N(4, 'Sets the size, the number of values stored, to 0.', 'Size is what the user sees as the length of the vector.', 'A counter that grows by exactly one per append.', 'Counting non-null slots each time would cost a scan per append.', 'Tracking the logical length of a container.'),
      N(5, 'Prepares the list of output lines.', 'One line is printed after every append, so they are collected in order.', 'An empty array that gets one string per value.', 'Printing directly would hide the result from the tests.', 'Collecting a per-step report.'),
      N(6, 'Takes the next value x to append.', 'Values arrive one at a time, exactly like repeated push_back calls.', 'A for…of loop over nums in order.', 'An index loop also works; the index itself is never needed here.', 'Replaying a sequence of operations.'),
      N(7, 'Checks whether every reserved slot is already used.', 'Only a full block forces a reallocation; otherwise the value fits in a spare slot.', 'size equal to cap means no spare slot is left (true at the very start too).', 'Checking size > cap after storing would write past the block first.', 'The growth trigger of any doubling array.'),
      N(8, 'Allocates a bigger block: one slot the first time, double the old capacity afterwards.', 'Doubling keeps the total copying work proportional to the number of appends.', 'A new array of the new capacity, every slot empty (null).', 'Growing by one slot each time would copy every element on every append: O(n²) overall.', 'Geometric growth of a dynamic array.'),
      N(9, 'Walks over the values already stored.', 'They must move into the new block before the old one is dropped.', 'i runs from 0 to size - 1.', 'Copying only some of them would lose data.', 'The copy step of a reallocation.'),
      N(10, 'Copies one stored value into the new block at the same position.', 'Positions must not change, or indexing would break.', 'A single slot-to-slot assignment.', 'Moving instead of copying is an optimisation C++ applies for some types; the count is the same.', 'Moving data during a resize.'),
      N(12, 'Switches to the new block.', 'From now on all values live in the bigger storage.', 'The old array is simply no longer referenced.', 'Keeping both blocks would waste memory.', 'Swapping in reallocated storage.'),
      N(13, 'Records the new capacity.', 'Capacity is what the second number on each line reports.', 'It equals the length of the new block.', 'Writing cap * 2 here would be wrong on the first growth, from 0.', 'Updating bookkeeping after a resize.'),
      N(15, 'Stores x in the first free slot.', 'The first size slots are in use, so slot number size is the next free one.', 'Indexing by size, which is always below cap at this point.', 'Appending with push would let the block grow by itself and hide the capacity.', 'Writing into spare capacity.'),
      N(16, 'Counts the new value in the size.', 'Size grows by exactly one per append, whatever happens to capacity.', 'A plain increment.', 'Recomputing size from the slots would cost a scan.', 'Updating the logical length.'),
      N(17, 'Writes the line "size capacity" for this append.', 'The task asks for both numbers after every insertion.', 'The two counters joined by a space.', 'Printing capacity alone would hide how full the block is.', 'Producing a per-operation trace.'),
      N(19, 'Returns all the lines, in append order.', 'Every value has been appended, so the report is complete.', 'The array of strings built up in the loop.', 'Returning only the last line would lose the history the task asks for.', 'The end of a replay.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copies during growth add up to 1 + 2 + 4 + … < 2n, so all appends together cost O(n); the block holds up to 2n slots.' },
  },
  optimal: {
    name: 'Track only the two counters',
    idea: 'The values never affect the numbers printed. Size goes up by one per append; capacity becomes 1 on the first append and doubles whenever the new size would exceed it. Two counters reproduce every line without storing anything.',
    watch: ['k', 'size', 'cap', 'lines'],
    listing: `function solve({ nums }) {
  let size = 0;
  let cap = 0;
  const lines = [];
  for (let k = 0; k < nums.length; k++) {
    size++;
    if (size > cap) {
      cap = cap === 0 ? 1 : cap * 2;
    }
    lines.push(size + ' ' + cap);
  }
  return lines;
}`,
    notes: [
      header,
      N(2, 'Starts the size counter at 0.', 'Nothing has been appended yet.', 'A plain number that will count appends.', 'nums.length is the final size, but every intermediate size is needed.', 'Counting operations as they are replayed.'),
      N(3, 'Starts the capacity counter at 0.', 'An empty vector reserves no slots in this model.', 'A plain number that only grows by doubling.', 'Starting at 1 would print the wrong capacity only if the input could be empty, which it cannot; 0 mirrors the real object.', 'Modelling reserved space without memory.'),
      N(4, 'Prepares the list of output lines.', 'One line per append is required, in order.', 'An empty array filled inside the loop.', 'Building one long string works too; an array keeps lines separate.', 'Collecting a per-step report.'),
      N(5, 'Visits each append once, by position k.', 'Only the number of appends matters, not the values themselves.', 'k runs from 0 to nums.length - 1.', 'A for…of loop would name a value that is never used.', 'Replaying n identical operations.'),
      N(6, 'Counts this append in the size.', 'The size after the k-th append is k + 1.', 'A plain increment.', 'Using k + 1 directly would also work; a counter mirrors the object.', 'Updating the logical length.'),
      N(7, 'Checks whether the new size no longer fits in the capacity.', 'That is exactly the moment a real vector reallocates.', 'size > cap after counting the new value.', 'Checking size === cap before counting is the same test, one step earlier.', 'Detecting the growth trigger arithmetically.'),
      N(8, 'Grows the capacity: to 1 from empty, otherwise to double.', 'This is the growth rule the printed capacities follow.', 'A conditional expression picks 1 or cap * 2.', 'A loop doubling until cap >= size would also work but never runs more than once here.', 'Geometric growth without moving any data.'),
      N(10, 'Writes the line "size capacity" for this append.', 'The task asks for both numbers after every insertion.', 'The two counters joined by a space.', 'Template strings would build the same text.', 'Producing a per-operation trace.'),
      N(12, 'Returns all the lines, in append order.', 'Every append has been counted.', 'The array of strings built up in the loop.', 'Returning the last line only would lose the history.', 'The end of a replay.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One constant-time pass per value; the only memory is the n output lines themselves (O(1) besides the output).' },
  },
  teaching: {
    statement: 'Values are appended one at a time to an initially empty growable array. The array owns a block of slots (its capacity) that may be larger than the number of values it holds (its size). The first append reserves one slot; whenever an append finds every slot in use, the capacity doubles. After each append, report the size and the capacity.',
    inputFormat: 'nums: the values to append, in order (whole numbers; their values do not change the answer).',
    outputFormat: 'One line per append: the size, a space, then the capacity.',
    intuition: 'Size simply counts appends. Capacity is the smallest power of two that is at least the size, because it starts at 1 and only ever doubles, and it doubles exactly when the size would overflow it.',
    bruteForce: 'Simulate the storage block: on overflow allocate double the slots, copy everything across, then store the value. Total work is still O(n) because the copies form a halving series.',
    optimal: 'Keep only the two counters: size++ on every append and cap doubles (from 0 to 1 the first time) when size exceeds it. O(n) time, nothing stored but the output.',
    edgeCases: ['A single value → just "1 1".', 'Negative values or zeros behave exactly like any other value; only the count matters.', 'Sizes that are exact powers of two (1, 2, 4, 8) fill the block completely; the next append doubles it.'],
    mistakes: ['Doubling 0 and getting 0 forever: the first growth must go to 1.', 'Growing when size equals capacity after the append, which doubles one append too early.', 'Assuming every C++ library doubles: the growth factor is implementation-defined; this problem fixes it at 2.'],
    hints: ['Does the value being appended ever affect the size or capacity?', 'Write the capacities for sizes 1 to 9. What sequence do they make?'],
    interview: 'Explain size versus capacity and why doubling makes push_back amortised O(1): each element is copied a constant number of times on average. Mention reserve() to avoid reallocations when the final size is known.',
  },
  examples: [
    { name: 'Five values, two of them negative', raw: { nums: '3, -2, 7, 0, 9' }, why: 'The capacity goes 1, 2, 4, 4, 8: one append fits a spare slot, the others trigger growth.' },
    { name: 'A single value', raw: { nums: '-100' }, why: 'The smallest input: the first append reserves exactly one slot.' },
    { name: 'Nine values cross the eight-slot block', raw: { nums: '5, 5, 5, 5, 5, 5, 5, 5, 1' }, why: 'The ninth append finds all eight slots full and doubles the capacity to 16.' },
    { name: 'Exactly four values', raw: { nums: '10, 20, 30, 40' }, why: 'Ends with size equal to capacity: the block is full but no growth is needed yet.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, (): number => randInt(rand, -100, 100));
    return { nums: nums.join(', ') };
  },
});
