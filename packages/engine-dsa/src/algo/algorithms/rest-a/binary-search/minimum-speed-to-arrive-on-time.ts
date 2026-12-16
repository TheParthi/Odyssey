import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly dist: number[];
  readonly hour: number;
}

const header = solveNote(
  'returns the smallest whole speed that finishes every ride within hour, or -1 if no speed can',
  'dist and hour',
  'A plain function is enough; the ride lengths and the time budget are the whole input.',
  'Finding the least capacity that still meets a deadline, such as the slowest download rate that finishes in time.',
);

/** Independent check: ride each leg hour by hour at every speed up to a safe cap, in tenths of an hour. */
function bySimulation(dist: ReadonlyArray<number>, hour: number): number {
  const tenths = Math.round(hour * 10);
  const n = dist.length;
  const last = dist[n - 1] ?? 0;
  for (let s = 1; s <= 1000; s++) {
    let used = 0;
    for (let k = 0; k < n - 1; k++) {
      let left = dist[k] ?? 0;
      while (left > 0) {
        left -= s;
        used += 10;
      }
    }
    if (used * s + last * 10 <= tenths * s) return s;
  }
  return -1;
}

function parseHour(raw: string | undefined): Parsed<number> {
  const s = (raw ?? '').trim();
  if (s === '') return err('hour', 'Enter the time budget in hours, such as 2.5.');
  if (!/^\d+(\.\d)?$/.test(s)) return err('hour', `"${s}" is not a number with at most one digit after the point (such as 3 or 2.5).`);
  const h = Number(s);
  if (h < 1 || h > 30) return err('hour', `${s} is outside 1 to 30 hours.`);
  return { ok: true, input: h };
}

