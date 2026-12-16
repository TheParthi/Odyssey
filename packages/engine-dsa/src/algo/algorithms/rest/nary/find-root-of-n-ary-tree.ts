import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** One node: its value and the values of its children. */
interface Row {
  readonly val: number;
  readonly kids: number[];
}

interface In {
  readonly rows: Row[];
}

const MAX_NODES = 12;

const header = solveNote(
  'returns the value of the one node that is nobody\'s child: the root',
  'rows (every node of the tree, in any order, each with its value and its children\'s values)',
  'A plain function; the rows stand in for the shuffled node objects of the original.',
  'Finding the top of a hierarchy handed over as an unordered pile of "who reports to whom" records.',
);

const n0 = (v: unknown): number | null => (typeof v === 'number' ? v : null);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const vals = input.rows.map((r) => r.val);
  const i = n0(v['i']);
  const at = i !== null && i < input.rows.length ? i : null;
  const set = v['isChild'];
  if (set instanceof Set) {
    const rows = [...(set as Set<number>)].map((k) => [S(k), 'is a child'] as const);
    return hashViz(vals, rows, at, at !== null && v['root'] === -1 ? S(input.rows[at]?.val ?? '') : null, null);
  }
  const rows: Array<readonly [string, string]> = input.rows.map((r) => [S(r.val), r.kids.length === 0 ? '(no children)' : r.kids.join(' ')] as const);
  if (typeof v['total'] === 'number') rows.push(['running total', S(v['total'])]);
  const j = n0(v['j']);
  const hot = j !== null && j < input.rows.length ? S(input.rows[j]?.val ?? '') : null;
  const found = typeof v['found'] === 'boolean' ? v['found'] : null;
  return hashViz(vals, rows, at, hot, found);
}

