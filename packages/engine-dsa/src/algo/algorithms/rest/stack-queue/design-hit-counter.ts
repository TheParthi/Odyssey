import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = ['hit' | 'get', number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_T = 2_000_000_000;

const header = solveNote(
  'creates one HitCounter, replays every hit and getHits call in order and returns the getHits answers',
  'ops, a list of [operation, timestamp] pairs in time order',
  'solve plays the judge: one object, one method call per operation, answers collected in order.',
  'Design questions where an object counts events inside a sliding time window.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one call as "hit t" or "get t", one per line (or separated by ;).');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  let last = 1;
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Call ${S(i + 1)} ("${line}")`;
    if (parts.length !== 2) return err('ops', `${at} needs an operation (hit or get) and a timestamp.`);
    const [name, ts] = parts as [string, string];
    const op = name.toLowerCase();
    if (op !== 'hit' && op !== 'get' && op !== 'gethits') return err('ops', `${at}: the operation must be hit or get (getHits is also accepted).`);
    if (!/^\d+$/.test(ts) || Number(ts) < 1 || Number(ts) > MAX_T) return err('ops', `${at}: the timestamp must be a whole number from 1 to ${S(MAX_T)}.`);
    const t = Number(ts);
    if (t < last) return err('ops', `${at}: timestamps must never go down; ${S(t)} comes after ${S(last)}.`);
    last = t;
    ops.push([op === 'hit' ? 'hit' : 'get', t]);
  }
  return { ok: true, input: { ops } };
}

/** The calls as tokens, the stored hit times as the queue (oldest at the bottom), the answers so far. */
function draw(v: Readonly<Record<string, unknown>>, input: In, live: ReadonlyArray<number>): Viz {
  const k = v['k'];
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  let g = 0;
  const output = input.ops.map(([op]) => {
    if (op === 'hit') return '';
    const a = out[g];
    g++;
    return typeof a === 'number' ? S(a) : '';
  });
  return {
    kind: 'stack',
    tokens: input.ops.map(([op, t]) => `${op} ${S(t)}`),
    at: typeof k === 'number' && k < input.ops.length ? k : null,
    stack: live.map((x) => S(x)),
    output,
  };
}

function stored(v: Readonly<Record<string, unknown>>): { times: number[]; front: number } {
  const own = v['this.times'];
  const outer = v['counter.times'];
  const src = Array.isArray(own) ? own : Array.isArray(outer) ? outer : [];
  const times = src.filter((x): x is number => typeof x === 'number');
  const f = v['this.front'] ?? v['counter.front'];
  return { times, front: typeof f === 'number' ? f : 0 };
}

export const designHitCounter = problem<In, number[]>({
  id: 'design-hit-counter',
  title: 'Design Hit Counter',
  source: restCredit(259, 'Design Hit Counter', [
    tufPage('design-hit-counter', 'Design Hit Counter'),
    doocs(362, 'Design Hit Counter'),
    leetcode('design-hit-counter', 362, 'Design Hit Counter'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0259'],
  fields: [
    {
      name: 'ops',
      label: 'Calls',
      hint: `One call per line (or separated by ;): "hit t" or "get t". Timestamps 1 to ${S(MAX_T)}, never going down. 1 to ${S(MAX_OPS)} calls.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} calls; timestamps 1–2·10⁹ in non-decreasing order; the window is the last 300 seconds. (The original allows up to 300 calls with the same timestamp range.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const answers: number[] = [];
    ops.forEach(([op, t], k) => {
      if (op === 'hit') return;
      const recent = ops.slice(0, k).filter(([o, s]) => o === 'hit' && t - s < 300);
      answers.push(recent.length);
    });
    return answers;
  },
  format: (o) => (o.length === 0 ? 'no getHits calls' : o.map((x) => S(x)).join(', ')),
  pic(v, input) {
    const { times, front } = stored(v);
    return draw(v, input, times.slice(front));
  },
  brute: {
    name: 'Keep every hit and count the recent ones on each query',
    idea: 'Store the timestamp of every hit in a list that never shrinks. getHits(t) walks the whole list and counts the hits newer than t - 300. Simple and correct, but each query costs time proportional to all hits ever made.',
    watch: ['k', 'op', 't', 's', 'count', 'this.times', 'counter.times', 'out'],
    pic(v, input) {
      return draw(v, input, stored(v).times);
    },
    listing: `function solve({ ops }) {
  const counter = new HitCounter();
  const out = [];
  for (let k = 0; k < ops.length; k++) {
    const [op, t] = ops[k];
    if (op === 'hit') {
      counter.hit(t);
    } else {
      out.push(counter.getHits(t));
    }
  }
  return out;
}
class HitCounter {
  constructor() {
    this.times = [];
  }
  hit(t) {
    this.times.push(t);
  }
  getHits(t) {
    let count = 0;
    for (const s of this.times) {
      if (s > t - 300) {
        count++;
      }
    }
    return count;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the HitCounter object, counter.', 'All calls must reach one object, which remembers every earlier hit.', 'new runs the constructor once, before the first call.', 'A loose array inside solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the getHits answers.', 'Only getHits returns a value; hit returns nothing to record.', 'Each getHits call pushes one number here.', 'Recording a placeholder for hits too would mix two kinds of answer.', 'Collecting return values of a replayed call script.'),
      N(4, 'Walks the calls by position k.', 'Calls must run in the order given, which is time order.', 'k runs from 0 up to the last call; the index also marks the call in the picture.', 'for…of over ops reads shorter but hides the position of the call.', 'Replaying a list of operations one by one.'),
      N(5, 'Splits call k into its operation op and timestamp t.', 'The operation decides which method to call, t is its argument.', 'Array destructuring of the [op, t] pair.', 'Reading ops[k][0] and ops[k][1] twice reads worse.', 'Unpacking a small tuple.'),
      N(6, 'Checks whether this call is a hit.', 'hit and getHits need different methods.', 'Compares the operation text with "hit"; anything else is a getHits call.', 'A map from name to method works too but is heavier for two cases.', 'Dispatching on the operation name.'),
      N(7, 'Records a hit at time t.', 'Later queries must know that a hit happened at t.', 'Calls counter.hit(t); nothing comes back.', 'Counting here instead would lose when each hit happened.', 'A write-only operation of a design class.'),
      N(9, 'Asks how many hits fall in the last 300 seconds and stores the answer.', 'getHits is the only call whose answer the judge checks.', 'The method returns a count, which push appends to out.', 'Printing it instead would leave nothing to compare.', 'A query operation of a design class.'),
      N(12, 'Returns the getHits answers in call order.', 'Every call has been replayed.', 'out holds one number per getHits call.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed call script.'),
      N(14, 'Declares the HitCounter class.', 'The problem asks for an object that keeps state between calls.', 'The body holds only methods; the list is set in the constructor.', 'A closure over an array would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(15, 'Runs when a new HitCounter is created.', 'A fresh counter must start with no hits stored.', 'It takes no arguments and sets up the empty list.', 'Creating the list lazily on the first hit adds a check to every call.', 'Setting up an object\'s state once.'),
      N(16, 'Starts this.times as an empty list of hit timestamps.', 'Every hit will be kept here, oldest first.', 'A plain array; timestamps arrive in non-decreasing order.', 'This version never removes old hits, which is what makes queries slow.', 'Keeping a full event history.'),
      N(18, 'Defines hit(t), called once per hit.', 'A hit must be remembered with its time.', 'Receives the timestamp and returns nothing.', 'Storing counts per second is an alternative when many hits share a second.', 'The write side of a counter.'),
      N(19, 'Appends t to the list of hits.', 'Queries will count it while it is less than 300 seconds old.', 'push adds it at the end, keeping the list sorted by time.', 'Inserting in sorted position is unnecessary: calls arrive in time order.', 'Logging an event at the end of a time-ordered list.'),
      N(21, 'Defines getHits(t), which counts the hits of the last 300 seconds.', 'This is the query the judge checks.', 'Receives the current time and returns a count.', 'Returning the hits themselves would answer a different question.', 'The read side of a sliding-window counter.'),
      N(22, 'Starts the counter count at 0.', 'Nothing has been counted yet for this query.', 'A plain number increased once per recent hit.', 'Filtering into a new array and taking its length allocates for nothing.', 'Counting matches in one pass.'),
      N(23, 'Takes the next stored hit time s.', 'Each stored hit may or may not be inside the window.', 'for…of walks the whole list, oldest first.', 'Stopping early is impossible without knowing where the window starts, which binary search could find.', 'A full scan of a history.'),
      N(24, 'Checks whether hit s is newer than t - 300.', 'A hit counts only if it happened within the past 300 seconds, so (t - 300, t].', 'Strict > keeps a hit exactly 300 seconds old out of the count.', 'Using >= would count a hit at exactly t - 300, one second too old.', 'A time-window membership test.'),
      N(25, 'Counts hit s as recent.', 'It falls inside the window.', 'count++ adds one.', 'Summing booleans would work but reads less clearly.', 'Tallying matches during a scan.'),
      N(28, 'Returns the number of recent hits.', 'Every stored hit has been checked.', 'count is the answer for this query.', 'Caching it would be wrong: the next query has a different t.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(n) per getHits, O(1) per hit', space: 'O(n)', reason: 'The list keeps all n hits ever made, and every query scans all of them, even the ones that expired long ago.' },
  },
  optimal: {
    name: 'Queue of hit times, expired ones dropped from the front',
    idea: 'Hits arrive in time order, so the stored times form a queue: the oldest is always at the front. On getHits(t), drop from the front every hit at or before t - 300; what remains is exactly the recent hits, and the answer is the queue length. Each hit is dropped at most once, so the work is O(1) per call on average.',
    watch: ['k', 'op', 't', 'this.times', 'this.front', 'counter.times', 'counter.front', 'out'],
    listing: `function solve({ ops }) {
  const counter = new HitCounter();
  const out = [];
  for (let k = 0; k < ops.length; k++) {
    const [op, t] = ops[k];
    if (op === 'hit') {
      counter.hit(t);
    } else {
      out.push(counter.getHits(t));
    }
  }
  return out;
}
class HitCounter {
  constructor() {
    this.times = [];
    this.front = 0;
  }
  hit(t) {
    this.times.push(t);
  }
  getHits(t) {
    while (this.front < this.times.length && this.times[this.front] <= t - 300) {
      this.front++;
    }
    return this.times.length - this.front;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the HitCounter object, counter.', 'All calls must reach one object, which holds the queue of recent hits.', 'new runs the constructor once, before the first call.', 'A loose array inside solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the getHits answers.', 'Only getHits returns a value; hit returns nothing to record.', 'Each getHits call pushes one number here.', 'Recording a placeholder for hits too would mix two kinds of answer.', 'Collecting return values of a replayed call script.'),
      N(4, 'Walks the calls by position k.', 'Calls must run in the order given, which is time order.', 'k runs from 0 up to the last call; the index also marks the call in the picture.', 'for…of over ops reads shorter but hides the position of the call.', 'Replaying a list of operations one by one.'),
      N(5, 'Splits call k into its operation op and timestamp t.', 'The operation decides which method to call, t is its argument.', 'Array destructuring of the [op, t] pair.', 'Reading ops[k][0] and ops[k][1] twice reads worse.', 'Unpacking a small tuple.'),
      N(6, 'Checks whether this call is a hit.', 'hit and getHits need different methods.', 'Compares the operation text with "hit"; anything else is a getHits call.', 'A map from name to method works too but is heavier for two cases.', 'Dispatching on the operation name.'),
      N(7, 'Records a hit at time t.', 'Later queries must know that a hit happened at t.', 'Calls counter.hit(t); nothing comes back.', 'Counting here instead would lose when each hit happened.', 'A write-only operation of a design class.'),
      N(9, 'Asks how many hits fall in the last 300 seconds and stores the answer.', 'getHits is the only call whose answer the judge checks.', 'The method returns a count, which push appends to out.', 'Printing it instead would leave nothing to compare.', 'A query operation of a design class.'),
      N(12, 'Returns the getHits answers in call order.', 'Every call has been replayed.', 'out holds one number per getHits call.', 'Returning only the last answer would hide the earlier ones.', 'The end of a replayed call script.'),
      N(14, 'Declares the HitCounter class.', 'The problem asks for an object that keeps state between calls.', 'The body holds only methods; the queue is set in the constructor.', 'A closure over an array would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(15, 'Runs when a new HitCounter is created.', 'A fresh counter must start with an empty queue.', 'It takes no arguments and sets up the queue and its front.', 'Creating the queue lazily on the first hit adds a check to every call.', 'Setting up an object\'s state once.'),
      N(16, 'Starts this.times, the queue of hit timestamps.', 'Hits arrive in time order, so the oldest is always at the front.', 'An array: new hits go on the end, expired ones leave from the front.', 'A linked-list deque frees memory as hits expire; the array keeps it simple here.', 'A FIFO queue of events in time order.'),
      N(17, 'Starts this.front, the index of the oldest hit still in the queue, at 0.', 'Moving an index forward removes the front in O(1).', 'Everything before front has left the queue.', 'Array shift() would re-index the whole array on each removal in JavaScript.', 'An array used as a queue with a head pointer.'),
      N(19, 'Defines hit(t), called once per hit.', 'A hit must join the queue with its time.', 'Receives the timestamp and returns nothing.', 'Storing counts per second is an alternative when many hits share a second.', 'The write side of a counter.'),
      N(20, 'Adds t at the back of the queue.', 'It is the newest hit, so it belongs behind all others.', 'push appends; the queue stays sorted by time.', 'No search for a position is needed because calls arrive in time order.', 'Enqueuing an event.'),
      N(22, 'Defines getHits(t), which counts the hits of the last 300 seconds.', 'This is the query the judge checks.', 'Receives the current time and returns a count.', 'Returning the hits themselves would answer a different question.', 'The read side of a sliding-window counter.'),
      N(23, 'Repeats while the queue is not empty and its oldest hit is at or before t - 300.', 'Such a hit is too old now, and since time never goes back, it will never count again.', '&& checks emptiness first, so the index is never read past the end.', 'Using < instead of <= would keep a hit exactly 300 seconds old.', 'Expiring the front of a time-ordered queue.'),
      N(24, 'Drops the oldest hit by moving front forward.', 'It has left the 300-second window for good.', 'front++ removes it from the queue in O(1).', 'Removing it with shift() costs O(n) per removal on a JavaScript array.', 'Dequeuing from an array-based queue.'),
      N(26, 'Returns how many hits are left in the queue.', 'Every hit still queued happened within the last 300 seconds.', 'Queue length is the array length minus the front index.', 'Scanning to count them would throw away the work the queue saves.', 'Answering a window query from the window\'s size.'),
    ],
    complexity: { time: 'O(1) amortized per call', space: 'O(n)', reason: 'Each hit is added once and dropped once, so all calls together do O(n) work; the array keeps n entries (a real deque would free expired ones, leaving at most the hits of one window).' },
  },
  teaching: {
    statement: 'Build a HitCounter with two operations. hit(t) records one hit at second t. getHits(t) returns how many hits happened in the 300 seconds ending at t, that is at times t - 299 through t. Calls come in non-decreasing time order, and several hits may share a second. The input is the script of calls; the output is the answer of each getHits call.',
    inputFormat: 'ops: lines of "hit t" or "get t" (t is a whole second, never decreasing).',
    outputFormat: 'The getHits answers in order, separated by commas, or "no getHits calls" when there are none.',
    intuition: 'Because time only moves forward, a hit that has fallen out of the window will never come back into it. So the hits form a queue: new ones join at the back, old ones leave from the front, and the queue length is the answer.',
    bruteForce: 'Keep every hit and count the ones newer than t - 300 on each query: O(n) per getHits.',
    optimal: 'A queue of hit times; getHits pops expired hits from the front and returns the size: O(1) amortized per call. A fixed array of 300 buckets (time and count per second mod 300) also gives O(300) per query with constant memory, which suits huge bursts.',
    edgeCases: ['A hit exactly 300 seconds before the query does not count; one 299 seconds before does.', 'getHits before any hit returns 0.', 'Many hits in the same second all count and all expire together.', 'Timestamps near 2·10⁹: t - 300 stays positive and inside a 32-bit int, so no overflow, but do not add to t carelessly in Java or C++.'],
    mistakes: ['Using >= t - 300 and counting a hit that is exactly 300 seconds old.', 'Removing from a JavaScript array with shift() inside a loop, which makes each removal O(n).', 'Dropping expired hits inside hit() only, so a query after a long silence still sees old hits.'],
    hints: ['Can a hit that is too old for one query ever count for a later query?', 'Which structure lets you add at one end and remove from the other?'],
    interview: 'Confirm the window boundary and that calls are in time order. Give the queue solution, then the follow-up: with a flood of hits per second, store (second, count) pairs or 300 circular buckets so memory stays bounded; with concurrent callers, guard the buckets with a lock or use atomic counters.',
  },
  examples: [
    { name: 'Window edges', raw: { ops: 'hit 10\nhit 10\nhit 150\nget 200\nget 309\nget 310\nhit 455\nget 460' }, why: 'At 309 the hits at 10 still count (299 seconds old); at 310 they are exactly 300 old and drop out together.' },
    { name: 'Queries with no hits', raw: { ops: 'get 5\nget 900' }, why: 'An empty counter answers 0 and the expiry loop never runs.' },
    { name: 'Near the timestamp limit', raw: { ops: 'hit 1999999700\nhit 1999999990\nget 2000000000' }, why: 'Huge timestamps: the first hit is exactly 300 seconds old at the query and is dropped.' },
    { name: 'Burst in one second', raw: { ops: 'hit 7\nhit 7\nhit 7\nget 306\nget 307' }, why: 'Three hits share a second: all count at 306 and all expire at 307.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    let t = rand() < 0.15 ? randInt(rand, MAX_T - 3000, MAX_T - 2000) : randInt(rand, 1, 50);
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      t = Math.min(MAX_T, t + (rand() < 0.3 ? randInt(rand, 0, 2) : randInt(rand, 0, 200)));
      lines.push(`${rand() < 0.55 ? 'hit' : 'get'} ${S(t)}`);
    }
    return { ops: lines.join('\n') };
  },
});
