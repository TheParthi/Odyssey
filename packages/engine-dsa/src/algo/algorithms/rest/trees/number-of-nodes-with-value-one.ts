import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly n: number;
  readonly queries: ReadonlyArray<number>;
}

const MAX_N = 12;
const MAX_Q = 8;

const header = solveNote(
  'returns how many nodes hold the value 1 after every query has flipped its subtree',
  'n and queries',
  'A plain function over arrays indexed by label fits a tree whose shape is fixed by arithmetic.',
  'Range toggles on a hierarchy, such as switching whole departments on and off in an org tree.',
);

function picture(v: Vars, input: In): Viz {
  const nodes = Array.from({ length: input.n }, (_, i) => {
    const id = i + 1;
    return { id, value: id, left: 2 * id <= input.n ? 2 * id : null, right: 2 * id + 1 <= input.n ? 2 * id + 1 : null };
  });
  const bits = nums(v['bit']);
  const lit = bits.flatMap((b, i) => (b === 1 && i >= 1 ? [i] : []));
  const at = v['v'];
  const q = v['q'];
  const current = typeof at === 'number' && at >= 1 && at <= input.n ? at : typeof q === 'number' ? q : null;
  const output: number[][] = [[...input.queries]];
  const odd = v['odd'];
  if (Array.isArray(odd)) output.push(nums(odd).slice(1));
  const count = v['count'];
  if (typeof count === 'number') output.push([count]);
  return { kind: 'tree', nodes, root: 1, current, visited: lit, queue: [], output };
}

