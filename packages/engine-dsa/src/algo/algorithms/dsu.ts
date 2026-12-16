import { err, intValue, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../types.js';
import { credit, N } from './maths/kit.js';

type Op = ['union' | 'same', number, number];

interface In {
  readonly n: number;
  readonly ops: Op[];
}

const MAX_OPS = 14;

function parseOps(raw: string | undefined, n: number): Parsed<Op[]> {
  const lines = (raw ?? '')
    .split(/[\n,]+/)
    .map((l) => l.trim().toLowerCase())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, e.g. "union 0 1".');
  if (lines.length > MAX_OPS) return err('ops', `${String(lines.length)} operations is over the limit of ${String(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const l of lines) {
    const m = /^(union|same)\s+(\d+)\s+(\d+)$/.exec(l);
    if (m === null) return err('ops', `"${l}" should be "union a b" or "same a b".`);
    const a = Number(m[2]);
    const b = Number(m[3]);
    if (a >= n || b >= n) return err('ops', `"${l}": elements are numbered 0 to ${String(n - 1)}.`);
    ops.push([m[1] as 'union' | 'same', a, b]);
  }
  return { ok: true, input: ops };
}

const listing = `function solve({ n, ops }) {
  const parent = Array.from({ length: n }, (_, i) => i);
  const size = new Array(n).fill(1);
  function find(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }
  const out = [];
  for (const [kind, a, b] of ops) {
    let ra = find(a), rb = find(b);
    if (kind === 'same') {
      out.push(ra === rb);
    } else if (ra !== rb) {
      if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
      parent[rb] = ra;
      size[ra] += size[rb];
    }
  }
  return out;
}`;

const bruteFn = N(1, 'Declares solve: n elements and a list of operations, answered without any trees.', 'The playground and the tests call solve with the element count and the operations in order.', 'Each op is [kind, a, b], where kind is "union" or "same".', 'The same input and output as the optimal version, so the two can be compared step by step.', 'Replaying a log of merges and questions against a simple model.');

const brute: Approach<In, boolean[]> = {
  key: 'brute',
  name: 'Group labels, relabelling every member on a union',
  idea: 'Give every element a group label; "same" compares two labels in O(1). A union rewrites the label of every member of one group, which means scanning all n elements, so each union costs O(n) and m operations cost O(m × n).',
  listing: `function solve({ n, ops }) {
  const label = Array.from({ length: n }, (_, i) => i);
  const out = [];
  for (const [kind, a, b] of ops) {
    const la = label[a], lb = label[b];
    if (kind === 'same') {
      out.push(la === lb);
    } else if (la !== lb) {
      for (let x = 0; x < n; x++) {
        if (label[x] === lb) label[x] = la;
      }
    }
  }
  return out;
}`,
  syntaxLines: [11, 12, 13, 15],
  notes: [
    bruteFn,
    N(2, 'Gives every element its own number as its group label.', 'At the start every element is a group of one, so the labels are all different.', 'Array.from with (_, i) => i fills label[i] = i.', 'A label per element makes "same" a single comparison, at the price of slow unions.', 'Tagging records with a group id, like a cluster or team number.'),
    N(3, 'Creates the answer list.', 'Each "same" question produces one true or false.', 'Unions add nothing to it.', 'Collecting answers keeps the output in question order.', 'Recording the results of a query log.'),
    N(4, 'Applies the operations in order.', 'Each answer depends on the unions made before it.', 'Destructures kind and the two elements of every operation.', 'One loop shared by both kinds keeps the replay simple.', 'Replaying a log of operations.'),
    N(5, 'Reads the current labels of a and b.', 'Two elements are in the same group exactly when their labels are equal.', 'Two array reads, O(1) each: no climbing, unlike a parent forest.', 'This is the part the brute force does well; the union is where it pays.', 'Looking up a group id.'),
    N(6, 'Handles a "same" question.', 'A question only reads labels; it never changes the groups.', 'Compares kind with the string "same".', 'Branching on kind; a class would offer separate methods instead.', 'Connectivity queries.'),
    N(7, 'Answers whether the two labels match.', 'Equal labels mean one group, different labels mean two.', 'Pushes the boolean la === lb.', 'The answer is exact at every moment, because every label is kept up to date.', 'The one-line connected check.'),
    N(8, 'Otherwise, merges only if the two groups differ.', 'A union of a group with itself has nothing to do.', 'The else-branch runs for "union"; la !== lb skips the merge when they already match.', 'Skipping early saves a wasted scan of all n elements.', 'Guarding a merge against joining a group with itself.'),
    N(9, 'Walks every element.', 'Every member of b\'s group must get the new label, and nothing says where they are.', 'x runs from 0 to n − 1: n steps for every union.', 'Keeping a member list per group and moving the smaller list (small-to-large) cuts the total to O(n log n).', 'Bulk-updating every record that carries an old id.'),
    N(10, 'Relabels members of b\'s group with a\'s label.', 'After this, every element of both groups has the same label.', 'Compares with lb and overwrites with la.', 'Union–find avoids this scan by changing a single parent link.', 'Merging two clusters by renaming one of them.'),
    N(14, 'Returns the answers.', 'They are the observable behaviour of the structure.', 'One boolean per "same" question, in order.', 'The same output as the union–find version, so the two can be compared.', 'The end of an operation replay.'),
  ],
  complexity: { time: 'O(m × n)', space: 'O(n)', reason: 'A "same" question is O(1), but every union scans all n labels, so m operations cost up to m × n. Only the label array of n entries is stored.' },
  run({ n, ops }, t) {
    const label = Array.from({ length: n }, (_, i) => i);
    const out: boolean[] = [];
    let edge: [number, number] | null = null;
    const pic = (hl: number[] = []): Viz => ({
      kind: 'dsu',
      parent: label,
      size: label.map((l, i) => (l === i ? label.filter((m) => m === i).length : 1)),
      highlight: hl,
      edge,
      components: new Set(label).size,
      answers: out.map(String),
    });
    t.emit('init', 2, `Every element gets its own label: ${n === 1 ? 'one group' : `${String(n)} groups`}.`, pic(), [['label', `[${label.join(',')}]`]]);
    t.emit('out', 3, 'No answers yet; unions produce none.', pic(), [['out', '[]']]);
    for (const [kind, a, b] of ops) {
      edge = [a, b];
      t.emit('op', 4, `Next operation: ${kind} ${String(a)} ${String(b)}.`, pic([a, b]), [['a', a], ['b', b]]);
      const la = label[a] ?? a;
      const lb = label[b] ?? b;
      t.emit('labels', 5, `Element ${String(a)} has label ${String(la)}; element ${String(b)} has label ${String(lb)}.`, pic([a, b]), [['la', la], ['lb', lb]]);
      t.emit('kind', 6, kind === 'same' ? 'A "same" question: compare the labels.' : 'Not a question: this is a union.', pic([a, b]), [['kind', kind]]);
      if (kind === 'same') {
        out.push(la === lb);
        t.emit('answer', 7, la === lb ? `Equal labels: ${String(a)} and ${String(b)} are in one group, true.` : `Different labels: they are in different groups, false.`, pic([a, b]), [['answer', la === lb]]);
        continue;
      }
      t.emit('merge?', 8, la !== lb ? `Labels ${String(la)} and ${String(lb)} differ: merge the groups.` : `Both already carry label ${String(la)}: nothing to merge.`, pic([a, b]), [['la', la], ['lb', lb]]);
      if (la === lb) continue;
      t.emit('scan', 9, `Scan all ${String(n)} element(s) for label ${String(lb)}.`, pic(), [['lb', lb]]);
      for (let x = 0; x < n; x++) {
        const hit = label[x] === lb;
        if (hit) label[x] = la;
        t.emit('relabel', 10, hit ? `Element ${String(x)} had label ${String(lb)}: it now carries ${String(la)}.` : `Element ${String(x)} has label ${String(label[x])}: leave it.`, pic([x]), [['x', x]]);
      }
    }
    edge = null;
    t.emit('done', 14, `Answers to the "same" questions, in order: [${out.join(', ')}].`, pic());
    return out;
  },
};

export const dsu: AlgorithmDef<In, boolean[]> = {
  id: 'dsu',
  title: 'Disjoint set (union–find)',
  source: credit(810, 'Disjoint Set', 414, 'disjoint-set-'),
  family: 'dsu',
  catalogueIds: ['t0810'],
  optimalName: 'Union–find: union by size with path halving',
  approaches: [brute],
  fields: [
    { name: 'n', label: 'Number of elements', hint: 'Elements are numbered 0 to n−1. Up to 10.' },
    { name: 'ops', label: 'Operations', hint: 'One per line: "union a b" or "same a b". Up to 14.', multiline: true },
  ],
  limits: `1–10 elements, 1–${String(MAX_OPS)} operations.`,
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 10);
    if (!n.ok) return n;
    const ops = parseOps(raw['ops'], n.input);
    if (!ops.ok) return ops;
    return { ok: true, input: { n: n.input, ops: ops.input } };
  },
  run({ n, ops }, t) {
    const parent = Array.from({ length: n }, (_, i) => i);
    const size: number[] = new Array<number>(n).fill(1);
    const out: boolean[] = [];
    let edge: [number, number] | null = null;
    const pic = (hl: number[] = []): Viz => ({
      kind: 'dsu',
      parent,
      size,
      highlight: hl,
      edge,
      components: parent.filter((p, i) => p === i).length,
      answers: out.map(String),
    });
    const find = (start: number): number => {
      let x = start;
      while (parent[x] !== x) {
        t.emit('climb', 5, `${String(x)} is not a root: its parent is ${String(parent[x])}.`, pic([x]), [['x', x]]);
        const grand = parent[parent[x] ?? x] ?? x;
        if (parent[x] !== grand) {
          parent[x] = grand;
          t.emit('halve', 6, `Path halving: point ${String(x)} at its grandparent, ${String(grand)}, so later finds take fewer steps.`, pic([x, grand]), [['x', x]]);
        } else {
          t.emit('halve', 6, `${String(x)}'s parent is already a root, so pointing it at its grandparent changes nothing.`, pic([x]), [['x', x]]);
        }
        x = parent[x] ?? x;
        t.emit('up', 7, `Move up to ${String(x)}.`, pic([x]), [['x', x]]);
      }
      t.emit('root', 9, `${String(x)} is its own parent: the root, and the name of the set containing ${String(start)}.`, pic([x]), [['root', x]]);
      return x;
    };
    t.emit('init', 2, `Every element starts as its own set: parent[i] = i. ${String(n)} sets.`, pic());
    t.emit('init', 3, 'Every set has size 1.', pic());
    t.emit('define', 4, 'find(x) climbs parent links until it reaches a root, which names the set.', pic());
    t.emit('out', 11, 'No answers yet; unions produce none.', pic());
    for (const [kind, a, b] of ops) {
      edge = [a, b];
      t.emit('op', 12, `Next operation: ${kind} ${String(a)} ${String(b)}.`, pic([a, b]), [['a', a], ['b', b]]);
      let ra = find(a);
      let rb = find(b);
      t.emit('roots', 13, `The root of ${String(a)} is ${String(ra)}; the root of ${String(b)} is ${String(rb)}.`, pic([ra, rb]), [['ra', ra], ['rb', rb]]);
      if (kind === 'same') {
        t.emit('same?', 14, 'A "same" question: are they in one set?', pic([ra, rb]), [['ra', ra], ['rb', rb]]);
        out.push(ra === rb);
        t.emit('answer', 15, ra === rb ? `Same root, so ${String(a)} and ${String(b)} are in the same set: true.` : `Different roots: false.`, pic([ra, rb]), [['answer', ra === rb]]);
      } else if (ra !== rb) {
        t.emit('merge?', 16, 'A union of two different sets: merge them.', pic([ra, rb]), [['ra', ra], ['rb', rb]]);
        if ((size[ra] ?? 0) < (size[rb] ?? 0)) {
          [ra, rb] = [rb, ra];
          t.emit('swap', 17, `Set ${String(rb)} is smaller than set ${String(ra)}, so swap names: the smaller set goes under the larger.`, pic([ra, rb]), [['ra', ra], ['rb', rb]]);
        } else {
          t.emit('keep', 17, `Set ${String(ra)} (size ${String(size[ra])}) is at least as large as set ${String(rb)} (size ${String(size[rb])}): no swap.`, pic([ra, rb]), [['ra', ra], ['rb', rb]]);
        }
        parent[rb] = ra;
        t.emit('link', 18, `Hang root ${String(rb)} under root ${String(ra)}.`, pic([ra, rb]), [['parent', parent]]);
        size[ra] = (size[ra] ?? 0) + (size[rb] ?? 0);
        t.emit('size', 19, `Set ${String(ra)} now has ${String(size[ra])} elements.`, pic([ra]), [['size', size]]);
      } else {
        t.emit('already', 16, `${String(a)} and ${String(b)} already share root ${String(ra)}: nothing to merge.`, pic([ra]), [['ra', ra], ['rb', rb]]);
      }
    }
    edge = null;
    t.emit('done', 22, `Answers to the "same" questions, in order: [${out.join(', ')}].`, pic());
    return out;
  },
  oracle({ n, ops }) {
    // Keep the union edges and answer each question with a fresh breadth-first search.
    const adj: number[][] = Array.from({ length: n }, () => []);
    const out: boolean[] = [];
    for (const [kind, a, b] of ops) {
      if (kind === 'union') {
        adj[a]?.push(b);
        adj[b]?.push(a);
        continue;
      }
      const seen = new Set([a]);
      const q = [a];
      while (q.length > 0) {
        const x = q.shift() ?? a;
        for (const y of adj[x] ?? []) if (!seen.has(y)) (seen.add(y), q.push(y));
      }
      out.push(seen.has(b));
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [8, 10, 20, 21, 23],
  notes: [
    { line: 1, what: 'Declares the function: n elements and a list of operations.', why: 'Union–find answers "are these connected?" while connections keep being added.', how: 'Each op is `[kind, a, b]`.', choice: 'Replaying operations so the playground can call one function.', when: 'Connectivity that only grows: Kruskal’s MST, grouping accounts, percolation.' },
    { line: 2, what: 'Makes every element its own parent.', why: 'At the start every element is a set of one, and a root is an element that is its own parent.', how: 'Sets parent[i] = i for every i.', choice: 'A parent array — a forest stored flat — rather than lists of members, which make merging O(n).', when: 'Initialising any union–find.' },
    { line: 3, what: 'Every set starts with size 1.', why: 'Sizes decide which root goes under which when merging.', how: 'Only a root’s size is kept up to date.', choice: 'Union by size; union by rank (tree height) works equally well.', when: 'Keeping union–find trees shallow.' },
    { line: 4, what: 'Defines find: the root of x’s set.', why: 'Two elements are in the same set exactly when they have the same root.', how: 'Climbs parent links to the top.', choice: 'A nested function that shares `parent` with the rest.', when: 'Every union–find operation starts with find.' },
    { line: 5, what: 'Climbs while x is not a root.', why: 'Only the root names the set.', how: 'Each pass moves one step up.', choice: 'A loop rather than recursion, so a long chain cannot overflow the stack.', when: 'Walking to the root of a parent-pointer tree.' },
    { line: 6, what: 'Points x at its grandparent (path halving).', why: 'It shortens the path for every later find through x.', how: 'Skips one level each step; the tree stays valid because the grandparent is also an ancestor.', choice: 'Halving is one line; full path compression (point everything at the root) needs a second pass or recursion. Either, with union by size, makes operations nearly constant time.', when: 'Speeding up repeated finds.' },
    { line: 7, what: 'Moves up to the new parent.', why: 'Continue toward the root.', how: 'After line 6, `parent[x]` is the old grandparent.', choice: 'Moving to the new parent, so each step climbs two levels.', when: 'Continuing a climb.' },
    { line: 9, what: 'Returns the root.', why: 'It is the set’s name.', how: 'x is its own parent here.', choice: 'Returning the root index, not a set object.', when: 'The end of every find.' },
    { line: 11, what: 'Creates the answer list.', why: 'Each "same" question produces one true/false.', how: 'Unions add nothing.', choice: 'Collecting answers to return.', when: 'Operation replay.' },
    { line: 12, what: 'Applies the operations in order.', why: 'Each answer depends on the unions before it.', how: 'Destructures kind and the two elements.', choice: 'One loop shared by both kinds.', when: 'Replaying a log.' },
    { line: 13, what: 'Finds both roots.', why: 'Both operations compare or merge by root.', how: '`let`, because line 17 may swap them.', choice: 'Finding both up front keeps each branch short.', when: 'Start of union and same.' },
    { line: 14, what: 'Handles a "same" question.', why: 'It only reads, never changes the sets.', how: 'Compares the two roots.', choice: 'Branching on kind; a class would have `connected(a, b)`.', when: 'Connectivity queries.' },
    { line: 15, what: 'Answers whether the roots match.', why: 'Same root means same set.', how: 'Pushes a boolean.', choice: 'Comparing roots, never the elements themselves.', when: 'The one-line connected check.' },
    { line: 16, what: 'Merges only if the roots differ.', why: 'Merging a set with itself would create a cycle in the parent links.', how: 'Skips everything below when they are already joined.', choice: 'Checking roots first; `union` returning whether it merged is how Kruskal’s algorithm detects a cycle.', when: 'Union guarded against self-merge.' },
    { line: 17, what: 'Makes ra the larger set.', why: 'Hanging the smaller tree under the larger keeps trees shallow — height stays O(log n) even without halving.', how: 'Swaps the two names if needed.', choice: 'Union by size; merging in a fixed direction can build a long chain.', when: 'Balanced unions.' },
    { line: 18, what: 'Hangs the smaller root under the larger.', why: 'This is the merge: every element below rb now finds ra.', how: 'One assignment, however big the sets.', choice: 'Linking roots, never individual members — that is why union is cheap.', when: 'The linking step of every union.' },
    { line: 19, what: 'Updates the larger root’s size.', why: 'Future unions compare sizes.', how: 'rb’s size is no longer read; it is not a root.', choice: 'Updating only the root’s size.', when: 'Keeping union-by-size data correct.' },
    { line: 22, what: 'Returns the answers.', why: 'They are the structure’s observable behaviour.', how: 'One boolean per "same".', choice: 'Returning a list of booleans.', when: 'End of an operation replay.' },
  ],
  complexity: { time: 'O(α(n)) per operation, amortised', space: 'O(n)', reason: 'With union by size and path halving, a sequence of m operations costs O(m α(n)), where α — the inverse Ackermann function — is below 5 for any practical n. Two arrays of n entries.' },
  teaching: {
    statement: 'There are n elements, each starting in a group of its own. Process two kinds of operation: join the groups of a and b, and ask whether a and b are currently in the same group.',
    inputFormat: 'The number of elements and a list of operations "union a b" or "same a b".',
    outputFormat: 'true/false for each "same" question, in order.',
    intuition: 'Give every group a representative. Each element points toward its group’s representative; joining two groups is making one representative point at the other.',
    bruteForce: 'Remember every union as an edge and answer each question with a fresh graph search: O(n + m) per question. Odyssey uses this to check the run.',
    optimal: 'Union–find with union by size and path halving: nearly O(1) per operation.',
    edgeCases: ['"same a a" is always true.', 'A union of two elements already together changes nothing.', 'Questions before any union are false unless a = b.'],
    mistakes: ['Linking a to b directly instead of root to root.', 'Comparing parents instead of roots.', 'Forgetting the size update, which lets trees grow tall.'],
    hints: ['How could one element stand for its whole group?', 'If two groups merge, what is the least you have to change?', 'How do you keep the walk to the representative short?'],
    interview: 'Give find and union, then the two optimisations and the α(n) bound; mention Kruskal’s MST and counting components as uses.',
  },
  examples: [
    { name: 'Two groups, then one', raw: { n: '5', ops: 'union 0 1\nunion 2 3\nsame 1 2\nunion 1 3\nsame 0 2\nsame 4 0' }, why: 'Two pairs merge into one set of four; 4 stays alone.' },
    { name: 'Already joined', raw: { n: '3', ops: 'union 0 1\nunion 1 0\nsame 0 1' }, why: 'The second union finds one root and does nothing.' },
    { name: 'A chain to compress', raw: { n: '6', ops: 'union 1 0\nunion 2 0\nunion 3 4\nunion 5 4\nunion 0 4\nsame 5 1\nsame 5 1' }, why: 'The first find of 5 climbs two levels and halves the path.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const m = randInt(rand, 1, MAX_OPS);
    const lines = Array.from({ length: m }, () => `${rand() < 0.55 ? 'union' : 'same'} ${String(randInt(rand, 0, n - 1))} ${String(randInt(rand, 0, n - 1))}`);
    return { n: String(n), ops: lines.join('\n') };
  },
};
