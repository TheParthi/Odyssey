import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, gridViz, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly m: number;
}

const MAX_N = 3;
const MAX_M = 5;
const MOD = 1_000_000_007;

const header = solveNote(
  'returns how many ways an n × m board can be covered completely by 1 × 2 and 2 × 1 dominoes, modulo 1000000007',
  'n (rows) and m (columns)',
  'A plain function; the board is only described by its two sizes.',
  'Counting layouts of paving stones or circuit-board tiles that fill a rectangle exactly.',
);

function picture(v: Vars, input: In): Viz {
  if (Array.isArray(v['filled'])) {
    const f = v['filled'] as unknown[];
    const pos = typeof v['pos'] === 'number' ? v['pos'] : -1;
    const cells = Array.from({ length: input.n }, (_, r) => Array.from({ length: input.m }, (_, c) => (f[r * input.m + c] === true ? '■' : '')));
    const tones = Array.from({ length: input.n }, (_, r) => Array.from({ length: input.m }, (_, c) => (f[r * input.m + c] === true ? ('done' as const) : ('plain' as const))));
    const cur: readonly [number, number] | null = pos >= 0 && pos < input.n * input.m ? [Math.floor(pos / input.m), pos % input.m] : null;
    return gridViz(cells, { tones, current: cur, depsLabel: 'covered cells (■); the highlighted cell is the next to cover' });
  }
  const dp = Array.isArray(v['dp']) ? (v['dp'] as unknown[]).map((x) => (typeof x === 'number' ? x : 0)) : [];
  const mask = typeof v['mask'] === 'number' ? v['mask'] : null;
  const marks: Record<string, number> = {};
  if (mask !== null && mask < dp.length) marks['mask'] = mask;
  return arrayViz(dp, { marks, highlight: mask === null ? [] : [mask] });
}

