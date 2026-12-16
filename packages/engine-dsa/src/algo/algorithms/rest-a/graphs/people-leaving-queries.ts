import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Op = [string, number];

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const MAX_N = 10;
const MAX_OPS = 10;

const header = solveNote(
  'builds a PeopleLeaving row of n positions, runs the calls in order and returns every findNearest answer',
  'n (positions 1 to n) and ops (each [name, x]: "leave" or "find" with a position)',
  'The class is the thing being designed; solve is only a small driver that replays the calls against it.',
  'Testing a data-structure design: replay a script of calls and compare the answers in order.',
);

/** Notes for the driver lines 2–11, the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates the row of n standing people.', 'Every call is made on this one object, so who has left carries from call to call.', 'new runs the constructor with n.', 'A new object per call would forget everyone who left.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Only findNearest calls answer something; they are collected in order.', 'An empty array; one entry is pushed per find.', 'Printing each answer would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the calls one by one, in order.', 'An answer depends on who left before it, so order matters.', 'for...of with destructuring into name and x.', 'Indexing ops with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this call is leave.', 'There are only two kinds of call, so one test picks the method.', 'Compares the call name with the text "leave".', 'A map from name to method scales to many methods; two do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Tells the row that the person at x leaves.', 'Later searches must skip position x.', 'Calls the leave method; it returns nothing.', 'Recording an answer here would mix void calls into the output.', 'Applying a state-changing call.'),
  N(8, 'Asks for the nearest standing position at or after x and records it.', 'This is the answer the caller checks.', 'The returned number (or -1) is pushed onto out.', 'Treating any non-leave call as find is safe because parse allows only these two.', 'Recording a query answer.'),
  N(11, 'Returns the answers of all find calls, in order.', 'The caller compares them with the expected answers.', 'out holds one number per find call.', 'Returning only the last answer would hide mistakes in the middle.', 'The end of a scripted run.'),
];

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Positions 1..n (plus the sentinel n + 1 in the optimal), with the current search marked. */
function rowPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const gone = Array.isArray(v['this.gone']) ? (v['this.gone'] as unknown[]) : Array.isArray(v['pl.gone']) ? (v['pl.gone'] as unknown[]) : null;
  const next = Array.isArray(v['this.next']) ? (v['this.next'] as unknown[]) : Array.isArray(v['pl.next']) ? (v['pl.next'] as unknown[]) : null;
  const marks: Record<string, number> = {};
  const x = num(v['x']);
  const y = num(v['y']);
  const root = num(v['root']);
  if (x !== null && x >= 1 && x <= input.n + 1) marks['x'] = x - 1;
  if (y !== null && y >= 1 && y <= input.n + 1) marks['y'] = y - 1;
  if (root !== null && root >= 1) marks['root'] = root - 1;
  if (next !== null) {
    const values = next.slice(1).map((t) => (typeof t === 'number' ? t : 0));
    return arrayViz(values, { marks, settled: values.flatMap((t, k) => (t === k + 1 && k < input.n ? [k] : [])) });
  }
  const standing = Array.from({ length: input.n }, (_, k): number => (gone !== null && gone[k + 1] === true ? 0 : 1));
  return arrayViz(standing, { marks, settled: standing.flatMap((t, k) => (t === 1 ? [k] : [])) });
}

