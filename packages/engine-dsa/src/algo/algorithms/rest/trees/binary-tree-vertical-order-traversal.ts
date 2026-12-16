import type { Parsed, Viz } from '../../../types.js';
import { parseTree, randomTree, type Level } from '../../tree/kit.js';
import { N, S, doocs, leetcode, problem, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

/** A node as the listing sees it; `id` is its level-order position, used only by the picture. */
interface Node {
  val: number;
  left: Node | null;
  right: Node | null;
  id: number;
}

interface Shape {
  readonly id: number;
  readonly value: number;
  readonly left: number | null;
  readonly right: number | null;
}

interface In {
  readonly root: Node | null;
  readonly shape: ReadonlyArray<Shape>;
}

const MAX_NODES = 9;

/** Real nodes (with level-order ids) and their shape from a level array. */
function build(level: Level): In {
  const slots = level.map((v): Node | null => (v === null ? null : { val: v, left: null, right: null, id: 0 }));
  let k = 1;
  for (let i = 0; i < slots.length && k < slots.length; i++) {
    const n = slots[i];
    if (n === null || n === undefined) continue;
    n.left = slots[k] ?? null;
    n.right = slots[k + 1] ?? null;
    k += 2;
  }
  const nodes = slots.filter((n): n is Node => n !== null);
  nodes.forEach((n, i) => {
    n.id = i;
  });
  const shape = nodes.map((n) => ({ id: n.id, value: n.val, left: n.left === null ? null : n.left.id, right: n.right === null ? null : n.right.id }));
  return { root: slots[0] ?? null, shape };
}

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);
const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i);

function picture(v: Vars, input: In): Viz {
  const id = v['node.id'];
  let output: number[][] = [];
  if (Array.isArray(v['out'])) output = v['out'].map(nums);
  else if (v['cols'] instanceof Map) output = [...(v['cols'] as Map<unknown, unknown>)].sort((x, y) => Number(x[0]) - Number(y[0])).map((e) => nums(e[1]));
  const head = v['head'];
  const len = v['queue.length'];
  const bfs = typeof head === 'number' && typeof len === 'number';
  return {
    kind: 'tree',
    nodes: input.shape.map((s) => ({ ...s })),
    root: input.shape.length === 0 ? null : 0,
    current: typeof id === 'number' ? id : null,
    visited: bfs ? range(0, head - 1) : [],
    queue: bfs ? range(head, len) : [],
    output,
  };
}

const header = solveNote(
  'returns the tree\'s values column by column, from the leftmost column to the rightmost',
  'root (the tree\'s top node, or null for an empty tree)',
  'A plain function is enough; the nodes are plain objects with val, left and right.',
  'Drawing a tree on a grid, and any task that groups tree nodes by horizontal position.',
);

