import type { Parsed, Viz } from '../../../types.js';
import { N, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly slots1: number[][];
  readonly slots2: number[][];
  readonly duration: number;
}

type Out = number[];

const MAX = 6;
const HI = 40;
const INT = /^\d+$/;

const header = solveNote(
  'returns the earliest [start, start + duration] that fits inside a free slot of both people, or [] if none does',
  'slots1, slots2 and duration',
  'A plain function; nothing needs to be kept between calls.',
  'Calendar tools: finding the first shared free time for two people.',
);

function parseSlots(raw: string | undefined, field: string, who: string): Parsed<number[][]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err(field, `Enter at least one free slot for ${who} as "start end", separated by ; or new lines.`);
  if (parts.length > MAX) return err(field, `${String(parts.length)} slots is over the limit of ${String(MAX)}.`);
  const slots: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err(field, `"${part}" should be two whole numbers: start and end.`);
    const s = Number(t[0]);
    const e = Number(t[1]);
    if (s > HI || e > HI) return err(field, `"${part}": times must be between 0 and ${String(HI)}.`);
    if (s >= e) return err(field, `"${part}": the start must be before the end.`);
    slots.push([s, e]);
  }
  const sorted = slots.slice().sort((x, y) => (x[0] ?? 0) - (y[0] ?? 0));
  for (let k = 1; k < sorted.length; k++) {
    const p = sorted[k - 1] ?? [0, 0];
    const q = sorted[k] ?? [0, 0];
    if ((q[0] ?? 0) <= (p[1] ?? 0)) return err(field, `${who}'s slots ${String(p[0])}–${String(p[1])} and ${String(q[0])}–${String(q[1])} meet or overlap; one person's slots must be separate.`);
  }
  return { ok: true, input: slots };
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const a = Array.isArray(v['a']) ? (v['a'] as number[][]) : input.slots1;
  const b = Array.isArray(v['b']) ? (v['b'] as number[][]) : input.slots2;
  const items = [...a, ...b].map((r, id) => ({ id, start: r[0] ?? 0, end: r[1] ?? 0 }));
  const i = typeof v['i'] === 'number' && v['i'] < a.length ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < b.length ? a.length + v['j'] : null;
  const lo = typeof v['lo'] === 'number' && v['lo'] <= HI ? v['lo'] : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: j === null ? [] : [j], rejected: [], current: i, boundary: lo };
}

