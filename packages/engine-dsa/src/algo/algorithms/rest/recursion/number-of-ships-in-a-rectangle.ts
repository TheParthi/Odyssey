import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly ships: Array<[number, number]>;
  readonly topRight: number[];
  readonly bottomLeft: number[];
}

const MAXC = 15;

const header = solveNote(
  'returns how many ships lie inside the rectangle, finding them only through the hasShips question',
  'ships (the hidden sea), topRight and bottomLeft',
  'A plain function; the sea is a list of points that only the one-line hasShips helper may read.',
  'Searching a large area with a yes/no detector: sonar sweeps, sensor grids, "is anything in this region" queries.',
);

const pair = (v: unknown): [number, number] | null => (Array.isArray(v) && typeof v[0] === 'number' && typeof v[1] === 'number' ? [v[0], v[1]] : null);

/** The sea drawn as a grid, top row = largest y; the rectangle being asked about is lit. */
function seaPic(v: Readonly<Record<string, unknown>>, input: In) {
  const w = Math.max(input.topRight[0] ?? 0, ...input.ships.map((s) => s[0])) + 1;
  const h = Math.max(input.topRight[1] ?? 0, ...input.ships.map((s) => s[1])) + 1;
  const has = new Set(input.ships.map(([x, y]) => `${S(x)},${S(y)}`));
  let tr = pair(v['tr']);
  let bl = pair(v['bl']);
  if ((tr === null || bl === null) && typeof v['x'] === 'number' && typeof v['y'] === 'number') {
    tr = [v['x'], v['y']];
    bl = [v['x'], v['y']];
  }
  const [x0, y0] = input.bottomLeft;
  const [x1, y1] = input.topRight;
  const rows = Array.from({ length: h }, (_, r) => h - 1 - r);
  const cells = rows.map((y) => Array.from({ length: w }, (_, x) => (has.has(`${S(x)},${S(y)}`) ? 'S' : '·')));
  const tones = rows.map((y) =>
    Array.from({ length: w }, (_, x) => {
      if (tr !== null && bl !== null && x >= bl[0] && x <= tr[0] && y >= bl[1] && y <= tr[1]) return 'on' as const;
      if (x >= (x0 ?? 0) && x <= (x1 ?? 0) && y >= (y0 ?? 0) && y <= (y1 ?? 0)) return 'plain' as const;
      return 'muted' as const;
    }),
  );
  return gridViz(cells, { rowLabels: rows.map((y) => `y=${S(y)}`), colLabels: Array.from({ length: w }, (_, x) => S(x)), tones });
}

function parsePoint(raw: string | undefined, field: string): Parsed<number[]> {
  const p = intList(raw, field, { min: 2, max: 2, lo: 0, hi: MAXC });
  if (!p.ok) return err(field, `Enter two whole numbers "x, y", each from 0 to ${S(MAXC)}.`);
  return p;
}

