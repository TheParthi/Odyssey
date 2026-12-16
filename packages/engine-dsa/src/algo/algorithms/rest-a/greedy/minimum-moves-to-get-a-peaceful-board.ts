import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly rooks: number[][];
}

const header = solveNote(
  'returns the fewest single-cell moves that leave exactly one rook in every row and every column',
  'rooks, a list of [row, column] pairs',
  'A plain function is enough; the board itself never needs to be built.',
  'Assignment questions where items on a line must spread out to one per slot at least total travel.',
);

function parseRooks(raw: string | undefined): Parsed<In> {
  const text = (raw ?? '').trim();
  if (text === '') return err('rooks', 'Enter at least one rook as "row column", rooks separated by semicolons or new lines.');
  const parts = text.split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > 8) return err('rooks', `${S(parts.length)} rooks is over the limit of 8 — the board would stop being readable.`);
  const n = parts.length;
  const rooks: number[][] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const xy = p.split(/[\s,]+/).filter((q) => q.length > 0);
    if (xy.length !== 2 || !xy.every((q) => /^\d+$/.test(q))) return err('rooks', `"${p}" should be two whole numbers: "row column".`);
    const [x, y] = xy.map(Number) as [number, number];
    if (x > n - 1 || y > n - 1) return err('rooks', `"${p}": with ${S(n)} rooks the board is ${S(n)} × ${S(n)}, so rows and columns run from 0 to ${S(n - 1)}.`);
    const key = `${S(x)},${S(y)}`;
    if (seen.has(key)) return err('rooks', `Two rooks start on the same cell (${key}); every rook needs its own cell.`);
    seen.add(key);
    rooks.push([x, y]);
  }
  return { ok: true, input: { rooks } };
}

function board(rooks: ReadonlyArray<ReadonlyArray<number>>, used: unknown, pick: unknown): ReturnType<typeof gridViz> {
  const n = rooks.length;
  const cells = Array.from({ length: n }, () => Array.from({ length: n }, () => ''));
  const tones = Array.from({ length: n }, () => Array.from({ length: n }, () => 'plain' as 'plain' | 'on' | 'done'));
  rooks.forEach(([x, y], i) => {
    const row = cells[x ?? 0];
    const trow = tones[x ?? 0];
    if (row === undefined || trow === undefined) return;
    row[y ?? 0] = `R${S(i)}`;
    trow[y ?? 0] = i === pick ? 'on' : Array.isArray(used) && used[i] === true ? 'done' : 'plain';
  });
  const at = typeof pick === 'number' && pick >= 0 ? rooks[pick] : undefined;
  return gridViz(cells, { tones, current: at === undefined ? null : [at[0] ?? 0, at[1] ?? 0], depsLabel: 'rooks already given a target' });
}

