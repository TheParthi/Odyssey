import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Cell = [number, number];

interface In {
  readonly height: number;
  readonly width: number;
  readonly tree: Cell;
  readonly squirrel: Cell;
  readonly nuts: Cell[];
}

const MAX_SIDE = 10;
const MAX_NUTS = 8;

const header = solveNote(
  'returns the fewest moves the squirrel needs to carry every nut to the tree, one nut at a time',
  'the grid size, the tree cell, the squirrel cell and the nut cells (the grid size is only checked by parse: on an open grid the distance is the row gap plus the column gap)',
  'A plain function is enough: positions in, one count out.',
  'Delivery routes with a home base, where only the first trip starts somewhere else.',
);

function cell(raw: string | undefined, field: string, h: number, w: number): Parsed<Cell> {
  const v = intList(raw, field, { min: 2, max: 2, lo: 0, hi: MAX_SIDE - 1 });
  if (!v.ok) return v;
  const [r, c] = v.input as [number, number];
  if (r >= h) return err(field, `Row ${S(r)} is outside the grid: rows run from 0 to ${S(h - 1)}.`);
  if (c >= w) return err(field, `Column ${S(c)} is outside the grid: columns run from 0 to ${S(w - 1)}.`);
  return { ok: true, input: [r, c] };
}

/** Grid steps by breadth-first search from one cell: the oracle's own distances. */
function bfs(h: number, w: number, from: Cell): number[][] {
  const dist = Array.from({ length: h }, () => Array<number>(w).fill(-1));
  const queue: Cell[] = [from];
  dist[from[0]]![from[1]] = 0;
  for (let q = 0; q < queue.length; q++) {
    const [r, c] = queue[q]!;
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nc < 0 || nr >= h || nc >= w || dist[nr]![nc] !== -1) continue;
      dist[nr]![nc] = dist[r]![c]! + 1;
      queue.push([nr, nc]);
    }
  }
  return dist;
}

