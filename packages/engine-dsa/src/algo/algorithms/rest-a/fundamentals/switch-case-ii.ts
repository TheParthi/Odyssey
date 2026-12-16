import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly status: string;
}

const CODES = ['OK', 'ERROR', 'PENDING'];
const WORDS = ['Success', 'Failure', 'Waiting'];

const header = solveNote(
  'returns the message for a status code: Success for OK, Failure for ERROR, Waiting for PENDING and Unknown for anything else',
  'status',
  'A plain function is enough: the answer is one choice among three fixed cases and a default.',
  'Turning status or error codes from a system into messages people can read.',
);

/** The case table, with the row being compared lit and the chosen row marked done. */
function tablePic(status: string, hot: number | null, pick: number | null): Viz {
  const rows = CODES.map((c, k) => [c, WORDS[k] ?? '']);
  rows.push(['anything else', 'Unknown']);
  return gridViz(rows, {
    rowLabels: rows.map((_, k) => (k < 3 ? `case ${S(k + 1)}` : 'default')),
    colLabels: ['status', 'message'],
    tones: rows.map((_, k) => [0, 1].map(() => (k === pick ? ('done' as const) : k === hot ? ('on' as const) : ('plain' as const)))),
    current: hot === null ? null : [hot, 0],
    depsLabel: `the case compared with status = "${status}"`,
  });
}

