import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, leetcode, nums, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly tasks: number[][];
}

const MAX = 8;
const ENQ = 20;
const PROC = 10;
const INT = /^\d+$/;

const header = solveNote(
  'returns the order in which a single CPU runs the tasks, always choosing the shortest waiting task',
  'tasks, a list of [enqueue time, processing time] pairs',
  'A plain function; the optimal version keeps its heap helpers inside it so the listing stands alone.',
  'Scheduling with one worker: shortest-job-first queues, print spoolers, single-core job runners.',
);

function parseTasks(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('tasks', 'Enter at least one task as "enqueue processing", one per line or separated by ;.');
  if (parts.length > MAX) return err('tasks', `${S(parts.length)} tasks is over the limit of ${S(MAX)}.`);
  const tasks: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('tasks', `"${part}" should be two whole numbers: enqueue time and processing time.`);
    const e = Number(t[0]);
    const p = Number(t[1]);
    if (e < 1 || e > ENQ) return err('tasks', `"${part}": the enqueue time must be from 1 to ${S(ENQ)}.`);
    if (p < 1 || p > PROC) return err('tasks', `"${part}": the processing time must be from 1 to ${S(PROC)}.`);
    tasks.push([e, p]);
  }
  return { ok: true, input: { tasks } };
}

function cpuPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const order = nums(v['order']);
  if (Array.isArray(v['heap'])) {
    const heap = (v['heap'] as unknown[]).map((e): number => (Array.isArray(e) && typeof e[0] === 'number' ? e[0] : 0));
    const hl: number[] = [];
    for (const k of ['c', 'p', 'm']) {
      const at = v[k];
      if (typeof at === 'number' && at >= 0 && at < heap.length) hl.push(at);
    }
    const idx = nums(v['idx']);
    const next = typeof v['next'] === 'number' ? v['next'] : 0;
    const pending = idx.slice(next).map((i) => `task ${S(i)} arrives at ${S(input.tasks[i]?.[0] ?? 0)}`);
    return { kind: 'heap', values: heap, highlight: hl, pending, output: order };
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.tasks.length) marks['i'] = v['i'];
  if (typeof v['pick'] === 'number' && v['pick'] >= 0) marks['pick'] = v['pick'];
  return arrayViz(
    input.tasks.map((t): number => t[1] ?? 0),
    { marks, highlight: Object.values(marks), settled: order },
  );
}

