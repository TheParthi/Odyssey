import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly values: number[];
}

const MAX = 10;

const header = solveNote(
  'swaps every two neighbouring nodes of a singly linked list (first with second, third with fourth, …) and returns the values of the resulting list',
  'values (node i holds values[i]; the listing links them in that order; it may be empty)',
  'Nodes live in an array and a link is the index of the next node, so every pointer is a small number you can watch.',
  'Re-pairing items in a chain two at a time: flipping byte pairs, swapping partners in a line-up.',
);

/** The real nodes (0..n-1) with their current links; a link to the helper head is drawn as null. */
function listPic(values: ReadonlyArray<number>, next: unknown, head: number | null, marks: Record<string, unknown>): Viz {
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
    head: n === 0 ? null : head,
    marks: m,
  };
}

export const swapNodesInPairs = problem<In, number[]>({
  id: 'swap-nodes-in-pairs',
  title: 'Swap Nodes in Pairs',
  source: xCredit('x048', 'Swap Nodes in Pairs', [
    page('TakeUForward article: "Swap Nodes in Pairs"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/swap-nodes-in-pairs'),
    doocs(24, 'Swap Nodes in Pairs'),
    leetcode('swap-nodes-in-pairs', 24, 'Swap Nodes in Pairs'),
  ]),
  family: 'linked-list',
  catalogueIds: ['x048'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: `Whole numbers from 0 to 100, separated by commas. 0 to ${S(MAX)} of them; leave it empty for an empty list.` }],
  limits: `0–${S(MAX)} nodes with values 0 to 100. (The original allows up to 100 nodes; ten keeps every link visible.)`,
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 0, max: MAX, lo: 0, hi: 100 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    const out: number[] = [];
    for (let k = 0; k < values.length; k += 2) {
      const a = values[k] ?? 0;
      if (k + 1 < values.length) out.push(values[k + 1] ?? 0, a);
      else out.push(a);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.values.length;
    const next = v['next'];
    const head = Array.isArray(next) && next.length > n && typeof next[n] === 'number' ? (next[n] as number) : 0;
    return listPic(input.values, next, head, { prev: v['prev'], a: v['a'], b: v['b'], q: v['q'] });
  },
  brute: {
    name: 'Copy the values, swap them in an array',
    idea: 'Walk the list and copy every value into an array. Swap the entries at 0 and 1, 2 and 3, and so on, then build the answer list from the array. Simple and linear, but it needs O(n) extra memory and moves values, which many interviewers rule out: they want the nodes themselves to move.',
    watch: ['next', 'arr', 'p', 'i', 't'],
    pic(v, input) {
      return listPic(input.values, v['next'], 0, { p: v['p'] });
    },
    listing: `function solve({ values }) {
  const n = values.length;
  const next = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  const arr = [];
  for (let p = n > 0 ? 0 : null; p !== null; p = next[p]) {
    arr.push(values[p]);
  }
  for (let i = 0; i + 1 < arr.length; i += 2) {
    const t = arr[i];
    arr[i] = arr[i + 1];
    arr[i + 1] = t;
  }
  return arr;
}`,
    notes: [
      header,
      N(2, 'Remembers how many nodes there are, n.', 'An empty list (n = 0) has no head to start the walk from.', 'values.length read once.', 'Reading values.length each time works too.', 'Caching a size before building a structure.'),
      N(3, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; the walk below follows only next.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(4, 'Starts an empty array for the copied values.', 'An array can swap any two positions directly; a list cannot.', 'A plain array filled with push.', 'Copying node indices instead would allow re-linking afterwards.', 'Trading memory for random access to a list.'),
      N(5, 'Walks the list from the head, or not at all if it is empty.', 'Every value must be copied, in list order.', 'p starts at 0 (null when n is 0), follows next[p] and stops at null.', 'Copying values directly with slice would skip the links entirely.', 'Traversing a singly linked list that may be empty.'),
      N(6, 'Copies this node\'s value into the array.', 'The array keeps the values in list order.', 'push appends values[p].', 'Storing nodes would let the second loop move real nodes.', 'Collecting values during a traversal.'),
      N(8, 'Visits the pairs (0, 1), (2, 3), … that are complete.', 'Only full pairs are swapped; a last odd value stays where it is.', 'i jumps by 2 and stops when i + 1 would run off the end.', 'Stopping at i < arr.length would read past the end for odd lengths.', 'Iterating over neighbouring pairs.'),
      N(9, 'Saves the first value of the pair in t.', 'The next line overwrites arr[i], so its value must be kept.', 'A temporary variable holds arr[i].', 'Destructuring [a, b] = [b, a] does the same in one line.', 'The classic three-step swap.'),
      N(10, 'Puts the second value into the first slot.', 'After the swap, the pair\'s second value comes first.', 'arr[i] takes arr[i + 1].', 'Nothing simpler moves the value.', 'The middle step of a swap.'),
      N(11, 'Puts the saved first value into the second slot.', 'That completes the swap of this pair.', 'arr[i + 1] takes t.', 'Writing arr[i] here would copy the new value, losing the old one.', 'Finishing a swap.'),
      N(13, 'Returns the swapped values, from which the answer list is built.', 'They are in the order the new list must have.', 'arr holds every value with each full pair swapped.', 'Writing them back into the nodes would change values, not links.', 'The end of a copy-and-swap method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk copies the n values, one pass over the array swaps them; the array takes O(n) memory.' },
  },
  optimal: {
    name: 'Re-link each pair behind a dummy head',
    idea: 'Put a dummy node in front of the head and keep prev on the node just before the next pair. For a pair a → b: link a past b, link b to a, link prev to b, then move prev to a, which is now the pair\'s second node. Stop when fewer than two nodes are left. One pass, links only, O(1) extra memory.',
    watch: ['next', 'prev', 'a', 'b', 'out', 'q'],
    listing: `function solve({ values }) {
  const n = values.length;
  const next = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  next.push(n > 0 ? 0 : null);
  let prev = n;
  while (next[prev] !== null && next[next[prev]] !== null) {
    const a = next[prev];
    const b = next[a];
    next[a] = next[b];
    next[b] = a;
    next[prev] = b;
    prev = a;
  }
  const out = [];
  for (let q = next[n]; q !== null; q = next[q]) {
    out.push(values[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Remembers how many nodes there are, n.', 'The dummy node gets index n, just past the real nodes.', 'values.length read once.', 'Counting by walking would cost an extra pass.', 'Reserving a slot after the data for a helper node.'),
      N(3, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; only next changes from here on.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(4, 'Adds a dummy node n that points at the head (or at null for an empty list).', 'The first pair changes the head; with a dummy, every pair has a node before it.', 'push adds slot n with link 0, or null when there are no nodes.', 'Without it, the first swap needs its own code to update the head.', 'Using a dummy head to remove special cases.'),
      N(5, 'Puts prev on the dummy node.', 'prev is always the node just before the next pair to swap.', 'Index n is the dummy.', 'Tracking the pair\'s first node alone cannot fix the link into the pair.', 'Starting a walk from a dummy head.'),
      N(6, 'Keeps going while two more nodes follow prev.', 'A swap needs a full pair; a single leftover node stays as it is.', 'Checks the node after prev and the one after that; && stops before reading next[null].', 'Testing only one node ahead would try to swap a lone last node.', 'The loop of a pairwise list walk.'),
      N(7, 'Names the pair\'s first node a.', 'a will become the second node of the pair.', 'a is read from next[prev].', 'Reading next[prev] in each line instead would be harder to follow.', 'Naming the nodes before re-linking them.'),
      N(8, 'Names the pair\'s second node b.', 'b will become the first node of the pair.', 'b is read from next[a].', 'Nothing simpler reaches the second node of the pair.', 'Naming the nodes before re-linking them.'),
      N(9, 'Links a past b, to whatever followed the pair.', 'After the swap a is second, so it must lead to the rest of the list.', 'next[a] takes next[b].', 'Doing this after next[b] = a would point a back at itself.', 'Keeping the rest of a list attached during a swap.'),
      N(10, 'Links b back to a.', 'b now comes first in the pair, followed by a.', 'next[b] takes a.', 'This must come after the line above, which saved where b used to lead.', 'Reversing one link.'),
      N(11, 'Links prev to b.', 'The node before the pair must now lead to its new first node.', 'next[prev] takes b.', 'Forgetting it leaves prev pointing at a and drops b from the list.', 'Reconnecting a swapped pair to the list.'),
      N(12, 'Moves prev to a, now the last node of this pair.', 'a sits just before the next pair.', 'prev is set to a.', 'Moving prev to b would put it in the middle of the pair.', 'Advancing past a finished pair.'),
      N(14, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the head to the end.', 'A new empty array, filled by the walk below.', 'Returning next[n] alone would be the linked-list answer.', 'Reading a list back into an array.'),
      N(15, 'Walks the list from the real head, the node after the dummy.', 'The first swap changed the head; next[n] always holds the current one.', 'q starts at next[n] and follows next until null.', 'Starting at node 0 would skip the new head.', 'Traversing a list from a dummy head.'),
      N(16, 'Adds this node\'s value to the answer.', 'Every node is read once, in its new order.', 'push appends values[q]; values never changed.', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(18, 'Returns the values in their new order.', 'Each full pair now reads swapped.', 'out was filled by the walk above (empty for an empty list).', 'Returning next[n] would be the head of the re-linked list.', 'The end of a one-pass re-linking method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pass of the loop swaps one pair with four constant-time link updates, n / 2 passes in all; only the dummy and a few pointers are added (the answer array is for display).' },
  },
  teaching: {
    statement: 'A singly linked list is given; it may be empty. Swap every two adjacent nodes — the 1st with the 2nd, the 3rd with the 4th, and so on — and return the head of the result. A last node without a partner stays in place. The nodes themselves must move; changing the values stored in them is not allowed.',
    inputFormat: 'values: the node values from head to tail, as whole numbers separated by commas (empty for an empty list).',
    outputFormat: 'The values of the resulting list from head to tail, in brackets ([] for an empty list).',
    intuition: 'Each pair is a tiny reversal of two nodes. Three links change per pair: the link into the pair, the link between the two, and the link out of the pair. A dummy node in front of the head means "the link into the pair" always exists, even for the first one.',
    bruteForce: 'Copy the values into an array, swap neighbours there and build the answer from it: O(n) time, O(n) memory, and it moves values rather than nodes.',
    optimal: 'Dummy head, then for each pair three link updates and a step forward: O(n) time, O(1) memory. A recursive version (swap the first pair, recurse on the rest) is equally short but uses O(n) stack.',
    edgeCases: ['An empty list: return it as it is.', 'A single node: there is no pair, nothing changes.', 'An odd length: the last node keeps its place.', 'Values of 0 are ordinary values; only positions matter.'],
    mistakes: ['Swapping the values instead of the nodes.', 'Updating the links in an order that loses the rest of the list.', 'Forgetting that the head changes after the first swap.', 'Moving prev to b instead of a after a swap.'],
    hints: ['Which three links have to change when a pair a → b is swapped?', 'What does a dummy node before the head save you from writing?'],
    interview: 'Confirm that node values must not be changed. Draw one pair with the node before and after it and write the three link updates in a safe order. Offer the recursive version too and compare its O(n) stack with the iterative O(1).',
  },
  examples: [
    { name: 'Even length', raw: { values: '8, 30, 12, 4, 61, 17' }, why: 'Three full pairs, each swapped: 30, 8, 4, 12, 17, 61.' },
    { name: 'Odd length, zeros', raw: { values: '0, 9, 0, 7, 5' }, why: 'Two pairs swap; the last node, 5, has no partner and stays. 0 is an ordinary value.' },
    { name: 'Single node', raw: { values: '42' }, why: 'No pair exists, so the list is unchanged.' },
    { name: 'Empty list', raw: { values: '' }, why: 'The original allows zero nodes; the dummy head handles it with no special case.' },
  ],
  generate(rand) {
    const n = rand() < 0.1 ? 0 : randInt(rand, 1, MAX);
    return { values: Array.from({ length: n }, (): number => randInt(rand, 0, 100)).join(', ') };
  },
});
