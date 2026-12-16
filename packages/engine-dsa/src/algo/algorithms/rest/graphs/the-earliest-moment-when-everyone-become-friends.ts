import type { Parsed, Viz } from '../../../types.js';
import { type Edge, graphViz, trueAt } from '../../graph/kit.js';
import { N, S, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly n: number;
  readonly logs: Array<[number, number, number]>;
}

const MAX_N = 8;
const MAX_LOGS = 10;

/** One "time a b" per line (or separated by semicolons). */
function logLines(raw: string | undefined, n: number): Parsed<Array<[number, number, number]>> {
  const parts = (raw ?? '').split(/[;\n]+/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('logs', 'Enter at least one log: a time and two people, like 4 0 2.');
  if (parts.length > MAX_LOGS) return err('logs', `${S(parts.length)} logs is over the limit of ${S(MAX_LOGS)}.`);
  const out: Array<[number, number, number]> = [];
  const times = new Set<number>();
  const pairs = new Set<string>();
  for (const [i, p] of parts.entries()) {
    const m = /^(\d+)[\s,]+(\d+)[\s,]+(\d+)$/.exec(p);
    if (m === null) return err('logs', `Log ${S(i + 1)} ("${p}") should be three whole numbers: time, person, person.`);
    const t = Number(m[1]);
    const a = Number(m[2]);
    const b = Number(m[3]);
    if (t > 1000) return err('logs', `Log ${S(i + 1)}: time ${S(t)} is over 1000.`);
    if (a >= n || b >= n) return err('logs', `Log ${S(i + 1)}: people are numbered 0 to ${S(n - 1)}.`);
    if (a === b) return err('logs', `Log ${S(i + 1)}: a person cannot befriend themselves.`);
    if (times.has(t)) return err('logs', `Log ${S(i + 1)}: time ${S(t)} is used twice; every time must be different.`);
    const key = `${S(Math.min(a, b))}-${S(Math.max(a, b))}`;
    if (pairs.has(key)) return err('logs', `Log ${S(i + 1)}: the pair ${S(a)}, ${S(b)} already appears; each pair may appear once.`);
    times.add(t);
    pairs.add(key);
    out.push([t, a, b]);
  }
  return { ok: true, input: out };
}

const header = solveNote(
  'returns the earliest time at which everybody belongs to one friend circle, or -1 if that never happens',
  'n (the number of people) and logs (the [time, a, b] records)',
  'A plain function is enough; the friendships are rebuilt inside it from the logs.',
  'Asking when a network first becomes fully connected as links are added over time.',
);

const list = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);
const at = (v: unknown): number | null => (typeof v === 'number' && v >= 0 ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const a = at(v['a']);
  const b = at(v['b']);
  const edge: Edge | null = a !== null && b !== null ? [a, b] : null;
  if (Array.isArray(v['parent'])) {
    const parent = list(v['parent']);
    const rootOf = (x: number): number => {
      let y = x;
      while (parent[y] !== undefined && parent[y] !== y) y = parent[y] as number;
      return y;
    };
    const size = parent.map((_, i) => parent.filter((__, j) => rootOf(j) === i).length);
    return {
      kind: 'dsu',
      parent,
      size,
      highlight: [at(v['ra']), at(v['rb'])].filter((x): x is number => x !== null),
      edge,
      components: typeof v['groups'] === 'number' ? v['groups'] : input.n,
      answers: [],
    };
  }
  const adj = Array.isArray(v['adj']) ? (v['adj'] as unknown[]).map(list) : [];
  const edges: Edge[] = adj.flatMap((row, u) => row.filter((w) => u < w).map((w) => [u, w] as Edge));
  const seen = Array.isArray(v['seen']) ? (v['seen'] as unknown[]).map((x) => x === true) : [];
  return graphViz(input.n, edges, {
    current: at(v['x']),
    settled: trueAt(seen),
    frontier: list(v['queue']),
    frontierLabel: 'Queue',
    edge,
  });
}

