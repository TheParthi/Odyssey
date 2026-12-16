import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly ranges: Array<[number, number]>;
}

type Out = Array<[number, number]>;

const MAX_RANGES = 8;
const INT = /^\d+$/;

const header = solveNote(
  'returns the longest stretches of 0..n-1 that no given range touches, in order',
  'n and ranges, a list of [start, end] pairs',
  'A plain function fits: the ranges are read and one list of gaps comes back.',
  'Finding free time between bookings, unallocated blocks of memory, or untested lines between covered ones.',
);

function parseRanges(raw: string | undefined, n: number): Parsed<Array<[number, number]>> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length > MAX_RANGES) return err('ranges', `${String(parts.length)} ranges is over the limit of ${String(MAX_RANGES)}.`);
  const out: Array<[number, number]> = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('ranges', `"${part}" should be two whole numbers: start and end.`);
    const [as, bs] = t as [string, string];
    if (!INT.test(as) || !INT.test(bs)) return err('ranges', `"${part}" should be two whole numbers: start and end.`);
    const a = Number(as);
    const b = Number(bs);
    if (b > n - 1) return err('ranges', `In "${part}", ${bs} is past the last position ${String(n - 1)}.`);
    if (a > b) return err('ranges', `In "${part}", the start is after the end.`);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

function draw(v: Readonly<Record<string, unknown>>, input: In): Viz {
  if (Array.isArray(v['covered'])) {
    const cells = (v['covered'] as boolean[]).map((c) => (c ? 1 : 0));
    const p = typeof v['p'] === 'number' && v['p'] < cells.length ? v['p'] : null;
    return arrayViz(cells, { marks: p === null ? {} : { p }, highlight: p === null ? [] : [p] });
  }
  const list = Array.isArray(v['sorted']) ? (v['sorted'] as Array<[number, number]>) : input.ranges;
  const items = list.map(([a, b], id) => ({ id, start: a, end: b }));
  const i = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
  const last = typeof v['last'] === 'number' ? v['last'] : null;
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: [], rejected: [], current: i, boundary: last };
}

