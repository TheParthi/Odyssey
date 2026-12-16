import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly values: number[];
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);

/** How many nodes are reached from `node` by following `next` (stops on a repeat or after 64). */
function lengthFrom(node: unknown): number {
  const seen = new Set<Obj>();
  let p: unknown = node;
  while (isObj(p) && !seen.has(p) && seen.size < 64) {
    seen.add(p);
    p = p['next'];
  }
  return seen.size;
}

/**
 * The list as given (it never changes), with each watched node placed by how many nodes follow
 * it; printed nodes are drawn as settled through the mark "printed".
 */
function listPic(values: ReadonlyArray<number>, marks: Readonly<Record<string, unknown>>): Viz {
  const n = values.length;
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) {
    if (x === null) m[k] = null;
    else if (isObj(x)) {
      const pos = n - lengthFrom(x);
      if (pos >= 0 && pos < n) m[k] = pos;
    }
  }
  return { kind: 'list', nodes: values.map((value, id) => ({ id, value, next: id + 1 < n ? id + 1 : null })), head: n > 0 ? 0 : null, marks: m };
}

const header = solveNote(
  'builds an immutable list from the values and prints its values from the last node to the first, returning what was printed',
  'values (node i holds values[i]; the listing links them in that order)',
  'The node class is written out so its only two public methods, printValue and getNext, are visible; the solution uses nothing else.',
  'Reading a one-way chain backwards when it may not be changed: logs, read-only streams, shared lists.',
);

const build = [
  N(2, 'Makes the empty output that printValue writes to.', 'The problem only allows printing; this array records what was printed, in order.', 'Every node gets a reference to this same array.', 'Printing to the console would leave nothing to check.', 'Capturing output from a callback-style API.'),
  N(3, 'Starts with an empty list: head is null.', 'Nodes are put in front, so the list is built from the last value back to the first.', 'null means no node yet.', 'Appending at the tail would need a tail pointer too.', 'Building a singly linked list from an array.'),
  N(4, 'Walks the values from the last one back to the first.', 'Putting each node in front reverses the order, so going backwards keeps the original order.', 'i runs from values.length - 1 down to 0.', 'A forward loop with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(5, 'Puts a new node holding values[i] in front of the current head.', 'This is the setup the problem hands over; from here on the list is only read through its methods.', 'new ImmutableListNode(value, head, printed) runs the constructor below.', 'Setting fields after creation would break the "immutable" idea.', 'Prepending to a singly linked list.'),
];

const classNotes = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares the ImmutableListNode class, the list the problem hands over.', 'The task only lets a solution print a node and step to the next one.', 'A constructor plus two methods, printValue and getNext.', 'A plain object with val and next would invite changing the list.', 'Hiding a structure behind a small read-only interface.'),
  N(at + 1, 'Starts building one node.', 'Every node of the list is made here once, during setup.', 'Runs once for each new ImmutableListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node\'s value.', 'printValue prints it; the solution never reads it directly.', 'An assignment to this.val.', 'A truly private field (#val) would enforce the rule in code.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the link to the following node.', 'getNext hands this back; the solution cannot change it.', 'An assignment to this.next; null marks the last node.', 'A private field would enforce read-only access.', 'Storing a node\'s link.'),
  N(at + 4, 'Stores where printValue writes.', 'All nodes share one output, so the printed order is kept.', 'An assignment to this.out; every node gets the same array.', 'A global array would work but couples the class to one run.', 'Injecting an output sink.'),
  N(at + 6, 'Enters printValue, the only way to output a value.', 'The task allows printing, not reading, a node\'s value.', 'A method with no arguments.', 'Returning the value instead would make the problem trivial.', 'Exposing an action instead of data.'),
  N(at + 7, 'Prints this node\'s value by adding it to the output.', 'The order of these calls is the answer being checked.', 'push appends this.val to the shared array.', 'console.log would print but leave nothing to compare.', 'Recording output in call order.'),
  N(at + 9, 'Enters getNext, the only way to move along the list.', 'The solution can step forward but never backward or change links.', 'A method with no arguments.', 'Exposing next as a writable field would allow reversing the list.', 'Read-only navigation of a chain.'),
  N(at + 10, 'Returns the following node, or null at the end.', 'This is how a solution walks the list.', 'Hands back this.next unchanged.', 'Nothing simpler gives read-only access.', 'An accessor method.'),
];

const sayPrinted = (_v: unknown, _i: unknown, c: unknown): string => `Returns everything that was printed, in order: [${Array.isArray(c) ? c.map(S).join(', ') : ''}].`;

