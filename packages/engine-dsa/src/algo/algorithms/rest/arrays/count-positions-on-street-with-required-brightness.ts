import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Light = [number, number];

interface In {
  readonly n: number;
  readonly lights: Light[];
  readonly requirement: number[];
}

const MAX_N = 10;
const MAX_LAMPS = 6;
const INT = /^\d+$/;

const header = solveNote(
  'returns how many street positions are lit by at least as many lamps as they require',
  'n, lights (a list of [position, range] pairs) and requirement',
  'A plain function fits: the street is read once and one count comes back.',
  'Coverage checks: which spots get enough signal, staff or light when many ranges overlap.',
);

function parseLights(raw: string | undefined, n: number): Parsed<Light[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('lights', 'Enter at least one lamp as "position range", one lamp per line.');
  if (parts.length > MAX_LAMPS) return err('lights', `${String(parts.length)} lamps is over the limit of ${String(MAX_LAMPS)}.`);
  const lights: Light[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err('lights', `"${part}" should be two whole numbers: position and range.`);
    const [ps, rs] = t as [string, string];
    if (!INT.test(ps) || !INT.test(rs)) return err('lights', `"${part}" should be two whole numbers: position and range.`);
    const pos = Number(ps);
    const range = Number(rs);
    if (pos > n - 1) return err('lights', `Position ${ps} is outside the street, 0 to ${String(n - 1)}.`);
    if (range > 10) return err('lights', `Range ${rs} is outside 0 to 10.`);
    lights.push([pos, range]);
  }
  return { ok: true, input: lights };
}

/** The lamps' lit stretches, clipped to the street, with the position being checked as the boundary. */
function street(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const at = typeof v['pos'] === 'number' && v['pos'] < input.n ? v['pos'] : null;
  const items = input.lights.map(([p, r], id) => ({ id, start: Math.max(0, p - r), end: Math.min(input.n - 1, p + r) }));
  const lit = at === null ? [] : items.filter((it) => it.start <= at && at <= it.end).map((it) => it.id);
  return { kind: 'intervals', items, order: items.map((it) => it.id), chosen: lit, rejected: [], current: null, boundary: at };
}