export const findMaximalUncoveredRanges = problem<In, Out>({
  id: 'find-maximal-uncovered-ranges',
  title: 'Find Maximal Uncovered Ranges',
  source: restCredit(534, 'Find Maximal Uncovered Ranges', [
    tufPage('find-maximal-uncovered-ranges', 'Find Maximal Uncovered Ranges'),
    doocs(2655, 'Find Maximal Uncovered Ranges'),
    leetcode('find-maximal-uncovered-ranges', 2655, 'Find Maximal Uncovered Ranges'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0534'],
  fields: [
    { name: 'n', label: 'Length n', hint: 'A whole number from 1 to 30. The positions are 0 to n - 1.' },
    { name: 'ranges', label: 'Ranges', hint: 'Each range as "start end" (inclusive, within 0 to n - 1), separated by semicolons. 0 to 8 ranges; leave empty for none.' },
  ],
  limits: 'n from 1 to 30; 0–8 ranges inside 0..n-1. (The original allows n up to 10^9 and up to 10^6 ranges, which is why the sweep never touches positions one by one.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 30);
    if (!n.ok) return n;
    const r = parseRanges(raw['ranges'], n.input);
    if (!r.ok) return r;
    return { ok: true, input: { n: n.input, ranges: r.input } };
  },
  oracle({ n, ranges }) {
    const line = Array.from({ length: n }, (_, p) => (ranges.some(([a, b]) => a <= p && p <= b) ? '#' : '.')).join('');
    return [...line.matchAll(/\.+/g)].map((m) => [m.index, m.index + m[0].length - 1] as [number, number]);
  },
  format: (o) => `[${o.map(([a, b]) => `[${S(a)}, ${S(b)}]`).join(', ')}]`,
  pic: draw,
  brute: {
    name: 'Mark every covered position',
    idea: 'Paint every position each range covers onto an array of n flags, then walk the array once and cut it into runs of unpainted positions. Simple, but the work grows with n and with the total length of the ranges, hopeless for n = 10^9.',
    watch: ['i', 'p', 'start', 'covered', 'out'],
    listing: `function solve({ n, ranges }) {
  const covered = new Array(n).fill(false);
  const out = [];
  let i = 0;
  let p = 0;
  let start = -1;
  for (i = 0; i < ranges.length; i++) {
    for (p = ranges[i][0]; p <= ranges[i][1]; p++) {
      covered[p] = true;
    }
  }
  for (p = 0; p < n; p++) {
    if (!covered[p] && start === -1) {
      start = p;
    }
    if (covered[p] && start !== -1) {
      out.push([start, p - 1]);
      start = -1;
    }
  }
  if (start !== -1) {
    out.push([start, n - 1]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes one flag per position, all uncovered.', 'Painting positions one by one needs somewhere to record them.', 'new Array(n).fill(false) gives n false flags.', 'A Set of covered positions would work too but is harder to scan in order.', 'Marking which cells of a line are used.'),
      N(3, 'Starts the list of gaps empty.', 'Gaps are appended in increasing order as the scan finds them.', 'Each gap is a [start, end] pair.', 'Counting gaps alone would lose their positions.', 'Collecting results of a scan.'),
      N(4, 'Declares i, the range being painted.', 'Declared up front so the panel shows it throughout.', 'The first loop sets it.', 'A let in the for header would hide it before the loop.', 'Setting up loop counters.'),
      N(5, 'Declares p, a position on the line.', 'Both the painting loop and the scan move p.', 'Reused by both loops.', 'Two names would show the same idea twice.', 'Setting up loop counters.'),
      N(6, 'Declares start, where the current gap began (-1 for none).', 'A gap is only known to end when a covered position or the end of the line arrives.', '-1 means the scan is not inside a gap.', 'A boolean plus a number would need two variables.', 'Tracking an open run during a scan.'),
      N(7, 'Takes the ranges one at a time.', 'Every range paints its own positions; order does not matter here.', 'i runs over every range.', 'Sorting first is what the sweep version does; painting does not need it.', 'Applying a list of updates.'),
      N(8, 'Visits every position the range covers.', 'Both ends are included, so p runs from start to end inclusive.', '<= keeps the end position.', '< would leave the last position of every range unpainted.', 'Walking an inclusive range.'),
      N(9, 'Marks position p as covered.', 'Covered positions can never be part of a gap.', 'Setting an already-true flag again does no harm.', 'A counter per cell would also allow "covered twice" questions.', 'Painting a cell.'),
      N(12, 'Scans the line from left to right.', 'Gaps are runs of uncovered positions, found in increasing order.', 'p runs over every position.', 'Scanning right to left would list the gaps backwards.', 'Splitting a line into runs.'),
      N(13, 'Checks whether a new gap starts here.', 'An uncovered position with no open gap is the first cell of a new one.', 'Both conditions must hold.', 'Checking only !covered[p] would restart the gap at every cell.', 'Opening a run during a scan.'),
      N(14, 'Remembers where the gap starts.', 'The start is needed when the gap closes.', 'start becomes p.', 'Pushing a half-finished pair now and fixing it later is messier.', 'Recording the start of a run.'),
      N(16, 'Checks whether an open gap just ended.', 'A covered position right after uncovered ones closes the gap.', 'Both conditions must hold.', 'Checking only covered[p] would push gaps that were never opened.', 'Closing a run during a scan.'),
      N(17, 'Records the finished gap.', 'It runs from start to the position before p.', 'p - 1 is the last uncovered position.', 'Using p would include a covered position.', 'Emitting a finished run.'),
      N(18, 'Marks that no gap is open now.', 'The next uncovered position must start a fresh gap.', 'start goes back to -1.', 'Forgetting this would merge separate gaps.', 'Resetting run state.'),
      N(21, 'Checks whether a gap is still open at the end of the line.', 'A gap that reaches position n - 1 is never closed by a covered position.', 'start is not -1 when the last cells are uncovered.', 'Skipping this loses the final gap.', 'Flushing the last run after a scan.'),
      N(22, 'Records the final gap, ending at n - 1.', 'It runs to the last position of the line.', 'Push [start, n - 1].', 'Adding a sentinel covered cell at n would avoid this case.', 'Emitting the last run.'),
      N(24, 'Returns the gaps in increasing order.', 'The scan went left to right, so they are already sorted.', 'out holds [start, end] pairs.', 'Sorting afterwards is not needed.', 'The end of a run scan.'),
    ],
    complexity: { time: 'O(n + L)', space: 'O(n)', reason: 'Painting costs the total length L of all ranges and the scan costs n; the flag array holds n entries. With n up to 10^9 this cannot run.' },
  },
  optimal: {
    name: 'Sort the ranges, sweep the covered frontier',
    idea: 'Sort the ranges by start. Keep last, the furthest position covered so far. A range that starts more than one past last leaves a gap from last + 1 to its start - 1. After all ranges, anything past last up to n - 1 is the final gap. The positions themselves are never visited.',
    watch: ['sorted', 'i', 'last', 'out'],
    listing: `function solve({ n, ranges }) {
  const sorted = ranges.map((r) => [r[0], r[1]]);
  sorted.sort((a, b) => a[0] - b[0]);
  const out = [];
  let last = -1;
  let i = 0;
  for (i = 0; i < sorted.length; i++) {
    if (sorted[i][0] > last + 1) {
      out.push([last + 1, sorted[i][0] - 1]);
    }
    last = Math.max(last, sorted[i][1]);
  }
  if (last < n - 1) {
    out.push([last + 1, n - 1]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Copies the ranges so sorting does not change the input.', 'The caller\'s list stays as given; the sweep works on its own copy.', 'map makes a fresh [start, end] pair for each range.', 'Sorting in place is fine when the input may be changed, saving O(m) memory.', 'Protecting input before an in-place sort.'),
      N(3, 'Sorts the ranges by start.', 'Swept by start, each range either touches what is already covered or leaves a gap before it.', 'Numeric comparison of the start values.', 'The default sort compares numbers as text and would put 10 before 9.', 'The set-up of every interval sweep.'),
      N(4, 'Starts the list of gaps empty.', 'Gaps are found in increasing order during the sweep.', 'Each gap is a [start, end] pair.', 'Building the covered union first and taking its complement is the same idea in two passes.', 'Collecting results of a sweep.'),
      N(5, 'Starts last, the furthest covered position, at -1.', 'Nothing is covered yet, so the first uncovered position is last + 1 = 0.', '-1 sits just left of the line.', 'Starting at 0 would wrongly treat position 0 as covered.', 'A frontier variable in a sweep.'),
      N(6, 'Declares i, the range being swept.', 'Declared up front so the panel shows it throughout.', 'The for loop sets it.', 'A let in the for header would hide it before the loop.', 'Setting up the sweep counter.'),
      N(7, 'Sweeps the ranges in order of start.', 'Each range either extends the covered part or opens a gap first.', 'i runs over the sorted list.', 'Merging ranges first and then finding gaps would take a second pass.', 'The main loop of an interval sweep.'),
      N(8, 'Checks whether this range starts after an uncovered stretch.', 'If it starts more than one past last, the positions between are covered by nobody.', 'Starting at exactly last + 1 means touching, so no gap.', 'Using > last would invent empty gaps between touching ranges.', 'Detecting a gap between merged intervals.'),
      N(9, 'Records the gap from last + 1 to just before this range.', 'Every position in it is past all earlier ranges and before every later one.', 'Push [last + 1, start - 1].', 'Recording single positions would split one maximal gap into pieces.', 'Emitting a gap in a sweep.'),
      N(11, 'Pushes last out to this range\'s end, if it is further.', 'A range nested inside covered ground must not pull the frontier back.', 'Math.max keeps the larger end.', 'Assigning the end directly breaks on nested ranges.', 'Extending a merged interval.'),
      N(13, 'Checks whether positions remain after the furthest covered one.', 'No range starts after them, so the loop never reported them.', 'last < n - 1 means at least position n - 1 is free.', 'Adding a sentinel range [n, n] to the list would fold this into the loop.', 'Closing the sweep at the right edge.'),
      N(14, 'Records the final gap, up to n - 1.', 'It runs from just after the covered part to the end of the line.', 'Push [last + 1, n - 1].', 'Forgetting it loses the gap at the right end (or the whole line when there are no ranges).', 'Emitting the trailing gap.'),
      N(16, 'Returns the gaps in increasing order.', 'They were found left to right during the sweep.', 'out holds [start, end] pairs.', 'No extra sort is needed.', 'The end of an interval sweep.'),
    ],
    complexity: { time: 'O(m log m)', space: 'O(m)', reason: 'Sorting the m ranges dominates; the sweep is one pass. The sorted copy takes O(m) memory (O(log m) when sorting the input in place). n never appears, so n = 10^9 is fine.' },
  },
  teaching: {
    statement: 'A line has positions 0 to n - 1. You get some ranges [start, end], each covering every position from start to end inclusive; ranges may overlap. List every maximal stretch of positions that no range covers, from left to right. Maximal means it cannot be made longer: the positions just outside it are covered or off the line.',
    inputFormat: 'n: the length of the line. ranges: pairs "start end" separated by semicolons; may be empty.',
    outputFormat: 'A list of [start, end] gaps, left to right, or [] when every position is covered.',
    intuition: 'Sorted by start, the ranges cover the line from left to right. Track how far coverage reaches; any jump between that point and the next range\'s start is a gap, and so is whatever is left after the last range.',
    bruteForce: 'Paint each range\'s positions into an n-cell array, then scan for runs of unpainted cells. O(n + total range length) time, O(n) memory.',
    optimal: 'Sort ranges by start, sweep with last = furthest covered position, emit [last + 1, start - 1] when a range starts beyond last + 1, then the tail [last + 1, n - 1]. O(m log m) time, independent of n.',
    edgeCases: ['No ranges at all → the whole line [0, n - 1] is one gap.', 'n = 1 with the range [0, 0] → no gaps: [].', 'Touching ranges such as [0, 2] and [3, 4] leave no gap between them.', 'A range nested inside another must not pull the frontier back.'],
    mistakes: ['Overwriting last with the current end instead of taking the maximum, which breaks on nested ranges.', 'Treating touching ranges as leaving an empty gap.', 'Forgetting the gap after the last range.', 'Allocating an array of n flags when n can be 10^9.'],
    hints: ['If the ranges are sorted by start, where can a gap appear?', 'What single number tells you how far the covered part reaches so far?', 'After the last range, is anything left to report?'],
    interview: 'Ask whether ends are inclusive and whether ranges overlap. Point out that n is huge, so the answer must depend on the number of ranges, not on n. Then sort + frontier sweep, mentioning the trailing gap and nested ranges.',
  },
  examples: [
    { name: 'Gaps at both ends and inside', raw: { n: '12', ranges: '3 5; 1 2; 8 8; 4 6' }, why: 'Unsorted, overlapping ranges leave three gaps: [0, 0], [7, 7] and [9, 11].' },
    { name: 'No ranges', raw: { n: '5', ranges: '' }, why: 'Nothing is covered, so the whole line is one gap.' },
    { name: 'Everything covered, n = 1', raw: { n: '1', ranges: '0 0' }, why: 'The smallest line, fully covered: the answer is an empty list.' },
    { name: 'Touching ranges and one hole', raw: { n: '10', ranges: '6 9; 0 2; 3 4' }, why: '[0, 2] and [3, 4] touch, so the only gap is position 5.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 30);
    const m = randInt(rand, 0, MAX_RANGES);
    const out: string[] = [];
    for (let k = 0; k < m; k++) {
      const a = randInt(rand, 0, n - 1);
      const b = Math.min(n - 1, a + randInt(rand, 0, rand() < 0.5 ? 3 : 10));
      out.push(`${S(a)} ${S(b)}`);
    }
    return { n: S(n), ranges: out.join('; ') };
  },
});
