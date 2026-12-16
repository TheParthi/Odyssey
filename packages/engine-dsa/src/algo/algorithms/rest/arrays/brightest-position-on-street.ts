import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly lights: Array<[number, number]>;
}

const MAX_LAMPS = 8;
const INT = /^-?\d+$/;

const header = solveNote(
  'returns the smallest street position lit by the largest number of lamps',
  'lights, a list of [position, range] pairs',
  'A plain function fits: the street is read once and one position comes back.',
  'Finding the busiest moment or place when many ranges overlap: peak load, most booked hour, best-covered spot.',
);

function parseLights(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('lights', 'Enter at least one lamp as "position range", one lamp per line.');
  if (parts.length > MAX_LAMPS) return err('lights', `${String(parts.length)} lamps is over the limit of ${String(MAX_LAMPS)}.`);
  const lights: Array<[number, number]> = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('lights', `"${part}" should be two whole numbers: position and range.`);
    const [ps, rs] = t as [string, string];
    if (!INT.test(ps) || !INT.test(rs)) return err('lights', `"${part}" should be two whole numbers: position and range.`);
    const pos = Number(ps);
    const range = Number(rs);
    if (pos < -20 || pos > 20) return err('lights', `Position ${ps} is outside -20 to 20.`);
    if (range < 0 || range > 10) return err('lights', `Range ${rs} is outside 0 to 10.`);
    lights.push([pos, range]);
  }
  return { ok: true, input: { lights } };
}

/** The lamps as lit stretches of street, with the position being looked at as the boundary line. */
function street(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const at = typeof v['x'] === 'number' ? v['x'] : typeof v['p'] === 'number' ? v['p'] : null;
  const items = input.lights.map(([p, r], id) => ({ id, start: p - r, end: p + r }));
  const lit = at === null ? [] : items.filter((it) => it.start <= at && at <= it.end).map((it) => it.id);
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: lit, rejected: [], current: null, boundary: at };
}

