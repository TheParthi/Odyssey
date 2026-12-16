import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly height: number;
  readonly width: number;
  readonly bricks: number[];
}

const MAX_H = 3;
const MAX_W = 5;
const MAX_B = 3;
const MAX_LEN = 6;

const header = solveNote(
  'returns how many sturdy walls of the given height and width can be built from the brick lengths (modulo 10^9 + 7)',
  'height, width and bricks (the allowed brick lengths)',
  'A plain function; two inner helpers do the recursive work.',
  'Counting layouts with a "no lined-up seams" rule: brick walls, tiling floors, staggered shelving.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);
const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const seams = (mask: number, width: number): string => {
  const at = Array.from({ length: Math.max(0, width - 1) }, (_, k) => k + 1).filter((p) => (mask >> p) & 1);
  return at.length === 0 ? 'no seams' : `seams at ${at.join(', ')}`;
};

function bitsPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const rows = nums(v['rows']).map((m, k) => ({ label: `row pattern ${S(k)}: ${seams(m, input.width)}`, value: m }));
  let hot: number | null = null;
  const mask = num(v['mask']);
  const below = num(v['below']);
  const row = num(v['row']);
  if (typeof v['pos'] === 'number' && mask >= 0) {
    rows.push({ label: `being built, ${S(v['pos'])} cells laid`, value: mask });
    hot = rows.length - 1;
  } else if (typeof v['level'] === 'number' && below >= 0) {
    rows.push({ label: `row below (level ${S(v['level'])})`, value: below });
    if (row >= 0) {
      rows.push({ label: 'row being tried', value: row });
      hot = rows.length - 1;
    }
  }
  return { kind: 'bits', width: input.width + 1, rows, hot };
}

function dpPic(v: Readonly<Record<string, unknown>>, input: In, line: number): Viz {
  if (line < 21) return bitsPic(v, input);
  const inLevel = line >= 23 && line <= 30;
  const values = inLevel ? nums(v['next']) : nums(v['ways']);
  const marks: Record<string, number> = {};
  const c = num(v['c']);
  if (inLevel && c >= 0 && c < values.length) marks['c'] = c;
  return arrayViz(values, { marks, highlight: Object.values(marks) });
}

