import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface Task {
  readonly id: number;
  readonly title: string;
  readonly status: number;
}

interface In {
  readonly tasks: Task[];
  readonly target: number;
}

const TITLE = 'Count Tasks by Status';
const MAX = 8;
const STAGE = ['Pending', 'InProgress', 'Completed'];
const WORDS = ['Plan', 'Code', 'Test', 'Ship', 'Fix', 'Review', 'Docs', 'Deploy', 'Sync'];

const header = solveNote(
  'returns how many tasks in the list have the status target',
  'tasks, a list of {id, title, status} records, and target, the status to count',
  'A plain function over a list of records; ids and titles are carried but never needed.',
  'Dashboards and to-do apps that show "3 pending, 5 done" next to a filter.',
);

function taskList(raw: string | undefined): Parsed<Task[]> {
  const lines = (raw ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length > MAX) return err('tasks', `${S(lines.length)} tasks is over the limit of ${S(MAX)}.`);
  const out: Task[] = [];
  for (const line of lines) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 3) return err('tasks', `"${line}" should be three items: id, title, status.`);
    const [a, b, c] = parts as [string, string, string];
    if (!/^\d+$/.test(a) || Number(a) > 1e9) return err('tasks', `Task id "${a}" must be a whole number from 0 to 1000000000.`);
    if (!/^[A-Za-z]{1,12}$/.test(b)) return err('tasks', `Title "${b}" must be 1 to 12 English letters.`);
    if (!/^[012]$/.test(c)) return err('tasks', `Status "${c}" must be 0, 1 or 2.`);
    out.push({ id: Number(a), title: b, status: Number(c) });
  }
  return { ok: true, input: out };
}

