import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Building = [number, number, number];
type Segment = [number, number, number];

interface In {
  readonly buildings: Building[];
}

const MAX_BUILDINGS = 6;
const MAX_POS = 24;
const MAX_HEIGHT = 20;
const INT = /^\d+$/;

const header = solveNote(
  'describes the street as the fewest [left, right, average] segments, where average is the rounded-down mean height of the buildings over that part',
  'buildings, a list of [start, end, height] triples',
  'A plain function fits: the buildings are read once and a list of segments comes back.',
  'Summarising overlapping ranges by an aggregate: average load per time slot, mean price per period, coverage per stretch.',
);

function parseBuildings(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('buildings', 'Enter at least one building as "start end height", one building per line.');
  if (parts.length > MAX_BUILDINGS) return err('buildings', `${S(parts.length)} buildings is over the limit of ${S(MAX_BUILDINGS)}.`);
  const buildings: Building[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 3 || !t.every((x) => INT.test(x))) return err('buildings', `"${part}" should be three whole numbers: start, end and height.`);
    const [start, end, height] = t.map(Number) as [number, number, number];
    if (start > MAX_POS || end > MAX_POS) return err('buildings', `"${part}": positions must be from 0 to ${S(MAX_POS)}.`);
    if (start >= end) return err('buildings', `"${part}": start must be smaller than end.`);
    if (height < 1 || height > MAX_HEIGHT) return err('buildings', `"${part}": height must be from 1 to ${S(MAX_HEIGHT)}.`);
    buildings.push([start, end, height]);
  }
  return { ok: true, input: { buildings } };
}

/** The buildings as stretches of street; those standing over the position being looked at are chosen. */
function street(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const points = Array.isArray(v['points']) ? (v['points'] as number[]) : null;
  const at = typeof v['x'] === 'number' ? v['x'] : points !== null && typeof v['i'] === 'number' ? (points[v['i']] ?? null) : null;
  const items = input.buildings.map(([start, end], id) => ({ id, start, end }));
  const over = at === null ? [] : items.filter((it) => it.start <= at && at < it.end).map((it) => it.id);
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: over, rejected: [], current: null, boundary: at };
}

