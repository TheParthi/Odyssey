import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Kind = 'add' | 'remove' | 'query';
type Op = [Kind, number, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const MAX_X = 20;
const INT = /^\d+$/;
const OP_ID = 100;

const header = solveNote(
  'creates one RangeModule, replays every add, remove and query in order and returns what each query answered',
  'ops (a list of [kind, left, right] triples, each range half-open: left included, right not)',
  'solve stands in for the judge: it builds the object once and calls one method per operation.',
  'Design questions where a class is driven by a script of method calls and only queries return values.',
);

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation: "add l r", "remove l r" or "query l r", one per line.');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const out: Op[] = [];
  let queries = 0;
  for (const [i, line] of lines.entries()) {
    const t = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const kind = (t[0] ?? '').toLowerCase();
    const at = `Operation ${S(i + 1)} ("${line}")`;
    if (kind !== 'add' && kind !== 'remove' && kind !== 'query') return err('ops', `${at} must start with add, remove or query.`);
    if (t.length !== 3) return err('ops', `${at} needs exactly two numbers, left and right.`);
    const ls = t[1] ?? '';
    const rs = t[2] ?? '';
    if (!INT.test(ls) || !INT.test(rs)) return err('ops', `${at}: left and right must be whole numbers.`);
    const left = Number(ls);
    const right = Number(rs);
    if (left < 1 || right > MAX_X || left >= right) return err('ops', `${at}: need 1 ≤ left < right ≤ ${S(MAX_X)}.`);
    if (kind === 'query') queries++;
    out.push([kind, left, right]);
  }
  if (queries === 0) return err('ops', 'Add at least one query, so there is something to answer.');
  return { ok: true, input: out };
}

