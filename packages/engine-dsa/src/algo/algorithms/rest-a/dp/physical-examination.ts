import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly h1: number[];
  readonly h2: number[];
}

const MAX = 6;

const header = solveNote(
  'returns the largest total height of students picked left to right from two rows, never taking two picks in a row from the same row',
  'h1 and h2, the heights in row 1 and row 2, one per column',
  'A plain function over two arrays; nothing here needs a class.',
  'Choosing from two alternating sources over time: two shifts, two machines, two lanes that must take turns.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The two rows of heights, with the column being decided highlighted. */
function picture(v: Vars, input: In): Viz {
  const n = input.h1.length;
  const col = num(v['i']) ?? num(v['col']);
  const last = num(v['last']);
  const cells = [input.h1.map(S), input.h2.map(S)];
  const tones = cells.map((row, r) =>
    row.map((_, c) => (col !== null && c === col ? ('on' as const) : col !== null && c < col ? ('done' as const) : last !== null && last === r + 1 && col !== null && c >= col ? ('muted' as const) : ('plain' as const))),
  );
  const top = num(v['top']);
  const bottom = num(v['bottom']);
  const label =
    top !== null && bottom !== null
      ? `best so far ending on row 1: ${S(top)}, ending on row 2: ${S(bottom)}`
      : last !== null
        ? `last pick came from ${last === 0 ? 'nowhere yet' : `row ${S(last)}`}${last === 0 ? '' : ', so that row is closed for the next pick'}`
        : 'heights by column';
  return gridViz(cells, {
    rowLabels: ['row 1 (h1)', 'row 2 (h2)'],
    colLabels: Array.from({ length: n }, (_, c) => `col ${S(c)}`),
    tones,
    current: col !== null && col < n ? [0, col] : null,
    depsLabel: label,
  });
}

export const physicalExamination = problem<In, number>({
  id: 'physical-examination',
  title: 'Physical Examination',
  source: restCredit(1260, 'Physical Examination', [tufPage('physical-examination', 'Physical Examination')]),
  family: 'dp',
  catalogueIds: ['t1260'],
  fields: [
    { name: 'h1', label: 'Row 1 heights h1', hint: `1 to ${S(MAX)} whole numbers from 1 to 1000, separated by commas, one per column.` },
    { name: 'h2', label: 'Row 2 heights h2', hint: 'The same number of whole numbers from 1 to 1000, one per column.' },
  ],
  limits: `1–${S(MAX)} columns (n is the length of h1), heights 1–1000. (The original allows 100,000 columns and heights up to 10^9; ${S(MAX)} columns keep the brute force's call tree small enough to watch.) "Consecutive" is read as consecutive in the chosen sequence: two picks next to each other in the sequence must come from different rows, even if columns were skipped between them.`,
  parse(raw): Parsed<In> {
    const a = intList(raw['h1'], 'h1', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const b = intList(raw['h2'], 'h2', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!b.ok) return b;
    if (b.input.length !== a.input.length) return err('h2', `Row 1 has ${S(a.input.length)} heights but row 2 has ${S(b.input.length)}; both rows need one height per column.`);
    return { ok: true, input: { h1: a.input, h2: b.input } };
  },
  oracle({ h1, h2 }) {
    const n = h1.length;
    let best = 0;
    let total = 1;
    for (let k = 0; k < n; k++) total *= 3;
    for (let code = 0; code < total; code++) {
      let c = code;
      let sum = 0;
      let prev = 0;
      let ok = true;
      for (let col = 0; col < n; col++) {
        const choice = c % 3;
        c = Math.floor(c / 3);
        if (choice === 0) continue;
        if (choice === prev) ok = false;
        prev = choice;
        sum += choice === 1 ? h1[col] ?? 0 : h2[col] ?? 0;
      }
      if (ok && sum > best) best = sum;
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every choice, column by column (recursion)',
    idea: 'Walk the columns left to right. At each column there are up to three choices: skip it, take the row 1 student, or take the row 2 student, where the row of the previous pick is not allowed. Try them all recursively and keep the best total. Correct, but the number of calls roughly doubles with every column.',
    watch: ['n', 'col', 'last', 'result'],
    listing: `function solve({ h1, h2 }) {
  const n = h1.length;
  function best(col, last) {
    if (col === n) {
      return 0;
    }
    let result = best(col + 1, last);
    if (last !== 1) {
      result = Math.max(result, h1[col] + best(col + 1, 1));
    }
    if (last !== 2) {
      result = Math.max(result, h2[col] + best(col + 1, 2));
    }
    return result;
  }
  return best(0, 0);
}`,
    notes: [
      header,
      N(2, 'Counts the columns.', 'The recursion stops once every column has been decided.', 'Both rows have one height per column, so h1.length is the column count.', 'Passing n separately (as the original signature does) adds nothing here.', 'Fixing the size of the search before recursing.'),
      N(3, 'Enters best(col, last): the most height still collectable from column col on.', 'The only facts that matter for the future are where we are and which row the last pick used.', 'last is 0 before any pick, 1 after a row 1 pick and 2 after a row 2 pick.', 'Remembering the whole chosen sequence is unnecessary: only its last row constrains the rest.', 'Recursion whose state is "position plus the last choice made".'),
      N(4, 'Checks whether all columns have been decided.', 'Past the last column there is nobody left to pick.', 'col === n means the walk has gone off the right edge.', 'Checking col > n would let one extra call read a missing height.', 'The base case of a left-to-right recursion.'),
      N(5, 'Returns 0: nothing more can be added.', 'With no columns left, the best extra height is zero.', 'This value is added to whatever was picked on the way here.', 'Returning -Infinity would wrongly forbid ending the sequence early.', 'Base case value for a maximum-sum search.'),
      N(7, 'Tries skipping this column entirely.', 'Skipping is always allowed and keeps the same last row for the next pick.', 'Recurse on col + 1 with last unchanged; the result is the first candidate.', 'Skipping matters: a tall student two columns ahead can beat a short one here.', 'The "leave it" branch of an include/exclude search.'),
      N(8, 'Checks whether row 1 may be used now.', 'Two picks in a row from the same row are not allowed.', 'last !== 1 is true unless the previous pick was from row 1.', 'Testing the column instead of the last pick would misread the rule.', 'Guarding a choice with the constraint it must respect.'),
      N(9, 'Tries taking the row 1 student here, then continuing.', 'This height counts, and the next pick must come from row 2.', 'h1[col] plus the best from col + 1 with last = 1; keep the larger of that and result.', 'Math.max keeps whichever of the options seen so far is taller in total.', 'The "take it" branch of an include/exclude search.'),
      N(11, 'Checks whether row 2 may be used now.', 'The same rule: no two picks in a row from row 2.', 'last !== 2 is true unless the previous pick was from row 2.', 'Before any pick (last = 0) both rows are open.', 'Guarding the second choice.'),
      N(12, 'Tries taking the row 2 student here, then continuing.', 'This height counts, and the next pick must come from row 1.', 'h2[col] plus the best from col + 1 with last = 2; keep the larger.', 'The same shape as the row 1 line with the rows swapped.', 'Exploring every legal option at a step.'),
      N(14, 'Returns the best of the options tried at this column.', 'The caller adds its own pick (if any) to this value.', 'result holds the maximum over skip, row 1 and row 2.', 'Many (col, last) pairs are solved again and again: memoising them is the step to the optimal idea.', 'Returning from a maximum-search recursion.'),
      N(16, 'Starts at column 0 with no pick made yet.', 'The whole answer is the best collectable from the first column with both rows open.', 'last = 0 means neither row is closed.', 'Starting from both rows separately would need two calls and a max.', 'Kicking off a recursion from its initial state.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Each call makes two or three more calls until the columns run out; the recursion is at most n + 1 calls deep.' },
  },
  optimal: {
    name: 'Two running bests, one per row (DP)',
    idea: 'Only two numbers matter after each column: the best total whose last pick came from row 1, and the best whose last pick came from row 2. At a new column, row 1\'s best either stays as it was (skip) or becomes row 2\'s old best plus this row 1 height; row 2 is updated the same way. One pass, constant extra space.',
    watch: ['i', 'newTop', 'newBottom', 'top', 'bottom'],
    listing: `function solve({ h1, h2 }) {
  let top = 0;
  let bottom = 0;
  for (let i = 0; i < h1.length; i++) {
    const newTop = Math.max(top, bottom + h1[i]);
    const newBottom = Math.max(bottom, top + h2[i]);
    top = newTop;
    bottom = newBottom;
  }
  return Math.max(top, bottom);
}`,
    notes: [
      header,
      N(2, 'Starts top, the best total whose last pick is from row 1, at 0.', 'Before any column, no height has been collected.', 'top will always be the best total among sequences that end on row 1 (or are empty).', 'Counting the empty sequence as 0 lets the first pick come from either row.', 'Initialising a DP state before the first item.'),
      N(3, 'Starts bottom, the best total whose last pick is from row 2, at 0.', 'Same reasoning for the second row.', 'bottom mirrors top for sequences ending on row 2.', 'Two variables replace the n by 2 table, since only the previous column is needed.', 'Keeping one DP value per "last choice".'),
      N(4, 'Moves to the next column, left to right.', 'Picks must have increasing column numbers, so columns are decided in order.', 'i runs over every column index once.', 'Going right to left gives the same answer with the roles of past and future swapped.', 'A single pass of a 1-D DP.'),
      N(5, 'Computes the new best ending on row 1.', 'Either row 1\'s best does not use this column, or it takes h1[i] right after a row 2 ending.', 'Math.max(skip, bottom + h1[i]): only a row 2 ending may be followed by a row 1 pick.', 'Using top + h1[i] would allow two row 1 picks in a row.', 'The transition of a two-state DP.'),
      N(6, 'Computes the new best ending on row 2.', 'Either skip this column, or take h2[i] right after a row 1 ending.', 'Math.max(skip, top + h2[i]) reads the old top, from before this column.', 'Reading the old values is why newTop is held aside instead of written straight into top.', 'Updating several DP states from the same previous step.'),
      N(7, 'Stores the new row 1 best.', 'Both new values are ready, so the old ones can now be replaced.', 'A plain assignment from newTop.', 'Writing top before computing newBottom would mix two columns in one pick.', 'Rolling a DP forward one step.'),
      N(8, 'Stores the new row 2 best.', 'Now both states describe the columns up to and including i.', 'A plain assignment from newBottom.', 'Destructuring [top, bottom] = [newTop, newBottom] is the same in one line.', 'Finishing a rolling update.'),
      N(10, 'Returns the larger of the two endings.', 'The best sequence ends on one of the two rows, and either is allowed.', 'Math.max of top and bottom after the last column.', 'Returning only top would miss answers whose last pick is in row 2.', 'Reading the answer out of the final DP states.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n columns with two max operations each; only four numbers are kept.' },
  },
  teaching: {
    statement: 'Students stand in two rows of n columns; h1[c] and h2[c] are the heights of the students in column c of row 1 and row 2. Pick students from left to right (each pick in a later column than the one before, skipping columns is allowed) so that no two picks next to each other in your sequence come from the same row. Return the largest possible total height of the picked students.',
    inputFormat: 'h1 and h2: two lists of the same length n (1 to 6 here), each height a whole number from 1 to 1000.',
    outputFormat: 'One whole number: the largest total height.',
    intuition: 'The future only cares about two things: which column you are at and which row your last pick came from. So for each column keep just two numbers, the best total ending on row 1 and the best ending on row 2, and roll them forward.',
    bruteForce: 'Recursively try skipping each column, taking row 1 or taking row 2 (whichever is allowed after the last pick), and keep the best. It explores every legal sequence, about 2^n of them.',
    optimal: 'top = max(top, bottom + h1[i]) and bottom = max(bottom, top + h2[i]), both computed from the previous values, over one left-to-right pass. The answer is max(top, bottom). O(n) time, O(1) space.',
    edgeCases: ['A single column: the answer is the taller of its two students.', 'One row much taller everywhere: the picks still have to alternate, so skipping columns can be the best move.', 'Equal heights in both rows: every column can be taken by alternating.', 'Totals can grow large in the original (10^5 columns of up to 10^9), so a 64-bit total is needed there.'],
    mistakes: ['Updating top first and then using the new top to compute bottom, which lets one column count twice.', 'Reading "consecutive" as adjacent columns only, and forbidding a skip followed by the same row.', 'Forgetting that skipping is allowed and always taking one student per column.', 'Storing the total in a 32-bit integer in the original limits.'],
    hints: ['What do you need to remember about the sequence so far to know what may come next?', 'If you know the best total ending on each row after column i - 1, what are they after column i?', 'Why might you skip a column even though every height is positive?'],
    interview: 'Start from the recursion with state (column, last row), point out the repeated states, memoise to O(n) states, and then notice each column only needs the previous one, so two variables suffice. The same pattern solves many "no two adjacent of the same kind" selection problems.',
  },
  examples: [
    { name: 'Alternate every column', raw: { h1: '6, 2, 7, 3', h2: '1, 8, 2, 9' }, why: 'Zig-zagging through all four columns (6 + 8 + 7 + 9 = 30) is best.' },
    { name: 'Skip a column to switch rows', raw: { h1: '2, 1, 9', h2: '8, 1, 1' }, why: 'Take 8 from row 2, skip column 1, then 9 from row 1: 17. Skipping is what makes the tall pair possible.' },
    { name: 'One column', raw: { h1: '4', h2: '7' }, why: 'The smallest case: only one student can be picked, so the taller one, 7, wins.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 1, rand() < 0.7 ? 4 : MAX);
    const hi = rand() < 0.5 ? 20 : 1000;
    const row = (): string => Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ');
    return { h1: row(), h2: row() };
  },
});
