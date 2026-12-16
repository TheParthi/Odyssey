import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

type Query = [number, number];

interface In {
  readonly colors: number[];
  readonly queries: Query[];
}

const MAX_N = 10;
const MAX_Q = 5;
const INT = /^-?\d+$/;

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('queries', 'Enter at least one query as "index color", one per line or separated by ;.');
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('queries', `"${part}" should be two whole numbers: index and color.`);
    const [is, cs] = t as [string, string];
    if (!INT.test(is) || !INT.test(cs)) return err('queries', `"${part}" should be two whole numbers: index and color.`);
    const index = Number(is);
    const color = Number(cs);
    if (index < 0 || index > n - 1) return err('queries', `Index ${is} is outside 0 to ${S(n - 1)}, the positions of colors.`);
    if (color < 1 || color > 3) return err('queries', `Color ${cs} must be 1, 2 or 3.`);
    out.push([index, color]);
  }
  return { ok: true, input: out };
}

const header = solveNote(
  'answers every query (index, color) with the distance from that index to the nearest cell of that color, or -1 if the color never appears',
  'colors and queries',
  'A plain function keeps the idea visible; the answers are collected in one array.',
  'Lookups of "how far to the nearest X" along a line: shops, stations, sensors of a kind.',
);

function picture(v: Vars, input: In): Viz {
  if (Array.isArray(v['near'])) {
    const near = v['near'] as unknown[];
    const rows = [1, 2, 3].map((c) => {
      const row = near[c];
      return input.colors.map((_, j) => (Array.isArray(row) && typeof row[j] === 'number' ? S(row[j]) : ''));
    });
    const i = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < input.colors.length ? v['i'] : null;
    const c = typeof v['c'] === 'number' && v['c'] >= 1 && v['c'] <= 3 ? v['c'] : null;
    return gridViz(rows, { rowLabels: ['to 1', 'to 2', 'to 3'], current: i !== null && c !== null ? [c - 1, i] : null });
  }
  if (Array.isArray(v['list']) && typeof v['lo'] === 'number' && typeof v['c'] === 'number' && v['c'] >= 1) {
    const list = (v['list'] as unknown[]).filter((x): x is number => typeof x === 'number');
    const marks: Record<string, number> = {};
    if (v['lo'] < list.length) marks['lo'] = v['lo'];
    if (typeof v['mid'] === 'number' && v['mid'] < list.length) marks['mid'] = v['mid'];
    return arrayViz(list, { marks, highlight: Object.values(marks) });
  }
  const marks: Record<string, number> = {};
  const n = input.colors.length;
  if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n) marks['i'] = v['i'];
  if (typeof v['j'] === 'number' && v['j'] >= 0 && v['j'] < n) marks['j'] = v['j'];
  return arrayViz(input.colors, { marks, highlight: Object.values(marks) });
}