const pairsOf = (x: unknown): Array<[number, number]> =>
  Array.isArray(x) ? x.filter((p): p is [number, number] => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number') : [];

/** The tracked ranges (from the interval list, or runs of covered cells) plus the range of the current operation. */
function pic(v: Readonly<Record<string, unknown>>): Viz {
  const rm = v['rm'];
  const own = rm !== null && typeof rm === 'object' ? (rm as Record<string, unknown>) : {};
  const partsRaw = v['this.parts'] ?? own['parts'];
  const cellsRaw = v['this.cells'] ?? own['cells'];
  let parts = pairsOf(partsRaw);
  if (cellsRaw instanceof Set) {
    const xs = [...(cellsRaw as Set<number>)].sort((p, q) => p - q);
    parts = [];
    for (const x of xs) {
      const lastPart = parts[parts.length - 1];
      if (lastPart !== undefined && lastPart[1] === x) lastPart[1] = x + 1;
      else parts.push([x, x + 1]);
    }
  }
  const items = parts.map(([start, end], id) => ({ id, start, end }));
  const left = v['left'];
  const right = v['right'];
  let current: number | null = null;
  if (typeof left === 'number' && typeof right === 'number') {
    items.push({ id: OP_ID, start: left, end: right });
    current = OP_ID;
  }
  const a = v['a'];
  const b = v['b'];
  const touched = items.find((it) => it.id !== OP_ID && it.start === a && it.end === b);
  if (touched !== undefined) current = touched.id;
  const ids = items.map((it) => it.id);
  const x = v['x'];
  return { kind: 'intervals', items, order: ids, chosen: ids.filter((id) => id !== OP_ID), rejected: [], current, boundary: typeof x === 'number' ? x : null };
}

const driverListing = `function solve({ ops }) {
  const rm = new RangeModule();
  const out = [];
  for (const [kind, left, right] of ops) {
    if (kind === 'add') {
      rm.addRange(left, right);
    } else if (kind === 'remove') {
      rm.removeRange(left, right);
    } else {
      out.push(rm.queryRange(left, right));
    }
  }
  return out;
}`;

const driverNotes = [
  header,
  N(2, 'Creates the RangeModule object, rm.', 'Every later operation is a method call on this one object.', 'new runs the constructor, which starts with nothing tracked.', 'Plain functions over a global list would hide the class the problem asks for.', 'The first call of any design problem: build the object.'),
  N(3, 'Starts an empty list, out, for the answers of the queries.', 'Only queryRange returns something; add and remove answer nothing.', 'Each query pushes true or false onto out.', 'Printing each answer at once would leave nothing to compare at the end.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next operation: its kind and its range.', 'Operations must run in the order given; each changes what later queries see.', 'Array destructuring splits each [kind, left, right] triple.', 'Indexing op[0], op[1] and op[2] works but reads worse.', 'Replaying a script of method calls one call at a time.'),
  N(5, 'Checks whether this operation adds a range.', 'Each kind of operation maps to a different method.', 'The kind is compared with the word add.', 'A lookup table from kind to method would also dispatch the call.', 'Routing a command to the method that handles it.'),
  N(6, 'Calls addRange to start tracking [left, right).', 'The operation asks for every point in the range to be tracked.', 'The method changes the object; it returns nothing.', 'Changing the stored data here would skip the class design.', 'Running one write method for one command.'),
  N(7, 'Takes the branch for removing a range.', 'The kind was not add, so it may be remove.', 'The kind is compared with the word remove.', 'A separate if would test remove even after an add ran.', 'The second arm of a command dispatch.'),
  N(8, 'Calls removeRange to stop tracking [left, right).', 'The operation asks for every point in the range to be dropped.', 'The method changes the object; it returns nothing.', 'Removing whole stored ranges would also drop points outside [left, right).', 'Running one write method for one command.'),
  N(10, 'Calls queryRange and saves its true or false in out.', 'Neither add nor remove, so this is a query and its answer must be kept.', 'The returned boolean is pushed onto out.', 'Printing it immediately would leave nothing to compare at the end.', 'Running one read method and keeping its result.'),
  N(13, 'Returns the answers of all queries, in order.', 'Every operation has run.', 'out holds one boolean per query.', 'Returning only the last answer would drop the earlier ones.', 'The end of a replayed sequence of calls.'),
];

const classNotes = (store: string): ReturnType<typeof N>[] => [
  N(15, 'Declares the RangeModule class.', 'The problem asks for an object whose three methods share the tracked ranges.', 'The class body holds only methods; the data is set in the constructor.', 'A closure returning three functions would also work in JavaScript.', 'Design questions that wrap data behind methods.'),
  N(16, 'Runs when a new RangeModule is created.', 'Nothing is tracked at the start.', 'It takes no arguments, like the problem\'s constructor.', 'An init method called separately is clumsier and easy to forget.', 'Setting up an object\'s state once.'),
  N(17, store, 'Every method reads or rewrites this one piece of state.', 'It starts empty: no point is tracked yet.', 'Other stores trade memory for speed; the approach\'s idea explains this one.', 'Choosing the state a design class keeps.'),
];

export const rangeModule = problem<In, boolean[]>({
  id: 'range-module',
  title: 'Range Module',
  source: restCredit(1377, 'Range Module', [tufPage('range-module', 'Range Module'), doocs(715, 'Range Module'), leetcode('range-module', 715, 'Range Module')]),
  family: 'range-tree',
  catalogueIds: ['t1377'],
  fields: [
    { name: 'ops', label: 'Operations', hint: 'One per line: "add l r", "remove l r" or "query l r", each range half-open [l, r). Need 1 ≤ l < r ≤ 20. 1 to 8 operations, at least one query.', multiline: true },
  ],
  limits: '1–8 operations with at least one query; 1 ≤ left < right ≤ 20. (The original allows coordinates up to 10⁹ and 10⁴ calls; at that size the cell-by-cell approach is hopeless and only the interval list works.)',
  parse(raw): Parsed<In> {
    const ops = parseOps(raw['ops']);
    if (!ops.ok) return ops;
    return { ok: true, input: { ops: ops.input } };
  },
  oracle({ ops }) {
    const out: boolean[] = [];
    ops.forEach(([kind, left, right], i) => {
      if (kind !== 'query') return;
      let all = true;
      for (let x = left; x < right && all; x++) {
        let covered = false;
        for (let j = i - 1; j >= 0; j--) {
          const op = ops[j];
          if (op !== undefined && op[0] !== 'query' && op[1] <= x && x < op[2]) {
            covered = op[0] === 'add';
            break;
          }
        }
        if (!covered) all = false;
      }
      out.push(all);
    });
    return out;
  },
  format: (o) => o.map((x) => S(x)).join('\n'),
  pic,
  brute: {
    name: 'Track every unit cell in a set',
    idea: 'With whole-number ends, [left, right) is covered exactly when each unit cell starting at left, left + 1, …, right - 1 is covered. Keep a set of covered cells: add and remove touch every cell of the range, and a query checks every cell. Fine for tiny coordinates, hopeless at 10⁹.',
    watch: ['rm', 'out', 'kind', 'left', 'right', 'this.cells', 'x'],
    listing: `${driverListing}
class RangeModule {
  constructor() {
    this.cells = new Set();
  }
  addRange(left, right) {
    for (let x = left; x < right; x++) {
      this.cells.add(x);
    }
  }
  removeRange(left, right) {
    for (let x = left; x < right; x++) {
      this.cells.delete(x);
    }
  }
  queryRange(left, right) {
    for (let x = left; x < right; x++) {
      if (!this.cells.has(x)) return false;
    }
    return true;
  }
}`,
    notes: [
      ...driverNotes,
      ...classNotes('Starts an empty set of covered unit cells.'),
      N(19, 'Defines addRange(left, right).', 'Starting to track a range is one of the three required operations.', 'It receives the half-open range [left, right).', 'Storing the range as one pair would need merging logic (the optimal approach).', 'A write method on a set of points.'),
      N(20, 'Visits every cell from left up to right - 1.', 'The range covers exactly these unit cells; right itself is excluded.', 'x runs from left while x < right.', 'Using x <= right would also cover the cell starting at right.', 'Walking every point of a half-open range.'),
      N(21, 'Marks cell x as covered.', 'Every point of [x, x + 1) is now tracked.', 'Set add does nothing if x is already there.', 'A boolean array indexed by x is the same idea with a fixed size.', 'Recording membership in a set.'),
      N(24, 'Defines removeRange(left, right).', 'Stopping tracking a range is another required operation.', 'It receives the half-open range [left, right).', 'Clearing the whole set would also drop cells outside the range.', 'A delete method on a set of points.'),
      N(25, 'Visits every cell from left up to right - 1.', 'Exactly these cells leave the tracked set.', 'x runs from left while x < right.', 'Using x <= right would also drop the cell starting at right, which stays.', 'Walking every point of a half-open range.'),
      N(26, 'Removes cell x from the covered set.', 'Points in [x, x + 1) are no longer tracked.', 'Set delete does nothing if x was not there.', 'Marking false in a boolean array is the same idea.', 'Dropping membership from a set.'),
      N(29, 'Defines queryRange(left, right).', 'Asking whether a whole range is tracked is the third required operation.', 'It receives the half-open range [left, right).', 'Counting covered cells and comparing with right - left also works.', 'A read method that checks a whole range.'),
      N(30, 'Visits every cell from left up to right - 1.', 'The query is true only if every one of them is covered.', 'x runs from left while x < right.', 'Checking only the two ends would miss a gap in the middle.', 'Walking every point of a half-open range.'),
      N(31, 'Answers false at the first uncovered cell.', 'One gap is enough to make the whole range untracked.', 'Set has checks membership in O(1); return leaves the method at once.', 'Finishing the loop before answering would waste work.', 'Stopping a check at the first failure.'),
      N(33, 'Answers true: no cell was missing.', 'The loop checked every cell of the range.', 'Reached only when the loop ran to the end.', 'A flag set inside the loop would do the same with more code.', 'The success exit of an "all of them" check.'),
    ],
    complexity: { time: 'O(C)', space: 'O(C)', reason: 'Each call walks every unit cell of its range, up to C = the coordinate span (10⁹ in the original), and the set may hold all of them.' },
  },
  optimal: {
    name: 'Sorted list of disjoint intervals',
    idea: 'Keep the tracked points as a sorted list of non-overlapping intervals. Adding splits the list into intervals wholly before, wholly after, and overlapping (merged into one). Removing trims or splits each overlapping interval. Because touching intervals are merged, a query is true only if one stored interval covers it, found by binary search.',
    watch: ['rm', 'out', 'kind', 'left', 'right', 'this.parts', 'before', 'after', 's', 'e', 'a', 'b', 'next', 'lo', 'hi', 'mid', 'hit'],
    listing: `${driverListing}
class RangeModule {
  constructor() {
    this.parts = [];
  }
  addRange(left, right) {
    const before = [];
    const after = [];
    let s = left;
    let e = right;
    for (const [a, b] of this.parts) {
      if (b < s) {
        before.push([a, b]);
      } else if (a > e) {
        after.push([a, b]);
      } else {
        s = Math.min(s, a);
        e = Math.max(e, b);
      }
    }
    this.parts = [...before, [s, e], ...after];
  }
  removeRange(left, right) {
    const next = [];
    for (const [a, b] of this.parts) {
      if (b <= left || a >= right) {
        next.push([a, b]);
      } else {
        if (a < left) next.push([a, left]);
        if (b > right) next.push([right, b]);
      }
    }
    this.parts = next;
  }
  queryRange(left, right) {
    let lo = 0;
    let hi = this.parts.length - 1;
    let hit = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (this.parts[mid][0] <= left) {
        hit = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return hit >= 0 && this.parts[hit][1] >= right;
  }
}`,
    notes: [
      ...driverNotes,
      ...classNotes('Starts an empty list of tracked intervals, kept sorted and disjoint.'),
      N(19, 'Defines addRange(left, right).', 'Starting to track a range is one of the three required operations.', 'It receives the half-open range [left, right).', 'Appending the pair and sorting later would leave overlaps for queries to untangle.', 'Inserting into a set of disjoint intervals.'),
      N(20, 'Starts the list of intervals that end before the new one.', 'They stay untouched and keep their place on the left.', 'An empty array filled during the scan.', 'Finding the split point by binary search is faster but harder to follow.', 'Partitioning a sorted list around a new item.'),
      N(21, 'Starts the list of intervals that begin after the new one.', 'They stay untouched and go on the right.', 'An empty array filled during the scan.', 'Splicing into the old list in place saves the copies at more risk.', 'Partitioning a sorted list around a new item.'),
      N(22, 'Starts the merged interval\'s left end s at left.', 'Overlapping intervals may stretch it further left.', 'A let that Math.min can lower.', 'Collecting overlaps first and merging afterwards takes a second pass.', 'Growing a merged interval while scanning.'),
      N(23, 'Starts the merged interval\'s right end e at right.', 'Overlapping intervals may stretch it further right.', 'A let that Math.max can raise.', 'Collecting overlaps first and merging afterwards takes a second pass.', 'Growing a merged interval while scanning.'),
      N(24, 'Walks through the stored intervals in order as [a, b).', 'Each one is before, after, or overlapping the new range.', 'Destructuring splits each pair into its two ends.', 'Visiting only the overlapping ones needs a search for where they start.', 'A sweep over a sorted interval list.'),
      N(25, 'Checks whether this interval ends before the merged range starts.', 'Then it neither overlaps nor touches, and stays on the left.', 'b < s is strict, so an interval ending exactly at s is merged.', 'Using b <= s would keep [1, 3) and [3, 5) apart, and queries across 3 would fail.', 'Classifying an interval against a range.'),
      N(26, 'Keeps the interval in the left part.', 'It is unaffected by the new range.', 'push adds a copy of the pair.', 'Pushing the original array object works too; a fresh pair avoids sharing.', 'Carrying an untouched item into the result.'),
      N(27, 'Takes the branch when the interval starts after the merged range ends.', 'Then it neither overlaps nor touches, and goes on the right.', 'a > e is strict, so an interval starting exactly at e is merged.', 'Using a >= e would leave two touching intervals unmerged.', 'Classifying an interval against a range.'),
      N(28, 'Keeps the interval in the right part.', 'It is unaffected by the new range.', 'push adds a copy of the pair.', 'Pushing the original array object works too; a fresh pair avoids sharing.', 'Carrying an untouched item into the result.'),
      N(30, 'Stretches the merged left end to cover this interval.', 'The interval overlaps or touches, so it becomes part of the merged one.', 'Math.min keeps the smaller left end.', 'Assigning a directly would be wrong when the new range starts further left.', 'Merging overlapping intervals.'),
      N(31, 'Stretches the merged right end to cover this interval.', 'The merged interval must reach the furthest right end.', 'Math.max keeps the larger right end.', 'Assigning b directly would be wrong when the new range ends further right.', 'Merging overlapping intervals.'),
      N(34, 'Rebuilds the list: left part, merged interval, right part.', 'This order keeps the list sorted and disjoint.', 'Spread syntax joins the three pieces into a new array.', 'Sorting the whole list again would cost O(m log m).', 'Reassembling a partitioned sorted list.'),
      N(36, 'Defines removeRange(left, right).', 'Stopping tracking a range is another required operation.', 'It receives the half-open range [left, right).', 'Deleting whole overlapping intervals would also drop points outside the range.', 'Cutting a range out of a set of intervals.'),
      N(37, 'Starts the new list of intervals.', 'Each stored interval goes in whole, trimmed, split or not at all.', 'An empty array filled during the scan.', 'Editing the old list in place while scanning it is easy to get wrong.', 'Building a filtered copy of a list.'),
      N(38, 'Walks through the stored intervals in order as [a, b).', 'Each one either misses the removed range or loses part of itself.', 'Destructuring splits each pair into its two ends.', 'Visiting only the overlapping ones needs a search for where they start.', 'A sweep over a sorted interval list.'),
      N(39, 'Checks whether this interval misses the removed range entirely.', 'Then it stays exactly as it is.', 'It ends at or before left, or starts at or after right (both ends half-open).', 'Using < and > would treat touching intervals as overlapping and trim nothing, which still works but adds steps.', 'Testing two half-open intervals for overlap.'),
      N(40, 'Keeps the interval unchanged.', 'None of its points are removed.', 'push adds a copy of the pair.', 'Pushing the original pair works too; a fresh pair avoids sharing.', 'Carrying an untouched item into the result.'),
      N(42, 'Keeps the part left of the removed range, if any.', 'Points from a up to left are still tracked.', 'Only when a < left is there such a part; it becomes [a, left).', 'Skipping the check would add an empty interval [left, left).', 'Trimming an interval from the right.'),
      N(43, 'Keeps the part right of the removed range, if any.', 'Points from right up to b are still tracked.', 'Only when b > right is there such a part; it becomes [right, b).', 'Skipping the check would add an empty interval [right, right).', 'Trimming an interval from the left; with line 42 it splits it in two.'),
      N(46, 'Replaces the stored list with the new one.', 'It is still sorted and disjoint: pieces stay in their original order.', 'A plain assignment of the new array.', 'Copying values back into the old array is the same with more code.', 'Swapping in a rebuilt structure.'),
      N(48, 'Defines queryRange(left, right).', 'Asking whether a whole range is tracked is the third required operation.', 'It receives the half-open range [left, right).', 'Scanning every interval works too but costs O(m).', 'A read method on a sorted interval list.'),
      N(49, 'Opens the search window at the first interval.', 'The interval that could cover left may be anywhere.', 'lo is the left end of the window.', 'A linear scan from the start would be O(m) per query.', 'Starting a binary search.'),
      N(50, 'Closes the search window at the last interval.', 'The window covers the whole list at first.', 'hi is the right end of the window, inclusive.', 'An exclusive end works with a different loop test.', 'Starting a binary search.'),
      N(51, 'Starts hit, the last interval starting at or before left, at -1.', 'If no interval starts that early, nothing can cover left.', '-1 means "none found yet".', 'Returning false early on an empty list does the same for one case only.', 'A "not found" sentinel for a binary search.'),
      N(52, 'Keeps searching while the window is not empty.', 'A later interval might still start at or before left.', 'The window shrinks every pass, so this runs about log m times.', 'lo < hi with different updates also works but is easier to get wrong.', 'The loop of a "last value that satisfies" binary search.'),
      N(53, 'Picks the middle interval of the window.', 'Testing the middle rules out half of the window at once.', 'Halving lo + hi with a right shift.', 'Math.floor((lo + hi) / 2) gives the same index.', 'Choosing the probe of a binary search.'),
      N(54, 'Checks whether the middle interval starts at or before left.', 'Only such an interval can contain the point left.', 'this.parts[mid][0] is its left end.', 'Testing < instead would miss an interval starting exactly at left.', 'The test of a "last value that satisfies" binary search.'),
      N(55, 'Records the middle interval as the best candidate so far.', 'It starts early enough, and is later than every earlier candidate.', 'A plain assignment of mid to hit.', 'Reading hi after the loop gives the same index.', 'Remembering the latest qualifying candidate.'),
      N(56, 'Moves the window right of the middle.', 'A later interval may also start at or before left, and would be closer.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever on a two-interval window.', 'Searching right for a later match.'),
      N(58, 'Moves the window left of the middle.', 'The middle interval starts after left, and so does everything right of it.', 'hi becomes mid - 1.', 'Setting hi = mid would keep an interval known to start too late.', 'Searching left when the probe is too late.'),
      N(61, 'Answers whether that interval also reaches right.', 'Intervals are disjoint and touching ones are merged, so one interval must cover the whole range.', 'hit >= 0 is checked first, so a missing interval is never read.', 'Checking several intervals in a row is needed only if touching ones were kept apart.', 'Answering a containment query on disjoint intervals.'),
    ],
    complexity: { time: 'O(m)', space: 'O(m)', reason: 'With m stored intervals, a query is an O(log m) binary search; add and remove rebuild the list in O(m). A balanced ordered map (or a dynamic segment tree, O(log C) per call) brings updates down to logarithmic. The list holds m intervals.' },
  },
  teaching: {
    statement: 'Build a RangeModule class that tracks a set of numbers on the number line. addRange(left, right) starts tracking every number x with left ≤ x < right. removeRange(left, right) stops tracking every such number. queryRange(left, right) returns true if every number with left ≤ x < right is currently tracked, and false if even a small part is not. All ranges include left and exclude right.',
    inputFormat: 'ops: one operation per line, "add l r", "remove l r" or "query l r", run in order, with whole numbers l < r.',
    outputFormat: 'One line per query, in order: true or false.',
    intuition: 'The tracked set is a union of intervals, and it stays small to describe if overlapping or touching intervals are always merged. Kept sorted and disjoint, an add swallows the intervals it touches, a remove trims the ones it cuts, and a query needs to find just one interval: the last one starting at or before left.',
    bruteForce: 'Track every unit cell in a set: each call walks its whole range, O(C) per call where C is the coordinate span (10⁹ in the original).',
    optimal: 'A sorted list of disjoint intervals: O(log m) query by binary search, O(m) add and remove by one sweep. An ordered map or a dynamic segment tree makes updates logarithmic too.',
    edgeCases: ['Query on an empty module → false.', 'Touching ranges [1, 4) and [4, 7) together cover [1, 7): they must be merged, or a query across 4 fails.', 'Removing from the middle of an interval splits it into two.', 'Removing a range that tracks nothing changes nothing.'],
    mistakes: ['Treating the right end as included (half-open ranges exclude right).', 'Not merging touching intervals, so a query that spans the join answers false.', 'Removing whole intervals that only overlap the removed range, losing points outside it.'],
    hints: ['If the stored intervals never overlap or touch, how many of them can cover a query range?', 'When adding [left, right), which stored intervals are left alone and which get swallowed?'],
    interview: 'Clarify half-open ranges first. Start from the cell set to show you understand the semantics, then move to merged disjoint intervals. Name the ordered-map version (TreeMap in Java, sortedcontainers in Python) for logarithmic updates and the lazy dynamic segment tree for very large coordinates.',
  },
  examples: [
    { name: 'Add, split, merge', raw: { ops: 'add 14 17\nadd 2 8\nquery 3 6\nremove 4 5\nquery 3 6\nadd 6 15\nquery 5 17' }, why: 'Exercises every branch: an interval after the new one, a split by remove, and an add that swallows two intervals.' },
    { name: 'Query on an empty module', raw: { ops: 'query 1 3' }, why: 'Nothing is tracked, so the answer is false and the binary search finds no interval.' },
    { name: 'Touching ranges merge', raw: { ops: 'add 1 4\nadd 4 7\nquery 1 7\nremove 1 7\nquery 2 3' }, why: '[1, 4) and [4, 7) join into one interval; removing all of it leaves nothing.' },
    { name: 'Query starts before every interval', raw: { ops: 'add 10 12\nadd 3 5\nquery 2 4\nquery 10 12' }, why: 'The first query starts left of all stored intervals; the second matches one exactly.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const kinds: Kind[] = ['add', 'add', 'remove', 'query', 'query'];
    const lines: string[] = [];
    let queries = 0;
    for (let i = 0; i < n; i++) {
      const kind = kinds[randInt(rand, 0, kinds.length - 1)] ?? 'query';
      const span = rand() < 0.5 ? 8 : MAX_X - 1;
      const left = randInt(rand, 1, span);
      const right = randInt(rand, left + 1, Math.min(MAX_X, left + randInt(rand, 1, 9)));
      if (kind === 'query') queries++;
      lines.push(`${kind} ${S(left)} ${S(right)}`);
    }
    if (queries === 0) {
      if (lines.length === MAX_OPS) lines.pop();
      const left = randInt(rand, 1, MAX_X - 1);
      lines.push(`query ${S(left)} ${S(randInt(rand, left + 1, MAX_X))}`);
    }
    return { ops: lines.join('\n') };
  },
});
