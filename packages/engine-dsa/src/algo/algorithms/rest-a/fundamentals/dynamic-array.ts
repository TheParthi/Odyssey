import type { Parsed, Viz } from '../../../types.js';
import { N, arrayViz, intList, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'stores the n input numbers in an array whose size is chosen while the program runs, then returns them as one space-separated line',
  'nums, the numbers that follow n in the input (their count is n)',
  'The allocation is written out as making a block of a chosen size, the way new int[n] does in C++.',
  'Whenever the amount of data is only known once the program is running.',
);

/** The block being filled (block, arr or ptr), with the slot being written marked. */
function picture(v: Vars): Viz {
  const shown = Array.isArray(v['arr']) ? numsOf(v['arr']) : Array.isArray(v['ptr']) ? numsOf(v['ptr']) : Array.isArray(v['block']) ? numsOf(v['block']) : [];
  const marks: Record<string, number> = {};
  const k = v['k'];
  if (typeof k === 'number' && k < shown.length) marks['k'] = k;
  const i = v['i'];
  if (typeof i === 'number' && i < shown.length) marks['i'] = i;
  const n = v['n'];
  const used = typeof n === 'number' ? n : shown.length;
  return arrayViz(shown, { marks, highlight: Object.values(marks), settled: shown.map((_, j): number => j).filter((j) => j < used) });
}

