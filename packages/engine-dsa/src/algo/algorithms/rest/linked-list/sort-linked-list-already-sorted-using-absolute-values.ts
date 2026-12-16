import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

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
  'builds a list that is sorted by absolute value, re-sorts it by actual value and returns the values of the result',
  'values (node i holds values[i], head first; their absolute values never decrease)',
  'Writing the ListNode class in the listing shows exactly what a node holds; solve plays the judge and builds the list first.',
  'Data already ordered by size but not by sign, such as deviations from a target or signed error terms.',
);

const classNotes: LineNote[] = [
  N(2, 'Declares the ListNode class used by every node.', 'A node is a value plus a link to the next node; the id is only a label for the picture.', 'It is declared inside solve, before any node is made, and stores the fields; it has no other methods.', 'Plain objects { val, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(3, 'Starts building one node from a value, an id and a link.', 'Every node of the list is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(4, 'Stores the node value as val.', 'val is what the sort is about: its sign decides where the node belongs.', 'An assignment to this.val.', 'Any name works; val is the usual one in list problems.', 'Storing a node payload.'),
  N(5, 'Stores the node label as id.', 'Copies of one node seen through different variables must be drawn as the same node.', 'An assignment to this.id: the input index of the node.', 'Real list code has no id; it is here only for the picture and never read by the algorithm.', 'Tagging objects so they can be told apart in a display.'),
  N(6, 'Stores the link to the following node as next.', 'The link is what turns separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would break the null checks.', 'Storing a node link.'),
];

const buildNotes: LineNote[] = [
  N(9, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(10, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the input order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(11, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; the id i only lets the picture tell nodes apart.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const readNotes = (at: number): LineNote[] => [
  N(at, 'Starts the output array that reports the final list.', 'The answer is shown as the list values in order, head first.', 'An empty array literal, filled by the walk below.', 'Returning the head node would make the answer harder to print and compare.', 'Reading a linked list back into an array.'),
  N(at + 1, 'Walks the sorted list from head until it runs out.', 'Every node linked from head belongs to the answer.', 'p moves along next and the loop stops at null.', 'A while loop with p = p.next inside is the same walk.', 'Traversing a singly linked list.'),
  N(at + 2, 'Adds the value of the node under p to the output.', 'The output lists the nodes in their linked order.', 'push appends, so out matches the list from head to tail.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
  N(at + 4, 'Returns the values in increasing order.', 'The walk reached null, so every node has been recorded.', 'out holds the values head first.', 'Returning the head itself is what a judge would take; values are easier to check here.', 'The end of a list exercise.'),
];

export const sortLinkedListAlreadySortedUsingAbsoluteValues = problem<In, number[]>({
  id: 'sort-linked-list-already-sorted-using-absolute-values',
  title: 'Sort Linked List Already Sorted Using Absolute Values',
  source: restCredit(800, 'Sort Linked List Already Sorted Using Absolute Values', [
    tufPage('sort-linked-list-already-sorted-using-absolute-values', 'Sort Linked List Already Sorted Using Absolute Values'),
    doocs(2046, 'Sort Linked List Already Sorted Using Absolute Values'),
    leetcode('sort-linked-list-already-sorted-using-absolute-values', 2046, 'Sort Linked List Already Sorted Using Absolute Values'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0800'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'Whole numbers from -5000 to 5000, commas between, ordered so their sizes (ignoring the sign) never shrink. 1 to 8 of them.' }],
  limits: '1–8 nodes, values -5000 to 5000, ordered by absolute value. (The original allows up to 100,000 nodes; eight keeps every link visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['values'], 'values', { min: 1, max: 8, lo: -5000, hi: 5000 });
    if (!a.ok) return a;
    const v = a.input;
    for (let k = 1; k < v.length; k++) {
      const prev = v[k - 1] ?? 0;
      const cur = v[k] ?? 0;
      if (Math.abs(cur) < Math.abs(prev)) return err('values', `The list must be sorted by absolute value, but |${String(cur)}| is smaller than |${String(prev)}| before it.`);
    }
    return { ok: true, input: { values: v } };
  },
  oracle({ values }) {
    return [...values].sort((a, b) => a - b);
  },
  format: fmtList,
  pic: (v) => nodesPic(v, ['head'], ['head', 'prev', 'cur', 'p', 'new']),
  brute: {
    name: 'Copy, sort the array, write the values back',
    idea: 'Copy every value into an array, sort the array by actual value, then walk the list again and overwrite the node values in order. It ignores the fact that the list is almost sorted and costs O(n log n) plus an O(n) array.',
    watch: ['i', 'head', 'cur', 'arr', 'k', 'p', 'out', 'this.val', 'this.id', 'this.next'],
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
  const arr = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    arr.push(cur.val);
  }
  arr.sort((a, b) => a - b);
  let k = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    cur.val = arr[k];
    k++;
  }
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      N(13, 'Starts an empty array for a copy of the values.', 'Arrays can be sorted with the built-in sort; lists cannot.', 'An array literal that grows with push.', 'This copy is the O(n) memory the pointer version avoids.', 'Converting a linked list to an array for easy work.'),
      N(14, 'Walks the list from head to the end.', 'Every value must be copied before sorting.', 'cur follows next and the loop stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(15, 'Copies the value of this node into the array.', 'The array keeps the values in list order for now.', 'push appends at the end.', 'Nothing simpler copies one value per node.', 'Collecting values from a sequence.'),
      N(17, 'Sorts the copy by actual value, smallest first.', 'That is the order the list must end up in.', 'sort with (a, b) => a - b compares numbers, not text.', 'The default sort compares as text and puts -10 after -2.', 'Sorting numbers in JavaScript.'),
      N(18, 'Starts k at the first sorted value.', 'k says which sorted value the next node receives.', 'A plain counter from 0.', 'Shifting values off the array would cost O(n) each time.', 'A cursor into an array during a second pass.'),
      N(19, 'Walks the list again from head.', 'Each node receives the next sorted value; the links never change.', 'Same walk as before: cur follows next until null.', 'Rebuilding new nodes would work too but makes n new objects.', 'Writing values back into an existing list.'),
      N(20, 'Overwrites this node value with the next sorted value.', 'Position by position, the list now reads in sorted order.', 'cur.val takes arr[k].', 'Some judges forbid changing values and want links moved instead.', 'Refilling a structure from sorted data.'),
      N(21, 'Moves k to the next sorted value.', 'The next node must get the following value.', 'k grows by one after each write.', 'Nothing simpler keeps the two walks in step.', 'Keeping a counter in step with a traversal.'),
      ...readNotes(23),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copied values costs O(n log n); the copy itself takes O(n) memory. The two walks are O(n) each.' },
  },
  optimal: {
    name: 'Move every negative node to the front',
    idea: 'Positive values (and zero) are already in increasing order, because their size order is their value order. Negative values are in decreasing order: the later one is more negative. So walk once, and every time a negative node turns up, unlink it and put it at the head. Each new one is smaller than the last, so the front ends up increasing.',
    watch: ['i', 'head', 'prev', 'cur', 'p', 'out', 'this.val', 'this.id', 'this.next'],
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
  let prev = head;
  let cur = head.next;
  while (cur !== null) {
    if (cur.val < 0) {
      prev.next = cur.next;
      cur.next = head;
      head = cur;
      cur = prev.next;
    } else {
      prev = cur;
      cur = cur.next;
    }
  }
  const out = [];
  for (let p = head; p !== null; p = p.next) {
    out.push(p.val);
  }
  return out;
}`,
    notes: [
      header,
      ...classNotes,
      ...buildNotes,
      N(13, 'Puts prev on the head.', 'The head never needs moving: whatever its sign, nothing is smaller in size before it.', 'prev is the node before cur, needed to unlink cur.', 'A dummy node would also work, but the head can simply stay where it is.', 'The trailing pointer of a re-linking walk.'),
      N(14, 'Puts cur on the second node.', 'cur is the node being judged on each pass.', 'head.next is null for a one-node list, and then the loop does not run.', 'Starting cur at head would try to move the head in front of itself.', 'Starting a walk one node in.'),
      N(15, 'Keeps going while there is a node left to judge.', 'Every node after the head must be checked once.', 'Stops when cur becomes null.', 'A for loop would hide that cur is set in two different ways.', 'Traversing a list while changing its links.'),
      N(16, 'Checks whether this node is negative.', 'Negatives are the only nodes in the wrong place; each belongs in front of all the earlier ones.', 'A comparison with 0; zero stays put.', 'Comparing with the previous value would also find them but needs more care with ties.', 'Spotting the nodes that break an order.'),
      N(17, 'Unlinks cur: prev now skips over it.', 'cur is about to move to the front, so the list must close the gap it leaves.', 'prev.next takes cur.next.', 'Doing this after moving cur would lose the rest of the list.', 'Removing a node from a singly linked list.'),
      N(18, 'Links cur in front of the current head.', 'Every earlier node has a smaller size, so this more negative value is the smallest so far.', 'cur.next takes head.', 'Inserting it anywhere else would need a search.', 'Head insertion (pushing onto the front).'),
      N(19, 'Makes cur the new head.', 'The list now starts with this most negative value.', 'head now refers to the moved node cur.', 'Forgetting this would leave cur pointing into the list with nothing pointing at it.', 'Head insertion (pushing onto the front).'),
      N(20, 'Moves cur to the node that followed the moved one.', 'prev stays where it is, because its new next has not been judged yet.', 'cur takes prev.next, which line 17 set.', 'Reading cur.next now would follow the new link to the old head.', 'Continuing a walk after a removal.'),
      N(22, 'Moves prev onto the non-negative node.', 'That node stays where it is, so the next judgement is about the node after it.', 'prev now refers to the same node as cur.', 'Leaving prev behind would unlink the wrong node later.', 'Advancing a trailing pointer.'),
      N(23, 'Moves cur to the next node.', 'The walk carries on along the list.', 'cur takes cur.next.', 'Nothing simpler continues the walk.', 'Advancing a walk.'),
      ...readNotes(26),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each node is judged once and moved at most once, in constant time; only two pointers are added (the output array is just for display).' },
  },
  teaching: {
    statement: 'A singly linked list is sorted by the absolute value of its nodes (signs ignored), smallest first. Re-order it so that it is sorted by the actual values, smallest first, and return the new head.',
    inputFormat: 'values: the node values from head to tail, whole numbers separated by commas, whose absolute values never decrease.',
    outputFormat: 'The values of the re-sorted list from head to tail, written as "a → b → … → null".',
    intuition: 'Among the non-negative values, the size order already is the value order. Among the negatives it is the reverse: a later negative is smaller. Moving each negative to the head as it is met reverses exactly those, and they all end up in front of the non-negatives.',
    bruteForce: 'Copy the values to an array, sort it, and write the values back into the nodes: O(n log n) time and O(n) extra memory.',
    optimal: 'One pass with prev and cur: when cur is negative, unlink it and insert it at the head; otherwise move on. O(n) time, O(1) extra memory.',
    edgeCases: ['A single node: already sorted.', 'No negative values: the list does not change.', 'Only negative values: the list is reversed.', 'The head itself is negative: it stays first, because every later negative is placed before it.', 'Equal sizes with opposite signs, such as 4 then -4.'],
    mistakes: ['Advancing prev after moving a negative node, which skips the next node.', 'Reading cur.next after cur was re-linked to the old head.', 'Running a general sort and missing the O(n) idea the ordering gives.'],
    hints: ['Which part of the list is already in the right order?', 'If you see -2 and later -7, which must come first, and where should -7 go?'],
    interview: 'Say the observation out loud: non-negatives are already in order, negatives are in reverse order. Then head insertion gives O(n). Mention that the copy-and-sort version is O(n log n) and why it ignores the given order.',
  },
  examples: [
    { name: 'Signs mixed through the list', raw: { values: '1, -2, -4, 5, -6, 7' }, why: 'Three negatives are spread among positives; each goes to the front, giving -6, -4, -2, 1, 5, 7.' },
    { name: 'No negatives', raw: { values: '0, 3, 3, 9' }, why: 'Already in value order; only the "move on" branch runs.' },
    { name: 'Only negatives, head included', raw: { values: '-1, -5, -5000' }, why: 'The whole list is reversed; the negative head stays put while the others jump in front of it.' },
    { name: 'Same size, both signs', raw: { values: '4, -4' }, why: 'Equal absolute values in either order are allowed; -4 still moves in front of 4.' },
    { name: 'Single node', raw: { values: '-8' }, why: 'The smallest list: the loop never runs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const span = rand() < 0.5 ? 9 : 5000;
    const values = Array.from({ length: n }, () => randInt(rand, -span, span));
    values.sort((a, b) => Math.abs(a) - Math.abs(b));
    return { values: values.join(', ') };
  },
});