export const findRootOfNaryTree = problem<In, number>({
  id: 'find-root-of-n-ary-tree',
  title: 'Find Root of N-Ary Tree',
  source: restCredit(438, 'Find Root of N-Ary Tree', [
    tufPage('find-root-of-n-ary-tree', 'Find Root of N-Ary Tree'),
    doocs(1506, 'Find Root of N-Ary Tree'),
    leetcode('find-root-of-n-ary-tree', 1506, 'Find Root of N-Ary Tree'),
  ]),
  family: 'tree',
  catalogueIds: ['t0438'],
  fields: [
    {
      name: 'rows',
      label: 'Nodes, any order',
      hint: `One node per line: its value, a colon, then its children's values, like 8: 3 11 2. A leaf is just its value (or "5:"). Distinct values 1–99, up to ${S(MAX_NODES)} nodes; the lines may come in any order.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_NODES)} nodes with distinct values 1–99, forming one tree. (The original allows 5 · 10⁴ nodes.)`,
  parse(raw): Parsed<In> {
    const lines = (raw['rows'] ?? '').split(/[\n;]+/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('rows', 'Enter at least one node, one per line, like 8: 3 11 2.');
    if (lines.length > MAX_NODES) return err('rows', `${S(lines.length)} nodes is over the limit of ${S(MAX_NODES)}.`);
    const rows: Row[] = [];
    for (const line of lines) {
      const m = /^(\d+)\s*(?::\s*(.*))?$/.exec(line);
      if (m === null) return err('rows', `"${line}" should be a value, a colon and the children's values, like 8: 3 11 2.`);
      const kidText = (m[2] ?? '').trim();
      const parts = kidText === '' ? [] : kidText.split(/[\s,]+/);
      if (!parts.every((p) => /^\d+$/.test(p))) return err('rows', `"${line}": children must be whole numbers separated by spaces.`);
      const val = Number(m[1]);
      const kids = parts.map(Number);
      for (const x of [val, ...kids]) if (x < 1 || x > 99) return err('rows', `"${line}": ${S(x)} is outside 1 to 99.`);
      rows.push({ val, kids });
    }
    const vals = new Set(rows.map((r) => r.val));
    if (vals.size !== rows.length) return err('rows', 'Each node may appear on only one line; two lines start with the same value.');
    const parentOf = new Map<number, number>();
    for (const r of rows) {
      for (const k of r.kids) {
        if (!vals.has(k)) return err('rows', `${S(k)} is listed as a child of ${S(r.val)} but has no line of its own.`);
        if (parentOf.has(k)) return err('rows', `${S(k)} is listed as a child twice; every node has at most one parent.`);
        parentOf.set(k, r.val);
      }
    }
    const tops = rows.filter((r) => !parentOf.has(r.val));
    if (tops.length !== 1) return err('rows', `Exactly one node must be nobody's child; here ${S(tops.length)} are.`);
    const kidsOf = new Map(rows.map((r) => [r.val, r.kids]));
    const seen = new Set<number>([tops[0]?.val ?? 0]);
    const todo = [tops[0]?.val ?? 0];
    while (todo.length > 0) {
      const x = todo.pop() as number;
      for (const y of kidsOf.get(x) ?? []) {
        if (!seen.has(y)) {
          seen.add(y);
          todo.push(y);
        }
      }
    }
    if (seen.size !== rows.length) return err('rows', 'Some nodes cannot be reached from the top node: their parent links go round in a loop.');
    return { ok: true, input: { rows } };
  },
  oracle({ rows }) {
    const kids = new Set(rows.flatMap((r) => r.kids));
    return rows.find((r) => !kids.has(r.val))?.val ?? -1;
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Ask every node whether anyone lists it as a child',
    idea: 'For each node, scan every node\'s child list looking for it. The node that no list contains has no parent, so it is the root. Every node is compared against every list: quadratic work.',
    watch: ['i', 'j', 'found', 'root'],
    listing: `function solve({ rows }) {
  let root = -1;
  let i = 0;
  let j = 0;
  let found = false;
  for (i = 0; i < rows.length; i++) {
    found = false;
    for (j = 0; j < rows.length; j++) {
      if (rows[j].kids.includes(rows[i].val)) found = true;
    }
    if (!found) root = rows[i].val;
  }
  return root;
}`,
    notes: [
      header,
      N(2, 'Starts root at -1, meaning "not found yet".', 'Values are at least 1, so -1 cannot be mistaken for a real node.', 'A plain let that is set once, when the parentless node is seen.', 'Returning straight from inside the loop also works.', 'A result variable with a sentinel.'),
      N(3, 'Declares i, the node being asked about.', 'Declared before the loops so the panel always shows it.', 'A plain let; the outer for loop sets it.', 'let i in the for header would hide it between steps.', 'Index loops over a list of records.'),
      N(4, 'Declares j, the node whose child list is being searched.', 'Declared before the loops so the picture can mark it.', 'A plain let; the inner for loop sets it.', 'A for…of over rows would hide the position.', 'Index loops over a list of records.'),
      N(5, 'Declares found, whether node i appeared in any child list.', 'One flag per node: did someone claim it as a child?', 'A plain boolean, reset for each i.', 'Counting appearances works too; any count above 0 means "has a parent".', 'Remembering the outcome of a search.'),
      N(6, 'Asks about each node i in turn.', 'Any node could be the root; the rows are in no useful order.', 'i runs over every row.', 'Checking only nodes with children would skip a one-node tree.', 'Trying every candidate.'),
      N(7, 'Resets found for this node.', 'The previous node\'s answer says nothing about this one.', 'Set to false before the scan.', 'Declaring found inside the loop resets it too but hides it from the panel.', 'Resetting per-candidate state.'),
      N(8, 'Looks through every node j\'s child list.', 'Node i has a parent exactly when some list contains it.', 'j runs over every row, i included.', 'Stopping at the first hit would save time but not change the order of growth.', 'An exhaustive inner search.'),
      N(9, 'Marks found when node j lists node i as a child.', 'Then j is i\'s parent, so i is not the root.', 'includes scans j\'s child list for i\'s value.', 'A set of all child values (the next idea) answers this in O(1).', 'Testing membership in a list.'),
      N(11, 'Records node i as the root if nobody listed it.', 'Only the root has no parent, so exactly one node passes this test.', 'found is still false after scanning every list.', 'Returning here at once is equally correct.', 'Acting on the result of a search.'),
      N(13, 'Returns the root\'s value.', 'Every node has been checked.', 'root holds the one value no list contained.', 'Returning the row itself would match the original, which returns a node.', 'Returning a search result.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n nodes is looked up in every child list, which together hold n - 1 values, so about n² checks. Only a few variables are kept.' },
  },
  better: {
    name: 'Collect every child in a set',
    idea: 'One pass puts every child value into a set. A second pass finds the one node whose value is not in the set. Linear time, but the set costs memory proportional to the tree.',
    watch: ['i', 'isChild', 'root'],
    listing: `function solve({ rows }) {
  const isChild = new Set();
  let root = -1;
  let i = 0;
  for (i = 0; i < rows.length; i++) {
    for (const k of rows[i].kids) {
      isChild.add(k);
    }
  }
  for (i = 0; i < rows.length; i++) {
    if (!isChild.has(rows[i].val)) root = rows[i].val;
  }
  return root;
}`,
    notes: [
      header,
      N(2, 'Creates isChild, the set of every value that has a parent.', 'Membership questions become instant once all children are in one place.', 'A Set of numbers, empty for now.', 'A boolean array indexed by value works because values are at most 99.', 'Precomputing a lookup before a scan.'),
      N(3, 'Starts root at -1, meaning "not found yet".', 'Values are at least 1, so -1 is never a real answer.', 'A plain let set once in the second pass.', 'Returning from inside the second loop also works.', 'A result variable with a sentinel.'),
      N(4, 'Declares i, the row being processed.', 'Declared once so both passes show it.', 'A plain let reused by both loops.', 'Two separate loop variables would read the same.', 'Index loops over a list of records.'),
      N(5, 'First pass: visits each row.', 'Every child must be collected before any node can be judged.', 'i runs over all rows.', 'Judging during this pass fails: a node\'s parent may come later in the list.', 'Building an index in one pass.'),
      N(6, 'Takes each child value k listed in this row.', 'Each listed child has a parent, so it is not the root.', 'for…of over the row\'s kids.', 'Spreading the list into the set in one call works too.', 'Flattening nested lists.'),
      N(7, 'Adds k to the set of children.', 'Later lookups ask whether a value is in here.', 'add stores k (no duplicates arise in a tree).', 'A counter map would also allow checking that nobody has two parents.', 'Filling a lookup set.'),
      N(10, 'Second pass: visits each row again.', 'Now every node can be judged against the full set.', 'i runs over all rows from the start.', 'Stopping at the first match saves a little time.', 'A scan using a precomputed index.'),
      N(11, 'Records the row as the root if its value is not a child.', 'The root is the only node nobody lists.', 'has answers membership in O(1).', 'Returning here at once is equally correct.', 'Testing membership in a set.'),
      N(13, 'Returns the root\'s value.', 'Every row was checked against the set.', 'root holds the one value the set lacked.', 'The original returns the node object; here its value stands in for it.', 'Returning a search result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each child value is added once and each node is looked up once. The set holds the n - 1 child values.' },
  },
  optimal: {
    name: 'Add every value, subtract every child',
    idea: 'Every node except the root appears exactly twice in the input: once as a node and once as someone\'s child. The root appears only as a node. So the sum of all node values minus the sum of all child values is the root\'s value, using one number of memory.',
    watch: ['i', 'k', 'total'],
    listing: `function solve({ rows }) {
  let total = 0;
  let i = 0;
  let k = 0;
  for (i = 0; i < rows.length; i++) {
    total += rows[i].val;
    for (k of rows[i].kids) {
      total -= k;
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Starts total, the running balance, at 0.', 'Node values are added and child values subtracted into it.', 'A single number: the only memory the method needs.', 'XOR instead of +/- cancels pairs the same way and cannot overflow.', 'Cancelling paired items with a running sum.'),
      N(3, 'Declares i, the row being processed.', 'Declared once so the panel shows it.', 'A plain let; the for loop sets it.', 'A for…of over rows would hide the position.', 'Index loops over a list of records.'),
      N(4, 'Declares k, the child value being subtracted.', 'Declared once so the panel shows each subtraction.', 'A plain let; the inner for…of assigns it.', 'for (const k of ...) works the same but hides k.', 'Tracking the element of an inner loop.'),
      N(5, 'Visits each row once, in the given order.', 'Order does not matter: addition and subtraction can happen in any sequence.', 'i runs over all rows.', 'Two separate passes (sum nodes, then children) give the same total.', 'A single pass over unordered records.'),
      N(6, 'Adds this node\'s value to total.', 'Every node is counted once as a node.', 'total grows by rows[i].val.', 'XOR-ing the value in instead works because values are distinct.', 'Accumulating a sum.'),
      N(7, 'Takes each child value k of this node.', 'Every child must be cancelled against its own row.', 'for…of assigns k to each child value.', 'Summing the list with reduce does the same in one line.', 'Walking a nested list.'),
      N(8, 'Subtracts the child\'s value from total.', 'This cancels the child\'s own row; only the root is never cancelled.', 'total shrinks by k.', 'Values must be distinct for the cancelling to identify one node.', 'Cancelling paired items.'),
      N(11, 'Returns total, which is the root\'s value.', 'All non-root values cancelled out, leaving only the root.', 'Each non-root value was added once and subtracted once.', 'The original then returns the node with this value, found with one more scan.', 'Reading the answer off a cancellation sum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each row and each child value is touched once. Only total and the loop variables are stored, whatever the size of the tree.' },
  },
  teaching: {
    statement: 'All the nodes of an N-ary tree (each node may have any number of children) are handed to you in a random order, each node with its value and its children\'s values. Values are all different. Return the value of the root. In the original the nodes are shuffled node objects and the root object itself is returned; here each node is a row "value: children", which keeps the same puzzle as plain data.',
    inputFormat: 'rows: one node per line, "value: child child …", for example 8: 3 11 2. A leaf is just its value. Lines may come in any order; every child must also have its own line.',
    outputFormat: 'One whole number: the value of the root, the only node that is no other node\'s child.',
    intuition: 'Every node except the root shows up twice: as itself and inside its parent\'s child list. The root shows up once. Anything that cancels pairs — a set of children, a sum, an XOR — leaves the root behind.',
    bruteForce: 'For each node, search every child list for it; the node nobody lists is the root. O(n²) time, O(1) memory.',
    optimal: 'Add every node\'s value and subtract every child\'s value; what remains is the root\'s value. O(n) time and O(1) memory (the set-of-children method is O(n) time but O(n) memory). In the original, one more scan returns the node with that value.',
    edgeCases: ['A single node: it is the root.', 'The root may be listed last, first or anywhere in between.', 'A chain (each node has one child): only the top node is never listed as a child.', 'Leaves have empty child lists and only add their value.'],
    mistakes: ['Assuming the first row is the root.', 'Deciding while still collecting children: a node\'s parent may appear later in the list.', 'Using the sum trick when values may repeat (here they are distinct, so it is safe).', 'Returning the count or position instead of the value.'],
    hints: ['How many times does each non-root value appear in the whole input?', 'Which operation cancels a value that appears twice: adding then subtracting, or XOR?'],
    interview: 'Give the O(n) set solution first, then answer the follow-up (constant space) with the sum or XOR trick, noting it relies on distinct values. In the object version, mention that a final scan finds the node whose value equals the result.',
  },
  examples: [
    { name: 'Root in the middle of the list', raw: { rows: '3: 5\n8: 3 11 2\n5\n2: 7\n11\n7' }, why: 'The root 8 is on the second line; each other value appears once as a node and once as a child.' },
    { name: 'Single node', raw: { rows: '42' }, why: 'The smallest tree: the only node is the root.' },
    { name: 'Chain listed bottom-up', raw: { rows: '1:\n2: 1\n3: 2\n4: 3' }, why: 'A skewed tree with the root on the last line, so the first row is not the answer.' },
    { name: 'Root first', raw: { rows: '10: 20 30\n30\n20' }, why: 'The root happens to come first; the methods must still check every node.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_NODES);
    const pool = Array.from({ length: 60 }, (_, k) => k + 1);
    for (let k = pool.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = pool[k] as number;
      pool[k] = pool[j] as number;
      pool[j] = t;
    }
    const vals = pool.slice(0, n);
    const kids: number[][] = vals.map(() => []);
    const chain = rand() < 0.2;
    for (let k = 1; k < n; k++) kids[chain ? k - 1 : randInt(rand, 0, k - 1)]?.push(vals[k] as number);
    const order = vals.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      const t = order[k] as number;
      order[k] = order[j] as number;
      order[j] = t;
    }
    return { rows: order.map((k) => ((kids[k] ?? []).length === 0 ? S(vals[k] ?? 1) : `${S(vals[k] ?? 1)}: ${(kids[k] ?? []).join(' ')}`)).join('\n') };
  },
});
