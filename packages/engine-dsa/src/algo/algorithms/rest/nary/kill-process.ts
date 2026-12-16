import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly pid: number[];
  readonly ppid: number[];
  readonly kill: number;
}

const MAX_N = 10;

const header = solveNote(
  'returns the ids of the process kill and of every process below it in the process tree',
  'pid (process ids), ppid (each one\'s parent id, 0 for the root) and kill (the id to stop)',
  'A plain function; the parent-to-children table is built inside it from the two lists.',
  'Stopping a program together with every helper it started, or deleting a folder with everything inside it.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.pid.length ? v['i'] : null;
  const kids = v['kids'];
  if (kids instanceof Map && kids.size > 0) {
    const rows = [...(kids as Map<number, number[]>)].map(([k, c]) => [`${S(k)} →`, c.join(', ')] as const);
    const x = typeof v['x'] === 'number' && Array.isArray(v['dead']) && (v['dead'] as unknown[]).length > 0 ? `${S(v['x'])} →` : null;
    return hashViz(input.pid, rows, x === null ? i : null, x, null);
  }
  const dead = list(v['dead']);
  return hashViz(input.pid, dead.map((d) => [S(d), 'stopped'] as const), i, null, null);
}

/** Independent answer: climb from every process to the root and see whether kill is on the way. */
function climbAll({ pid, ppid, kill }: In): number[] {
  const up = new Map<number, number>(pid.map((p, k) => [p, ppid[k] ?? 0]));
  const out: number[] = [];
  for (const p of pid) {
    let c = p;
    while (c !== 0 && c !== kill) c = up.get(c) ?? 0;
    if (c === kill) out.push(p);
  }
  return out;
}

