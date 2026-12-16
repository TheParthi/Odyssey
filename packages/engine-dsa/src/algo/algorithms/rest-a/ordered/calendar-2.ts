import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Booking = [number, number];

interface In {
  readonly books: Booking[];
}

const MAX_BOOKS = 8;
const MAX_TIME = 50;

const header = solveNote(
  'replays the book calls on a MyCalendarTwo and returns each call\'s true / false answer',
  'books (each [start, end], a half-open time range)',
  'The class is the thing being designed; solve is only a small driver that replays the calls.',
  'Testing a booking design: replay a script of requests and compare the answers in order.',
);

/** Driver lines 2–7, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates one empty calendar.', 'Every request is checked against the bookings accepted before it.', 'new runs the constructor, which takes no arguments.', 'A new calendar per request would forget earlier bookings.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Each book call answers true or false; they are collected in order.', 'An empty array; one entry is pushed per request.', 'Printing each answer would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the requests one by one, in order.', 'Whether a request fits depends on what was accepted earlier.', 'for...of with destructuring into start and end.', 'Indexing books with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Asks the calendar to book [start, end) and records the answer.', 'This is the value the caller checks.', 'book returns true when it accepted the event, false otherwise.', 'Calling book and pushing separately would need a temporary name.', 'Recording a call\'s answer.'),
  N(7, 'Returns every answer, in request order.', 'The caller compares them with the expected answers.', 'out holds one boolean per request.', 'Returning only the accepted events would hide which were refused.', 'The end of a scripted run.'),
];

function calPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as unknown[]) : [];
  const items = input.books.map(([start, end], id) => ({ id, start, end }));
  const chosen = out.flatMap((x, id) => (x === true ? [id] : []));
  const rejected = out.flatMap((x, id) => (x === false ? [id] : []));
  const current = out.length < items.length ? out.length : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen, rejected, current, boundary: null };
}

export const calendar2 = problem<In, boolean[]>({
  id: 'calendar-2',
  title: 'Calendar 2',
  source: restCredit(1367, 'Calendar 2', [tufPage('calendar-2', 'Calendar 2')]),
  family: 'array',
  catalogueIds: ['t1367'],
  fields: [
    { name: 'books', label: 'Book calls', hint: `One request per line: "start end" with 0 ≤ start < end ≤ ${S(MAX_TIME)}. 1 to ${S(MAX_BOOKS)} requests.`, multiline: true },
  ],
  limits: `1–${S(MAX_BOOKS)} requests, times 0–${S(MAX_TIME)}. (The original allows 1000 requests with times up to 10^9; a short day keeps every overlap visible.)`,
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
    const answers: boolean[] = [];
    for (const [start, end] of books) {
      let full = false;
      for (let t = start; t < end; t++) if ((depth[t] ?? 0) >= 2) full = true;
      if (!full) for (let t = start; t < end; t++) depth[t] = (depth[t] ?? 0) + 1;
      answers.push(!full);
    }
    return answers;
  },
  format: (o) => `[${o.map((b) => (b ? 'true' : 'false')).join(', ')}]`,
  pic: calPic,
  brute: {
    name: 'Check every pair of accepted events',
    idea: 'A new event makes a triple booking exactly when some two accepted events overlap each other and the new one at a common moment. Three half-open ranges share a moment when the latest start is before the earliest end. Test every accepted pair: O(n²) per request.',
    watch: ['out', 'start', 'end', 'cal.events', 'this.events', 'i', 'j', 'lo', 'hi'],
    listing: `function solve({ books }) {
  const cal = new MyCalendarTwo();
  const out = [];
  for (const [start, end] of books) {
    out.push(cal.book(start, end));
  }
  return out;
}
class MyCalendarTwo {
  constructor() {
    this.events = [];
  }
  book(start, end) {
    for (let i = 0; i < this.events.length; i++) {
      for (let j = i + 1; j < this.events.length; j++) {
        const lo = Math.max(this.events[i][0], this.events[j][0], start);
        const hi = Math.min(this.events[i][1], this.events[j][1], end);
        if (lo < hi) return false;
      }
    }
    this.events.push([start, end]);
    return true;
  }
}`,
    notes: [
      header,
      ...driver,
      N(9, 'Declares the MyCalendarTwo class.', 'The problem asks for an object with a constructor and a book method.', 'A JavaScript class; its field is set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(10, 'Runs when the calendar is created.', 'A new calendar holds no events.', 'Takes no arguments, as the interface says.', 'Passing initial events would be a different design.', 'Initialising a data structure.'),
      N(11, 'Starts the list of accepted events, empty.', 'Every later request is checked against these.', 'Each entry will be a [start, end] pair.', 'A sorted list would allow early exits but costs inserts.', 'Storing everything and checking lazily.'),
      N(13, 'Runs for each request [start, end).', 'This decides whether the event can be added.', 'Receives the two ends of the half-open range.', 'Splitting into canBook and add would read the list twice.', 'Answering a request on the structure.'),
      N(14, 'Picks the first event i of a pair.', 'A triple booking needs two accepted events plus the new one.', 'i runs over every accepted event.', 'Keeping the list of pairwise overlaps avoids this double loop.', 'The outer loop of an all-pairs check.'),
      N(15, 'Picks the second event j, always after i.', 'Each unordered pair is tested once and an event never pairs with itself.', 'j runs from i + 1 to the last event.', 'Starting j at 0 tests each pair twice.', 'Enumerating unordered pairs.'),
      N(16, 'Computes lo, the latest of the three starts.', 'A moment shared by all three ranges cannot come before any of their starts.', 'Math.max of the two events\' starts and the new start.', 'Pairwise overlap tests alone miss the "all three at once" condition.', 'Intersecting ranges by their latest start.'),
      N(17, 'Computes hi, the earliest of the three ends.', 'A shared moment must come before every end, since ends are excluded.', 'Math.min of the two events\' ends and the new end.', 'Using <= later would wrongly treat touching ranges as overlapping.', 'Intersecting ranges by their earliest end.'),
      N(18, 'Refuses the request when the three ranges share a moment.', 'lo < hi means [lo, hi) is a non-empty time covered three times.', 'Returning false leaves the event list unchanged.', 'Adding first and removing on failure is more error-prone.', 'Rejecting an update that breaks an invariant.'),
      N(21, 'Adds the new event to the accepted list.', 'No pair overlapped it at a common moment, so it is safe.', 'push appends the [start, end] pair.', 'Inserting in sorted order is unnecessary for this check.', 'Committing an accepted update.'),
      N(22, 'Reports that the event was booked.', 'The caller needs to know the request succeeded.', 'Reached only when no triple overlap was found.', 'Returning the event list would leak internal state.', 'The success result of a guarded insert.'),
    ],
    complexity: { time: 'O(n²) per call', space: 'O(n)', reason: 'Each request tests every pair of the n accepted events; only the events themselves are stored.' },
  },
  optimal: {
    name: 'Keep the double-booked stretches',
    idea: 'Besides the accepted events, keep the list of stretches already covered twice: every overlap between two accepted events. A request is refused if it touches any of those stretches. Otherwise its overlaps with the accepted events become new double stretches, and it is added. O(n) per request.',
    watch: ['out', 'start', 'end', 'cal.events', 'cal.overlaps', 'this.events', 'this.overlaps', 's', 'e', 'lo', 'hi'],
    listing: `function solve({ books }) {
  const cal = new MyCalendarTwo();
  const out = [];
  for (const [start, end] of books) {
    out.push(cal.book(start, end));
  }
  return out;
}
class MyCalendarTwo {
  constructor() {
    this.events = [];
    this.overlaps = [];
  }
  book(start, end) {
    for (const [s, e] of this.overlaps) {
      if (Math.max(s, start) < Math.min(e, end)) return false;
    }
    for (const [s, e] of this.events) {
      const lo = Math.max(s, start);
      const hi = Math.min(e, end);
      if (lo < hi) this.overlaps.push([lo, hi]);
    }
    this.events.push([start, end]);
    return true;
  }
}`,
    notes: [
      header,
      ...driver,
      N(9, 'Declares the MyCalendarTwo class.', 'The problem asks for an object with a constructor and a book method.', 'A JavaScript class; its two fields are set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(10, 'Runs when the calendar is created.', 'A new calendar holds no events and no double bookings.', 'Takes no arguments, as the interface says.', 'Passing initial events would be a different design.', 'Initialising a data structure.'),
      N(11, 'Starts the list of accepted events, empty.', 'New double-booked stretches come from overlaps with these.', 'Each entry will be a [start, end] pair.', 'Storing only the overlaps is not enough: new overlaps need the events.', 'Keeping the raw data next to a derived view.'),
      N(12, 'Starts the list of double-booked stretches, empty.', 'A request touching any of these would be a triple booking.', 'Each entry is a [lo, hi) range covered by exactly two events.', 'Recomputing it on every request is what the brute force does.', 'Maintaining a derived structure incrementally.'),
      N(14, 'Runs for each request [start, end).', 'This decides whether the event can be added.', 'Receives the two ends of the half-open range.', 'Splitting into canBook and add would scan twice.', 'Answering a request on the structure.'),
      N(15, 'Takes each double-booked stretch [s, e).', 'Any of them meeting the request would make a third booking.', 'for...of with destructuring into s and e.', 'A sorted stretch list with binary search would be faster for many stretches.', 'Checking a request against forbidden zones.'),
      N(16, 'Refuses when the request overlaps this stretch.', 'That moment is already covered twice.', 'Two half-open ranges meet when the later start is before the earlier end.', 'Using <= would treat ranges that only touch as overlapping.', 'An interval-overlap test.'),
      N(18, 'Takes each accepted event [s, e).', 'Its overlap with the request will be covered twice once the request is added.', 'for...of with destructuring into s and e.', 'Skipping this step would miss future triple bookings.', 'Updating a derived structure before committing.'),
      N(19, 'Computes lo, the later of the two starts.', 'The overlap cannot begin before both ranges have begun.', 'Math.max of the event start and the request start.', 'Comparing with ifs gives the same in more lines.', 'Intersecting two ranges.'),
      N(20, 'Computes hi, the earlier of the two ends.', 'The overlap stops as soon as either range stops.', 'Math.min of the event end and the request end.', 'Comparing with ifs gives the same in more lines.', 'Intersecting two ranges.'),
      N(21, 'Records [lo, hi) as double-booked when it is not empty.', 'From now on that stretch is covered by this event and the request.', 'lo < hi means a real overlap; it is pushed onto overlaps.', 'Merging overlapping stretches keeps the list shorter but is not needed.', 'Collecting pairwise intersections.'),
      N(23, 'Adds the new event to the accepted list.', 'Later requests must be compared with it.', 'push appends the [start, end] pair.', 'Adding it before the scan would overlap it with itself.', 'Committing an accepted update.'),
      N(24, 'Reports that the event was booked.', 'No double-booked stretch was touched.', 'Reached only when the first loop found nothing.', 'Returning the event list would leak internal state.', 'The success result of a guarded insert.'),
    ],
    complexity: { time: 'O(n) per call', space: 'O(n²)', reason: 'Each request scans the stretches and the events once; in the worst case every pair of events adds one stretch, so the stretches can grow to O(n²).' },
  },
  teaching: {
    statement: 'Build a calendar class MyCalendarTwo. Each book(start, end) asks to add an event covering the half-open time range [start, end): it starts at start and ends just before end. Two events may overlap, but no moment may be covered by three events. If adding the event keeps that rule, add it and return true; otherwise leave the calendar unchanged and return false. Here the requests come as a script and the output is the list of answers.',
    inputFormat: 'books: one request per line, "start end", with start < end.',
    outputFormat: 'One true or false per request, in order.',
    intuition: 'Where can a triple booking happen? Only inside a stretch that is already covered twice. Those stretches are exactly the overlaps between pairs of accepted events, so keep them in their own list and check new requests against it.',
    bruteForce: 'For each request, test every pair of accepted events: if the latest start of the three ranges is before the earliest end, refuse. O(n²) per request.',
    optimal: 'Keep the accepted events and the double-booked overlaps. Refuse if the request meets any overlap; otherwise add its overlaps with the events and then the event: O(n) per request (a sweep over a sorted map of +1/-1 changes is another common O(n) answer).',
    edgeCases: ['Ranges that only touch, like [5, 10) and [10, 15), do not overlap because the end is excluded.', 'A refused request must not change the calendar; later requests see the old state.', 'A request starting at time 0 is allowed.', 'A request inside a stretch covered once is fine; only twice-covered stretches block.'],
    mistakes: ['Treating ranges as closed and using <=, so touching ranges count as overlapping.', 'Refusing whenever the request overlaps two events, even if those two never overlap each other.', 'Adding the request to the overlaps list before checking, or adding it even when it is refused.'],
    hints: ['A new event causes a triple booking only where two existing events already overlap. Where is that?', 'Can you keep those doubly covered stretches in a list as events are added?', 'What should happen to the lists when a request is refused?'],
    interview: 'Clarify half-open ranges and that refused events are not stored. Show the overlaps-list solution, then mention the sweep-line alternative (a sorted map of +1 at starts and -1 at ends, scanned for a running count of 3) and that it generalises to "at most k bookings". A segment tree with lazy updates handles very many requests in O(log T) each.',
  },
  examples: [
    { name: 'A third booking is refused', raw: { books: '5 15\n10 20\n12 14\n15 25\n30 40' }, why: '[12, 14) sits where the first two events overlap, so it is refused; [15, 25) only meets one event.' },
    { name: 'Touching ranges', raw: { books: '0 10\n10 20\n5 15\n0 5' }, why: 'Ranges that only touch do not overlap; [0, 5) is covered once before it is added, so it is accepted too.' },
    { name: 'One request', raw: { books: '3 4' }, why: 'The smallest input: an empty calendar accepts anything.' },
    { name: 'Nested events', raw: { books: '0 50\n10 40\n20 30\n35 45\n0 10' }, why: 'Every later request falls inside the [10, 40) stretch already covered twice except [0, 10), which is covered once.' },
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
