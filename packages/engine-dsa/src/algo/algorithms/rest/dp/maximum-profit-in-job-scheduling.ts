import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly startTime: number[];
  readonly endTime: number[];
  readonly profit: number[];
}

const header = solveNote(
  'returns the largest total profit from jobs that do not overlap in time',
  'startTime, endTime and profit',
  'A plain function with an inner helper keeps the recursion visible without a class.',
  'Booking problems: rooms, machines or a freelancer picking paid gigs that cannot overlap.',
);

const MAXN = 7;

export const maximumProfitInJobScheduling = problem<In, number>({
  id: 'maximum-profit-in-job-scheduling',
  title: 'Maximum Profit in Job Scheduling',
  source: restCredit(60, 'Maximum Profit in Job Scheduling', [
    page('TakeUForward practice page: "Maximum Profit in Job Scheduling"', 'https://takeuforward.org/practice/dsa/maximum-profit-in-job-scheduling'),
    doocs(1235, 'Maximum Profit in Job Scheduling'),
    leetcode('maximum-profit-in-job-scheduling', 1235, 'Maximum Profit in Job Scheduling'),
  ]),
  family: 'dp',
  catalogueIds: ['t0060'],
  fields: [
    { name: 'startTime', label: 'Start times', hint: `1 to ${S(MAXN)} whole numbers from 1 to 1000000000, separated by commas.` },
    { name: 'endTime', label: 'End times', hint: 'Same count as the start times; each end is later than its start (up to 1000000000).' },
    { name: 'profit', label: 'Profits', hint: 'Same count; whole numbers from 1 to 10000.' },
  ],
  limits: `1–${S(MAXN)} jobs; times 1–10^9 with start < end; profit 1–10^4. (The original allows 50,000 jobs; ${S(MAXN)} keeps the plain recursion, which tries every choice, within the step budget.)`,
  parse(raw): Parsed<In> {
    const s = intList(raw['startTime'], 'startTime', { min: 1, max: MAXN, lo: 1, hi: 1_000_000_000 });
    if (!s.ok) return s;
    const e = intList(raw['endTime'], 'endTime', { min: 1, max: MAXN, lo: 1, hi: 1_000_000_000 });
    if (!e.ok) return e;
    const p = intList(raw['profit'], 'profit', { min: 1, max: MAXN, lo: 1, hi: 10_000 });
    if (!p.ok) return p;
    if (e.input.length !== s.input.length) return err('endTime', `There are ${S(s.input.length)} start times but ${S(e.input.length)} end times; give one of each per job.`);
    if (p.input.length !== s.input.length) return err('profit', `There are ${S(s.input.length)} jobs but ${S(p.input.length)} profits; give one profit per job.`);
    const bad = s.input.findIndex((x, i) => x >= (e.input[i] ?? 0));
    if (bad >= 0) return err('endTime', `Job ${S(bad + 1)} ends at ${S(e.input[bad] ?? 0)}, which is not after its start ${S(s.input[bad] ?? 0)}.`);
    return { ok: true, input: { startTime: s.input, endTime: e.input, profit: p.input } };
  },
  oracle({ startTime, endTime, profit }) {
    const n = startTime.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      const picked = [...Array(n).keys()].filter((i) => (mask >> i) & 1);
      const fits = picked.every((a) => picked.every((b) => a === b || (endTime[a] ?? 0) <= (startTime[b] ?? 0) || (endTime[b] ?? 0) <= (startTime[a] ?? 0)));
      if (fits) best = Math.max(best, picked.reduce((t, i) => t + (profit[i] ?? 0), 0));
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['dp'])) {
      const marks: Record<string, number> = {};
      for (const name of ['i', 'lo', 'mid']) {
        const x = v[name];
        if (typeof x === 'number') marks[name] = x;
      }
      return arrayViz(v['dp'] as number[], { marks, highlight: typeof v['i'] === 'number' ? [v['i']] : [] });
    }
    const marks: Record<string, number> = {};
    if (typeof v['job'] === 'number') marks['job'] = v['job'];
    return arrayViz(input.profit, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Take it or skip it, recursively',
    idea: 'Sort the jobs by start time. For the job at position pos, either skip it and solve from pos + 1, or take it and solve from the first later job that starts no earlier than it ends. The better of the two is the answer; without memory, the same positions are solved again and again.',
    watch: ['order', 'pos', 'job', 'skip', 'next', 'take'],
    listing: `function solve({ startTime, endTime, profit }) {
  const order = startTime.map((s, i) => i).sort((a, b) => startTime[a] - startTime[b]);
  function best(pos) {
    if (pos === order.length) {
      return 0;
    }
    const job = order[pos];
    const skip = best(pos + 1);
    let next = pos + 1;
    while (next < order.length && startTime[order[next]] < endTime[job]) {
      next++;
    }
    const take = profit[job] + best(next);
    return Math.max(skip, take);
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Lists the job numbers sorted by start time.', 'With jobs in start order, "everything after position pos" is a clean subproblem.', 'map gives 0..n-1; sort compares their start times.', 'Sorting the three arrays together as tuples also works.', 'Interval problems that recurse over the jobs in time order.'),
      N(3, 'Defines best(pos): the most profit from the jobs at positions pos onward.', 'Every choice reduces to the same question on a later position.', 'A nested function that sees order and the input arrays.', 'Passing the arrays as parameters works but is noisier.', 'Recursive take-or-skip search.'),
      N(4, 'Checks whether no jobs are left.', 'Past the last job nothing more can be earned.', 'pos equals the number of jobs.', 'Checking pos >= order.length is equally safe.', 'The base case of a recursion over a list.'),
      N(5, 'Returns 0 profit for no jobs.', 'The empty schedule earns nothing.', 'A literal 0 ends this branch.', 'Returning -Infinity would break the max on the take branch.', 'Base case value of a max-sum recursion.'),
      N(7, 'Looks up which job sits at this position.', 'The arrays are indexed by the original job number.', 'job = order[pos].', 'Reordering the arrays up front avoids the lookup.', 'Working through a sorted index list.'),
      N(8, 'Solves the "skip this job" branch.', 'Skipping leaves every later job available.', 'Recurses on pos + 1.', 'Doing the take branch first gives the same answer.', 'The skip half of take-or-skip.'),
      N(9, 'Starts looking for the first job that can follow this one.', 'Taking job blocks every job that starts before it ends.', 'next begins just after pos.', 'Binary search finds the same position faster.', 'Finding the next compatible item.'),
      N(10, 'Skips later jobs that start before this one ends.', 'They overlap the taken job; a job starting exactly at its end is allowed.', 'Stops at the end of the list or the first start >= endTime[job].', 'Using <= here would wrongly forbid back-to-back jobs.', 'Linear scan to the next compatible job.'),
      N(11, 'Moves next past an overlapping job.', 'That job cannot be scheduled together with job.', 'next grows by one.', 'Jumping by binary search skips them all at once.', 'Advancing a scan pointer.'),
      N(13, 'Solves the "take this job" branch.', 'Its profit is earned, and the rest must come from jobs at next or later.', 'profit[job] plus best(next).', 'Recursing on pos + 1 with a "busy until" time also works but has more states.', 'The take half of take-or-skip.'),
      N(14, 'Returns the better of skipping and taking.', 'The best schedule from pos makes one of the two choices.', 'Math.max of the two branch results.', 'Storing the choice would let us print the chosen jobs.', 'Combining branches of an optimisation recursion.'),
      N(16, 'Starts the recursion at the first job.', 'best(0) is the best over all jobs.', 'Returns the value of the top call.', 'An iterative version needs the DP table instead.', 'Kicking off a top-down search.'),
    ],
    complexity: { time: 'O(2ⁿ · n)', space: 'O(n)', reason: 'Each job is taken or skipped, so up to 2ⁿ branches, each scanning up to n jobs for the next one; the call stack is at most n deep.' },
  },
  better: {
    name: 'Same recursion, remembering each position',
    idea: 'best(pos) depends only on pos, so store each answer the first time it is computed. Every position is then solved once, and only the linear scan for the next compatible job remains.',
    watch: ['order', 'memo', 'pos', 'job', 'next'],
    listing: `function solve({ startTime, endTime, profit }) {
  const order = startTime.map((s, i) => i).sort((a, b) => startTime[a] - startTime[b]);
  const memo = new Array(order.length).fill(-1);
  function best(pos) {
    if (pos === order.length) {
      return 0;
    }
    if (memo[pos] !== -1) {
      return memo[pos];
    }
    const job = order[pos];
    let next = pos + 1;
    while (next < order.length && startTime[order[next]] < endTime[job]) {
      next++;
    }
    memo[pos] = Math.max(best(pos + 1), profit[job] + best(next));
    return memo[pos];
  }
  return best(0);
}`,
    notes: [
      header,
      N(2, 'Lists the job numbers sorted by start time.', 'Positions in this order are the subproblems "jobs from pos onward".', 'map gives the indices; sort orders them by start.', 'Sorting by end time suits the bottom-up version instead.', 'Preparing a recursion over jobs in time order.'),
      N(3, 'Makes an empty memo, one slot per position.', 'A stored answer stops the same position being solved twice.', '-1 marks "not computed"; every real answer is at least 1 because profits are positive.', 'A Map keyed by pos works the same.', 'Top-down dynamic programming.'),
      N(4, 'Defines best(pos), the most profit from positions pos onward.', 'Same subproblem as the brute force, now cached.', 'A nested function sharing memo and order.', 'A class with a memo field is heavier for no gain.', 'Memoised recursion.'),
      N(5, 'Checks whether no jobs are left.', 'Past the end, nothing can be earned.', 'pos equals the job count.', 'A sentinel memo slot at the end also works.', 'Recursion base case.'),
      N(6, 'Returns 0 for the empty suffix.', 'No jobs, no profit.', 'A literal 0 ends this branch of the recursion.', 'Storing it in memo is unnecessary; it is free to compute.', 'Base case of a max-sum recursion.'),
      N(8, 'Checks whether this position is already solved.', 'Both the skip branch of pos - 1 and some take branch can reach the same pos.', 'Any value other than -1 is a stored answer.', 'Checking memo[pos] >= 0 is the same test.', 'The cache lookup of memoisation.'),
      N(9, 'Returns the stored answer.', 'Recomputing would give the same number at full cost.', 'Reads memo[pos].', 'Without this line the memo would be write-only.', 'A cache hit in memoised recursion.'),
      N(11, 'Looks up the job at this position.', 'Input arrays are indexed by original job number.', 'job = order[pos].', 'Pre-sorted copies of the arrays avoid the lookup.', 'Working through a sorted index list.'),
      N(12, 'Starts the scan for the first compatible later job.', 'Taking job rules out every job that starts before it ends.', 'next begins at pos + 1.', 'Binary search makes this O(log n).', 'Finding the next compatible item.'),
      N(13, 'Skips later jobs that overlap this one.', 'A job starting exactly when this one ends is allowed, so only start < end is skipped.', 'Stops at the list end or the first start >= endTime[job].', 'Using <= would forbid back-to-back jobs.', 'Linear scan to the next compatible job.'),
      N(14, 'Moves past an overlapping job.', 'It cannot be combined with job.', 'next grows by one.', 'A binary search would jump straight to the answer.', 'Advancing a scan pointer.'),
      N(16, 'Solves and stores the better of skip and take.', 'Skip uses best(pos + 1); take earns profit[job] plus best(next).', 'Both calls hit the memo after their first time.', 'Splitting into two variables makes the trace longer, not clearer.', 'The recurrence of take-or-skip DP.'),
      N(17, 'Returns the stored answer.', 'The caller needs the value just computed.', 'Reads memo[pos] back.', 'Returning the expression directly would skip storing it.', 'Returning after caching.'),
      N(19, 'Starts the recursion at position 0.', 'best(0) covers all jobs.', 'Returns the top call\'s value.', 'Reading memo[0] after the call is the same number.', 'Kicking off a top-down DP.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'n positions are each solved once, and each spends up to O(n) scanning for the next job; the memo and the stack hold O(n).' },
  },
  optimal: {
    name: 'Sort by end time, DP with binary search',
    idea: 'Sort jobs by end time. dp[i] is the best profit using only the first i jobs. Job i - 1 is either left out (dp[i - 1]) or taken, adding its profit to dp[lo], where lo is how many earlier jobs end no later than it starts — found by binary search because their end times are sorted.',
    watch: ['order', 'dp', 'i', 'job', 'lo', 'hi', 'mid'],
    listing: `function solve({ startTime, endTime, profit }) {
  const order = startTime.map((s, i) => i).sort((a, b) => endTime[a] - endTime[b]);
  const dp = new Array(order.length + 1).fill(0);
  let i = 0;
  let lo = 0;
  let hi = 0;
  let mid = 0;
  let job = 0;
  for (i = 1; i <= order.length; i++) {
    job = order[i - 1];
    lo = 0;
    hi = i - 1;
    while (lo < hi) {
      mid = Math.floor((lo + hi + 1) / 2);
      if (endTime[order[mid - 1]] <= startTime[job]) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    dp[i] = Math.max(dp[i - 1], dp[lo] + profit[job]);
  }
  return dp[order.length];
}`,
    notes: [
      header,
      N(2, 'Lists the job numbers sorted by end time.', 'Then the jobs compatible before job i form a prefix of the list.', 'map gives the indices; sort compares end times.', 'Sorting by start time suits the top-down version instead.', 'Weighted interval scheduling, bottom up.'),
      N(3, 'Makes dp with n + 1 zeros.', 'dp[i] = best profit using the first i jobs; dp[0] = 0 for no jobs.', 'An array filled with 0.', 'Keeping only the last value would lose the dp[lo] lookups.', 'A prefix DP table.'),
      N(4, 'Declares i, how many jobs are considered.', 'Declared up front so every step can show it.', 'let i = 0, reused by the for loop.', 'Declaring in the for header hides it outside the loop.', 'Listings with several watched loop variables.'),
      N(5, 'Declares lo, the low end of the binary search.', 'lo ends as the count of jobs that finish by the current start.', 'Declared once as a number, reset for every job.', 'A helper function for the search would hide the steps.', 'Binary search bounds.'),
      N(6, 'Declares hi, the high end of the search.', 'The answer lies between lo and hi inclusive.', 'Declared once as a number, reset for every job.', 'An exclusive upper bound works with a different update rule.', 'Binary search bounds.'),
      N(7, 'Declares mid, the count being tested.', 'Each pass halves the range around mid.', 'Declared once, recomputed on every search pass.', 'Computing it inline in the condition would repeat the formula.', 'Binary search probe.'),
      N(8, 'Declares job, the job being decided.', 'It is the i-th job in end-time order.', 'Declared once, set from order at each step.', 'Reading order[i - 1] everywhere is noisier.', 'Naming the current item.'),
      N(9, 'Adds the jobs one at a time in end-time order.', 'dp[i] builds on smaller prefixes already solved.', 'i runs from 1 to n.', 'Running from the last job backward also works with start-time order.', 'Filling a prefix DP left to right.'),
      N(10, 'Picks the job being added.', 'dp[i] decides about job order[i - 1].', 'job = order[i - 1].', 'Sorted copies of the arrays would avoid the indirection.', 'Iterating a sorted index list.'),
      N(11, 'Resets lo to a count of 0 jobs.', 'Zero earlier jobs always fit before any job.', 'lo = 0 is always a valid answer.', 'Starting lo at 1 would miss the case where nothing fits.', 'Binary search on the answer, low bound.'),
      N(12, 'Sets hi to i - 1, all earlier jobs.', 'At most every earlier job can finish before this one starts.', 'hi becomes i - 1, the number of earlier jobs.', 'Including job itself (hi = i) would let it pair with itself.', 'Binary search on the answer, high bound.'),
      N(13, 'Keeps searching while the range has more than one value.', 'When lo meets hi, the count is found.', 'Each pass shrinks the range.', 'A linear scan would cost O(n) per job.', 'Binary search loop.'),
      N(14, 'Takes the middle count, rounding up.', 'Rounding up keeps lo = mid from looping forever.', 'Math.floor((lo + hi + 1) / 2).', 'Rounding down needs hi = mid and a different test.', 'Searching for the last value where a test holds.'),
      N(15, 'Tests whether the first mid jobs all end by job\'s start.', 'End times are sorted, so only the mid-th one needs checking.', 'Compares endTime of order[mid - 1] with startTime[job].', 'Using < would forbid back-to-back jobs.', 'Monotone predicate of a binary search.'),
      N(16, 'Keeps mid as a valid count.', 'At least mid jobs fit, maybe more.', 'lo moves up to mid.', 'lo = mid + 1 would skip the valid value.', 'Binary search, success side.'),
      N(18, 'Rules out mid and everything above.', 'The mid-th job ends too late, so do all after it.', 'hi moves down to mid - 1.', 'hi = mid would loop forever with rounding up.', 'Binary search, failure side.'),
      N(21, 'Records the best of leaving the job out or taking it.', 'Taking it adds its profit to the best of the lo compatible jobs.', 'Math.max(dp[i - 1], dp[lo] + profit[job]).', 'Storing the choice would let us list the chosen jobs.', 'The weighted interval scheduling recurrence.'),
      N(23, 'Returns dp[n], the answer for all jobs.', 'It is the best over all jobs.', 'Reads the last entry.', 'Taking Math.max over dp is the same because dp never decreases.', 'Reading the final answer of a prefix DP.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs O(n log n), and each of the n jobs does one O(log n) binary search; dp and order hold n + 1 and n numbers.' },
  },
  teaching: {
    statement: 'You are offered several jobs. Each has a start time, an end time and a profit. You can work on one job at a time, and a job that starts exactly when another ends may follow it. Choose a set of jobs that never overlap so that the total profit is as large as possible, and return that total.',
    inputFormat: 'startTime, endTime, profit: three lists of the same length; job i runs from startTime[i] to endTime[i] (start < end) and pays profit[i].',
    outputFormat: 'One number: the largest total profit of a non-overlapping set of jobs.',
    intuition: 'Line the jobs up by end time. The best plan for the first i jobs either ignores job i, or takes it, and then the rest of the plan can only use jobs that end by its start — a prefix of the list, whose best answer is already known.',
    bruteForce: 'Recursively take or skip each job (in start order), jumping past overlapping jobs when taking: exponential. Memoising each position gives O(n²) with a linear scan.',
    optimal: 'Sort by end time; dp[i] = max(dp[i - 1], profit + dp[lo]) with lo found by binary search over sorted end times: O(n log n) time, O(n) space.',
    edgeCases: ['One job → its profit.', 'Back-to-back jobs (one ends at 5, the next starts at 5) can both be taken.', 'All jobs overlap each other → the single most profitable job.', 'Times up to 10^9: only comparisons are made, so no overflow; profits sum to at most 5 × 10^8 in the original limits.'],
    mistakes: ['Treating end == start as an overlap.', 'Greedily taking the most profitable or the earliest-ending job; neither is always right.', 'Sorting by start time and then binary searching on end times, which are not sorted in that order.'],
    hints: ['If the jobs are sorted by end time, which earlier jobs can come before job i?', 'Is the best answer for the first i jobs ever smaller than for the first i - 1?'],
    interview: 'Recognise weighted interval scheduling. Explain take-or-skip, then the end-time sort and binary search; confirm whether touching intervals are allowed before coding the comparison.',
  },
  examples: [
    { name: 'Two short beat one long', raw: { startTime: '2, 2, 6, 9', endTime: '6, 11, 9, 12', profit: '30, 70, 25, 30' }, why: 'The long job pays 70; the chain 2–6, 6–9, 9–12 pays 85 and wins, using back-to-back starts.' },
    { name: 'One job', raw: { startTime: '4', endTime: '7', profit: '15' }, why: 'The smallest input: the only job is taken.' },
    { name: 'Everything overlaps', raw: { startTime: '1, 2, 3', endTime: '10, 9, 8', profit: '5, 12, 7' }, why: 'Any two jobs clash, so the answer is the single best profit, 12.' },
    { name: 'Huge times', raw: { startTime: '999999990, 1, 600000000, 999999995', endTime: '1000000000, 600000000, 999999995, 1000000000', profit: '40, 25, 20, 30' }, why: 'Times near 10^9 are only compared, never added, so nothing overflows; the best chain is 25 + 20 + 30 = 75.' },
    { name: 'Chain of four', raw: { startTime: '1, 3, 5, 7, 2', endTime: '3, 5, 7, 9, 8', profit: '10, 10, 10, 10, 35' }, why: 'Four back-to-back jobs pay 40, beating the single 35 that overlaps them.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAXN);
    const span = rand() < 0.15 ? 1_000_000_000 : 20;
    const starts: number[] = [];
    const ends: number[] = [];
    const profits: number[] = [];
    for (let k = 0; k < n; k++) {
      const s = randInt(rand, 1, span - 1);
      const len = span > 100 ? randInt(rand, 1, span - s) : randInt(rand, 1, Math.min(8, span - s));
      starts.push(s);
      ends.push(s + len);
      profits.push(randInt(rand, 1, rand() < 0.2 ? 10_000 : 50));
    }
    return { startTime: starts.join(', '), endTime: ends.join(', '), profit: profits.join(', ') };
  },
});
