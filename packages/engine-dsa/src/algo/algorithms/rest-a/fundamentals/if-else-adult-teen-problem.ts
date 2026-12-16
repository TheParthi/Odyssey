import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly age: number;
}

const header = solveNote(
  'returns "Adult" when age is 18 or more and "Teen" when it is less',
  'age',
  'A plain function is enough: one comparison decides the answer.',
  'Any rule that sorts a value into two groups at a cut-off, such as age checks at sign-up.',
);

/** The facts a step reads: the age, the cut-off, the year being walked (brute force) and the label. */
function factsPic(age: number, year: number | null, label: string | null, hot: number | null): Viz {
  const rows = [
    ['age', S(age)],
    ['cut-off', '18'],
    ['year walked', year === null ? '' : S(year)],
    ['label', label ?? '?'],
  ];
  return gridViz(rows, {
    rowLabels: ['input', 'rule', 'walk', 'answer'],
    colLabels: ['what', 'value'],
    tones: rows.map((_, r) => [0, 1].map(() => (hot === r ? ('on' as const) : r === 3 && label !== null ? ('done' as const) : ('plain' as const)))),
    depsLabel: 'the values the rule compares',
  });
}

export const ifElseAdultTeenProblem = problem<In, string>({
  id: 'if-else-adult-teen-problem',
  title: 'If Else Adult Teen Problem',
  source: restCredit(1017, 'If Else Adult Teen Problem', [tufPage('if-else-adult-teen-problem', 'If Else Adult Teen Problem')]),
  family: 'math',
  catalogueIds: ['t1017'],
  fields: [{ name: 'age', label: 'Age', hint: 'A whole number from 0 to 100.' }],
  limits: 'age from 0 to 100, the same as the original limit.',
  parse(raw): Parsed<In> {
    const a = intValue(raw['age'], 'age', 0, 100);
    if (!a.ok) return a;
    return { ok: true, input: { age: a.input } };
  },
  oracle({ age }) {
    return ['Teen', 'Adult'][Number(age > 17)] ?? 'Teen';
  },
  format: (o) => o,
  pic(_v, input, line) {
    const label = line === 3 ? 'Adult' : line === 5 ? 'Teen' : null;
    return factsPic(input.age, null, label, line === 2 ? 0 : null);
  },
  brute: {
    name: 'Walk through the birthdays',
    idea: 'Start as "Teen" and walk through every age from 0 up to the given one; on reaching the eighteenth birthday, switch the label to "Adult". It shows exactly where the cut-off sits, but it takes one step per year instead of one comparison.',
    watch: ['year', 'label'],
    pic(v, input) {
      const year = typeof v['year'] === 'number' ? v['year'] : null;
      const label = typeof v['label'] === 'string' ? v['label'] : null;
      return factsPic(input.age, year, label, year === null ? null : 2);
    },
    listing: `function solve({ age }) {
  let label = 'Teen';
  for (let year = 0; year <= age; year++) {
    if (year === 18) {
      label = 'Adult';
    }
  }
  return label;
}`,
    notes: [
      header,
      N(2, 'Starts label as "Teen".', 'Everybody begins below the cut-off, at age 0.', 'A plain string assignment.', 'Starting with no label would need a second check at the end.', 'A default answer that a later event may change.'),
      N(3, 'Walks year from 0 up to the given age, one birthday at a time.', 'The walk passes the eighteenth birthday exactly when age is 18 or more.', 'year grows by one until it passes age.', 'Comparing age with 18 directly skips the whole walk: that is the optimal version.', 'Simulating a timeline step by step.'),
      N(4, 'Checks whether this is the eighteenth birthday.', 'That is the single moment the label changes.', 'A strict equality with 18.', 'Testing year >= 18 would reassign the same label on every later pass.', 'Reacting to one event on a timeline.'),
      N(5, 'Switches label to "Adult".', 'From 18 on, the person counts as an adult.', 'A plain string assignment.', 'Breaking out of the loop here would save the remaining passes.', 'Recording a state change.'),
      N(8, 'Returns the label reached at the end of the walk.', 'The walk stopped at the given age, so the label is the answer.', 'label is still "Teen" when the walk never reached 18.', 'Printing instead of returning suits a console program; the playground compares returned values.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(age)', space: 'O(1)', reason: 'One pass per year from 0 to age, each with a single comparison; only the label is stored.' },
  },
  optimal: {
    name: 'One comparison with the cut-off',
    idea: 'Compare the age with 18 once. If it is at least 18, answer "Adult"; otherwise the code falls through to "Teen". This is the if / else the problem is named after.',
    watch: [],
    listing: `function solve({ age }) {
  if (age >= 18) {
    return 'Adult';
  }
  return 'Teen';
}`,
    notes: [
      header,
      N(2, 'Checks whether age is 18 or more.', 'Eighteen itself counts as adult, so the test uses >=.', 'A single comparison with the cut-off.', 'Writing age > 17 means the same for whole numbers.', 'Splitting values into two groups at a threshold.'),
      N(3, 'Returns "Adult" for 18 and over.', 'The condition held, so the answer is certain.', 'return ends the function at once.', 'Assigning to a variable and returning once at the end is equally clear.', 'An early return once a rule decides.'),
      N(5, 'Returns "Teen" for everyone younger.', 'Reaching this line means the age was below 18.', 'The fall-through after the if acts as the else branch.', 'An explicit else block says the same with one more level of nesting.', 'The default answer after a single test.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Exactly one comparison whatever the age, and nothing is stored.' },
  },
  teaching: {
    statement: 'Given a person\'s age in whole years, label them: "Adult" if they are 18 or older, otherwise "Teen". Return the label.',
    inputFormat: 'age: one whole number from 0 to 100.',
    outputFormat: 'The word "Adult" or the word "Teen".',
    intuition: 'There is one cut-off, 18, and the only question is which side of it the age falls on, including the cut-off itself.',
    bruteForce: 'Walk from age 0 to the given age and switch the label when passing 18: one step per year.',
    optimal: 'A single if: age >= 18 gives "Adult", anything else "Teen". Constant time.',
    edgeCases: ['age = 18 → "Adult": the cut-off belongs to the adult side.', 'age = 17 → "Teen".', 'age = 0 → "Teen"; this problem has no separate "child" label.', 'age = 100, the top of the range → "Adult".'],
    mistakes: ['Writing age > 18, which calls an 18-year-old a teen.', 'Misspelling or changing the case of the output words.', 'Inventing extra categories the problem does not ask for.'],
    hints: ['Which age is the first one labelled "Adult"?', 'Should the comparison include that age or exclude it?'],
    interview: 'Even for a one-liner, say which side the boundary falls on and test 17, 18 and 0. Mention that the original prints the word; here it is returned.',
  },
  examples: [
    { name: 'Well past the cut-off', raw: { age: '30' }, why: 'The walk passes the eighteenth birthday and the label switches to "Adult".' },
    { name: 'Exactly 18', raw: { age: '18' }, why: 'The boundary itself is adult.' },
    { name: 'One year short', raw: { age: '17' }, why: 'The walk ends just before 18, so the label stays "Teen".' },
    { name: 'Age 0', raw: { age: '0' }, why: 'The smallest age: one pass of the walk, answer "Teen".' },
  ],
  generate(rand) {
    const r = rand();
    return { age: S(r < 0.2 ? randInt(rand, 16, 19) : r < 0.3 ? 0 : randInt(rand, 0, 100)) };
  },
});