export const killProcess = problem<In, number[]>({
  id: 'kill-process',
  title: 'Kill Process',
  source: restCredit(372, 'Kill Process', [
    tufPage('kill-process', 'Kill Process'),
    doocs(582, 'Kill Process'),
    leetcode('kill-process', 582, 'Kill Process'),
  ]),
  family: 'tree',
  catalogueIds: ['t0372'],
  fields: [
    { name: 'pid', label: 'Process ids (pid)', hint: `Distinct whole numbers 1 to 50, separated by commas. 1 to ${S(MAX_N)} of them.` },
    { name: 'ppid', label: 'Parent ids (ppid)', hint: 'Same count as pid: the parent of each process, in the same order. Exactly one is 0 (the root); the others must be ids from pid.' },
    { name: 'kill', label: 'Process to stop (kill)', hint: 'One of the ids in pid.' },
  ],
  limits: `1–${S(MAX_N)} processes, ids 1–50, exactly one root (parent 0), the parents forming one tree; kill is one of the ids. (The original allows 5 · 10⁴ processes.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['pid'], 'pid', { min: 1, max: MAX_N, lo: 1, hi: 50 });
    if (!p.ok) return p;
    const q = intList(raw['ppid'], 'ppid', { min: 1, max: MAX_N, lo: 0, hi: 50 });
    if (!q.ok) return q;
    const pid = p.input;
    const ppid = q.input;
    if (ppid.length !== pid.length) return err('ppid', `ppid has ${S(ppid.length)} numbers but pid has ${S(pid.length)}; give one parent per process.`);
    if (new Set(pid).size !== pid.length) return err('pid', 'Every process id must be different.');
    const roots = ppid.filter((x) => x === 0).length;
    if (roots !== 1) return err('ppid', `Exactly one process must have parent 0 (the root); found ${S(roots)}.`);
    const up = new Map<number, number>(pid.map((x, k) => [x, ppid[k] ?? 0]));
    for (const [k, par] of ppid.entries()) {
      if (par !== 0 && !up.has(par)) return err('ppid', `Parent ${S(par)} (of process ${S(pid[k] ?? 0)}) is not in pid.`);
    }
    for (const x of pid) {
      let c = x;
      let steps = 0;
      while (c !== 0 && steps <= pid.length) {
        c = up.get(c) ?? 0;
        steps++;
      }
      if (c !== 0) return err('ppid', `Following parents up from process ${S(x)} goes round in a loop; the parents must form one tree.`);
    }
    const k = intValue(raw['kill'], 'kill', 1, 50);
    if (!k.ok) return k;
    if (!up.has(k.input)) return err('kill', `${S(k.input)} is not one of the process ids.`);
    return { ok: true, input: { pid, ppid, kill: k.input } };
  },
  oracle: climbAll,
  format: (o) => `[${[...o].sort((a, b) => a - b).join(', ')}]`,
  pic,
  brute: {
    name: 'Sweep the list until nothing new stops',
    idea: 'Start with only kill stopped. Sweep the whole list: any process whose parent is stopped (and which is not stopped yet) stops too. Repeat sweeps until one sweep adds nobody. Simple, but a deep tree listed in an unlucky order needs a sweep per level.',
    watch: ['i', 'grew', 'dead'],
    listing: `function solve({ pid, ppid, kill }) {
  const dead = [kill];
  let grew = true;
  let i = 0;
  while (grew) {
    grew = false;
    for (i = 0; i < pid.length; i++) {
      if (dead.includes(ppid[i]) && !dead.includes(pid[i])) {
        dead.push(pid[i]);
        grew = true;
      }
    }
  }
  return dead;
}`,
    notes: [
      header,
      N(2, 'Starts the stopped list, dead, with kill alone.', 'kill is always stopped; everything else is found from it.', 'A one-element array.', 'A Set would make the membership tests O(1), which is the next idea.', 'Seeding a closure that grows by rules.'),
      N(3, 'Sets grew to true so the first sweep happens.', 'The loop runs while the last sweep found someone new.', 'A plain boolean flag.', 'A do-while loop would avoid the forced true, but the listing rules forbid it.', 'Repeat-until-stable loops.'),
      N(4, 'Declares i, the position in the lists being checked.', 'Declared once so the panel shows it across sweeps.', 'A plain let; the for loop sets it.', 'let i inside the for header would hide it between sweeps.', 'Index loops over parallel lists.'),
      N(5, 'Sweeps again while the last sweep stopped someone.', 'A newly stopped process may have children earlier in the list that were skipped.', 'grew is checked before each sweep.', 'Running exactly n sweeps also works but wastes the sweeps after nothing changes.', 'Iterating until a fixed point.'),
      N(6, 'Clears grew at the start of the sweep.', 'Only a change in this sweep should allow another one.', 'Set to false; any addition sets it back to true.', 'Counting additions instead of a flag works the same.', 'Detecting a fixed point.'),
      N(7, 'Looks at each process i in list order.', 'Every process may have a stopped parent.', 'i runs from 0 to n - 1 over the parallel lists.', 'Walking only children of stopped processes needs a children table, the optimal idea.', 'A full sweep over the input.'),
      N(8, 'Checks that i\'s parent is stopped and i itself is not yet.', 'A child of a stopped process stops; adding it twice would be wrong.', 'Two linear searches in dead with includes.', 'A Set for dead would make each test O(1).', 'Applying a propagation rule.'),
      N(9, 'Adds process i to the stopped list.', 'Its parent is stopped, so it is part of the subtree.', 'push appends its id.', 'Recording the index instead of the id would need converting back.', 'Growing a closure.'),
      N(10, 'Notes that this sweep found someone new.', 'i\'s own children may sit earlier in the list, so another sweep is needed.', 'Sets the flag to true.', 'Restarting the sweep at once is also correct but slower to reason about.', 'Detecting a change in a fixed-point loop.'),
      N(14, 'Returns the stopped ids.', 'A sweep added nobody, so the subtree is complete.', 'dead lists the ids in the order they were found; the output is shown sorted.', 'Sorting here is fine too; the problem accepts any order.', 'Returning the result of a closure.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Up to n sweeps (a chain listed bottom-up), each checking n processes with two O(n) searches of the stopped list. The stopped list holds at most n ids.' },
  },
  optimal: {
    name: 'Children table, then a breadth-first walk from kill',
    idea: 'One pass builds a table from each parent id to its children. Then walk down from kill with a queue: every process taken from the queue is stopped and its children are queued. Each process is touched a constant number of times.',
    watch: ['i', 'kids', 'x', 'queue', 'dead'],
    listing: `function solve({ pid, ppid, kill }) {
  const kids = new Map();
  let i = 0;
  for (i = 0; i < pid.length; i++) {
    if (!kids.has(ppid[i])) kids.set(ppid[i], []);
    kids.get(ppid[i]).push(pid[i]);
  }
  const dead = [];
  const queue = [kill];
  let x = 0;
  while (queue.length > 0) {
    x = queue.shift();
    dead.push(x);
    if (kids.has(x)) queue.push(...kids.get(x));
  }
  return dead;
}`,
    notes: [
      header,
      N(2, 'Creates kids, a table from parent id to its children.', 'The input says who each process\'s parent is; walking down needs the reverse.', 'A Map with ids as keys and arrays of child ids as values.', 'An array indexed by id works too when ids are small.', 'Turning parent links into child lists.'),
      N(3, 'Declares i, the position in the lists.', 'Declared once so the panel can show it.', 'A plain let; the for loop sets it.', 'let i in the header would hide it after the loop.', 'Index loops over parallel lists.'),
      N(4, 'Visits every process once.', 'Each process must be filed under its parent.', 'i runs over the parallel lists pid and ppid.', 'A for…of over pid.entries() does the same.', 'Building an index in one pass.'),
      N(5, 'Makes an empty child list for this parent if it has none yet.', 'The next line appends to the list, so it must exist.', 'has checks the key; set stores a fresh array.', 'kids.get(p) ?? [] with a set afterwards works too.', 'Lazily creating map entries.'),
      N(6, 'Files process i under its parent.', 'Now the parent knows this child.', 'get returns the parent\'s array; push appends the child id.', 'Storing indices instead of ids would need pid[] to translate.', 'Grouping items by key.'),
      N(8, 'Starts the stopped list, dead, empty.', 'Processes join it as they leave the queue, kill first.', 'An empty array that only ever grows.', 'Starting with [kill] and queueing its children also works.', 'Collecting a traversal\'s output.'),
      N(9, 'Puts kill alone in the queue.', 'The walk starts at the process being stopped.', 'A one-element array used front-out, back-in.', 'A stack (pop instead of shift) gives a depth-first walk with the same set.', 'Seeding a breadth-first walk.'),
      N(10, 'Declares x, the process being stopped.', 'Declared once so every step can show it.', 'A plain let; the loop sets it.', 'A const inside the loop would hide it between passes.', 'Tracking the current node of a walk.'),
      N(11, 'Keeps going while processes wait.', 'An empty queue means the whole subtree is stopped.', 'queue.length > 0 is checked before each pass.', 'Recursion on the children does the same with the call stack.', 'The main loop of a breadth-first walk.'),
      N(12, 'Takes the oldest waiting process as x.', 'Oldest first stops the tree level by level.', 'shift removes and returns the first element.', 'A head index avoids shift\'s cost on long queues.', 'Dequeuing in breadth-first order.'),
      N(13, 'Adds x to the stopped list.', 'Everything in the queue is inside kill\'s subtree.', 'push appends x to the end of dead.', 'Adding when queued instead of when taken gives the same set.', 'Recording a visit.'),
      N(14, 'Queues all of x\'s children, if it has any.', 'They are in the subtree too, and so are their children.', 'has guards leaves; push(...list) appends every child.', 'A loop pushing one child at a time does the same.', 'Expanding a node in a tree walk.'),
      N(16, 'Returns the stopped ids.', 'The queue is empty, so the whole subtree was walked.', 'dead lists ids in breadth-first order; the output is shown sorted.', 'Sorting before returning is fine; any order is accepted.', 'Returning a traversal\'s output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the table touches each process once and the walk takes each stopped process off the queue once. The table, queue and result each hold at most n ids.' },
  },
  teaching: {
    statement: 'Running processes form a tree. Process pid[i] was started by process ppid[i]; the one process with parent 0 is the root. Stopping a process also stops every process it started, and everything those started, and so on. Given the id kill, return the ids of all processes that end up stopped, including kill itself. Any order is fine; Odyssey shows them sorted.',
    inputFormat: 'pid: distinct process ids. ppid: the parent of each, in the same order (0 for the root). kill: one id from pid.',
    outputFormat: 'The ids of every stopped process, written in increasing order inside brackets, like [3, 7, 9].',
    intuition: 'The input links every child to its parent, but stopping travels from parent to child. Flip the links once into a children table, then the answer is just everything reachable downward from kill.',
    bruteForce: 'Keep a stopped list starting with kill and sweep the processes again and again, stopping any whose parent is stopped, until a sweep changes nothing. Up to n sweeps of n checks against a list: O(n³) time, O(n) memory.',
    optimal: 'Build a map from parent id to its children in one pass, then do a breadth-first (or depth-first) walk from kill, collecting every process reached: O(n) time and O(n) memory.',
    edgeCases: ['One process only: the answer is just that process.', 'kill is a leaf: only kill stops.', 'kill is the root: every process stops.', 'Ids are distinct but not consecutive, so they cannot be used as array positions without care.'],
    mistakes: ['Leaving kill itself out of the answer.', 'Stopping only direct children and forgetting grandchildren.', 'Walking upward through parents (that finds ancestors, not descendants).', 'Doing one sweep in list order and missing children listed before their parent.'],
    hints: ['The input tells you each process\'s parent. Which direction do you need to travel?', 'Once you can list the children of any process, what traversal gives the whole subtree?'],
    interview: 'Clarify that kill itself is included and that order does not matter. Build the children map, then BFS or DFS; mention that recursion can hit stack limits on a deep chain (5 · 10⁴ levels) so an explicit queue or stack is safer.',
  },
  examples: [
    { name: 'Stop a middle process', raw: { pid: '4, 9, 2, 7, 5, 8', ppid: '0, 4, 4, 9, 9, 2', kill: '9' }, why: '9 started 7 and 5, so those stop with it; 4, 2 and 8 keep running.' },
    { name: 'Chain listed bottom-up', raw: { pid: '3, 1, 2', ppid: '2, 0, 1', kill: '1' }, why: 'Stopping the root stops everyone; the sweeping method needs several sweeps because 3 is listed before its parent 2.' },
    { name: 'Stop a leaf', raw: { pid: '4, 9, 2, 7, 5, 8', ppid: '0, 4, 4, 9, 9, 2', kill: '8' }, why: '8 started nothing, so only 8 stops.' },
    { name: 'Single process', raw: { pid: '6', ppid: '0', kill: '6' }, why: 'The smallest input: the root alone, with no children.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const pool = Array.from({ length: 30 }, (_, k) => k + 1);
    for (let k = pool.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pool[k] as number;
      pool[k] = pool[j] as number;
      pool[j] = t;
    }
    const ids = pool.slice(0, n);
    const chain = rand() < 0.25;
    const rows: Array<[number, number]> = ids.map((id, k): [number, number] => [id, k === 0 ? 0 : (ids[chain ? k - 1 : randInt(rand, 0, k - 1)] as number)]);
    for (let k = rows.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = rows[k] as [number, number];
      rows[k] = rows[j] as [number, number];
      rows[j] = t;
    }
    const kill = rand() < 0.2 ? (ids[0] as number) : (ids[randInt(rand, 0, n - 1)] as number);
    return { pid: rows.map((r) => S(r[0])).join(', '), ppid: rows.map((r) => S(r[1])).join(', '), kill: S(kill) };
  },
});
