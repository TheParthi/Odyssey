import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

/** One term: [coefficient, power]. */
type Term = readonly [number, number];

interface In {
  readonly terms1: Term[];
  readonly terms2: Term[];
}

/** What a listing returns (a PolyNode head, cloned) or what the oracle returns (the terms). */
type Out = Term[] | { readonly coefficient: number; readonly power: number; readonly next: unknown } | null;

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

const termOf = (n: Obj): Term => [typeof n['coefficient'] === 'number' ? n['coefficient'] : 0, typeof n['power'] === 'number' ? n['power'] : 0];

/** The terms of a polynomial, highest power first. */
function termsOf(o: Out): Term[] {
  return Array.isArray(o) ? o : walk(o).map(termOf);
}

const show = ([c, p]: Term): string => `${S(c)}x^${S(p)}`;

/** "-3 4, 2 0" → [[-3, 4], [2, 0]], with checks; an empty field is the zero polynomial. */
function parseTerms(raw: string | undefined, field: string, label: string): Parsed<Term[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(',').map((t) => t.trim());
  if (parts.length > 6) return err(field, `${label} has ${S(parts.length)} terms; at most 6 are allowed here.`);
  const out: Term[] = [];
  for (const part of parts) {
    const m = /^(-?\d+)\s+(\d+)$/.exec(part);
    if (m === null) return err(field, `"${part}" is not a term: write the coefficient, a space, then the power, like "-3 4".`);
    const c = Number(m[1]);
    const p = Number(m[2]);
    if (c === 0 || c < -50 || c > 50) return err(field, `The coefficient ${S(c)} in "${part}" must be from -50 to 50 and not 0.`);
    if (p > 20) return err(field, `The power ${S(p)} in "${part}" must be from 0 to 20.`);
    const last = out[out.length - 1];
    if (last !== undefined && p >= last[1]) return err(field, `Powers must fall from head to tail; ${S(p)} comes after ${S(last[1])} in ${label}.`);
    out.push([c, p]);
  }
  return { ok: true, input: out };
}

/** Position of a watched node inside a list of `len` nodes, from how many nodes follow it. */
function posIn(len: number, node: unknown): number | null {
  if (!isObj(node)) return null;
  const pos = len - walk(node).length;
  return pos >= 0 && pos < len ? pos : null;
}

/** The result built so far: the nodes after the dummy up to and including the tail. */
function resultSoFar(dummy: unknown, tail: unknown): Term[] {
  const all = walk(dummy).map(termOf);
  const pos = posIn(all.length, tail);
  return pos === null ? [] : all.slice(1, pos + 1);
}

/** Rows: poly1 and poly2 (pointer cells lit), then whatever extra rows the approach adds. */
function polyPic(input: In, at1: number | null, at2: number | null, extra: ReadonlyArray<readonly [string, ReadonlyArray<string>]>): Viz {
  const rows: Array<readonly [string, ReadonlyArray<string>]> = [['poly1', input.terms1.map(show)], ['poly2', input.terms2.map(show)], ...extra];
  const width = Math.max(1, ...rows.map(([, r]) => r.length));
  const cells = rows.map(([, r]) => Array.from({ length: width }, (_, j) => r[j] ?? ''));
  const lit = [at1, at2];
  const tones = rows.map(([, r], i) =>
    Array.from({ length: width }, (_, j) => {
      if (j >= r.length) return 'muted' as const;
      if (i < 2) return lit[i] === j ? ('on' as const) : ('plain' as const);
      return 'done' as const;
    }),
  );
  return gridViz(cells, { rowLabels: rows.map(([l]) => l), colLabels: Array.from({ length: width }, (_, j) => S(j)), tones });
}

const header = solveNote(
  'builds the two polynomial lists, adds them and returns the head of the sum, highest power first, with no zero terms',
  'terms1 and terms2 (each a list of [coefficient, power] pairs, powers falling)',
  'Writing the PolyNode class in the listing shows exactly what a term node holds: a coefficient, a power and a link.',
  'Symbolic maths: adding sparse polynomials without storing every missing power.',
);

