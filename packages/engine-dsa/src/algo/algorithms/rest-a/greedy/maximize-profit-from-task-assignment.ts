import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly workers: number[];
  /** Each task is [skill needed, profit]. */
  readonly tasks: Array<[number, number]>;
}

const MAX_W = 8;
const MAX_T = 8;
const MAX_SKILL = 20;
const MAX_PROFIT = 100;

const header = solveNote(
  'returns the largest total profit when each worker may do one task of exactly their skill and one extra worker may do any single task',
  'workers and tasks',
  'A plain function is enough: the work is grouping, sorting and a few passes over arrays.',
  'Matching people or machines to jobs that need an exact qualification, with one flexible helper to spare.',
);

function parseTasks(raw: string | undefined): Parsed<Array<[number, number]>> {
  const text = (raw ?? '').trim();
  if (text === '') return err('tasks', 'Enter at least one task as skill:profit, for example 3:40, 5:10.');
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length > MAX_T) return err('tasks', `${S(parts.length)} tasks is over the limit of ${S(MAX_T)}.`);
  const out: Array<[number, number]> = [];
  for (const p of parts) {
    const m = /^(\d+):(\d+)$/.exec(p);
    if (m === null) return err('tasks', `"${p}" is not of the form skill:profit, such as 3:40.`);
    const skill = Number(m[1]);
    const profit = Number(m[2]);
    if (skill < 1 || skill > MAX_SKILL) return err('tasks', `Skill ${S(skill)} in "${p}" is outside 1 to ${S(MAX_SKILL)}.`);
    if (profit < 1 || profit > MAX_PROFIT) return err('tasks', `Profit ${S(profit)} in "${p}" is outside 1 to ${S(MAX_PROFIT)}.`);
    out.push([skill, profit]);
  }
  return { ok: true, input: out };
}

/** One row per task: skill, profit and whether a worker has taken it. */
function taskPic(input: In, used: boolean[], hot: number | null): Viz {
  const cells = input.tasks.map(([s, p], t) => [S(s), S(p), used[t] === true ? 'taken' : 'free']);
  return gridViz(cells, {
    rowLabels: input.tasks.map((_, t) => `task ${S(t)}`),
    colLabels: ['skill', 'profit', 'state'],
    tones: input.tasks.map((_, t) => [0, 1, 2].map(() => (t === hot ? ('on' as const) : used[t] === true ? ('done' as const) : ('plain' as const)))),
    depsLabel: 'the task being looked at',
  });
}

/** One row per skill group: the profits still unclaimed, smallest first. */
function groupPic(v: Vars): Viz {
  const g = v['groups'];
  const rows: string[][] = [];
  const labels: string[] = [];
  if (g instanceof Map) {
    for (const [skill, list] of g as Map<number, number[]>) {
      labels.push(`skill ${S(skill)}`);
      rows.push([list.length === 0 ? '(none left)' : list.join(', ')]);
    }
  }
  const tail = [`total ${typeof v['total'] === 'number' ? S(v['total']) : '-'}`, `extra ${typeof v['extra'] === 'number' ? S(v['extra']) : '-'}`];
  rows.push([tail.join(', ')]);
  labels.push('so far');
  return gridViz(rows, { rowLabels: labels, colLabels: ['profits left'], depsLabel: 'the group a worker draws from' });
}

