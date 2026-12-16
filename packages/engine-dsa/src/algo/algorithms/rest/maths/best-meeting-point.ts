import type { Parsed, Viz } from '../../../types.js';
import { bitGrid } from '../../../inputs.js';
import { N, S, doocs, err, gridViz, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly grid: number[][];
}

const header = solveNote(
  'returns the smallest total walking distance (moving only along rows and columns) for every friend to reach one meeting cell',
  'grid',
  'A plain function: the grid is read, scored and forgotten; no state outlives the call.',
  'Placing one shared facility (a depot, a meeting room) for people living on a street grid.',
);

const MAX_R = 5;
const MAX_C = 6;

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const cells: string[][] = input.grid.map((row) => row.map((x) => (x === 1 ? 'H' : '·')));
  const tones: Array<Array<'plain' | 'on' | 'done'>> = input.grid.map((row) => row.map((x): 'plain' | 'on' | 'done' => (x === 1 ? 'done' : 'plain')));
  const r = v['r'];
  const c = v['c'];
  const cur = typeof r === 'number' && typeof c === 'number' && r < input.grid.length && c < (input.grid[0]?.length ?? 0) ? ([r, c] as const) : null;
  if (cur !== null) {
    const row = tones[cur[0]];
    if (row !== undefined) row[cur[1]] = 'on';
  }
  const mr = v['midRow'];
  const mc = v['midCol'];
  if (typeof mr === 'number' && typeof mc === 'number') {
    const row = cells[mr];
    if (row !== undefined) row[mc] = row[mc] === 'H' ? 'H*' : '*';
  }
  return gridViz(cells, { tones, current: cur, depsLabel: 'H = a friend\'s home, * = meeting cell' });
}

