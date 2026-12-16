import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => x !== null && typeof x === 'object' && !Array.isArray(x);
const idOf = (x: unknown): number | null => (isObj(x) && typeof x['id'] === 'number' ? x['id'] : null);

/**
 * Draws every node reachable from the watched node variables. Each node carries an `id` (its index
 * in the input, 100 + k for nodes made later, below 0 for dummy heads, which are not drawn), so
 * the separate copies that different variables hold of one node are recognised as one node.
 * `new` marks the node a constructor is filling in.
 */
function nodesPic(v: Vars, heads: ReadonlyArray<string>, marks: ReadonlyArray<string>): Viz {
  const nodes = new Map<number, { id: number; value: number; next: number | null }>();
  const add = (id: unknown, value: unknown, next: unknown): void => {
    if (typeof id === 'number' && id >= 0 && typeof value === 'number' && !nodes.has(id)) nodes.set(id, { id, value, next: idOf(next) });
  };
  const tid = v['this.id'];
  add(tid, v['this.val'], v['this.next']);
  for (const x of Object.values(v)) {
    let p: unknown = x;
    for (let k = 0; k < 40 && isObj(p); k++) {
      add(p['id'], p['val'], p['next']);
      p = p['next'];
    }
  }
  let head: number | null = null;
  for (const h of heads) {
    const x = v[h];
    if (!isObj(x)) continue;
    const id = idOf(x);
    head = id !== null && id < 0 ? idOf(x['next']) : id;
    break;
  }
  if (head === null && typeof tid === 'number' && tid >= 0) head = tid;
  const m: Record<string, number | null> = {};
  for (const k of marks) {
    const x = k === 'new' ? tid : v[k];
    if (x === null) m[k] = null;
    const id = typeof x === 'number' ? x : idOf(x);
    if (id !== null && nodes.has(id)) m[k] = id;
  }
  return { kind: 'list', nodes: [...nodes.values()].sort((a, b) => a.id - b.id), head, marks: m };
}

const fmtList = (o: ReadonlyArray<number>): string => (o.length === 0 ? 'empty list' : `${o.join(' → ')} → null`);

const header = solveNote(
  'builds the list, counts how often each distinct value occurs and returns a new list of those counts, in the order the values first appear',
  'values (node i holds values[i], head first)',
  'Writing the ListNode class in the listing shows exactly what a node holds; solve plays the judge and builds the list first.',
  'Summaries of a stream: how many times each product, word or error code turned up.',
);

