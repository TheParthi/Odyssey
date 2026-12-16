import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly marks: number;
}

/** The grade bands as [lowest mark, highest mark, letter], best first. */
const BANDS: ReadonlyArray<readonly [number, number, string]> = [
  [90, 100, 'A'],
  [75, 89, 'B'],
  [60, 74, 'C'],
  [40, 59, 'D'],
  [0, 39, 'F'],
];

const header = solveNote(
  'returns the letter grade (A, B, C, D or F) for a mark out of 100',
  'marks, a whole number from 0 to 100',
  'A plain function is enough: the answer is a lookup of which band the mark falls in.',
  'Grading, pricing tiers, tax slabs, shipping bands: any value mapped to ranges.',
);

/** One row per band; the band being tested is lit and the chosen one is marked done. */
function picture(v: Vars, input: In, chosen: string): Viz {
  const band = Array.isArray(v['band']) ? (v['band'] as unknown[]) : null;
  const testing = band === null ? null : S(band[2]);
  return gridViz(
    BANDS.map(([lo, hi, letter]) => [S(lo), S(hi), letter, input.marks >= lo && input.marks <= hi ? 'yes' : 'no']),
    {
      rowLabels: BANDS.map(([, , letter]) => `band ${letter}`),
      colLabels: ['from', 'to', 'grade', `holds ${S(input.marks)}?`],
      tones: BANDS.map(([, , letter]) => {
        const tone = letter === chosen ? ('done' as const) : letter === testing ? ('on' as const) : ('plain' as const);
        return [tone, tone, tone, tone];
      }),
      depsLabel: 'the grade bands, with the one being tested lit',
    },
  );
}