export const singleThreadedCpu = problem<In, number[]>({
  id: 'single-threaded-cpu',
  title: 'Single-Threaded CPU',
  source: xCredit('x059', 'Single-Threaded CPU', [
    page('TakeUForward article: "Single-Threaded CPU"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/single-threaded-cpu'),
    doocs(1834, 'Single-Threaded CPU'),
    leetcode('single-threaded-cpu', 1834, 'Single-Threaded CPU'),
  ]),
  family: 'heap',
  catalogueIds: ['x059'],
  fields: [{ name: 'tasks', label: 'Tasks', hint: `One task per line (or separated by ;) as "enqueue processing", e.g. "3 2". Enqueue 1 to ${S(ENQ)}, processing 1 to ${S(PROC)}. 1 to ${S(MAX)} tasks.` }],
  limits: `1–${S(MAX)} tasks; enqueue time 1–${S(ENQ)}, processing time 1–${S(PROC)}. (The original allows 100,000 tasks with both times up to 10^9, so totals can pass the 32-bit range; JavaScript numbers hold them exactly.)`,
  parse: (raw) => parseTasks(raw['tasks']),
  oracle({ tasks }) {
    const finished: boolean[] = tasks.map((): boolean => false);
    const order: number[] = [];
    let clock = 1;
    while (order.length < tasks.length) {
      let best = -1;
      tasks.forEach(([e, p], i) => {
        if (finished[i] || (e ?? 0) > clock) return;
        if (best === -1 || (p ?? 0) < (tasks[best]?.[1] ?? 0)) best = i;
      });
      if (best === -1) {
        clock += 1;
        continue;
      }
      finished[best] = true;
      order.push(best);
      clock += tasks[best]?.[1] ?? 0;
    }
    return order;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: cpuPic,
  brute: {
    name: 'Scan every task at every decision',
    idea: 'Whenever the CPU becomes free, look through all tasks and pick the unfinished one that has arrived and has the shortest processing time (smaller index on a tie). If nothing has arrived yet, jump the clock to the earliest arrival among the unfinished tasks.',
    watch: ['time', 'pick', 'i', 'done', 'order'],
    listing: `function solve({ tasks }) {
  const done = new Array(tasks.length).fill(false);
  const order = [];
  let time = 0;
  let pick = -1;
  while (order.length < tasks.length) {
    pick = -1;
    for (let i = 0; i < tasks.length; i++) {
      if (!done[i] && tasks[i][0] <= time && (pick === -1 || tasks[i][1] < tasks[pick][1])) {
        pick = i;
      }
    }
    if (pick === -1) {
      time = Math.min(...tasks.filter((_, i) => !done[i]).map((t) => t[0]));
    } else {
      done[pick] = true;
      order.push(pick);
      time += tasks[pick][1];
    }
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Marks every task as not yet run.', 'A finished task must never be picked again.', 'An array of n false values, one per task index.', 'Removing finished tasks from a copy of the list would shift the indices.', 'Tracking which items a repeated scan has used up.'),
      N(3, 'Starts the answer: the task indices in running order.', 'The output is the order the CPU processes the tasks.', 'An empty array; each chosen index is appended.', 'Storing start times instead would answer a different question.', 'Collecting the result of a simulation.'),
      N(4, 'Starts the clock at 0, before any task exists.', 'Every enqueue time is at least 1, so the CPU begins idle.', 'A number that jumps forward as tasks run.', 'Starting at the first enqueue time would need the minimum first.', 'Event-driven simulations with a current time.'),
      N(5, 'Prepares pick, the task chosen in a round.', 'It must be visible across the scan and the decision after it.', 'A let starting at -1, meaning "nothing chosen".', 'Using null as the "none" marker works equally well.', 'Holding the winner of a linear search.'),
      N(6, 'Repeats until every task has been run.', 'Each round either runs one task or moves the clock to the next arrival.', 'Compares the number of run tasks with n.', 'A for loop over n rounds would miscount the idle jumps.', 'The main loop of a scheduler simulation.'),
      N(7, 'Clears the choice at the start of a round.', 'The previous round\'s pick is already finished.', 'Sets pick back to -1.', 'Declaring pick inside the loop would reset it too, but hide it between rounds.', 'Resetting a search before it starts.'),
      N(8, 'Looks at every task index i.', 'Any waiting task could be the shortest one.', 'A counting loop from 0 to n - 1.', 'Keeping a sorted queue of waiting tasks is what the heap version does.', 'A full linear scan for the best candidate.'),
      N(9, 'Checks that task i waits, has arrived, and beats the current pick.', 'Only arrived, unfinished tasks may run, and the shortest one wins.', 'Strict < keeps the smaller index on equal processing times, because i only grows.', 'Using <= would let a later index win a tie, which the rules forbid.', 'Filtering and comparing in one linear-scan test.'),
      N(10, 'Makes task i the current pick.', 'It is the shortest arrived task seen so far.', 'Stores the index, not the times.', 'Storing the times would lose which task it was.', 'Updating the winner of a search.'),
      N(13, 'Checks whether no task was available.', 'Then the CPU sits idle until the next arrival.', 'pick is still -1 only if the scan found nothing.', 'Advancing the clock by 1 also works but can take many rounds.', 'Detecting an idle period in a scheduler.'),
      N(14, 'Jumps the clock to the earliest arrival among unfinished tasks.', 'Nothing can happen before that moment, so the time in between is skipped.', 'filter keeps the unfinished tasks, map takes their enqueue times, Math.min finds the earliest.', 'Ticking one unit at a time gives the same order but more rounds.', 'Skipping idle time in an event simulation.'),
      N(16, 'Marks the chosen task as finished.', 'It must not be chosen again in a later round.', 'Sets done[pick] to true.', 'Deleting it from the list would shift later indices.', 'Consuming an item after choosing it.'),
      N(17, 'Records the chosen task in the answer.', 'This is the next task the CPU processes.', 'Appends the index to order.', 'Inserting at a sorted position would lose the running order.', 'Building the output of a simulation.'),
      N(18, 'Moves the clock to the moment the task finishes.', 'A single-threaded CPU runs one task to completion before choosing again.', 'Adds the processing time to time.', 'Adding the enqueue time would mix up arrival with work done.', 'Advancing time by the work just done.'),
      N(21, 'Returns the running order.', 'Every task has now been run exactly once.', 'order holds n indices.', 'Returning the finishing times would answer a different question.', 'The end of a scheduler simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of at most 2n rounds (n runs plus at most n idle jumps) scans all n tasks; the done flags and the order hold n entries.' },
  },
  optimal: {
    name: 'Sort by arrival, then a min-heap of waiting tasks',
    idea: 'Sort the task indices by arrival time. Walk the clock forward: push every task that has arrived into a min-heap keyed by (processing time, index), pop the top to run it, and advance the clock by its processing time. If the heap is empty, jump the clock to the next arrival.',
    watch: ['idx', 'heap', 'order', 'time', 'next', 'job', 'v', 'c', 'p', 'top', 'last', 'l', 'm'],
    listing: `function solve({ tasks }) {
  const idx = tasks.map((_, i) => i).sort((a, b) => tasks[a][0] - tasks[b][0] || a - b);
  const heap = [];
  const order = [];
  let time = 0;
  let next = 0;
  let job = null;
  function push(v) {
    heap.push(v);
    let c = heap.length - 1;
    let p = (c - 1) >> 1;
    while (c > 0 && (heap[c][0] < heap[p][0] || (heap[c][0] === heap[p][0] && heap[c][1] < heap[p][1]))) {
      [heap[c], heap[p]] = [heap[p], heap[c]];
      c = p;
      p = (c - 1) >> 1;
    }
  }
  function pop() {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length > 0) {
      heap[0] = last;
      let c = 0;
      let l = 1;
      let m = 1;
      while (l < heap.length) {
        m = l + 1 < heap.length && (heap[l + 1][0] < heap[l][0] || (heap[l + 1][0] === heap[l][0] && heap[l + 1][1] < heap[l][1])) ? l + 1 : l;
        if (heap[c][0] < heap[m][0] || (heap[c][0] === heap[m][0] && heap[c][1] < heap[m][1])) break;
        [heap[c], heap[m]] = [heap[m], heap[c]];
        c = m;
        l = 2 * c + 1;
      }
    }
    return top;
  }
  while (order.length < tasks.length) {
    if (heap.length === 0 && time < tasks[idx[next]][0]) {
      time = tasks[idx[next]][0];
    }
    while (next < idx.length && tasks[idx[next]][0] <= time) {
      push([tasks[idx[next]][1], idx[next]]);
      next++;
    }
    job = pop();
    order.push(job[1]);
    time += job[0];
  }
  return order;
}`,
    notes: [
      header,
      N(2, 'Lists the task indices in order of arrival.', 'Tasks then join the waiting room in one forward sweep.', 'Sorts 0..n-1 by enqueue time, ties by index.', 'Sorting the tasks themselves would lose their original indices.', 'Processing events by time while keeping their identities.'),
      N(3, 'Creates the empty min-heap of waiting tasks.', 'The heap hands over the shortest waiting task in O(log n).', 'Entries are [processing time, index]; index 0 is the root.', 'A scan of all tasks per decision is the brute force.', 'Shortest-job-first queues.'),
      N(4, 'Starts the answer: the task indices in running order.', 'The output is the order the CPU processes the tasks.', 'An empty array; each run task\'s index is appended.', 'Recording start times would answer another question.', 'Collecting the result of a simulation.'),
      N(5, 'Starts the clock at 0.', 'Every enqueue time is at least 1, so the CPU begins idle.', 'A number that only moves forward.', 'Starting at the first arrival works too once idx is known.', 'Event-driven simulations with a current time.'),
      N(6, 'Points next at the first task not yet in the heap.', 'Tasks enter the heap in arrival order, each exactly once.', 'An index into idx, starting at 0.', 'Scanning every task each time would bring back the O(n²) cost.', 'A moving pointer over a sorted event list.'),
      N(7, 'Prepares job, the task being run.', 'It holds the popped [processing time, index] pair.', 'A let starting at null, meaning "nothing yet".', 'Two separate variables would split one popped entry.', 'Holding the item taken from a priority queue.'),
      N(8, 'Defines push, which adds an entry v to the min-heap.', 'Tasks enter the waiting room as they arrive.', 'A nested function that changes heap from solve.', 'A class with push and pop methods is the same thing with more ceremony.', 'Inserting into a binary heap.'),
      N(9, 'Appends v at the next free leaf.', 'The tree stays complete; only one path may be out of order.', 'Array push puts it at the last index.', 'Inserting at the front would break the shape of the tree.', 'The first half of a heap insert.'),
      N(10, 'Points c at the new leaf.', 'c is the position of the entry that may need to rise.', 'The last index of the array.', 'Tracking the value alone would lose where to swap.', 'Starting a sift-up.'),
      N(11, 'Points p at the parent of c.', 'A min-heap needs every parent to come before its children.', '(c - 1) >> 1 is the parent index, rounding down.', 'Math.floor((c - 1) / 2) gives the same index for c > 0.', 'Moving from a child to its parent in an array heap.'),
      N(12, 'Keeps rising while c is not the root and comes before its parent.', 'An entry with a shorter time, or an equal time and smaller index, belongs above its parent.', 'Compares processing times first, then indices.', 'Comparing times only would let equal tasks come out in the wrong index order.', 'The loop of a sift-up with a two-part key.'),
      N(13, 'Swaps the entry with its parent.', 'The smaller entry moves up one level.', 'Destructuring assignment swaps two cells in one line.', 'A temporary variable swap does the same in three lines.', 'Repairing heap order along a path.'),
      N(14, 'Moves c up to where the entry now sits.', 'It may still come before its new parent.', 'c takes the old parent index.', 'Restarting from the leaf would repeat finished comparisons.', 'Climbing one level in a sift-up.'),
      N(15, 'Recomputes the parent of the new c.', 'The next comparison is with the next ancestor.', 'The same halving formula on the new c.', 'Computing it inside the condition would repeat the formula there.', 'Climbing one level in a sift-up.'),
      N(18, 'Defines pop, which removes and returns the first waiting task.', 'Each time the CPU is free it takes the shortest waiting task.', 'A nested function working on the same heap.', 'Sorting the waiting tasks each time would cost O(n log n) per decision.', 'Removing the minimum from a binary heap.'),
      N(19, 'Saves the root entry as top.', 'The root is overwritten below, so it must be kept first.', 'heap[0] is the minimum in a min-heap.', 'Returning heap[0] at the end would return the wrong entry.', 'The first step of a heap pop.'),
      N(20, 'Removes the last leaf and keeps it as last.', 'Only the last cell can go without leaving a hole in the tree.', 'Array pop removes and returns the final cell.', 'splice(0, 1) would shift every cell and break the layout.', 'Shrinking a heap from the end.'),
      N(21, 'Checks whether entries remain in the heap.', 'If it is now empty, the removed leaf was the root and nothing needs fixing.', 'Tests the length after the removal.', 'Without the check, an empty heap would get the entry back.', 'Guarding the sift-down of a heap pop.'),
      N(22, 'Moves the last leaf into the root slot.', 'The root is free; the last leaf fills it and keeps the tree complete.', 'A plain assignment to index 0.', 'Promoting children one by one would leave a hole to fill.', 'The classic heap delete-min step.'),
      N(23, 'Starts c at the root.', 'The new root may come after its children and must sink.', 'c is the index of the sinking entry.', 'Starting elsewhere would skip the cell that broke the rule.', 'Starting a sift-down.'),
      N(24, 'Points l at the left child of c.', 'The loop runs only while c still has a child.', 'For c = 0 the left child is index 1.', 'Computing 2 * c + 1 in the condition would repeat the formula.', 'Moving from a parent to its children in an array heap.'),
      N(25, 'Prepares m, the child that comes first.', 'The entry swaps with its smaller child so both children stay valid.', 'A let that each pass overwrites.', 'Declaring it inside the loop hides it between passes.', 'Choosing the child to swap with.'),
      N(26, 'Keeps sinking while c has at least a left child.', 'A leaf has no children and cannot break the rule.', 'l < heap.length means the left child exists.', 'A while (true) with an inner break says the same thing less plainly.', 'The loop of a sift-down.'),
      N(27, 'Picks the child that comes first as m.', 'Swapping with the later child would put it above an earlier sibling.', 'Uses the right child only if it exists and has a smaller (time, index) key.', 'Two ifs would do the same in more lines.', 'Choosing the child to swap with, by a two-part key.'),
      N(28, 'Stops if the entry already comes before its first child.', 'Then the entry is in a valid place and the heap is repaired.', 'Compares (time, index) keys; indices differ, so there is never a full tie.', 'Comparing times only would stop too early on equal times.', 'The stopping rule of a sift-down.'),
      N(29, 'Swaps the entry with that child.', 'The child moves up, fixing this parent-child pair.', 'Destructuring assignment swaps the two cells.', 'A temporary variable swap is equivalent.', 'Repairing heap order along a path.'),
      N(30, 'Moves c down to where the entry now sits.', 'It may still come after its new children.', 'c takes the child index m.', 'Restarting from the root would repeat finished work.', 'Descending one level in a sift-down.'),
      N(31, 'Points l at the left child of the new c.', 'The loop condition needs the next child index.', '2 * c + 1 is the left child in an array heap.', 'Computing it inside the condition would need c twice there.', 'Descending one level in a sift-down.'),
      N(34, 'Returns the saved first entry.', 'The caller asked for the shortest waiting task, the old root.', 'top was read before the root was overwritten.', 'Returning heap[0] now would give the new root instead.', 'The end of a heap pop.'),
      N(36, 'Repeats until every task has been run.', 'Each pass runs exactly one task.', 'Compares the number of run tasks with n.', 'A for loop over n passes is equivalent here, but the while states the goal.', 'The main loop of a scheduler simulation.'),
      N(37, 'Checks whether the CPU would sit idle with nothing waiting.', 'An empty heap before the next arrival means the clock must jump.', 'Both parts must hold: nothing waiting, and the next task has not arrived.', 'Ticking one unit at a time would also reach it, more slowly.', 'Detecting an idle period in a scheduler.'),
      N(38, 'Jumps the clock to the next arrival.', 'Nothing can happen before then, so the gap is skipped.', 'Reads the enqueue time of the next task in arrival order.', 'Math.min over all unfinished tasks is the brute version of this line.', 'Skipping idle time in an event simulation.'),
      N(40, 'Admits every task that has arrived by now.', 'All of them compete for the CPU at this moment.', 'Moves next forward while the next task\'s enqueue time is at most the clock.', 'Admitting only one task per pass could leave a shorter one outside.', 'Feeding a priority queue from a sorted event list.'),
      N(41, 'Pushes the task as [processing time, index].', 'The heap orders waiting tasks by processing time, then index.', 'Builds the pair and calls push.', 'Pushing only the index would need the times looked up in every comparison.', 'Inserting with a composite key.'),
      N(42, 'Moves next to the following task in arrival order.', 'This task is now in the heap and must not be pushed again.', 'next grows by one.', 'Removing it from idx would shift the remaining positions.', 'Advancing a pointer over a sorted event list.'),
      N(44, 'Pops the shortest waiting task as job.', 'A free CPU always runs the shortest task, smaller index on a tie.', 'pop returns the [time, index] root and repairs the heap.', 'Peeking without popping would run the task twice.', 'Taking the minimum from a priority queue.'),
      N(45, 'Records the task index in the answer.', 'This is the next task the CPU processes.', 'Appends job[1], the original index.', 'Appending job itself would mix times into the answer.', 'Building the output of a simulation.'),
      N(46, 'Advances the clock by the task\'s processing time.', 'The CPU is busy until the task ends.', 'Adds job[0] to time.', 'Adding the enqueue time would confuse arrival with work.', 'Advancing time by the work just done.'),
      N(48, 'Returns the running order.', 'Every task has now been run exactly once.', 'order holds n indices.', 'Returning finishing times would answer a different question.', 'The end of a scheduler simulation.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the indices costs O(n log n); each task is pushed and popped once at O(log n) each. The index list and the heap hold up to n entries.' },
  },
  teaching: {
    statement: 'A CPU can run one task at a time. Task i becomes available at time enqueue[i] and needs processing[i] units of time once started; a started task always runs to the end. Whenever the CPU is free and at least one task is waiting, it starts the waiting task with the shortest processing time, and on a tie the one with the smaller index. If nothing is waiting, the CPU stays idle until the next task arrives. Return the indices of the tasks in the order the CPU runs them.',
    inputFormat: 'tasks: pairs "enqueue processing", one per line or separated by semicolons. Task indices count from 0 in the order given.',
    outputFormat: 'A list of all task indices, in running order.',
    intuition: 'At each moment the CPU is free, the question is "which waiting task is shortest?". Tasks join the waiting set as the clock passes their arrival time and leave it when run, so the set needs fast insert and fast take-the-minimum: a min-heap. Sorting by arrival lets the clock admit tasks with one pointer.',
    bruteForce: 'At every decision, scan all tasks for the shortest arrived, unfinished one; if none has arrived, jump the clock to the earliest unfinished arrival. O(n²) time.',
    optimal: 'Sort indices by arrival; keep a min-heap of waiting tasks keyed by (processing time, index); admit arrivals with a pointer, pop to run, and jump the clock when the heap is empty. O(n log n) time, O(n) space.',
    edgeCases: ['A single task: it runs alone, so the answer is [0].', 'A gap with nothing waiting: the clock must jump to the next arrival, not stop.', 'Equal processing times: the smaller index runs first.', 'In the original, times reach 10^9 and their sums pass the 32-bit range; use 64-bit integers in Java or C++.'],
    mistakes: ['Forgetting the tie-break by index, so equal tasks come out in heap order.', 'Admitting only one arrived task per decision instead of all of them.', 'Letting the CPU stop when the heap is empty instead of jumping the clock to the next arrival.'],
    hints: ['When the CPU is free, which tasks are candidates, and which one wins?', 'Which structure keeps a changing set of tasks with the shortest one always on top?'],
    interview: 'Confirm the tie rule and that tasks run to completion. Explain the clock jump for idle gaps and the 64-bit sum. Sorting by arrival plus a min-heap keyed by (processing, index) is the expected answer.',
  },
  examples: [
    { name: 'Idle start, then shortest first', raw: { tasks: '2 3; 1 4; 2 1; 9 2; 5 2' }, why: 'The clock jumps to 1 for task 1; by time 5 three tasks wait and the shortest runs first. Order: [1, 2, 4, 0, 3].' },
    { name: 'Gap and a tie', raw: { tasks: '1 2; 10 1; 10 1' }, why: 'After task 0 ends at time 3 nothing waits, so the clock jumps to 10; tasks 1 and 2 tie and the smaller index runs first. Order: [0, 1, 2].' },
    { name: 'One task', raw: { tasks: '5 5' }, why: 'The smallest case: the only task runs, so the answer is [0].' },
    { name: 'Everyone arrives together', raw: { tasks: '1 3; 1 3; 1 1; 1 2; 1 3' }, why: 'All five wait at time 1, so the order is by processing time and then index: [2, 3, 0, 1, 4].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const eHi = rand() < 0.5 ? 5 : ENQ;
    const pHi = rand() < 0.5 ? 3 : PROC;
    const rows = Array.from({ length: n }, (): string => `${S(randInt(rand, 1, eHi))} ${S(randInt(rand, 1, pHi))}`);
    return { tasks: rows.join('; ') };
  },
});
