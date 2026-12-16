import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly N: number;
}

const header = solveNote(
  'returns the numbers 1 to N in increasing order, separated by single spaces',
  'N, a whole number from 1 to 20',
  'A plain function with one counting loop is enough; no data structure beyond the output.',
  'The first counting loop: numbering lines, listing pages, producing test sequences.',
);

/** The numbers 1..N; those already written are settled and the current one is lit. */
function picture(v: Vars, input: In): Viz {
  const all: number[] = Array.from({ length: input.N }, (_, k): number => k + 1);
  const values = Array.isArray(v['values']) ? (v['values'] as unknown[]).length : null;
  const text = typeof v['text'] === 'string' ? v['text'] : null;
  const written = values ?? (text === null || text === '' ? 0 : text.split(' ').length);
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  return arrayViz(all, {
    marks: i === null || i > input.N ? {} : { i: i - 1 },
    highlight: i === null || i > input.N ? [] : [i - 1],
    settled: all.slice(0, written).map((_, k): number => k),
  });
}

export const countUp = problem<In, string>({
  id: 'count-up',
  title: 'Count Up',
  source: restCredit(1390, 'Count Up', [tufPage('count-up', 'Count Up')]),
  family: 'math',
  catalogueIds: ['t1390'],
  fields: [{ name: 'N', label: 'N', hint: 'A whole number from 1 to 20. The numbers 1 to N are listed.' }],
  limits: 'N from 1 to 20, the same as the original limit.',
  parse(raw): Parsed<In> {
    const n = intValue(raw['N'], 'N', 1, 20);
    if (!n.ok) return n;
    return { ok: true, input: { N: n.input } };
  },
  oracle({ N: value }) {
    let out = S(value);
    for (let k = value - 1; k >= 1; k--) out = `${S(k)} ${out}`;
    return out;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Build the text, checking for a separator each time',
    idea: 'Count i from 1 to N and append each number to a growing piece of text. Before every number except the first, add a space. This works, but it asks "is this the first one?" on every pass just to avoid a stray space.',
    watch: ['text', 'i'],
    listing: `function solve({ N }) {
  let text = '';
  for (let i = 1; i <= N; i++) {
    if (i > 1) {
      text += ' ';
    }
    text += String(i);
  }
  return text;
}`,
    notes: [
      header,
      N(2, 'Starts the output as an empty piece of text.', 'Numbers are appended one by one, so the text must start with nothing in it.', 'text is a string that grows on every pass of the loop below.', 'Collecting numbers in an array and joining at the end avoids the separator test; that is the optimal approach.', 'Building output a piece at a time.'),
      N(3, 'Counts i from 1 up to N, one step at a time.', 'The task lists every whole number from 1 to N, in increasing order.', 'i starts at 1, the test i <= N includes N itself, and i++ moves to the next value.', 'Starting at 0 would list 0, which the task does not want.', 'The standard counting loop over a closed range.'),
      N(4, 'Checks whether a number has already been written.', 'Spaces go between numbers, so the very first number must not get one in front.', 'i > 1 is true on every pass except the first.', 'Checking text !== \'\' says the same thing by looking at the output instead.', 'Joining items with a separator by hand.'),
      N(5, 'Adds one space before the next number.', 'Single spaces separate the numbers, with none at the start or end.', 'Appends exactly one space character to text.', 'Adding the space after each number would leave one extra at the end.', 'Writing separators between items, not after them.'),
      N(7, 'Appends the current number to the text.', 'Every number from 1 to N must appear exactly once.', 'String(i) writes the digits of i, e.g. 12 becomes "12".', 'Template text would work too; String keeps the step plain.', 'Turning numbers into output text.'),
      N(9, 'Returns the finished line of numbers.', 'After the loop every number from 1 to N has been written with single spaces between.', 'The text has no leading or trailing space because of the check on line 4.', 'Printing inside the loop would mix the logic with output.', 'Returning the result once it is complete.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'The loop runs N times with one check and one append per pass; the text holds about N numbers.' },
  },
  optimal: {
    name: 'Collect, then join once',
    idea: 'Put the numbers 1 to N into a list, then join the list with a single space between neighbours. The join places separators only between items, so the loop needs no "is this the first?" check at all.',
    watch: ['values', 'i'],
    listing: `function solve({ N }) {
  const values = [];
  for (let i = 1; i <= N; i++) {
    values.push(i);
  }
  return values.join(' ');
}`,
    notes: [
      header,
      N(2, 'Creates an empty list for the numbers.', 'Gathering the numbers first leaves the spacing to a single join at the end.', 'values grows by one number on every pass of the loop.', 'Appending to a string directly needs a separator test on every pass, as in the brute force.', 'Collect-then-format, the usual way to build delimited output.'),
      N(3, 'Counts i from 1 up to N, one step at a time.', 'Every whole number from 1 to N belongs in the list, in increasing order.', 'i starts at 1 and the test i <= N includes N itself.', 'Counting down and reversing would also work but adds a step.', 'The standard counting loop over a closed range.'),
      N(4, 'Adds the current number to the end of the list.', 'Numbers go in the order they are counted, so the list ends up increasing.', 'push appends at the end in constant time.', 'Array.from({ length: N }, …) builds the same list without an explicit loop.', 'Building a list in order.'),
      N(6, 'Joins the numbers with single spaces and returns the text.', 'join puts the separator only between items, so there is no stray space at either end.', 'For N = 1 the list has one item and the result is just "1".', 'Writing numbers and spaces by hand needs the first-item check the brute force uses.', 'Producing space- or comma-separated output.'),
    ],
    complexity: { time: 'O(N)', space: 'O(N)', reason: 'One pass to fill the list and one join over it; the list and the text each hold N numbers.' },
  },
  teaching: {
    statement: 'Given a whole number N, list every whole number from 1 up to N in increasing order on one line, with one space between neighbouring numbers.',
    inputFormat: 'N: a whole number from 1 to 20.',
    outputFormat: 'The numbers 1, 2, …, N separated by single spaces, with no space at the start or end.',
    intuition: 'A loop that starts at 1 and stops after N visits exactly the numbers wanted; the only care needed is where the spaces go.',
    bruteForce: 'Append each number to a string, adding a space first whenever it is not the first number: O(N) with a check on every pass.',
    optimal: 'Collect 1..N in a list and join it with spaces once: O(N), and separators can never be misplaced.',
    edgeCases: ['N = 1: the output is the single number 1, with no spaces at all.', 'N = 20: two-digit numbers appear, which must not be split or padded.', 'The output must not start at 0 or end with a trailing space.'],
    mistakes: ['Starting the loop at 0, which lists an extra 0.', 'Using i < N and missing N itself.', 'Printing a space after every number, leaving a trailing space at the end of the line.'],
    hints: ['Where should the loop start and what exact condition makes it include N?', 'How can you place a separator between numbers without testing on every pass?'],
    interview: 'A first-loop question: get the bounds right (1 and N inclusive), then answer the usual follow-up about avoiding a per-item check by joining a list or printing the first number before the loop.',
  },
  examples: [
    { name: 'A short count', raw: { N: '6' }, why: 'Lists 1 to 6 with one space between each pair.' },
    { name: 'Smallest N', raw: { N: '1' }, why: 'Only one number, so no separator is ever written.' },
    { name: 'Two-digit numbers', raw: { N: '12' }, why: 'From 10 on each number has two digits, kept whole.' },
  ],
  generate(rand) {
    return { N: S(randInt(rand, 0, 3) === 0 ? randInt(rand, 1, 3) : randInt(rand, 1, 20)) };
  },
});
