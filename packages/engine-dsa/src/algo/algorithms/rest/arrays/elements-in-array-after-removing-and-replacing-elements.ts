import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Query = [number, number];

interface In {
  readonly nums: number[];
  readonly queries: Query[];
}

const MAX_N = 6;
const MAX_Q = 5;
const MAX_TIME = 20;
const INT = /^\d+$/;

const header = solveNote(
  'answers each [time, index] query with the value at that index of the shrinking-and-regrowing array at that minute, or -1',
  'nums and queries (a list of [time, index] pairs)',
  'A plain function fits: every query is answered on its own and the answers are collected in order.',
  'Questions about a process that repeats with a fixed period: reduce the time modulo the period first.',
);

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('queries', 'Enter at least one query as "time index", one per line or separated by ;.');
  if (parts.length > MAX_Q) return err('queries', `${S(parts.length)} queries is over the limit of ${S(MAX_Q)}.`);
  const out: Query[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('queries', `"${part}" should be two whole numbers: time and index.`);
    const [ts, is] = t as [string, string];
    if (!INT.test(ts) || !INT.test(is)) return err('queries', `"${part}" should be two whole numbers: time and index.`);
    const time = Number(ts);
    const index = Number(is);
    if (time > MAX_TIME) return err('queries', `Time ${ts} is outside 0 to ${S(MAX_TIME)}.`);
    if (index > n - 1) return err('queries', `Index ${is} is outside 0 to ${S(n - 1)}, the positions of nums.`);
    out.push([time, index]);
  }
  return { ok: true, input: out };
}

