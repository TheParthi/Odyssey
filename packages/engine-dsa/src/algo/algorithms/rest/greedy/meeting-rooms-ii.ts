import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gfg, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly intervals: number[][];
}

const MAX = 8;
const HI = 30;
const INT = /^\d+$/;

const header = solveNote(
  'returns the fewest rooms that let every meeting happen, where a meeting ending at time t frees its room for one starting at t',
  'intervals, a list of [start, end] pairs',
  'A plain function; the meetings are only read, never changed.',
  'Capacity planning: rooms for bookings, gates for flights, servers for timed jobs, platforms for trains.',
);

function parseIntervals(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('intervals', 'Enter at least one meeting as "start end", separated by ; or new lines.');
  if (parts.length > MAX) return err('intervals', `${String(parts.length)} meetings is over the limit of ${String(MAX)}.`);
  const intervals: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('intervals', `"${part}" should be two whole numbers: start and end.`);
    const s = Number(t[0]);
    const e = Number(t[1]);
    if (s > HI || e > HI) return err('intervals', `"${part}": times must be between 0 and ${String(HI)}.`);
    if (s >= e) return err('intervals', `"${part}": the start must be before the end.`);
    intervals.push([s, e]);
  }
  return { ok: true, input: { intervals } };
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const items = input.intervals.map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
  const order = items.map((it) => it.id).sort((a, b) => (items[a]?.start ?? 0) - (items[b]?.start ?? 0) || a - b);
  let time: number | null = null;
  let current: number | null = null;
  const i = v['i'];
  if (Array.isArray(v['starts'])) {
    const starts = v['starts'] as number[];
    if (typeof i === 'number' && i < starts.length) {
      time = starts[i] ?? null;
      current = order[i] ?? null;
    }
  } else if (typeof i === 'number' && i < items.length) {
    time = items[i]?.start ?? null;
    current = i;
  }
  const chosen = time === null ? [] : items.filter((it) => it.start <= (time ?? 0) && (time ?? 0) < it.end).map((it) => it.id);
  return { kind: 'intervals', items, order, chosen, rejected: [], current, boundary: time };
}

