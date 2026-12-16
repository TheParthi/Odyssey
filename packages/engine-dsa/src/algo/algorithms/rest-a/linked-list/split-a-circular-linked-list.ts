import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly values: number[];
}

type Out = [number[], number[]];

const header = solveNote(
  'cuts a circular linked list into two circular lists, the first holding the first half (one extra node when the count is odd)',
  'values (node i holds values[i]; the listing links them into a circle)',
  'Nodes live in an array and a link is the index of the next node, so every pointer is a small number you can watch.',
  'Splitting a round-robin ring of workers or players into two rings.',
);

/** The nodes and their current links, with the named pointers marked. */
function ringPic(values: ReadonlyArray<number>, next: unknown, marks: Record<string, unknown>): Viz {
  const links = Array.isArray(next) ? (next as number[]) : values.map((_, i) => (i + 1) % values.length);
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) if (typeof x === 'number') m[k] = x;
  return {
    kind: 'list',
    nodes: values.map((value, id) => ({ id, value, next: links[id] ?? null })),
    head: 0,
    marks: m,
  };
}

export const splitACircularLinkedList = problem<In, Out>({
  id: 'split-a-circular-linked-list',
  title: 'Split a Circular Linked List',
  source: restCredit(1022, 'Split a Circular Linked List', [
    page('TakeUForward practice page: "Split a Circular Linked List"', 'https://takeuforward.org/practice/dsa/split-a-circular-lined-list'),
    doocs(2674, 'Split a Circular Linked List'),
    leetcode('split-a-circular-linked-list', 2674, 'Split a Circular Linked List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t1022'],
  fields: [{ name: 'values', label: 'Node values (in ring order)', hint: 'Whole numbers from 0 to 999, separated by commas. 2 to 10 of them; the last node links back to the first.' }],
  limits: '2–10 nodes, values 0–999. (The original allows up to 100,000 nodes with values up to 10^9; ten keeps every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 2, max: 10, lo: 0, hi: 999 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    const cut = values.length - Math.floor(values.length / 2);
    return [values.slice(0, cut), values.slice(cut)];
  },
  format: ([a, b]) => `[${a.join(', ')}] | [${b.join(', ')}]`,
  pic(v, input) {
    return ringPic(input.values, v['next'], { slow: v['slow'], fast: v['fast'], second: v['second'], p: v['p'] });
  },
  brute: {
    name: 'Count the nodes, then walk to the cut',
    idea: 'Go round the circle once to count the nodes, work out the size of the first half (rounded up), walk to the last node of that half, then walk on to the last node of the whole ring. Re-link those two nodes and both halves are circles. Correct and O(1) memory, but it goes round the ring about twice.',
    watch: ['next', 'count', 'size', 'end', 'second', 'last', 'p', 'first', 'rest'],
    pic(v, input) {
      return ringPic(input.values, v['next'], { end: v['end'], second: v['second'], last: v['last'], p: v['p'] });
    },
    listing: `function solve({ values }) {
  const next = values.map((_, i) => (i + 1) % values.length);
  const head = 0;
  let count = 1;
  for (let p = next[head]; p !== head; p = next[p]) {
    count++;
  }
  const size = Math.ceil(count / 2);
  let end = head;
  for (let k = 1; k < size; k++) {
    end = next[end];
  }
  const second = next[end];
  let last = second;
  while (next[last] !== head) {
    last = next[last];
  }
  next[end] = head;
  next[last] = second;
  const first = [values[head]];
  for (let p = next[head]; p !== head; p = next[p]) {
    first.push(values[p]);
  }
  const rest = [values[second]];
  for (let p = next[second]; p !== second; p = next[p]) {
    rest.push(values[p]);
  }
  return [first, rest];
}`,
    notes: [
      header,
      N(2, 'Builds the ring: next[i] is the node after node i, and the last node points back to node 0.', 'This is the circular list the problem hands over; everything after works only through next.', '(i + 1) % length sends every node to its successor and wraps the last one to 0.', 'Objects with a .next reference are the usual form; indices make each pointer printable.', 'Setting up a linked list stored in an array (a "static" or cursor list).'),
      N(3, 'Names node 0 as head.', 'The walk starts and stops at the head, because a circle has no null at the end.', 'A constant: the head is the first node given.', 'Any node could serve as the start, but the first half must start at the head.', 'Fixing a reference point on a circular list.'),
      N(4, 'Starts the count at 1 for the head itself.', 'The loop below counts the other nodes, so the head is counted here.', 'A plain counter.', 'Starting at 0 and counting the head in the loop needs a different stopping test.', 'Counting the length of a list before using it.'),
      N(5, 'Walks round the ring from the node after the head until it comes back to the head.', 'Coming back to the head is the only way to know the circle is complete.', 'p starts at next[head] and follows next until p equals head.', 'Testing p !== null as in a straight list would loop forever on a circle.', 'Traversing a circular list exactly once.'),
      N(6, 'Counts one more node.', 'Every node other than the head is passed once on the way round.', 'count grows by one.', 'Storing the nodes in an array would also give the count, at O(n) memory.', 'Measuring a list\'s length.'),
      N(8, 'Works out how many nodes go in the first half.', 'The first half takes the extra node when the count is odd.', 'Math.ceil(count / 2): 5 nodes gives 3, 6 nodes gives 3.', 'count - Math.floor(count / 2) gives the same number.', 'Turning a length into a split point.'),
      N(9, 'Puts end on the head, the first node of the first half.', 'end will walk to the last node of the first half.', 'It starts on node 0.', 'Walking with an index i instead of a node needs the nodes in an array.', 'Starting a walk to a known position.'),
      N(10, 'Moves end forward size - 1 times.', 'After size - 1 steps end sits on the last node of the first half.', 'k counts the steps from 1 up to size - 1.', 'Counting from 0 to size would overshoot by one node.', 'Walking a pointer a fixed number of steps.'),
      N(11, 'Steps end to the next node.', 'Each step moves one node deeper into the first half.', 'end takes the index stored in next[end].', 'Nothing simpler moves a pointer along a list.', 'Advancing a pointer in a linked list.'),
      N(13, 'Remembers second, the node right after end: the head of the second half.', 'Once end is re-linked, this node can no longer be reached from end, so it must be saved now.', 'second = next[end] before any link is changed.', 'Re-linking end first would lose the second half.', 'Saving a link before cutting it.'),
      N(14, 'Puts last on second, ready to find the last node of the ring.', 'The final node must be re-linked to point at second instead of the head.', 'last starts at the second half\'s head.', 'Remembering the node before head during the count would save this walk.', 'Starting a walk to the tail of a list.'),
      N(15, 'Keeps walking while the node after last is not the head.', 'The node whose next is the head is the last node of the ring.', 'The condition reads next[last] and compares it with head.', 'Testing last !== head would walk one node too far.', 'Finding the tail of a circular list.'),
      N(16, 'Steps last to the next node.', 'It has not reached the tail yet.', 'last takes the index in next[last].', 'The fast and slow pointer version gets here without this second walk.', 'Advancing a pointer in a linked list.'),
      N(18, 'Closes the first half: end now points back to the head.', 'The first half must be a circle of its own.', 'next[end] is overwritten with head.', 'Doing this before saving second would have lost the second half.', 'Re-linking to cut a list.'),
      N(19, 'Closes the second half: last now points to second.', 'The tail used to point to the head; now it points to its own half\'s start.', 'next[last] is overwritten with second.', 'Leaving it would make the second half run into the first.', 'Re-linking to close a ring.'),
      N(20, 'Starts reading the first circle with the head\'s value.', 'The answer is given as the values of each circle in order.', 'A new array holding values[head].', 'Returning the two head indices would be the linked-list answer; values are easier to check.', 'Reading a list back into an array.'),
      N(21, 'Walks the first circle until it returns to the head.', 'The re-linked circle must close at the head, which proves the split worked.', 'p follows next from the node after head and stops at head.', 'A for loop keeps the start, test and step on one line.', 'Traversing a circular list once.'),
      N(22, 'Adds this node\'s value to the first circle\'s list.', 'Every node of the first half is read once.', 'push appends values[p].', 'Building a string instead would make comparing harder.', 'Collecting values during a traversal.'),
      N(24, 'Starts reading the second circle with its head\'s value.', 'The second circle starts at second.', 'A new array holding values[second].', 'The same walk as above, from a different start.', 'Reading a list back into an array.'),
      N(25, 'Walks the second circle until it returns to second.', 'The second circle closes at its own head.', 'p follows next from the node after second.', 'Stopping at head would loop forever here, since head is not in this circle.', 'Traversing a circular list once.'),
      N(26, 'Adds this node\'s value to the second circle\'s list.', 'Every node of the second half is read once.', 'push appends values[p].', 'Nothing simpler collects the values.', 'Collecting values during a traversal.'),
      N(28, 'Returns both circles\' values, first half first.', 'The task asks for the two lists in this order.', 'An array of two arrays.', 'Returning [second, first] would swap the halves.', 'Handing back a pair of results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One full lap to count, about half a lap to reach the cut and half a lap to reach the tail; only a few indices are kept besides the list itself.' },
  },
  optimal: {
    name: 'Fast and slow pointers, one lap',
    idea: 'Move slow one node and fast two nodes at a time from the head. When fast is on the last node, or one before it, slow is on the last node of the first half. Step fast to the true last node if needed, then re-link slow to the head and fast to the node after slow.',
    watch: ['next', 'slow', 'fast', 'second', 'p', 'first', 'rest'],
    listing: `function solve({ values }) {
  const next = values.map((_, i) => (i + 1) % values.length);
  const head = 0;
  let slow = head;
  let fast = head;
  while (next[fast] !== head && next[next[fast]] !== head) {
    slow = next[slow];
    fast = next[next[fast]];
  }
  if (next[next[fast]] === head) {
    fast = next[fast];
  }
  const second = next[slow];
  next[fast] = second;
  next[slow] = head;
  const first = [values[head]];
  for (let p = next[head]; p !== head; p = next[p]) {
    first.push(values[p]);
  }
  const rest = [values[second]];
  for (let p = next[second]; p !== second; p = next[p]) {
    rest.push(values[p]);
  }
  return [first, rest];
}`,
    notes: [
      header,
      N(2, 'Builds the ring: next[i] is the node after node i, and the last node points back to node 0.', 'This is the circular list the problem hands over; the algorithm only follows next.', '(i + 1) % length links every node to its successor and wraps the last to 0.', 'Node objects with .next references would work the same way.', 'Setting up a linked list stored in an array.'),
      N(3, 'Names node 0 as head.', 'Both pointers start here, and arriving back here is how the end is detected.', 'A constant index.', 'There is no null in a circle, so the head plays the role of the end marker.', 'Fixing a reference point on a circular list.'),
      N(4, 'Puts slow on the head.', 'slow moves one node per round and will stop at the end of the first half.', 'slow starts at index 0.', 'Starting slow one node ahead would put the extra node in the second half.', 'Setting up the tortoise of a fast/slow pair.'),
      N(5, 'Puts fast on the head.', 'fast moves two nodes per round, so it covers the ring while slow covers half.', 'fast starts at index 0.', 'Counting the nodes first is the two-pass alternative.', 'Setting up the hare of a fast/slow pair.'),
      N(6, 'Keeps going while fast can take two more steps without reaching the head.', 'If the node after fast, or the one after that, is the head, fast is at the end of the ring.', 'Two look-ahead tests joined by &&; the second is read only when the first holds.', 'Testing only next[fast] would let fast jump over the head on even counts.', 'The loop of a fast/slow pointer search for the middle.'),
      N(7, 'Moves slow one node forward.', 'slow advances at half fast\'s speed.', 'slow takes next[slow].', 'Moving slow after fast makes no difference here.', 'The slow step of the pair.'),
      N(8, 'Moves fast two nodes forward.', 'Two steps per round makes slow land in the middle when fast finishes.', 'fast takes next[next[fast]].', 'Three steps would land slow at a third of the ring instead.', 'The fast step of the pair.'),
      N(10, 'Checks whether fast stopped one node short of the end.', 'With an even count fast stops on the second-to-last node, but it must be on the last one to re-link it.', 'If two steps from fast reach the head, the node after fast is the last node.', 'Tracking the tail separately would cost another walk.', 'Fixing up the even-length case after a fast/slow search.'),
      N(11, 'Moves fast onto the last node.', 'The last node is the one whose link must change.', 'fast takes next[fast].', 'Skipping this would cut the ring in the wrong place on even counts.', 'Adjusting a pointer by one node.'),
      N(13, 'Remembers second, the node after slow: the head of the second half.', 'Once slow is re-linked, the second half is reachable only through this saved index.', 'second = next[slow] before any link changes.', 'Re-linking slow first would lose the second half.', 'Saving a link before cutting it.'),
      N(14, 'Closes the second half: the last node now points to second.', 'Before, it pointed to the head; now its own half forms a circle.', 'next[fast] is overwritten with second.', 'Doing the two re-links in the other order works too, once second is saved.', 'Re-linking to close a ring.'),
      N(15, 'Closes the first half: slow now points back to the head.', 'The first half must be a circle on its own.', 'next[slow] is overwritten with head.', 'With an odd count slow\'s half has the extra node, as the problem asks.', 'Re-linking to cut a list.'),
      N(16, 'Starts reading the first circle with the head\'s value.', 'The answer is the values of each circle in order.', 'A new array holding values[head].', 'Returning just the two head indices would be harder to check.', 'Reading a list back into an array.'),
      N(17, 'Walks the first circle until it returns to the head.', 'If the split is right, the walk closes at the head.', 'p follows next from the node after head and stops at head.', 'A while loop with p declared outside works too.', 'Traversing a circular list once.'),
      N(18, 'Adds this node\'s value to the first circle\'s list.', 'Every node of the first half is read once.', 'push appends values[p].', 'Nothing simpler collects the values.', 'Collecting values during a traversal.'),
      N(20, 'Starts reading the second circle with its head\'s value.', 'The second circle starts at second.', 'A new array holding values[second].', 'The same reading walk, from a different start.', 'Reading a list back into an array.'),
      N(21, 'Walks the second circle until it returns to second.', 'The second circle closes on its own head.', 'p follows next from the node after second.', 'Stopping at head here would never end, as head is in the other circle.', 'Traversing a circular list once.'),
      N(22, 'Adds this node\'s value to the second circle\'s list.', 'Every node of the second half is read once.', 'push appends values[p].', 'Nothing simpler collects the values.', 'Collecting values during a traversal.'),
      N(24, 'Returns both circles\' values, first half first.', 'The task asks for the two lists in this order.', 'An array of two arrays.', 'Returning the halves the other way round would be wrong.', 'Handing back a pair of results.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'fast covers the ring once while slow covers half of it, so about n/2 rounds; only a few indices are kept besides the list.' },
  },
  teaching: {
    statement: 'You are given the head of a circular linked list: the last node links back to the first. Cut it into two circular lists. The first takes the first half of the nodes in order, and gets the extra node when the count is odd; the second takes the rest. Each new list must itself be circular. Return the values of both lists, first half first.',
    inputFormat: 'values: the node values in ring order, starting at the head. The last node links back to the first.',
    outputFormat: 'The first circle\'s values, then "|", then the second circle\'s values, each in ring order from its head.',
    intuition: 'Only two links have to change: the last node of the first half must point back to the head, and the last node of the ring must point to the start of the second half. The whole job is finding those two nodes, and fast and slow pointers find both in one lap.',
    bruteForce: 'Count the nodes with one lap, walk ceil(n/2) - 1 steps to the cut, walk on to the tail, then re-link both. O(n) time, O(1) memory, about two laps.',
    optimal: 'slow moves one node, fast two, until fast is on the last or second-to-last node; nudge fast to the last node, then re-link. O(n) time, O(1) memory, one lap.',
    edgeCases: ['Two nodes → each becomes a circle of one node that points to itself.', 'An odd count, such as 5 → the first circle gets 3 nodes and the second 2.', 'An even count, such as 6 → 3 and 3; fast stops one short and must be nudged to the tail.', 'Values of 0 or repeated values do not matter; only the positions do.'],
    mistakes: ['Testing for null to find the end; a circular list has none, so the loop never stops.', 'Forgetting to close the second half: its tail still points to the old head.', 'Giving the extra node of an odd count to the second half.', 'Re-linking the cut node before saving the start of the second half.'],
    hints: ['How many links have to change for the split? Which nodes own them?', 'If one pointer moves twice as fast as another, where is the slow one when the fast one finishes a lap?'],
    interview: 'Clarify that both halves must stay circular and which half gets the extra node. Point out that only two links change. Present the count-then-walk version, then the fast/slow pointer version, and walk through the even case where fast needs one extra step.',
  },
  examples: [
    { name: 'Odd count', raw: { values: '4, 8, 15, 16, 23' }, why: 'Five nodes: the first circle takes three (4, 8, 15), the second two (16, 23).' },
    { name: 'Even count', raw: { values: '2, 0, 7, 1, 9, 6' }, why: 'Six nodes split three and three; fast stops one node short of the tail and is nudged forward.' },
    { name: 'Two nodes', raw: { values: '10, 20' }, why: 'The smallest ring: each node becomes a circle of its own.' },
    { name: 'Three nodes with a zero', raw: { values: '0, 5, 0' }, why: 'Values may be 0 and may repeat; the first circle takes two nodes.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const hi = rand() < 0.5 ? 9 : 999;
    return { values: Array.from({ length: n }, () => S(randInt(rand, 0, hi))).join(', ') };
  },
});
