import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, nums, page, problem, randInt, restCredit, solveNote } from '../kit.js';

type Update = [number, number, number];

interface In {
  readonly length: number;
  readonly updates: Update[];
}

const header = solveNote(
  'returns the array of the given length, starting all 0, after every range update has been applied',
  'length and updates',
  'A plain function; the updates are read once and never changed.',
  'Batch edits to ranges: price changes over date ranges, seat bookings over flight legs.',
);

const MAX_UPDATES = 6;

function parseUpdates(raw: string | undefined, length: number): Parsed<Update[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length > MAX_UPDATES) return err('updates', `${String(lines.length)} updates is over the limit of ${String(MAX_UPDATES)}.`);
  const out: Update[] = [];
  for (const [k, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 3 || !parts.every((p) => /^-?\d+$/.test(p))) {
      return err('updates', `Update ${String(k + 1)} ("${line}") should be three whole numbers: start end inc.`);
    }
    const [start, end, inc] = parts.map(Number) as [number, number, number];
    if (start < 0 || end >= length || start > end) {
      return err('updates', `Update ${String(k + 1)}: need 0 ≤ start ≤ end ≤ ${String(length - 1)} (the last index).`);
    }
    if (inc < -1000 || inc > 1000) return err('updates', `Update ${String(k + 1)}: inc ${String(inc)} is outside -1000 to 1000.`);
    out.push([start, end, inc === 0 ? 0 : inc]);
  }
  return { ok: true, input: out };
}