export const averageHeightOfBuildingsInEachSegment = problem<In, Segment[]>({
  id: 'average-height-of-buildings-in-each-segment',
  title: 'Average Height of Buildings in Each Segment',
  source: restCredit(629, 'Average Height of Buildings in Each Segment', [
    tufPage('average-height-of-buildings-in-each-segment', 'Average Height of Buildings in Each Segment'),
    doocs(2015, 'Average Height of Buildings in Each Segment'),
    leetcode('average-height-of-buildings-in-each-segment', 2015, 'Average Height of Buildings in Each Segment'),
  ]),
  family: 'array',
  catalogueIds: ['t0629'],
  fields: [
    {
      name: 'buildings',
      label: 'Buildings',
      hint: `One building per line (or separated by ;) as "start end height", e.g. "1 4 3". Positions 0 to ${S(MAX_POS)} with start < end, heights 1 to ${S(MAX_HEIGHT)}, 1 to ${S(MAX_BUILDINGS)} buildings.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_BUILDINGS)} buildings; 0 ≤ start < end ≤ ${S(MAX_POS)}; heights 1–${S(MAX_HEIGHT)}. (The original allows 100,000 buildings, positions up to 10^8 and heights up to 10^5; small numbers keep every unit of street drawable.)`,
  parse: (raw) => parseBuildings(raw['buildings']),
  oracle({ buildings }) {
    const avgAt: Array<number | null> = [];
    for (let x = 0; x < MAX_POS; x++) {
      const over = buildings.filter(([s, e]) => s <= x && x < e);
      avgAt.push(over.length === 0 ? null : Math.floor(over.reduce((a, b) => a + b[2], 0) / over.length));
    }
    const out: Segment[] = [];
    let x = 0;
    while (x < MAX_POS) {
      const a = avgAt[x] ?? null;
      if (a === null) {
        x++;
        continue;
      }
      let y = x;
      while (y < MAX_POS && avgAt[y] === a) y++;
      out.push([x, y, a]);
      x = y;
    }
    return out;
  },
  format: (o) => JSON.stringify([...o].sort((a, b) => a[0] - b[0])),
  pic: street,
  brute: {
    name: 'Average every unit of street',
    idea: 'Find where the buildings begin and end, then visit every unit [x, x + 1) of street in between. Add up the heights of the buildings standing over it and take the rounded-down average; extend the last segment if it touches and has the same average, otherwise start a new one. The work grows with the street length times the number of buildings.',
    watch: ['start', 'end', 'height', 'lo', 'hi', 'x', 'sum', 'count', 'avg', 'last', 'result'],
    listing: `function solve({ buildings }) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [start, end] of buildings) {
    lo = Math.min(lo, start);
    hi = Math.max(hi, end);
  }
  const result = [];
  for (let x = lo; x < hi; x++) {
    let sum = 0;
    let count = 0;
    for (const [start, end, height] of buildings) {
      if (start <= x && x < end) {
        sum += height;
        count++;
      }
    }
    if (count === 0) {
      continue;
    }
    const avg = Math.floor(sum / count);
    const last = result[result.length - 1];
    if (last !== undefined && last[1] === x && last[2] === avg) {
      last[1] = x + 1;
    } else {
      result.push([x, x + 1, avg]);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the leftmost building start at Infinity.', 'Any real start is smaller, so the first building replaces it.', 'Infinity is larger than every number, which makes Math.min work from the first building.', 'Starting the scan at 0 always would also be correct, just slower.', 'Finding a minimum over values not yet seen.'),
      N(3, 'Starts the rightmost building end at -Infinity.', 'Any real end is larger, so the first building replaces it.', '-Infinity is smaller than every number.', 'A fixed bound such as the position limit would scan empty street for nothing.', 'Finding a maximum over values not yet seen.'),
      N(4, 'Visits each building, reading its start and end.', 'Every building may stretch the part of the street that has to be scanned.', 'Array destructuring takes the first two numbers of each triple.', 'Indexing b[0] and b[1] works but reads worse.', 'Reading a list of tuples one tuple at a time.'),
      N(5, 'Moves lo left if this building starts further left.', 'Left of every start there is no building, so the scan can begin at lo.', 'Math.min keeps the smaller of lo and start.', 'Sorting the buildings by start would give the same lo at more cost.', 'Bounding a scan by the data, not by the limits.'),
      N(6, 'Moves hi right if this building ends further right.', 'From the last end onwards there is no building, so the scan can stop at hi.', 'Math.max keeps the larger of hi and end.', 'Scanning to the position limit would also be correct but slower.', 'Bounding a scan by the data, not by the limits.'),
      N(8, 'Creates the empty list of segments.', 'Segments are added left to right as the scan finds them.', 'An array of [left, right, average] triples.', 'Recording one average per unit and merging at the end is the same work in two passes.', 'Building an answer list during a scan.'),
      N(9, 'Visits every unit of street [x, x + 1) from lo to hi.', 'Inside one unit the set of buildings standing there never changes.', 'x goes up by one each pass and stops before hi, because ends are not covered.', 'Visiting only the points where a building starts or ends is the faster method.', 'Scanning every cell of a small coordinate range.'),
      N(10, 'Resets the height sum for this unit.', 'Each unit is averaged on its own.', 'A fresh counter for every x.', 'Carrying the sum from the previous unit is the faster method\'s trick.', 'Resetting a per-candidate tally.'),
      N(11, 'Resets the building count for this unit.', 'The average divides by how many buildings stand over this unit.', 'A fresh counter for every x.', 'Collecting the standing buildings in a list would also give the count.', 'Resetting a per-candidate tally.'),
      N(12, 'Looks at every building for this unit.', 'Any building may stand over x.', 'Destructures start, end and height of each triple.', 'This inner loop over all buildings is what makes the brute force slow.', 'Testing one candidate against every item.'),
      N(13, 'Checks whether this building stands over unit x.', 'A building covers start up to, but not including, end.', 'start <= x includes the start; x < end leaves the end out.', 'Using x <= end would count a building one unit too long.', 'Checking whether a point lies in a half-open interval.'),
      N(14, 'Adds the building\'s height to the sum.', 'The average needs the total height over this unit.', 'sum grows by height.', 'Keeping all heights in a list would allow other statistics, at more memory.', 'Accumulating a sum inside a loop.'),
      N(15, 'Counts the building.', 'The average divides the sum by the number of buildings.', 'count grows by one.', 'Nothing simpler keeps the count.', 'Counting items that pass a test.'),
      N(18, 'Checks whether no building stands over unit x.', 'Empty street is left out of the answer.', 'count is 0 only when every building missed x.', 'Testing sum === 0 also works, because heights are at least 1.', 'Skipping gaps between ranges.'),
      N(19, 'Skips this empty unit.', 'No segment describes empty street.', 'continue jumps to the next x.', 'Wrapping the rest of the loop body in an if does the same.', 'Leaving a loop pass early.'),
      N(21, 'Works out the rounded-down average height over unit x.', 'The segment value is the whole-number part of the mean.', 'Math.floor(sum / count); all numbers are positive, so floor equals plain integer division.', 'Math.round would give a different answer than the problem asks for.', 'Integer division in JavaScript.'),
      N(22, 'Looks at the last segment found so far.', 'This unit may simply continue it.', 'result[result.length - 1] is undefined when the list is empty.', 'result.at(-1) is the same in newer JavaScript.', 'Peeking at the end of a list being built.'),
      N(23, 'Checks whether the last segment touches x and has the same average.', 'The fewest segments means joining neighbours with equal averages; a gap or a new average starts a new one.', 'last[1] === x means no gap; last[2] === avg means the same value.', 'Merging only on equal average, without the touch test, would bridge empty street.', 'Merging runs of equal values while scanning.'),
      N(24, 'Stretches the last segment to cover unit x.', 'The unit has the same average and touches it, so it belongs to the same segment.', 'The segment\'s right end moves to x + 1.', 'Pushing a new segment and merging later would need a second pass.', 'Extending the current run.'),
      N(26, 'Starts a new segment for unit x.', 'The average changed, or there was empty street just before x.', 'Pushes the triple [x, x + 1, avg].', 'Nothing simpler records a new run.', 'Opening a new run in a run-length encoding.'),
      N(29, 'Returns the segments, left to right.', 'Every unit of street between lo and hi has been described.', 'result is already sorted by left end, because the scan went left to right.', 'Returning one average per unit would not be the fewest segments.', 'The end of a full scan.'),
    ],
    complexity: { time: 'O(L · n)', space: 'O(1)', reason: 'L is the street length hi - lo, and each unit checks all n buildings; besides the answer only counters are stored. With positions up to 10^8, L is far too big.' },
  },
  optimal: {
    name: 'Difference maps, then sweep the sorted change points',
    idea: 'The buildings standing over the street only change where one starts or ends. Record +height and +1 at each start and -height and -1 at each end in two maps, sort the change points, and sweep them with a running sum and count. Between two neighbouring points the average is fixed, so each gap is one candidate segment, merged with the previous one when they touch and match.',
    watch: ['start', 'end', 'height', 'heightAt', 'countAt', 'points', 'i', 'sum', 'count', 'avg', 'last', 'result'],
    listing: `function solve({ buildings }) {
  const heightAt = new Map();
  const countAt = new Map();
  for (const [start, end, height] of buildings) {
    heightAt.set(start, (heightAt.get(start) ?? 0) + height);
    heightAt.set(end, (heightAt.get(end) ?? 0) - height);
    countAt.set(start, (countAt.get(start) ?? 0) + 1);
    countAt.set(end, (countAt.get(end) ?? 0) - 1);
  }
  const points = [...heightAt.keys()].sort((x, y) => x - y);
  const result = [];
  let sum = 0;
  let count = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    sum += heightAt.get(points[i]);
    count += countAt.get(points[i]);
    if (count === 0) {
      continue;
    }
    const avg = Math.floor(sum / count);
    const last = result[result.length - 1];
    if (last !== undefined && last[1] === points[i] && last[2] === avg) {
      last[1] = points[i + 1];
    } else {
      result.push([points[i], points[i + 1], avg]);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Creates the height difference map: position → change in total height.', 'The total height over the street only changes where a building starts or ends.', 'A Map keyed by position; values are net height changes.', 'An array indexed by position would need 10^8 cells in the original, so a map is the only option.', 'Difference arrays over huge or sparse coordinates.'),
      N(3, 'Creates the count difference map: position → change in building count.', 'The average needs how many buildings stand there, not only their total height.', 'A second Map with the same keys as the first.', 'One map holding [height, count] pairs works too but is harder to read.', 'Tracking two running quantities with a sweep.'),
      N(4, 'Visits each building, unpacking start, end and height.', 'Each building adds exactly two change points.', 'Array destructuring names the three numbers of each triple.', 'Building separate start and end event lists and sorting them also works.', 'Turning intervals into events.'),
      N(5, 'Adds the building\'s height at its start.', 'From start onwards this building is part of the total height.', 'get with ?? 0 reads a missing key as 0, then set writes the new net change.', 'Several buildings starting at one spot share one key, which is why a sum is stored.', 'Recording an interval start in a difference map.'),
      N(6, 'Takes the building\'s height away at its end.', 'The building does not cover its end position, so it leaves the total right there.', 'Same read-modify-write as the line above, with -height.', 'Putting the change at end + 1 would be right for inclusive ends, which these are not.', 'Closing a half-open interval in a difference map.'),
      N(7, 'Adds one building at its start.', 'From start onwards one more building stands over the street.', 'The same read-modify-write, in the count map, with +1.', 'Counting buildings by scanning the list at each point would be the slow method.', 'Recording an interval start in a difference map.'),
      N(8, 'Removes one building at its end.', 'From end onwards this building no longer counts.', 'The same read-modify-write, in the count map, with -1.', 'Nothing simpler keeps the count in step with the heights.', 'Closing a half-open interval in a difference map.'),
      N(10, 'Sorts the change points from left to right.', 'The running sums only mean something when the changes are applied in street order.', 'Spread the keys into an array, then sort numerically with x - y.', 'An ordered map (TreeMap) keeps keys sorted; JavaScript has none built in.', 'Sweeping events in coordinate order.'),
      N(11, 'Creates the empty list of segments.', 'Segments are added left to right as the sweep finds them.', 'An array of [left, right, average] triples.', 'Building all gaps first and merging afterwards takes a second pass.', 'Building an answer list during a sweep.'),
      N(12, 'Starts the running total height at 0.', 'Left of every building the street is empty.', 'After applying a point, sum is the total height until the next point.', 'Recomputing it at each point from the building list is the brute force.', 'The running sum of a sweep line.'),
      N(13, 'Starts the running building count at 0.', 'Left of every building nothing stands.', 'After applying a point, count is the number of buildings until the next point.', 'Recounting at each point would bring back the slow method.', 'The running count of a sweep line.'),
      N(14, 'Visits each change point that has a next one, i.', 'The stretch [points[i], points[i + 1]) has a fixed set of buildings over it.', 'i stops one before the end, because the last point only closes a stretch.', 'Visiting the last point too would need a check for a missing right end.', 'Walking consecutive pairs of sorted points.'),
      N(15, 'Applies this point\'s height change.', 'After it, sum is the total height over the stretch that starts here.', 'Adds the stored net change, which may be positive, negative or 0.', 'Separate start and end events would need a rule for ties; a net change avoids that.', 'Updating a sweep line\'s running total.'),
      N(16, 'Applies this point\'s count change.', 'After it, count is how many buildings stand over the stretch that starts here.', 'Adds the stored net change from the count map.', 'Nothing simpler keeps the count in step with the sum.', 'Updating a sweep line\'s running count.'),
      N(17, 'Checks whether no building stands over this stretch.', 'Empty street is left out of the answer.', 'count is 0 exactly between buildings.', 'Testing sum === 0 also works, because heights are at least 1.', 'Skipping gaps between ranges.'),
      N(18, 'Skips this empty stretch.', 'No segment describes empty street.', 'continue jumps to the next change point.', 'Wrapping the rest of the loop body in an if does the same.', 'Leaving a loop pass early.'),
      N(20, 'Works out the rounded-down average height over this stretch.', 'The segment value is the whole-number part of the mean.', 'Math.floor(sum / count); all numbers are positive, so floor equals plain integer division.', 'Math.round would give a different answer than the problem asks for.', 'Integer division in JavaScript.'),
      N(21, 'Looks at the last segment found so far.', 'This stretch may simply continue it.', 'result[result.length - 1] is undefined when the list is empty.', 'result.at(-1) is the same in newer JavaScript.', 'Peeking at the end of a list being built.'),
      N(22, 'Checks whether the last segment touches this stretch and has the same average.', 'The fewest segments means joining neighbours with equal averages; a gap or a new average starts a new one.', 'last[1] === points[i] means no gap; last[2] === avg means the same value.', 'Merging only on equal average, without the touch test, would bridge empty street.', 'Merging runs of equal values while sweeping.'),
      N(23, 'Stretches the last segment to the next change point.', 'This stretch has the same average and touches it, so it belongs to the same segment.', 'The segment\'s right end moves to points[i + 1].', 'Pushing a new segment and merging later would need a second pass.', 'Extending the current run.'),
      N(25, 'Starts a new segment for this stretch.', 'The average changed, or there was empty street just before it.', 'Pushes [points[i], points[i + 1], avg].', 'Nothing simpler records a new run.', 'Opening a new run in a run-length encoding.'),
      N(28, 'Returns the segments, left to right.', 'Every stretch between change points has been described or skipped.', 'result is already sorted by left end, because the sweep went left to right.', 'Returning one segment per stretch without merging would not be the fewest.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of n buildings adds two entries to each map in O(1); sorting at most 2n change points costs O(n log n); the sweep is O(n). The maps hold O(n) points.' },
  },
  teaching: {
    statement: 'A street is a number line. Each building is given as [start, end, height] and stands over the half-open stretch from start up to, but not including, end. Describe the street with as few segments [left, right, average] as possible: on each segment the same buildings matter, and average is the sum of their heights divided by how many there are, rounded down. Parts of the street with no building are left out, and two touching segments with the same average must be one segment. Return the segments from left to right.',
    inputFormat: 'buildings: a non-empty list of [start, end, height] with start < end and height ≥ 1.',
    outputFormat: 'A list of [left, right, average] triples, sorted by left.',
    intuition: 'The set of buildings over the street only changes at a start or an end. Between two such points the average is fixed. So record the changes at those points, sort them, and sweep with a running height sum and count; then join touching stretches whose averages match.',
    bruteForce: 'Visit every unit of street, add up the heights of the buildings over it and merge equal neighbours: O(L · n) time, where L is the street length.',
    optimal: 'Two difference maps (height and count), sort the change points, sweep with running sums and merge touching equal averages: O(n log n) time, O(n) memory.',
    edgeCases: ['A single building: one segment, its own start, end and height.', 'A gap between buildings: the empty part is left out and the segments on either side are not joined, even with the same average.', 'Different building sets can round to the same average; touching ones must be merged.', 'With positions up to 10^8 the street cannot be walked unit by unit.'],
    mistakes: ['Counting a building over its end position: the stretch is half-open.', 'Merging two segments with equal averages across a gap.', 'Rounding the average to the nearest whole number instead of down.'],
    hints: ['Where along the street can the set of buildings standing there change?', 'Between two neighbouring change points, does the average change?', 'When should a new stretch extend the previous segment instead of starting a new one?'],
    interview: 'Ask whether ends are included and how the average rounds. Explain the sweep line with net changes at shared points, then the merge rule (touching and equal). A heap of active buildings also works but is not needed, because only sums and counts matter.',
  },
  examples: [
    { name: 'Different sets, same average', raw: { buildings: '0 4 6\n2 7 4\n2 5 8' }, why: '[0, 2) averages 6, [2, 4) averages (6 + 4 + 8) / 3 = 6 and [4, 5) averages 12 / 2 = 6, so all three join into [0, 5, 6]; then [5, 7, 4].' },
    { name: 'A gap splits the street', raw: { buildings: '0 2 4\n4 5 4' }, why: 'Both buildings average 4, but the empty stretch [2, 4) between them keeps them apart.' },
    { name: 'Single building', raw: { buildings: '3 8 5' }, why: 'The smallest input: one segment equal to the building.' },
    { name: 'Rounding down', raw: { buildings: '1 4 3\n2 6 4' }, why: '[2, 4) averages 7 / 2 = 3.5, rounded down to 3, so it joins [1, 2) into [1, 4, 3]; then [4, 6, 4].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_BUILDINGS);
    const span = rand() < 0.5 ? 10 : MAX_POS;
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      const start = randInt(rand, 0, span - 1);
      const end = randInt(rand, start + 1, span);
      lines.push(`${S(start)} ${S(end)} ${S(randInt(rand, 1, rand() < 0.5 ? 6 : MAX_HEIGHT))}`);
    }
    return { buildings: lines.join('\n') };
  },
});