export const bestMeetingPoint = problem<In, number>({
  id: 'best-meeting-point',
  title: 'Best Meeting Point',
  source: restCredit(308, 'Best Meeting Point', [
    page('TakeUForward practice page: "Best Meeting Point"', 'https://takeuforward.org/practice/dsa/best-meeting-point'),
    doocs(296, 'Best Meeting Point'),
    leetcode('best-meeting-point', 296, 'Best Meeting Point'),
  ]),
  family: 'math',
  catalogueIds: ['t0308'],
  fields: [{ name: 'grid', label: 'Grid', hint: 'Rows of 0s and 1s, one row per line (1 = a friend\'s home). Up to 5 rows and 6 columns, at least two 1s.' }],
  limits: 'Up to 5 rows × 6 columns, cells 0 or 1, at least two friends. (The original allows 200 × 200; a small grid keeps every candidate cell visible.)',
  parse(raw): Parsed<In> {
    const g = bitGrid(raw['grid'], 'grid', MAX_R, MAX_C);
    if (!g.ok) return g;
    const friends = g.input.flat().filter((x) => x === 1).length;
    if (friends < 2) return err('grid', `The grid has ${S(friends)} friend${friends === 1 ? '' : 's'}; it needs at least two 1s.`);
    return { ok: true, input: { grid: g.input } };
  },
  oracle({ grid }) {
    const homes: Array<[number, number]> = [];
    grid.forEach((row, r) => row.forEach((x, c) => { if (x === 1) homes.push([r, c]); }));
    let low = Number.MAX_SAFE_INTEGER;
    grid.forEach((row, r) => row.forEach((_, c) => { low = Math.min(low, homes.reduce((s, [a, b]) => s + Math.abs(a - r) + Math.abs(b - c), 0)); }));
    return low;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Score every cell',
    idea: 'Collect the friends\' homes, then try every cell of the grid as the meeting point: add up each friend\'s row distance plus column distance and keep the smallest total. A cell grid of R × C and F friends costs R·C·F additions.',
    watch: ['r', 'c', 'homes', 'total', 'best'],
    listing: `function solve({ grid }) {
  const homes = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === 1) {
        homes.push([r, c]);
      }
    }
  }
  let best = -1;
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      let total = 0;
      for (const [hr, hc] of homes) {
        total += Math.abs(hr - r) + Math.abs(hc - c);
      }
      if (best === -1 || total < best) {
        best = total;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of home positions.', 'Each candidate cell is scored against every home, so the homes are gathered once.', 'Each entry will be a [row, column] pair.', 'Rescanning the grid for each candidate would give the same homes more slowly.', 'Turning a grid into a list of points.'),
      N(3, 'Walks down the rows looking for homes.', 'A home can sit in any row.', 'r runs from 0 to the last row.', 'Nothing smarter is possible: every cell must be read once.', 'The outer loop of a full grid scan.'),
      N(4, 'Walks across the columns of row r.', 'A home can sit in any column.', 'c runs from 0 to the last column; every row has the same width.', 'grid[r].length is the same number here.', 'The inner loop of a full grid scan.'),
      N(5, 'Checks whether this cell is a home.', 'Only 1-cells are friends who must walk.', 'Compares the cell with 1.', 'Treating any non-zero as a home would be the same for 0/1 data.', 'Filtering cells during a scan.'),
      N(6, 'Records the home\'s row and column.', 'The distance sums need both coordinates.', 'Pushes a two-element array onto homes.', 'Two parallel arrays of rows and columns would also work.', 'Saving the positions found by a scan.'),
      N(10, 'Starts best at -1, meaning "no cell scored yet".', 'Every real total is 0 or more, so -1 cannot be confused with one.', 'The first scored cell always replaces it.', 'Infinity also works but does not print as plain data.', 'A running minimum with a sentinel.'),
      N(11, 'Picks the candidate meeting row r.', 'Any row of the grid may hold the best meeting cell.', 'r runs over every row again.', 'Restricting to rows that hold homes is safe but harder to explain.', 'Exhaustive search over candidates.'),
      N(12, 'Picks the candidate meeting column c.', 'Together with r this names one candidate cell.', 'c runs over every column.', 'The same restriction to home columns would apply here.', 'Exhaustive search over candidates.'),
      N(13, 'Resets the walking total for this cell.', 'Each candidate cell gets its own sum.', 'Declared inside the loop, so it starts at 0 every time.', 'Keeping one total and resetting by hand is easy to forget.', 'Per-candidate accumulators.'),
      N(14, 'Takes the next friend\'s home, (hr, hc).', 'Every friend walks to the candidate cell.', 'Destructures each [row, column] pair from homes.', 'An index loop over homes reads the same pairs.', 'Summing a cost over all points.'),
      N(15, 'Adds this friend\'s walk: row gap plus column gap.', 'Moving only along rows and columns, the shortest walk is |hr - r| + |hc - c|.', 'Math.abs turns each gap into a non-negative step count.', 'A straight-line (Euclidean) distance would answer a different question.', 'Manhattan distance on a grid.'),
      N(17, 'Checks whether this cell beats the best so far.', 'Only a smaller total improves the answer; the first cell always counts.', 'best === -1 catches the first cell before the comparison.', 'Math.min with a large start value does the same.', 'Keeping a running minimum.'),
      N(18, 'Records this total as the new best.', 'It is the smallest total seen so far.', 'A plain assignment over the old best.', 'Storing r and c too would also report where to meet.', 'Updating a running minimum.'),
      N(22, 'Returns the smallest total over all cells.', 'Every cell has been scored, so best is the answer.', 'At least two homes exist, so best was set.', 'Returning the cell itself is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(R·C·F)', space: 'O(F)', reason: 'Each of the R·C cells adds up F friend distances; the F home positions are stored.' },
  },
  better: {
    name: 'Rows and columns separately',
    idea: 'A walk along rows and columns splits into an up-down part and a left-right part that do not affect each other. So pick the best meeting row by trying every row against the friends\' rows, then the best meeting column the same way, and add the two minimums. That is R·F + C·F work instead of R·C·F.',
    watch: ['r', 'c', 'rows', 'cols', 'cost', 'bestRow', 'bestCol'],
    listing: `function solve({ grid }) {
  const rows = [];
  const cols = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === 1) {
        rows.push(r);
        cols.push(c);
      }
    }
  }
  let bestRow = -1;
  for (let r = 0; r < grid.length; r++) {
    let cost = 0;
    for (const x of rows) {
      cost += Math.abs(x - r);
    }
    if (bestRow === -1 || cost < bestRow) {
      bestRow = cost;
    }
  }
  let bestCol = -1;
  for (let c = 0; c < grid[0].length; c++) {
    let cost = 0;
    for (const y of cols) {
      cost += Math.abs(y - c);
    }
    if (bestCol === -1 || cost < bestCol) {
      bestCol = cost;
    }
  }
  return bestRow + bestCol;
}`,
    notes: [
      header,
      N(2, 'Starts the list of the friends\' row numbers.', 'The up-down part of every walk depends only on rows.', 'One entry per friend, in scan order.', 'Keeping [row, column] pairs would mix the two parts back together.', 'Splitting points into per-axis coordinate lists.'),
      N(3, 'Starts the list of the friends\' column numbers.', 'The left-right part of every walk depends only on columns.', 'One entry per friend, in scan order.', 'A second grid scan could fill it later instead.', 'Splitting points into per-axis coordinate lists.'),
      N(4, 'Walks down the rows looking for homes.', 'A home can sit in any row.', 'r runs from 0 to the last row.', 'Every cell must be read once whatever the method.', 'The outer loop of a full grid scan.'),
      N(5, 'Walks across the columns of row r.', 'A home can sit in any column.', 'c runs from 0 to the last column.', 'grid[r].length is the same number here.', 'The inner loop of a full grid scan.'),
      N(6, 'Checks whether this cell is a home.', 'Only 1-cells are friends who must walk.', 'Compares the cell with 1.', 'Any non-zero test is the same for 0/1 data.', 'Filtering cells during a scan.'),
      N(7, 'Records the home\'s row.', 'Needed for the up-down distances.', 'Pushes r onto rows.', 'Counting homes per row would also work.', 'Collecting one coordinate per point.'),
      N(8, 'Records the home\'s column.', 'Needed for the left-right distances.', 'Pushes c onto cols.', 'Counting homes per column would also work.', 'Collecting one coordinate per point.'),
      N(12, 'Starts bestRow at -1, meaning "no row scored yet".', 'Every real cost is 0 or more.', 'The first row always replaces it.', 'Infinity works too but is not plain data.', 'A running minimum with a sentinel.'),
      N(13, 'Tries row r as the meeting row.', 'The best meeting row is one of the grid\'s rows.', 'r runs over every row.', 'Trying only rows that hold homes is also enough.', 'Searching one axis on its own.'),
      N(14, 'Resets the up-down cost for this row.', 'Each candidate row gets its own sum.', 'Declared inside the loop, so it starts at 0.', 'A shared variable reset by hand is easy to forget.', 'Per-candidate accumulators.'),
      N(15, 'Takes the next friend\'s row, x.', 'Every friend walks up or down to row r.', 'Iterates over rows.', 'An index loop reads the same values.', 'Summing a cost over all points.'),
      N(16, 'Adds this friend\'s up-down steps.', 'Reaching row r from row x takes |x - r| steps whatever the columns are.', 'Math.abs gives the gap as a step count.', 'Squaring the gap would score a different distance.', 'One-dimensional distance.'),
      N(18, 'Checks whether this row beats the best so far.', 'Only a smaller cost improves the answer.', 'The -1 test lets the first row in.', 'Math.min does the same in one line.', 'Keeping a running minimum.'),
      N(19, 'Records this row\'s cost as the best.', 'It is the smallest up-down total so far.', 'A plain assignment.', 'Storing r too would name the meeting row.', 'Updating a running minimum.'),
      N(22, 'Starts bestCol at -1, meaning "no column scored yet".', 'Every real cost is 0 or more.', 'The first column always replaces it.', 'Infinity works too but is not plain data.', 'A running minimum with a sentinel.'),
      N(23, 'Tries column c as the meeting column.', 'The best meeting column is one of the grid\'s columns.', 'c runs over every column.', 'Trying only columns that hold homes is also enough.', 'Searching the second axis on its own.'),
      N(24, 'Resets the left-right cost for this column.', 'Each candidate column gets its own sum.', 'A new cost variable inside this loop.', 'Reusing the row loop\'s variable would mix the two sums.', 'Per-candidate accumulators.'),
      N(25, 'Takes the next friend\'s column, y.', 'Every friend walks left or right to column c.', 'Iterates over cols.', 'An index loop reads the same values.', 'Summing a cost over all points.'),
      N(26, 'Adds this friend\'s left-right steps.', 'Reaching column c from column y takes |y - c| steps.', 'Math.abs gives the gap as a step count.', 'Squaring the gap would score a different distance.', 'One-dimensional distance.'),
      N(28, 'Checks whether this column beats the best so far.', 'Only a smaller cost improves the answer.', 'The -1 test lets the first column in.', 'Math.min does the same in one line.', 'Keeping a running minimum.'),
      N(29, 'Records this column\'s cost as the best.', 'It is the smallest left-right total so far.', 'A plain assignment.', 'Storing c too would name the meeting column.', 'Updating a running minimum.'),
      N(32, 'Returns the best row cost plus the best column cost.', 'The two parts are independent, so their minimums can be chosen separately and added.', 'One addition of the two minimum costs.', 'Searching row and column together is the brute force.', 'Combining independent one-dimensional answers.'),
    ],
    complexity: { time: 'O(R·C + (R + C)·F)', space: 'O(F)', reason: 'One scan of the R·C grid, then each of the R rows and C columns adds F distances; two lists of F coordinates are kept.' },
  },
  optimal: {
    name: 'Meet at the medians',
    idea: 'On one line, the point with the smallest total distance to a set of points is their median: moving away from it puts more points behind you than in front. Reading the grid row by row lists the friends\' rows already sorted; reading it column by column lists their columns sorted. Take the middle of each list and add up the distances to it.',
    watch: ['r', 'c', 'rows', 'cols', 'midRow', 'midCol', 'k', 'total'],
    listing: `function solve({ grid }) {
  const rows = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[0].length; c++) {
      if (grid[r][c] === 1) {
        rows.push(r);
      }
    }
  }
  const cols = [];
  for (let c = 0; c < grid[0].length; c++) {
    for (let r = 0; r < grid.length; r++) {
      if (grid[r][c] === 1) {
        cols.push(c);
      }
    }
  }
  const midRow = rows[rows.length >> 1];
  const midCol = cols[cols.length >> 1];
  let total = 0;
  for (let k = 0; k < rows.length; k++) {
    total += Math.abs(rows[k] - midRow) + Math.abs(cols[k] - midCol);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts the list of the friends\' row numbers.', 'The median row needs the rows in sorted order.', 'Filled by a row-by-row scan, so it comes out sorted.', 'Collecting in any order and sorting costs O(F log F) more.', 'Getting sorted data for free from the scan order.'),
      N(3, 'Walks down the rows, top to bottom.', 'Visiting rows in increasing order is what keeps the list sorted.', 'r runs from 0 to the last row.', 'Scanning columns first would scramble the row order.', 'A row-major grid scan.'),
      N(4, 'Walks across the columns of row r.', 'Every cell of the row must be checked for a home.', 'c runs from 0 to the last column.', 'grid[r].length is the same number here.', 'The inner loop of a row-major scan.'),
      N(5, 'Checks whether this cell is a home.', 'Only friends contribute a row number.', 'Compares the cell with 1.', 'Any non-zero test is the same for 0/1 data.', 'Filtering cells during a scan.'),
      N(6, 'Adds this home\'s row to the list.', 'Rows arrive in non-decreasing order, so the list stays sorted.', 'Pushes r onto rows.', 'Pushing the pair [r, c] would need a sort by column later.', 'Building a sorted list by scan order.'),
      N(10, 'Starts the list of the friends\' column numbers.', 'The median column needs the columns in sorted order too.', 'Filled by a column-by-column scan, so it comes out sorted.', 'Sorting the columns from the first scan costs O(F log F).', 'Getting sorted data for free from the scan order.'),
      N(11, 'Walks across the columns, left to right.', 'Visiting columns in increasing order keeps this list sorted.', 'c is now the outer loop.', 'Keeping rows outer would give columns out of order.', 'A column-major grid scan.'),
      N(12, 'Walks down the rows of column c.', 'Every cell of the column must be checked for a home.', 'r runs from 0 to the last row.', 'The two loops are swapped compared with the first scan on purpose.', 'The inner loop of a column-major scan.'),
      N(13, 'Checks whether this cell is a home.', 'Only friends contribute a column number.', 'Compares the cell with 1.', 'Any non-zero test is the same for 0/1 data.', 'Filtering cells during a scan.'),
      N(14, 'Adds this home\'s column to the list.', 'Columns arrive in non-decreasing order, so the list stays sorted.', 'Pushes c onto cols.', 'Counting homes per column and walking the counts also finds the median.', 'Building a sorted list by scan order.'),
      N(18, 'Picks the median row.', 'Half the friends are at or above it and half at or below, so no row has a smaller up-down total.', 'rows.length >> 1 is the middle index (floor of length / 2).', 'With an even count any row between the two middle ones is equally good.', 'Median minimises a sum of absolute differences.'),
      N(19, 'Picks the median column.', 'The same argument works for the left-right part on its own.', 'cols.length >> 1 is the middle index.', 'Averaging the columns (the mean) would minimise squared distances, not these.', 'Median minimises a sum of absolute differences.'),
      N(20, 'Starts the total walking distance at 0.', 'Each friend\'s walk will be added to it.', 'A plain counter.', 'Two separate totals for rows and columns would add up to the same.', 'Accumulating a sum.'),
      N(21, 'Visits friend number k in each sorted list.', 'Every friend walks to the median cell; the k-th row and k-th column need not belong to the same friend, but the sums are the same.', 'k runs over all F positions.', 'Pairing rows and columns by friend would need the original pairs kept.', 'Summing two independent lists in one loop.'),
      N(22, 'Adds the row gap and column gap for position k.', 'The total is the sum of all up-down gaps plus all left-right gaps.', 'Math.abs gives each gap as a step count.', 'A two-pointer sum (last minus first, moving inward) avoids Math.abs.', 'Manhattan distance, split by axis.'),
      N(24, 'Returns the total walking distance to the median cell.', 'The median row and column are each optimal, so this total is the smallest.', 'total holds the full sum.', 'Returning the cell would answer "where", not "how far".', 'The end of a median-based placement.'),
    ],
    complexity: { time: 'O(R·C)', space: 'O(F)', reason: 'Two scans of the R·C grid fill the sorted lists and one pass over the F friends adds the distances; no sorting is needed. F ≤ R·C row and column numbers are stored.' },
  },
  teaching: {
    statement: 'A town is laid out as a grid of blocks. Some blocks hold a friend\'s home (marked 1), the rest are empty (0). The friends want to meet at one block, walking only along rows and columns, and want the sum of all their walking distances to be as small as possible. Return that smallest sum.',
    inputFormat: 'grid: rows of 0s and 1s, all the same width; 1 marks a home. At least two homes.',
    outputFormat: 'One whole number: the least possible total number of steps walked by all friends together.',
    intuition: 'A grid walk is an up-down walk plus a left-right walk, and the two never interact. On a single line, the best meeting spot is the median of the positions: step off it in either direction and more people walk further than walk less.',
    bruteForce: 'Score every cell by summing all friends\' grid distances to it and keep the minimum: O(R·C·F).',
    optimal: 'Collect the rows (row-major scan) and columns (column-major scan) already sorted, take their medians and sum the gaps: O(R·C) time, O(F) memory.',
    edgeCases: ['Two friends only: any cell on a shortest path between them is a best meeting point, and the answer is their distance.', 'All friends in one row: only left-right walking is needed; the row part is 0.', 'The best meeting cell may be empty or may be someone\'s home; both are allowed.', 'An even number of friends: the median can be either middle value and the total is the same.'],
    mistakes: ['Using the average (mean) position, which minimises squared distances, not walking distance.', 'Sorting the columns with the default sort, which compares numbers as text.', 'Assuming the meeting point must be one of the homes.'],
    hints: ['Can the row part and the column part of a walk be chosen independently?', 'On a number line, where would you stand to be closest in total to a group of points?'],
    interview: 'Point out that Manhattan distance splits by axis, then argue the median is optimal for a sum of absolute values. Mention that scanning row-major and column-major gives sorted lists without a sort.',
  },
  examples: [
    { name: 'Five friends spread out', raw: { grid: '1 0 0 0 1\n0 0 0 0 0\n0 0 1 0 0\n0 0 0 0 0\n1 0 0 1 0' }, why: 'Medians are row 2 and column 2, the middle home; total 4 + 4 + 0 + 4 + 3 = 15.' },
    { name: 'Two friends in one row', raw: { grid: '1 0 0 0 0 1' }, why: 'One row only: the answer is just the gap between them, 5.' },
    { name: 'Even count, empty meeting cell', raw: { grid: '0 1 0\n0 0 0\n1 0 1\n0 1 0' }, why: 'Four friends; the best cell (2, 1) is empty and the total is 5.' },
    { name: 'Friends stacked in one column', raw: { grid: '1 0\n1 0\n0 0\n1 0' }, why: 'Only up-down walking matters; the median row 1 gives 1 + 0 + 2 = 3.' },
    { name: 'Full 5 × 6 grid', raw: { grid: '111111\n111111\n111111\n111111\n111111' }, why: 'The largest allowed input: every cell is a home, the brute force does its most work.' },
  ],
  generate(rand) {
    const big = rand() < 0.2;
    const rows = randInt(rand, big ? 3 : 1, big ? MAX_R : 3);
    let cols = randInt(rand, big ? 4 : 1, big ? MAX_C : 4);
    if (rows * cols < 2) cols = 2;
    const p = rand() < 0.3 ? 0.7 : 0.25;
    const g = Array.from({ length: rows }, () => Array.from({ length: cols }, () => (rand() < p ? 1 : 0)));
    const a = randInt(rand, 0, rows * cols - 1);
    let b = randInt(rand, 0, rows * cols - 2);
    if (b >= a) b++;
    for (const x of [a, b]) {
      const row = g[Math.floor(x / cols)];
      if (row !== undefined) row[x % cols] = 1;
    }
    return { grid: g.map((r) => r.join('')).join('\n') };
  },
});