export const meetingScheduler = problem<In, Out>({
  id: 'meeting-scheduler',
  title: 'Meeting Scheduler',
  source: restCredit(290, 'Meeting Scheduler', [tufPage('meeting-scheduler', 'Meeting Scheduler'), doocs(1229, 'Meeting Scheduler'), leetcode('meeting-scheduler', 1229, 'Meeting Scheduler')]),
  family: 'two-pointer',
  catalogueIds: ['t0290'],
  fields: [
    { name: 'slots1', label: 'Free slots, person 1', hint: 'One slot per line (or separated by ;) as "start end", e.g. "4 10". Whole numbers 0 to 40, start < end, slots not touching each other. 1 to 6 slots, any order.' },
    { name: 'slots2', label: 'Free slots, person 2', hint: 'Same format as person 1: 1 to 6 separate slots, times 0 to 40.' },
    { name: 'duration', label: 'Meeting length', hint: 'A whole number from 1 to 20.' },
  ],
  limits: '1–6 slots per person, times 0 to 40, start < end, one person\'s slots never meet; duration 1 to 20. (The original allows 10,000 slots each, times up to 10^9, duration up to 10^6.)',
  parse(raw): Parsed<In> {
    const s1 = parseSlots(raw['slots1'], 'slots1', 'person 1');
    if (!s1.ok) return s1;
    const s2 = parseSlots(raw['slots2'], 'slots2', 'person 2');
    if (!s2.ok) return s2;
    const d = intValue(raw['duration'], 'duration', 1, 20);
    if (!d.ok) return d;
    return { ok: true, input: { slots1: s1.input, slots2: s2.input, duration: d.input } };
  },
  oracle({ slots1, slots2, duration }) {
    const fits = (slots: number[][], t: number): boolean => slots.some((r) => (r[0] ?? 0) <= t && t + duration <= (r[1] ?? 0));
    for (let t = 0; t + duration <= HI; t++) {
      if (fits(slots1, t) && fits(slots2, t)) return [t, t + duration];
    }
    return [];
  },
  format: (o) => (o.length === 0 ? '[] (no common slot)' : `[${String(o[0])}, ${String(o[1])}]`),
  pic: picture,
  brute: {
    name: 'Try every pair of slots',
    idea: 'For each slot of person 1 and each slot of person 2, work out the time they share (the later start to the earlier end). If it is at least the meeting length, its start is a candidate; keep the earliest candidate. That is m × n pairs.',
    watch: ['i', 'j', 'lo', 'hi', 'best'],
    listing: `function solve({ slots1, slots2, duration }) {
  let best = -1;
  let i = 0;
  let j = 0;
  let lo = 0;
  let hi = 0;
  for (i = 0; i < slots1.length; i++) {
    for (j = 0; j < slots2.length; j++) {
      lo = Math.max(slots1[i][0], slots2[j][0]);
      hi = Math.min(slots1[i][1], slots2[j][1]);
      if (hi - lo >= duration && (best === -1 || lo < best)) {
        best = lo;
      }
    }
  }
  if (best === -1) {
    return [];
  }
  return [best, best + duration];
}`,
    notes: [
      header,
      N(2, 'Starts best at -1, meaning no meeting start found yet.', 'Times are never negative, so -1 cannot be a real start.', 'A number sentinel instead of null keeps the comparison simple.', 'Using Infinity would also work and drop the === -1 test.', 'Keeping a running minimum with a "none yet" value.'),
      N(3, 'Declares i, the slot of person 1 being tried.', 'Declared before the loops so the panel shows it at every step.', 'A let set to 0; the for loop resets it.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(4, 'Declares j, the slot of person 2 being tried.', 'Each pair (i, j) is one possible meeting window.', 'A let set to 0; the inner loop resets it.', 'A forEach would hide the index from the panel.', 'Nested loops over two lists.'),
      N(5, 'Declares lo, the start of the shared time.', 'The shared time of two slots begins when the later one begins.', 'A let set to 0, filled in for each pair.', 'Computing it inside the condition would hide it from the panel.', 'Intersecting two ranges.'),
      N(6, 'Declares hi, the end of the shared time.', 'The shared time ends when the earlier slot ends.', 'A let set to 0, filled in for each pair.', 'An object {lo, hi} would group the two edges.', 'Intersecting two ranges.'),
      N(7, 'Picks each slot of person 1.', 'The meeting must sit inside one slot of person 1.', 'i runs from 0 to the last slot.', 'Sorting first allows a smarter walk; this version does not sort.', 'Outer loop of an all-pairs search.'),
      N(8, 'Pairs it with each slot of person 2.', 'The meeting must also sit inside one slot of person 2.', 'j runs over all of person 2\'s slots.', 'Pairs could be skipped when they are far apart, but only after sorting.', 'Inner loop of an all-pairs search.'),
      N(9, 'Finds where the shared time starts: the later of the two starts.', 'Both people must already be free, so the later start counts.', 'Math.max of the two start times.', 'An if/else on the two starts is the same.', 'The left edge of an intersection.'),
      N(10, 'Finds where the shared time ends: the earlier of the two ends.', 'The meeting must end before either person becomes busy.', 'Math.min of the two end times.', 'An if/else on the two ends is the same.', 'The right edge of an intersection.'),
      N(11, 'Checks that the shared time is long enough and earlier than the best so far.', 'Only a long-enough window counts, and the earliest one is wanted.', 'hi - lo is the shared length; it is negative when the slots do not meet at all.', 'Collecting all candidates and taking the minimum at the end costs more memory.', 'Filtering candidates and keeping the best.'),
      N(12, 'Records this start as the earliest found so far.', 'It is long enough and starts before any earlier candidate.', 'A plain assignment.', 'Storing the pair (i, j) too would allow reporting the slots.', 'Updating a running minimum.'),
      N(16, 'Checks whether any pair of slots was long enough.', 'best is still -1 when no shared time reached the meeting length.', 'Compares with the sentinel.', 'Returning null would need the caller to check a different type.', 'Handling the "nothing found" case.'),
      N(17, 'Returns an empty list: there is no common slot.', 'The problem asks for [] when no meeting fits.', 'An empty array literal.', 'Throwing an error would treat a normal answer as a failure.', 'Reporting no result.'),
      N(19, 'Returns the meeting as [start, start + duration].', 'The earliest start found, plus the meeting length, is the answer window.', 'Builds a two-number array.', 'Returning the whole shared slot would be longer than the meeting.', 'Turning a found start into an answer window.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(1)', reason: 'Every slot of person 1 is paired with every slot of person 2; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Sort both lists, then walk them with two pointers',
    idea: 'Sort each person\'s slots by start. Look at the current slot of each: if their shared time is long enough, its start is the earliest answer. If not, the slot that ends first cannot overlap anything later in the other list, so move past it.',
    watch: ['i', 'j', 'lo', 'hi'],
    listing: `function solve({ slots1, slots2, duration }) {
  const a = slots1.slice().sort((x, y) => x[0] - y[0]);
  const b = slots2.slice().sort((x, y) => x[0] - y[0]);
  let i = 0;
  let j = 0;
  let lo = 0;
  let hi = 0;
  while (i < a.length && j < b.length) {
    lo = Math.max(a[i][0], b[j][0]);
    hi = Math.min(a[i][1], b[j][1]);
    if (hi - lo >= duration) {
      return [lo, lo + duration];
    }
    if (a[i][1] < b[j][1]) {
      i++;
    } else {
      j++;
    }
  }
  return [];
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of person 1\'s slots by start, a.', 'In time order, the two lists can be walked together like a merge.', 'slice copies; x[0] - y[0] orders by start time.', 'Sorting slots1 in place would change the caller\'s data.', 'Preparing two lists for a two-pointer walk.'),
      N(3, 'Sorts a copy of person 2\'s slots by start, b.', 'Both lists must be in time order for the walk to be correct.', 'The same copy-and-sort as for person 1.', 'A heap of all slots from both people is another known approach.', 'Preparing two lists for a two-pointer walk.'),
      N(4, 'Puts pointer i on person 1\'s earliest slot.', 'The walk starts at the beginning of both days.', 'i is set to index 0 of the sorted copy a.', 'Starting from the latest slots would find the latest meeting instead.', 'Opening a two-list walk.'),
      N(5, 'Puts pointer j on person 2\'s earliest slot.', 'The walk starts at the beginning of both days.', 'j is set to index 0 of the sorted copy b.', 'A single merged list tagged by person is another layout.', 'Opening a two-list walk.'),
      N(6, 'Declares lo, the start of the current shared time.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0, filled in on each pass.', 'Declaring it inside the loop hides it between passes.', 'Intersecting two ranges.'),
      N(7, 'Declares hi, the end of the current shared time.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0, filled in on each pass.', 'Declaring it inside the loop hides it between passes.', 'Intersecting two ranges.'),
      N(8, 'Keeps walking while both people still have slots left.', 'Once either list runs out, no shared time remains.', 'Each pass moves one pointer, so there are at most m + n passes.', 'A for loop over i with a search for j would cost more.', 'The loop of a two-pointer merge.'),
      N(9, 'Finds where the shared time starts: the later of the two starts.', 'Both people must already be free.', 'Math.max of a[i][0] and b[j][0].', 'An if/else on the two starts is the same.', 'The left edge of an intersection.'),
      N(10, 'Finds where the shared time ends: the earlier of the two ends.', 'The meeting must finish before either person is busy.', 'Math.min of a[i][1] and b[j][1].', 'An if/else on the two ends is the same.', 'The right edge of an intersection.'),
      N(11, 'Checks whether the shared time is at least the meeting length.', 'Shared times are met in time order, so the first one long enough is the earliest answer.', 'hi - lo is negative when the slots do not overlap, so it fails as it should.', 'Using > would refuse a shared time exactly as long as the meeting.', 'The success test of the walk.'),
      N(12, 'Returns the meeting window [lo, lo + duration].', 'The meeting starts as early as both are free and lasts duration.', 'Builds a two-number array and leaves the function.', 'Collecting every fitting window first would waste time.', 'Stopping at the first valid answer.'),
      N(14, 'Checks which of the two current slots ends first.', 'The slot that ends first cannot share time with any later slot of the other person.', 'Compares the two end times.', 'Moving both pointers would skip windows that still overlap.', 'Choosing which pointer to advance.'),
      N(15, 'Moves past person 1\'s slot.', 'It ended first, so it has nothing more to share.', 'i grows by one; j stays where it is.', 'Moving j instead could skip the slot that still overlaps a[i + 1].', 'Advancing a two-pointer walk.'),
      N(17, 'Moves past person 2\'s slot.', 'It ended first (or at the same time), so it has nothing more to share.', 'j grows by one; i stays where it is.', 'When both end together, either pointer may move.', 'Advancing a two-pointer walk.'),
      N(20, 'Returns an empty list: no shared time was long enough.', 'One list ran out without finding a fitting window.', 'An empty array literal.', 'Returning null would need a different check by the caller.', 'Reporting no result.'),
    ],
    complexity: { time: 'O(m log m + n log n)', space: 'O(m + n)', reason: 'Sorting the two lists dominates; the walk itself is at most m + n passes. The sorted copies take O(m + n) (O(log m + log n) if sorted in place).' },
  },
  teaching: {
    statement: 'Two people each list the time ranges when they are free; one person\'s ranges never overlap each other. Find the earliest meeting of the given length that fits fully inside a free range of both people, and return it as [start, start + length]. If no such meeting exists, return an empty list.',
    inputFormat: 'slots1, slots2: up to 6 free ranges each, as "start end" pairs (0 to 40, start < end) separated by ; or new lines, in any order. duration: a whole number from 1 to 20.',
    outputFormat: 'The meeting as [start, end] with end = start + duration, or [] when there is no common time.',
    intuition: 'With both lists in time order, look at the earliest remaining slot of each. Their shared time is the best chance for an early meeting. If it is too short, whichever slot ends first is useless from now on, because every later slot of the other person starts even later.',
    bruteForce: 'Intersect every slot of person 1 with every slot of person 2 and keep the earliest long-enough start: O(m · n) time, O(1) memory.',
    optimal: 'Sort both lists by start, then walk them with two pointers, always advancing the slot that ends first: O(m log m + n log n).',
    edgeCases: ['Each person has a single slot: one intersection decides the answer.', 'A shared time exactly as long as the meeting is enough.', 'Slots that never overlap at all give [].', 'The slots may be given out of time order.'],
    mistakes: ['Advancing the slot that starts first instead of the one that ends first.', 'Returning the whole shared range instead of [start, start + duration].', 'Forgetting to sort, so the first window found is not the earliest.'],
    hints: ['What is the shared time of two ranges, in terms of their starts and ends?', 'If the shared time of the two current slots is too short, which of them can never help again?'],
    interview: 'Ask whether one person\'s slots can overlap, whether ends are inclusive and what to return when nothing fits. Give the all-pairs version first, then sort + two pointers; a min-heap over all slots is a known alternative because a person\'s slots never overlap.',
  },
  examples: [
    { name: 'Second shared window fits', raw: { slots1: '10 22; 30 38', slots2: '2 12; 18 34', duration: '4' }, why: '10–12 is only 2 long; 18–22 is exactly 4, so the answer is [18, 22].' },
    { name: 'No common time', raw: { slots1: '0 5; 20 25', slots2: '6 19', duration: '1' }, why: 'Person 2 is free only while person 1 is busy, so the answer is [].' },
    { name: 'One slot each, exact fit', raw: { slots1: '3 9', slots2: '5 12', duration: '4' }, why: 'The smallest input; the shared time 5–9 is exactly the meeting length.' },
    { name: 'Earliest answer listed last', raw: { slots1: '25 40; 1 8', slots2: '30 36; 4 10', duration: '3' }, why: 'Both 4–8 and 30–36 fit; the earlier one wins even though it is listed second.' },
  ],
  generate(rand) {
    const make = (): string => {
      const out: string[] = [];
      let t = randInt(rand, 0, 6);
      const want = randInt(rand, 1, MAX);
      while (out.length < want) {
        const e = t + randInt(rand, 1, 9);
        if (e > HI) break;
        out.push(`${String(t)} ${String(e)}`);
        t = e + randInt(rand, 1, 7);
      }
      for (let k = out.length - 1; k > 0; k--) {
        const r = randInt(rand, 0, k);
        const x = out[k] ?? '';
        out[k] = out[r] ?? '';
        out[r] = x;
      }
      return out.join('; ');
    };
    return { slots1: make(), slots2: make(), duration: String(randInt(rand, 1, rand() < 0.7 ? 6 : 20)) };
  },
});
