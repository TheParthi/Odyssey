import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gfg, gridViz, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
  readonly c: number;
}

const LIMIT = 1000000000;
const DECIMAL = /^-?\d+(\.\d{1,6})?$/;

const header = solveNote(
  'returns the largest of the three numbers a, b and c',
  'a, b and c',
  'A plain function is enough: two or three comparisons decide the answer.',
  'Picking the best of a few candidates: the highest score, the latest time, the larger of two bounds.',
);

function decimal(raw: string | undefined, field: string): Parsed<number> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, `Enter ${field} as a number such as 3, -2.5 or 0.125.`);
  if (!DECIMAL.test(text)) return err(field, `"${text}" is not a number with at most 6 digits after the decimal point.`);
  const v = Number(text);
  if (v < -LIMIT || v > LIMIT) return err(field, `${text} is outside -1000000000 to 1000000000.`);
  return { ok: true, input: v };
}

function picture(v: Vars, input: In, line: number, look: ReadonlyArray<number>): Viz {
  const vals = [input.a, input.b, input.c];
  const best = typeof v['best'] === 'number' ? v['best'] : null;
  const winner = best === null ? -1 : vals.indexOf(best);
  const rows = vals.map((x, k) => [S(x), k === winner ? 'largest so far' : '']);
  return gridViz(rows, {
    rowLabels: ['a', 'b', 'c'],
    colLabels: ['value', 'note'],
    tones: rows.map((_, k) => [0, 1].map(() => (look.includes(k) ? ('on' as const) : k === winner ? ('done' as const) : ('plain' as const)))),
    current: line > 0 && look.length > 0 ? ([look[0] ?? 0, 0] as const) : null,
    depsLabel: 'the values this line compares',
  });
}

