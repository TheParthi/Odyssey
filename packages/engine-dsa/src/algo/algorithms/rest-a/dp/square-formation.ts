import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const MAX_SIDE = 5;
const MAX_AREA = 12;

const header = solveNote(
  'returns the fewest straight cuts that split an a × b rectangle into squares',
  'a and b (the side lengths)',
  'A plain function; the answer for a rectangle depends only on its two sides.',
  'Cutting sheet material (glass, board, fabric) into square tiles with as few saw passes as possible.',
);

/** Fewest squares a w × h rectangle can be cut into with straight cuts, asked as yes/no questions. */
const fits = new Map<string, boolean>();
function canSplit(w: number, h: number, k: number): boolean {
  if (k < 1) return false;
  if (w === h) return true;
  const key = `${S(Math.min(w, h))}x${S(Math.max(w, h))}:${S(k)}`;
  const known = fits.get(key);
  if (known !== undefined) return known;
  let ok = false;
  for (let p = 1; p < k && !ok; p++) {
    for (let x = 1; x < w && !ok; x++) ok = canSplit(x, h, p) && canSplit(w - x, h, k - p);
    for (let y = 1; y < h && !ok; y++) ok = canSplit(w, y, p) && canSplit(w, h - y, k - p);
  }
  fits.set(key, ok);
  return ok;
}

