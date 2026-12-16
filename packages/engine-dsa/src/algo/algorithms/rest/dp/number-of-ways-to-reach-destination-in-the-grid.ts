import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly m: number;
  readonly k: number;
  readonly source: number[];
  readonly dest: number[];
}

const MAX_SIDE = 4;
const MAX_K = 3;
const MOD = 1_000_000_007;

const header = solveNote(
  'returns how many sequences of exactly k row-or-column jumps lead from source to dest, modulo 1000000007',
  'n, m (grid size), k (number of moves), source and dest (1-based [row, column])',
  'A plain function is enough: only counts are kept and one number comes back.',
  'Counting move sequences on boards (rook-style jumps) or walks in a graph of fixed length.',
);

function draw(v: Vars, input: In): Viz {
  if (typeof v['same'] === 'number') {
    return arrayViz([v['same'], v['inRow'] as number, v['inCol'] as number, v['other'] as number], { marks: { dest: 0 }, highlight: [0] });
  }
  const { n, m, source, dest } = input;
  const table = Array.isArray(v['next']) && (v['next'] as unknown[]).length === n && typeof v['r'] === 'number' && v['r'] < n ? (v['next'] as number[][]) : Array.isArray(v['cur']) ? (v['cur'] as number[][]) : null;
  const cells = Array.from({ length: n }, (_, r) =>
    Array.from({ length: m }, (_, c) => {
      const tag = r === (source[0] ?? 0) - 1 && c === (source[1] ?? 0) - 1 ? 'S' : r === (dest[0] ?? 0) - 1 && c === (dest[1] ?? 0) - 1 ? 'D' : '';
      if (table !== null) return `${tag}${tag === '' ? '' : ' '}${S(table[r]?.[c] ?? 0)}`;
      return tag === '' ? '·' : tag;
    }),
  );
  let current: [number, number] | null = null;
  if (table !== null && typeof v['r'] === 'number' && typeof v['c'] === 'number' && v['r'] < n && v['c'] < m) current = [v['r'], v['c']];
  if (table === null && typeof v['r'] === 'number' && typeof v['c'] === 'number') current = [v['r'] - 1, v['c'] - 1];
  const tones = cells.map((row, r) => row.map((_, c) => (current !== null && current[0] === r && current[1] === c ? ('on' as const) : r === (dest[0] ?? 0) - 1 && c === (dest[1] ?? 0) - 1 ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    tones,
    rowLabels: cells.map((_, r) => `row ${S(r + 1)}`),
    colLabels: (cells[0] ?? []).map((_, c) => `col ${S(c + 1)}`),
    current,
    depsLabel: table === null ? 'the cell the walk is on (S = source, D = destination)' : 'ways to be on each cell after the moves so far',
  });
}

function parseCell(raw: string | undefined, field: string, n: number, m: number): Parsed<number[]> {
  const p = intList(raw, field, { min: 2, max: 2, lo: 1, hi: MAX_SIDE });
  if (!p.ok) return err(field, `${p.errors[0]?.message ?? 'Enter two numbers.'} Write it as "row, column", both counted from 1.`);
  const [r, c] = p.input;
  if ((r ?? 0) > n) return err(field, `Row ${S(r)} is outside the grid, which has ${S(n)} rows.`);
  if ((c ?? 0) > m) return err(field, `Column ${S(c)} is outside the grid, which has ${S(m)} columns.`);
  return p;
}

export const numberOfWaysToReachDestinationInTheGrid = problem<In, number>({
  id: 'number-of-ways-to-reach-destination-in-the-grid',
  title: 'Number of Ways to Reach Destination in the Grid',
  source: restCredit(667, 'Number of Ways to Reach Destination in the Grid', [
    page('TakeUForward practice page: "Number of Ways to Reach Destination in the Grid"', 'https://takeuforward.org/practice/dsa/number-of-ways-to-reach-destination-in-the-grid'),
    doocs(2912, 'Number of Ways to Reach Destination in the Grid'),
    leetcode('number-of-ways-to-reach-destination-in-the-grid', 2912, 'Number of Ways to Reach Destination in the Grid'),
  ]),
  family: 'dp',
  catalogueIds: ['t0667'],
  fields: [
    { name: 'n', label: 'Rows n', hint: `A whole number from 2 to ${S(MAX_SIDE)}.` },
    { name: 'm', label: 'Columns m', hint: `A whole number from 2 to ${S(MAX_SIDE)}.` },
    { name: 'k', label: 'Moves k', hint: `A whole number from 1 to ${S(MAX_K)}: the exact number of moves.` },
    { name: 'source', label: 'Source', hint: '"row, column", both counted from 1.' },
    { name: 'dest', label: 'Destination', hint: '"row, column", both counted from 1.' },
  ],
  limits: `2 ≤ n, m ≤ ${S(MAX_SIDE)}, 1 ≤ k ≤ ${S(MAX_K)}, cells counted from 1. (The original allows n, m up to 10^9 and k up to 10^5; these limits keep the walk-every-path search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_SIDE);
    if (!n.ok) return n;
    const m = intValue(raw['m'], 'm', 2, MAX_SIDE);
    if (!m.ok) return m;
    const k = intValue(raw['k'], 'k', 1, MAX_K);
    if (!k.ok) return k;
    const s = parseCell(raw['source'], 'source', n.input, m.input);
    if (!s.ok) return s;
    const d = parseCell(raw['dest'], 'dest', n.input, m.input);
    if (!d.ok) return d;
    return { ok: true, input: { n: n.input, m: m.input, k: k.input, source: s.input, dest: d.input } };
  },
  oracle({ n, m, k, source, dest }) {
    const cells: Array<[number, number]> = [];
    for (let r = 1; r <= n; r++) for (let c = 1; c <= m; c++) cells.push([r, c]);
    let ways = new Map<string, number>([[`${S(source[0])},${S(source[1])}`, 1]]);
    for (let t = 0; t < k; t++) {
      const next = new Map<string, number>();
      for (const [key, cnt] of ways) {
        const [r, c] = key.split(',').map(Number);
        for (const [r2, c2] of cells) {
          const moves = (r2 === r) !== (c2 === c);
          if (moves) next.set(`${S(r2)},${S(c2)}`, ((next.get(`${S(r2)},${S(c2)}`) ?? 0) + cnt) % MOD);
        }
      }
      ways = next;
    }
    return ways.get(`${S(dest[0])},${S(dest[1])}`) ?? 0;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Walk every sequence of moves',
    idea: 'From the current cell, try every other cell in the same row and every other cell in the same column, with one move fewer left. When no moves are left, the walk counts if it stands on the destination. Every one of the (n + m - 2)^k sequences is walked.',
    watch: ['r', 'c', 'left', 'col', 'row', 'ways'],
    listing: `function solve({ n, m, k, source, dest }) {
  const MOD = 1000000007;
  function walk(r, c, left) {
    if (left === 0) {
      return r === dest[0] && c === dest[1] ? 1 : 0;
    }
    let ways = 0;
    for (let col = 1; col <= m; col++) {
      if (col !== c) {
        ways = (ways + walk(r, col, left - 1)) % MOD;
      }
    }
    for (let row = 1; row <= n; row++) {
      if (row !== r) {
        ways = (ways + walk(row, c, left - 1)) % MOD;
      }
    }
    return ways;
  }
  return walk(source[0], source[1], k);
}`,
    notes: [
      header,
      N(2, 'Stores the modulus, 1000000007.', 'The true counts grow exponentially in k, so the problem asks for them modulo this prime.', 'A named constant used in every addition.', 'Reducing only at the end would overflow long before then.', 'Any counting problem with a stated modulus.'),
      N(3, 'Declares walk(r, c, left): the number of ways to finish at dest from (r, c) with left moves to go.', 'Each move only depends on where you stand and how many moves remain.', 'Three parameters; nothing else is remembered.', 'Building the full path list would count the same but use far more memory.', 'Plain recursion over choices.'),
      N(4, 'Checks whether the moves are used up.', 'Exactly k moves must be made, no more and no fewer.', 'left reaching 0 ends the walk.', 'Stopping early when standing on dest would count walks shorter than k.', 'The base case of the recursion.'),
      N(5, 'Counts 1 if the walk ended on the destination, else 0.', 'Only walks that finish on dest are wanted.', 'Compares both coordinates with dest.', 'Returning a boolean would need converting when summed.', 'Scoring a finished path.'),
      N(7, 'Starts the count for this cell at 0.', 'The ways of every possible next move are added to it.', 'A running total.', 'Collecting the sub-results in an array and summing later is longer.', 'Summing over branches.'),
      N(8, 'Tries every column of the current row.', 'A move may jump to any other cell in the same row.', 'col runs from 1 to m.', 'Looping over all n·m cells and filtering is slower.', 'Listing the moves along a row.'),
      N(9, 'Skips the column the walk is already in.', 'A move must change cells; staying put is not a move.', 'Compares col with the current column c.', 'Allowing it would count "waiting" as a move.', 'Excluding the current position.'),
      N(10, 'Adds the ways after jumping to (r, col), with one move fewer.', 'Each jump starts a separate family of walks.', 'walk(r, col, left - 1), added modulo MOD.', 'Without the modulus the sum can grow past safe integers for big k.', 'Summing over branches of a recursion.'),
      N(13, 'Tries every row of the current column.', 'A move may also jump to any other cell in the same column.', 'row runs from 1 to n.', 'Merging both loops into one over all cells needs an extra filter.', 'Listing the moves along a column.'),
      N(14, 'Skips the row the walk is already in.', 'That would be the current cell again, which is not a move; it was also not counted by the row loop.', 'Compares row with the current row r.', 'Allowing it would count the current cell as a move.', 'Excluding the current position.'),
      N(15, 'Adds the ways after jumping to (row, c), with one move fewer.', 'Each jump starts a separate family of walks.', 'walk(row, c, left - 1), added modulo MOD.', 'Same reasoning as the row loop.', 'Summing over branches of a recursion.'),
      N(18, 'Returns the number of ways from this cell.', 'Every possible next move has been counted.', 'ways is already reduced modulo MOD.', 'Memoising on (r, c, left) would avoid repeats; the better approach goes further.', 'Ending one level of the recursion.'),
      N(20, 'Starts the walk at the source with all k moves left.', 'That is exactly the question asked.', 'walk(source[0], source[1], k).', 'Walking backwards from dest gives the same count.', 'Kicking off a recursive count.'),
    ],
    complexity: { time: 'O((n + m)^k)', space: 'O(k)', reason: 'Each call branches into n + m - 2 moves and the recursion is k deep; only the call stack is stored.' },
  },
  better: {
    name: 'Count ways per cell, one move at a time',
    idea: 'Keep, for every cell, the number of ways to stand there after the moves so far. After one more move, a cell is reached from every other cell of its row and of its column, so its new count is (row total + column total - 2 × its own old count). k rounds of this give the answer in O(k · n · m).',
    watch: ['step', 'r', 'c', 'rowSum', 'colSum', 'next', 'cur'],
    listing: `function solve({ n, m, k, source, dest }) {
  const MOD = 1000000007;
  let cur = Array.from({ length: n }, () => new Array(m).fill(0));
  cur[source[0] - 1][source[1] - 1] = 1;
  let step = 0;
  let r = 0;
  let c = 0;
  let rowSum = [];
  let colSum = [];
  let next = [];
  for (step = 0; step < k; step++) {
    rowSum = cur.map((row) => row.reduce((s, x) => (s + x) % MOD, 0));
    colSum = cur[0].map((_, j) => cur.reduce((s, row) => (s + row[j]) % MOD, 0));
    next = Array.from({ length: n }, () => new Array(m).fill(0));
    for (r = 0; r < n; r++) {
      for (c = 0; c < m; c++) {
        next[r][c] = (rowSum[r] + colSum[c] + 2 * (MOD - cur[r][c])) % MOD;
      }
    }
    cur = next;
  }
  return cur[dest[0] - 1][dest[1] - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the modulus, 1000000007.', 'Counts grow quickly, so every sum is reduced by this prime.', 'A named constant used in every sum.', 'Reducing only at the end could overflow.', 'Any counting problem with a stated modulus.'),
      N(3, 'Makes an n × m table of zeros, cur.', 'cur[r][c] will be the number of ways to stand on that cell after the moves so far.', 'Array.from builds n separate rows of m zeros.', 'new Array(n).fill(row) would share one row between all of them.', 'Setting up a DP table over grid cells.'),
      N(4, 'Puts 1 way on the source cell.', 'Before any move, the only place to stand is the source.', 'Source is 1-based, so 1 is subtracted from row and column.', 'Starting from dest and walking backwards gives the same count.', 'The base case of a layer-by-layer DP.'),
      N(5, 'Declares the move counter before the loop.', 'Watched names declared up front can be shown on every step.', 'let step = 0, reused by the for loop.', 'Declaring it in the for header is usual but hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(6, 'Declares the row index r.', 'The inner loops fill the new table row by row.', 'let r = 0, reused every round.', 'A fresh variable each round would add names to watch.', 'Keeping traced loop variables in scope.'),
      N(7, 'Declares the column index c.', 'Each cell of a row is filled in turn.', 'let c = 0, reused every round.', 'A fresh variable each round would add names to watch.', 'Keeping traced loop variables in scope.'),
      N(8, 'Declares rowSum, the total ways in each row.', 'A cell is reached from every other cell of its row, so the row total is needed.', 'Starts as an empty array, filled each round.', 'Summing the row again for every cell costs O(m) more per cell.', 'Precomputing totals to avoid repeated sums.'),
      N(9, 'Declares colSum, the total ways in each column.', 'A cell is also reached from every other cell of its column.', 'Starts as an empty array, filled each round.', 'Summing the column again for every cell costs O(n) more per cell.', 'Precomputing totals to avoid repeated sums.'),
      N(10, 'Declares next, the table after one more move.', 'The new counts must be built from the old ones without overwriting them midway.', 'Starts empty and is rebuilt each round.', 'Updating cur in place would mix old and new counts.', 'Double-buffering a DP layer.'),
      N(11, 'Repeats once per move, k times.', 'Each round turns "after t moves" into "after t + 1 moves".', 'step counts from 0 up to k - 1.', 'A recursion on k would do the same with a deeper stack.', 'Advancing a layered DP one layer at a time.'),
      N(12, 'Adds up every row of cur.', 'These are the ways to stand anywhere in each row right now.', 'map over rows, reduce each one with the modulus.', 'A nested for loop does the same in more lines.', 'Row totals of a table.'),
      N(13, 'Adds up every column of cur.', 'These are the ways to stand anywhere in each column right now.', 'map over column indices, reduce down the rows with the modulus.', 'Transposing the table first is clumsier.', 'Column totals of a table.'),
      N(14, 'Makes a fresh table of zeros for the next layer.', 'Every cell of the new layer is computed from the old one.', 'Array.from builds n separate rows.', 'Reusing an old table needs it cleared first.', 'Allocating the next DP layer.'),
      N(15, 'Walks over every row r.', 'Every cell gets a new count.', 'r from 0 to n - 1.', 'The order does not matter because only cur is read.', 'Filling a table row by row.'),
      N(16, 'Walks over every column c of row r.', 'Every cell gets a new count.', 'c from 0 to m - 1.', 'The order does not matter because only cur is read.', 'Filling a table cell by cell.'),
      N(17, 'Sets the new count: row total + column total - 2 × the cell\'s own count.', 'One move reaches (r, c) from every other cell in row r and in column c; the cell itself appears in both totals and must be taken out twice.', 'Adding 2 × (MOD - cur) instead of subtracting keeps the value positive before %.', 'Subtracting directly can go negative after the totals were reduced.', 'Inclusion–exclusion over a row and a column.'),
      N(20, 'Makes the new layer the current one.', 'The next round moves on from here.', 'cur now points at next.', 'Copying cell by cell is slower and pointless.', 'Swapping DP layers.'),
      N(22, 'Returns the ways to stand on dest after k moves.', 'That is the question.', 'dest is 1-based, so 1 is subtracted.', 'Returning the whole table would answer every destination at once.', 'Reading the final layer of a DP.'),
    ],
    complexity: { time: 'O(k · n · m)', space: 'O(n · m)', reason: 'Each of the k rounds computes row totals, column totals and every cell once; two n × m tables are kept.' },
  },
  optimal: {
    name: 'Four kinds of cell, four counters',
    idea: 'Seen from the destination, every cell is one of four kinds: the destination itself, same row only, same column only, or neither. All cells of a kind behave alike, so it is enough to track the total ways on each kind. One move mixes the four totals by fixed rules, so k rounds take O(k) time and O(1) memory, however big the grid is.',
    watch: ['step', 'same', 'inRow', 'inCol', 'other'],
    listing: `function solve({ n, m, k, source, dest }) {
  const MOD = 1000000007;
  let same = 0;
  let inRow = 0;
  let inCol = 0;
  let other = 0;
  if (source[0] === dest[0] && source[1] === dest[1]) {
    same = 1;
  } else if (source[0] === dest[0]) {
    inRow = 1;
  } else if (source[1] === dest[1]) {
    inCol = 1;
  } else {
    other = 1;
  }
  let step = 0;
  let nSame = 0;
  let nRow = 0;
  let nCol = 0;
  let nOther = 0;
  for (step = 0; step < k; step++) {
    nSame = (inRow + inCol) % MOD;
    nRow = (same * (m - 1) + inRow * (m - 2) + other) % MOD;
    nCol = (same * (n - 1) + inCol * (n - 2) + other) % MOD;
    nOther = (inRow * (n - 1) + inCol * (m - 1) + other * (n + m - 4)) % MOD;
    same = nSame;
    inRow = nRow;
    inCol = nCol;
    other = nOther;
  }
  return same;
}`,
    notes: [
      header,
      N(2, 'Stores the modulus, 1000000007.', 'Counts grow exponentially in k, so each update is reduced.', 'A named constant used in every update.', 'Reducing only at the end would overflow long before.', 'Any counting problem with a stated modulus.'),
      N(3, 'Starts the ways to stand on dest itself at 0.', 'same is the answer once all k moves are made.', 'One of the four kind totals.', 'A 4-slot array would hold the same numbers with less readable names.', 'Grouping states that behave alike.'),
      N(4, 'Starts the ways on cells in dest\'s row (other columns) at 0.', 'From such a cell one row move reaches dest.', 'The total over all m - 1 such cells.', 'Tracking each cell separately is the better approach\'s table.', 'Grouping states that behave alike.'),
      N(5, 'Starts the ways on cells in dest\'s column (other rows) at 0.', 'From such a cell one column move reaches dest.', 'The total over all n - 1 such cells.', 'Tracking each cell separately is the better approach\'s table.', 'Grouping states that behave alike.'),
      N(6, 'Starts the ways on cells sharing neither row nor column at 0.', 'From such a cell dest is at least two moves away.', 'The total over the (n - 1)(m - 1) such cells.', 'Tracking each cell separately costs n·m memory.', 'Grouping states that behave alike.'),
      N(7, 'Checks whether the source is the destination itself.', 'The source decides which kind holds the single starting way.', 'Both coordinates equal.', 'Comparing joined strings is slower and less clear.', 'Classifying the start state.'),
      N(8, 'Puts the starting way on the "same" kind.', 'Before any move you stand on dest.', 'Sets same to 1; the others stay 0.', 'Nothing else is possible for this case.', 'Seeding a DP with the start state.'),
      N(9, 'Otherwise checks whether the source shares dest\'s row.', 'Then it is a same-row cell.', 'Rows equal (columns are already known to differ).', 'Checking columns first works just as well.', 'Classifying the start state.'),
      N(10, 'Puts the starting way on the "same row" kind.', 'The source is one of dest\'s row-mates.', 'Sets inRow to 1; the others stay 0.', 'Nothing else is possible for this case.', 'Seeding a DP with the start state.'),
      N(11, 'Otherwise checks whether the source shares dest\'s column.', 'Then it is a same-column cell.', 'Columns equal (rows are known to differ).', 'The order of the two checks does not matter.', 'Classifying the start state.'),
      N(12, 'Puts the starting way on the "same column" kind.', 'The source is one of dest\'s column-mates.', 'Sets inCol to 1; the others stay 0.', 'Nothing else is possible for this case.', 'Seeding a DP with the start state.'),
      N(14, 'Puts the starting way on the "other" kind.', 'The source shares neither row nor column with dest.', 'Sets other to 1; the others stay 0.', 'Nothing else is left after the three checks.', 'Seeding a DP with the start state.'),
      N(16, 'Declares the move counter before the loop.', 'Watched names declared up front can be shown on every step.', 'let step = 0, reused by the for loop.', 'Declaring it in the for header hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(17, 'Declares a holder for the new "same" total.', 'All four new totals must be computed from the old ones before any is overwritten.', 'let nSame = 0, overwritten each round.', 'Destructuring assignment of all four at once also works.', 'Double-buffering a small state.'),
      N(18, 'Declares a holder for the new "same row" total.', 'Same reason: old values must stay intact until all four are computed.', 'let nRow = 0, overwritten each round.', 'Destructuring assignment of all four at once also works.', 'Double-buffering a small state.'),
      N(19, 'Declares a holder for the new "same column" total.', 'Same reason: old values must stay intact until all four are computed.', 'let nCol = 0, overwritten each round.', 'Destructuring assignment of all four at once also works.', 'Double-buffering a small state.'),
      N(20, 'Declares a holder for the new "other" total.', 'Same reason: old values must stay intact until all four are computed.', 'let nOther = 0, overwritten each round.', 'Destructuring assignment of all four at once also works.', 'Double-buffering a small state.'),
      N(21, 'Repeats once per move, k times.', 'Each round turns "after t moves" into "after t + 1 moves".', 'step from 0 to k - 1.', 'Raising the 4 × 4 move matrix to the power k gives O(log k) instead.', 'Advancing a small linear recurrence.'),
      N(22, 'New ways on dest = ways on its row-mates + ways on its column-mates.', 'Each row-mate reaches dest by exactly one row move, each column-mate by one column move; nobody else can.', 'inRow + inCol, reduced.', 'Dest cannot reach itself: a move must change cells.', 'A transition of a grouped-state DP.'),
      N(23, 'New ways on dest\'s row-mates.', 'From dest there are m - 1 of them; from a row-mate, m - 2 others (not itself, not dest); from an "other" cell, exactly one (its column meets dest\'s row once).', 'same·(m - 1) + inRow·(m - 2) + other.', 'Column-mates cannot reach a row-mate in one move, so inCol is absent.', 'A transition of a grouped-state DP.'),
      N(24, 'New ways on dest\'s column-mates.', 'From dest there are n - 1 of them; from a column-mate, n - 2 others; from an "other" cell, exactly one (its row meets dest\'s column once).', 'same·(n - 1) + inCol·(n - 2) + other.', 'Row-mates cannot reach a column-mate in one move, so inRow is absent.', 'A transition of a grouped-state DP.'),
      N(25, 'New ways on "other" cells.', 'A row-mate reaches n - 1 of them down its column, a column-mate reaches m - 1 along its row, and an "other" cell reaches (m - 2) + (n - 2) more of its own kind.', 'Each total times the number of "other" cells it can jump to.', 'Dest cannot reach an "other" cell in one move.', 'A transition of a grouped-state DP.'),
      N(26, 'Moves the new "same" total into place.', 'All four new totals are ready, so the old ones can be replaced.', 'Copies nSame into same.', 'Overwriting earlier would have used a new value in later formulas.', 'Swapping in the next layer.'),
      N(27, 'Moves the new "same row" total into place.', 'The next round needs the totals after this move.', 'Copies nRow into inRow.', 'Overwriting earlier would have used a new value in later formulas.', 'Swapping in the next layer.'),
      N(28, 'Moves the new "same column" total into place.', 'The next round needs the totals after this move.', 'Copies nCol into inCol.', 'Overwriting earlier would have used a new value in later formulas.', 'Swapping in the next layer.'),
      N(29, 'Moves the new "other" total into place.', 'The next round needs the totals after this move.', 'Copies nOther into other.', 'Overwriting earlier would have used a new value in later formulas.', 'Swapping in the next layer.'),
      N(31, 'Returns the ways to stand on dest after k moves.', 'same holds exactly that count.', 'Already reduced modulo MOD.', 'Returning all four totals answers more questions than asked.', 'Reading the final state of a DP.'),
    ],
    complexity: { time: 'O(k)', space: 'O(1)', reason: 'Each of the k rounds does a fixed handful of multiplications; only eight numbers are kept, whatever n and m are.' },
  },
  teaching: {
    statement: 'A grid has n rows and m columns, with rows and columns counted from 1. In one move you jump from your cell to any different cell in the same row or the same column. Starting at the cell source, count the sequences of exactly k moves that end on the cell dest. Cells may be visited again. Return the count modulo 1000000007.',
    inputFormat: 'n and m: the grid size. k: the exact number of moves. source and dest: cells written as [row, column], both counted from 1.',
    outputFormat: 'One whole number: the number of k-move sequences from source to dest, modulo 1000000007.',
    intuition: 'The grid can be a billion cells wide, but from dest\'s point of view only four kinds of cell exist: dest, its row-mates, its column-mates, and the rest. Cells of one kind have the same number of moves into each kind, so the totals per kind follow a fixed four-line recurrence.',
    bruteForce: 'Recursively try all n + m - 2 moves at each step and count the walks that end on dest: O((n + m)^k).',
    optimal: 'Track four totals (on dest, in its row, in its column, elsewhere) and update them k times with fixed coefficients: O(k) time, O(1) memory.',
    edgeCases: ['k = 1 with source and dest sharing neither row nor column → 0 ways.', 'source equals dest → you must leave and come back, so k = 1 gives 0.', 'n or m equal to 2 → a row-mate has no other row-mate (m - 2 = 0).'],
    mistakes: ['Allowing a "move" that stays on the same cell.', 'Counting dest\'s own cell inside the row-mate or column-mate totals.', 'Multiplying two numbers near 10^9: in JavaScript the product passes 2^53 and loses precision, so a full-size solution uses BigInt or 64-bit integers (the small limits here keep every product exact).'],
    hints: ['Does a cell in dest\'s row behave differently from another cell in dest\'s row?', 'Into how many kinds can every cell be sorted, relative to dest?', 'From one kind, how many cells of each kind can you reach in one move?'],
    interview: 'Start with the per-cell DP, note it fails for a 10^9 grid, then group cells by their relation to dest. Derive the four transitions carefully (the -1 and -2 terms) and mention matrix exponentiation for an O(log k) follow-up.',
  },
  examples: [
    { name: 'Neither row nor column shared', raw: { n: '3', m: '4', k: '2', source: '1, 1', dest: '2, 3' }, why: 'Two moves: one along a row and one along a column, in either order, reach dest.' },
    { name: 'Leave and come back', raw: { n: '2', m: '3', k: '3', source: '2, 2', dest: '2, 2' }, why: 'Source equals dest, so the walk must leave and return in exactly three moves.' },
    { name: 'Start in dest\'s row', raw: { n: '4', m: '2', k: '3', source: '1, 2', dest: '1, 1' }, why: 'A narrow grid (m = 2): a row-mate has no other row-mate.' },
    { name: 'One move along a column', raw: { n: '3', m: '3', k: '1', source: '3, 1', dest: '1, 1' }, why: 'Source shares dest\'s column; one move reaches it in exactly one way.' },
    { name: 'Unreachable in one move', raw: { n: '3', m: '3', k: '1', source: '1, 1', dest: '2, 2' }, why: 'A diagonal cell needs at least two moves, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_SIDE);
    const m = randInt(rand, 2, MAX_SIDE);
    const k = randInt(rand, 1, MAX_K);
    const s = [randInt(rand, 1, n), randInt(rand, 1, m)];
    const d = rand() < 0.3 ? [...s] : [randInt(rand, 1, n), randInt(rand, 1, m)];
    return { n: S(n), m: S(m), k: S(k), source: s.join(', '), dest: d.join(', ') };
  },
});