export const switchCaseIi = problem<In, string>({
  id: 'switch-case-ii',
  title: 'Switch Case II',
  source: restCredit(1308, 'Switch Case II', [page('TakeUForward practice page: "Switch Case II"', 'https://takeuforward.org/practice/dsa/string-switch')]),
  family: 'string',
  catalogueIds: ['t1308'],
  fields: [{ name: 'status', label: 'Status code', hint: '1 to 20 capital letters A–Z, for example OK, ERROR or PENDING.' }],
  limits: 'status: 1 to 20 capital letters A–Z, the same as the original limits.',
  parse(raw): Parsed<In> {
    const s = word(raw['status'], 'status', { min: 1, max: 20, alphabet: /^[A-Z]+$/, describe: 'capital letters A–Z' });
    if (!s.ok) return s;
    return { ok: true, input: { status: s.input } };
  },
  oracle({ status }) {
    const k = CODES.indexOf(status);
    return k < 0 ? 'Unknown' : (WORDS[k] ?? 'Unknown');
  },
  format: (o) => o,
  pic(v, input, line) {
    const k = CODES.indexOf(input.status);
    const pick = line === 4 ? k : line === 6 ? 3 : null;
    return tablePic(input.status, line === 3 ? (k < 0 ? 3 : k) : null, pick);
  },
  brute: {
    name: 'Compare with each case in turn',
    idea: 'Do by hand what a switch statement does: compare status with OK, then ERROR, then PENDING, and answer with the first match. When nothing matches, fall to the default answer Unknown. Up to three string comparisons.',
    watch: ['status'],
    pic(_v, input, line) {
      const hot = line === 2 ? 0 : line === 4 ? 1 : line === 6 ? 2 : line === 9 ? 3 : null;
      const pick = line === 3 ? 0 : line === 5 ? 1 : line === 7 ? 2 : line === 9 ? 3 : null;
      return tablePic(input.status, hot, pick);
    },
    listing: `function solve({ status }) {
  if (status === 'OK') {
    return 'Success';
  } else if (status === 'ERROR') {
    return 'Failure';
  } else if (status === 'PENDING') {
    return 'Waiting';
  }
  return 'Unknown';
}`,
    notes: [
      header,
      N(2, 'Checks whether the status is exactly OK.', 'OK is the first case of the switch and maps to Success.', 'A strict string comparison; case and length must match exactly.', 'A switch (status) { case "OK": ... } reads the same way in C++ or Java.', 'The first case of a switch written as an if chain.'),
      N(3, 'Returns Success for OK.', 'This is the message the OK case asks for.', 'Returning ends the function, so no break is needed.', 'Storing the message and returning once at the end also works.', 'Answering on the first matching case.'),
      N(4, 'Checks whether the status is exactly ERROR (only reached when it is not OK).', 'ERROR is the second case and maps to Failure.', 'An else if runs only after the OK test failed.', 'A separate if would also work here because each case returns.', 'The next case of a switch written as an if chain.'),
      N(5, 'Returns Failure for ERROR.', 'This is the message the ERROR case asks for.', 'Returning ends the function immediately.', 'In a real switch, forgetting break here would fall into the next case.', 'Answering on a matching case.'),
      N(6, 'Checks whether the status is exactly PENDING (only reached when it is neither OK nor ERROR).', 'PENDING is the last named case and maps to Waiting.', 'An else if runs only after both earlier tests failed.', 'Ordering the cases by how often they occur can save comparisons.', 'The last case of a switch written as an if chain.'),
      N(7, 'Returns Waiting for PENDING.', 'This is the message the PENDING case asks for.', 'Returning ends the function immediately.', 'Nothing simpler: the message is fixed.', 'Answering on a matching case.'),
      N(9, 'Returns Unknown when no case matched.', 'Any other status, such as DONE or ok-like typos, is not a known code.', 'Reached only after all three comparisons failed.', 'Leaving out the default would return nothing for unknown codes.', 'The default branch of a switch.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'At most three string comparisons, each costing at most the status length L (≤ 20 characters); nothing is stored.' },
  },
  optimal: {
    name: 'Look the code up in a table',
    idea: 'Put the three known codes and their messages in a Map. One lookup either finds the message or tells us the code is unknown. Adding a new code then means adding one table entry instead of another branch.',
    watch: ['messages'],
    listing: `function solve({ status }) {
  const messages = new Map([['OK', 'Success'], ['ERROR', 'Failure'], ['PENDING', 'Waiting']]);
  if (messages.has(status)) {
    return messages.get(status);
  }
  return 'Unknown';
}`,
    notes: [
      header,
      N(2, 'Builds a table from each known code to its message.', 'The cases become data, so the code that reads them never changes.', 'A Map built from [code, message] pairs.', 'A plain object works too, but a Map has no inherited keys to trip over.', 'Replacing a switch on strings with a lookup table.'),
      N(3, 'Checks whether the status is one of the known codes.', 'Only known codes have a message in the table.', 'Map.has hashes the string and looks it up.', 'Calling get and testing for undefined does the same in one call.', 'Testing membership before reading a table.'),
      N(4, 'Returns the message stored for this code.', 'The table already pairs every known code with its message.', 'Map.get returns the value saved for the key.', 'A chain of comparisons, as in the brute force, finds the same message.', 'Reading a value from a lookup table.'),
      N(6, 'Returns Unknown for a code that is not in the table.', 'This is the default case the problem asks for.', 'Reached only when has returned false.', 'messages.get(status) ?? "Unknown" folds this into one line.', 'The default answer for a missing key.'),
    ],
    complexity: { time: 'O(L)', space: 'O(1)', reason: 'Hashing the status costs its length L (≤ 20); the table always has three entries.' },
  },
  teaching: {
    statement: 'A system reports its state as a status code made of capital letters. Turn the code into a message: OK becomes Success, ERROR becomes Failure, PENDING becomes Waiting, and any other code becomes Unknown. The exercise is about writing this as a switch on a string.',
    inputFormat: 'status: one word of 1 to 20 capital letters A–Z.',
    outputFormat: 'One word: Success, Failure, Waiting or Unknown.',
    intuition: 'There are three named cases and a default, which is exactly the shape of a switch statement. Because the cases are strings, a lookup table can replace the chain of comparisons.',
    bruteForce: 'Compare status with OK, ERROR and PENDING in turn and answer on the first match, else Unknown: at most three comparisons.',
    optimal: 'Store code → message in a Map and look the status up once, with Unknown when it is missing.',
    edgeCases: ['A one-letter code such as K is the smallest input and is Unknown.', 'OKAY starts like OK but is a different code: Unknown.', 'A 20-letter code is the longest allowed and is Unknown.', 'PENDING is the last case, so the brute force tries every comparison first.'],
    mistakes: ['Forgetting the default case, so unknown codes print nothing.', 'Leaving out break in a C++ or Java switch so one case runs into the next.', 'In C++, switching on a std::string directly, which does not compile; compare strings or use a map instead.'],
    hints: ['How many different answers are possible?', 'What should happen for a code that is none of the three?'],
    interview: 'A control-flow warm-up: write the switch (or if chain) with a default, mention that C++ cannot switch on strings, and offer a map as the cleaner way to keep the cases as data.',
  },
  examples: [
    { name: 'The first case', raw: { status: 'OK' }, why: 'OK matches the first case: Success.' },
    { name: 'The second case', raw: { status: 'ERROR' }, why: 'ERROR maps to Failure after the OK test fails.' },
    { name: 'The last case', raw: { status: 'PENDING' }, why: 'The brute force needs all three comparisons to reach Waiting.' },
    { name: 'One letter, unknown', raw: { status: 'K' }, why: 'The shortest code allowed matches no case, so the default Unknown is returned.' },
    { name: 'Looks like OK', raw: { status: 'OKAY' }, why: 'Only an exact match counts: Unknown.' },
  ],
  generate(rand) {
    if (rand() < 0.5) return { status: CODES[randInt(rand, 0, 2)] ?? 'OK' };
    const len = rand() < 0.3 ? 1 : randInt(rand, 1, 20);
    let s = '';
    for (let k = 0; k < len; k++) s += String.fromCharCode(65 + randInt(rand, 0, 25));
    return { status: s };
  },
});
