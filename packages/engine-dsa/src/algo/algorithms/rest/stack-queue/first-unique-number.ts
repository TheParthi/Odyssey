import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = ['show', 0] | ['add', number];

interface In {
  readonly nums: number[];
  readonly ops: Op[];
}

const MAX_NUMS = 6;
const MAX_OPS = 8;
const HI = 100000000;

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);
const num = (x: unknown): number => (typeof x === 'number' ? x : 0);

function parseOps(raw: string | undefined): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one call: "show" or "add <number>", one per line (or separated by ;).');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/\s+/);
    const at = `Call ${S(i + 1)} ("${line}")`;
    if (parts.length === 1 && parts[0] === 'show') {
      ops.push(['show', 0]);
      continue;
    }
    const v = parts[1];
    if (parts.length !== 2 || parts[0] !== 'add' || v === undefined) return err('ops', `${at} must be "show" or "add <number>".`);
    if (!/^\d+$/.test(v) || Number(v) < 1 || Number(v) > HI) return err('ops', `${at}: the value must be a whole number from 1 to ${S(HI)}.`);
    ops.push(['add', Number(v)]);
  }
  return { ok: true, input: ops };
}

const header = solveNote(
  'creates one FirstUnique object from nums, replays every call in ops and returns the answers of the show calls',
  'nums, the starting values, and ops, the list of calls',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions over a stream, where a query must reflect everything added so far.',
);