export const numberOfNodesWithValueOne = problem<In, number>({
  id: 'number-of-nodes-with-value-one',
  title: 'Number of Nodes With Value One',
  source: restCredit(654, 'Number of Nodes With Value One', [
    tufPage('number-of-nodes-with-value-one', 'Number of Nodes With Value One'),
    doocs(2445, 'Number of Nodes With Value One'),
    leetcode('number-of-nodes-with-value-one', 2445, 'Number of Nodes With Value One'),
  ]),
  family: 'tree',
  catalogueIds: ['t0654'],
  fields: [
    { name: 'n', label: 'Number of nodes n', hint: `A whole number from 1 to ${S(MAX_N)}. Node v's parent is node floor(v / 2); node 1 is the root.` },
    { name: 'queries', label: 'Queries', hint: `1 to ${S(MAX_Q)} node labels from 1 to n, e.g. 3, 1, 3. Each flips every value in that node's subtree.` },
  ],
  limits: `n is 1–${S(MAX_N)} and there are 1–${S(MAX_Q)} queries, each a label from 1 to n. (The original allows n and the number of queries up to 10⁵; small sizes keep every flip visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const qs = intList(raw['queries'], 'queries', { min: 1, max: MAX_Q, lo: 1, hi: MAX_N });
    if (!qs.ok) return qs;
    const bad = qs.input.find((x) => x > n.input);
    if (bad !== undefined) return err('queries', `${S(bad)} is not a node: labels run from 1 to n = ${S(n.input)}.`);
    return { ok: true, input: { n: n.input, queries: qs.input } };
  },
  oracle({ n, queries }) {
    let ones = 0;
    for (let node = 1; node <= n; node++) {
      let flips = 0;
      for (const q of queries) {
        let x = node;
        while (x > q) x = Math.floor(x / 2);
        if (x === q) flips++;
      }
      if (flips % 2 === 1) ones++;
    }
    return ones;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Flip every node of every queried subtree',
    idea: 'Keep a 0/1 value per node and do exactly what each query says: walk the subtree of the queried node (its children are 2v and 2v + 1) and flip every value there. At the end, add up the values. Simple, but a query near the root touches almost every node.',
    watch: ['q', 'v', 'bit', 'count'],
    listing: `function solve({ n, queries }) {
  const bit = new Array(n + 1).fill(0);
  function flip(v) {
    if (v > n) {
      return;
    }
    bit[v] = 1 - bit[v];
    flip(2 * v);
    flip(2 * v + 1);
  }
  for (const q of queries) {
    flip(q);
  }
  let count = 0;
  for (let v = 1; v <= n; v++) {
    count += bit[v];
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates one value per node, all 0.', 'Every node starts at 0 and only flips change it.', 'Index v holds node v\'s value; index 0 is unused so labels match positions.', 'Shifting every label down by one saves a slot but makes the arithmetic harder to read.', 'Storing a complete binary tree in an array by label.'),
      N(3, 'Declares flip, which toggles node v and everything below it.', 'A query affects the whole subtree, not just one node.', 'Node v\'s children are 2v and 2v + 1, so no pointers are needed.', 'An explicit stack would do the same without recursion.', 'Walking a heap-shaped tree by arithmetic.'),
      N(4, 'Checks whether label v is past the last node.', 'Labels above n do not exist, so there is nothing to flip.', 'A comparison with n.', 'Checking each child before the call would need two tests.', 'The base case of a recursion on implicit children.'),
      N(5, 'Stops this call at a missing node.', 'There is no value here to flip.', 'A bare return to the caller.', 'Returning a count of flips is not needed.', 'Ending a recursion branch early.'),
      N(7, 'Flips this node\'s value.', 'The query toggles every value in the subtree, including its own root.', '1 - x turns 0 into 1 and 1 into 0.', 'bit[v] ^= 1 is the bitwise way to write the same toggle.', 'Toggling a 0/1 flag.'),
      N(8, 'Flips the left child\'s subtree.', 'Every node below v must be toggled as well.', 'The left child of v has label 2v.', 'A loop over a stack of labels would avoid the recursion.', 'Visiting implicit children.'),
      N(9, 'Flips the right child\'s subtree.', 'The right side of the subtree is toggled too.', 'The right child of v has label 2v + 1.', 'Skipping it would leave half the subtree unflipped.', 'Visiting implicit children.'),
      N(11, 'Takes each query in order.', 'Each query toggles one subtree, and all of them apply.', 'q is the label whose subtree is flipped.', 'The order does not matter for the final values, since toggles commute.', 'Applying a list of updates one by one.'),
      N(12, 'Flips the whole subtree of q.', 'This is the direct simulation of the query.', 'One call toggles every node below q.', 'Counting toggles instead and applying them later is the faster approach.', 'Simulating an update literally.'),
      N(14, 'Starts the count of 1s at zero.', 'The answer is how many nodes end up at 1.', 'A running sum that the loop below grows.', 'Using reduce on the array does the same in one line.', 'Counting set flags.'),
      N(15, 'Goes through every node label.', 'Each node\'s final value must be checked.', 'Labels run from 1 to n.', 'Starting at 0 would add the unused slot, which is always 0 anyway.', 'Scanning all positions of an array.'),
      N(16, 'Adds this node\'s value to the count.', 'A value of 1 adds one; a value of 0 adds nothing.', 'Adding the 0/1 value counts the 1s.', 'An if test and count++ say the same thing more slowly.', 'Summing flags to count them.'),
      N(18, 'Returns the number of nodes holding 1.', 'Every query has been applied and every node counted.', 'A plain return of the running sum.', 'Returning the whole bit array would give more than was asked.', 'Reporting a final count.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n)', reason: 'Each of the m queries may flip up to n nodes when it names a node near the root. The value array holds n entries and the recursion is O(log n) deep because the tree is balanced.' },
  },
  optimal: {
    name: 'Count toggles per node, then push them down once',
    idea: 'Two flips of the same subtree cancel, so only the parity of each label\'s query count matters. A node ends at 1 when an odd number of toggles hit it, and the toggles that hit it are exactly those on itself and its ancestors. Going through labels in increasing order visits every parent before its children, so each node\'s value is its parent\'s value XOR its own toggle.',
    watch: ['q', 'odd', 'v', 'above', 'bit', 'count'],
    listing: `function solve({ n, queries }) {
  const odd = new Array(n + 1).fill(0);
  for (const q of queries) {
    odd[q] ^= 1;
  }
  const bit = new Array(n + 1).fill(0);
  let count = 0;
  for (let v = 1; v <= n; v++) {
    const above = v === 1 ? 0 : bit[Math.floor(v / 2)];
    bit[v] = above ^ odd[v];
    count += bit[v];
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates one toggle flag per label, all 0.', 'Only whether a label was queried an odd number of times matters.', 'Index v is label v; index 0 is unused.', 'Counting the full number of queries per label works too, then taking it mod 2.', 'Reducing repeated toggles to their parity.'),
      N(3, 'Takes each query label.', 'Every query adds one toggle to its label.', 'q is a label from 1 to n.', 'Sorting the queries first is not needed.', 'Recording updates without applying them yet.'),
      N(4, 'Toggles the flag for label q.', 'A second query on the same label cancels the first.', '^= 1 flips 0 to 1 and 1 to 0.', 'odd[q] = 1 - odd[q] is the same toggle.', 'Lazy updates: record now, apply later.'),
      N(6, 'Creates the final value of every node, all 0.', 'Values are filled in from the root downward.', 'bit[v] will hold node v\'s value after all queries.', 'Writing into odd itself would save memory but mix two meanings.', 'A result array filled top down.'),
      N(7, 'Starts the count of 1s at zero.', 'The answer is the number of nodes that end at 1.', 'A running sum updated in the loop.', 'Summing bit at the end is the same work.', 'Counting set flags.'),
      N(8, 'Goes through labels from the root down.', 'A parent\'s label is always smaller than its children\'s, so it is finished first.', 'Labels 1 to n in increasing order.', 'A breadth-first walk gives the same parent-first order with more code.', 'Top-down propagation in a heap-shaped tree.'),
      N(9, 'Reads the value carried down from the parent.', 'The parent\'s value already counts every toggle on the parent and above.', 'The root has no parent, so it starts from 0; others read bit[floor(v / 2)].', 'Walking all the way up for every node is the O(n log n) way.', 'Reusing a parent\'s finished result.'),
      N(10, 'Sets this node\'s value from its parent and its own toggle.', 'A toggle on v itself flips v and everything below; XOR adds it in.', 'XOR of two 0/1 values is 1 when exactly one of them is 1.', 'Adding the counts and taking mod 2 gives the same parity.', 'Combining parities with XOR.'),
      N(11, 'Adds this node\'s value to the count.', 'Nodes at 1 are what the problem asks to count.', 'Adding 0 or 1 to the running sum.', 'An if test before count++ says the same thing.', 'Summing flags to count them.'),
      N(13, 'Returns the number of nodes holding 1.', 'Every node\'s final value has been worked out once.', 'A plain return of the running sum.', 'Returning the bit array would give more than was asked.', 'Reporting a final count.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'One pass over the m queries records toggles and one pass over the n labels pushes them down; each step is constant work. Two arrays of n + 1 entries are used.' },
  },
  teaching: {
    statement: 'Picture a tree with nodes labelled 1 to n where node v\'s parent is node floor(v / 2), so node 1 is the root, node 2 and 3 are its children, and so on. Every node starts with the value 0. Each query names a node; it flips the value of that node and of every node in its subtree (0 becomes 1 and 1 becomes 0). After all queries, return how many nodes hold the value 1.',
    inputFormat: 'n: the number of nodes. queries: the node labels to flip, in order, each between 1 and n.',
    outputFormat: 'One whole number: how many nodes have value 1 after every query has been applied.',
    intuition: 'A node\'s final value only depends on how many of the queries landed on it or on one of its ancestors, and only whether that number is odd. Repeated queries on one label cancel in pairs, and a parent\'s parity can be handed down to its children in one top-down pass.',
    bruteForce: 'Simulate: for each query walk its subtree (children 2v and 2v + 1) and flip every value, then count the 1s. O(n·m) time, since a query on the root touches every node.',
    optimal: 'Record each label\'s toggle parity, then go through labels in increasing order and set bit[v] = bit[parent] XOR toggle[v], counting the 1s on the way. O(n + m) time, O(n) memory.',
    edgeCases: [
      'n = 1 with one query on node 1: the single node ends at 1.',
      'The same label queried twice: the two flips cancel.',
      'A query on a leaf flips only that one node.',
      'A query on the root flips every node.',
    ],
    mistakes: [
      'Flipping only the queried node instead of its whole subtree.',
      'Building real node objects and pointers when the labels already give the shape.',
      'Going through labels in an order that reaches a child before its parent.',
    ],
    hints: ['Does the order of the queries matter? What happens when one label is queried twice?', 'Which queries can change the value of a given node v?'],
    interview: 'Mention right away that the tree is heap-shaped, so labels give the children. Start from the simulation, point out that toggles only matter by parity, and finish with the single top-down XOR pass.',
  },
  examples: [
    { name: 'Subtree then whole tree', raw: { n: '7', queries: '2, 1' }, why: 'Node 2\'s subtree {2, 4, 5} is flipped twice and ends at 0; nodes 1, 3, 6 and 7 are flipped once, so the answer is 4.' },
    { name: 'A repeated query cancels', raw: { n: '9', queries: '3, 3, 4' }, why: 'The two queries on 3 cancel; the query on 4 flips 4, 8 and 9, so the answer is 3.' },
    { name: 'Overlapping subtrees', raw: { n: '10', queries: '5, 2, 6' }, why: 'Nodes 5 and 10 are hit by both the query on 5 and the one on 2 and end at 0; 2, 4, 8, 9 and 6 end at 1, so 5.' },
    { name: 'One node', raw: { n: '1', queries: '1' }, why: 'The smallest case: the root is flipped once and is the only node with value 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 9);
    const m = randInt(rand, 1, 6);
    const qs = Array.from({ length: m }, () => randInt(rand, 1, n));
    return { n: S(n), queries: qs.join(', ') };
  },
});