export const countingTilings = problem<In, number>({
  id: 'counting-tilings',
  title: 'Counting Tilings',
  source: restCredit(1151, 'Counting Tilings', [
    tufPage('counting-tilings', 'Counting Tilings'),
    page('CSES Problem Set 2181 (a similar task)', 'https://cses.fi/problemset/task/2181', 'related'),
  ]),
  family: 'dp',
  catalogueIds: ['t1151'],
  fields: [
    { name: 'n', label: 'Rows n', hint: `A whole number from 1 to ${S(MAX_N)}.` },
    { name: 'm', label: 'Columns m', hint: `A whole number from 1 to ${S(MAX_M)}.` },
  ],
  limits: `1–${S(MAX_N)} rows and 1–${S(MAX_M)} columns. (The original allows up to 10 rows and 1000 columns; a small board keeps the brute-force search short.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 1, MAX_M);
    if (!m.ok) return m;
    return { ok: true, input: { n: n.input, m: m.input } };
  },
  oracle({ n, m }) {
    const full = 1 << n;
    const fills = (from: number): number[] => {
      const out: number[] = [];
      const go = (row: number, next: number): void => {
        if (row >= n) {
          out.push(next);
          return;
        }
        if ((from >> row) & 1) {
          go(row + 1, next);
          return;
        }
        go(row + 1, next | (1 << row));
        if (row + 1 < n && !((from >> (row + 1)) & 1)) go(row + 2, next);
      };
      go(0, 0);
      return out;
    };
    let ways = Array.from({ length: full }, (_, k): number => (k === 0 ? 1 : 0));
    for (let col = 0; col < m; col++) {
      const nxt = Array.from({ length: full }, () => 0);
      for (let s = 0; s < full; s++) {
        if (ways[s] === 0) continue;
        for (const t of fills(s)) nxt[t] = ((nxt[t] ?? 0) + (ways[s] ?? 0)) % MOD;
      }
      ways = nxt;
    }
    return ways[0] ?? 0;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Backtracking: cover the first empty cell every possible way',
    idea: 'Scan the board in reading order. The first empty cell must be the left end of a horizontal domino or the top end of a vertical one, since everything before it is covered. Try both, recurse, undo. Each complete cover adds one. The number of covers grows exponentially with the board.',
    watch: ['filled', 'count', 'pos', 'r', 'c'],
    listing: `function solve({ n, m }) {
  const filled = new Array(n * m).fill(false);
  let count = 0;
  function place(pos) {
    if (pos === n * m) {
      count++;
      return;
    }
    if (filled[pos]) {
      place(pos + 1);
      return;
    }
    const r = Math.floor(pos / m);
    const c = pos % m;
    if (c + 1 < m && !filled[pos + 1]) {
      filled[pos] = true;
      filled[pos + 1] = true;
      place(pos + 2);
      filled[pos] = false;
      filled[pos + 1] = false;
    }
    if (r + 1 < n) {
      filled[pos] = true;
      filled[pos + m] = true;
      place(pos + 1);
      filled[pos] = false;
      filled[pos + m] = false;
    }
  }
  place(0);
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates filled, one flag per cell, all false.', 'The search must know which cells are already covered.', 'Cells are numbered row by row: cell (r, c) is r · m + c.', 'A 2-D array works too; one flat array makes "next cell" a + 1.', 'Board state for a backtracking search.'),
      N(3, 'Starts count, the number of complete covers, at 0.', 'Each finished cover adds one.', 'A plain counter shared by every call.', 'Returning counts from each call and adding them works the same.', 'Counting leaves of a search tree.'),
      N(4, 'Defines place(pos): cover the board from cell pos onward.', 'All cells before pos are already covered.', 'pos is a cell number in reading order.', 'Searching for the first empty cell every call is slower.', 'Backtracking over a board in a fixed order.'),
      N(5, 'Checks whether pos has run past the last cell.', 'Then every cell is covered: one complete tiling.', 'n · m is one past the last cell number.', 'Counting covered cells would say the same, more slowly.', 'The base case of a board search.'),
      N(6, 'Counts one more complete tiling.', 'Every way the search finishes is a different tiling.', 'count++ increments the shared counter.', 'count += 1 is the same.', 'Counting leaves of a search tree.'),
      N(7, 'Ends this branch after counting it.', 'Nothing is left to place on this board.', 'A bare return goes back to the caller.', 'Falling through would read past the board.', 'Leaving a base case.'),
      N(9, 'Checks whether cell pos is already covered.', 'A vertical domino from the row above may already cover it.', 'filled[pos] is true for covered cells.', 'Skipping covered cells in a loop does the same.', 'Skipping cells that need no choice.'),
      N(10, 'Moves on to the next cell.', 'A covered cell needs no domino of its own.', 'Recurses with pos + 1.', 'A while loop over covered cells avoids the extra call.', 'Skipping cells that need no choice.'),
      N(11, 'Ends this call once the rest is handled.', 'The covered cell has no other options.', 'A bare return after the recursive call.', 'Falling through would try to cover an already covered cell.', 'Leaving after a forced move.'),
      N(13, 'Works out the row r of cell pos.', 'A vertical domino needs a row below.', 'Integer division by the number of columns.', 'Passing r and c as arguments avoids the arithmetic.', 'Turning a flat index into a row.'),
      N(14, 'Works out the column c of cell pos.', 'A horizontal domino needs a column to the right.', 'The remainder after dividing by m.', 'Passing c as an argument avoids the arithmetic.', 'Turning a flat index into a column.'),
      N(15, 'Checks whether a horizontal domino fits at (r, c) and (r, c + 1).', 'It needs a column to the right, and that cell must still be empty.', 'c + 1 < m keeps it on the board; filled[pos + 1] may be set by a vertical from above.', 'Leaving out the filled check would place overlapping dominoes.', 'Trying one placement in a search.'),
      N(16, 'Covers cell pos with the left half.', 'The domino is being placed.', 'filled[pos] becomes true.', 'Marking with a tile number instead would let the tiling be drawn.', 'Making a choice before recursing.'),
      N(17, 'Covers the cell to its right with the other half.', 'A horizontal domino takes two cells in a row.', 'filled[pos + 1] becomes true.', 'Marking only one cell would let another domino overlap.', 'Making a choice before recursing.'),
      N(18, 'Continues two cells further on.', 'Both cells just covered need nothing more.', 'Recurses with pos + 2.', 'pos + 1 also works; the next call would just skip the covered cell.', 'Recursing after a choice.'),
      N(19, 'Uncovers cell pos again.', 'The vertical option below must see the board as it was.', 'filled[pos] goes back to false.', 'Copying the board per call avoids undoing but costs O(n · m).', 'Undoing a choice when backtracking.'),
      N(20, 'Uncovers the cell to its right again.', 'Other branches must see it empty.', 'filled[pos + 1] goes back to false.', 'Forgetting this undo silently loses tilings.', 'Undoing a choice when backtracking.'),
      N(22, 'Checks whether a vertical domino fits at (r, c) and (r + 1, c).', 'It needs a row below; that cell is always empty because the search has not reached it yet.', 'r + 1 < n keeps it on the board.', 'Checking filled[pos + m] as well is harmless but never needed.', 'Trying the other placement.'),
      N(23, 'Covers cell pos with the top half.', 'The domino is being placed.', 'filled[pos] becomes true.', 'Marking with a tile number would let the tiling be drawn.', 'Making a choice before recursing.'),
      N(24, 'Covers the cell below with the bottom half.', 'A vertical domino takes two cells in a column.', 'Cell pos + m is directly below pos.', 'Marking only one cell would let another domino overlap.', 'Making a choice before recursing.'),
      N(25, 'Continues with the next cell.', 'Cell pos is done; the one below is handled when reached.', 'Recurses with pos + 1.', 'Jumping further would skip uncovered cells.', 'Recursing after a choice.'),
      N(26, 'Uncovers cell pos again.', 'The board must be restored for the caller.', 'filled[pos] goes back to false.', 'Copying the board per call avoids undoing but costs more.', 'Undoing a choice when backtracking.'),
      N(27, 'Uncovers the cell below again.', 'Later branches must see it empty.', 'filled[pos + m] goes back to false.', 'Forgetting this undo blocks later placements.', 'Undoing a choice when backtracking.'),
      N(30, 'Starts the search at cell 0 with an empty board.', 'Every tiling is reached from here.', 'Calls place(0), the first cell in reading order.', 'An explicit stack of choices works without recursion.', 'Kicking off a backtracking search.'),
      N(31, 'Returns the number of tilings found.', 'Every placement has been explored.', 'count is small here, so no modulo is needed in this version.', 'For big boards the count must be taken modulo 1000000007.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(2^(n·m))', space: 'O(n · m)', reason: 'Each cell can branch two ways, so the search tree can grow exponentially in the number of cells; the board and the recursion depth are n · m.' },
  },
  optimal: {
    name: 'Broken-profile DP, one cell at a time',
    idea: 'Walk the cells column by column, top to bottom. A mask of n bits says, for each row, whether the cell on the boundary between done and not-done is already covered by a domino sticking out to the right. At each cell: if it is already covered, clear its bit; otherwise either start a horizontal domino (set its bit for the next column) or, if the cell below is free, a vertical one (set the bit below). dp[mask] counts the ways; the answer is dp[0] at the end.',
    watch: ['full', 'dp', 'j', 'i', 'next', 'mask', 'bit'],
    listing: `function solve({ n, m }) {
  const MOD = 1000000007;
  const full = 1 << n;
  let dp = new Array(full).fill(0);
  dp[0] = 1;
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const next = new Array(full).fill(0);
      for (let mask = 0; mask < full; mask++) {
        if (dp[mask] === 0) {
          continue;
        }
        const bit = 1 << i;
        if ((mask & bit) !== 0) {
          next[mask ^ bit] = (next[mask ^ bit] + dp[mask]) % MOD;
        } else {
          next[mask | bit] = (next[mask | bit] + dp[mask]) % MOD;
          if (i + 1 < n && (mask & (bit << 1)) === 0) {
            next[mask | (bit << 1)] = (next[mask | (bit << 1)] + dp[mask]) % MOD;
          }
        }
      }
      dp = next;
    }
  }
  return dp[0];
}`,
    notes: [
      header,
      N(2, 'Sets MOD, the number counts are reduced by.', 'The real counts are astronomically large for 10 × 1000 boards.', '1000000007 is a large prime that fits sums in safe integers.', 'BigInt would avoid the modulo but is far slower.', 'Counting problems with huge answers.'),
      N(3, 'Sets full, the number of possible masks.', 'Each of the n rows has one bit, so there are 2ⁿ profiles.', '1 << n is 2 to the power n.', 'Math.pow(2, n) gives the same number.', 'Sizing a bitmask DP table.'),
      N(4, 'Creates dp, one count per mask, all 0.', 'dp[mask] is the number of ways to reach this boundary shape.', 'An array indexed by the mask.', 'A Map keyed by mask saves space only when few masks occur.', 'The table of a profile DP.'),
      N(5, 'Sets dp[0] to 1: nothing sticks out before the first column.', 'The empty board has exactly one way to start.', 'Mask 0 means no cell of column 0 is pre-covered.', 'Starting from any other mask would count shapes that leak off the board.', 'The base case of a profile DP.'),
      N(6, 'Visits column j.', 'Cells are processed column by column.', 'j runs from 0 to m - 1.', 'Swapping rows and columns works too; the short side should be the mask.', 'The outer loop of a broken-profile DP.'),
      N(7, 'Visits row i of column j.', 'One cell is decided per step, top to bottom.', 'i runs from 0 to n - 1.', 'Handling a whole column at once needs a nested search per mask.', 'The inner loop of a broken-profile DP.'),
      N(8, 'Creates next, the counts after this cell, all 0.', 'Every mask moves to new masks; the old table must stay unchanged meanwhile.', 'A fresh array of the same size.', 'Two arrays swapped back and forth avoid reallocating.', 'Rolling DP tables.'),
      N(9, 'Takes each boundary shape mask.', 'Every shape reached so far can continue.', 'mask runs over 0 to 2ⁿ - 1.', 'Iterating only over non-zero entries needs a list of them.', 'Transitions of a bitmask DP.'),
      N(10, 'Checks whether this shape cannot occur.', 'A zero count adds nothing to any next shape.', 'dp[mask] === 0 means no tiling reaches it.', 'Leaving out this check gives the same answer with more work.', 'Skipping unreachable states.'),
      N(11, 'Skips to the next mask.', 'There is nothing to pass on.', 'continue jumps to the next pass of the mask loop.', 'Wrapping the rest in an if says the same.', 'Skipping unreachable states.'),
      N(13, 'Picks the bit for row i.', 'It says whether cell (i, j) is already covered from the left.', '1 << i has only bit i set.', 'Writing 1 << i every time reads worse.', 'Bit manipulation in a profile DP.'),
      N(14, 'Checks whether cell (i, j) is already covered.', 'A horizontal domino from column j - 1 may stick into it.', 'mask & bit is non-zero when bit i is set.', '(mask >> i) & 1 tests the same bit.', 'Reading one bit of a mask.'),
      N(15, 'Passes the count on with bit i cleared.', 'The covered cell needs nothing; nothing sticks out of it into column j + 1.', 'mask ^ bit clears the set bit; the sum is reduced modulo MOD.', 'mask & ~bit clears it as well.', 'The forced transition of a profile DP.'),
      N(17, 'Places a horizontal domino starting at (i, j).', 'It covers (i, j) and sticks into (i, j + 1), so bit i is set.', 'mask | bit sets the bit; the count is added modulo MOD.', 'In the last column this shape can never return to 0, so it simply dies out.', 'A placement transition in a profile DP.'),
      N(18, 'Checks whether a vertical domino fits at (i, j) and (i + 1, j).', 'It needs a row below whose cell is not already covered from the left.', 'i + 1 < n keeps it on the board; bit i + 1 must be clear.', 'Leaving out the bit check would overlap two dominoes.', 'Checking a placement against the profile.'),
      N(19, 'Places a vertical domino at (i, j) and (i + 1, j).', 'The cell below is now covered, which the mask records in bit i + 1.', 'mask | (bit << 1) sets bit i + 1; the count is added modulo MOD.', 'Skipping row i + 1 explicitly would need a jump in the loop.', 'A placement transition in a profile DP.'),
      N(23, 'Makes next the current table.', 'The cell is decided; the following cell starts from these counts.', 'dp now refers to the new array.', 'Copying values into dp would cost an extra pass.', 'Rolling DP tables.'),
      N(26, 'Returns the count for mask 0.', 'After the last cell, nothing may stick out past the board.', 'dp[0] counts the complete tilings, modulo MOD.', 'Any other mask would mean a domino hanging off the right edge.', 'Reading the answer of a profile DP.'),
    ],
    complexity: { time: 'O(n · m · 2ⁿ)', space: 'O(2ⁿ)', reason: 'Each of the n · m cells updates every one of the 2ⁿ masks with at most two transitions; only two tables of 2ⁿ counts are alive at a time.' },
  },
  teaching: {
    statement: 'A board has n rows and m columns. Count the ways to cover every cell exactly once with dominoes, each covering two neighbouring cells either side by side (1 × 2) or one above the other (2 × 1). Report the count modulo 1000000007.',
    inputFormat: 'n: the number of rows. m: the number of columns.',
    outputFormat: 'One number: the number of tilings modulo 1000000007.',
    intuition: 'Fill the board in a fixed order. At any moment, everything already processed is covered, and the only thing that matters for the rest is which cells on the boundary are already covered by dominoes sticking out. With at most 10 rows, that boundary fits in a 10-bit mask.',
    bruteForce: 'Backtracking: cover the first empty cell horizontally or vertically, recurse, undo, count complete covers. Exponential in the board size.',
    optimal: 'Broken-profile DP over cells with an n-bit mask: O(n · m · 2ⁿ), about 10 million steps for 10 × 1000. A column-at-a-time DP that precomputes which masks can follow which is the other common form.',
    edgeCases: ['n · m odd → no tiling at all, answer 0.', 'n = 1 → one way if m is even, otherwise 0.', 'm = 1 → one way if n is even, otherwise 0.', 'A 2 × m board → Fibonacci numbers (1, 2, 3, 5, …).'],
    mistakes: ['Putting the larger side in the mask: 2^1000 masks are impossible; the mask must cover the short side.', 'Forgetting the modulo inside the transitions, so the counts overflow.', 'Allowing a vertical domino when the cell below is already covered from the left.'],
    hints: ['If you fill cells in a fixed order, what do you need to remember about the cells you have not reached yet?', 'With only 10 rows, could that memory be a set of bits?'],
    interview: 'Explain the profile (which boundary cells are pre-covered) before writing code, and why the short side is the mask. Give O(n · m · 2ⁿ), mention odd area as an instant 0, and the column-transition variant.',
  },
  examples: [
    { name: 'A 2 × 3 board', raw: { n: '2', m: '3' }, why: 'Three vertical dominoes, or one vertical and two horizontal on either side: 3 tilings.' },
    { name: 'A 3 × 4 board', raw: { n: '3', m: '4' }, why: 'Rows of three need mixed placements; there are 11 tilings.' },
    { name: 'Odd area', raw: { n: '3', m: '3' }, why: 'Nine cells cannot be split into pairs, so the answer is 0.' },
    { name: 'Smallest board', raw: { n: '1', m: '1' }, why: 'A single cell cannot hold a domino: 0 tilings.' },
    { name: 'One row', raw: { n: '1', m: '4' }, why: 'Only horizontal dominoes fit, in exactly one way.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const m = rand() < 0.3 ? randInt(rand, 1, 2) : randInt(rand, 1, MAX_M);
    return { n: S(n), m: S(m) };
  },
});