export const theEarliestMomentWhenEveryoneBecomeFriends = problem<In, number>({
  id: 'the-earliest-moment-when-everyone-become-friends',
  title: 'The Earliest Moment When Everyone Become Friends',
  source: restCredit(505, 'The Earliest Moment When Everyone Become Friends', [
    tufPage('The-earliest-moment-when-everyone-become-friends', 'The Earliest Moment When Everyone Become Friends'),
    doocs(1101, 'The Earliest Moment When Everyone Become Friends'),
    leetcode('the-earliest-moment-when-everyone-become-friends', 1101, 'The Earliest Moment When Everyone Become Friends'),
  ]),
  family: 'dsu',
  catalogueIds: ['t0505'],
  fields: [
    { name: 'n', label: 'Number of people', hint: `People are numbered 0 to n − 1. 2 to ${S(MAX_N)}.` },
    { name: 'logs', label: 'Logs', hint: `One log per line: time, person, person (like 4 0 2). Times 0 to 1000, all different; up to ${S(MAX_LOGS)} logs.`, multiline: true },
  ],
  limits: `2–${S(MAX_N)} people, 1–${S(MAX_LOGS)} logs, times 0–1000 and all different, each pair at most once. (The original allows 100 people, 10⁴ logs and times up to 10⁹; this size keeps every step visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 2, MAX_N);
    if (!n.ok) return n;
    const logs = logLines(raw['logs'], n.input);
    if (!logs.ok) return logs;
    return { ok: true, input: { n: n.input, logs: logs.input } };
  },
  oracle({ n, logs }) {
    const label = Array.from({ length: n }, (_, i) => i);
    const sorted = [...logs].sort((p, q) => p[0] - q[0]);
    for (const [t, a, b] of sorted) {
      const from = label[a] as number;
      const to = label[b] as number;
      for (let i = 0; i < n; i++) if (label[i] === from) label[i] = to;
      if (label.every((x) => x === label[0])) return t;
    }
    return -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Add each friendship in time order, then search the whole circle',
    idea: 'Sort the logs by time. After adding each friendship, run a breadth-first search from person 0 and count who it reaches. The first time the count is n, everyone is connected; that log\'s time is the answer.',
    watch: ['adj', 'time', 'a', 'b', 'seen', 'queue', 'x', 'y', 'count'],
    listing: `function solve({ n, logs }) {
  const order = logs.slice().sort((p, q) => p[0] - q[0]);
  const adj = Array.from({ length: n }, () => []);
  let time = 0;
  let a = 0;
  let b = 0;
  let seen = [];
  let queue = [];
  let x = -1;
  let y = -1;
  let count = 0;
  for ([time, a, b] of order) {
    adj[a].push(b);
    adj[b].push(a);
    seen = new Array(n).fill(false);
    seen[0] = true;
    queue = [0];
    count = 1;
    while (queue.length > 0) {
      x = queue.shift();
      for (y of adj[x]) {
        if (!seen[y]) {
          seen[y] = true;
          count++;
          queue.push(y);
        }
      }
    }
    if (count === n) {
      return time;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the logs sorted by time, order.', 'Friendships must be added in the order they happened, and the input may be shuffled.', 'slice copies the array; the comparison p[0] - q[0] orders the logs by their time.', 'Sorting logs itself would change the caller\'s data.', 'Replaying events in the order they occurred.'),
      N(3, 'Creates an empty friend list for every person.', 'Nobody is friends with anybody before the first log.', 'Array.from with a function gives n separate empty arrays.', 'fill([]) would share one array between everyone, a classic bug.', 'Growing a graph one edge at a time.'),
      N(4, 'Declares time, the moment of the log being added.', 'It is the answer once the circle closes, and the picture shows it at every step.', 'Declared before the loop so the loop can fill it in each pass.', 'A const inside the loop would be invisible between passes.', 'Keeping loop values visible for tracing.'),
      N(5, 'Declares a, the first person of the current log.', 'The loop fills it for each log; declaring it here keeps it in view.', 'Starts at 0 and is overwritten by the first log.', 'Destructuring with const in the loop header would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares b, the second person of the current log.', 'Together a and b name the friendship being added.', 'Starts at 0 and is overwritten by the first log.', 'Reading order[i][2] each time would be harder to follow.', 'Keeping loop values visible for tracing.'),
      N(7, 'Declares seen, the reached flags of the current search.', 'Each search must know whom it already reached so it never loops.', 'Replaced by a fresh array before each search.', 'A Set of reached people works too; an array indexed by person is simpler.', 'The visited marks of any graph search.'),
      N(8, 'Declares queue, the people found but not yet expanded.', 'Breadth-first search expands people in the order they were found.', 'A plain array used first-in, first-out.', 'A stack would make it depth-first; it reaches the same people.', 'Breadth-first search over any graph.'),
      N(9, 'Declares x, the person being expanded.', 'Declaring it up front lets the picture show it on every step.', 'Starts at -1, meaning no one yet.', 'A const inside the while loop would vanish between passes.', 'Keeping a loop variable visible for tracing.'),
      N(10, 'Declares y, the friend of x being looked at.', 'The inner loop fills it; declaring it here keeps it watchable.', 'Starts at -1, meaning no one yet.', 'for (const y of …) would hide it outside the loop.', 'Keeping a loop variable visible for tracing.'),
      N(11, 'Declares count, how many people the search has reached.', 'The circle is complete exactly when count equals n.', 'Reset to 1 (person 0) before each search.', 'Counting true flags after the search gives the same number.', 'Measuring the size of a connected group.'),
      N(12, 'Takes the next log in time order and names its parts.', 'Each log adds one friendship, after which the circle is checked again.', 'Array destructuring puts the three numbers into time, a and b.', 'An index loop with order[i] would work the same.', 'Replaying events one at a time.'),
      N(13, 'Adds b to a\'s friend list.', 'The friendship from this log now exists.', 'push appends to adj[a].', 'An n × n table of booleans would also record it.', 'Adding an edge to an adjacency list.'),
      N(14, 'Adds a to b\'s friend list.', 'Friendship goes both ways, so the edge is undirected.', 'The mirror of the line above.', 'A directed graph would leave this line out.', 'Storing a two-way relation.'),
      N(15, 'Clears the reached flags for a new search.', 'Every log triggers a fresh search over the friendships so far.', 'A new array of n false values.', 'Keeping old flags would count people reached by an older search.', 'Restarting a search from scratch.'),
      N(16, 'Marks person 0 as reached.', 'Everyone is connected exactly when person 0 reaches them all.', 'Sets seen[0] to true.', 'Any person would do as the start; 0 always exists.', 'Seeding a connectivity check.'),
      N(17, 'Puts person 0 in the queue.', 'The search spreads out from person 0.', 'A new array holding just 0.', 'Starting from a or b gives the same answer.', 'Seeding a breadth-first search.'),
      N(18, 'Counts person 0: count = 1.', 'Person 0 is the first one reached.', 'A plain assignment resets the count.', 'Starting at 0 and counting on dequeue is the same idea.', 'Measuring a connected group.'),
      N(19, 'Keeps searching while someone is waiting in the queue.', 'When the queue empties, everyone linked to person 0 has been reached.', 'Checks the queue length.', 'Recursion would replace this loop with calls (depth-first).', 'The main loop of breadth-first search.'),
      N(20, 'Takes the earliest-found waiting person, x.', 'x\'s friends are looked at next.', 'shift removes and returns the first entry.', 'A head index avoids shift\'s cost on long queues.', 'Dequeuing in breadth-first order.'),
      N(21, 'Looks at each friend y of x.', 'An unreached friend joins the search.', 'for…of over the list adj[x], filling y.', 'A friendship table would cost n per person here.', 'Expanding a node in a graph search.'),
      N(22, 'Checks whether y is new to this search.', 'Each person is counted and queued once.', 'Reads seen[y] and negates it.', 'Without it the search would loop around any circle of friends.', 'The visited check of any search.'),
      N(23, 'Marks y as reached.', 'y is connected to person 0 through friendships.', 'Sets seen[y] to true.', 'Marking on dequeue instead could queue y twice.', 'Marking a node in breadth-first search.'),
      N(24, 'Adds one to the reached count.', 'Each newly reached person counts once.', 'count++ increases it by one.', 'Counting at dequeue time gives the same total.', 'Measuring the size of a connected group.'),
      N(25, 'Queues y so its friends get looked at.', 'Some people may be reachable only through y.', 'push appends to the end.', 'A recursive call on y would explore depth-first.', 'Enqueuing in breadth-first search.'),
      N(29, 'Checks whether the search reached all n people.', 'If it did, this log\'s friendship completed the circle.', 'Compares count with n.', 'Checking every seen flag gives the same answer.', 'Testing that a graph is connected.'),
      N(30, 'Returns this log\'s time: the earliest moment everyone is connected.', 'Earlier logs were checked first and none completed the circle.', 'Leaves at once with time.', 'Collecting all complete moments would answer a different question.', 'The first success in a time-ordered replay.'),
      N(33, 'Returns -1: even with every log, someone stays apart.', 'All friendships were added and the circle never closed.', 'A plain return of the "never" value.', 'Throwing an error would not match the asked output.', 'The fallback after an exhaustive replay.'),
    ],
    complexity: { time: 'O(m log m + m·(n + m))', space: 'O(n + m)', reason: 'Sorting the m logs costs m log m; after each of the m logs one search touches every person and friendship added so far.' },
  },
  optimal: {
    name: 'Sort, then merge groups with union-find',
    idea: 'Keep every person in a group, each group led by a root. In time order, each log joins the groups of its two people if they differ, which drops the number of groups by one. The moment only one group is left, that log\'s time is the answer.',
    watch: ['parent', 'time', 'a', 'b', 'x', 'ra', 'rb', 'groups'],
    listing: `function solve({ n, logs }) {
  const order = logs.slice().sort((p, q) => p[0] - q[0]);
  const parent = Array.from({ length: n }, (_, i) => i);
  let groups = n;
  let time = 0;
  let a = 0;
  let b = 0;
  let ra = -1;
  let rb = -1;
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  for ([time, a, b] of order) {
    ra = find(a);
    rb = find(b);
    if (ra !== rb) {
      parent[ra] = rb;
      groups--;
    }
    if (groups === 1) {
      return time;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Makes a copy of the logs sorted by time, order.', 'Groups must be merged in the order the friendships happened.', 'slice copies; the comparison p[0] - q[0] sorts by time.', 'Sorting logs in place would change the caller\'s data.', 'Replaying events in time order.'),
      N(3, 'Gives every person their own group: parent[i] = i.', 'Before any log, everybody is alone and leads their own group.', 'Array.from with (_, i) => i fills 0, 1, …, n - 1.', 'A list of sets per person would work but merging sets costs more.', 'Setting up a union-find (disjoint set) structure.'),
      N(4, 'Starts the group count at n.', 'The answer is the moment this count reaches 1.', 'One group per person to begin with.', 'Counting roots after every log would cost n each time.', 'Tracking how many components remain.'),
      N(5, 'Declares time, the moment of the current log.', 'It is the answer once only one group is left.', 'Filled by the loop for each log; declared here so it stays in view.', 'A const in the loop header would hide it outside the loop.', 'Keeping loop values visible for tracing.'),
      N(6, 'Declares a, the first person of the current log.', 'The loop fills it; the picture highlights it.', 'Starts at 0 and is overwritten by the first log.', 'Reading order[i][1] each time would be harder to follow.', 'Keeping loop values visible for tracing.'),
      N(7, 'Declares b, the second person of the current log.', 'Together a and b name the friendship being added.', 'Starts at 0 and is overwritten by the first log.', 'Reading order[i][2] each time would be harder to follow.', 'Keeping loop values visible for tracing.'),
      N(8, 'Declares ra, the root of a\'s group.', 'Two people are in the same group exactly when their roots match.', 'Starts at -1 meaning not found yet.', 'Comparing whole member lists instead would cost much more.', 'Union-find: compare roots, not members.'),
      N(9, 'Declares rb, the root of b\'s group.', 'Compared with ra to decide whether a merge is needed.', 'Starts at -1 meaning not found yet.', 'Same reason as ra.', 'Union-find: compare roots, not members.'),
      N(10, 'Defines find, which climbs from x to the root of its group.', 'Every person points towards a leader; the root points to itself.', 'A nested function so it can read parent directly.', 'Recursive find with full path compression is the other common form.', 'The find operation of union-find.'),
      N(11, 'Keeps climbing while x is not its own parent.', 'Only the root of a group points to itself.', 'Compares parent[x] with x.', 'Storing the root directly for everyone would need relabelling on each merge.', 'Walking up a union-find tree.'),
      N(12, 'Points x at its grandparent (path halving).', 'This shortens the path so later finds climb fewer steps.', 'parent[x] becomes parent[parent[x]].', 'Full path compression points every node straight at the root; both keep trees flat.', 'Keeping union-find trees shallow.'),
      N(13, 'Moves x one step up to its new parent.', 'The climb continues from there.', 'Reads the updated parent[x].', 'Moving two steps at once is the same as path halving.', 'Walking up a union-find tree.'),
      N(15, 'Returns the root reached: the leader of x\'s group.', 'Anyone in the same group returns this same root.', 'x now satisfies parent[x] === x.', 'Returning the depth too would allow union by rank.', 'The end of a find.'),
      N(17, 'Takes the next log in time order and names its parts.', 'Each friendship may join two groups into one.', 'Array destructuring fills time, a and b.', 'An index loop over order would work the same.', 'Replaying events one by one.'),
      N(18, 'Finds the root of a\'s group.', 'Needed to know whether a and b are already together.', 'Calls find(a), which climbs to the root.', 'Searching the whole graph each time, as the brute force does, costs far more.', 'The first half of a union.'),
      N(19, 'Finds the root of b\'s group.', 'Compared with ra on the next line.', 'Calls find(b), which climbs to the root.', 'Same reason as above.', 'The second half of a union.'),
      N(20, 'Checks whether a and b are in different groups.', 'Only then does this friendship connect anything new.', 'Compares the two roots.', 'Merging without the check could create a loop in parent and miscount groups.', 'Skipping redundant edges in union-find.'),
      N(21, 'Hangs a\'s group under b\'s root.', 'The two groups become one.', 'One assignment: parent[ra] = rb.', 'Union by size (smaller under larger) keeps trees shallower on big inputs.', 'The union operation.'),
      N(22, 'Lowers the group count by one.', 'Two groups merged into one.', 'groups-- subtracts one.', 'Recounting roots would be slower.', 'Tracking components as edges are added.'),
      N(24, 'Checks whether everyone is now in one group.', 'That is the moment the question asks for.', 'Compares groups with 1.', 'Checking only inside the merge branch works too, since only merges change the count.', 'Detecting full connectivity.'),
      N(25, 'Returns this log\'s time: the earliest moment everyone is connected.', 'Logs are in time order, so no earlier log finished the job.', 'Leaves at once with time.', 'Continuing would only find later moments.', 'The first success in a time-ordered replay.'),
      N(28, 'Returns -1: the logs never join everyone.', 'More than one group is left after the last log.', 'A plain return of the "never" value.', 'Returning the last time would be wrong.', 'The fallback after an exhaustive replay.'),
    ],
    complexity: { time: 'O(m log m)', space: 'O(n)', reason: 'Sorting the m logs dominates; each find is almost constant thanks to path halving. parent and the sorted copy take memory (the copy is O(m)).' },
  },
  teaching: {
    statement: 'There are n people, numbered 0 to n − 1. Each log [time, a, b] says that a and b became friends at that time. Friendship spreads: a friend of a friend is in the same circle. Find the earliest time at which all n people belong to one circle, or return -1 if that never happens.',
    inputFormat: 'n: the number of people. logs: one record per line, "time a b"; all times differ and each pair appears at most once.',
    outputFormat: 'One number: the earliest time at which everyone is in one circle, or -1 if they never are.',
    intuition: 'Read the logs in time order and watch the circles merge. Each new friendship either joins two separate circles (one fewer circle) or links two people already together (nothing changes). Everyone is together exactly when the circle count reaches one.',
    bruteForce: 'Add the friendships in time order and, after each one, search from person 0 to see whether everybody is reached: O(m·(n + m)) after the sort.',
    optimal: 'Sort the logs and merge circles with union-find, counting circles as they merge; stop when one is left: O(m log m) for the sort, almost constant per log after it.',
    edgeCases: ['The logs arrive out of time order, so they must be sorted first.', 'A friendship between two people already in one circle changes nothing.', 'Some person never appears in any log, so the answer is -1.', 'With two people, the first log between them is the answer.'],
    mistakes: ['Forgetting to sort by time and returning the time of a later-typed but earlier-happening log.', 'Decreasing the circle count even when both people were already in the same circle.', 'Returning the largest time in the logs instead of the moment the circle closed.'],
    hints: ['When does a new friendship reduce the number of separate circles?', 'Which structure answers "are these two already in the same group?" quickly and can merge groups?'],
    interview: 'Ask whether the logs are sorted (here they are not) and whether times are unique. Present the replay with a search each time, then union-find with a component counter; mention path compression and union by size.',
  },
  examples: [
    { name: 'Shuffled logs with a redundant friendship', raw: { n: '4', logs: '10 0 3\n3 0 1\n8 2 3\n6 0 2\n4 1 2' }, why: 'Sorted, the log at time 6 joins two people already together; the circle closes at 8, before the log at 10.' },
    { name: 'Someone is left out', raw: { n: '4', logs: '1 0 1\n2 2 3' }, why: 'Two circles stay separate after every log, so the answer is -1.' },
    { name: 'Two people', raw: { n: '2', logs: '12 1 0' }, why: 'The smallest case: one friendship joins everyone.' },
    { name: 'Chain that closes on the last log', raw: { n: '5', logs: '7 3 4\n2 0 1\n5 1 2\n9 2 3' }, why: 'Every log is needed; the answer is the latest time.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const pairs: Array<[number, number]> = [];
    for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) pairs.push(rand() < 0.5 ? [u, v] : [v, u]);
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = randInt(rand, 0, i);
      const t = pairs[i] as [number, number];
      pairs[i] = pairs[j] as [number, number];
      pairs[j] = t;
    }
    const m = randInt(rand, 1, Math.min(MAX_LOGS, pairs.length));
    const times = new Set<number>();
    while (times.size < m) times.add(randInt(rand, 0, rand() < 0.5 ? 30 : 1000));
    const ts = [...times];
    return { n: S(n), logs: pairs.slice(0, m).map(([u, v], i) => `${S(ts[i] as number)} ${S(u)} ${S(v)}`).join('\n') };
  },
});