export const minimumSpeedToArriveOnTime = problem<In, number>({
  id: 'minimum-speed-to-arrive-on-time',
  title: 'Minimum Speed to Arrive on Time',
  source: xCredit('x026', 'Minimum Speed to Arrive on Time', [
    page('TakeUForward article: "Minimum Speed to Arrive on Time"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/minimum-speed-to-arrive-on-time'),
    doocs(1870, 'Minimum Speed to Arrive on Time'),
    leetcode('minimum-speed-to-arrive-on-time', 1870, 'Minimum Speed to Arrive on Time'),
  ]),
  family: 'search-sort',
  catalogueIds: ['x026'],
  fields: [
    { name: 'dist', label: 'Ride lengths', hint: 'Whole numbers from 1 to 9, separated by commas. 1 to 6 of them, in riding order.' },
    { name: 'hour', label: 'Time budget (hours)', hint: 'A number from 1 to 30 with at most one digit after the point, such as 4 or 2.5.' },
  ],
  limits: '1–6 rides, each 1–9 long; hour from 1 to 30 with at most one digit after the point. (The original allows up to 100,000 rides, each up to 100,000 long, and hour up to 10^9 with up to two digits after the point; these limits keep the speed-by-speed scan under a hundred speeds.)',
  parse(raw): Parsed<In> {
    const d = intList(raw['dist'], 'dist', { min: 1, max: 6, lo: 1, hi: 9 });
    if (!d.ok) return d;
    const h = parseHour(raw['hour']);
    if (!h.ok) return h;
    return { ok: true, input: { dist: d.input, hour: h.input } };
  },
  oracle({ dist, hour }) {
    return bySimulation(dist, hour);
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = v['i'];
    const marks: Record<string, number> = {};
    if (typeof i === 'number' && i >= 0 && i < input.dist.length) marks['i'] = i;
    return arrayViz(input.dist, { marks, highlight: Object.values(marks), range: [0, Math.max(0, input.dist.length - 2)] });
  },
  brute: {
    name: 'Try speeds 1, 2, 3, … until one is on time',
    idea: 'First rule out the hopeless case: every ride but the last ends on a whole hour, so with n rides the budget must be more than n - 1 hours. Otherwise raise the speed one step at a time and add up the trip time each time; the first speed that fits is the answer.',
    watch: ['n', 'budget', 'speed', 'late', 'whole', 'i'],
    listing: `function solve({ dist, hour }) {
  const n = dist.length;
  const budget = Math.round(hour * 100);
  if (budget <= (n - 1) * 100) {
    return -1;
  }
  let speed = 0;
  let late = true;
  let whole = 0;
  while (late) {
    speed++;
    whole = 0;
    for (let i = 0; i < n - 1; i++) {
      whole += Math.ceil(dist[i] / speed);
    }
    late = (whole * speed + dist[n - 1]) * 100 > budget * speed;
  }
  return speed;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of rides.', 'The last ride is treated differently, so its index n - 1 is needed.', 'dist.length read once into a constant.', 'Reading dist.length each time works the same way.', 'Sizing a loop over all but the last item.'),
      N(3, 'Turns hour into budget, whole hundredths of an hour.', 'Comparing in whole numbers avoids decimal rounding errors such as 2.3 * 100 = 229.99….', 'Math.round of hour times 100 gives an exact integer.', 'Comparing the decimal trip time with hour directly can be off by a tiny amount.', 'Moving decimal inputs to exact integer units.'),
      N(4, 'Checks whether the budget is n - 1 hours or less.', 'Each ride before the last takes at least one whole hour, and the last takes some time too.', 'Compares budget with (n - 1) * 100 hundredths.', 'Without this test the speed search would never find a fit and never stop.', 'Ruling out an impossible case before a search.'),
      N(5, 'Reports that no speed is fast enough.', 'Even an endless speed spends n - 1 whole hours waiting for departures.', 'Returns -1, the agreed "impossible" answer.', 'Returning 0 would look like a real speed.', 'Early exit for an impossible input.'),
      N(7, 'Starts speed at 0, before the first try.', 'The loop raises it to 1 on its first pass.', 'A plain counter that only grows.', 'Starting at 1 and raising it at the end of the loop also works.', 'Preparing a counter for an upward search.'),
      N(8, 'Marks the current state as late, late = true.', 'No speed has been tried yet, so the loop must run at least once.', 'A boolean that the loop recomputes after each try.', 'A while (true) loop with a return inside would hide the stopping rule.', 'Priming a loop that tests after its work.'),
      N(9, 'Declares whole, the hours spent on all rides but the last.', 'Declaring it outside the loop keeps it visible in every step.', 'Starts at 0 and is reset for each speed.', 'Declaring it inside the loop would hide it between passes.', 'A running total reused for each candidate.'),
      N(10, 'Keeps trying while the last speed was too slow.', 'The first speed that is on time is the smallest one, so the search stops there.', 'Reads the late flag set at the end of the previous pass.', 'Scanning down from a large speed would need the cap first and more passes.', 'Linear search for the first value that works.'),
      N(11, 'Tries the next speed, speed + 1.', 'Speeds are whole numbers, so no speed between two tries is skipped.', 'speed++ adds one.', 'Jumping by more than one could skip the smallest answer.', 'Advancing a linear search.'),
      N(12, 'Resets whole to 0 for this speed.', 'The total from the previous speed must not carry over.', 'A plain assignment.', 'Forgetting the reset makes every later speed look slower.', 'Restarting an accumulator per candidate.'),
      N(13, 'Goes through every ride except the last, i.', 'Those rides end by waiting for the next whole hour; the last one does not.', 'i runs from 0 to n - 2.', 'Rounding the last ride up too would overstate the time.', 'Treating the final item of a list differently.'),
      N(14, 'Adds the whole hours ride i takes, rounded up.', 'The next ride leaves only on a whole hour, so a part hour costs a full hour.', 'Math.ceil(dist[i] / speed) rounds the ride time up.', 'Math.floor or plain division would let the next ride start too early.', 'Rounding up for waiting until the next slot.'),
      N(16, 'Decides whether this speed is late: whole + dist[n - 1] / speed > budget / 100.', 'The last ride counts its exact time, so a fraction of an hour is allowed there.', 'Both sides are multiplied by speed and by 100, so only whole numbers are compared.', 'Dividing would bring back decimal errors right at an exact finish.', 'Comparing fractions exactly by cross-multiplying.'),
      N(18, 'Returns the first speed that is on time.', 'Every slower speed was tried and was late.', 'speed is the value from the last pass.', 'Returning speed - 1 would give a late speed.', 'The end of a linear search for the first fit.'),
    ],
    complexity: { time: 'O(n × S)', space: 'O(1)', reason: 'Each of the up to S speeds tried (S is the answer, at most 10^7 in the original) adds up n ride times; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Binary search on the speed',
    idea: 'A faster speed never makes the trip longer, so the speeds that are on time form one unbroken run up to the largest. Binary search that run between 1 and 100 × the longest ride (fast enough whenever any speed is): test the middle speed, keep it and look lower if it is on time, otherwise look higher.',
    watch: ['n', 'budget', 'lo', 'hi', 'best', 'mid', 'whole', 'i'],
    listing: `function solve({ dist, hour }) {
  const n = dist.length;
  const budget = Math.round(hour * 100);
  let lo = 1;
  let hi = 100 * Math.max(...dist);
  let best = -1;
  let mid = 0;
  let whole = 0;
  while (lo <= hi) {
    mid = Math.floor((lo + hi) / 2);
    whole = 0;
    for (let i = 0; i < n - 1; i++) {
      whole += Math.ceil(dist[i] / mid);
    }
    if ((whole * mid + dist[n - 1]) * 100 <= budget * mid) {
      best = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of rides.', 'The last ride is treated differently, so its index n - 1 is needed.', 'dist.length read once into a constant.', 'Reading dist.length each time works the same way.', 'Sizing a loop over all but the last item.'),
      N(3, 'Turns hour into budget, whole hundredths of an hour.', 'Whole numbers compare exactly; decimals like 2.3 are stored slightly off.', 'Math.round of hour times 100 gives an exact integer.', 'Comparing the decimal trip time with hour directly can fail at an exact finish.', 'Moving decimal inputs to exact integer units.'),
      N(4, 'Sets lo = 1, the slowest speed allowed.', 'Speeds are positive whole numbers.', 'The lower end of the search range.', 'Starting at 0 would divide by zero when 0 is tested.', 'Opening a binary search on the answer.'),
      N(5, 'Sets hi to 100 times the longest ride.', 'At that speed every early ride takes one hour and the last takes at most one hundredth, so if it is late, every speed is.', 'Math.max over dist, times 100.', 'Any larger cap also works; it only adds a few halvings.', 'Choosing an upper bound that is surely enough.'),
      N(6, 'Starts best at -1, meaning "no speed found yet".', 'If no tested speed is ever on time, -1 is the answer to return.', 'A plain number replaced by each on-time speed.', 'A separate impossibility test first would also work but is not needed.', 'Seeding a search result with its "not found" value.'),
      N(7, 'Declares mid, the speed being tested.', 'Declaring it outside the loop keeps it visible between passes.', 'Starts at 0 and is set at the top of each pass.', 'A const inside the loop would vanish between steps.', 'Holding the probe of a binary search.'),
      N(8, 'Declares whole, the hours spent on all rides but the last.', 'Declaring it once keeps it visible in every step.', 'Starts at 0 and is reset for each tested speed.', 'Declaring it inside the loop would hide it between passes.', 'A running total reused for each candidate.'),
      N(9, 'Keeps searching while the range lo..hi is not empty.', 'When lo passes hi, every speed has been settled one way or the other.', 'Compares the two ends of the range.', 'Using lo < hi needs a different update rule to avoid missing the last speed.', 'The main loop of a binary search.'),
      N(10, 'Picks mid, the middle speed of the range.', 'Testing the middle halves the range whatever the result.', 'Math.floor of the average of lo and hi.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in fixed-size integers.', 'Choosing a binary search probe.'),
      N(11, 'Resets whole to 0 for this speed.', 'The total from the previous probe must not carry over.', 'A plain assignment.', 'Forgetting the reset makes later probes look slower.', 'Restarting an accumulator per candidate.'),
      N(12, 'Goes through every ride except the last, i.', 'Those rides end by waiting for the next whole hour; the last one does not.', 'i runs from 0 to n - 2.', 'Rounding the last ride up too would overstate the time.', 'Treating the final item of a list differently.'),
      N(13, 'Adds the whole hours ride i takes at speed mid, rounded up.', 'The next ride departs only on a whole hour, so a part hour costs a full hour.', 'Math.ceil(dist[i] / mid) rounds the ride time up.', 'Plain division would let the next ride start too early.', 'Rounding up for waiting until the next slot.'),
      N(15, 'Checks whether speed mid is on time.', 'The total is whole + dist[n - 1] / mid hours and must not exceed budget / 100.', 'Both sides are multiplied by mid and 100, so only whole numbers are compared.', 'Dividing brings back decimal errors right at an exact finish.', 'Comparing fractions exactly by cross-multiplying.'),
      N(16, 'Records mid as the best on-time speed so far.', 'Each later on-time probe is smaller, so the last one recorded is the smallest.', 'A plain assignment.', 'Returning mid at once would miss smaller speeds that also fit.', 'Remembering a candidate before narrowing.'),
      N(17, 'Moves hi below mid to look for a slower speed.', 'mid works, so only slower speeds could be a better answer.', 'hi becomes mid - 1.', 'Setting hi = mid with lo <= hi could loop forever.', 'Narrowing a binary search to the left half.'),
      N(19, 'Moves lo above mid.', 'mid is late, and every slower speed is later still.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever on a two-speed range.', 'Narrowing a binary search to the right half.'),
      N(22, 'Returns the smallest on-time speed, or -1.', 'The range is empty, so every speed has been ruled in or out.', 'best holds the last on-time probe, or -1 if none was.', 'Returning lo also works when an answer exists but needs a check for -1.', 'Finishing a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log M)', space: 'O(1)', reason: 'M is the speed cap (100 × the longest ride, 10^7 in the original): about log2 M probes, each adding up n ride times; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You must make n train rides one after another; ride i is dist[i] long and every train runs at the same whole-number speed you choose. A ride after the first can only start on a whole hour, so after each ride but the last you wait until the next whole hour. Given a time budget hour (a decimal), return the smallest whole speed that gets you to the end within the budget, or -1 if no speed can.',
    inputFormat: 'dist: a list of positive whole numbers, the ride lengths in order. hour: a decimal number of hours.',
    outputFormat: 'One whole number: the smallest on-time speed, or -1.',
    intuition: 'Going faster never makes you later, so "on time" flips from no to yes exactly once as the speed rises. That turns the question into finding a boundary, which binary search does in a few tests.',
    bruteForce: 'Rule out budgets of n - 1 hours or less, then try speeds 1, 2, 3, … and add up the trip time for each until one fits: O(n × answer) time, O(1) space.',
    optimal: 'Binary search the speed between 1 and 100 × the longest ride, computing the trip time for each probe with whole hours rounded up and an exact integer comparison: O(n log M) time, O(1) space.',
    edgeCases: ['A single ride: no waiting at all, so the answer is the ride length divided by the budget, rounded up.', 'A budget of n - 1 hours or less: impossible, answer -1.', 'A budget that is met exactly, such as 2.3 hours: decimal rounding must not turn an exact finish into "late".', 'Up to 100,000 rides and speeds up to 10^7 in the original: scanning speeds one by one is too slow there.'],
    mistakes: ['Rounding the last ride up as well, which overstates the time.', 'Comparing decimals directly, so 2.3 is treated as 2.2999… and an exact finish fails.', 'Searching from speed 0, which divides by zero.'],
    hints: ['If speed s is on time, is speed s + 1 on time too?', 'Which rides end with a wait for the next whole hour, and which one does not?'],
    interview: 'Say "binary search on the answer" once you have shown the on-time check is monotonic in speed. Mention the ceiling for all rides but the last, the -1 case, and that you compare in integer hundredths to dodge floating-point error.',
  },
  examples: [
    { name: 'Three rides', raw: { dist: '3, 5, 2', hour: '3.5' }, why: 'Speed 3 takes 1 + 2 + 0.67 hours (late); speed 4 takes 1 + 2 + 0.5 = 3.5 hours, exactly on time.' },
    { name: 'Not enough hours', raw: { dist: '1, 1, 1', hour: '2' }, why: 'Two rides each end on a whole hour and the third needs some time, so 2 hours can never be enough: -1.' },
    { name: 'One ride', raw: { dist: '7', hour: '2' }, why: 'With no waiting, 7 / 4 = 1.75 hours fits and 7 / 3 = 2.33 does not, so the answer is 4.' },
    { name: 'Exact finish with a decimal', raw: { dist: '1, 1, 3', hour: '2.3' }, why: 'At speed 10 the trip is 1 + 1 + 0.3 = 2.3 hours exactly; the integer comparison accepts it where 2.3 * 100 = 229.99… would not.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const d: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, 9));
    const base = (n - 1) * 10;
    const tenths = rand() < 0.6 ? randInt(rand, Math.max(10, base - 5), Math.max(10, base + 40)) : randInt(rand, 10, 300);
    const hour = tenths % 10 === 0 && rand() < 0.5 ? S(tenths / 10) : (tenths / 10).toFixed(1);
    return { dist: d.join(', '), hour };
  },
});
