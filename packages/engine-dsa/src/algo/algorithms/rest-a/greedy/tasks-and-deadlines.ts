import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Task = [number, number];

interface In {
  readonly tasks: Task[];
}

const header = solveNote(
  'returns the largest total reward reachable by doing every task once, one after another, where a task earns its deadline minus its finishing time',
  'tasks (pairs of duration and deadline)',
  'A plain function is enough: the work is choosing an order, not keeping state between calls.',
  'Planning a queue of jobs on one machine when lateness is charged and earliness is paid.',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

function score(order: ReadonlyArray<Task>): number {
  let t = 0;
  let s = 0;
  for (const [d, dl] of order) {
    t += d;
    s += dl - t;
  }
  return s;
}

export const tasksAndDeadlines = problem<In, number>({
  id: 'tasks-and-deadlines',
  title: 'Tasks and Deadlines',
  source: restCredit(1142, 'Tasks and Deadlines', [
    page('TakeUForward practice page: "Tasks and Deadlines"', 'https://takeuforward.org/practice/dsa/tasks-and-deadlines'),
    page('CSES 1630 (a similar task)', 'https://cses.fi/problemset/task/1630', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1142'],
  fields: [
    { name: 'tasks', label: 'Tasks', hint: 'One task per line as "duration deadline": two whole numbers from 1 to 1000000. 1 to 4 tasks.', multiline: true },
  ],
  limits: '1–4 tasks, each duration and deadline from 1 to 10⁶. (The original allows 2 × 10⁵ tasks; four keeps every order of the brute force inside the step budget.)',
  parse(raw): Parsed<In> {
    const ls = lines(raw['tasks']);
    if (ls.length === 0) return err('tasks', 'Enter at least one task as "duration deadline".');
    if (ls.length > 4) return err('tasks', `${S(ls.length)} tasks is over the limit of 4 — trying every order would stop being readable.`);
    const tasks: Task[] = [];
    for (const [k, l] of ls.entries()) {
      const parts = l.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('tasks', `Line ${S(k + 1)} ("${l}") should be "duration deadline", two whole numbers.`);
      const [d, dl] = parts.map(Number) as [number, number];
      if (d < 1 || d > 1000000) return err('tasks', `Line ${S(k + 1)}: duration ${S(d)} is outside 1 to 1000000.`);
      if (dl < 1 || dl > 1000000) return err('tasks', `Line ${S(k + 1)}: deadline ${S(dl)} is outside 1 to 1000000.`);
      tasks.push([d, dl]);
    }
    return { ok: true, input: { tasks } };
  },
  oracle({ tasks }) {
    const order = tasks.map((t) => [t[0], t[1]] as Task);
    let improved = true;
    while (improved) {
      improved = false;
      for (let k = 0; k + 1 < order.length; k++) {
        const swapped = order.slice();
        const a = swapped[k] as Task;
        swapped[k] = swapped[k + 1] as Task;
        swapped[k + 1] = a;
        if (score(swapped) > score(order)) {
          order.splice(0, order.length, ...swapped);
          improved = true;
        }
      }
    }
    return score(order);
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['order'])) {
      const order = v['order'] as Task[];
      return arrayViz(order.map((t) => t[0]), { marks: {}, highlight: [] });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.tasks.length) marks['i'] = v['i'];
    const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
    const settled = used.flatMap((u, k) => (u ? [k] : []));
    return arrayViz(input.tasks.map((t) => t[0]), { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every order',
    idea: 'Build every possible order of the tasks with recursion, keeping the running finishing time and reward, and remember the best total reward among all complete orders. With n tasks there are n! orders.',
    watch: ['used', 'best', 'count', 'time', 'score', 'i'],
    listing: `function solve({ tasks }) {
  const n = tasks.length;
  const used = new Array(n).fill(false);
  let best = -Infinity;
  function go(count, time, score) {
    if (count === n) {
      best = Math.max(best, score);
      return;
    }
    for (let i = 0; i < n; i++) {
      if (!used[i]) {
        used[i] = true;
        go(count + 1, time + tasks[i][0], score + tasks[i][1] - time - tasks[i][0]);
        used[i] = false;
      }
    }
  }
  go(0, 0, 0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of tasks as n.', 'The recursion stops once n tasks have been placed in the order.', 'tasks.length counts the pairs read from the input.', 'Reading tasks.length each time works too, but n reads more clearly.', 'Any search that builds sequences of a known length.'),
      N(3, 'Creates used, one false flag per task.', 'A task may appear only once in an order, so placed tasks must be remembered.', 'new Array(n).fill(false) makes n flags, all clear.', 'Removing tasks from a copied list also works, but copies cost time on every call.', 'Generating permutations with a "taken" marker array.'),
      N(4, 'Starts best at minus infinity.', 'Rewards can be negative, so 0 is not a safe starting value for a maximum.', 'Any real total is larger than -Infinity and replaces it.', 'Starting at the reward of the input order also works, at the cost of computing it first.', 'A running maximum when every value may be negative.'),
      N(5, 'Declares go, which extends a partial order by one more task.', 'Each call stands for a partial order: how many tasks are placed, the clock, and the reward so far.', 'count, time and score are passed down, so nothing needs undoing for them.', 'Passing the whole order array would allow printing it, at the price of copying.', 'Backtracking where the state is small numbers plus one shared marker array.'),
      N(6, 'Checks whether all n tasks are already placed.', 'A full order has a final reward that can be compared with the best.', 'count equals n exactly when every task is used.', 'Checking used.every(Boolean) says the same but scans the array each time.', 'The base case of a permutation search.'),
      N(7, 'Keeps the larger of best and this order\'s reward.', 'This complete order may beat every order seen before.', 'Math.max returns the larger of the two numbers.', 'An if (score > best) test with an assignment does the same.', 'Recording the result of one complete candidate.'),
      N(8, 'Returns from a complete order.', 'Nothing is left to place, so this branch of the search is finished.', 'A bare return hands control back to the caller\'s loop.', 'Falling through to the loop would also do nothing, but stopping is clearer.', 'Leaving the base case of a recursion.'),
      N(10, 'Tries each task i as the next one in the order.', 'Any unused task could be the one done next.', 'i walks every index from 0 to n - 1.', 'Only unused tasks matter; the next line filters the rest out.', 'The choice loop of a permutation search.'),
      N(11, 'Checks that task i is not already in the order.', 'Each task must be done exactly once.', 'used[i] is true for tasks placed earlier on this path.', 'A set of used indices would also work but is heavier for tiny n.', 'Skipping taken items while building a permutation.'),
      N(12, 'Marks task i as used.', 'The deeper calls must not place task i again.', 'Sets the flag in the shared array.', 'Passing a fresh copy of used to each call avoids undoing, at the price of copying.', 'The "choose" half of choose / explore / unchoose.'),
      N(13, 'Places task i next and explores every order that continues from here.', 'Task i finishes at time + its duration and earns its deadline minus that finish time.', 'count grows by one, the clock moves by the duration, the reward adds deadline - finish.', 'Computing the reward only at the end needs the whole order stored.', 'The "explore" step of backtracking.'),
      N(14, 'Clears task i\'s flag again.', 'Other branches at this level may use task i later in their orders.', 'Resets the flag that line 12 set.', 'Forgetting this makes later branches skip task i for good and miss orders.', 'The "unchoose" half of backtracking.'),
      N(18, 'Starts the search with nothing placed, clock at 0 and reward 0.', 'The first task starts at time zero, as the problem says.', 'go(0, 0, 0) is the empty partial order.', 'Starting from each task separately would just repeat the loop by hand.', 'Launching a recursive search from its root state.'),
      N(19, 'Returns the best total reward found.', 'Every order has been scored, so best is the true maximum.', 'best holds the largest score seen at any complete order.', 'Returning the order itself would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'The recursion visits every order of n tasks, and each level loops over n tasks; only the flags and the call stack are stored.' },
  },
  optimal: {
    name: 'Shortest task first',
    idea: 'The deadlines are added once each whatever the order, so only the sum of finishing times matters. A long task early delays everything after it, so doing the tasks from shortest to longest makes the finishing times as small as possible.',
    watch: ['order', 'time', 'total', 'duration', 'deadline'],
    listing: `function solve({ tasks }) {
  const order = tasks.slice().sort((p, q) => p[0] - q[0]);
  let time = 0;
  let total = 0;
  for (const [duration, deadline] of order) {
    time += duration;
    total += deadline - time;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the tasks sorted by duration, shortest first.', 'Shortest-first makes every later task finish as early as possible.', 'slice copies; the comparator subtracts durations so numbers sort by value.', 'Sorting by deadline looks natural but is wrong: deadlines do not change the order\'s cost.', 'Scheduling to minimise the sum of completion times.'),
      N(3, 'Starts the clock at 0.', 'The first task begins at time zero.', 'time will hold the finishing time of the latest task done.', 'Nothing simpler tracks the finishing times.', 'Simulating one machine doing jobs back to back.'),
      N(4, 'Starts the total reward at 0.', 'Rewards are added one task at a time.', 'total sums deadline - finish for every task.', 'Summing deadlines and finish times separately and subtracting at the end gives the same number.', 'Accumulating a score while simulating.'),
      N(5, 'Takes the tasks one by one in shortest-first order.', 'This is the order the tasks are done in.', 'Destructuring splits each pair into duration and deadline.', 'Indexing order[k][0] works but reads worse.', 'Walking a schedule in the chosen order.'),
      N(6, 'Moves the clock forward by this task\'s duration.', 'The task finishes exactly when its duration has passed after the previous one.', 'time += duration gives the finishing time.', 'No gaps are allowed, so there is nothing else to add.', 'Running finishing times of a sequence of jobs.'),
      N(7, 'Adds this task\'s reward: deadline minus finishing time.', 'This is how the problem scores a task; it is negative when the task is late.', 'deadline - time can go below zero, and that is kept.', 'Clamping at zero would answer a different problem.', 'Scoring each job as soon as it finishes.'),
      N(9, 'Returns the total reward.', 'Every task has been done once in the best order.', 'total holds the sum of all rewards.', 'Numbers here may exceed 32-bit range in the full problem; JavaScript numbers hold them exactly.', 'The end of a greedy simulation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n tasks costs O(n log n); the walk after it is a single pass. The sorted copy takes O(n) memory.' },
  },
  teaching: {
    statement: 'You must do every task in a list, one at a time, starting at time 0 with no breaks. Each task has a duration and a deadline. When a task finishes at time f, it earns deadline - f points, which is negative if it finishes late. Choose the order of the tasks to make the total points as large as possible, and return that total.',
    inputFormat: 'tasks: one line per task, "duration deadline", both positive whole numbers.',
    outputFormat: 'One whole number: the largest total reward (it can be negative).',
    intuition: 'The total is (sum of deadlines) - (sum of finishing times). The deadlines are fixed whatever the order, so only the finishing times matter. A task\'s duration delays every task after it, so long tasks should come last: sort by duration.',
    bruteForce: 'Try all n! orders with backtracking and keep the best total: O(n! · n) time, O(n) memory.',
    optimal: 'Sort by duration and simulate once: O(n log n) time, O(n) memory for the sorted copy.',
    edgeCases: ['A single task: there is only one order, and its reward may already be negative.', 'Tasks with equal durations: their order between themselves does not change the total.', 'Every task late: the answer is negative, so a maximum starting at 0 would be wrong.', 'Large inputs: the total can exceed the 32-bit range, so use a 64-bit type in Java or C++.'],
    mistakes: ['Sorting by deadline (the earliest-deadline habit from other scheduling problems).', 'Clamping a late task\'s reward at 0 instead of letting it go negative.', 'Using a 32-bit integer for the total in a language where it can overflow.'],
    hints: ['Write the total as one sum of deadlines minus one sum of finishing times. Which part depends on the order?', 'If a long task is just before a short one, what happens to the total when you swap them?'],
    interview: 'Show the algebra first: total = sum of deadlines - sum of completion times. Then the exchange argument: swapping an adjacent longer-then-shorter pair lowers the completion-time sum, so sorted by duration is optimal. Mention 64-bit totals.',
  },
  examples: [
    { name: 'Three tasks, one ends up late', raw: { tasks: '3 5\n1 4\n2 9' }, why: 'Shortest first gives finishing times 1, 3, 6; the 3-long task is late by 1 and the total is 8.' },
    { name: 'One task, already late', raw: { tasks: '4 2' }, why: 'The smallest input; the only reward is negative (-2), so the answer is negative.' },
    { name: 'Equal durations', raw: { tasks: '2 10\n2 1\n5 3' }, why: 'The two 2-long tasks can go in either order; the total is -1 both ways.' },
    { name: 'Four tasks, deadlines out of step with durations', raw: { tasks: '6 20\n1 3\n4 12\n2 2' }, why: 'Sorting by deadline would put the 2-long task first; sorting by duration gives the best total, 13.' },
  ],
  generate(rand) {
    const n = rand() < 0.3 ? randInt(rand, 1, 2) : randInt(rand, 3, 4);
    const hi = rand() < 0.8 ? 20 : 1000000;
    const out: string[] = [];
    for (let k = 0; k < n; k++) out.push(`${S(randInt(rand, 1, hi))} ${S(randInt(rand, 1, hi))}`);
    return { tasks: out.join('\n') };
  },
});