export const meetingRoomsIi = problem<In, number>({
  id: 'meeting-rooms-ii',
  title: 'Meeting Rooms II',
  source: restCredit(74, 'Meeting Rooms II', [
    tufPage('meeting-rooms-ii', 'Meeting Rooms II'),
    page('TakeUForward article: "Meeting Rooms II"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/meeting-rooms-ii'),
    doocs(253, 'Meeting Rooms II'),
    gfg('attend-all-meetings-ii', 'Attend All Meetings II'),
    leetcode('meeting-rooms-ii', 253, 'Meeting Rooms II'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0074'],
  fields: [{ name: 'intervals', label: 'Meetings', hint: `One meeting per line (or separated by ;) as "start end", e.g. "2 5". Whole numbers 0 to ${String(HI)}, start < end. 1 to ${String(MAX)} meetings, any order.` }],
  limits: `1–${String(MAX)} meetings; 0 ≤ start < end ≤ ${String(HI)}. (The original allows 10,000 meetings with times up to 10^6.)`,
  parse: (raw) => parseIntervals(raw['intervals']),
  oracle({ intervals }) {
    let most = 0;
    for (let t = 0; t < HI; t++) {
      const running = intervals.filter(([s = 0, e = 0]) => s <= t && t < e).length;
      most = Math.max(most, running);
    }
    return most;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Count the meetings running at each start time',
    idea: 'The number of rooms needed is the largest number of meetings running at the same moment, and that number is always reached right when some meeting starts. So for each meeting, count how many meetings are running at its start time, and keep the largest count.',
    watch: ['i', 'j', 'busy', 'best'],
    listing: `function solve({ intervals }) {
  let best = 0;
  let i = 0;
  let j = 0;
  let busy = 0;
  for (i = 0; i < intervals.length; i++) {
    busy = 0;
    for (j = 0; j < intervals.length; j++) {
      if (intervals[j][0] <= intervals[i][0] && intervals[i][0] < intervals[j][1]) {
        busy++;
      }
    }
    best = Math.max(best, busy);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the most meetings seen running together.', 'Every meeting needs a room, so the first count replaces it.', 'A running maximum.', 'Starting at 1 also works since there is at least one meeting.', 'Keeping the best candidate seen so far.'),
      N(3, 'Declares i, the meeting whose start time is examined.', 'Declaring it before the loop keeps it visible in every step.', 'Reused by the outer loop.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(4, 'Declares j, the meeting tested for running at that time.', 'Every meeting may overlap the start of meeting i.', 'Reused by the inner loop.', 'A let in the loop header would hide it between passes.', 'Listings with watched loop counters.'),
      N(5, 'Declares busy, the count of meetings running at the chosen time.', 'That count is how many rooms are occupied at that moment.', 'Reset for each meeting i.', 'Building a list of the running meetings would show them but costs memory.', 'Counting matches for one query.'),
      N(6, 'Picks meeting i and looks at its start time.', 'The peak number of overlapping meetings always happens at some start time.', 'i runs over every meeting.', 'Checking every whole time unit also works but depends on the time range.', 'Choosing candidate moments for a peak.'),
      N(7, 'Resets busy to 0 for this start time.', 'Each start time gets its own fresh count.', 'A plain assignment.', 'Forgetting the reset would add counts from different moments together.', 'Resetting a counter per query.'),
      N(8, 'Tests every meeting j against that time.', 'Any meeting, earlier or later in the list, may be running then.', 'j runs over every meeting, including i itself.', 'Sorting first would let a smarter scan stop early.', 'An all-pairs scan.'),
      N(9, 'Checks whether meeting j is running at the start of meeting i.', 'It is running if it has started (start ≤ that time) and not yet ended (time < end).', 'The end is excluded: a meeting ending at t frees the room for one starting at t.', 'Using ≤ for the end would count touching meetings as clashing.', 'A half-open interval test.'),
      N(10, 'Counts meeting j as occupying a room.', 'It is running at the moment meeting i starts.', 'busy grows by one.', 'Recording j\'s id would show which rooms are full.', 'Counting a match.'),
      N(13, 'Keeps the largest count seen so far.', 'The answer is the busiest moment.', 'Math.max of best and busy.', 'An if (busy > best) does the same.', 'Updating a running maximum.'),
      N(15, 'Returns the most meetings running at once.', 'That many rooms are needed, and that many are always enough.', 'best is the peak overlap.', 'Returning the time of the peak is a different question.', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n meetings all n meetings are tested; only a few counters are stored.' },
  },
  optimal: {
    name: 'Sort starts and ends, then sweep through time',
    idea: 'Only the moments when meetings start or end matter. Sort all start times and all end times separately and walk through them in time order with two pointers: a start before the next end needs one more room, an end at or before the next start frees one. The highest room count reached is the answer.',
    watch: ['starts', 'ends', 'i', 'j', 'rooms', 'best'],
    listing: `function solve({ intervals }) {
  const starts = intervals.map((m) => m[0]).sort((a, b) => a - b);
  const ends = intervals.map((m) => m[1]).sort((a, b) => a - b);
  let rooms = 0;
  let best = 0;
  let i = 0;
  let j = 0;
  while (i < starts.length) {
    if (starts[i] < ends[j]) {
      rooms++;
      best = Math.max(best, rooms);
      i++;
    } else {
      rooms--;
      j++;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Collects every start time, sorted.', 'Which meeting a start belongs to does not matter for counting rooms in use.', 'map takes element 0 of each pair; sort with a - b orders numbers by value.', 'Sorting the pairs by start and keeping a min-heap of end times also works.', 'Splitting events into two sorted streams.'),
      N(3, 'Collects every end time, sorted.', 'An end frees one room, whatever meeting it belongs to.', 'map takes element 1 of each pair; sorted by value.', 'The default sort would compare numbers as text (10 before 9).', 'Splitting events into two sorted streams.'),
      N(4, 'Starts rooms, the rooms in use, at 0.', 'Before any meeting starts, every room is free.', 'Goes up at each start and down at each end.', 'A difference array over all times does the same with more memory.', 'A running counter in a sweep.'),
      N(5, 'Starts best, the peak of rooms, at 0.', 'The answer is the highest number of rooms in use at any moment.', 'Updated every time rooms grows.', 'Taking the max at the end would lose the peak.', 'Tracking a peak during a sweep.'),
      N(6, 'Puts i on the first start time.', 'i walks through the sorted starts.', 'Index 0 of starts.', 'A queue with shift() reads the same but is slower.', 'Two pointers over two sorted lists.'),
      N(7, 'Puts j on the first end time.', 'j walks through the sorted ends.', 'Index 0 of ends.', 'A queue with shift() reads the same but is slower.', 'Two pointers over two sorted lists.'),
      N(8, 'Continues until every meeting has started.', 'After the last start, rooms can only go down, so the peak is already known.', 'Stops when i passes the last start.', 'Walking the ends to the finish adds steps but no information.', 'Stopping a sweep once nothing can change the answer.'),
      N(9, 'Checks whether the next start comes before the next end.', 'If so, a meeting begins while all current ones still run.', 'Strictly less: a start equal to an end can reuse the room that end frees.', 'Using <= would count touching meetings as needing two rooms.', 'Merging two sorted event streams with a tie rule.'),
      N(10, 'Takes one more room for the starting meeting.', 'No room has freed up before this start.', 'rooms grows by one.', 'Tracking which room is taken would need a heap of end times.', 'Counting an arrival in a sweep.'),
      N(11, 'Updates the peak.', 'rooms just grew, so it may be a new maximum.', 'Math.max of best and rooms.', 'An if (rooms > best) does the same.', 'Tracking a running maximum.'),
      N(12, 'Moves to the next start.', 'This start has been handled.', 'The start pointer i grows by one.', 'Nothing else needs to move here.', 'Advancing one pointer of a merge.'),
      N(14, 'Frees the room of a meeting that has ended.', 'The next end comes at or before the next start, so its room is free again.', 'rooms shrinks by one.', 'Ignoring ends would just count all meetings.', 'Counting a departure in a sweep.'),
      N(15, 'Moves to the next end.', 'This end has been handled.', 'The end pointer j grows by one.', 'Nothing else needs to move here.', 'Advancing the other pointer of a merge.'),
      N(18, 'Returns the peak number of rooms in use.', 'That many rooms are needed at the busiest moment, and they suffice for all meetings.', 'best holds the peak.', 'Returning rooms would give the count at the end, not the peak.', 'Reading off the result of a sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the two lists of n times costs O(n log n); the sweep moves one pointer per pass, at most 2n passes. The two sorted lists take O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of meetings, each with a start time and an end time. A room holds one meeting at a time, and a meeting that ends at time t frees its room for a meeting that starts at t. Return the smallest number of rooms that lets every meeting take place.',
    inputFormat: 'intervals: a list of meetings, each written "start end" with start < end, in any order.',
    outputFormat: 'One whole number: the fewest rooms needed so no two meetings share a room at the same time.',
    intuition: 'Rooms needed = the most meetings running at the same moment. Walk through time: each start takes a room, each end gives one back. Sorting starts and ends separately is enough, because only the count of rooms in use matters, not which meeting holds which room.',
    bruteForce: 'For each meeting, count how many meetings are running at its start time and keep the maximum: O(n²) time, O(1) memory.',
    optimal: 'Sort the starts and the ends separately and sweep with two pointers, counting rooms in use and its peak: O(n log n) time, O(n) memory. A min-heap of end times after sorting by start is the classic alternative with the same cost.',
    edgeCases: ['A single meeting needs one room.', 'Meetings that only touch (one ends at 4, the next starts at 4) can share a room.', 'All meetings overlapping at one moment need one room each.', 'Meetings given out of order: the input is not sorted.'],
    mistakes: ['Treating touching meetings as overlapping (using <= at the end).', 'Sorting with the default sort, which orders numbers as text.', 'Answering with the number of overlapping pairs instead of the peak of simultaneous meetings.'],
    hints: ['At the busiest moment, how many rooms are in use, and can fewer ever be enough?', 'Does it matter which meeting ends, or only that one does?'],
    interview: 'Confirm whether touching meetings conflict. Start with the O(n²) "count overlaps at each start", then give the sort + min-heap of end times, and the two sorted arrays sweep; both O(n log n).',
  },
  examples: [
    { name: 'Chain of partial overlaps', raw: { intervals: '0 5; 2 7; 6 9; 8 12' }, why: 'Each meeting overlaps only its neighbours, so two rooms are enough even though four meetings run.' },
    { name: 'One meeting', raw: { intervals: '3 9' }, why: 'The smallest input: one room.' },
    { name: 'Touching meetings share', raw: { intervals: '4 6; 1 4' }, why: 'One ends exactly when the other starts, so a single room is enough; the input is also out of order.' },
    { name: 'Three at once', raw: { intervals: '1 10; 2 3; 4 5; 2 8' }, why: 'At time 2 three meetings run together, so three rooms are needed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 2 : MAX);
    const parts: string[] = [];
    for (let k = 0; k < n; k++) {
      const s = randInt(rand, 0, HI - 1);
      const e = randInt(rand, s + 1, Math.min(HI, s + randInt(rand, 1, 12)));
      parts.push(`${S(s)} ${S(e)}`);
    }
    return { intervals: parts.join('; ') };
  },
});