export const numberOfWaysToBuildSturdyBrickWall = problem<In, number>({
  id: 'number-of-ways-to-build-sturdy-brick-wall',
  title: 'Number of Ways to Build Sturdy Brick Wall',
  source: restCredit(273, 'Number of Ways to Build Sturdy Brick Wall', [
    tufPage('number-of-ways-to-build-sturdy-brick-wall', 'Number of Ways to Build Sturdy Brick Wall'),
    doocs(2184, 'Number of Ways to Build Sturdy Brick Wall'),
    leetcode('number-of-ways-to-build-sturdy-brick-wall', 2184, 'Number of Ways to Build Sturdy Brick Wall'),
  ]),
  family: 'dp',
  catalogueIds: ['t0273'],
  fields: [
    { name: 'height', label: 'Height', hint: `Number of rows, 1 to ${S(MAX_H)}.` },
    { name: 'width', label: 'Width', hint: `Cells per row, 1 to ${S(MAX_W)}.` },
    { name: 'bricks', label: 'Brick lengths', hint: `1 to ${S(MAX_B)} different lengths from 1 to ${S(MAX_LEN)}, separated by commas. Every length can be used any number of times.` },
  ],
  limits: `Height 1–${S(MAX_H)}, width 1–${S(MAX_W)}, 1–${S(MAX_B)} different brick lengths from 1 to ${S(MAX_LEN)}. (The original allows height 100, width 10 and 10 lengths up to 10; these sizes keep the brute-force stacking under the step budget.)`,
  parse(raw): Parsed<In> {
    const h = intValue(raw['height'], 'height', 1, MAX_H);
    if (!h.ok) return h;
    const w = intValue(raw['width'], 'width', 1, MAX_W);
    if (!w.ok) return w;
    const b = intList(raw['bricks'], 'bricks', { min: 1, max: MAX_B, lo: 1, hi: MAX_LEN });
    if (!b.ok) return b;
    if (new Set(b.input).size !== b.input.length) return err('bricks', 'A length is listed twice; the brick lengths must all be different.');
    return { ok: true, input: { height: h.input, width: w.input, bricks: b.input } };
  },
  oracle({ height, width, bricks }) {
    const allowed = new Set(bricks);
    const patterns: number[] = [];
    for (let cut = 0; cut < 1 << (width - 1); cut++) {
      let last = 0;
      let ok = true;
      for (let p = 1; p <= width; p++) {
        if (p === width || (cut >> (p - 1)) & 1) {
          if (!allowed.has(p - last)) ok = false;
          last = p;
        }
      }
      if (ok) patterns.push(cut);
    }
    const memo = new Map<string, number>();
    const count = (left: number, prev: number): number => {
      if (left === 0) return 1;
      const key = `${S(left)}|${S(prev)}`;
      const hit = memo.get(key);
      if (hit !== undefined) return hit;
      let total = 0;
      for (const p of patterns) if (prev < 0 || (p & prev) === 0) total = (total + count(left - 1, p)) % 1000000007;
      memo.set(key, total);
      return total;
    };
    return count(height, -1);
  },
  format: (o) => S(o),
  pic: bitsPic,
  brute: {
    name: 'List every row, then try every stack of rows',
    idea: 'First list every way to fill one row, recording where its seams fall as a bitmask. Then build the wall level by level, trying every row on top of the one below and keeping only rows whose seams never line up with it. Every valid wall is reached one by one, so the work grows with the number of walls.',
    watch: ['rows', 'pos', 'mask', 'b', 'level', 'below', 'row', 'ways'],
    listing: `function solve({ height, width, bricks }) {
  const rows = [];
  function build(pos, mask) {
    if (pos === width) {
      rows.push(mask);
      return;
    }
    for (const b of bricks) {
      if (pos + b <= width) {
        build(pos + b, pos + b < width ? mask | (1 << (pos + b)) : mask);
      }
    }
  }
  function stack(level, below) {
    if (level === height) {
      return 1;
    }
    let ways = 0;
    for (const row of rows) {
      if ((row & below) === 0) {
        ways += stack(level + 1, row);
      }
    }
    return ways;
  }
  build(0, 0);
  return stack(0, 0);
}`,
    notes: [
      header,
      N(2, 'Starts the list of possible rows, empty.', 'Every row of the wall must be one of these patterns.', 'Each entry is a seam bitmask: bit p set means a seam p cells from the left.', 'Storing the brick sequence would make seam comparisons slower.', 'Precomputing the states of a row-by-row DP.'),
      N(3, 'Defines build(pos, mask): lay bricks from cell pos on, with the seams so far in mask.', 'Every way to fill the row is a sequence of brick choices.', 'Each call tries every brick that still fits.', 'Looping over all 2^(width − 1) seam masks and checking each also works.', 'Enumerating compositions of a number with allowed parts.'),
      N(4, 'Checks whether the row is exactly full.', 'A full row is one finished pattern.', 'Compares pos with width.', 'Overshooting is prevented before the call, so == is enough.', 'The base case of a filling recursion.'),
      N(5, 'Records this row\'s seam pattern.', 'It is one valid way to fill a row.', 'push appends mask to rows.', 'Counting patterns alone would lose the seams needed later.', 'Collecting finished states.'),
      N(6, 'Ends this branch of the search.', 'The row is full; no more bricks fit.', 'A bare return with no value.', 'Letting the loop run would try bricks that overflow.', 'Leaving a recursion at its base case.'),
      N(8, 'Tries each brick length b next.', 'Any length may come next in the row.', 'for…of over bricks.', 'Order only changes the order of rows found.', 'Branching over choices.'),
      N(9, 'Checks that the brick fits in the space left.', 'A row must end exactly at the wall\'s edge.', 'Compares pos + b with width.', 'Allowing overflow and filtering later wastes calls.', 'Pruning impossible choices.'),
      N(10, 'Lays the brick and continues; adds a seam unless the brick reaches the edge.', 'The edge of the wall is not a seam, every other brick end is.', 'Sets bit pos + b when pos + b < width.', 'Recording the edge too would make every pair of rows clash.', 'Carrying state through a recursion as a bitmask.'),
      N(14, 'Defines stack(level, below): count walls from this level up, given the row below.', 'A new row is only limited by the row directly below it.', 'below is the seam mask of that row; 0 for the ground.', 'Passing the whole wall would carry state that does not matter.', 'Counting sequences with a neighbour rule.'),
      N(15, 'Checks whether all levels are built.', 'A finished wall counts once.', 'Compares level with height.', 'Counting at level height − 1 would need another loop.', 'The base case of a counting recursion.'),
      N(16, 'Counts one finished wall.', 'Every level above the ground has been filled legally.', 'Returns the count 1.', 'Returning 0 here would count nothing.', 'Base case value when counting.'),
      N(18, 'Starts this level\'s count at 0.', 'Walls from each allowed row are added up.', 'A local counter.', 'A reduce over rows would hide the steps.', 'Summing over choices.'),
      N(19, 'Tries every row pattern at this level.', 'Any pattern may go here if its seams avoid the row below.', 'for…of over rows.', 'Precomputing which rows may sit on which is what the DP does.', 'Branching over choices.'),
      N(20, 'Checks that no seam lines up with the row below.', 'A shared seam would make the wall weak.', 'AND of the two masks is 0 only when no bit is set in both.', 'Comparing seam lists element by element is slower.', 'Testing two sets for overlap with bitmasks.'),
      N(21, 'Adds the walls that can be built on top of this row.', 'Each allowed row leads to its own set of walls.', 'Calls stack for the next level with this row below.', 'Caching by (level, row) turns this into the DP.', 'Recursive counting.'),
      N(24, 'Returns the number of walls from this level up.', 'The caller adds it to its own count.', 'Returns the local total ways.', 'Returning a list of walls would grow very fast.', 'Returning a subproblem\'s count.'),
      N(26, 'Lists every possible row.', 'Both stacking and checking need the patterns first.', 'Starts at cell 0 with no seams.', 'Generating rows lazily inside stack would repeat the work at every level.', 'Precomputing states.'),
      N(27, 'Counts walls from the ground up.', 'The ground has no seams, so any row may be first.', 'Calls stack(0, 0).', 'Looping over first rows here would duplicate stack\'s loop.', 'Kicking off a counting recursion.'),
    ],
    complexity: { time: 'O(R^h)', space: 'O(R + h)', reason: 'With R possible rows, up to R choices are tried at each of the h levels. The row list holds R masks and the recursion is h deep.' },
  },
  optimal: {
    name: 'Level-by-level DP over row patterns',
    idea: 'List every row pattern as a seam bitmask. ways[k] counts the walls built so far whose top row is pattern k; at the first level every pattern counts once. Each new level adds ways[a] to next[c] for every pair of patterns a, c with no shared seam. Only the counts per top row matter, not the whole wall.',
    watch: ['rows', 'pos', 'mask', 'b', 'ways', 'next', 'level', 'a', 'c'],
    pic: dpPic,
    listing: `function solve({ height, width, bricks }) {
  const MOD = 1000000007;
  const rows = [];
  let ways = [];
  let next = [];
  let level = 0;
  let a = 0;
  let c = 0;
  function build(pos, mask) {
    if (pos === width) {
      rows.push(mask);
      return;
    }
    for (const b of bricks) {
      if (pos + b <= width) {
        build(pos + b, pos + b < width ? mask | (1 << (pos + b)) : mask);
      }
    }
  }
  build(0, 0);
  ways = rows.map(() => 1);
  for (level = 1; level < height; level++) {
    next = rows.map(() => 0);
    for (a = 0; a < rows.length; a++) {
      for (c = 0; c < rows.length; c++) {
        if ((rows[a] & rows[c]) === 0) {
          next[c] = (next[c] + ways[a]) % MOD;
        }
      }
    }
    ways = next;
  }
  return ways.reduce((s, x) => (s + x) % MOD, 0);
}`,
    notes: [
      header,
      N(2, 'Names the modulus 10^9 + 7.', 'The real counts for tall walls are huge, so the answer is asked modulo this prime.', 'Every addition below is reduced by it.', 'BigInt would keep exact counts but the problem asks for the remainder.', 'Counting problems with large answers.'),
      N(3, 'Starts the list of possible rows, empty.', 'The DP state is "which pattern is on top", so the patterns come first.', 'Each entry is a seam bitmask.', 'Storing brick sequences would make seam checks slower.', 'Precomputing the states of a row-by-row DP.'),
      N(4, 'Declares ways, the count of walls per top-row pattern.', 'It is the DP table for the current level.', 'Filled after the rows are listed.', 'A 2-D table per level would keep counts nobody reads again.', 'A rolling DP array.'),
      N(5, 'Declares next, the counts for the level being built.', 'Counts for the new level must not mix with the old ones.', 'Rebuilt every level.', 'Updating ways in place would add new counts into old ones.', 'Double-buffering a DP layer.'),
      N(6, 'Declares level, the row being added.', 'Declared once so the picture can show it.', 'The level loop assigns it.', 'A let in the loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(7, 'Declares a, the pattern of the row below.', 'Counts flow from it to compatible patterns.', 'The middle loop assigns it.', 'Same reason as level.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares c, the pattern of the new row.', 'It receives counts from compatible rows below.', 'The inner loop assigns it.', 'Same reason as level.', 'Keeping a loop variable visible for tracing.'),
      N(9, 'Defines build(pos, mask): lay bricks from cell pos on, with the seams so far in mask.', 'Every way to fill one row is a sequence of brick choices.', 'Each call tries every brick that still fits.', 'Checking all 2^(width − 1) seam masks also works.', 'Enumerating compositions of a number with allowed parts.'),
      N(10, 'Checks whether the row is exactly full.', 'A full row is one finished pattern.', 'Compares pos with width.', 'Overshooting is prevented before the call, so == is enough.', 'The base case of a filling recursion.'),
      N(11, 'Records this row\'s seam pattern.', 'It is one valid way to fill a row.', 'push appends mask to rows.', 'Counting patterns alone would lose the seams.', 'Collecting finished states.'),
      N(12, 'Ends this branch of the search.', 'The row is full; nothing more fits.', 'A bare return with no value.', 'Letting the loop run would try bricks that overflow.', 'Leaving a recursion at its base case.'),
      N(14, 'Tries each brick length b next.', 'Any length may come next in the row.', 'for…of over bricks.', 'Order only changes the order of rows found.', 'Branching over choices.'),
      N(15, 'Checks that the brick fits in the space left.', 'A row must end exactly at the edge.', 'Compares pos + b with width.', 'Allowing overflow and filtering later wastes calls.', 'Pruning impossible choices.'),
      N(16, 'Lays the brick and continues; adds a seam unless the brick reaches the edge.', 'The wall\'s edge is not a seam; every other brick end is.', 'Sets bit pos + b when pos + b < width.', 'Marking the edge too would make every pair of rows clash.', 'Carrying state through a recursion as a bitmask.'),
      N(20, 'Lists every possible row.', 'The DP needs all patterns before the first level.', 'Starts at cell 0 with no seams.', 'Reading patterns from a precomputed table only works for fixed sizes.', 'Precomputing states.'),
      N(21, 'Counts one wall per pattern for the first level.', 'On the ground any row may be laid.', 'map gives a 1 for each pattern.', 'Running the level loop from 0 with a seamless "ground" row does the same.', 'Base layer of a DP.'),
      N(22, 'Adds the remaining levels one at a time.', 'Each level depends only on the level below.', 'level runs from 1 to height − 1.', 'Matrix exponentiation of the compatibility matrix would handle huge heights faster.', 'Layer-by-layer DP.'),
      N(23, 'Starts the new level with zero walls per pattern.', 'Counts arrive only from compatible rows below.', 'map gives a 0 for each pattern.', 'fill on a new Array works too.', 'Clearing the next DP layer.'),
      N(24, 'Picks the pattern a of the row below.', 'Every pattern on top of the old wall passes its count up.', 'a runs over pattern indices.', 'Looping over the new row first gives the same totals.', 'The source loop of a DP transition.'),
      N(25, 'Picks the pattern c of the new row.', 'Each compatible c can sit on a.', 'c runs over pattern indices.', 'Precomputing each a\'s compatible list skips the failing checks.', 'The target loop of a DP transition.'),
      N(26, 'Checks that rows a and c share no seam.', 'Only then can c sit directly on a.', 'AND of the two masks is 0 when no bit is set in both.', 'Comparing seam lists is slower.', 'Testing two sets for overlap with bitmasks.'),
      N(27, 'Adds the walls topped by a to the walls topped by c.', 'Each of those walls can be extended by c.', 'Adds ways[a] and reduces modulo MOD.', 'Reducing only at the end could overflow exact integers for tall walls.', 'A DP transition with modular counting.'),
      N(31, 'Makes the new level the current one.', 'The next level is built on top of it.', 'Assigns next to ways.', 'Copying is not needed; next is rebuilt each level.', 'Rolling a DP layer forward.'),
      N(33, 'Adds the counts for every top pattern.', 'A wall may end with any row on top.', 'reduce sums the counts modulo MOD.', 'A plain loop does the same with more lines.', 'Reading the answer out of the last DP layer.'),
    ],
    complexity: { time: 'O(h · R² + R · w)', space: 'O(R)', reason: 'Each of the h − 1 levels checks every pair of the R row patterns; listing the patterns costs about R · w. The two count arrays and the pattern list hold R entries.' },
  },
  teaching: {
    statement: 'You must build a wall that is height rows tall and width cells wide. Each row is a line of bricks laid end to end, chosen from the given lengths (each length may be used any number of times, all bricks are one row tall), and every row must be exactly width long. A wall is sturdy if no two rows that touch have a seam (the place where two bricks meet) at the same position, apart from the two outer edges. Count the sturdy walls, modulo 10^9 + 7.',
    inputFormat: 'height: the number of rows. width: the length of each row. bricks: different brick lengths, separated by commas.',
    outputFormat: 'One whole number: the count of sturdy walls, modulo 1,000,000,007.',
    intuition: 'A row is fully described by where its seams are, which fits in a bitmask of width bits. Whether a new row can go on top depends only on the row directly below: their masks must not share a bit. So the count of walls only needs to remember the top row, which is a small DP over patterns.',
    bruteForce: 'List every row pattern, then recursively try every pattern at every level on top of the one below: O(R^h) walls visited one by one.',
    optimal: 'DP by levels: ways[pattern] for the current height; each level adds ways[a] into next[c] for every seam-free pair. O(h · R²) after listing the R patterns.',
    edgeCases: [
      'No combination of bricks fills a row exactly → 0 walls.',
      'Width 1 with a brick of length 1 → the single row has no seams, so it stacks on itself: 1 wall.',
      'Height 1 → every row pattern is a wall on its own.',
      'A single brick length gives at most one row (when it divides the width); if that row has seams, it cannot sit on itself, so any taller wall is impossible.',
    ],
    mistakes: [
      'Counting the wall\'s outer edges as seams, which makes every pair of rows clash.',
      'Updating the counts of the current level in place, mixing two levels.',
      'Forgetting the modulus, or applying it only at the very end.',
    ],
    hints: [
      'What is the smallest description of a row that still tells you which rows can sit on it?',
      'Does the row two levels below matter when placing a new row?',
      'How many walls of height k end with a particular top row?',
    ],
    interview: 'Enumerate rows as seam bitmasks by DFS over brick choices, precompute compatibility (mask & mask == 0), and run a DP over height with one count per top pattern: O(h · R²). Mention that R stays small (at most 2^(width − 1)) and that matrix power handles very large heights.',
  },
  examples: [
    { name: 'Two staggered rows', raw: { height: '2', width: '3', bricks: '1, 2' }, why: 'Rows are 1+1+1, 1+2 and 2+1. Only 1+2 and 2+1 avoid each other\'s seams, in either order: 2 walls.' },
    { name: 'One row, any pattern', raw: { height: '1', width: '4', bricks: '1, 3' }, why: 'With one level there is nothing to clash with: 1+1+1+1, 1+3 and 3+1 give 3 walls.' },
    { name: 'No row fits', raw: { height: '2', width: '3', bricks: '2' }, why: 'Bricks of length 2 cannot fill a width of 3 exactly, so no wall exists: 0.' },
    { name: 'Seamless single cells', raw: { height: '3', width: '1', bricks: '1' }, why: 'Each row is one brick with no seams, so rows stack freely: exactly 1 wall.' },
    { name: 'Three levels', raw: { height: '3', width: '4', bricks: '1, 2, 3' }, why: 'Seven row patterns; the DP counts the chains of three in which neighbours never share a seam.' },
  ],
  generate(rand) {
    const height = randInt(rand, 1, MAX_H);
    const width = randInt(rand, 1, MAX_W);
    const pool = Array.from({ length: MAX_LEN }, (_, i) => i + 1).sort(() => rand() - 0.5);
    const bricks = pool.slice(0, randInt(rand, 1, MAX_B));
    return { height: S(height), width: S(width), bricks: bricks.join(', ') };
  },
});