const driver = [
  N(2, 'Creates the FirstUnique object, fu, from the starting values.', 'Every later call must reach the same object and its memory.', 'new runs the constructor once with nums.', 'A plain function with outside state would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
  N(3, 'Starts the empty list out for the answers of the show calls.', 'Only showFirstUnique returns something; add returns nothing.', 'Each show call pushes one number.', 'Recording a null for every add, as some judges do, adds nothing to learn from.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next call: its name op and its value.', 'Calls must be replayed in the order given.', 'Each call is a pair such as ["add", 5] or ["show", 0].', 'Parsing the text here would mix input handling into the algorithm.', 'Replaying a script of method calls.'),
  N(5, 'Checks whether this call is a show.', 'The two kinds of call go to different methods.', 'A string comparison on the call name.', 'A lookup table of methods would also dispatch, but less plainly.', 'Dispatching a scripted call.'),
  N(6, 'Asks for the first unique value now and records the answer.', 'The answer must reflect every value added so far.', 'showFirstUnique returns a value or -1, which push appends to out.', 'Printing it would leave nothing to compare.', 'Running one query of a design problem.'),
  N(8, 'Adds the value to the stream.', 'Later show calls must take it into account.', 'add returns nothing; it only updates the object.', 'Rebuilding the object with the longer list would lose the point of the design.', 'Running one update of a design problem.'),
  N(11, 'Returns the answers of the show calls, in order.', 'Every call has been replayed.', 'out holds one number per show.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
  N(13, 'Declares the FirstUnique class.', 'The problem asks for an object that remembers the stream between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A closure over a list and a map would be an equivalent design.', 'Design questions that wrap state behind methods.'),
];

export const firstUniqueNumber = problem<In, number[]>({
  id: 'first-unique-number',
  title: 'First Unique Number',
  source: restCredit(474, 'First Unique Number', [tufPage('first-unique-number', 'First Unique Number'), doocs(1429, 'First Unique Number'), leetcode('first-unique-number', 1429, 'First Unique Number')]),
  family: 'stack-queue',
  catalogueIds: ['t0474'],
  fields: [
    { name: 'nums', label: 'Starting values', hint: `Whole numbers from 1 to ${S(HI)}, separated by commas. 1 to ${S(MAX_NUMS)} of them.` },
    { name: 'ops', label: 'Calls', hint: `One call per line (or separated by ;): "show" or "add <number>". 1 to ${S(MAX_OPS)} calls.`, multiline: true },
  ],
  limits: `1–${S(MAX_NUMS)} starting values and 1–${S(MAX_OPS)} calls; every value from 1 to 10⁸. (The original allows 10⁵ starting values and 5·10⁴ calls.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_NUMS, lo: 1, hi: HI });
    if (!a.ok) return a;
    const o = parseOps(raw['ops']);
    if (!o.ok) return o;
    return { ok: true, input: { nums: a.input, ops: o.input } };
  },
  oracle({ nums: start, ops }) {
    const stream = [...start];
    const answers: number[] = [];
    for (const [op, value] of ops) {
      if (op === 'add') stream.push(value);
      else answers.push(stream.find((x) => stream.indexOf(x) === stream.lastIndexOf(x)) ?? -1);
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const q = Array.isArray(v['this.q']) ? nums(v['this.q']) : null;
    if (q === null) return arrayViz(input.nums);
    const count = v['this.count'] instanceof Map ? (v['this.count'] as Map<unknown, unknown>) : new Map<unknown, unknown>();
    const head = typeof v['this.head'] === 'number' ? v['this.head'] : 0;
    const dead = q.flatMap((x, k) => (k < head || num(count.get(x)) > 1 ? [k] : []));
    const marks: Record<string, number> = {};
    if (head < q.length) marks['head'] = head;
    return arrayViz(q, { marks, highlight: Object.values(marks), settled: dead });
  },
  brute: {
    name: 'Keep the whole stream and count on every show',
    idea: 'Store every value in arrival order. To answer show, walk the stream and, for each value, count how many times it appears in the whole stream; the first one seen exactly once is the answer. add is O(1), but each show costs O(n²) for a stream of n values.',
    watch: ['op', 'value', 'out', 'this.all', 'x', 'seen', 'y'],
    pic(v, input) {
      const all = Array.isArray(v['this.all']) ? nums(v['this.all']) : input.nums;
      const x = v['x'];
      const hit = typeof x === 'number' ? all.flatMap((y, k) => (y === x ? [k] : [])) : [];
      return arrayViz(all, { highlight: hit });
    },
    listing: `function solve({ nums, ops }) {
  const fu = new FirstUnique(nums);
  const out = [];
  for (const [op, value] of ops) {
    if (op === 'show') {
      out.push(fu.showFirstUnique());
    } else {
      fu.add(value);
    }
  }
  return out;
}
class FirstUnique {
  constructor(nums) {
    this.all = [];
    for (const x of nums) {
      this.add(x);
    }
  }
  showFirstUnique() {
    for (const x of this.all) {
      let seen = 0;
      for (const y of this.all) {
        if (y === x) seen++;
      }
      if (seen === 1) {
        return x;
      }
    }
    return -1;
  }
  add(value) {
    this.all.push(value);
  }
}`,
    notes: [
      header,
      ...driver,
      N(14, 'Runs once when the object is created, with the starting values.', 'The starting values are simply the first part of the stream.', 'It sets up an empty stream and adds each value.', 'Copying nums directly would skip add, but then the two paths could drift apart.', 'Building an object\'s state from initial data.'),
      N(15, 'Starts this.all, the whole stream in arrival order.', 'show needs every value and its position to decide what is unique.', 'An empty array filled by add.', 'A count map next to it saves the inner count loop (the optimal version).', 'Keeping a full event history.'),
      N(16, 'Takes each starting value x in order.', 'They arrive before any call, in the given order.', 'for…of walks nums from first to last.', 'Spreading nums into this.all in one line also works.', 'Loading initial data through the public method.'),
      N(17, 'Adds x to the stream through add.', 'Starting values and later values are treated the same way.', 'Calls the same method the judge uses.', 'Duplicating add\'s body here would repeat code.', 'Reusing an update method during construction.'),
      N(20, 'Defines showFirstUnique: the oldest value that appears exactly once.', 'This is the query the problem is about.', 'It returns that value, or -1 if every value is repeated.', 'Caching the answer between calls would need care on every add.', 'A query over the whole history.'),
      N(21, 'Takes each value x of the stream, oldest first.', 'The first value that turns out unique is the answer, so order matters.', 'for…of walks this.all from the front.', 'Walking from the back would find the newest unique value instead.', 'Scanning a history in arrival order.'),
      N(22, 'Starts the counter seen for value x at 0.', 'x is unique exactly when it occurs once in the whole stream.', 'A fresh counter for every candidate.', 'indexOf and lastIndexOf could test uniqueness without counting.', 'Counting occurrences by brute force.'),
      N(23, 'Takes every value y of the stream to compare with x.', 'Occurrences of x may be anywhere, before or after it.', 'A second full pass over this.all.', 'A count map would answer in O(1) instead of this O(n) pass.', 'The inner loop of an all-pairs count.'),
      N(24, 'Counts y if it equals x.', 'Each equal value is one more occurrence of x.', 'seen grows by one on a match.', 'Stopping once seen reaches 2 would save some work.', 'Counting matches in a scan.'),
      N(26, 'Checks whether x occurred exactly once.', 'Then x is the oldest unique value, since older ones failed.', 'Compares the finished count with 1.', 'Checking seen < 2 is the same, as x itself always counts once.', 'Testing a candidate after measuring it.'),
      N(27, 'Returns x as the first unique value.', 'No older value was unique, so x is the answer.', 'Leaves the method at once.', 'Collecting all unique values first would waste work.', 'Early exit when the first match is found.'),
      N(30, 'Returns -1: every value in the stream is repeated.', 'The problem asks for -1 when there is no unique value.', 'Reached only after every candidate failed.', 'Returning null would not match the required output.', 'The "not found" answer of a search.'),
      N(32, 'Defines add: put one more value on the stream.', 'The judge calls it to extend the stream.', 'It returns nothing.', 'Recomputing an answer here would make add slow instead of show.', 'The update half of a design problem.'),
      N(33, 'Appends value to the end of the stream.', 'Newer values must come after older ones for "first" to make sense.', 'push adds at the end in O(1).', 'unshift would reverse the meaning of "first".', 'Recording an arrival in order.'),
    ],
    complexity: { time: 'O(1) per add, O(n²) per show', space: 'O(n)', reason: 'show compares each of the n stored values with all n values; add only appends. The stream keeps all n values ever added.' },
  },
  optimal: {
    name: 'Count map plus a lazily cleaned queue',
    idea: 'Keep a map from value to how many times it has arrived, and a queue of values in the order they first arrived. show drops values from the front of the queue while they are repeated; each value is dropped at most once, so the cleaning costs O(1) per call on average.',
    watch: ['op', 'value', 'out', 'this.q', 'this.head', 'this.count', 'x', 'c'],
    listing: `function solve({ nums, ops }) {
  const fu = new FirstUnique(nums);
  const out = [];
  for (const [op, value] of ops) {
    if (op === 'show') {
      out.push(fu.showFirstUnique());
    } else {
      fu.add(value);
    }
  }
  return out;
}
class FirstUnique {
  constructor(nums) {
    this.count = new Map();
    this.q = [];
    this.head = 0;
    for (const x of nums) {
      this.add(x);
    }
  }
  showFirstUnique() {
    while (this.head < this.q.length && this.count.get(this.q[this.head]) > 1) {
      this.head++;
    }
    return this.head < this.q.length ? this.q[this.head] : -1;
  }
  add(value) {
    const c = this.count.get(value) ?? 0;
    this.count.set(value, c + 1);
    if (c === 0) {
      this.q.push(value);
    }
  }
}`,
    notes: [
      header,
      ...driver,
      N(14, 'Runs once when the object is created, with the starting values.', 'The starting values are simply the first part of the stream.', 'It sets up the map and the queue, then adds each value.', 'Building the map in one pass and the queue in another also works.', 'Building an object\'s state from initial data.'),
      N(15, 'Starts this.count, a map from value to how many times it arrived.', 'A value is unique exactly when its count is 1, and the map says so in O(1).', 'A Map keyed by the number.', 'A plain object works too, but its keys become strings.', 'Counting occurrences with a hash map.'),
      N(16, 'Starts this.q, the values in the order they first arrived.', 'The first unique value is the oldest queued value whose count is still 1.', 'A plain array; values are only ever added at the back.', 'A doubly linked list with removal on the second arrival gives worst-case O(1).', 'A queue of candidates in arrival order.'),
      N(17, 'Starts this.head at 0, the front of the queue.', 'Dropping from the front by moving an index costs O(1), unlike shift.', 'Everything before head has been ruled out for good.', 'Calling this.q.shift() would cost O(n) per drop.', 'An index-based queue front.'),
      N(18, 'Takes each starting value x in order.', 'They arrive before any call, in the given order.', 'for…of walks nums from first to last.', 'Counting them all first and queuing later gives the same state.', 'Loading initial data through the public method.'),
      N(19, 'Adds x through add, exactly like a later value.', 'One path for every arrival keeps the map and the queue consistent.', 'Calls the same method the judge uses.', 'Duplicating add\'s body here would repeat code.', 'Reusing an update method during construction.'),
      N(22, 'Defines showFirstUnique: the oldest value that appears exactly once.', 'This is the query the problem is about.', 'It cleans the queue front, then reads it.', 'Cleaning inside add instead moves the same work to the other method.', 'A query over a lazily maintained structure.'),
      N(23, 'Keeps going while the value at the front of the queue has arrived more than once.', 'A repeated value can never be unique again, since counts only grow.', 'Stops at the end of the queue or at a value with count 1.', 'Checking every queued value on each call would be O(n) per show.', 'Lazy deletion from the front of a queue.'),
      N(24, 'Moves head past the repeated value, for good.', 'It will never be the answer again, so it is never looked at again.', 'head grows by one; each queued value is passed at most once in total.', 'Removing it from the array would cost more and change indices.', 'Discarding stale entries with an amortized O(1) cost.'),
      N(26, 'Returns the value at the front, or -1 if the queue is used up.', 'After cleaning, the front value (if any) has count 1 and is the oldest such value.', 'A conditional expression picks between the two answers.', 'Throwing on an empty queue would not match the required -1.', 'Reading the answer off a cleaned queue.'),
      N(28, 'Defines add: put one more value on the stream.', 'The judge calls it to extend the stream.', 'It updates the count and, on a first arrival, the queue.', 'Cleaning the queue here as well would also be correct.', 'The update half of a design problem.'),
      N(29, 'Reads how many times value has arrived so far, c.', 'The first arrival and later arrivals are handled differently.', 'get returns undefined for a new value, and ?? 0 turns that into 0.', 'Checking has(value) first costs a second lookup.', 'Reading a count with a default.'),
      N(30, 'Stores the count one higher.', 'This arrival is counted, so a repeated value stops being unique.', 'set overwrites the old count with c + 1.', 'Storing a true/false "repeated" flag is enough, but a count reads more plainly.', 'Incrementing a count in a hash map.'),
      N(31, 'Checks whether this is the value\'s first arrival.', 'Only a first arrival can make a new candidate for the queue.', 'c is the count before this arrival.', 'Queuing on every arrival would put duplicates in the queue.', 'Doing setup work only on first sight of a key.'),
      N(32, 'Puts the new value at the back of the queue.', 'It is unique for now, and the newest candidate.', 'push adds it at the end, keeping arrival order.', 'Pushing it to the front would break the "oldest first" order.', 'Enqueuing a fresh candidate.'),
    ],
    complexity: { time: 'O(1) per add, amortized O(1) per show', space: 'O(n)', reason: 'add does one map read, one write and at most one push; head moves past each queued value at most once over all show calls. The map and queue hold up to n values.' },
  },
  teaching: {
    statement: 'Design a FirstUnique class over a stream of positive integers. It is created with a starting list of values. showFirstUnique() returns the oldest value in the stream that has appeared exactly once so far, or -1 if there is none. add(value) appends one more value to the stream. Here the input is the starting list and a list of calls, and the output is the answers of the show calls in order.',
    inputFormat: 'nums: the starting values. ops: one call per line, either "show" or "add <number>".',
    outputFormat: 'A list with one number per show call: the first unique value at that moment, or -1.',
    intuition: 'Counts only grow, so a value that has become repeated is dead forever. Keep first arrivals in a queue and throw dead values off the front only when a show call meets them; each value is thrown away at most once.',
    bruteForce: 'Store the whole stream and, on each show, count every value\'s occurrences: O(n²) per show, O(1) per add.',
    optimal: 'A count map plus a queue of first arrivals, cleaned lazily from the front: O(1) per add and amortized O(1) per show, O(n) memory.',
    edgeCases: ['A single starting value is unique until it is added again, then the answer is -1.', 'All values distinct: the first starting value stays the answer until it repeats.', 'A value added a third time stays dead; it must not come back.', 'show may be called many times in a row with no change in between.'],
    mistakes: ['Removing a value from the queue on its second arrival with indexOf + splice, which is O(n).', 'Queuing a value again when it arrives a second time.', 'Using shift to drop the front, which costs O(n) per call on arrays.'],
    hints: ['Once a value has appeared twice, can it ever be the answer again?', 'If dead values only need removing from the front, when is the cheapest moment to remove them?'],
    interview: 'Clarify what to return when nothing is unique and how many calls to expect. Start from the counting scan, then the map + lazy queue; mention a hash map to linked-list nodes (like an LRU cache) for worst-case O(1) show.',
  },
  examples: [
    { name: 'Front value dies, then a new one appears', raw: { nums: '3, 8, 3', ops: 'show\nadd 8\nshow\nadd 6\nshow' }, why: 'First 8 is the only unique value; adding 8 again leaves none (-1); adding 6 makes 6 the answer: [8, -1, 6].' },
    { name: 'Single starting value', raw: { nums: '5', ops: 'show\nadd 5\nshow' }, why: 'The smallest case: 5 is unique, then repeated, so the answers are [5, -1].' },
    { name: 'Distinct start, the oldest repeats', raw: { nums: '1, 2, 4', ops: 'add 1\nshow\nadd 2\nadd 7\nshow' }, why: 'Starting values are distinct; once 1 and then 2 repeat, the oldest unique value moves to 2, then to 4: [2, 4].' },
  ],
  generate(rand) {
    const pool = rand() < 0.8 ? 6 : HI;
    const n = randInt(rand, 1, MAX_NUMS);
    const k = randInt(rand, 1, MAX_OPS);
    const start = Array.from({ length: n }, () => randInt(rand, 1, pool));
    const ops = Array.from({ length: k }, () => (rand() < 0.5 ? 'show' : `add ${S(randInt(rand, 1, pool))}`));
    return { nums: start.join(', '), ops: ops.join('\n') };
  },
});
