import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly light: number;
}

const header = solveNote(
  'turns the light code (0 = Red, 1 = Yellow, 2 = Green) into the colour name, spelt with a capital first letter',
  'light, the numeric code of an enum value',
  'In the original the code arrives as an enum; JavaScript has no enum, so its numeric value is passed instead.',
  'Printing an enum value as text, for logs, user interfaces or saved files.',
);

const LABELS: ReadonlyArray<string> = ['Red', 'Yellow', 'Green'];

/** The three enum values with their codes; the given code is lit, a returned name marked done. */
function lights(light: number, answered: boolean): Viz {
  return gridViz([LABELS.map((x) => x), LABELS.map((_, k) => S(k))], {
    rowLabels: ['name', 'code'],
    colLabels: ['Red', 'Yellow', 'Green'],
    tones: [LABELS.map((_, k) => (k === light ? (answered ? ('done' as const) : ('on' as const)) : ('plain' as const))), LABELS.map((_, k) => (k === light ? ('on' as const) : ('muted' as const)))],
    current: [1, light],
    depsLabel: 'the enum: each code has exactly one name',
  });
}

export const trafficLight = problem<In, string>({
  id: 'traffic-light',
  title: 'Traffic Light',
  source: restCredit(1451, 'Traffic Light', [tufPage('traffic-light', 'Traffic Light')]),
  family: 'string',
  catalogueIds: ['t1451'],
  fields: [{ name: 'light', label: 'Light code', hint: '0 for Red, 1 for Yellow, 2 for Green.' }],
  limits: 'light is 0, 1 or 2, as in the original.',
  parse(raw): Parsed<In> {
    const l = intValue(raw['light'], 'light', 0, 2);
    if (!l.ok) return l;
    return { ok: true, input: { light: l.input } };
  },
  oracle({ light }) {
    const words = 'RedYellowGreen'.match(/[A-Z][a-z]+/g) ?? [];
    return words[light] ?? '';
  },
  format: (o) => o,
  pic(v: Vars, input) {
    return lights(input.light, typeof v['name'] === 'string');
  },
  brute: {
    name: 'Compare the code against each value',
    idea: 'Test the code against 0, then 1, and fall through to Green for the last remaining value. Each branch returns the matching name. It works, but every new colour would need another branch.',
    watch: ['light'],
    listing: `function solve({ light }) {
  if (light === 0) {
    return 'Red';
  } else if (light === 1) {
    return 'Yellow';
  }
  return 'Green';
}`,
    notes: [
      header,
      N(2, 'Checks whether the code is 0, the Red value.', 'Red is the first value of the enum, so its code is 0.', 'Strict equality between the code and the number 0.', 'A switch statement on the enum is the usual C++ way to write this chain.', 'Mapping each enum value with its own branch.'),
      N(3, 'Returns the text "Red".', 'Code 0 means the light is red.', 'A string literal with a capital R, as the output is case-sensitive.', 'Writing "red" in lower case would be judged wrong.', 'Turning one enum value into its printed name.'),
      N(4, 'Checks whether the code is 1, the Yellow value.', 'Only reached when the code was not 0.', 'The else-if branch runs only if the first test failed.', 'Testing light === 2 here instead would also work with Yellow as the fallback.', 'Continuing a chain of exclusive cases.'),
      N(5, 'Returns the text "Yellow".', 'Code 1 means the light is yellow.', 'A string literal spelt exactly as the task expects.', 'A typo such as "Yelow" would only show up as a wrong answer.', 'Turning one enum value into its printed name.'),
      N(7, 'Returns "Green" for the only code left.', 'The code is 0, 1 or 2, so after ruling out 0 and 1 it must be 2.', 'A plain return after the chain acts as the last case.', 'An explicit light === 2 test would add a line that cannot fail.', 'Letting the final case fall through once the input range is guaranteed.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most two comparisons for three possible values, and nothing is stored besides the returned text.' },
  },
  optimal: {
    name: 'Look the name up by its code',
    idea: 'The codes 0, 1, 2 are exactly the positions of an array, so put the names in that order and read the name at position light. One read replaces the chain of comparisons, and adding a colour means adding one array entry.',
    watch: ['light', 'names', 'name'],
    listing: `function solve({ light }) {
  const names = ['Red', 'Yellow', 'Green'];
  const name = names[light];
  return name;
}`,
    notes: [
      header,
      N(2, 'Lists the names in enum order.', 'The enum gives Red code 0, Yellow code 1 and Green code 2, so position equals code.', 'An array of three strings, spelt with capitals as the output requires.', 'An object such as {0: "Red", ...} is the same table with more typing.', 'A lookup table indexed by an enum\'s numeric value.'),
      N(3, 'Reads the name stored at position light.', 'The code is itself the index of its name.', 'Array indexing names[light]; light is always 0, 1 or 2 here.', 'Checking the range first is wise when the code could be invalid.', 'Replacing a chain of ifs with one table read.'),
      N(4, 'Returns the colour name.', 'The task asks for the name as text.', 'The string read from the table is returned as it is.', 'Returning the code again would miss the point of the conversion.', 'Returning a looked-up value.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One array read whatever the code; the table always holds the same three names.' },
  },
  teaching: {
    statement: 'A traffic light can be in one of three states, numbered in the order Red = 0, Yellow = 1, Green = 2. Given the number of a state, return its name as text: "Red", "Yellow" or "Green", with a capital first letter and the rest lower case. In the original the state is an enum value; here its number is given.',
    inputFormat: 'light: the code of the state, 0 (Red), 1 (Yellow) or 2 (Green).',
    outputFormat: 'The colour name: Red, Yellow or Green.',
    intuition: 'An enum is a set of named values that the computer stores as small whole numbers. Printing one means going from the number back to its name, and since the numbers are 0, 1, 2 they can serve as positions in a list of names.',
    bruteForce: 'A chain of if / else if (or a switch) that tests each code and returns its name. Constant time, but one branch per value.',
    optimal: 'An array of names in enum order, read at position light. Constant time and a single place to edit.',
    edgeCases: ['light is 0: the first value, Red.', 'light is 2: the last value, Green, reached by the fall-through in the chain.', 'Exact spelling and capitals matter: "red" or "GREEN" would be wrong.'],
    mistakes: ['Ordering the names array differently from the enum, for example Red, Green, Yellow, which swaps two answers.', 'Returning lower-case or misspelt names when the output is case-sensitive.', 'Forgetting a branch in the chain and returning nothing for one value.'],
    hints: ['What number does the computer store for each named enum value?', 'Could that number be used as a position in a list?'],
    interview: 'Mention that a lookup table keeps the mapping in one place and that a switch over an enum lets the compiler warn about a missing case. In C++ an enum class needs static_cast<int> before it can index an array.',
  },
  examples: [
    { name: 'Red', raw: { light: '0' }, why: 'Code 0 is the first enum value, so the answer is Red.' },
    { name: 'Yellow', raw: { light: '1' }, why: 'Code 1 is the middle value; the chain needs its second test to find it.' },
    { name: 'Green', raw: { light: '2' }, why: 'Code 2 is the last value; the chain reaches it by falling through both tests.' },
  ],
  generate(rand) {
    return { light: S(randInt(rand, 0, 2)) };
  },
});
