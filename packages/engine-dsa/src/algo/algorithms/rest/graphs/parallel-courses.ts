import type { Parsed, Viz } from '../../../types.js';
import { type Edge, graphViz } from '../../graph/kit.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly relations: Edge[];
}

const MAX_N = 8;
const MAX_REL = 10;

const header = solveNote(
  'returns the fewest semesters needed to take all n courses when any number can be taken at once, or -1 if the prerequisites form a loop',
  'n (courses numbered 1 to n) and relations (pairs [before, after])',
  'A plain function is enough; the prerequisite graph is built inside it.',
  'Planning build steps, course schedules or task waves where independent work runs in parallel.',
);

function relationList(raw: string | undefined, n: number): Parsed<Edge[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[,;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length > MAX_REL) return err('relations', `${S(parts.length)} relations is over the limit of ${S(MAX_REL)}.`);
  const out: Edge[] = [];
  const seen = new Set<string>();
  for (const p of parts) {
    const m = /^(\d+)\s*(?:-|->|\s)\s*(\d+)$/.exec(p);
    if (m === null) return err('relations', `"${p}" is not a relation. Write the earlier course, a dash, then the later course, like 1-3.`);
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a < 1 || a > n || b < 1 || b > n) return err('relations', `"${p}": courses are numbered 1 to ${S(n)}.`);
    if (a === b) return err('relations', `"${p}" makes a course its own prerequisite; the two courses must differ.`);
    if (seen.has(`${S(a)}>${S(b)}`)) return err('relations', `"${p}" is listed twice; each relation may appear once.`);
    seen.add(`${S(a)}>${S(b)}`);
    out.push([a, b]);
  }
  return { ok: true, input: out };
}

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 1 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const indeg = nums(v['indeg']);
  const done = Array.isArray(v['done']) ? v['done'].flatMap((f, i) => (f === true ? [i] : [])) : [];
  const frontier = Array.isArray(v['level']) ? nums(v['level']) : nums(v['ready']);
  const a = at(v['a']);
  const b = at(v['b']);
  return graphViz(input.n + 1, input.relations, {
    directed: true,
    current: at(v['c']),
    settled: done,
    frontier,
    frontierLabel: Array.isArray(v['level']) ? 'This semester' : 'Ready now',
    dist: indeg.length > 0 ? indeg.map((d, i) => (i === 0 ? null : d)) : new Array<number | null>(input.n + 1).fill(null),
    edge: a !== null && b !== null ? [a, b] : null,
  });
}

