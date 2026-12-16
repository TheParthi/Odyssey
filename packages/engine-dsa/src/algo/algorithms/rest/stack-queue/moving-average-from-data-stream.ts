import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly size: number;
  readonly stream: number[];
}

const MAX_SIZE = 6;
const MAX_VALS = 10;
const LIM = 100_000;

const header = solveNote(
  'creates one MovingAverage with the given window size, feeds it every value of the stream and returns each average',
  'size, the window length, and stream, the values in arrival order',
  'solve plays the judge: one object, one next() call per value, answers collected in order.',
  'Design questions over a data stream where only the most recent values matter.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const numOr = (v: unknown, d: number | null): number | null => (typeof v === 'number' ? v : d);

/** Averages printed with at most five decimals, so float noise never shows. */
const show = (x: number): string => S(Number(x.toFixed(5)));

export const movingAverageFromDataStream = problem<In, number[]>({
  id: 'moving-average-from-data-stream',
  title: 'Moving Average from Data Stream',
  source: restCredit(344, 'Moving Average from Data Stream', [
    tufPage('moving-average-from-data-stream', 'Moving Average from Data Stream'),
    doocs(346, 'Moving Average from Data Stream'),
    leetcode('moving-average-from-data-stream', 346, 'Moving Average from Data Stream'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0344'],
  fields: [
    { name: 'size', label: 'Window size', hint: `How many of the latest values to average, 1 to ${S(MAX_SIZE)}.` },
    { name: 'stream', label: 'Stream', hint: `1 to ${S(MAX_VALS)} whole numbers from -${S(LIM)} to ${S(LIM)}, in arrival order, separated by spaces or commas.` },
  ],
  limits: `Window 1–${S(MAX_SIZE)}; 1–${S(MAX_VALS)} values, each from -10⁵ to 10⁵. (The original allows a window up to 10⁴ and up to 10⁴ calls.)`,
  parse(raw) {
    const size = intValue(raw['size'], 'size', 1, MAX_SIZE);
    if (!size.ok) return size;
    const stream = intList(raw['stream'], 'stream', { min: 1, max: MAX_VALS, lo: -LIM, hi: LIM });
    if (!stream.ok) return stream;
    return { ok: true, input: { size: size.input, stream: stream.input } };
  },
  oracle({ size, stream }) {
    return stream.map((_, k) => {
      const win = stream.slice(Math.max(0, k + 1 - size), k + 1);
      return win.reduce((a, b) => a + b, 0) / win.length;
    });
  },
  format: (o) => o.map(show).join(', '),
  pic(v): Viz {
    const buf = nums(v['this.buf'] ?? v['avg.buf']);
    const pos = numOr(v['this.pos'] ?? v['avg.pos'], null);
    return arrayViz(buf, { marks: pos === null || buf.length === 0 ? {} : { pos: pos % buf.length } });
  },
  brute: {
    name: 'Keep every value and re-add the last window each time',
    idea: 'Store all values seen so far. On each new value, work out where the last window starts and add up the up-to-size values from there to the end, then divide by how many there were. Correct, but each call re-adds the whole window and the list never shrinks.',
    watch: ['val', 'from', 'j', 'sum', 'this.size', 'this.seen', 'avg.seen', 'out'],
    pic(v): Viz {
      const seen = nums(v['this.seen'] ?? v['avg.seen']);
      const from = numOr(v['from'], null);
      const j = numOr(v['j'], null);
      return arrayViz(seen, {
        marks: j === null ? {} : { j },
        range: from === null || seen.length === 0 ? null : [from, seen.length - 1],
      });
    },
    listing: `function solve({ size, stream }) {
  const avg = new MovingAverage(size);
  const out = [];
  for (const val of stream) {
    out.push(avg.next(val));
  }
  return out;
}
class MovingAverage {
  constructor(size) {
    this.size = size;
    this.seen = [];
  }
  next(val) {
    this.seen.push(val);
    const from = Math.max(0, this.seen.length - this.size);
    let sum = 0;
    for (let j = from; j < this.seen.length; j++) {
      sum += this.seen[j];
    }
    return sum / (this.seen.length - from);
  }
}`,
    notes: [
      header,
      N(2, 'Creates the MovingAverage object avg with the window size.', 'Every value must go to the same object, which remembers the earlier ones.', 'new runs the constructor once with size.', 'A loose array in solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the averages.', 'The judge checks one average per value.', 'Each call to next pushes one number.', 'Printing each average would leave nothing to compare.', 'Collecting return values of repeated calls.'),
      N(4, 'Takes the next value val of the stream.', 'Values must be handled in arrival order; the window depends on it.', 'for…of walks the stream from first to last.', 'An index loop works too but the index is not needed here.', 'Feeding a stream into an object one item at a time.'),
      N(5, 'Feeds val to the object and stores the average it returns.', 'next both adds the value and reports the new moving average.', 'push appends the returned number to out.', 'Splitting add and average into two calls would allow them to drift apart.', 'One method call per stream element.'),
      N(7, 'Returns all the averages, one per value.', 'The stream has been fed in full.', 'out lines up with the input stream.', 'Returning only the last average would hide the earlier ones.', 'The end of a replayed stream.'),
      N(9, 'Declares the MovingAverage class.', 'The problem asks for an object that keeps the recent values between calls.', 'The body holds only methods; state is set in the constructor.', 'A closure over an array would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a new MovingAverage is created, receiving size.', 'The window length is fixed for the life of the object.', 'It stores size and an empty history.', 'Passing size to every next call would repeat it needlessly.', 'Setting up an object\'s fixed settings.'),
      N(11, 'Saves the window length in this.size.', 'Every average looks at no more than this many values.', 'A plain number property.', 'A constant would not let each object choose its own window.', 'Storing a configuration value on the object.'),
      N(12, 'Starts this.seen as an empty list of all values.', 'This version keeps the whole history and picks the window out of it.', 'A plain array that only grows.', 'Keeping only the last size values would bound memory (the optimal version).', 'Keeping a full event history.'),
      N(14, 'Defines next(val), called once per arriving value.', 'This is the operation the judge calls.', 'It receives the new value and returns the average of the latest window.', 'Returning the sum and letting the caller divide would leak the details.', 'A stream update that also answers a query.'),
      N(15, 'Adds val to the end of the history.', 'The newest value is always part of the window.', 'push appends it.', 'Adding it after summing would leave it out of its own average.', 'Recording the newest stream element.'),
      N(16, 'Computes from, the index where the latest window starts.', 'Only the last size values count, or all of them while fewer have arrived.', 'Math.max keeps from at 0 while the history is shorter than the window.', 'Slicing the array would also work but copies the window.', 'Locating a trailing window in an array.'),
      N(17, 'Starts the window sum at 0.', 'The window is added up from scratch on every call.', 'A plain number that collects the values.', 'reduce over a slice does the same with an extra copy.', 'Summing a range in a loop.'),
      N(18, 'Walks the window positions j from from to the end.', 'Each of these values belongs in the average.', 'j stops before this.seen.length.', 'Walking the whole history and testing each index would add needless checks.', 'Visiting each element of a range.'),
      N(19, 'Adds the value at position j to sum.', 'The average needs the total of the window.', 'sum grows by this.seen[j].', 'A running total across calls avoids this loop (the optimal version).', 'Accumulating a range sum.'),
      N(21, 'Returns the window total divided by the number of values in it.', 'That is the moving average for this call.', 'The count is length - from, which is size once enough values have arrived.', 'Dividing by size always would be wrong for the first few calls.', 'Turning a range sum into an average.'),
    ],
    complexity: { time: 'O(size) per call', space: 'O(n)', reason: 'Every call adds up the whole window again, and the history keeps all n values ever seen.' },
  },
  optimal: {
    name: 'Circular buffer with a running sum',
    idea: 'Keep only the last size values in a fixed array used as a ring, plus their running sum. A new value overwrites the oldest slot: subtract the old value, add the new one, move the write position on. The average is the sum divided by how many slots are filled, so each call is O(1).',
    watch: ['val', 'this.buf', 'this.pos', 'this.count', 'this.sum', 'avg.buf', 'avg.pos', 'out'],
    listing: `function solve({ size, stream }) {
  const avg = new MovingAverage(size);
  const out = [];
  for (const val of stream) {
    out.push(avg.next(val));
  }
  return out;
}
class MovingAverage {
  constructor(size) {
    this.buf = new Array(size).fill(0);
    this.pos = 0;
    this.count = 0;
    this.sum = 0;
  }
  next(val) {
    this.sum += val - this.buf[this.pos];
    this.buf[this.pos] = val;
    this.pos = (this.pos + 1) % this.buf.length;
    this.count = Math.min(this.count + 1, this.buf.length);
    return this.sum / this.count;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the MovingAverage object avg with the window size.', 'Every value must go to the same object, which holds the ring of recent values.', 'new runs the constructor once with size.', 'A loose array in solve would skip the class the problem asks for.', 'The first step of every design problem: build the object.'),
      N(3, 'Starts the empty list out for the averages.', 'The judge checks one average per value.', 'Each call to next pushes one number.', 'Printing each average would leave nothing to compare.', 'Collecting return values of repeated calls.'),
      N(4, 'Takes the next value val of the stream.', 'Values must be handled in arrival order; the window depends on it.', 'for…of walks the stream from first to last.', 'An index loop works too but the index is not needed here.', 'Feeding a stream into an object one item at a time.'),
      N(5, 'Feeds val to the object and stores the average it returns.', 'next both adds the value and reports the new moving average.', 'push appends the returned number to out.', 'Splitting add and average into two calls would allow them to drift apart.', 'One method call per stream element.'),
      N(7, 'Returns all the averages, one per value.', 'The stream has been fed in full.', 'out lines up with the input stream.', 'Returning only the last average would hide the earlier ones.', 'The end of a replayed stream.'),
      N(9, 'Declares the MovingAverage class.', 'The problem asks for an object that keeps the recent values between calls.', 'The body holds only methods; state is set in the constructor.', 'A closure over a ring buffer would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a new MovingAverage is created, receiving size.', 'The ring is sized once and never grows.', 'It sets up the ring, the write position, the fill count and the sum.', 'Growing a list and trimming it later wastes work on every call.', 'Setting up a fixed-capacity structure.'),
      N(11, 'Creates this.buf, a ring of size slots, all 0.', 'Only the latest size values are ever needed, so memory is bounded by the window.', 'new Array(size).fill(0) makes the slots; an unused slot holds 0, so subtracting it changes nothing.', 'A queue with shift() also works but shift is O(size) on a JavaScript array.', 'A circular buffer for a sliding window over a stream.'),
      N(12, 'Starts this.pos, the slot the next value will be written to, at 0.', 'The slot about to be overwritten always holds the oldest value once the ring is full.', 'pos moves forward by one and wraps to 0 at the end.', 'Tracking the oldest index separately is redundant: it equals pos when full.', 'The write pointer of a ring buffer.'),
      N(13, 'Starts this.count, how many slots are filled, at 0.', 'Before size values have arrived, the average is over fewer values.', 'It grows by one per call until it reaches size.', 'Dividing by size from the start would give wrong early averages.', 'Tracking fill level of a fixed buffer.'),
      N(14, 'Starts this.sum, the total of the values in the ring, at 0.', 'Keeping the total up to date avoids re-adding the window on every call.', 'It changes by (new - old) on each call.', 'Recomputing the sum each call costs O(size) (the brute force).', 'A running total for a sliding window.'),
      N(16, 'Defines next(val), called once per arriving value.', 'This is the operation the judge calls.', 'It receives the new value and returns the average of the latest window.', 'Returning the sum and letting the caller divide would leak the details.', 'A stream update that also answers a query.'),
      N(17, 'Adds val to this.sum and takes away the value it is about to overwrite.', 'The overwritten value is the one leaving the window; while the ring fills it is 0.', 'One expression: sum += val - buf[pos].', 'Subtracting after the write would subtract the new value by mistake.', 'Updating a sliding-window sum in O(1).'),
      N(18, 'Writes val into slot pos, replacing the oldest value.', 'The ring must hold exactly the latest values.', 'Plain assignment into the fixed array.', 'Pushing would grow the array instead of reusing the slot.', 'Overwriting the oldest entry of a ring buffer.'),
      N(19, 'Moves this.pos to the next slot, wrapping to 0 after the last.', 'The next value must overwrite what is then the oldest slot.', 'The % operator wraps the index around the ring.', 'An if that resets pos at the end does the same thing.', 'Advancing a circular index.'),
      N(20, 'Raises this.count by one, but never above size.', 'Once the ring is full the window always holds size values.', 'Math.min caps the count at the ring length.', 'Comparing with a separate flag "full" works but needs another field.', 'Tracking how full a bounded buffer is.'),
      N(21, 'Returns the running sum divided by the number of values in the window.', 'That is the moving average after this value.', 'Both numbers are already up to date, so this is O(1).', 'Integer division would drop the fraction; JavaScript division keeps it.', 'Answering a window query from maintained totals.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(size)', reason: 'Each call does a fixed number of updates to the sum, one slot and two counters; the ring never holds more than size values.' },
  },
  teaching: {
    statement: 'Build a MovingAverage that is created with a window length size. Each call next(val) adds a new integer to the stream and returns the average of the most recent size values, or of all values so far if fewer than size have arrived. The input is the window length and the values in order; the output is the average returned by each call.',
    inputFormat: 'size: the window length. stream: the integers passed to next, in order.',
    outputFormat: 'The average after each value, in order, separated by commas, rounded to at most 5 decimals.',
    intuition: 'Only the latest size values matter, and each call changes the window by one value in and one value out. So keep the window total and adjust it by those two values instead of adding everything again.',
    bruteForce: 'Keep every value; on each call add up the last up-to-size of them: O(size) per call and memory that grows with the stream.',
    optimal: 'A fixed ring of size slots with a running sum: subtract the value being overwritten, add the new one, divide by the fill count: O(1) per call, O(size) memory.',
    edgeCases: ['A window of 1: every average is just the latest value.', 'A window longer than the stream: the average is over all values seen so far.', 'Negative values and averages that are not whole numbers, such as -0.5.', 'Values at ±10⁵: the window sum stays well inside a 32-bit int for these limits, but a long sum in other languages should still be a long or a double.'],
    mistakes: ['Dividing by size before the window has filled up.', 'Using integer division and losing the fraction.', 'Subtracting the outgoing value after it has already been overwritten.'],
    hints: ['From one call to the next, how many values enter and leave the window?', 'Which fixed-size structure lets the newest value replace the oldest in place?'],
    interview: 'Ask whether the window counts values or time. Give the ring buffer (or a queue with a running sum), and note the trade-off: the queue is simpler to explain, the ring avoids allocation. For floating streams over long runs, mention recomputing the sum now and then to stop rounding error from piling up.',
  },
  examples: [
    { name: 'Window of 3 sliding', raw: { size: '3', stream: '4 -2 7 1 0 9' }, why: 'The ring fills after three values, then the oldest value is replaced on each call.' },
    { name: 'Window of 1', raw: { size: '1', stream: '5 -5 8' }, why: 'The smallest window: every average equals the newest value.' },
    { name: 'Window longer than the stream', raw: { size: '6', stream: '2 3 4' }, why: 'The ring never fills, so each average is over all values so far.' },
    { name: 'Extremes and fractions', raw: { size: '2', stream: '-100000 99999 100000' }, why: 'Values at the limits give a fractional, negative average of -0.5.' },
  ],
  generate(rand) {
    const size = randInt(rand, 1, MAX_SIZE);
    const n = randInt(rand, 1, MAX_VALS);
    const big = rand() < 0.15;
    const vals = Array.from({ length: n }, () => (big ? randInt(rand, -LIM, LIM) : randInt(rand, -20, 20)));
    return { size: S(size), stream: vals.map((x) => S(x)).join(' ') };
  },
});
