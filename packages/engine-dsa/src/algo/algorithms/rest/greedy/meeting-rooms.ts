import type { Parsed, Viz } from '../../../types.js';
import { N, doocs, err, gfg, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly intervals: number[][];
}

const MAX = 8;
const HI = 30;
const INT = /^\d+$/;

const header = solveNote(
  'returns true when one person can attend every meeting, where a meeting ending at time t does not clash with one starting at t',
  'intervals, a list of [start, end] pairs',
  'A plain function; the meetings are only read, never changed.',
  'Calendar checks: can one person, one room or one machine take every booking in the list?',
);

function parseIntervals(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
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
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  if (Array.isArray(v['sorted'])) {
    const cur = i !== null && i < order.length ? (order[i] ?? null) : null;
    const prev = i !== null && i > 0 && i - 1 < order.length ? (order[i - 1] ?? null) : null;
    const done = i === null ? [] : order.slice(0, Math.min(i, order.length));
    return { kind: 'intervals', items, order, chosen: done, rejected: [], current: cur, boundary: prev === null ? null : (items[prev]?.end ?? null) };
  }
  const cur = i !== null && i < items.length ? i : null;
  const other = j !== null && j < items.length ? [j] : [];
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: other, rejected: [], current: cur, boundary: cur === null ? null : (items[cur]?.end ?? null) };
}

