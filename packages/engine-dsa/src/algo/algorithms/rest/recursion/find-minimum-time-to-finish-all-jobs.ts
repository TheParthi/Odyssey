import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly jobs: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the smallest possible workload of the busiest worker when every job goes to one of k workers',
  'jobs and k',
  'A plain function with a recursive helper shows each choice of worker as one call.',
  'Splitting tasks among a fixed team so the whole batch finishes as early as possible.',
);

const loadPic = (v: Readonly<Record<string, unknown>>, input: In) => {
  if (Array.isArray(v['loads'])) {
    const marks: Record<string, number> = {};
    if (typeof v['w'] === 'number' && v['w'] < input.k) marks['w'] = v['w'];
    return arrayViz(v['loads'] as number[], { marks, highlight: Object.values(marks) });
  }
  return arrayViz(input.jobs);
};

export const findMinimumTimeToFinishAllJobs = problem<In, number>({
  id: 'find-minimum-time-to-finish-all-jobs',
  title: 'Find Minimum Time to Finish All Jobs',
  source: restCredit(409, 'Find Minimum Time to Finish All Jobs', [
    tufPage('find-minimum-time-to-finish-all-jobs', 'Find Minimum Time to Finish All Jobs'),
    doocs(1723, 'Find Minimum Time to Finish All Jobs'),
    leetcode('find-minimum-time-to-finish-all-jobs', 1723, 'Find Minimum Time to Finish All Jobs'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0409'],
  fields: [
    { name: 'jobs', label: 'Job times', hint: 'Whole numbers from 1 to 1000, separated by commas. 1 to 5 of them.' },
    { name: 'k', label: 'Workers k', hint: 'A whole number from 1 to 3, and no more than the number of jobs.' },
  ],
  limits: '1–5 jobs, each taking 1–1000; k from 1 to 3 and at most the number of jobs. (The original allows up to 12 jobs of up to 10⁷ and k up to 12; the brute force tries kⁿ assignments, so five jobs and three workers keep it traceable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['jobs'], 'jobs', { min: 1, max: 5, lo: 1, hi: 1000 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, 3);
    if (!k.ok) return k;
    if (k.input > a.input.length) return err('k', `k = ${S(k.input)} is more than the ${S(a.input.length)} job(s); every worker must be able to get a job.`);
    return { ok: true, input: { jobs: a.input, k: k.input } };
  },
  oracle({ jobs, k }) {
    const n = jobs.length;
    let best = Number.POSITIVE_INFINITY;
    for (let code = 0; code < k ** n; code++) {
      const load = Array.from({ length: k }, () => 0);
      let c = code;
      for (const t of jobs) {
        load[c % k] = (load[c % k] ?? 0) + t;
        c = Math.floor(c / k);
      }
      best = Math.min(best, Math.max(...load));
    }
    return best;
  },
  format: (o) => S(o),
  pic: loadPic,
  brute: {
    name: 'Try every assignment of jobs to workers',
    idea: 'Give job 0 to each worker in turn, then job 1 to each worker, and so on. At the end of every complete assignment, the busiest worker is the finishing time; keep the smallest one. Safe, but n jobs and k workers make kⁿ assignments.',
    watch: ['i', 'w', 'loads', 'best'],
    listing: `function solve({ jobs, k }) {
  const loads = new Array(k).fill(0);
  let best = Infinity;
  function assign(i) {
    if (i === jobs.length) {
      best = Math.min(best, Math.max(...loads));
      return;
    }
    for (let w = 0; w < k; w++) {
      loads[w] += jobs[i];
      assign(i + 1);
      loads[w] -= jobs[i];
    }
  }
  assign(0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates loads: the total time handed to each of the k workers so far.', 'The finishing time of an assignment is the largest of these totals.', 'An array of k zeros; one slot per worker.', 'Storing the list of jobs per worker would also work but only the totals matter.', 'Tracking per-bucket sums while filling buckets.'),
      N(3, 'Starts best at Infinity: no assignment has been finished yet.', 'Any real finishing time is smaller, so the first complete assignment replaces it.', 'Infinity compares larger than every number.', 'Starting at the sum of all jobs also works, since one worker doing everything is never better.', 'A running minimum with a sentinel start.'),
      N(4, 'Declares assign(i): give job i, and every later job, to some worker.', 'One call decides one job, so the depth of the recursion equals the number of jobs.', 'i is the index of the job being placed; loads holds the earlier choices.', 'Nested loops cannot be written because the number of jobs varies.', 'Enumerating all ways to put n items into k buckets.'),
      N(5, 'Checks whether every job has been placed.', 'When i reaches the end, loads describes one complete assignment.', 'Compares i with the number of jobs.', 'Checking the finishing time earlier is the pruning the better version adds.', 'The leaf test of a recursive search.'),
      N(6, 'Scores this assignment by its busiest worker and keeps the smallest score.', 'All workers start together, so the batch ends when the busiest one ends.', 'Math.max over loads gives the finishing time; Math.min keeps the best so far.', 'Storing every score and taking the minimum at the end would use far more memory.', 'Scoring a complete candidate in an exhaustive search.'),
      N(7, 'Returns from a complete assignment.', 'No jobs are left to place, so there is nothing to branch on.', 'A bare return goes back to the caller, which undoes its last choice.', 'Falling through would index past the end of jobs.', 'Ending a leaf call.'),
      N(9, 'Tries each worker w for job i.', 'Job i could go to any of the k workers; each is a different assignment.', 'w runs from 0 to k − 1.', 'Skipping workers that look equal is the symmetry trick of the better version.', 'The branching loop of a k-way search.'),
      N(10, 'Hands job i to worker w.', 'The later calls must see this worker\'s new total.', 'Adds jobs[i] to loads[w] in place.', 'Copying loads for every call would avoid the undo but costs a new array each time.', 'The "choose" step of backtracking.'),
      N(11, 'Places all the remaining jobs, with job i fixed on worker w.', 'Every assignment that starts with this choice is explored before trying the next worker.', 'A recursive call for the next job index.', 'An explicit stack would do the same with more bookkeeping.', 'The "explore" step of backtracking.'),
      N(12, 'Takes job i back from worker w.', 'The next pass of the loop must start from the loads before this choice.', 'Subtracts jobs[i] from loads[w], undoing line 10 exactly.', 'Forgetting the undo would leave job i counted on several workers.', 'The "unchoose" step of backtracking.'),
      N(15, 'Starts the search with job 0 and every worker empty.', 'Every assignment grows from this first call.', 'assign(0) explores the whole tree of choices.', 'Starting from the last job would give the same answer in another order.', 'The first call of a recursive search.'),
      N(16, 'Returns the smallest finishing time found.', 'Every assignment has been scored, so best is the true minimum.', 'best holds the minimum over all kⁿ assignments.', 'Returning the assignment itself would need it copied when best improves.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(kⁿ · k)', space: 'O(n + k)', reason: 'There are kⁿ complete assignments and each is scored with an O(k) maximum; the recursion is n calls deep and loads holds k totals.' },
  },
  better: {
    name: 'Backtracking with pruning: big jobs first, skip hopeless and repeated workers',
    idea: 'Place the longest jobs first so bad branches fail early. Never give a worker a job that would make their total reach the best finishing time already found. And if a worker was still empty, trying the next empty worker would only repeat the same split, so stop there.',
    watch: ['i', 'w', 'loads', 'best'],
    listing: `function solve({ jobs, k }) {
  const order = jobs.slice().sort((a, b) => b - a);
  const loads = new Array(k).fill(0);
  let best = order.reduce((a, b) => a + b, 0);
  function assign(i) {
    if (i === order.length) {
      best = Math.min(best, Math.max(...loads));
      return;
    }
    for (let w = 0; w < k; w++) {
      if (loads[w] + order[i] >= best) {
        continue;
      }
      loads[w] += order[i];
      assign(i + 1);
      loads[w] -= order[i];
      if (loads[w] === 0) {
        break;
      }
    }
  }
  assign(0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the jobs sorted from longest to shortest, called order.', 'Long jobs placed first push totals up quickly, so the pruning test cuts branches sooner.', 'slice copies; sort with b − a puts larger numbers first.', 'Any order gives the right answer; this one just explores fewer branches.', 'Ordering choices "most constrained first" in a search.'),
      N(3, 'Creates loads: the total time given to each worker so far.', 'The finishing time is the largest total, and the pruning test reads them.', 'An array of k zeros.', 'Lists of jobs per worker would carry more than the search needs.', 'Per-bucket sums in a bucket-filling search.'),
      N(4, 'Starts best at the sum of all jobs: one worker doing everything.', 'That is always a valid finishing time, and it gives the pruning test a real bound from the start.', 'reduce adds up the sorted copy.', 'Infinity would also work, but then nothing can be pruned until the first leaf.', 'Seeding a branch-and-bound search with a known feasible answer.'),
      N(5, 'Declares assign(i): place job order[i] and all later ones.', 'One call decides one job; depth equals the number of jobs.', 'i indexes the sorted copy.', 'An explicit stack would need manual undo records.', 'Recursive bucket filling.'),
      N(6, 'Checks whether every job has been placed.', 'A complete assignment that got this far beats the old best on every worker.', 'Compares i with the number of jobs.', 'Scoring partial assignments is what the pruning test already does.', 'The leaf test of branch and bound.'),
      N(7, 'Records the busiest worker\'s total as the new best when smaller.', 'Every total here is below best (the pruning test made sure), so this improves it.', 'Math.max over loads, then Math.min with best.', 'Plain best = Math.max(...loads) would also be right here, but min is the safer habit.', 'Updating the bound in branch and bound.'),
      N(8, 'Returns from a complete assignment.', 'Nothing is left to place.', 'A bare return; the caller undoes its choice.', 'Continuing would read past the end of order.', 'Ending a leaf call.'),
      N(10, 'Tries each worker w for the current job.', 'The job could go to any worker that passes the tests below.', 'w runs from 0 to k − 1.', 'Trying the least-loaded worker first is another common ordering.', 'The branching loop of a bucket search.'),
      N(11, 'Checks whether this job would bring worker w up to the best time or beyond.', 'Such a branch can never finish strictly earlier than the best already found.', 'Compares the would-be total with best.', 'Testing only at the leaves (the brute force) explores every hopeless branch to the end.', 'The bound test of branch and bound.'),
      N(12, 'Skips worker w for this job.', 'The test above showed this branch cannot improve the answer.', 'continue moves straight to the next worker.', 'A break would be wrong: a later worker may have a smaller total.', 'Pruning one branch while keeping its siblings.'),
      N(14, 'Hands the current job to worker w.', 'Deeper calls must see the new total.', 'Adds order[i] to loads[w] in place.', 'Copying loads per call avoids the undo at the price of an array per call.', 'The "choose" step of backtracking.'),
      N(15, 'Places the remaining jobs with this choice fixed.', 'All assignments that start this way are explored before the next worker.', 'A recursive call for the next job.', 'An explicit stack would do the same.', 'The "explore" step of backtracking.'),
      N(16, 'Takes the job back from worker w.', 'The next worker must be tried from the loads before this choice.', 'Subtracts order[i] from loads[w].', 'Forgetting this leaves the job counted twice.', 'The "unchoose" step of backtracking.'),
      N(17, 'Checks whether worker w is empty again after the undo.', 'If w was empty, every later empty worker gives the same split with names swapped.', 'Compares loads[w] with 0.', 'Remembering the set of totals already tried is a stronger but costlier version.', 'Breaking symmetry between identical buckets.'),
      N(18, 'Stops trying further workers for this job.', 'The remaining empty workers would only repeat the branch just explored.', 'break leaves the for loop.', 'continue would explore the same splits again under other worker numbers.', 'Cutting symmetric branches.'),
      N(22, 'Starts the search with the longest job and every worker empty.', 'Every assignment grows from this call.', 'assign(0) explores the pruned tree.', 'Nothing simpler starts the recursion.', 'The first call of a recursive search.'),
      N(23, 'Returns the best finishing time.', 'Every branch was either explored or proved unable to beat best.', 'best was lowered each time a better assignment was completed.', 'Returning the split would need a copy saved on each improvement.', 'The end of branch and bound.'),
    ],
    complexity: { time: 'O(kⁿ · k)', space: 'O(n + k)', reason: 'In the worst case the bound and the symmetry test cut nothing, so the bound is the same as the brute force; in practice they remove most branches. The recursion is n deep.' },
  },
  optimal: {
    name: 'Dynamic programming over subsets of jobs',
    idea: 'Write a set of jobs as a bitmask. sum[mask] is the time of those jobs together. With w workers, the best finishing time for a set is found by letting the newest worker take some part sub of the set and the other w − 1 workers the rest: the larger of sum[sub] and the best for the rest. Build this for 1, 2, … k workers.',
    watch: ['n', 'full', 'w', 'mask', 'sub', 'low', 'cand', 'sum', 'prev', 'cur'],
    pic(v, input) {
      const marks: Record<string, number> = {};
      if (typeof v['mask'] === 'number' && v['mask'] > 0) marks['mask'] = v['mask'];
      if (typeof v['sub'] === 'number' && v['sub'] > 0) marks['sub'] = v['sub'];
      if (Array.isArray(v['cur']) && v['cur'].length > 0) return arrayViz(v['cur'] as number[], { marks, highlight: Object.values(marks) });
      if (Array.isArray(v['sum'])) return arrayViz(v['sum'] as number[], { marks, highlight: Object.values(marks) });
      return arrayViz(input.jobs);
    },
    listing: `function solve({ jobs, k }) {
  const n = jobs.length;
  const full = (1 << n) - 1;
  const sum = new Array(full + 1).fill(0);
  let mask = 0;
  let sub = 0;
  let low = 0;
  let cand = 0;
  let w = 2;
  let prev = [];
  let cur = [];
  for (mask = 1; mask <= full; mask++) {
    low = mask & -mask;
    sum[mask] = sum[mask ^ low] + jobs[31 - Math.clz32(low)];
  }
  prev = sum.slice();
  for (w = 2; w <= k; w++) {
    cur = new Array(full + 1).fill(0);
    for (mask = 1; mask <= full; mask++) {
      cur[mask] = prev[mask];
      for (sub = mask; sub > 0; sub = (sub - 1) & mask) {
        cand = Math.max(prev[mask ^ sub], sum[sub]);
        if (cand < cur[mask]) {
          cur[mask] = cand;
        }
      }
    }
    prev = cur;
  }
  return prev[full];
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of jobs.', 'Sets of jobs will be bitmasks of n bits.', 'Reads the length of jobs once.', 'Writing jobs.length everywhere works but is noisier.', 'Naming the size before building bitmask tables.'),
      N(3, 'Sets full, the mask with all n bits on: every job.', 'The answer is the best time for the set of all jobs.', '1 << n is 2ⁿ; one less has the lowest n bits set.', 'Building the mask with a loop of ORs gives the same number.', 'Subset DP over n items.'),
      N(4, 'Creates sum, one slot per set of jobs.', 'A worker given a set of jobs is busy for exactly its total time.', 'An array of 2ⁿ zeros; sum[0] = 0 is the empty set.', 'Adding the jobs of a set every time it is needed would repeat work 3ⁿ times.', 'Precomputing a value for every subset.'),
      N(5, 'Declares mask, the set of jobs being worked on.', 'Declaring it before the loops keeps it visible on every step.', 'A number whose bits say which jobs are in the set.', 'A let inside each for would hide it outside that loop.', 'Loops over bitmask sets of items.'),
      N(6, 'Declares sub, the part of mask given to the newest worker.', 'The DP tries every way to split mask into sub and the rest.', 'A bitmask that will always be a subset of mask.', 'Choosing sub as a list of indices would need a nested loop of its own.', 'Enumerating submasks.'),
      N(7, 'Declares low, the lowest job in a set.', 'Removing one job from a set gives a smaller set whose sum is already known.', 'Will hold a single bit.', 'Removing the highest job instead works the same.', 'Building subset sums one bit at a time.'),
      N(8, 'Declares cand, the finishing time of one split.', 'Each split is scored and compared with the best for that set.', 'A number set inside the innermost loop.', 'Computing it inside the if would repeat the max.', 'Holding a candidate before judging it.'),
      N(9, 'Declares w, the number of workers allowed so far.', 'The table is built for 1 worker, then 2, up to k.', 'Starts at 2 because the 1-worker table is just sum.', 'A let inside the for would hide it on other lines.', 'Layered DP: one layer per extra resource.'),
      N(10, 'Declares prev, the table for one worker fewer.', 'Each new layer reads the previous one.', 'Starts empty; filled before the layer loop.', 'A full 2-D table k × 2ⁿ also works but keeps layers no longer needed.', 'Rolling arrays in layered DP.'),
      N(11, 'Declares cur, the table being built for w workers.', 'cur[mask] becomes the best finishing time for set mask with w workers.', 'Starts empty; rebuilt for every w.', 'Writing into prev in place would read values already overwritten.', 'Rolling arrays in layered DP.'),
      N(12, 'Visits every non-empty set of jobs, smallest number first.', 'Each set\'s sum is built from a smaller number, which is filled already.', 'mask runs from 1 to full.', 'Looping over each mask\'s bits costs n per set instead of one step.', 'Filling a subset table in increasing order.'),
      N(13, 'Isolates the lowest job in the set.', 'Taking it out leaves a smaller set whose sum is known.', 'mask & −mask keeps only the lowest set bit (two\'s complement).', 'A loop scanning bits from 0 finds the same bit more slowly.', 'The lowbit trick from Fenwick trees and subset DP.'),
      N(14, 'Sets sum[mask] to the smaller set\'s sum plus that job\'s time.', 'A set\'s total is its lowest job plus the rest.', 'mask ^ low removes the bit; 31 − clz32(low) turns the bit into its job index.', 'Math.log2(low) gives the index too but uses floating point.', 'Building every subset sum in O(1) each.'),
      N(16, 'Starts prev as the one-worker table: a lone worker takes the whole set.', 'With one worker, the finishing time of a set is its sum.', 'prev becomes a fresh copy of sum.', 'Using sum itself would work if never written, but a copy is clearer.', 'The base layer of a layered DP.'),
      N(17, 'Adds one worker at a time, from 2 up to k.', 'The table for w workers is built from the table for w − 1.', 'w counts the workers available.', 'Recursion with memo on (w, mask) visits the same states in another order.', 'The outer loop of a layered DP.'),
      N(18, 'Creates a fresh table cur for w workers.', 'prev must stay unchanged while cur is filled from it.', 'An array of 2ⁿ zeros; cur[0] = 0 (no jobs, no time).', 'Reusing one array would mix two layers.', 'Rolling arrays between DP layers.'),
      N(19, 'Visits every non-empty set of jobs.', 'Each set needs its best finishing time with w workers.', 'mask from 1 to full.', 'Only full is needed at the last layer, but earlier layers need every set.', 'Filling one layer of a subset DP.'),
      N(20, 'Starts with the split where the new worker gets nothing.', 'Then the others do everything, as in the previous layer.', 'cur[mask] begins as prev[mask].', 'Starting at Infinity would need the empty part tried in the loop.', 'Seeding a minimum with a known option.'),
      N(21, 'Tries every non-empty part sub of mask for the new worker.', 'Every split of the set between the new worker and the rest is a candidate.', '(sub − 1) & mask steps to the next smaller subset of mask; it ends at 0.', 'Looping over all 2ⁿ numbers and testing which are subsets wastes most passes.', 'Enumerating submasks: 3ⁿ pairs in total.'),
      N(22, 'Scores the split: the new worker\'s time or the others\' best, whichever is larger.', 'Everyone works at once, so the slower side decides when the set is done.', 'Math.max of sum[sub] and prev[mask ^ sub].', 'Adding the two would model one worker doing both, which is wrong.', 'Min–max recurrences in partition DP.'),
      N(23, 'Checks whether this split beats the best found for mask.', 'Only a smaller finishing time is an improvement.', 'Compares cand with cur[mask].', 'Math.min in one line works the same.', 'Keeping a running minimum per state.'),
      N(24, 'Records the better finishing time for mask.', 'This split is the best seen for this set.', 'Overwrites cur[mask].', 'Remembering sub here would allow rebuilding the actual split.', 'Updating a DP cell.'),
      N(28, 'Makes the w-worker table the base for the next layer.', 'The next w reads this table as "one worker fewer".', 'prev now points at cur; the next pass creates a new cur.', 'Copying is not needed because cur is replaced, not changed, next time.', 'Rolling a DP layer forward.'),
      N(30, 'Returns the best finishing time for all jobs with k workers.', 'prev is the k-worker table and full is the set of every job.', 'Reads the single cell prev[full].', 'Returning the whole table would answer every subset too.', 'Reading the answer from the last DP layer.'),
    ],
    complexity: { time: 'O(k · 3ⁿ)', space: 'O(2ⁿ)', reason: 'Each layer pairs every set with each of its subsets, 3ⁿ pairs in all, for k − 1 layers; sum, prev and cur each hold 2ⁿ numbers.' },
  },
  teaching: {
    statement: 'A batch of jobs must be shared among k workers. Each job takes a known time and goes to exactly one worker; a worker does their jobs one after another, so their working time is the sum of their jobs. All workers start together. Split the jobs so the busiest worker finishes as early as possible, and return that finishing time.',
    inputFormat: 'jobs: a list of positive whole numbers (the time of each job). k: the number of workers, from 1 up to the number of jobs.',
    outputFormat: 'One number: the smallest possible working time of the busiest worker.',
    intuition: 'Only the busiest worker matters, so this is "split a list into k groups minimising the largest group sum" with any grouping allowed. With few jobs, either search the assignments cleverly (big jobs first, cut branches that cannot win) or tabulate every subset of jobs as a bitmask and combine subsets worker by worker.',
    bruteForce: 'Recursively give each job to each worker: kⁿ assignments, each scored by its largest total. O(kⁿ · k) time.',
    optimal: 'Subset DP: sum of every set of jobs, then for w = 2..k the best time for each set is the minimum over its subsets sub of max(sum[sub], best with w − 1 workers for the rest). O(k · 3ⁿ) time, O(2ⁿ) memory. The pruned backtracking is the usual interview answer and is often faster in practice.',
    edgeCases: ['k = 1: one worker does everything, so the answer is the sum of all jobs.', 'k equals the number of jobs: each worker can take one job, so the answer is the longest job.', 'One job and one worker (the smallest case): the answer is that job\'s time.', 'Several equal jobs: many splits tie, and the symmetry test avoids repeating them.'],
    mistakes: ['Greedy "give the next job to the least-loaded worker" is not always optimal (for example 3, 3, 2, 2, 2 with two workers).', 'Forgetting to undo loads[w] after the recursive call.', 'Pruning with > best instead of >= best, which keeps exploring ties that cannot improve the answer.', 'Adding sum[sub] and the rest in the DP instead of taking the larger of the two.'],
    hints: ['The answer is at least the longest job and at most the sum of all jobs.', 'If two workers are both still empty, does it matter which of them gets the next job?', 'With at most 12 jobs, can you afford a table indexed by every subset of jobs?'],
    interview: 'Start with the kⁿ backtracking, then add the two prunings (bound by the best answer, skip repeated empty workers) and sort jobs longest first. Mention the subset DP for its guaranteed O(k · 3ⁿ) bound, and binary search on the answer with a feasibility check as another accepted route.',
  },
  examples: [
    { name: 'Two workers, an uneven best split', raw: { jobs: '7, 2, 5, 4, 3', k: '2' }, why: 'Total 21 cannot be halved exactly; the best is 11 (7 + 4 against 2 + 5 + 3). Shows pruning, skipping an empty worker, and many DP splits.' },
    { name: 'The longest job decides', raw: { jobs: '8, 1, 1, 3, 5', k: '3' }, why: 'One job (8) is longer than any fair share, so the answer is 8 and the other jobs fit around it.' },
    { name: 'One worker does everything', raw: { jobs: '4, 2, 3', k: '1' }, why: 'k = 1: the answer is the sum, 9. The DP never enters its worker loop and the pruned search never reaches a leaf.' },
    { name: 'Smallest case', raw: { jobs: '9', k: '1' }, why: 'One job, one worker: the answer is 9.' },
    { name: 'Equal jobs, one each', raw: { jobs: '6, 6, 6', k: '3' }, why: 'k equals the number of jobs and all are equal; the answer is 6 and most branches are symmetric repeats.' },
  ],
  generate(rand) {
    const n = rand() < 0.1 ? 5 : randInt(rand, 1, rand() < 0.25 ? 4 : 3);
    const k = randInt(rand, 1, Math.min(3, n));
    const hi = rand() < 0.5 ? 10 : 1000;
    const jobs = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { jobs: jobs.join(', '), k: S(k) };
  },
});
