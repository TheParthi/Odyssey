import type { Parsed, Viz } from '../../../types.js';
import { N, arrayViz, intList, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'prints the n numbers of an array reached only through a pointer to its first element, as one line separated by single spaces',
  'nums, the values stored in the array (their count is n)',
  'JavaScript has no raw pointers, so memory is an array and a pointer is an index into it.',
  'Any C or C++ routine handed a bare pointer and a length instead of a container.',
);

/** Memory with the array starting at address p; marks show the pointer, the read position and the end. */
function picture(v: Vars): Viz {
  const mem = Array.isArray(v['memory']) ? numsOf(v['memory']) : [];
  const marks: Record<string, number> = {};
  const p = v['p'];
  if (typeof p === 'number' && p < mem.length) marks['p'] = p;
  const i = v['i'];
  if (typeof p === 'number' && typeof i === 'number' && p + i < mem.length) marks['p+i'] = p + i;
  const q = v['q'];
  if (typeof q === 'number' && q < mem.length) marks['q'] = q;
  const settled: number[] = [];
  const done = typeof p === 'number' ? (typeof q === 'number' ? q : typeof i === 'number' ? p + i : -1) : -1;
  for (let k = typeof p === 'number' ? p : mem.length; k < done && k < mem.length; k++) settled.push(k);
  return arrayViz(mem, { marks, highlight: [...new Set(Object.values(marks))], settled });
}

