import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Point = [number, number];

interface In {
  readonly points: Point[];
  readonly k: number;
}

const header = solveNote(
  'returns the first day on which some single cell holds at least k of the virus variants',
  'points (one starting cell per variant) and k',
  'A plain function is enough; the box of candidate cells is computed on the spot.',
  'Coverage questions: the earliest time some place is reached by enough sources (signals, deliveries, spreading).',
);

const MAX_N = 6;
const MAX_C = 6;

function parsePoints(raw: string | undefined): Parsed<Point[]> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('points', 'Enter at least two points, such as 1 1; 6 1.');
  const out: Point[] = [];
  for (const [i, part] of parts.entries()) {
    const xy = part.split(/[\s,]+/);
    if (xy.length !== 2 || !xy.every((s) => /^\d+$/.test(s))) return err('points', `Point ${String(i + 1)} ("${part}") should be two whole numbers "x y".`);
    const [x, y] = xy.map(Number) as [number, number];
    if (x < 1 || x > MAX_C || y < 1 || y > MAX_C) return err('points', `Point ${String(i + 1)} (${part}) is outside 1 to ${String(MAX_C)}.`);
    out.push([x, y]);
  }
  if (out.length < 2) return err('points', 'Enter at least two points; one variant cannot meet another.');
  if (out.length > MAX_N) return err('points', `${String(out.length)} points is over the limit of ${String(MAX_N)}.`);
  return { ok: true, input: out };
}

const dist = (p: Point, x: number, y: number): number => Math.abs(p[0] - x) + Math.abs(p[1] - y);

/** The bounding box of the sources, drawn cell by cell with how many variants reach each cell by `day`. */
function boxPic(points: Point[], k: number, day: number | null, cx: number | null, cy: number | null): Viz {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const x1 = Math.max(...xs);
  const y0 = Math.min(...ys);
  const y1 = Math.max(...ys);
  const colX = Array.from({ length: x1 - x0 + 1 }, (_, j) => x0 + j);
  const rowY = Array.from({ length: y1 - y0 + 1 }, (_, r) => y0 + r);
  const cells = rowY.map((y) =>
    colX.map((x) => {
      const here = points.filter((p) => p[0] === x && p[1] === y).length;
      if (day === null) return here === 0 ? '' : `S${String(here)}`;
      return S(points.filter((p) => dist(p, x, y) <= day).length);
    }),
  );
  const tones = rowY.map((y) =>
    colX.map((x) => {
      if (x === cx && y === cy) return 'on' as const;
      if (day !== null && points.filter((p) => dist(p, x, y) <= day).length >= k) return 'done' as const;
      if (points.some((p) => p[0] === x && p[1] === y)) return 'muted' as const;
      return 'plain' as const;
    }),
  );
  const current: readonly [number, number] | null = cx !== null && cy !== null && cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1 ? [cy - y0, cx - x0] : null;
  return gridViz(cells, {
    rowLabels: rowY.map((y) => `y=${String(y)}`),
    colLabels: colX.map((x) => `x=${String(x)}`),
    tones,
    current,
    depsLabel: day === null ? 'S = sources starting in the cell' : `variants reaching each cell by day ${String(day)}`,
  });
}