export const binaryTreeVerticalOrderTraversal = problem<In, number[][]>({
  id: 'binary-tree-vertical-order-traversal',
  title: 'Binary Tree Vertical Order Traversal',
  source: restCredit(332, 'Binary Tree Vertical Order Traversal', [
    tufPage('binary-tree-vertical-order-traversal', 'Binary Tree Vertical Order Traversal'),
    doocs(314, 'Binary Tree Vertical Order Traversal'),
    leetcode('binary-tree-vertical-order-traversal', 314, 'Binary Tree Vertical Order Traversal'),
  ]),
  family: 'tree',
  catalogueIds: ['t0332'],
  fields: [
    {
      name: 'tree',
      label: 'Tree, level by level',
      hint: `Values row by row, null (or #) for a missing child: 3, 8, 5, 6, 1. Write null for an empty tree. Up to ${S(MAX_NODES)} nodes, each from -99 to 99.`,
    },
  ],
  limits: `0–${S(MAX_NODES)} nodes, values -99 to 99. (The original allows up to 100 nodes with values -100 to 100; nine keep every column readable.)`,
  parse(raw): Parsed<In> {
    const t = parseTree(raw, { min: 0, max: MAX_NODES });
    if (!t.ok) return t;
    return { ok: true, input: build(t.input) };
  },
  oracle({ shape }) {
    if (shape.length === 0) return [];
    const col = new Map<number, number>([[0, 0]]);
    for (const s of shape) {
      const c = col.get(s.id) ?? 0;
      if (s.left !== null) col.set(s.left, c - 1);
      if (s.right !== null) col.set(s.right, c + 1);
    }
    const keys = [...new Set(col.values())].sort((a, b) => a - b);
    return keys.map((k) => shape.filter((s) => col.get(s.id) === k).map((s) => s.value));
  },
  format: (o) => `[${o.map((c) => `[${c.join(', ')}]`).join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Record every node\'s cell, then sort',
    idea: 'Walk the tree depth first and write down, for every node, its column, its row, the order it was met and its value. Sort those records by column, then row, then visiting order, and cut the sorted list into groups wherever the column changes. Simple and correct, but the sort costs n log n.',
    watch: ['node.id', 'node.val', 'row', 'col', 'cells', 'cell', 'last', 'out'],
    listing: `function solve({ root }) {
  const cells = [];
  function walk(node, row, col) {
    if (node === null) {
      return;
    }
    cells.push([col, row, cells.length, node.val]);
    walk(node.left, row + 1, col - 1);
    walk(node.right, row + 1, col + 1);
  }
  walk(root, 0, 0);
  cells.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  const out = [];
  let last = null;
  for (const cell of cells) {
    if (cell[0] !== last) {
      out.push([]);
      last = cell[0];
    }
    out[out.length - 1].push(cell[3]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the list of records, one per node.', 'All positions are gathered first and ordered afterwards.', 'Each record will be [column, row, visit number, value].', 'A map from column to list would avoid the sort; that is the faster approach.', 'Collect-then-sort solutions.'),
      N(3, 'Declares walk, which visits a subtree knowing the row and column of its top.', 'Every node\'s position follows from its parent\'s: one row down, one column left or right.', 'Row and column travel down as arguments.', 'Storing positions on the nodes would change the input.', 'Depth-first walks that carry coordinates.'),
      N(4, 'Checks for a missing child (or an empty tree).', 'There is nothing to record below null.', 'A strict comparison with null.', 'Testing children before the calls would skip these calls.', 'The base case of a tree recursion.'),
      N(5, 'Returns at once from an empty subtree.', 'An empty subtree adds no records.', 'A bare return ends this call.', 'walk returns nothing; it only adds records.', 'The base case of a recursive walk.'),
      N(7, 'Records this node\'s column, row, visit number and value.', 'Column groups the answer, row orders top to bottom, and the visit number breaks ties left to right.', 'cells.length before the push is this node\'s visit number.', 'Leaving out the visit number would let the sort mix up nodes in the same cell.', 'Tagging items with every sort key before sorting.'),
      N(8, 'Walks the left child: one row down, one column left.', 'That is how columns are defined: a left child sits one column to the left.', 'row + 1 and col - 1 are passed down.', 'Visiting right first would break the left-to-right tie order.', 'Passing coordinates down a recursion.'),
      N(9, 'Walks the right child: one row down, one column right.', 'A right child sits one column to the right of its parent.', 'row + 1 and col + 1 are passed down.', 'A queue-based walk would give the same coordinates in another order.', 'Passing coordinates down a recursion.'),
      N(11, 'Starts the walk at the root, row 0, column 0.', 'The root defines the origin of the grid.', 'walk(root, 0, 0); for an empty tree it returns at once.', 'Any starting column works, since only the order of columns matters.', 'Kicking off a recursion.'),
      N(12, 'Sorts the records by column, then row, then visit number.', 'That is exactly the order the answer lists values in.', 'The comparator falls through to the next key when one key ties (|| skips a 0).', 'Sorting by column alone would let deep nodes jump ahead of shallow ones.', 'Multi-key sorting.'),
      N(13, 'Creates the answer list of columns.', 'The sorted records are cut into one group per column.', 'An empty array of groups.', 'Building it with reduce would hide the steps.', 'Grouping sorted data.'),
      N(14, 'Remembers the column of the previous record.', 'A new group starts whenever the column changes.', 'null means no record has been seen yet.', 'Comparing with the previous record by index also works.', 'Detecting group boundaries in sorted data.'),
      N(15, 'Goes through the records in sorted order.', 'Each record belongs to the current group or starts a new one.', 'for...of gives each record in turn.', 'An index loop would also work.', 'One pass over sorted data.'),
      N(16, 'Checks whether this record starts a new column.', 'Records of one column are next to each other after the sort.', 'Compares the record\'s column with last.', 'Checking out.length === 0 alone would miss later columns.', 'Group-boundary test.'),
      N(17, 'Opens a new, empty group for this column.', 'Each column becomes its own list in the answer.', 'push adds an empty array.', 'A map keyed by column would also group them.', 'Starting a new group.'),
      N(18, 'Remembers this column as the current one.', 'Following records with the same column join this group.', 'last takes the record\'s column.', 'Forgetting this would open a new group for every record.', 'Tracking group boundaries.'),
      N(20, 'Adds the value to the current (last) group.', 'Records come in the right order, so appending keeps each column ordered.', 'out[out.length - 1] is the newest group.', 'Indexing by column would need an offset for negative columns.', 'Appending to the open group.'),
      N(22, 'Returns the grouped columns.', 'Every record has been placed.', 'An empty tree gives an empty list.', 'Returning the records themselves would leave the grouping to the caller.', 'Returning a grouped result.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The walk is O(n) and sorting the n records is O(n log n). The records and the answer hold n entries each; the recursion goes as deep as the tree.' },
  },
  optimal: {
    name: 'Breadth-first walk with a column map',
    idea: 'Walk the tree level by level with a queue, carrying each node\'s column. Append each value to its column\'s list in a map: level order already puts higher rows first and, inside a row, left before right. Track the smallest and largest column; columns form an unbroken range, so reading the map from the smallest to the largest gives the answer without sorting.',
    watch: ['node.id', 'node.val', 'col', 'head', 'queue.length', 'cols', 'lo', 'hi', 'c', 'out'],
    listing: `function solve({ root }) {
  if (root === null) {
    return [];
  }
  const cols = new Map();
  const queue = [[root, 0]];
  let head = 0;
  let lo = 0;
  let hi = 0;
  let node = null;
  let col = 0;
  while (head < queue.length) {
    [node, col] = queue[head];
    head++;
    if (!cols.has(col)) {
      cols.set(col, []);
    }
    cols.get(col).push(node.val);
    lo = Math.min(lo, col);
    hi = Math.max(hi, col);
    if (node.left !== null) {
      queue.push([node.left, col - 1]);
    }
    if (node.right !== null) {
      queue.push([node.right, col + 1]);
    }
  }
  const out = [];
  for (let c = lo; c <= hi; c++) {
    out.push(cols.get(c));
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Checks for an empty tree.', 'An empty tree has no columns at all.', 'A strict comparison of root with null.', 'Letting the loop run on a null root would crash on node.val.', 'Guarding the empty input first.'),
      N(3, 'Returns an empty list for an empty tree.', 'There is nothing to group.', 'An empty array literal.', 'Returning null would force the caller to check for it.', 'Early exit on empty input.'),
      N(5, 'Creates the map from column to its values.', 'Each column collects its values in the order they are met.', 'A Map, because columns can be negative.', 'An array with an offset works once the range of columns is known.', 'Grouping by a key that can be negative.'),
      N(6, 'Puts the root, at column 0, into the queue.', 'Level order is what gives top-to-bottom, left-to-right order inside a column.', 'Each queue entry is a pair [node, column].', 'A depth-first walk would need rows and a sort to fix the order.', 'Breadth-first search that carries extra data.'),
      N(7, 'Sets the read position of the queue.', 'Reading by index avoids shift, which moves every element.', 'head points at the next entry to take.', 'queue.shift() reads the same entries but costs O(n) each time.', 'A cheap queue in an array.'),
      N(8, 'Starts the smallest column seen at 0.', 'The answer runs from the smallest column to the largest.', 'Updated with Math.min as nodes are met.', 'Sorting the map keys at the end would cost a sort.', 'Tracking a running minimum.'),
      N(9, 'Starts the largest column seen at 0.', 'Together with lo it bounds the columns to read.', 'Updated with Math.max as nodes are met.', 'Sorting the keys would also find it.', 'Tracking a running maximum.'),
      N(10, 'Declares node, the node being placed.', 'Declaring it before the loop keeps it visible in the panel.', 'Filled from each queue entry.', 'A const inside the loop would be out of view between passes.', 'Loop variables shown across passes.'),
      N(11, 'Declares col, the column of that node.', 'It is used for the map key and for the children\'s columns.', 'Filled from each queue entry.', 'Storing the column on the node would change the input.', 'Loop variables shown across passes.'),
      N(12, 'Keeps going while unread entries remain.', 'Every node enters the queue once, so the loop runs n times.', 'head moves forward; the queue only grows at the end.', 'while (queue.length) with shift does the same more slowly.', 'The main loop of a breadth-first search.'),
      N(13, 'Takes the next node and its column from the queue.', 'Entries come out in level order.', 'Destructuring the pair into node and col.', 'Two separate queues for nodes and columns also work.', 'Reading a queue entry with extra data.'),
      N(14, 'Moves the read position on.', 'The entry just read is done.', 'head grows by one.', 'shift would remove the entry instead.', 'Advancing an index-based queue.'),
      N(15, 'Checks whether this column has a list yet.', 'The first node of a column must create its list.', 'cols.has tests the key.', 'cols.get(col) ?? [] plus set would also work.', 'Creating map entries on first use.'),
      N(16, 'Creates an empty list for the new column.', 'The value is appended to it on the next line.', 'cols.set stores a fresh array.', 'Pre-filling every column is impossible before the range is known.', 'Lazy creation of groups.'),
      N(18, 'Appends the value to its column.', 'Level order guarantees this is the right place in the column.', 'cols.get(col) returns the list; push appends.', 'Inserting by row would need the row numbers.', 'Appending to a group.'),
      N(19, 'Updates the smallest column seen.', 'The leftmost column is where the answer starts.', 'Math.min keeps the smaller of the two.', 'An if test does the same.', 'Running minimum.'),
      N(20, 'Updates the largest column seen.', 'The rightmost column is where the answer ends.', 'Math.max keeps the larger of the two.', 'An if test does the same.', 'Running maximum.'),
      N(21, 'Checks for a left child.', 'Only real children join the queue.', 'A null test on node.left.', 'Queueing null and skipping it later adds passes.', 'Guarding child pushes.'),
      N(22, 'Queues the left child, one column to the left.', 'A left child sits one column left of its parent.', 'push adds the pair [child, col - 1].', 'Queueing right first would break left-to-right order.', 'Breadth-first expansion.'),
      N(24, 'Checks for a right child.', 'Only real children join the queue.', 'A null test on node.right.', 'The same guard as for the left child.', 'Guarding child pushes.'),
      N(25, 'Queues the right child, one column to the right.', 'A right child sits one column right of its parent.', 'push adds the pair [child, col + 1].', 'Its place after the left child keeps the row ordered.', 'Breadth-first expansion.'),
      N(28, 'Creates the answer list.', 'Columns are copied into it from left to right.', 'An empty array of lists.', 'Sorting the map entries would do the same in O(k log k).', 'Building output from a keyed map.'),
      N(29, 'Goes through every column from lo to hi.', 'Neighbouring nodes differ by one column, so no column in between is empty.', 'c counts up from the smallest to the largest column.', 'Iterating the map would give columns in first-seen order, not left to right.', 'Reading a contiguous key range.'),
      N(30, 'Adds column c\'s values to the answer.', 'This column is the next one from the left.', 'cols.get(c) is the list built during the walk.', 'Copying the list is not needed; it is not changed again.', 'Collecting groups in key order.'),
      N(32, 'Returns the columns from left to right.', 'Every column in the range has been added.', 'out is returned as it is.', 'Returning the map would leave ordering to the caller.', 'Returning grouped output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is queued and placed once with constant-time map work, and the column range is at most n wide. The queue, the map and the answer each hold n values.' },
  },
  teaching: {
    statement: 'Put a binary tree on a grid: the root is in row 0, column 0; a left child is one row down and one column left of its parent, a right child one row down and one column right. List the values column by column, from the leftmost column to the rightmost. Inside a column, list values from the top row down, and when two nodes share both row and column, the one further left in its row comes first.',
    inputFormat: 'tree: the values level by level, with null for a missing child, e.g. 3, 8, 5, 6, 1. Write null for an empty tree. Each node also carries its position number (id) for the picture.',
    outputFormat: 'A list of columns, leftmost first; each column is a list of values, top to bottom.',
    intuition: 'Level order visits nodes top to bottom and, within a row, left to right — exactly the order wanted inside each column. So if you walk level by level and drop each value into its column\'s bucket, every bucket is already in the right order.',
    bruteForce: 'Record (column, row, visit number, value) for every node with a depth-first walk, sort the records, then cut them into columns: O(n log n).',
    optimal: 'Breadth-first walk carrying columns, appending to a map of buckets and tracking the smallest and largest column; read the buckets from smallest to largest: O(n).',
    edgeCases: [
      'Empty tree → an empty list.',
      'Single node → one column holding the root.',
      'Two nodes in the same row and column (from different parents) → the left one first.',
      'A deep node from the left subtree can share a column with a shallow node from the right subtree; the shallow one comes first.',
      'Negative values and a skewed chain (every node in its own column) are allowed.',
    ],
    mistakes: [
      'Using a depth-first walk without row numbers, so a deep left node is listed above a shallow right node in the same column.',
      'Sorting values inside a column by size (that is a different problem, where ties are broken by value).',
      'Iterating the map in insertion order, which is not left-to-right column order.',
      'Using queue.shift() in a loop on big trees (quadratic time).',
    ],
    hints: [
      'Which traversal already meets nodes top to bottom and left to right within a row?',
      'Columns can be negative: what container can collect values under any integer key?',
      'Do you need to sort the columns, or can you remember the smallest and largest?',
    ],
    interview: 'Ask how ties are broken: this version keeps left-to-right order, while a related problem sorts tied values. Present the depth-first record-and-sort approach, then the breadth-first bucket walk with min/max column tracking for O(n).',
  },
  examples: [
    { name: 'Two nodes share a cell', raw: { tree: '3, 8, 5, 6, 1, 9, 2, null, null, 7, 4' }, why: '1 and 9 are both in row 2, column 0; 1 is further left, so it comes first: [6], [8, 7], [3, 1, 9], [5, 4], [2].' },
    { name: 'Deep left node versus shallow right node', raw: { tree: '1, 2, 3, null, 4, 5, null, null, 6' }, why: '6 is met before 3 in a depth-first walk but sits two rows lower in column 1, so row order must win: [2], [1, 4, 5], [3, 6].' },
    { name: 'Empty tree', raw: { tree: 'null' }, why: 'No nodes at all: the answer is an empty list.' },
    { name: 'Single negative node', raw: { tree: '-4' }, why: 'One column holding the root.' },
    { name: 'Right-leaning chain', raw: { tree: '1, null, 2, null, 3' }, why: 'A skewed tree: every node gets its own column.' },
  ],
  generate(rand) {
    return { tree: randomTree(rand, 0, MAX_NODES) };
  },
});