export const parallelCourses = problem<In, number>({
  id: 'parallel-courses',
  title: 'Parallel Courses',
  source: restCredit(414, 'Parallel Courses', [
    tufPage('parallel-courses', 'Parallel Courses'),
    doocs(1136, 'Parallel Courses'),
    page('Code360: "Parallel Courses" (similar problem)', 'https://www.naukri.com/code360/problems/parallel-courses_1376444', 'related'),
    leetcode('parallel-courses', 1136, 'Parallel Courses'),
  ]),
  family: 'graph',
  catalogueIds: ['t0414'],
  fields: [
    { name: 'n', label: 'Number of courses', hint: `Courses are numbered 1 to n. 1 to ${S(MAX_N)}.` },
    { name: 'relations', label: 'Prerequisites', hint: `Pairs like 1-3 meaning course 1 must come before course 3, separated by commas. Up to ${S(MAX_REL)}; may be empty.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} courses, 0–${S(MAX_REL)} prerequisite pairs, no pair repeated, no course before itself. (The original allows 10^4 courses and 10^4 pairs and asks for at least one pair; an empty list is accepted here so n = 1 can be tried. Node 0 in the picture is unused, since courses start at 1.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const r = relationList(raw['relations'], n.input);
    if (!r.ok) return r;
    return { ok: true, input: { n: n.input, relations: r.input } };
  },
  oracle({ n, relations }) {
    const after: number[][] = Array.from({ length: n + 1 }, () => []);
    for (const [a, b] of relations) after[a]?.push(b);
    const state = new Array<number>(n + 1).fill(0);
    const chain = new Array<number>(n + 1).fill(0);
    let loop = false;
    const longest = (u: number): number => {
      if (state[u] === 2) return chain[u] ?? 0;
      if (state[u] === 1) {
        loop = true;
        return 0;
      }
      state[u] = 1;
      let best = 1;
      for (const w of after[u] ?? []) best = Math.max(best, 1 + longest(w));
      state[u] = 2;
      chain[u] = best;
      return best;
    };
    let answer = 0;
    for (let u = 1; u <= n; u++) answer = Math.max(answer, longest(u));
    return loop ? -1 : answer;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Simulate semester by semester',
    idea: 'Each semester, scan every course not yet taken and check all relations to see whether its prerequisites are done. Take every course that passes, all at once. If a semester finds nothing to take while courses remain, they wait on each other in a loop.',
    watch: ['done', 'taken', 'semesters', 'ready', 'ok', 'c', 'a', 'b'],
    listing: `function solve({ n, relations }) {
  const done = new Array(n + 1).fill(false);
  let taken = 0;
  let semesters = 0;
  let ready = [];
  let ok = true;
  let c = 0;
  let a = 0;
  let b = 0;
  while (taken < n) {
    ready = [];
    for (c = 1; c <= n; c++) {
      if (done[c]) {
        continue;
      }
      ok = true;
      for ([a, b] of relations) {
        if (b === c && !done[a]) {
          ok = false;
        }
      }
      if (ok) {
        ready.push(c);
      }
    }
    if (ready.length === 0) {
      return -1;
    }
    for (c of ready) {
      done[c] = true;
    }
    taken += ready.length;
    semesters++;
  }
  return semesters;
}`,
    notes: [
      header,
      N(2, 'Makes a "taken" flag per course, all false.', 'A course may be taken once its prerequisites are flagged.', 'n + 1 slots so course c sits at index c; slot 0 is unused.', 'A Set of taken courses works too; an array indexed by course is simpler.', 'Tracking completed tasks in a schedule.'),
      N(3, 'Counts the courses taken so far.', 'The simulation ends when all n are taken.', 'Starts at 0 before any semester.', 'Counting the true flags each time would cost n per check.', 'Progress counters in simulations.'),
      N(4, 'Counts the semesters used so far.', 'This count is the answer.', 'Starts at 0 and grows once per semester.', 'Recording each semester\'s list would also give the count.', 'Counting rounds of a simulation.'),
      N(5, 'Declares ready, the courses that can be taken this semester.', 'All of them are taken together at the end of the scan.', 'An empty array, refilled every semester.', 'Flagging courses during the scan would let a course and its follower land in one semester.', 'Collecting a round\'s work before applying it.'),
      N(6, 'Declares ok, whether the current course has all prerequisites done.', 'Each course\'s check is a yes-or-no verdict.', 'Reset to true before each course\'s check.', 'Array.every over the relations does the same in one expression.', 'A verdict flag for a scan.'),
      N(7, 'Declares c, the course being checked.', 'Declared once so the picture can show it at every step.', 'The for loops set it.', 'A let inside each loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(8, 'Declares a, the earlier course of a relation.', 'Each relation names an earlier and a later course.', 'Filled by the destructuring for…of.', 'Reading rel[0] each time works too.', 'Naming the two ends of an edge.'),
      N(9, 'Declares b, the later course of a relation.', 'A relation matters to course c only when b is c.', 'Filled by the destructuring for…of.', 'Same reason as a.', 'Naming the two ends of an edge.'),
      N(10, 'Runs semesters until every course is taken.', 'Each pass of this loop is one semester.', 'Compares taken with n.', 'A loop that can run forever needs the stuck check below to end it.', 'Round-based simulation.'),
      N(11, 'Starts this semester with nothing ready.', 'Last semester\'s list was already taken.', 'Assigns a fresh empty array.', 'Clearing with length = 0 works but mutates the old list.', 'Resetting per-round state.'),
      N(12, 'Checks every course in number order.', 'Any untaken course might be ready now.', 'c runs from 1 to n.', 'Checking only courses freed by the last semester is what Kahn\'s algorithm does.', 'Scanning all candidates each round.'),
      N(13, 'Checks whether course c is already taken.', 'A taken course must not be taken again.', 'Reads the flag done[c].', 'Removing taken courses from a list would avoid the test.', 'Skipping finished items.'),
      N(14, 'Skips the taken course.', 'Nothing is left to decide for it.', 'continue moves to the next course.', 'An else block would nest the rest deeper.', 'Early skip in a scan.'),
      N(16, 'Assumes course c is ready until a missing prerequisite is found.', 'The relations below can only turn the verdict to false.', 'Sets ok to true.', 'Counting missing prerequisites gives the same verdict when the count is 0.', 'An "all of" check with a flag.'),
      N(17, 'Looks at every relation.', 'Any of them could name a prerequisite of c.', 'Destructures each pair into a and b.', 'A list of prerequisites per course would avoid scanning unrelated pairs.', 'Scanning an edge list.'),
      N(18, 'Checks whether this relation names an untaken prerequisite of c.', 'Course c must wait while any course before it is untaken.', 'b === c picks c\'s relations; !done[a] means a is still missing.', 'Checking done[a] from this very semester would allow chains in one semester; done changes only after the scan.', 'Testing one precondition.'),
      N(19, 'Marks course c as not ready.', 'At least one prerequisite is still missing.', 'Sets ok to false.', 'Breaking out of the loop here would save a few checks.', 'Failing an "all of" check.'),
      N(22, 'Checks whether course c passed every check.', 'Only fully unlocked courses join this semester.', 'Reads the verdict flag ok.', 'Pushing inside the relation loop would add c before all checks ran.', 'Acting on a verdict.'),
      N(23, 'Adds course c to this semester\'s list.', 'It will be taken together with the others found.', 'push appends c to the list.', 'Flagging it done at once would let its followers join the same semester.', 'Collecting a round\'s work.'),
      N(26, 'Checks whether no course could be taken this semester.', 'Courses remain but every one waits on another: a loop.', 'Compares the list length with 0.', 'Without this test the while loop would never end.', 'Detecting a stuck simulation.'),
      N(27, 'Returns -1: the prerequisites contain a cycle.', 'No schedule can finish the remaining courses.', 'Leaves the function at once.', 'Returning the stuck courses would answer a different question.', 'Reporting an impossible schedule.'),
      N(29, 'Goes through this semester\'s courses.', 'Each one is now taken.', 'for…of over ready reuses c.', 'A forEach callback would hide the step from the trace.', 'Applying a round\'s results.'),
      N(30, 'Flags course c as taken.', 'Its followers may be ready next semester.', 'Sets done[c] to true.', 'Doing this during the scan would merge semesters wrongly.', 'Committing a round\'s work.'),
      N(32, 'Adds this semester\'s courses to the taken count.', 'The loop ends when all n are counted.', 'taken grows by the list length.', 'Recounting the flags would cost n.', 'Updating a progress counter.'),
      N(33, 'Counts one more semester.', 'One round of courses was just completed.', 'semesters grows by one.', 'Using the round number of the loop is the same thing.', 'Counting rounds.'),
      N(35, 'Returns the number of semesters used.', 'All courses are taken, each as early as possible.', 'Reads semesters.', 'Taking every ready course at once is what makes the count the minimum.', 'The answer of a round-based simulation.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(n)', reason: 'Up to n semesters each scan n courses and, for each, all m relations. Only the done flags and the ready list are stored.' },
  },
  optimal: {
    name: 'Kahn\'s topological sort, one level per semester',
    idea: 'Count each course\'s unmet prerequisites (its in-degree). Courses with none form the first semester. Taking a semester\'s courses lowers the counts of the courses after them; those that reach zero form the next semester. The number of levels is the answer, unless some courses never reach zero.',
    watch: ['indeg', 'next', 'level', 'upcoming', 'semesters', 'taken', 'a', 'b', 'c'],
    listing: `function solve({ n, relations }) {
  const indeg = new Array(n + 1).fill(0);
  const next = Array.from({ length: n + 1 }, () => []);
  let a = 0;
  let b = 0;
  let c = 0;
  for ([a, b] of relations) {
    next[a].push(b);
    indeg[b]++;
  }
  let level = [];
  for (c = 1; c <= n; c++) {
    if (indeg[c] === 0) {
      level.push(c);
    }
  }
  let semesters = 0;
  let taken = 0;
  let upcoming = [];
  while (level.length > 0) {
    semesters++;
    taken += level.length;
    upcoming = [];
    for (c of level) {
      for (b of next[c]) {
        indeg[b]--;
        if (indeg[b] === 0) {
          upcoming.push(b);
        }
      }
    }
    level = upcoming;
  }
  return taken === n ? semesters : -1;
}`,
    notes: [
      header,
      N(2, 'Makes an unmet-prerequisite count per course, all 0.', 'A course can be taken once its count drops to 0.', 'n + 1 slots so course c sits at index c; slot 0 is unused.', 'A Map from course to count works but an array is simpler here.', 'In-degrees for a topological sort.'),
      N(3, 'Makes an empty list of later courses for every course.', 'Taking a course must lower the counts of the courses after it.', 'Array.from with a function gives separate arrays.', 'fill([]) would share one array between all courses.', 'Building adjacency lists of a directed graph.'),
      N(4, 'Declares a, the earlier course of a relation.', 'Each relation is an arrow from a to b.', 'Filled by the destructuring for…of.', 'Reading rel[0] works too.', 'Naming the ends of an edge.'),
      N(5, 'Declares b, the later course (and later a follower being lowered).', 'Declared once so the picture shows it at every step.', 'Filled by the for…of loops.', 'Separate names for the two uses would add lines.', 'Keeping a loop variable visible for tracing.'),
      N(6, 'Declares c, the course being looked at.', 'Used by the setup scan and the semester loop.', 'Filled by the for loops.', 'A let inside each loop header would hide it between loops.', 'Keeping a loop variable visible for tracing.'),
      N(7, 'Walks every relation once.', 'Each one becomes an arrow and a count.', 'Destructures each pair into a and b.', 'Order does not matter for the answer.', 'Loading a directed graph from an edge list.'),
      N(8, 'Records b as a course that comes after a.', 'When a is taken, b\'s count must drop.', 'push appends b to next[a].', 'Storing prerequisites per course instead would need a scan to find followers.', 'Building forward adjacency lists.'),
      N(9, 'Counts one more unmet prerequisite for b.', 'b cannot be taken until this count is 0.', 'indeg[b] grows by one.', 'Recounting from the edge list each time is the brute force.', 'Computing in-degrees.'),
      N(11, 'Starts the first semester\'s list.', 'Courses with no prerequisites go in it.', 'Assigns a new empty array.', 'A single queue with semester numbers per entry also works.', 'Level-by-level BFS.'),
      N(12, 'Looks at every course once.', 'Any course with a count of 0 can be taken at once.', 'c runs from 1 to n.', 'Building the list while reading relations is not possible: counts are not final yet.', 'Finding the sources of a directed graph.'),
      N(13, 'Checks whether course c has no prerequisites.', 'Such a course can be taken in the first semester.', 'Compares indeg[c] with 0.', 'Courses with a positive count wait for later levels.', 'Spotting a source node.'),
      N(14, 'Puts course c into the first semester.', 'Taking courses as early as possible gives the fewest semesters.', 'push appends c to the list.', 'Delaying any course could only add semesters.', 'Seeding Kahn\'s algorithm.'),
      N(17, 'Starts the semester count at 0.', 'Each processed level adds one.', 'A plain counter.', 'The level number could also be stored per course.', 'Counting BFS levels.'),
      N(18, 'Starts the taken count at 0.', 'If it stays below n, some courses were stuck in a loop.', 'A plain counter.', 'Checking every count is 0 at the end works too.', 'Detecting a cycle in Kahn\'s algorithm.'),
      N(19, 'Declares upcoming, the next semester\'s list.', 'Courses freed by this semester go here, not into the current list.', 'Refilled at the start of every semester.', 'Appending to the current list would mix two semesters.', 'Separating BFS levels.'),
      N(20, 'Runs while some semester has courses to take.', 'An empty list means nothing more can ever be unlocked.', 'Checks the length of level.', 'Looping until taken === n would hang on a cycle.', 'The main loop of level-by-level BFS.'),
      N(21, 'Counts this semester.', 'Its courses are taken now.', 'semesters grows by one.', 'Counting after the loop body gives the same total.', 'Counting BFS levels.'),
      N(22, 'Adds this semester\'s courses to the taken count.', 'The final check compares it with n.', 'taken grows by the list length.', 'Counting one by one inside the loop works too.', 'Progress tracking in Kahn\'s algorithm.'),
      N(23, 'Starts an empty list for next semester.', 'Courses freed now are taken next semester.', 'Assigns a fresh array.', 'Reusing the old array would erase the current level.', 'Starting a new BFS level.'),
      N(24, 'Takes each course c of this semester.', 'Each one may unlock later courses.', 'for…of over level reuses c.', 'Order within a semester does not matter.', 'Processing one BFS level.'),
      N(25, 'Looks at each course b that comes after c.', 'c is now done, so b has one fewer missing prerequisite.', 'for…of over next[c] reuses b.', 'Scanning all relations instead would cost m per course.', 'Following outgoing edges.'),
      N(26, 'Lowers b\'s count of unmet prerequisites.', 'One prerequisite, c, is now satisfied.', 'indeg[b] drops by one.', 'A Set of missing courses per course would also work, with more memory.', 'Removing an edge in Kahn\'s algorithm.'),
      N(27, 'Checks whether b has no prerequisites left.', 'Then b can be taken next semester.', 'Compares indeg[b] with 0.', 'Testing <= 0 would hide a bug; exactly 0 happens once.', 'Spotting a newly freed node.'),
      N(28, 'Adds b to next semester\'s list.', 'Its last prerequisite was taken this semester.', 'push appends b to the list.', 'Adding it to the current list would take it one semester too early.', 'Enqueuing the next BFS level.'),
      N(32, 'Moves on to next semester\'s list.', 'The freed courses are taken in the next pass.', 'Assigns upcoming to level.', 'Copying is not needed; upcoming is replaced next pass.', 'Advancing to the next BFS level.'),
      N(34, 'Returns the semester count, or -1 if some course was never freed.', 'Courses never reaching 0 wait on each other in a cycle.', 'Compares taken with n.', 'Returning semesters regardless would hide the cycle.', 'Cycle check at the end of Kahn\'s algorithm.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n + m)', reason: 'Every course enters a level once and every relation lowers one count once. The lists of later courses hold m entries and the counts n.' },
  },
  teaching: {
    statement: 'There are n courses numbered 1 to n and a list of prerequisite pairs: [a, b] means course a must be finished in an earlier semester than course b. In one semester you may take any number of courses whose prerequisites are all finished. Return the fewest semesters needed to finish every course, or -1 if that is impossible.',
    inputFormat: 'n: the number of courses. relations: pairs like 1-3 (course 1 before course 3), separated by commas; may be empty here.',
    outputFormat: 'One whole number: the fewest semesters to finish all courses, or -1 when the prerequisites form a loop.',
    intuition: 'Taking every available course as soon as possible is never worse, so the schedule is forced: semester 1 holds all courses with no prerequisites, semester 2 those freed by semester 1, and so on. The answer is the number of such levels, which equals the longest prerequisite chain.',
    bruteForce: 'Simulate: each semester, scan every untaken course and all relations to find the ready ones, take them all, and stop with -1 if none are ready: O(n² · m).',
    optimal: 'Kahn\'s topological sort by levels: count unmet prerequisites, start from the courses at 0, and each semester lower the counts of their followers; the level count is the answer if all n courses were taken: O(n + m).',
    edgeCases: [
      'n = 1 with no relations → 1 semester.',
      'A single relation → 2 semesters, with every unrelated course taken in the first.',
      'Courses with no relations at all still need one semester, shared with others.',
      'A cycle anywhere, even far from the other courses, makes the answer -1.',
    ],
    mistakes: [
      'Marking courses as taken during the scan, so a course and its follower land in the same semester.',
      'Answering n or the number of relations instead of the number of levels.',
      'Forgetting the cycle case and returning the count of levels reached.',
    ],
    hints: [
      'Is there ever a reason to delay a course that is ready?',
      'Which courses can go into the first semester? Which can go into the second?',
      'How can you tell, at the end, that some courses were never unlocked?',
    ],
    interview: 'Recognise a topological sort and say why greedy "take everything ready" is optimal. Use Kahn\'s algorithm by levels, counting levels, and compare the processed count with n to detect a cycle. O(n + m) time and space; the longest-path DFS with cycle colouring is the alternative.',
  },
  examples: [
    { name: 'Four levels', raw: { n: '6', relations: '1-3, 2-3, 3-4, 2-5, 5-6, 4-6' }, why: 'Semesters {1, 2}, {3, 5}, {4}, {6}: course 6 waits for both branches, so the longest chain 1 → 3 → 4 → 6 sets the answer 4.' },
    { name: 'A loop blocks everything after it', raw: { n: '4', relations: '1-2, 2-3, 3-2, 3-4' }, why: 'Courses 2 and 3 need each other, so after course 1 nothing is ever ready: -1.' },
    { name: 'One course', raw: { n: '1', relations: '' }, why: 'The smallest case: a single course with no prerequisites takes one semester.' },
    { name: 'One relation, many free courses', raw: { n: '5', relations: '4-2' }, why: 'Courses 1, 3, 4 and 5 all go in semester 1, course 2 in semester 2: the answer is 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const order = Array.from({ length: n }, (_, i) => i + 1);
    for (let i = n - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = order[i] as number;
      order[i] = order[j] as number;
      order[j] = t;
    }
    const loopy = rand() < 0.3;
    const keys = new Set<string>();
    const out: string[] = [];
    const want = randInt(rand, 0, MAX_REL);
    for (let k = 0; k < want * 3 && out.length < want && n > 1; k++) {
      let x = randInt(rand, 0, n - 1);
      let y = randInt(rand, 0, n - 1);
      if (x === y) continue;
      if (!loopy && x > y) [x, y] = [y, x];
      const key = `${S(order[x] ?? 1)}-${S(order[y] ?? 1)}`;
      if (keys.has(key)) continue;
      keys.add(key);
      out.push(key);
    }
    return { n: S(n), relations: out.join(', ') };
  },
});
