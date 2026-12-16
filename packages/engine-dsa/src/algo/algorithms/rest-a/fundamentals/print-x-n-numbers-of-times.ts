import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly x: number;
  readonly n: number;
}

const header = solveNote(
  'returns the one line that is printed: the number x written n times, with a single space between copies',
  'x, the number to print, and n, how many times',
  'A plain function is enough: the whole task is one loop or one library call.',
  'Producing separated output, such as a row of values, a CSV line or a repeated pattern.',
);

/** The copies printed so far, as boxes. */
const copiesPic = (x: number, count: number) => arrayViz(Array.from({ length: count }, () => x), { highlight: count > 0 ? [count - 1] : [] });

export const printXNNumbersOfTimes = problem<In, string>({
  id: 'print-x-n-numbers-of-times',
  title: 'Print X N numbers of times',
  source: restCredit(1038, 'Print X N numbers of times', [tufPage('print-x-n-numbers-of-times', 'Print X N numbers of times')]),
  family: 'array',
  catalogueIds: ['t1038'],
  fields: [
    { name: 'x', label: 'x', hint: 'A whole number from -100 to 100: the value to print.' },
    { name: 'n', label: 'n', hint: 'A whole number from 0 to 100: how many copies to print.' },
  ],
  limits: 'x from -100 to 100; n from 0 to 100, the same as the original limits.',
  parse(raw): Parsed<In> {
    const x = intValue(raw['x'], 'x', -100, 100);
    if (!x.ok) return x;
    const n = intValue(raw['n'], 'n', 0, 100);
    if (!n.ok) return n;
    return { ok: true, input: { x: x.input, n: n.input } };
  },
  oracle({ x, n }) {
    return `${S(x)} `.repeat(n).trimEnd();
  },
  format: (o) => (o === '' ? '(an empty line)' : o),
  pic(v, input) {
    return copiesPic(input.x, Array.isArray(v['copies']) ? (v['copies'] as number[]).length : 0);
  },
  brute: {
    name: 'Build the line copy by copy',
    idea: 'Start from an empty line and repeat n times: put a space first unless this is the first copy, then write x. The test for the first copy keeps a space from appearing at the start or the end.',
    watch: ['k', 'line'],
    pic(v, input) {
      const line = typeof v['line'] === 'string' ? v['line'] : '';
      return copiesPic(input.x, line === '' ? 0 : line.split(' ').length);
    },
    listing: `function solve({ x, n }) {
  let line = '';
  for (let k = 0; k < n; k++) {
    if (k > 0) {
      line += ' ';
    }
    line += String(x);
  }
  return line;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty line.', 'When n is 0 nothing is added, and the empty line is exactly the expected output.', 'A string variable that grows as copies are written.', 'Printing directly inside the loop is what a console program would do; building the string lets the result be checked.', 'Accumulating output before showing it.'),
      N(3, 'Repeats once for each copy, n times.', 'Exactly n copies of x must appear.', 'k counts 0, 1, ..., n - 1; with n = 0 the body never runs.', 'Counting from 1 to n works equally well.', 'A loop that runs a known number of times.'),
      N(4, 'Checks whether this is not the first copy.', 'A space goes between copies, never before the first one.', 'k > 0 is false only on the first pass.', 'Adding a space after every copy and trimming at the end also works.', 'Placing separators between items, not around them.'),
      N(5, 'Adds a single space before this copy.', 'It separates this copy from the previous one.', 'String concatenation with +=.', 'Collecting copies in an array and joining them is the optimal approach.', 'Writing a separator.'),
      N(7, 'Writes the number x.', 'One more copy is now on the line.', 'String(x) turns the number into text, keeping a minus sign for negative x.', 'Template literals give the same text.', 'Appending one item to the output.'),
      N(9, 'Returns the finished line.', 'All n copies are on it.', 'It is empty when n is 0.', 'A trailing newline is left to whoever prints it.', 'Handing back accumulated output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The loop runs n times; the line holds n copies of x plus n - 1 spaces.' },
  },
  optimal: {
    name: 'Make n copies and join them with spaces',
    idea: 'Make an array that holds x n times, then let join place one space between neighbours. join never puts a separator before the first item or after the last, so no special case is needed.',
    watch: ['copies'],
    listing: `function solve({ x, n }) {
  const copies = new Array(n).fill(x);
  return copies.join(' ');
}`,
    notes: [
      header,
      N(2, 'Makes an array holding x in each of its n slots.', 'The separator rule is then entirely join\'s job.', 'new Array(n) makes n empty slots and fill puts x in all of them.', 'Array.from({ length: n }, () => x) builds the same array.', 'Creating n identical items in one call.'),
      N(3, 'Joins the copies with single spaces and returns the line.', 'join puts the separator only between neighbours, so the first-copy test disappears.', 'An empty array joins to the empty string, which handles n = 0.', 'A loop with a first-copy check, as in the brute force, does the same by hand.', 'Joining items with a separator.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The array and the joined line each hold n copies; both are built in one pass.' },
  },
  teaching: {
    statement: 'Given a number x and a count n, print x exactly n times on one line, with one space between consecutive copies and no space at the start or end. When n is 0 the line is empty.',
    inputFormat: 'x: a whole number, possibly negative. n: how many copies, possibly 0.',
    outputFormat: 'One line of n copies of x separated by single spaces. Here an empty line is shown as "(an empty line)".',
    intuition: 'Printing a value n times is a counting loop. The only care needed is the spaces: there are n - 1 of them, between copies, so either skip the space on the first copy or let a join function handle it.',
    bruteForce: 'Loop n times, writing a space before every copy but the first, then x: O(n).',
    optimal: 'Build n copies and join them with a space: O(n), with no first-copy case to remember.',
    edgeCases: ['n = 0 → nothing but the line break: an empty line.', 'Negative x such as -7 is printed with its minus sign.', 'n = 1 → just x, with no spaces at all.', 'x = 0 prints zeros like any other number.'],
    mistakes: ['Printing a space after every copy, leaving a trailing space that a strict checker rejects.', 'Running the loop n + 1 times by using <= n with k starting at 0.', 'Printing each copy on its own line instead of on one line.'],
    hints: ['How many spaces does a line of n copies contain?', 'Which copy is the only one with no space in front of it?'],
    interview: 'A warm-up: confirm the separator and the n = 0 case, then write the loop. Mentioning join, or printing the separator before every item except the first, shows care with output formats.',
  },
  examples: [
    { name: 'Five copies', raw: { x: '7', n: '5' }, why: 'An ordinary case: four spaces separate five copies of 7.' },
    { name: 'Negative x', raw: { x: '-12', n: '3' }, why: 'The minus sign is part of each copy.' },
    { name: 'n is zero', raw: { x: '4', n: '0' }, why: 'The loop never runs and the line stays empty.' },
    { name: 'A single copy', raw: { x: '100', n: '1' }, why: 'One copy needs no separator at all.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 0 : rand() < 0.5 ? randInt(rand, 1, 6) : randInt(rand, 0, 100);
    return { x: S(randInt(rand, -100, 100)), n: S(n) };
  },
});
