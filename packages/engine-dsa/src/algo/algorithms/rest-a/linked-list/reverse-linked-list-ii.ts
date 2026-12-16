import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, intValue, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly values: number[];
  readonly left: number;
  readonly right: number;
}

const MAX = 10;

const header = solveNote(
  'reverses the part of a singly linked list from position left to position right (counted from 1) and returns the values of the whole list afterwards',
  'values (node i holds values[i]; the listing links them in that order), left and right',
  'Nodes live in an array and a link is the index of the next node, so every pointer is a small number you can watch.',
  'Editing a stretch of a chain in place: undoing a run of steps, flipping one section of a playlist or a route.',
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
    head,
    marks: m,
  };
}

export const reverseLinkedListIi = problem<In, number[]>({
  id: 'reverse-linked-list-ii',
  title: 'Reverse Linked List II',
  source: xCredit('x046', 'Reverse Linked List II', [
    page('TakeUForward article: "Reverse Linked List II"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/reverse-linked-list-ii'),
    doocs(92, 'Reverse Linked List II'),
    leetcode('reverse-linked-list-ii', 92, 'Reverse Linked List II'),
  ]),
  family: 'linked-list',
  catalogueIds: ['x046'],
  fields: [
    { name: 'values', label: 'Node values (head first)', hint: `Whole numbers from -500 to 500, separated by commas. 1 to ${S(MAX)} of them.` },
    { name: 'left', label: 'left', hint: 'Position where the reversed part starts, counted from 1 at the head.' },
    { name: 'right', label: 'right', hint: 'Position where the reversed part ends; at least left and at most the number of nodes.' },
  ],
  limits: `1–${S(MAX)} nodes with values -500 to 500; 1 ≤ left ≤ right ≤ number of nodes. (The original allows up to 500 nodes; ten keeps every link visible.)`,
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: MAX, lo: -500, hi: 500 });
    if (!v.ok) return v;
    const n = v.input.length;
    const l = intValue(raw['left'], 'left', 1, MAX);
    if (!l.ok) return l;
    const r = intValue(raw['right'], 'right', 1, MAX);
    if (!r.ok) return r;
    if (l.input > n) return err('left', `left (${S(l.input)}) is past the last node; the list has ${S(n)} node(s).`);
    if (r.input > n) return err('right', `right (${S(r.input)}) is past the last node; the list has ${S(n)} node(s).`);
    if (r.input < l.input) return err('right', `right (${S(r.input)}) must be at least left (${S(l.input)}).`);
    return { ok: true, input: { values: v.input, left: l.input, right: r.input } };
  },
  oracle({ values, left, right }) {
    const middle = values.slice(left - 1, right).reverse();
    return [...values.slice(0, left - 1), ...middle, ...values.slice(right)];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const n = input.values.length;
    const next = v['next'];
    const head = Array.isArray(next) && next.length > n && typeof next[n] === 'number' ? (next[n] as number) : 0;
    return listPic(input.values, next, head, { before: v['before'], first: v['first'], moved: v['moved'], q: v['q'] });
  },
  brute: {
    name: 'Copy the stretch out, write it back reversed',
    idea: 'Walk the list once and push the values at positions left..right onto a stack. Walk it again and, at those same positions, overwrite each value with the one popped from the stack, which comes out last-in first-out, so reversed. Two simple passes, but it moves values instead of nodes and needs a stack as long as the stretch.',
    watch: ['next', 'val', 'stack', 'pos', 'p', 'out', 'q'],
    pic(v, input) {
      const vals = Array.isArray(v['val']) ? (v['val'] as number[]) : input.values;
      return listPic(vals, v['next'], 0, { p: v['p'], q: v['q'] });
    },
    listing: `function solve({ values, left, right }) {
  const next = values.map((_, i) => (i + 1 < values.length ? i + 1 : null));
  const val = values.slice();
  const stack = [];
  let pos = 1;
  for (let p = 0; p !== null; p = next[p]) {
    if (pos >= left && pos <= right) {
      stack.push(val[p]);
    }
    pos++;
  }
  pos = 1;
  for (let p = 0; p !== null; p = next[p]) {
    if (pos >= left && pos <= right) {
      val[p] = stack.pop();
    }
    pos++;
  }
  const out = [];
  for (let q = 0; q !== null; q = next[q]) {
    out.push(val[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; both walks below follow only next.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(3, 'Copies the node values into val, which this version will overwrite.', 'This approach changes what the nodes hold, not how they are linked.', 'slice makes a fresh copy so the caller\'s values stay as they were.', 'Writing into values directly would change the caller\'s input.', 'Working on a copy before editing data in place.'),
      N(4, 'Starts an empty stack for the values of the stretch.', 'A stack hands items back in the opposite order, which is exactly a reversal.', 'A plain array used with push and pop.', 'Collecting into an array and reading it backwards does the same.', 'Reversing a sequence with a last-in, first-out store.'),
      N(5, 'Starts the position counter at 1 for the head.', 'left and right are counted from 1, so the head must be position 1.', 'A plain counter that grows by one per node.', 'Counting from 0 would shift the stretch by one node.', 'Numbering nodes while walking a list.'),
      N(6, 'Walks the list from the head until the link runs out.', 'The values of the stretch have to be found by walking; a list has no indexing.', 'p starts at node 0, follows next[p] and stops at null.', 'Stopping right after position right would save a few steps.', 'Traversing a singly linked list.'),
      N(7, 'Checks whether this node lies inside the stretch.', 'Only positions left to right are reversed.', 'Two comparisons on pos, joined with &&.', 'Two separate loops (skip, then collect) would avoid the test but add code.', 'Selecting a range of positions during a walk.'),
      N(8, 'Pushes this node\'s value onto the stack.', 'The last value pushed will be the first one written back.', 'push appends val[p] at the top of the stack.', 'Pushing the node index instead would let the second pass swap nodes.', 'Filling a stack in walk order.'),
      N(10, 'Moves the position counter on to the next node.', 'The next node has the next position number.', 'pos grows by one.', 'Deriving the position from p only works while nodes sit in order.', 'Keeping a counter in step with a traversal.'),
      N(12, 'Resets the position counter for the second walk.', 'The second walk must find the same positions again from the head.', 'pos goes back to 1.', 'A new variable would work but one counter is enough.', 'Reusing a counter for a second pass.'),
      N(13, 'Walks the list a second time from the head.', 'The reversed values must be written into the same nodes.', 'Same walk as before: follow next until null.', 'Remembering the node indices on the first walk would skip this search.', 'A second pass over a linked list.'),
      N(14, 'Checks again whether this node lies inside the stretch.', 'Only nodes in the stretch get new values; the rest keep theirs.', 'The same test as in the first walk.', 'Counting pops left would be another way to know when to stop.', 'Selecting a range of positions during a walk.'),
      N(15, 'Writes the top of the stack into this node.', 'The stack gives the stretch\'s values last-first, so the stretch ends up reversed.', 'pop removes and returns the most recent value.', 'Real interviews often want the links reversed instead of the values; see the optimal version.', 'Rewriting values from a stack to reverse them.'),
      N(17, 'Moves the position counter on.', 'The next node has the next position number.', 'pos grows by one.', 'Nothing simpler keeps the position in step.', 'Keeping a counter in step with a traversal.'),
      N(19, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the head to the end.', 'A new empty array, filled by the walk below.', 'Returning the head would be the linked-list answer; values are easier to check.', 'Reading a list back into an array.'),
      N(20, 'Walks the edited list from the head.', 'The links never changed, so the head is still node 0.', 'q follows next from 0 until null.', 'A for-of over val would ignore the links.', 'Traversing a list to read it out.'),
      N(21, 'Adds this node\'s current value to the answer.', 'Every node is read once, in list order.', 'push appends val[q].', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(23, 'Returns the values of the edited list.', 'The stretch now reads backwards; the rest is unchanged.', 'out was filled by the walk above.', 'Returning val directly happens to match because links never moved.', 'The end of a two-pass copy method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(r − l + 1)', reason: 'Two walks over at most n nodes; the stack holds the right − left + 1 values of the stretch (the val copy and the answer array are for display).' },
  },
  optimal: {
    name: 'One pass: move each next node to the front of the stretch',
    idea: 'Put a dummy node before the head and walk to the node just before position left (before). The node after it, first, will end up last in the stretch. Then, right − left times, unhook the node right after first and plug it in directly after before. Each move puts one more node at the front of the stretch, so after the last move the stretch is reversed. Only links change, in one pass, with O(1) extra memory.',
    watch: ['next', 'before', 'k', 'first', 'moved', 'out', 'q'],
    listing: `function solve({ values, left, right }) {
  const n = values.length;
  const next = values.map((_, i) => (i + 1 < n ? i + 1 : null));
  next.push(0);
  let before = n;
  for (let k = 1; k < left; k++) {
    before = next[before];
  }
  const first = next[before];
  for (let k = 0; k < right - left; k++) {
    const moved = next[first];
    next[first] = next[moved];
    next[moved] = next[before];
    next[before] = moved;
  }
  const out = [];
  for (let q = next[n]; q !== null; q = next[q]) {
    out.push(values[q]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Remembers how many nodes there are, n.', 'The dummy node gets index n, just past the real nodes.', 'values.length read once.', 'Counting by walking the list would cost an extra pass.', 'Reserving a slot after the data for a helper node.'),
      N(3, 'Builds the list: next[i] is the node after node i, and the last node points to null.', 'This is the singly linked list the problem hands over; only next changes from here on.', 'Each index points to the one after it; the last index gets null.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a cursor list).'),
      N(4, 'Adds a dummy node n that points at the head.', 'When left is 1 the head itself moves; a dummy means the node before the stretch always exists.', 'push adds slot n with link 0, the head.', 'Without it, left = 1 needs its own branch to update the head.', 'Using a dummy head to remove special cases.'),
      N(5, 'Starts before on the dummy node.', 'before will stop at the node just ahead of position left.', 'Index n is the dummy.', 'Starting at the head would make left = 1 impossible to express.', 'Starting a walk from a dummy head.'),
      N(6, 'Steps left − 1 times along the list.', 'From the dummy, left − 1 steps land on position left − 1, the node before the stretch.', 'k counts from 1 up to left − 1.', 'A while loop with a counter does the same.', 'Walking a fixed number of steps in a list.'),
      N(7, 'Moves before one node forward.', 'Each step brings it closer to the node before the stretch.', 'before takes the index its link points at.', 'Nothing simpler moves a pointer along a list.', 'Advancing a pointer in a list.'),
      N(9, 'Marks first, the node at position left.', 'It stays put while the others are moved in front of it, so it ends up last in the stretch.', 'first = next[before], read once and never changed.', 'Tracking the current front instead works too but needs one more update per move.', 'Anchoring the node that will become the tail of a reversed part.'),
      N(10, 'Repeats the move right − left times.', 'A stretch of m nodes needs m − 1 moves to be reversed.', 'k counts from 0 to right − left − 1; zero moves when left equals right.', 'Reversing the stretch with prev/cur and reconnecting both ends also works, with more bookkeeping.', 'Reversing by repeated head insertion.'),
      N(11, 'Picks moved, the node right after first.', 'That node is next to be brought to the front of the stretch.', 'moved = next[first].', 'Taking nodes from any other place would break the order.', 'Choosing the node to unhook.'),
      N(12, 'Unhooks moved by linking first past it.', 'first now skips moved and points at the node after it.', 'next[first] takes next[moved].', 'Doing this after the next two lines would lose the link to the rest.', 'Removing a node from a singly linked list.'),
      N(13, 'Points moved at the current front of the stretch.', 'moved is about to become the new front, so it must lead to the old front.', 'next[moved] takes next[before], the old front.', 'Pointing it at first would drop the nodes already moved.', 'Inserting a node at the head of a sublist.'),
      N(14, 'Links before to moved, making it the new front.', 'The part ahead of the stretch now leads straight into moved.', 'next[before] takes moved.', 'This must come last, after moved already points at the old front.', 'Finishing a head insertion.'),
      N(16, 'Starts an empty list to read the answer into.', 'The answer is shown as the values from the head to the end.', 'A new empty array, filled by the walk below.', 'Returning next[n] alone would be the linked-list answer.', 'Reading a list back into an array.'),
      N(17, 'Walks the list from the real head, the node after the dummy.', 'If left was 1 the head changed, and next[n] always holds the current one.', 'q starts at next[n] and follows next until null.', 'Starting at node 0 would start in the middle when the head moved.', 'Traversing a list from a dummy head.'),
      N(18, 'Adds this node\'s value to the answer.', 'Every node is read once, in its new order.', 'push appends values[q]; values were never changed.', 'Building a string would make comparing harder.', 'Collecting values during a traversal.'),
      N(20, 'Returns the values in their new order.', 'The stretch from left to right now reads backwards.', 'out was filled by the walk above.', 'Returning next[n] would be the head of the re-linked list.', 'The end of a one-pass re-linking method.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One walk to position left − 1 and right − left constant-time moves, at most n steps in all; only the dummy and a few pointers are added (the answer array is for display).' },
  },
  teaching: {
    statement: 'A singly linked list is given, together with two positions left ≤ right, counted from 1 at the head. Reverse the order of the nodes from position left to position right, leave every other node where it is, and return the head of the resulting list.',
    inputFormat: 'values: the node values from head to tail, separated by commas. left, right: two positions, 1 ≤ left ≤ right ≤ number of nodes.',
    outputFormat: 'The values of the resulting list from head to tail, in brackets.',
    intuition: 'Stand on the node just before the stretch. The first node of the stretch will end up as its last one; every other node of the stretch just has to be lifted out and dropped in at the front, one at a time. A dummy node in front of the head makes "the node before the stretch" exist even when left is 1.',
    bruteForce: 'Collect the stretch\'s values on a stack, then walk again and write them back popped: O(n) time, O(right − left + 1) extra memory, and it changes values instead of links.',
    optimal: 'Dummy head, walk to the node before position left, then right − left head insertions into the stretch: O(n) time, O(1) extra memory, one pass.',
    edgeCases: ['A single node: left = right = 1 and nothing changes.', 'left = right: zero moves, the list is unchanged.', 'left = 1: the head itself changes, which the dummy node handles.', 'right = n: the stretch runs to the tail, and first ends up pointing to null.', 'Negative values change nothing: positions decide, not values.'],
    mistakes: ['Counting positions from 0 instead of 1.', 'Forgetting the case left = 1, where the head of the list changes.', 'Doing the three link updates in the wrong order and losing the rest of the list.', 'Swapping values instead of nodes when the interviewer asked for the links to change.'],
    hints: ['Which node needs to point at the new front of the stretch, and how do you reach it when left is 1?', 'If the first node of the stretch stays put, how many nodes have to be moved in front of it?'],
    interview: 'Clarify that positions are 1-based and that nodes, not values, should move. Mention the stack version first, then the dummy-head plus head-insertion pass. Walk through the three link updates on a three-node stretch to show the order is safe.',
  },
  examples: [
    { name: 'Middle stretch reversed', raw: { values: '3, 8, -1, 6, 2, 9', left: '2', right: '5' }, why: 'Positions 2 to 5 (8, -1, 6, 2) flip to 2, 6, -1, 8; the head and tail stay.' },
    { name: 'Single node', raw: { values: '-7', left: '1', right: '1' }, why: 'The smallest list: there is nothing to move.' },
    { name: 'Whole list from the head', raw: { values: '1, 2, 3, 4', left: '1', right: '4' }, why: 'left = 1 changes the head; the dummy node makes it work without a special case.' },
    { name: 'left equals right', raw: { values: '5, 0, 5', left: '2', right: '2' }, why: 'A stretch of one node needs zero moves.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 20 : 500;
    const values = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const a = randInt(rand, 1, n);
    const b = randInt(rand, 1, n);
    return { values: values.join(', '), left: S(Math.min(a, b)), right: S(Math.max(a, b)) };
  },
});
