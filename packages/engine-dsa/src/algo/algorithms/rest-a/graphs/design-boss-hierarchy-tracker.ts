import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

type Op = ['join', number, number] | ['depth', number];

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const TITLE = 'Design Boss Hierarchy Tracker';
const MAX_N = 7;
const MAX_OPS = 9;

const header = solveNote(
  'plays the part of the Bosses class: it replays every join and depth in order and returns what each depth reports',
  'n, the number of employees, and ops, the list of operations',
  'solve stands in for the judge: it builds the state once and makes one method call per operation.',
  'Union-find questions that need each element\'s distance to its set representative.',
);

function parseOps(raw: string | undefined, n: number): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, separated by ; or new lines, such as "join 1 2" or "depth 1".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const boss: number[] = new Array<number>(n + 1).fill(0);
  const out: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const nums = p.slice(1);
    if (!nums.every((x) => /^\d+$/.test(x))) return err('ops', `${at}: the numbers must be whole numbers.`);
    const v = nums.map(Number);
    const ok = (x: number | undefined): boolean => x !== undefined && x >= 1 && x <= n;
    if (p[0] === 'join' && v.length === 2) {
      const a = v[0] ?? 0;
      const b = v[1] ?? 0;
      if (!ok(a) || !ok(b)) return err('ops', `${at}: employees must be from 1 to ${S(n)}.`);
      if (a === b) return err('ops', `${at}: a and b must be different employees.`);
      if (boss[a] !== 0 || boss[b] !== 0) return err('ops', `${at}: both a and b must be top bosses (nobody above them) at this moment.`);
      boss[a] = b;
      out.push(['join', a, b]);
    } else if (p[0] === 'depth' && v.length === 1) {
      if (!ok(v[0])) return err('ops', `${at}: the employee must be from 1 to ${S(n)}.`);
      out.push(['depth', v[0] ?? 1]);
    } else {
      return err('ops', `${at}: write "join a b" (a starts reporting to b) or "depth c".`);
    }
  }
  return { ok: true, input: out };
}

function picture(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.n;
  const parent: number[] = Array.isArray(v['boss'])
    ? (v['boss'] as number[]).map((b, k): number => (b === 0 ? k : b))
    : Array.isArray(v['parent'])
      ? (v['parent'] as number[]).slice()
      : Array.from({ length: n + 1 }, (_, k): number => k);
  const w: number[] = Array.isArray(v['dist']) ? (v['dist'] as number[]).slice() : parent.map((p, k): number => (p === k ? 0 : 1));
  const depthOf = (x: number): number => {
    let y = x;
    let d = 0;
    for (let g = 0; g <= parent.length && parent[y] !== y; g++) {
      d += w[y] ?? 0;
      y = parent[y] ?? y;
    }
    return d;
  };
  const root = (x: number): number => {
    let y = x;
    for (let g = 0; g <= parent.length && parent[y] !== y; g++) y = parent[y] ?? y;
    return y;
  };
  const size = parent.map((_, k): number => (k > 0 && root(k) === k ? parent.filter((__, z) => z > 0 && root(z) === k).length : 0));
  const op = Array.isArray(v['op']) ? (v['op'] as unknown[]) : [];
  const a = typeof op[1] === 'number' ? op[1] : null;
  const b = op[0] === 'join' && typeof op[2] === 'number' ? op[2] : null;
  const got = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
  return {
    kind: 'dsu',
    parent,
    size,
    highlight: [a, b].filter((x): x is number => x !== null),
    edge: a !== null && b !== null ? [a, b] : null,
    components: parent.filter((p, k) => k > 0 && p === k).length,
    answers: [`depths: ${Array.from({ length: n }, (_, k) => `${S(k + 1)}→${S(depthOf(k + 1))}`).join(', ')}`, `depth results so far: [${got.join(', ')}]`, 'node 0 is unused (employees are 1 to n)'],
  };
}

