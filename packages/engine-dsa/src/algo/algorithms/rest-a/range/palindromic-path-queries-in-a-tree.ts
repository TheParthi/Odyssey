import type { Parsed, Viz } from '../../../types.js';
import { edgeList } from '../../../inputs.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface Edge {
  readonly u: number;
  readonly v: number;
}

interface Query {
  readonly kind: 'update' | 'query';
  readonly u: number;
  /** The other end for a query; -1 for an update. */
  readonly v: number;
  /** The new letter for an update; '' for a query. */
  readonly c: string;
}

interface In {
  readonly n: number;
  readonly edges: Edge[];
  readonly s: string;
  readonly queries: Query[];
}

const header = solveNote(
  'answers each "query u v" with whether the letters on the path from u to v can be shuffled into a palindrome, applying each "update u c" on the way',
  'n (vertices 0 to n - 1), edges (each {u, v}), s (the letter on each vertex) and queries (each {kind, u, v, c})',
  'A plain function with small helpers keeps every step visible; nothing needs a class.',
  'Path questions on a tree whose node values change between questions.',
);

function parseQueries(raw: string | undefined, n: number): Parsed<Query[]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('queries', 'Enter at least one line: "query u v" or "update u c".');
  if (lines.length > 6) return err('queries', `${S(lines.length)} lines is over the limit of 6.`);
  const out: Query[] = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/\s+/);
    const at = `Line ${S(i + 1)} ("${line}")`;
    if (parts.length !== 3) return err('queries', `${at} should have three parts: "query u v" or "update u c".`);
    const [kind = '', a = '', b = ''] = parts;
    if (!/^\d+$/.test(a) || Number(a) >= n) return err('queries', `${at}: the vertex must be a whole number from 0 to ${S(n - 1)}.`);
    if (kind === 'update') {
      if (!/^[a-z]$/.test(b)) return err('queries', `${at}: the new letter must be one lowercase letter a–z.`);
      out.push({ kind: 'update', u: Number(a), v: -1, c: b });
    } else if (kind === 'query') {
      if (!/^\d+$/.test(b) || Number(b) >= n) return err('queries', `${at}: the second vertex must be a whole number from 0 to ${S(n - 1)}.`);
      out.push({ kind: 'query', u: Number(a), v: Number(b), c: '' });
    } else {
      return err('queries', `${at} must start with "query" or "update".`);
    }
  }
  return { ok: true, input: out };
}

function treeViz(n: number, edges: ReadonlyArray<Edge>, letters: ReadonlyArray<string>, current: number | null, marked: ReadonlyArray<number>, depth: ReadonlyArray<number> | null): Viz {
  return {
    kind: 'graph',
    n,
    edges: edges.map((e) => ({ u: e.u, v: e.v, w: 1 })),
    directed: false,
    current,
    settled: [...marked],
    frontier: letters.map((ch, i) => `${S(i)}:${ch}`),
    frontierLabel: 'the letter on each vertex',
    dist: Array.from({ length: n }, (_, i) => (depth === null ? null : (depth[i] ?? null))),
    edge: null,
    treeEdges: [],
  };
}

