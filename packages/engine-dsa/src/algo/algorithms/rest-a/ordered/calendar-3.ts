import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Booking = [number, number];

interface In {
  readonly books: Booking[];
}

const MAX_BOOKS = 8;
const MAX_TIME = 50;

const header = solveNote(
  'replays the book calls on a MyCalendarThree and returns the largest overlap count after each call',
  'books (each [start, end], a half-open time range)',
  'The class is the thing being designed; solve is only a small driver that replays the calls.',
  'Testing a booking design: replay a script of requests and compare the answers in order.',
);

/** Driver lines 2–7, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty calendar.', 'Every answer depends on all the events booked so far.', 'new runs the constructor, which takes no arguments.', 'A new calendar per request would forget earlier events.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Each book call answers a number; they are collected in order.', 'An empty array; one entry is pushed per request.', 'Printing each answer would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the requests one by one, in order.', 'Each answer covers the events booked up to and including this one.', 'for...of with destructuring into start and end.', 'Indexing books with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Books [start, end) and records the returned overlap count.', 'This is the value the caller checks.', 'book always accepts the event and returns the largest k so far.', 'Calling book and pushing separately would need a temporary name.', 'Recording a call\'s answer.'),
  N(7, 'Returns every answer, in request order.', 'The caller compares them with the expected answers.', 'out holds one number per request.', 'Returning only the last answer would hide mistakes in the middle.', 'The end of a scripted run.'),
];

function calPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const done = Array.isArray(v['out']) ? (v['out'] as unknown[]).length : 0;
  const items = input.books.map(([start, end], id) => ({ id, start, end }));
  const chosen = items.flatMap((it) => (it.id < done ? [it.id] : []));
  const current = done < items.length ? done : null;
  const at = typeof v['p'] === 'number' ? v['p'] : typeof v['t'] === 'number' ? v['t'] : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen, rejected: [], current, boundary: at };
}

export const calendar3 = problem<In, number[]>({
  id: 'calendar-3',
  title: 'Calendar 3',
  source: restCredit(1368, 'Calendar 3', [tufPage('calendar-3', 'Calendar 3')]),
  family: 'array',
  catalogueIds: ['t1368'],
  fields: [
    { name: 'books', label: 'Book calls', hint: `One request per line: "start end" with 0 ≤ start < end ≤ ${S(MAX_TIME)}. 1 to ${S(MAX_BOOKS)} requests.`, multiline: true },
  ],
  limits: `1–${S(MAX_BOOKS)} requests, times 0–${S(MAX_TIME)}. (The original allows 400 requests with times up to 10^9; a short day keeps every overlap visible.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['books'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('books', 'Enter at least one request: "start end", one per line.');
    if (lines.length > MAX_BOOKS) return err('books', `${S(lines.length)} requests is over the limit of ${S(MAX_BOOKS)}.`);
    const books: Booking[] = [];
    for (const [i, line] of lines.entries()) {
      const m = /^(\d+)[\s,]+(\d+)$/.exec(line);
      if (m === null) return err('books', `Line ${S(i + 1)} ("${line}") should be two whole numbers: start end.`);
      const start = Number(m[1]);
      const end = Number(m[2]);
      if (end > MAX_TIME) return err('books', `Line ${S(i + 1)}: end ${S(end)} is over ${S(MAX_TIME)}.`);
      if (start >= end) return err('books', `Line ${S(i + 1)}: start must be less than end (the range [start, end) may not be empty).`);
      books.push([start, end]);
    }
    return { ok: true, input: { books } };
  },
  oracle({ books }) {
    const depth: number[] = Array.from({ length: MAX_TIME + 1 }, (): number => 0);
    const answers: number[] = [];
    let most = 0;
    for (const [start, end] of books) {
      for (let t = start; t < end; t++) {
        depth[t] = (depth[t] ?? 0) + 1;
        most = Math.max(most, depth[t] ?? 0);
      }
      answers.push(most);
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: calPic,
  brute: {
    name: 'Count the cover at every start',
    idea: 'The busiest moment can always be taken at the start of some event: moving left from any moment, the count only drops when an event start is passed. So for each event start, count the events covering it, and keep the largest count. O(n²) per request.',
    watch: ['out', 'start', 'end', 'cal.events', 'this.events', 'best', 'p', 'cover', 's', 'e'],
    listing: `function solve({ books }) {
  const cal = new MyCalendarThree();
  const out = [];
  for (const [start, end] of books) {
    out.push(cal.book(start, end));
  }
  return out;
}
class MyCalendarThree {
  constructor() {
    this.events = [];
  }
  book(start, end) {
    this.events.push([start, end]);
    let best = 0;
    for (const [p] of this.events) {
      let cover = 0;
      for (const [s, e] of this.events) {
        if (s <= p && p < e) cover++;
      }
      best = Math.max(best, cover);
    }
    return best;
  }
}`,
    notes: [
      header,
      ...driver,
      N(9, 'Declares the MyCalendarThree class.', 'The problem asks for an object with a constructor and a book method.', 'A JavaScript class; its field is set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(10, 'Runs when the calendar is created.', 'A new calendar holds no events.', 'Takes no arguments, as the interface says.', 'Passing initial events would be a different design.', 'Initialising a data structure.'),
      N(11, 'Starts the list of events, empty.', 'Each answer is computed from all the events stored here.', 'Each entry will be a [start, end] pair.', 'Keeping counts per moment would need the whole time range.', 'Storing everything and computing on demand.'),
      N(13, 'Runs for each request [start, end).', 'Every request is accepted, and the answer is recomputed.', 'Receives the two ends of the half-open range.', 'Answering without storing would lose the overlaps for later calls.', 'Answering a request on the structure.'),
      N(14, 'Adds the new event to the list.', 'The answer must include this event.', 'push appends the [start, end] pair.', 'Adding it after counting would leave it out of this answer.', 'Committing an update before querying.'),
      N(15, 'Starts best, the largest overlap found, at 0.', 'Any real count, at least 1, will replace it.', 'A running maximum over all candidate moments.', 'Starting at 1 also works since there is always one event.', 'Keeping a running maximum.'),
      N(16, 'Takes each event\'s start p as a candidate moment.', 'The busiest moment is always at some event\'s start.', 'Destructures only the first element of each pair.', 'Trying every integer moment depends on the time range, not on n.', 'Reducing a continuous search to finitely many candidates.'),
      N(17, 'Starts the count of events covering p at 0.', 'Each candidate moment is counted from scratch.', 'A fresh let per candidate.', 'Reusing a counter without resetting would mix candidates.', 'Counting with a local accumulator.'),
      N(18, 'Takes every event [s, e) to test against p.', 'Any event may cover the moment p.', 'for...of with destructuring into s and e.', 'Sorting events first would let the scan stop early.', 'The inner loop of a pairwise count.'),
      N(19, 'Counts the event when it covers p.', 'Half-open: p is covered when s ≤ p and p < e.', 'Both comparisons, then cover grows by one.', 'Using p <= e would count an event that has already ended.', 'A point-in-interval test.'),
      N(21, 'Keeps the larger of best and this cover.', 'The answer is the busiest of all candidate moments.', 'Math.max returns the bigger number.', 'An if (cover > best) does the same.', 'Updating a running maximum.'),
      N(23, 'Returns the largest overlap over all events so far.', 'Every candidate moment has been counted.', 'best is at least 1, since this event covers its own start.', 'Returning the moment as well would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²) per call', space: 'O(n)', reason: 'Each of the n starts is checked against all n events; only the events are stored.' },
  },
  optimal: {
    name: 'Sweep a sorted map of +1 / -1 changes',
    idea: 'Record +1 at every start and -1 at every end in a map from time to change. Walking the times in order and adding the changes gives the number of events live at each moment; the largest running total is the answer. O(n log n) per request, from sorting the times.',
    watch: ['out', 'start', 'end', 'cal.delta', 'this.delta', 'times', 'live', 'best', 't'],
    listing: `function solve({ books }) {
  const cal = new MyCalendarThree();
  const out = [];
  for (const [start, end] of books) {
    out.push(cal.book(start, end));
  }
  return out;
}
class MyCalendarThree {
  constructor() {
    this.delta = new Map();
  }
  book(start, end) {
    this.delta.set(start, (this.delta.get(start) ?? 0) + 1);
    this.delta.set(end, (this.delta.get(end) ?? 0) - 1);
    const times = [...this.delta.keys()].sort((a, b) => a - b);
    let live = 0;
    let best = 0;
    for (const t of times) {
      live += this.delta.get(t);
      best = Math.max(best, live);
    }
    return best;
  }
}`,
    notes: [
      header,
      ...driver,
      N(9, 'Declares the MyCalendarThree class.', 'The problem asks for an object with a constructor and a book method.', 'A JavaScript class; its field is set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(10, 'Runs when the calendar is created.', 'A new calendar has no changes recorded.', 'Takes no arguments, as the interface says.', 'Passing initial events would be a different design.', 'Initialising a data structure.'),
      N(11, 'Starts the map from time to change in the live count.', 'Only the moments where events start or end can change the count.', 'A Map: time → (+starts − ends) at that time.', 'An array over all times would need 10^9 slots in the original.', 'A difference array stored sparsely.'),
      N(13, 'Runs for each request [start, end).', 'Every request is accepted and the answer recomputed.', 'Receives the two ends of the half-open range.', 'Storing the raw events and recounting is the brute force.', 'Answering a request on the structure.'),
      N(14, 'Adds +1 at start.', 'From start on, one more event is live.', 'get ?? 0 handles a time seen for the first time.', 'A separate starts map would need merging later.', 'Recording a range start in a difference map.'),
      N(15, 'Adds -1 at the end time.', 'At end the event stops, since the end is excluded.', 'An event ending at t and another starting at t cancel out there.', 'Placing the -1 at end + 1 would treat ranges as closed.', 'Recording a range end in a difference map.'),
      N(16, 'Lists the change times in increasing order.', 'The sweep must meet the changes in time order.', 'Spreads the keys and sorts them numerically.', 'A balanced ordered map (TreeMap) keeps them sorted without re-sorting.', 'Ordering events for a sweep line.'),
      N(17, 'Starts the live count at 0.', 'Before the first time, no event is live.', 'Grows and shrinks as changes are added.', 'Nothing simpler tracks the current overlap.', 'The running sum of a sweep.'),
      N(18, 'Starts best, the largest live count, at 0.', 'Any real count, at least 1, will replace it.', 'A running maximum over the sweep.', 'Collecting all counts and taking the max uses more memory.', 'Keeping a running maximum.'),
      N(19, 'Walks the change times in order.', 'Between two change times the live count stays the same.', 'for...of over the sorted times.', 'Iterating the Map directly would follow insertion order, not time order.', 'The main loop of a sweep line.'),
      N(20, 'Adds the change at time t to the live count.', 'After t, live is the number of events covering that moment.', 'Reads the net change stored for t.', 'Recounting the events at t is what the sweep avoids.', 'Prefix-summing a difference array.'),
      N(21, 'Keeps the larger of best and live.', 'The answer is the busiest moment seen.', 'Math.max returns the bigger number.', 'An if (live > best) does the same.', 'Updating a running maximum.'),
      N(23, 'Returns the largest overlap over all events so far.', 'The sweep has met every change time.', 'best is at least 1 because the new event is live at its start.', 'Caching the answer would need care when a new event is added.', 'Reading a sweep\'s result.'),
    ],
    complexity: { time: 'O(n log n) per call', space: 'O(n)', reason: 'Each request sorts at most 2n change times and sums them once; the map holds at most 2n times.' },
  },
  teaching: {
    statement: 'Build a calendar class MyCalendarThree. Each book(start, end) adds an event covering the half-open range [start, end) (start included, end excluded); every event is accepted. After each booking, return the largest k such that some moment is covered by k events. Here the requests come as a script and the output is the list of answers.',
    inputFormat: 'books: one request per line, "start end", with start < end.',
    outputFormat: 'One number per request: the largest overlap count after that booking.',
    intuition: 'The overlap count only changes where events start or end. Write +1 at each start and -1 at each end; adding them up in time order replays how many events are live, and the peak of that running total is the answer.',
    bruteForce: 'Store the events; after each booking, count for every event start how many events cover it and take the maximum: O(n²) per request.',
    optimal: 'A sorted map of +1/-1 changes swept in time order: O(n log n) per request (O(n) with an ordered map). A lazy segment tree over the time range gives O(log T) per request when there are very many requests.',
    edgeCases: ['Ranges that only touch, like [0, 5) and [5, 10), never overlap: the answer stays 1.', 'The first booking always answers 1.', 'The answer never goes down, because events are never removed.', 'Many events nested inside each other raise the answer by one each time.'],
    mistakes: ['Treating the end as included, so touching ranges are counted as overlapping.', 'Iterating the Map in insertion order instead of sorting the times.', 'Returning the overlap of the new event only, instead of the largest overlap anywhere.'],
    hints: ['Between two consecutive start or end times, can the number of live events change?', 'What if you write +1 where an event starts and -1 where it ends, then add up in time order?', 'Why is the -1 placed at end and not at end + 1?'],
    interview: 'Explain the sweep line with a difference map first; it is short and clearly correct. Then discuss scale: with times up to 10^9 and many calls, a dynamic (lazily created) segment tree with range add and range max answers each call in O(log T).',
  },
  examples: [
    { name: 'Overlaps build up', raw: { books: '1 10\n2 6\n4 8\n9 12\n5 7' }, why: 'The peak grows to 3 at [4, 6) and then to 4 at [5, 6); the event [9, 12) alone does not raise it.' },
    { name: 'Touching ranges', raw: { books: '0 5\n5 10\n10 15' }, why: 'Each range ends where the next starts, so no moment is covered twice: the answer stays 1.' },
    { name: 'One request', raw: { books: '0 50' }, why: 'The smallest input: one event covers its moments once.' },
    { name: 'Two clusters and a long event', raw: { books: '0 4\n2 6\n20 24\n22 26\n3 23' }, why: 'The long event meets both clusters, raising the peak to 3 at [3, 4) and at [22, 23).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_BOOKS);
    const span = rand() < 0.5 ? 20 : MAX_TIME;
    const lines: string[] = [];
    for (let i = 0; i < n; i++) {
      const start = randInt(rand, 0, span - 1);
      const end = Math.min(span, start + randInt(rand, 1, Math.max(1, Math.floor(span / 2))));
      lines.push(`${S(start)} ${S(end)}`);
    }
    return { books: lines.join('\n') };
  },
});