export const dynamicArray = problem<In, string>({
  id: 'dynamic-array',
  title: 'Dynamic Array',
  source: restCredit(1249, 'Dynamic Array', [
    tufPage('pointer-cpp-3', 'Dynamic Array'),
    { label: 'HackerRank: Dynamic Array (a different, harder exercise with the same name)', url: 'https://www.hackerrank.com/challenges/dynamic-array/problem', relation: 'related' },
  ]),
  family: 'array',
  catalogueIds: ['t1249'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 10 whole numbers from -100 to 100, separated by spaces or commas; their count is n.' }],
  limits: '1–10 numbers (the original allows n up to 100), each from -100 to 100 as in the original. The fixed block of the brute force has room for 10, the playground maximum (100 in the original).',
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100, hi: 100 });
    if (!list.ok) return list;
    return { ok: true, input: { nums: list.input } };
  },
  oracle({ nums }) {
    return String(nums).split(',').join(' ');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'A fixed block big enough for the largest n',
    idea: 'Reserve a block of the largest size the input could ever need (MAX cells) before knowing n, read the n numbers into its first n cells, and print only those. It works, but MAX - n cells are wasted every time and the program breaks if n ever exceeds MAX.',
    watch: ['n', 'MAX', 'block', 'pos', 'i', 'out'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const MAX = 10;
  const block = new Array(MAX).fill(0);
  let pos = 0;
  for (let i = 0; i < n; i++) {
    block[i] = nums[pos];
    pos++;
  }
  let out = '';
  for (let i = 0; i < n; i++) {
    out = i === 0 ? String(block[i]) : out + ' ' + String(block[i]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of values that follow in the input.', 'Only the first n cells of the block will hold real data.', 'nums.length is the count the input announces first.', 'In C++ n is read before the numbers and passed to the function.', 'Reading a count before the data it describes.'),
      N(3, 'Fixes MAX, the largest count the program is prepared for.', 'A static array must have its size decided before the program runs.', 'The constant is the playground limit of 10 values.', 'Choosing MAX too small breaks big inputs; too large wastes memory.', 'Static arrays such as int a[100] sized for the worst case.'),
      N(4, 'Reserves a block of MAX cells, all zero.', 'The values need somewhere to go before n is used at all.', 'new Array(MAX).fill(0) makes MAX cells holding 0.', 'The size ignores n, which is exactly the weakness of this approach.', 'Pre-sizing storage for the worst case.'),
      N(5, 'Starts the read position pos at the first input number.', 'The input is a stream read one number at a time, left to right.', 'pos indexes the next unread value in nums.', 'A separate cursor mirrors how cin hands over values in order.', 'Consuming input values in sequence.'),
      N(6, 'Loops i over the first n cells of the block.', 'Exactly n numbers follow in the input, one per cell.', 'i runs from 0 to n - 1, the cells that will be used.', 'Looping to MAX would read input that does not exist.', 'Filling the used prefix of a fixed array.'),
      N(7, 'Stores the next input number in cell i.', 'Each value read must be kept for printing later.', 'nums[pos] is the next value from the stream.', 'Writing to block[i] keeps the numbers in input order.', 'Reading input into an array slot by slot.'),
      N(8, 'Moves the read position on to the next input number.', 'Otherwise the same number would be read for every cell.', 'Adding one to pos steps past the value just consumed.', 'pos always equals i + 1 here, but it models the input cursor.', 'Advancing a cursor over an input stream.'),
      N(10, 'Starts the output line as an empty string.', 'The stored values are written into it with spaces between.', 'An empty string is the neutral start for concatenation.', 'Printing directly would mean handling the separator anyway.', 'Building one line of output.'),
      N(11, 'Loops i over the n used cells again, ignoring the spare ones.', 'Only the first n cells hold data; the rest are still zero.', 'The bound is n, not MAX, so the zeros are never printed.', 'Forgetting this bound prints the unused cells as extra zeros.', 'Reading back only the filled part of a fixed array.'),
      N(12, 'Appends cell i, with a space before it unless it is the first.', 'Values are separated by single spaces with none at the ends.', 'The first value starts the line; later ones get a space first.', 'A conditional separator avoids trimming a trailing space later.', 'Joining values by hand.'),
      N(14, 'Returns the line of stored values.', 'The caller prints exactly this line.', 'out holds the n values in input order, space separated.', 'Returning the text lets the tests compare it directly.', 'Handing back an array\'s printed form.'),
    ],
    complexity: { time: 'O(n)', space: 'O(M)', reason: 'Two passes over the n values, but the block always takes M cells (the worst-case size) whatever n is.' },
  },
  optimal: {
    name: 'Allocate exactly n cells at run time and return the pointer',
    idea: 'Write dynamicArray(size) that makes a new block of exactly size cells while the program runs (new int[size] in C++), reads the next size numbers into it, and returns the block. The caller asks for n cells, so nothing is wasted and any n fits.',
    watch: ['n', 'size', 'arr', 'k', 'ptr'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  function dynamicArray(size) {
    const arr = new Array(size).fill(0);
    for (let k = 0; k < size; k++) {
      arr[k] = nums[k];
    }
    return arr;
  }
  const ptr = dynamicArray(n);
  return ptr.join(' ');
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of values that follow in the input.', 'The block is sized from this count while the program runs.', 'nums.length gives the count announced before the numbers.', 'Knowing n first is what makes an exact allocation possible.', 'Reading a size before allocating storage for it.'),
      N(3, 'Enters dynamicArray with size, the number of cells to create.', 'Putting the allocation in a function lets any caller ask for any size.', 'size receives n from the caller.', 'The C++ signature is int* dynamicArray(int n).', 'Factory functions that build and hand back a buffer.'),
      N(4, 'Creates a new block of exactly size cells, all zero.', 'Memory is taken only once the real size is known.', 'new Array(size).fill(0) plays the part of new int[size].', 'A size decided at run time is what makes the array dynamic.', 'Heap allocation when the size comes from input.'),
      N(5, 'Loops k over every cell of the new block.', 'Each cell receives the next number from the input.', 'k runs from 0 to size - 1, the whole block.', 'The bound equals the block size, so no cell is left unused.', 'Filling a freshly allocated buffer.'),
      N(6, 'Stores the k-th input number in cell k.', 'The values must be kept in input order for printing.', 'nums[k] is the k-th value after n in the input.', 'In C++ this is cin >> arr[k], reading straight into the block.', 'Reading input into dynamic storage.'),
      N(8, 'Returns the block, which in C++ means returning its address.', 'The caller needs to reach the values after the function ends.', 'The array reference plays the role of the returned pointer.', 'Heap memory outlives the call, unlike a local array, so this is safe.', 'Handing a buffer the caller now owns (and must delete[] in C++).'),
      N(10, 'Calls dynamicArray with n and keeps the returned pointer.', 'The caller reads the values back through this pointer.', 'ptr refers to the same block the function filled.', 'Storing the pointer is the only way to reach the block later.', 'Receiving a buffer from an allocating helper.'),
      N(11, 'Returns the values joined by single spaces.', 'The caller prints the numbers in input order on one line.', 'join puts one space between neighbours and none at the ends.', 'join avoids hand-written separator checks.', 'Printing an array read back through a pointer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass reads n values into a block of exactly n cells, so memory matches the input size.' },
  },
  teaching: {
    statement: 'A number n is read, followed by n whole numbers. Write dynamicArray(n), which creates an integer array of exactly n cells while the program is running, reads the next n numbers into it in order, and returns a pointer to the array. The caller then prints the numbers on one line separated by single spaces.',
    inputFormat: 'nums: the n numbers that follow n in the input, 1 to 10 whole numbers from -100 to 100 here; n is their count.',
    outputFormat: 'One line: the stored numbers in input order, separated by single spaces.',
    intuition: 'A plain array needs its size before the program runs, but here the size is only known after reading n. Asking for memory at run time solves that: request exactly n cells, fill them, and pass back where they are.',
    bruteForce: 'Reserve a fixed block for the largest possible n, fill its first n cells and print only those. Correct for small inputs, but it wastes the unused cells and fails if n is ever larger than the fixed size.',
    optimal: 'Inside dynamicArray(n), allocate exactly n cells (new int[n]), read the n numbers into them and return the pointer. O(n) time and O(n) space, with nothing wasted.',
    edgeCases: ['n = 1: a block of one cell is allocated and one number printed.', 'Negative numbers are stored and printed with their sign.', 'Repeated values are stored in separate cells like any others.'],
    mistakes: ['Returning the address of a local array: it disappears when the function returns.', 'Forgetting delete[] in C++, leaking the block once it is no longer needed.', 'Printing all cells of an oversized block, which shows unused zeros.'],
    hints: ['When do you learn how many numbers there are: before or while the program runs?', 'Which C++ operator asks for memory whose size is a variable?', 'Why is it safe to return heap memory but not a local array?'],
    interview: 'Contrast stack arrays (size fixed at compile time, freed at return) with heap arrays (size chosen at run time, live until delete[]). Mention that std::vector wraps exactly this and frees the memory for you, which is why idiomatic C++ rarely calls new[] directly.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '14 -6 0 33' }, why: 'Four values with a negative and a zero, so every line of both approaches runs.' },
    { name: 'One value', raw: { nums: '-1' }, why: 'n = 1, the smallest case: a one-cell block and a line with no spaces.' },
    { name: 'Full block', raw: { nums: '9 8 7 6 5 4 3 2 1 0' }, why: 'n equals the fixed size, so the brute force wastes nothing here, while the dynamic block is the same size.' },
    { name: 'Range ends', raw: { nums: '-100 100' }, why: 'The smallest and largest allowed numbers.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, 10);
    const out: number[] = [];
    for (let k = 0; k < n; k++) out.push(randInt(rand, -100, 100));
    return { nums: out.join(' ') };
  },
});