export const rangeAddition = problem<In, number[]>({
  id: 'range-addition',
  title: 'Range Addition',
  source: restCredit(419, 'Range Addition', [
    page('TakeUForward practice page: "Range Addition"', 'https://takeuforward.org/practice/dsa/range-addition'),
    doocs(370, 'Range Addition'),
    leetcode('range-addition', 370, 'Range Addition'),
  ]),
  family: 'array',
  catalogueIds: ['t0419'],
  fields: [
    { name: 'length', label: 'Length', hint: 'A whole number from 1 to 10: the size of the array, which starts as all 0s.' },
    { name: 'updates', label: 'Updates', hint: 'One update per line (or separated by ;): start end inc. 0 to 6 updates; leave empty for none.' },
  ],
  limits: 'length 1–10; 0–6 updates, each 0 ≤ start ≤ end < length and -1000 ≤ inc ≤ 1000. (The original allows length up to 100,000 and 10,000 updates; small sizes keep every cell visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['length'], 'length', 1, 10);
    if (!n.ok) return n;
    const u = parseUpdates(raw['updates'], n.input);
    if (!u.ok) return u;
    return { ok: true, input: { length: n.input, updates: u.input } };
  },
  oracle({ length, updates }) {
    return Array.from({ length }, (_, i) => updates.filter(([s, e]) => s <= i && i <= e).reduce((sum, [, , inc]) => sum + inc, 0));
  },
  format: (o) => `[${o.map((x) => S(x === 0 ? 0 : x)).join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['arr'])) {
      const arr = nums(v['arr']);
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < arr.length) marks['i'] = v['i'];
      const range: readonly [number, number] | null = typeof v['start'] === 'number' && typeof v['end'] === 'number' ? [v['start'], v['end']] : null;
      const settled = typeof v['running'] === 'number' && typeof v['i'] === 'number' ? Array.from({ length: Math.min(v['i'], arr.length) }, (_, k) => k) : [];
      return arrayViz(arr, { marks, highlight: Object.values(marks), range, settled });
    }
    if (Array.isArray(v['diff'])) {
      const diff = nums(v['diff']);
      const marks: Record<string, number> = {};
      if (typeof v['start'] === 'number') marks['start'] = v['start'];
      if (typeof v['end'] === 'number') marks['end + 1'] = v['end'] + 1;
      return arrayViz(diff, { marks, highlight: Object.values(marks) });
    }
    return arrayViz(new Array<number>(input.length).fill(0));
  },
  brute: {
    name: 'Apply each update cell by cell',
    idea: 'Start with an array of 0s. For every update, walk from its start index to its end index and add its amount to each cell. Easy to follow, but a wide update touches many cells, so the cost is updates × length in the worst case.',
    watch: ['arr', 'start', 'end', 'inc', 'i'],
    listing: `function solve({ length, updates }) {
  const arr = new Array(length).fill(0);
  for (const [start, end, inc] of updates) {
    for (let i = start; i <= end; i++) {
      arr[i] += inc;
    }
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Creates the result array, all 0s.', 'The problem says every cell starts at 0 before any update.', 'new Array(length) makes the slots; fill(0) sets each one to 0.', 'Array.from({ length }, () => 0) does the same.', 'Starting an accumulator array.'),
      N(3, 'Takes the next update and unpacks its start, end and amount.', 'Every update has to be applied once, in any order (addition does not care about order).', 'Array destructuring names the three numbers of the update.', 'Reading u[0], u[1], u[2] works too, but names read better.', 'Looping over a list of records.'),
      N(4, 'Walks over every index the update covers.', 'The update affects start through end, both included.', 'i runs from start up to and including end, hence <=.', 'Using < end would miss the last cell of every range.', 'Visiting an inclusive range.'),
      N(5, 'Adds the update\'s amount to this cell.', 'Each covered cell receives the amount once per update.', 'The += adds inc, which may be negative.', 'Nothing simpler; this is the direct meaning of the update.', 'Applying a change to one cell.'),
      N(8, 'Returns the array after all updates.', 'Every update has been added to every cell it covers.', 'arr is returned as it stands.', 'Returning a copy is unnecessary because arr is new.', 'The end of a direct simulation.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'Each of the m updates can cover all n cells; the result array itself takes n slots.' },
  },
  optimal: {
    name: 'Difference array, then one running sum',
    idea: 'Instead of touching every covered cell, mark only where an update starts (+inc) and where it stops (-inc just after its end). Then a single running sum from left to right turns those marks into the real values: the +inc switches the amount on, the -inc switches it off.',
    watch: ['diff', 'start', 'end', 'inc', 'arr', 'running', 'i'],
    listing: `function solve({ length, updates }) {
  const diff = new Array(length + 1).fill(0);
  for (const [start, end, inc] of updates) {
    diff[start] += inc;
    diff[end + 1] -= inc;
  }
  const arr = new Array(length).fill(0);
  let running = 0;
  for (let i = 0; i < length; i++) {
    running += diff[i];
    arr[i] = running;
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Creates the difference array, one slot longer than the result.', 'diff[k] will hold how much the value changes when moving from cell k - 1 to cell k.', 'length + 1 slots, so an update ending at the last cell still has a place to write its "stop" mark.', 'Using length slots and skipping the write when end + 1 == length also works, with an extra check.', 'Setting up a difference array for range updates.'),
      N(3, 'Takes the next update and unpacks its start, end and amount.', 'Each update leaves exactly two marks, whatever its width.', 'Array destructuring names the three numbers.', 'The order of updates does not matter, because the marks are only added together.', 'Looping over a list of records.'),
      N(4, 'Marks where the update switches on: diff[start] += inc.', 'From start onwards, every cell should be inc higher.', 'Adds inc at the first covered index.', 'Writing = instead of += would erase marks from earlier updates at the same index.', 'Opening a range in a difference array.'),
      N(5, 'Marks where the update switches off: diff[end + 1] -= inc.', 'From end + 1 onwards the extra inc must disappear again.', 'Subtracts inc just after the last covered index.', 'Subtracting at end instead would remove the amount one cell too early.', 'Closing a range in a difference array.'),
      N(7, 'Creates the result array, all 0s.', 'The running sum will fill it in one pass.', 'new Array(length).fill(0) sizes it exactly to the answer.', 'Turning diff into prefix sums in place and slicing also works, saving one array.', 'Preparing the output of a prefix-sum pass.'),
      N(8, 'Starts the running sum at 0.', 'Before index 0 no update is active, so the amount is 0.', 'A plain number that collects the marks seen so far.', 'Reading arr[i - 1] instead needs a special case for i = 0.', 'Starting a prefix sum.'),
      N(9, 'Visits every result index from left to right.', 'A running sum only works in order: each value builds on the one before.', 'i runs from 0 to length - 1; the extra diff slot is never read.', 'Going right to left would need the marks the other way round.', 'A prefix-sum pass.'),
      N(10, 'Adds the mark at this index to the running sum.', 'The marks say which updates switch on or off here; the sum of all marks so far is the total amount active at i.', 'running += diff[i].', 'Summing diff[0..i] from scratch each time would be O(n²) again.', 'Turning differences back into values.'),
      N(11, 'Stores the running sum as the value of cell i.', 'It is exactly the sum of every update covering i.', 'A plain assignment.', 'Nothing simpler; arr[i] is the answer for this cell.', 'Writing out a prefix sum.'),
      N(13, 'Returns the finished array.', 'Every cell has received its total.', 'arr is returned as it stands.', 'Returning diff would give the marks, not the values.', 'The end of a difference-array computation.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'Each of the m updates writes two marks in O(1); one pass over the n cells turns them into values. The difference array and result take O(n).' },
  },
  teaching: {
    statement: 'An array of a given length starts with every cell equal to 0. You are given a list of updates; each one names a start index, an end index (both included) and an amount, and adds that amount to every cell from start to end. Return the array after all updates have been applied.',
    inputFormat: 'length: the size of the array. updates: a list of triples (start, end, inc) with 0 ≤ start ≤ end < length; inc may be negative.',
    outputFormat: 'The final array, as a list of numbers.',
    intuition: 'An update is really two events: "from here on, add inc" and "from here on, stop adding it". Record only those two events, then walk left to right keeping a running total of the events seen. That running total is the value of each cell.',
    bruteForce: 'Loop over each update and add inc to every covered cell: O(n · m) time.',
    optimal: 'Difference array: two marks per update, then one prefix-sum pass: O(n + m) time, O(n) memory.',
    edgeCases: ['No updates → the answer is all 0s.', 'length = 1 → every update is (0, 0, inc).', 'An update ending at the last index writes its stop mark into the extra slot, which is never read.', 'Negative amounts, and updates that cancel each other out.', 'With 100,000 cells and 10,000 wide updates, the cell-by-cell method does about a billion additions.'],
    mistakes: ['Putting the stop mark at end instead of end + 1.', 'Making the difference array exactly length long and then writing past its end.', 'Overwriting a mark with = instead of adding to it when two updates share an index.'],
    hints: ['If an update covers indices 2 to 5, how does cell 2 differ from cell 1? How does cell 6 differ from cell 5? What about the cells in between?', 'Can you record only those two differences per update and rebuild the values afterwards?'],
    interview: 'Start with the direct loop and its O(n · m) cost, then describe the difference array as "add at the start, subtract after the end, then prefix sum". Mention that the same trick works in 2D (four corner marks) and that a Fenwick tree handles updates mixed with queries.',
  },
  examples: [
    { name: 'Overlapping updates', raw: { length: '5', updates: '1 3 2\n2 4 3\n0 2 -2' }, why: 'Three updates overlap, one with a negative amount; the result is [-2, 0, 3, 5, 3].' },
    { name: 'No updates', raw: { length: '4', updates: '' }, why: 'The empty list of updates leaves every cell at 0.' },
    { name: 'Length 1', raw: { length: '1', updates: '0 0 7\n0 0 -3' }, why: 'The smallest array; both updates end at the last index, so their stop marks land in the extra slot.' },
    { name: 'Updates that cancel', raw: { length: '6', updates: '0 5 4\n2 3 -4' }, why: 'The second update removes the first one in the middle, leaving [4, 4, 0, 0, 4, 4].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const m = randInt(rand, 0, MAX_UPDATES);
    const big = rand() < 0.2;
    const lines: string[] = [];
    for (let k = 0; k < m; k++) {
      const s = randInt(rand, 0, n - 1);
      const e = randInt(rand, s, n - 1);
      const inc = big ? randInt(rand, -1000, 1000) : randInt(rand, -9, 9);
      lines.push(`${S(s)} ${S(e)} ${S(inc)}`);
    }
    return { length: S(n), updates: lines.join('\n') };
  },
});
