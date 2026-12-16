import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly year: number;
}

const header = solveNote(
  'returns "Yes" when year is a leap year in the Gregorian calendar and "No" otherwise',
  'year',
  'A plain function is enough: the answer depends on three remainders and nothing else.',
  'Date code: day counts, February\'s length, scheduling across years.',
);

/** The rule table: each divisor, the year's remainder, and whether this step's line is testing it. */
function rulePic(year: number, hot: number | null, verdict: string | null): Viz {
  const rows = [4, 100, 400].map((d) => [`÷ ${S(d)}`, S(year % d), year % d === 0 ? 'divides' : 'does not divide']);
  rows.push(['verdict', '', verdict ?? '?']);
  return gridViz(rows, {
    rowLabels: ['rule 1', 'rule 2', 'rule 3', 'answer'],
    colLabels: ['divisor', 'remainder', 'result'],
    tones: rows.map((_, r) => [0, 1, 2].map(() => (hot === r ? ('on' as const) : r === 3 && verdict !== null ? ('done' as const) : ('plain' as const)))),
    depsLabel: 'the remainders the rules read',
  });
}

export const checkIfGivenYearIsALeapYear = problem<In, string>({
  id: 'check-if-given-year-is-a-leap-year',
  title: 'Check if Given Year is a Leap Year',
  source: restCredit(1001, 'Check if Given Year is a Leap Year', [tufPage('check-if-given-year-is-a-leap-year', 'Check if Given Year is a Leap Year')]),
  family: 'math',
  catalogueIds: ['t1001'],
  fields: [{ name: 'year', label: 'Year', hint: 'A whole number from 1 to 1000000000.' }],
  limits: 'year from 1 to 1,000,000,000, the same as the original limit (every value is exact in a JavaScript number).',
  parse(raw): Parsed<In> {
    const y = intValue(raw['year'], 'year', 1, 1000000000);
    if (!y.ok) return y;
    return { ok: true, input: { year: y.input } };
  },
  oracle({ year }) {
    const leapsUpTo = (y: number): number => Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400);
    return leapsUpTo(year) - leapsUpTo(year - 1) === 1 ? 'Yes' : 'No';
  },
  format: (o) => o,
  pic(v, input) {
    const leap = v['leap'];
    return rulePic(input.year, null, typeof leap === 'boolean' ? (leap ? 'Yes' : 'No') : null);
  },
  brute: {
    name: 'Ask the three rules one at a time',
    idea: 'Follow the calendar rule as a chain of questions, most specific first: a multiple of 400 is a leap year; otherwise a multiple of 100 is not; otherwise a multiple of 4 is; everything else is not.',
    watch: [],
    pic(_v, input, line) {
      const hot = line === 2 || line === 3 ? 2 : line === 5 || line === 6 ? 1 : line === 8 || line === 9 ? 0 : null;
      const verdict = line === 3 || line === 9 ? 'Yes' : line === 6 || line === 11 ? 'No' : null;
      return rulePic(input.year, hot, verdict);
    },
    listing: `function solve({ year }) {
  if (year % 400 === 0) {
    return 'Yes';
  }
  if (year % 100 === 0) {
    return 'No';
  }
  if (year % 4 === 0) {
    return 'Yes';
  }
  return 'No';
}`,
    notes: [
      header,
      N(2, 'Checks whether year is a multiple of 400.', 'Multiples of 400 are leap years even though they are also century years.', 'The remainder year % 400 is 0 exactly for multiples of 400.', 'Testing 400 first means the century rule below never has to make an exception.', 'Cascading checks ordered from the most specific case to the most general.'),
      N(3, 'Answers "Yes" for a multiple of 400.', 'Such a year, like 2000 or 1600, keeps its 29 February.', 'Returning ends the function; no later rule is consulted.', 'Setting a flag and falling through would need more care with the later rules.', 'An early return once the answer is certain.'),
      N(5, 'Checks whether year is a century year (a multiple of 100).', 'Reaching this line means it is not a multiple of 400, so a century year here is not leap.', 'year % 100 === 0 tests divisibility by 100.', 'Without the 400 test above, this line would wrongly reject 2000.', 'The exception rule of a cascade.'),
      N(6, 'Answers "No" for a century year that is not a multiple of 400.', 'Years like 1900 and 2100 skip the leap day.', 'An early return with the negative answer.', 'Folding this into one boolean expression is what the optimal version does.', 'Returning as soon as a rule decides.'),
      N(8, 'Checks whether year is a multiple of 4.', 'Every non-century multiple of 4 is a leap year.', 'year % 4 === 0 tests divisibility by 4.', 'Checking 4 first would need the 100 and 400 exceptions nested inside it.', 'The general rule, reached only after the exceptions.'),
      N(9, 'Answers "Yes" for a non-century multiple of 4.', 'Years like 1996 and 2024 are ordinary leap years.', 'An early return with the positive answer.', 'Returning a boolean would be neater, but the expected output is the word.', 'Returning once the general rule matches.'),
      N(11, 'Answers "No" for every other year.', 'Not divisible by 4 means no leap day at all.', 'The fall-through return after all three rules failed.', 'An else branch would say the same with one more level of nesting.', 'The default answer of a cascade.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most three remainder tests, whatever the size of the year, and nothing is stored.' },
  },
  optimal: {
    name: 'One combined condition',
    idea: 'Write the whole rule as one boolean: divisible by 4 and not by 100, or divisible by 400. Compute it once into leap, then turn it into the word the problem asks for.',
    watch: ['leap'],
    listing: `function solve({ year }) {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  return leap ? 'Yes' : 'No';
}`,
    notes: [
      header,
      N(2, 'Computes leap, true exactly for leap years.', 'The two ways to be a leap year are joined by ||, so either one is enough.', '&& requires a multiple of 4 that is not a century; || adds the multiples of 400.', 'The chain of ifs in the brute force says the same thing in more lines.', 'Turning a rule with an exception into a single expression.'),
      N(3, 'Returns "Yes" or "No" from leap.', 'The problem wants a word, not a boolean.', 'The conditional operator picks one of the two strings.', 'An if / else with two returns is equally clear.', 'Mapping a boolean to the output format at the very end.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Three remainders and two logical operators, independent of the year\'s size; one boolean is stored.' },
  },
  teaching: {
    statement: 'Given a year number, say whether it is a leap year of the Gregorian calendar. A year is leap when it divides by 4, except century years (divisible by 100), which are leap only when they also divide by 400. Answer "Yes" or "No".',
    inputFormat: 'year: one whole number, at least 1.',
    outputFormat: 'The word "Yes" if the year is a leap year, otherwise "No".',
    intuition: 'There are only three facts to look at: does 4, 100, 400 divide the year? The rule is "4, unless 100, unless 400", so either check the most specific divisor first or write the rule as one boolean.',
    bruteForce: 'Ask the rules one by one from the most specific: 400 → Yes, else 100 → No, else 4 → Yes, else No. Constant time.',
    optimal: 'One expression: (year % 4 == 0 and year % 100 != 0) or year % 400 == 0. Constant time and memory.',
    edgeCases: ['A multiple of 400 such as 2000 → "Yes", although it is a century year.', 'A century year such as 1900 → "No", although it divides by 4.', 'Year 4 or year 1 → the rule still applies to tiny years: 4 is leap, 1 is not.', 'The largest year, 1,000,000,000, is a multiple of 400 → "Yes".'],
    mistakes: ['Checking only divisibility by 4, which calls 1900 a leap year.', 'Checking 100 before 400 in a chain of ifs, which calls 2000 a non-leap year.', 'Mixing up && and || precedence; parenthesise the "4 and not 100" part.'],
    hints: ['Which three divisors decide the answer?', 'If you test the divisors in a chain, which one has to be tested first so no exception is lost?'],
    interview: 'State the full rule before coding, including both exceptions, and test 2000, 1900, 1996 and 2023 out loud. Mention that the check is O(1) and that a single boolean expression is enough.',
  },
  examples: [
    { name: 'A multiple of 400', raw: { year: '2000' }, why: 'The 400 rule overrides the century exception: the answer is "Yes".' },
    { name: 'A century year', raw: { year: '1900' }, why: 'Divisible by 4 but also by 100 and not by 400: the answer is "No".' },
    { name: 'An ordinary leap year', raw: { year: '1996' }, why: 'Divisible by 4 and not a century year: "Yes" from the general rule.' },
    { name: 'An ordinary year', raw: { year: '2023' }, why: 'Not divisible by 4: every rule fails and the answer is "No".' },
    { name: 'The smallest year', raw: { year: '1' }, why: 'The lower limit; 1 is not a multiple of 4, so "No".' },
  ],
  generate(rand) {
    const pick = rand();
    const base = randInt(rand, 1, 2500000);
    const year = pick < 0.2 ? base * 400 : pick < 0.4 ? base * 100 : pick < 0.6 ? base * 4 : pick < 0.7 ? randInt(rand, 1, 30) : randInt(rand, 1, 1000000000);
    return { year: S(Math.min(1000000000, year)) };
  },
});
