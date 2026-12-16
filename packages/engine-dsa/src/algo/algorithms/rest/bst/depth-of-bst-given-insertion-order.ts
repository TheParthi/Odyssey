import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly order: number[];
}

const MAX = 9;

/** The insertion order, with k on the value being inserted. */
function picture(v: Vars, input: In): Viz {
  const k = v['k'];
  const marks: Record<string, number> = {};
  if (typeof k === 'number' && k >= 0 && k < input.order.length) marks['k'] = k;
  return arrayViz(input.order, { marks, highlight: Object.values(marks) });
}

const header = solveNote(
  'returns the depth of the BST built by inserting the values of order one by one, the depth being the number of nodes on the longest root-to-leaf path',
  'order (a permutation of 1 to n, in insertion order)',
  'A plain function; the brute force declares its own node class inside it.',
  'Predicting how tall an unbalanced search tree grows from the order keys arrive in.',
);

const bruteApproach = {
  name: 'Build the tree and measure each insert',
  idea: 'Actually insert the values one by one into a BST, counting how many levels each new value walks down before it finds its empty spot. The deepest landing spot is the answer. Each insert walks a path as long as the current height, so sorted input (a chain) costs about n² / 2 steps.',
  watch: ['k', 'root.val', 'cur.val', 'd', 'best'],
  listing: `function solve({ order }) {
  class Node {
    constructor(val) {
      this.val = val;
      this.left = null;
      this.right = null;
    }
  }
  const root = new Node(order[0]);
  let best = 1;
  let cur = root;
  let d = 1;
  for (let k = 1; k < order.length; k++) {
    cur = root;
    d = 1;
    while (true) {
      d++;
      if (order[k] < cur.val) {
        if (cur.left === null) {
          cur.left = new Node(order[k]);
          break;
        }
        cur = cur.left;
      } else {
        if (cur.right === null) {
          cur.right = new Node(order[k]);
          break;
        }
        cur = cur.right;
      }
    }
    best = Math.max(best, d);
  }
  return best;
}`,
  notes: [
    header,
    N(2, 'Declares the Node class for the tree being built.', 'This version builds the real tree to measure it.', 'The class body holds only the constructor; fields are set there.', 'Plain object literals would work too; a class names the shape.', 'Any code that creates tree nodes.'),
    N(3, 'Runs when a new node is created, with its value.', 'Each inserted value needs its own node.', 'new Node(value) calls it once per insert.', 'A factory function returning an object is the same idea.', 'Constructing a data record.'),
    N(4, 'Stores the node\'s value.', 'Later inserts compare against it to choose a side.', 'An assignment to a field of this.', 'Nothing else about the node is needed here.', 'Initialising object fields.'),
    N(5, 'Starts with no left child.', 'A new node is always a leaf.', 'null marks the empty slot.', 'undefined would also mean empty; null is clearer.', 'Initialising a tree node.'),
    N(6, 'Starts with no right child.', 'A new node is always a leaf.', 'null marks the empty slot.', 'Setting both in one line breaks the one-statement rule.', 'Initialising a tree node.'),
    N(9, 'Makes the first value the root.', 'The first inserted value always becomes the root.', 'new Node with order[0].', 'Starting from an empty tree adds a special case to every insert.', 'Starting a BST from its first key.'),
    N(10, 'Starts best at 1, the depth of the root alone.', 'With one value the tree has one level.', 'A running maximum of landing depths.', 'Starting at 0 would be wrong for a single value.', 'A running maximum.'),
    N(11, 'Declares cur, the node the insert is standing on.', 'Declared before the loop so the panel keeps it in view.', 'Reset to the root for every insert.', 'A const inside the loop would vanish between passes.', 'Loop variables shown across passes.'),
    N(12, 'Declares d, the depth of the spot being looked at.', 'The landing depth is what the answer is made of.', 'Reset to 1 for every insert.', 'Computing the depth afterwards would need another walk.', 'Counting levels while walking down.'),
    N(13, 'Takes each later value in insertion order, by index k.', 'Each value lands where the tree at that moment sends it.', 'k runs from 1 to the last index; index 0 is the root.', 'Sorting the values first would build a different tree.', 'Replaying a sequence of inserts.'),
    N(14, 'Puts cur back on the root.', 'Every insert starts at the top.', 'An assignment of the root node.', 'Remembering the last landing spot would not help the next value.', 'Starting a walk down a BST.'),
    N(15, 'Resets d to the root\'s depth, 1.', 'The walk starts on level 1.', 'An assignment of 1.', 'Counting from 0 would make every depth one short.', 'Counting levels while walking down.'),
    N(16, 'Walks down until the value finds an empty spot.', 'The loop ends with a break when the child slot is empty.', 'while (true) runs until a break.', 'A recursive insert would return the depth instead.', 'Walking down a BST to insert.'),
    N(17, 'Counts one more level for the child spot being examined.', 'The new value will sit one level below cur.', 'd grows by one before choosing a side.', 'Counting after moving would need the count at two places.', 'Counting levels while walking down.'),
    N(18, 'Checks whether the value goes left of cur.', 'Smaller values go left in a BST.', 'A single comparison of numbers.', 'Values are distinct, so equality never happens.', 'Choosing a side in a BST.'),
    N(19, 'Checks whether cur\'s left slot is empty.', 'An empty slot is where the value lands.', 'A null test on cur.left.', 'Testing after moving would need to remember the parent.', 'Finding the landing spot.'),
    N(20, 'Places the value as cur\'s left child.', 'The tree must hold it for the inserts that follow.', 'A new Node linked into the left slot.', 'Only counting, without linking, would leave the tree wrong for later values.', 'Linking a new leaf.'),
    N(21, 'Stops walking: the value has landed.', 'd now holds its depth.', 'break leaves the while loop.', 'A flag tested by the loop condition would do the same.', 'Ending a search loop.'),
    N(23, 'Moves cur to its left child.', 'The value continues down the left side.', 'Follows the left link.', 'Following the right link would break the BST order.', 'Walking down a BST.'),
    N(25, 'Checks whether cur\'s right slot is empty.', 'An empty slot is where the value lands.', 'A null test on cur.right.', 'The mirror of the left-side test.', 'Finding the landing spot.'),
    N(26, 'Places the value as cur\'s right child.', 'The tree must hold it for the inserts that follow.', 'A new Node linked into the right slot.', 'Only counting would leave the tree wrong for later values.', 'Linking a new leaf.'),
    N(27, 'Stops walking: the value has landed.', 'd now holds its depth.', 'break leaves the while loop.', 'Returning here would skip the remaining values.', 'Ending a search loop.'),
    N(29, 'Moves cur to its right child.', 'The value continues down the right side.', 'Follows the right link.', 'Following the left link would break the BST order.', 'Walking down a BST.'),
    N(32, 'Keeps the deepest landing depth so far.', 'The tree\'s depth is the deepest node\'s depth.', 'Math.max of best and d.', 'Measuring the finished tree afterwards needs another walk.', 'Updating a running maximum.'),
    N(34, 'Returns the depth of the finished tree.', 'Every value has been inserted and measured.', 'best is at least 1.', 'Returning the tree would answer a different question.', 'The end of a simulation.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each insert walks down a path as long as the current height, up to n for sorted input, so n inserts cost up to n² / 2 steps; the tree holds n nodes.' },
};

export const depthOfBstGivenInsertionOrder = problem<In, number>({
  id: 'depth-of-bst-given-insertion-order',
  title: 'Depth of BST Given Insertion Order',
  source: restCredit(808, 'Depth of BST Given Insertion Order', [
    tufPage('depth-of-bst-given-insertion-order', 'Depth of BST Given Insertion Order'),
    doocs(1902, 'Depth of BST Given Insertion Order'),
    leetcode('depth-of-bst-given-insertion-order', 1902, 'Depth of BST Given Insertion Order'),
  ]),
  family: 'tree',
  catalogueIds: ['t0808'],
  fields: [{ name: 'order', label: 'Insertion order', hint: `Each whole number from 1 to n exactly once, separated by commas, n from 1 to ${S(MAX)}: 3, 1, 2.` }],
  limits: `n from 1 to ${S(MAX)}; order is a permutation of 1 to n. (The original allows n up to 100,000, where the O(n²) simulation is too slow; nine keep every step visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['order'], 'order', { min: 1, max: MAX, lo: 1, hi: MAX });
    if (!a.ok) return a;
    const n = a.input.length;
    const seen = new Set<number>();
    for (const x of a.input) {
      if (x > n) return err('order', `${S(x)} is larger than n = ${S(n)}; the order must use each of 1 to ${S(n)} once.`);
      if (seen.has(x)) return err('order', `${S(x)} appears twice; the order must use each of 1 to ${S(n)} once.`);
      seen.add(x);
    }
    return { ok: true, input: { order: a.input } };
  },
  oracle({ order }) {
    const height = (seq: ReadonlyArray<number>): number => {
      const first = seq[0];
      if (first === undefined) return 0;
      return 1 + Math.max(height(seq.filter((x) => x < first)), height(seq.filter((x) => x > first)));
    };
    return height(order);
  },
  format: (o) => S(o),
  pic: picture,
  brute: bruteApproach,
  optimal: {
    name: 'Neighbours from a backwards linked list, then depth = 1 + deeper neighbour',
    idea: 'A new value always lands as a child of its closest smaller or closest larger value among those already inserted, whichever is deeper, so its depth is 1 + the larger of their depths. To find those two neighbours fast, link 1..n (with sentinels 0 and n + 1) as a doubly linked list and delete values in reverse insertion order: when a value is deleted, its list neighbours are exactly the closest values inserted before it. Two linear passes, O(n).',
    watch: ['n', 'v', 'k', 'x', 'left', 'right', 'below', 'above', 'depth', 'best'],
    pic(v: Vars, input: In): Viz {
      const depth = nums(v['depth']);
      const x = v['x'];
      if (depth.length > 0) {
        const marks: Record<string, number> = {};
        if (typeof x === 'number') marks['x'] = x;
        return arrayViz(depth, { marks, highlight: Object.values(marks) });
      }
      return picture(v, input);
    },
    listing: `function solve({ order }) {
  const n = order.length;
  const left = [];
  const right = [];
  for (let v = 0; v <= n + 1; v++) {
    left.push(v - 1);
    right.push(v + 1);
  }
  const below = new Array(n + 2).fill(0);
  const above = new Array(n + 2).fill(0);
  let x = 0;
  for (let k = n - 1; k >= 0; k--) {
    x = order[k];
    below[x] = left[x];
    above[x] = right[x];
    right[left[x]] = right[x];
    left[right[x]] = left[x];
  }
  const depth = new Array(n + 2).fill(0);
  let best = 0;
  for (let k = 0; k < n; k++) {
    x = order[k];
    depth[x] = Math.max(depth[below[x]], depth[above[x]]) + 1;
    best = Math.max(best, depth[x]);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores n, the number of values.', 'The values are exactly 1 to n, so arrays indexed by value need n + 2 slots.', 'The length of order.', 'Reading order.length everywhere works but repeats itself.', 'Sizing arrays indexed by value.'),
      N(3, 'Starts left, where left[v] is the value just below v in the list.', 'The list will lose values one by one, so its links must be editable.', 'An array indexed by value, filled below.', 'Real node objects with prev/next links do the same with more code.', 'A doubly linked list stored in arrays.'),
      N(4, 'Starts right, where right[v] is the value just above v in the list.', 'Deleting a value needs both of its links.', 'An array indexed by value, filled below.', 'A sorted array with splice would cost O(n) per deletion.', 'A doubly linked list stored in arrays.'),
      N(5, 'Visits every value 0 to n + 1, as v.', '0 and n + 1 are sentinels that stand for "no smaller value" and "no larger value".', 'v runs over all n + 2 slots.', 'Without sentinels every edge case needs its own test.', 'Initialising a linked list with sentinels.'),
      N(6, 'Links v to the value below it.', 'At first every value is present, so the neighbour below is v - 1.', 'push appends at index v.', 'Array.from with a callback would build the same list in one line.', 'Initialising a linked list.'),
      N(7, 'Links v to the value above it.', 'At first the neighbour above is v + 1.', 'push appends at index v.', 'Computing v + 1 on demand would not survive deletions.', 'Initialising a linked list.'),
      N(9, 'Starts below, the closest smaller value inserted earlier, per value.', 'The new node\'s parent is one of its two neighbours.', 'An array of n + 2 zeros indexed by value; 0 is the "none" sentinel.', 'An ordered set queried at insert time gives the same in O(log n).', 'Recording neighbour lookups.'),
      N(10, 'Starts above, the closest larger value inserted earlier, per value.', 'The other candidate parent.', 'An array of n + 2 zeros indexed by value.', 'n + 1 could be stored instead of 0; both sentinels have depth 0.', 'Recording neighbour lookups.'),
      N(11, 'Declares x, the value being handled.', 'Declared before the loops so the panel keeps it in view.', 'Set from order on every pass of both loops.', 'A const inside each loop would vanish between passes.', 'Loop variables shown across passes.'),
      N(12, 'Goes through the insertion order backwards, by index k.', 'Undoing inserts from last to first leaves, at each step, exactly the values inserted earlier.', 'k runs from n - 1 down to 0.', 'Going forwards would need insertions into a sorted structure.', 'Answering "closest earlier" questions offline, in reverse.'),
      N(13, 'Takes the value inserted at step k, as x.', 'It is the most recent value still in the list.', 'A read from order.', 'Indexing order everywhere would repeat the read.', 'Naming the current item.'),
      N(14, 'Records x\'s neighbour below as its closest smaller earlier value.', 'Every value still in the list besides x was inserted before x.', 'Copies left[x] into below[x].', 'Scanning earlier values for the closest one costs O(n) each.', 'Reading a neighbour in a linked list.'),
      N(15, 'Records x\'s neighbour above as its closest larger earlier value.', 'The same reasoning on the other side.', 'Copies right[x] into above[x].', 'The mirror of the line above.', 'Reading a neighbour in a linked list.'),
      N(16, 'Makes x\'s lower neighbour skip over x.', 'x is removed, so values inserted earlier see past it.', 'right of the lower neighbour now points at x\'s upper neighbour.', 'Marking x as deleted and scanning past it would be slower.', 'Deleting from a doubly linked list.'),
      N(17, 'Makes x\'s upper neighbour skip over x.', 'Both links around x must close the gap.', 'left of the upper neighbour now points at x\'s lower neighbour.', 'Updating only one side would leave the list inconsistent.', 'Deleting from a doubly linked list.'),
      N(19, 'Starts depth, the depth of each value\'s node, 0 for the sentinels.', 'A value with no smaller or larger earlier value gets 0 from that side.', 'An array of n + 2 zeros indexed by value.', 'Storing depth in a map keyed by value works the same.', 'Dynamic programming over insertion order.'),
      N(20, 'Starts best at 0, the deepest depth so far.', 'The answer is the largest depth of any node.', 'A running maximum.', 'Taking Math.max over depth at the end would also work.', 'A running maximum.'),
      N(21, 'Goes through the insertion order forwards, by index k.', 'A value\'s depth needs its neighbours\' depths, and they were inserted earlier.', 'k runs from 0 to n - 1.', 'Going backwards would read depths not yet known.', 'Filling a table in dependency order.'),
      N(22, 'Takes the value inserted at step k, as x.', 'Its depth is decided now.', 'A read from order.', 'Indexing order everywhere would repeat the read.', 'Naming the current item.'),
      N(23, 'Sets x\'s depth to one more than its deeper neighbour.', 'x hangs under whichever neighbour was inserted later, and that one is the deeper.', 'Math.max of the two neighbours\' depths, plus one.', 'Walking down the tree to find the spot is the brute force.', 'Dynamic programming from neighbours.'),
      N(24, 'Keeps the deepest depth seen so far.', 'The tree\'s depth is its deepest node\'s depth.', 'Math.max of best and depth[x].', 'Measuring the tree afterwards would need it built.', 'Updating a running maximum.'),
      N(26, 'Returns the depth of the tree.', 'Every value\'s depth is known.', 'best is at least 1 because n is at least 1.', 'Returning the depth array would answer a different question.', 'Returning an aggregate.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over order, each doing constant work per value with array links; four arrays of n + 2 entries.' },
  },
  teaching: {
    statement: 'The numbers 1 to n are inserted one at a time, in the given order, into an initially empty binary search tree, with no rebalancing. Return the depth of the finished tree, counted as the number of nodes on the longest path from the root down to a leaf.',
    inputFormat: 'order: each of 1 to n exactly once, separated by commas, in insertion order; n from 1 to 9.',
    outputFormat: 'One whole number: the number of nodes on the longest root-to-leaf path of the tree.',
    intuition: 'When x is inserted, its path down the tree is squeezed between its closest smaller and closest larger values already present, and it ends up as a child of one of them: the one that is deeper (the one inserted later). So depth(x) = 1 + max(depth of closest smaller earlier, depth of closest larger earlier). Finding those neighbours is the only hard part.',
    bruteForce: 'Insert every value into a real BST and count the levels walked: O(n²) for sorted input.',
    optimal: 'Find each value\'s closest earlier neighbours by deleting from a 0..n+1 doubly linked list in reverse insertion order, then fill depths forwards: O(n). An ordered set (TreeMap) queried during forward inserts gives O(n log n) and is the usual answer in Java or C++.',
    edgeCases: [
      'n = 1 → depth 1.',
      'Increasing or decreasing order → a chain, depth n.',
      'With n up to 100,000 in the original, the O(n²) simulation is too slow and the recursion of a naive insert can overflow.',
      'A value with no smaller earlier value uses the sentinel 0, whose depth is 0.',
    ],
    mistakes: [
      'Counting edges instead of nodes, so every answer is one short.',
      'Taking the depth of the nearer neighbour by value instead of the deeper one.',
      'Looking up neighbours among all values instead of only those inserted earlier.',
      'Simulating the inserts on the full limits, which is O(n²) on sorted input.',
    ],
    hints: [
      'When x is inserted, which two values already in the tree is its path squeezed between?',
      'Of those two, which one is x\'s parent, and how does that give x\'s depth?',
    ],
    interview: 'Start with the simulation and its O(n²) worst case. Then state the neighbour fact and its proof (the later-inserted neighbour lies in the subtree of the earlier one), and give the ordered-set solution in O(n log n). Mention the offline reverse linked-list trick as an O(n) alternative.',
  },
  examples: [
    { name: 'Balanced order', raw: { order: '4, 2, 6, 1, 3, 5, 7' }, why: 'Each value splits what is left evenly, so seven values fit in three levels.' },
    { name: 'Single value', raw: { order: '1' }, why: 'The smallest case, n = 1: the root alone has depth 1.' },
    { name: 'Decreasing order', raw: { order: '5, 4, 3, 2, 1' }, why: 'Every value goes left of the previous one: a chain of depth 5, the worst case for the simulation.' },
    { name: 'Mixed order', raw: { order: '3, 1, 2, 5, 4, 6' }, why: '2 hangs under 1 and 4, 6 under 5, so the depth is 3; 2\'s closest earlier values are 1 and 3, and 1 is the deeper.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const order = Array.from({ length: n }, (_, i) => i + 1);
    const shape = rand();
    if (shape < 0.1) order.reverse();
    else if (shape >= 0.2) {
      for (let i = n - 1; i > 0; i--) {
        const j = randInt(rand, 0, i);
        const t = order[i] ?? 0;
        order[i] = order[j] ?? 0;
        order[j] = t;
      }
    }
    return { order: order.join(', ') };
  },
});
