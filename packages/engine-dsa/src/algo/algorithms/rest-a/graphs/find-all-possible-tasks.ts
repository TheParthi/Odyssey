import type { Parsed, Viz } from '../../../types.js';
import { hashViz, wordList } from '../../basics/kit.js';
import { N, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly tasks: string[];
  readonly resources: string[][];
  readonly available: string[];
}

const header = solveNote(
  'returns every task that can be finished from the starting items, where a finished task may in turn be used by other tasks',
  'tasks, resources (resources[i] is what tasks[i] needs) and available (the starting items)',
  'A plain function holds the sets and the queue; nothing here needs a class.',
  'Build systems, recipe planners and course plans: what can be made from what you have, through chains of steps.',
);

const MAX_TASKS = 6;
const MAX_NEEDS = 4;
const MAX_AVAILABLE = 6;
const TASK_POOL = ['soup', 'bread', 'cake', 'tea', 'jam', 'pie', 'stew', 'toast'];
const ITEM_POOL = ['flour', 'milk', 'salt', 'water', 'eggs', 'sugar', 'fruit'];

/** One row per task: what it needs and where it stands at this step. */
function taskPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const done = Array.isArray(v['done']) ? (v['done'] as unknown[]) : [];
  const waiting = v['waiting'] instanceof Map ? (v['waiting'] as Map<string, number>) : null;
  const have = v['have'] instanceof Set ? (v['have'] as Set<string>) : null;
  const rows = input.tasks.map((t, k): readonly [string, string] => {
    const needs = (input.resources[k] ?? []).join(' ');
    let state = 'not checked yet';
    if (done.includes(t)) state = 'finished';
    else if (waiting !== null && waiting.has(t)) state = `waiting for ${String(waiting.get(t))} item(s)`;
    else if (have !== null) state = 'not ready yet';
    return [t, `needs ${needs} · ${state}`];
  });
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const named = [v['t'], v['u']].find((x): x is string => typeof x === 'string');
  const hot = i !== null ? (input.tasks[i] ?? null) : (named ?? null);
  return hashViz(input.resources.map((r) => r.length), rows, i, hot, hot === null ? null : done.includes(hot));
}

