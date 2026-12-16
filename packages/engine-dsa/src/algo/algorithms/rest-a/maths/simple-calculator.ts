import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const header = solveNote(
  'returns the sum, difference, product, whole quotient and remainder of a and b, in that order',
  'a (the first number) and b (the second, never 0)',
  'Returning the five values as one list keeps the required order in a single place.',
  'Warm-up questions that check the basic arithmetic operators and how a language divides whole numbers.',
);

/** The two inputs and the five results, one row each; a result still unknown is an empty cell. */
function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows: Array<[string, unknown]> = [
    ['A', input.a],
    ['B', input.b],
    ['A + B', v['sum']],
    ['A - B', v['diff']],
    ['A × B', v['prod']],
    ['A ÷ B, whole part', v['quot']],
    ['A mod B', v['rem']],
  ];
  const busy = typeof v['k'] === 'number' ? 4 : -1;
  const cells = rows.map(([, x]): string[] => [typeof x === 'number' ? S(x) : '']);
  const tones = rows.map(([, x], i): Tone[] => [i < 2 ? 'plain' : i === busy ? 'on' : typeof x === 'number' ? 'done' : 'off']);
  return gridViz(cells, { rowLabels: rows.map(([label]) => label), colLabels: ['value'], tones, depsLabel: 'results worked out so far' });
}

