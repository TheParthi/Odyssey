import type { Parsed } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly jobs: number[];
  readonly workers: number[];
}

const MAX_N = 4;
const MAX_V = 40;

const header = solveNote(
  'returns the fewest days needed when each worker takes exactly one job and all work in parallel',
  'jobs (work each job needs) and workers (work each worker does per day)',
  'A plain function is enough: two lists in, one number out.',
  'Pairing tasks with machines or people of different speeds so the slowest pair finishes soonest.',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const ceilDiv = (a: number, b: number): number => Math.floor((a + b - 1) / b);

export const findMinimumTimeToFinishAllJobsII = problem<In, number>({
  id: 'find-minimum-time-to-finish-all-jobs-ii',
  title: 'Find Minimum Time to Finish All Jobs II',
  source: restCredit(735, 'Find Minimum Time to Finish All Jobs II', [
    tufPage('find-minimum-time-to-finish-all-jobs-ii', 'Find Minimum Time to Finish All Jobs II'),
    doocs(2323, 'Find Minimum Time to Finish All Jobs II'),
    leetcode('find-minimum-time-to-finish-all-jobs-ii', 2323, 'Find Minimum Time to Finish All Jobs II'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0735'],
  fields: [
    { name: 'jobs', label: 'Job sizes', hint: `1 to ${S(MAX_N)} whole numbers from 1 to ${S(MAX_V)}, separated by commas.` },
    { name: 'workers', label: 'Worker speeds', hint: `As many numbers as jobs, each from 1 to ${S(MAX_V)}: work done per day.` },
  ],
  limits: `1 to ${S(MAX_N)} jobs and the same number of workers, each value from 1 to ${S(MAX_V)}. (The original allows 100,000 of each with values up to 100,000; four keeps all 24 assignments of the brute force inside the step budget.)`,
  parse(raw): Parsed<In> {
    const j = intList(raw['jobs'], 'jobs', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!j.ok) return j;
    const w = intList(raw['workers'], 'workers', { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
    if (!w.ok) return w;
    if (w.input.length !== j.input.length) return err('workers', `There are ${S(j.input.length)} jobs but ${S(w.input.length)} workers; each worker takes exactly one job, so the counts must match.`);
    return { ok: true, input: { jobs: j.input, workers: w.input } };
  },
  oracle({ jobs, workers }) {
    const n = jobs.length;
    let best = Number.POSITIVE_INFINITY;
    const perm = workers.map((_, k) => k);
    const visit = (from: number): void => {
      if (from === n) {
        best = Math.min(best, Math.max(...jobs.map((x, k) => ceilDiv(x, workers[perm[k]!]!))));
        return;
      }
      for (let k = from; k < n; k++) {
        [perm[from], perm[k]] = [perm[k]!, perm[from]!];
        visit(from + 1);
        [perm[from], perm[k]] = [perm[k]!, perm[from]!];
      }
    };
    visit(0);
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const sorted = Array.isArray(v['a']);
    const js = sorted ? nums(v['a']) : input.jobs;
    const ws = sorted && Array.isArray(v['b']) ? nums(v['b']) : input.workers;
    const n = input.jobs.length;
    const used = Array.isArray(v['used']) ? (v['used'] as unknown[]) : [];
    const cells = [js.map(S), ws.map(S)];
    const tones = [js.map(() => 'plain' as const), ws.map((_, k) => (used[k] === true ? ('muted' as const) : ('plain' as const)))] as Array<Array<'plain' | 'on' | 'muted' | 'done'>>;
    let current: [number, number] | null = null;
    if (sorted && typeof v['i'] === 'number' && v['i'] < n) {
      tones[0]![v['i']] = 'on';
      tones[1]![v['i']] = 'on';
      current = [0, v['i']];
    } else if (!sorted && typeof v['k'] === 'number' && v['k'] < n) {
      tones[0]![v['k']] = 'on';
      current = [0, v['k']];
      if (typeof v['w'] === 'number' && v['w'] < n) tones[1]![v['w']] = 'on';
    }
    return gridViz(cells, { tones, current, rowLabels: [sorted ? 'job (sorted)' : 'job', sorted ? 'worker (sorted)' : 'worker'], depsLabel: 'greyed workers are already taken' });
  },
  brute: {
    name: 'Try every one-to-one assignment',
    idea: 'Give job 0 to each free worker in turn, then job 1 to each worker still free, and so on. Each complete assignment finishes when its slowest pair does: the largest rounded-up jobs[k] / workers[w]. Keep the smallest such finish over all n! assignments.',
    watch: ['k', 'w', 'worst', 'used', 'best'],
    listing: `function solve({ jobs, workers }) {
  const n = jobs.length;
  const used = new Array(n).fill(false);
  let best = Infinity;
  function assign(k, worst) {
    if (k === n) {
      best = Math.min(best, worst);
      return;
    }
    for (let w = 0; w < n; w++) {
      if (!used[w]) {
        used[w] = true;
        assign(k + 1, Math.max(worst, Math.ceil(jobs[k] / workers[w])));
        used[w] = false;
      }
    }
  }
  assign(0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of jobs and of workers.', 'Each worker gets exactly one job, so the two counts are equal.', 'jobs.length is read once.', 'Reading jobs.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Creates used, marking which workers already have a job.', 'A worker may take only one job, so taken workers must be skipped.', 'An array of n false values; true means taken.', 'A bitmask number would do the same in less memory.', 'Backtracking over permutations.'),
      N(4, 'Starts best at Infinity, above any real number of days.', 'The first complete assignment always replaces it.', 'Infinity is larger than every finite day count.', 'Starting from one known assignment would need it computed first.', 'A running minimum with a sentinel start.'),
      N(5, 'Declares assign, which hands job k to some free worker.', 'worst carries the slowest pair so far on this path.', 'Each call places one job, then recurses for the next.', 'Generating all permutations first and scoring them later uses more memory.', 'Recursive permutation search.'),
      N(6, 'Checks whether every job has a worker.', 'Then the assignment is complete and can be scored.', 'k counts how many jobs are placed.', 'Checking the used array instead would loop over it each time.', 'Base case of a permutation search.'),
      N(7, 'Keeps the better of best and this assignment\'s finish.', 'All workers run in parallel, so an assignment ends with its slowest pair.', 'Math.min of the old best and worst.', 'Storing every finish and taking the minimum later costs memory.', 'Updating a running minimum at a leaf.'),
      N(8, 'Ends this complete assignment.', 'There is no job left to place.', 'A bare return goes back to the caller.', 'Falling through would loop over workers with no job to give.', 'Leaving a recursion at its base case.'),
      N(10, 'Tries every worker w for job k.', 'Any free worker might be the right one for this job.', 'w runs over all worker indices.', 'Only trying the fastest free worker is a greedy guess this search does not make.', 'Branching in a permutation search.'),
      N(11, 'Checks whether worker w is still free.', 'Each worker takes exactly one job.', 'used[w] is false for a free worker.', 'Removing workers from a list would also work, with more copying.', 'Skipping taken items in backtracking.'),
      N(12, 'Marks worker w as taken.', 'Deeper calls must not give w a second job.', 'Sets used[w] to true.', 'Passing a new used array per call avoids the undo but copies it.', 'Choosing in backtracking.'),
      N(13, 'Places the next job, carrying the slowest pair so far.', 'Worker w needs jobs[k] / workers[w] days, rounded up to whole days.', 'Math.ceil rounds up; Math.max keeps the slowest pair on this path.', 'Floor division would undercount a part-finished last day.', 'Carrying a running maximum down a recursion.'),
      N(14, 'Frees worker w again.', 'The next branch tries a different worker for job k.', 'Sets used[w] back to false.', 'Forgetting this leaves workers wrongly taken in later branches.', 'Undoing a choice in backtracking.'),
      N(18, 'Starts with job 0 and no days used yet.', 'The search places the jobs one by one from the first.', 'worst starts at 0, below any real day count.', 'Starting worst at 1 would also be safe, since every job needs at least one day.', 'Launching a recursive search.'),
      N(19, 'Returns the fewest days over all assignments.', 'Every one-to-one assignment has been tried.', 'best holds the smallest finish.', 'Returning the assignment too would need it recorded at the leaf.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'There are n! one-to-one assignments, and each level of the search loops over n workers; the recursion is n deep with an n-entry used array.' },
  },
  optimal: {
    name: 'Sort both, pair by rank',
    idea: 'Give the biggest job to the fastest worker, the second biggest to the second fastest, and so on: sort both lists and pair them by position. Swapping any two pairs out of this order can only make the slower of them slower, so the answer is the largest rounded-up jobs[i] / workers[i] after sorting.',
    watch: ['a', 'b', 'i', 'days'],
    listing: `function solve({ jobs, workers }) {
  const a = jobs.slice().sort((x, y) => x - y);
  const b = workers.slice().sort((x, y) => x - y);
  let days = 0;
  let i = 0;
  for (i = 0; i < a.length; i++) {
    days = Math.max(days, Math.ceil(a[i] / b[i]));
  }
  return days;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the job sizes, smallest first.', 'Sorted, the k-th smallest job can be matched with the k-th slowest worker.', 'slice copies; sort with x - y orders numbers by value.', 'Sorting jobs itself would change the caller\'s data.', 'Matching two lists by rank.'),
      N(3, 'Makes a sorted copy of the worker speeds, slowest first.', 'Pairing equal ranks gives big jobs to fast workers.', 'Same copy-and-sort as for the jobs.', 'Sorting one list ascending and the other descending would pair them the wrong way.', 'Matching two lists by rank.'),
      N(4, 'Starts days at 0, the finish time so far.', 'The answer is the slowest pair, so a running maximum is kept.', 'Every pair needs at least one day, so 0 is always replaced.', 'Starting at 1 would also work since jobs are at least 1.', 'A running maximum.'),
      N(5, 'Declares i, the rank being paired.', 'Declared up front so the panel shows it throughout.', 'The for loop sets it from 0.', 'Declaring it in the for header is tidier in real code.', 'Loop counters shown in a trace.'),
      N(6, 'Walks the ranks from smallest to largest.', 'Each rank forms one job–worker pair.', 'i runs over every index of the sorted copies.', 'Zipping the arrays first would add an extra list.', 'Walking two sorted lists in step.'),
      N(7, 'Keeps the larger of days and this pair\'s day count.', 'All pairs work at once, so the slowest pair decides the finish.', 'Math.ceil rounds the division up to whole days; Math.max keeps the slowest.', 'Floor division would miss a last, partly used day.', 'Bottleneck of parallel work.'),
      N(9, 'Returns the number of days the slowest pair needs.', 'With the rank pairing, no other assignment finishes sooner.', 'days holds the maximum over all pairs.', 'Returning the sum would answer a different question (one worker doing all).', 'The end of a sort-and-pair greedy.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting both lists costs O(n log n); the pairing pass is O(n). The two sorted copies take O(n) memory (O(log n) if both are sorted in place, as the reference solution does).' },
  },
  teaching: {
    statement: 'There are n jobs and n workers. Job i needs jobs[i] units of work; worker j can do workers[j] units per day. Each worker takes exactly one job and each job goes to one worker, and all work at the same time. Find the fewest whole days until every job is done.',
    inputFormat: 'jobs: n positive whole numbers (work needed). workers: n positive whole numbers (work per day). The two lists have the same length.',
    outputFormat: 'One whole number: the fewest days needed for every job to be finished.',
    intuition: 'Everyone works in parallel, so the finish is set by the slowest pair. To keep that pair fast, the biggest job should go to the fastest worker, the next biggest to the next fastest, and so on. If a bigger job sat with a slower worker than a smaller job, swapping them never makes the slower pair worse.',
    bruteForce: 'Try all n! one-to-one assignments, compute each one\'s slowest pair, and keep the smallest: O(n! · n).',
    optimal: 'Sort jobs and workers the same way and pair by position; the answer is the largest rounded-up job / speed: O(n log n).',
    edgeCases: ['One job and one worker → just the rounded-up division.', 'A job smaller than the worker\'s speed still takes a whole day.', 'A job that divides evenly needs no extra day: 12 work at 4 per day is exactly 3.', 'Repeated sizes or speeds: any order among equals gives the same answer.'],
    mistakes: ['Pairing the biggest job with the slowest worker (sorting in opposite directions).', 'Using plain division or floor instead of rounding up to whole days.', 'Adding up the days instead of taking the maximum, as if the workers took turns.'],
    hints: ['All workers run at the same time. Which single pair decides when everything is finished?', 'If a big job is with a slow worker and a small job with a fast one, what happens when you swap them?'],
    interview: 'State the exchange argument: any crossed pairing can be uncrossed without raising the maximum. Then sort and pair. Mention ceiling division with integers, (a + b - 1) / b, to avoid floating point for large values.',
  },
  examples: [
    { name: 'Rank pairing beats the given order', raw: { jobs: '9, 2, 14', workers: '5, 7, 1' }, why: 'Paired as given, the 14 sits with speed 1 and takes 14 days. Sorted, 14 goes to speed 7 (2 days), 9 to 5 (2 days), 2 to 1 (2 days): the answer is 2.' },
    { name: 'One job, one worker', raw: { jobs: '7', workers: '3' }, why: 'The smallest case: 7 work at 3 per day needs 3 days, since the last day is part-used.' },
    { name: 'Exact divisions add no day', raw: { jobs: '8, 15, 6', workers: '3, 5, 2' }, why: 'Sorted pairs 6→2, 8→3 and 15→5 need 3, 3 (8 / 3 rounded up) and exactly 3 days, so the answer is 3, not 4.' },
    { name: 'Slow workers, small jobs', raw: { jobs: '1, 1, 2, 3', workers: '2, 1, 1, 1' }, why: 'The fast worker takes the 3 (2 days) and every other pair needs at most 2 days: answer 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 10 : MAX_V;
    const row = (): string => Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ');
    return { jobs: row(), workers: row() };
  },
});