export const squirrelSimulation = problem<In, number>({
  id: 'squirrel-simulation',
  title: 'Squirrel Simulation',
  source: restCredit(679, 'Squirrel Simulation', [
    tufPage('squirrel-simulation', 'Squirrel Simulation'),
    doocs(573, 'Squirrel Simulation'),
    leetcode('squirrel-simulation', 573, 'Squirrel Simulation'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0679'],
  fields: [
    { name: 'height', label: 'Rows (height)', hint: `A whole number from 1 to ${S(MAX_SIDE)}.` },
    { name: 'width', label: 'Columns (width)', hint: `A whole number from 1 to ${S(MAX_SIDE)}.` },
    { name: 'tree', label: 'Tree cell', hint: 'Row and column, counted from 0, e.g. 2, 3.' },
    { name: 'squirrel', label: 'Squirrel cell', hint: 'Row and column, counted from 0, e.g. 0, 0.' },
    { name: 'nuts', label: 'Nut cells', hint: `1 to ${S(MAX_NUTS)} cells as "row col", separated by semicolons, e.g. 1 1; 4 0.` },
  ],
  limits: `Grid up to ${S(MAX_SIDE)} × ${S(MAX_SIDE)}; 1 to ${S(MAX_NUTS)} nuts. (The original allows a 100 × 100 grid and up to 5000 nuts; a small grid keeps every trip visible.) Cells may share a square.`,
  parse(raw): Parsed<In> {
    const h = intValue(raw['height'], 'height', 1, MAX_SIDE);
    if (!h.ok) return h;
    const w = intValue(raw['width'], 'width', 1, MAX_SIDE);
    if (!w.ok) return w;
    const tree = cell(raw['tree'], 'tree', h.input, w.input);
    if (!tree.ok) return tree;
    const squirrel = cell(raw['squirrel'], 'squirrel', h.input, w.input);
    if (!squirrel.ok) return squirrel;
    const parts = (raw['nuts'] ?? '').split(/[;\n]/).map((p) => p.trim()).filter((p) => p.length > 0);
    if (parts.length === 0) return err('nuts', 'Enter at least one nut cell as "row col".');
    if (parts.length > MAX_NUTS) return err('nuts', `${S(parts.length)} nuts is over the limit of ${S(MAX_NUTS)}.`);
    const nuts: Cell[] = [];
    for (const p of parts) {
      const c = cell(p, 'nuts', h.input, w.input);
      if (!c.ok) return c;
      nuts.push(c.input);
    }
    return { ok: true, input: { height: h.input, width: w.input, tree: tree.input, squirrel: squirrel.input, nuts } };
  },
  oracle({ height, width, tree, squirrel, nuts }) {
    const fromTree = bfs(height, width, tree);
    const fromSquirrel = bfs(height, width, squirrel);
    let best = Number.POSITIVE_INFINITY;
    for (let f = 0; f < nuts.length; f++) {
      let moves = 0;
      nuts.forEach(([r, c], k) => {
        moves += k === f ? fromSquirrel[r]![c]! + fromTree[r]![c]! : 2 * fromTree[r]![c]!;
      });
      best = Math.min(best, moves);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const cells = Array.from({ length: input.height }, () => Array<string>(input.width).fill(''));
    const tones = Array.from({ length: input.height }, () => Array<'plain' | 'on' | 'done' | 'muted'>(input.width).fill('plain'));
    input.nuts.forEach(([r, c], k) => {
      const row = cells[r]!;
      row[c] = row[c] === '' ? `n${S(k)}` : `${row[c]!},n${S(k)}`;
    });
    const [tr, tc] = input.tree;
    cells[tr]![tc] = cells[tr]![tc] === '' ? 'T' : `T,${cells[tr]![tc]!}`;
    const [sr, sc] = input.squirrel;
    cells[sr]![sc] = cells[sr]![sc] === '' ? 'S' : `S,${cells[sr]![sc]!}`;
    tones[tr]![tc] = 'done';
    tones[sr]![sc] = 'muted';
    let current: [number, number] | null = null;
    for (const name of ['first', 'j', 'i']) {
      const k = v[name];
      if (typeof k === 'number' && k >= 0 && k < input.nuts.length) {
        const [r, c] = input.nuts[k]!;
        tones[r]![c] = 'on';
        if (name !== 'first' || current === null) current = [r, c];
      }
    }
    return gridViz(cells, { tones, current, depsLabel: 'T = tree, S = squirrel, nK = nut K' });
  },
  brute: {
    name: 'Try every nut as the first one',
    idea: 'Only the first trip starts at the squirrel; every later trip starts and ends at the tree. So try each nut as the first: the squirrel walks to it, then to the tree, and every other nut costs a round trip from the tree. Keep the smallest total.',
    watch: ['first', 'j', 'total', 'best'],
    listing: `function solve({ height, width, tree, squirrel, nuts }) {
  let best = Infinity;
  let first = 0;
  let j = 0;
  let total = 0;
  for (first = 0; first < nuts.length; first++) {
    total = Math.abs(squirrel[0] - nuts[first][0]) + Math.abs(squirrel[1] - nuts[first][1]);
    total += Math.abs(nuts[first][0] - tree[0]) + Math.abs(nuts[first][1] - tree[1]);
    for (j = 0; j < nuts.length; j++) {
      if (j !== first) {
        total += 2 * (Math.abs(nuts[j][0] - tree[0]) + Math.abs(nuts[j][1] - tree[1]));
      }
    }
    best = Math.min(best, total);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at Infinity, so any real plan is smaller.', 'The loop keeps the cheapest plan seen, and the first one must replace the start value.', 'Infinity is larger than every finite number of moves.', 'Starting from the first plan\'s cost would need that plan computed outside the loop.', 'A running minimum with a sentinel start.'),
      N(3, 'Declares first, the index of the nut picked up first.', 'Declaring the loop counters up front keeps them readable in every step.', 'It starts at 0; the loop sets it again.', 'Declaring it inside the for header hides it once the loop ends.', 'Loops whose counters are shown in a trace.'),
      N(4, 'Declares j, the index of the nut being added to the plan.', 'The inner loop walks every nut for the chosen first nut.', 'It starts at 0; the inner loop resets it.', 'A for…of loop would hide the index needed to skip the first nut.', 'Nested loops with shown counters.'),
      N(5, 'Declares total, the moves of the plan being built.', 'Each choice of first nut gets its own total, rebuilt from scratch.', 'A plain number, overwritten at the start of each plan.', 'Using a separate variable per part would add names without adding meaning.', 'Accumulating the cost of one candidate.'),
      N(6, 'Picks each nut in turn as the first one collected.', 'The first trip is the only one that does not start at the tree, so it decides the answer.', 'first runs over every nut index.', 'Trying every full order of nuts would be n! plans for the same answer.', 'Trying each candidate for one special choice.'),
      N(7, 'Counts the squirrel\'s walk to the first nut.', 'On an open grid the fewest moves is the row gap plus the column gap.', 'Math.abs of the row difference plus of the column difference.', 'A breadth-first search gives the same number but needs a queue.', 'Manhattan distance on a grid with four-way moves.'),
      N(8, 'Adds the walk from the first nut to the tree.', 'The squirrel must carry that nut home before fetching another.', 'Another Manhattan distance, added with +=.', 'Folding lines 7 and 8 into one long line is harder to read.', 'Adding the legs of a route.'),
      N(9, 'Walks over every nut to add its trip.', 'Every other nut costs a full trip out from the tree and back.', 'j runs over all indices; the first nut is skipped below.', 'Summing all round trips once, outside the loop, is the key to the fast version.', 'Adding the fixed part of each plan.'),
      N(10, 'Skips the nut that was already collected first.', 'Its trip was already counted from the squirrel, not from the tree.', 'Compares j with first.', 'Subtracting its round trip afterwards gives the same total.', 'Excluding the special element in a sum.'),
      N(11, 'Adds a round trip from the tree to nut j and back.', 'The squirrel carries one nut at a time, so each later nut costs there and back.', 'Twice the Manhattan distance between nut j and the tree.', 'Counting the two legs separately would just double the line count.', 'Round trips from a fixed base.'),
      N(14, 'Keeps the cheaper of best and this plan.', 'The answer is the cheapest plan over all choices of first nut.', 'Math.min returns the smaller value.', 'An if (total < best) best = total is the same.', 'Updating a running minimum.'),
      N(16, 'Returns the fewest moves found.', 'Every nut has been tried as the first, so best is the minimum.', 'best now holds the smallest total.', 'Returning the index of the best first nut would answer a different question.', 'The end of a try-every-candidate search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n choices of first nut, all n nuts are summed again; only a few counters are stored.' },
  },
  optimal: {
    name: 'All round trips, minus the best saving',
    idea: 'If every nut were fetched from the tree, the cost would be twice the sum of tree-to-nut distances. Starting at the squirrel changes only the first trip: it saves (tree to nut) minus (squirrel to nut). One pass sums the round trips and keeps the largest saving, which may be negative.',
    watch: ['i', 'toTree', 'toSquirrel', 'total', 'gain'],
    listing: `function solve({ height, width, tree, squirrel, nuts }) {
  let total = 0;
  let gain = -Infinity;
  let toTree = 0;
  let toSquirrel = 0;
  let i = 0;
  for (i = 0; i < nuts.length; i++) {
    toTree = Math.abs(nuts[i][0] - tree[0]) + Math.abs(nuts[i][1] - tree[1]);
    toSquirrel = Math.abs(nuts[i][0] - squirrel[0]) + Math.abs(nuts[i][1] - squirrel[1]);
    total += 2 * toTree;
    gain = Math.max(gain, toTree - toSquirrel);
  }
  return total - gain;
}`,
    notes: [
      header,
      N(2, 'Starts total, the cost if every nut were a round trip from the tree.', 'That simple total is then corrected for the one trip that starts at the squirrel.', 'It grows by twice each nut\'s distance to the tree.', 'Computing each plan separately, as the brute force does, repeats this sum n times.', 'Separating a fixed cost from a single correction.'),
      N(3, 'Starts gain, the best saving from the first trip, at minus Infinity.', 'The saving can be negative when the squirrel is far from every nut, so 0 is not a safe start.', 'Any real saving is larger than minus Infinity.', 'Starting at 0 would wrongly allow "no saving", but one nut must be first.', 'A running maximum that may stay negative.'),
      N(4, 'Declares toTree, the current nut\'s distance to the tree.', 'Declared before the loop so it is visible at every step.', 'It is overwritten for each nut.', 'A const inside the loop is tidier in real code but hides it between passes.', 'Loop temporaries shown in a trace.'),
      N(5, 'Declares toSquirrel, the current nut\'s distance to the squirrel.', 'It is needed to measure how much starting at the squirrel saves.', 'It is overwritten for each nut.', 'Computing it inside the Math.max call makes the line hard to follow.', 'Loop temporaries shown in a trace.'),
      N(6, 'Declares i, the index of the nut being looked at.', 'Declared up front so the panel can show it throughout.', 'The for loop sets it from 0.', 'for…of would work but hides which nut is current.', 'Loop counters shown in a trace.'),
      N(7, 'Visits each nut once.', 'Both the round-trip sum and the best saving come out of one pass.', 'i runs from 0 to the last nut.', 'Two separate passes would give the same answer with more code.', 'Single-pass sum-and-best scans.'),
      N(8, 'Measures this nut\'s distance to the tree.', 'A round trip from the tree costs twice this.', 'Row gap plus column gap on an open grid.', 'Breadth-first search gives the same number on a grid with no walls.', 'Manhattan distance with four-way moves.'),
      N(9, 'Measures this nut\'s distance to the squirrel.', 'If this nut goes first, the squirrel walks this far instead of the tree-side leg.', 'Row gap plus column gap from the squirrel\'s cell.', 'Storing all distances in arrays first would cost O(n) memory.', 'Manhattan distance with four-way moves.'),
      N(10, 'Adds this nut\'s round trip to the total.', 'Every nut is carried home from its cell to the tree once.', 'Twice toTree is out-and-back from the tree.', 'Adding it only for non-first nuts needs the first nut known in advance.', 'Summing the fixed part of the cost.'),
      N(11, 'Keeps the largest saving from starting at this nut.', 'Going first replaces the tree-to-nut leg with the squirrel-to-nut leg.', 'Saving is toTree minus toSquirrel; Math.max keeps the best.', 'Keeping the minimum of toSquirrel alone ignores how far that nut is from the tree.', 'Choosing the single best exception greedily.'),
      N(13, 'Returns the round trips minus the best saving.', 'Every plan costs total minus its first nut\'s saving, so the biggest saving gives the least.', 'One subtraction of the kept maximum.', 'Adding a negative saving the other way round is an easy sign mistake.', 'Applying one best correction to a fixed total.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n nuts, a constant amount of work each; only five numbers are kept.' },
  },
  teaching: {
    statement: 'A squirrel stands on a grid with a tree and some nuts. It moves one square up, down, left or right per move and can carry only one nut at a time. Every nut must end up at the tree. Find the fewest moves needed.',
    inputFormat: 'height and width: the grid size. tree and squirrel: a row and column each. nuts: a list of cells, one per nut, as "row col" separated by semicolons.',
    outputFormat: 'One whole number: the smallest total number of moves to bring every nut to the tree.',
    intuition: 'After the first nut, the squirrel always starts from the tree, so every other nut costs a round trip: twice its distance to the tree. Only the first nut is special: the squirrel walks to it from where it stands instead of from the tree. Pick as first the nut where that swap saves the most.',
    bruteForce: 'Try each nut as the first one and add up the whole plan for it: n plans of n terms each, O(n²) time.',
    optimal: 'Sum twice every tree distance, and in the same pass keep the largest of (tree distance − squirrel distance). The answer is the sum minus that best saving: O(n) time, O(1) memory.',
    edgeCases: ['A single nut → the squirrel walks to it, then to the tree.', 'The squirrel is far from every nut, so every saving is negative; one nut must still go first.', 'The squirrel starts on the tree cell → every saving is 0 and the answer is all round trips.', 'A nut on the tree cell costs nothing as a later trip.'],
    mistakes: ['Starting the best saving at 0, which allows a "no first nut" plan that does not exist.', 'Choosing the nut nearest the squirrel as first, ignoring how far that nut is from the tree.', 'Counting the first nut\'s round trip as well as its squirrel trip.'],
    hints: ['From which cell does every trip except the first start?', 'If every nut were fetched from the tree, how much would going first for one nut change the cost?'],
    interview: 'Point out that only the first trip differs, then write the cost as a fixed sum minus one saving. Mention that the saving can be negative, so the maximum starts at minus infinity, and that distance is Manhattan because the grid has no walls.',
  },
  examples: [
    { name: 'Three nuts, one clear first choice', raw: { height: '6', width: '6', tree: '2, 3', squirrel: '5, 0', nuts: '1 1; 4 2; 0 5' }, why: 'Round trips sum to 20. Nut 1 at (4, 2) is as close to the squirrel as to the tree, so going there first saves 0; the other two would cost extra. The answer is 20.' },
    { name: 'A single nut', raw: { height: '3', width: '3', tree: '0, 0', squirrel: '2, 2', nuts: '1 1' }, why: 'The smallest case: 2 moves to the nut, 2 more to the tree.' },
    { name: 'Every saving is negative', raw: { height: '1', width: '8', tree: '0, 3', squirrel: '0, 7', nuts: '0 2; 0 4' }, why: 'The squirrel is far from both nuts; the least bad first nut is the one at column 4, giving 6.' },
    { name: 'Squirrel starts on the tree', raw: { height: '4', width: '5', tree: '1, 1', squirrel: '1, 1', nuts: '3 4; 0 0; 1 1' }, why: 'Every saving is 0, and the nut under the tree costs nothing: 10 + 4 + 0 = 14.' },
  ],
  generate(rand) {
    const h = randInt(rand, 1, MAX_SIDE);
    const w = randInt(rand, 1, MAX_SIDE);
    const at = (): string => `${S(randInt(rand, 0, h - 1))} ${S(randInt(rand, 0, w - 1))}`;
    const k = randInt(rand, 1, MAX_NUTS);
    const nuts = Array.from({ length: k }, at);
    return { height: S(h), width: S(w), tree: at(), squirrel: at(), nuts: nuts.join('; ') };
  },
});