export const designBossHierarchyTracker = problem<In, number[]>({
  id: 'design-boss-hierarchy-tracker',
  title: TITLE,
  source: restCredit(1277, TITLE, [page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/design-boss-hierarchy-tracker')]),
  family: 'dsu',
  catalogueIds: ['t1277'],
  fields: [
    { name: 'n', label: 'Employees n', hint: `A whole number from 1 to ${S(MAX_N)}. Employees are numbered 1 to n.` },
    { name: 'ops', label: 'Operations', hint: `1 to ${S(MAX_OPS)} operations separated by ;: "join a b" (top boss a starts reporting to top boss b) or "depth c".` },
  ],
  limits: `1–${S(MAX_N)} employees, 1–${S(MAX_OPS)} operations. (The original allows 300,000 employees and 300,000 operations.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const ops = parseOps(raw['ops'], n.input);
    if (!ops.ok) return ops;
    return { ok: true, input: { n: n.input, ops: ops.input } };
  },
  oracle({ n, ops }) {
    const depth: number[] = new Array<number>(n + 1).fill(0);
    const members = new Map<number, number[]>();
    for (let p = 1; p <= n; p++) members.set(p, [p]);
    const res: number[] = [];
    for (const op of ops) {
      if (op[0] === 'join') {
        const [, a, b] = op;
        const moved = members.get(a) ?? [];
        const shift = (depth[b] ?? 0) + 1;
        for (const m of moved) depth[m] = (depth[m] ?? 0) + shift;
        members.set(b, [...(members.get(b) ?? []), ...moved]);
        members.delete(a);
      } else {
        res.push(depth[op[1]] ?? 0);
      }
    }
    return res;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Store each boss and climb',
    idea: 'Remember every employee\'s direct boss (0 for a top boss). A join sets one link; a depth query climbs from the employee to the top, counting the steps. Joins are O(1), but a long chain makes each query O(n).',
    watch: ['boss', 'out', 'op', 'c', 'steps'],
    listing: `function solve({ n, ops }) {
  const boss = new Array(n + 1).fill(0);
  const out = [];
  for (const op of ops) {
    if (op[0] === 'join') {
      boss[op[1]] = op[2];
    } else {
      let c = op[1];
      let steps = 0;
      while (boss[c] !== 0) {
        c = boss[c];
        steps++;
      }
      out.push(steps);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Marks everybody as a top boss.', 'At the start nobody reports to anyone; 0 means "no boss".', 'An array of n + 1 zeros; employees use their own numbers as indices.', 'Using the employee\'s own number for "no boss" also works, as union-find does.', 'A parent array for a forest.'),
      N(3, 'Starts the list of depth results.', 'Each depth query adds one number in order.', 'An empty array filled by push.', 'Nothing smarter is needed for the output.', 'Collecting answers of read operations.'),
      N(4, 'Takes the operations one by one.', 'Each depth must see exactly the joins before it.', 'for...of over ops.', 'Reordering operations would change the answers.', 'Replaying a design-question script.'),
      N(5, 'Checks whether this operation is a join.', 'join links one top boss under another.', "op[0] is the operation's name.", 'Checking the length of op would also tell the two cases apart.', 'Dispatching on an operation name.'),
      N(6, 'Makes b the direct boss of a.', 'a was a top boss, so it has no boss to replace.', 'boss[op[1]] = op[2], that is boss[a] = b.', 'Nothing else changes: everyone under a is now one level deeper automatically.', 'Linking a root under another root.'),
      N(8, 'Starts the climb at employee c.', 'Depth counts the bosses above c.', 'c is a copy that will move upward.', 'Recursion could climb too, with the same cost.', 'Starting a walk to the root.'),
      N(9, 'Starts the step count at zero.', 'A top boss has nobody above them.', 'steps grows by one per level climbed.', 'Storing depths eagerly would make joins expensive instead.', 'Counting edges on a path.'),
      N(10, 'Keeps climbing while c has a boss.', 'The climb ends at the top boss.', 'boss[c] is 0 only for a top boss.', 'A for loop with a counter is the same.', 'Walking up a parent-pointer tree.'),
      N(11, 'Moves up to c\'s boss.', 'One more superior lies between the employee and the top.', 'c = boss[c], changing only the local copy.', 'Nothing simpler climbs a tree.', 'Climbing one level.'),
      N(12, 'Counts that level.', 'Each move up passes one superior.', 'steps grows by one.', 'Counting after the loop is impossible without a list.', 'Counting edges on a path.'),
      N(14, 'Records the depth for this query.', 'The climb reached the top boss.', 'steps is pushed to out.', 'Caching it would go stale after the next join above.', 'Answering a depth query.'),
      N(17, 'Returns the results of every depth query, in order.', 'All operations have been replayed.', 'out holds one number per depth.', 'Returning the boss array answers a different question.', 'The end of a design-question replay.'),
    ],
    complexity: { time: 'O(q · n)', space: 'O(n)', reason: 'A join is one assignment, but a depth query may climb a chain of up to n bosses; the boss array has n + 1 slots.' },
  },
  optimal: {
    name: 'Union-find with distances and path compression',
    idea: 'Keep a parent link and dist[x], the number of levels from x up to its parent link. A join hangs root a under root b with distance 1. A depth query finds the top while folding the distances, and points every visited employee straight at the top with its full depth, so later queries are almost free.',
    watch: ['parent', 'dist', 'out', 'op', 'x', 'top'],
    listing: `function solve({ n, ops }) {
  const parent = Array.from({ length: n + 1 }, (_, p) => p);
  const dist = new Array(n + 1).fill(0);
  const out = [];
  function find(x) {
    if (parent[x] === x) {
      return x;
    }
    const top = find(parent[x]);
    dist[x] += dist[parent[x]];
    parent[x] = top;
    return top;
  }
  for (const op of ops) {
    if (op[0] === 'join') {
      parent[op[1]] = op[2];
      dist[op[1]] = 1;
    } else {
      find(op[1]);
      out.push(dist[op[1]]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Makes every employee their own root.', 'Everyone starts as a top boss.', 'parent[p] = p marks a root; slot 0 is unused.', 'Using 0 for "no boss" works too, but self-links are the union-find habit.', 'Initialising a union-find forest.'),
      N(3, 'Sets every distance to 0.', 'A root is 0 levels from itself, and nobody has a boss yet.', 'dist[x] will be the levels from x to parent[x].', 'Storing absolute depths would need updating whole subtrees on a join.', 'Weighted union-find: an edge weight per node.'),
      N(4, 'Starts the list of depth results.', 'Each depth query adds one number in order.', 'An empty array filled by push.', 'Nothing smarter is needed for the output.', 'Collecting answers of read operations.'),
      N(5, 'Defines find(x), which returns x\'s top boss and fixes x\'s distance to it.', 'After it runs, parent[x] is the top and dist[x] is x\'s depth.', 'Recursion climbs first, then each frame updates on the way back.', 'An iterative two-pass version avoids deep recursion in other languages.', 'Find with path compression in a weighted union-find.'),
      N(6, 'Checks whether x is a top boss.', 'The climb stops at a root.', 'Only a root is its own parent.', 'Checking dist[x] === 0 would fail for nothing here, but parent is the clear test.', 'Base case of a recursive find.'),
      N(7, 'Returns x itself as the top.', 'A root is its own representative and has depth 0.', 'return x leaves dist untouched.', 'Nothing needs changing at a root.', 'Base case of a recursive find.'),
      N(9, 'Finds the top boss of x\'s parent first.', 'That call also leaves dist[parent] equal to the parent\'s full depth.', 'Recursion on parent[x]; parent[x] is still the old link here.', 'Compressing before the recursive call would lose the parent\'s distance.', 'Recursing up before fixing the current node.'),
      N(10, 'Adds the parent\'s depth to x\'s distance.', 'x sits dist[x] below its parent, which sits dist[parent] below the top.', 'dist[x] += dist[parent[x]], reading the old parent link.', 'Doing this after relinking would add the top\'s 0 instead.', 'Folding edge weights along a path.'),
      N(11, 'Points x straight at the top boss.', 'Next time, x reaches the top in one step.', 'parent[x] = top, the value from the recursive call.', 'Skipping this keeps answers right but makes long chains slow again.', 'Path compression.'),
      N(12, 'Returns the top boss.', 'The caller below needs it to relink itself.', 'top passes down through every frame.', 'Returning the depth instead would need another way to relink.', 'Returning the representative from find.'),
      N(14, 'Takes the operations one by one.', 'Each depth must see exactly the joins before it.', 'for...of over ops.', 'Reordering operations would change the answers.', 'Replaying a design-question script.'),
      N(15, 'Checks whether this operation is a join.', 'join links one top boss under another.', "op[0] is the operation's name.", 'Checking the length of op would also tell the two cases apart.', 'Dispatching on an operation name.'),
      N(16, 'Hangs top boss a directly under top boss b.', 'Both are roots, as the rules promise, so no find is needed.', 'parent[a] = b with a = op[1], b = op[2].', 'Union by size cannot be used: the rules fix who reports to whom.', 'Linking a root under another root.'),
      N(17, 'Puts a one level below b.', 'Everyone under a gets one more level through a\'s link, without being touched.', 'dist[op[1]] = 1, one edge of length one.', 'Adding 1 to every member of a\'s tree is the slow eager way.', 'Lazy depth update through one edge weight.'),
      N(19, 'Runs find on c to fold its distances to the top.', 'Afterwards dist[c] is exactly c\'s depth.', 'The return value is not needed here, only the side effects.', 'Summing distances without compressing also works but repeats work.', 'Querying a weighted union-find.'),
      N(20, 'Records c\'s depth.', 'find left dist[c] equal to the number of superiors above c.', 'dist[op[1]] is pushed to out.', 'For a top boss this is 0, as required.', 'Answering a depth query.'),
      N(23, 'Returns the results of every depth query, in order.', 'All operations have been replayed.', 'out holds one number per depth.', 'Returning the arrays would expose internals.', 'The end of a design-question replay.'),
    ],
    complexity: { time: 'O(q log n)', space: 'O(n)', reason: 'Path compression alone gives amortised O(log n) per find (union by size is not allowed, since the rules fix the direction); joins are O(1); two arrays of n + 1 slots.' },
  },
  teaching: {
    statement: 'A company has n employees, each starting as their own top boss with nobody above them. Two operations come in order: join(a, b), where a and b are both top bosses at that moment and a starts reporting to b; and depth(c), which asks how many superiors stand between employee c and the very top of c\'s chain (0 if c is a top boss). Return the answers of the depth calls.',
    inputFormat: 'n: the number of employees (numbered 1 to n). ops: a list of operations, each "join a b" or "depth c". Every join links two current top bosses.',
    outputFormat: 'A list with the number returned by each depth, in order.',
    intuition: 'A join moves a whole subtree one level under b, and touching every member would be slow. Instead store on a the single fact "1 level below b"; everyone under a already measures distances to a, so their depth grows automatically. A query adds up those edge lengths to the top, and path compression stores the sums so the next query is fast.',
    bruteForce: 'Store each employee\'s direct boss and climb on every depth query: O(1) per join, O(chain length), up to O(n), per query.',
    optimal: 'Weighted union-find: dist[x] is the distance to parent[x]. join sets parent[a] = b and dist[a] = 1. depth(c) runs find with path compression, adding the parent\'s distance to each node on the way back, then reads dist[c]. Amortised O(log n) per query.',
    edgeCases: ['depth of a top boss is 0.', 'n = 1: there can be no join, only depth 1 = 0.', 'A single long chain 1 → 2 → … → n makes the brute force climb n steps on every query.', 'Joins attach whole trees: everyone under a becomes one level deeper at once.'],
    mistakes: ['Relinking x to the top before adding the parent\'s distance, which adds 0.', 'Using union by size or rank, which would swap who reports to whom and break the depths.', 'Adding 1 for every node on the path after compression, instead of the stored distances.'],
    hints: ['When a joins under b, whose depth changes, and by how much?', 'Can one number on a stand for "everyone under me is one level deeper"?', 'How can a query leave behind a shortcut for the next one?'],
    interview: 'Present it as weighted union-find: an edge weight per node, summed on find. Explain the order inside find (recurse, add the parent\'s weight, then relink) and why union by size is not allowed here. Mention recursion depth for 300,000 nodes and offer an iterative find.',
  },
  examples: [
    { name: 'Two teams merge', raw: { n: '5', ops: 'join 1 2; join 3 4; depth 1; join 2 4; depth 1; depth 3; depth 4' }, why: 'Employee 1 is first one level down, then two after 2 joins under 4; 3 stays one level down and 4 is a top boss: [1, 2, 1, 0].' },
    { name: 'One employee', raw: { n: '1', ops: 'depth 1' }, why: 'The smallest case: the only employee is a top boss: [0].' },
    { name: 'Long chain, then reuse', raw: { n: '5', ops: 'join 1 2; join 2 3; join 3 4; join 4 5; depth 1; depth 1; depth 2' }, why: 'The first query climbs the whole chain and compresses it; the next ones read the stored depths: [4, 4, 3].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const k = randInt(rand, 1, MAX_OPS);
    const boss: number[] = new Array<number>(n + 1).fill(0);
    const ops: string[] = [];
    for (let i = 0; i < k; i++) {
      const roots: number[] = [];
      for (let p = 1; p <= n; p++) if (boss[p] === 0) roots.push(p);
      if (roots.length >= 2 && rand() < 0.55) {
        const ai = randInt(rand, 0, roots.length - 1);
        let bi = randInt(rand, 0, roots.length - 2);
        if (bi >= ai) bi++;
        const a = roots[ai] ?? 1;
        const b = roots[bi] ?? 2;
        boss[a] = b;
        ops.push(`join ${S(a)} ${S(b)}`);
      } else {
        ops.push(`depth ${S(randInt(rand, 1, n))}`);
      }
    }
    return { n: S(n), ops: ops.join('; ') };
  },
});
