import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly marks: number;
}

const header = solveNote(
  'returns the grade label for marks: "Grade A" to "Grade D", or "Fail" below 35',
  'marks',
  'A plain function is enough: the answer depends on one number and a fixed table of bands.',
  'Any value that has to be sorted into one of several ranges, such as tax slabs or shipping tiers.',
);

/** The grading table, highest band first: lowest mark of the band, highest mark, label. */
const BANDS: ReadonlyArray<readonly [number, number, string]> = [
  [90, 100, 'Grade A'],
  [70, 89, 'Grade B'],
  [50, 69, 'Grade C'],
  [35, 49, 'Grade D'],
  [0, 34, 'Fail'],
];

/** The table of bands, with the band being tested (hot) and the band the marks fall in once known. */
function bandPic(marks: number, hot: number | null, chosen: string | null): Viz {
  const rows = BANDS.map(([lo, hi, label]) => [`${S(lo)}–${S(hi)}`, label, marks >= lo && marks <= hi ? 'contains marks' : '']);
  return gridViz(rows, {
    rowLabels: BANDS.map((_, r) => `band ${S(r + 1)}`),
    colLabels: ['marks range', 'label', `marks = ${S(marks)}`],
    tones: BANDS.map(([, , label], r) => [0, 1, 2].map(() => (hot === r ? ('on' as const) : chosen === label ? ('done' as const) : ('plain' as const)))),
    depsLabel: 'the bands the conditions test',
  });
}

