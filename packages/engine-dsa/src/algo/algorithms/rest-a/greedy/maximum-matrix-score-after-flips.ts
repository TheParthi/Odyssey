import { bitGrid } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly grid: number[][];
}

const header = solveNote(
  'returns the largest total the rows can reach, read as binary numbers, after flipping any rows and columns',
  'grid',
  'A plain function is enough; the grid is only read, the flips are imagined.',
  'Maximising a weighted sum where each choice is a toggle of a whole row or column.',
);

export const maximumMatrixScoreAfterFlips = problem<In, number>({
  id: 'maximum-matrix-score-after-flips',
  title: 'Maximum Matrix Score After Flips',
  source: restCredit(1234, 'Maximum Matrix Score After Flips', [tufPage('maximum-matrix-score-after-flips', 'Maximum Matrix Score After Flips')]),
  family: 'greedy',
  catalogueIds: ['t1234'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'One row per line, made of 0s and 1s, all rows the same width. 1 to 4 rows, 1 to 5 columns.' }],
  limits: '1–4 rows and 1–5 columns of 0/1 cells. (The original allows up to 20 × 20; a small grid keeps every row flip of the brute force on screen.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', 4, 5);
    if (!g.ok) return g;
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const m = grid.length;
    const n = grid[0]?.length ?? 0;
    let top = 0;
    for (let rows = 0; rows < 2 ** m; rows++) {
      for (let cols = 0; cols < 2 ** n; cols++) {
        let total = 0;
        grid.forEach((row, r) => {
          const text = row.map((x, c) => S(x ^ ((rows >> r) & 1) ^ ((cols >> c) & 1))).join('');
          total += parseInt(text, 2);
        });
        top = Math.max(top, total);
      }
    }
    return top;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const r = typeof v['r'] === 'number' ? v['r'] : -1;
    const c = typeof v['c'] === 'number' ? v['c'] : -1;
    const cells = input.grid.map((row, i) => row.map((x) => S(x ^ ((mask >> i) & 1))));
    const tones = input.grid.map((row, i) => row.map((_, j): 'on' | 'done' | 'plain' => (i === r && j === c ? 'on' : j === c ? 'done' : 'plain')));
    return gridViz(cells, {
      tones,
      rowLabels: input.grid.map((_, i) => ((mask >> i) & 1 ? `row ${S(i)} (flipped)` : `row ${S(i)}`)),
      current: r >= 0 && c >= 0 && r < input.grid.length ? [r, c] : null,
      depsLabel: 'the column being counted',
    });
  },
  brute: {
    name: 'Try every set of row flips',
    idea: 'Try all 2^m choices of which rows to flip. Once rows are fixed, each column is free on its own: flip it if that gives more 1s. Sum each column\'s best count times its place value and keep the best total over all row choices.',
    watch: ['m', 'n', 'mask', 'total', 'c', 'ones', 'r', 'bit', 'top'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let top = 0;
  for (let mask = 0; mask < (1 << m); mask++) {
    let total = 0;
    for (let c = 0; c < n; c++) {
      let ones = 0;
      for (let r = 0; r < m; r++) {
        const bit = grid[r][c] ^ ((mask >> r) & 1);
        ones += bit;
      }
      total += Math.max(ones, m - ones) * (1 << (n - 1 - c));
    }
    if (total > top) {
      top = total;
    }
  }
  return top;
}`,
    notes: [
      header,
      N(2, 'Counts the rows, m.', 'The number of rows decides how many row-flip choices exist.', 'grid.length is the number of row arrays.', 'Reading grid.length everywhere would also work but is noisier.', 'Naming a dimension once before nested loops.'),
      N(3, 'Counts the columns, n.', 'Column c is worth 2^(n - 1 - c) in every row.', 'Every row has the same width, so row 0\'s length is used.', 'Checking every row\'s length is the parser\'s job, already done.', 'Naming a dimension once before nested loops.'),
      N(4, 'Starts the best total at 0.', 'Any real grid scores at least 0, so the first choice replaces it.', 'A plain number that only grows.', 'Starting from the unflipped score would also work but needs its own pass.', 'A running maximum over all choices.'),
      N(5, 'Tries each set of rows to flip, encoded as the bits of mask.', 'Bit r of mask says whether row r is flipped; 2^m masks cover every choice.', 'mask counts from 0 up to 2^m - 1.', 'Recursion over rows would enumerate the same choices.', 'Enumerating all subsets with a bitmask.'),
      N(6, 'Starts this choice\'s total at 0.', 'Each row choice is scored from scratch.', 'A fresh sum for every mask.', 'Reusing the previous total would mix two choices.', 'Scoring one candidate in an exhaustive search.'),
      N(7, 'Takes each column c from left to right.', 'Columns can be flipped independently, so each is decided on its own.', 'c runs over 0 … n - 1.', 'Trying every column-flip subset too would cost 2^n more for nothing.', 'Splitting a choice into independent parts.'),
      N(8, 'Starts the count of 1s in this column at 0.', 'The column\'s best contribution depends only on how many 1s it holds.', 'A counter reset per column.', 'Counting 0s instead works the same way.', 'Counting inside a column scan.'),
      N(9, 'Visits each row r of the column.', 'Every cell of the column must be counted.', 'r runs over 0 … m - 1.', 'A reduce over grid would hide the steps.', 'Scanning a column of a grid.'),
      N(10, 'Reads the cell after this mask\'s row flip.', 'A flipped row shows the opposite bit.', 'XOR with bit r of mask: 1 inverts the cell, 0 leaves it.', 'Building a flipped copy of the grid would cost memory per mask.', 'Applying a toggle on the fly with XOR.'),
      N(11, 'Adds the cell to the column\'s count of 1s.', 'ones ends up as the number of 1s after the row flips.', 'bit is 0 or 1, so adding it counts the 1s.', 'An if (bit === 1) ones++ does the same.', 'Counting set bits by adding them.'),
      N(13, 'Adds the column\'s best value to the total.', 'Flipping the column turns ones into m - ones, so the larger is achievable.', 'Math.max picks the better count; 1 << (n - 1 - c) is the column\'s place value.', 'Actually flipping the column and recounting gives the same number.', 'Taking the better side of an independent toggle.'),
      N(15, 'Checks whether this row choice beats the best total.', 'Only a larger total improves the answer.', 'A plain comparison with top.', 'Math.max on one line does the same.', 'Updating the best of an exhaustive search.'),
      N(16, 'Records the new best total.', 'This row choice scores more than any earlier one.', 'A plain assignment.', 'Storing the mask too would let the flips be reported.', 'Updating a running maximum.'),
      N(19, 'Returns the best total over all row choices.', 'Every row-flip choice has been scored with its best column flips.', 'top holds the maximum.', 'Returning the mask would answer "which flips", not "what score".', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^m · m · n)', space: 'O(1)', reason: 'There are 2^m row choices and each one reads all m · n cells once; only counters are stored.' },
  },
  optimal: {
    name: 'Greedy: leading 1 in every row, then majority per column',
    idea: 'The leftmost column is worth more than all later columns together, so every row should start with 1: that fixes each row\'s flip. Then a cell ends as 1 exactly when it equals its row\'s first cell; each column is flipped if that gives more 1s.',
    watch: ['m', 'n', 'score', 'c', 'ones', 'r', 'best'],
    listing: `function solve({ grid }) {
  const m = grid.length;
  const n = grid[0].length;
  let score = m * (1 << (n - 1));
  for (let c = 1; c < n; c++) {
    let ones = 0;
    for (let r = 0; r < m; r++) {
      if (grid[r][c] === grid[r][0]) {
        ones++;
      }
    }
    const best = Math.max(ones, m - ones);
    score += best * (1 << (n - 1 - c));
  }
  return score;
}`,
    notes: [
      header,
      N(2, 'Counts the rows, m.', 'Every row will contribute a leading 1, and m bounds each column count.', 'grid.length is the number of rows.', 'Reading grid.length in each loop is equivalent but noisier.', 'Naming a dimension once.'),
      N(3, 'Counts the columns, n.', 'Column c is worth 2^(n - 1 - c).', 'Row 0\'s length; all rows share it.', 'The parser already checked equal widths.', 'Naming a dimension once.'),
      N(4, 'Scores the first column: all m rows start with a 1.', 'Its bit is worth more than every later bit combined, so it must be 1 in every row.', 'Each row gives 2^(n - 1), m rows give m times that.', 'Flipping rows explicitly and counting would give the same value.', 'Fixing the most significant choice first in a greedy.'),
      N(5, 'Takes each remaining column c.', 'The other columns are decided independently of one another.', 'c runs from 1 to n - 1.', 'Including column 0 would recount the leading 1s.', 'Deciding independent parts one at a time.'),
      N(6, 'Starts the count of 1s for this column.', 'The column\'s value depends only on how many cells end as 1.', 'A counter reset per column.', 'Counting mismatches instead would also work.', 'Counting inside a column scan.'),
      N(7, 'Visits each row r of the column.', 'Every cell of the column matters.', 'r runs over 0 … m - 1.', 'A filter().length would hide the steps.', 'Scanning a column.'),
      N(8, 'Checks whether this cell equals the row\'s first cell.', 'The row is flipped exactly when its first cell is 0, so a cell ends as 1 when it matches the first cell.', 'Compares grid[r][c] with grid[r][0].', 'Building the flipped grid first would cost an extra pass and memory.', 'Applying a decided toggle implicitly.'),
      N(9, 'Counts one more 1 in this column.', 'This cell will read 1 after the row flip.', 'ones grows by one.', 'ones += 1 is the same.', 'Counting matches in a scan.'),
      N(12, 'Picks the better of keeping or flipping the column.', 'Flipping the column turns ones into m - ones.', 'Math.max of the two counts.', 'An if/else choosing the flip is equivalent.', 'Taking the better side of an independent toggle.'),
      N(13, 'Adds this column\'s contribution to the score.', 'Each 1 in column c is worth 2^(n - 1 - c).', 'best times the column\'s place value.', 'Summing row values at the end would need the flipped grid.', 'Summing a weighted count column by column.'),
      N(15, 'Returns the greatest possible total.', 'Every column has been decided in its best way.', 'score holds the sum of all contributions.', 'Returning the flips would need them recorded.', 'The end of a greedy pass.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(1)', reason: 'Every cell is compared with its row\'s first cell once; only counters are kept.' },
  },
  teaching: {
    statement: 'A grid holds 0s and 1s. In one move you may flip a whole row or a whole column (every 0 becomes 1 and every 1 becomes 0), as often as you like. Each row is then read as a binary number, leftmost cell most significant, and the score is the sum of the rows. Return the highest score you can reach.',
    inputFormat: 'grid: rows of 0s and 1s, one row per line, all the same width.',
    outputFormat: 'One number: the largest possible sum of the rows read in binary.',
    intuition: 'Flipping twice undoes itself, so each row and column is either flipped or not. In binary, a leading 1 outweighs all bits after it, so every row must start with 1. That fixes the rows; each column is then flipped only if it has more 0s than 1s.',
    bruteForce: 'Try all 2^m row-flip choices; for each, choose every column\'s better side and sum. O(2^m · m · n).',
    optimal: 'Make every row start with 1, then for each later column count the cells equal to their row\'s first cell and take the majority. O(m · n) time, O(1) memory.',
    edgeCases: ['A single cell: flip it to 1 if needed, score 1.', 'A single column: every row can be made 1, score m.', 'A grid of all 0s ends as all 1s.', 'A column with exactly half 1s: either side gives the same count.'],
    mistakes: ['Deciding column 0 by majority like the others instead of forcing all 1s.', 'Actually mutating the grid and forgetting to apply the row flip before counting columns.', 'Using the wrong place value: column c is worth 2^(n - 1 - c), not 2^c.'],
    hints: ['Which is bigger in binary: 1000, or 0111?', 'Once each row starts with 1, do two different columns affect each other?'],
    interview: 'Point out that order and repetition of flips do not matter, so each line is just flipped or not. Then argue the leading bit dominates, which fixes every row, and finish with a majority vote per column. Mention the 2^m brute force as the baseline.',
  },
  examples: [
    { name: 'Rows and columns both need flipping', raw: { grid: '0101\n1100\n0010' }, why: 'Two rows start with 0 and must be flipped; later columns then need their own majority decision.' },
    { name: 'Single cell', raw: { grid: '0' }, why: 'The smallest grid: flipping makes it 1.' },
    { name: 'All zeros', raw: { grid: '000\n000' }, why: 'Every row is flipped to all 1s, giving the largest score the width allows.' },
    { name: 'Single column', raw: { grid: '0\n1\n0\n1' }, why: 'With one column every row ends as 1, so the score is the number of rows.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, rand() < 0.6 ? 3 : 4);
    const n = randInt(rand, 1, rand() < 0.6 ? 3 : 5);
    const rows = Array.from({ length: m }, (): string => Array.from({ length: n }, (): string => (rand() < 0.5 ? '0' : '1')).join(''));
    return { grid: rows.join('\n') };
  },
});