export const simpleCalculator = problem<In, number[]>({
  id: 'simple-calculator',
  title: 'Simple Calculator',
  source: restCredit(1385, 'Simple Calculator', [tufPage('simple-calculator', 'Simple Calculator')]),
  family: 'math',
  catalogueIds: ['t1385'],
  fields: [
    { name: 'a', label: 'A', hint: 'A whole number from 0 to 100.' },
    { name: 'b', label: 'B', hint: 'A whole number from 1 to 100 (never 0, because A is divided by it).' },
  ],
  limits: 'A from 0 to 100, B from 1 to 100. (The original allows A from 0 to 1000 and B from 1 to 1000; the smaller range keeps the counting loops of the first approach short.)',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 0, 100);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, 100);
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const x = BigInt(a);
    const y = BigInt(b);
    return [x + y, x - y, x * y, x / y, x % y].map((r): number => Number(r));
  },
  format: (o) => o.map((x) => S(x)).join(' '),
  pic,
  brute: {
    name: 'Count with repeated addition and subtraction',
    idea: 'Sum and difference come straight from + and -. The product is A added to itself B times, and the quotient is how many times B can be taken away from A before less than B is left; what is left is the remainder.',
    watch: ['sum', 'diff', 'prod', 'k', 'quot', 'rem'],
    listing: `function solve({ a, b }) {
  const sum = a + b;
  const diff = a - b;
  let prod = 0;
  for (let k = 0; k < b; k++) {
    prod += a;
  }
  let quot = 0;
  let rem = a;
  while (rem >= b) {
    rem -= b;
    quot++;
  }
  return [sum, diff, prod, quot, rem];
}`,
    notes: [
      header,
      N(2, 'Adds the two numbers into sum.', 'The sum is the first of the five results the problem asks for.', 'The + operator on two whole numbers gives an exact whole number.', 'There is nothing simpler; a counting loop for addition would only be slower.', 'Any time two quantities are combined into a total.'),
      N(3, 'Subtracts b from a into diff.', 'The difference A minus B is the second result, and the order matters.', 'The - operator; when b is larger than a the result is negative.', 'Writing b - a instead would flip the sign of the answer.', 'Comparing two amounts or finding what is still missing.'),
      N(4, 'Starts the product at 0 before the adding loop.', 'Zero is the value of an empty sum, so adding a zero times correctly leaves 0.', 'A let, because the loop below keeps growing it.', 'Starting at a and looping b - 1 times breaks when b is 1 or a is 0.', 'Building a product out of repeated addition.'),
      N(5, 'Repeats once for each unit in b, counting with k.', 'Multiplying by b means adding a exactly b times.', 'k runs from 0 up to b - 1, so the body runs b times.', 'The * operator does this in one step (the optimal approach).', 'Turning multiplication into a counted loop.'),
      N(6, 'Adds a once more onto prod.', 'After k + 1 passes prod holds a times (k + 1).', 'The += operator adds a to the running total in place.', 'Adding b, a times, gives the same product with a different loop count.', 'The body of a repeated-addition product.'),
      N(8, 'Starts the whole quotient at 0.', 'No copy of b has been taken away from a yet.', 'A let that the loop below raises by one each time.', 'Computing it with Math.trunc(a / b) skips the loop entirely.', 'Counting how many times something fits.'),
      N(9, 'Starts the remainder at a, the amount still left.', 'Every subtraction below takes b away from what is left.', 'A copy of a in a let, so the input itself stays unchanged.', 'Subtracting from a directly is not possible; a is a destructured constant.', 'Division by repeated subtraction.'),
      N(10, 'Keeps going while at least one more b fits into what is left.', 'Once rem is below b, another subtraction would go negative.', 'The test rem >= b is checked before every pass.', 'Testing rem > b would stop one step early when b divides a exactly.', 'The loop condition of division by subtraction.'),
      N(11, 'Takes one b away from what is left.', 'Each subtraction removes one full copy of b from a.', 'The -= operator lowers rem by b in place.', 'Taking away several copies at once is what long division does.', 'The body of division by subtraction.'),
      N(12, 'Counts the copy of b just taken away.', 'The number of subtractions is exactly the whole quotient.', 'The ++ operator raises quot by one.', 'Counting afterwards as (a - rem) / b would also work.', 'Tallying each round of a repeated process.'),
      N(14, 'Returns the five results in the required order.', 'The output is sum, difference, product, quotient and remainder, left to right.', 'An array literal fixes the order; the playground prints it with spaces.', 'Printing each value separately risks a stray space or a wrong order.', 'Handing several results back from one function.'),
    ],
    complexity: { time: 'O(A + B)', space: 'O(1)', reason: 'The product loop runs B times and the subtraction loop runs about A / B times; only a few numbers are stored.' },
  },
  optimal: {
    name: 'Use the arithmetic operators directly',
    idea: 'Each result is one operator: +, -, *, then a division with the fractional part cut off, and % for the remainder. Because A is never negative, cutting off the fraction and rounding down agree.',
    watch: ['sum', 'diff', 'prod', 'quot', 'rem'],
    listing: `function solve({ a, b }) {
  const sum = a + b;
  const diff = a - b;
  const prod = a * b;
  const quot = Math.trunc(a / b);
  const rem = a % b;
  return [sum, diff, prod, quot, rem];
}`,
    notes: [
      header,
      N(2, 'Adds the two numbers into sum.', 'The sum is the first of the five results the problem asks for.', 'The + operator on two whole numbers gives an exact whole number.', 'There is nothing simpler; every language has this operator.', 'Any time two quantities are combined into a total.'),
      N(3, 'Subtracts b from a into diff.', 'The difference A minus B is the second result, and the order matters.', 'The - operator; when b is larger than a the result is negative.', 'Writing b - a instead would flip the sign of the answer.', 'Comparing two amounts or finding what is still missing.'),
      N(4, 'Multiplies the two numbers into prod.', 'The product is the third result.', 'The * operator; at most 1000 × 1000, far inside the safe whole-number range.', 'A repeated-addition loop gives the same value in B steps instead of one.', 'Scaling one quantity by another.'),
      N(5, 'Divides a by b and cuts off the fractional part.', 'The problem wants the whole quotient, and JavaScript\'s / gives a fraction.', 'a / b gives the exact fraction; Math.trunc drops everything after the point.', 'Math.floor is the same here because a is never negative; it differs for negatives.', 'Integer division in a language whose division returns fractions.'),
      N(6, 'Takes the remainder of a divided by b.', 'The remainder is the fifth and last result.', 'The % operator returns what is left after taking out whole copies of b.', 'a - quot * b gives the same value from the quotient.', 'Wrapping around, checking divisibility, or splitting into groups.'),
      N(7, 'Returns the five results in the required order.', 'The output is sum, difference, product, quotient and remainder, left to right.', 'An array literal fixes the order; the playground prints it with spaces.', 'Printing each value separately risks a stray space or a wrong order.', 'Handing several results back from one function.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Five single operators on two numbers, whatever their size; nothing grows with the input.' },
  },
  teaching: {
    statement: 'You are given two whole numbers A and B, where A is 0 or more and B is at least 1. Work out five things in this order: A plus B, A minus B, A times B, how many whole times B fits into A, and what is left over after that. Output all five on one line, separated by single spaces.',
    inputFormat: 'a: a whole number, 0 or more. b: a whole number, 1 or more.',
    outputFormat: 'Five whole numbers separated by single spaces: sum, difference, product, whole quotient, remainder.',
    intuition: 'Every result is one arithmetic operator. The only trap is division: many languages return a fraction for A / B, so the fractional part has to be dropped, and the remainder is what the dropped part was worth.',
    bruteForce: 'Treat multiplication as B additions of A and division as repeated subtraction of B from A, counting the subtractions: O(A + B) time.',
    optimal: 'Use +, -, *, a truncated division and %: O(1) time and memory.',
    edgeCases: ['A = 0 → the sum is B, the difference is -B, and product, quotient and remainder are all 0.', 'A smaller than B → the whole quotient is 0 and the remainder is A itself.', 'B divides A exactly → the remainder is 0.', 'B = 1 → the quotient is A and the remainder is 0.'],
    mistakes: ['Printing A / B with its fractional part (7 / 2 printed as 3.5 instead of 3).', 'Writing B - A for the difference, or printing the five values in a different order.', 'Leaving a trailing space or adding labels to the output line.'],
    hints: ['Which of the five results is the only one where JavaScript\'s plain operator gives the wrong kind of answer?', 'If you know the whole quotient, how can you get the remainder without the % operator?'],
    interview: 'Mention how your language divides whole numbers: C++ and Java truncate toward zero, Python\'s // rounds down, JavaScript returns a fraction. With A never negative they all agree once the fraction is dropped; ask what should happen if negatives were allowed.',
  },
  examples: [
    { name: 'Remainder left over', raw: { a: '17', b: '5' }, why: 'Every loop of the counting approach runs; 5 fits three times into 17 with 2 left.' },
    { name: 'A is 0', raw: { a: '0', b: '6' }, why: 'The smallest A: the difference is negative and product, quotient and remainder are 0.' },
    { name: 'A smaller than B', raw: { a: '3', b: '8' }, why: 'B does not fit even once, so the quotient is 0 and the remainder is A.' },
    { name: 'Exact division, B = 1', raw: { a: '9', b: '1' }, why: 'B = 1 divides everything: the quotient is A and nothing is left over.' },
  ],
  generate(rand) {
    const small = rand() < 0.5;
    const a = rand() < 0.15 ? 0 : randInt(rand, 0, small ? 20 : 100);
    const b = rand() < 0.15 ? 1 : randInt(rand, 1, small ? 12 : 100);
    return { a: S(a), b: S(b) };
  },
});