export const elementsInArrayAfterRemovingAndReplacingElements = problem<In, number[]>({
  id: 'elements-in-array-after-removing-and-replacing-elements',
  title: 'Elements in Array After Removing and Replacing Elements',
  source: restCredit(739, 'Elements in Array After Removing and Replacing Elements', [
    tufPage('elements-in-array-after-removing-and-replacing-elements', 'Elements in Array After Removing and Replacing Elements'),
    doocs(2113, 'Elements in Array After Removing and Replacing Elements'),
    leetcode('elements-in-array-after-removing-and-replacing-elements', 2113, 'Elements in Array After Removing and Replacing Elements'),
  ]),
  family: 'array',
  catalogueIds: ['t0739'],
  fields: [
    { name: 'nums', label: 'Starting array', hint: 'Whole numbers from 0 to 100, separated by commas. 1 to 6 of them.' },
    { name: 'queries', label: 'Queries', hint: 'One query per line (or separated by ;) as "time index", e.g. "3 1". Time 0 to 20, index 0 to the last position of nums. 1 to 5 queries.', multiline: true },
  ],
  limits: '1–6 numbers, each 0–100; 1–5 queries with time 0–20 and index inside nums. (The original allows 100 numbers and 100,000 queries with time up to 100,000; small times keep the minute-by-minute simulation readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_N, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const q = parseQueries(raw['queries'], a.input.length);
    if (!q.ok) return q;
    return { ok: true, input: { nums: a.input, queries: q.input } };
  },
  oracle({ nums, queries }) {
    const n = nums.length;
    const states = Array.from({ length: 2 * n }, (_, t) => (t < n ? nums.slice(t) : nums.slice(0, t - n)));
    return queries.map(([time, index]) => states[time % (2 * n)]?.[index] ?? -1);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const index = typeof v['index'] === 'number' ? v['index'] : null;
    if (Array.isArray(v['arr'])) {
      const arr = v['arr'] as number[];
      const marks: Record<string, number> = {};
      if (index !== null && index < arr.length) marks['index'] = index;
      return arrayViz(arr, { marks, highlight: Object.values(marks) });
    }
    const n = input.nums.length;
    const t = typeof v['t'] === 'number' ? v['t'] : null;
    if (t === null) return arrayViz(input.nums);
    const range: [number, number] | null = t < n ? [t, n - 1] : t > n ? [0, t - n - 1] : null;
    const marks: Record<string, number> = {};
    if (index !== null && range !== null) {
      const at = t < n ? t + index : index;
      if (at <= range[1]) marks['answer'] = at;
    }
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Simulate every minute',
    idea: 'For each query, start from a fresh copy of nums and play the process minute by minute: remove the first element while shrinking, append the next original element while growing, switching direction when the array is empty or full. Then read the index. A query at time t costs t steps.',
    watch: ['n', 'time', 'index', 'arr', 'shrinking', 'minute', 'ans'],
    listing: `function solve({ nums, queries }) {
  const n = nums.length;
  const ans = [];
  for (const [time, index] of queries) {
    const arr = nums.slice();
    let shrinking = true;
    for (let minute = 1; minute <= time; minute++) {
      if (shrinking) {
        arr.shift();
      } else {
        arr.push(nums[arr.length]);
      }
      if (arr.length === 0) {
        shrinking = false;
      } else if (arr.length === n) {
        shrinking = true;
      }
    }
    ans.push(index < arr.length ? arr[index] : -1);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads the length of the starting array, n.', 'The array is full again when it reaches n elements.', 'nums.length, read once.', 'Reading nums.length each time works but says less.', 'Naming a size used in several places.'),
      N(3, 'Starts an empty list of answers, ans.', 'Each query gets one answer, in the order asked.', 'Answers are appended with push.', 'Preallocating an array of length q is an equal choice.', 'Collecting one result per query.'),
      N(4, 'Takes the queries one at a time, naming time and index.', 'Each query is answered by its own simulation.', 'Array destructuring splits each [time, index] pair.', 'Sorting queries by time and simulating once would share the work.', 'Reading a list of pairs one pair at a time.'),
      N(5, 'Makes a fresh copy of the starting array, arr.', 'Every query\'s simulation starts at minute 0 from nums.', 'slice copies, so changing arr never changes nums.', 'Changing nums itself would break the next query.', 'Copying input before simulating on it.'),
      N(6, 'Starts in the shrinking phase.', 'The process begins by removing elements from the front.', 'true means "remove", false means "put back".', 'Comparing minute with n each time would avoid the flag.', 'A two-state machine stored in a boolean.'),
      N(7, 'Plays the minutes from 1 up to the query time.', 'The array at minute time is what the query asks about.', 'minute runs from 1 to time; time 0 runs no minute.', 'Jumping with time % (2n) is the optimal version.', 'Step-by-step simulation of a process.'),
      N(8, 'Checks whether the array is in the shrinking phase.', 'Shrinking removes, growing appends.', 'Reads the shrinking flag set by earlier minutes.', 'Testing arr.length against a counter works too but is harder to follow.', 'Branching on the state of a machine.'),
      N(9, 'Removes the first element of the array.', 'Each shrinking minute takes away the leftmost element.', 'shift removes index 0 and slides the rest left.', 'Keeping a start offset would avoid shifting, at the cost of clarity.', 'Taking from the front of a queue.'),
      N(11, 'Appends the next original element.', 'Each growing minute puts back the element that belongs next.', 'arr holds nums[0..len - 1], so nums[arr.length] comes next.', 'Keeping a separate counter for the next index works equally.', 'Rebuilding an array prefix one element at a time.'),
      N(13, 'Checks whether the array has just become empty.', 'An empty array starts the growing phase.', 'A length test after this minute\'s change.', 'Checking before the change would switch a minute too early.', 'Detecting the end of a phase.'),
      N(14, 'Switches to the growing phase.', 'Nothing is left to remove, so elements start coming back.', 'The flag becomes false.', 'Toggling with !shrinking is equal but hides which phase starts.', 'Changing state in a two-state machine.'),
      N(15, 'Checks whether the array is full again.', 'A full array starts the next shrinking phase.', 'A length test against n, taken only if the array is not empty.', 'Testing both conditions with separate ifs works the same.', 'Detecting the end of a phase.'),
      N(16, 'Switches back to the shrinking phase.', 'Every original element is back, so removal starts again.', 'The flag becomes true.', 'Toggling with !shrinking is equal but hides which phase starts.', 'Changing state in a two-state machine.'),
      N(19, 'Records the value at index, or -1 if the array is too short.', 'The query asks for a position that may not exist at that minute.', 'The ternary checks the length before reading.', 'Reading arr[index] alone would give undefined, not -1.', 'Bounds-checked lookup with a default.'),
      N(21, 'Returns the answers in query order.', 'Every query has been simulated and answered.', 'ans holds one value per query.', 'Returning a map from query to answer would lose duplicates.', 'The end of a batch of independent queries.'),
    ],
    complexity: { time: 'O(q·T·n)', space: 'O(n)', reason: 'Each of the q queries replays up to T minutes, and each shift or copy can move up to n elements; one array copy is kept.' },
  },
  optimal: {
    name: 'Reduce the time modulo the cycle',
    idea: 'The array returns to its start every 2n minutes, so only time mod 2n matters. Call it t. If t < n the array is nums from position t to the end; otherwise it is the first t - n elements of nums. Each query is then one bounds check and one read.',
    watch: ['n', 'time', 'index', 't', 'ans'],
    listing: `function solve({ nums, queries }) {
  const n = nums.length;
  const ans = [];
  for (const [time, index] of queries) {
    const t = time % (2 * n);
    if (t < n && index < n - t) {
      ans.push(nums[t + index]);
    } else if (t >= n && index < t - n) {
      ans.push(nums[index]);
    } else {
      ans.push(-1);
    }
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Reads the length of the starting array, n.', 'The cycle length and both phase lengths depend on it.', 'nums.length, read once.', 'Reading nums.length each time works but says less.', 'Naming a size used in several places.'),
      N(3, 'Starts an empty list of answers, ans.', 'Each query gets one answer, in the order asked.', 'Answers are appended with push.', 'Preallocating an array of length q is an equal choice.', 'Collecting one result per query.'),
      N(4, 'Takes the queries one at a time, naming time and index.', 'Each query is answered on its own in constant time.', 'Array destructuring splits each [time, index] pair.', 'Indexing q[0] and q[1] works but reads worse.', 'Reading a list of pairs one pair at a time.'),
      N(5, 'Finds where in the cycle this minute falls, t.', 'Every 2n minutes the array is back to nums, so earlier cycles change nothing.', 'n minutes of removing plus n of putting back make one cycle.', 'Simulating every minute gives the same state far more slowly.', 'Reducing time in a periodic process with %.'),
      N(6, 'Checks for the shrinking half with index inside the array.', 'For t < n the array is nums[t..n - 1], which has n - t elements.', 'Both parts must hold; && stops at the first false one.', 'Splitting into nested ifs works but adds lines.', 'Bounds-checking a position in a computed window.'),
      N(7, 'Records the value t places further along nums.', 'Position index of the shrunken array is position t + index of nums.', 'The first t elements have been removed from the front.', 'Building the shrunken array with slice would cost O(n).', 'Translating an index through a removed prefix.'),
      N(8, 'Checks for the growing half with index inside the array.', 'For t ≥ n the array is nums[0..t - n - 1], which has t - n elements.', 'Taken only when the first case failed.', 'Using t > n alone would be equal because t - n is 0 when t is n.', 'Bounds-checking a position in a computed window.'),
      N(9, 'Records the value at the same position of nums.', 'The regrowing array is a prefix of nums, so positions match.', 'A direct read of nums[index].', 'Building the prefix with slice would cost O(n).', 'Reading through a prefix view of an array.'),
      N(11, 'Records -1 because the position does not exist at this minute.', 'The array is too short, or empty when t equals n.', 'The else branch catches every out-of-range case.', 'Throwing an error would not match the asked output.', 'A default answer for an out-of-range lookup.'),
      N(14, 'Returns the answers in query order.', 'Every query has been answered.', 'ans holds one value per query.', 'Returning a map from query to answer would lose duplicates.', 'The end of a batch of independent queries.'),
    ],
    complexity: { time: 'O(q)', space: 'O(1)', reason: 'Each of the q queries takes a modulo, a bounds check and one read; nothing but the answer list is stored.' },
  },
  teaching: {
    statement: 'An array nums of length n changes once per minute. Starting at minute 0 with nums, each minute the first element is removed, until the array is empty. Then each minute the next element of nums is appended at the end, until the array equals nums again, and the whole cycle repeats for ever. Each query [time, index] asks for the element at position index at that minute, or -1 if the array is shorter than index + 1.',
    inputFormat: 'nums: a list of whole numbers. queries: a list of [time, index] pairs.',
    outputFormat: 'A list with one answer per query, in the same order.',
    intuition: 'The process is periodic with period 2n. In the first half the array is a suffix of nums, in the second half a prefix. Knowing which, and its length, answers any query without simulating.',
    bruteForce: 'Simulate each query minute by minute from nums: O(T) array changes per query, each up to O(n).',
    optimal: 'Reduce time modulo 2n, decide suffix or prefix, check the bounds, read one element: O(1) per query, O(q) in total.',
    edgeCases: ['n = 1 → the array alternates between [nums[0]] and [], so even times give the value and odd times -1.', 'time = 0 → the array is nums itself.', 'time a multiple of 2n → back to nums; time ≡ n (mod 2n) → empty, every query gives -1.', 'A single query is the smallest batch.'],
    mistakes: ['Using a period of n instead of 2n.', 'Off-by-one at t = n, where the array is empty, not full.', 'In the shrinking half, reading nums[index] instead of nums[t + index].'],
    hints: ['After how many minutes is the array exactly nums again?', 'At minute t within a cycle, is the array the end of nums or the start of nums, and how long is it?'],
    interview: 'Draw the first 2n minutes as a table, spot the period, then write the two cases. Mention that time can be huge, so simulation is out, and each query is O(1).',
  },
  examples: [
    { name: 'A full cycle and a bit', raw: { nums: '3, 8, 5', queries: '0 2; 2 0; 3 1; 4 0; 7 1' }, why: 'Covers the start, the shrinking half, the empty minute, the growing half and a time past one cycle: [5, 5, -1, 3, 5].' },
    { name: 'One element', raw: { nums: '9', queries: '0 0; 1 0; 2 0; 5 0' }, why: 'With n = 1 the array flips between [9] and empty every minute: [9, -1, 9, -1].' },
    { name: 'Index past the end', raw: { nums: '1, 2, 3, 4', queries: '1 3; 6 1' }, why: 'At minute 1 only three elements remain, so index 3 gives -1; at minute 6 the array is [1, 2], so index 1 gives 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const nums = Array.from({ length: n }, () => randInt(rand, 0, 100));
    const q = randInt(rand, 1, MAX_Q);
    const queries = Array.from({ length: q }, () => `${S(randInt(rand, 0, MAX_TIME))} ${S(randInt(rand, 0, n - 1))}`);
    return { nums: nums.join(', '), queries: queries.join('; ') };
  },
});