export const gradeCalculator = problem<In, string>({
  id: 'grade-calculator',
  title: 'Grade Calculator',
  source: restCredit(1389, 'Grade Calculator', [tufPage('grade-calculator', 'Grade Calculator')]),
  family: 'math',
  catalogueIds: ['t1389'],
  fields: [{ name: 'marks', label: 'Marks', hint: 'A whole number from 0 to 100.' }],
  limits: 'marks from 0 to 100, the same as the original limit.',
  parse(raw): Parsed<In> {
    const m = intValue(raw['marks'], 'marks', 0, 100);
    if (!m.ok) return m;
    return { ok: true, input: { marks: m.input } };
  },
  oracle({ marks }) {
    const cutoffs: number[] = [40, 60, 75, 90];
    const passed = cutoffs.filter((c) => marks >= c).length;
    return 'FDCBA'.charAt(passed);
  },
  format: (o) => o,
  pic: (v, input) => picture(v, input, ''),
  brute: {
    name: 'Scan a table of bands',
    idea: 'Write the grade bands down as a table of [from, to, letter] rows and test the mark against each row in turn, checking both ends of the band. The first band that holds the mark gives the grade; if none of A to D does, the grade is F.',
    watch: ['bands', 'band'],
    pic: (v, input, line) => picture(v, input, line === 5 ? S((v['band'] as unknown[] | undefined)?.[2] ?? '') : line === 8 ? 'F' : ''),
    listing: `function solve({ marks }) {
  const bands = [[90, 100, 'A'], [75, 89, 'B'], [60, 74, 'C'], [40, 59, 'D']];
  for (const band of bands) {
    if (marks >= band[0] && marks <= band[1]) {
      return band[2];
    }
  }
  return 'F';
}`,
    notes: [
      header,
      N(2, 'Writes the grade bands down as a table, best grade first.', 'Keeping the rules as data means changing a band edits one row, not a chain of ifs.', 'Each row is [lowest mark, highest mark, letter]; F is left out and used as the default.', 'Hard-coding a separate if for each band is the optimal approach, shorter but less flexible.', 'Range lookups whose bands may change, like tax slabs or price tiers.'),
      N(3, 'Visits each band in the table in turn.', 'The mark lies in exactly one band, so we look until we find it.', 'for...of hands over one row at a time, from A down to D.', 'A binary search over the bands would help only for very many bands.', 'Scanning a short table of rules.'),
      N(4, 'Checks whether the mark lies inside this band, both ends included.', 'A band holds every mark from its lowest to its highest value.', 'band[0] is the lowest mark and band[1] the highest; both comparisons use >= and <=.', 'Checking only the lower end works too, but only because the rows are in order.', 'Testing whether a value lies in a closed range.'),
      N(5, 'Returns the letter of the band that holds the mark.', 'The bands do not overlap, so the first match is the only match.', 'band[2] is the letter stored in the row.', 'Storing the result and breaking would work but needs an extra variable.', 'Returning as soon as the answer is found.'),
      N(8, 'Returns "F" when no band from A to D held the mark.', 'Marks below 40 are the only ones not covered by the table.', 'Reached only after every row was tested and failed.', 'Adding an F row to the table would need a different fall-back for impossible marks.', 'A default answer after a failed search.'),
    ],
    complexity: { time: 'O(b)', space: 'O(b)', reason: 'b is the number of bands (4 here): each row is tested once and the table holds b rows.' },
  },
  optimal: {
    name: 'Cascade of lower cut-offs',
    idea: 'Test the cut-offs from the highest down: 90, 75, 60, 40. Because each earlier test has already removed the higher marks, only the lower edge of each band needs checking, and the first test that passes gives the grade.',
    watch: [],
    pic: (v, input, line) => picture(v, input, line === 3 ? 'A' : line === 6 ? 'B' : line === 9 ? 'C' : line === 12 ? 'D' : line === 14 ? 'F' : ''),
    listing: `function solve({ marks }) {
  if (marks >= 90) {
    return 'A';
  }
  if (marks >= 75) {
    return 'B';
  }
  if (marks >= 60) {
    return 'C';
  }
  if (marks >= 40) {
    return 'D';
  }
  return 'F';
}`,
    notes: [
      header,
      N(2, 'Checks whether the mark reaches the A cut-off of 90.', 'Every mark from 90 to 100 is an A, and the input never exceeds 100.', 'One comparison against the lower edge of the top band.', 'Starting from the lowest band would need upper limits on every test.', 'Ordered threshold checks, highest first.'),
      N(3, 'Returns "A" for marks of 90 or more.', 'The top band covers 90 to 100.', 'A single capital letter with nothing around it.', 'Printing inside solve would mix the logic with input and output.', 'Returning as soon as a band matches.'),
      N(5, 'Checks whether the mark reaches the B cut-off of 75.', 'Marks of 90 and above are already handled, so passing here means 75 to 89.', 'Only the lower edge is tested; the upper edge is implied by the test above.', 'Writing marks >= 75 && marks <= 89 repeats what the order already ensures.', 'Narrowing a range step by step with ordered checks.'),
      N(6, 'Returns "B" for marks from 75 to 89.', 'That is the second band.', 'A single capital letter with nothing around it.', 'Returning a number for the band would need another lookup to get the letter.', 'Returning early once a branch matches.'),
      N(8, 'Checks whether the mark reaches the C cut-off of 60.', 'Higher marks are gone, so passing here means 60 to 74.', 'One comparison against the lower edge of the C band.', 'A table lookup does the same with data instead of code.', 'Ordered threshold checks.'),
      N(9, 'Returns "C" for marks from 60 to 74.', 'That is the third band.', 'A single capital letter with nothing around it.', 'Lower-case letters would fail an exact-match checker.', 'Returning early once a branch matches.'),
      N(11, 'Checks whether the mark reaches the D cut-off of 40.', 'Higher marks are gone, so passing here means 40 to 59.', 'One comparison; 40 itself passes because the test uses >=.', 'Using > 40 would wrongly give F to a mark of exactly 40.', 'Getting band edges right with inclusive comparisons.'),
      N(12, 'Returns "D" for marks from 40 to 59.', 'That is the lowest passing band.', 'A single capital letter with nothing around it.', 'Folding D into F would lose a band the task asks for.', 'Returning early once a branch matches.'),
      N(14, 'Returns "F" for every mark below 40.', 'All other bands were ruled out by the tests above.', 'Reached only when every cut-off test failed.', 'An explicit marks < 40 test would always be true here, so it is left out.', 'The default answer after the special cases.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most four comparisons with fixed cut-offs, whatever the mark; nothing is stored.' },
  },
  teaching: {
    statement: 'A student scored a whole number of marks out of 100. Convert it to a letter grade: A for 90 to 100, B for 75 to 89, C for 60 to 74, D for 40 to 59 and F below 40.',
    inputFormat: 'marks: a whole number from 0 to 100.',
    outputFormat: 'One capital letter: A, B, C, D or F.',
    intuition: 'The bands do not overlap and cover every mark, so testing the cut-offs from the top down finds the band with one comparison per band.',
    bruteForce: 'Keep the bands in a table and test the mark against both ends of each band until one holds it: O(number of bands).',
    optimal: 'Compare with 90, 75, 60 and 40 in that order and return at the first cut-off reached: O(1).',
    edgeCases: ['marks = 0 is an F.', 'Marks exactly on a cut-off (90, 75, 60, 40) belong to the higher band.', 'marks = 39 is the highest F, one below the D band.', 'marks = 100 is the highest A.'],
    mistakes: ['Using > instead of >= so a mark of exactly 75 gets a C.', 'Testing the cut-offs from the bottom up with only lower edges, so every pass mark becomes a D.', 'Leaving a gap between bands, such as testing 74 and 75 separately and missing one.'],
    hints: ['If you test the A band first, what do you already know about the mark when you reach the B test?', 'Is a mark of exactly 60 a C or a D?'],
    interview: 'A warm-up on branching: explain why the order of the tests lets you check only lower edges, and offer a table of bands if the cut-offs might change.',
  },
  examples: [
    { name: 'Top mark', raw: { marks: '100' }, why: 'The highest possible mark is an A.' },
    { name: 'Inside B', raw: { marks: '82' }, why: 'Fails the A test, passes the B test.' },
    { name: 'Exactly on the C edge', raw: { marks: '60' }, why: 'The cut-off itself belongs to the higher band: C, not D.' },
    { name: 'Exactly on the D edge', raw: { marks: '40' }, why: 'The lowest passing mark: D.' },
    { name: 'Zero', raw: { marks: '0' }, why: 'No band from A to D holds it, so the answer is F.' },
    { name: 'Just below passing', raw: { marks: '39' }, why: 'One mark short of a D: F.' },
  ],
  generate(rand) {
    const edges: number[] = [0, 39, 40, 59, 60, 74, 75, 89, 90, 100];
    if (randInt(rand, 0, 2) === 0) return { marks: S(edges[randInt(rand, 0, edges.length - 1)] ?? 0) };
    return { marks: S(randInt(rand, 0, 100)) };
  },
});
