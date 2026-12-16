import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

type Edge = [number, number];

interface In {
  readonly n: number;
  readonly relations: Edge[];
  readonly time: number[];
}

const MAX_N = 7;
const MAX_EDGES = 10;
const MAX_TIME = 9;

const header = solveNote(
  'returns the fewest months needed to finish every course when any number of courses can run at once',
  'n (courses numbered 1 to n), relations (pairs [a, b]: a must finish before b starts) and time (time[k - 1] is how long course k takes)',
  'A plain function over adjacency lists; the inputs are only read and one number comes back.',
  'Project planning: the shortest schedule for tasks with durations and dependencies (the critical path).',
);

const INT = /^\d+$/;

function lines(raw: string | undefined): string[] {
  return (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
}

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function picture(v: Vars, input: In): Viz {
  const n = input.n;
  const dist: Array<number | null> = Array.from({ length: n + 1 }, (): number | null => null);
  let current: number | null = null;
  let edge: readonly [number, number] | null = null;
  let settled: number[] = [];
  let frontier: string[] = [];
  let frontierLabel = 'courses ready to start (every prerequisite done), first in line first';
  if (Array.isArray(v['queue'])) {
    if (Array.isArray(v['start'])) {
      (v['start'] as unknown[]).forEach((x, k) => {
        if (k > 0 && typeof x === 'number') dist[k] = x;
      });
    }
    current = at(v['u']);
    const w = at(v['v']);
    if (current !== null && w !== null) edge = [current, w];
    const queue = (v['queue'] as unknown[]).filter((x): x is number => typeof x === 'number');
    const head = at(v['head']) ?? 0;
    settled = queue.slice(0, head);
    frontier = queue.slice(head).map(S);
  } else {
    current = at(v['course']) ?? at(v['c']);
    const before = at(v['before']);
    if (current !== null && before !== null) edge = [before, current];
    const start = at(v['start']);
    if (current !== null && start !== null) dist[current] = start;
    frontier = [`longest finish so far: ${S(v['answer'] ?? 0)} months`];
    frontierLabel = 'best answer so far (the number on the current course is its earliest start found so far)';
  }
  return {
    kind: 'graph',
    n: n + 1,
    edges: input.relations.map(([a, b]) => ({ u: a, v: b, w: input.time[a - 1] ?? 0 })),
    directed: true,
    current,
    settled,
    frontier,
    frontierLabel,
    dist,
    edge,
    treeEdges: [],
  };
}

/** True when the directed graph has no cycle (courses can be peeled off with no remaining prerequisite). */
function acyclic(n: number, edges: ReadonlyArray<Edge>): boolean {
  const alive = new Set<number>(Array.from({ length: n }, (_, k): number => k + 1));
  let progress = true;
  while (progress) {
    progress = false;
    for (const x of [...alive]) {
      const hasIn = edges.some(([u, w]) => w === x && alive.has(u));
      if (!hasIn) {
        alive.delete(x);
        progress = true;
      }
    }
  }
  return alive.size === 0;
}

export const parallelCoursesIii = problem<In, number>({
  id: 'parallel-courses-iii',
  title: 'Parallel Courses III',
  source: xCredit('x043', 'Parallel Courses III', [
    page('TakeUForward article: "Parallel Courses III"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/parallel-courses-iii'),
    doocs(2050, 'Parallel Courses III'),
    leetcode('parallel-courses-iii', 2050, 'Parallel Courses III'),
  ]),
  family: 'graph',
  catalogueIds: ['x043'],
  fields: [
    { name: 'n', label: 'Courses n', hint: `A whole number from 1 to ${S(MAX_N)}. Courses are numbered 1 to n.` },
    { name: 'relations', label: 'Prerequisites', hint: `One pair per line as "a b", meaning course a must finish before course b starts. 0 to ${S(MAX_EDGES)} pairs, no pair twice, and no cycle.`, multiline: true },
    { name: 'time', label: 'Months per course', hint: `n whole numbers from 1 to ${S(MAX_TIME)}, separated by commas: the k-th is how long course k takes.` },
  ],
  limits: `1–${S(MAX_N)} courses, 0–${S(MAX_EDGES)} distinct prerequisite pairs with no cycle, each course taking 1–${S(MAX_TIME)} months. (The original allows up to 5·10⁴ courses and 5·10⁴ pairs, with durations up to 10⁴; a small graph keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const ls = lines(raw['relations']);
    if (ls.length > MAX_EDGES) return err('relations', `${S(ls.length)} pairs is over the limit of ${S(MAX_EDGES)}.`);
    const relations: Edge[] = [];
    const seen = new Set<string>();
    for (const [i, line] of ls.entries()) {
      const parts = line.split(/[\s,]+/);
      if (parts.length !== 2 || !parts.every((p) => INT.test(p))) return err('relations', `Line ${S(i + 1)} ("${line}") should be "a b": two whole numbers.`);
      const a = Number(parts[0]);
      const b = Number(parts[1]);
      if (a < 1 || a > n.input || b < 1 || b > n.input) return err('relations', `Line ${S(i + 1)}: courses are numbered 1 to ${S(n.input)}.`);
      if (a === b) return err('relations', `Line ${S(i + 1)}: course ${S(a)} cannot be its own prerequisite.`);
      const key = `${S(a)} ${S(b)}`;
      if (seen.has(key)) return err('relations', `Line ${S(i + 1)}: the pair ${key} is listed twice.`);
      seen.add(key);
      relations.push([a, b]);
    }
    if (!acyclic(n.input, relations)) return err('relations', 'These pairs form a cycle, so some course would have to wait for itself and nothing could ever finish.');
    const time = intList(raw['time'], 'time', { min: 1, max: MAX_N, lo: 1, hi: MAX_TIME });
    if (!time.ok) return time;
    if (time.input.length !== n.input) return err('time', `There are ${S(n.input)} courses, so give exactly ${S(n.input)} durations (got ${S(time.input.length)}).`);
    return { ok: true, input: { n: n.input, relations, time: time.input } };
  },
  oracle({ n, relations, time }) {
    const done: number[] = time.slice();
    for (let round = 0; round < n; round++) {
      for (const [a, b] of relations) {
        const viaA = (done[a - 1] ?? 0) + (time[b - 1] ?? 0);
        if (viaA > (done[b - 1] ?? 0)) done[b - 1] = viaA;
      }
    }
    return Math.max(...done);
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Work out each finish time by plain recursion',
    idea: 'A course can start once its slowest prerequisite has finished, so finish(c) = time of c + the largest finish among its prerequisites. Compute that recursively for every course and take the largest. Nothing is remembered, so a course reached along many routes is recomputed every time: the work grows with the number of paths, which can be exponential.',
    watch: ['prereqs', 'a', 'b', 'course', 'before', 'start', 'c', 'answer'],
    listing: `function solve({ n, relations, time }) {
  const prereqs = Array.from({ length: n + 1 }, () => []);
  for (const [a, b] of relations) {
    prereqs[b].push(a);
  }
  function finish(course) {
    let start = 0;
    for (const before of prereqs[course]) {
      start = Math.max(start, finish(before));
    }
    return start + time[course - 1];
  }
  let answer = 0;
  for (let c = 1; c <= n; c++) {
    answer = Math.max(answer, finish(c));
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates an empty prerequisite list for every course.', 'finish(c) needs to look up what c waits for.', 'Index k holds course k; index 0 is unused so numbers match.', 'A Map keyed by course works too but is slower to read.', 'Building an adjacency list of incoming edges.'),
      N(3, 'Loops over every prerequisite pair [a, b].', 'Each pair adds one dependency to record.', 'Destructuring gives a and b directly.', 'Index access relation[0] and relation[1] reads less clearly.', 'Turning an edge list into adjacency lists.'),
      N(4, 'Records that course b waits for course a.', 'The recursion walks from a course back to its prerequisites.', 'a is appended to the list of b.', 'Storing forward edges suits the topological order version instead.', 'Storing a reversed edge.'),
      N(6, 'Declares finish(course), the earliest month course can be completed.', 'The whole schedule is decided by these finish times.', 'It asks every prerequisite for its own finish time first.', 'Memoising the result would make it linear; this version does not.', 'A recursive definition over a DAG.'),
      N(7, 'Starts the earliest start month at 0.', 'A course with no prerequisites can begin right away.', 'start only grows as prerequisites are examined.', 'Starting at -1 would wrongly shift every finish time.', 'Initialising a running maximum.'),
      N(8, 'Loops over each prerequisite of this course.', 'The course must wait for all of them.', 'Each one is asked for its finish time in turn.', 'Courses with no prerequisites skip the loop entirely.', 'Iterating over incoming edges.'),
      N(9, 'Pushes start up to this prerequisite\'s finish time if it is later.', 'The course can only begin when its slowest prerequisite is done.', 'finish(before) is computed from scratch, recursively.', 'Adding the finish times would treat parallel courses as sequential.', 'Taking the maximum over dependencies.'),
      N(11, 'Returns the start month plus this course\'s own duration.', 'That is the month the course is complete.', 'time is 0-indexed while courses start at 1, hence course - 1.', 'Forgetting the -1 reads the next course\'s duration.', 'Combining a node\'s weight with its best predecessor.'),
      N(13, 'Starts the answer at 0 months.', 'Every finish time is positive, so any course replaces it.', 'It keeps the latest finish seen.', 'Starting from time[0] would need special care for course 1.', 'Initialising a running maximum.'),
      N(14, 'Loops over every course from 1 to n.', 'All courses must be finished, so the latest one decides.', 'c counts the course numbers in order.', 'Looping only over courses nothing depends on also works.', 'Scanning every vertex.'),
      N(15, 'Keeps the later of the answer and this course\'s finish time.', 'The schedule ends when the last course ends.', 'finish(c) is recomputed from scratch for every c.', 'Summing durations would ignore that courses run in parallel.', 'Updating a running maximum.'),
      N(17, 'Returns the month when the last course finishes.', 'Every course has been considered.', 'answer is the largest finish time.', 'Returning the course number would answer a different question.', 'Reporting a running maximum.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n + e)', reason: 'Without memory, finish is re-run once for every path into a course, and a DAG can have exponentially many paths; the lists take O(n + e) and the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Topological order with earliest start times',
    idea: 'Process courses in an order where every prerequisite comes first (Kahn\'s algorithm: repeatedly take a course whose prerequisites are all done). When a course is taken its earliest start is final, so its finish time is too; pass that finish time on to the courses that wait for it. Each course and each pair is handled once.',
    watch: ['next', 'indeg', 'a', 'b', 'start', 'queue', 'c', 'head', 'answer', 'u', 'end', 'v'],
    listing: `function solve({ n, relations, time }) {
  const next = Array.from({ length: n + 1 }, () => []);
  const indeg = new Array(n + 1).fill(0);
  for (const [a, b] of relations) {
    next[a].push(b);
    indeg[b]++;
  }
  const start = new Array(n + 1).fill(0);
  const queue = [];
  for (let c = 1; c <= n; c++) {
    if (indeg[c] === 0) {
      queue.push(c);
    }
  }
  let head = 0;
  let answer = 0;
  while (head < queue.length) {
    const u = queue[head];
    head++;
    const end = start[u] + time[u - 1];
    answer = Math.max(answer, end);
    for (const v of next[u]) {
      start[v] = Math.max(start[v], end);
      indeg[v]--;
      if (indeg[v] === 0) {
        queue.push(v);
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Creates an empty list of follow-on courses for every course.', 'A finished course must tell the courses that wait for it.', 'Index k holds course k; index 0 is unused.', 'A Map works too but arrays are simpler for numbered courses.', 'Building an adjacency list of outgoing edges.'),
      N(3, 'Creates a count of unfinished prerequisites per course.', 'A course can start only when this count reaches 0.', 'Every count begins at 0 and is filled from the pairs.', 'Recounting prerequisites each time would cost O(e) per check.', 'In-degree counting for Kahn\'s algorithm.'),
      N(4, 'Loops over every prerequisite pair [a, b].', 'Each pair contributes one edge and one count.', 'Destructuring gives a and b directly.', 'Index access reads less clearly.', 'Turning an edge list into adjacency lists.'),
      N(5, 'Records that b follows a.', 'When a finishes, b must hear about it.', 'b is appended to the list of a.', 'Reverse lists suit the recursive version instead.', 'Storing a directed edge.'),
      N(6, 'Adds one to the number of prerequisites b is waiting for.', 'b must not be taken before a is done.', 'indeg[b] grows by one per incoming pair.', 'Pairs are distinct, so no edge is counted twice.', 'Computing in-degrees.'),
      N(8, 'Sets every earliest start month to 0.', 'Nothing delays a course until a prerequisite reports in.', 'start[k] only grows as prerequisites finish.', 'Storing finish times instead works with the same pass.', 'Initialising DP values for a DAG.'),
      N(9, 'Creates the queue of courses that are ready.', 'Courses come out of it in a valid order.', 'An array with a moving head index acts as the queue.', 'shift() would also work but moves every element each time.', 'The ready list of Kahn\'s algorithm.'),
      N(10, 'Loops over every course from 1 to n.', 'Courses with no prerequisites can start at once.', 'c counts the course numbers in order.', 'Scanning the pairs cannot find courses that appear in none.', 'Finding the sources of a DAG.'),
      N(11, 'Checks whether this course has no prerequisites.', 'Only such courses are ready at month 0.', 'indeg[c] === 0 means nothing must come first.', 'Adding every course would break the order.', 'Detecting a source vertex.'),
      N(12, 'Adds this course to the ready queue.', 'It can be processed right away.', 'push puts it at the back.', 'A stack would also give a valid order here.', 'Seeding Kahn\'s algorithm.'),
      N(15, 'Points head at the first course in the queue.', 'Courses before head have been processed.', 'head moves forward instead of removing items.', 'Removing with shift() costs O(length) each time.', 'An index-based queue.'),
      N(16, 'Starts the answer at 0 months.', 'Every finish time is positive and will replace it.', 'It keeps the latest finish seen.', 'Taking the max of start + time at the end is equivalent.', 'Initialising a running maximum.'),
      N(17, 'Loops while some ready course is unprocessed.', 'The graph is acyclic, so every course eventually becomes ready.', 'The condition is checked before each round.', 'Looping n times would also work since every course enters once.', 'The main loop of Kahn\'s algorithm.'),
      N(18, 'Takes the next ready course u.', 'All its prerequisites are processed, so its start month is final.', 'queue[head] is the front of the queue.', 'Taking any ready course works; the queue order is just convenient.', 'Dequeuing in a topological sort.'),
      N(19, 'Moves the queue front past u.', 'u must not be processed twice.', 'head grows by one.', 'Popping from the array would need shift().', 'Advancing an index-based queue.'),
      N(20, 'Computes the month u finishes.', 'Its earliest start plus its own duration.', 'time is 0-indexed while courses start at 1, hence u - 1.', 'Storing finish times in an array works too.', 'Adding a node weight to a longest-path DP.'),
      N(21, 'Keeps the later of the answer and this finish month.', 'Everything is done only when the last course ends.', 'Math.max keeps the larger.', 'A separate pass at the end gives the same result.', 'Updating a running maximum.'),
      N(22, 'Loops over each course v that waits for u.', 'u\'s finish time may delay them.', 'next[u] lists the follow-on courses.', 'Scanning every pair here would cost O(e) per course.', 'Relaxing outgoing edges.'),
      N(23, 'Pushes v\'s earliest start up to u\'s finish month if later.', 'v cannot start before its slowest prerequisite ends.', 'Math.max keeps the larger of the two.', 'Adding would wrongly treat prerequisites as sequential.', 'Longest-path relaxation on a DAG.'),
      N(24, 'Marks one of v\'s prerequisites as done.', 'v becomes ready when none are left.', 'indeg[v] drops by one.', 'Keeping a set of finished prerequisites costs more memory.', 'Decreasing an in-degree in Kahn\'s algorithm.'),
      N(25, 'Checks whether v has no prerequisites left.', 'Only then is its earliest start final.', 'indeg[v] === 0 means u was the last one.', 'Queuing v earlier would process it with a start month that may still grow.', 'Detecting a newly ready vertex.'),
      N(26, 'Adds v to the ready queue.', 'Its start month will not change any more.', 'push puts it at the back.', 'Processing it immediately by recursion is also valid.', 'Enqueuing in a topological sort.'),
      N(30, 'Returns the month when the last course finishes.', 'Every course has been processed exactly once.', 'answer is the largest finish time.', 'Returning the queue would give the order, not the duration.', 'Reporting the critical-path length.'),
    ],
    complexity: { time: 'O(n + e)', space: 'O(n + e)', reason: 'Each course enters and leaves the queue once and each prerequisite pair is relaxed once; the adjacency lists, counts and start months take O(n + e) memory.' },
  },
  teaching: {
    statement: 'There are n courses numbered 1 to n. Course k takes time[k - 1] months. Each pair [a, b] in relations says course a must be completed before course b can begin. Any number of courses may be taken at the same time, and a course may start as soon as all of its prerequisites are complete. The pairs never form a cycle. Return the smallest number of months needed to complete every course.',
    inputFormat: 'n: the number of courses. relations: one pair "a b" per line. time: n durations, the k-th for course k.',
    outputFormat: 'One number: the minimum total months.',
    intuition: 'With unlimited parallelism, nothing waits except for prerequisites. A course\'s finish month is its duration plus the latest finish among its prerequisites, and the answer is the latest finish of all: the length of the heaviest chain of dependent courses (the critical path).',
    bruteForce: 'Compute finish(c) recursively from its prerequisites without remembering results: correct, but the same course is recomputed along every path, which can be exponential.',
    optimal: 'Take courses in topological order (Kahn\'s algorithm). When a course leaves the queue its start month is final; push its finish month to its followers. O(n + e) time and memory.',
    edgeCases: ['A single course with no pairs → its own duration.', 'No pairs at all → the longest single duration, since everything runs in parallel.', 'A long chain → the sum of its durations.', 'A course with several prerequisites must wait for the slowest one, not the sum of them.'],
    mistakes: ['Adding the durations of all prerequisites instead of taking the largest.', 'Answering with the finish time of the last course in the topological order instead of the maximum over all courses.', 'Mixing 1-based course numbers with the 0-based time array.'],
    hints: ['When is the earliest that a course can start?', 'If you knew every prerequisite\'s finish month, what is this course\'s finish month?', 'In what order can you process courses so that each one\'s prerequisites are already known?'],
    interview: 'Recognise it as the longest weighted path in a DAG. Write the recurrence, then say it can be evaluated either by memoised DFS or by Kahn\'s topological order, both O(n + e). Mention that the graph is guaranteed acyclic; otherwise you would detect a cycle when the queue empties early.',
  },
  examples: [
    { name: 'A long side branch decides', raw: { n: '6', relations: '1 3\n2 3\n3 5\n4 5\n2 6', time: '3, 1, 2, 6, 1, 2' }, why: 'Course 3 waits for course 1 (ends month 3) and finishes at 5, but course 5 also waits for course 4, which ends at 6; course 5 finishes at 7.' },
    { name: 'One course', raw: { n: '1', relations: '', time: '4' }, why: 'The smallest case: no prerequisites at all, so the answer is the course\'s own 4 months.' },
    { name: 'A chain numbered backwards', raw: { n: '4', relations: '4 3\n3 2\n2 1', time: '2, 2, 2, 2' }, why: 'Every course waits for the previous one, so nothing runs in parallel: 2 + 2 + 2 + 2 = 8.' },
    { name: 'A diamond of dependencies', raw: { n: '5', relations: '1 2\n1 3\n2 4\n3 4\n4 5', time: '1, 5, 2, 1, 3' }, why: 'Course 4 waits for both 2 and 3; the slower route through 2 sets its start at 6, so everything ends at 6 + 1 + 3 = 10.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 2, MAX_N);
    const order: number[] = Array.from({ length: n }, (_, k): number => k + 1);
    for (let k = n - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const tmp = order[k] ?? 1;
      order[k] = order[j] ?? 1;
      order[j] = tmp;
    }
    const m = n < 2 ? 0 : randInt(rand, 0, Math.min(MAX_EDGES, (n * (n - 1)) / 2));
    const keys = new Set<string>();
    const out: string[] = [];
    for (let tries = 0; out.length < m && tries < 60; tries++) {
      const x = randInt(rand, 0, n - 2);
      const y = randInt(rand, x + 1, n - 1);
      const line = `${S(order[x] ?? 1)} ${S(order[y] ?? 1)}`;
      if (keys.has(line)) continue;
      keys.add(line);
      out.push(line);
    }
    const time: number[] = Array.from({ length: n }, (): number => randInt(rand, 1, MAX_TIME));
    return { n: S(n), relations: out.join('\n'), time: time.join(', ') };
  },
});
