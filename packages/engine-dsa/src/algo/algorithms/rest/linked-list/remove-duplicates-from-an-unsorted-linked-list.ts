import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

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
  'builds the list from the values, deletes every node whose value appears more than once in the list, and returns the head of what is left',
  'values (node i holds values[i]; the listing links them in that order)',
  'Writing the ListNode class in the listing shows exactly what a node is: a value and a link to the next node.',
  'Cleaning a chain of records where any repeated key marks all its records as suspect.',
);

const build = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(3, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the original order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, head) runs the constructor below; head then points at it.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const nodeClass = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is one value plus a link to the next node; nothing else is needed.', 'A constructor that stores the two fields; the class has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value and a link.', 'Every node, including the dummy, is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the value in the node as val.', 'The value is what gets counted and compared.', 'An assignment to this.val.', 'A longer name such as value would read well but the usual name is val.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the link to the following node as next.', 'The link is what makes separate nodes into one list, and what a deletion rewires.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would make the null checks fail.', 'Storing a node\'s link.'),
];

const showList = (what: string) => (_v: unknown, _i: unknown, c: unknown): string => `${what} Returns the list [${valuesOf(c as Out).join(', ')}].`;

/** The values seen exactly once, kept in order: counted with a plain object, no list at all. */
function keepUnique(values: ReadonlyArray<number>): number[] {
  const seen: Record<string, number> = {};
  for (const x of values) seen[S(x)] = (seen[S(x)] ?? 0) + 1;
  return values.filter((x) => seen[S(x)] === 1);
}

