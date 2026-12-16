import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly A: number;
  readonly B: number;
}

const header = solveNote(
  'returns the larger of A and B as text, or the word "Equal" when they are the same',
  'A and B, two whole numbers that may be negative',
  'A plain function is enough: two values in, one answer out.',
  'Picking the higher of two bids, scores or readings, with a tie reported separately.',
);

function picture(v: Vars, input: In): Viz {
  const sorted = Array.isArray(v['pair']);
  const pair: string[] = sorted ? (v['pair'] as unknown[]).map(S) : ['', ''];
  const tones: Array<Array<'plain' | 'on' | 'muted'>> = [['plain', 'plain'], sorted ? ['muted', 'on'] : ['muted', 'muted']];
  return gridViz([[S(input.A), S(input.B)], pair], {
    rowLabels: ['given', 'sorted'],
    colLabels: ['first', 'second'],
    tones,
    depsLabel: 'the two numbers, and (brute force) the same two in ascending order',
  });
}

export const largestOfTwoNumbers = problem<In, string>({
  id: 'largest-of-two-numbers',
  title: 'Largest of Two Numbers',
  source: restCredit(1207, 'Largest of Two Numbers', [tufPage('largest-of-two-numbers', 'Largest of Two Numbers')]),
  family: 'math',
  catalogueIds: ['t1207'],
  fields: [
    { name: 'A', label: 'A', hint: 'A whole number from -100 to 100.' },
    { name: 'B', label: 'B', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'A and B from -100 to 100, the same as the original limits.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['A'], 'A', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['B'], 'B', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { A: a.input, B: b.input } };
  },
  oracle({ A, B }) {
    const d = Math.sign(A - B);
    return d === 0 ? 'Equal' : S(d > 0 ? A : B);
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Sort the pair and read the end',
    idea: 'Put both numbers in a list, sort it in ascending order, and read the last entry as the larger one; if both entries match, the answer is Equal. It works, but sorting is far more machinery than one comparison needs.',
    watch: ['pair'],
    listing: `function solve({ A, B }) {
  const pair = [A, B].sort((x, y) => x - y);
  if (pair[0] === pair[1]) {
    return 'Equal';
  }
  return String(pair[1]);
}`,
    notes: [
      header,
      N(2, 'Puts A and B in a list sorted from small to large.', 'After sorting, the larger number is always at the end, whichever input it came from.', 'sort with x - y compares numbers by value, so -5 comes before 3.', 'The default sort compares text, which would place -5 after -10 wrongly.', 'Reusing a general tool when the special case is tiny.'),
      N(3, 'Checks whether both sorted entries are the same value.', 'Equal inputs have no larger number; the task wants the word Equal instead.', 'Compares the two entries of the sorted list with ===.', 'Comparing A and B directly gives the same answer without the list.', 'Handling a tie before picking a winner.'),
      N(4, 'Returns the word "Equal" for a tie.', 'The task asks for this exact word when A and B match.', 'Plain text with a capital E and nothing around it.', 'Returning either number would hide that there was a tie.', 'Reporting a special case explicitly.'),
      N(6, 'Returns the last sorted entry, the larger number, as text.', 'Sorting put the larger value at index 1.', 'String turns the number into the text the output needs, keeping a minus sign.', 'Math.max(A, B) gives the same value without sorting.', 'Reading the maximum off the end of a sorted list.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Sorting two items is a fixed amount of work, but it builds a list and calls a comparator for a single decision.' },
  },
  optimal: {
    name: 'Compare directly',
    idea: 'Check for a tie first, then one comparison A > B says which number is larger. No list and no sorting: at most two comparisons.',
    watch: [],
    listing: `function solve({ A, B }) {
  if (A === B) {
    return 'Equal';
  }
  if (A > B) {
    return String(A);
  }
  return String(B);
}`,
    notes: [
      header,
      N(2, 'Checks whether the two numbers are the same.', 'A tie has its own answer, so it must be caught before choosing a larger value.', 'Strict equality of two numbers.', 'Checking A > B first would need the tie split out of the else branch later.', 'Peeling off a special case first.'),
      N(3, 'Returns "Equal" for a tie.', 'The task asks for that word when there is no larger number.', 'Exact text, capital E, nothing else.', 'Returning a number here would make ties look like normal answers.', 'Ending early on a special case.'),
      N(5, 'Checks whether A is the larger one.', 'With ties gone, exactly one of A and B is larger.', 'One comparison; negative values compare correctly, so -3 > -8 is true.', 'Math.max(A, B) folds this test and both returns into one call.', 'Choosing between two values with a single comparison.'),
      N(6, 'Returns A as text when it is larger.', 'A beat B in the comparison above.', 'String keeps the sign, so -3 prints as -3.', 'Returning the number itself would need the caller to format it.', 'Returning the winner of a comparison.'),
      N(8, 'Returns B as text in every remaining case.', 'Not equal and A not larger means B is larger.', 'Reached only when both checks above were false.', 'An else block would say the same with more brackets.', 'The fall-through answer after two tests.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons and no extra storage, whatever the values.' },
  },
  teaching: {
    statement: 'You are given two whole numbers A and B, each possibly negative. Report the larger of the two. If they are the same, report the word Equal instead of a number.',
    inputFormat: 'A and B: whole numbers from -100 to 100.',
    outputFormat: 'The larger number, or the word Equal, with nothing else.',
    intuition: 'There are only three possible relations between two numbers: smaller, equal or larger. Rule out equal first, then one comparison settles the rest.',
    bruteForce: 'Sort the two numbers and read the last one, with a tie check on the sorted pair: constant time, but heavier than needed.',
    optimal: 'Test A === B, then A > B: at most two comparisons, O(1) time and memory.',
    edgeCases: ['Both numbers negative: the one closer to zero is larger (-3 beats -8).', 'A tie, including 0 and 0, must print Equal, not the number.', 'One positive and one negative number.'],
    mistakes: ['Forgetting the tie case and printing the number.', 'Sorting numbers with the default text sort, which misorders negatives.', 'Comparing absolute values, which makes -8 look larger than -3.'],
    hints: ['How many different outcomes can a comparison of two numbers have?', 'Which outcome needs a word instead of a number, and when should you check it?'],
    interview: 'A warm-up: handle the tie first, then one comparison. Mention that Math.max does it in one call but still needs the tie handled separately.',
  },
  examples: [
    { name: 'Second number larger', raw: { A: '12', B: '75' }, why: 'B is larger, so both approaches fall through to their last line.' },
    { name: 'A tie', raw: { A: '6', B: '6' }, why: 'Equal values must print the word Equal.' },
    { name: 'Both negative, first larger', raw: { A: '-3', B: '-8' }, why: '-3 is closer to zero, so it is the larger number.' },
    { name: 'Mixed signs', raw: { A: '-40', B: '9' }, why: 'Any positive number beats any negative one.' },
  ],
  generate(rand) {
    const a = randInt(rand, -100, 100);
    const b = rand() < 0.15 ? a : randInt(rand, -100, 100);
    return { A: S(a), B: S(b) };
  },
});
