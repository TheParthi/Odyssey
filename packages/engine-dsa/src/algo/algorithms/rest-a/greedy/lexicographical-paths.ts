import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly grid: string[];
}

const MAX_N = 5;

const header = solveNote(
  'returns the alphabetically smallest word spelled by a right/down path from the top-left to the bottom-right cell',
  'n (the side length) and grid (n rows of n capital letters)',
  'A plain function; the grid is only read, never changed.',
  'Choosing the "smallest" route label, the same idea as picking the minimal string in a decision diagram or word grid.',
);

export const lexicographicalPaths = problem<In, string>({
  id: 'lexicographical-paths',
  title: 'Lexicographical Paths',
  source: restCredit(1135, 'Lexicographical Paths', [tufPage('lexicographical-paths', 'Lexicographical Paths')]),
  family: 'greedy',
  catalogueIds: ['t1135'],
  fields: [
    { name: 'n', label: 'Size n', hint: `A whole number from 1 to ${String(MAX_N)}: the grid is n × n.` },
    { name: 'grid', label: 'Grid rows', hint: 'n rows, each n capital letters A–Z, one row per line (or separated by commas).' },
  ],
  limits: `n from 1 to ${String(MAX_N)}. (The original allows n up to 3000; the brute force lists every path, which is only possible for tiny grids.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const rows = (raw['grid'] ?? '').split(/[\s,]+/).filter((r) => r.length > 0);
    if (rows.length === 0) return err('grid', 'Enter the grid: n rows of capital letters.');
    if (rows.length !== n.input) return err('grid', `n is ${S(n.input)}, so the grid needs ${S(n.input)} rows; ${S(rows.length)} given.`);
    for (const [k, r] of rows.entries()) {
      if (!/^[A-Z]+$/.test(r)) return err('grid', `Row ${S(k + 1)} ("${r}") must contain only capital letters A–Z.`);
      if (r.length !== n.input) return err('grid', `Row ${S(k + 1)} has ${S(r.length)} letters; every row needs exactly ${S(n.input)}.`);
    }
    return { ok: true, input: { n: n.input, grid: rows } };
  },
  oracle({ n, grid }) {
    const best: string[][] = Array.from({ length: n }, () => Array<string>(n).fill(''));
    for (let r = n - 1; r >= 0; r--) {
      for (let c = n - 1; c >= 0; c--) {
        const ch = grid[r]?.[c] ?? '';
        const down = r + 1 < n ? best[r + 1]![c]! : null;
        const right = c + 1 < n ? best[r]![c + 1]! : null;
        const tail = down === null ? (right ?? '') : right === null ? down : down < right ? down : right;
        best[r]![c] = ch + tail;
      }
    }
    return best[0]![0]!;
  },
  format: (o) => o,
  pic(v, input) {
    const n = input.n;
    const cells = input.grid.map((row) => row.split(''));
    const on = new Set<string>();
    const wait = new Set<string>();
    if (typeof v['d'] === 'number') {
      const d = v['d'];
      if (Array.isArray(v['rows'])) for (const r of v['rows'] as number[]) on.add(`${S(r)},${S(d - 1 - r)}`);
      if (v['cand'] instanceof Set) for (const r of v['cand'] as Set<number>) wait.add(`${S(r)},${S(d - r)}`);
    } else if (Array.isArray(v['rows'])) {
      for (const r of v['rows'] as number[]) on.add(`${S(r)},${S(-r)}`);
    }
    const cur = typeof v['r'] === 'number' && typeof v['c'] === 'number' ? ([v['r'], v['c']] as const) : null;
    const tones = cells.map((row, r) => row.map((_, c) => (on.has(`${S(r)},${S(c)}`) ? ('on' as const) : wait.has(`${S(r)},${S(c)}`) ? ('done' as const) : ('plain' as const))));
    const deps = [...wait].map((k) => k.split(',').map(Number) as [number, number]);
    return gridViz(cells, { tones, current: cur !== null && cur[0] < n && cur[1] < n ? cur : null, deps, depsLabel: 'next cells being compared' });
  },
  brute: {
    name: 'Spell every path',
    idea: 'Walk every right/down path from the top-left corner with recursion, building the word letter by letter. When a path reaches the bottom-right corner, compare its word with the best so far. An n × n grid has C(2n - 2, n - 1) paths, so this explodes quickly.',
    watch: ['best', 'r', 'c', 'path', 's'],
    listing: `function solve({ n, grid }) {
  let best = null;
  function walk(r, c, path) {
    const s = path + grid[r][c];
    if (r === n - 1 && c === n - 1) {
      if (best === null || s < best) {
        best = s;
      }
      return;
    }
    if (r + 1 < n) {
      walk(r + 1, c, s);
    }
    if (c + 1 < n) {
      walk(r, c + 1, s);
    }
  }
  walk(0, 0, '');
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best as null: no full path has been spelled yet.', 'The first finished word must always be kept.', 'null is a clear "nothing yet" marker.', 'Starting with a word of all Zs works only if it is longer than any path word.', 'A running minimum with an empty start.'),
      N(3, 'Defines walk(r, c, path): continue from cell (r, c) with the letters so far.', 'Each call extends one path by one cell.', 'path holds the word spelled before this cell.', 'Keeping one shared array and undoing would save copies but adds lines.', 'Depth-first enumeration of grid paths.'),
      N(4, 'Adds this cell\'s letter to the word, giving s.', 'Every visited cell, the start and end included, belongs in the word.', 'String concatenation makes a new string for this branch.', 'A shared buffer would need popping after each call.', 'Building a path label as you go.'),
      N(5, 'Checks whether the walk has reached the bottom-right corner.', 'Only complete paths are compared.', 'Both coordinates are at n - 1.', 'Checking the word length 2n - 1 says the same.', 'The base case of the path search.'),
      N(6, 'Checks whether this word beats the best so far.', 'The answer is the alphabetically smallest complete word.', 'All words have the same length, so < compares them letter by letter.', 'Collecting all words and sorting them uses far more memory.', 'Keeping a running minimum of strings.'),
      N(7, 'Keeps this word as the best.', 'It is smaller than every word seen before.', 'A plain assignment.', 'Storing the path\'s cells too would let you draw it.', 'Updating a running minimum.'),
      N(9, 'Ends this finished path.', 'The corner has no further moves.', 'A bare return goes back to the caller.', 'Without it the checks below would fail anyway, but returning is clearer.', 'Leaving a base case.'),
      N(11, 'Checks whether a step down stays inside the grid.', 'Moving off the last row is not allowed.', 'r + 1 must be below n.', 'Padding the grid with sentinels avoids the check but changes the input.', 'Bounds checking a move.'),
      N(12, 'Continues the path one cell down.', 'Every path either goes down or right from here; this explores down.', 'A recursive call with r + 1 and the longer word.', 'An explicit stack works the same without recursion.', 'Branching in a path search.'),
      N(14, 'Checks whether a step right stays inside the grid.', 'Moving off the last column is not allowed.', 'c + 1 must be below n.', 'Same idea as the down check.', 'Bounds checking a move.'),
      N(15, 'Continues the path one cell right.', 'This explores every path that turns right here.', 'A recursive call with c + 1.', 'Trying right before down changes nothing in the result.', 'Branching in a path search.'),
      N(18, 'Starts the walk at the top-left cell with an empty word.', 'All paths begin there.', 'One call explores the whole tree of paths.', 'Starting from the corner and walking backwards also works.', 'Launching a recursive enumeration.'),
      N(19, 'Returns the smallest word found.', 'Every path has been spelled and compared.', 'best now holds the minimum.', 'Returning the path\'s cells would need extra tracking.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(C(2n, n) · n)', space: 'O(n)', reason: 'There are C(2n - 2, n - 1) paths and each word costs O(n) to build and compare; the recursion is 2n - 1 deep.' },
  },
  optimal: {
    name: 'Keep only the best cells, one diagonal at a time',
    idea: 'All cells k steps from the start lie on one anti-diagonal. Keep the set of cells on the current diagonal that the smallest word so far can end at. Their right and down neighbours are the candidates for the next letter; the answer takes the smallest letter among them, and only candidates holding that letter survive.',
    watch: ['rows', 'out', 'd', 'cand', 'r', 'low'],
    listing: `function solve({ n, grid }) {
  let rows = [0];
  let out = grid[0][0];
  for (let d = 1; d < 2 * n - 1; d++) {
    const cand = new Set();
    for (const r of rows) {
      if (r + 1 < n) {
        cand.add(r + 1);
      }
      if (d - r < n) {
        cand.add(r);
      }
    }
    let low = 'Z';
    for (const r of cand) {
      low = grid[r][d - r] < low ? grid[r][d - r] : low;
    }
    rows = [...cand].filter((r) => grid[r][d - r] === low);
    out += low;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts with only row 0 kept: the top-left cell.', 'On diagonal d, a cell is named by its row r; its column is d - r.', 'rows lists the kept cells by row number.', 'Storing [row, col] pairs works too but repeats information.', 'Tracking a frontier on one diagonal.'),
      N(3, 'Starts the answer with the top-left letter.', 'Every path begins with it.', 'grid[0][0] is the first letter of every word.', 'Nothing can be chosen here.', 'Initialising a greedy answer.'),
      N(4, 'Moves to diagonal d, the cells d steps from the start.', 'Each step adds exactly one letter, and a word has 2n - 1 letters.', 'd runs from 1 to 2n - 2.', 'Looping over word positions is the same thing.', 'Layer-by-layer search on a grid DAG.'),
      N(5, 'Creates cand, the rows reachable on the next diagonal.', 'Two kept cells can lead to the same cell; a set keeps it once.', 'A new Set for each diagonal.', 'A boolean array of length n works as well.', 'Collecting the next frontier without repeats.'),
      N(6, 'Takes each kept cell, by its row r.', 'Only cells the smallest word can reach are expanded.', 'for...of over the list of kept rows.', 'Expanding every cell would mix in worse words.', 'Expanding a frontier.'),
      N(7, 'Checks whether this cell can step down.', 'The cell below must be inside the grid.', 'Down keeps the column and adds one to the row, so the row must stay below n.', 'Testing r < n - 1 says the same.', 'Bounds checking a move.'),
      N(8, 'Adds the cell below as a candidate.', 'On the next diagonal it sits in row r + 1.', 'Set.add ignores a repeat.', 'An array would need a duplicate check.', 'Recording a reachable cell.'),
      N(10, 'Checks whether this cell can step right.', 'The cell to the right must be inside the grid.', 'On diagonal d it has row r and column d - r, which must be below n.', 'Tracking columns directly gives the same test.', 'Bounds checking a move.'),
      N(11, 'Adds the cell to the right as a candidate.', 'On the next diagonal it keeps row r.', 'Set.add ignores a repeat.', 'Nothing else is needed for a right move.', 'Recording a reachable cell.'),
      N(14, 'Starts low, the smallest candidate letter, at Z.', 'Every letter is Z or smaller, so the first candidate sets it.', 'A string holding one letter.', 'Starting with the first candidate\'s letter also works.', 'A running minimum over letters.'),
      N(15, 'Looks at each candidate row r.', 'The next letter of the answer is the smallest among them.', 'for...of over the set, in insertion order.', 'Sorting the candidates by letter is slower and unnecessary.', 'Scanning a frontier for its best value.'),
      N(16, 'Keeps the smaller of low and this cell\'s letter.', 'The smallest next letter is forced on the answer.', 'Single letters compare alphabetically with <.', 'Math.min does not work on strings.', 'Updating a running minimum.'),
      N(18, 'Keeps only the candidates whose letter equals low.', 'Any other cell already spells a larger word, so it can never win.', 'filter keeps rows r with grid[r][d - r] equal to low.', 'Keeping all candidates is the brute force again.', 'The greedy pruning step.'),
      N(19, 'Appends low to the answer.', 'Every optimal path has this letter at this position.', 'String concatenation; at most 2n - 1 letters.', 'An array joined at the end avoids repeated copies for large n.', 'Building the answer one position at a time.'),
      N(21, 'Returns the smallest word.', 'One letter was chosen for each diagonal.', 'out has length 2n - 1.', 'Returning the kept cells would describe the paths instead.', 'The end of a layered greedy search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the 2n - 1 diagonals has at most n cells, each handled a constant number of times; only one diagonal is stored at once.' },
  },
  teaching: {
    statement: 'An n × n grid holds a capital letter in every cell. Walk from the top-left cell to the bottom-right cell, moving only right or down, and read the letters of the cells you visit, both ends included. Among all such walks, return the word that comes first in alphabetical order.',
    inputFormat: 'n: the side length. grid: n rows, each a string of n capital letters.',
    outputFormat: 'One word of length 2n - 1: the alphabetically smallest path word.',
    intuition: 'All path words have the same length, so the smallest one is decided letter by letter: at each position, take the smallest letter any still-competitive path can reach, and drop every path that cannot. Cells k steps from the start form one diagonal, so the competitive paths are just a set of cells on that diagonal.',
    bruteForce: 'Enumerate every right/down path (C(2n - 2, n - 1) of them), spell each word and keep the smallest: exponential in n.',
    optimal: 'Sweep the anti-diagonals, keeping only cells reachable by the smallest prefix; each diagonal picks the smallest candidate letter. O(n²) time, O(n) extra memory; for n = 3000 that is nine million cells.',
    edgeCases: ['n = 1 → the word is the single letter.', 'Ties: several cells share the smallest letter; all of them must be kept, because the next letters may differ.', 'A grid of one repeated letter → every path ties and the word is that letter 2n - 1 times.'],
    mistakes: ['Choosing just one of several tied cells (a pure greedy walk), which can miss a better word later.', 'A DP that stores whole strings per cell: correct but O(n³) time and memory for big n.', 'Counting cells twice when two kept cells share a neighbour.'],
    hints: ['All path words have the same length. What decides which is smaller?', 'If two cells tie on the smallest letter, which one should you keep?'],
    interview: 'Start from the observation that equal-length strings compare position by position, then show why the frontier must keep every tied cell. Mention the O(n³) string-DP alternative and why it is too slow for n = 3000.',
  },
  examples: [
    { name: 'Tie that must be kept', raw: { n: '3', grid: 'ABZ\nBZZ\nAAA' }, why: 'Both B cells tie after A; only the lower one leads on to the bottom row of As, so a walker that keeps just one tied cell can go wrong.' },
    { name: 'One cell', raw: { n: '1', grid: 'Q' }, why: 'The smallest grid: the word is the single letter.' },
    { name: 'Down beats right', raw: { n: '2', grid: 'MT\nDK' }, why: 'Going down first spells MDK, smaller than MTK.' },
    { name: 'All letters equal', raw: { n: '3', grid: 'EEE\nEEE\nEEE' }, why: 'Every path ties, so every cell stays in the frontier.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 2) : randInt(rand, 2, rand() < 0.85 ? 4 : MAX_N);
    const letters = rand() < 0.5 ? 'ABC' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const rows = Array.from({ length: n }, () => Array.from({ length: n }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'A').join(''));
    return { n: S(n), grid: rows.join('\n') };
  },
});
