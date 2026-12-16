import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly tasks: number[][];
}

const header = solveNote(
  'returns the largest total reward of one non-empty block of consecutive tasks run from time 0',
  'tasks, a list of [duration, deadline] pairs',
  'A plain function; the pairs are read in place and never changed.',
  'Choosing which stretch of a fixed job queue to run when lateness costs and earliness pays.',
);

function parseTasks(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return err('tasks', 'Enter at least one task as "duration deadline", tasks separated by semicolons.');
  const parts = text.split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > 8) return err('tasks', `${S(parts.length)} tasks is over the limit of 8.`);
  const out: number[][] = [];
  for (const p of parts) {
    const xs = p.split(/[\s,]+/).filter((x) => x.length > 0);
    if (xs.length !== 2 || !xs.every((x) => /^\d+$/.test(x))) return err('tasks', `"${p}" is not two whole numbers "duration deadline".`);
    const d = Number(xs[0]);
    const dl = Number(xs[1]);
    if (d < 1 || d > 30 || dl < 1 || dl > 60) return err('tasks', `"${p}": duration must be 1–30 and deadline 1–60.`);
    out.push([d, dl]);
  }
  return { ok: true, input: out };
}

export const maximumTotalRewardFromAContiguousTaskBlock = problem<In, number>({
  id: 'maximum-total-reward-from-a-contiguous-task-block',
  title: 'Maximum Total Reward from a Contiguous Task Block',
  source: restCredit(1171, 'Maximum Total Reward from a Contiguous Task Block', [
    page('TakeUForward practice page: "Maximum Total Reward from a Contiguous Task Block"', 'https://takeuforward.org/practice/dsa/maximum-total-reward-from-a-contiguous-task-block'),
  ]),
  family: 'array',
  catalogueIds: ['t1171'],
  fields: [{ name: 'tasks', label: 'Tasks (duration deadline; ...)', hint: 'Pairs "duration deadline" separated by semicolons, e.g. 2 9; 1 4. Durations 1–30, deadlines 1–60, 1 to 8 tasks.' }],
  limits: '1–8 tasks, durations 1–30, deadlines 1–60. (The original allows 200,000 tasks with values up to 10^6, so its answer needs 64-bit integers; eight tasks keep every block visible.)',
  parse(raw): Parsed<In> {
    const t = parseTasks(raw['tasks']);
    if (!t.ok) return t;
    return { ok: true, input: { tasks: t.input } };
  },
  oracle({ tasks }) {
    let best = -Infinity;
    for (let l = 0; l < tasks.length; l++)
      for (let r = l; r < tasks.length; r++) {
        let total = 0;
        for (let k = l; k <= r; k++) {
          const [d, dl] = tasks[k] ?? [0, 0];
          total += (dl ?? 0) - (d ?? 0) * (r - k + 1);
        }
        best = Math.max(best, total);
      }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const durations = input.tasks.map((t) => t[0] ?? 0);
    if (Array.isArray(v['ms']) && Array.isArray(v['cs'])) {
      const ms = v['ms'] as number[];
      const cs = v['cs'] as number[];
      const head = typeof v['head'] === 'number' ? v['head'] : 0;
      const rows = ms.map((m, k): readonly [string, string] => [`line ${S(k)}${k === head ? ' (head)' : ''}`, `${S(m)}·r + ${S(cs[k] ?? 0)}`]);
      const r = typeof v['r'] === 'number' && v['r'] <= input.tasks.length ? v['r'] - 1 : null;
      return hashViz(durations, rows.slice(Math.min(head, rows.length)), r, null);
    }
    const marks: Record<string, number> = {};
    if (typeof v['l'] === 'number' && v['l'] < durations.length) marks['l'] = v['l'];
    if (typeof v['r'] === 'number' && v['r'] < durations.length) marks['r'] = v['r'];
    const range: readonly [number, number] | null = marks['l'] !== undefined && marks['r'] !== undefined ? [marks['l'], marks['r']] : null;
    return arrayViz(durations, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Grow every block from every start',
    idea: 'Fix the first task l of the block, then add tasks one by one to the right. The new task finishes at the running time, and earlier tasks keep their finishing times, so the block total grows by deadline - time each step. Every start and end is tried: O(n²).',
    watch: ['best', 'l', 'time', 'total', 'r'],
    listing: `function solve({ tasks }) {
  let best = -Infinity;
  for (let l = 0; l < tasks.length; l++) {
    let time = 0;
    let total = 0;
    for (let r = l; r < tasks.length; r++) {
      time += tasks[r][0];
      total += tasks[r][1] - time;
      best = Math.max(best, total);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at minus infinity.', 'Rewards can be negative and the block must be non-empty, so 0 is not a safe start.', 'Any real block total replaces -Infinity.', 'Starting at 0 would wrongly answer 0 when every block loses.', 'A running maximum where the answer may be negative.'),
      N(3, 'Picks the first task l of the block.', 'Every task can start the chosen block.', 'l runs over every index.', 'Fixing the last task instead also works and is what the fast version does.', 'The outer loop over subarray starts.'),
      N(4, 'Resets the clock to 0 for this block.', 'The chosen block always starts running at time 0.', 'time will hold the finishing time of the latest task.', 'Prefix sums of durations would give the same times without a reset.', 'Restarting a running sum for a new subarray start.'),
      N(5, 'Resets the block total to 0.', 'No task of this block has run yet.', 'total will hold the sum of rewards of tasks l..r.', 'Recomputing the total for each r from scratch would cost O(n) more.', 'Restarting an accumulator per subarray start.'),
      N(6, 'Extends the block to end at task r.', 'Each end gives a different candidate block.', 'r runs from l to the last task.', 'Stopping early when the total drops is wrong: a later task can pay it back.', 'The inner loop over subarray ends.'),
      N(7, 'Moves the clock past task r\'s duration.', 'Task r finishes after everything before it in the block.', 'time grows by tasks[r][0].', 'Storing all finishing times is not needed; only the latest is used.', 'Running sum of durations.'),
      N(8, 'Adds task r\'s reward, deadline minus finishing time.', 'Adding a task at the end does not move the earlier tasks, so only its own reward is new.', 'total grows by tasks[r][1] - time.', 'Recomputing all rewards would give the same total in O(n).', 'Extending a subarray total incrementally.'),
      N(9, 'Keeps the best block total seen.', 'Every (l, r) block is a valid choice.', 'Math.max of best and total.', 'Remembering l and r too would let you print the block.', 'Updating a running maximum.'),
      N(12, 'Returns the best block total.', 'All n(n + 1)/2 blocks have been scored.', 'best is a real total, since n is at least 1.', 'Returning the block bounds is a different output.', 'The end of an exhaustive subarray search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit each of the n(n + 1)/2 blocks once with O(1) work each; only a few numbers are kept.' },
  },
  optimal: {
    name: 'Prefix sums and a convex hull of lines',
    idea: 'With prefix durations D, prefix sums of those SD, and prefix deadlines DL, the block after task p up to task r is worth DL[r] - SD[r] + (D[p]·r + SD[p] - DL[p] - p·D[p]). For each p that is a line in r with slope D[p]; slopes grow with p and queries r grow too, so a monotone convex hull answers each r in amortised O(1).',
    watch: ['ms', 'cs', 'head', 'D', 'SD', 'DL', 'best', 'r', 'm', 'c'],
    listing: `function solve({ tasks }) {
  const ms = [0];
  const cs = [0];
  let head = 0;
  let D = 0;
  let SD = 0;
  let DL = 0;
  let best = -Infinity;
  for (let r = 1; r <= tasks.length; r++) {
    D += tasks[r - 1][0];
    SD += D;
    DL += tasks[r - 1][1];
    while (head + 1 < ms.length && ms[head + 1] * r + cs[head + 1] >= ms[head] * r + cs[head]) {
      head++;
    }
    best = Math.max(best, DL - SD + ms[head] * r + cs[head]);
    const m = D;
    const c = SD - DL - r * D;
    while (ms.length - head >= 2 && (cs[ms.length - 2] - c) * (ms[ms.length - 1] - ms[ms.length - 2]) <= (cs[ms.length - 2] - cs[ms.length - 1]) * (m - ms[ms.length - 2])) {
      ms.pop();
      cs.pop();
    }
    ms.push(m);
    cs.push(c);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the list of line slopes with the line for p = 0, slope 0.', 'p = 0 means the block starts at the first task; D[0] is 0.', 'ms[k] is the slope of the k-th line kept on the hull.', 'An array of {m, c} objects works too; two arrays keep each line on one row.', 'Initialising a convex hull trick structure.'),
      N(3, 'Starts the list of intercepts with 0 for p = 0.', 'For p = 0 every prefix is empty, so SD - DL - 0·D is 0.', 'cs[k] matches ms[k].', 'Storing p and recomputing c later would need the prefix arrays kept.', 'Initialising a convex hull trick structure.'),
      N(4, 'Points head at the first useful line.', 'Lines before head can never win again because queries only move right.', 'head only grows.', 'A binary search per query would also work, at O(log n) each.', 'The front pointer of a monotone hull.'),
      N(5, 'Starts the prefix duration D at 0.', 'D[r] is when task r would finish if the block started at task 1.', 'Updated once per task.', 'Building the whole prefix array first is the same with more memory.', 'Running prefix sum.'),
      N(6, 'Starts SD, the sum of the prefix durations, at 0.', 'Summing finishing times of a block needs the sum of D values.', 'SD grows by D each step.', 'A second prefix array would hold the same values.', 'A prefix sum of prefix sums.'),
      N(7, 'Starts DL, the prefix sum of deadlines, at 0.', 'A block\'s deadlines add up to a difference of DL values.', 'DL grows by each deadline.', 'Keeping deadlines separate and adding later costs a loop.', 'Running prefix sum.'),
      N(8, 'Starts best at minus infinity.', 'The answer can be negative; the block must hold at least one task.', 'Replaced by the first block total.', 'Starting at 0 would invent an empty block that is not allowed.', 'A running maximum where the answer may be negative.'),
      N(9, 'Takes task r as the last task of the block (r counts from 1).', 'Each end is answered once using the lines for all starts before it.', 'r runs from 1 to n.', 'Running r from 0 would need off-by-one shifts in every formula.', 'Sweeping the right end with prefix sums.'),
      N(10, 'Adds task r\'s duration to D.', 'D now equals D[r], the finish time of task r from a block start at task 1.', 'Reads tasks[r - 1][0].', 'Indexing tasks from 1 would avoid the - 1 but needs a padded array.', 'Updating a prefix sum.'),
      N(11, 'Adds the new D to SD.', 'SD is now D[1] + ... + D[r].', 'Uses the D just updated.', 'Updating SD before D would add the wrong value.', 'A prefix sum of prefix sums.'),
      N(12, 'Adds task r\'s deadline to DL.', 'DL is now the sum of the first r deadlines.', 'Reads tasks[r - 1][1].', 'Storing deadlines minus something would mix two meanings in one number.', 'Updating a prefix sum.'),
      N(13, 'Checks whether the next line on the hull is at least as good at r.', 'Then the head line is beaten now and, since r only grows, forever.', 'Compares the two lines\' values at x = r.', 'Checking every line would make each query O(n).', 'The front-pop of a monotone convex hull query.'),
      N(14, 'Drops the head line.', 'It cannot be the best start for this or any later end.', 'head grows by one.', 'Physically removing it from the front would cost O(n) per shift.', 'Advancing the query pointer.'),
      N(16, 'Scores the best block ending at r and keeps the best overall.', 'DL - SD is fixed for r and the head line gives the best start.', 'Value = DL[r] - SD[r] + ms[head]·r + cs[head].', 'Looping over all starts here is the O(n²) brute force.', 'Answering a max-of-lines query.'),
      N(17, 'Takes slope m = D[r] for the line of start p = r.', 'Future ends r\' can start their block right after task r.', 'm is the current D.', 'Using p as the slope would give the wrong weight on r.', 'Building the line for a new candidate.'),
      N(18, 'Takes intercept c = SD[r] - DL[r] - r·D[r].', 'Together with m·r\' it rebuilds the start-dependent part of the block value.', 'Uses the current prefix values and r as p.', 'Storing p and recomputing later needs extra arrays.', 'Building the line for a new candidate.'),
      N(19, 'Checks whether the last hull line is made useless by the new one.', 'A middle line that is never the strict maximum only slows queries.', 'Compares crossing points with cross-multiplication, avoiding division.', 'Comparing with division risks rounding; slopes strictly grow, so the products are exact.', 'The back-pop of a convex hull with sorted slopes.'),
      N(20, 'Removes that useless line\'s slope.', 'It is covered by its neighbours everywhere.', 'pop drops the last slope.', 'Marking lines dead instead keeps them in the way of queries.', 'Maintaining an upper hull.'),
      N(21, 'Removes that useless line\'s intercept.', 'Slopes and intercepts must stay paired.', 'pop drops the last intercept.', 'One array of pairs would need only one pop.', 'Maintaining an upper hull.'),
      N(23, 'Adds the new line\'s slope to the hull.', 'It has the largest slope so far, so it belongs at the back.', 'push appends m at the back of ms.', 'Inserting by slope is not needed: slopes arrive sorted.', 'Appending to a monotone hull.'),
      N(24, 'Adds the new line\'s intercept.', 'Keeps cs aligned with ms.', 'push appends c at the back of cs.', 'Nothing else needs storing for this start.', 'Appending to a monotone hull.'),
      N(26, 'Returns the best block total.', 'Every end r used its best start.', 'best is a real total since n is at least 1.', 'Returning the block would need the head index stored with best.', 'The end of a sweep with a hull.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each line is pushed once and popped at most once from the back, and head moves forward at most n times; the hull holds up to n + 1 lines.' },
  },
  teaching: {
    statement: 'You have a queue of tasks, each with a duration and a deadline. Choose one non-empty block of consecutive tasks and run exactly those, in their order, starting at time 0. A task finishes when all chosen tasks up to and including it have run; its reward is its deadline minus its finishing time (it can be negative). Return the largest total reward any block can give.',
    inputFormat: 'tasks: pairs "duration deadline", separated by semicolons. All values are positive whole numbers.',
    outputFormat: 'One whole number: the largest total reward (it can be negative). The original returns a 64-bit integer.',
    intuition: 'In a block, a task\'s duration delays itself and every later task, so it is paid once per task from it to the end of the block. Written with prefix sums, the value of a block splits into a part that depends only on its end and a part that is a straight line in the end index, one line per start. The best start for an end is the top line at that point.',
    bruteForce: 'For each start, extend the block to the right while keeping the clock and the running total: O(n²).',
    optimal: 'Sweep the end r, keep the lines for all starts in a monotone convex hull (slopes are prefix durations, so they increase), and query at x = r with a pointer that only moves forward: O(n).',
    edgeCases: ['One task: the only block is that task; its reward deadline - duration may be negative.', 'Every block loses: the answer is the least negative block, not 0.', 'A bad first task: the best block skips it and starts later, where time restarts at 0.', 'Long blocks: totals grow quickly; the original needs 64-bit numbers.'],
    mistakes: ['Starting the answer at 0, which allows an empty block the problem forbids.', 'Keeping the clock running from task 0 instead of restarting it at the block\'s first task.', 'Assuming Kadane\'s algorithm works: adding a task changes the cost of nothing before it, but starting later changes the cost of everything after.'],
    hints: ['How many times is a task\'s duration paid inside a block that ends at r?', 'For a fixed end r, is the value of starting after task p a linear function of r?'],
    interview: 'Start from the O(n²) "grow every block". Then derive the prefix-sum formula and point out it is a max of lines with increasing slopes and increasing queries: the monotone convex hull trick. Mention overflow (use 64-bit) and the non-empty rule.',
  },
  examples: [
    { name: 'Whole queue is best', raw: { tasks: '2 9; 1 6; 3 11' }, why: 'Every task still pays off when run from the start, so the whole queue wins.' },
    { name: 'Skip a bad first task', raw: { tasks: '6 5; 1 8; 2 9; 1 3' }, why: 'The first task is long and early; starting later restarts the clock, and the last task is left out too.' },
    { name: 'Single losing task', raw: { tasks: '5 2' }, why: 'The only block loses 3, and an empty block is not allowed, so the answer is -3.' },
    { name: 'Every block loses', raw: { tasks: '4 1; 3 2; 5 1' }, why: 'The answer is the least negative block, which checks that best starts below 0.' },
    { name: 'Hull drops lines', raw: { tasks: '1 20; 1 3; 1 3; 5 30; 1 25; 2 4; 1 40; 3 2' }, why: 'Eight tasks with mixed deadlines make the hull pop lines from both ends.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hd = rand() < 0.5 ? 5 : 30;
    const hl = rand() < 0.5 ? 15 : 60;
    const parts: string[] = [];
    for (let i = 0; i < n; i++) parts.push(`${S(randInt(rand, 1, hd))} ${S(randInt(rand, 1, hl))}`);
    return { tasks: parts.join('; ') };
  },
});
