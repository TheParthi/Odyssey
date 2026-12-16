import type { Parsed } from '../../../types.js';
import { N, arrayViz, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
}

const header = solveNote(
  'returns the values of nums as one line of text, in their original order, separated by single spaces',
  'nums',
  'A plain function is enough: the list is only read and one string comes back.',
  'Writing a list to output: a log line, a report row, an answer for a judge.',
);

export const printArray = problem<In, string>({
  id: 'print-array',
  title: 'Print Array',
  source: restCredit(1402, 'Print Array', [tufPage('print-array', 'Print Array'), tufPage('read-and-print-the-list', 'Read and Print the List')]),
  family: 'array',
  catalogueIds: ['t1402', 't1433'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100000 to 100000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 numbers, each -100,000 to 100,000. (The original allows up to 100 numbers; ten keep the growing line readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -100000, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { nums: a.input } };
  },
  oracle({ nums }) {
    return nums.map((x) => `${x}`).join(' ');
  },
  format: (o) => o,
  pic(v, input) {
    const parts = Array.isArray(v['parts']) ? (v['parts'] as unknown[]).length : 0;
    const marks: Record<string, number> = {};
    if (typeof v['x'] === 'number' && parts > 0) marks['x'] = parts - 1;
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: input.nums.map((_, k) => k).filter((k) => k < parts) });
  },
  brute: {
    name: 'Grow one string, adding a space before every value but the first',
    idea: 'Keep a text that starts empty. For each value, add a space if something is already written, then add the value. It is correct and one pass, but in languages with fixed strings (Java, Python) every addition copies the whole text so far, so a long line costs O(L²) characters copied. For 100 numbers the difference is negligible.',
    watch: ['text', 'i'],
    pic(v, input) {
      const i = v['i'];
      const marks: Record<string, number> = {};
      if (typeof i === 'number' && i < input.nums.length) marks['i'] = i;
      return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: input.nums.map((_, k) => k).filter((k) => typeof i === 'number' ? k < i : false) });
    },
    listing: `function solve({ nums }) {
  let text = '';
  for (let i = 0; i < nums.length; i++) {
    if (i > 0) {
      text = text + ' ';
    }
    text = text + String(nums[i]);
  }
  return text;
}`,
    notes: [
      header,
      N(2, 'Starts the output text empty.', 'Nothing has been written yet, and each value is appended in turn.', 'A string that grows with every step of the loop.', 'Starting with the first value would need a special case for it.', 'Building output piece by piece.'),
      N(3, 'Visits each position i in the original order.', 'The values must appear exactly as they are stored, left to right.', 'i runs from 0 to the last index.', 'Sorting first would break the required order.', 'A forward pass over a list.'),
      N(4, 'Checks whether something is already written.', 'A space goes between values, never before the first or after the last.', 'Only i = 0 skips the separator.', 'Adding a space after every value would leave a trailing space to trim.', 'Placing separators between items, not around them.'),
      N(5, 'Adds one space after the text so far.', 'It separates the previous value from the one about to be written.', 'String + string makes a new, longer string.', 'Writing text += \' \' is the same statement, shorter.', 'Adding a separator before the next item.'),
      N(7, 'Adds the value at i to the text.', 'Each value appears once, in order, with its minus sign if negative.', 'String(nums[i]) turns the number into its usual decimal text.', 'Concatenating the number directly converts it the same way, less visibly.', 'Appending one item to growing output.'),
      N(9, 'Returns the finished line.', 'Every value has been written with single spaces between.', 'No space at the start or the end.', 'Printing inside the loop is what the original C++ version does.', 'The end of a build-the-output pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(L)', reason: 'n additions in JavaScript, whose engines join strings cheaply; with fixed strings each addition copies the text so far, up to O(L²) characters for an L-character line.' },
  },
  optimal: {
    name: 'Collect the pieces, join once',
    idea: 'Turn each value into text and put the pieces in a list, then join the list with single spaces in one step. The separator rule is handled by join, and the final line is built once, so it is O(L) even where strings cannot grow in place. For at most 100 numbers the gain is small; the habit matters for long outputs.',
    watch: ['parts', 'x'],
    listing: `function solve({ nums }) {
  const parts = [];
  for (const x of nums) {
    parts.push(String(x));
  }
  return parts.join(' ');
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of text pieces.', 'Each value becomes one piece, joined only at the end.', 'A list grows cheaply, one piece at a time.', 'nums.join(\' \') does everything in one call; this spells out what join does.', 'Gathering output pieces before joining (a string builder).'),
      N(3, 'Visits each value x in the original order.', 'The output must keep the stored order.', 'A for...of loop reads the values left to right.', 'An index loop works the same here.', 'A forward pass over a list.'),
      N(4, 'Adds the text form of x to parts.', 'Every value must appear once, minus sign included.', 'String(x) gives its usual decimal text.', 'Pushing the number and letting join convert it also works.', 'Converting items before writing them out.'),
      N(6, 'Joins the pieces with single spaces and returns the line.', 'join puts the separator only between pieces, never at either end.', 'The final string is built in one go.', 'Concatenating in the loop needs a first-item check instead.', 'Producing delimited output from a list.'),
    ],
    complexity: { time: 'O(n)', space: 'O(L)', reason: 'Each value is converted once and the line of L characters is assembled once by join.' },
  },
  teaching: {
    statement: 'Given a list of whole numbers, write them out on one line in the order they are stored, with exactly one space between neighbouring values and none at the start or end. Negative values keep their minus sign. Do not sort or change the list.',
    inputFormat: 'nums: a list of whole numbers, at least one.',
    outputFormat: 'One line of text, for example "-5 0 15 -10".',
    intuition: 'There is one separator fewer than values. Either write a space before every value except the first, or gather the pieces and let a join place the spaces between them.',
    bruteForce: 'Grow one string, adding a space before each value after the first: O(n) appends, but O(L²) characters copied where strings cannot grow in place.',
    optimal: 'Collect the text of each value in a list and join it with spaces once: O(L) work. In C++ the original simply prints each value in a loop.',
    edgeCases: ['A single number → printed alone with no spaces.', 'Negative values keep their minus sign.', 'Zero prints as 0.', 'Repeated values are printed every time they occur.'],
    mistakes: ['Leaving a trailing space after the last value.', 'Sorting the values before printing them.', 'Printing a newline after each value instead of a space.'],
    hints: ['How many spaces does a line of n values need?', 'Which value is the only one with no space in front of it?'],
    interview: 'A pure warm-up: write the loop, get the separators right, and mention a string builder or join for long output.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '-5, 0, 15, -10' }, why: 'Minus signs are kept and zero prints as 0.' },
    { name: 'Single value', raw: { nums: '100000' }, why: 'The smallest input: no separator is ever written.' },
    { name: 'Repeats kept in order', raw: { nums: '3, 3, 1, 3' }, why: 'Values are not sorted or de-duplicated.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 50 : 100000;
    const nums = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { nums: nums.join(', ') };
  },
});