export const brightestPositionOnStreet = problem<In, number>({
  id: 'brightest-position-on-street',
  title: 'Brightest Position on Street',
  source: restCredit(368, 'Brightest Position on Street', [
    tufPage('brightest-position-on-street', 'Brightest Position on Street'),
    doocs(2021, 'Brightest Position on Street'),
    leetcode('brightest-position-on-street', 2021, 'Brightest Position on Street'),
  ]),
  family: 'array',
  catalogueIds: ['t0368'],
  fields: [
    {
      name: 'lights',
      label: 'Lamps',
      hint: 'One lamp per line (or separated by ;) as "position range", e.g. "3 2". Positions -20 to 20, ranges 0 to 10, 1 to 8 lamps.',
      multiline: true,
    },
  ],
  limits: '1–8 lamps; positions -20 to 20; ranges 0 to 10. (The original allows 100,000 lamps with positions and ranges up to 10^8; small numbers keep every position of the street drawable.)',
  parse: (raw) => parseLights(raw['lights']),
  oracle({ lights }) {
    let bestPos = 0;
    let bestCount = -1;
    for (const [p, r] of lights) {
      const start = p - r;
      const count = lights.filter(([q, s]) => q - s <= start && start <= q + s).length;
      if (count > bestCount || (count === bestCount && start < bestPos)) {
        bestCount = count;
        bestPos = start;
      }
    }
    return bestPos;
  },
  format: (o) => S(o),
  pic: street,
  brute: {
    name: 'Check every position on the street',
    idea: 'Find the leftmost and rightmost lit positions, then walk every whole position between them and count the lamps that reach it. Keep the first position with the highest count. Fine for a short street, hopeless when ranges reach 10^8.',
    watch: ['pos', 'range', 'lo', 'hi', 'x', 'bright', 'best', 'answer'],
    listing: `function solve({ lights }) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [pos, range] of lights) {
    lo = Math.min(lo, pos - range);
    hi = Math.max(hi, pos + range);
  }
  let best = -1;
  let answer = lo;
  for (let x = lo; x <= hi; x++) {
    let bright = 0;
    for (const [pos, range] of lights) {
      if (Math.abs(x - pos) <= range) bright++;
    }
    if (bright > best) {
      best = bright;
      answer = x;
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the leftmost lit position at Infinity.', 'Any real lamp edge is smaller, so the first lamp replaces it.', 'Infinity is larger than every number, which makes Math.min work from the first lamp.', 'Starting at the first lamp\'s edge also works but needs a special case for it.', 'Finding a minimum over values not yet seen.'),
      N(3, 'Starts the rightmost lit position at -Infinity.', 'Any real lamp edge is larger, so the first lamp replaces it.', '-Infinity is smaller than every number.', 'A fixed guess such as -100 would break if the limits changed.', 'Finding a maximum over values not yet seen.'),
      N(4, 'Visits each lamp, unpacking its position and range.', 'Every lamp may stretch the lit part of the street.', 'Array destructuring names the two numbers of each pair.', 'Indexing light[0] and light[1] works but reads worse.', 'Reading a list of pairs one pair at a time.'),
      N(5, 'Moves lo left if this lamp reaches further left.', 'Nothing left of every lamp\'s left edge is lit, so the search can start at lo.', 'A lamp lights pos - range up to pos + range; Math.min keeps the smaller edge.', 'Starting the search at -20 - 10 always would test dark positions for nothing.', 'Shrinking a search to the part that can matter.'),
      N(6, 'Moves hi right if this lamp reaches further right.', 'Nothing right of every right edge is lit.', 'Math.max keeps the larger of hi and pos + range.', 'Ending the search at a fixed 30 would also be correct but slower.', 'Bounding a scan by the data, not by the limits.'),
      N(8, 'Starts the best brightness below any real count.', 'The first position checked must become the answer, even if its count is 0.', '-1 is smaller than every count.', 'Starting at 0 also works here because lo is always lit, but -1 says "nothing yet" plainly.', 'A running maximum with a sentinel.'),
      N(9, 'Starts the answer at the leftmost lit position.', 'It is a safe placeholder: the first pass replaces it anyway.', 'lo is a real position on the street.', 'Leaving it undefined would be fine too, but a number keeps the type steady.', 'Giving a result variable a valid starting value.'),
      N(10, 'Walks every whole position from lo to hi, left to right.', 'Going left to right means the first position to reach a brightness is also the smallest such position.', 'x goes up by one each pass, ends included.', 'Walking right to left would need >= to keep the smallest position.', 'A scan in the order that resolves ties for you.'),
      N(11, 'Starts this position\'s lamp count at zero.', 'Each position is counted on its own.', 'A fresh counter for every x.', 'Reusing one counter without resetting would mix positions.', 'Resetting a per-candidate tally.'),
      N(12, 'Looks at every lamp for this position.', 'Any lamp might reach x.', 'Destructures position and range of each lamp again.', 'This inner loop over all lamps is what makes the brute force slow.', 'Testing one candidate against every item.'),
      N(13, 'Counts the lamp if x is within its range.', 'A lamp lights every position at distance range or less, both ends included.', 'Math.abs(x - pos) <= range is the inclusive test.', 'Using < would leave the end positions dark.', 'Checking whether a point lies in a closed interval.'),
      N(15, 'Checks whether x is brighter than the best so far.', 'Only a strictly brighter position should replace the answer; a tie keeps the smaller position.', 'A strict > comparison.', 'Using >= would let a later, larger position win a tie.', 'Keeping the first of several equal maxima.'),
      N(16, 'Records the new best brightness.', 'Later positions must beat this count to take over.', 'best becomes bright.', 'Keeping a list of all positions would also answer "how many are brightest".', 'Updating a running maximum.'),
      N(17, 'Records x as the brightest position so far.', 'It is the smallest position with this brightness, because the scan goes left to right.', 'answer becomes x.', 'Storing it with best in one object would work equally well.', 'Remembering where a running maximum happened.'),
      N(20, 'Returns the smallest brightest position.', 'Every lit position has been counted.', 'answer holds the first x that reached the best count.', 'Returning best would answer "how bright", a different question.', 'The end of a full scan.'),
    ],
    complexity: { time: 'O(L · n)', space: 'O(1)', reason: 'L is the length of the lit street (hi - lo + 1); each of those positions checks all n lamps. With ranges up to 10^8, L is far too big.' },
  },
  optimal: {
    name: 'Difference map, then sweep the sorted change points',
    idea: 'Brightness only changes where a lamp starts (+1) or just after it ends (-1). Store those changes in a map, sort the change points, and add them up from left to right; the first point where the running total is highest is the answer.',
    watch: ['pos', 'range', 'left', 'right', 'diff', 'points', 'p', 'bright', 'best', 'answer'],
    listing: `function solve({ lights }) {
  const diff = new Map();
  for (const [pos, range] of lights) {
    const left = pos - range;
    const right = pos + range + 1;
    diff.set(left, (diff.get(left) ?? 0) + 1);
    diff.set(right, (diff.get(right) ?? 0) - 1);
  }
  const points = [...diff.keys()].sort((x, y) => x - y);
  let bright = 0;
  let best = -1;
  let answer = 0;
  for (const p of points) {
    bright += diff.get(p);
    if (bright > best) {
      best = bright;
      answer = p;
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates the difference map: position → change in brightness.', 'Only positions where the count changes need storing, not the whole street.', 'A Map keyed by position; values are net +1/-1 changes.', 'An array would need an index for every position up to 10^8, so a map is the only option.', 'Difference arrays over huge or sparse coordinates.'),
      N(3, 'Visits each lamp, unpacking its position and range.', 'Each lamp adds exactly two change points.', 'Array destructuring of the [position, range] pair.', 'Building two separate start and end lists and sorting both also works.', 'Turning intervals into events.'),
      N(4, 'Works out where this lamp\'s light starts.', 'From this position on, one more lamp is shining.', 'pos - range, the left end, included.', 'Nothing simpler names the start.', 'Converting a centre and radius into an interval.'),
      N(5, 'Works out the first position past this lamp\'s light.', 'The lamp still lights pos + range, so the count drops one step later.', 'pos + range + 1 for an inclusive right end.', 'Putting the -1 at pos + range would darken the last lit position too early.', 'Closing an inclusive interval in a difference array.'),
      N(6, 'Adds +1 at the start position.', 'The running total must rise by one here.', 'get with ?? 0 reads a missing key as 0, then set writes the new net change.', 'Two lamps starting at the same spot share one key, which is why a sum is stored, not a flag.', 'Recording an interval start in a difference map.'),
      N(7, 'Adds -1 just after the end.', 'The running total must fall by one here.', 'Same read-modify-write as the line above, with -1.', 'Storing ends in a second map would need a merge later.', 'Recording an interval end in a difference map.'),
      N(9, 'Sorts the change points from left to right.', 'The running total only makes sense when the changes are applied in street order.', 'Spread the keys into an array, then sort numerically with x - y.', 'An ordered map (TreeMap) keeps keys sorted; JavaScript has none built in.', 'Sweeping events in coordinate order.'),
      N(10, 'Starts the running brightness at zero.', 'Left of every lamp the street is dark.', 'This total becomes the brightness at each point as the changes are added.', 'Recounting the lamps at each point would bring back the slow method.', 'The running sum of a sweep line.'),
      N(11, 'Starts the best brightness below any real value.', 'The first point must be recorded.', '-1 is smaller than any brightness.', 'Starting at 0 would also work, since the first point always has brightness 1 or more.', 'A running maximum with a sentinel.'),
      N(12, 'Starts the answer at 0 as a placeholder.', 'It is always replaced at the first change point.', 'Any number would do; the first point beats best = -1.', 'Starting it at points[0] says the same thing in a longer way.', 'Giving a result a starting value.'),
      N(13, 'Visits the change points from left to right.', 'Between two change points the brightness is constant, so only these points can start a brightest stretch.', 'for…of over the sorted array.', 'Visiting every position in between would be the brute force again.', 'The main loop of a sweep line.'),
      N(14, 'Applies this point\'s change to the running brightness.', 'After it, bright is the brightness at p and up to the next point.', 'Adds the stored net change, which may be +2, -1, 0 and so on.', 'Applying starts and ends as separate events needs a rule for ties; a net change avoids that.', 'Updating a sweep line\'s running total.'),
      N(15, 'Checks whether the brightness here beats the best so far.', 'Only a strictly higher count replaces the answer, so the smallest position wins ties.', 'A strict > comparison.', 'Using >= would move the answer to a later, larger position on a tie.', 'Keeping the leftmost maximum of a running sum.'),
      N(16, 'Records the new best brightness.', 'Later points must beat this count.', 'best becomes bright.', 'Tracking the whole brightness profile would answer more questions at more cost.', 'Updating a running maximum.'),
      N(17, 'Records p as the brightest position so far.', 'The brightest stretch starts exactly at this change point.', 'answer becomes p.', 'Recording the end of the stretch too would give the whole brightest segment.', 'Remembering where a maximum begins.'),
      N(20, 'Returns the smallest brightest position.', 'All change points have been swept.', 'answer is the first point where the running total reached its maximum.', 'Returning best would give the brightness, not the position.', 'The end of a sweep.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of n lamps adds two map entries in O(1); sorting at most 2n change points costs O(n log n); the sweep is O(n).' },
  },
  teaching: {
    statement: 'A street is a number line. Each lamp stands at a whole-number position and has a range: it lights every position from position - range to position + range, both ends included. The brightness of a position is how many lamps light it. Return the brightest position; if several are equally bright, return the smallest of them.',
    inputFormat: 'lights: a list of lamps, each a pair "position range". Positions may be negative; ranges are 0 or more.',
    outputFormat: 'One whole number: the smallest position with the highest brightness.',
    intuition: 'Walking along the street, the brightness only changes at a lamp\'s left edge (one more lamp) or just past its right edge (one fewer). Record those changes, sort them, and add them up as you walk: you get the brightness everywhere without visiting every position.',
    bruteForce: 'Check every position between the leftmost and rightmost lit points, counting the lamps that reach each one: O(L · n), where L can be 2 · 10^8.',
    optimal: 'Put +1 at each lamp\'s start and -1 just past its end in a map, sort the keys, and sweep a running sum, keeping the first point with the largest total: O(n log n).',
    edgeCases: ['One lamp → its left edge, position - range.', 'Range 0 lights only the lamp\'s own position.', 'Negative positions work the same way: sort numerically.', 'Two lamps that only touch at one position make that single position the brightest.', 'Ties: several equally bright stretches → return the leftmost.'],
    mistakes: ['Placing the -1 at position + range instead of position + range + 1, which darkens the last lit position.', 'Using >= when updating the best, which returns the rightmost tie.', 'Sorting the change points as text, which puts -10 after -2.'],
    hints: ['Between two consecutive lamp edges, can the brightness change?', 'If you knew how much the brightness changes at each edge, how would you get the brightness at every edge in one pass?'],
    interview: 'Clarify that both ends are lit and how ties are broken. Explain why an array of the whole street is impossible at 10^8, then present the sparse difference map plus sort as a sweep line. An ordered map (TreeMap in Java) removes the separate sort.',
  },
  examples: [
    { name: 'Overlaps with a tie', raw: { lights: '-3 2\n1 2\n3 3' }, why: 'Positions -1 to 3 are all lit by two lamps; the smallest of them, -1, is the answer.' },
    { name: 'One lamp', raw: { lights: '4 0' }, why: 'The smallest input: a range-0 lamp lights only its own position.' },
    { name: 'Lamps only touching', raw: { lights: '2 2\n6 2' }, why: 'The lamps share only position 4, so the +1 and -1 must be placed exactly right to find it.' },
    { name: 'Apart, so the first wins', raw: { lights: '10 1\n0 1' }, why: 'The lamps never overlap; every lit position has brightness 1, so the leftmost lit one, -1, wins.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LAMPS);
    const spread = rand() < 0.5 ? 6 : 20;
    const rows = Array.from({ length: n }, () => `${S(randInt(rand, -spread, spread))} ${S(randInt(rand, 0, rand() < 0.3 ? 2 : 10))}`);
    return { lights: rows.join('\n') };
  },
});