export const numberOfShipsInARectangle = problem<In, number>({
  id: 'number-of-ships-in-a-rectangle',
  title: 'Number of Ships in a Rectangle',
  source: restCredit(470, 'Number of Ships in a Rectangle', [
    tufPage('number-of-ships-in-a-rectangle', 'Number of Ships in a Rectangle'),
    doocs(1274, 'Number of Ships in a Rectangle'),
    leetcode('number-of-ships-in-a-rectangle', 1274, 'Number of Ships in a Rectangle'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0470'],
  fields: [
    { name: 'ships', label: 'Ships (hidden sea)', hint: 'Points "x y" separated by semicolons, e.g. "2 3; 7 1". 0 to 10 ships, coordinates 0 to 15, no point twice. Ships outside the rectangle are allowed.' },
    { name: 'topRight', label: 'Top-right corner', hint: 'Two whole numbers "x, y" from 0 to 15.' },
    { name: 'bottomLeft', label: 'Bottom-left corner', hint: 'Two whole numbers "x, y" from 0 to 15, each no larger than the top-right one, and not the same point.' },
  ],
  limits: 'Coordinates 0–15, at most 10 ships. (The original sea runs to 1000 × 1000 with at most 10 ships inside the rectangle and allows at most 400 hasShips calls; a 16 × 16 sea keeps the cell-by-cell brute force traceable.)',
  parse(raw): Parsed<In> {
    const text = (raw['ships'] ?? '').trim();
    const ships: Array<[number, number]> = [];
    const seen = new Set<string>();
    if (text !== '') {
      for (const part of text.split(';')) {
        const m = /^\s*(\d+)[\s,]+(\d+)\s*$/.exec(part);
        if (m === null) return err('ships', `"${part.trim()}" is not a point "x y" made of two whole numbers.`);
        const x = Number(m[1]);
        const y = Number(m[2]);
        if (x > MAXC || y > MAXC) return err('ships', `Ship (${S(x)}, ${S(y)}) is outside the sea; coordinates go from 0 to ${S(MAXC)}.`);
        const key = `${S(x)},${S(y)}`;
        if (seen.has(key)) return err('ships', `Two ships at (${key}); each point holds at most one ship.`);
        seen.add(key);
        ships.push([x, y]);
      }
    }
    if (ships.length > 10) return err('ships', `${S(ships.length)} ships is over the limit of 10.`);
    const tr = parsePoint(raw['topRight'], 'topRight');
    if (!tr.ok) return tr;
    const bl = parsePoint(raw['bottomLeft'], 'bottomLeft');
    if (!bl.ok) return bl;
    const [tx = 0, ty = 0] = tr.input;
    const [bx = 0, by = 0] = bl.input;
    if (bx > tx || by > ty) return err('bottomLeft', 'The bottom-left corner must not be to the right of or above the top-right corner.');
    if (bx === tx && by === ty) return err('bottomLeft', 'The two corners must be different points.');
    return { ok: true, input: { ships, topRight: tr.input, bottomLeft: bl.input } };
  },
  oracle({ ships, topRight, bottomLeft }) {
    const [tx = 0, ty = 0] = topRight;
    const [bx = 0, by = 0] = bottomLeft;
    return ships.filter(([x, y]) => bx <= x && x <= tx && by <= y && y <= ty).length;
  },
  format: (o) => S(o),
  pic: seaPic,
  brute: {
    name: 'Ask about every single point',
    idea: 'Walk over every integer point of the rectangle and ask hasShips about the 1 × 1 "rectangle" made of that point alone. Each yes is one ship. Simple, but it asks once per point: a 1000 × 1000 sea would need a million questions, far over the 400 allowed.',
    watch: ['x', 'y', 'calls', 'count'],
    listing: `function solve({ ships, topRight, bottomLeft }) {
  const hasShips = (tr, bl) => ships.some(([x, y]) => x >= bl[0] && x <= tr[0] && y >= bl[1] && y <= tr[1]);
  let count = 0;
  let calls = 0;
  for (let x = bottomLeft[0]; x <= topRight[0]; x++) {
    for (let y = bottomLeft[1]; y <= topRight[1]; y++) {
      calls++;
      if (hasShips([x, y], [x, y])) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Defines hasShips(tr, bl): the stand-in for the hidden API, true if any ship is in that rectangle.', 'The real problem only lets you ask this yes/no question; here the sea is a plain list of points.', 'some() checks whether any ship lies within the corners, edges included.', 'Reading ships directly anywhere else would be cheating: the listings use only this helper.', 'Modelling an interactive or black-box API so a solution can be run and traced.'),
      N(3, 'Starts count at 0 ships found.', 'Each point that answers yes adds one.', 'A plain counter.', 'Collecting the points would also give the count and their positions.', 'Counting hits in a scan.'),
      N(4, 'Starts calls at 0: how many questions have been asked.', 'The original limits the number of hasShips calls, so it is worth watching.', 'Raised by one before every question.', 'Leaving it out would not change the answer, only hide the cost.', 'Measuring how often an expensive API is called.'),
      N(5, 'Walks x across the rectangle, left edge to right edge.', 'Every column of points must be asked about.', 'x runs from bottomLeft[0] to topRight[0], both included.', 'Going right to left gives the same count.', 'Scanning a 2-D range column by column.'),
      N(6, 'Walks y up the column, bottom to top.', 'Every point of the column must be asked about.', 'y runs from bottomLeft[1] to topRight[1], both included.', 'Swapping the loops scans row by row instead; same work.', 'The inner loop of a 2-D scan.'),
      N(7, 'Counts the question about to be asked.', 'Shows the cost growing with the area of the rectangle.', 'calls goes up by one.', 'Counting inside hasShips would hide it in the helper line.', 'Instrumenting API usage.'),
      N(8, 'Asks whether there is a ship at exactly (x, y).', 'A rectangle with both corners at one point is just that point.', 'hasShips with the same point as both corners.', 'Asking about bigger blocks first is the idea of the divide-and-conquer version.', 'Probing a black box one cell at a time.'),
      N(9, 'Counts the ship at (x, y).', 'Each point holds at most one ship, so a yes is exactly one.', 'count goes up by one.', 'Nothing more is needed because ships never share a point.', 'Counting hits during a scan.'),
      N(13, 'Returns the number of ships found.', 'Every point of the rectangle has been asked about.', 'count is the number of yes answers.', 'Returning calls too would show the cost, but the question asks for ships.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(W · H)', space: 'O(1)', reason: 'One hasShips call per point of the W × H rectangle; only counters are stored.' },
  },
  optimal: {
    name: 'Divide and conquer: split into four, drop the empty parts',
    idea: 'Ask about the whole rectangle. No ship means 0 and no more questions there. A single point that says yes is exactly one ship. Otherwise cut the rectangle at its middle into four smaller ones and add their counts. Only parts that contain a ship are ever split, so the questions grow with the number of ships times the depth, not with the area.',
    watch: ['tr', 'bl', 'calls', 'mx', 'my', 'a', 'b', 'c', 'd'],
    listing: `function solve({ ships, topRight, bottomLeft }) {
  const hasShips = (tr, bl) => ships.some(([x, y]) => x >= bl[0] && x <= tr[0] && y >= bl[1] && y <= tr[1]);
  let calls = 0;
  function count(tr, bl) {
    if (bl[0] > tr[0] || bl[1] > tr[1]) {
      return 0;
    }
    calls++;
    if (!hasShips(tr, bl)) {
      return 0;
    }
    if (tr[0] === bl[0] && tr[1] === bl[1]) {
      return 1;
    }
    const mx = Math.floor((tr[0] + bl[0]) / 2);
    const my = Math.floor((tr[1] + bl[1]) / 2);
    const a = count([mx, my], bl);
    const b = count([tr[0], my], [mx + 1, bl[1]]);
    const c = count([mx, tr[1]], [bl[0], my + 1]);
    const d = count(tr, [mx + 1, my + 1]);
    return a + b + c + d;
  }
  return count(topRight, bottomLeft);
}`,
    notes: [
      header,
      N(2, 'Defines hasShips(tr, bl): the stand-in for the hidden API, true if any ship is in that rectangle.', 'The real problem hides the ships; the only allowed question is "is there at least one ship in here?".', 'some() checks whether any ship lies within the corners, edges included.', 'The search below never reads ships directly; swapping in a real API would change only this line.', 'Modelling a black-box API so a solution can be run and traced.'),
      N(3, 'Starts calls at 0: how many questions have been asked.', 'The original fails any solution that asks more than 400 times.', 'Raised by one before every hasShips call.', 'Leaving it out would not change the answer, only hide the cost.', 'Measuring how often an expensive API is called.'),
      N(4, 'Declares count(tr, bl): the number of ships in the rectangle with these corners.', 'The same question on smaller rectangles solves the bigger one.', 'tr is the top-right corner, bl the bottom-left, both included.', 'An explicit queue of rectangles would visit the same parts breadth first.', 'Divide and conquer over a 2-D region (a quadtree search).'),
      N(5, 'Checks whether the rectangle is empty because a cut left nothing on one side.', 'A strip one point wide has no points to the right of its middle, so that quarter is empty.', 'A rectangle is empty when its left edge is past its right edge or its bottom is above its top.', 'Asking hasShips about an empty rectangle would waste a call.', 'Guarding the base case of a split that can produce empty halves.'),
      N(6, 'Returns 0 for an empty rectangle.', 'No points means no ships, and no question is needed.', 'A plain return of 0.', 'Letting hasShips say no would cost a call for nothing.', 'An empty-range base case.'),
      N(8, 'Counts the question about to be asked.', 'Shows how few calls the splitting needs compared with the area.', 'calls goes up by one.', 'Counting inside the helper would hide it in one line.', 'Instrumenting API usage.'),
      N(9, 'Asks whether this rectangle holds any ship at all.', 'If not, nothing inside needs to be looked at: the whole area is settled with one question.', 'hasShips over the full rectangle; the ! turns "no ship" into the true branch.', 'Splitting without asking first would visit every point, like the brute force.', 'Pruning a search region with a cheap emptiness test.'),
      N(10, 'Returns 0: this rectangle is empty of ships.', 'The answer for the whole region is known without splitting.', 'A plain return of 0.', 'Continuing to split would only find more empty parts.', 'The pruning base case.'),
      N(12, 'Checks whether the rectangle is a single point.', 'A single point that said yes holds exactly one ship.', 'Both corners are the same point.', 'Splitting a single point would give one copy of itself and three empty parts forever.', 'The unit base case of divide and conquer.'),
      N(13, 'Returns 1 for a point that holds a ship.', 'Each point holds at most one ship.', 'A plain return of 1.', 'Nothing smaller is possible, so this ends the splitting.', 'Counting at the leaves of a quadtree.'),
      N(15, 'Finds mx, the middle column; the left half ends there.', 'Cutting at the middle halves the width, so the depth is only about log of the side.', 'The floor of the average of the left and right edges.', 'Cutting at the edge would shrink by one each time: as slow as the brute force.', 'Choosing a balanced split point.'),
      N(16, 'Finds my, the middle row; the lower half ends there.', 'Cutting both ways makes four quarters of roughly equal size.', 'The floor of the average of the bottom and top edges.', 'Splitting only along the longer side into two halves also works.', 'Choosing a balanced split point.'),
      N(17, 'Counts the ships in the lower-left quarter.', 'It runs from the old bottom-left corner up to the middle point.', 'A recursive call with corners (mx, my) and bl.', 'The four calls may go in any order; the total is the same.', 'Recursing on one part of a split.'),
      N(18, 'Counts the ships in the lower-right quarter.', 'Columns right of mx, rows up to my.', 'Corners (tr[0], my) and (mx + 1, bl[1]); empty if the rectangle was one column wide.', 'Starting at mx instead of mx + 1 would count column mx twice.', 'Recursing on one part of a split.'),
      N(19, 'Counts the ships in the upper-left quarter.', 'Columns up to mx, rows above my.', 'Corners (mx, tr[1]) and (bl[0], my + 1); empty if the rectangle was one row tall.', 'Overlapping quarters would count some ships twice.', 'Recursing on one part of a split.'),
      N(20, 'Counts the ships in the upper-right quarter.', 'Columns right of mx and rows above my.', 'Corners tr and (mx + 1, my + 1).', 'Together the four quarters cover every point exactly once.', 'Recursing on one part of a split.'),
      N(21, 'Returns the ships in all four quarters together.', 'The quarters do not overlap and cover the rectangle, so their counts add up.', 'Adds the four quarter counts a + b + c + d.', 'Stopping once 10 ships are found would also be allowed by the limits.', 'The combine step of divide and conquer.'),
      N(23, 'Counts the ships in the whole rectangle given.', 'Every smaller question grows from this one.', 'count with the original corners.', 'Nothing simpler starts the recursion.', 'The first call of a divide and conquer.'),
    ],
    complexity: { time: 'O(C · log max(W, H))', space: 'O(log max(W, H))', reason: 'Only rectangles that hold a ship are split; each of the C ships lies in one rectangle per level, and each split asks at most four questions, over about log of the side levels. The recursion is that many levels deep.' },
  },
  teaching: {
    statement: 'Ships sit at whole-number points of a sea, at most one per point. You cannot see them. You may only ask one question: "does this rectangle (edges included) contain at least one ship?", given its top-right and bottom-left corners. Count the ships inside a given rectangle while asking as few questions as possible (the original allows at most 400). Here the hidden sea is written out as a list of points so the solution can run; the listings may read it only through the one-line hasShips helper.',
    inputFormat: 'ships: the hidden ship points as "x y" pairs separated by semicolons (used only by hasShips). topRight and bottomLeft: the rectangle\'s corners as "x, y".',
    outputFormat: 'One number: how many ships lie inside the rectangle, edges included. The trace also shows calls, the number of questions asked.',
    intuition: 'One "no" clears a whole region at once. So ask about big regions first and only look closer where the answer is "yes": split into quarters, discard empty quarters, and keep splitting the rest down to single points. With few ships, almost everything is discarded high up.',
    bruteForce: 'Ask about every single point of the rectangle: W × H questions, a million on a 1000 × 1000 sea.',
    optimal: 'Quadtree divide and conquer: ask about the rectangle; if empty return 0, if a single point return 1, else split at the middle into four and add. About O(C · log max(W, H)) questions for C ships.',
    edgeCases: ['A rectangle one point wide or tall: some quarters come out empty and must be skipped without a call.', 'No ships at all: one question answers 0.', 'Ships outside the rectangle must not be counted.', 'Ships exactly on the edges count, since edges are included.', 'Corners at coordinate 0.'],
    mistakes: ['Overlapping quarters (using mx for both halves) so a ship on the middle line is counted twice.', 'Calling hasShips on an empty rectangle, wasting calls, or recursing forever on a single point.', 'Splitting before asking, which visits every point and breaks the call limit.', 'Mixing up which corner is top-right and which is bottom-left in the recursive calls.'],
    hints: ['What does a single "no" tell you about every point in that rectangle?', 'If a rectangle says "yes", how could you narrow down where the ships are?', 'When does a rectangle stop needing to be split?'],
    interview: 'Clarify that edges are included and that ships never share a point. Explain the four-way split, the two base cases (no ship, single point) and the empty-quarter guard, then count the calls: each ship causes at most about 4 · log₂(1000) ≈ 40 calls, so 10 ships stay under 400.',
  },
  examples: [
    { name: 'Three ships, one outside', raw: { ships: '1 1; 4 6; 6 2; 9 9', topRight: '7, 7', bottomLeft: '0, 0' }, why: 'Ships at (1,1), (4,6) and (6,2) are inside; (9,9) is not. The splitting skips empty quarters after one question each.' },
    { name: 'A strip one column wide', raw: { ships: '3 0; 3 2; 2 2', topRight: '3, 3', bottomLeft: '3, 0' }, why: 'The rectangle is one point wide, so the right-hand quarters are empty and are skipped without asking; (2,2) is just outside.' },
    { name: 'A strip one row tall, ship on the corner', raw: { ships: '5 4', topRight: '5, 4', bottomLeft: '1, 4' }, why: 'One row: the upper quarters are empty. The only ship sits on the top-right corner, and edges count.' },
    { name: 'Empty sea', raw: { ships: '', topRight: '4, 3', bottomLeft: '0, 0' }, why: 'No ships at all: the divide-and-conquer answers with a single question, the brute force asks 20 times.' },
  ],
  generate(rand) {
    const side = rand() < 0.4 ? randInt(rand, 1, 5) : randInt(rand, 6, MAXC);
    let bx = randInt(rand, 0, side);
    let by = randInt(rand, 0, side);
    let tx = randInt(rand, bx, side);
    let ty = randInt(rand, by, side);
    if (bx === tx && by === ty) {
      if (tx < side) tx++;
      else if (bx > 0) bx--;
      else if (ty < side) ty++;
      else by = Math.max(0, by - 1);
      if (bx === tx && by === ty) ty = by + 1;
    }
    const count = randInt(rand, 0, 10);
    const seen = new Set<string>();
    const pts: string[] = [];
    for (let k = 0; k < count; k++) {
      const x = randInt(rand, 0, Math.min(MAXC, side + 1));
      const y = randInt(rand, 0, Math.min(MAXC, side + 1));
      const key = `${S(x)} ${S(y)}`;
      if (!seen.has(key)) {
        seen.add(key);
        pts.push(key);
      }
    }
    return { ships: pts.join('; '), topRight: `${S(tx)}, ${S(ty)}`, bottomLeft: `${S(bx)}, ${S(by)}` };
  },
});
