import type { Parsed, Viz } from '../../../types.js';
import { N, arrayViz, intList, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'stores the numbers one by one in a growable array (a vector) and returns them as one line separated by single spaces',
  'nums, the numbers read in order',
  'The growth is written out by hand so the cost of push_back is visible; a real vector does the same inside.',
  'Collecting an unknown number of values before printing or processing them.',
);

function picture(v: Vars): Viz {
  const copying = Array.isArray(v['bigger']) && typeof v['k'] === 'number';
  const shown = copying ? numsOf(v['bigger']) : Array.isArray(v['data']) ? numsOf(v['data']) : Array.isArray(v['vec']) ? numsOf(v['vec']) : [];
  const marks: Record<string, number> = {};
  const k = v['k'];
  if (copying && typeof k === 'number' && k < shown.length) marks['k'] = k;
  const size = v['size'];
  if (!copying && typeof size === 'number' && size < shown.length) marks['size'] = size;
  const used = typeof size === 'number' ? size : shown.length;
  return arrayViz(shown, { marks, highlight: Object.values(marks), settled: shown.map((_, i): number => i).filter((i) => i < used) });
}

export const buildADynamicVector = problem<In, string>({
  id: 'build-a-dynamic-vector',
  title: 'Build a Dynamic Vector',
  source: restCredit(1227, 'Build a Dynamic Vector', [tufPage('vector-stl-cpp-1', 'Build a Dynamic Vector')]),
  family: 'array',
  catalogueIds: ['t1227'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from -100 to 100, separated by spaces or commas; their count is n.' }],
  limits: '1–10 numbers (the original allows n up to 100), each from -100 to 100 as in the original.',
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!list.ok) return list;
    return { ok: true, input: { nums: list.input } };
  },
  oracle({ nums }) {
    return nums.reduce((line: string, x, i) => (i === 0 ? String(x) : `${line} ${String(x)}`), '');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Grow by exactly one slot per value',
    idea: 'Keep an array exactly as long as the values stored. To add a value, make a new array one slot longer, copy every old value across, and put the new value in the last slot. Simple, but the k-th push copies k - 1 values, so n pushes copy about n²/2 values.',
    watch: ['vec', 'x', 'bigger', 'k'],
    listing: `function solve({ nums }) {
  let vec = [];
  for (const x of nums) {
    const bigger = new Array(vec.length + 1).fill(0);
    for (let k = 0; k < vec.length; k++) {
      bigger[k] = vec[k];
    }
    bigger[vec.length] = x;
    vec = bigger;
  }
  return vec.join(' ');
}`,
    notes: [
      header,
      N(2, 'Starts vec as an empty array.', 'Nothing has been read yet, so the vector holds no values.', 'let, because vec is replaced by a longer array on every push.', 'Creating it with the final length up front would need n in advance.', 'Starting an empty collection.'),
      N(3, 'Takes each number x in input order.', 'Every number must be stored, in the order it was read.', 'for … of visits the values of nums from first to last.', 'An index loop over nums would do the same with more bookkeeping.', 'Reading values one at a time.'),
      N(4, 'Makes bigger, a new array one slot longer, filled with 0.', 'A fixed-size block cannot grow, so a larger block is needed for the new value.', 'new Array(len).fill(0) creates len slots set to 0.', 'Growing by one each time is what makes this version slow.', 'Reallocating storage for a fixed-size array.'),
      N(5, 'Walks k over every value already stored.', 'All old values must move into the new block.', 'k runs from 0 to vec.length - 1.', 'A built-in copy (slice or spread) does the same work out of sight.', 'Copying an array element by element.'),
      N(6, 'Copies vec[k] into bigger[k].', 'The old values keep their positions in the new block.', 'Plain index assignment.', 'Skipping the copy would lose every earlier value.', 'Moving data into new storage.'),
      N(8, 'Puts x in the last slot of bigger.', 'The new value goes at the end, after every value read before it.', 'vec.length is the first index the old block did not have.', 'Putting it first would reverse the order.', 'Appending to the end of a block.'),
      N(9, 'Makes bigger the vector, vec.', 'From now on the larger block holds all values.', 'vec simply points at the new array; the old one is no longer used.', 'In C++ the old block would also have to be freed.', 'Swapping in reallocated storage.'),
      N(11, 'Returns the values joined by single spaces.', 'The output is one line with one space between neighbours and none at the end.', 'join(\' \') puts the separator only between elements.', 'Adding " " after every value leaves a trailing space.', 'Printing a list on one line.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The k-th push copies k - 1 values, about n²/2 copies in total; the vector holds n values.' },
  },
  optimal: {
    name: 'Double the capacity when full (how push_back works)',
    idea: 'Keep a block with spare room: size counts the stored values and capacity the slots. A push writes into the next free slot. Only when the block is full is it doubled and the values copied, so copies total less than 2n and each push is O(1) on average.',
    watch: ['capacity', 'size', 'data', 'x', 'bigger', 'k'],
    listing: `function solve({ nums }) {
  let capacity = 1;
  let size = 0;
  let data = new Array(capacity).fill(0);
  for (const x of nums) {
    if (size === capacity) {
      capacity = capacity * 2;
      const bigger = new Array(capacity).fill(0);
      for (let k = 0; k < size; k++) {
        bigger[k] = data[k];
      }
      data = bigger;
    }
    data[size] = x;
    size++;
  }
  return data.slice(0, size).join(' ');
}`,
    notes: [
      header,
      N(2, 'Starts capacity, the number of slots, at 1.', 'The block starts small and grows only when needed.', 'let, because capacity doubles when the block fills up.', 'Starting at 0 would make the first doubling stay at 0.', 'Tracking reserved storage in a dynamic array.'),
      N(3, 'Starts size, the number of stored values, at 0.', 'Nothing has been pushed yet.', 'size is also the index of the next free slot.', 'Using data.length instead would count the spare slots too.', 'Tracking used storage in a dynamic array.'),
      N(4, 'Creates the first block, data, with capacity slots.', 'Values are written into this block until it is full.', 'new Array(capacity).fill(0) makes the slots; 0 only marks them unused.', 'Reserving n slots at once works when n is known, like reserve() in C++.', 'Allocating storage for a dynamic array.'),
      N(5, 'Takes each number x in input order.', 'Every number must be pushed, in the order it was read.', 'for … of visits the values of nums from first to last.', 'An index loop over nums would do the same with more bookkeeping.', 'Reading values one at a time.'),
      N(6, 'Checks whether the block is full.', 'A full block has no slot for x, so it must grow first.', 'size === capacity means every slot is used.', 'Checking >= is safer in general but cannot differ here.', 'The growth test inside push_back.'),
      N(7, 'Doubles capacity.', 'Doubling keeps the total copying under 2n, so pushes are O(1) on average.', 'capacity becomes twice as large.', 'Adding a fixed number of slots instead brings back O(n²) copying.', 'Geometric growth of a dynamic array.'),
      N(8, 'Makes bigger, a new block with the doubled capacity.', 'The old block cannot grow in place.', 'new Array(capacity).fill(0) creates the slots.', 'Growing by exactly one slot is the brute force.', 'Reallocating storage.'),
      N(9, 'Walks k over every stored value.', 'All stored values must move into the new block.', 'k runs from 0 to size - 1; spare slots are not copied.', 'A built-in copy does the same work out of sight.', 'Copying an array element by element.'),
      N(10, 'Copies data[k] into bigger[k].', 'The stored values keep their positions.', 'Plain index assignment.', 'Skipping the copy would lose the earlier values.', 'Moving data into new storage.'),
      N(12, 'Makes bigger the block, data.', 'Future pushes write into the larger block.', 'data now points at the new array.', 'In C++ the old block would also be freed here.', 'Swapping in reallocated storage.'),
      N(14, 'Writes x into the next free slot.', 'size is exactly the index after the last stored value.', 'Plain index assignment, O(1).', 'Writing at data.length would skip the spare slots.', 'The cheap path of push_back.'),
      N(15, 'Raises size by one.', 'One more slot is now in use and the next free slot moves right.', 'size++ adds one to the count.', 'Forgetting it makes the next push overwrite this value.', 'Keeping a count in step with writes.'),
      N(17, 'Returns the stored values joined by single spaces.', 'Only the first size slots hold values; the rest are spare.', 'slice(0, size) drops the spare slots, then join(\' \') adds the separators.', 'Joining all of data would print the spare zeros too.', 'Printing the used part of a buffer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copies across all doublings add up to less than 2n, so n pushes cost O(n) in total; the block is at most twice as long as needed.' },
  },
  teaching: {
    statement: 'Read n whole numbers and store them, one at a time, in a vector (a growable array) using push_back. Then print the stored numbers in the order they were read, on one line, with a single space between neighbours and no space after the last.',
    inputFormat: 'nums: the n numbers in reading order (n is their count, 1 to 10), each from -100 to 100.',
    outputFormat: 'One line: the numbers separated by single spaces.',
    intuition: 'A vector is an array that can grow. Underneath it is a fixed-size block plus a count. When the block is full it moves to a bigger one, and how much bigger decides whether pushing is cheap.',
    bruteForce: 'Grow the block by exactly one slot per value, copying everything every time: O(n²) copies.',
    optimal: 'Double the block when it is full (what std::vector does): copies total under 2n, so each push_back is O(1) amortised and the whole build is O(n).',
    edgeCases: ['n = 1: one number and no spaces.', 'Negative numbers are stored and printed like any other.', 'Zeros in the input look like spare slots, so size, not the values, decides what is printed.'],
    mistakes: ['Printing a space after every number, which leaves a trailing space.', 'Indexing v[i] on an empty vector instead of using push_back.', 'Printing the whole buffer (capacity) instead of the stored part (size).'],
    hints: ['What happens inside a vector when it is full and you push one more value?', 'If the block doubles each time, how many values are copied in total?'],
    interview: 'Explain size versus capacity and amortised O(1) push_back through doubling; mention reserve() when n is known, and print with a separator only between elements.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '6 -3 0 8 -100' }, why: 'Five pushes: the block doubles 1 → 2 → 4 → 8, and the zero in the input is printed like any value.' },
    { name: 'One number', raw: { nums: '-7' }, why: 'The smallest case: one push, no growth, no spaces in the output.' },
    { name: 'Exactly full', raw: { nums: '1 2 3 4' }, why: 'Four values fill a block of 4 exactly, so nothing spare is printed.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, 10);
    return { nums: Array.from({ length: n }, (): number => randInt(rand, -100, 100)).join(' ') };
  },
});