export const palindromicPathQueriesInATree = problem<In, boolean[]>({
  id: 'palindromic-path-queries-in-a-tree',
  title: 'Palindromic Path Queries in a Tree',
  source: restCredit(1349, 'Palindromic Path Queries in a Tree', [tufPage('palindromic-path-queries-in-a-tree', 'Palindromic Path Queries in a Tree')]),
  family: 'range-tree',
  catalogueIds: ['t1349'],
  fields: [
    { name: 'n', label: 'Vertices n', hint: 'A whole number from 1 to 8. Vertices are 0 to n - 1.' },
    { name: 'edges', label: 'Edges', hint: 'Exactly n - 1 lines "u v" that join all vertices into one tree (leave empty when n = 1).' },
    { name: 's', label: 'Letters s', hint: 'n lowercase letters: s[i] is the letter on vertex i.' },
    { name: 'queries', label: 'Operations', hint: '1 to 6 lines, each "query u v" or "update u c" (c a lowercase letter).' },
  ],
  limits: 'n from 1 to 8; the edges form one tree; s has n lowercase letters; 1–6 operations. (The original allows 5·10^4 vertices and 5·10^4 operations; a small tree keeps every jump and every Fenwick step visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 8);
    if (!n.ok) return n;
    const e = edgeList(raw['edges'], 'edges', n.input, { weighted: false, maxEdges: n.input - 1, maxW: 1 });
    if (!e.ok) return e;
    if (e.input.length !== n.input - 1) return err('edges', `A tree on ${S(n.input)} vertices has exactly ${S(n.input - 1)} edges; ${S(e.input.length)} were given.`);
    const root = Array.from({ length: n.input }, (_, i): number => i);
    const find = (x: number): number => {
      let y = x;
      while (root[y] !== y) y = root[y] ?? y;
      return y;
    };
    for (const { u, v } of e.input) {
      const a = find(u);
      const b = find(v);
      if (a === b) return err('edges', `The edge ${S(u)} ${S(v)} closes a cycle; the edges must form a tree.`);
      root[a] = b;
    }
    const s = lower(raw['s'], 's', 8);
    if (!s.ok) return s;
    if (s.input.length !== n.input) return err('s', `s must have exactly n = ${S(n.input)} letters; it has ${S(s.input.length)}.`);
    const q = parseQueries(raw['queries'], n.input);
    if (!q.ok) return q;
    return { ok: true, input: { n: n.input, edges: e.input.map(({ u, v }) => ({ u, v })), s: s.input, queries: q.input } };
  },
  oracle({ n, edges, s, queries }) {
    const adj: number[][] = Array.from({ length: n }, (): number[] => []);
    for (const { u, v } of edges) {
      adj[u]?.push(v);
      adj[v]?.push(u);
    }
    const letters = [...s];
    const route = (from: number, to: number, prev: number): number[] | null => {
      if (from === to) return [from];
      for (const w of adj[from] ?? []) {
        if (w === prev) continue;
        const rest = route(w, to, from);
        if (rest !== null) return [from, ...rest];
      }
      return null;
    };
    const out: boolean[] = [];
    for (const q of queries) {
      if (q.kind === 'update') {
        letters[q.u] = q.c;
        continue;
      }
      const counts = new Array<number>(26).fill(0);
      for (const x of route(q.u, q.v, -1) ?? []) {
        const k = (letters[x] ?? 'a').charCodeAt(0) - 97;
        counts[k] = (counts[k] ?? 0) + 1;
      }
      out.push(counts.filter((c) => c % 2 === 1).length <= 1);
    }
    return out;
  },
  format: (o) => `[${o.map((b) => (b ? 'true' : 'false')).join(', ')}]`,
  pic(v, input) {
    const letters = Array.isArray(v['letters']) ? (v['letters'] as string[]) : [...input.s];
    const depth = Array.isArray(v['depth']) ? (v['depth'] as number[]) : null;
    const num = (k: string): number | null => (typeof v[k] === 'number' && (v[k] as number) >= 0 && (v[k] as number) < input.n ? (v[k] as number) : null);
    const current = num('x') ?? num('a') ?? num('u');
    const marked = [num('y'), num('b'), num('v'), num('top')].filter((x): x is number => x !== null);
    return treeViz(input.n, input.edges, letters, current, marked, depth);
  },
  brute: {
    name: 'Walk the path for every query',
    idea: 'Root the tree at 0 and record each vertex\'s parent and depth with a breadth-first pass. For a query, climb from the deeper end until both ends meet, collecting letters, then count which letters appear an odd number of times: a palindrome allows at most one. Updates just overwrite a letter. Each query costs up to n steps.',
    watch: ['adj', 'u', 'v', 'parent', 'depth', 'order', 'i', 'next', 'letters', 'answers', 'kind', 'c', 'x', 'y', 'path', 'odd', 'ch'],
    listing: `function solve({ n, edges, s, queries }) {
  const adj = Array.from({ length: n }, () => []);
  for (const { u, v } of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const parent = new Array(n).fill(-1);
  const depth = new Array(n).fill(0);
  const order = [0];
  for (let i = 0; i < order.length; i++) {
    for (const next of adj[order[i]]) {
      if (next === parent[order[i]]) continue;
      parent[next] = order[i];
      depth[next] = depth[order[i]] + 1;
      order.push(next);
    }
  }
  const letters = s.split('');
  const answers = [];
  for (const { kind, u, v, c } of queries) {
    if (kind === 'update') {
      letters[u] = c;
      continue;
    }
    let x = u;
    let y = v;
    const path = [];
    while (x !== y) {
      if (depth[x] >= depth[y]) {
        path.push(letters[x]);
        x = parent[x];
      } else {
        path.push(letters[y]);
        y = parent[y];
      }
    }
    path.push(letters[x]);
    const odd = new Set();
    for (const ch of path) {
      if (odd.has(ch)) {
        odd.delete(ch);
      } else {
        odd.add(ch);
      }
    }
    answers.push(odd.size <= 1);
  }
  return answers;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every vertex.', 'Walking the tree needs each vertex\'s neighbours.', 'Array.from with a function makes n separate empty arrays.', 'fill([]) would share one array between all vertices.', 'Building an adjacency list.'),
      N(3, 'Goes through the edges one by one.', 'Each edge joins two vertices in both directions.', 'Destructuring gives its ends u and v.', 'An index loop over edges is the same.', 'Loading a graph from an edge list.'),
      N(4, 'Records v as a neighbour of u.', 'The tree is undirected, so u can step to v.', 'push appends v to u\'s list.', 'An adjacency matrix wastes space on a tree.', 'Adding one direction of an undirected edge.'),
      N(5, 'Records u as a neighbour of v.', 'The same edge works the other way.', 'push appends u to v\'s list.', 'Skipping this would make the tree one-way.', 'Adding the other direction of an undirected edge.'),
      N(7, 'Creates parent with -1 for every vertex.', 'Climbing from a vertex towards the root needs its parent.', 'The root 0 keeps -1: it has no parent.', 'A map from vertex to parent works too, but an array is simpler.', 'Rooting a tree before answering path questions.'),
      N(8, 'Creates depth with 0 for every vertex.', 'Depths decide which end of a path climbs next.', 'The root has depth 0; others are filled below.', 'Recomputing depths per query would cost O(n) each time.', 'Rooting a tree before answering path questions.'),
      N(9, 'Starts the visiting order with the root 0.', 'A breadth-first pass from the root sets parents and depths.', 'order is used both as the queue and as the record of visits.', 'A recursive depth-first pass gives the same parents.', 'Breadth-first traversal with an array as the queue.'),
      N(10, 'Takes the vertices in the order they were found.', 'Each one must hand its parent and depth to its children.', 'order.length is re-read, so newly found vertices are included.', 'Shifting from the array front would cost O(n) per step.', 'Processing a growing work list.'),
      N(11, 'Looks at each neighbour of the current vertex.', 'Neighbours are its parent and its children.', 'adj[order[i]] lists them.', 'Storing children only would need the parent known first.', 'Expanding a vertex in a tree walk.'),
      N(12, 'Skips the neighbour that is the current vertex\'s parent.', 'Going back up would treat the parent as a child.', 'In a tree the parent is the only already-seen neighbour.', 'A visited array does the same job for general graphs.', 'Avoiding the edge back to the parent.'),
      N(13, 'Sets the current vertex as this child\'s parent.', 'Queries climb from child to parent.', 'parent[next] takes order[i].', 'Recording the edge instead would need a lookup later.', 'Building parent pointers.'),
      N(14, 'Sets the child\'s depth one below its parent.', 'Depth tells how far a vertex is from the root.', 'depth[next] = parent depth + 1.', 'Counting the climb to the root per query is slower.', 'Computing levels in a rooted tree.'),
      N(15, 'Adds the child to the order, to be expanded later.', 'Its own children still need parents and depths.', 'push appends next.', 'Recursing into it is the depth-first version.', 'The enqueue step of breadth-first traversal.'),
      N(18, 'Copies the letters into an array, letters.', 'Updates change single letters, which strings cannot do in place.', 'split(\'\') gives one entry per vertex.', 'Rebuilding the string on every update costs O(n).', 'Making a mutable copy of string data.'),
      N(19, 'Creates answers, one entry per query operation.', 'Updates produce no output; queries each add one boolean.', 'An empty array filled below.', 'Returning a string would not match the output format.', 'Collecting results of a batch of operations.'),
      N(20, 'Takes the operations in order.', 'Later queries must see earlier updates.', 'Destructuring gives kind, the vertices u and v, and the letter c.', 'Processing all updates first would answer queries with the wrong letters.', 'Running an online sequence of operations.'),
      N(21, 'Checks whether this operation is an update.', 'Updates change a letter and answer nothing.', 'Compares kind with the text "update".', 'Two separate loops cannot work: the order of operations matters.', 'Dispatching on an operation type.'),
      N(22, 'Puts the new letter on vertex u.', 'Every later query must use it.', 'letters[u] takes c.', 'Nothing else needs changing in this simple version.', 'A point update of a stored value.'),
      N(23, 'Moves on to the next operation.', 'An update adds nothing to answers.', 'continue skips the query code below.', 'An else around the query code is the same.', 'Skipping the rest of a loop body.'),
      N(25, 'Starts x at the first end of the path.', 'x climbs towards the meeting point.', 'x begins as the vertex u.', 'Climbing u itself would lose the original value.', 'Two-pointer climb towards a common ancestor.'),
      N(26, 'Starts y at the second end of the path.', 'y climbs towards the meeting point.', 'y begins as the vertex v.', 'Climbing v itself would lose the original value.', 'Two-pointer climb towards a common ancestor.'),
      N(27, 'Creates path, the letters collected so far.', 'The palindrome test needs every letter on the path.', 'An empty array filled during the climb.', 'Counting letters directly would skip the array.', 'Collecting values along a path.'),
      N(28, 'Climbs until the two ends meet.', 'They meet at the lowest common ancestor, the top of the path.', 'x !== y is checked before each step.', 'Binary lifting jumps many levels at once instead.', 'Naive lowest-common-ancestor search.'),
      N(29, 'Checks whether x is at least as deep as y.', 'The deeper end must climb first, or the two could pass each other.', 'Compares their depths.', 'Climbing both at once after equalising depths is the same idea.', 'Choosing which pointer moves in a climb.'),
      N(30, 'Collects the letter on x.', 'x is on the path and will not be visited again.', 'push adds letters[x].', 'Toggling a bit per letter would avoid the array.', 'Gathering a vertex\'s value on a path.'),
      N(31, 'Moves x up to its parent.', 'The path continues upwards towards the meeting point.', 'x takes parent[x].', 'Jumping several levels needs precomputed ancestors.', 'Climbing one level in a rooted tree.'),
      N(33, 'Collects the letter on y.', 'y is on the path and will not be visited again.', 'push adds letters[y].', 'Toggling a bit per letter would avoid the array.', 'Gathering a vertex\'s value on a path.'),
      N(34, 'Moves y up to its parent.', 'y is deeper, so it climbs.', 'y takes parent[y].', 'Jumping several levels needs precomputed ancestors.', 'Climbing one level in a rooted tree.'),
      N(37, 'Collects the letter at the meeting point.', 'The common ancestor is on the path too, but neither climb added it.', 'x and y are equal here.', 'Forgetting it is the classic off-by-one of path queries.', 'Adding the top vertex of a tree path.'),
      N(38, 'Creates odd, the letters seen an odd number of times.', 'A multiset of letters can form a palindrome exactly when at most one letter is odd.', 'A Set that a letter enters and leaves alternately.', 'An array of 26 counters works the same.', 'Parity tracking with a set.'),
      N(39, 'Goes through the collected letters.', 'Every letter flips its own parity once.', 'ch takes each letter of path.', 'Counting with reduce gives the same result.', 'Scanning values to compute parities.'),
      N(40, 'Checks whether ch is currently odd.', 'One more copy makes it even.', 'odd.has answers in constant time.', 'A counter array would use % 2 instead.', 'Toggling membership.'),
      N(41, 'Removes ch: its count is now even.', 'Even letters can be split between the two halves of a palindrome.', 'odd.delete removes it.', 'Keeping counts and testing at the end is equivalent.', 'Toggling membership off.'),
      N(43, 'Adds ch: its count is now odd.', 'An odd letter would need the middle position.', 'odd.add inserts it.', 'Keeping counts and testing at the end is equivalent.', 'Toggling membership on.'),
      N(46, 'Records whether at most one letter is odd.', 'Only the middle of a palindrome can hold an unpaired letter.', 'odd.size <= 1 is the test.', 'Requiring size 0 would wrongly reject odd-length palindromes.', 'Rearrangement-to-palindrome test.'),
      N(48, 'Returns the answers in operation order.', 'One boolean per query, updates skipped.', 'answers is complete after the loop.', 'Returning 0/1 numbers would not match the output format.', 'The end of a batch of operations.'),
    ],
    complexity: { time: 'O(n + q · n)', space: 'O(n)', reason: 'Rooting the tree is one O(n) pass; each query climbs at most the whole path, O(n), and each update is O(1). Parents, depths and one path are stored.' },
  },
  optimal: {
    name: 'Letter-parity masks, Euler tour + Fenwick tree, binary lifting',
    idea: 'Give each letter one bit. Let mask(x) be the XOR of the letter bits from the root down to x. The parity mask of the path u–v is mask(u) XOR mask(v) XOR the bit of their lowest common ancestor. Changing the letter at u changes mask for exactly u\'s subtree, which is one range of a DFS order, so a Fenwick tree with range-XOR updates and point queries keeps masks current. Binary lifting finds the ancestor in O(log n).',
    watch: ['adj', 'u', 'v', 'LOG', 'up', 'depth', 'tin', 'tout', 'fen', 'letters', 'answers', 'timer', 'x', 'p', 'y', 'i', 'd', 'k', 'm', 'a', 'b', 'j', 'ch', 'kind', 'c', 'change', 'top', 'mask'],
    listing: `function solve({ n, edges, s, queries }) {
  const adj = Array.from({ length: n }, () => []);
  for (const { u, v } of edges) {
    adj[u].push(v);
    adj[v].push(u);
  }
  const LOG = Math.max(1, Math.ceil(Math.log2(n)));
  const up = Array.from({ length: LOG }, () => new Array(n).fill(0));
  const depth = new Array(n).fill(0);
  const tin = new Array(n).fill(0);
  const tout = new Array(n).fill(0);
  const fen = new Array(n + 1).fill(0);
  const letters = s.split('');
  const answers = [];
  let timer = 0;
  function dfs(x, p) {
    tin[x] = timer++;
    up[0][x] = p;
    for (const y of adj[x]) {
      if (y === p) continue;
      depth[y] = depth[x] + 1;
      dfs(y, x);
    }
    tout[x] = timer;
  }
  function add(i, d) {
    for (let k = i + 1; k <= n; k += k & -k) {
      fen[k] ^= d;
    }
  }
  function maskOf(x) {
    let m = 0;
    for (let k = tin[x] + 1; k > 0; k -= k & -k) {
      m ^= fen[k];
    }
    return m;
  }
  function lca(a, b) {
    if (depth[a] < depth[b]) return lca(b, a);
    for (let j = LOG - 1; j >= 0; j--) {
      if (depth[a] - (1 << j) >= depth[b]) a = up[j][a];
    }
    if (a === b) return a;
    for (let j = LOG - 1; j >= 0; j--) {
      if (up[j][a] !== up[j][b]) {
        a = up[j][a];
        b = up[j][b];
      }
    }
    return up[0][a];
  }
  function bit(ch) {
    return 1 << (ch.charCodeAt(0) - 97);
  }
  dfs(0, 0);
  for (let j = 1; j < LOG; j++) {
    for (let x = 0; x < n; x++) {
      up[j][x] = up[j - 1][up[j - 1][x]];
    }
  }
  for (let x = 0; x < n; x++) {
    add(tin[x], bit(letters[x]));
    add(tout[x], bit(letters[x]));
  }
  for (const { kind, u, v, c } of queries) {
    if (kind === 'update') {
      const change = bit(letters[u]) ^ bit(c);
      letters[u] = c;
      add(tin[u], change);
      add(tout[u], change);
      continue;
    }
    const top = lca(u, v);
    const mask = maskOf(u) ^ maskOf(v) ^ bit(letters[top]);
    answers.push((mask & (mask - 1)) === 0);
  }
  return answers;
}`,
    notes: [
      header,
      N(2, 'Creates an empty neighbour list for every vertex.', 'The depth-first walk needs each vertex\'s neighbours.', 'Array.from with a function makes n separate empty arrays.', 'fill([]) would share one array between all vertices.', 'Building an adjacency list.'),
      N(3, 'Goes through the edges one by one.', 'Each edge joins two vertices in both directions.', 'Destructuring gives its ends u and v.', 'An index loop over edges is the same.', 'Loading a graph from an edge list.'),
      N(4, 'Records v as a neighbour of u.', 'The tree is undirected, so u can step to v.', 'push appends v to u\'s list.', 'An adjacency matrix wastes space on a tree.', 'Adding one direction of an undirected edge.'),
      N(5, 'Records u as a neighbour of v.', 'The same edge works the other way.', 'push appends u to v\'s list.', 'Skipping this would make the tree one-way.', 'Adding the other direction of an undirected edge.'),
      N(7, 'Picks LOG, the number of jump sizes (1, 2, 4, …) needed.', 'Any depth difference below n is a sum of these powers of two.', 'ceil(log2 n), but at least 1 so the table is never empty.', 'Using a fixed 17 levels fits 5·10^4 vertices but wastes work on small trees.', 'Sizing a binary-lifting table.'),
      N(8, 'Creates up, where up[j][x] will be the 2^j-th ancestor of x.', 'Jumping by powers of two finds ancestors in O(log n).', 'LOG rows of n entries, all 0 to start.', 'Storing only parents means climbing one level at a time.', 'Binary lifting for ancestor jumps.'),
      N(9, 'Creates depth with 0 for every vertex.', 'Depths tell how far to lift the deeper end of a query.', 'The root keeps 0; the walk fills in the rest.', 'Recomputing depths per query would cost O(n).', 'Rooting a tree before answering path questions.'),
      N(10, 'Creates tin: when the walk first enters each vertex.', 'A subtree occupies the positions tin[x] up to tout[x] - 1 of the walk.', 'Filled by the depth-first walk.', 'A separate subtree-size array gives the same ranges.', 'Euler tour (entry times).'),
      N(11, 'Creates tout: the walk position just after each subtree.', 'It is where a subtree\'s range ends, exclusive.', 'Filled when the walk leaves the vertex.', 'tin + subtree size gives the same value.', 'Euler tour (exit times).'),
      N(12, 'Creates fen, a Fenwick tree of XOR values.', 'It supports "XOR a range" and "read one point" in O(log n).', 'Index 0 is unused; positions 1 to n.', 'A segment tree with lazy XOR works too, with more code.', 'Fenwick tree for range update, point query.'),
      N(13, 'Copies the letters into an array, letters.', 'Updates change single letters and the old letter is needed for the change mask.', 'split(\'\') gives one entry per vertex.', 'Rebuilding the string on every update costs O(n).', 'Making a mutable copy of string data.'),
      N(14, 'Creates answers, one entry per query operation.', 'Updates produce no output; queries each add one boolean.', 'An empty array filled below.', 'Returning a string would not match the output format.', 'Collecting results of a batch of operations.'),
      N(15, 'Starts the walk clock timer at 0.', 'Each vertex gets the next free position when entered.', 'A counter shared by the recursive walk.', 'Passing the clock as an argument and returning it also works.', 'Numbering vertices in depth-first order.'),
      N(16, 'Defines dfs, which walks the subtree of x whose parent is p.', 'One walk gives parents, depths and the subtree ranges.', 'Recursive; p stops it walking back up.', 'An explicit stack avoids deep recursion on long paths.', 'Depth-first traversal of a rooted tree.'),
      N(17, 'Gives x the next walk position and advances the clock.', 'Positions in entry order make every subtree one contiguous range.', 'timer++ hands out the old value, then adds one.', 'Separate lines for the read and the increment are equivalent.', 'Recording entry times.'),
      N(18, 'Stores p as the 1-step ancestor of x.', 'Row 0 of the lifting table is the parent array.', 'up[0][x] takes p; the root points at itself.', 'Using -1 for the root would need guards in every jump.', 'Base row of binary lifting.'),
      N(19, 'Looks at each neighbour y of x.', 'Neighbours are its parent and its children.', 'adj[x] lists them.', 'Storing children only would need the parent known first.', 'Expanding a vertex in a tree walk.'),
      N(20, 'Skips the parent.', 'Going back up would loop for ever.', 'In a tree the parent is the only neighbour already walked.', 'A visited array does the same job for general graphs.', 'Avoiding the edge back to the parent.'),
      N(21, 'Sets the child\'s depth one below x.', 'Depths drive the lifting in lca.', 'depth[y] = depth[x] + 1.', 'Computing depth from tin would not work; tin is not a level.', 'Computing levels in a rooted tree.'),
      N(22, 'Walks the child\'s subtree.', 'All of y\'s descendants come right after y in the walk order.', 'A recursive call with x as the parent.', 'An explicit stack gives the same order with more code.', 'Recursive depth-first traversal.'),
      N(24, 'Records where x\'s subtree ends.', 'Every descendant has now been given a position.', 'tout[x] is the next free position, one past the subtree.', 'Storing the last position (inclusive) needs a +1 later.', 'Recording exit times.'),
      N(26, 'Defines add, which XORs d into every position from i onwards.', 'XOR-ing at tin and again at tout cancels after the subtree, giving a range update.', 'Point reads are prefix XORs, so a change at i affects all reads from i on.', 'Updating each vertex of the subtree directly costs O(subtree).', 'Range update via a difference array in a Fenwick tree.'),
      N(27, 'Visits the Fenwick cells covering position i and beyond.', 'Each cell holds the XOR for a block of positions ending at its index.', 'Start at i + 1 (1-based) and add the lowest set bit each time.', 'A plain difference array would make each read O(n).', 'Fenwick tree update loop.'),
      N(28, 'XORs d into this Fenwick cell.', 'XOR is its own inverse, so applying it twice cancels.', 'fen[k] ^= d flips the bits of the cell.', 'Using + would also work for sums, but here parities are needed.', 'Updating one Fenwick cell.'),
      N(31, 'Defines maskOf, which returns the letter-parity mask from the root to x.', 'Each path is answered from two such masks.', 'It is the prefix XOR of the Fenwick tree at x\'s walk position.', 'Storing masks in a plain array would make each update O(subtree).', 'Fenwick tree point query.'),
      N(32, 'Starts the mask m at 0.', 'XOR of nothing is 0.', 'm collects the blocks read below.', 'Starting from fen[0] would read an unused cell.', 'Initialising a prefix fold.'),
      N(33, 'Visits the Fenwick cells that cover positions up to tin[x].', 'Their XOR is the total change applied at or before x\'s position.', 'Start at tin[x] + 1 and remove the lowest set bit each time.', 'Scanning every position would be O(n).', 'Fenwick tree prefix-read loop.'),
      N(34, 'XORs this cell into m.', 'm becomes the XOR of all blocks read so far.', 'm ^= fen[k] folds the cell in.', 'Collecting the cells and reducing later is the same.', 'Folding one Fenwick block.'),
      N(36, 'Returns the mask for x.', 'It holds one bit per letter: 1 when that letter appears an odd number of times from the root to x.', 'm after all blocks.', 'Returning counts would need 26 numbers instead of one integer.', 'Returning a prefix aggregate.'),
      N(38, 'Defines lca, the lowest common ancestor of a and b.', 'The path a–b turns round at this vertex.', 'Lifts the deeper vertex to the same depth, then lifts both while they differ.', 'Climbing one level at a time is O(n) per query.', 'Binary-lifting LCA.'),
      N(39, 'Swaps the roles so that a is the deeper vertex.', 'Only the deeper vertex needs lifting first.', 'Calls lca again with the arguments swapped.', 'A destructuring swap avoids the extra call.', 'Normalising arguments.'),
      N(40, 'Tries jump sizes from the largest down to 1.', 'Taking big jumps first expresses the depth difference in binary.', 'j counts down from LOG - 1 to 0.', 'Going up from small jumps fails: a small early jump can block a big one.', 'Descending powers of two.'),
      N(41, 'Jumps a up by 2^j if it stays no higher than b.', 'This equalises the two depths in O(log n) jumps.', 'Compares the depth after the jump with b\'s depth, then moves a.', 'Jumping while depths differ, one level at a time, is the slow version.', 'Lifting to equal depth.'),
      N(43, 'Returns a if b was its ancestor.', 'After lifting they coincide exactly when b is on a\'s path to the root.', 'A direct comparison.', 'Skipping this check would return b\'s parent instead.', 'The early exit of LCA.'),
      N(44, 'Tries jump sizes from the largest down again.', 'Now both are lifted together, staying just below the meeting point.', 'j counts down from LOG - 1 to 0.', 'Lifting both one level at a time is O(n).', 'Descending powers of two.'),
      N(45, 'Checks whether the 2^j-th ancestors still differ.', 'If they differ, the meeting point is higher, so the jump is safe.', 'Compares up[j][a] with up[j][b].', 'Jumping when they are equal could overshoot the lowest common one.', 'The core test of binary-lifting LCA.'),
      N(46, 'Lifts a up by 2^j levels.', 'The common ancestor is still above.', 'a takes up[j][a].', 'Nothing simpler moves a by a power of two.', 'One lifting jump.'),
      N(47, 'Lifts b up by 2^j levels.', 'Both stay at the same depth, below the meeting point.', 'b takes up[j][b].', 'Lifting only one would break the equal depths.', 'One lifting jump.'),
      N(50, 'Returns the parent of a, the lowest common ancestor.', 'a and b are now the two children just below it.', 'up[0][a] is that parent.', 'Returning a would be one level too low.', 'The final step of binary-lifting LCA.'),
      N(52, 'Defines bit, the single-bit code of a letter.', 'Letter parities are tracked one bit per letter.', 'a is bit 0, b is bit 1, and so on.', 'A 26-entry array per vertex would cost much more.', 'Encoding a small alphabet as bits.'),
      N(53, 'Returns 1 shifted left by the letter\'s position in the alphabet.', 'XOR-ing that bit flips the parity of exactly this letter.', 'charCodeAt minus 97 gives 0 for a.', 'A lookup table of 26 numbers is the same.', 'Bit-per-letter encoding.'),
      N(55, 'Walks the whole tree from the root 0.', 'It fills parents, depths and the walk positions.', 'The root is passed as its own parent.', 'Passing -1 would need guards inside the lifting table.', 'Starting a rooted depth-first traversal.'),
      N(56, 'Builds each further row of the lifting table.', 'The 2^j-th ancestor is two 2^(j-1) jumps.', 'j runs from 1 to LOG - 1.', 'Computing ancestors on demand repeats work.', 'Filling a sparse table.'),
      N(57, 'Fills the row for every vertex.', 'Each vertex needs its 2^j-th ancestor.', 'x runs over all vertices.', 'Only vertices deep enough really need it; filling all is simpler.', 'Filling one row of a sparse table.'),
      N(58, 'Sets up[j][x] to the 2^(j-1)-th ancestor of the 2^(j-1)-th ancestor.', 'Two half-jumps make one full jump.', 'Reads row j - 1 twice.', 'Walking 2^j parents is slower.', 'The doubling step of binary lifting.'),
      N(61, 'Loads each starting letter into the Fenwick tree.', 'A vertex\'s letter belongs to the mask of everything in its subtree.', 'x runs over all vertices.', 'Building masks with one walk is O(n) too, but updates still need the Fenwick tree.', 'Initialising a range-update structure.'),
      N(62, 'XORs x\'s letter bit from the start of x\'s subtree.', 'From tin[x] onwards every read includes it.', 'add(tin[x], bit).', 'Adding it to each descendant separately is O(subtree).', 'The opening half of a range update.'),
      N(63, 'Cancels the same bit after the end of x\'s subtree.', 'Vertices after the subtree are not below x.', 'add(tout[x], bit) undoes the effect from tout[x] on.', 'Leaving it out would give every later vertex x\'s letter.', 'The closing half of a range update.'),
      N(65, 'Takes the operations in order.', 'Later queries must see earlier updates.', 'Destructuring gives kind, the vertices u and v, and the letter c.', 'Processing all updates first would answer queries with the wrong letters.', 'Running an online sequence of operations.'),
      N(66, 'Checks whether this operation is an update.', 'Updates change masks and answer nothing.', 'Compares kind with the text "update".', 'Two separate loops cannot work: the order of operations matters.', 'Dispatching on an operation type.'),
      N(67, 'Computes change: the old letter\'s bit XOR the new one\'s.', 'Removing the old letter and adding the new one both flip parities, and XOR combines them.', 'If the letters are equal the change is 0 and nothing happens.', 'Two separate range updates (remove, then add) do the same with twice the work.', 'Delta updates with XOR.'),
      N(68, 'Puts the new letter on vertex u.', 'The next update of u needs the current letter.', 'letters[u] takes c.', 'Forgetting this makes a later change mask wrong.', 'Keeping the raw values in step with the structure.'),
      N(69, 'Applies the change from the start of u\'s subtree.', 'Every vertex below u has u on its root path.', 'add(tin[u], change).', 'Updating each descendant directly is O(subtree).', 'The opening half of a range update.'),
      N(70, 'Cancels the change after u\'s subtree.', 'Vertices outside the subtree do not pass through u.', 'add(tout[u], change).', 'Leaving it out would change unrelated masks.', 'The closing half of a range update.'),
      N(71, 'Moves on to the next operation.', 'An update adds nothing to answers.', 'continue skips the query code below.', 'An else around the query code is the same.', 'Skipping the rest of a loop body.'),
      N(73, 'Finds top, the lowest common ancestor of u and v.', 'The path goes up from u to top and down to v.', 'Binary lifting in O(log n).', 'Climbing one level at a time is O(n).', 'LCA for path queries.'),
      N(74, 'Builds the path\'s parity mask.', 'mask(u) XOR mask(v) cancels everything above top, including top itself, so top\'s bit is added back.', 'Two Fenwick reads and one letter bit.', 'Collecting the path\'s letters costs O(path length).', 'Path aggregate = prefix(u) XOR prefix(v) XOR value(lca).'),
      N(75, 'Records whether at most one letter has odd parity.', 'A palindrome can leave only its middle letter unpaired.', 'mask & (mask - 1) clears the lowest set bit; the result is 0 when at most one bit was set.', 'Counting set bits and comparing with 1 is the same test.', 'Checking "at most one bit set".'),
      N(77, 'Returns the answers in operation order.', 'One boolean per query, updates skipped.', 'answers is complete after the loop.', 'Returning 0/1 numbers would not match the output format.', 'The end of a batch of operations.'),
    ],
    complexity: { time: 'O((n + q) log n)', space: 'O(n log n)', reason: 'The walk and the lifting table cost O(n log n); loading letters is n Fenwick updates of O(log n); each update is two Fenwick updates and each query one LCA plus two Fenwick reads, all O(log n). The lifting table dominates memory.' },
  },
  teaching: {
    statement: 'A tree has n vertices numbered 0 to n - 1, joined by n - 1 edges, and each vertex carries a lowercase letter. Process a list of operations in order. "update u c" replaces the letter on vertex u with c. "query u v" asks: if you take the letters on every vertex of the path from u to v (both ends included), can they be rearranged into a palindrome? Return the answers to the queries, in order; updates produce no answer.',
    inputFormat: 'n: the number of vertices. edges: n - 1 lines "u v". s: n letters, s[i] on vertex i. queries: lines "query u v" or "update u c".',
    outputFormat: 'A list of true/false, one per "query" line.',
    intuition: 'Letters can be shuffled, so only the parity of each letter\'s count matters: at most one letter may appear an odd number of times. Parities combine with XOR, and XOR along a tree path can be read from two root-to-vertex values plus a fix for their meeting point. A letter change flips the root-to-vertex value for a whole subtree, which is one range in DFS order.',
    bruteForce: 'Root the tree, then for each query climb from both ends to the meeting point collecting letters, and count odd letters: O(n) per query.',
    optimal: 'Bit per letter, root-to-vertex masks stored as an Euler-tour range-XOR Fenwick tree, binary-lifting LCA: O(log n) per operation after O(n log n) setup.',
    edgeCases: ['n = 1: every query is "query 0 0", a single letter, always true.', 'u = v: the path is one vertex, so the answer is true.', 'An update to the same letter changes nothing.', 'A path of two equal letters is a palindrome; two different letters are not.', 'The worklist also lists "graph may be disconnected", but the statement guarantees a valid tree, so that case cannot occur.'],
    mistakes: ['Forgetting the letter on the lowest common ancestor: mask(u) XOR mask(v) cancels it.', 'Requiring every count to be even, which rejects odd-length palindromes like "aba".', 'Updating only vertex u\'s own mask instead of its whole subtree.'],
    hints: ['Does the order of letters on the path matter once they can be shuffled?', 'If mask(x) is the XOR of letter bits from the root to x, what is mask(u) XOR mask(v)?', 'Which vertices\' masks change when the letter on u changes?'],
    interview: 'Reduce "can be rearranged into a palindrome" to "at most one odd letter", encode parities as a 26-bit mask, and use the prefix-XOR-on-tree trick with the LCA correction. Then handle updates with Euler tour + Fenwick (range XOR, point query). Heavy-light decomposition is an alternative that also handles path updates.',
  },
  examples: [
    { name: 'Query, update, query again', raw: { n: '6', edges: '0 1\n0 2\n1 3\n1 4\n2 5', s: 'abacba', queries: 'query 3 5\nquery 3 4\nupdate 4 a\nquery 3 4\nquery 2 4' }, why: 'The path 3–1–0–2–5 has three letters with odd counts, so false; 3–1–4 reads c, b, b (true) until vertex 4 becomes a.' },
    { name: 'Single vertex', raw: { n: '1', edges: '', s: 'z', queries: 'query 0 0' }, why: 'The smallest tree: one letter is always a palindrome.' },
    { name: 'A long path', raw: { n: '7', edges: '0 1\n1 2\n2 3\n3 4\n4 5\n5 6', s: 'abcdcba', queries: 'query 6 0\nupdate 3 a\nquery 6 0\nquery 2 5' }, why: 'A chain makes lifting jump several levels at once; the whole word is a palindrome before and after the middle letter changes.' },
    { name: 'Update to the same letter', raw: { n: '3', edges: '1 0\n2 0', s: 'aab', queries: 'update 2 b\nquery 1 2\nquery 0 1' }, why: 'An update that writes the same letter changes no mask; the queries then meet at the root.' },
  ],
  generate(rand) {
    const n = rand() < 0.75 ? randInt(rand, 1, 4) : randInt(rand, 5, 8);
    const lines: string[] = [];
    for (let i = 1; i < n; i++) lines.push(rand() < 0.5 ? `${S(randInt(rand, 0, i - 1))} ${S(i)}` : `${S(i)} ${S(randInt(rand, 0, i - 1))}`);
    const s = randWord(rand, n, rand() < 0.5 ? 'ab' : 'abc');
    const q = rand() < 0.75 ? randInt(rand, 1, 3) : randInt(rand, 4, 6);
    const ops: string[] = [];
    for (let k = 0; k < q; k++) {
      if (rand() < 0.3) ops.push(`update ${S(randInt(rand, 0, n - 1))} ${randWord(rand, 1, 'abc')}`);
      else ops.push(`query ${S(randInt(rand, 0, n - 1))} ${S(randInt(rand, 0, n - 1))}`);
    }
    return { n: S(n), edges: lines.join('\n'), s, queries: ops.join('\n') };
  },
});