const classNotes: LineNote[] = [
  N(2, 'Declares the ListNode class used by every node.', 'A node is a value plus a link to the next node; the id is only a label for the picture.', 'It is declared inside solve, before any node is made, and stores the fields; it has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(3, 'Starts building one node from a value, an id and a link.', 'Both the input nodes and the answer nodes are made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(4, 'Stores the node value as val.', 'For input nodes it is the value to count; for answer nodes it is a count.', 'An assignment to this.val.', 'Any name works; val is the usual one in list problems.', 'Storing a node payload.'),
  N(5, 'Stores the node label as id.', 'Copies of one node seen through different variables must be drawn as the same node.', 'An assignment to this.id: the input index, 100 + k for answer nodes, -1 for the dummy.', 'Real list code has no id; it is here only for the picture and never read by the algorithm.', 'Tagging objects so they can be told apart in a display.'),
  N(6, 'Stores the link to the following node as next.', 'The link is what turns separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would break the null checks.', 'Storing a node link.'),
];

const buildNotes: LineNote[] = [
  N(9, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(10, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the input order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(11, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; the id i only lets the picture tell nodes apart.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

/** Notes for the dummy, tail and counter that start the answer list, from line `at`. */
const startNotes = (at: number): LineNote[] => [
  N(at, 'Makes a dummy node in front of the answer list.', 'With a node in front, adding the first count is the same as adding any other.', 'A throwaway node with id -1; the answer starts at dummy.next.', 'A real head that starts as null needs an extra if on every append.', 'Building a list with a sentinel (dummy) head.'),
  N(at + 1, 'Puts tail on the dummy.', 'tail is the last node of the answer list, where the next count is hung.', 'The answer is empty, so its last node is the dummy itself.', 'Walking to the end on each append would cost O(n) per count.', 'Keeping a tail pointer for O(1) appends.'),
  N(at + 2, 'Starts made, the number of answer nodes so far, at 0.', 'It gives each answer node its own id for the picture.', 'A plain counter, one step per new node.', 'The answer does not need it; it only labels the new nodes.', 'Numbering created objects.'),
];

/** Notes for hanging one count node and moving on, from line `at`. */
const appendNotes = (at: number): LineNote[] => [
  N(at, 'Hangs a new node holding count after the answer tail.', 'Each distinct value contributes one count, in first-appearance order.', 'new ListNode(count, 100 + made, null) is linked from tail.next.', 'Inserting at the front would list the counts backwards.', 'Appending to a singly linked list by its tail.'),
  N(at + 1, 'Moves tail onto the node just added.', 'The next count must go after this one.', 'tail takes tail.next.', 'Without it every count would overwrite the one before.', 'Advancing a tail pointer.'),
  N(at + 2, 'Counts one more answer node.', 'The next answer node needs a fresh id for the picture.', 'made grows by one.', 'Nothing in the answer depends on it.', 'Numbering created objects.'),
];

const readNotes = (at: number): LineNote[] => [
  N(at, 'Starts the output array that reports the answer list.', 'The answer is shown as the counts in order, head first.', 'An empty array literal, filled by the walk below.', 'Returning the head node would make the answer harder to print and compare.', 'Reading a linked list back into an array.'),
  N(at + 1, 'Walks the answer list from the first node after the dummy.', 'Every count node belongs to the answer; the dummy does not.', 'r starts at dummy.next and follows next until null.', 'Starting at dummy would add its 0 to the answer.', 'Traversing a list from a dummy head.'),
  N(at + 2, 'Adds the count held by r to the output.', 'The output lists the counts in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
  N(at + 4, 'Returns the counts, one per distinct value.', 'The walk reached null, so every count has been recorded.', 'out holds the counts in first-appearance order.', 'Returning the head itself is what a judge would take; values are easier to check here.', 'The end of a list exercise.'),
];

/** Counts by index lookups on the plain array, in first-appearance order. */
function counts(values: ReadonlyArray<number>): number[] {
  const firsts = values.filter((x, k) => values.indexOf(x) === k);
  return firsts.map((x) => values.filter((y) => y === x).length);
}

export const linkedListFrequency = problem<In, number[]>({
  id: 'linked-list-frequency',
  title: 'Linked List Frequency',
  source: restCredit(925, 'Linked List Frequency', [
    tufPage('linked-list-frequency', 'Linked List Frequency'),
    doocs(3063, 'Linked List Frequency'),
    leetcode('linked-list-frequency', 3063, 'Linked List Frequency'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0925'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from 1 to 100000, separated by commas. 1 to 8 of them; repeats are the point.' }],
  limits: '1–8 nodes, values 1 to 100000. (The original allows up to 100,000 nodes; eight keeps every link visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['values'], 'values', { min: 1, max: 8, lo: 1, hi: 100000 });
    if (!a.ok) return a;
    return { ok: true, input: { values: a.input } };
  },
  oracle({ values }) {
    return counts(values);
  },
  format: fmtList,
  pic: (v) => nodesPic(v, ['head'], ['head', 'cur', 'tail', 'r', 'new']),
  brute: {
    name: 'For each first appearance, count by walking again',
    idea: 'Walk the list. For each node, walk from the head up to it to see whether its value appeared earlier. If not, it is a first appearance: walk on from it to the end counting equal values, and hang that count on the answer list. No extra memory, but up to n walks of up to n nodes: O(n²).',
    watch: ['i', 'head', 'dummy', 'tail', 'made', 'cur', 'seen', 'p', 'count', 'q', 'r', 'out', 'this.val', 'this.id', 'this.next'],
    pic: (v) => nodesPic(v, ['head'], ['head', 'cur', 'p', 'q', 'tail', 'r', 'new']),
    listing: `function solve({ values }) {
  class ListNode {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
    }
  }
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const dummy = new ListNode(0, -1, null);
  let tail = dummy;
  let made = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    let seen = false;
    for (let p = head; p !== cur; p = p.next) {
      if (p.val === cur.val) {
        seen = true;
      }
    }
    if (!seen) {
      let count = 0;
      for (let q = cur; q !== null; q = q.next) {
        if (q.val === cur.val) {
          count++;
        }
      }
      tail.next = new ListNode(count, 100 + made, null);
      tail = tail.next;
      made++;
    }
  }
  const out = [];
  for (let r = dummy.next; r !== null; r = r.next) {
    out.push(r.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      ...startNotes(13),
      N(16, 'Walks the list, one node cur at a time.', 'Each distinct value must be counted exactly once, at its first appearance.', 'cur follows next and the loop stops at null.', 'A while loop is the same walk written differently.', 'The outer loop of a compare-with-everything search.'),
      N(17, 'Assumes cur value has not appeared before.', 'The walk below sets seen to true if an earlier node holds the same value.', 'A plain boolean flag.', 'A function returning true or false would read the same.', 'A "found" flag for a search.'),
      N(18, 'Walks the nodes before cur, from the head.', 'If an earlier node holds the same value, this value was already counted.', 'p stops when it reaches cur itself.', 'A set of seen values makes this O(1) but costs memory: that is the optimal method.', 'Looking back over earlier items.'),
      N(19, 'Checks whether this earlier node holds the same value.', 'One match is enough to know cur is not a first appearance.', 'Compares p.val with cur.val.', 'Breaking out of the loop at the first match would save a few steps.', 'Comparing two items in a search.'),
      N(20, 'Records that the value appeared earlier.', 'Its count was already added when the earlier node was met.', 'seen becomes true.', 'Returning early is not possible here: the outer loop must go on.', 'Setting a found flag.'),
      N(23, 'Checks whether cur is the first appearance of its value.', 'Only first appearances add a count, so each distinct value is counted once and in order.', '!seen is true when no earlier node matched.', 'Counting at the last appearance would order the counts differently.', 'Acting once per distinct value.'),
      N(24, 'Starts the count for this value at 0.', 'The walk below adds one per matching node, cur included.', 'A plain counter.', 'Starting at 1 and skipping cur would work too.', 'Counting matches.'),
      N(25, 'Walks from cur to the end of the list.', 'No earlier node holds this value, so counting from cur onwards finds them all.', 'q follows next from cur until null.', 'Starting at the head would also work but repeats nodes known not to match.', 'Counting over the rest of a list.'),
      N(26, 'Checks whether this node holds the same value as cur.', 'Each match is one more occurrence.', 'Compares q.val with cur.val.', 'Nothing simpler tests a match.', 'Comparing two items in a count.'),
      N(27, 'Adds one to the count.', 'Another occurrence of the value was found.', 'count grows by one.', 'Nothing simpler records a match.', 'Counting matches.'),
      ...appendNotes(30),
      ...readNotes(35),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n nodes the look-back walk visits up to n nodes, and each first appearance adds another walk; apart from the answer list nothing grows with n.' },
  },
  optimal: {
    name: 'Count in a hash map, then build the answer',
    idea: 'One walk fills a map from value to count. A JavaScript Map keeps keys in the order they were first added, so reading its counts gives them in first-appearance order. Hang each count on the answer list behind a dummy head. O(n) time, O(n) memory for the map.',
    watch: ['i', 'head', 'freq', 'cur', 'dummy', 'tail', 'made', 'count', 'r', 'out', 'this.val', 'this.id', 'this.next'],
    listing: `function solve({ values }) {
  class ListNode {
    constructor(value, id, next) {
      this.val = value;
      this.id = id;
      this.next = next;
    }
  }
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const freq = new Map();
  for (let cur = head; cur !== null; cur = cur.next) {
    freq.set(cur.val, (freq.get(cur.val) ?? 0) + 1);
  }
  const dummy = new ListNode(0, -1, null);
  let tail = dummy;
  let made = 0;
  for (const count of freq.values()) {
    tail.next = new ListNode(count, 100 + made, null);
    tail = tail.next;
    made++;
  }
  const out = [];
  for (let r = dummy.next; r !== null; r = r.next) {
    out.push(r.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      N(13, 'Makes an empty map from value to count, freq.', 'Looking a value up in a map is O(1), unlike walking the list again.', 'A Map, which also remembers the order its keys were first added.', 'A plain object would list integer keys in numeric order, losing first-appearance order.', 'Counting occurrences with a hash map.'),
      N(14, 'Walks the list, one node cur at a time.', 'Every occurrence must be counted once.', 'cur follows next and the loop stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(15, 'Adds one to the count of cur value.', 'A value not yet in the map starts from 0, so its first occurrence makes it 1.', 'get returns undefined for a new key; ?? 0 turns that into 0 before adding one.', 'Checking has() first and then setting takes two lines for the same effect.', 'The standard counting idiom.'),
      ...startNotes(17),
      N(20, 'Takes the counts one by one, in first-appearance order.', 'Each distinct value contributes exactly one answer node.', 'freq.values() yields the counts in the order their keys were added.', 'Sorting the keys first would give a different, but also valid, order.', 'Reading a map in insertion order.'),
      ...appendNotes(21),
      ...readNotes(25),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk to count and one pass over at most n distinct counts; the map can hold up to n keys.' },
  },
  teaching: {
    statement: 'A singly linked list of positive whole numbers is given. For every distinct value in it, find how many times it occurs. Return a new linked list holding those counts, one node per distinct value. Here the counts are listed in the order their values first appear in the input.',
    inputFormat: 'values: the node values from head to tail, positive whole numbers separated by commas.',
    outputFormat: 'The counts from head to tail, written as "a → b → … → null"; one count per distinct value.',
    intuition: 'This is the classic counting problem with a linked list around it: count with a hash map in one walk, then turn the map counts into list nodes.',
    bruteForce: 'For each node, look back to see whether its value appeared before; if not, walk on to count it. O(n²) time, O(1) extra memory.',
    optimal: 'Count with a Map in one walk, then append one node per entry behind a dummy head. O(n) time, O(n) memory.',
    edgeCases: ['A single node: the answer is one node holding 1.', 'All values equal: one node holding n.', 'All values different: n nodes, each holding 1.'],
    mistakes: ['Counting a value again at every occurrence, giving one answer node per node instead of per distinct value.', 'Using a plain object as the map and getting the keys back in numeric order.', 'Returning the dummy node, so the answer starts with a stray 0.'],
    hints: ['Which data structure answers "how many times have I seen x?" in O(1)?', 'How do you add to the end of a list you are building without walking it each time?'],
    interview: 'Ask whether the order of the counts matters; the original accepts any order, and this version fixes first-appearance order so answers can be compared. Mention the O(n²) no-memory version, then the hash map.',
  },
  examples: [
    { name: 'Repeats in different places', raw: { values: '4, 9, 4, 4, 2, 9' }, why: 'Three distinct values with counts 3, 2 and 1; repeats are scattered, so the look-back walk matters.' },
    { name: 'All the same', raw: { values: '15, 15, 15' }, why: 'One distinct value: the answer is a single node holding 3.' },
    { name: 'All different', raw: { values: '30, 1, 77' }, why: 'Every value is new, so every count is 1.' },
    { name: 'Single node', raw: { values: '100000' }, why: 'The smallest list, with the largest allowed value.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.7 ? 4 : 100000;
    const values = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { values: values.join(', ') };
  },
});