export const greatestOfThreeNumbers = problem<In, number>({
  id: 'greatest-of-three-numbers',
  title: 'Greatest of Three Numbers',
  source: restCredit(1041, 'Greatest of Three Numbers', [
    tufPage('greatest-of-three-numbers', 'Greatest of Three Numbers'),
    gfg('greatest-of-three-numbers2520', 'Greatest of three numbers'),
  ]),
  family: 'math',
  catalogueIds: ['t1041'],
  fields: [
    { name: 'a', label: 'a', hint: 'A number from -1000000000 to 1000000000, with up to 6 decimal places.' },
    { name: 'b', label: 'b', hint: 'A number from -1000000000 to 1000000000, with up to 6 decimal places.' },
    { name: 'c', label: 'c', hint: 'A number from -1000000000 to 1000000000, with up to 6 decimal places.' },
  ],
  limits: 'a, b, c from -10⁹ to 10⁹ with up to 6 decimal places, the same as the original limits.',
  parse(raw): Parsed<In> {
    const a = decimal(raw['a'], 'a');
    if (!a.ok) return a;
    const b = decimal(raw['b'], 'b');
    if (!b.ok) return b;
    const c = decimal(raw['c'], 'c');
    if (!c.ok) return c;
    return { ok: true, input: { a: a.input, b: b.input, c: c.input } };
  },
  oracle({ a, b, c }) {
    return [a, b, c].sort((x, y) => y - x)[0] ?? a;
  },
  format: (o) => S(o === 0 ? 0 : o),
  pic(v, input, line) {
    const look = line === 3 ? [1] : line === 6 ? [2] : [];
    return picture(v, input, line, look);
  },
  brute: {
    name: 'Test each number against both others',
    idea: 'Ask of a whether it is at least as large as b and as c; if so it is the answer. Otherwise ask the same of b. If neither won, c must be the largest. Up to four comparisons, and each candidate repeats work the others already did.',
    watch: [],
    pic(v, input, line) {
      const look = line === 2 || line === 3 ? [0, 1, 2] : line === 5 || line === 6 ? [1, 0, 2] : line === 8 ? [2] : [];
      return picture(v, input, line, look);
    },
    listing: `function solve({ a, b, c }) {
  if (a >= b && a >= c) {
    return a;
  }
  if (b >= a && b >= c) {
    return b;
  }
  return c;
}`,
    notes: [
      header,
      N(2, 'Checks whether a is at least as large as both b and c.', 'If it is, no other number can be larger, so a is the answer.', 'Two comparisons joined by &&; >= lets a win ties.', 'Using > would make equal values fall through, which still ends with a correct value but tests more.', 'Testing one candidate against all others.'),
      N(3, 'Returns a as the largest.', 'It beat or tied both other numbers.', 'Returning ends the function at once.', 'Storing it and returning later adds nothing here.', 'An early return when the answer is certain.'),
      N(5, 'Checks whether b is at least as large as both a and c.', 'a lost, so the answer is b or c; b wins if it is not below either.', 'Two comparisons joined by &&.', 'This repeats the comparison of a and b made on line 2; the optimal approach never compares the same pair twice.', 'Testing the next candidate.'),
      N(6, 'Returns b as the largest.', 'It beat or tied both other numbers.', 'An early return.', 'Returning Math.max(b, c) here would also be right.', 'An early return when the answer is certain.'),
      N(8, 'Returns c, the only number left.', 'Neither a nor b was the largest, so c must be.', 'The fall-through return needs no test.', 'Testing c >= a && c >= b would always be true here.', 'The default answer after every other case failed.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most four comparisons for three fixed values, and nothing is stored.' },
  },
  optimal: {
    name: 'Keep the largest seen so far',
    idea: 'Assume a is the largest, then compare the current best with b and then with c, replacing it whenever a larger number turns up. Exactly two comparisons, and the same pattern scales to any number of values.',
    watch: ['best'],
    listing: `function solve({ a, b, c }) {
  let best = a;
  if (b > best) {
    best = b;
  }
  if (c > best) {
    best = c;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts with a as the best so far.', 'The answer is one of the three, so any of them is a fair starting guess.', 'A variable that the two checks may replace.', 'Starting from -Infinity would need a third comparison.', 'Seeding a running maximum with the first value.'),
      N(3, 'Checks whether b is larger than the best so far.', 'Only a strictly larger value needs to replace the current best.', 'A single comparison of two numbers.', 'Using >= would also be correct and only change which equal value is kept.', 'Comparing a new candidate with the current best.'),
      N(4, 'Makes b the best so far.', 'It is larger than a.', 'A plain assignment.', 'Math.max(best, b) does the same in one line.', 'Updating a running maximum.'),
      N(6, 'Checks whether c is larger than the best so far.', 'best already holds the larger of a and b, so one test settles c.', 'A single comparison of two numbers.', 'Comparing c with a and b separately repeats work.', 'Comparing a new candidate with the current best.'),
      N(7, 'Makes c the best.', 'It is larger than both a and b.', 'A plain assignment.', 'Math.max(a, b, c) gives the answer in a single call.', 'Updating a running maximum.'),
      N(9, 'Returns the largest of the three.', 'Every number has been compared with the best before it.', 'best holds the maximum.', 'Returning its position instead would answer a different question.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly two comparisons and one stored number, whatever the values are.' },
  },
  teaching: {
    statement: 'Given three numbers a, b and c, which may be negative and may have decimal places, return the largest of them.',
    inputFormat: 'a, b, c: three numbers, each with at most 6 digits after the decimal point.',
    outputFormat: 'One number: the largest of the three, written the way it was entered (trailing zeros after the point dropped).',
    intuition: 'The largest number is the one that no other number beats. Either test each number against the others, or walk through them once while remembering the best so far.',
    bruteForce: 'Check a against b and c, then b against a and c, otherwise answer c: up to four comparisons.',
    optimal: 'Start with best = a, then compare it with b and with c: two comparisons, and the same loop works for any count of numbers.',
    edgeCases: ['All three negative, such as -5, -2.5, -9: the largest is the one closest to zero, -2.5.', 'Two or three values equal: any of the equal values is the answer.', 'Decimals that differ only in the sixth place, such as 0.000001 and 0.000002.'],
    mistakes: ['Starting the best at 0, which gives 0 when every number is negative.', 'Writing the brute-force tests with > and no final fall-through, so that equal values match no branch at all.', 'Reading the inputs as whole numbers and losing the decimal part.'],
    hints: ['If a is at least b and at least c, what is the answer?', 'Can you remember just one number, the best so far, and compare it with each of the others?'],
    interview: 'A warm-up: handle negatives and ties and say why best should start at a, not at 0. Mention that the running-maximum version extends to n values in O(n).',
  },
  examples: [
    { name: 'Largest is last', raw: { a: '4', b: '9.5', c: '12.25' }, why: 'b replaces a, then c replaces b; the brute force falls through to its last line.' },
    { name: 'All negative', raw: { a: '-5', b: '-2.5', c: '-9' }, why: 'The largest is the one nearest zero; b wins in the second brute-force test.' },
    { name: 'First wins with a tie', raw: { a: '7.000001', b: '7.000001', c: '3' }, why: 'a ties with b and beats c, so the first test already answers.' },
    { name: 'Extreme values', raw: { a: '-1000000000', b: '1000000000', c: '0' }, why: 'The two limits of the range: the upper one is the answer.' },
  ],
  generate(rand) {
    const one = (): string => {
      const r = rand();
      if (r < 0.3) return S(randInt(rand, -20, 20));
      if (r < 0.6) return `${S(randInt(rand, -50, 50))}.${S(randInt(rand, 1, 999))}`;
      return S(randInt(rand, -LIMIT, LIMIT));
    };
    const a = one();
    return { a, b: rand() < 0.2 ? a : one(), c: one() };
  },
});
