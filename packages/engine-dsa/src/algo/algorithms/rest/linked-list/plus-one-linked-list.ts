import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly values: number[];
}

/** What a listing returns (a head node, cloned) or what the oracle returns (the digits). */
type Out = number[] | { readonly val: number; readonly next: unknown } | null;

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);

/** The nodes reached from `head` by following `next` (stops on a repeat or after 64). */
function walk(head: unknown): Obj[] {
  const out: Obj[] = [];
  const seen = new Set<Obj>();
  let p: unknown = head;
  while (isObj(p) && !seen.has(p) && out.length < 64) {
    seen.add(p);
    out.push(p);
    p = p['next'];
  }
  return out;
}

const valOf = (n: Obj): number => (typeof n['val'] === 'number' ? n['val'] : 0);

/** The values of a list, head first. */
function valuesOf(o: Out): number[] {
  return Array.isArray(o) ? o : walk(o).map(valOf);
}

/**
 * Draws the list that starts at `head`. Each mark is a watched node (a separate copy), placed by
 * how many nodes follow it: in a list without loops that number fixes its position.
 */
function listPic(head: unknown, marks: Readonly<Record<string, unknown>>): Viz {
  const vals = walk(head).map(valOf);
  const n = vals.length;
  const m: Record<string, number | null> = {};
  for (const [k, x] of Object.entries(marks)) {
    if (x === null) {
      m[k] = null;
      continue;
    }
    if (!isObj(x)) continue;
    const tail = walk(x).map(valOf);
    const pos = n - tail.length;
    if (pos >= 0 && tail.every((t, j) => t === vals[pos + j])) m[k] = pos;
  }
  return { kind: 'list', nodes: vals.map((value, id) => ({ id, value, next: id + 1 < n ? id + 1 : null })), head: n > 0 ? 0 : null, marks: m };
}

const header = solveNote(
  'builds the list from the digits, adds one to the number it spells and returns the head of the result',
  'values (node i holds values[i], most significant digit first)',
  'Writing the ListNode class in the listing shows exactly what a node is: a value and a link to the next node.',
  'Big-number arithmetic stored one digit per node: counters, version numbers, odometers.',
);

const build = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last digit back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(3, 'Walks the digits from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the digits in their original order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, head) runs the constructor below; head then points at it.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const nodeClass = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is one digit plus a link to the next digit; nothing else is needed.', 'A constructor that stores the two fields; the class has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value and a link.', 'Every node in the list, old or new, is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the digit in the node as val.', 'The digit is what the walk reads and what the +1 changes.', 'An assignment to this.val.', 'A longer name such as digit would read well but the usual name is val.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the link to the following node as next.', 'The link is what makes separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would make the null checks fail.', 'Storing a node\'s link.'),
];

const showList = (what: string) => (_v: unknown, _i: unknown, c: unknown): string => `${what} Returns the list [${valuesOf(c as Out).join(', ')}].`;

/** The answer worked out on whole numbers, with BigInt: no list, no digit-by-digit carry. */
function plusOne(values: ReadonlyArray<number>): number[] {
  const n = BigInt(values.join('')) + 1n;
  return n.toString().split('').map(Number);
}