export const meetingRooms = problem<In, boolean>({
  id: 'meeting-rooms',
  title: 'Meeting Rooms',
  source: restCredit(72, 'Meeting Rooms', [
    tufPage('meeting-rooms', 'Meeting Rooms'),
    doocs(252, 'Meeting Rooms'),
    gfg('attend-all-meetings', 'Attend all meetings'),
    leetcode('meeting-rooms', 252, 'Meeting Rooms'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0072'],
  fields: [{ name: 'intervals', label: 'Meetings', hint: 'Up to 8 meetings as "start end", separated by ; — times 0 to 30, start before end. Leave empty for no meetings.' }],
  limits: '0–8 meetings, times 0–30, each start before its end. (The original allows 10^4 meetings with times up to 10^6.)',
  parse: (raw) => parseIntervals(raw['intervals']),
  oracle({ intervals }) {
    const busy = new Array<number>(HI + 1).fill(0);
    for (const [s, e] of intervals) for (let t = s ?? 0; t < (e ?? 0); t++) busy[t] = (busy[t] ?? 0) + 1;
    return busy.every((c) => c <= 1);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: picture,
  brute: {
    name: 'Compare every pair of meetings',
    idea: 'Two meetings clash when each one starts before the other ends. Test every pair; one clash means the answer is false, and no clash at all means true.',
    watch: ['i', 'j'],
    listing: `function solve({ intervals }) {
  let i = 0;
  let j = 0;
  for (i = 0; i < intervals.length; i++) {
    for (j = i + 1; j < intervals.length; j++) {
      if (intervals[i][0] < intervals[j][1] && intervals[j][0] < intervals[i][1]) {
        return false;
      }
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Declares i, the first meeting of the pair.', 'Declaring it outside the loop keeps it visible in every step.', 'The for loop below sets it.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(3, 'Declares j, the second meeting of the pair.', 'Declaring it once keeps it visible too.', 'The inner for loop sets it.', 'A let in the inner for header works the same, hidden between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Picks the first meeting i.', 'Any meeting might be part of a clash.', 'i runs over every index.', 'Sorting first lets a single pass do the job instead.', 'The outer loop of an all-pairs check.'),
      N(5, 'Picks a second meeting j after i.', 'Each unordered pair is tested once and no meeting is paired with itself.', 'j runs from i + 1 to the end.', 'Starting j at 0 would test each pair twice and a meeting against itself.', 'Enumerating unordered pairs.'),
      N(6, 'Checks whether meetings i and j overlap.', 'They overlap exactly when each starts before the other ends; touching ends do not count.', 'Two strict < comparisons joined with &&.', 'Using <= would treat a meeting ending at 10 and one starting at 10 as a clash.', 'The standard interval-overlap test.'),
      N(7, 'Returns false: one person cannot be in both meetings.', 'A single clash settles the answer, so there is no need to look further.', 'An early return.', 'Counting all clashes answers a different question.', 'Stopping at the first counterexample.'),
      N(11, 'Returns true: no two meetings overlap.', 'Every pair was tested and none clashed.', 'Reached only when the loops finish.', 'A flag variable would do the same with more lines.', 'The success path of an exhaustive check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n(n - 1)/2 pairs are tested, each in constant time; only two counters are kept.' },
  },
  optimal: {
    name: 'Sort by start, compare neighbours',
    idea: 'Sort the meetings by start time. Then only neighbours can clash first: if every meeting starts no earlier than the one before it ends, no two meetings overlap at all.',
    watch: ['sorted', 'i'],
    listing: `function solve({ intervals }) {
  const sorted = intervals.slice().sort((a, b) => a[0] - b[0]);
  let i = 0;
  for (i = 1; i < sorted.length; i++) {
    if (sorted[i][0] < sorted[i - 1][1]) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the meetings sorted by start time.', 'In start order, a clash always shows up between two neighbours.', 'slice copies the list; the comparator orders pairs by their first number.', 'Sorting the input itself would change the caller\'s data.', 'Any sweep over intervals in time order.'),
      N(3, 'Declares i, the meeting being checked.', 'Declaring it outside the loop keeps it visible in the trace.', 'The for loop sets it from 1.', 'A let in the for header would hide it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Visits each meeting after the first, in start order.', 'Each one is compared with the meeting just before it.', 'i runs from 1 to the last index; with 0 or 1 meetings the loop does not run.', 'Comparing with every earlier meeting would be the O(n²) check again.', 'Comparing neighbours in a sorted list.'),
      N(5, 'Checks whether this meeting starts before the previous one ends.', 'If it does, the two overlap. Earlier pairs were already checked, and any clash with an older meeting would have shown up as a neighbour clash first.', 'A strict < keeps "ends at 10, starts at 10" allowed.', 'Using <= would wrongly reject back-to-back meetings.', 'The neighbour test of a sorted sweep.'),
      N(6, 'Returns false at the first clash.', 'One clash is enough to make attending everything impossible.', 'An early return.', 'Continuing would only find more clashes.', 'Stopping at the first counterexample.'),
      N(9, 'Returns true: every meeting starts after the one before it ends.', 'No neighbour clashed, so no pair clashes.', 'Reached when the loop finishes, including for 0 or 1 meetings.', 'Returning sorted.length < 2 early would add a special case that is not needed.', 'The success path of a sorted sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting dominates; the sweep is one pass. The sorted copy takes O(n) memory (O(log n) when sorting in place, as the doocs solution does).' },
  },
  teaching: {
    statement: 'You are given a list of meetings, each with a start and an end time. Can one person go to all of them? Two meetings clash if they share any moment of time; a meeting that ends at time t and another that starts at t do not clash. Return true if no two meetings clash.',
    inputFormat: 'intervals: a list of [start, end] pairs with start < end. The list may be empty.',
    outputFormat: 'true if every meeting can be attended, false if at least two of them overlap.',
    intuition: 'Lay the meetings out on a time line in order of start. If some meeting overlaps an earlier one, it certainly overlaps the meeting just before it in this order (that one started later and the clash is already visible). So checking neighbours is enough.',
    bruteForce: 'Test every pair with the overlap rule (each starts before the other ends): O(n²) time, O(1) memory.',
    optimal: 'Sort by start time and check that each meeting starts no earlier than the previous one ends: O(n log n) time.',
    edgeCases: ['No meetings at all: the answer is true.', 'One meeting: true.', 'Back-to-back meetings (one ends at 10, the next starts at 10): no clash.', 'One long meeting containing a short one: a clash, even though the short one ends first.'],
    mistakes: ['Using <= in the overlap test, so back-to-back meetings count as a clash.', 'Forgetting to sort before comparing neighbours.', 'Sorting by end time and then comparing starts with the wrong neighbour.'],
    hints: ['If the meetings were in order of start time, which pairs would you need to compare?', 'When exactly do two meetings [a, b] and [c, d] overlap?'],
    interview: 'Ask whether touching end and start times count as a clash. Give the pairwise O(n²) check, then sort-and-scan. This is the warm-up for Meeting Rooms II (how many rooms are needed).',
  },
  examples: [
    { name: 'Back-to-back day', raw: { intervals: '13 15; 2 5; 9 13; 5 8' }, why: 'Out of order, but once sorted each meeting starts exactly when the previous one ends: true.' },
    { name: 'A long meeting swallows a short one', raw: { intervals: '1 20; 6 9; 22 25' }, why: '6–9 sits inside 1–20, so the answer is false.' },
    { name: 'No meetings', raw: { intervals: '' }, why: 'The empty list from the constraints: nothing can clash, so true.' },
    { name: 'Late clash', raw: { intervals: '0 3; 4 7; 8 12; 11 14' }, why: 'Only the last two overlap (8–12 and 11–14); both approaches must keep looking until then.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, MAX);
    const parts: string[] = [];
    for (let k = 0; k < n; k++) {
      const s = randInt(rand, 0, HI - 1);
      const e = randInt(rand, s + 1, Math.min(HI, s + (rand() < 0.5 ? 3 : 10)));
      parts.push(`${String(s)} ${String(e)}`);
    }
    return { intervals: parts.join('; ') };
  },
});