const buildNotes = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares build, which turns a list of [coefficient, power] pairs into a linked list.', 'Both polynomials are built the same way, so the code lives in one place.', 'Takes the pairs and returns the head node (null for no terms).', 'Building inline in solve would repeat the same loop twice.', 'Setting up linked input from plain data.'),
  N(at + 1, 'Starts with an empty list: head is null.', 'Nodes are put in front, so the last term is made first.', 'null means no node yet; an empty term list stays null, the zero polynomial.', 'Appending at the tail would need a tail pointer too.', 'Building a singly linked list from an array.'),
  N(at + 2, 'Walks the terms from the last one back to the first.', 'Putting each node in front reverses the order, so going backwards keeps the powers falling.', 'i runs from terms.length - 1 down to 0.', 'A forward loop with a tail pointer gives the same list.', 'Prepending items to build a list in order.'),
  N(at + 3, 'Puts a node for terms[i] in front of the current head.', 'It becomes the first node, linked to the terms built so far.', 'new PolyNode(coefficient, power, head) runs the constructor below.', 'Creating the node and linking it in two lines does the same.', 'Prepending to a singly linked list.'),
  N(at + 5, 'Returns the head of the built polynomial.', 'solve works only with linked nodes from here on.', 'head is the term with the highest power, or null.', 'Returning the pairs unchanged would skip the list the task is about.', 'Handing a built list back to the caller.'),
];

const classNotes = (at: number): ReturnType<typeof N>[] => [
  N(at, 'Declares the PolyNode class, one node per term.', 'A term needs its coefficient, its power and a link to the next, smaller power.', 'A constructor that stores the three fields; no other methods.', 'Plain objects would work; a class names the shape.', 'Defining the node type of a sparse polynomial.'),
  N(at + 1, 'Starts building one term node.', 'Input terms, the dummy and new sum terms are all made here.', 'Runs once for each new PolyNode(...).', 'A factory function would do the same without the class syntax.', 'Creating a node of a linked structure.'),
  N(at + 2, 'Stores the coefficient, the number in front of x.', 'Adding two terms of the same power adds their coefficients.', 'An assignment to this.coefficient.', 'A shorter name like coef reads fine too.', 'Storing a term\'s multiplier.'),
  N(at + 3, 'Stores the power of x for this term.', 'Powers decide the order and which terms meet.', 'An assignment to this.power.', 'Storing the power as an array index would waste space for big gaps.', 'Storing a term\'s exponent.'),
  N(at + 4, 'Stores the link to the next term.', 'The link is what makes the terms one list.', 'An assignment to this.next; null marks the last term.', 'undefined for "no next" would break the null checks.', 'Storing a node\'s link.'),
];

const showSum = (what: string) => (_v: unknown, _i: unknown, c: unknown): string => {
  const t = termsOf(c as Out);
  return `${what} Returns ${t.length === 0 ? 'the empty list (the zero polynomial)' : `[${t.map(show).join(', ')}]`}.`;
};

/** The sum worked out per power in a plain object, sorted at the end: no list at all. */
function addPolys(a: ReadonlyArray<Term>, b: ReadonlyArray<Term>): Term[] {
  const by: Record<string, number> = {};
  for (const [c, p] of [...a, ...b]) by[S(p)] = (by[S(p)] ?? 0) + c;
  return Object.entries(by)
    .map(([p, c]): Term => [c, Number(p)])
    .filter(([c]) => c !== 0)
    .sort((x, y) => y[1] - x[1]);
}

function randPoly(rand: () => number): string {
  const n = randInt(rand, 0, 6);
  const powers = new Set<number>();
  while (powers.size < n) powers.add(randInt(rand, 0, rand() < 0.5 ? 6 : 20));
  const terms = [...powers].sort((x, y) => y - x).map((p) => {
    const c = randInt(rand, 1, rand() < 0.5 ? 5 : 50);
    return `${S(rand() < 0.5 ? -c : c)} ${S(p)}`;
  });
  return terms.join(', ');
}

