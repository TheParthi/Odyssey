import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly intervals: number[][];
  readonly k: number;
}

const MAX = 6;
const HI = 30;
const INT = /^\d+$/;

const header = solveNote(
  'returns the fewest connected groups left after adding one new interval of length at most k',
  'intervals and k',
  'A plain function; the merged groups are rebuilt on every call.',
  'Scheduling: one extra booking of limited length that bridges as many gaps as possible.',
);

function parseIntervals(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[\n;]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  if (parts.length === 0) return err('intervals', 'Enter at least one interval as "start end", separated by ; or new lines.');
  if (parts.length > MAX) return err('intervals', `${String(parts.length)} intervals is over the limit of ${String(MAX)}.`);
  const out: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('intervals', `"${part}" should be two whole numbers: start and end.`);
    const s = Number(t[0]);
    const e = Number(t[1]);
    if (s < 1 || e > HI) return err('intervals', `"${part}": points must be between 1 and ${String(HI)}.`);
    if (s > e) return err('intervals', `"${part}": the start must not be after the end.`);
    out.push([s, e]);
  }
  return { ok: true, input: out };
}

function picture(v: Vars, input: In): Viz {
  const groups = Array.isArray(v['groups']) ? (v['groups'] as number[][]) : [];
  const i = v['i'];
  if (groups.length > 0 && typeof i === 'number' && i < groups.length) {
    const items = groups.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
    const j = typeof v['j'] === 'number' ? Math.min(v['j'], groups.length - 1) : i;
    const chosen = items.filter((it) => it.id > i && it.id <= j).map((it) => it.id);
    return { kind: 'intervals', items, order: items.map((it) => it.id), chosen, rejected: [], current: i, boundary: (groups[i]?.[1] ?? 0) + input.k };
  }
  const src = Array.isArray(v['sorted']) ? (v['sorted'] as number[][]) : input.intervals;
  const items = src.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
  const g = typeof v['g'] === 'number' && v['g'] < items.length ? v['g'] : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: [], rejected: [], current: g, boundary: null };
}