export const findAllPossibleTasks = problem<In, string[]>({
  id: 'find-all-possible-tasks',
  title: 'Find All Possible Tasks',
  source: restCredit(1055, 'Find All Possible Tasks', [tufPage('find-all-possible-tasks', 'Find All Possible Tasks')]),
  family: 'graph',
  catalogueIds: ['t1055'],
  fields: [
    { name: 'tasks', label: 'Tasks', hint: `1 to ${String(MAX_TASKS)} different names, lowercase letters, at most 10 letters each, separated by spaces or commas.` },
    { name: 'resources', label: 'What each task needs', hint: `One line per task, in the same order: 1 to ${String(MAX_NEEDS)} different names (starting items or other tasks), separated by spaces.` },
    { name: 'available', label: 'Starting items', hint: `0 to ${String(MAX_AVAILABLE)} different names, lowercase letters, none of them a task name.` },
  ],
  limits: `1–${String(MAX_TASKS)} tasks, each needing 1–${String(MAX_NEEDS)} names; 0–${String(MAX_AVAILABLE)} starting items; names are 1–10 lowercase letters. (The original allows 100 tasks with up to 500 needs each; six tasks keep every pass readable.)`,
  parse(raw): Parsed<In> {
    const tasks = wordList(raw['tasks'], 'tasks', { min: 1, max: MAX_TASKS, maxLen: 10 });
    if (!tasks.ok) return tasks;
    if (new Set(tasks.input).size !== tasks.input.length) return err('tasks', 'Each task name must appear only once.');
    const available = wordList(raw['available'], 'available', { min: 0, max: MAX_AVAILABLE, maxLen: 10 });
    if (!available.ok) return available;
    if (new Set(available.input).size !== available.input.length) return err('available', 'Each starting item must appear only once.');
    const clash = available.input.find((a) => tasks.input.includes(a));
    if (clash !== undefined) return err('available', `"${clash}" is a task name; starting items and tasks must be different names.`);
    const lines = (raw['resources'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length !== tasks.input.length) return err('resources', `Enter one line per task: ${String(tasks.input.length)} line(s) expected, ${String(lines.length)} found.`);
    const resources: string[][] = [];
    for (const [k, line] of lines.entries()) {
      const needs = wordList(line, 'resources', { min: 1, max: MAX_NEEDS, maxLen: 10 });
      if (!needs.ok) return err('resources', `Line ${String(k + 1)}: ${needs.errors[0]?.message ?? 'not a list of names.'}`);
      if (new Set(needs.input).size !== needs.input.length) return err('resources', `Line ${String(k + 1)} lists a name twice.`);
      resources.push(needs.input);
    }
    return { ok: true, input: { tasks: tasks.input, resources, available: available.input } };
  },
  oracle({ tasks, resources, available }) {
    const can = (name: string, path: ReadonlySet<string>): boolean => {
      if (available.includes(name)) return true;
      const k = tasks.indexOf(name);
      if (k < 0 || path.has(name)) return false;
      const next = new Set(path).add(name);
      return (resources[k] ?? []).every((r) => can(r, next));
    };
    return tasks.filter((t) => can(t, new Set()));
  },
  format: (o) => (o.length === 0 ? '(none)' : [...o].sort().join(', ')),
  pic: (v, input) => taskPic(v, input),
  brute: {
    name: 'Sweep the list until nothing new finishes',
    idea: 'Keep a set of everything you have. Walk the task list again and again; any unfinished task whose needs are all in the set is finished and joins the set. Stop after a full sweep that finishes nothing.',
    watch: ['changed', 'i', 'ready', 'have', 'done'],
    listing: `function solve({ tasks, resources, available }) {
  const have = new Set(available);
  const done = [];
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < tasks.length; i++) {
      if (have.has(tasks[i])) continue;
      const ready = resources[i].every((r) => have.has(r));
      if (ready) {
        have.add(tasks[i]);
        done.push(tasks[i]);
        changed = true;
      }
    }
  }
  return done;
}`,
    notes: [
      header,
      N(2, 'Puts every starting item into the set have.', 'A task can use anything in this set, and finished tasks will be added to it later.', 'new Set copies the list into a set, so each lookup takes constant time.', 'Searching the available list each time works but costs a scan per lookup.', 'Tracking what you own while you build things from it.'),
      N(3, 'Starts the list of finished tasks, empty.', 'This list is the answer that gets returned at the end.', 'An empty array; each task is pushed when it finishes.', 'Reading the tasks back out of have would mix them with starting items.', 'Collecting results in the order they are found.'),
      N(4, 'Sets changed to true so the first sweep runs.', 'The loop below repeats only while the last sweep finished something.', 'A plain boolean flag, set before the first pass.', 'A for loop with a fixed count of tasks + 1 sweeps also works, but may waste sweeps.', 'Repeat-until-stable loops, such as fixed-point iterations.'),
      N(5, 'Repeats a sweep while the previous sweep finished at least one task.', 'A task finished late in one sweep can unlock a task earlier in the list on the next sweep.', 'The flag is checked at the top of every sweep.', 'Stopping after one sweep would miss chains listed in the wrong order.', 'Any process that runs until a full pass changes nothing.'),
      N(6, 'Clears changed at the start of the sweep.', 'If this sweep finishes nothing, the flag stays false and the loop ends.', 'The flag is set back to true only by a task that finishes.', 'Counting finished tasks per sweep would work the same way.', 'Resetting a flag at the start of each round.'),
      N(7, 'Visits each task by its index i.', 'Every unfinished task must be tried on every sweep.', 'i runs from 0 to the last task, in list order.', 'Visiting only tasks that just became possible is the queue idea of the optimal version.', 'The inner scan of a sweep.'),
      N(8, 'Skips a task that is already finished.', 'Finishing it again would add it to the answer twice.', 'have holds finished tasks as well as starting items, so one lookup decides.', 'A separate finished set works too; have already holds the same information.', 'Skipping work that a previous round settled.'),
      N(9, 'Checks whether every need of this task is already in have.', 'A task can start only when all of its needs are on hand.', 'every stops at the first missing need and returns false.', 'A loop with a counter of found needs does the same with more lines.', 'Checking that all prerequisites are met.'),
      N(10, 'Tests whether the task is ready.', 'Only a ready task is finished in this sweep.', 'ready holds the result of the line above.', 'Putting the every call straight into the if hides the result from the trace.', 'Branching on a computed yes/no.'),
      N(11, 'Adds the finished task to have.', 'Other tasks that need this one can now use it.', 'Set.add stores the task name beside the starting items.', 'Keeping tasks and items in separate sets would need two lookups per need.', 'Making a new result available to later steps.'),
      N(12, 'Records the task in the answer list.', 'The answer is every task that can be finished.', 'push appends the name to done.', 'Sorting here is unnecessary; the output is shown sorted anyway.', 'Collecting a result once it is certain.'),
      N(13, 'Notes that this sweep made progress.', 'Something new is on hand, so another sweep may finish more tasks.', 'The flag is set to true and read at the top of the while loop.', 'Restarting the for loop from 0 at once is another way to retry.', 'Signalling that a round changed the state.'),
      N(17, 'Returns the finished tasks.', 'A sweep that finished nothing means no other task can ever be finished.', 'done holds each finishable task exactly once.', 'Returning have would include the starting items, which are not tasks.', 'The end of a repeat-until-stable loop.'),
    ],
    complexity: { time: 'O(T × S)', space: 'O(T + A)', reason: 'One sweep reads every need once, S needs in all; each sweep but the last finishes a task, so there are at most T + 1 sweeps. The set holds the A starting items and the T tasks.' },
  },
  optimal: {
    name: 'Topological order with need counters (Kahn)',
    idea: 'Count, for each task, how many of its needs are not starting items, and remember which tasks wait on each name. Tasks with count 0 go in a queue. Each task taken from the queue lowers the count of the tasks that wait on it; a count reaching 0 joins the queue. Tasks caught in a loop never reach 0.',
    watch: ['supply', 'i', 'r', 'need', 'waiting', 'users', 'queue', 't', 'u', 'done'],
    listing: `function solve({ tasks, resources, available }) {
  const supply = new Set(available);
  const waiting = new Map();
  const users = new Map();
  const queue = [];
  for (let i = 0; i < tasks.length; i++) {
    let need = 0;
    for (const r of resources[i]) {
      if (supply.has(r)) continue;
      need++;
      if (!users.has(r)) users.set(r, []);
      users.get(r).push(tasks[i]);
    }
    waiting.set(tasks[i], need);
    if (need === 0) queue.push(tasks[i]);
  }
  const done = [];
  while (queue.length > 0) {
    const t = queue.shift();
    done.push(t);
    for (const u of users.get(t) ?? []) {
      waiting.set(u, waiting.get(u) - 1);
      if (waiting.get(u) === 0) queue.push(u);
    }
  }
  return done;
}`,
    notes: [
      header,
      N(2, 'Puts the starting items into the set supply.', 'A need that is already a starting item never has to be waited for.', 'new Set gives constant-time membership checks.', 'Checking the available list with includes would cost a scan per need.', 'Separating what is given from what must be built.'),
      N(3, 'Creates the map waiting: task → number of needs still missing.', 'A task can be finished exactly when its count reaches 0.', 'A Map from task name to a whole number.', 'An array indexed by task position works too, but names read better in the trace.', 'In-degree counters of a topological sort.'),
      N(4, 'Creates the map users: name → tasks that need it.', 'When a task finishes, only the tasks listed under it can change.', 'A Map from a name to an array of task names; built only for needs that are not starting items.', 'Scanning every task after each finish would bring back the brute force cost.', 'Reverse edges (who depends on me) in a dependency graph.'),
      N(5, 'Starts the queue of tasks that can be finished now.', 'Tasks whose needs are all on hand are the starting points of the chain.', 'An array used first-in first-out with push and shift.', 'A stack (push and pop) finds the same set of tasks in a different order.', 'The ready list of Kahn\'s algorithm.'),
      N(6, 'Visits each task by its index i to count its missing needs.', 'Every task needs its counter and its reverse edges set up before the queue runs.', 'i runs over every task once.', 'Counting lazily inside the queue loop would complicate the bookkeeping.', 'The set-up pass of a topological sort.'),
      N(7, 'Starts this task\'s missing-need count at 0.', 'Only needs that are not starting items will be counted.', 'A local counter for the current task.', 'Starting at the full list length and subtracting supplies works equally well.', 'Counting edges into a node.'),
      N(8, 'Goes through each need r of this task.', 'Each need is either given at the start or must come from another task.', 'for…of walks resources[i] from first to last.', 'An index loop over resources[i] does the same with more noise.', 'Visiting the incoming edges of a node.'),
      N(9, 'Skips a need that is a starting item.', 'It is already on hand, so nothing has to wait for it.', 'One set lookup; continue jumps to the next need.', 'Counting it and subtracting later would only add steps.', 'Ignoring prerequisites that are already met.'),
      N(10, 'Counts this need as missing.', 'The task must wait until this need is produced by another task.', 'need grows by one.', 'Storing the missing names themselves is possible but only the count is used.', 'Raising a node\'s in-degree for each incoming edge.'),
      N(11, 'Creates the list of waiting tasks for r the first time r is seen.', 'The next line appends to this list, so it must exist.', 'Map.has checks for the key; Map.set stores an empty array under it.', 'A default object with ||= would work, but this form shows the check.', 'Building an adjacency list one edge at a time.'),
      N(12, 'Records that this task waits on r.', 'When r is finished, this task\'s count must go down by one.', 'The task name is pushed onto the array stored under r.', 'Storing task indices instead of names works the same way.', 'Adding a reverse edge from a need to the task that uses it.'),
      N(14, 'Stores this task\'s missing-need count.', 'The queue loop lowers it as needs are produced.', 'Map.set under the task\'s name.', 'Writing into the map while counting would need more lookups.', 'Saving each node\'s in-degree.'),
      N(15, 'Queues the task at once if nothing is missing.', 'All its needs are starting items, so it can be finished right away.', 'A count of 0 means every need was skipped as a supply.', 'Waiting to fill the queue in a second loop works the same way.', 'Seeding Kahn\'s queue with in-degree-0 nodes.'),
      N(17, 'Starts the list of finished tasks, empty.', 'Every task taken from the queue is finishable and goes here.', 'An empty array that grows as the queue is drained.', 'Collecting into a set adds nothing; a task enters the queue only once.', 'Recording a topological order.'),
      N(18, 'Keeps going while some task is ready.', 'An empty queue means no other task can ever reach 0 missing needs.', 'Each pass takes one task; each task enters the queue at most once.', 'A for loop over a growing array is the same idea.', 'The main loop of Kahn\'s algorithm.'),
      N(19, 'Takes the oldest ready task t from the queue.', 'Its needs are all on hand, so it can be finished now.', 'shift removes the first element of the array.', 'pop (last element) also works; the finished set is the same.', 'Dequeuing in a breadth-first process.'),
      N(20, 'Records t as finished.', 'It belongs in the answer.', 'push appends t to done.', 'Counting finished tasks only would lose their names.', 'Emitting the next node of a topological order.'),
      N(21, 'Visits each task u that was waiting on t.', 'Only these tasks gain something from t being finished.', 'users.get(t) is t\'s waiting list; ?? [] stands in when nobody waits on t.', 'Scanning all tasks here would cost O(T) per finish.', 'Following outgoing edges of a finished node.'),
      N(22, 'Lowers u\'s missing-need count by one.', 't was one of the things u was waiting for.', 'Reads the count, subtracts one, writes it back.', 'An array of counts indexed by task position avoids the two lookups.', 'Removing an edge in Kahn\'s algorithm.'),
      N(23, 'Queues u if it has nothing left to wait for.', 'All of u\'s needs are now on hand, so it can be finished.', 'A count of exactly 0 is reached once, so u is queued once.', 'Checking <= 0 would hide a counting bug instead of exposing it.', 'Releasing a node whose in-degree drops to zero.'),
      N(26, 'Returns the finished tasks.', 'Tasks still waiting either need a missing item or sit on a loop of tasks that need each other.', 'done holds each finishable task once, in the order they became ready.', 'Returning the leftover tasks would answer the opposite question.', 'The end of a topological sort.'),
    ],
    complexity: { time: 'O(T + S + A)', space: 'O(T + S + A)', reason: 'Every need is read once while counting and every reverse edge is followed once when its task finishes; the set, the counters and the waiting lists hold at most A + T + S entries.' },
  },
  teaching: {
    statement: 'You have a list of tasks. Each task needs some named things, and each of those is either an item you start with or another task that must be finished first. A finished task can be used as often as needed. Return every task that can be finished.',
    inputFormat: 'tasks: the task names. resources: one line per task listing what it needs. available: the items you start with (may be empty).',
    outputFormat: 'The finishable task names, sorted alphabetically and separated by commas, or (none).',
    intuition: 'Draw an arrow from each need to the task that uses it. A task is finishable when every arrow into it comes from something on hand. That is a topological sort: start from tasks whose needs are all starting items and keep releasing tasks whose last missing need was just produced.',
    bruteForce: 'Sweep the task list repeatedly, finishing any task whose needs are all on hand, until a sweep finishes nothing: up to T + 1 sweeps of S needs, O(T × S).',
    optimal: 'Kahn\'s algorithm: count missing needs per task, keep for each name the tasks that wait on it, and drain a queue of tasks whose count is 0. Each need is handled a constant number of times: O(T + S + A).',
    edgeCases: [
      'No starting items → only tasks with no needs could finish, and every task needs something, so nothing finishes.',
      'Two tasks that need each other → neither ever finishes, even if everything else they need is on hand.',
      'A need that is neither a starting item nor a task → that task, and everything that needs it, can never finish.',
      'A task listed before the task it depends on → a single left-to-right pass is not enough.',
    ],
    mistakes: [
      'Doing a single pass over the tasks, which misses chains listed in the wrong order.',
      'Recursing through task needs without tracking the current path, so a loop of tasks recurses forever.',
      'Counting starting items as missing needs, so tasks that only use supplies never enter the queue.',
    ],
    hints: [
      'If a task can be finished, which other tasks might it allow to finish next?',
      'Draw an arrow from each need to the task that uses it. Which algorithm processes such a graph from its sources?',
      'How many of a task\'s needs are still missing? When does that number change?',
    ],
    interview: 'Recognise the dependency graph and say "topological sort". Mention that loops of tasks are why plain recursion needs a visiting set, and that Kahn\'s algorithm handles loops for free: those tasks never reach a count of 0.',
  },
  examples: [
    {
      name: 'A chain listed out of order',
      raw: { tasks: 'toast, bread', resources: 'bread jam\nflour water', available: 'flour, water, jam' },
      why: 'toast needs bread, which is listed after it: the first sweep finishes bread only, the second finishes toast.',
    },
    {
      name: 'Two tasks waiting on each other',
      raw: { tasks: 'tea, cake, pie', resources: 'water\ncake pie sugar\npie cake', available: 'water, sugar' },
      why: 'cake and pie need each other, so neither finishes; tea needs only a starting item.',
    },
    {
      name: 'A missing item blocks a chain',
      raw: { tasks: 'soup, stew', resources: 'salt milk\nsoup water', available: 'water' },
      why: 'soup needs salt and milk, which nobody has; stew needs soup, so the answer is (none).',
    },
    {
      name: 'Nothing to start with',
      raw: { tasks: 'jam', resources: 'fruit', available: '' },
      why: 'An empty list of starting items: the smallest case where nothing can be done.',
    },
  ],
  generate(rand) {
    const tCount = randInt(rand, 1, MAX_TASKS);
    const tasks = TASK_POOL.slice().sort(() => rand() - 0.5).slice(0, tCount);
    const items = ITEM_POOL.slice().sort(() => rand() - 0.5);
    const available = items.slice(0, randInt(rand, 0, MAX_AVAILABLE));
    const names = [...items, ...tasks];
    const lines = tasks.map(() => {
      const count = randInt(rand, 1, MAX_NEEDS);
      const pick = new Set<string>();
      for (let k = 0; k < count * 2 && pick.size < count; k++) {
        const useTask = rand() < 0.4;
        const from = useTask ? tasks : rand() < 0.85 ? available.length > 0 ? available : items : items;
        pick.add(from[randInt(rand, 0, from.length - 1)] ?? 'salt');
      }
      if (pick.size === 0) pick.add(names[0] ?? 'salt');
      return [...pick].join(' ');
    });
    return { tasks: tasks.join(', '), resources: lines.join('\n'), available: available.join(', ') };
  },
});