export const shortestDistanceToTargetColor = problem<In, number[]>({
  id: 'shortest-distance-to-target-color',
  title: 'Shortest Distance to Target Color',
  source: restCredit(604, 'Shortest Distance to Target Color', [
    page('TakeUForward practice page: "Shortest Distance to Target Color"', 'https://takeuforward.org/practice/dsa/shortest-distance-to-target-color'),
    doocs(1182, 'Shortest Distance to Target Color'),
    leetcode('shortest-distance-to-target-color', 1182, 'Shortest Distance to Target Color'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0604'],
  fields: [
    { name: 'colors', label: 'Colors', hint: 'Each cell is 1, 2 or 3, separated by commas. 1 to 10 cells.' },
    { name: 'queries', label: 'Queries', hint: 'One query per line (or separated by ;) as "index color", e.g. "4 2". Index inside colors, color 1 to 3. 1 to 5 queries.', multiline: true },
  ],
  limits: '1–10 cells, each colored 1, 2 or 3; 1–5 queries. (The original allows 50,000 cells and 10,000 queries; ten cells keep every distance visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['colors'], 'colors', { min: 1, max: MAX_N, lo: 1, hi: 3 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { colors: a.input, queries: q.input } };
  },
  oracle({ colors, queries }) {
    return queries.map(([index, color]) => {
      for (let d = 0; d < colors.length; d++) {
        if (colors[index - d] === color || colors[index + d] === color) return d;
      }
      return -1;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Scan the whole row for every query',
    idea: 'For each query, walk over every cell, and whenever the cell has the wanted color, measure its distance to the query index and keep the smallest. Simple, but every query costs a full pass over the n cells.',
    watch: ['q', 'i', 'c', 'j', 'best', 'ans'],
    listing: `function solve({ colors, queries }) {
  const ans = [];
  let i = 0, c = 0, best = -1, j = 0, q = 0;
  for (q = 0; q < queries.length; q++) {
    i = queries[q][0];
    c = queries[q][1];
    best = -1;
    for (j = 0; j < colors.length; j++) {
      if (colors[j] === c && (best === -1 || Math.abs(i - j) < best)) {
        best = Math.abs(i - j);
      }
    }
    ans.push(best);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the list of answers, ans, empty.', 'There is one answer per query, in the order the queries arrive.', 'Each finished query pushes its distance onto the end.', 'Building the answers with map would hide the inner scan in a callback.', 'Collecting one result per request.'),
      N(3, 'Declares the working variables once, before the loops.', 'q counts queries, i and c hold the current one, j walks the row and best keeps the nearest distance.', 'One let statement with starting values; the loops only reassign them.', 'Declaring them inside the loops works too but makes them vanish between steps.', 'Preparing loop state that several passes reuse.'),
      N(4, 'Takes the queries one at a time, q.', 'Each query is answered on its own, independent of the others.', 'q runs from 0 to the last query.', 'Grouping queries by color first would allow sharing work; this version does not.', 'Answering a batch of independent questions.'),
      N(5, 'Reads the query\'s index, i.', 'Distances are measured from this cell.', 'The first number of the pair.', 'Destructuring both numbers at once reads the same.', 'Unpacking a request.'),
      N(6, 'Reads the query\'s color, c.', 'Only cells of this color count as targets.', 'The second number of the pair.', 'Destructuring both numbers at once reads the same.', 'Unpacking a request.'),
      N(7, 'Resets best to -1 for this query.', 'If the color never appears, -1 is the required answer.', 'Any real distance is 0 or more, so -1 cannot be confused with one.', 'Infinity would work but needs converting back to -1 at the end.', 'A sentinel meaning "nothing found yet".'),
      N(8, 'Walks every cell of the row, j.', 'Any cell might be the nearest one of color c.', 'j runs from 0 to the last cell.', 'Walking outward from i would stop sooner; this version keeps it plain.', 'An exhaustive scan.'),
      N(9, 'Checks whether cell j has the color and is closer than best.', 'Only cells of color c are candidates, and only a smaller distance improves the answer.', 'The color test comes first; best === -1 lets the first match in.', 'Collecting all matching distances and taking the minimum later costs memory.', 'Filtering and keeping a running minimum in one test.'),
      N(10, 'Records the distance from i to j as the new best.', 'It is the nearest cell of color c found so far.', 'Math.abs makes the distance positive whichever side j is on.', 'Storing j as well would tell which cell it was.', 'Updating a running minimum.'),
      N(13, 'Appends this query\'s answer to ans.', 'Every cell has been checked, so best is final.', 'push keeps the answers in query order.', 'Writing ans[q] = best does the same.', 'Saving one result per request.'),
      N(15, 'Returns all the answers.', 'Every query has been handled.', 'ans holds one distance or -1 per query.', 'Printing inside the loop would mix output with work.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n · q)', space: 'O(1)', reason: 'Each of the q queries scans all n cells; apart from the answers only a few numbers are kept.' },
  },
  better: {
    name: 'Index lists per color, then binary search',
    idea: 'Write down, once, the sorted list of positions holding each color. For a query, binary search that color\'s list for the first position at or after the index; the nearest cell is either that one or the one just before it.',
    watch: ['j', 'pos', 'q', 'i', 'c', 'list', 'lo', 'hi', 'mid', 'best', 'ans'],
    listing: `function solve({ colors, queries }) {
  const pos = [[], [], [], []];
  let i = 0, c = 0, list = [], lo = 0, hi = 0, mid = 0, best = -1, j = 0, q = 0;
  for (j = 0; j < colors.length; j++) {
    pos[colors[j]].push(j);
  }
  const ans = [];
  for (q = 0; q < queries.length; q++) {
    i = queries[q][0];
    c = queries[q][1];
    list = pos[c];
    lo = 0;
    hi = list.length;
    while (lo < hi) {
      mid = (lo + hi) >> 1;
      if (list[mid] < i) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    best = -1;
    if (lo < list.length) {
      best = list[lo] - i;
    }
    if (lo > 0 && (best === -1 || i - list[lo - 1] < best)) {
      best = i - list[lo - 1];
    }
    ans.push(best);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Makes one empty position list per color, pos.', 'Colors are 1, 2 and 3, so slots 1 to 3 are used and slot 0 stays empty.', 'pos[c] will hold the indices of color c in increasing order.', 'A Map from color to list works too; an array is enough for three colors.', 'Grouping positions by key before answering queries.'),
      N(3, 'Declares the working variables once, before the loops.', 'Keeping them alive the whole time lets every step show their values.', 'One let statement with starting values; later lines only reassign them.', 'Declaring them inside the loops works too but hides them between passes.', 'Preparing loop state that several passes reuse.'),
      N(4, 'Walks the row once, j.', 'Each cell must be filed under its color before any query is answered.', 'j runs from 0 to the last cell, so each list fills in increasing order.', 'Sorting the lists afterwards would be needed if the cells were visited out of order.', 'One preprocessing pass that later queries share.'),
      N(5, 'Adds index j to the list of its color.', 'Binary search later needs each color\'s positions, sorted.', 'push appends; j only grows, so the list stays sorted.', 'Storing only a count per color would lose where the cells are.', 'Building sorted index lists.'),
      N(7, 'Starts the list of answers, ans, empty.', 'One answer per query, in query order.', 'Each finished query pushes its distance.', 'Writing ans[q] directly does the same.', 'Collecting one result per request.'),
      N(8, 'Takes the queries one at a time, q.', 'Each query uses the shared lists but is answered on its own.', 'q runs from 0 to the last query.', 'Sorting the queries would not help here: each search is already cheap.', 'Answering many questions after one preprocessing pass.'),
      N(9, 'Reads the query\'s index, i.', 'Distances are measured from this cell.', 'The first number of the pair.', 'Destructuring both numbers at once reads the same.', 'Unpacking a request.'),
      N(10, 'Reads the query\'s color, c.', 'Only this color\'s positions need searching.', 'The second number of the pair.', 'Destructuring both numbers at once reads the same.', 'Unpacking a request.'),
      N(11, 'Picks the sorted positions of color c, list.', 'The nearest target must be one of these positions.', 'It points at pos[c]; nothing is copied in the real program.', 'Scanning the whole row again would undo the preprocessing.', 'Narrowing a search to one key\'s entries.'),
      N(12, 'Starts the search window at the front, lo = 0.', 'The answer position could be anywhere in the list.', 'lo is the first index still possible.', 'A closed window [lo, hi - 1] needs different update rules.', 'Opening a lower-bound binary search.'),
      N(13, 'Ends the window one past the last entry, hi = list.length.', 'If every position is before i, the search must be able to answer "past the end".', 'hi is exclusive: the window is lo up to hi - 1.', 'Using list.length - 1 would make "none at or after i" awkward to express.', 'A half-open lower-bound search.'),
      N(14, 'Keeps halving while the window has more than one choice.', 'When lo meets hi, lo is the first position at or after i.', 'Each pass removes about half of the window.', 'A linear walk through the list costs up to n steps per query.', 'The loop of a lower-bound binary search.'),
      N(15, 'Picks the middle of the window, mid.', 'Testing the middle rules out half the window either way.', 'A right shift by one halves the sum and drops the fraction.', 'Math.floor((lo + hi) / 2) gives the same value here.', 'Choosing the probe of a binary search.'),
      N(16, 'Checks whether the position at mid is still before i.', 'Positions before i cannot be the first one at or after i.', 'One comparison of list[mid] with i.', 'Testing <= would find the first position after i instead.', 'The test of a lower-bound search.'),
      N(17, 'Moves lo past mid.', 'mid and everything before it are before i.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever on a two-entry window.', 'Discarding the left half.'),
      N(19, 'Moves hi down to mid.', 'mid is at or after i, so it may be the answer; nothing after it can be the first.', 'hi becomes mid; mid stays inside the window.', 'hi = mid - 1 would throw away a possible answer.', 'Discarding the right half but keeping the probe.'),
      N(22, 'Resets best to -1 for this query.', 'If the color has no cells, -1 is the required answer.', 'Any real distance is 0 or more.', 'Infinity would need converting back at the end.', 'A sentinel meaning "nothing found yet".'),
      N(23, 'Checks whether a position at or after i exists.', 'lo equals the list length when every cell of this color is before i.', 'A bounds check on lo.', 'Reading list[lo] without it gives undefined.', 'Guarding the right-hand neighbour.'),
      N(24, 'Measures the distance to the nearest cell at or after i.', 'list[lo] is the closest cell of this color on the right side (or i itself).', 'list[lo] - i is never negative here.', 'Math.abs would also work but hides which side this is.', 'Scoring the right-hand candidate.'),
      N(26, 'Checks the nearest cell before i, if there is one and it is closer.', 'The answer may lie on the left side instead.', 'list[lo - 1] is the last position before i; it exists only when lo > 0.', 'Searching a second time for the left side would repeat the work.', 'Comparing the two neighbours of an insertion point.'),
      N(27, 'Records the left-hand distance as the best.', 'It beats the right-hand one, or there was no right-hand one.', 'i - list[lo - 1] is positive because that position is before i.', 'Math.min with a -1 sentinel would need special handling.', 'Choosing the nearer of two neighbours.'),
      N(29, 'Appends this query\'s answer to ans.', 'Both neighbours have been compared, so best is final.', 'push keeps query order.', 'ans[q] = best does the same.', 'Saving one result per request.'),
      N(31, 'Returns all the answers.', 'Every query has been searched.', 'ans holds one distance or -1 per query.', 'Printing inside the loop would mix output with work.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n + q log n)', space: 'O(n)', reason: 'One pass files every cell under its color; each query then binary searches one list of at most n positions.' },
  },
  optimal: {
    name: 'Precompute the nearest distance from both sides',
    idea: 'Sweep left to right remembering the last place each color was seen, so every cell knows its distance to each color on its left. Sweep right to left the same way and keep the smaller distance. Then every query is a single table lookup.',
    watch: ['i', 'c', 'q', 'last', 'next', 'near', 'ans'],
    listing: `function solve({ colors, queries }) {
  const n = colors.length;
  const near = [[], [], [], []];
  const last = [-1, -1, -1, -1];
  const next = [-1, -1, -1, -1];
  const ans = [];
  let i = 0, c = 0, q = 0;
  for (i = 0; i < n; i++) {
    last[colors[i]] = i;
    for (c = 1; c <= 3; c++) {
      near[c][i] = last[c] === -1 ? -1 : i - last[c];
    }
  }
  for (i = n - 1; i >= 0; i--) {
    next[colors[i]] = i;
    for (c = 1; c <= 3; c++) {
      if (next[c] !== -1 && (near[c][i] === -1 || next[c] - i < near[c][i])) {
        near[c][i] = next[c] - i;
      }
    }
  }
  for (q = 0; q < queries.length; q++) {
    ans.push(near[queries[q][1]][queries[q][0]]);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Keeps the number of cells, n.', 'Both sweeps run over all n cells.', 'colors.length, read once.', 'Using colors.length inline is equally fine.', 'Naming a size used in several loops.'),
      N(3, 'Makes the distance table, near, one row per color.', 'near[c][i] will be the distance from cell i to the nearest cell of color c, or -1.', 'Rows 1 to 3 are filled; row 0 stays empty.', 'Three separate arrays would need three copies of the loop body.', 'A table of precomputed answers.'),
      N(4, 'Marks every color as not yet seen on the left, last.', 'During the left-to-right sweep, last[c] is the latest index of color c.', '-1 means "not seen yet".', 'Using -Infinity would make the subtraction give Infinity instead of a clear -1.', 'Remembering the most recent occurrence of each key.'),
      N(5, 'Marks every color as not yet seen on the right, next.', 'During the right-to-left sweep, next[c] is the nearest index of color c to the right.', '-1 means "not seen yet".', 'Reusing last after refilling it with -1 works but is easier to misread.', 'Remembering the nearest later occurrence of each key.'),
      N(6, 'Starts the list of answers, ans, empty.', 'One answer per query, in query order.', 'Filled by the lookups at the end.', 'Building it with map over queries reads the same.', 'Collecting one result per request.'),
      N(7, 'Declares the loop counters once.', 'Keeping them alive the whole time lets every step show them.', 'One let statement; the three loops reassign them.', 'Declaring them in each loop works but hides them between loops.', 'Preparing reusable loop state.'),
      N(8, 'Sweeps the cells from left to right, i.', 'Each cell learns how far back each color last appeared.', 'i runs from 0 to n - 1.', 'One sweep cannot see colors on the right; the second sweep covers that.', 'A prefix pass carrying "last seen" state.'),
      N(9, 'Records cell i as the latest sighting of its own color.', 'Cell i is distance 0 from its own color.', 'last at the cell\'s color becomes i.', 'Updating after the inner loop would give the cell a distance to an older sighting.', 'Updating the last-seen table.'),
      N(10, 'Visits the three colors, c.', 'Cell i needs a distance for every color, not just its own.', 'c runs through 1, 2 and 3.', 'Writing three lines by hand would hide the pattern.', 'Filling one column of a small table.'),
      N(11, 'Stores the distance back to the last cell of color c.', 'This is the best answer using only cells on the left (or i itself).', 'If c was never seen, -1; otherwise i - last[c].', 'Storing Infinity would need converting to -1 later.', 'Filling a DP table from the previous state.'),
      N(14, 'Sweeps the cells from right to left, i.', 'Now each cell can also learn about colors on its right.', 'i runs from n - 1 down to 0.', 'A separate right table merged later uses twice the memory.', 'A suffix pass carrying "next seen" state.'),
      N(15, 'Records cell i as the nearest sighting of its color to the right.', 'For cells further left, this is the closest such cell on their right.', 'next at the cell\'s color becomes i.', 'Updating after the inner loop would ignore the cell itself.', 'Updating the next-seen table.'),
      N(16, 'Visits the three colors again, c.', 'Each color\'s distance may improve from the right side.', 'c runs through 1, 2 and 3.', 'Only the colors that changed could be checked, at the cost of more code.', 'Updating one column of a small table.'),
      N(17, 'Checks whether the right-hand cell of color c is closer.', 'The answer is the smaller of the left and right distances.', 'It must exist (not -1), and either no left one exists or it is nearer.', 'Math.min fails when one side is the -1 sentinel.', 'Merging two partial answers.'),
      N(18, 'Stores the right-hand distance instead.', 'It is the nearest cell of color c to cell i.', 'next[c] - i is positive because that cell is on the right.', 'Keeping both distances and choosing at query time costs more memory.', 'Improving a precomputed answer.'),
      N(22, 'Takes the queries one at a time, q.', 'All distances are ready, so each query is a lookup.', 'q runs from 0 to the last query.', 'A map over the queries reads the same.', 'Answering many questions from a table.'),
      N(23, 'Looks up the distance for this query\'s color and index.', 'near already holds the nearest distance for every color and cell.', 'Row = the query\'s color, column = its index.', 'Recomputing per query is what the brute force does.', 'Constant-time lookup after preprocessing.'),
      N(25, 'Returns all the answers.', 'Every query has been looked up.', 'ans holds one distance or -1 per query.', 'Printing inside the loop would mix output with work.', 'The end of a batch of queries.'),
    ],
    complexity: { time: 'O(n + q)', space: 'O(n)', reason: 'Two sweeps over n cells with three colors each, then one table lookup per query; the table holds 3n distances.' },
  },
  teaching: {
    statement: 'A row of cells is painted, each cell in color 1, 2 or 3. You are asked several questions; each one names a cell index and a color. For each question, report how many steps separate that cell from the closest cell of the named color (0 if the cell itself has it), or -1 if no cell in the row has that color.',
    inputFormat: 'colors: a list of 1s, 2s and 3s. queries: pairs "index color", one per line or separated by semicolons.',
    outputFormat: 'A list with one distance (or -1) per query, in the order the queries were given.',
    intuition: 'Since there are only three colors, every cell can learn ahead of time how far it is from each color: a left-to-right sweep finds the distance to the nearest one on the left, a right-to-left sweep the one on the right, and the smaller wins.',
    bruteForce: 'For each query, scan every cell and keep the closest one of the wanted color: O(n · q) time, O(1) extra memory.',
    optimal: 'Precompute a 3 × n table of nearest distances with two sweeps, then answer each query with one lookup: O(n + q) time, O(n) memory. Storing positions per color and binary searching them is a good middle step at O(n + q log n).',
    edgeCases: ['The color does not appear anywhere → -1.', 'The query cell already has the color → 0.', 'A single cell (n = 1) and a single query.', 'All cells of the wanted color lie on one side of the index.'],
    mistakes: ['Looking only to the left (or only to the right) of the index.', 'Using Math.min with the -1 "not found" marker, which always wins.', 'In the binary search, forgetting to check the neighbour before the insertion point.'],
    hints: ['With only three colors, could each cell store its answer for every color in advance?', 'If you know the last place each color appeared while walking left to right, what can you say about the current cell?'],
    interview: 'Ask how many colors there are; the three-color limit is what makes the 3 × n table cheap. Offer the per-color position lists with binary search first, then the two-sweep table, and compare their memory and query cost.',
  },
  examples: [
    { name: 'Mixed row, four queries', raw: { colors: '2, 1, 1, 3, 2, 3, 1, 2', queries: '0 3; 5 1; 7 2; 3 1' }, why: 'Nearest targets lie on the right, on the left and on the cell itself: answers [3, 1, 0, 1].' },
    { name: 'Color missing', raw: { colors: '1, 1, 2, 1', queries: '2 3; 0 2' }, why: 'Color 3 never appears, so the first answer is -1; the second is 2.' },
    { name: 'One cell', raw: { colors: '3', queries: '0 3' }, why: 'The smallest input: the cell itself has the color, distance 0.' },
    { name: 'Target only on the far left', raw: { colors: '2, 1, 1, 1, 1', queries: '4 2; 0 1' }, why: 'The only 2 is at the start, so the search ends past every position and must use the left neighbour: [4, 1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const top = rand() < 0.3 ? 2 : 3;
    const colors = Array.from({ length: n }, () => randInt(rand, 1, top));
    const q = randInt(rand, 1, MAX_Q);
    const queries = Array.from({ length: q }, () => `${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 1, 3))}`);
    return { colors: colors.join(', '), queries: queries.join('; ') };
  },
});