export const peopleLeavingQueries = problem<In, number[]>({
  id: 'people-leaving-queries',
  title: 'People Leaving Queries',
  source: restCredit(1280, 'People Leaving Queries', [tufPage('people-leaving-queries', 'People Leaving Queries')]),
  family: 'dsu',
  catalogueIds: ['t1280'],
  fields: [
    { name: 'n', label: 'Positions n', hint: `A whole number from 1 to ${S(MAX_N)}: people stand at positions 1 to n.` },
    { name: 'ops', label: 'Calls', hint: `One call per line: "leave x" or "find x" with 1 ≤ x ≤ n. 1 to ${S(MAX_OPS)} calls; each position may leave at most once.`, multiline: true },
  ],
  limits: `1–${S(MAX_N)} positions and 1–${S(MAX_OPS)} calls. (The original allows a million positions and a million calls; a short row keeps every pointer visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one call: "leave x" or "find x", one per line.');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    const left = new Set<number>();
    for (const [i, line] of lines.entries()) {
      const m = /^(leave|find|findNearest)\s+(\d+)$/.exec(line);
      if (m === null) return err('ops', `Line ${S(i + 1)} ("${line}") should be "leave x" or "find x" with a whole number x.`);
      const x = Number(m[2]);
      if (x < 1 || x > n.input) return err('ops', `Line ${S(i + 1)}: position ${S(x)} is outside 1 to ${S(n.input)}.`);
      const name = m[1] === 'leave' ? 'leave' : 'find';
      if (name === 'leave') {
        if (left.has(x)) return err('ops', `Line ${S(i + 1)}: the person at ${S(x)} has already left; each position leaves at most once.`);
        left.add(x);
      }
      ops.push([name, x]);
    }
    return { ok: true, input: { n: n.input, ops } };
  },
  oracle({ n, ops }) {
    const standing: number[] = Array.from({ length: n }, (_, k): number => k + 1);
    const answers: number[] = [];
    const firstAtLeast = (x: number): number => {
      let lo = 0;
      let hi = standing.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if ((standing[mid] ?? 0) < x) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    for (const [name, x] of ops) {
      const at = firstAtLeast(x);
      if (name === 'leave') {
        if (standing[at] === x) standing.splice(at, 1);
      } else {
        answers.push(at < standing.length ? (standing[at] ?? -1) : -1);
      }
    }
    return answers;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: rowPic,
  brute: {
    name: 'Mark who left, scan to the right',
    idea: 'Keep one flag per position saying whether its person has left. leave sets a flag in O(1); findNearest walks right from x until it meets a standing person or runs past n. A long run of empty positions makes every search over it slow: O(n) per query.',
    watch: ['out', 'name', 'x', 'pl.gone', 'this.n', 'this.gone', 'y'],
    listing: `function solve({ n, ops }) {
  const pl = new PeopleLeaving(n);
  const out = [];
  for (const [name, x] of ops) {
    if (name === 'leave') {
      pl.leave(x);
    } else {
      out.push(pl.findNearest(x));
    }
  }
  return out;
}
class PeopleLeaving {
  constructor(n) {
    this.n = n;
    this.gone = Array(n + 1).fill(false);
  }
  leave(x) {
    this.gone[x] = true;
  }
  findNearest(x) {
    for (let y = x; y <= this.n; y++) {
      if (!this.gone[y]) return y;
    }
    return -1;
  }
}`,
    notes: [
      header,
      ...driver,
      N(13, 'Declares the PeopleLeaving class.', 'The problem asks for an object with a constructor and two methods.', 'A JavaScript class; its fields are set in the constructor.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(14, 'Runs when the row is created with n positions.', 'Everyone is standing at the start.', 'Receives n from new PeopleLeaving(n).', 'Taking a list of absent positions would be a different design.', 'Initialising a data structure.'),
      N(15, 'Stores n, the last position.', 'A search must stop after position n.', 'this.n keeps it for findNearest.', 'Using this.gone.length - 1 gives the same number less clearly.', 'Keeping a bound inside an object.'),
      N(16, 'Creates one "has left" flag per position, all false.', 'A search needs to know quickly whether a position is empty.', 'Array(n + 1) so positions 1..n index it directly; index 0 is unused.', 'A Set of absent positions works too, with hashing cost.', 'Marking states with a boolean array.'),
      N(18, 'Runs when the person at x leaves.', 'Later searches must treat x as empty.', 'Receives the position x.', 'Removing x from a list would cost O(n).', 'Applying an update to the structure.'),
      N(19, 'Marks position x as empty.', 'The flag is all a later scan looks at.', 'Assigns true at index x.', 'Positions leave at most once, so no check is needed.', 'Constant-time update of a flag array.'),
      N(21, 'Runs when someone asks for the nearest standing position at or after x.', 'This is the query the class exists for.', 'Receives the position x.', 'Caching answers would break as soon as someone leaves.', 'Answering a query on the structure.'),
      N(22, 'Walks y from x to n, one position at a time.', 'The first standing position met is the nearest one at or after x.', 'A for loop that stops after n.', 'Jumping over empty runs is what the faster design adds.', 'A linear scan for the first match.'),
      N(23, 'Returns y as soon as its person is still standing.', 'Nothing between x and y is standing, so y is the nearest.', 'Tests the flag and returns from inside the loop.', 'Breaking and returning after the loop is the same thing in more lines.', 'Stopping a scan at the first match.'),
      N(25, 'Returns -1 when every position from x to n is empty.', 'The problem asks for -1 when no one stands at or after x.', 'Reached only after the scan passed n.', 'Throwing an error would not match the required output.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n) per find', space: 'O(n)', reason: 'leave is O(1), but a find may walk over every empty position up to n; the flag array holds one entry per position.' },
  },
  optimal: {
    name: 'Next-pointer union-find with path compression',
    idea: 'Give every position a pointer next[x]: itself while its person stands, x + 1 once they leave, and an extra position n + 1 that always points to itself. Following pointers from x ends at the nearest standing position (or n + 1, meaning none). Path compression points every position on the walk straight at the end, so long empty runs are crossed in one hop next time: nearly O(1) per call on average.',
    watch: ['out', 'name', 'x', 'pl.next', 'this.n', 'this.next', 'root', 'up', 'y'],
    listing: `function solve({ n, ops }) {
  const pl = new PeopleLeaving(n);
  const out = [];
  for (const [name, x] of ops) {
    if (name === 'leave') {
      pl.leave(x);
    } else {
      out.push(pl.findNearest(x));
    }
  }
  return out;
}
class PeopleLeaving {
  constructor(n) {
    this.n = n;
    this.next = Array.from({ length: n + 2 }, (_, i) => i);
  }
  find(x) {
    let root = x;
    while (this.next[root] !== root) {
      root = this.next[root];
    }
    while (this.next[x] !== root) {
      const up = this.next[x];
      this.next[x] = root;
      x = up;
    }
    return root;
  }
  leave(x) {
    this.next[x] = x + 1;
  }
  findNearest(x) {
    const y = this.find(x);
    return y > this.n ? -1 : y;
  }
}`,
    notes: [
      header,
      ...driver,
      N(13, 'Declares the PeopleLeaving class.', 'The problem asks for an object with a constructor and two methods.', 'A JavaScript class with a private helper find.', 'Plain closures would work, but a class matches the requested interface.', 'Designing a stateful data structure.'),
      N(14, 'Runs when the row is created with n positions.', 'Everyone is standing, so every pointer points to itself.', 'Receives n from new PeopleLeaving(n).', 'Building the pointers lazily would complicate find.', 'Initialising a union-find.'),
      N(15, 'Stores n, the last real position.', 'A walk that ends at n + 1 means nobody is standing there.', 'this.n is read by findNearest.', 'Comparing with this.next.length - 2 is the same less clearly.', 'Keeping a bound inside an object.'),
      N(16, 'Creates next with next[i] = i for 0..n + 1.', 'A position pointing to itself is standing; n + 1 is a sentinel that never leaves.', 'Array.from with the index as value.', 'Without the sentinel, leave(n) would point past the array.', 'Initialising union-find parents.'),
      N(18, 'Runs find, which follows pointers from x to the first standing position.', 'Both findNearest and the compression rely on it.', 'Receives the start position x.', 'A recursive find is shorter but can recurse n deep.', 'The core operation of union-find.'),
      N(19, 'Starts root at x.', 'The walk moves root along the pointers.', 'let, because it changes in the loop.', 'Reusing x would lose the start needed for compression.', 'Starting a pointer walk.'),
      N(20, 'Keeps walking while root has left.', 'A position whose pointer is itself is standing (or the sentinel).', 'Compares next[root] with root.', 'A flag array would answer the same question with more memory.', 'Finding the representative of a set.'),
      N(21, 'Steps root to where its pointer leads.', 'Its person left, so the answer is further right.', 'Reads next[root].', 'Stepping by +1 would be the slow scan again.', 'Following a parent pointer.'),
      N(23, 'Walks again from x while x does not yet point at root.', 'Every position on the path can point straight at root from now on.', 'Stops at root itself or at a position already pointing to it.', 'Skipping compression keeps answers right but long runs stay slow.', 'Path compression.'),
      N(24, 'Saves up, the old pointer of x.', 'x is about to be overwritten, and the walk continues from up.', 'A const read before the write.', 'Writing first would lose the rest of the path.', 'Remembering the next step before rewiring.'),
      N(25, 'Points x straight at root.', 'The next search from x reaches the answer in one hop.', 'Assigns root into next[x].', 'Halving (pointing to the grandparent) also works and needs one pass.', 'Rewiring during path compression.'),
      N(26, 'Moves x on to up.', 'The rest of the old path needs rewiring too.', 'Plain assignment to the parameter.', 'A separate cursor variable would leave x intact; it is not needed after.', 'Advancing along the old path.'),
      N(28, 'Returns root, the first standing position at or after the start.', 'Everything between was empty.', 'root may be the sentinel n + 1.', 'Returning -1 here would mix the meaning into find.', 'The result of a union-find find.'),
      N(30, 'Runs when the person at x leaves.', 'From now on x must forward searches to the right.', 'Receives the position x.', 'Unioning with x + 1 through a rank rule would break the "points right" property.', 'Removing an element from a successor structure.'),
      N(31, 'Points x at x + 1.', 'The nearest standing position at or after x is now the one at or after x + 1.', 'Assigns x + 1; find follows it further if x + 1 has left too.', 'Pointing at find(x + 1) right away also works and compresses early.', 'The union step of next-pointer union-find.'),
      N(33, 'Runs when someone asks for the nearest standing position at or after x.', 'This is the query the class exists for.', 'Receives the position x.', 'Scanning would be O(n) per call.', 'Answering a successor query.'),
      N(34, 'Finds y, where the pointers from x end.', 'That is the first standing position at or after x, or the sentinel.', 'Calls this.find, which also compresses the path.', 'Calling find twice would be wasted work.', 'Delegating to union-find.'),
      N(35, 'Returns -1 for the sentinel, otherwise y.', 'The sentinel n + 1 means nobody stands at or after x.', 'A conditional expression on y > this.n.', 'Storing -1 in the array would break the pointer walk.', 'Translating a sentinel into the required output.'),
    ],
    complexity: { time: 'O(α(n)) amortised per call', space: 'O(n)', reason: 'Each position leaves once and path compression flattens every walk, so a long run of calls costs nearly constant time each; next holds n + 2 entries.' },
  },
  teaching: {
    statement: 'People stand at positions 1 to n of a row, one person each. Design a class PeopleLeaving with: a constructor taking n; leave(x), after which position x is empty (each position leaves at most once); and findNearest(x), which returns the smallest position y ≥ x whose person is still standing, or -1 if there is none. Here the calls are given as a script and the output is the list of findNearest answers.',
    inputFormat: 'n: the number of positions. ops: one call per line, "leave x" or "find x" (find stands for findNearest), with 1 ≤ x ≤ n.',
    outputFormat: 'The answers of the find calls, in order, each a position or -1.',
    intuition: 'A position that has left can simply forward any search to its right neighbour. Following forwards from x ends at the first standing position. That is a union-find where every set\'s representative is its rightmost member, and path compression makes long empty stretches cost one hop.',
    bruteForce: 'Keep a flag per position and scan right from x on each query: O(1) per leave but O(n) per find, too slow for a million calls.',
    optimal: 'next[x] = x while standing, x + 1 after leaving, with a sentinel at n + 1; find follows and compresses pointers: nearly O(1) amortised per call, O(n) memory.',
    edgeCases: ['The person at x is still standing → the answer is x itself.', 'Everyone from x to n has left → the answer is -1.', 'leave(n) → n points at the sentinel n + 1, which must exist.', 'Many neighbours leave one after another → a long chain that compression flattens.'],
    mistakes: ['Forgetting the sentinel n + 1, so leave(n) points outside the array.', 'Searching from x + 1 instead of x: x itself counts when its person stands.', 'Recursing in find on a million-long chain and overflowing the call stack.', 'Union by rank or size, which can make a left position the representative and break the "first standing" meaning.'],
    hints: ['When someone leaves, where should a search that lands on their position continue?', 'How do you stop many searches from walking the same empty stretch again and again?', 'What should a search return when it runs past position n?'],
    interview: 'Name the structure: union-find used as a "next free slot" pointer (also used for parking-lot and booking problems). Discuss path compression versus a balanced ordered set (TreeSet ceiling) at O(log n) per call. For the follow-up findNearestLeft, keep a second pointer array that forwards to x - 1 with a sentinel at 0.',
  },
  examples: [
    { name: 'Leaves and searches', raw: { n: '6', ops: 'find 2\nleave 3\nleave 4\nfind 3\nleave 5\nfind 3\nleave 2\nfind 2' }, why: 'The empty run 3..5 grows; the searches from 3 compress it, and the answer moves from 5 to 6.' },
    { name: 'Nobody to the right', raw: { n: '3', ops: 'leave 3\nleave 2\nfind 2\nfind 1' }, why: 'From 2 the walk runs into the sentinel, so the answer is -1; from 1 the person is still there.' },
    { name: 'One position', raw: { n: '1', ops: 'find 1\nleave 1\nfind 1' }, why: 'The smallest row: the only person answers, then leaves, then the answer is -1.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 1, 2) : randInt(rand, 3, MAX_N);
    const count = randInt(rand, 1, MAX_OPS);
    const left = new Set<number>();
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      const x = randInt(rand, 1, n);
      if (rand() < 0.55 && !left.has(x)) {
        left.add(x);
        lines.push(`leave ${S(x)}`);
      } else {
        lines.push(`find ${S(randInt(rand, 1, n))}`);
      }
    }
    return { n: S(n), ops: lines.join('\n') };
  },
});
