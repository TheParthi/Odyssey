import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly n: number;
  readonly batteries: number[];
}

const header = solveNote(
  'returns the longest time all n computers can run together, swapping batteries freely',
  'n and batteries',
  'A plain function is enough; the computer count and the battery list are the whole input.',
  'Stretching shared resources across parallel workers for as long as possible, such as rotating spare power packs.',
);

/** Independent check: a battery bigger than the fair share gets a computer to itself; drop it and repeat. */
function byGreedy(n: number, batteries: ReadonlyArray<number>): number {
  const s = [...batteries].sort((a, b) => b - a);
  let total = s.reduce((a, b) => a + b, 0);
  let k = n;
  let at = 0;
  while (k > 1 && (s[at] ?? 0) * k > total) {
    total -= s[at] ?? 0;
    at++;
    k--;
  }
  return Math.floor(total / k);
}

export const maximumRunningTimeOfNComputers = problem<In, number>({
  id: 'maximum-running-time-of-n-computers',
  title: 'Maximum Running Time of N Computers',
  source: xCredit('x027', 'Maximum Running Time of N Computers', [
    page('TakeUForward article: "Maximum Running Time of N Computers"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/maximum-running-time-of-n-computers'),
    doocs(2141, 'Maximum Running Time of N Computers'),
    leetcode('maximum-running-time-of-n-computers', 2141, 'Maximum Running Time of N Computers'),
  ]),
  family: 'search-sort',
  catalogueIds: ['x027'],
  fields: [
    { name: 'n', label: 'Computers', hint: 'A whole number from 1 up to the number of batteries.' },
    { name: 'batteries', label: 'Battery minutes', hint: 'Whole numbers from 1 to 10, separated by commas. 1 to 7 of them.' },
  ],
  limits: '1–7 batteries, each 1–10 minutes; 1 ≤ n ≤ number of batteries. (The original allows up to 100,000 batteries, each up to 10^9 minutes, so the total needs 64-bit integers; these limits keep the minute-by-minute scan short.)',
  parse(raw): Parsed<In> {
    const b = intList(raw['batteries'], 'batteries', { min: 1, max: 7, lo: 1, hi: 10 });
    if (!b.ok) return b;
    const n = intValue(raw['n'], 'n', 1, 7);
    if (!n.ok) return n;
    if (n.input > b.input.length) return err('n', `n = ${S(n.input)} is more than the ${S(b.input.length)} batteries; each computer needs one to start.`);
    return { ok: true, input: { n: n.input, batteries: b.input } };
  },
  oracle({ n, batteries }) {
    return byGreedy(n, batteries);
  },
  format: (o) => S(o),
  pic(v, input) {
    const cap = [v['t'], v['mid']].find((x): x is number => typeof x === 'number' && x > 0);
    const hot = cap === undefined ? [] : input.batteries.flatMap((b, k): number[] => (b >= cap ? [k] : []));
    return arrayViz(input.batteries, { highlight: hot });
  },
  brute: {
    name: 'Try every running time',
    idea: 'No run can last longer than the total battery minutes split evenly, total / n. For each time t up to that, a battery can contribute at most t minutes (it cannot power two computers at once), so t is possible exactly when those capped amounts add up to at least n × t. Keep the largest t that passes.',
    watch: ['total', 'b', 'best', 't', 'power'],
    listing: `function solve({ n, batteries }) {
  let total = 0;
  for (const b of batteries) {
    total += b;
  }
  let best = 0;
  let power = 0;
  for (let t = 1; t <= Math.floor(total / n); t++) {
    power = 0;
    for (const b of batteries) {
      power += Math.min(b, t);
    }
    if (power >= n * t) {
      best = t;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts total, the sum of all battery minutes, at 0.', 'The total sets the upper limit for any running time.', 'A plain accumulator.', 'Using reduce gives the same sum in one line but hides the steps.', 'Summing a list before a search.'),
      N(3, 'Takes each battery b in turn.', 'Every battery adds to the total.', 'A for…of loop over the battery list.', 'An index loop works the same; the index is not needed here.', 'Visiting every item once.'),
      N(4, 'Adds battery b to total.', 'total ends as the minutes of power in all batteries together.', 'total += b adds its minutes.', 'In a fixed-size language this sum needs a 64-bit integer.', 'Accumulating a sum.'),
      N(6, 'Starts best at 0.', 'Any time that passes replaces it; t = 1 always passes since each computer has a battery.', 'A plain number that only grows.', 'Starting at 1 would also be correct but less obviously so.', 'Seeding a running maximum.'),
      N(7, 'Declares power, the usable minutes for the time being tested.', 'Declaring it outside the loops keeps it visible in every step.', 'Starts at 0 and is reset for each t.', 'Declaring it inside the loop would hide it between passes.', 'A running total reused for each candidate.'),
      N(8, 'Tries each running time t from 1 to total / n.', 'n computers for t minutes need n × t minutes of power, so t cannot exceed total / n.', 't climbs by one up to Math.floor(total / n).', 'Stopping at the first failure would also be correct, because longer times only get harder.', 'Linear search over candidate answers.'),
      N(9, 'Resets power to 0 for this t.', 'The sum from the previous t must not carry over.', 'A plain assignment.', 'Forgetting the reset makes every later t look easier.', 'Restarting an accumulator per candidate.'),
      N(10, 'Takes each battery b again.', 'Each battery\'s useful share depends on t.', 'A for…of loop over the battery list.', 'Sorting first does not help this check.', 'Visiting every item per candidate.'),
      N(11, 'Adds the usable part of battery b, at most t minutes.', 'A battery can power only one computer at a time, so over t minutes it gives at most t.', 'Math.min(b, t) caps a long battery at t.', 'Adding all of b would count power that cannot be used, and accept times that are impossible.', 'Capping each contribution before summing.'),
      N(13, 'Checks whether the capped power covers n × t.', 'With every battery capped at t, enough total power can always be scheduled across n computers.', 'Compares power with n * t.', 'Checking only total >= n × t ignores that one huge battery cannot run two computers.', 'Testing whether a candidate answer is achievable.'),
      N(14, 'Records t as the best running time so far.', 't passed, and later t values are larger, so the last pass wins.', 'A plain assignment.', 'Math.max(best, t) gives the same since t only grows.', 'Keeping the largest feasible candidate.'),
      N(17, 'Returns the longest running time found.', 'Every possible t up to total / n has been tested.', 'best holds the largest t that passed.', 'Returning total / n directly ignores oversized batteries.', 'The end of a search over answers.'),
    ],
    complexity: { time: 'O(B × total / n)', space: 'O(1)', reason: 'Up to total / n candidate times, each checked by one pass over the B batteries; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Binary search on the running time',
    idea: 'If the computers can run t minutes, they can run any shorter time, so the possible times form a run starting at 1. Binary search the boundary between 1 and total / n, using the same check: cap every battery at t and see whether the sum reaches n × t.',
    watch: ['total', 'b', 'lo', 'hi', 'best', 'mid', 'power'],
    listing: `function solve({ n, batteries }) {
  let total = 0;
  for (const b of batteries) {
    total += b;
  }
  let lo = 1;
  let hi = Math.floor(total / n);
  let best = 0;
  let mid = 0;
  let power = 0;
  while (lo <= hi) {
    mid = Math.floor((lo + hi) / 2);
    power = 0;
    for (const b of batteries) {
      power += Math.min(b, mid);
    }
    if (power >= n * mid) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts total, the sum of all battery minutes, at 0.', 'The total gives the upper end of the search.', 'A plain accumulator.', 'Using reduce gives the same sum in one line but hides the steps.', 'Summing a list before a search.'),
      N(3, 'Takes each battery b in turn.', 'Every battery adds to the total.', 'A for…of loop over the battery list.', 'An index loop works the same; the index is not needed here.', 'Visiting every item once.'),
      N(4, 'Adds battery b to total.', 'total ends as all the power available.', 'total += b adds its minutes.', 'In a fixed-size language this sum needs a 64-bit integer.', 'Accumulating a sum.'),
      N(6, 'Sets lo = 1, the shortest time to test.', 'Each computer gets at least one battery of at least 1 minute, so 1 always works.', 'The lower end of the search range.', 'Starting at 0 is also safe but tests a pointless time.', 'Opening a binary search on the answer.'),
      N(7, 'Sets hi to total / n, rounded down.', 'n computers for t minutes need n × t minutes, so no longer time can work.', 'Math.floor(total / n).', 'Using total as the cap also works but adds halvings.', 'Choosing an upper bound for the answer.'),
      N(8, 'Starts best at 0, before any time is confirmed.', 'Each passing probe overwrites it with a larger value.', 'A plain number, overwritten by each pass.', 'Returning hi at the end works too; best makes the result explicit.', 'Seeding a search result.'),
      N(9, 'Declares mid, the running time being tested.', 'Declaring it outside the loop keeps it visible between passes.', 'Starts at 0 and is set at the top of each pass.', 'A const inside the loop would vanish between steps.', 'Holding the probe of a binary search.'),
      N(10, 'Declares power, the usable minutes for the probe.', 'Declaring it once keeps it visible in every step.', 'Starts at 0 and is reset for each probe.', 'Declaring it inside the loop would hide it between passes.', 'A running total reused for each candidate.'),
      N(11, 'Keeps searching while the range lo..hi is not empty.', 'When lo passes hi every time has been ruled in or out.', 'Compares the two ends of the range.', 'Using lo < hi needs a different update rule to avoid an endless loop.', 'The main loop of a binary search.'),
      N(12, 'Picks mid, the middle running time of the range.', 'Testing the middle halves the range whatever the result.', 'Math.floor of the average of lo and hi.', 'lo + Math.floor((hi - lo) / 2) avoids overflow with fixed-size integers.', 'Choosing a binary search probe.'),
      N(13, 'Resets power to 0 for this probe.', 'The sum from the previous probe must not carry over.', 'A plain assignment.', 'Forgetting the reset makes later probes look easier.', 'Restarting an accumulator per candidate.'),
      N(14, 'Takes each battery b for the check.', 'Each battery\'s useful share depends on mid.', 'A for…of loop over the battery list.', 'Sorting first does not help this check.', 'Visiting every item per candidate.'),
      N(15, 'Adds the usable part of battery b, at most mid minutes.', 'A battery powers one computer at a time, so over mid minutes it gives at most mid.', 'Math.min(b, mid) caps a long battery.', 'Adding all of b would accept times one big battery cannot really cover.', 'Capping each contribution before summing.'),
      N(17, 'Checks whether the capped power covers n × mid.', 'When every battery is capped at mid, that much power can always be spread over n computers.', 'Compares power with n * mid.', 'Checking only total >= n × mid overcounts large batteries.', 'Testing whether a candidate answer is achievable.'),
      N(18, 'Records mid as the best running time so far.', 'Each later passing probe is larger, so the last one recorded is the longest.', 'A plain assignment.', 'Returning mid at once would miss longer times that also work.', 'Remembering a candidate before narrowing.'),
      N(19, 'Moves lo above mid to try longer times.', 'mid works, so only longer times could improve the answer.', 'lo becomes mid + 1.', 'Setting lo = mid could loop forever on a two-value range.', 'Narrowing a binary search to the right half.'),
      N(21, 'Moves hi below mid.', 'mid fails, and every longer time needs even more power.', 'hi becomes mid - 1.', 'Setting hi = mid could loop forever.', 'Narrowing a binary search to the left half.'),
      N(24, 'Returns the longest running time that passed.', 'The range is empty, so the boundary has been found.', 'best holds the last probe that passed.', 'Returning hi gives the same value here.', 'Finishing a binary search on the answer.'),
    ],
    complexity: { time: 'O(B log(total / n))', space: 'O(1)', reason: 'About log2(total / n) probes, each one pass over the B batteries; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'You have n computers and a pile of batteries; batteries[i] is how many minutes battery i can run a computer. At the start each computer gets one battery. At any moment you may take a battery out of one computer and put in another (swapping takes no time), and a battery can be in only one computer at once. Batteries cannot be recharged. Return the longest number of whole minutes for which all n computers can run at the same time.',
    inputFormat: 'n: the number of computers. batteries: a list of whole numbers, the minutes in each battery (at least n of them).',
    outputFormat: 'One whole number: the longest time all n computers can run together.',
    intuition: 'In t minutes a battery can help for at most t minutes, because it can only sit in one computer at a time. Cap every battery at t: if the capped minutes add up to n × t, the power can be shuffled so no computer ever runs dry. Longer t only gets harder, so the best t is a boundary.',
    bruteForce: 'Try every t from 1 to total / n and keep the largest one whose capped sum reaches n × t: O(B × total / n) time, O(1) space.',
    optimal: 'Binary search t between 1 and total / n with the same capped-sum check: O(B log(total / n)) time, O(1) space.',
    edgeCases: ['One computer: it can use every battery in turn, so the answer is the total.', 'As many computers as batteries: the answer is the smallest battery.', 'One huge battery: it can only power one computer, so most of it may go unused.', 'Totals up to 10^14 in the original need 64-bit integers.'],
    mistakes: ['Returning total / n without capping, which ignores that one battery cannot power two computers at once.', 'Searching up to the total instead of total / n is not wrong but wasteful; searching below 1 is pointless.', 'Using 32-bit integers for the sum in a typed language.'],
    hints: ['In t minutes, how many of those minutes can a single battery really contribute?', 'If the computers can run t minutes, can they also run t - 1 minutes?'],
    interview: 'Lead with the capped-sum test and why it is enough (power capped at t can be shuffled across n machines). Then say "binary search on the answer". Mention the greedy alternative: sort, give oversized batteries a computer each, and split the rest evenly.',
  },
  examples: [
    { name: 'Three equal batteries, two computers', raw: { n: '2', batteries: '3, 3, 3' }, why: '9 minutes split over 2 computers allows at most 4 whole minutes, and capping changes nothing here, so 4 works.' },
    { name: 'One oversized battery', raw: { n: '2', batteries: '1, 1, 9' }, why: 'The 9-minute battery can only run one computer; the other one has just the two 1-minute batteries, so the answer is 2, not 11 / 2.' },
    { name: 'One computer', raw: { n: '1', batteries: '5' }, why: 'The smallest input: one battery, one computer, 5 minutes.' },
    { name: 'One battery each', raw: { n: '3', batteries: '4, 2, 6' }, why: 'With as many computers as batteries, no swap helps; the run ends when the 2-minute battery is empty.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, 7);
    const skew = rand() < 0.3;
    const b: number[] = Array.from({ length: count }, (_, k): number => (skew && k === 0 ? randInt(rand, 7, 10) : randInt(rand, 1, skew ? 3 : 10)));
    const n = randInt(rand, 1, count);
    return { n: S(n), batteries: b.join(', ') };
  },
});
