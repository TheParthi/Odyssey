import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Day = [number, number];

interface In {
  readonly paint: Day[];
}

const header = solveNote(
  'returns, for each day in order, how many unit lengths of the wall were painted for the first time that day',
  'paint',
  'A plain function drives the days; the optimal version keeps its tree in a small class.',
  'Coverage questions: how much of a timeline, road or wall each new job actually adds.',
);

function parseDays(raw: string | undefined): Parsed<Day[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('paint', 'Enter at least one day: "start end", one day per line.');
  if (lines.length > 6) return err('paint', `${S(lines.length)} days is over the limit of 6.`);
  const out: Day[] = [];
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 2 || !parts.every((p) => /^\d+$/.test(p))) return err('paint', `Day ${S(k + 1)} ("${line}") should be two whole numbers: start end.`);
    const [a, b] = parts.map(Number) as Day;
    if (b > 20) return err('paint', `Day ${S(k + 1)}: end must be at most 20.`);
    if (a >= b) return err('paint', `Day ${S(k + 1)}: start must be smaller than end.`);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

function widthOf(input: In): number {
  return Math.max(1, ...input.paint.map((d) => d[1]));
}

/** Heap-indexed node ranges of a segment tree over cells 0..width-1. */
const RANGES = new Map<number, Array<[number, number] | null>>();
function rangesOf(width: number): Array<[number, number] | null> {
  const seen = RANGES.get(width);
  if (seen !== undefined) return seen;
  const out: Array<[number, number] | null> = new Array<[number, number] | null>(4 * width).fill(null);
  const go = (node: number, lo: number, hi: number): void => {
    out[node] = [lo, hi];
    if (lo === hi) return;
    const mid = Math.floor((lo + hi) / 2);
    go(2 * node, lo, mid);
    go(2 * node + 1, mid + 1, hi);
  };
  go(1, 0, width - 1);
  let last = out.length - 1;
  while (last > 1 && out[last] === null) last--;
  const trimmed = out.slice(0, last + 1);
  RANGES.set(width, trimmed);
  return trimmed;
}

/** Painted cells implied by the tree: a cell is painted when some node over it is full. */
function cellsOf(cnt: ReadonlyArray<number>, width: number): number[] {
  const cells = new Array<number>(width).fill(0);
  const go = (node: number, lo: number, hi: number): void => {
    if ((cnt[node] ?? 0) === hi - lo + 1) {
      for (let x = lo; x <= hi; x++) cells[x] = 1;
      return;
    }
    if (lo === hi) return;
    const mid = Math.floor((lo + hi) / 2);
    go(2 * node, lo, mid);
    go(2 * node + 1, mid + 1, hi);
  };
  go(1, 0, width - 1);
  return cells;
}

/** The wall after the first `count` days, as 0/1 cells. */
function wallAfter(input: In, count: number): number[] {
  const wall = new Array<number>(widthOf(input)).fill(0);
  for (const [a, b] of input.paint.slice(0, count)) for (let x = a; x < b; x++) wall[x] = 1;
  return wall;
}

