import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly day: number;
}

const NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const header = solveNote(
  'returns the weekday name for a day number from 1 (Monday) to 7 (Sunday), or "Invalid" for any other number',
  'day',
  'A plain function is enough: the answer is one lookup in a fixed table of seven names.',
  'Turning codes into labels: menu choices, status codes, month numbers, error numbers.',
);

/** The seven-row table, with the row being compared or read lit up. */
function tablePic(day: number, hot: number | null, answer: string | null): Viz {
  const rows = NAMES.map((name, k) => [S(k + 1), name]);
  rows.push(['other', 'Invalid']);
  const pick = answer === null ? -1 : answer === 'Invalid' ? 7 : NAMES.indexOf(answer);
  return gridViz(rows, {
    rowLabels: rows.map((_, k) => (k < 7 ? `case ${S(k + 1)}` : 'default')),
    colLabels: ['day', 'name'],
    tones: rows.map((_, k) => [0, 1].map(() => (k === pick ? ('done' as const) : k === hot ? ('on' as const) : ('plain' as const)))),
    current: hot === null ? null : [hot, 0],
    depsLabel: `the row matched against day = ${S(day)}`,
  });
}

export const switchCase = problem<In, string>({
  id: 'switch-case',
  title: 'Switch Case',
  source: restCredit(1042, 'Switch Case', [tufPage('switch-case', 'Switch Case')]),
  family: 'array',
  catalogueIds: ['t1042', 't1307'],
  fields: [{ name: 'day', label: 'Day number', hint: 'A whole number from 0 to 50. 1 is Monday and 7 is Sunday; anything else is invalid.' }],
  limits: 'day from 0 to 50, the same as the original limits.',
  parse(raw): Parsed<In> {
    const d = intValue(raw['day'], 'day', 0, 50);
    if (!d.ok) return d;
    return { ok: true, input: { day: d.input } };
  },
  oracle({ day }) {
    if (day < 1 || day > 7) return 'Invalid';
    const sundayFirst = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return sundayFirst[new Date(Date.UTC(2024, 0, day)).getUTCDay()] ?? 'Invalid';
  },
  format: (o) => o,
  pic(v, input, line) {
    const ret = line === 4 ? 'Invalid' : line === 6 ? (NAMES[input.day - 1] ?? null) : null;
    return tablePic(input.day, line === 6 ? input.day - 1 : line === 3 || line === 4 ? 7 : null, ret);
  },
  brute: {
    name: 'Compare day with every case in turn',
    idea: 'This is what a switch statement does by hand: compare day with 1, then 2, up to 7, and answer with the matching name. If no case matches, fall through to "Invalid". Up to seven comparisons per call.',
    watch: ['k'],
    pic(v, input, line) {
      const k = typeof v['k'] === 'number' ? v['k'] : null;
      const hot = line === 8 ? 7 : k !== null && k <= 7 ? k - 1 : null;
      const ret = line === 8 ? 'Invalid' : line === 5 ? (NAMES[input.day - 1] ?? null) : null;
      return tablePic(input.day, hot, ret);
    },
    listing: `function solve({ day }) {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  for (let k = 1; k <= 7; k++) {
    if (k === day) {
      return names[k - 1];
    }
  }
  return 'Invalid';
}`,
    notes: [
      header,
      N(2, 'Lists the seven weekday names, Monday first.', 'Day 1 is Monday, so the names are stored in day order.', 'An array literal with index 0 holding Monday.', 'Seven separate if statements with the names written inside them work too, with much more repetition.', 'Keeping fixed labels in a table instead of in code branches.'),
      N(3, 'Tries the case numbers 1 to 7 in order.', 'Each case number is compared with day, as a switch statement would.', 'k counts from 1 up to 7 inclusive.', 'Going straight to the right row by index is the optimal approach.', 'A linear search through a small fixed set.'),
      N(4, 'Checks whether this case number is the day asked for.', 'Only the matching case gives the answer.', 'A strict comparison of two whole numbers.', 'A switch statement with case labels does the same comparisons.', 'Matching a value against candidates.'),
      N(5, 'Returns the name for this case.', 'Case k is the k-th day, stored at index k - 1.', 'Returning ends the search at the first match.', 'Breaking out and returning after the loop needs an extra variable.', 'Returning on the first match of a search.'),
      N(8, 'Returns "Invalid" when no case matched.', 'day is 0 or greater than 7, so it names no weekday.', 'Reached only after all seven comparisons failed.', 'Checking the range first, as in the optimal approach, avoids the seven comparisons.', 'The default branch of a switch.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most seven comparisons, a fixed number, and a fixed table of seven names.' },
  },
  optimal: {
    name: 'Check the range, then read the table',
    idea: 'Day numbers 1 to 7 map straight to positions 0 to 6 of a name table. So first rule out anything outside 1..7, then read the name at position day - 1: one range check and one array read.',
    watch: ['names'],
    listing: `function solve({ day }) {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  if (day < 1 || day > 7) {
    return 'Invalid';
  }
  return names[day - 1];
}`,
    notes: [
      header,
      N(2, 'Lists the seven weekday names, Monday first.', 'Position day - 1 then holds the name for day.', 'An array literal; index 0 is Monday.', 'A Map from numbers to names works too, but an array is the natural table for 1..7.', 'A lookup table for a small fixed range.'),
      N(3, 'Checks whether day lies outside 1 to 7.', 'Reading the table with a bad index would give undefined, not "Invalid".', 'Two comparisons joined by ||.', 'Reading first and testing for undefined also works, but hides the rule.', 'Validating an index before using it.'),
      N(4, 'Returns "Invalid" for a day number with no weekday.', 'The problem asks for this word for 0 and for 8 and above.', 'An early return.', 'Throwing an error would not match the expected output.', 'Handling the default case first.'),
      N(6, 'Returns the name stored at position day - 1.', 'Days count from 1 but array positions count from 0.', 'One array read at index day - 1.', 'Seven comparisons, as in the brute force, reach the same name more slowly.', 'Direct indexing into a table.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One range check and one array read; the table always has seven entries.' },
  },
  teaching: {
    statement: 'Given a whole number day, give the name of that weekday, counting 1 as Monday through 7 as Sunday, with only the first letter in capitals. Any number that is not 1 to 7 gets the answer "Invalid".',
    inputFormat: 'day: one whole number from 0 to 50.',
    outputFormat: 'One word: a weekday name such as Thursday, or Invalid.',
    intuition: 'The problem is a switch statement in disguise: seven cases and a default. Because the cases are the numbers 1 to 7 in order, a table indexed by day - 1 replaces all seven cases.',
    bruteForce: 'Compare day with 1, 2, ..., 7 and answer on the first match, otherwise "Invalid" (a switch statement written out): up to 7 comparisons.',
    optimal: 'Rule out day < 1 or day > 7, then return names[day - 1]: one check and one read.',
    edgeCases: ['day = 0 is below the range and gets "Invalid".', 'day = 7 is the last valid case, Sunday.', 'day = 8 and anything up to 50 get "Invalid".', 'day = 1 is the first case, Monday.'],
    mistakes: ['Reading names[day] instead of names[day - 1], shifting every answer by one day.', 'Forgetting the default case, so invalid days print nothing or "undefined".', 'In languages with switch, leaving out break so one case falls into the next.'],
    hints: ['How many different answers can there be?', 'If the names are stored in order, where does the name for day sit?'],
    interview: 'A warm-up on control flow: show the switch (or the if chain) with a default, then point out that consecutive case numbers allow a lookup table, and that the range check must come first.',
  },
  examples: [
    { name: 'A mid-week day', raw: { day: '4' }, why: 'An ordinary case: the fourth name, Thursday.' },
    { name: 'Day zero', raw: { day: '0' }, why: 'The lower limit is below the valid range: Invalid.' },
    { name: 'The last valid day', raw: { day: '7' }, why: 'The brute force needs all seven comparisons to reach Sunday.' },
    { name: 'Far out of range', raw: { day: '50' }, why: 'The upper limit: no case matches, so the default answer Invalid.' },
  ],
  generate(rand) {
    return { day: S(rand() < 0.6 ? randInt(rand, 1, 7) : randInt(rand, 0, 50)) };
  },
});