export const plusOneLinkedList = problem<In, Out>({
  id: 'plus-one-linked-list',
  title: 'Plus One Linked List',
  source: restCredit(464, 'Plus One Linked List', [
    tufPage('plus-one-linked-list', 'Plus One Linked List'),
    doocs(369, 'Plus One Linked List'),
    leetcode('plus-one-linked-list', 369, 'Plus One Linked List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0464'],
  fields: [{ name: 'values', label: 'Digits (head first)', hint: 'Digits 0 to 9 separated by commas, most significant first. 1 to 10 of them; no leading 0 unless the number is just 0.' }],
  limits: '1–10 nodes, each a digit 0 to 9, no leading 0 except the number 0 itself. (The original allows up to 100 nodes; ten keeps every node visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 10, lo: 0, hi: 9 });
    if (!v.ok) return v;
    if (v.input.length > 1 && v.input[0] === 0) return err('values', 'The first digit may be 0 only when the number is just 0; remove the leading 0.');
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return plusOne(values);
  },
  format: (o) => `[${valuesOf(o).join(', ')}]`,
  pic(v) {
    return listPic(isObj(v['dummy']) ? v['dummy'] : v['head'], { notNine: v['notNine'], cur: v['cur'] });
  },
  brute: {
    name: 'Copy the digits out, add one, build a new list',
    idea: 'Read the digits into an array, add one at the right end with the school carry rule (9 becomes 0 and the carry moves left), and build a fresh list from the array. Easy to check, but it copies every digit and builds a second list.',
    watch: ['i', 'head', 'cur', 'digits', 'k', 'j', 'out'],
    pic(v) {
      return listPic(isObj(v['out']) ? v['out'] : v['head'], { cur: v['cur'] });
    },
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  const digits = [];
  let cur = head;
  while (cur !== null) {
    digits.push(cur.val);
    cur = cur.next;
  }
  let k = digits.length - 1;
  while (k >= 0 && digits[k] === 9) {
    digits[k] = 0;
    k--;
  }
  if (k < 0) {
    digits.unshift(1);
  } else {
    digits[k] += 1;
  }
  let out = null;
  for (let j = digits.length - 1; j >= 0; j--) {
    out = new ListNode(digits[j], out);
  }
  return out;
}
class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`,
    say: { 26: showList('Returns the head of the new list.') },
    notes: [
      header,
      ...build,
      N(6, 'Makes an empty array for the digits.', 'An array can be read from the right, which a singly linked list cannot.', 'A new empty array; the walk below fills it.', 'Turning the digits into one Number would overflow past about 15 digits.', 'Copying a list into an array for random access.'),
      N(7, 'Puts cur on the head of the list.', 'The walk reads the digits from the first node to the last.', 'cur is a reference to a node, not a copy.', 'A for loop with cur would hide the step that moves it.', 'Starting a list traversal.'),
      N(8, 'Keeps walking while there is a node under cur.', 'Every digit has to be copied once.', 'The last node\'s next is null, which ends the loop.', 'Counting nodes first would need a second walk.', 'Traversing a singly linked list.'),
      N(9, 'Copies this node\'s digit into the array.', 'The array keeps the digits in the same order as the list.', 'push appends cur.val at the end.', 'unshift would store them reversed, which some solutions prefer.', 'Collecting values during a traversal.'),
      N(10, 'Moves cur on to the next node.', 'The walk must reach the last digit.', 'cur takes the value of cur.next.', 'Forgetting this line makes the loop run forever.', 'Advancing a list pointer.'),
      N(12, 'Puts k on the last digit, where adding one starts.', 'Addition starts at the least significant digit, the rightmost one.', 'The last index of the array.', 'Reversing the array first would let k start at 0.', 'Right-to-left digit arithmetic.'),
      N(13, 'Keeps going while the digit under k is a 9.', 'A 9 plus one is 10: it becomes 0 and the carry moves one place left.', 'Stops at the first digit below 9, or when k runs off the left end.', 'Tracking a carry variable through every digit does the same with more steps.', 'Propagating a carry through trailing 9s.'),
      N(14, 'Turns this 9 into a 0.', '9 + 1 leaves 0 in this place and carries 1.', 'A plain assignment.', 'Computing (9 + 1) % 10 gives the same 0.', 'Writing the digit left behind by a carry.'),
      N(15, 'Moves k one place to the left.', 'The carry now has to be added to the next more significant digit.', 'k shrinks by one.', 'Nothing simpler moves the carry left.', 'Stepping a carry towards the front.'),
      N(17, 'Checks whether the carry ran past the first digit.', 'That only happens when every digit was 9, like 99 + 1.', 'k is -1 after the loop in that case.', 'Checking digits[0] === 0 afterwards also detects it.', 'Handling a number that grows by one digit.'),
      N(18, 'Puts a 1 in front of all the zeros.', 'All 9s plus one is 1 followed by zeros, one digit longer.', 'unshift inserts 1 at index 0.', 'Building a new array [1, ...digits] does the same.', 'Growing a number by one digit at the front.'),
      N(20, 'Adds the carry to the first digit that is not 9.', 'That digit is below 9, so it can take the 1 with no further carry.', 'digits[k] grows by one.', 'Adding to digits.length - 1 directly is wrong when the last digit is 9.', 'Finishing an addition once the carry stops.'),
      N(22, 'Starts the answer list as empty.', 'A brand new list is built from the array.', 'out is null until the first node is put in front.', 'Writing the digits back into the old nodes would also work, except when the number grows.', 'Building a result list.'),
      N(23, 'Walks the result digits from the last back to the first.', 'Putting each new node in front keeps the original order.', 'j runs from digits.length - 1 down to 0.', 'A forward loop with a tail pointer gives the same list.', 'Prepending to build a list in order.'),
      N(24, 'Puts a node holding digits[j] in front of the answer list.', 'This node becomes the first node of the answer built so far.', 'new ListNode(digit, out), then out points at it.', 'Two lines (create, then link) do the same.', 'Prepending to a singly linked list.'),
      N(26, 'Returns the head of the new list.', 'The new list spells the original number plus one.', 'out is the first node of the result.', 'Returning the digits array would skip the list the task asks for.', 'The end of a copy-compute-rebuild method.'),
      ...nodeClass(28),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk copies the n digits, the carry loop visits at most n of them, and the rebuild makes n or n + 1 new nodes; the array and the new list both take O(n) memory.' },
  },
  optimal: {
    name: 'Find the last digit that is not 9',
    idea: 'Only the trailing 9s and the digit just before them change. Put a dummy 0 node in front, walk once remembering the last node whose digit is not 9, add one to it and turn every node after it into 0. If the dummy itself took the 1, it becomes the new head.',
    watch: ['i', 'head', 'dummy', 'notNine', 'cur'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  const dummy = new ListNode(0, head);
  let notNine = dummy;
  let cur = head;
  while (cur !== null) {
    if (cur.val !== 9) {
      notNine = cur;
    }
    cur = cur.next;
  }
  notNine.val += 1;
  cur = notNine.next;
  while (cur !== null) {
    cur.val = 0;
    cur = cur.next;
  }
  if (dummy.val === 1) {
    return dummy;
  }
  return head;
}
class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`,
    say: {
      22: showList('Returns the dummy node, which now holds the leading 1.'),
      24: showList('Returns the original head; the list kept its length.'),
    },
    notes: [
      header,
      ...build,
      N(6, 'Puts a dummy node holding 0 in front of the head.', 'If every digit is 9 the number gains a digit; the dummy is ready to become that leading 1.', 'new ListNode(0, head) links the dummy to the real first node.', 'Creating a new head only when needed works too but needs a special case.', 'Dummy (sentinel) nodes that remove edge cases at the front.'),
      N(7, 'Starts notNine at the dummy.', 'If no real digit is below 9, the dummy is the one that takes the carry.', 'notNine is a reference to a node.', 'Starting at null would need an extra check after the walk.', 'Remembering the last position that meets a condition.'),
      N(8, 'Puts cur on the real head.', 'The walk looks at every real digit once.', 'cur starts at head; the dummy is skipped.', 'Starting at the dummy works too since its 0 is not 9.', 'Starting a list traversal.'),
      N(9, 'Keeps walking while there is a node under cur.', 'The last digit below 9 can be anywhere, so the whole list is read.', 'Stops when cur becomes null after the last node.', 'Recursion to the end and back is the other common way.', 'Traversing a singly linked list.'),
      N(10, 'Checks whether this digit is below 9.', 'A digit below 9 can absorb a carry; a 9 passes it on.', 'Compares cur.val with 9.', 'Checking the digit after cur would need look-ahead.', 'Scanning for the last element that is not a given value.'),
      N(11, 'Remembers this node as the last digit below 9 so far.', 'Later nodes overwrite it, so after the walk it is the last such digit.', 'notNine points at the same node as cur.', 'Storing its position instead would need a second walk to find it.', 'Keeping the latest match while scanning.'),
      N(13, 'Moves cur on to the next node.', 'The walk must reach the end of the list.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(15, 'Adds one to the last digit that is not 9.', 'Every digit after it is a 9, so the +1 carries all the way back to here and stops.', 'notNine.val grows by one; it was at most 8, so no new carry.', 'Adding at the tail and carrying back needs the list reversed or a stack.', 'Applying a carry where it stops.'),
      N(16, 'Puts cur on the node after the one that took the carry.', 'Every node from here to the end held a 9.', 'cur = notNine.next; null if notNine was the last node.', 'Walking from head again and skipping would cost an extra pass.', 'Starting a second walk from a remembered node.'),
      N(17, 'Keeps going while there are trailing 9s left.', 'Each of those 9s becomes 0 when the carry passes through.', 'Stops at the end of the list.', 'Counting the 9s during the first walk would also work.', 'Traversing the tail of a list.'),
      N(18, 'Turns this 9 into a 0.', '9 + carry leaves 0 in this place.', 'An assignment to cur.val.', 'Computing (cur.val + 1) % 10 gives the same 0.', 'Writing the digit left behind by a carry.'),
      N(19, 'Moves cur on to the next node.', 'All the trailing 9s must be reset.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(21, 'Checks whether the dummy took the carry.', 'It did only when every digit was 9; then the number grew by one digit.', 'The dummy started at 0, so 1 means it was incremented.', 'Comparing notNine with dummy says the same thing.', 'Deciding whether a sentinel becomes real.'),
      N(22, 'Returns the dummy as the new head.', 'It now holds the leading 1 and links to all the zeros.', 'dummy is the first node of the answer.', 'Making a new node here instead is fine but the dummy is ready.', 'Promoting a sentinel to a real node.'),
      N(24, 'Returns the original head.', 'The number kept its length; the dummy is just dropped.', 'head is still the first real digit.', 'Returning dummy.next is the same node.', 'Dropping a sentinel at the end.'),
      ...nodeClass(26),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One walk finds the last digit below 9 and a second partial walk resets the trailing 9s; only the dummy node and two pointers are added.' },
  },
  teaching: {
    statement: 'A non-negative whole number is stored in a singly linked list, one digit per node, with the most significant digit at the head. Add one to the number and return the head of the list that holds the result. The number has no leading zeros unless it is 0 itself.',
    inputFormat: 'values: the digits from head to tail, each 0 to 9, separated by commas.',
    outputFormat: 'The digits of the result list from head to tail, in brackets, for example [1, 0, 0].',
    intuition: 'Adding one only disturbs the run of 9s at the end: each 9 becomes 0, and the digit just before them goes up by one. So the only thing to find is the last digit that is not 9. A dummy 0 in front covers the case where every digit is 9.',
    bruteForce: 'Copy the digits into an array, add one from the right with a carry, then build a new list from the array: O(n) time and O(n) extra memory.',
    optimal: 'Dummy 0 in front; one walk to find the last node whose digit is not 9; add one to it and set every later node to 0; return the dummy if it became 1, otherwise the old head. O(n) time, O(1) extra memory.',
    edgeCases: ['All digits are 9 (like 9, 9): the answer is one digit longer, 1 followed by zeros.', 'The number 0 (a single node holding 0): the answer is the single node 1.', 'A single node that is not 9: just that digit plus one.', 'A 9 in the middle with a smaller last digit: only the last digit changes.'],
    mistakes: ['Turning the list into a Number: it overflows long before 100 digits.', 'Forgetting the all-9s case, so the leading 1 is lost.', 'Adding one to the last node without handling a carry when it is 9.'],
    hints: ['Which digits can change when you add one? Look at what happens to a run of 9s at the end.', 'Is there a way to avoid a special case when the carry falls off the front of the list?'],
    interview: 'Clarify that digits are stored most significant first, so you cannot start adding at the head. Mention reversing, recursion or a stack as options, then give the one-pass "last digit that is not 9" method with a dummy head for O(1) extra memory.',
  },
  examples: [
    { name: 'Trailing nines carry back', raw: { values: '5, 2, 9, 9' }, why: 'The two trailing 9s become 0 and the 2 becomes 3, giving 5, 3, 0, 0.' },
    { name: 'Every digit is 9', raw: { values: '9, 9, 9' }, why: 'The carry runs off the front, so the dummy becomes the leading 1: 1, 0, 0, 0.' },
    { name: 'The number zero', raw: { values: '0' }, why: 'A single node holding 0 becomes the single node 1.' },
    { name: 'A 9 in the middle stays', raw: { values: '3, 9, 4' }, why: 'Only the last digit changes; the 9 in the middle is not part of a trailing run.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nines = rand() < 0.4;
    const digits = Array.from({ length: n }, (_, i) => {
      if (nines && rand() < 0.7) return 9;
      return i === 0 && n > 1 ? randInt(rand, 1, 9) : randInt(rand, 0, 9);
    });
    return { values: digits.map(S).join(', ') };
  },
});