const numOr = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const minimumTimeForKVirusVariantsToSpread = problem<In, number>({
  id: 'minimum-time-for-k-virus-variants-to-spread',
  title: 'Minimum Time For K Virus Variants to Spread',
  source: restCredit(1016, 'Minimum Time For K Virus Variants to Spread', [
    tufPage('minimum-time-for-k-virus-variants-to-spread', 'Minimum Time For K Virus Variants to Spread'),
    doocs(1956, 'Minimum Time For K Virus Variants to Spread'),
    leetcode('minimum-time-for-k-virus-variants-to-spread', 1956, 'Minimum Time For K Virus Variants to Spread'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1016'],
  fields: [
    { name: 'points', label: 'Starting cells', hint: `2 to ${String(MAX_N)} points "x y", separated by semicolons; each coordinate 1 to ${String(MAX_C)}. Example: 1 1; 6 1; 3 4.` },
    { name: 'k', label: 'Variants needed k', hint: 'A whole number from 2 up to the number of points.' },
  ],
  limits: `2–${String(MAX_N)} points with coordinates 1–${String(MAX_C)}; 2 ≤ k ≤ number of points. (The original allows 50 points with coordinates up to 100; the small box keeps every cell visible.)`,
  parse(raw): Parsed<In> {
    const p = parsePoints(raw['points']);
    if (!p.ok) return p;
    const k = intValue(raw['k'], 'k', 2, p.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { points: p.input, k: k.input } };
  },
  oracle({ points, k }) {
    let best = Infinity;
    for (let x = 1; x <= MAX_C; x++) {
      for (let y = 1; y <= MAX_C; y++) {
        const d = points.map((p) => dist(p, x, y)).sort((a, b) => a - b);
        best = Math.min(best, d[k - 1] ?? Infinity);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    return boxPic(input.points, input.k, numOr(v['mid']), numOr(v['x']), numOr(v['y']));
  },
  brute: {
    name: 'Try day 0, day 1, day 2, … and scan every cell',
    idea: 'After t days a variant covers every cell within walking (Manhattan) distance t of its start. Try t = 0, 1, 2, … in turn; for each, scan every cell of the box around the sources and count the variants that reach it. The first t with a cell reaching k is the answer. Correct, but every day before the answer costs a full scan.',
    watch: ['x0', 'x1', 'y0', 'y1', 't', 'x', 'y', 'c'],
    pic(v, input) {
      return boxPic(input.points, input.k, numOr(v['t']), numOr(v['x']), numOr(v['y']));
    },
    listing: `function solve({ points, k }) {
  const x0 = Math.min(...points.map((p) => p[0]));
  const x1 = Math.max(...points.map((p) => p[0]));
  const y0 = Math.min(...points.map((p) => p[1]));
  const y1 = Math.max(...points.map((p) => p[1]));
  let t = 0;
  while (true) {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const c = points.filter((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) <= t).length;
        if (c >= k) {
          return t;
        }
      }
    }
    t++;
  }
}`,
    notes: [
      header,
      N(2, 'Finds x0, the smallest x among the sources.', 'No cell left of every source can be closer to them than the cell on the box edge, so the scan can start here.', 'Math.min over the list of x coordinates.', 'Scanning the whole 1–100 board would also work, only slower.', 'Shrinking a search to the bounding box of the inputs.'),
      N(3, 'Finds x1, the largest x among the sources.', 'Cells right of every source are never better than the box edge.', 'Math.max over the x coordinates.', 'Sorting the x values would give both ends at a higher cost.', 'Shrinking a search to the bounding box of the inputs.'),
      N(4, 'Finds y0, the smallest y among the sources.', 'The same argument holds for rows: moving a cell into the box never moves it away from any source.', 'Math.min over the y coordinates.', 'One pass computing all four bounds together is equally good.', 'Shrinking a search to the bounding box of the inputs.'),
      N(5, 'Finds y1, the largest y among the sources.', 'Together the four bounds give the box of candidate meeting cells.', 'Math.max over the y coordinates.', 'Keeping the points sorted by y would also give this.', 'Shrinking a search to the bounding box of the inputs.'),
      N(6, 'Starts the day counter t at 0.', 'On day 0 each variant sits only on its own start, and two variants sharing a start already meet.', 'A plain counter.', 'Starting at 1 would miss the case where k variants share a start.', 'Simulating time one unit at a time.'),
      N(7, 'Repeats day after day until a meeting cell is found.', 'Some day always works: by day (box width + box height) any cell of the box is reached by everyone.', 'The only way out is the return inside.', 'A bounded for loop up to that day says the same more cautiously.', 'Search until success, with success guaranteed.'),
      N(8, 'Walks the columns x of the box.', 'Every cell is a possible meeting point.', 'x goes from x0 to x1.', 'Only some corner cells need checking after a coordinate rotation, a deeper trick.', 'Scanning a 2D region.'),
      N(9, 'Walks the rows y of the box.', 'Together with x this visits every cell once per day.', 'y goes from y0 to y1.', 'Swapping the loop order changes nothing.', 'Scanning a 2D region.'),
      N(10, 'Counts c, the variants that reach cell (x, y) by day t.', 'A variant spreads one step up, down, left or right per day, so it covers exactly the cells within Manhattan distance t.', 'filter keeps the sources with |dx| + |dy| <= t and length counts them.', 'Straight-line distance would be wrong: the spread follows grid steps.', 'Counting how many ranges cover a point.'),
      N(11, 'Checks whether this cell holds at least k variants.', 'One such cell is all the problem asks for.', 'A single comparison with k.', 'Collecting all good cells first is unnecessary.', 'Stopping a search at the first success.'),
      N(12, 'Returns the day t.', 'Days are tried in increasing order, so this is the earliest one.', 'return leaves both loops and the while at once.', 'Recording t and breaking out of three loops needs flags.', 'The end of a linear search over time.'),
      N(16, 'Moves on to the next day.', 'No cell held k variants on day t.', 't grows by one and the box is scanned again.', 'Jumping ahead (doubling, or binary search) skips most of these scans: that is the optimal version.', 'Advancing simulated time.'),
    ],
    complexity: { time: 'O(T · W · H · n)', space: 'O(1)', reason: 'T days are tried, each scanning W × H box cells and counting n sources per cell; only counters are stored besides the input.' },
  },
  optimal: {
    name: 'Binary search on the day',
    idea: 'If k variants meet in some cell by day t, they still meet there on every later day, so "is day t enough?" is false, false, …, true, true. Binary search the smallest true day between 0 and box width + box height, answering each question with one scan of the box.',
    watch: ['x0', 'x1', 'y0', 'y1', 'lo', 'hi', 'mid', 'ok', 'x', 'y', 'c'],
    listing: `function solve({ points, k }) {
  const x0 = Math.min(...points.map((p) => p[0]));
  const x1 = Math.max(...points.map((p) => p[0]));
  const y0 = Math.min(...points.map((p) => p[1]));
  const y1 = Math.max(...points.map((p) => p[1]));
  let lo = 0;
  let hi = x1 - x0 + y1 - y0;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let ok = false;
    for (let x = x0; x <= x1 && !ok; x++) {
      for (let y = y0; y <= y1 && !ok; y++) {
        const c = points.filter((p) => Math.abs(p[0] - x) + Math.abs(p[1] - y) <= mid).length;
        if (c >= k) {
          ok = true;
        }
      }
    }
    if (ok) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Finds x0, the smallest source x.', 'Clamping any cell into the bounding box never increases its distance to a source, so the best cell is inside the box.', 'Math.min over the x coordinates.', 'Scanning the whole board is correct but wastes work.', 'Shrinking a search to the bounding box of the inputs.'),
      N(3, 'Finds x1, the largest source x.', 'It closes the box on the right.', 'Math.max over the x coordinates.', 'Sorting would give both ends at a higher cost.', 'Shrinking a search to the bounding box of the inputs.'),
      N(4, 'Finds y0, the smallest source y.', 'It closes the box at the bottom.', 'Math.min over the y coordinates.', 'One combined pass for all four bounds is equally good.', 'Shrinking a search to the bounding box of the inputs.'),
      N(5, 'Finds y1, the largest source y.', 'It closes the box at the top.', 'Math.max over the y coordinates.', 'Keeping points sorted by y would also give this.', 'Shrinking a search to the bounding box of the inputs.'),
      N(6, 'Sets lo = 0, the earliest possible answer.', 'Variants sharing a start meet on day 0.', 'lo is always a day not yet ruled out.', 'Starting at 1 would miss shared starts.', 'The low end of a binary search on the answer.'),
      N(7, 'Sets hi to the box width plus box height.', 'By that day every cell of the box is reached by every source, and k ≤ n, so hi always works.', 'The largest Manhattan distance inside the box.', 'A loose bound like 200 also works, with a few more rounds.', 'The high end of a binary search on the answer.'),
      N(8, 'Repeats while the range of candidate days has more than one day.', 'When lo meets hi, that day is the smallest one that works.', 'Each round halves the range.', 'lo <= hi with a separate answer variable is the other common style.', 'Binary search for the first true value.'),
      N(9, 'Picks mid, the middle day of the range.', 'Testing the middle rules out half the days whatever the result.', 'Floor of the average keeps mid below hi.', 'Rounding up here with hi = mid would loop forever.', 'Halving a search range.'),
      N(10, 'Starts ok as false for this day.', 'ok becomes true as soon as one cell holds k variants by day mid.', 'A plain boolean flag.', 'A helper function returning early would avoid the flag.', 'A yes/no check over many candidates.'),
      N(11, 'Walks the columns x of the box, stopping once ok is true.', 'Every cell is a possible meeting point; after one success the rest is unnecessary.', 'The !ok in the loop test ends the scan early.', 'A labelled break would end both loops too.', 'Scanning a 2D region with early exit.'),
      N(12, 'Walks the rows y, also stopping once ok is true.', 'Together with x this visits each cell at most once per check.', 'y goes from y0 to y1.', 'Swapping the loop order changes nothing.', 'Scanning a 2D region with early exit.'),
      N(13, 'Counts c, the variants reaching cell (x, y) by day mid.', 'A variant covers exactly the cells within Manhattan distance of the day number.', 'filter keeps sources with |dx| + |dy| <= mid; length counts them.', 'Rotating to (x + y, x - y) turns each diamond into a square and allows a faster sweep.', 'Counting how many ranges cover a point.'),
      N(14, 'Checks whether this cell holds at least k variants.', 'One such cell is enough to say day mid works.', 'A single comparison with k.', 'Counting all good cells is unnecessary.', 'Testing a candidate in a feasibility check.'),
      N(15, 'Marks day mid as enough.', 'A meeting cell exists, so the answer is mid or earlier.', 'Setting ok also stops both loops.', 'Returning straight away would skip the rest of the search.', 'Recording a feasibility result.'),
      N(19, 'Checks whether day mid was enough.', 'The answer to the check decides which half survives.', 'ok holds the result of the scan.', 'Inlining the scan into the condition would break the one-statement-per-line rule.', 'The branch of a binary search.'),
      N(20, 'Keeps mid and earlier days: hi = mid.', 'mid works, so the answer is mid or something smaller.', 'mid stays in the range because it might be the answer.', 'hi = mid - 1 would throw away a possible answer.', 'Shrinking toward the first true value.'),
      N(22, 'Drops mid and earlier days: lo = mid + 1.', 'mid is not enough, so no earlier day is either.', 'The range now starts after mid.', 'lo = mid would loop forever when lo + 1 = hi.', 'Shrinking toward the first true value.'),
      N(25, 'Returns lo, the earliest day that works.', 'lo and hi met, and hi always pointed at a working day.', 'For identical shared starts the loop never runs and 0 is returned.', 'Returning hi is the same value here.', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(log(W + H) · W · H · n)', space: 'O(1)', reason: 'About log(W + H) checks, each scanning the W × H box and counting n sources per cell; only counters are stored.' },
  },
  teaching: {
    statement: 'Several virus variants start in different cells of a grid (two may share a cell). Every day each variant spreads from every cell it holds to the four neighbours: up, down, left and right. Find the smallest whole number of days after which at least one cell holds k or more different variants.',
    inputFormat: 'points: the starting cell "x y" of each variant, separated by semicolons. k: how many variants must meet in one cell.',
    outputFormat: 'One whole number: the earliest day, 0 if k variants already share a starting cell.',
    intuition: 'After t days a variant covers a diamond: all cells within Manhattan distance t. The question becomes: what is the smallest t for which k diamonds share a cell? Bigger t only grows the diamonds, so the yes/no answer is monotone, which is the signal for binary search.',
    bruteForce: 'Try t = 0, 1, 2, … and, for each, scan every cell of the sources\' bounding box counting the diamonds that contain it. Alternatively, for every cell take the k-th smallest distance to a source and keep the minimum.',
    optimal: 'Binary search t between 0 and the box\'s width + height, checking each t with one scan. Rotating coordinates to (x + y, x - y) makes the diamonds into squares, which allows checking only a few candidate corners when the board is large.',
    edgeCases: ['k variants sharing a start → the answer is 0.', 'Two sources a distance d apart, k = 2 → about d / 2 days, rounded up.', 'k equal to the number of sources → every variant must reach the same cell.', 'All sources in one row: the box is one cell tall and the problem becomes one-dimensional.'],
    mistakes: ['Using straight-line distance instead of Manhattan distance.', 'Searching only the source cells as meeting points; the best cell may be empty at the start.', 'Using lo = mid or hi = mid - 1 in the binary search, which loops forever or skips the answer.'],
    hints: ['After t days, which cells has one variant reached? Describe the shape.', 'If k variants meet by day t, do they still meet by day t + 1?', 'Why can the meeting cell always be taken inside the box around the sources?'],
    interview: 'Turn the spread into Manhattan distance first, then note the monotone yes/no shape and binary search the day. Explain why the bounding box is enough; mention the 45° rotation for large boards.',
  },
  examples: [
    { name: 'Two sources on one row', raw: { points: '1 1; 6 1', k: '2' }, why: 'They are 5 apart, so they first share a cell on day 3; the binary search rules out day 2 and confirms day 3.' },
    { name: 'Four corners, three must meet', raw: { points: '1 1; 1 5; 5 1; 5 5', k: '3' }, why: 'The best cells are 4 steps from three corners, so the answer is 4 even though no source sits near the middle.' },
    { name: 'A shared start', raw: { points: '3 3; 3 3; 5 5', k: '2' }, why: 'Two variants begin in the same cell, so the answer is day 0.' },
    { name: 'Everyone must meet', raw: { points: '2 4; 5 1; 6 6', k: '3' }, why: 'k equals the number of sources: all three diamonds must overlap.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pts = Array.from({ length: n }, () => `${S(randInt(rand, 1, MAX_C))} ${S(randInt(rand, 1, MAX_C))}`);
    return { points: pts.join('; '), k: S(randInt(rand, 2, n)) };
  },
});