export const addTwoPolynomialsRepresentedAsLinkedLists = problem<In, Out>({
  id: 'add-two-polynomials-represented-as-linked-lists',
  title: 'Add Two Polynomials Represented as Linked Lists',
  source: restCredit(624, 'Add Two Polynomials Represented as Linked Lists', [
    tufPage('add-two-polynomials-represented-as-linked-lists', 'Add Two Polynomials Represented as Linked Lists'),
    doocs(1634, 'Add Two Polynomials Represented as Linked Lists'),
    leetcode('add-two-polynomials-represented-as-linked-lists', 1634, 'Add Two Polynomials Represented as Linked Lists'),
  ]),
  family: 'linked-list',
  catalogueIds: ['t0624'],
  fields: [
    { name: 'terms1', label: 'Polynomial 1 (head first)', hint: 'Terms separated by commas, each "coefficient power", like "3 4, -2 1". Powers must fall. 0 to 6 terms; leave empty for 0.' },
    { name: 'terms2', label: 'Polynomial 2 (head first)', hint: 'Same form as polynomial 1. 0 to 6 terms; leave empty for 0.' },
  ],
  limits: '0–6 terms per polynomial; coefficients -50 to 50 and never 0; powers 0 to 20, strictly falling from head to tail. (The original allows 10,000 terms, coefficients up to ±10⁹ and powers up to 10⁹.)',
  parse(raw): Parsed<In> {
    const a = parseTerms(raw['terms1'], 'terms1', 'polynomial 1');
    if (!a.ok) return a;
    const b = parseTerms(raw['terms2'], 'terms2', 'polynomial 2');
    if (!b.ok) return b;
    return { ok: true, input: { terms1: a.input, terms2: b.input } };
  },
  oracle({ terms1, terms2 }) {
    return addPolys(terms1, terms2);
  },
  format: (o) => `[${termsOf(o).map(show).join(', ')}]`,
  pic(v, input) {
    return polyPic(input, posIn(input.terms1.length, v['a']), posIn(input.terms2.length, v['b']), [['sum', resultSoFar(v['dummy'], v['tail']).map(show)]]);
  },
  brute: {
    name: 'Total every power in a map, then sort',
    idea: 'Walk both lists and add each coefficient into a map keyed by power. Then sort the powers from high to low and build a new list, skipping any power whose total came to 0. Simple bookkeeping, but it needs a map and a sort that the sorted input makes unnecessary.',
    watch: ['poly1', 'poly2', 'sum', 'p', 'powers', 'pw', 'dummy', 'tail', 'head', 'i'],
    pic(v, input, line) {
      const inFirst = line >= 5 && line <= 9;
      const inSecond = line >= 10 && line <= 14;
      const totals = v['sum'] instanceof Map ? [...(v['sum'] as Map<unknown, unknown>)].filter((e): e is [number, number] => typeof e[0] === 'number' && typeof e[1] === 'number').sort((x, y) => y[0] - x[0]).map(([p, c]) => show([c, p])) : [];
      return polyPic(input, inFirst ? posIn(input.terms1.length, v['p']) : null, inSecond ? posIn(input.terms2.length, v['p']) : null, [
        ['totals', totals],
        ['sum', resultSoFar(v['dummy'], v['tail']).map(show)],
      ]);
    },
    listing: `function solve({ terms1, terms2 }) {
  const poly1 = build(terms1);
  const poly2 = build(terms2);
  const sum = new Map();
  let p = poly1;
  while (p !== null) {
    sum.set(p.power, (sum.get(p.power) ?? 0) + p.coefficient);
    p = p.next;
  }
  p = poly2;
  while (p !== null) {
    sum.set(p.power, (sum.get(p.power) ?? 0) + p.coefficient);
    p = p.next;
  }
  const powers = [...sum.keys()].sort((x, y) => y - x);
  const dummy = new PolyNode(0, 0, null);
  let tail = dummy;
  for (const pw of powers) {
    if (sum.get(pw) !== 0) {
      tail.next = new PolyNode(sum.get(pw), pw, null);
      tail = tail.next;
    }
  }
  return dummy.next;
}
function build(terms) {
  let head = null;
  for (let i = terms.length - 1; i >= 0; i--) {
    head = new PolyNode(terms[i][0], terms[i][1], head);
  }
  return head;
}
class PolyNode {
  constructor(coefficient, power, next) {
    this.coefficient = coefficient;
    this.power = power;
    this.next = next;
  }
}`,
    say: { 24: showSum('Returns the first real term after the dummy.') },
    notes: [
      header,
      N(2, 'Builds the first polynomial as a linked list.', 'The problem hands over linked term nodes, highest power first.', 'build (below) makes one PolyNode per pair.', 'Working on the raw pairs would skip the linked-list part of the task.', 'Turning plain input into linked nodes.'),
      N(3, 'Builds the second polynomial the same way.', 'Both inputs must be linked lists before they are added.', 'Another call to build.', 'Nothing simpler fits the stated input.', 'Turning plain input into linked nodes.'),
      N(4, 'Makes an empty map from power to total coefficient.', 'Terms with the same power, from either list, must be added together.', 'A Map keyed by the power number.', 'An array indexed by power wastes space when powers are huge, as in the original (up to 10⁹).', 'Grouping and summing by a key.'),
      N(5, 'Puts p on the first term of polynomial 1.', 'Every term of the first polynomial goes into the totals.', 'p is a reference to a node.', 'A separate pointer name per list reads fine too.', 'Starting a list traversal.'),
      N(6, 'Keeps going while p is on a term of polynomial 1.', 'All its terms must be added in.', 'Stops at null after the last term.', 'Recursion would also visit them, using stack space.', 'Traversing a singly linked list.'),
      N(7, 'Adds this term\'s coefficient to the total for its power.', 'The map ends up holding, for each power, the sum of all its coefficients.', 'get returns undefined for a new power, so ?? 0 starts it at zero.', 'A has/set pair does the same in two lines.', 'Accumulating values in a map.'),
      N(8, 'Moves p on to the next term.', 'The walk must reach the end of polynomial 1.', 'p takes the value of p.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(10, 'Puts p on the first term of polynomial 2.', 'The second polynomial\'s terms go into the same totals.', 'p is reused; the first walk is over.', 'A fresh variable works as well.', 'Starting a second traversal.'),
      N(11, 'Keeps going while p is on a term of polynomial 2.', 'All its terms must be added in.', 'Stops at null after the last term.', 'Recursion would also visit them, using stack space.', 'Traversing a singly linked list.'),
      N(12, 'Adds this term\'s coefficient to the total for its power.', 'A power present in both polynomials now holds both coefficients added.', 'Same update as for polynomial 1.', 'A has/set pair does the same in two lines.', 'Accumulating values in a map.'),
      N(13, 'Moves p on to the next term.', 'The walk must reach the end of polynomial 2.', 'p takes the value of p.next.', 'Leaving this out loops forever.', 'Advancing a list pointer.'),
      N(15, 'Lists the powers seen, from highest to lowest.', 'The answer must keep powers falling from head to tail, and a map has no such order.', 'Spread the keys into an array, then sort with y - x for descending numbers.', 'A merge of the two already-sorted lists avoids this sort entirely.', 'Ordering grouped keys before output.'),
      N(16, 'Makes a dummy node to hang the answer on.', 'With a dummy, the first real term is attached like any other.', 'new PolyNode(0, 0, null); it is never part of the answer.', 'A separate head variable needs an "is it empty?" check.', 'Building a list with a dummy head.'),
      N(17, 'Puts tail on the dummy.', 'New terms always go after the current last node.', 'tail is a reference to the last answer node.', 'Walking to the end each time would cost more.', 'Keeping a tail pointer for O(1) appends.'),
      N(18, 'Takes each power pw, highest first.', 'Every power that appeared might give a term.', 'for...of over the sorted array.', 'An index loop over powers does the same.', 'Emitting grouped results in order.'),
      N(19, 'Checks that the total for this power is not 0.', 'Terms that cancel out must not appear in the answer.', 'Compares the stored total with 0.', 'Deleting zero totals from the map first works too.', 'Dropping cancelled terms.'),
      N(20, 'Attaches a new term with this total and power after the tail.', 'This is the next term of the sum, in falling power order.', 'A new PolyNode with no link goes into tail.next.', 'Reusing input nodes is possible but this approach builds fresh ones.', 'Appending to a result list.'),
      N(21, 'Moves tail on to the term just added.', 'The next term goes after it.', 'tail takes the value of tail.next.', 'Forgetting this overwrites the same slot.', 'Advancing a tail pointer.'),
      N(24, 'Returns the first real term after the dummy.', 'The dummy only held the place; null means the sum is 0.', 'dummy.next is the head of the sum.', 'Returning dummy would add a fake 0x^0 term in front.', 'Dropping a dummy head at the end.'),
      ...buildNotes(26),
      ...classNotes(33),
    ],
    complexity: { time: 'O((m + n) log(m + n))', space: 'O(m + n)', reason: 'Both walks are linear, but sorting the up to m + n distinct powers costs O(k log k); the map and the new list each hold up to m + n terms.' },
  },
  optimal: {
    name: 'Merge the two lists by power',
    idea: 'Both lists are already sorted by falling power, so walk them together like merging sorted lists. The bigger power goes next into the answer; equal powers are added and kept only if the total is not 0. When one list runs out, the rest of the other is attached as it is.',
    watch: ['a', 'b', 'dummy', 'tail', 'c', 'head', 'i'],
    pic(v, input, line) {
      const sum = line === 26 || line === 27 ? walk(v['dummy']).slice(1).map(termOf) : resultSoFar(v['dummy'], v['tail']);
      return polyPic(input, posIn(input.terms1.length, v['a']), posIn(input.terms2.length, v['b']), [['sum', sum.map(show)]]);
    },
    listing: `function solve({ terms1, terms2 }) {
  let a = build(terms1);
  let b = build(terms2);
  const dummy = new PolyNode(0, 0, null);
  let tail = dummy;
  let c = 0;
  while (a !== null && b !== null) {
    if (a.power > b.power) {
      tail.next = a;
      tail = a;
      a = a.next;
    } else if (a.power < b.power) {
      tail.next = b;
      tail = b;
      b = b.next;
    } else {
      c = a.coefficient + b.coefficient;
      if (c !== 0) {
        tail.next = new PolyNode(c, a.power, null);
        tail = tail.next;
      }
      a = a.next;
      b = b.next;
    }
  }
  tail.next = a !== null ? a : b;
  return dummy.next;
}
function build(terms) {
  let head = null;
  for (let i = terms.length - 1; i >= 0; i--) {
    head = new PolyNode(terms[i][0], terms[i][1], head);
  }
  return head;
}
class PolyNode {
  constructor(coefficient, power, next) {
    this.coefficient = coefficient;
    this.power = power;
    this.next = next;
  }
}`,
    say: { 27: showSum('Returns the first real term after the dummy.') },
    notes: [
      header,
      N(2, 'Builds the first polynomial; a walks it.', 'The problem hands over linked term nodes, highest power first.', 'build (below) makes one PolyNode per pair; a starts on the head.', 'Working on the raw pairs would skip the linked-list part of the task.', 'Turning plain input into linked nodes.'),
      N(3, 'Builds the second polynomial; b walks it.', 'The merge needs one pointer into each list.', 'Another call to build; b starts on its head.', 'Nothing simpler fits the stated input.', 'Turning plain input into linked nodes.'),
      N(4, 'Makes a dummy node to hang the answer on.', 'With a dummy, the first term of the sum is attached like any other.', 'new PolyNode(0, 0, null); it is never part of the answer.', 'A separate head variable needs an "is it empty?" check.', 'Building a merged list with a dummy head.'),
      N(5, 'Puts tail on the dummy.', 'Each chosen term is linked after the current last node of the answer.', 'tail is a reference to the last answer node.', 'Walking to the end each time would cost more.', 'Keeping a tail pointer for O(1) appends.'),
      N(6, 'Declares c, the total when two powers meet.', 'Equal powers are added into c before deciding whether to keep the term.', 'Starts at 0; set inside the loop.', 'Declaring it inside the else block works but hides it between steps.', 'Hoisting a temporary so it can be watched.'),
      N(7, 'Keeps merging while both lists still have terms.', 'A choice between two terms only exists while both lists have one.', 'Stops as soon as either pointer reaches null.', 'Looping while either is non-null needs null checks in every branch.', 'The main loop of a two-list merge.'),
      N(8, 'Checks whether a has the higher power.', 'The answer runs from high to low power, so the higher one comes first.', 'Compares a.power with b.power.', 'Comparing coefficients would mean nothing here; order is by power.', 'Picking the next item in a merge.'),
      N(9, 'Links a\'s term after the tail.', 'No term in b has this power (b\'s powers here are all smaller), so it passes through unchanged.', 'The existing node is reused; nothing is copied.', 'Copying into a new node also works and leaves the input untouched.', 'Splicing a node into a merged list.'),
      N(10, 'Moves tail on to that term.', 'The next chosen term goes after it.', 'tail now points at the node a was on.', 'Forgetting this would overwrite the same link.', 'Advancing a tail pointer.'),
      N(11, 'Moves a on to its next term.', 'This term is placed; a\'s next term is the new candidate.', 'a takes the value of a.next (still its original link).', 'Moving tail first is fine; a.next is read before anything changes it.', 'Advancing one side of a merge.'),
      N(12, 'Otherwise checks whether b has the higher power.', 'Then b\'s term comes first in the answer.', 'Compares a.power with b.power the other way.', 'Swapping the pointers to reuse one branch is possible but harder to follow.', 'Picking the next item in a merge.'),
      N(13, 'Links b\'s term after the tail.', 'a has no term of this power, so b\'s term passes through unchanged.', 'The existing node is reused.', 'Copying into a new node also works.', 'Splicing a node into a merged list.'),
      N(14, 'Moves tail on to that term.', 'The next chosen term goes after it.', 'tail now points at the node b was on.', 'Forgetting this would overwrite the same link.', 'Advancing a tail pointer.'),
      N(15, 'Moves b on to its next term.', 'This term is placed; b\'s next term is the new candidate.', 'b takes the value of b.next.', 'Nothing simpler advances b.', 'Advancing one side of a merge.'),
      N(17, 'Adds the two coefficients of the shared power.', 'Like terms combine: 3x² + 4x² = 7x².', 'c is a.coefficient + b.coefficient.', 'Writing the total into a\'s node saves a new node, at the cost of changing the input.', 'Combining equal keys in a merge.'),
      N(18, 'Checks that the total did not cancel to 0.', 'A zero term must not appear in the answer.', 'Compares c with 0.', 'Adding it and removing zeros later needs another pass.', 'Dropping cancelled terms on the fly.'),
      N(19, 'Links a new term with total c after the tail.', 'The combined term is part of the sum, at this power.', 'A new PolyNode(c, power, null) goes into tail.next.', 'Reusing a\'s node with its coefficient changed also works.', 'Appending a combined result.'),
      N(20, 'Moves tail on to the new term.', 'The next chosen term goes after it.', 'tail takes the value of tail.next.', 'Forgetting this overwrites the same slot.', 'Advancing a tail pointer.'),
      N(22, 'Moves a past the shared power.', 'Both terms of this power are used up.', 'a takes the value of a.next.', 'Moving only one pointer would pair the other term again.', 'Advancing both sides on a match.'),
      N(23, 'Moves b past the shared power.', 'Both terms of this power are used up.', 'b takes the value of b.next.', 'Moving only one pointer would pair the other term again.', 'Advancing both sides on a match.'),
      N(26, 'Attaches whatever is left of the list that has not run out.', 'Its remaining powers are all smaller than anything placed, and nothing in the other list can join them.', 'The tail links to a if a has terms left, otherwise to b (null if both are done).', 'Copying the leftovers one by one costs a loop for no gain.', 'Finishing a merge by splicing the leftover run.'),
      N(27, 'Returns the first real term after the dummy.', 'The dummy only held the place; null means the sum is 0.', 'dummy.next is the head of the sum.', 'Returning dummy would add a fake 0x^0 term in front.', 'Dropping a dummy head at the end.'),
      ...buildNotes(29),
      ...classNotes(36),
    ],
    complexity: { time: 'O(m + n)', space: 'O(1)', reason: 'Every pass of the loop places or drops at least one term of the m + n, and the leftover run is attached in one step; only a dummy, a few pointers and the new combined nodes are made.' },
  },
  teaching: {
    statement: 'A polynomial is stored as a singly linked list of terms. Each node holds a non-zero coefficient and a power of x, and the powers fall strictly from head to tail. Given two such polynomials, return the list for their sum in the same form: powers falling, one node per power, and no node whose coefficient is 0. An empty list stands for the polynomial 0.',
    inputFormat: 'terms1 and terms2: the terms from head to tail, separated by commas, each written as "coefficient power" (for example "3 4, -2 1" is 3x⁴ - 2x). Empty means the zero polynomial.',
    outputFormat: 'The terms of the sum from head to tail in brackets, each as coefficient x^power, such as [3x^4, 6x^3]; [] when the sum is 0.',
    intuition: 'The two lists are sorted by power, so this is merging two sorted lists. At each step take the bigger power; if the powers are equal, add the coefficients and keep the term only if the total is not 0.',
    bruteForce: 'Add every coefficient into a map keyed by power, sort the powers from high to low and build a new list, skipping zero totals: O((m + n) log(m + n)) time and O(m + n) memory.',
    optimal: 'Merge the two lists with two pointers and a dummy head: the bigger power goes first, equal powers combine, zero totals are dropped, and the leftover run is attached at the end. O(m + n) time, O(1) extra memory.',
    edgeCases: ['One polynomial is empty: the answer is the other one unchanged.', 'Every term cancels, like 9x^5 + 1 and -9x^5 - 1: the answer is the empty list.', 'Equal powers whose total is not 0 make one combined term.', 'No powers in common: the merge just interleaves the terms.', 'A constant term (power 0) at the end of one list.'],
    mistakes: ['Keeping a term whose coefficients cancel to 0.', 'Moving only one pointer when the powers are equal, so a term is used twice.', 'Forgetting to attach the leftover terms after one list runs out.', 'Taking the smaller power first, which reverses the required order.'],
    hints: ['Both lists are sorted by power. Which classic list problem does that remind you of?', 'What should happen when both pointers sit on the same power and the coefficients add up to 0?'],
    interview: 'Treat it as merging two sorted lists with one twist: equal powers combine and may vanish. Ask whether you may reuse the input nodes. Mention the map-and-sort baseline, then give the O(m + n) merge with a dummy head.',
  },
  examples: [
    { name: 'Mixed: pass-through, combine and cancel', raw: { terms1: '3 4, -2 2, 1 1, 5 0', terms2: '6 3, 2 2, 4 1, -5 0' }, why: 'x⁴ and x³ pass through, x terms combine to 5x, and the x² and constant terms both cancel to 0.' },
    { name: 'One polynomial is zero', raw: { terms1: '', terms2: '-1 3, 8 0' }, why: 'The first list is empty, so the loop never runs and the whole second list is attached.' },
    { name: 'Everything cancels', raw: { terms1: '9 5, 1 0', terms2: '-9 5, -1 0' }, why: 'Every power meets its negative, so the sum is the empty list.' },
    { name: 'Same single power', raw: { terms1: '7 2', terms2: '4 2' }, why: 'The only terms share power 2 and combine into 11x^2.' },
  ],
  generate(rand) {
    return { terms1: randPoly(rand), terms2: randPoly(rand) };
  },
});
