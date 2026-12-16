import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly values: number[];
}

const MAX = 10;

const header: LineNote = {
  line: 1,
  what: 'Declares solve, which re-links the list in place into the order first, last, second, second-to-last, … and shows the values in that new order.',
  why: 'The playground and the tests call solve with the parsed input object.',
  how: 'The input object is destructured into values (node i holds values[i]); only the links change, never a value.',
  choice: 'Nodes live in an array and a link is the index of the next node, so every pointer is a small number you can watch.',
  when: 'Interleaving the front and the back of a sequence: alternating oldest and newest items, folding a strip in half.',
};

/** The real nodes (0..n-1) with their current links. */
function listPic(values: ReadonlyArray<number>, next: unknown, marks: Record<string, unknown>): Viz {
  const n = values.length;
  const links = Array.isArray(next) ? (next as Array<number | null>) : values.map((_, i) => (i + 1 < n ? i + 1 : null));
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) if (typeof x === 'number' && x < n) m[k] = x;
  return {
    kind: 'list',
    nodes: values.map((value, id) => {
      const to = links[id];
      return { id, value, next: typeof to === 'number' && to < n ? to : null };
    }),
    head: 0,
    marks: m,
  };
}

export const reorderList = problem<In, number[]>({
  id: 'reorder-list',
  title: 'Reorder List',
  source: xCredit('x047', 'Reorder List', [
    page('TakeUForward article: "Reorder List"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/reorder-list'),
    doocs(143, 'Reorder List'),
    leetcode('reorder-list', 143, 'Reorder List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['x047'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: `Whole numbers from 1 to 1000, separated by commas. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} nodes with values 1 to 1000. (The original allows up to 5 × 10⁴ nodes; ten keeps every link visible.)`,
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    const n = values.length;
    const out: number[] = [];
    for (let k = 0; k < n; k++) out.push(k % 2 === 0 ? (values[k / 2] ?? 0) : (values[n - 1 - (k - 1) / 2] ?? 0));
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return listPic(input.values, v['next'], { slow: v['slow'], fast: v['fast'], prev: v['prev'], cur: v['cur'], a: v['a'], b: v['b'], q: v['q'] });
  },
  brute: {
    name: 'List the nodes in an array, then link from both ends',
    idea: 'Walk the list once and store every node in an array, so any position can be reached at once. Then let i start at the front and j at the back: link node i to node j, step i forward, link node j to node i, step j back, until they meet; the meeting node becomes the tail. Linear time, but the array costs O(n) memory.',
    watch: ['next', 'nodes', 'i', 'j', 'out', 'q'],
    pic(v, input) {
      const nodes = Array.isArray(v['nodes']) ? (v['nodes'] as number[]) : [];
      const at = (k: unknown): unknown => (typeof k === 'number' ? nodes[k] : undefined);
      return listPic(input.values, v['next'], { i: at(v['i']), j: at(v['j']), q: v['q'] });
    },
    listing: `function solve({ values }) {
  const next = values.map((_, i) => (i + 1 < values.length ? i + 1 : null));
  const nodes = [];
  for (let p = 0; p !== null; p = next[p]) {
    nodes.push(p);
  }
  let i = 0;
  let j = nodes.length - 1;
  while (i < j) {
    next[nodes[i]] = nodes[j];
    i++;
    if (i === j) {
      break;
    }
    next[nodes[j]] = nodes[i];
    j--;
  }
  next[nodes[i]] = null;
  const out = [];
  for (let q = 0; q !== null; q = next[q]) {
    out.push(values[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; from here on only next changes.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(3, 'Starts an empty array to hold the nodes in list order.', 'A list can only be walked forwards; an array lets the back be reached directly.', 'nodes will hold node indices, head first.', 'A stack of the second half alone would save half the memory.', 'Trading memory for random access to a list.'),
      N(4, 'Walks the list from the head until the link runs out.', 'Every node has to be stored once.', 'p starts at node 0, follows next[p] and stops at null.', 'Nothing faster visits every node of a list.', 'Traversing a singly linked list.'),
      N(5, 'Stores this node in the array.', 'Its array position is its list position, counted from 0.', 'push appends the index p.', 'Storing the value instead would lose the node itself.', 'Collecting nodes during a traversal.'),
      N(7, 'Puts i on the first node of the array.', 'i hands out nodes from the front: first, second, third, …', 'Index 0 of nodes.', 'A deque popped from both ends would do the same.', 'Opening two pointers at the ends of an array.'),
      N(8, 'Puts j on the last node of the array.', 'j hands out nodes from the back: last, second-to-last, …', 'The last index of nodes.', 'Reversing a copy and reading both in step also works.', 'Opening two pointers at the ends of an array.'),
      N(9, 'Keeps linking while the two pointers have not met.', 'When i reaches j, every node but the meeting one has been placed.', 'Each pass moves i forward and, usually, j back.', 'Counting n − 1 links is another way to stop.', 'A two-pointer squeeze from both ends.'),
      N(10, 'Links the front node i to the back node j.', 'In the new order, a node from the front is followed by one from the back.', 'next[nodes[i]] gets nodes[j].', 'Writing the values into a new list would leave the original links unchanged.', 'Re-linking two nodes by index.'),
      N(11, 'Steps i forward to the next front node.', 'That node comes after j in the new order.', 'i grows by exactly one.', 'Stepping both pointers here would skip a link.', 'Advancing the front pointer.'),
      N(12, 'Checks whether the front has caught up with the back.', 'With an even number of nodes they meet here, and j must not link to itself.', 'A comparison of the two positions.', 'Without it, an even list would get a node pointing at itself.', 'Stopping a squeeze exactly in the middle.'),
      N(13, 'Stops linking: the meeting node is the last one.', 'Every node has its place; only the tail is left to close.', 'break leaves the while loop.', 'Testing before linking instead would move the check up a line.', 'Leaving a loop early.'),
      N(15, 'Links the back node j to the new front node i.', 'After a node from the back comes the next one from the front.', 'next[nodes[j]] gets nodes[i].', 'Nothing simpler keeps the alternation going.', 'Re-linking two nodes by index.'),
      N(16, 'Steps j back to the next back node.', 'That node comes after i in the new order.', 'j shrinks by one.', 'Moving it before the link would connect the wrong node.', 'Advancing the back pointer.'),
      N(18, 'Makes the meeting node the tail.', 'It may still point at its old neighbour, which would form a loop.', 'next[nodes[i]] becomes null.', 'Leaving it would make the list cycle forever.', 'Terminating a list built by re-linking.'),
      N(19, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the head to the end.', 'A new empty array, filled by the walk below.', 'The real problem returns nothing; this array is only for checking.', 'Reading a list back into an array.'),
      N(20, 'Walks the re-linked list from the head.', 'The head does not move in this problem, so node 0 is still first.', 'q follows next from 0 until null.', 'Reading nodes in array order would ignore the new links.', 'Traversing a list to read it out.'),
      N(21, 'Adds this node\'s value to the answer.', 'Every node is read once, in the new order.', 'push appends values[q].', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(23, 'Returns the values in the new order.', 'They show that the links now run first, last, second, second-to-last, …', 'out was filled by the walk above.', 'The original task changes the list in place and returns nothing.', 'The end of an array-assisted re-linking.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk stores the n nodes, then n − 1 links are set in constant time each; the node array takes O(n) memory.' },
  },
  optimal: {
    name: 'Middle, reverse the back half, then weave',
    idea: 'Find the middle with a slow pointer (one step) and a fast pointer (two steps). Cut the list there and reverse the back half in place. Now the back half starts with the old last node, so weaving the two halves one node at a time gives first, last, second, second-to-last, … — three linear passes and O(1) extra memory.',
    watch: ['next', 'slow', 'fast', 'prev', 'cur', 'after', 'a', 'b', 'aNext', 'bNext', 'out', 'q'],
    listing: `function solve({ values }) {
  const n = values.length;
  const next = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  let slow = 0;
  let fast = 0;
  while (next[fast] !== null && next[next[fast]] !== null) {
    slow = next[slow];
    fast = next[next[fast]];
  }
  let prev = null;
  let cur = next[slow];
  next[slow] = null;
  while (cur !== null) {
    const after = next[cur];
    next[cur] = prev;
    prev = cur;
    cur = after;
  }
  let a = 0;
  let b = prev;
  while (b !== null) {
    const aNext = next[a];
    const bNext = next[b];
    next[a] = b;
    next[b] = aNext;
    a = aNext;
    b = bNext;
  }
  const out = [];
  for (let q = 0; q !== null; q = next[q]) {
    out.push(values[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Remembers how many nodes there are, n.', 'It is needed to build the links of the last node.', 'values.length read once.', 'Reading values.length each time works too.', 'Caching a size before building a structure.'),
      N(3, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; from here on only next changes.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(4, 'Puts slow on the head.', 'slow moves one node per pass and stops at the end of the front half.', 'Node 0 is the head.', 'Counting the nodes and walking n / 2 steps also finds the middle, with an extra pass.', 'Starting a slow/fast pointer pair.'),
      N(5, 'Puts fast on the head too.', 'fast moves two nodes per pass, so it reaches the end when slow is halfway.', 'Node 0 is the head.', 'Starting fast one node ahead changes which middle is found for even lengths.', 'Starting a slow/fast pointer pair.'),
      N(6, 'Keeps going while fast can take two more steps.', 'Stopping here leaves slow on the last node of the front half (the left middle for even lengths).', 'Checks the next node and the one after it; && stops before reading next[null].', 'Testing only next[fast] would move slow one node too far on even lengths.', 'The loop of the tortoise-and-hare middle search.'),
      N(7, 'Moves slow one node forward.', 'It covers half the distance fast covers.', 'slow takes next[slow].', 'Nothing simpler moves a pointer along a list.', 'Advancing the slow pointer.'),
      N(8, 'Moves fast two nodes forward.', 'Twice the speed puts slow in the middle when fast stops.', 'fast takes next[next[fast]].', 'Two separate one-step moves with a check between them do the same.', 'Advancing the fast pointer.'),
      N(10, 'Starts prev at null, the end of the reversed back half.', 'The first node reversed becomes the back half\'s tail and must point to null.', 'null is the "no node" link.', 'A dummy node would also work but needs its own slot.', 'Starting an in-place list reversal.'),
      N(11, 'Puts cur on the first node of the back half.', 'The back half begins right after slow.', 'cur = next[slow], read before the cut below.', 'Reading it after the cut would give null and lose the back half.', 'Locating the second half of a list.'),
      N(12, 'Cuts the list after slow.', 'The front half must end at slow, or the weave would loop back into the back half.', 'next[slow] becomes null.', 'Leaving the link makes the final list contain a cycle.', 'Splitting a list into two halves.'),
      N(13, 'Keeps reversing while nodes of the back half remain.', 'Every link of the back half must be turned around.', 'Stops when cur runs off the end.', 'A recursive reversal also works but uses O(n) stack.', 'The loop of an iterative list reversal.'),
      N(14, 'Saves the node after cur in after.', 'The next line overwrites cur\'s link, so the way on must be saved first.', 'after = next[cur].', 'Reading next[cur] later would follow the reversed link.', 'Saving a link before rewiring a node.'),
      N(15, 'Turns cur\'s link around to point at prev.', 'That is the reversal itself: each node now points backwards.', 'next[cur] takes prev.', 'Swapping values instead of links is often not allowed.', 'Reversing one link.'),
      N(16, 'Moves prev up to cur.', 'cur is now the front of the reversed part.', 'prev is set to cur.', 'Updating prev after cur would lose cur.', 'Advancing the reversed part\'s head.'),
      N(17, 'Steps cur to the saved node.', 'The walk continues along the old links.', 'cur takes after.', 'next[cur] already points backwards, which is why after was saved.', 'Advancing a walk while re-linking.'),
      N(19, 'Puts a on the head of the front half.', 'The weave takes one node from the front, then one from the back.', 'Node 0 is the head.', 'Nothing else is the front half\'s first node.', 'Starting a merge of two lists.'),
      N(20, 'Puts b on the head of the reversed back half.', 'prev ended on the old last node, which must come second.', 'b is set to prev.', 'Using a stack of the back half would also give this order.', 'Starting a merge of two lists.'),
      N(21, 'Keeps weaving while back-half nodes remain.', 'The back half is never longer than the front, so once it is used up the weave is done.', 'Stops when b becomes null.', 'Testing a !== null would run one pass too many on odd lengths.', 'The loop of an alternating merge.'),
      N(22, 'Saves the node after a in aNext.', 'a\'s link is about to change, so its old successor must be saved.', 'aNext = next[a].', 'Reading it later would follow the new link to b.', 'Saving a link before rewiring a node.'),
      N(23, 'Saves the node after b in bNext.', 'b\'s link is about to change too.', 'bNext = next[b].', 'Reading it later would follow the new link to aNext.', 'Saving a link before rewiring a node.'),
      N(24, 'Links front node a to back node b.', 'A back-half node comes right after each front-half node.', 'next[a] takes b.', 'Doing the two links in the other order also works, since both successors are saved.', 'Weaving one node into another list.'),
      N(25, 'Links b to aNext.', 'After the back-half node comes the next front-half node.', 'next[b] takes aNext.', 'Linking b to bNext would keep the back half together.', 'Weaving one node into another list.'),
      N(26, 'Moves a to the next front-half node.', 'The next pass places a node after it.', 'a is set to aNext.', 'next[a] is now b, which is why aNext was saved.', 'Advancing a merge pointer.'),
      N(27, 'Moves b to the next back-half node.', 'It is the next one to weave in.', 'b is set to bNext.', 'next[b] is now aNext, which is why bNext was saved.', 'Advancing a merge pointer.'),
      N(29, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the head to the end.', 'A new empty array, filled by the walk below.', 'The real problem returns nothing; this array is only for checking.', 'Reading a list back into an array.'),
      N(30, 'Walks the re-linked list from the head.', 'The head never moves in this problem.', 'q follows next from 0 until null.', 'Reading nodes in index order would ignore the new links.', 'Traversing a list to read it out.'),
      N(31, 'Adds this node\'s value to the answer.', 'Every node is read once, in the new order.', 'push appends values[q].', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(33, 'Returns the values in the new order.', 'They show the links now run first, last, second, second-to-last, …', 'out was filled by the walk above.', 'The original task changes the list in place and returns nothing.', 'The end of a split–reverse–merge method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Finding the middle, reversing the back half and weaving each walk at most n nodes; only a handful of pointers are added (the answer array is for display).' },
  },
  teaching: {
    statement: 'A singly linked list with nodes N1, N2, …, Nn is given. Re-link it, without changing any node\'s value, so that it reads N1, Nn, N2, Nn−1, N3, … — alternately one node from the front and one from the back. The list is changed in place and nothing is returned.',
    inputFormat: 'values: the node values from head to tail, as whole numbers separated by commas.',
    outputFormat: 'The values of the re-linked list from head to tail, in brackets (the original returns nothing; this shows the result).',
    intuition: 'The back of a singly linked list is hard to reach. Reverse the back half and it becomes easy: its first node is the old last node. Then the answer is simply the front half and the reversed back half, woven together.',
    bruteForce: 'Store all nodes in an array and link them from both ends with two indices: O(n) time, O(n) extra memory.',
    optimal: 'Slow/fast pointers find the middle, the back half is reversed in place, and the two halves are woven: O(n) time, O(1) extra memory.',
    edgeCases: ['A single node: nothing changes.', 'Two nodes: the order stays the same, since first and last are already adjacent.', 'Even length: the halves are equal and the meeting point must end the list.', 'Odd length: the middle node becomes the tail.'],
    mistakes: ['Not cutting the list after the middle, which leaves a cycle after the weave.', 'Losing the rest of the list by changing a link before saving it.', 'Choosing the right middle on even lengths so the back half is longer than the front.', 'Changing values instead of links when the task forbids it.'],
    hints: ['Which node comes second in the answer, and how could you reach it quickly if the back half were reversed?', 'How do you find the middle of a list in one walk without counting?'],
    interview: 'Name the three standard pieces: middle by slow/fast pointers, in-place reversal, alternating merge. Mention the array version as the easy O(n)-memory baseline. Point out the cut after the middle; forgetting it is the usual bug.',
  },
  examples: [
    { name: 'Odd length', raw: { values: '10, 20, 30, 40, 50' }, why: 'The middle node 30 ends up as the tail: 10, 50, 20, 40, 30.' },
    { name: 'Even length', raw: { values: '4, 8, 15, 16, 23, 42' }, why: 'Equal halves; the two pointers meet exactly in the middle: 4, 42, 8, 23, 15, 16.' },
    { name: 'Single node', raw: { values: '7' }, why: 'The smallest list: nothing to move.' },
    { name: 'Two nodes', raw: { values: '1, 1000' }, why: 'First and last are already next to each other, so the order stays.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 30 : 1000;
    return { values: Array.from({ length: n }, (): number => randInt(rand, 1, hi)).join(', ') };
  },
});