export const maximizeProfitFromTaskAssignment = problem<In, number>({
  id: 'maximize-profit-from-task-assignment',
  title: 'Maximize Profit from Task Assignment',
  source: restCredit(1037, 'Maximize Profit from Task Assignment', [
    tufPage('maximize-profit-from-task-assignment', 'Maximize Profit from Task Assignment'),
    doocs(3476, 'Maximize Profit from Task Assignment'),
    leetcode('maximize-profit-from-task-assignment', 3476, 'Maximize Profit from Task Assignment'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1037'],
  fields: [
    { name: 'workers', label: 'Worker skills', hint: `Whole numbers from 1 to ${S(MAX_SKILL)}, separated by commas. 1 to ${S(MAX_W)} workers.` },
    { name: 'tasks', label: 'Tasks (skill:profit)', hint: `Pairs like 3:40, 5:10. Skill 1 to ${S(MAX_SKILL)}, profit 1 to ${S(MAX_PROFIT)}. 1 to ${S(MAX_T)} tasks.` },
  ],
  limits: `1–${S(MAX_W)} workers with skills 1–${S(MAX_SKILL)}; 1–${S(MAX_T)} tasks with skill 1–${S(MAX_SKILL)} and profit 1–${S(MAX_PROFIT)}. (The original allows 10⁵ workers and tasks with values up to 10⁹, so its total needs 64-bit integers; small values keep every match visible.)`,
  parse(raw): Parsed<In> {
    const w = intList(raw['workers'], 'workers', { min: 1, max: MAX_W, lo: 1, hi: MAX_SKILL });
    if (!w.ok) return w;
    const t = parseTasks(raw['tasks']);
    if (!t.ok) return t;
    return { ok: true, input: { workers: w.input, tasks: t.input } };
  },
  oracle({ workers, tasks }) {
    const count = new Map<number, number>();
    for (const w of workers) count.set(w, (count.get(w) ?? 0) + 1);
    const skills = [...new Set(tasks.map(([s]) => s))];
    let total = 0;
    let spare = 0;
    for (const s of skills) {
      const desc = tasks.filter(([k]) => k === s).map(([, p]) => p).sort((a, b) => b - a);
      const k = count.get(s) ?? 0;
      total += desc.slice(0, k).reduce((a, b) => a + b, 0);
      spare = Math.max(spare, desc[k] ?? 0);
    }
    return total + spare;
  },
  format: (o) => S(o),
  pic: (v) => groupPic(v),
  brute: {
    name: 'Each worker scans all tasks for their best match',
    idea: 'For every worker, look through every task and pick the most profitable one that is still free and needs exactly that worker\'s skill. When all workers are done, one more scan finds the most profitable free task for the extra worker. n workers times m tasks comparisons.',
    watch: ['w', 't', 'pick', 'used', 'total', 'extra'],
    pic(v, input) {
      const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : input.tasks.map(() => false);
      const hot = typeof v['t'] === 'number' ? v['t'] : typeof v['pick'] === 'number' && v['pick'] >= 0 ? v['pick'] : null;
      return taskPic(input, used, hot);
    },
    listing: `function solve({ workers, tasks }) {
  const used = tasks.map(() => false);
  let total = 0;
  for (const w of workers) {
    let pick = -1;
    for (let t = 0; t < tasks.length; t++) {
      if (!used[t] && tasks[t][0] === w && (pick === -1 || tasks[t][1] > tasks[pick][1])) {
        pick = t;
      }
    }
    if (pick !== -1) {
      used[pick] = true;
      total += tasks[pick][1];
    }
  }
  let extra = 0;
  for (let t = 0; t < tasks.length; t++) {
    if (!used[t] && tasks[t][1] > extra) {
      extra = tasks[t][1];
    }
  }
  return total + extra;
}`,
    notes: [
      header,
      N(2, 'Marks every task as not yet taken.', 'A task can be done by one worker only, so taken tasks must be skipped later.', 'map builds an array of false, one entry per task.', 'Removing taken tasks from a copy of the list would shift indices around.', 'Tracking which items of a list have been used up.'),
      N(3, 'Starts the profit from regular workers at 0.', 'Each matched task adds its profit here.', 'A running sum that only ever grows.', 'Summing at the end from the used flags would also work.', 'Accumulating a total.'),
      N(4, 'Takes the workers one at a time.', 'Each worker may claim at most one task.', 'for...of gives each skill value in turn.', 'The order of workers does not change the total, because workers with the same skill are interchangeable.', 'Handing out items to a list of takers.'),
      N(5, 'Starts this worker with no chosen task.', 'The scan below may find no task of this skill at all.', '-1 is not a valid index, so it means "nothing yet".', 'Using null as the marker reads the same.', 'A sentinel for "not found yet".'),
      N(6, 'Looks at every task in turn.', 'Any task might be the best free one of this skill.', 't runs over every index of tasks.', 'Grouping tasks by skill first avoids looking at the wrong skills; that is the optimal approach.', 'A linear scan for the best candidate.'),
      N(7, 'Checks that task t is free, needs this exact skill and pays more than the current pick.', 'Only such a task is a better choice for this worker.', 'The three tests are joined by &&, and pick === -1 lets the first match in.', 'Splitting into nested ifs is equivalent but longer.', 'Filtering and comparing in one scan.'),
      N(8, 'Chooses task t for now.', 'It is the most profitable free match seen so far.', 'Stores the index so its profit and flag can be reached later.', 'Storing the profit only would lose which task to mark.', 'Updating the best candidate of a scan.'),
      N(11, 'Checks whether any task matched this worker.', 'A worker whose skill no free task needs earns nothing.', 'pick is still -1 when nothing matched.', 'Skipping the check would mark index -1, which is wrong.', 'Acting only when a search succeeded.'),
      N(12, 'Marks the chosen task as taken.', 'Later workers of the same skill must not take it again.', 'Sets its flag to true.', 'Deleting it from the array would shift every later index.', 'Consuming an item.'),
      N(13, 'Adds the chosen task\'s profit.', 'Taking the most profitable match is never worse: workers of the same skill are interchangeable.', 'total grows by the task\'s profit.', 'Taking any match instead of the best one could lose profit.', 'Greedy choice of the largest available value.'),
      N(16, 'Starts the extra worker\'s profit at 0.', 'If every task is taken, the extra worker earns nothing.', 'A running maximum starting below every profit.', 'Starting at -1 would need a fix-up when nothing is free.', 'A running maximum with a safe start.'),
      N(17, 'Looks at every task again.', 'The extra worker may take any free task, whatever its skill.', 't runs over every index.', 'Keeping a list of free tasks would avoid this pass but cost memory.', 'A final scan for the best leftover.'),
      N(18, 'Checks whether task t is free and pays more than the best leftover so far.', 'The extra worker should take the single most profitable free task.', 'Two tests joined by &&.', 'Sorting the free tasks first would cost more than one scan.', 'Finding a maximum with a filter.'),
      N(19, 'Records this task\'s profit as the extra worker\'s best.', 'It is the largest free profit seen so far.', 'A plain assignment.', 'Math.max would do the same in one call.', 'Updating a running maximum.'),
      N(22, 'Returns the regular workers\' profit plus the extra worker\'s.', 'Those are the only two sources of profit.', 'One addition of the two partial totals.', 'Adding the extra profit into total first changes nothing.', 'Combining partial results.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(m)', reason: 'Each of the n workers scans all m tasks, then one more scan of m tasks; only one flag per task is stored.' },
  },
  optimal: {
    name: 'Group profits by skill, sorted, and pop the best',
    idea: 'Put each task\'s profit into a list for its skill and sort each list. A worker simply removes the largest profit from the list of their skill. Afterwards, the best leftover for the extra worker is the largest remaining profit, which sits at the end of some list.',
    watch: ['skill', 'profit', 'groups', 'w', 'list', 'total', 'extra'],
    listing: `function solve({ workers, tasks }) {
  const groups = new Map();
  for (const [skill, profit] of tasks) {
    if (!groups.has(skill)) {
      groups.set(skill, []);
    }
    groups.get(skill).push(profit);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a - b);
  }
  let total = 0;
  for (const w of workers) {
    const list = groups.get(w);
    if (list !== undefined && list.length > 0) {
      total += list.pop();
    }
  }
  let extra = 0;
  for (const list of groups.values()) {
    if (list.length > 0) {
      extra = Math.max(extra, list[list.length - 1]);
    }
  }
  return total + extra;
}`,
    notes: [
      header,
      N(2, 'Creates a map from skill to the profits of tasks needing that skill.', 'A worker can only ever take tasks of their own skill, so grouping by skill puts their choices in one place.', 'A Map keyed by the skill number.', 'A plain object would turn the keys into strings; a Map keeps numbers.', 'Bucketing items by a key before processing them.'),
      N(3, 'Takes each task as a pair of skill and profit.', 'Every task must land in its skill\'s group.', 'The pair is unpacked into two names by destructuring.', 'Indexing task[0] and task[1] works but reads worse.', 'Filling buckets in one pass.'),
      N(4, 'Checks whether this skill has a group yet.', 'The first task of a skill needs a fresh list.', 'Map.has only reads, so the check has no side effect.', 'Using get with a default of [] needs a set afterwards anyway.', 'Creating a bucket on first use.'),
      N(5, 'Creates an empty list for this skill.', 'The profit below needs somewhere to go.', 'Map.set stores a new array under the skill.', 'Creating lists for every possible skill up front would waste space.', 'Lazily creating a bucket.'),
      N(7, 'Adds the task\'s profit to its skill\'s list.', 'The list now holds every profit available to workers of this skill.', 'Map.get returns the list and push appends.', 'Storing the whole task pair is unnecessary: the skill is already the key.', 'Appending to a bucket.'),
      N(9, 'Goes through each skill\'s list of profits.', 'Every list must be ordered before workers draw from it.', 'Map.values gives the lists themselves, so sorting changes them in the map.', 'A max-heap per skill does the same job with a heap instead of a sort.', 'Preparing each bucket once.'),
      N(10, 'Sorts the list from smallest to largest profit.', 'The largest profit then sits at the end, where pop removes it in constant time.', 'sort with a - b compares as numbers.', 'Sorting descending and taking from the front would make each removal slow.', 'Sorting so the best item is at the cheap end.'),
      N(12, 'Starts the regular workers\' profit at 0.', 'Each worker who finds a task adds its profit here.', 'A running sum that only ever grows.', 'Nothing simpler is needed.', 'Accumulating a total.'),
      N(13, 'Takes the workers one at a time.', 'Each worker claims at most one task.', 'for...of over the skill values.', 'Counting workers per skill and taking that many from each list is equivalent.', 'Serving each taker in turn.'),
      N(14, 'Looks up the list of profits for this worker\'s skill.', 'Only that list holds tasks this worker may do.', 'Map.get returns the list, or undefined if no task needs this skill.', 'Scanning every task, as in the brute force, costs m per worker.', 'Constant-time access to a bucket.'),
      N(15, 'Checks that the list exists and still has a task in it.', 'Without a task of this skill the worker earns nothing.', 'Both tests only read, so the condition has no side effect.', 'Deleting empty lists from the map would also work.', 'Guarding an empty bucket.'),
      N(16, 'Takes the largest remaining profit of this skill.', 'Workers of one skill are interchangeable, so giving each the best remaining task loses nothing.', 'pop removes and returns the last, largest, element.', 'Taking any other task could leave a bigger profit unused.', 'Greedy removal of the best item.'),
      N(19, 'Starts the extra worker\'s profit at 0.', 'If every task was taken, the extra worker earns nothing.', 'A running maximum with a safe start.', 'Starting at -Infinity would need a fix-up for the empty case.', 'A running maximum.'),
      N(20, 'Goes through every skill\'s list once more.', 'The extra worker may take a leftover task of any skill.', 'Map.values gives each list as it is after the workers.', 'Keeping a single global sorted list would need removals from it too.', 'A final pass over the buckets.'),
      N(21, 'Checks whether this skill still has a task left.', 'An empty list offers nothing to the extra worker.', 'A length test, which only reads.', 'Reading list[list.length - 1] on an empty list gives undefined.', 'Guarding an empty bucket.'),
      N(22, 'Keeps the larger of the best leftover so far and this list\'s top.', 'Each list is sorted, so its last element is its largest leftover.', 'Math.max with the last element.', 'Scanning every element of each list gives the same answer more slowly.', 'Taking a maximum of bucket maxima.'),
      N(25, 'Returns the regular workers\' profit plus the extra worker\'s.', 'Together they are the whole profit.', 'One addition of the two partial totals.', 'Nothing else contributes profit.', 'Combining partial results.'),
    ],
    complexity: { time: 'O(n + m log m)', space: 'O(m)', reason: 'Grouping is O(m), sorting all lists together is O(m log m), each of the n workers pops in O(1), and the last pass is O(m). The lists hold the m profits. (A heap per skill gives the O((n + m) log m) bound quoted for the original.)' },
  },
  teaching: {
    statement: 'Each worker has a skill level and each task has a required skill and a profit. A worker can do at most one task, and only one whose required skill equals the worker\'s skill exactly. Each task can be done once. Besides the listed workers there is one extra worker who may do any one task regardless of skill. Return the largest total profit you can collect.',
    inputFormat: 'workers: the skill of each worker. tasks: pairs skill:profit, one per task.',
    outputFormat: 'One number: the maximum total profit.',
    intuition: 'Skills never mix: a worker of skill 3 only competes for skill-3 tasks. Within one skill, workers are identical, so they should take that skill\'s most profitable tasks. Whatever is left over in any skill is open to the extra worker, who takes the single best leftover.',
    bruteForce: 'For each worker scan all tasks for the best free task of their skill, then scan once more for the best free task: O(n·m) time.',
    optimal: 'Group profits by skill and sort each group; each worker pops the top of their group; the extra worker takes the largest remaining top: O(n + m log m).',
    edgeCases: [
      'A single worker and a single task of a different skill: only the extra worker can earn, taking that task.',
      'Every task gets taken by a regular worker: the extra worker earns 0.',
      'Several workers of the same skill share one group and take its tasks in order of profit.',
      'In the original limits profits reach 10⁹ and there are 10⁵ tasks, so the total needs a 64-bit integer.',
    ],
    mistakes: [
      'Letting the extra worker pick first: they might take a task a regular worker could have done, losing that worker\'s profit.',
      'Letting a worker take a task of a different skill (for example a lower one).',
      'Forgetting the extra worker entirely, or letting them do two tasks.',
    ],
    hints: ['Do workers of different skills ever compete for the same task?', 'Among workers of one skill, which tasks should they take?', 'Once all regular workers are done, what is the best thing left for the extra worker?'],
    interview: 'Point out that groups by skill are independent, argue why the best tasks of a group go to that group\'s workers, and only then add the extra worker. Mention the heap variant and 64-bit totals for the real limits.',
  },
  examples: [
    { name: 'Mixed skills with a leftover', raw: { workers: '2, 3, 2, 7', tasks: '2:30, 3:12, 2:50, 2:45, 5:20, 3:8' }, why: 'Two skill-2 workers take 50 and 45, the skill-3 worker takes 12, the skill-7 worker finds nothing, and the extra worker takes 30, the best leftover: 137.' },
    { name: 'One worker, wrong skill', raw: { workers: '4', tasks: '9:15' }, why: 'The smallest case: the only worker cannot do the only task, so only the extra worker earns: 15.' },
    { name: 'Every task taken', raw: { workers: '1, 1, 6', tasks: '1:10, 6:3, 1:4' }, why: 'Regular workers take all three tasks, so the extra worker earns 0: 17.' },
  ],
  generate(rand) {
    const skills = randInt(rand, 1, 5);
    const nw = randInt(rand, 1, MAX_W);
    const nt = randInt(rand, 1, MAX_T);
    const workers = Array.from({ length: nw }, () => randInt(rand, 1, skills));
    const tasks = Array.from({ length: nt }, () => `${S(randInt(rand, 1, skills))}:${S(randInt(rand, 1, rand() < 0.5 ? 20 : MAX_PROFIT))}`);
    return { workers: workers.join(', '), tasks: tasks.join(', ') };
  },
});