export const countTasksByStatus = problem<In, number>({
  id: 'count-tasks-by-status',
  title: TITLE,
  source: restCredit(1453, TITLE, [tufPage('count-tasks-by-status', TITLE)]),
  family: 'array',
  catalogueIds: ['t1453'],
  fields: [
    { name: 'tasks', label: 'Tasks', hint: `0 to ${S(MAX)} tasks, one per line (or split by ;), each "id title status" such as 7 Plan 0.` },
    { name: 'target', label: 'Target status', hint: '0 Pending, 1 InProgress, 2 Completed.' },
  ],
  limits: `0–${S(MAX)} tasks (the original allows up to 10,000); ids 0 to 1,000,000,000 and may repeat, as in the original; titles of 1–12 English letters (the original allows up to 100); status and target 0, 1 or 2.`,
  parse(raw): Parsed<In> {
    const t = taskList(raw['tasks']);
    if (!t.ok) return t;
    const g = intValue(raw['target'], 'target', 0, 2);
    if (!g.ok) return g;
    return { ok: true, input: { tasks: t.input, target: g.input } };
  },
  oracle({ tasks, target }) {
    return tasks.map((t) => S(t.status)).join('').split(S(target)).length - 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const rows: string[][] = input.tasks.map((t) => [S(t.id), t.title, `${S(t.status)} ${STAGE[t.status] ?? ''}`]);
    const tally = Array.isArray(v['tally']) ? (v['tally'] as unknown[]).map(S).join(' / ') : '';
    const count = typeof v['count'] === 'number' ? S(v['count']) : '';
    rows.push(['', tally === '' ? 'count' : 'tally 0/1/2', tally === '' ? count : tally]);
    return gridViz(rows, {
      rowLabels: rows.map((_, k) => (k < input.tasks.length ? `[${S(k)}]` : 'so far')),
      colLabels: ['id', 'title', 'status'],
      tones: rows.map((_, k) => [0, 1, 2].map((): 'on' | 'done' | 'plain' => (k === i ? 'on' : k < input.tasks.length && input.tasks[k]?.status === input.target && (i < 0 || k < i) ? 'done' : 'plain'))),
      current: i >= 0 && i < input.tasks.length ? [i, 2] : null,
      depsLabel: `tasks in order; target status ${S(input.target)} (${STAGE[input.target] ?? ''})`,
    });
  },
  brute: {
    name: 'Tally every status, then read the target one',
    idea: 'Keep one counter for each of the three statuses and add every task to the counter of its own status. When the list is done, the counter for target is the answer. It counts more than was asked, which is why it is the plain first idea rather than the lean one.',
    watch: ['tally', 'i', 'st'],
    listing: `function solve({ tasks, target }) {
  const tally = [0, 0, 0];
  for (let i = 0; i < tasks.length; i++) {
    const st = tasks[i].status;
    tally[st] += 1;
  }
  return tally[target];
}`,
    notes: [
      header,
      N(2, 'Creates one counter for each of the three statuses.', 'Every task will be added to exactly one of them.', 'Index 0 counts Pending, 1 InProgress and 2 Completed.', 'A map from status to count would also work and allow more statuses.', 'Bucket counting when the set of keys is small and known.'),
      N(3, 'Visits every task in the list once.', 'Each task has to be looked at to know its status.', 'i runs from 0 up to tasks.length - 1; an empty list skips the loop.', 'A for...of loop reads the same; the index makes the picture clearer.', 'A single pass over a list of records.'),
      N(4, 'Reads the status of task i.', 'Only the status matters; the id and title are ignored.', 'Takes the status field of the record, a number 0 to 2.', 'Reading tasks[i].status inline on the next line works too.', 'Pulling one field out of a struct or object.'),
      N(5, 'Adds this task to the counter for its status.', 'After the loop each counter holds the size of its group.', 'Uses the status as an index into tally.', 'Counting only when st equals target saves two counters; that is the optimal version.', 'Histogram building: one bucket per value.'),
      N(7, 'Returns the counter for the target status.', 'It counted every task whose status is target.', 'Indexes tally with target; it is 0 when the list was empty.', 'Returning the whole tally would answer every status at once.', 'Reading one bucket out of a histogram.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n tasks is visited once; the three counters do not grow with n.' },
  },
  optimal: {
    name: 'One counter, compared against target',
    idea: 'Only one status is asked about, so keep a single counter. Walk the list once and add one each time a task has exactly the target status. Ids may repeat, but every task is a separate entry, so duplicates are counted too.',
    watch: ['count', 'i'],
    listing: `function solve({ tasks, target }) {
  let count = 0;
  for (let i = 0; i < tasks.length; i++) {
    if (tasks[i].status === target) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of matching tasks at zero.', 'No task has been checked yet, and an empty list must give 0.', 'A plain number that only ever goes up.', 'Starting at 1 or counting from the end would only add confusion.', 'A running count before a filter loop.'),
      N(3, 'Visits every task in the list once.', 'Any task, anywhere in the list, may have the target status.', 'i runs from 0 up to tasks.length - 1.', 'Stopping early is impossible: a later task could still match.', 'A full scan, as in any count-matching-items problem.'),
      N(4, 'Checks whether task i has the target status.', 'Only matching tasks should be counted.', 'Compares the status field with target using strict equality.', 'Comparing titles or ids would count the wrong thing.', 'Filtering records on one field.'),
      N(5, 'Adds one to the count for this matching task.', 'Each match is a separate task, even if its id repeats another.', 'count++ raises the count by one.', 'Collecting the matches in a new list wastes memory when only the number is needed.', 'Counting the items that pass a test.'),
      N(8, 'Returns the number of matching tasks.', 'The loop has looked at every task, so the count is final.', 'Hands back count, which is 0 if nothing matched.', 'Returning inside the loop would stop counting too soon.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the n tasks with one comparison each and a single counter.' },
  },
  teaching: {
    statement: 'Each task has a numeric id, a title and a status: 0 Pending, 1 InProgress or 2 Completed. Given a list of tasks and a target status, return how many tasks have that status. Ids may repeat; every entry in the list counts as its own task.',
    inputFormat: 'tasks: zero or more lines "id title status"; target: 0, 1 or 2.',
    outputFormat: 'One whole number: how many tasks have status equal to target.',
    intuition: 'This is "count the items that pass a test". The test only looks at the status field; the id and title are there to make the record realistic.',
    bruteForce: 'Count all three statuses into three buckets, then read the target bucket: O(n) time.',
    optimal: 'Keep one counter and add one for each task whose status equals target: O(n) time, O(1) space.',
    edgeCases: ['No tasks at all: the answer is 0.', 'No task has the target status: the answer is 0.', 'Two tasks share an id: both still count.', 'Every task has the target status: the answer is the list length.'],
    mistakes: ['Counting distinct ids, which undercounts when ids repeat.', 'Mixing up the code numbers, for example treating 1 as Completed.', 'Returning early after the first match.'],
    hints: ['Which field of a task decides whether it is counted?', 'Do you need to remember anything except a running number?'],
    interview: 'A warm-up on records and enums. Mention that the id and title play no part, that duplicates count, and that a full histogram is the natural extension when several statuses are asked about.',
  },
  examples: [
    { name: 'Mixed board', raw: { tasks: '4 Plan 0\n9 Code 1\n4 Test 0\n2 Ship 2\n7 Fix 0', target: '0' }, why: 'Three pending tasks, two of them sharing id 4; both still count.' },
    { name: 'No match', raw: { tasks: '1 Review 2\n5 Docs 1', target: '0' }, why: 'Nothing is pending, so the answer is 0.' },
    { name: 'Empty board', raw: { tasks: '', target: '1' }, why: 'An empty list: the loop never runs and the answer is 0.' },
    { name: 'All completed', raw: { tasks: '3 Deploy 2;8 Sync 2;6 Plan 2', target: '2' }, why: 'Every task matches, so the answer is the length of the list.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 0 : randInt(rand, 1, MAX);
    const lines: string[] = [];
    for (let k = 0; k < n; k++) lines.push(`${S(randInt(rand, 0, 9))} ${WORDS[randInt(rand, 0, WORDS.length - 1)] ?? 'Plan'} ${S(randInt(rand, 0, 2))}`);
    return { tasks: lines.join('\n'), target: S(randInt(rand, 0, 2)) };
  },
});
