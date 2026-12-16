import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'returns "First" if a is larger, "Second" if b is larger, or "Equal" if they are the same',
  'a and b',
  'A plain function is enough: the answer depends on one comparison of two numbers.',
  'Any three-way decision: ahead, behind or level, such as comparing two scores.',
);

/** The two numbers with the relation being tested, and the verdict once known. */
function comparePic(input: In, test: string | null, verdict: unknown): Viz {
  const shown = typeof verdict === 'string' && verdict !== '' ? verdict : '?';
  return gridViz([[S(input.a), test ?? 'vs', S(input.b), shown]], {
    rowLabels: ['compare'],
    colLabels: ['a', 'relation tested', 'b', 'verdict'],
    tones: [[0, 1, 2, 3].map((c) => (c === 1 && test !== null ? ('on' as const) : c === 3 && shown !== '?' ? ('done' as const) : ('plain' as const)))],
    depsLabel: test === null ? 'the two numbers' : `testing a ${test} b`,
  });
}

export const relationalOperators = problem<In, string>({
  id: 'relational-operators',
  title: 'Relational Operators',
  source: restCredit(1298, 'Relational Operators', [tufPage('relational-operators', 'Relational Operators')]),
  family: 'math',
  catalogueIds: ['t1298'],
  fields: [
    { name: 'a', label: 'a', hint: 'A whole number from -100 to 100.' },
    { name: 'b', label: 'b', hint: 'A whole number from -100 to 100.' },
  ],
  limits: 'a and b from -100 to 100, the same as the original.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', -100, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', -100, 100);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const words: Record<string, string> = { '-1': 'Second', '0': 'Equal', '1': 'First' };
    return words[S(Math.sign(a - b))] ?? 'Equal';
  },
  format: (o) => o,
  pic(_v, input, line) {
    const test = line === 2 ? '>' : line === 4 ? '<' : null;
    const verdict = line === 3 ? 'First' : line === 5 ? 'Second' : line === 7 ? 'Equal' : null;
    return comparePic(input, test, verdict);
  },
  brute: {
    name: 'Three separate comparisons',
    idea: 'Ask all three questions on their own: is a bigger, is b bigger, are they equal? Exactly one is true, and it stores the word. Clear, but every comparison runs even after the answer is known.',
    watch: ['answer'],
    pic(v, input, line) {
      const test = line === 3 ? '>' : line === 6 ? '<' : line === 9 ? '===' : null;
      return comparePic(input, test, v['answer']);
    },
    listing: `function solve({ a, b }) {
  let answer = '';
  if (a > b) {
    answer = 'First';
  }
  if (a < b) {
    answer = 'Second';
  }
  if (a === b) {
    answer = 'Equal';
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts answer as an empty string.', 'Exactly one of the three checks below fills it in.', 'let allows the later assignment to replace it.', 'Starting with "Equal" would let the last check go, but hides the third case.', 'Collecting an answer that checks will decide.'),
      N(3, 'Checks whether a is greater than b.', 'That case is answered "First".', 'The > operator gives true or false.', 'Checking b < a is the same question written the other way.', 'The greater-than relation.'),
      N(4, 'Records "First".', 'The first number is the larger one.', 'A plain assignment of the word.', 'Returning at once would skip the other two checks.', 'Recording which case matched.'),
      N(6, 'Checks whether a is less than b.', 'That case is answered "Second".', 'The < operator; this runs even when the first check passed.', 'An else if would skip it after a match.', 'The less-than relation.'),
      N(7, 'Records "Second".', 'The second number is the larger one.', 'A plain assignment of the word.', 'Spelling must match exactly: "Second" with a capital S.', 'Recording which case matched.'),
      N(9, 'Checks whether a equals b.', 'That case is answered "Equal".', '=== compares numbers by value without type conversion.', '== would also work for two numbers, but === is the safe habit.', 'The equality relation.'),
      N(10, 'Records "Equal".', 'Neither number is larger.', 'A plain assignment of the word.', 'Nothing else can be true at this point if this check passed.', 'Recording which case matched.'),
      N(12, 'Returns the word the checks decided.', 'Exactly one of the three relations holds for any two numbers.', 'answer is never empty here.', 'Printing it matches a console exercise; returning allows checking.', 'Handing back the result of a series of checks.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three fixed comparisons run every time, and one short string is stored.' },
  },
  optimal: {
    name: 'If / else if / else, returning at once',
    idea: 'Two comparisons are enough: if a > b the answer is "First", else if a < b it is "Second", and if both failed the numbers must be equal, so the final else needs no test at all.',
    watch: [],
    listing: `function solve({ a, b }) {
  if (a > b) {
    return 'First';
  } else if (a < b) {
    return 'Second';
  } else {
    return 'Equal';
  }
}`,
    notes: [
      header,
      N(2, 'Checks whether a is greater than b.', 'If so, the answer is known immediately.', 'The > operator gives true or false.', 'Testing equality first works just as well.', 'The first rung of an else-if ladder.'),
      N(3, 'Returns "First".', 'The first number is the larger one.', 'The return ends the function; no other branch runs.', 'Assigning to a variable and returning later is longer.', 'Leaving as soon as the answer is known.'),
      N(4, 'Taken when a is less than b.', 'Reaching this test means a is not greater than b.', 'Tested only because the first condition was false.', 'A separate if would run even after "First".', 'A middle rung of an else-if ladder.'),
      N(5, 'Returns "Second".', 'The second number is the larger one.', 'An early return with the word.', 'The exact capitalisation matters for checking.', 'Leaving as soon as the answer is known.'),
      N(7, 'Returns "Equal" when neither is larger.', 'a is not greater and not smaller, so the two must be equal.', 'The final else needs no condition.', 'An explicit else if (a === b) would repeat what is known.', 'The default branch of a three-way decision.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons, stopping at the first that passes; nothing is stored.' },
  },
  teaching: {
    statement: 'Given two whole numbers a and b, say which is larger using comparison operators. Return the word "First" when a is larger, "Second" when b is larger, and "Equal" when they are the same.',
    inputFormat: 'a and b: whole numbers from -100 to 100.',
    outputFormat: 'One word: First, Second or Equal.',
    intuition: 'For any two numbers exactly one of a > b, a < b, a === b is true. Check two of them; if both fail, the third must hold.',
    bruteForce: 'Three separate if statements, one per relation, each storing its word: three comparisons every time.',
    optimal: 'An if / else if / else chain: at most two comparisons, and the last case needs no test.',
    edgeCases: ['a and b equal, including both 0 → "Equal".', 'Negative numbers: -3 is larger than -10, so a = -3, b = -10 gives "First".', 'One negative, one positive: the positive one is larger.'],
    mistakes: ['Writing = (assignment) instead of === when testing equality.', 'Treating a larger absolute value as larger: -10 is smaller than -3.', 'Returning a word with different spelling or capitals, such as "first" or "Same".'],
    hints: ['How many relations can be true at once for two numbers?', 'After a > b and a < b both turn out false, what is left?'],
    interview: 'Point out that the three cases are exclusive and exhaustive, so the last needs no test. Mention Math.sign(a - b) or a comparator returning -1, 0, 1 as the general form used by sorting.',
  },
  examples: [
    { name: 'First is larger', raw: { a: '9', b: '4' }, why: 'The first check passes: "First".' },
    { name: 'Second is larger, both negative', raw: { a: '-12', b: '-3' }, why: '-3 is larger than -12 even though 12 has the bigger size: "Second".' },
    { name: 'Equal', raw: { a: '7', b: '7' }, why: 'Both strict comparisons fail, so the numbers are equal.' },
    { name: 'Zero against a negative', raw: { a: '0', b: '-1' }, why: '0 is larger than any negative number: "First".' },
  ],
  generate(rand) {
    const a = randInt(rand, -100, 100);
    const b = rand() < 0.25 ? a : rand() < 0.5 ? randInt(rand, -5, 5) : randInt(rand, -100, 100);
    return { a: S(a), b: S(b) };
  },
});