export const ifElseif = problem<In, string>({
  id: 'if-elseif',
  title: 'If ElseIf',
  source: restCredit(1019, 'If ElseIf', [tufPage('if-elseif', 'If ElseIf')]),
  family: 'math',
  catalogueIds: ['t1019'],
  fields: [{ name: 'marks', label: 'Marks', hint: 'A whole number from 0 to 100.' }],
  limits: 'marks from 0 to 100, the same as the original limit.',
  parse(raw): Parsed<In> {
    const m = intValue(raw['marks'], 'marks', 0, 100);
    if (!m.ok) return m;
    return { ok: true, input: { marks: m.input } };
  },
  oracle({ marks }) {
    const cutoffs = [35, 50, 70, 90];
    const passed = cutoffs.filter((c) => marks >= c).length;
    return ['Fail', 'Grade D', 'Grade C', 'Grade B', 'Grade A'][passed] ?? 'Fail';
  },
  format: (o) => o,
  pic(_v, input, line) {
    const hot = line === 2 || line === 3 ? 0 : line === 4 || line === 5 ? 1 : line === 6 || line === 7 ? 2 : line === 8 || line === 9 ? 3 : line === 11 ? 4 : null;
    const chosen = line === 3 || line === 5 || line === 7 || line === 9 || line === 11 ? (BANDS[hot ?? 0]?.[2] ?? null) : null;
    return bandPic(input.marks, hot, chosen);
  },
  brute: {
    name: 'Test every band on its own',
    idea: 'Write one independent if per band, each checking both the lower and the upper mark of its range. Every check runs, even after the grade is found, and each band must spell out both ends so the ranges do not overlap.',
    watch: ['grade'],
    pic(v, input, line) {
      const hot = line === 3 || line === 4 ? 0 : line === 6 || line === 7 ? 1 : line === 9 || line === 10 ? 2 : line === 12 || line === 13 ? 3 : line === 15 || line === 16 ? 4 : null;
      const grade = typeof v['grade'] === 'string' && v['grade'] !== '' ? v['grade'] : null;
      return bandPic(input.marks, hot, grade);
    },
    listing: `function solve({ marks }) {
  let grade = '';
  if (marks >= 90 && marks <= 100) {
    grade = 'Grade A';
  }
  if (marks >= 70 && marks <= 89) {
    grade = 'Grade B';
  }
  if (marks >= 50 && marks <= 69) {
    grade = 'Grade C';
  }
  if (marks >= 35 && marks <= 49) {
    grade = 'Grade D';
  }
  if (marks < 35) {
    grade = 'Fail';
  }
  return grade;
}`,
    notes: [
      header,
      N(2, 'Starts grade as an empty string.', 'Exactly one of the five checks below will fill it in, so it needs a starting value.', 'let allows the later assignments to replace it.', 'Starting with "Fail" would let the last if be dropped, but hides that bands must cover 0 to 34.', 'Collecting an answer that a series of checks will decide.'),
      N(3, 'Checks whether marks lie in the band 90 to 100.', 'That band earns the top grade.', 'Both ends are tested with && so the band is closed on both sides.', 'Only the lower end is needed here, since marks never exceed 100.', 'A range test written as two comparisons joined by &&.'),
      N(4, 'Records "Grade A".', 'The marks fell in the top band.', 'A plain assignment of the label.', 'Returning at once would skip the remaining checks; this version lets them run.', 'Recording which band matched.'),
      N(6, 'Checks whether marks lie in the band 70 to 89.', 'That band earns grade B.', 'The upper end 89 stops 90 and above from matching here as well.', 'An else if after the first check would make the upper end unnecessary.', 'A closed range test for a middle band.'),
      N(7, 'Records "Grade B".', 'The marks fell in the second band.', 'The label replaces the empty starting value.', 'Using single letters and adding "Grade " later is possible but less direct.', 'Recording which band matched.'),
      N(9, 'Checks whether marks lie in the band 50 to 69.', 'That band earns grade C.', 'Two comparisons fence the band from both sides.', 'Getting one end wrong (say 70 instead of 69) would make two bands match 70.', 'A closed range test for a middle band.'),
      N(10, 'Records "Grade C".', 'The marks fell in the third band.', 'A plain assignment of the label.', 'A lookup table of bands is the data-driven alternative.', 'Recording which band matched.'),
      N(12, 'Checks whether marks lie in the band 35 to 49.', 'That is the lowest passing band.', 'Both ends are tested so 50 and above cannot match here.', 'Writing 35 < marks would wrongly fail a student with exactly 35.', 'A closed range test with an inclusive lower end.'),
      N(13, 'Records "Grade D".', 'The marks fell in the lowest passing band.', 'A plain assignment of the label.', 'Nothing else is needed; the later check will not match.', 'Recording which band matched.'),
      N(15, 'Checks whether marks are below 35.', 'Everything under 35 is a fail.', 'One comparison is enough, since marks cannot go below 0.', 'Testing marks <= 34 is the same for whole numbers.', 'The catch-all band at the bottom of the table.'),
      N(16, 'Records "Fail" as the grade.', 'The marks did not reach any passing band.', 'A plain assignment of the label.', 'Returning "Fail" directly is equally clear.', 'Recording the default outcome.'),
      N(18, 'Returns the grade the checks decided.', 'All five checks have run and exactly one of them set grade.', 'The bands cover 0 to 100 without gaps or overlaps, so grade is never empty here.', 'Printing it instead matches the original "print the grade" wording; returning lets it be tested.', 'Handing back the single result after a series of checks.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Five fixed checks run whatever the marks are, and only one string is stored.' },
  },
  optimal: {
    name: 'One if / else if chain, highest band first',
    idea: 'Test the bands from the top down with if / else if. Reaching a test means every higher band already failed, so each test only needs the lower end of its band, and the first test that passes decides the grade.',
    watch: [],
    listing: `function solve({ marks }) {
  if (marks >= 90) {
    return 'Grade A';
  } else if (marks >= 70) {
    return 'Grade B';
  } else if (marks >= 50) {
    return 'Grade C';
  } else if (marks >= 35) {
    return 'Grade D';
  } else {
    return 'Fail';
  }
}`,
    notes: [
      header,
      N(2, 'Checks whether marks are at least 90.', 'The highest band is tested first so the later tests can drop their upper ends.', 'One comparison against the band\'s lower end.', 'Testing the lowest band first would need upper ends on every test instead.', 'The first rung of an else-if ladder.'),
      N(3, 'Returns "Grade A".', 'The marks reached the top band.', 'The return ends the function; no other branch runs.', 'Assigning to a variable and returning at the end works too.', 'Leaving as soon as the answer is known.'),
      N(4, 'Reached only when marks are below 90; this branch runs because marks are at least 70.', 'Being here already rules out 90 and above, so 70 is the only bound to check.', 'else if is tested only when every earlier condition was false.', 'Writing marks >= 70 && marks < 90 repeats what the chain already knows.', 'A middle rung of an else-if ladder.'),
      N(5, 'Returns "Grade B".', 'The marks are from 70 to 89.', 'An early return with the label.', 'A lookup table would replace these lines with a loop.', 'Leaving once the band is found.'),
      N(6, 'Reached only when marks are below 70; this branch runs because marks are at least 50.', 'The upper end of the band is implied by the earlier failures.', 'One comparison, tested only after the two above failed.', 'Reordering the rungs would break this reasoning.', 'A middle rung of an else-if ladder.'),
      N(7, 'Returns "Grade C".', 'The marks are from 50 to 69.', 'An early return with the label.', 'Returning just the letter would not match the expected output.', 'Leaving once the band is found.'),
      N(8, 'Reached only when marks are below 50; this branch runs because marks are at least 35.', 'This is the last passing band.', 'One comparison; >= keeps exactly 35 as a pass.', 'Using > 35 would fail a student with exactly 35.', 'The last rung before the default.'),
      N(9, 'Returns "Grade D".', 'The marks are from 35 to 49.', 'An early return with the label.', 'Nothing else is needed for this band.', 'Leaving once the band is found.'),
      N(11, 'Returns "Fail" when no band matched.', 'Every test failed, so the marks are below 35.', 'The final else needs no condition at all.', 'An explicit else if (marks < 35) would be redundant.', 'The default branch at the bottom of an else-if ladder.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'At most four comparisons, stopping at the first that passes; nothing is stored.' },
  },
  teaching: {
    statement: 'A student scored some marks between 0 and 100. Give the grade: 90 or more is "Grade A", 70 to 89 is "Grade B", 50 to 69 is "Grade C", 35 to 49 is "Grade D", and anything below 35 is "Fail". (The original asks to print the grade; here it is returned so it can be checked.)',
    inputFormat: 'marks: one whole number from 0 to 100.',
    outputFormat: 'The grade label: "Grade A", "Grade B", "Grade C", "Grade D" or "Fail".',
    intuition: 'The bands are stacked one on top of another. Check from the top: once a check fails you know the marks are below that band, so the next check only needs the next lower end.',
    bruteForce: 'One separate if per band, each with both ends of its range. All five run every time; constant work.',
    optimal: 'An if / else if ladder from the highest band down, each test using only the lower end; the first match returns. Constant work.',
    edgeCases: ['marks = 0 → "Fail".', 'Exactly on a boundary: 35 → "Grade D", 50 → "Grade C", 70 → "Grade B", 90 → "Grade A".', 'marks = 100 → "Grade A".', 'Just below a boundary: 34 → "Fail", 89 → "Grade B".'],
    mistakes: ['Using > instead of >= at a boundary, which moves 35, 50, 70 or 90 into the band below.', 'Writing separate ifs with only lower ends, so 95 matches every band and ends up with the last one assigned.', 'Ordering an else-if ladder from the lowest band up with only lower ends, so everything above 35 becomes "Grade D".'],
    hints: ['If marks >= 90 is false, what do you already know when you test marks >= 70?', 'Which single test decides "Fail" once every passing band has been ruled out?'],
    interview: 'Say which order the bands are tested in and why that lets each test skip its upper end. Test the boundaries out loud (34, 35, 49, 50, 89, 90). Mention a table-driven version if the bands might change.',
  },
  examples: [
    { name: 'Top band', raw: { marks: '95' }, why: 'The first test passes and "Grade A" is returned at once.' },
    { name: 'Exactly on a boundary', raw: { marks: '70' }, why: '70 is the lowest mark of "Grade B"; >= keeps it there.' },
    { name: 'Middle band', raw: { marks: '55' }, why: 'Two tests fail before 55 >= 50 passes: "Grade C".' },
    { name: 'Lowest pass', raw: { marks: '35' }, why: 'Exactly 35 still passes with "Grade D".' },
    { name: 'Zero marks', raw: { marks: '0' }, why: 'The smallest input: every test fails and the answer is "Fail".' },
  ],
  generate(rand) {
    const edges = [0, 34, 35, 49, 50, 69, 70, 89, 90, 100];
    const marks = rand() < 0.4 ? (edges[randInt(rand, 0, edges.length - 1)] ?? 0) : randInt(rand, 0, 100);
    return { marks: S(marks) };
  },
});