export const removeDuplicatesFromAnUnsortedLinkedList = problem<In, Out>({
  id: 'remove-duplicates-from-an-unsorted-linked-list',
  title: 'Remove Duplicates From an Unsorted Linked List',
  source: restCredit(466, 'Remove Duplicates From an Unsorted Linked List', [
    tufPage('remove-duplicates-from-an-unsorted-linked-list', 'Remove Duplicates From an Unsorted Linked List'),
    doocs(1836, 'Remove Duplicates From an Unsorted Linked List'),
    leetcode('remove-duplicates-from-an-unsorted-linked-list', 1836, 'Remove Duplicates From an Unsorted Linked List'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0466'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from 1 to 99, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 nodes, values 1 to 99. (The original allows up to 100,000 nodes with values up to 100,000; ten keeps every link visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 1, max: 10, lo: 1, hi: 99 });
    if (!v.ok) return v;
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return keepUnique(values);
  },
  format: (o) => `[${valuesOf(o).join(', ')}]`,
  pic(v) {
    return listPic(isObj(v['dummy']) ? v['dummy'] : v['head'], { cur: v['cur'], prev: v['prev'] });
  },
  brute: {
    name: 'Count each value by rescanning the list',
    idea: 'For every node, walk the whole list again and count how many nodes share its value. Copy the node into a new result list only when the count is exactly 1. No extra lookup table, but every node costs a full scan: O(n²).',
    watch: ['i', 'head', 'cur', 'scan', 'count', 'dummy', 'tail'],
    pic(v) {
      return listPic(v['head'], { cur: v['cur'], scan: v['scan'] });
    },
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  const dummy = new ListNode(0, null);
  let tail = dummy;
  let cur = head;
  let count = 0;
  let scan = null;
  while (cur !== null) {
    count = 0;
    scan = head;
    while (scan !== null) {
      if (scan.val === cur.val) {
        count++;
      }
      scan = scan.next;
    }
    if (count === 1) {
      tail.next = new ListNode(cur.val, null);
      tail = tail.next;
    }
    cur = cur.next;
  }
  return dummy.next;
}
class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`,
    say: { 26: showList('Returns the first real node of the result list.') },
    notes: [
      header,
      ...build,
      N(6, 'Makes a dummy node to hang the result list on.', 'With a dummy, adding the first kept node is no different from adding any other.', 'new ListNode(0, null); its own value is never part of the answer.', 'Tracking a separate result head needs an "is it empty?" check on every append.', 'Building a list with a dummy head.'),
      N(7, 'Puts tail on the dummy.', 'New nodes are always attached after the current last node of the result.', 'tail is a reference to the last result node.', 'Walking to the end on every append would cost O(n) each time.', 'Keeping a tail pointer for O(1) appends.'),
      N(8, 'Puts cur on the head of the original list.', 'Each node gets its own count, in list order.', 'cur is a reference to a node.', 'A for loop over nodes would hide the step that moves cur.', 'Starting the outer walk of an all-pairs check.'),
      N(9, 'Declares the counter used for the value of each node.', 'It is declared once here and reset for every node inside the loop.', 'count starts at 0; the loop below sets it back to 0 for each node.', 'Declaring it inside the loop is equally correct; out here it stays visible between nodes.', 'Hoisting a loop variable so it can be watched.'),
      N(10, 'Declares the scanning pointer, empty for now.', 'scan walks the whole list once for every node under cur.', 'null until the loop below puts it on the head.', 'Declaring it inside the loop is equally correct; out here it stays visible between scans.', 'Hoisting a loop variable so it can be watched.'),
      N(11, 'Keeps going while there is a node under cur.', 'Every node must be judged: keep it or drop it.', 'Stops when cur becomes null after the last node.', 'Counting n passes works too but ignores the links.', 'The outer loop of a quadratic scan.'),
      N(12, 'Resets the count for this node\'s value.', 'Each node\'s count starts from nothing.', 'count goes back to 0 before each scan.', 'Starting at 1 and skipping cur itself works but is easier to get wrong.', 'Counting matches from scratch.'),
      N(13, 'Puts scan on the head for a full pass.', 'Copies of cur\'s value can be before it or after it, so the scan starts at the very beginning.', 'scan starts at head; the original list is never changed, so this pass sees every node.', 'Scanning only after cur would miss earlier copies.', 'Starting the inner walk of an all-pairs check.'),
      N(14, 'Keeps scanning while there is a node under scan.', 'The count is only right after the whole list is read.', 'Stops when scan becomes null.', 'Stopping at a count of 2 would be a valid speed-up.', 'The inner loop of a quadratic scan.'),
      N(15, 'Checks whether this node has the same value as cur.', 'Matching values are the ones being counted.', 'Compares scan.val with cur.val; cur matches itself once.', 'Comparing node references would only find cur itself.', 'Counting equal keys.'),
      N(16, 'Adds one to the count.', 'One more node carries this value.', 'count grows by one.', 'A boolean "seen twice" flag would also do.', 'Tallying matches.'),
      N(18, 'Moves scan on to the next node.', 'The scan must reach the end of the list.', 'scan takes the value of scan.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(20, 'Checks whether cur\'s value appears exactly once.', 'Only values seen once survive; any repeat removes every copy.', 'count is 1 when the only match was cur itself.', 'Checking count < 2 means the same thing.', 'Keeping elements by a frequency rule.'),
      N(21, 'Attaches a copy of cur after the result\'s tail.', 'This value is unique, so it belongs in the answer, in its original order.', 'A new node with cur.val and no link is put in tail.next.', 'Moving cur itself would break the original list that later scans still read.', 'Appending to a result list.'),
      N(22, 'Moves tail on to the node just added.', 'The next kept value goes after it.', 'tail takes the value of tail.next.', 'Forgetting this would overwrite the same slot each time.', 'Advancing a tail pointer.'),
      N(24, 'Moves cur on to the next node of the original list.', 'The next node needs its own count.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing the outer pointer.'),
      N(26, 'Returns the first real node of the result.', 'The dummy only held the place; the answer starts after it (null if nothing survived).', 'dummy.next is the head of the kept nodes.', 'Returning dummy would add a fake 0 at the front.', 'Dropping a dummy head at the end.'),
      ...nodeClass(28),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n nodes triggers a scan of all n nodes; apart from the answer list, only a few pointers and a counter are kept.' },
  },
  optimal: {
    name: 'Count with a hash map, then unlink in one pass',
    idea: 'First walk the list once and count every value in a hash map. Then walk again with a dummy node in front and a pointer prev: if the node after prev has a count above 1, unlink it; otherwise step prev forward. Two linear passes.',
    watch: ['i', 'head', 'count', 'cur', 'dummy', 'prev'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], head);
  }
  const count = new Map();
  let cur = head;
  while (cur !== null) {
    count.set(cur.val, (count.get(cur.val) ?? 0) + 1);
    cur = cur.next;
  }
  const dummy = new ListNode(0, head);
  let prev = dummy;
  while (prev.next !== null) {
    if (count.get(prev.next.val) > 1) {
      prev.next = prev.next.next;
    } else {
      prev = prev.next;
    }
  }
  return dummy.next;
}
class ListNode {
  constructor(val, next) {
    this.val = val;
    this.next = next;
  }
}`,
    say: { 21: showList('Returns the first node after the dummy.') },
    notes: [
      header,
      ...build,
      N(6, 'Makes an empty map from value to how many nodes hold it.', 'Whether a node stays depends on its value\'s total count, which is only known after reading the whole list.', 'A Map with the values as keys and counts as entries.', 'An array indexed by value works when values are small; a Map works for any value.', 'Frequency counting with a hash map.'),
      N(7, 'Puts cur on the head for the counting pass.', 'Every node must be counted once.', 'cur is a reference to a node.', 'A for loop would hide the step that moves cur.', 'Starting a list traversal.'),
      N(8, 'Keeps counting while there is a node under cur.', 'The counts are only complete after the last node.', 'Stops when cur becomes null.', 'Deleting while counting cannot work: a later copy would not yet be known.', 'Traversing a singly linked list.'),
      N(9, 'Adds one to the count for this node\'s value.', 'After the pass, each value maps to how many nodes carry it.', 'get returns undefined for a new value, so ?? 0 starts it at zero before adding 1.', 'A has/set pair does the same in two lines.', 'Incrementing a counter in a map.'),
      N(10, 'Moves cur on to the next node.', 'The pass must reach the end of the list.', 'cur takes the value of cur.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(12, 'Puts a dummy node in front of the head.', 'The head itself may have to be deleted; with a dummy, deleting the first node is like deleting any other.', 'new ListNode(0, head); 0 is never a real value here.', 'Without it, the head needs its own loop to skip repeated values.', 'Dummy (sentinel) nodes for deletions at the front.'),
      N(13, 'Puts prev on the dummy.', 'Deleting a node means changing the link of the node before it, so the walk stands one node behind.', 'prev is the last node known to stay.', 'Standing on the node itself would leave no way to reach its predecessor.', 'The trailing-pointer pattern for list deletion.'),
      N(14, 'Keeps going while there is a node after prev.', 'prev.next is the node being judged; null means the end.', 'Checks the link, not prev itself.', 'Checking prev !== null would try to read past the end.', 'Walking a list with look-ahead.'),
      N(15, 'Checks whether the next node\'s value appears more than once.', 'Every copy of a repeated value must go, wherever it is.', 'Reads the count stored in the first pass.', 'Checking === 1 for the keep case is the same test the other way round.', 'Filtering by a precomputed frequency.'),
      N(16, 'Unlinks the next node by pointing prev past it.', 'The node is skipped, so it is no longer part of the list.', 'prev.next becomes prev.next.next; prev stays put to judge the new next node.', 'Moving prev forward here would skip judging the node that slid into place.', 'Deleting the node after a pointer.'),
      N(18, 'Steps prev forward onto the node that stays.', 'That node is kept, so it becomes the new last node known to stay.', 'prev takes the value of prev.next.', 'Stepping on every pass would skip nodes after a deletion.', 'Advancing a trailing pointer only on keep.'),
      N(21, 'Returns the first node after the dummy.', 'The dummy only held the place; the answer starts after it (null if every node was deleted).', 'dummy.next is the new head.', 'Returning head would be wrong when the old head was deleted.', 'Dropping a dummy head at the end.'),
      ...nodeClass(23),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the n nodes, each step O(1) on average; the map can hold up to n different values.' },
  },
  teaching: {
    statement: 'You are given the head of a singly linked list whose values are in no particular order. Find every value that occurs on two or more nodes, delete all the nodes that hold any of those values, and return the head of the remaining list. Nodes whose value occurs once stay, in their original order.',
    inputFormat: 'values: the node values from head to tail, whole numbers separated by commas.',
    outputFormat: 'The values of the remaining list from head to tail, in brackets; [] when every node was deleted.',
    intuition: 'Whether a node survives depends on its value\'s count over the whole list, and a later copy can condemn an earlier node. So count first, delete second. The delete pass needs a pointer one node behind, and a dummy head in case the first node goes.',
    bruteForce: 'For each node, rescan the whole list to count its value and copy it into a result list only if the count is 1: O(n²) time, O(1) extra memory apart from the answer.',
    optimal: 'One pass to count values in a hash map, then one pass with a dummy head and a prev pointer that unlinks every node whose count is above 1: O(n) time, O(n) memory for the map.',
    edgeCases: ['A single node: it is unique, so it stays.', 'Every value repeated (like 5, 5, 5): the answer is the empty list.', 'The head is a repeat: the dummy makes deleting it no special case.', 'No repeats at all: the list comes back unchanged.', 'Repeats far apart, like the first and last nodes.'],
    mistakes: ['Keeping one copy of each repeated value; this problem deletes all copies.', 'Deciding while counting, before later copies have been seen.', 'Moving prev forward right after a deletion, which skips the node that slid into place.'],
    hints: ['Can you decide about the first node before you have seen the last one?', 'To delete a node from a singly linked list, which node\'s link do you have to change?'],
    interview: 'Clarify that all copies go, not just the extras, and whether you may change the list in place. Count in a hash map, then unlink with a dummy head and a trailing pointer; mention the O(n²) no-extra-memory scan as the baseline.',
  },
  examples: [
    { name: 'Repeats scattered through the list', raw: { values: '6, 13, 6, 40, 21, 13, 8' }, why: '6 and 13 each appear twice, at different distances; all four of those nodes go, leaving 40, 21, 8.' },
    { name: 'Everything repeated', raw: { values: '5, 5, 5' }, why: 'Every node goes, including the head, so the answer is the empty list.' },
    { name: 'Single node', raw: { values: '77' }, why: 'The smallest list: its one value is unique and stays.' },
    { name: 'Nothing repeated', raw: { values: '3, 12, 1, 9' }, why: 'No node is deleted, so prev simply steps along the whole list.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 5 : 99;
    const values = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { values: values.map(S).join(', ') };
  },
});