export const countPositionsOnStreetWithRequiredBrightness = problem<In, number>({
  id: 'count-positions-on-street-with-required-brightness',
  title: 'Count Positions on Street With Required Brightness',
  source: restCredit(521, 'Count Positions on Street With Required Brightness', [
    tufPage('count-positions-on-street-with-required-brightness', 'Count Positions on Street With Required Brightness'),
    doocs(2237, 'Count Positions on Street With Required Brightness'),
    leetcode('count-positions-on-street-with-required-brightness', 2237, 'Count Positions on Street With Required Brightness'),
  ]),
  family: 'array',
  catalogueIds: ['t0521'],
  fields: [
    { name: 'n', label: 'Street length n', hint: 'A whole number from 1 to 10: positions 0 to n - 1.' },
    { name: 'lights', label: 'Lamps', hint: 'One lamp per line (or separated by ;) as "position range", e.g. "2 1" lights 1 to 3. Positions 0 to n - 1, ranges 0 to 10, 1 to 6 lamps.', multiline: true },
    { name: 'requirement', label: 'Required brightness', hint: 'Exactly n whole numbers from 0 to 6, separated by commas: the lamps each position needs.' },
  ],
  limits: 'n from 1 to 10; 1–6 lamps, positions 0 to n - 1, ranges 0–10; n requirements, each 0–6. (The original allows n and the number of lamps up to 100,000; ten positions keep the whole street drawable.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const lights = parseLights(raw['lights'], n.input);
    if (!lights.ok) return lights;
    const req = intList(raw['requirement'], 'requirement', { min: n.input, max: n.input, lo: 0, hi: 6 });
    if (!req.ok) return req;
    return { ok: true, input: { n: n.input, lights: lights.input, requirement: req.input } };
  },
  oracle({ n, lights, requirement }) {
    const lit = Array.from({ length: n }, (_, x) => lights.filter(([p, r]) => Math.abs(p - x) <= r).length);
    return lit.filter((b, x) => b >= (requirement[x] ?? 0)).length;
  },
  format: (o) => S(o),
  pic: street,
  brute: {
    name: 'Count the lamps at every position',
    idea: 'For each position on the street, go through every lamp and count the ones whose lit stretch covers it; compare that brightness with the position\'s requirement. Simple, but n positions × m lamps can be 10^10 checks.',
    watch: ['pos', 'p', 'r', 'bright', 'count'],
    listing: `function solve({ n, lights, requirement }) {
  let count = 0;
  for (let pos = 0; pos < n; pos++) {
    let bright = 0;
    for (const [p, r] of lights) {
      if (p - r <= pos && pos <= p + r) {
        bright++;
      }
    }
    if (bright >= requirement[pos]) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of bright-enough positions at 0.', 'No position has been checked yet.', 'It grows by one for each position that meets its requirement.', 'Collecting the positions and taking the length works but stores more.', 'Counting items that pass a test.'),
      N(3, 'Visits every position on the street, pos.', 'Each position has its own requirement to check.', 'pos runs from 0 to n - 1.', 'Visiting only lamp positions would miss the spots between lamps.', 'A pass over every cell of a line.'),
      N(4, 'Starts this position\'s brightness at 0.', 'Brightness is the number of lamps covering this position, counted next.', 'A fresh counter per position.', 'One shared counter would carry over lamps from the last position.', 'Per-item state in a nested loop.'),
      N(5, 'Visits every lamp, naming its position p and range r.', 'Any lamp might reach this position.', 'Array destructuring splits each [position, range] pair.', 'Indexing light[0] and light[1] works but reads worse.', 'Reading a list of pairs one pair at a time.'),
      N(6, 'Checks whether this lamp lights the position.', 'A lamp lights everything from p - r to p + r, both ends included.', 'Two comparisons joined with &&.', 'Math.abs(p - pos) <= r is an equal test in one comparison.', 'Testing whether a point lies in a closed interval.'),
      N(7, 'Counts one more lamp on this position.', 'The lamp adds one unit of brightness.', 'bright grows by one.', 'Summing booleans with reduce does the same less plainly.', 'Counting the ranges that cover a point.'),
      N(10, 'Checks whether the position is bright enough.', 'The position counts when its brightness reaches its requirement.', 'At least, so >= rather than >.', 'Using > would wrongly reject positions that exactly meet the requirement.', 'Comparing a measured value with a threshold.'),
      N(11, 'Counts this position as bright enough.', 'It meets its requirement.', 'count grows by one.', 'Nothing simpler keeps a running total.', 'Counting items that pass a test.'),
      N(14, 'Returns how many positions are bright enough.', 'Every position has been checked against every lamp.', 'count holds the total.', 'Returning the positions themselves would answer "which" instead of "how many".', 'The end of an exhaustive check.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'Each of the n positions checks all m lamps; only two counters are kept.' },
  },
  optimal: {
    name: 'Difference array and a running sum',
    idea: 'A lamp adds 1 to a whole stretch of positions. Record only where each stretch starts (+1) and where it stops (-1 just after its end), clipped to the street. A running sum over those marks then gives every position\'s brightness in one left-to-right pass.',
    watch: ['p', 'r', 'diff', 'pos', 'bright', 'count'],
    pic(v, input) {
      const diff = Array.isArray(v['diff']) ? (v['diff'] as number[]) : [];
      if (typeof v['pos'] === 'number' || diff.length === 0) return street(v, input);
      const marks: Record<string, number> = {};
      if (typeof v['p'] === 'number' && typeof v['r'] === 'number') {
        marks['start'] = Math.max(0, v['p'] - v['r']);
        marks['stop'] = Math.min(input.n - 1, v['p'] + v['r']) + 1;
      }
      return arrayViz(diff, { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ n, lights, requirement }) {
  const diff = new Array(n + 1).fill(0);
  for (const [p, r] of lights) {
    diff[Math.max(0, p - r)]++;
    diff[Math.min(n - 1, p + r) + 1]--;
  }
  let bright = 0;
  let count = 0;
  for (let pos = 0; pos < n; pos++) {
    bright += diff[pos];
    if (bright >= requirement[pos]) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes a difference array of n + 1 zeros.', 'It records where brightness goes up and down, not the brightness itself.', 'One extra slot at the end takes the -1 of stretches that reach the last position.', 'A Map of change points works when positions are huge and sparse.', 'Adding a value to many ranges at once.'),
      N(3, 'Visits every lamp, naming its position p and range r.', 'Each lamp changes brightness over one stretch.', 'Array destructuring splits each [position, range] pair.', 'Indexing light[0] and light[1] is an equal choice.', 'Reading a list of pairs one pair at a time.'),
      N(4, 'Marks +1 where the lamp\'s light starts.', 'From here on, positions get one more lamp.', 'The start p - r is clipped to 0 because the street starts there.', 'Without clipping, a negative index would be silently ignored as a property.', 'The opening mark of a difference-array update.'),
      N(5, 'Marks -1 just after the lamp\'s light ends.', 'From that point on, positions no longer get this lamp.', 'The end p + r is clipped to n - 1, so the mark lands at most at index n.', 'Leaving out the clip would write past the array for long ranges.', 'The closing mark of a difference-array update.'),
      N(7, 'Starts the running brightness at 0.', 'Before position 0 no lamp has started.', 'Adding diff[pos] to it gives the brightness at pos.', 'Building a full prefix-sum array first costs another O(n) of memory.', 'A running prefix sum.'),
      N(8, 'Starts the count of bright-enough positions at 0.', 'No position has been checked yet.', 'It grows by one for each position that passes.', 'A filter over a brightness array works too.', 'Counting items that pass a test.'),
      N(9, 'Visits every position on the street, pos.', 'Each position is checked once, left to right.', 'pos runs from 0 to n - 1; diff[n] is never read.', 'Reading diff[n] would add nothing, since no position lies there.', 'A pass over every cell of a line.'),
      N(10, 'Updates the brightness for this position.', 'Lamps starting here add, lamps that ended just before take away.', 'bright += diff[pos] turns the marks into the real count.', 'Recounting lamps per position is the brute force.', 'Turning a difference array into values.'),
      N(11, 'Checks whether the position is bright enough.', 'It counts when its brightness reaches its requirement.', 'At least, so >= rather than >.', 'Using > would reject exact matches.', 'Comparing a measured value with a threshold.'),
      N(12, 'Counts this position as bright enough.', 'It meets its requirement.', 'count grows by one.', 'Nothing simpler keeps a running total.', 'Counting items that pass a test.'),
      N(15, 'Returns how many positions are bright enough.', 'Every position has its brightness and has been checked.', 'count holds the total.', 'Returning the brightness array would answer a different question.', 'The end of a prefix-sum pass.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'Each of the m lamps makes two marks, then one pass over n positions sums them; the difference array has n + 1 slots.' },
  },
  teaching: {
    statement: 'A street has positions 0 to n - 1. Each lamp is given as [position, range] and lights every position from position - range to position + range (only the part on the street matters). A position\'s brightness is how many lamps light it. Each position also has a required brightness. Return how many positions are at least as bright as they require.',
    inputFormat: 'n: the street length. lights: a list of [position, range] pairs with positions on the street. requirement: n whole numbers, one per position.',
    outputFormat: 'One number: how many positions meet their requirement.',
    intuition: 'Each lamp adds 1 to a whole stretch of positions. Rather than adding 1 to every position of the stretch, note only where it begins and ends; a running total across the street then rebuilds every brightness at once.',
    bruteForce: 'For each position, count the lamps covering it: O(n·m) time, O(1) extra memory.',
    optimal: 'Difference array: +1 at each stretch start, -1 just after its end (both clipped), then a prefix sum: O(n + m) time, O(n) memory.',
    edgeCases: ['n = 1 → a single position; the answer is 0 or 1.', 'A lamp whose range runs off either end of the street must be clipped.', 'A requirement of 0 is always met, even with no lamp nearby.', 'With n and the number of lamps up to 100,000, the O(n·m) loop is too slow.'],
    mistakes: ['Putting the -1 at the end position instead of one after it, so the last lit position loses the lamp.', 'Not clipping the stretch to the street, writing outside the array.', 'Using > instead of >= when comparing with the requirement.'],
    hints: ['If you had to add 1 to every position of many stretches, could you record each stretch with just two numbers?', 'How do you rebuild every position\'s total from those start and stop marks?'],
    interview: 'Name the pattern: many range increments followed by point queries is a difference array. State the clipping and the "one after the end" detail, then the O(n + m) pass.',
  },
  examples: [
    { name: 'Overlapping lamps', raw: { n: '5', lights: '0 1; 2 1; 3 2', requirement: '0, 2, 1, 4, 1' }, why: 'Brightness is 1, 3, 2, 2, 1 (the last lamp is clipped at the end); position 3 needs 4 and fails, the other four pass.' },
    { name: 'Light runs off both ends', raw: { n: '4', lights: '1 5', requirement: '1, 1, 2, 1' }, why: 'One lamp covers the whole street after clipping; position 2 needs two lamps and fails: answer 3.' },
    { name: 'One position', raw: { n: '1', lights: '0 0', requirement: '2' }, why: 'The smallest street: one lamp, but the position needs two, so the answer is 0.' },
    { name: 'Dark gaps', raw: { n: '6', lights: '0 0; 5 0', requirement: '1, 0, 1, 0, 1, 1' }, why: 'Positions 2 and 4 get no light and need 1; zero requirements pass in the dark: answer 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const m = randInt(rand, 1, MAX_LAMPS);
    const lights = Array.from({ length: m }, () => `${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, rand() < 0.7 ? 3 : 10))}`);
    const requirement = Array.from({ length: n }, () => randInt(rand, 0, 3));
    return { n: S(n), lights: lights.join('; '), requirement: requirement.join(', ') };
  },
});
