import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly values: number[];
}

interface Seen {
  readonly id: number;
  readonly val: number;
  readonly next: unknown;
}

/** A watched node (a structured clone of a ListNode), or null for anything else. */
function asNode(x: unknown): Seen | null {
  if (x === null || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const id = o['id'];
  const val = o['val'];
  return typeof id === 'number' && typeof val === 'number' ? { id, val, next: o['next'] } : null;
}

/** Draws the nodes reachable from `head` (or from a mark), with the marks placed by node label. */
function listViz(v: Vars, marks: ReadonlyArray<string>): Viz {
  const nodes = new Map<number, { id: number; value: number; next: number | null }>();
  const walk = (start: unknown): void => {
    let p = asNode(start);
    while (p !== null && !nodes.has(p.id) && nodes.size < 64) {
      const nx = asNode(p.next);
      nodes.set(p.id, { id: p.id, value: p.val, next: nx === null ? null : nx.id });
      p = nx;
    }
  };
  walk(v['head']);
  for (const k of marks) walk(v[k]);
  const m: Record<string, number | null> = {};
  for (const k of marks) {
    const x = v[k];
    if (x === undefined) continue;
    const node = asNode(x);
    m[k] = node === null ? null : node.id;
  }
  const h = asNode(v['head']);
  return { kind: 'list', nodes: [...nodes.values()].sort((a, b) => a.id - b.id), head: h === null ? null : h.id, marks: m };
}

const header = solveNote(
  'builds the list, scores each (even-index, odd-index) pair of nodes, and returns the team with more points or "Tie"',
  'values (node i holds values[i]; index 0 is the head)',
  'Writing the ListNode class in the listing shows what a node is: a value, a label and a link.',
  'Scoring head-to-head rounds stored in sequence: matches, duels, paired readings.',
);

const build: LineNote[] = [
  N(2, 'Starts with an empty list: head is null.', 'Nodes are added at the front, so the list is built from the last value back to the first.', 'null means "no node yet"; each new node will point at the old head.', 'Appending at the tail would need a tail pointer as well.', 'Building a singly linked list from an array.'),
  N(3, 'Walks the values from the last one back to the first.', 'Adding each node at the front reverses the order, so going backwards keeps the values in order.', 'i runs from values.length - 1 down to 0.', 'Going forwards with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(4, 'Puts a new node holding values[i] in front of the current head.', 'The new node becomes the first node, linked to everything built so far.', 'new ListNode(value, i, head) runs the constructor; i becomes the node\'s label.', 'Setting next after creating the node takes two lines for the same effect.', 'Prepending to a singly linked list.'),
];

const nodeClass = (at: number): LineNote[] => [
  N(at, 'Declares the ListNode class used by every node.', 'A node is a value, a label and a link to the next node; nothing else is needed.', 'A constructor that stores the three fields; the class has no other methods.', 'Plain objects { val, id, next } would work; a class names the shape.', 'Defining the node type of a singly linked list.'),
  N(at + 1, 'Starts building one node from a value, a label and a link.', 'Every node in the list is made by this constructor.', 'Runs once for each new ListNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the node\'s value as val.', 'The values are what the two teams compare in each pair.', 'An assignment to this.val.', 'A longer name would read well but val is the usual one.', 'Storing a node\'s payload.'),
  N(at + 3, 'Stores the node\'s label as id.', 'The label stands in for the node\'s memory address, so the picture can place the pointers.', 'An assignment to this.id; the nodes get 0, 1, 2, … from the head.', 'Real code would not need it: the object\'s identity already is its address.', 'Naming objects so a drawing can track them.'),
  N(at + 4, 'Stores the link to the following node as next.', 'The link is what joins separate nodes into one list.', 'An assignment to this.next; null marks the last node.', 'undefined for "no next node" would make the null checks fail.', 'Storing a node\'s link.'),
];

/** The verdict lines shared by both listings (the three returns). */
const verdict = (at: number, test: string, ahead: string, behind: string): LineNote[] => [
  N(at, `Checks whether the Even team is ahead (${test}).`, 'The team with more won pairs wins the game.', 'A single comparison of the two tallies.', 'Comparing once and branching three ways is the clearest form.', 'Turning a score into a verdict.'),
  N(at + 1, 'Returns "Even": the even-index nodes won more pairs.', ahead, 'The string is returned as it is spelt in the statement.', 'Returning a number code would need a lookup by the caller.', 'Reporting a winner.'),
  N(at + 3, 'Checks whether the Odd team is ahead.', 'If Even is not ahead, Odd may be, or the game is level.', 'The mirror comparison.', 'An else-if chain reads the same; separate ifs with returns stay flat.', 'Turning a score into a verdict.'),
  N(at + 4, 'Returns "Odd": the odd-index nodes won more pairs.', behind, 'The string is returned as it is spelt in the statement.', 'Returning a number code would need a lookup by the caller.', 'Reporting a winner.'),
  N(at + 6, 'Returns "Tie": both teams won the same number of pairs.', 'Neither check above was true, so the tallies are equal.', 'Reached only when both comparisons failed.', 'Testing equality explicitly would be a third, redundant comparison.', 'The fall-through case of a three-way verdict.'),
];

/** Who wins, counted straight from the values array by index (no list, no score difference). */
function referee(values: ReadonlyArray<number>): string {
  let even = 0;
  let odd = 0;
  values.forEach((x, i) => {
    if (i % 2 === 1) {
      const e = values[i - 1] ?? 0;
      if (e > x) even += 1;
      else odd += 1;
    }
  });
  return even === odd ? 'Tie' : even > odd ? 'Even' : 'Odd';
}

export const winnerOfTheLinkedListGame = problem<In, string>({
  id: 'winner-of-the-linked-list-game',
  title: 'Winner of the Linked List Game',
  source: restCredit(811, 'Winner of the Linked List Game', [
    tufPage('winner-of-the-linked-list-game', 'Winner of the Linked List Game'),
    doocs(3062, 'Winner of the Linked List Game'),
    leetcode('winner-of-the-linked-list-game', 3062, 'Winner of the Linked List Game'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0811'],
  fields: [{ name: 'values', label: 'Node values (head first)', hint: 'An even count, 2 to 12, of whole numbers 1 to 100. Positions 0, 2, 4, … hold even numbers; positions 1, 3, 5, … hold odd ones.' }],
  limits: '2–12 nodes (an even count), values 1 to 100; even positions hold even values, odd positions odd values. (The original allows up to 100 nodes; twelve keep every pair visible.)',
  parse(raw): Parsed<In> {
    const v = intList(raw['values'], 'values', { min: 2, max: 12, lo: 1, hi: 100 });
    if (!v.ok) return v;
    if (v.input.length % 2 !== 0) return err('values', `The list needs an even number of nodes; ${S(v.input.length)} were given.`);
    for (let i = 0; i < v.input.length; i++) {
      const x = v.input[i] ?? 0;
      if (x % 2 !== i % 2) return err('values', `Position ${S(i)} must hold ${i % 2 === 0 ? 'an even' : 'an odd'} number; ${S(x)} is not.`);
    }
    return { ok: true, input: { values: v.input } };
  },
  oracle({ values }) {
    return referee(values);
  },
  format: (o) => o,
  pic(v) {
    return listViz(v, ['a', 'b']);
  },
  brute: {
    name: 'Copy to an array, keep two tallies',
    idea: 'Copy the node values into an array, then look at index pairs (0, 1), (2, 3), … and add a point to the Even or the Odd team for each. Compare the two tallies at the end. Straightforward, but the array copies the whole list: O(n) extra memory.',
    watch: ['i', 'head', 'arr', 'p', 'even', 'odd', 'j', 'this.val', 'this.id', 'this.next'],
    pic(v) {
      const arr = v['arr'];
      const j = v['j'];
      if (Array.isArray(arr) && typeof j === 'number' && j < arr.length) {
        const nums = arr.filter((x): x is number => typeof x === 'number');
        return arrayViz(nums, { marks: { j, 'j + 1': j + 1 }, highlight: [j, j + 1] });
      }
      return listViz(v, ['p']);
    },
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  const arr = [];
  for (let p = head; p !== null; p = p.next) {
    arr.push(p.val);
  }
  let even = 0;
  let odd = 0;
  for (let j = 0; j < arr.length; j += 2) {
    if (arr[j] > arr[j + 1]) {
      even++;
    } else {
      odd++;
    }
  }
  if (even > odd) {
    return 'Even';
  }
  if (odd > even) {
    return 'Odd';
  }
  return 'Tie';
}
class ListNode {
  constructor(val, id, next) {
    this.val = val;
    this.id = id;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(6, 'Starts an empty array for a copy of the values.', 'With an array, the pair partner of index j is simply j + 1.', 'An array literal that grows during the walk.', 'This copy is the O(n) memory the pointer version avoids.', 'Converting a linked list to an array for indexed access.'),
      N(7, 'Walks the list from head to the end.', 'Every value has to be copied before pairs can be read by index.', 'p follows next and stops at null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
      N(8, 'Copies the current node\'s value onto the end of the array.', 'The array keeps the values in list order, so index matches position.', 'push appends, so arr[0] is the head value.', 'Nothing simpler copies one value per node.', 'Collecting values from any sequence.'),
      N(10, 'Starts the Even team\'s tally at 0.', 'Each pair won by its even-index node adds one point here.', 'A plain counter.', 'One signed score would do the job of both tallies; the optimal version uses that.', 'Counting wins per side.'),
      N(11, 'Starts the Odd team\'s tally at 0.', 'Each pair won by its odd-index node adds one point here.', 'A plain counter.', 'Deriving it as pairs - even at the end would also work.', 'Counting wins per side.'),
      N(12, 'Visits each pair by its even index j: 0, 2, 4, ….', 'Pairs are (0, 1), (2, 3), …, so j jumps by two.', 'j += 2 moves to the next pair; the count is even, so j + 1 always exists.', 'Looping j by one and testing j % 2 would visit every index for nothing.', 'Walking an array in fixed-size chunks.'),
      N(13, 'Compares the even-index value with its odd-index partner.', 'The larger value wins the pair for its team.', 'Values in a pair can never be equal: one is even, the other odd.', 'Checking >= would change nothing here, for the same reason.', 'A head-to-head comparison.'),
      N(14, 'Gives the Even team a point.', 'The even-index node had the higher value.', 'even grows by one.', 'Storing each pair\'s winner in a list would be useful only for replaying the game.', 'Tallying one won pair for a team.'),
      N(16, 'Gives the Odd team a point.', 'The odd-index node had the higher value.', 'odd grows by one.', 'Nothing simpler records the win.', 'Tallying one won pair for a team.'),
      ...verdict(19, 'even > odd', 'The even tally is larger.', 'The odd tally is larger.'),
      ...nodeClass(27),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One walk copies the n values and one pass looks at n / 2 pairs; the array copy holds all n values.' },
  },
  optimal: {
    name: 'Walk the pairs, keep one score',
    idea: 'Walk the list two nodes at a time: a is the even-index node and b = a.next its partner. Keep a single signed score, +1 when a wins and -1 when b wins. Its sign at the end names the winner. No copy of the list: O(1) extra memory.',
    watch: ['i', 'head', 'score', 'a', 'b', 'this.val', 'this.id', 'this.next'],
    listing: `function solve({ values }) {
  let head = null;
  for (let i = values.length - 1; i >= 0; i--) {
    head = new ListNode(values[i], i, head);
  }
  let score = 0;
  let a = head;
  while (a !== null) {
    const b = a.next;
    if (a.val > b.val) {
      score++;
    } else {
      score--;
    }
    a = b.next;
  }
  if (score > 0) {
    return 'Even';
  }
  if (score < 0) {
    return 'Odd';
  }
  return 'Tie';
}
class ListNode {
  constructor(val, id, next) {
    this.val = val;
    this.id = id;
    this.next = next;
  }
}`,
    notes: [
      header,
      ...build,
      N(6, 'Starts the score at 0: nobody is ahead yet.', 'One signed number replaces two tallies: positive means Even leads, negative means Odd leads.', 'score goes up for an Even win and down for an Odd win.', 'Two counters work too, at the cost of one more variable.', 'Tracking a two-sided contest with a single difference.'),
      N(7, 'Puts a on the head, the first even-index node.', 'a always sits on the even-index node of the current pair.', 'a refers to the same node as head.', 'Tracking an index alongside the pointer is not needed: pairs are always two nodes long.', 'Starting a pairwise walk.'),
      N(8, 'Keeps going while there is a pair left.', 'Each pass scores one pair.', 'The count is even, so when a is not null its partner exists too.', 'Testing a.next as well would guard against an odd count the input rules out.', 'Walking a list two nodes at a time.'),
      N(9, 'Names a\'s partner, the odd-index node b.', 'The pair is a and the node right after it.', 'b is a.next; it is never null on valid input.', 'Writing a.next twice below would work but read worse.', 'Looking one node ahead in a list.'),
      N(10, 'Compares the two values of the pair.', 'The larger value wins the pair for its team.', 'Values in a pair can never be equal: one is even, the other odd.', 'Checking >= would change nothing here, for the same reason.', 'A head-to-head comparison.'),
      N(11, 'Moves the score one point towards Even.', 'The even-index node won this pair.', 'score grows by one.', 'A separate even counter would do the same.', 'Tallying a win as a difference.'),
      N(13, 'Moves the score one point towards Odd.', 'The odd-index node won this pair.', 'score shrinks by one.', 'A separate odd counter would do the same.', 'Tallying a win as a difference.'),
      N(15, 'Jumps a to the first node of the next pair.', 'The node after b is the next even-index node, or null at the end.', 'a takes b.next, skipping past b.', 'Stepping a.next.next reads the same node through a longer path.', 'Advancing two nodes at once.'),
      ...verdict(17, 'score > 0', 'A positive score means the Even team won more pairs.', 'A negative score means the Odd team won more pairs.'),
      ...nodeClass(25),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'The walk visits each of the n nodes once, two per pass; only the score and two pointers are kept.' },
  },
  teaching: {
    statement: 'A singly linked list has an even number of nodes. Counting from 0 at the head, every node at an even position holds an even number and every node at an odd position holds an odd number. Split the list into pairs (positions 0 and 1, 2 and 3, …). In each pair the node with the larger value wins a point for its team: "Even" for the even-position node, "Odd" for the odd-position one. Return the team with more points, or "Tie" if they are level.',
    inputFormat: 'values: the node values from head to tail, an even count, with even numbers at even positions and odd numbers at odd positions.',
    outputFormat: 'One of the words Even, Odd or Tie, naming the team that won more pairs.',
    intuition: 'Only the difference between the two teams matters. Walk the pairs, nudge one number up or down for each, and read the winner off its sign.',
    bruteForce: 'Copy the values into an array, keep an Even tally and an Odd tally over index pairs, then compare them: O(n) time, O(n) extra memory.',
    optimal: 'Walk the list two nodes at a time with one signed score: O(n) time, O(1) extra memory.',
    edgeCases: [
      'The smallest list, two nodes: a single pair decides the game outright.',
      'Equal numbers of wins: the answer is "Tie", not either team.',
      'A single-node list cannot happen: every node needs a partner, so the count is even.',
      'Values in a pair are never equal (one even, one odd), so no pair is drawn.',
    ],
    mistakes: [
      'Comparing each node with the next one (0 with 1, then 1 with 2) instead of disjoint pairs.',
      'Advancing a by one node instead of two, so pairs overlap.',
      'Returning the larger point total instead of the team name.',
    ],
    hints: [
      'Do you need both totals, or only which one is bigger?',
      'After scoring the pair (a, a.next), where does the next pair start?',
    ],
    interview: 'Confirm that pairs are disjoint and that the count is even. A two-counter version is fine; folding them into one signed score shows you noticed only the difference matters. Mention that the parity rule rules out equal values inside a pair.',
  },
  examples: [
    { name: 'Even wins two of three', raw: { values: '8, 3, 6, 7, 10, 1' }, why: 'Pairs (8, 3) and (10, 1) go to Even, (6, 7) to Odd, so Even wins.' },
    { name: 'Odd wins two of three', raw: { values: '14, 21, 2, 3, 40, 17' }, why: 'Odd takes the first two pairs; Even only the last.' },
    { name: 'Level game', raw: { values: '4, 1, 2, 9' }, why: 'One pair each, so the answer is Tie.' },
    { name: 'Two nodes', raw: { values: '2, 5' }, why: 'The smallest list allowed: one pair, won by the odd-position node.' },
  ],
  generate(rand) {
    const pairs = randInt(rand, 1, 6);
    const hi = rand() < 0.5 ? 12 : 100;
    const values: number[] = [];
    for (let p = 0; p < pairs; p++) {
      values.push(2 * randInt(rand, 1, Math.floor(hi / 2)));
      values.push(2 * randInt(rand, 0, Math.floor((hi - 1) / 2)) + 1);
    }
    return { values: values.join(', ') };
  },
});