export const amountOfNewAreaPaintedEachDay = problem<In, number[]>({
  id: 'amount-of-new-area-painted-each-day',
  title: 'Amount of New Area Painted Each Day',
  source: restCredit(454, 'Amount of New Area Painted Each Day', [
    page('TakeUForward practice page: "Amount of New Area Painted Each Day"', 'https://takeuforward.org/practice/dsa/amount-of-new-area-painted-each-day'),
    doocs(2158, 'Amount of New Area Painted Each Day'),
    leetcode('amount-of-new-area-painted-each-day', 2158, 'Amount of New Area Painted Each Day'),
  ]),
  family: 'range-tree',
  catalogueIds: ['t0454'],
  fields: [{ name: 'paint', label: 'Days', hint: 'One day per line: "start end" with 0 <= start < end <= 20. The day covers the stretch from start to end. 1 to 6 days.', multiline: true }],
  limits: '1–6 days; 0 <= start < end <= 20. (The original allows 100,000 days and ends up to 50,000; a 20-unit wall keeps every cell visible.)',
  parse(raw): Parsed<In> {
    const d = parseDays(raw['paint']);
    if (!d.ok) return d;
    return { ok: true, input: { paint: d.input } };
  },
  oracle({ paint }) {
    const done = new Set<number>();
    return paint.map(([a, b]) => {
      const before = done.size;
      for (let x = a; x < b; x++) done.add(x);
      return done.size - before;
    });
  },
  format: (o) => `[${o.map(S).join(', ')}]`,
  pic(v, input) {
    const wall = Array.isArray(v['wall']) ? (v['wall'] as number[]) : wallAfter(input, Array.isArray(v['result']) ? v['result'].length : 0);
    const marks: Record<string, number> = {};
    if (typeof v['x'] === 'number' && v['x'] < wall.length) marks['x'] = v['x'];
    const range: [number, number] | null = typeof v['start'] === 'number' && typeof v['end'] === 'number' ? [v['start'], v['end'] - 1] : null;
    return arrayViz(wall, { marks, highlight: Object.values(marks), range, settled: wall.flatMap((c, k) => (c === 1 ? [k] : [])) });
  },
  brute: {
    name: 'Paint the wall unit by unit',
    idea: 'Keep one flag per unit of wall. Each day walks its stretch unit by unit; every unit still unpainted is painted now and counted. The work is the total length of all days, which can reach 100,000 × 50,000.',
    watch: ['width', 'start', 'end', 'x', 'fresh', 'wall', 'result'],
    listing: `function solve({ paint }) {
  let width = 1;
  for (const seg of paint) {
    width = Math.max(width, seg[1]);
  }
  const wall = new Array(width).fill(0);
  const result = [];
  for (const [start, end] of paint) {
    let fresh = 0;
    for (let x = start; x < end; x++) {
      if (wall[x] === 0) {
        wall[x] = 1;
        fresh++;
      }
    }
    result.push(fresh);
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the wall width at 1.', 'The wall only needs to reach the furthest end of any day.', 'At least one unit so the arrays are never empty.', 'Allocating 50,000 units up front works but wastes space on small inputs.', 'Sizing storage from the data.'),
      N(3, 'Looks at each day to find the furthest end.', 'Units beyond every end are never painted, so they need no storage.', 'A for…of loop over the days.', 'Reading the stated limit instead would skip this pass.', 'A first pass that measures the input.'),
      N(4, 'Keeps the larger of width and this day\'s end.', 'The day covers units start..end - 1, so the wall must reach end.', 'Math.max with seg[1], the day\'s end.', 'Using end + 1 adds a unit that is never painted.', 'Taking a running maximum.'),
      N(6, 'Makes the wall: one 0 (unpainted) per unit.', 'Each unit remembers whether it has been painted on an earlier day.', 'new Array(width).fill(0).', 'A Set of painted units works too and suits sparse walls.', 'A plain flag array as state.'),
      N(7, 'Starts the list of daily answers.', 'There is one answer per day, in day order.', 'An empty array that grows by one per day.', 'Overwriting a single counter would lose earlier days.', 'Collecting one output per input row.'),
      N(8, 'Takes the next day\'s stretch, start to end.', 'Days must run in order: earlier days take the units first.', 'Destructures the pair; the stretch is units start..end - 1.', 'Sorting the days would change who gets credit for a unit.', 'Processing events in their given order.'),
      N(9, 'Resets the count of units newly painted today.', 'Each day\'s answer is counted separately.', 'Starts at 0 for every day.', 'Subtracting totals before and after the day works too.', 'A per-row counter.'),
      N(10, 'Walks the units of today\'s stretch, x.', 'Every unit in the stretch may or may not be new.', 'x runs from start up to end - 1: end itself is the boundary, not a unit.', 'Running x up to end inclusive paints one unit too many.', 'Scanning a half-open range.'),
      N(11, 'Checks whether unit x is still unpainted.', 'Only units not painted before count for today.', 'Reads the flag for x.', 'Counting every unit would give end - start, ignoring earlier days.', 'Testing state before changing it.'),
      N(12, 'Marks unit x as painted.', 'Later days must see this unit as already painted.', 'Sets the flag to 1.', 'Leaving it unchanged would credit the same unit again later.', 'Recording that a resource is used.'),
      N(13, 'Counts unit x as new for today.', 'Today painted it for the first time.', 'Adds one to fresh.', 'Counting after the loop from the flags would need a second scan.', 'Counting changes as they happen.'),
      N(16, 'Records today\'s count of new units.', 'This is the day\'s answer.', 'Pushes fresh onto result.', 'Pushing the running total would answer a different question.', 'Emitting one answer per input row.'),
      N(18, 'Returns the answers for every day.', 'All days have been processed in order.', 'result has one number per day.', 'Returning the wall would show where, not how much.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(n · W)', space: 'O(W)', reason: 'Each of the n days may walk up to W units of wall (W = the largest end); the wall keeps one flag per unit.' },
  },
  optimal: {
    name: 'Segment tree that stops at fully painted nodes',
    idea: 'A segment tree over the wall stores how many units each node\'s range has painted. Painting a stretch returns 0 at once for a node that is full or outside; a node wholly inside the stretch becomes full in one step and reports how many of its units were new. Painting only ever adds, so a full node is never opened again and needs no lazy push-down.',
    watch: ['width', 'start', 'end', 'node', 'lo', 'hi', 'add', 'mid', 'got', 'result', 'this.cnt'],
    pic(v, input) {
      const width = widthOf(input);
      const cnt = Array.isArray(v['this.cnt']) ? (v['this.cnt'] as number[]) : null;
      const ranges = rangesOf(width);
      const values = cnt === null ? wallAfter(input, Array.isArray(v['result']) ? v['result'].length : 0) : cellsOf(cnt, width);
      const tree = ranges.map((r, k) => (r === null ? null : cnt === null ? 0 : (cnt[k] ?? 0)));
      const node = typeof v['node'] === 'number' ? v['node'] : null;
      const query: [number, number] | null = typeof v['start'] === 'number' && typeof v['end'] === 'number' ? [v['start'], v['end'] - 1] : null;
      const viz: Viz = {
        kind: 'segtree',
        measure: 'painted units',
        values,
        tree,
        ranges,
        visiting: node === null ? [] : [node],
        used: [],
        query,
        answers: Array.isArray(v['result']) ? (v['result'] as number[]).map(S) : [],
      };
      return viz;
    },
    listing: `function solve({ paint }) {
  let width = 1;
  for (const seg of paint) {
    width = Math.max(width, seg[1]);
  }
  const tree = new PaintTree(width);
  const result = [];
  for (const [start, end] of paint) {
    result.push(tree.paint(1, 0, width - 1, start, end - 1));
  }
  return result;
}
class PaintTree {
  constructor(width) {
    this.cnt = new Array(4 * width).fill(0);
  }
  paint(node, lo, hi, a, b) {
    let add = 0, mid = 0, got = 0;
    if (b < lo || hi < a || this.cnt[node] === hi - lo + 1) {
      return 0;
    }
    if (a <= lo && hi <= b) {
      add = hi - lo + 1 - this.cnt[node];
      this.cnt[node] = hi - lo + 1;
      return add;
    }
    mid = Math.floor((lo + hi) / 2);
    got = this.paint(2 * node, lo, mid, a, b) + this.paint(2 * node + 1, mid + 1, hi, a, b);
    this.cnt[node] = this.cnt[2 * node] + this.cnt[2 * node + 1];
    return got;
  }
}`,
    notes: [
      header,
      N(2, 'Starts the wall width at 1.', 'The tree only needs to cover units up to the furthest end.', 'At least one unit so the tree has a root.', 'Building over 50,000 units always works but is wasteful here.', 'Sizing a segment tree from the data.'),
      N(3, 'Looks at each day to find the furthest end.', 'The tree\'s range is fixed when it is built.', 'A for…of loop over the days.', 'Compressing coordinates would shrink the tree further.', 'A measuring pass before building.'),
      N(4, 'Keeps the larger of width and this day\'s end.', 'A day covers units start..end - 1, so the wall must reach end.', 'Math.max with seg[1].', 'Using end + 1 adds a unit nobody paints.', 'Taking a running maximum.'),
      N(6, 'Builds the segment tree over units 0..width - 1.', 'All painted counts start at 0: nothing is painted yet.', 'The constructor allocates the node array.', 'A sorted set of unpainted gaps is the other common approach.', 'Building a range structure once.'),
      N(7, 'Starts the list of daily answers.', 'One answer per day, in order.', 'An empty array that grows by one per day.', 'A single counter would lose earlier days.', 'Collecting one output per input row.'),
      N(8, 'Takes the next day\'s stretch, start to end.', 'Days run in order because earlier days claim units first.', 'Destructures the pair.', 'Reordering the days would move credit between them.', 'Processing events in order.'),
      N(9, 'Paints units start..end - 1 from the root and records how many were new.', 'The tree returns exactly the count of units that were unpainted.', 'Root node 1 covers 0..width - 1; the stretch is passed with an inclusive right end.', 'Passing end instead of end - 1 would paint one extra unit.', 'A range update that also returns a count.'),
      N(11, 'Returns the answers for every day.', 'Every day has been painted in order.', 'result has one number per day.', 'Returning the tree would expose internals instead of answers.', 'The end of a driver loop.'),
      N(13, 'Declares the PaintTree class before solve runs.', 'The tree\'s node array must survive across days.', 'The class body holds only methods; the array is set in the constructor.', 'A closure over a plain array works the same.', 'Wrapping a data structure with its operations.'),
      N(14, 'Starts the constructor with the wall width.', 'The node array size depends on it.', 'width is the number of units covered.', 'Passing the array in would spread the setup across callers.', 'Constructing a segment tree.'),
      N(15, 'Makes 4 × width painted-count slots, all 0.', 'A segment tree over width leaves never needs more than 4 × width heap slots.', 'Heap layout: node k has children 2k and 2k + 1.', 'Exact sizing to the next power of two is tighter but fiddlier.', 'Allocating a heap-indexed segment tree.'),
      N(17, 'Enters paint for node covering lo..hi, target a..b.', 'It paints a..b inside this node and returns how many units were new.', 'All four bounds are inclusive.', 'Mixing inclusive and exclusive ends here causes off-by-one gaps.', 'The recursive step of a segment tree update.'),
      N(18, 'Declares this call\'s results add, mid and got, all 0.', 'Each call keeps its own new-unit count, split point and children\'s total.', 'One let line declares the three locals before any branch.', 'Declaring them where first used works too; up front they are visible at every step.', 'Locals of a recursive tree method.'),
      N(19, 'Checks whether this node can be skipped.', 'Outside the target, or already fully painted: nothing new can come from it.', 'Two range tests and a fullness test (count equals the node length hi - lo + 1), joined by ||.', 'Without the fullness test, repaints would walk the same nodes again and again.', 'Pruning a segment tree walk.'),
      N(20, 'Returns 0: no new units in this node.', 'Either the node is outside today\'s stretch or every unit was painted before.', 'Leaves without touching the node.', 'Descending further would only find painted or untargeted units.', 'An early exit in a recursive update.'),
      N(22, 'Checks whether the node lies wholly inside the target.', 'Then every unit of it is painted now, without looking at children.', 'lo and hi must both fall inside a..b.', 'Descending to the leaves would cost O(length) per day.', 'Stopping at fully covered nodes.'),
      N(23, 'Counts the node\'s units that were still unpainted.', 'Those are the new units this node contributes today.', 'The node length hi - lo + 1 minus the painted count already stored.', 'Returning the full length would recount earlier paint.', 'Measuring what an update adds.'),
      N(24, 'Marks the node as fully painted.', 'Any later visit will stop at once at the fullness test.', 'Sets the count to the node length hi - lo + 1; the children may now be stale.', 'Pushing the change down would need lazy tags; it is not needed because full nodes are never opened.', 'A one-way update that makes lazy propagation unnecessary.'),
      N(25, 'Returns the new units found in this node.', 'The parent adds it to its own total.', 'add is between 0 and the node length.', 'Returning the node length would overcount partly painted nodes.', 'Passing a result up a recursion.'),
      N(27, 'Splits the node\'s range in the middle.', 'The target only partly overlaps, so the halves are handled separately.', 'mid is the last unit of the left half.', 'Splitting elsewhere breaks the heap layout of children.', 'Halving a segment tree range.'),
      N(28, 'Paints both halves and adds their new units.', 'The node\'s new units are those of its two children.', 'Recursive calls on children 2·node and 2·node + 1.', 'Visiting only the overlapping child needs extra checks; the skip test already handles that.', 'Recursing into both children.'),
      N(29, 'Updates this node\'s painted count from its children.', 'The node is not full, so its children are accurate and their sum is its count.', 'Adds the two children\'s counts.', 'Adding got to the old count also works.', 'Pulling a summary up after an update.'),
      N(30, 'Returns the new units painted under this node.', 'The caller adds it to its own result.', 'got is the sum from both halves.', 'Returning the node\'s total painted count would answer a different question.', 'Returning a count up a recursion.'),
    ],
    complexity: { time: 'O(n log W)', space: 'O(W)', reason: 'Each day\'s update stops at fully covered or full nodes, so it visits O(log W) nodes per level boundary, O(log W) in all; the tree holds 4W counters.' },
  },
  teaching: {
    statement: 'A long wall is painted over several days. Day i covers the stretch from start to end, which is end - start units long. Paint only counts the first time a unit is covered. For each day, in order, report how many units were painted for the first time on that day.',
    inputFormat: 'paint: one day per line, "start end", with start < end. Day order matters.',
    outputFormat: 'A list with one number per day: the units that day painted for the first time.',
    intuition: 'Each unit can be newly painted only once, so the answer is about skipping painted parts quickly. A segment tree that knows how much of each range is painted can skip a fully painted range in one step and paint a fully covered range in one step.',
    bruteForce: 'Keep a flag per unit and walk every day\'s stretch unit by unit, counting unpainted units: O(n · W) time, O(W) memory.',
    optimal: 'A segment tree of painted counts: a day stops at full or outside nodes and fills wholly covered nodes at once, so each day costs O(log W); no lazy tags are needed because paint is never removed.',
    edgeCases: ['A single day: its whole length is new.', 'A day entirely inside earlier paint adds 0.', 'Stretches that only touch at an end (3–5 and 5–7) do not overlap.', 'A long day that covers several earlier islands counts only the gaps between them.'],
    mistakes: ['Treating end as a painted unit (counting end - start + 1).', 'Counting each day\'s full length without checking earlier paint.', 'Sorting the days, which hands units to the wrong day.'],
    hints: ['Each unit is "new" at most once over all days. How can you avoid walking over units that are already painted?', 'If a tree node knows its range is completely painted, what can a later day do when it reaches that node?'],
    interview: 'Clarify that a day covers end - start units and that order matters. Start from the per-unit simulation, then the segment tree with "full" pruning. Also mention the ordered-set-of-intervals and "jump to next unpainted unit" methods, which are popular alternatives.',
  },
  examples: [
    { name: 'Overlapping days', raw: { paint: '2 9\n0 4\n6 12\n3 8\n10 15' }, why: 'Days overlap in different ways; the fourth day lies inside earlier paint and adds 0.' },
    { name: 'Single day', raw: { paint: '0 1' }, why: 'The smallest input: one unit, all of it new.' },
    { name: 'Full repaint', raw: { paint: '0 10\n2 5\n0 10' }, why: 'After the first day the whole wall is painted, so later days add 0 and stop at the root.' },
    { name: 'Touching ends', raw: { paint: '5 7\n7 9\n3 5' }, why: 'Stretches share only an endpoint, which is not a unit, so each day adds its full length.' },
  ],
  generate(rand) {
    const days = randInt(rand, 1, 5);
    const wallEnd = rand() < 0.7 ? 12 : 20;
    const lines: string[] = [];
    for (let k = 0; k < days; k++) {
      const a = randInt(rand, 0, wallEnd - 1);
      const b = randInt(rand, a + 1, Math.min(wallEnd, a + randInt(rand, 1, 10)));
      lines.push(`${S(a)} ${S(b)}`);
    }
    return { paint: lines.join('\n') };
  },
});