export const squareFormation = problem<In, number>({
  id: 'square-formation',
  title: 'Square Formation',
  source: restCredit(1134, 'Square Formation', [tufPage('square-formation', 'Square Formation')]),
  family: 'dp',
  catalogueIds: ['t1134'],
  fields: [
    { name: 'a', label: 'Width a', hint: `A whole number from 1 to ${String(MAX_SIDE)}.` },
    { name: 'b', label: 'Height b', hint: `A whole number from 1 to ${String(MAX_SIDE)}; a × b must be at most ${String(MAX_AREA)}.` },
  ],
  limits: `Sides 1 to ${String(MAX_SIDE)} with a × b at most ${String(MAX_AREA)}. (The original allows sides up to 500; the brute-force recursion grows explosively, so the sizes here stay tiny.)`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, MAX_SIDE);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, MAX_SIDE);
    if (!b.ok) return b;
    if (a.input * b.input > MAX_AREA) return err('b', `${S(a.input)} × ${S(b.input)} = ${S(a.input * b.input)} is over the area limit of ${String(MAX_AREA)} here.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    let k = 1;
    while (!canSplit(a, b, k)) k++;
    return k - 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const dp = v['dp'] as number[][];
      const w = typeof v['w'] === 'number' ? v['w'] : 0;
      const h = typeof v['h'] === 'number' ? v['h'] : 0;
      const done = (r: number, c: number): boolean => r < w || (r === w && c <= h);
      const cells = Array.from({ length: input.a }, (_, r) => Array.from({ length: input.b }, (_, c) => (done(r + 1, c + 1) ? S(dp[r + 1]?.[c + 1] ?? '') : '')));
      const tones = cells.map((row, r) => row.map((_, c) => (r + 1 === w && c + 1 === h ? ('on' as const) : done(r + 1, c + 1) ? ('done' as const) : ('plain' as const))));
      const deps: Array<readonly [number, number]> = [];
      if (typeof v['x'] === 'number' && w > 0 && h > 0) deps.push([v['x'] - 1, h - 1], [w - v['x'] - 1, h - 1]);
      else if (typeof v['y'] === 'number' && w > 0 && h > 0) deps.push([w - 1, v['y'] - 1], [w - 1, h - v['y'] - 1]);
      return gridViz(cells, {
        tones,
        current: w > 0 && h > 0 ? [w - 1, h - 1] : null,
        deps: deps.filter(([r, c]) => r >= 0 && c >= 0),
        depsLabel: 'the two pieces of this cut',
        rowLabels: cells.map((_, r) => `w=${S(r + 1)}`),
        colLabels: (cells[0] ?? []).map((_, c) => `h=${S(c + 1)}`),
      });
    }
    const w = typeof v['w'] === 'number' ? v['w'] : input.a;
    const h = typeof v['h'] === 'number' ? v['h'] : input.b;
    const x = typeof v['x'] === 'number' ? v['x'] : null;
    const y = typeof v['y'] === 'number' ? v['y'] : null;
    const cells = Array.from({ length: input.a }, (_, r) => Array.from({ length: input.b }, (_, c) => (r < w && c < h ? ((x !== null && r < x) || (y !== null && c < y) ? '1' : '2') : '')));
    const tones = cells.map((row, r) => row.map((t, c) => (t === '' ? ('muted' as const) : t === '1' ? ('on' as const) : r < w && c < h ? ('done' as const) : ('plain' as const))));
    return gridViz(cells, { tones, depsLabel: 'the piece being cut (1 = first part)' });
  },
  brute: {
    name: 'Try every first cut, recursively',
    idea: 'A square needs no cut. Otherwise the first cut is a vertical cut at some x or a horizontal cut at some y, and each of the two pieces is then solved the same way. Cuts past the middle give the same two pieces as cuts before it, so only the first half is tried. Without memory, the same pieces are solved again and again.',
    watch: ['w', 'h', 'best', 'x', 'y'],
    listing: `function solve({ a, b }) {
  function cuts(w, h) {
    if (w === h) {
      return 0;
    }
    let best = w * h;
    for (let x = 1; 2 * x <= w; x++) {
      best = Math.min(best, 1 + cuts(x, h) + cuts(w - x, h));
    }
    for (let y = 1; 2 * y <= h; y++) {
      best = Math.min(best, 1 + cuts(w, y) + cuts(w, h - y));
    }
    return best;
  }
  return cuts(a, b);
}`,
    notes: [
      header,
      N(2, 'Defines cuts(w, h): the fewest cuts that turn a w × h piece into squares.', 'Every piece after a cut is again a rectangle, so the same question repeats.', 'A recursive function of the two side lengths.', 'Passing the whole set of pieces around would be far more complicated.', 'Breaking a problem into smaller copies of itself.'),
      N(3, 'Checks whether the piece is already a square.', 'A square needs no more cuts.', 'Equal sides means square.', 'Checking w === 1 or h === 1 alone would miss bigger squares.', 'The base case of the recursion.'),
      N(4, 'Returns 0 cuts for a square.', 'Nothing remains to be cut.', 'Ends this call at once.', 'Returning 1 would count the square itself, not cuts.', 'Answering a base case.'),
      N(6, 'Starts best at w × h, more than any real answer.', 'Cutting into 1 × 1 squares takes w × h - 1 cuts, so w × h is a safe "not found yet".', 'Any first cut found will beat it.', 'Infinity also works but prints less clearly.', 'A running minimum with a safe upper bound.'),
      N(7, 'Tries a vertical cut x units from the left edge.', 'The first cut must go somewhere; each place is tried.', 'x stops at half the width: a cut at w - x gives the same two pieces.', 'Trying every x up to w - 1 doubles the work for nothing.', 'Enumerating the first move of a split.'),
      N(8, 'Costs this cut: 1 plus the best for each of the two pieces.', 'After the cut, the two pieces are independent problems.', 'Two recursive calls, then keep the smaller total.', 'Caching each (w, h) answer would stop repeat work; that is the table approach.', 'Splitting into independent subproblems.'),
      N(10, 'Tries a horizontal cut y units from the top edge.', 'Cuts along the other direction may be better.', 'y also stops at half the height, by the same mirror argument.', 'Swapping w and h and reusing the vertical loop also works.', 'Enumerating the other kind of first move.'),
      N(11, 'Costs this horizontal cut and keeps the smaller total.', 'Pieces w × y and w × (h - y) are solved independently.', 'Same pattern as the vertical cut.', 'A shared helper for both directions would save a line.', 'Taking the minimum over all choices.'),
      N(13, 'Returns the fewest cuts for this piece.', 'Every first cut has been tried.', 'best holds the minimum.', 'Returning the cut itself too would let you print the plan.', 'Finishing a minimum-over-choices recursion.'),
      N(15, 'Solves the whole a × b rectangle.', 'That is the question asked.', 'One call starts the recursion.', 'Swapping a and b gives the same answer.', 'Launching a recursive search.'),
    ],
    complexity: { time: 'O(c^(a + b)) for some c > 1', space: 'O(a + b)', reason: 'Each call branches into up to a + b pairs of calls with no memory, so the call count grows explosively; the recursion depth is at most a + b.' },
  },
  optimal: {
    name: 'Table over all smaller rectangles',
    idea: 'Fill dp[w][h], the fewest cuts for a w × h rectangle, for every w up to a and h up to b, smaller sides first. A square costs 0; any other rectangle tries every vertical and horizontal first cut, whose two pieces are smaller and already in the table.',
    watch: ['dp', 'w', 'h', 'best', 'x', 'y'],
    listing: `function solve({ a, b }) {
  const dp = Array.from({ length: a + 1 }, () => Array(b + 1).fill(0));
  for (let w = 1; w <= a; w++) {
    for (let h = 1; h <= b; h++) {
      if (w === h) {
        continue;
      }
      let best = w * h;
      for (let x = 1; x < w; x++) {
        best = Math.min(best, 1 + dp[x][h] + dp[w - x][h]);
      }
      for (let y = 1; y < h; y++) {
        best = Math.min(best, 1 + dp[w][y] + dp[w][h - y]);
      }
      dp[w][h] = best;
    }
  }
  return dp[a][b];
}`,
    notes: [
      header,
      N(2, 'Creates dp, an (a + 1) × (b + 1) table of zeros.', 'dp[w][h] will hold the fewest cuts for a w × h rectangle.', 'Array.from builds separate rows; index 0 is unused padding.', 'A Map keyed by "w,h" also works, with more overhead.', 'The table of a 2-D dynamic programme.'),
      N(3, 'Picks the width w of the rectangle to solve.', 'Every piece of a cut has width at most w, so narrower ones are ready.', 'w runs from 1 to a.', 'Any order that solves smaller pieces first is fine.', 'The outer loop of a bottom-up table.'),
      N(4, 'Picks the height h.', 'Pieces of a horizontal cut have smaller h and the same w, already filled.', 'h runs from 1 to b.', 'Filling by area would also respect the dependencies.', 'The inner loop of a bottom-up table.'),
      N(5, 'Checks whether w × h is a square.', 'A square needs no cuts; its cell stays 0.', 'Equal sides means square.', 'Setting dp[w][h] = 0 explicitly does the same.', 'Handling the base case inside the table.'),
      N(6, 'Skips to the next cell.', 'The 0 already stored is the right answer.', 'continue jumps to the next h.', 'An else block around the rest would do the same.', 'Leaving base cells untouched.'),
      N(8, 'Starts best at w × h, above any real answer.', 'w × h - 1 cuts into unit squares always works, so this is a safe start.', 'The first cut tried replaces it.', 'Infinity works too but prints less clearly.', 'A running minimum with a safe bound.'),
      N(9, 'Tries a vertical cut at every x from 1 to w - 1.', 'The first cut can be in any place.', 'All x are tried; mirroring could halve it, but the table is cheap.', 'Looping only to w / 2 saves half the reads.', 'Enumerating the choices of a DP cell.'),
      N(10, 'Costs the vertical cut from the two pieces already in the table.', 'Pieces x × h and (w - x) × h are narrower and already solved.', '1 for this cut plus both table entries; keep the minimum.', 'The recursion recomputed these pieces every time.', 'The transition of the DP.'),
      N(12, 'Tries a horizontal cut at every y from 1 to h - 1.', 'Cuts along the other direction may be cheaper.', 'All y are tried.', 'Using the symmetry dp[w][h] = dp[h][w] could skip some cells.', 'Enumerating the second kind of choice.'),
      N(13, 'Costs the horizontal cut from the table.', 'Pieces w × y and w × (h - y) have smaller height and are solved.', '1 plus both entries; keep the minimum.', 'Same as the vertical case with the roles swapped.', 'The second transition of the DP.'),
      N(15, 'Stores the best answer for w × h.', 'Larger rectangles will read it when one of their pieces is w × h.', 'A plain assignment into the table.', 'Storing the best cut as well would let you rebuild the plan.', 'Saving a solved subproblem.'),
      N(18, 'Returns the answer for the whole a × b rectangle.', 'Every cell up to (a, b) has been filled.', 'dp[a][b] is the last cell of the table.', 'Returning the table itself would answer many sizes at once.', 'Reading the result of a bottom-up DP.'),
    ],
    complexity: { time: 'O(a · b · (a + b))', space: 'O(a · b)', reason: 'Each of the a × b cells tries a - 1 + b - 1 cuts with O(1) work each; the table has one cell per rectangle size.' },
  },
  teaching: {
    statement: 'A rectangle has whole-number sides a and b. One move cuts a piece into two smaller rectangles with a straight cut along a grid line, so all sides stay whole numbers. Find the fewest moves that leave only squares.',
    inputFormat: 'a and b: the two side lengths, positive whole numbers.',
    outputFormat: 'One number: the fewest cuts.',
    intuition: 'After the first cut the two pieces never interact again, so the best total is 1 + best(piece one) + best(piece two), minimised over every first cut. The answer depends only on the rectangle\'s size, and there are only a × b sizes, so store each one.',
    bruteForce: 'Recursively try every first cut and solve both pieces the same way, with no memory: correct, but the number of calls explodes even for sides around 6.',
    optimal: 'Fill a table dp[w][h] for all w ≤ a and h ≤ b in increasing order, each cell trying every cut: O(a · b · (a + b)) time, about 250 million simple steps for 500 × 500, and O(a · b) memory.',
    edgeCases: ['a = b → already a square: 0 cuts.', 'a = 1 or b = 1 → a strip of unit squares: (longer side - 1) cuts.', 'One side a multiple of the other (2 × 4) → cut straight into equal squares.', 'Greedy "cut off the biggest square" is not always optimal for larger sizes, so do not trust it.'],
    mistakes: ['Cutting off the largest square greedily, which fails on some larger rectangles.', 'Filling the table in an order where a piece is read before it is solved.', 'Forgetting horizontal cuts (or vertical ones).'],
    hints: ['After the first cut, do the two pieces affect each other?', 'How many different rectangle sizes can ever appear as pieces?'],
    interview: 'Define the state (w, h) and the transition clearly. Point out the symmetry dp[w][h] = dp[h][w] and that only half the cut positions are needed, which cut the constant without changing the order.',
  },
  examples: [
    { name: 'Three by two', raw: { a: '3', b: '2' }, why: 'Both cut directions get tried; cutting off a 2 × 2 square leaves a 1 × 2 strip, 2 cuts in all.' },
    { name: 'Already a square', raw: { a: '3', b: '3' }, why: 'No cut is needed: the base case answers at once.' },
    { name: 'A thin strip', raw: { a: '1', b: '5' }, why: 'Only horizontal cuts are possible; four cuts make five unit squares.' },
    { name: 'Two equal squares', raw: { a: '4', b: '2' }, why: 'One cut down the middle gives two 2 × 2 squares.' },
  ],
  generate(rand) {
    const a = randInt(rand, 1, MAX_SIDE);
    const b = randInt(rand, 1, Math.min(MAX_SIDE, Math.floor(MAX_AREA / a)));
    return rand() < 0.5 ? { a: S(a), b: S(b) } : { a: S(b), b: S(a) };
  },
});