export const printImmutableLinkedListInReverse = problem<In, number[]>({
  id: 'print-immutable-linked-list-in-reverse',
  title: 'Print Immutable Linked List in Reverse',
  source: restCredit(688, 'Print Immutable Linked List in Reverse', [
    tufPage('print-immutable-linked-list-in-reverse', 'Print Immutable Linked List in Reverse'),
    doocs(1265, 'Print Immutable Linked List in Reverse'),
    leetcode('print-immutable-linked-list-in-reverse', 1265, 'Print Immutable Linked List in Reverse'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0688'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -1000 to 1000, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 nodes, values -1000 to 1000. (The original allows up to 1000 nodes; ten keeps every call visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 10, lo: -1000, hi: 1000 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return [...values].reverse();
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    return listPic(input.values, { head: v['head'] });
  },
  brute: {
    name: 'Count, then walk from the head to each position',
    idea: 'Walk once to count the n nodes. Then, for k = n - 1 down to 0, start at the head, step k times and print that node. No extra memory at all, but each print costs a walk, so the total is about n²/2 steps.',
    watch: ['i', 'head', 'printed', 'n', 'node', 'k', 'steps', 'this.val', 'this.out'],
    pic(v, input) {
      return listPic(input.values, { node: v['node'] });
    },
    listing: `function solve({ values }) {
  const printed = [];
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ImmutableListNode(values[i], head, printed);
  }
  let n = 0;
  let node = head;
  while (node !== null) {
    n++;
    node = node.getNext();
  }
  let k = n - 1;
  let steps = 0;
  while (k >= 0) {
    node = head;
    steps = 0;
    while (steps < k) {
      node = node.getNext();
      steps++;
    }
    node.printValue();
    k--;
  }
  return printed;
}
class ImmutableListNode {
  constructor(val, next, out) {
    this.val = val;
    this.next = next;
    this.out = out;
  }
  printValue() {
    this.out.push(this.val);
  }
  getNext() {
    return this.next;
  }
}`,
    say: { 25: sayPrinted },
    notes: [
      header,
      ...build,
      N(7, 'Starts the node count at 0.', 'The last position must be known before printing from the back.', 'n grows by one per node in the walk below.', 'Being told the length would skip this walk; the API does not offer it.', 'Measuring a list before indexing into it.'),
      N(8, 'Puts node on the head for the counting walk.', 'Counting starts at the first node.', 'node is a reference; nothing is copied.', 'A for loop would hide the step that moves it.', 'Starting a list traversal.'),
      N(9, 'Keeps counting while node is on a real node.', 'Every node adds one to the length.', 'Stops at null after the last node.', 'Recursion would count too, using stack space.', 'Traversing a singly linked list.'),
      N(10, 'Adds one to the count.', 'One more node has been seen.', 'n grows by one for this node.', 'Nothing simpler counts.', 'Counting during a traversal.'),
      N(11, 'Steps node forward with getNext.', 'getNext is the only allowed way to move along the list.', 'node takes the node getNext returns.', 'Reading node.next directly would break the rules of the API.', 'Advancing through a read-only list.'),
      N(13, 'Sets k to the last position, n - 1.', 'The last node is printed first.', 'Positions count from 0 at the head.', 'Counting k upward would print in the original order.', 'Iterating positions in reverse.'),
      N(14, 'Declares the step counter for each walk.', 'Each print needs a fresh walk of exactly k steps.', 'Starts at 0; reset before every walk.', 'Declaring it inside the loop is equally correct; out here it stays visible.', 'Hoisting a loop counter so it can be watched.'),
      N(15, 'Keeps going while there is a position left to print.', 'Positions n - 1, n - 2, …, 0 are printed in that order.', 'Stops after position 0 is printed and k becomes -1.', 'A for loop over k does the same.', 'The outer loop of the repeated-walk method.'),
      N(16, 'Puts node back on the head.', 'A singly linked list can only be entered at the front.', 'node = head every time.', 'Keeping a pointer from last time would need to go backward, which is impossible.', 'Restarting a walk from the head.'),
      N(17, 'Resets the step counter.', 'This walk must take exactly k steps.', 'steps goes back to 0.', 'Counting k down instead needs a copy of k.', 'Resetting a loop counter.'),
      N(18, 'Keeps stepping until node is at position k.', 'Position k is k steps from the head.', 'Compares steps with k.', 'Nothing faster exists without extra memory.', 'Walking to an index in a linked list.'),
      N(19, 'Steps node forward with getNext.', 'One step closer to position k.', 'node takes the node getNext returns.', 'Reading node.next would break the API rules.', 'Advancing through a read-only list.'),
      N(20, 'Counts this step.', 'The walk stops after k steps.', 'steps grows by one.', 'Nothing simpler counts.', 'Counting steps of a walk.'),
      N(22, 'Prints the node at position k.', 'Positions are visited from last to first, so values come out reversed.', 'Calls the node\'s own printValue method.', 'Reading node.val and printing it would break the API rules.', 'Emitting output through the allowed API.'),
      N(23, 'Moves k one position toward the head.', 'The next value to print is the one before.', 'k shrinks by one.', 'Nothing simpler moves backward.', 'Iterating positions in reverse.'),
      N(25, 'Returns everything that was printed.', 'The printed order is the answer being checked.', 'printed was filled by printValue calls.', 'Returning nothing matches the original API, but there would be nothing to check.', 'Exposing captured output.'),
      ...classNotes(27),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Printing position k needs k steps from the head, so the walks add up to about n²/2 steps; only a few counters and one pointer are kept.' },
  },
  optimal: {
    name: 'Recursion: print the rest first, then this node',
    idea: 'To print a list backwards, first print everything after the head backwards, then print the head. Recursion does exactly that: each call steps forward with getNext, and the values come out as the calls return, last node first. The call stack holds up to n calls.',
    watch: ['i', 'head', 'printed', 'this.val', 'this.out'],
    listing: `function solve({ values }) {
  const printed = [];
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ImmutableListNode(values[i], head, printed);
  }
  printReverse(head);
  return printed;
}
function printReverse(head) {
  if (head === null) {
    return;
  }
  printReverse(head.getNext());
  head.printValue();
}
class ImmutableListNode {
  constructor(val, next, out) {
    this.val = val;
    this.next = next;
    this.out = out;
  }
  printValue() {
    this.out.push(this.val);
  }
  getNext() {
    return this.next;
  }
}`,
    say: { 8: sayPrinted },
    notes: [
      header,
      ...build,
      N(7, 'Starts the backwards printing from the head.', 'printReverse prints the whole list it is given, last node first.', 'One call; it calls itself once per node.', 'An explicit stack of nodes gives the same order without recursion.', 'Handing a list to a recursive helper.'),
      N(8, 'Returns everything that was printed.', 'The printed order is the answer being checked.', 'printed was filled by printValue calls.', 'Returning nothing matches the original API, but there would be nothing to check.', 'Exposing captured output.'),
      N(10, 'Enters printReverse, which prints a list from its last node to head.', 'The task splits neatly: the rest backwards, then this node.', 'head here is whichever node this call starts at.', 'A loop with an explicit stack is the non-recursive version.', 'Recursion on the tail of a list.'),
      N(11, 'Checks for the end of the list.', 'An empty list prints nothing, which stops the recursion.', 'head is null after getNext on the last node.', 'Checking getNext() === null instead would also need a test for an empty start.', 'The base case of list recursion.'),
      N(12, 'Returns without printing.', 'There is nothing past the end to print.', 'A bare return ends this call.', 'Throwing or printing a marker would add output that should not be there.', 'Stopping a recursion.'),
      N(14, 'Prints everything after this node first, backwards.', 'Those values must all come out before this one.', 'Recurses on head.getNext(); this call waits until it returns.', 'Printing first and recursing after would give the original order.', 'Post-order processing of a list.'),
      N(15, 'Prints this node, after all the nodes behind it.', 'Now every later value is already out, so this one comes next.', 'Calls the node\'s own printValue method.', 'Reading head.val directly would break the API rules.', 'Emitting output on the way back up a recursion.'),
      ...classNotes(17),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node gets one call and one print; the calls nest n deep before the first print, so the call stack holds n frames.' },
  },
  teaching: {
    statement: 'You get the head of a singly linked list that you cannot change and cannot read directly. Each node offers only two operations: printValue, which prints that node\'s value, and getNext, which returns the next node (or null). Print every value from the last node back to the first, using only those two operations.',
    inputFormat: 'values: the node values from head to tail, whole numbers separated by commas.',
    outputFormat: 'The printed values in the order they were printed, in brackets (the list read from tail to head).',
    intuition: 'A one-way list can only be walked forwards, but the first value to print is at the far end. Something has to remember the way back: the call stack of a recursion (or an explicit stack). Recursing first and printing on the way back gives the reverse order.',
    bruteForce: 'Count the nodes, then for each position from last to first walk from the head to it and print: O(n²) time but O(1) extra memory.',
    optimal: 'Recursion: printReverse(node) calls itself on getNext() first and prints node after it returns. O(n) time and O(n) stack space.',
    edgeCases: ['A single node: it is both first and last, printed once.', 'Equal values: each node still prints once, in reverse position order.', 'Negative values print like any other.', 'A long list (1000 in the original) makes the recursion 1000 calls deep.'],
    mistakes: ['Printing before recursing, which keeps the original order.', 'Trying to reverse the links, which the immutable list does not allow.', 'Reading node.val or node.next directly instead of using the two methods.'],
    hints: ['Where does the first value you must print live, and how could you remember the way back to the head?', 'If you could print the rest of the list backwards, when would you print the head?'],
    interview: 'Give recursion or an explicit stack (O(n) time, O(n) space) and the O(n²) time, O(1) space repeated walk. Mention the middle ground: split the list into about √n blocks and print each block backwards, for O(n) time and O(√n) space.',
  },
  examples: [
    { name: 'Mixed values', raw: { values: '14, -6, 0, 33, 8' }, why: 'Five nodes with negative and zero values come out as 8, 33, 0, -6, 14.' },
    { name: 'Single node', raw: { values: '-250' }, why: 'The smallest list: one call prints, the recursion is one level deep.' },
    { name: 'Repeated values', raw: { values: '7, 7, 2' }, why: 'Equal values are separate nodes; each is printed once, in reverse.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 9 : 1000;
    const values = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    return { values: values.map(S).join(', ') };
  },
});