export const minimumMovesToGetAPeacefulBoard = problem<In, number>({
  id: 'minimum-moves-to-get-a-peaceful-board',
  title: 'Minimum Moves to Get a Peaceful Board',
  source: restCredit(979, 'Minimum Moves to Get a Peaceful Board', [
    tufPage('minimum-moves-to-get-a-peaceful-board', 'Minimum Moves to Get a Peaceful Board'),
    doocs(3189, 'Minimum Moves to Get a Peaceful Board'),
    leetcode('minimum-moves-to-get-a-peaceful-board', 3189, 'Minimum Moves to Get a Peaceful Board'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0979'],
  fields: [{ name: 'rooks', label: 'Rooks', hint: 'One rook per entry as "row column", entries separated by semicolons. n rooks means an n × n board, so rows and columns run 0 to n - 1. 1 to 8 rooks, no two on one cell.', multiline: true }],
  limits: '1–8 rooks on an n × n board (n = number of rooks), every rook on its own cell. (The original allows up to 500 rooks; eight keeps the board readable.)',
  parse: (raw) => parseRooks(raw['rooks']),
  oracle({ rooks }) {
    const n = rooks.length;
    let total = 0;
    for (const axis of [0, 1]) {
      const count = new Array<number>(n).fill(0);
      for (const r of rooks) count[r[axis] ?? 0] = (count[r[axis] ?? 0] ?? 0) + 1;
      let seenSoFar = 0;
      for (let line = 0; line < n; line++) {
        seenSoFar += count[line] ?? 0;
        total += Math.abs(seenSoFar - (line + 1));
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    return board(input.rooks, v['used'], v['pick']);
  },
  brute: {
    name: 'Repeatedly hand the next line to the nearest-ranked rook',
    idea: 'For rows, then for columns: give target line 0 to the rook with the smallest coordinate still unassigned, line 1 to the next smallest, and so on, finding each by scanning every rook. Correct, but each target needs a full scan, so it costs n² per axis.',
    watch: ['n', 'moves', 'axis', 'used', 'target', 'pick', 'i'],
    listing: `function solve({ rooks }) {
  const n = rooks.length;
  let moves = 0;
  for (let axis = 0; axis < 2; axis++) {
    const used = new Array(n).fill(false);
    for (let target = 0; target < n; target++) {
      let pick = -1;
      for (let i = 0; i < n; i++) {
        if (!used[i] && (pick === -1 || rooks[i][axis] < rooks[pick][axis])) {
          pick = i;
        }
      }
      used[pick] = true;
      moves += Math.abs(rooks[pick][axis] - target);
    }
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Counts the rooks, n, which is also the board size.', 'There are as many rows and columns as rooks, so each line must end up holding exactly one.', 'The length of the rooks list.', 'Reading rooks.length in every loop works too but repeats itself.', 'Naming a size that several loops share.'),
      N(3, 'Starts the move total at 0.', 'Every rook\'s travel is added here, row distance and column distance alike.', 'A running sum that only grows.', 'Keeping two totals (rows, columns) and adding them at the end is the same thing.', 'Summing independent costs.'),
      N(4, 'Handles rows first (axis 0), then columns (axis 1).', 'A move changes either the row or the column, never both, so the two directions can be solved separately and added.', 'axis indexes the pair: rook[0] is the row, rook[1] the column.', 'Writing the row pass and the column pass out twice doubles the code for no gain.', 'Splitting a 2-D cost into two 1-D costs.'),
      N(5, 'Marks every rook as not yet given a target line.', 'Each rook must receive exactly one target on this axis.', 'A fresh array of false values, one per rook, for every axis.', 'Removing rooks from a copied list would also work but shifts indices around.', 'Tracking which items are already assigned.'),
      N(6, 'Walks the target lines 0, 1, 2, … in order.', 'The k-th smallest coordinate should go to line k; filling lines in order makes that pairing.', 'target runs from 0 to n - 1.', 'Assigning rooks to lines in any other order can make two paths cross and add moves.', 'Matching sorted items to sorted slots.'),
      N(7, 'Clears the choice for this target.', '-1 means "no unassigned rook seen yet" in the scan below.', 'An impossible index acts as the empty marker.', 'Starting at the first unused index needs a separate search for it.', 'A sentinel before a minimum search.'),
      N(8, 'Looks at every rook as a candidate.', 'The smallest unassigned coordinate is not known without checking them all.', 'i runs over all n rooks.', 'Sorting once would make this scan unnecessary; that is the optimal version.', 'A linear minimum search, as in selection sort.'),
      N(9, 'Checks whether rook i is unassigned and lower on this axis than the current pick.', 'Only a free rook may take the target, and the lowest free one is the right one for the lowest open line.', 'A used rook is skipped; the first free rook always wins against the -1 marker.', 'Breaking ties by the lower coordinate only is enough: equal coordinates cost the same either way.', 'Keeping the best candidate during a scan.'),
      N(10, 'Makes rook i the current pick.', 'It is the lowest free rook seen so far on this axis.', 'Overwrites the earlier pick.', 'Storing its coordinate too would save a lookup but adds a variable.', 'Updating a running minimum.'),
      N(13, 'Marks the picked rook as assigned on this axis.', 'It must not be chosen again for a later line.', 'Sets used[pick] to true.', 'Nothing simpler records the choice.', 'Closing off an item once it is matched.'),
      N(14, 'Adds the distance from the rook\'s line to its target line.', 'Moving one cell at a time, the rook needs exactly that many moves on this axis.', 'The absolute difference, so moving up or down both count as positive.', 'Moving rooks for real and checking for collisions is unnecessary: they can always be ordered to avoid one another.', 'Cost of shifting a point to a slot on a line.'),
      N(17, 'Returns the total number of moves.', 'Both axes are done, and the two totals are independent.', 'moves holds rows plus columns.', 'Returning the target layout instead would be a different question.', 'The end of a greedy assignment.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the 2 axes, each of the n targets scans all n rooks to find the smallest free one; the used array holds n flags.' },
  },
  optimal: {
    name: 'Sort each coordinate, match k-th smallest to line k',
    idea: 'Sort the row numbers and the column numbers separately. The k-th smallest row goes to row k and the k-th smallest column goes to column k; sum the distances.',
    watch: ['rows', 'cols', 'moves', 'i'],
    pic(v) {
      const rows = Array.isArray(v['rows']) ? (v['rows'] as number[]) : [];
      const cols = Array.isArray(v['cols']) ? (v['cols'] as number[]) : [];
      const n = rows.length;
      const i = typeof v['i'] === 'number' ? v['i'] : -1;
      const cells = [rows.map(S), cols.map(S), Array.from({ length: n }, (_, k) => S(k))];
      const tones = cells.map((r) => r.map((_, k) => (k === i ? 'on' : k < i ? 'done' : 'plain') as 'on' | 'done' | 'plain'));
      return gridViz(cells, { rowLabels: ['rows, sorted', 'columns, sorted', 'target line'], colLabels: Array.from({ length: n }, (_, k) => S(k)), tones, current: i >= 0 && i < n ? [0, i] : null, depsLabel: 'matched' });
    },
    listing: `function solve({ rooks }) {
  const rows = rooks.map((r) => r[0]).sort((a, b) => a - b);
  const cols = rooks.map((r) => r[1]).sort((a, b) => a - b);
  let moves = 0;
  for (let i = 0; i < rows.length; i++) {
    moves += Math.abs(rows[i] - i) + Math.abs(cols[i] - i);
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Collects every rook\'s row and sorts them, as rows.', 'Rows are solved on their own, and in sorted order the smallest row belongs on line 0.', 'map takes element 0 of each pair; sort with a - b orders numbers by value.', 'The default sort compares as text and would put 10 before 9.', 'Separating a 2-D problem into two sorted lists.'),
      N(3, 'Collects every rook\'s column and sorts them, as cols.', 'Columns are matched to column lines the same way, independently of rows.', 'map takes element 1 of each pair, then a numeric sort.', 'Counting sort fits too, since values run 0 to n - 1; it saves the log factor.', 'Treating each axis as its own 1-D problem.'),
      N(4, 'Starts the move total at 0.', 'Row and column distances are added into it.', 'A running sum that starts empty.', 'Two separate sums added at the end are equivalent.', 'Summing independent costs.'),
      N(5, 'Walks the sorted positions together with the target lines.', 'Position i in each sorted list is matched to line i.', 'i runs from 0 to n - 1.', 'Matching in any other order lets paths cross, which never helps.', 'Pairing two sorted sequences index by index.'),
      N(6, 'Adds this rank\'s row distance and column distance.', 'The rook ranked i-th by row must travel to row i, and similarly for columns.', 'Two absolute differences added to moves.', 'Simulating the moves on a board is unnecessary: rooks can always be moved in an order that avoids collisions.', 'Minimum total shift of points to slots on a line.'),
      N(8, 'Returns the total number of moves.', 'All ranks are matched on both axes.', 'moves holds the full sum.', 'Nothing else is needed.', 'The end of a sort-and-match greedy.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Two sorts of n numbers cost O(n log n); the matching loop is one pass. The two sorted copies hold n numbers each (O(log n) extra if sorting in place).' },
  },
  teaching: {
    statement: 'An n × n board holds n rooks, each on its own cell. In one move you may slide a single rook one cell up, down, left or right, as long as it does not land on another rook. Find the fewest moves after which every row and every column contains exactly one rook.',
    inputFormat: 'rooks: n pairs "row column", each from 0 to n - 1, all different.',
    outputFormat: 'One number: the minimum number of moves.',
    intuition: 'A move changes only a row or only a column, so the row cost and column cost add up independently. On one axis this is "spread n points to positions 0…n-1 with least travel": the k-th smallest point should go to position k, because crossing paths never saves anything.',
    bruteForce: 'For each axis, repeatedly find the smallest unassigned coordinate by scanning all rooks and send it to the next line: O(n²).',
    optimal: 'Sort rows and columns separately and add |sorted[i] - i| over both lists: O(n log n). Because coordinates lie in 0…n-1, counting sort brings it to O(n).',
    edgeCases: ['A single rook on a 1 × 1 board needs 0 moves.', 'A board that is already peaceful needs 0 moves.', 'All rooks in one row: the row cost is 0 + 1 + … + (n - 1).', 'Collisions never force extra moves: rooks can always be moved in a safe order.'],
    mistakes: ['Matching each rook to the nearest free line greedily in input order, which can cross paths and overpay.', 'Sorting the rooks as pairs once and using that order for both axes; rows and columns need their own sorts.', 'Using the default text sort for numbers.'],
    hints: ['Can a single move change both the row and the column of a rook?', 'On one axis, with sorted coordinates, which coordinate should end up on line 0?'],
    interview: 'Point out the axis independence first, then the 1-D "points to slots" argument (an exchange argument shows sorted matching is optimal). Mention that the no-overlap rule does not change the answer and that counting sort gives O(n).',
  },
  examples: [
    { name: 'All rooks in one row', raw: { rooks: '0 0; 0 1; 0 2' }, why: 'Columns are already distinct, so only rows cost moves: 0 + 1 + 2 = 3.' },
    { name: 'A crowded corner', raw: { rooks: '3 3; 3 2; 2 3; 2 2' }, why: 'Four rooks packed in the bottom-right 2 × 2 corner must spread out on both axes: 4 row moves plus 4 column moves.' },
    { name: 'Already peaceful', raw: { rooks: '0 2; 1 0; 2 1' }, why: 'Every row and column already holds one rook, so the answer is 0.' },
    { name: 'One rook', raw: { rooks: '0 0' }, why: 'The smallest board: nothing to do.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const cells = Array.from({ length: n * n }, (_, k) => k);
    for (let k = cells.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = cells[k] ?? 0;
      cells[k] = cells[j] ?? 0;
      cells[j] = t;
    }
    return { rooks: cells.slice(0, n).map((c) => `${S(Math.floor(c / n))} ${S(c % n)}`).join('; ') };
  },
});