export const pointerTraversal = problem<In, string>({
  id: 'pointer-traversal',
  title: 'Pointer Traversal',
  source: restCredit(1248, 'Pointer Traversal', [tufPage('pointer-cpp-2', 'Pointer Traversal')]),
  family: 'array',
  catalogueIds: ['t1248'],
  fields: [{ name: 'nums', label: 'Array values', hint: '1 to 8 whole numbers from -100 to 100, separated by spaces or commas; their count is n.' }],
  limits: '1–8 values (the original allows n up to 100), each from -100 to 100 as in the original. Memory cells 0 and 1 hold other data, so the array starts at address 2.',
  parse(raw): Parsed<In> {
    const list = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: -100, hi: 100 });
    if (!list.ok) return list;
    return { ok: true, input: { nums: list.input } };
  },
  oracle({ nums }) {
    return String(nums).replace(/,/g, ' ');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Offset from the base address, add each space by hand',
    idea: 'Keep p fixed at the first element and read the k-th value at address p + i, the same as *(p + i) or p[i] in C++. Append each value to a growing string and add a space after every value except the last, so no trailing space is printed.',
    watch: ['n', 'memory', 'p', 'line', 'i'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const memory = [0, 0, ...nums];
  const p = 2;
  let line = '';
  for (let i = 0; i < n; i++) {
    line = line + String(memory[p + i]);
    if (i < n - 1) {
      line = line + ' ';
    }
  }
  return line;
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of values in the array.', 'The pointer alone does not say where the array ends, so the length is passed separately.', 'nums.length is the count of values the learner typed in.', 'In C++ n arrives as its own int argument beside the pointer.', 'Any function that gets a raw pointer must also get a length or a sentinel.'),
      N(3, 'Lays out memory: two unrelated cells, then the array values.', 'Putting other data first shows that a pointer need not be address 0.', 'The spread copies the values into cells 2, 3, 4 and onwards.', 'A bare copy of nums would hide the idea that the array lives somewhere in memory.', 'Modelling memory to show what a pointer does in a language without them.'),
      N(4, 'Sets the pointer p to 2, the address of the first element.', 'Every later read is measured from this base address.', 'The address is the index of the first array cell in the memory model.', 'In C++ the caller passes the array name, which decays to this address.', 'Receiving an array as a pointer to its first element.'),
      N(5, 'Starts the output line as an empty string.', 'Values are appended to it one by one as they are read.', 'An empty string is the neutral start for repeated concatenation.', 'Printing straight away would make the trailing-space rule harder to see.', 'Building one line of output piece by piece.'),
      N(6, 'Loops i over the offsets 0 to n - 1.', 'Each offset names one element counted from the base address.', 'i starts at 0 because the first element sits at p itself.', 'Stopping at n, not at the end of memory, keeps reads inside the array.', 'Visiting every element of a pointer-and-length array.'),
      N(7, 'Reads the value at address p + i and appends it to the line.', 'This is the dereference *(p + i): follow the address, take the number.', 'memory[p + i] adds the offset to the base and reads that cell.', 'p itself never moves, so the base stays available for every read.', 'Pointer arithmetic with a fixed base, the same as p[i].'),
      N(8, 'Checks whether this value is not the last one.', 'A space separates values, but none may follow the last one.', 'The last offset is n - 1, so a smaller i still has a value after it.', 'Trimming the line afterwards would also work but hides the rule.', 'Separator logic whenever output forbids a trailing delimiter.'),
      N(9, 'Appends one space after the value just written.', 'The next value needs a single space between it and this one.', 'Concatenation adds the space character to the end of line.', 'Adding the space before each value except the first is the equal choice.', 'Joining items by hand with a separator.'),
      N(12, 'Returns the finished line of values.', 'The caller prints exactly this line followed by a newline.', 'line now holds every value with single spaces between them.', 'The C++ function prints instead of returning; returning lets the tests compare.', 'Handing back the printed form of an array.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One read per element through the base address; the output line grows to hold all n values.' },
  },
  optimal: {
    name: 'Move the pointer itself until it reaches the end',
    idea: 'Compute end = p + n, the address just past the last element. Copy p into a moving pointer q, read the value q points to, then step q forward by one, until q reaches end. Collect the values and join them with single spaces at the end.',
    watch: ['n', 'memory', 'p', 'end', 'parts', 'q'],
    listing: `function solve({ nums }) {
  const n = nums.length;
  const memory = [0, 0, ...nums];
  const p = 2;
  const end = p + n;
  const parts = [];
  let q = p;
  while (q < end) {
    parts.push(memory[q]);
    q++;
  }
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Sets n to the number of values in the array.', 'The pointer cannot tell where the array stops, so the length comes separately.', 'nums.length counts the values that were typed in.', 'In C++ n is the second argument of printArray.', 'Any pointer-plus-length interface in C or C++.'),
      N(3, 'Lays out memory: two unrelated cells, then the array values.', 'The array sits somewhere inside a larger memory, not necessarily at address 0.', 'The spread places the values in cells 2 and onwards.', 'Keeping other cells in front makes the base address visible.', 'Showing pointers in a language whose numbers have no addresses.'),
      N(4, 'Sets the pointer p to 2, the address of the first element.', 'This is the only handle the function gets on the array.', 'The index of the first array cell stands in for its address.', 'In C++ passing the array name hands over exactly this pointer.', 'Receiving an array as a pointer to its first element.'),
      N(5, 'Computes end, the address one past the last element.', 'The walk stops when the moving pointer reaches this address.', 'Base plus length gives the first address outside the array.', 'Comparing addresses avoids keeping a separate counter.', 'The begin/end pair that C++ iterators and STL algorithms use.'),
      N(6, 'Starts an empty list for the values read.', 'The values are joined with spaces once they have all been read.', 'An empty array grows by one entry per element.', 'Joining at the end makes the no-trailing-space rule automatic.', 'Collecting output pieces before writing one line.'),
      N(7, 'Copies the base address into the moving pointer q.', 'q advances through the array while p keeps the start.', 'Copying a pointer copies the address, not the values.', 'Moving p itself would also work, but the start would be lost.', 'Walking a buffer with a cursor pointer.'),
      N(8, 'Repeats while q is still before the end address.', 'Every address from p up to end - 1 holds one element.', 'The condition compares two addresses, not two values.', 'Using < rather than != stays safe if q ever jumped past end.', 'The classic pointer loop for (q = p; q < p + n; q++).'),
      N(9, 'Reads the value q points to and stores it in parts.', 'This is *q, the dereference that gives the current element.', 'memory[q] follows the address in q to its cell.', 'Reading through q rather than nums shows the pointer doing the work.', 'Reading each element of an array through a pointer.'),
      N(10, 'Moves q forward to the next element.', 'Without this step the loop would read the same cell forever.', 'Adding one to the address moves to the next cell in memory.', 'In C++ q++ moves by one int, which is exactly one element.', 'Pointer increment while walking a contiguous block.'),
      N(12, 'Returns the values joined by single spaces.', 'The caller prints this line and then moves to a new line.', 'join puts one space between neighbours and none after the last.', 'join avoids the per-value separator check of the brute force.', 'Formatting a list of values for space-separated output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The pointer visits each of the n cells once; the joined line holds all n values.' },
  },
  teaching: {
    statement: 'An array of n whole numbers is stored in memory, and a function receives only a pointer p to its first element plus the count n. Using that pointer, print every element in order on one line, separated by single spaces, with no space after the last one.',
    inputFormat: 'nums: the array values, 1 to 8 whole numbers from -100 to 100 here (n is their count). In the program the array is reached through a pointer to its first element.',
    outputFormat: 'One line: the n values in order, separated by single spaces, with no trailing space.',
    intuition: 'An array is a run of cells next to each other in memory. Knowing the address of the first cell and how many cells there are is enough to reach every element: either add an offset to the base address or step a pointer forward one cell at a time.',
    bruteForce: 'Leave p at the start and read the element at p + i for i = 0 to n - 1, appending each value to a string and adding a space after every value except the last.',
    optimal: 'Compute end = p + n, copy p into a moving pointer q, and while q < end read the value at q and step q forward. Join the values with single spaces. Each element is read once: O(n) time.',
    edgeCases: ['n = 1: a single value is printed with no space at all.', 'Negative values print with their minus sign, like -7.', 'All values equal: the pointer still visits every cell once.'],
    mistakes: ['Looping while q <= end, which reads one cell past the array.', 'Printing a space after every value, leaving a trailing space at the end of the line.', 'Incrementing the value (*q)++ instead of the pointer q++, so the walk never moves.'],
    hints: ['Where does the array end if it starts at address p and has n elements?', 'What does adding 1 to a pointer do in terms of array elements?', 'How can you place a space only between two values?'],
    interview: 'Explain that p[i] and *(p + i) are the same thing, that pointer arithmetic moves by whole elements, and that a raw pointer carries no length, which is why n is passed alongside it. Mention that std::span or a begin/end pair is the modern way to pass a view of an array.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '7 -3 0 12 -40' }, why: 'Five values with both signs and a zero, so every line of both walks runs and minus signs survive.' },
    { name: 'One element', raw: { nums: '-88' }, why: 'n = 1, the smallest case: the value is printed with no space before or after it.' },
    { name: 'Range ends', raw: { nums: '100 -100 100' }, why: 'The largest and smallest allowed values, including a repeat.' },
    { name: 'Eight values', raw: { nums: '1 1 2 3 5 8 13 21' }, why: 'The playground maximum, so the pointer walks the longest run of cells.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, 8);
    const out: number[] = [];
    for (let k = 0; k < n; k++) out.push(randInt(rand, -100, 100));
    return { nums: out.join(' ') };
  },
});
