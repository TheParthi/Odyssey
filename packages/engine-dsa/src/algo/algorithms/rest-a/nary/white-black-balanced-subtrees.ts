import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number[];
  readonly s: string;
}

const header = solveNote(
  'returns how many vertices have a subtree with as many white vertices as black ones',
  'a (a[i] is the parent of vertex i + 2) and s (s[i] is the colour of vertex i + 1)',
  'A plain function over two arrays; the tree is never built as objects.',
  'Subtree aggregates on a rooted tree: sizes, sums, balances, counted for every vertex.',
);

const MAX_N = 10;

export const whiteBlackBalancedSubtrees = problem<In, number>({
  id: 'white-black-balanced-subtrees',
  title: 'White-Black Balanced Subtrees',
  source: restCredit(1272, 'White-Black Balanced Subtrees', [
    tufPage('white-black-balanced-subtrees', 'White-Black Balanced Subtrees'),
    page('Codeforces 1676G "White-Black Balanced Subtrees" (similar problem)', 'https://codeforces.com/problemset/problem/1676/G', 'related'),
  ]),
  family: 'tree',
  catalogueIds: ['t1272'],
  fields: [
    { name: 'a', label: 'Parents a', hint: `Parents of vertices 2, 3, …, n in order, separated by commas. Each parent has a smaller number than its child. Leave empty when n = 1.` },
    { name: 's', label: 'Colours s', hint: `One letter per vertex 1 to n: W for white, B for black. 1 to ${S(MAX_N)} letters.` },
  ],
  limits: `1–${S(MAX_N)} vertices; vertex 1 is the root and every parent has a smaller number than its child. (The original allows 2 · 10⁵ vertices; ten keep every subtree visible.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim().toUpperCase();
    if (s === '') return err('s', 'Enter the colours, one letter W or B per vertex.');
    if (!/^[WB]+$/.test(s)) return err('s', 'Use only the letters W and B.');
    if (s.length > MAX_N) return err('s', `${S(s.length)} vertices is over the limit of ${S(MAX_N)}.`);
    const a = intList(raw['a'], 'a', { min: 0, max: MAX_N - 1, lo: 1, hi: MAX_N - 1 });
    if (!a.ok) return a;
    if (a.input.length !== s.length - 1) return err('a', `With ${S(s.length)} vertices there must be ${S(s.length - 1)} parents (one for each vertex 2 to n), not ${S(a.input.length)}.`);
    for (let i = 0; i < a.input.length; i++) {
      const p = a.input[i] ?? 0;
      if (p > i + 1) return err('a', `Vertex ${S(i + 2)} has parent ${S(p)}; a parent must have a smaller number than its child.`);
    }
    return { ok: true, input: { a: a.input, s } };
  },
  oracle({ a, s }) {
    const n = s.length;
    const kids: number[][] = Array.from({ length: n + 1 }, (): number[] => []);
    a.forEach((p, i) => kids[p]?.push(i + 2));
    let good = 0;
    const visit = (v: number): [number, number] => {
      let white = s[v - 1] === 'W' ? 1 : 0;
      let black = 1 - white;
      for (const c of kids[v] ?? []) {
        const [w, b] = visit(c);
        white += w;
        black += b;
      }
      if (white === black) good++;
      return [white, black];
    };
    visit(1);
    return good;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.s.length;
    const marks: Record<string, number> = {};
    for (const key of ['v', 'u', 'x']) {
      const x = v[key];
      if (typeof x === 'number' && x >= 1 && x <= n) marks[key] = x - 1;
    }
    if (Array.isArray(v['balance'])) {
      const bal = (v['balance'] as unknown[]).slice(1, n + 1).map((x): number => (typeof x === 'number' ? x : 0));
      if (typeof marks['v'] === 'number' && marks['v'] > 0) marks['parent'] = (input.a[marks['v'] - 1] ?? 1) - 1;
      return arrayViz(bal, { marks, highlight: Object.values(marks) });
    }
    const colour: number[] = input.s.split('').map((c): number => (c === 'W' ? 1 : -1));
    return arrayViz(colour, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'For each vertex, test every vertex below it',
    idea: 'For a vertex v, walk every later vertex u up its parent chain until the chain reaches v or a smaller number. If it lands on v, u lies in v\'s subtree, so add +1 for white or -1 for black. A balance of 0 means equal colours. This repeats the climbing for every pair, up to O(n²) pairs times the tree height.',
    watch: ['n', 'v', 'u', 'x', 'balance', 'count'],
    listing: `function solve({ a, s }) {
  const n = s.length;
  let count = 0;
  for (let v = 1; v <= n; v++) {
    let balance = 0;
    for (let u = v; u <= n; u++) {
      let x = u;
      while (x > v) {
        x = a[x - 2];
      }
      if (x === v) {
        balance += s[u - 1] === 'W' ? 1 : -1;
      }
    }
    if (balance === 0) {
      count += 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices from the colour string.', 'Every vertex has exactly one colour letter.', 'n is the length of s; vertices are numbered 1 to n.', 'Passing n separately, as the original does, carries the same number.', 'Deriving a size from the data.'),
      N(3, 'Starts the count of balanced subtrees at zero.', 'No vertex has been checked yet.', 'It grows by one for every balanced vertex found.', 'Collecting the balanced vertices in a list would also allow printing them.', 'Counting vertices that pass a test.'),
      N(4, 'Picks the vertex v whose subtree is examined.', 'Every vertex roots one subtree, and all n must be checked.', 'v runs from 1 to n.', 'Checking only leaves or only the root would miss most subtrees.', 'Looping over every candidate.'),
      N(5, 'Starts v\'s balance at zero: white minus black so far.', 'One signed number tells whether the two colours are equal.', '+1 per white vertex and -1 per black vertex found in the subtree.', 'Two separate counters for white and black work just as well.', 'Comparing two counts through their difference.'),
      N(6, 'Picks a vertex u that might lie below v.', 'Parents have smaller numbers, so every vertex in v\'s subtree has number v or more.', 'u starts at v itself, which belongs to its own subtree.', 'Starting u at 1 would only add vertices that can never be below v.', 'Narrowing a search with an ordering fact.'),
      N(7, 'Starts climbing from u.', 'x will walk up the parent chain from u.', 'A copy keeps u intact for reading its colour later.', 'Climbing with u itself would lose which vertex is being tested.', 'Walking up a parent array.'),
      N(8, 'Keeps climbing while x is still numbered above v.', 'Numbers fall on the way up, so once x is at most v the chain has either hit v or passed it.', 'x > v compares numbers, not depths.', 'Climbing to the root every time would also work but takes longer.', 'Ancestor test with a parent array.'),
      N(9, 'Moves x to its parent.', 'The parent is one step closer to the root.', 'a[x - 2] holds the parent of vertex x, because a starts at vertex 2.', 'An array of parents indexed by vertex directly would avoid the - 2.', 'Following parent links.'),
      N(11, 'Checks whether the climb from u landed exactly on v.', 'Then v is an ancestor of u (or u itself), so u is in v\'s subtree.', 'x === v after the loop.', 'Precomputing entry and exit times would answer this in O(1).', 'Ancestor test with a parent array.'),
      N(12, 'Adds u\'s colour to v\'s balance.', 'Every vertex of the subtree must be counted once.', '+1 when s[u - 1] is W, -1 when it is B; vertex u\'s colour sits at index u - 1.', 'Using 1 and 0 would need a second counter to compare.', 'Accumulating a signed count.'),
      N(15, 'Checks whether v\'s subtree has as many white as black vertices.', 'That is the definition of a balanced subtree.', 'balance === 0 means the +1s and -1s cancel.', 'Comparing two counters is the same test.', 'Testing a finished aggregate.'),
      N(16, 'Counts v as a balanced subtree.', 'Its subtree passed the test.', 'count goes up by one.', 'A list of balanced vertices would also allow printing them.', 'Counting matches.'),
      N(19, 'Returns how many subtrees are balanced.', 'Every vertex\'s subtree has been examined.', 'count holds the total.', 'Returning the list of vertices would answer a different question.', 'Finishing an exhaustive count.'),
    ],
    complexity: { time: 'O(n² · h)', space: 'O(1)', reason: 'For each of the n vertices, up to n later vertices climb up to h steps (the tree height), which is O(n³) on a path; only a few counters are kept.' },
  },
  optimal: {
    name: 'Push each balance into its parent, highest number first',
    idea: 'Give every vertex +1 (white) or -1 (black). Because a parent always has a smaller number than its child, visiting vertices from n down to 1 finishes every child before its parent. When v is reached its balance already includes its whole subtree: count it if it is 0, then add it to the parent.',
    watch: ['n', 'v', 'balance', 'count'],
    listing: `function solve({ a, s }) {
  const n = s.length;
  const balance = new Array(n + 1).fill(0);
  for (let v = 1; v <= n; v++) {
    balance[v] = s[v - 1] === 'W' ? 1 : -1;
  }
  let count = 0;
  for (let v = n; v >= 1; v--) {
    if (balance[v] === 0) {
      count += 1;
    }
    if (v > 1) {
      balance[a[v - 2]] += balance[v];
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Reads the number of vertices from the colour string.', 'Every vertex has exactly one colour letter.', 'n is the length of s; vertices are numbered 1 to n.', 'Passing n separately, as the original does, carries the same number.', 'Deriving a size from the data.'),
      N(3, 'Makes one balance slot per vertex, white minus black.', 'Each slot will end up holding its whole subtree\'s balance.', 'Index 0 is unused, so vertex v sits at index v.', 'Two arrays for white and black counts would work too.', 'Per-vertex aggregates on a tree.'),
      N(4, 'Visits every vertex once to record its own colour.', 'Each subtree starts with the vertex itself.', 'v runs from 1 to n.', 'Doing this inside the main loop would need care with the order.', 'Initialising a tree DP.'),
      N(5, 'Sets the vertex\'s balance to +1 for white or -1 for black.', 'The signed value makes "equal colours" become "sum is 0".', 's[v - 1] is vertex v\'s colour.', 'Counting white and black separately would need two arrays.', 'Encoding two counts as a difference.'),
      N(7, 'Starts the count of balanced subtrees at zero.', 'No subtree has been completed yet.', 'It grows as each finished subtree is tested.', 'Counting zeros in balance after the loop is equivalent.', 'Counting during a pass.'),
      N(8, 'Visits vertices from the highest number down to the root.', 'Children have larger numbers than their parents, so every child is finished first.', 'v runs from n down to 1.', 'A depth-first search over child lists gives the same order guarantee without needing numbered parents.', 'Bottom-up processing of a tree given by parent links.'),
      N(9, 'Checks whether v\'s finished subtree is balanced.', 'All of v\'s children have already added their balances to v.', 'balance[v] === 0 means equal white and black.', 'Testing before the children are done would be wrong; the order makes it safe.', 'Testing an aggregate once it is complete.'),
      N(10, 'Counts v as a balanced subtree.', 'Its subtree passed the test.', 'count goes up by one.', 'Storing v in a list would also allow printing which vertices pass.', 'Counting matches.'),
      N(12, 'Checks that v is not the root.', 'The root has no parent to pass its balance to.', 'Vertex 1 is the root; every other vertex has a parent in a.', 'Using a sentinel parent 0 would avoid the test.', 'Guarding the root in a parent walk.'),
      N(13, 'Adds v\'s whole-subtree balance to its parent.', 'The parent\'s subtree contains v\'s subtree.', 'a[v - 2] is v\'s parent, because a starts at vertex 2.', 'Recursing from the parent over its children computes the same sum.', 'Accumulating child results into a parent.'),
      N(16, 'Returns how many subtrees are balanced.', 'Every vertex was tested once, after its subtree was complete.', 'count holds the total.', 'For 2 · 10^5 vertices this one pass is fast; recursion could overflow the stack.', 'Finishing a tree DP.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the n vertices, each doing constant work; one balance slot per vertex.' },
  },
  teaching: {
    statement: 'A rooted tree has n vertices numbered 1 to n, with vertex 1 as the root. For every other vertex you are told its parent, which always has a smaller number. Each vertex is white (W) or black (B). The subtree of a vertex is that vertex plus everything below it. Count the vertices whose subtree contains as many white vertices as black ones.',
    inputFormat: 'a: n - 1 numbers, the parents of vertices 2, 3, …, n in that order. s: n letters W or B, the colour of vertex 1, 2, …, n.',
    outputFormat: 'One whole number: how many subtrees are balanced.',
    intuition: 'Write +1 for white and -1 for black. A subtree is balanced when its sum is 0. The sum of a subtree is the vertex\'s own value plus the sums of its children\'s subtrees, so each vertex can hand its finished sum to its parent. Since parents have smaller numbers, going from n down to 1 finishes children first.',
    bruteForce: 'For each vertex, test every other vertex by climbing its parent chain to see whether it lies below: O(n²·h) time.',
    optimal: 'One pass from n down to 2 adding each balance into the parent, testing each balance for 0 once it is complete: O(n) time.',
    edgeCases: [
      'n = 1: the single vertex is one colour, so its subtree is never balanced and the answer is 0.',
      'A leaf is never balanced, since its subtree has one vertex.',
      'A subtree with an odd number of vertices can never be balanced.',
      'With 2 · 10^5 vertices a recursive DFS can overflow the stack; the reverse-order pass needs no recursion.',
    ],
    mistakes: [
      'Reading a[i] as the parent of vertex i + 1 instead of vertex i + 2.',
      'Testing a vertex before all its children have added their balances.',
      'Counting only the root\'s subtree instead of every vertex\'s.',
    ],
    hints: [
      'How can "as many white as black" be turned into a single number that should be 0?',
      'How does a vertex\'s subtree sum relate to its children\'s subtree sums?',
      'Parents always have smaller numbers. In what order can you visit vertices so children come first?',
    ],
    interview: 'Turn colours into +1/-1, explain the subtree-sum recurrence, and point out the parent < child guarantee that allows a simple reverse loop instead of recursion. O(n) time, O(n) memory; mention the stack-depth risk of a recursive DFS on a long chain.',
  },
  examples: [
    { name: 'Mixed tree', raw: { a: '1, 1, 2, 2, 3', s: 'WBWBWB' }, why: 'Vertex 3 (white) with its black child 6 is balanced, and so is the root with 3 of each; vertex 2\'s three vertices cannot be: answer 2.' },
    { name: 'Odd-sized subtrees only', raw: { a: '1, 1, 2, 2, 3, 3', s: 'WBWBWWB' }, why: 'Every subtree here has 1, 3 or 7 vertices, an odd number, so none can be balanced: answer 0.' },
    { name: 'Chain', raw: { a: '1, 2, 3', s: 'WBWB' }, why: 'On a path 1 - 2 - 3 - 4, the subtrees of 1 and 3 have two of each or one of each: answer 2.' },
    { name: 'One vertex', raw: { a: '', s: 'B' }, why: 'The smallest input: a single vertex cannot be balanced, answer 0.' },
    { name: 'Star with a balanced root', raw: { a: '1, 1, 1', s: 'BWWB' }, why: 'Leaves are never balanced; the root has 2 white and 2 black: answer 1.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 1 : randInt(rand, 1, MAX_N);
    const parents: number[] = Array.from({ length: n - 1 }, (_, i): number => (rand() < 0.5 ? i + 1 : randInt(rand, 1, i + 1)));
    const s = Array.from({ length: n }, (): string => (rand() < 0.5 ? 'W' : 'B')).join('');
    return { a: parents.join(', '), s };
  },
});