const mergeNotes = [
  header,
  N(2, 'Sorts a copy of the intervals by start: sorted.', 'Intervals that touch or overlap end up next to each other, so one pass can merge them.', 'slice copies; the comparator orders by the start value.', 'Sorting the input itself would change the caller\'s data.', 'The first step of every interval merge.'),
  N(3, 'Starts an empty list of merged groups.', 'Each entry will be one connected group as [start, end].', 'An empty array that the merge pass fills.', 'Counting groups without storing them would lose their ends, which are needed later.', 'Building a merged interval list.'),
  N(4, 'Declares the merge index g before the loop.', 'Declared once so the watched variable always exists.', 'The for loop resets it to 0.', 'let g in the for header would scope it to the loop.', 'Reusing a loop counter.'),
  N(5, 'Walks the sorted intervals one by one.', 'Each interval either joins the last group or starts a new one.', 'g runs from 0 to the last interval.', 'A while loop with a manual index does the same.', 'A single merge pass.'),
  N(6, 'Checks whether interval g starts inside or at the end of the last group.', 'Touching counts as connected, so start ≤ last end means no gap.', 'Needs a group to exist first; then compares the start with that group\'s end.', 'Using < instead of <= would split intervals that share an endpoint.', 'The overlap test of interval merging.'),
  N(7, 'Stretches the last group to cover interval g.', 'The interval joins the group, which now ends at the farther of the two ends.', 'Replaces the last group with a new pair [same start, larger end].', 'Changing the pair in place works too; a fresh pair keeps earlier steps unchanged.', 'Extending a merged interval.'),
  N(9, 'Starts a new group from interval g.', 'There is a gap before it, so it belongs to no earlier group.', 'Pushes a copy of [start, end].', 'Pushing sorted[g] itself would share the array with sorted.', 'Opening a new merged interval.'),
  N(12, 'Starts most, the largest number of gaps one insertion can close, at 0.', 'Even with no useful bridge the new interval can sit inside a group and close nothing.', 'Each candidate start group raises it if it closes more gaps.', 'Tracking the smallest group count directly is the same idea.', 'A running maximum.'),
  N(13, 'Declares i, the group the new interval starts from.', 'Declared before the loop so it stays watchable.', 'The for loop sets it.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
  N(14, 'Declares j, the farthest group the new interval reaches.', 'Declared once so the variables panel can show it.', 'Starts at 0; the loop moves it.', 'A loop-scoped let is the usual style.', 'A second pointer over the groups.'),
];

export const minimizeConnectedGroupsByInsertingInterval = problem<In, number>({
  id: 'minimize-connected-groups-by-inserting-interval',
  title: 'Minimize Connected Groups by Inserting Interval',
  source: restCredit(616, 'Minimize Connected Groups by Inserting Interval', [
    page('TakeUForward practice page: "Minimize Connected Groups by Inserting Interval"', 'https://takeuforward.org/practice/dsa/minimize-connected-groups-by-inserting-interval'),
    doocs(3323, 'Minimize Connected Groups by Inserting Interval'),
    leetcode('minimize-connected-groups-by-inserting-interval', 3323, 'Minimize Connected Groups by Inserting Interval'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0616'],
  fields: [
    { name: 'intervals', label: 'Intervals', hint: 'One per line (or separated by ;) as "start end", e.g. "2 4". Whole numbers 1 to 30, start ≤ end. 1 to 6 intervals, any order.' },
    { name: 'k', label: 'Longest new interval, k', hint: 'A whole number from 1 to 15: the new interval\'s end minus start may be at most k.' },
  ],
  limits: '1–6 intervals, points 1 to 30, start ≤ end; k from 1 to 15. (The original allows 10^5 intervals, points and k up to 10^9.)',
  parse(raw): Parsed<In> {
    const a = parseIntervals(raw['intervals']);
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 15);
    if (!k.ok) return k;
    return { ok: true, input: { intervals: a.input, k: k.input } };
  },
  oracle({ intervals, k }) {
    const countGroups = (list: number[][]): number => {
      const byStart = [...list].sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0));
      let count = 0;
      let reach = -Infinity;
      for (const [s = 0, e = 0] of byStart) {
        if (s > reach) count++;
        reach = Math.max(reach, e);
      }
      return count;
    };
    let fewest = Infinity;
    for (let s = 0; s <= HI; s++) fewest = Math.min(fewest, countGroups([...intervals, [s, s + k]]));
    return fewest;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Merge, then try every start group and scan forward',
    idea: 'Merge the intervals into connected groups. A new interval works best starting at some group\'s end; from each group i, scan forward over the groups whose start is within reach (end of i plus k). The farthest one reached tells how many gaps closed.',
    watch: ['sorted', 'groups', 'g', 'i', 'j', 'most'],
    listing: `function solve({ intervals, k }) {
  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
  const groups = [];
  let g = 0;
  for (g = 0; g < sorted.length; g++) {
    if (groups.length > 0 && sorted[g][0] <= groups[groups.length - 1][1]) {
      groups[groups.length - 1] = [groups[groups.length - 1][0], Math.max(groups[groups.length - 1][1], sorted[g][1])];
    } else {
      groups.push([sorted[g][0], sorted[g][1]]);
    }
  }
  let most = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < groups.length; i++) {
    for (j = i + 1; j < groups.length && groups[j][0] <= groups[i][1] + k; j++) {
      most = Math.max(most, j - i);
    }
  }
  return groups.length - most;
}`,
    notes: [
      ...mergeNotes,
      N(15, 'Tries each group i as the place the new interval starts.', 'Starting right at a group\'s end reaches as far right as possible while staying connected to it.', 'i runs over every merged group.', 'Trying every integer start point also works but is far slower for large coordinates.', 'Enumerating candidate anchors.'),
      N(16, 'Walks j forward over the groups the new interval can reach from i.', 'Group j joins if its start is at most the end of group i plus k.', 'j starts at i + 1 and stops at the first group out of reach.', 'A binary search for the last reachable start does this in O(log n).', 'Extending as far as a limit allows.'),
      N(17, 'Records how many gaps the bridge from i to j closes.', 'Groups i to j become one, so j − i groups disappear.', 'Math.max keeps the best count over all anchors.', 'Updating once after the inner loop is equivalent.', 'Keeping the best window size.'),
      N(20, 'Returns the group count minus the most gaps closed.', 'The best single insertion removes most groups and leaves the rest.', 'groups.length − most.', 'Recounting groups with the new interval added gives the same answer more slowly.', 'Turning "merges saved" into the final count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting costs O(n log n), but the forward scan from each of up to n groups can cover all later groups: O(n²). The merged groups take O(n).' },
  },
  optimal: {
    name: 'Merge, then slide a window over the groups',
    idea: 'Merge into connected groups as before. As the start group i moves right, its reach (end + k) only grows, so the farthest reachable group j never moves back. Keep j from the previous i and only push it forward: each pointer crosses the groups once.',
    watch: ['sorted', 'groups', 'g', 'i', 'j', 'most'],
    listing: `function solve({ intervals, k }) {
  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
  const groups = [];
  let g = 0;
  for (g = 0; g < sorted.length; g++) {
    if (groups.length > 0 && sorted[g][0] <= groups[groups.length - 1][1]) {
      groups[groups.length - 1] = [groups[groups.length - 1][0], Math.max(groups[groups.length - 1][1], sorted[g][1])];
    } else {
      groups.push([sorted[g][0], sorted[g][1]]);
    }
  }
  let most = 0;
  let i = 0;
  let j = 0;
  for (i = 0; i < groups.length; i++) {
    while (j + 1 < groups.length && groups[j + 1][0] <= groups[i][1] + k) {
      j++;
    }
    most = Math.max(most, j - i);
  }
  return groups.length - most;
}`,
    notes: [
      ...mergeNotes,
      N(15, 'Moves the start group i one step right each pass.', 'Every group is tried as the anchor of the new interval.', 'i runs over the merged groups; j is not reset.', 'Resetting j to i each time falls back to the quadratic scan.', 'The left edge of a sliding window.'),
      N(16, 'Checks whether the next group after j is still within reach of group i.', 'Its start must be at most the end of group i plus k for the new interval to touch it.', 'Looks one group past j; stops at the end of the list.', 'Binary searching the starts for the last one ≤ end + k gives the same j.', 'Growing the right edge of a window.'),
      N(17, 'Pushes j onto the next reachable group.', 'That group joins the bridge from group i.', 'j grows by one; it never moves back, because later anchors reach even farther.', 'Restarting j from i would redo work already known to succeed.', 'Advancing a monotone pointer.'),
      N(19, 'Records how many gaps the bridge from i to j closes.', 'Groups i to j merge into one, removing j − i groups.', 'Math.max keeps the best over all anchors; j ≥ i always holds here.', 'Storing the best anchor too would let you print the new interval.', 'Keeping the best window size.'),
      N(21, 'Returns the group count minus the most gaps closed.', 'The best insertion removes the most groups; the rest remain.', 'groups.length − most.', 'Recounting after inserting the interval would give the same number.', 'Turning "merges saved" into the final count.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort is O(n log n); the merge pass and the window pass are O(n) because i and j each move forward at most n times. The groups take O(n) memory.' },
  },
  teaching: {
    statement: 'Intervals on a number line form connected groups: intervals that overlap or share an endpoint belong together, and a gap of uncovered points splits them. You must add exactly one new interval whose end minus start is at most k. Return the smallest possible number of connected groups afterwards.',
    inputFormat: 'intervals: a list of [start, end] pairs of whole numbers with start ≤ end, in any order. k: a positive whole number, the longest allowed new interval.',
    outputFormat: 'One whole number: the fewest connected groups after the best insertion.',
    intuition: 'First merge into groups. A new interval that touches group i should start exactly at its end, reaching as far right as possible: up to end + k. Every group starting within that reach is swallowed, so the question is which anchor swallows the most.',
    bruteForce: 'Merge, then for each group scan forward over the groups within reach: O(n²) after the O(n log n) sort.',
    optimal: 'Merge, then a sliding window: the reach grows with the anchor, so the far pointer only moves forward. O(n log n) for the sort, O(n) for the rest.',
    edgeCases: ['A single interval → one group, and the new interval cannot make fewer: answer 1.', 'Gaps all wider than k → nothing can be joined; the count stays the same.', 'Intervals that only share an endpoint (like 3–5 and 5–8) are already connected.', 'Single-point intervals such as 4–4 are allowed.'],
    mistakes: ['Treating touching intervals (end = next start) as separate groups.', 'Forgetting to merge first and counting raw intervals.', 'Using reach end + k + 1: a group starting one past the reach leaves a gap.', 'Resetting the far pointer for each anchor and calling it linear.'],
    hints: ['Merge first: which numbers describe each group?', 'If the new interval touches group i, where should it start to reach farthest?', 'When the anchor moves right, can the farthest reachable group move left?'],
    interview: 'Clarify whether touching intervals connect and whether the new interval may be shorter than k. Present merge + scan, then improve the scan with binary search or a two-pointer window.',
  },
  examples: [
    { name: 'One bridge swallows two gaps', raw: { intervals: '2 4; 6 7; 9 12; 20 22', k: '5' }, why: 'From the end of 2–4 the reach is 9, so 6–7 and 9–12 join it: 4 groups become 2.' },
    { name: 'Merge first, then bridge', raw: { intervals: '5 9; 1 3; 3 4; 8 10', k: '1' }, why: '1–3 and 3–4 touch, 5–9 and 8–10 overlap: two groups 1–4 and 5–10, and a length-1 interval 4–5 joins them.' },
    { name: 'Single point interval', raw: { intervals: '4 4', k: '1' }, why: 'One group already; the answer cannot go below 1.' },
    { name: 'Gaps too wide', raw: { intervals: '1 2; 10 12; 25 30', k: '3' }, why: 'Every gap is longer than 3, so the 3 groups stay.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const list = Array.from({ length: n }, () => {
      const s = randInt(rand, 1, HI);
      const e = Math.min(HI, s + randInt(rand, 0, 6));
      return `${S(s)} ${S(e)}`;
    });
    return { intervals: list.join('; '), k: S(randInt(rand, 1, 15)) };
  },
});
