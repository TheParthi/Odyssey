import { intList, intValue } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import {
  BUILD,
  COLLECT,
  N,
  READ,
  World,
  arrayRoundTrip,
  buildNotes,
  collectNotes,
  credit,
  err,
  fmtList,
  fnNote,
  genValues,
  parseValues,
  randInt,
  readNotes,
  solveFn,
  traceBuild,
  traceCollect,
  traceRead,
  VALUES_HINT,
} from './kit.js';

/**
 * Odyssey Sheet linked-list medium problems, part 2 (positions 223–228): the middle node, deleting
 * the middle node, the palindrome check, the meeting point of two lists that share a tail, and
 * detecting a loop and where it starts. They follow the shared convention in ./kit.ts: the input is
 * plain arrays, the listing builds real nodes from them, and list answers are read back as arrays.
 * The loop problems build the tail's back-link from `pos`; the picture draws it as the tail's
 * `next` arrow (the list picture stops at a node it has already drawn, so it never loops).
 */

const S = String;

interface Vals {
  readonly values: number[];
}
type Out = number[];

// ───────────────────────────── 223 Middle of the list ─────────────────────────────

const valuesField1 = { name: 'values', label: 'List values', hint: `${VALUES_HINT} At least one.` };
const LIMITS1 = '1–10 nodes, each value 0 to 100. (The original allows up to 100,000 nodes; ten keeps every step visible.)';

const middleBrute: Approach<Vals, Out> = {
  key: 'brute',
  name: 'Count the nodes, then walk half way',
  idea: 'Walk the whole list once to learn its length n, then start again at the head and take n / 2 (rounded down) steps. Also O(n), but it needs two passes where the two-speed walk needs one.',
  listing: solveFn(
    'values',
    BUILD,
    `  let n = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    n++;
  }
  let mid = head;
  for (let s = 0; s < Math.floor(n / 2); s++) {
    mid = mid.next;
  }
  head = mid;`,
    READ,
  ),
  syntaxLines: [5, 9, 13, 18, 20],
  notes: [
    fnNote('returns the list from its middle node to the end'),
    ...buildNotes(2),
    N(6, 'Starts a counter for the number of nodes.', 'The middle position depends on the length, which a list does not store.', 'n begins at 0 and the next loop adds one per node.', 'Counting first is the most direct way to know where the middle is.', 'Any list task that needs the length before it can act.'),
    N(7, 'Walks the whole list once to count it.', 'Only reaching null tells you the list has ended.', 'cur follows next pointers from the head until it becomes null.', 'This first full pass is exactly what the two-pointer walk saves.', 'Measuring a linked list.'),
    N(8, 'Counts the node cur is standing on.', 'Each node adds exactly one to the length.', 'n++ raises the counter by one per node.', 'Nothing simpler counts the nodes one at a time.', 'Counting items in a sequence of unknown size.'),
    N(10, 'Starts a second walk back at the head.', 'The middle can only be reached by stepping from the start.', 'mid begins at the first node and will move forward.', 'A list has no index access, so a fresh walk is needed.', 'Reaching a known position in a linked list.'),
    N(11, 'Repeats floor(n / 2) times.', 'Index floor(n / 2), counted from 0, is the middle; for an even n it is the second of the two middles.', 's counts the steps taken; Math.floor rounds n / 2 down.', 'Rounding down from index 0 picks the second middle, which is what this problem asks for.', 'Walking a fixed number of steps through a list.'),
    N(12, 'Moves mid one node further along.', 'Each step brings mid one position closer to the middle.', 'mid.next is the node right after mid.', 'Nothing simpler advances a pointer in a singly linked list.', 'Advancing a pointer through a list.'),
    N(14, 'Makes the middle node the head of the answer.', 'The answer is the part of the list that starts at the middle node.', 'Reassigning head means the read-back below starts from mid.', 'Returning the node itself is what the original asks; reading from it shows which node it is.', 'Returning a node of a list as the answer.'),
    ...readNotes(15),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'The counting pass visits n nodes and the second pass about n / 2 more, so about 1.5 n steps; only two counters and a pointer are kept.' },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let n = 0;
    t.emit('count', 6, 'n starts at 0; the list is walked once to count it.', w.viz({ head: w.head }), [['n', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 7, cur !== null ? `cur is ${w.label(cur)}, one more node to count.` : `cur is null: the list has ${S(n)} node(s).`, w.viz({ cur }), [['cur', w.label(cur)], ['n', n]]);
      if (cur === null) break;
      n++;
      t.emit('count', 8, `Count it: n is now ${S(n)}.`, w.viz({ cur }), [['n', n]]);
    }
    const half = Math.floor(n / 2);
    let mid = w.head;
    t.emit('start', 10, `mid starts at the head, ${w.label(mid)}; it must take ${S(half)} step(s).`, w.viz({ mid }), [['mid', w.label(mid)]]);
    for (let s = 0; ; s++) {
      t.emit('check', 11, s < half ? `s = ${S(s)} < ${S(half)}: take another step.` : `s = ${S(s)} reaches ${S(half)}: mid is at the middle.`, w.viz({ mid }), [['s', s]]);
      if (s >= half) break;
      mid = w.nextOf(mid);
      t.emit('step', 12, `mid moves on to ${w.label(mid)}.`, w.viz({ mid }), [['mid', w.label(mid)]]);
    }
    w.head = mid;
    t.emit('answer', 14, `The answer starts at the middle node, ${w.label(mid)}.`, w.viz({ head: w.head, mid }), [['head', w.label(mid)]]);
    return traceRead(t, w, 15);
  },
};

export const llMiddle: AlgorithmDef<Vals, Out> = {
  id: 'll-middle',
  title: 'Middle of a linked list',
  source: credit(157, 'Find Middle of Linked List', 223, 'find-middle-of-linked-list'),
  family: 'linked-list',
  catalogueIds: ['t0157'],
  optimalName: 'Slow and fast pointers',
  approaches: [middleBrute],
  fields: [valuesField1],
  limits: LIMITS1,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let slow = w.head;
    let fast = w.head;
    t.emit('slow', 6, `slow starts at the head, ${w.label(slow)}; it will move one node per round.`, w.viz({ slow }), [['slow', w.label(slow)]]);
    t.emit('fast', 7, `fast also starts at the head; it will move two nodes per round.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const go = fast !== null && w.nextOf(fast) !== null;
      t.emit(
        'check',
        8,
        go
          ? `fast is ${w.label(fast)} and has a next node, so both pointers move again.`
          : fast === null
            ? 'fast has run past the end (null): slow is at the middle.'
            : `fast is ${w.label(fast)}, the last node: slow is at the middle.`,
        w.viz({ slow, fast }),
        [['slow', w.label(slow)], ['fast', w.label(fast)]],
      );
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('slow', 9, `slow takes one step to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(w.nextOf(fast));
      t.emit('fast', 10, `fast takes two steps to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    }
    w.head = slow;
    t.emit('answer', 12, `The answer starts at slow, ${w.label(slow)}.`, w.viz({ head: w.head, slow }), [['head', w.label(slow)]]);
    return traceRead(t, w, 13);
  },
  oracle: ({ values }) => values.slice(Math.floor(values.length / 2)),
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
  }
  head = slow;`,
    READ,
  ),
  syntaxLines: [5, 11, 16, 18],
  notes: [
    fnNote('returns the list from its middle node to the end'),
    ...buildNotes(2),
    N(6, 'Puts the slow pointer on the first node.', 'slow moves one node per round and will end on the middle.', 'A plain variable holding a reference to the head node.', 'Two pointers at different speeds find the middle in a single pass.', 'The tortoise half of any slow/fast pointer technique.'),
    N(7, 'Puts the fast pointer on the first node too.', 'fast moves two nodes per round, so it covers twice the distance of slow.', 'A second reference to the head; it will race ahead.', 'Starting both at the head makes slow land on the second middle for even lengths.', 'The hare half of any slow/fast pointer technique.'),
    N(8, 'Keeps going while fast can take two more steps.', 'When fast cannot move twice more, slow has covered half the list.', 'fast !== null handles even lengths and fast.next !== null handles odd ones.', 'Checking fast first avoids reading .next of null.', 'The usual guard for a two-step pointer.'),
    N(9, 'Moves slow one node forward.', 'slow must travel half as far as fast.', 'slow.next is the node right after slow.', 'One step per round is what keeps slow at the halfway point.', 'Advancing the slow pointer.'),
    N(10, 'Moves fast two nodes forward.', 'fast reaches the end in half the rounds it would take slow.', 'fast.next.next is safe because the loop checked fast.next.', 'Two steps is the smallest jump that makes slow stop in the middle.', 'Advancing the fast pointer.'),
    N(12, 'Makes the middle node the head of the answer.', 'The answer is the part of the list that starts at the middle node.', 'Reassigning head means the read-back below starts from slow.', 'Returning the node itself is what the original asks; reading from it shows which node it is.', 'Returning a node of a list as the answer.'),
    ...readNotes(13),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'fast reaches the end after about n / 2 rounds and each round is constant work; only the two pointers are kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list. Return its middle node. When the list has an even number of nodes there are two middles; return the second one.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The list read from the middle node to the end, head first. Its first value is the middle node.',
    intuition: 'If one runner moves twice as fast as another, the slow one is half way when the fast one finishes. Two pointers on the list do the same: when fast reaches the end, slow stands on the middle.',
    bruteForce: 'Walk the list once to count n nodes, then walk floor(n / 2) steps from the head. O(n) time and O(1) memory, but two passes.',
    optimal: 'slow and fast start at the head; each round slow moves one node and fast two, while fast and fast.next both exist. slow ends on the middle. One pass, O(1) memory.',
    edgeCases: ['A single node: fast.next is null at once, so the head is the middle.', 'Two nodes: slow moves once, so the second node is returned.', 'An even length always returns the second of the two middle nodes.'],
    mistakes: ['Checking fast.next.next in the loop, which returns the first middle for even lengths.', 'Reading fast.next without first checking that fast is not null.', 'Starting fast at head.next, which also shifts the answer to the first middle.'],
    hints: ['If one pointer moves twice as fast, where is the slower one when the faster one finishes?', 'For six nodes, how many rounds can fast take before it runs out?', 'Which loop condition picks the second middle rather than the first?'],
    interview: 'Mention both versions: counting is two passes, the slow/fast walk is one. Be exact about which middle your loop condition returns for even lengths, and test it on lengths 1, 2 and 3 aloud.',
  },
  examples: [
    { name: 'Odd length', raw: { values: '3, 9, 4, 12, 6' }, why: 'Five nodes: the third node, 4, is the single middle.' },
    { name: 'Even length', raw: { values: '8, 2, 7, 1' }, why: 'Four nodes have two middles, 2 and 7; the second one, 7, is returned.' },
    { name: 'One node', raw: { values: '0' }, why: 'The only node is its own middle; fast cannot move at all.' },
    { name: 'Two nodes', raw: { values: '11, 5' }, why: 'The smallest even list: the second node, 5, is the answer.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 224 Delete the middle node ─────────────────────────────

const delMidBrute = arrayRoundTrip<Vals>({
  name: 'Copy to an array, remove the middle, rebuild',
  idea: 'Copy every value into an array, cut out the element at index floor(n / 2), and build a new list from the rest. Correct and O(n), but it copies all n values and allocates n − 1 new nodes to change a single link.',
  params: 'values',
  does: 'returns the list after its middle node is removed',
  edit: '  arr.splice(Math.floor(arr.length / 2), 1);',
  editSyntax: [],
  editNotes: [
    N(10, 'Removes the value at index floor(n / 2) from the array.', 'Counting from 0, that index is the middle node; for an even n it is the second of the two middles.', 'splice(i, 1) cuts one element out at index i and closes the gap.', 'The array makes the middle easy to find, at the price of copying everything first.', 'Removing one element from the inside of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying n values, the splice and rebuilding n − 1 nodes are each linear, and the array plus the fresh nodes take O(n) memory.' },
  traceEdit(_input, t, w, arr) {
    const i = Math.floor(arr.length / 2);
    const gone = arr.splice(i, 1)[0];
    t.emit('splice', 10, `Index ${S(i)} holds the middle value ${S(gone)}; cut it out, leaving [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llDeleteMiddle: AlgorithmDef<Vals, Out> = {
  id: 'll-delete-middle',
  title: 'Delete the middle node of a linked list',
  source: credit(260, 'Delete the middle node in LL', 224, 'delete-the-middle-node-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0260'],
  optimalName: 'Fast pointer with a head start',
  approaches: [delMidBrute],
  fields: [valuesField1],
  limits: LIMITS1,
  parse(raw) {
    const values = parseValues(raw, 1);
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const only = w.nextOf(w.head) === null;
    t.emit('check', 6, only ? `${w.label(w.head)} has no next node: it is the only node and also the middle.` : `${w.label(w.head)} has a next node, so the list has at least two nodes.`, w.viz({ head: w.head }), [['head.next', w.label(w.nextOf(w.head))]]);
    if (only) {
      t.emit('return', 7, 'Return [] — removing the only node leaves an empty list.', w.viz({ head: w.head }), [['answer', []]]);
      return [];
    }
    let slow = w.head;
    t.emit('slow', 9, `slow starts at the head, ${w.label(slow)}; it will stop just before the middle.`, w.viz({ slow }), [['slow', w.label(slow)]]);
    let fast = w.nextOf(w.nextOf(w.head));
    t.emit('fast', 10, `fast starts two nodes ahead, at ${w.label(fast)}; that head start makes slow stop one node early.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const go = fast !== null && w.nextOf(fast) !== null;
      t.emit(
        'check',
        11,
        go
          ? `fast is ${w.label(fast)} and has a next node, so both pointers move again.`
          : `fast is ${w.label(fast)} and cannot take two more steps: slow is just before the middle.`,
        w.viz({ slow, fast }),
        [['slow', w.label(slow)], ['fast', w.label(fast)]],
      );
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('slow', 12, `slow takes one step to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(w.nextOf(fast));
      t.emit('fast', 13, `fast takes two steps to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    }
    const mid = w.nextOf(slow);
    const s = w.get(slow);
    if (s) s.next = w.nextOf(mid);
    t.emit('unlink', 15, `slow.next skips ${w.label(mid)} and now points at ${w.label(w.nextOf(slow))}; the middle node is cut out.`, w.viz({ slow, mid }), [['slow.next', w.label(w.nextOf(slow))]]);
    return traceRead(t, w, 16);
  },
  oracle: ({ values }) => values.filter((_, i) => i !== Math.floor(values.length / 2)),
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  if (head.next === null) {
    return [];
  }
  let slow = head;
  let fast = head.next.next;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
  }
  slow.next = slow.next.next;`,
    READ,
  ),
  syntaxLines: [5, 8, 14, 19, 21],
  notes: [
    fnNote('returns the list after its middle node is removed'),
    ...buildNotes(2),
    N(6, 'Checks whether the list has only one node.', 'A single node is its own middle, and there is no node before it to relink.', 'head.next is null exactly when the head is the only node.', 'Handling it first keeps the pointer code below free of special cases.', 'Any deletion that needs the node before the target.'),
    N(7, 'Returns an empty list when the only node is deleted.', 'Removing the single middle node leaves nothing behind.', 'An empty array is the read-back of an empty list.', 'Returning straight away is simpler than relinking a node that has no predecessor.', 'The smallest case of a deletion problem.'),
    N(9, 'Puts slow on the first node.', 'To unlink the middle, slow must stop on the node just before it.', 'A plain reference to the head that moves one node per round.', 'Stopping one node early is what lets a singly linked list skip a node.', 'Finding the predecessor of a node in one pass.'),
    N(10, 'Puts fast two nodes ahead of slow.', 'With that head start, slow finishes one node before the middle instead of on it.', 'head.next.next is safe because the check above proved head.next exists; it may be null.', 'Starting fast at head would land slow on the middle, which is too late to unlink it.', 'Shifting a slow/fast walk by one node.'),
    N(11, 'Keeps going while fast can take two more steps.', 'Once fast cannot move twice more, slow is right before the middle.', 'fast !== null covers even lengths and fast.next !== null covers odd ones.', 'Checking fast first avoids reading .next of null.', 'The usual guard for a two-step pointer.'),
    N(12, 'Moves slow one node forward.', 'slow must travel half as far as fast.', 'slow.next is the node right after slow.', 'One step per round keeps slow just behind the middle.', 'Advancing the slow pointer.'),
    N(13, 'Moves fast two nodes forward.', 'fast reaches the end in half the rounds slow would need.', 'fast.next.next is safe because the loop checked fast.next.', 'Two steps is what makes slow stop at the halfway point.', 'Advancing the fast pointer.'),
    N(15, 'Links slow past the middle node.', 'The node after slow is the middle; skipping it removes it from the list.', 'slow.next becomes the node after the middle, which may be null.', 'One pointer change is all a deletion needs once the predecessor is known.', 'Deleting any node whose predecessor you hold.'),
    ...readNotes(16),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'fast reaches the end after about n / 2 rounds of constant work, and the deletion itself is one pointer change; only two pointers are kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list with n nodes. Delete its middle node — the node at index floor(n / 2) counting from 0, so the second middle when n is even — and return the list that remains.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each 0 to 100.',
    outputFormat: 'The values of the list after the deletion, head first; an empty list if the only node was removed.',
    intuition: 'Deleting a node in a singly linked list means changing the next pointer of the node before it. So find the node just before the middle: a slow/fast walk where fast starts two nodes ahead stops slow exactly there.',
    bruteForce: 'Copy the values into an array, splice out index floor(n / 2) and rebuild the list. O(n) time and O(n) extra memory for one link change. Counting the length and walking to the node before the middle is the O(1)-memory two-pass version.',
    optimal: 'If the head is the only node, return an empty list. Otherwise slow = head and fast = head.next.next; move slow one and fast two while fast and fast.next exist; then slow.next = slow.next.next. One pass, O(1) memory.',
    edgeCases: ['A single node: it is the middle, so the result is empty.', 'Two nodes: the second node is the middle and the head stays.', 'Repeated values: the node at the middle position goes, whatever its value.'],
    mistakes: ['Stopping slow on the middle node itself, after which it cannot be unlinked.', 'Forgetting the single-node case and reading head.next.next on null.', 'Deleting the first middle instead of the second when n is even.'],
    hints: ['To remove a node, which node\'s next pointer must change?', 'How would you shift a slow/fast walk so slow stops one node earlier?', 'What should happen when the list has one node only?'],
    interview: 'Start by saying you need the predecessor of the middle. Show the head-start trick for fast, then dry-run lengths 1, 2, 3 and 4 to prove the right node goes. Mention freeing the node in C++.',
  },
  examples: [
    { name: 'Odd length', raw: { values: '6, 13, 2, 9, 4' }, why: 'Five nodes: index 2, value 2, is cut out.' },
    { name: 'Even length', raw: { values: '3, 8, 1, 5' }, why: 'Four nodes: index 2, value 1 (the second middle), is cut out.' },
    { name: 'One node', raw: { values: '55' }, why: 'The only node is the middle, so the answer is an empty list.' },
    { name: 'Two nodes', raw: { values: '20, 40' }, why: 'fast starts at null, so slow stays on the head and the second node goes.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 1).join(', ') };
  },
};

// ───────────────────────────── 225 Palindrome check ─────────────────────────────

const yesNo = (b: boolean): string => (b ? 'true — the list reads the same both ways' : 'false — the list is not a palindrome');

/** Reverses the run of nodes starting at `start` in the traced world; returns the new first node. */
function traceReverse(t: Tracer, w: World, start: number | null, at: number, keep: Record<string, number | null>, what: string): number | null {
  let prev: number | null = null;
  let cur = start;
  t.emit('prev', at, `prev starts as null: it will become the end of the ${what}.`, w.viz({ ...keep, cur }), [['prev', 'null']]);
  t.emit('cur', at + 1, `cur starts at ${w.label(cur)}, the first node of the ${what}.`, w.viz({ ...keep, cur }), [['cur', w.label(cur)]]);
  for (;;) {
    t.emit('check', at + 2, cur !== null ? `cur is ${w.label(cur)}: one more arrow to turn around.` : `cur is null: the whole ${what} is reversed and prev is its new first node.`, w.viz({ ...keep, prev, cur }), [['prev', w.label(prev)], ['cur', w.label(cur)]]);
    if (cur === null) break;
    const nxt = w.nextOf(cur);
    t.emit('save', at + 3, `Remember nxt = ${w.label(nxt)} before the arrow of ${w.label(cur)} is changed.`, w.viz({ ...keep, prev, cur, nxt }), [['nxt', w.label(nxt)]]);
    const c = w.get(cur);
    if (c) c.next = prev;
    t.emit('flip', at + 4, `${w.label(cur)} now points back at ${w.label(prev)}.`, w.viz({ ...keep, prev, cur, nxt }), [['cur.next', w.label(prev)]]);
    prev = cur;
    t.emit('prev', at + 5, `prev moves up to ${w.label(prev)}.`, w.viz({ ...keep, prev, cur, nxt }), [['prev', w.label(prev)]]);
    cur = nxt;
    t.emit('cur', at + 6, `cur moves on to ${w.label(cur)}.`, w.viz({ ...keep, prev, cur }), [['cur', w.label(cur)]]);
  }
  return prev;
}

/** Notes for the 8-line reversal block starting at `at` (`at + 7` is its closing brace). */
function reverseNotes(at: number, first: boolean): LineNote[] {
  const part = first ? 'second half' : 'reversed half';
  return [
    N(at, first ? 'Starts prev as null, the new end of the second half.' : 'Points cur at the reversed half again, ready to undo it.', first ? 'After the reversal the old first node of the half must point at null.' : 'The input list should be handed back exactly as it came in.', first ? 'prev trails one node behind cur during the reversal.' : 'prev currently holds the first node of the reversed half.', first ? 'Reversing in place is what keeps the memory O(1).' : 'Restoring is good manners: callers rarely expect their list to be changed.', first ? 'The standard three-pointer reversal of a linked list.' : 'Undoing a temporary in-place change.'),
    N(at + 1, first ? 'Starts cur at the node after slow, the first node of the second half.' : 'Resets prev to null for the second reversal.', first ? 'The second half begins right after the end of the first half.' : `Reversing the ${part} again must start with an empty trail.`, first ? 'slow.next is the first node to turn around.' : 'Same start state as the first reversal, applied to the reversed nodes.', first ? 'Only the second half is reversed so the first half can be read forward.' : 'Running the same loop twice puts every arrow back where it was.', first ? 'Splitting a list at its middle.' : 'Undoing a temporary in-place change.'),
    N(at + 2, `Repeats until every node of the ${part} is turned around.`, 'Each round flips exactly one next pointer.', 'cur walks forward through the original order until it becomes null.', 'A loop with three pointers needs no extra memory, unlike a stack.', 'Reversing a linked list or part of one.'),
    N(at + 3, 'Saves the node after cur before its pointer is changed.', 'Once cur.next is overwritten, the rest of the list would otherwise be lost.', 'nxt holds a reference to cur.next for the moment.', 'Saving it first is the only safe order of the three assignments.', 'Any in-place pointer rewiring.'),
    N(at + 4, 'Turns cur\'s arrow around to point at prev.', 'This is the actual reversal, one node at a time.', 'cur.next is overwritten with the node behind it.', 'Changing arrows in place avoids building a second list.', 'Reversing links in a singly linked list.'),
    N(at + 5, 'Moves prev up to cur.', 'The next node to flip must point at this one.', 'prev now refers to the node just flipped.', 'Keeping prev one step behind cur is what the reversal relies on.', 'Advancing the trailing pointer.'),
    N(at + 6, 'Moves cur on to the saved next node.', 'The walk continues with the part not yet flipped.', 'cur takes the value saved in nxt.', 'cur.next can no longer be used, because it was just overwritten.', 'Advancing through a list while rewiring it.'),
  ];
}

const REVERSE = (start: string): string => `  let prev = null;
  let cur = ${start};
  while (cur !== null) {
    const nxt = cur.next;
    cur.next = prev;
    prev = cur;
    cur = nxt;
  }`;

const palBrute: Approach<Vals, boolean> = {
  key: 'brute',
  name: 'Copy into an array and compare the ends',
  idea: 'Copy every value into an array, then compare the first with the last, the second with the second-to-last, and so on. Simple and O(n) time, but the array costs O(n) extra memory.',
  listing: solveFn(
    'values',
    BUILD,
    COLLECT,
    `  for (let i = 0, j = arr.length - 1; i < j; i++, j--) {
    if (arr[i] !== arr[j]) {
      return false;
    }
  }
  return true;`,
  ),
  syntaxLines: [5, 9, 13, 14, 16],
  notes: [
    fnNote('reports whether the list reads the same forwards and backwards'),
    ...buildNotes(2),
    ...collectNotes(6),
    N(10, 'Walks i from the front and j from the back towards each other.', 'A palindrome matches each value with its mirror image from the other end.', 'i starts at 0, j at the last index; both move one place inward per round.', 'An array allows indexing from the back, which a singly linked list does not.', 'Two pointers closing in from both ends of an array.'),
    N(11, 'Compares the two mirrored values.', 'One mismatch is enough to prove the list is not a palindrome.', 'arr[i] and arr[j] are the values at mirrored positions.', 'Stopping at the first mismatch saves the remaining comparisons.', 'Checking symmetry of any sequence.'),
    N(12, 'Reports false as soon as a pair differs.', 'The list cannot read the same both ways if any mirrored pair differs.', 'return ends the function immediately with false.', 'Nothing after the first mismatch can change the answer.', 'Early exit from a search for a counterexample.'),
    N(15, 'Reports true once every pair has matched.', 'All mirrored pairs agree, so the list is a palindrome.', 'The loop ended with i meeting or passing j.', 'A middle value in an odd-length list has no partner and needs no check.', 'The success exit of a symmetry check.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Copying the n values is one pass and the comparisons are at most n / 2 more, but the array holds all n values.' },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const arr = traceCollect(t, w, 6);
    for (let i = 0, j = arr.length - 1; ; i++, j--) {
      t.emit('check', 10, i < j ? `i = ${S(i)}, j = ${S(j)}: compare this mirrored pair.` : `i = ${S(i)} has met j = ${S(j)}: no pairs are left.`, w.viz({ head: w.head }), [['i', i], ['j', j]]);
      if (i >= j) break;
      const differ = arr[i] !== arr[j];
      t.emit('compare', 11, differ ? `arr[${S(i)}] = ${S(arr[i])} differs from arr[${S(j)}] = ${S(arr[j])}.` : `arr[${S(i)}] = ${S(arr[i])} matches arr[${S(j)}] = ${S(arr[j])}.`, w.viz({ head: w.head }), [['arr[i]', arr[i]], ['arr[j]', arr[j]]]);
      if (differ) {
        t.emit('return', 12, 'Return false — a mirrored pair does not match.', w.viz({ head: w.head }), [['answer', false]]);
        return false;
      }
    }
    t.emit('return', 15, 'Return true — every mirrored pair matched.', w.viz({ head: w.head }), [['answer', true]]);
    return true;
  },
};

export const llPalindrome: AlgorithmDef<Vals, boolean> = {
  id: 'll-palindrome',
  title: 'Is a linked list a palindrome?',
  source: credit(198, 'Check if LL is palindrome or not', 225, 'check-if-ll-is-palindrome-or-not'),
  family: 'linked-list',
  catalogueIds: ['t0198'],
  optimalName: 'Reverse the second half in place, compare, restore',
  approaches: [palBrute],
  fields: [{ name: 'values', label: 'List values', hint: 'Node values from head to tail, each a digit 0 to 9, commas between. 1 to 10 of them.' }],
  limits: '1–10 nodes, each value a digit 0 to 9. (The original allows up to 100,000 nodes; ten keeps every step visible.)',
  parse(raw) {
    const values = intList(raw['values'], 'values', { min: 1, max: 10, lo: 0, hi: 9 });
    return values.ok ? { ok: true, input: { values: values.input } } : values;
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    let slow = w.head;
    let fast = w.head;
    t.emit('slow', 6, `slow starts at the head, ${w.label(slow)}.`, w.viz({ slow }), [['slow', w.label(slow)]]);
    t.emit('fast', 7, 'fast starts at the head too and will move two nodes per round.', w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const f1 = w.nextOf(fast);
      const go = f1 !== null && w.nextOf(f1) !== null;
      t.emit('check', 8, go ? `fast (${w.label(fast)}) can take two more steps, so both move.` : `fast (${w.label(fast)}) cannot take two more steps: slow ends the first half.`, w.viz({ slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('slow', 9, `slow takes one step to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(f1);
      t.emit('fast', 10, `fast takes two steps to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    }
    const second = traceReverse(t, w, w.nextOf(slow), 12, { slow }, 'second half');
    let ok = true;
    t.emit('ok', 20, 'ok starts as true; one mismatch will turn it false.', w.viz({ slow, b: second }), [['ok', true]]);
    for (let a = w.head, b = second; ; a = w.nextOf(a), b = w.nextOf(b)) {
      t.emit('check', 21, b !== null ? `a is ${w.label(a)}, b is ${w.label(b)}: compare them.` : 'b is null: the reversed half has been fully compared.', w.viz({ slow, a, b }), [['a', w.label(a)], ['b', w.label(b)]]);
      if (b === null) break;
      const differ = w.val(a) !== w.val(b);
      t.emit('compare', 22, differ ? `${S(w.val(a))} differs from ${S(w.val(b))}.` : `${S(w.val(a))} matches ${S(w.val(b))}; keep going.`, w.viz({ slow, a, b }), [['a.val', w.val(a)], ['b.val', w.val(b)]]);
      if (differ) {
        ok = false;
        t.emit('ok', 23, 'ok becomes false: the list is not a palindrome.', w.viz({ slow, a, b }), [['ok', false]]);
        t.emit('break', 24, 'Stop comparing; the list still has to be restored before returning.', w.viz({ slow, a, b }), [['ok', false]]);
        break;
      }
    }
    t.emit('cur', 27, `cur takes the first node of the reversed half, ${w.label(second)}, to undo the reversal.`, w.viz({ slow, cur: second }), [['cur', w.label(second)]]);
    let prev: number | null = null;
    let cur = second;
    t.emit('prev', 28, 'prev is reset to null for the second reversal.', w.viz({ slow, cur }), [['prev', 'null']]);
    for (;;) {
      t.emit('check', 29, cur !== null ? `cur is ${w.label(cur)}: turn its arrow back.` : 'cur is null: the second half is back in its original order.', w.viz({ slow, prev, cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const nxt = w.nextOf(cur);
      t.emit('save', 30, `Remember nxt = ${w.label(nxt)}.`, w.viz({ slow, prev, cur, nxt }), [['nxt', w.label(nxt)]]);
      const c = w.get(cur);
      if (c) c.next = prev;
      t.emit('flip', 31, `${w.label(cur)} points at ${w.label(prev)} again.`, w.viz({ slow, prev, cur, nxt }), [['cur.next', w.label(prev)]]);
      prev = cur;
      t.emit('prev', 32, `prev moves up to ${w.label(prev)}.`, w.viz({ slow, prev, cur }), [['prev', w.label(prev)]]);
      cur = nxt;
      t.emit('cur', 33, `cur moves on to ${w.label(cur)}.`, w.viz({ slow, prev, cur }), [['cur', w.label(cur)]]);
    }
    const s = w.get(slow);
    if (s) s.next = prev;
    t.emit('relink', 35, `slow points at ${w.label(prev)} again: the list is exactly as it was given.`, w.viz({ head: w.head, slow }), [['slow.next', w.label(prev)]]);
    t.emit('return', 36, ok ? 'Return true — both halves matched.' : 'Return false — the halves differ.', w.viz({ head: w.head }), [['answer', ok]]);
    return ok;
  },
  oracle: ({ values }) => values.join(',') === [...values].reverse().join(','),
  format: yesNo,
  listing: solveFn(
    'values',
    BUILD,
    `  let slow = head;
  let fast = head;
  while (fast.next !== null && fast.next.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
  }`,
    REVERSE('slow.next'),
    `  let ok = true;
  for (let a = head, b = prev; b !== null; a = a.next, b = b.next) {
    if (a.val !== b.val) {
      ok = false;
      break;
    }
  }
  cur = prev;
  prev = null;
  while (cur !== null) {
    const nxt = cur.next;
    cur.next = prev;
    prev = cur;
    cur = nxt;
  }
  slow.next = prev;
  return ok;`,
  ),
  syntaxLines: [5, 11, 19, 25, 26, 34, 37],
  notes: [
    fnNote('reports whether the list reads the same forwards and backwards'),
    ...buildNotes(2),
    N(6, 'Puts slow on the first node.', 'slow will stop on the last node of the first half.', 'A plain reference to the head that moves one node per round.', 'Finding the middle with two pointers needs no length count.', 'The slow half of a slow/fast pointer walk.'),
    N(7, 'Puts fast on the first node too.', 'fast moves twice as fast, so it finishes when slow is half way.', 'A second reference to the head; it will race ahead.', 'Both start at the head so the halves split cleanly.', 'The fast half of a slow/fast pointer walk.'),
    N(8, 'Keeps going while fast can take two more steps.', 'This version stops slow on the first middle, so slow ends the first half.', 'fast.next and fast.next.next must both exist for another round.', 'Stopping one round earlier than the middle-node problem keeps the first half at least as long as the second.', 'Splitting a list into two halves.'),
    N(9, 'Moves slow one node forward.', 'slow must travel half as far as fast.', 'slow.next is the node right after slow.', 'One step per round keeps slow at the halfway point.', 'Advancing the slow pointer.'),
    N(10, 'Moves fast two nodes forward.', 'fast reaches the end in half the rounds.', 'fast.next.next exists because the loop just checked it.', 'Two steps per round is what makes slow stop in the middle.', 'Advancing the fast pointer.'),
    ...reverseNotes(12, true),
    N(20, 'Starts the answer as true.', 'The list is a palindrome unless a mismatch is found.', 'ok is a flag; it is not returned yet, because the list must be restored first.', 'A flag instead of an early return lets the restore code run on every path.', 'Checking a property and then cleaning up.'),
    N(21, 'Walks a from the head and b from the reversed half in step.', 'b reads the second half backwards, so a and b compare mirrored nodes.', 'The loop stops when b runs out; the first half is never shorter than the second.', 'Comparing two forward walks needs no indexing and no extra memory.', 'Comparing two lists node by node.'),
    N(22, 'Compares the two mirrored values.', 'One mismatch proves the list is not a palindrome.', 'a.val and b.val are the values at mirrored positions.', 'Comparing values, not nodes, is what a palindrome is about.', 'Checking symmetry of a sequence.'),
    N(23, 'Records that the list is not a palindrome.', 'A mirrored pair differs, so the answer is false.', 'ok is set to false and stays false.', 'Setting a flag lets the restore below still run.', 'Recording a failed check before cleaning up.'),
    N(24, 'Stops comparing after the first mismatch.', 'No later pair can turn the answer back to true.', 'break leaves the comparison loop immediately.', 'Skipping the rest saves work without skipping the restore.', 'Early exit from a scan.'),
    ...reverseNotes(27, false),
    N(35, 'Reattaches the restored second half after slow.', 'slow.next still pointed at the old last node; the restored half begins at prev.', 'prev is the first node of the second half again.', 'Without this line the list would be cut in two after the check.', 'Undoing a temporary in-place change.'),
    N(36, 'Returns the answer found before the restore.', 'The list is back in its original shape, so it is safe to report.', 'ok is true when every mirrored pair matched.', 'Returning here, not inside the loop, guarantees the restore always ran.', 'The end of a check that borrowed the input.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Finding the middle, reversing the second half, comparing and reversing back are each at most one pass over n nodes; only a handful of pointers are kept.' },
  teaching: {
    statement: 'You are given the first node of a non-empty singly linked list whose values are digits. Report whether the values read the same from head to tail as from tail to head.',
    inputFormat: 'The node values from head to tail: 1 to 10 of them, each a digit 0 to 9.',
    outputFormat: 'true if the list is a palindrome, false otherwise.',
    intuition: 'A palindrome\'s second half is its first half backwards. A singly linked list cannot be read backwards, but its second half can be turned around in place, and then both halves can be read forwards side by side.',
    bruteForce: 'Copy the values into an array (or push them on a stack) and compare mirrored positions. O(n) time but O(n) extra memory.',
    optimal: 'Find the end of the first half with slow/fast pointers, reverse the second half in place, compare the two halves node by node, then reverse the second half back and reattach it. O(n) time and O(1) extra memory.',
    edgeCases: ['A single node is always a palindrome.', 'Two nodes are a palindrome only if both values are equal.', 'An odd length has a middle node that is compared with nothing.', 'Zeros are ordinary values and must still match their mirror.'],
    mistakes: ['Returning from inside the comparison loop and leaving the list reversed.', 'Comparing until a runs out instead of b, which reads into the reversed half.', 'Losing the rest of the list by changing cur.next before saving it.'],
    hints: ['What do the two halves of a palindrome have in common?', 'You cannot walk a singly linked list backwards — can you make part of it point backwards instead?', 'Where must slow stop so that the first half is never shorter than the second?'],
    interview: 'Offer the stack or array version first, then the O(1)-memory one. Say aloud that you restore the list afterwards, because changing a caller\'s data during a read-only check is a real bug.',
  },
  examples: [
    { name: 'Even palindrome', raw: { values: '4, 1, 1, 4' }, why: 'The reversed second half reads 4, 1, matching the first half.' },
    { name: 'Odd palindrome', raw: { values: '2, 5, 8, 5, 2' }, why: 'The middle 8 belongs to the first half and is compared with nothing.' },
    { name: 'Not a palindrome', raw: { values: '3, 6, 6, 9' }, why: 'The first pair, 3 and 9, already differs; the list is still restored.' },
    { name: 'One node', raw: { values: '0' }, why: 'A single digit reads the same both ways; the second half is empty.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const half = Array.from({ length: Math.ceil(n / 2) }, () => randInt(rand, 0, 9));
    const values = rand() < 0.5 ? [...half, ...half.slice(0, Math.floor(n / 2)).reverse()] : Array.from({ length: n }, () => randInt(rand, 0, rand() < 0.5 ? 2 : 9));
    return { values: values.join(', ') };
  },
};

// ───────────────────────────── 226 Intersection of two lists ─────────────────────────────

interface Y {
  readonly a: number[];
  readonly b: number[];
  readonly shared: number[];
}

/** Builds both lists of a Y in the traced world: A's own nodes, then the shared tail, then B's own nodes. */
function traceBuildY(t: Tracer, w: World, { a, b, shared }: Y): { headA: number | null; headB: number | null } {
  const sBase = a.length;
  const bBase = a.length + shared.length;
  let common: number | null = null;
  t.emit('start', 2, `common starts as null; the shared tail has ${S(shared.length)} node(s).`, w.viz(), [['common', 'null']]);
  for (let i = shared.length - 1; ; i--) {
    t.emit('check', 3, i >= 0 ? `i = ${S(i)}: build the shared node for ${S(shared[i])}.` : 'i = -1: the shared tail is built.', w.viz({ common }), [['i', i]]);
    if (i < 0) break;
    w.add(sBase + i, shared[i] ?? 0, common);
    common = sBase + i;
    t.emit('create', 4, `Shared ${w.label(common)} goes in front of the tail.`, w.viz({ common }), [['common', w.label(common)]]);
  }
  let headA = common;
  w.head = headA;
  t.emit('start', 6, `headA starts at the shared tail, ${w.label(common)}; A's own nodes go in front.`, w.viz({ common, headA }), [['headA', w.label(headA)]]);
  for (let i = a.length - 1; ; i--) {
    t.emit('check', 7, i >= 0 ? `i = ${S(i)}: build A's own node for ${S(a[i])}.` : 'i = -1: list A is complete.', w.viz({ common, headA }), [['i', i]]);
    if (i < 0) break;
    w.add(i, a[i] ?? 0, headA);
    headA = i;
    w.head = headA;
    t.emit('create', 8, `${w.label(headA)} becomes the head of list A.`, w.viz({ common, headA }), [['headA', w.label(headA)]]);
  }
  let headB = common;
  t.emit('start', 10, `headB also starts at the shared tail, ${w.label(common)}: the very same nodes, not copies.`, w.viz({ common, headA, headB }), [['headB', w.label(headB)]]);
  for (let i = b.length - 1; ; i--) {
    t.emit('check', 11, i >= 0 ? `i = ${S(i)}: build B's own node for ${S(b[i])}.` : 'i = -1: list B is complete.', w.viz({ common, headA, headB }), [['i', i]]);
    if (i < 0) break;
    w.add(bBase + i, b[i] ?? 0, headB);
    headB = bBase + i;
    t.emit('create', 12, `${w.label(headB)} becomes the head of list B.`, w.viz({ common, headA, headB }), [['headB', w.label(headB)]]);
  }
  return { headA, headB };
}

const BUILD_Y = `  let common = null;
  for (let i = shared.length - 1; i >= 0; i--) {
    common = { val: shared[i], next: common };
  }
  let headA = common;
  for (let i = a.length - 1; i >= 0; i--) {
    headA = { val: a[i], next: headA };
  }
  let headB = common;
  for (let i = b.length - 1; i >= 0; i--) {
    headB = { val: b[i], next: headB };
  }`;

const buildYNotes: LineNote[] = [
  N(1, 'Declares solve, which returns the value of the first node both lists share, or -1.', 'The playground and the tests call solve with the three parsed arrays.', 'The input is destructured into a, b and shared; the nodes are built inside solve.', 'Describing the Y as two private parts plus one shared tail makes every valid shape easy to enter.', 'Every two-list exercise needs a way to build lists that really share nodes.'),
  N(2, 'Starts the shared tail as empty.', 'Shared nodes are built first so both lists can point into them.', 'null marks the end of the tail; nodes are added in front.', 'Building the tail once guarantees A and B reach the very same node objects.', 'Building any structure where two owners share parts.'),
  N(3, 'Walks the shared values from last to first.', 'Each new node goes in front, so the first shared value ends up first.', 'i counts down; an empty shared array skips the loop and the lists never meet.', 'Building backwards needs no tail pointer.', 'Turning an array into a linked list.'),
  N(4, 'Creates one shared node in front of the tail built so far.', 'These nodes are reachable from both heads once the lists are attached.', 'An object literal { val, next }; common then refers to it.', 'A plain object is all a node needs here.', 'Pushing onto the front of a list.'),
  N(6, 'Starts list A at the shared tail.', 'A\'s own nodes will be placed in front, so A ends by running into the tail.', 'headA refers to the first shared node, or null if nothing is shared.', 'Pointing at the tail instead of copying it is what makes a real intersection.', 'Attaching a prefix to an existing list.'),
  N(7, 'Walks A\'s own values from last to first.', 'Each one goes in front, so a[0] becomes the head of A.', 'i counts down from a.length − 1 to 0.', 'The same backwards build as for the tail, just with a different start.', 'Turning an array into a linked list.'),
  N(8, 'Creates one of A\'s own nodes in front of headA.', 'These nodes belong to A only.', 'The new node points at the current headA and becomes the new head.', 'A plain object is all a node needs here.', 'Pushing onto the front of a list.'),
  N(10, 'Starts list B at the same shared tail.', 'From here on A and B share nodes, so the Y is formed.', 'headB refers to the very same first shared node as A\'s tail does.', 'Sharing the object, not its value, is what intersection means.', 'Making two lists merge into one.'),
  N(11, 'Walks B\'s own values from last to first.', 'Each one goes in front, so b[0] becomes the head of B.', 'i counts down; an empty b means B is just the shared tail.', 'The same backwards build as before.', 'Turning an array into a linked list.'),
  N(12, 'Creates one of B\'s own nodes in front of headB.', 'These nodes belong to B only.', 'The new node points at the current headB and becomes the new head.', 'A plain object is all a node needs here.', 'Pushing onto the front of a list.'),
];

const interBrute: Approach<Y, number> = {
  key: 'brute',
  name: 'Remember every node of A in a set',
  idea: 'Put every node of list A into a set, then walk list B and return the first node already in the set. One pass over each list, but the set holds all of A\'s nodes, so it costs O(m) extra memory.',
  listing: `function solve({ a, b, shared }) {
${BUILD_Y}
  const seen = new Set();
  for (let p = headA; p !== null; p = p.next) {
    seen.add(p);
  }
  for (let p = headB; p !== null; p = p.next) {
    if (seen.has(p)) {
      return p.val;
    }
  }
  return -1;
}`,
  syntaxLines: [5, 9, 13, 17, 21, 22, 24],
  notes: [
    ...buildYNotes,
    N(14, 'Creates an empty set of nodes.', 'It will remember which node objects belong to list A.', 'A Set stores object references and answers has() in O(1) on average.', 'Storing nodes, not values, is what makes equal values in different nodes harmless.', 'Remembering what you have already seen.'),
    N(15, 'Walks list A from its head to the end.', 'Every node of A must be in the set before B is checked.', 'p follows next pointers until it becomes null.', 'A single pass is all the set needs.', 'Any full traversal of a linked list.'),
    N(16, 'Adds the current node of A to the set.', 'Any node of B found in the set is a node both lists share.', 'add stores the node reference itself.', 'Adding the object, not p.val, keeps equal values in separate nodes apart.', 'Recording visited items.'),
    N(18, 'Walks list B from its head to the end.', 'The first node of B that A also has is the meeting point.', 'p follows next pointers until it becomes null.', 'Walking B in order makes the first hit the earliest shared node.', 'Scanning one collection against another.'),
    N(19, 'Asks whether this node of B is also in A.', 'Being in both lists is exactly what the meeting point means.', 'has() checks the node reference, not its value.', 'A set answers in O(1) instead of a fresh walk of A for every node of B.', 'Membership tests during a scan.'),
    N(20, 'Returns the value of the first shared node.', 'Everything after it is shared too, so the first hit is the intersection.', 'p.val is reported; the original returns the node itself.', 'Stopping at the first hit gives the earliest shared node.', 'Early exit from a search.'),
    N(23, 'Returns -1 when no node of B is in A.', 'The lists never meet, so there is no intersection node.', '-1 stands in for the null node of the original; values are never negative.', 'A sentinel that cannot be a real value keeps the answer a single number.', 'Reporting "not found".'),
  ],
  complexity: { time: 'O(m + n)', space: 'O(m)', reason: 'Each list is walked once and set operations are O(1) on average, but the set stores all m nodes of list A.' },
  run(input, t) {
    const w = new World();
    const { headA, headB } = traceBuildY(t, w, input);
    const seen: number[] = [];
    t.emit('set', 14, 'seen starts empty; it will hold every node of list A.', w.viz({ headA, headB }), [['seen', []]]);
    for (let p = headA; ; p = w.nextOf(p)) {
      t.emit('check', 15, p !== null ? `p is ${w.label(p)} in list A.` : 'p is null: every node of A is in the set.', w.viz({ headB, p }), [['p', w.label(p)]]);
      if (p === null) break;
      seen.push(p);
      t.emit('add', 16, `Add ${w.label(p)} to seen.`, w.viz({ headB, p }), [['seen', seen.map((id) => `#${S(id)}`)]]);
    }
    for (let p = headB; ; p = w.nextOf(p)) {
      t.emit('check', 18, p !== null ? `p is ${w.label(p)} in list B.` : 'p is null: list B ended without meeting list A.', w.viz({ headB, p }), [['p', w.label(p)]]);
      if (p === null) break;
      const hit = seen.includes(p);
      t.emit('lookup', 19, hit ? `${w.label(p)} is in seen: this very node is also in A.` : `${w.label(p)} is not in seen; it belongs to B only.`, w.viz({ headB, p }), [['in seen', hit]]);
      if (hit) {
        t.emit('return', 20, `Return ${S(w.val(p))}, the value of the first shared node.`, w.viz({ headB, p }), [['answer', w.val(p)]]);
        return w.val(p);
      }
    }
    t.emit('return', 23, 'Return -1 — the two lists share no node.', w.viz({ headB }), [['answer', -1]]);
    return -1;
  },
};

export const llIntersection: AlgorithmDef<Y, number> = {
  id: 'll-intersection',
  title: 'Where two linked lists meet',
  source: credit(167, 'Find the intersection point of Y LL', 226, 'find-the-intersection-point-of-y-ll'),
  family: 'linked-list',
  catalogueIds: ['t0167'],
  optimalName: 'Even up the lengths, then walk together',
  approaches: [interBrute],
  fields: [
    { name: 'a', label: 'Only in list A', hint: 'Values of the nodes only list A has, head first, 0 to 100 each. Up to 6; may be empty.' },
    { name: 'b', label: 'Only in list B', hint: 'Values of the nodes only list B has, head first, 0 to 100 each. Up to 6; may be empty.' },
    { name: 'shared', label: 'Shared tail', hint: 'Values of the nodes both lists end with, 0 to 100 each. Up to 6; empty means the lists never meet.' },
  ],
  limits: 'Up to 6 values in each of the three parts, each 0 to 100, and each list must have at least one node. (The original allows up to 50,000 nodes per list; small parts keep every step visible.)',
  parse(raw) {
    const a = intList(raw['a'], 'a', { min: 0, max: 6, lo: 0, hi: 100 });
    if (!a.ok) return a;
    const b = intList(raw['b'], 'b', { min: 0, max: 6, lo: 0, hi: 100 });
    if (!b.ok) return b;
    const shared = intList(raw['shared'], 'shared', { min: 0, max: 6, lo: 0, hi: 100 });
    if (!shared.ok) return shared;
    if (a.input.length + shared.input.length === 0) return err('a', 'List A needs at least one node: give it its own values or a shared tail.');
    if (b.input.length + shared.input.length === 0) return err('b', 'List B needs at least one node: give it its own values or a shared tail.');
    return { ok: true, input: { a: a.input, b: b.input, shared: shared.input } };
  },
  run(input, t) {
    const w = new World();
    const { headA, headB } = traceBuildY(t, w, input);
    const count = (h: number | null, line: number, name: string, other: Record<string, number | null>): number => {
      let len = 0;
      t.emit('count', line, `len${name} starts at 0; list ${name} is walked once to measure it.`, w.viz({ ...other }), [[`len${name}`, 0]]);
      for (let p = h; ; p = w.nextOf(p)) {
        t.emit('check', line + 1, p !== null ? `p is ${w.label(p)}, one more node of ${name}.` : `p is null: list ${name} has ${S(len)} node(s).`, w.viz({ ...other, p }), [['p', w.label(p)]]);
        if (p === null) break;
        len++;
        t.emit('count', line + 2, `Count it: len${name} is now ${S(len)}.`, w.viz({ ...other, p }), [[`len${name}`, len]]);
      }
      return len;
    };
    let lenA = count(headA, 14, 'A', { headA, headB });
    let lenB = count(headB, 18, 'B', { headA, headB });
    let pa = headA;
    t.emit('pa', 22, `pa starts at the head of A, ${w.label(pa)}.`, w.viz({ headB, pa }), [['pa', w.label(pa)]]);
    let pb = headB;
    t.emit('pb', 23, `pb starts at the head of B, ${w.label(pb)}.`, w.viz({ headB, pa, pb }), [['pb', w.label(pb)]]);
    for (;;) {
      t.emit('check', 24, lenA > lenB ? `lenA = ${S(lenA)} > lenB = ${S(lenB)}: A is still longer, so pa skips a node.` : `lenA = ${S(lenA)} is not more than lenB = ${S(lenB)}: pa need not skip any more.`, w.viz({ headB, pa, pb }), [['lenA', lenA], ['lenB', lenB]]);
      if (lenA <= lenB) break;
      pa = w.nextOf(pa);
      t.emit('skip', 25, `pa skips ahead to ${w.label(pa)}.`, w.viz({ headB, pa, pb }), [['pa', w.label(pa)]]);
      lenA--;
      t.emit('count', 26, `lenA drops to ${S(lenA)}: that many nodes remain from pa to the end.`, w.viz({ headB, pa, pb }), [['lenA', lenA]]);
    }
    for (;;) {
      t.emit('check', 28, lenB > lenA ? `lenB = ${S(lenB)} > lenA = ${S(lenA)}: B is still longer, so pb skips a node.` : `lenB = ${S(lenB)} is not more than lenA = ${S(lenA)}: both pointers are now equally far from the end.`, w.viz({ headB, pa, pb }), [['lenA', lenA], ['lenB', lenB]]);
      if (lenB <= lenA) break;
      pb = w.nextOf(pb);
      t.emit('skip', 29, `pb skips ahead to ${w.label(pb)}.`, w.viz({ headB, pa, pb }), [['pb', w.label(pb)]]);
      lenB--;
      t.emit('count', 30, `lenB drops to ${S(lenB)}: that many nodes remain from pb to the end.`, w.viz({ headB, pa, pb }), [['lenB', lenB]]);
    }
    for (;;) {
      t.emit('check', 32, pa !== pb ? `pa is ${w.label(pa)} and pb is ${w.label(pb)}: different nodes, so step both.` : pa === null ? 'pa and pb are both null: they ran off the end together without meeting.' : `pa and pb are the same node, ${w.label(pa)}: the lists meet here.`, w.viz({ headB, pa, pb }), [['pa', w.label(pa)], ['pb', w.label(pb)]]);
      if (pa === pb) break;
      pa = w.nextOf(pa);
      t.emit('step', 33, `pa steps to ${w.label(pa)}.`, w.viz({ headB, pa, pb }), [['pa', w.label(pa)]]);
      pb = w.nextOf(pb);
      t.emit('step', 34, `pb steps to ${w.label(pb)}.`, w.viz({ headB, pa, pb }), [['pb', w.label(pb)]]);
    }
    const ans = pa === null ? -1 : w.val(pa);
    t.emit('return', 36, pa === null ? 'Return -1 — the two lists share no node.' : `Return ${S(ans)}, the value of the first shared node.`, w.viz({ headB, pa, pb }), [['answer', ans]]);
    return ans;
  },
  oracle: ({ shared }) => (shared.length === 0 ? -1 : (shared[0] ?? -1)),
  format: (v) => (v === -1 ? '-1 — the lists never meet' : `The lists meet at the node holding ${S(v)}`),
  listing: `function solve({ a, b, shared }) {
${BUILD_Y}
  let lenA = 0;
  for (let p = headA; p !== null; p = p.next) {
    lenA++;
  }
  let lenB = 0;
  for (let p = headB; p !== null; p = p.next) {
    lenB++;
  }
  let pa = headA;
  let pb = headB;
  while (lenA > lenB) {
    pa = pa.next;
    lenA--;
  }
  while (lenB > lenA) {
    pb = pb.next;
    lenB--;
  }
  while (pa !== pb) {
    pa = pa.next;
    pb = pb.next;
  }
  return pa === null ? -1 : pa.val;
}`,
  syntaxLines: [5, 9, 13, 17, 21, 27, 31, 35, 37],
  notes: [
    ...buildYNotes,
    N(14, 'Starts the length counter for list A.', 'The two lengths tell how far apart the heads are from the shared part.', 'lenA begins at 0 and grows by one per node of A.', 'A list keeps no length, so it has to be counted.', 'Measuring a linked list.'),
    N(15, 'Walks list A once to measure it.', 'Only reaching null tells where the list ends.', 'p follows next pointers from headA until null.', 'One counting pass per list keeps the total linear.', 'Any full traversal of a linked list.'),
    N(16, 'Counts the node p is on.', 'Each node of A adds one to its length.', 'lenA++ raises the counter by one.', 'Nothing simpler counts nodes.', 'Counting items of unknown number.'),
    N(18, 'Starts the length counter for list B.', 'The difference between the lengths is what must be skipped.', 'lenB begins at 0 and grows by one per node of B.', 'Same measuring step as for A.', 'Measuring a linked list.'),
    N(19, 'Walks list B once to measure it.', 'Only reaching null tells where the list ends.', 'p follows next pointers from headB until null.', 'One counting pass per list keeps the total linear.', 'Any full traversal of a linked list.'),
    N(20, 'Counts the node p is on.', 'Each node of B adds one to its length.', 'lenB++ raises the counter by one.', 'Nothing simpler counts nodes.', 'Counting items of unknown number.'),
    N(22, 'Puts pa at the head of list A.', 'pa will walk A while pb walks B.', 'A plain reference to the first node of A.', 'Two pointers moving in step can spot the same node at the same moment.', 'Walking two lists side by side.'),
    N(23, 'Puts pb at the head of list B.', 'pb is the partner of pa in list B.', 'A plain reference to the first node of B.', 'Keeping heads untouched leaves the lists intact.', 'Walking two lists side by side.'),
    N(24, 'Repeats while A still has more nodes left than B.', 'The shared tail is the same length in both, so the extra nodes are all in front.', 'lenA and lenB now mean "nodes left from the pointer to the end".', 'Skipping the surplus first lines both pointers up the same distance from the end.', 'Aligning two sequences of different lengths.'),
    N(25, 'Moves pa one node forward.', 'That node is one of A\'s extra nodes and cannot be the meeting point.', 'pa.next is the next node of A.', 'Skipping one at a time keeps the count honest.', 'Advancing a pointer through a list.'),
    N(26, 'Records that one node fewer remains after pa.', 'The loop stops once both lists have the same number of nodes left.', 'lenA-- lowers the counter by one.', 'Updating the count keeps the loop condition simple.', 'Counting down while walking.'),
    N(28, 'Repeats while B still has more nodes left than A.', 'If B was the longer one, its extra nodes are skipped instead.', 'At most one of these two loops ever runs.', 'Writing both loops avoids swapping the lists.', 'Aligning two sequences of different lengths.'),
    N(29, 'Moves pb one node forward.', 'That node is one of B\'s extra nodes and cannot be the meeting point.', 'pb.next is the next node of B.', 'Skipping one at a time keeps the count honest.', 'Advancing a pointer through a list.'),
    N(30, 'Records that one node fewer remains after pb.', 'The loop stops once both lists have the same number of nodes left.', 'lenB-- lowers the counter by one.', 'Updating the count keeps the loop condition simple.', 'Counting down while walking.'),
    N(32, 'Walks both pointers until they land on the same node.', 'Being equally far from the end, they reach the first shared node at the same moment.', 'pa !== pb compares node references; two nulls are equal too, which ends the loop when nothing is shared.', 'Comparing references, not values, finds the true meeting node.', 'Finding where two paths merge.'),
    N(33, 'Moves pa one node forward.', 'The current pair did not match, so both move on.', 'pa.next is the next node of A.', 'Moving both together keeps them aligned.', 'Walking two lists in step.'),
    N(34, 'Moves pb one node forward.', 'pb must stay level with pa.', 'pb.next is the next node of B.', 'Moving both together keeps them aligned.', 'Walking two lists in step.'),
    N(36, 'Returns the meeting node\'s value, or -1 if they never met.', 'pa is either the first shared node or null.', 'A conditional expression turns null into -1.', '-1 stands in for the original\'s null node; values are never negative.', 'Reporting a found node or "not found".'),
  ],
  complexity: { time: 'O(m + n)', space: 'O(1) extra', reason: 'Each list is counted once and then walked at most once more; only two counters and two pointers are kept.' },
  teaching: {
    statement: 'Two singly linked lists, A and B, may merge at some node and share every node from there to the end, forming a Y. Find the first node they share and report its value, or -1 if they share none. Shared means the very same node, not just an equal value.',
    inputFormat: 'Three lists of values, 0 to 100 each: the nodes only A has, the nodes only B has, and the shared tail (empty if they never meet). Each part holds up to 6 values, and each list needs at least one node.',
    outputFormat: 'The value of the first shared node, or -1 if the lists never meet. (The original returns the node itself, or null.)',
    intuition: 'After the meeting point both lists are the same nodes, so they end together. If you start the longer list\'s pointer far enough in that both pointers are equally far from the end, walking them in step makes them arrive at the meeting node at the same moment.',
    bruteForce: 'For every node of A, walk all of B looking for that same node: O(m × n) time. A set of A\'s nodes cuts it to O(m + n) time but uses O(m) memory.',
    optimal: 'Count both lengths, move the longer list\'s pointer ahead by the difference, then step both pointers together until they are the same node (or both null). O(m + n) time, O(1) memory.',
    edgeCases: ['No shared tail: both pointers reach null together and the answer is -1.', 'One list is entirely the shared tail, so its head is the meeting point.', 'Equal values in different nodes are not a meeting point; only the same node is.', 'Values of 0 are ordinary node values.'],
    mistakes: ['Comparing values instead of nodes, which finds false meetings on equal values.', 'Walking both lists from their heads without evening up the lengths.', 'Forgetting that both pointers may end as null when the lists never meet.'],
    hints: ['After the lists meet, what do they have in common all the way to the end?', 'If one list is three nodes longer, where could those three extra nodes possibly be?', 'How can two pointers be made equally far from the end?'],
    interview: 'Clarify that "meet" means the same node, not an equal value. Mention the set approach, then the length trick, and the variant where each pointer switches to the other list\'s head at the end, which avoids counting.',
  },
  examples: [
    { name: 'B is longer', raw: { a: '3, 11', b: '20, 5, 7', shared: '14, 6' }, why: 'B has one extra node, so pb skips it; the lists meet at the node holding 14.' },
    { name: 'Never meet', raw: { a: '2, 4, 6', b: '1, 3', shared: '' }, why: 'No shared tail: pa skips one node, then both pointers run off the end together, giving -1.' },
    { name: 'Same values, different nodes', raw: { a: '9', b: '', shared: '9, 0' }, why: 'A starts with its own 9, but B begins at the shared 9; only that shared node counts.' },
  ],
  generate(rand) {
    const part = (max: number) => Array.from({ length: randInt(rand, 0, max) }, () => randInt(rand, 0, rand() < 0.4 ? 5 : 100));
    const shared = rand() < 0.25 ? [] : part(6);
    let a = part(6);
    let b = part(6);
    if (shared.length === 0 && a.length === 0) a = [randInt(rand, 0, 100)];
    if (shared.length === 0 && b.length === 0) b = [randInt(rand, 0, 100)];
    return { a: a.join(', '), b: b.join(', '), shared: shared.join(', ') };
  },
};

// ───────────────────────────── 227 Detect a loop ─────────────────────────────

interface Loop {
  readonly values: number[];
  readonly pos: number;
}

/** Builds the nodes, links them in order, and points the tail back at node `pos` (8 lines, 5 and 8 are braces). */
const BUILD_LOOP = `  const nodes = values.map((v) => ({ val: v, next: null }));
  for (let i = 0; i + 1 < nodes.length; i++) {
    nodes[i].next = nodes[i + 1];
  }
  if (pos >= 0) {
    nodes[nodes.length - 1].next = nodes[pos];
  }
  const head = nodes.length > 0 ? nodes[0] : null;`;

const fnLoopNote = (does: string): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the values and the loop position.',
    'The input is destructured into values and pos; the nodes and the back-link are built inside solve.',
    'A list with a loop cannot be typed as plain values, so pos says where the tail links back to.',
    'Every loop exercise here starts from the same few lines that build the list.',
  );

const buildLoopNotes: LineNote[] = [
  N(2, 'Creates one unlinked node per value.', 'Keeping the nodes in an array makes it easy to link the tail to node pos.', 'map turns each value v into an object { val: v, next: null }.', 'An array of nodes is only for building; the algorithms below use next pointers only.', 'Building linked structures with extra links.'),
  N(3, 'Visits every node except the last.', 'Each of them must point at the node after it.', 'i stops one short of the end, because the last node has no successor in the array.', 'Linking forwards is the plain way to chain an array of nodes.', 'Turning an array of nodes into a list.'),
  N(4, 'Links node i to node i + 1.', 'This forms the ordinary straight part of the list.', 'nodes[i].next is set to the next node object.', 'Setting next directly is all a link needs.', 'Chaining nodes together.'),
  N(6, 'Checks whether the tail should link back into the list.', 'pos = -1 means the list simply ends; any other pos makes a loop.', 'pos is the 0-based index of the node the tail points back to.', 'One number describes every possible loop in a singly linked list.', 'Describing a cycle in test input.'),
  N(7, 'Points the tail back at node pos, closing the loop.', 'From now on, walking next pointers never reaches null.', 'The last node\'s next becomes nodes[pos]; pos may even be the tail itself.', 'The picture shows this as the tail\'s next arrow going back, so it is drawn once and never followed forever.', 'Creating a cycle on purpose.'),
  N(9, 'Takes the first node as the head, or null for no nodes.', 'From here on the code knows only head and the next pointers, as in the original.', 'A conditional expression handles the empty list.', 'Hiding the array keeps the algorithm honest: no peeking at positions.', 'Handing a built list to an algorithm.'),
];

const loopHint = 'The index (from 0) of the node the tail links back to, or -1 for no loop.';
const loopFields = [
  { name: 'values', label: 'List values', hint: `${VALUES_HINT} Leave empty for an empty list.` },
  { name: 'pos', label: 'pos', hint: loopHint },
];
const LOOP_LIMITS = '0–10 nodes, each value 0 to 100, and pos from -1 to the number of nodes − 1. (The original allows up to 100,000 nodes with values up to 10,000; ten keeps every step visible.)';

function parseLoop(raw: Readonly<Record<string, string>>): Parsed<Loop> {
  const values = parseValues(raw, 0);
  if (!values.ok) return values;
  const pos = intValue(raw['pos'], 'pos', -1, values.input.length - 1);
  if (!pos.ok) return values.input.length === 0 ? err('pos', 'An empty list has no node to link back to, so pos must be -1.') : pos;
  return { ok: true, input: { values: values.input, pos: pos.input } };
}

function genLoop(rand: () => number): Record<string, string> {
  const values = genValues(rand, 0);
  const pos = values.length === 0 || rand() < 0.35 ? -1 : randInt(rand, 0, values.length - 1);
  return { values: values.join(', '), pos: S(pos) };
}

/** BUILD_LOOP's steps; node ids are the indices. Returns the head id. */
function traceBuildLoop(t: Tracer, w: World, { values, pos }: Loop): number | null {
  values.forEach((v, i) => w.add(i, v, null));
  w.head = null;
  t.emit('nodes', 2, `${S(values.length)} unlinked node(s) are created, one per value.`, w.viz(), [['nodes', values.length]]);
  for (let i = 0; ; i++) {
    const go = i + 1 < values.length;
    t.emit('check', 3, go ? `i = ${S(i)}: node #${S(i)} still needs its next link.` : 'Every node but the last now points at its successor.', w.viz(), [['i', i]]);
    if (!go) break;
    const n = w.get(i);
    if (n) n.next = i + 1;
    t.emit('link', 4, `${w.label(i)} now points at ${w.label(i + 1)}.`, w.viz(), [['i', i]]);
  }
  const tail = values.length - 1;
  t.emit('check', 6, pos >= 0 ? `pos = ${S(pos)}: the tail must link back to node #${S(pos)}.` : 'pos = -1: the tail keeps pointing at null, so there is no loop.', w.viz(tail >= 0 ? { tail } : {}), [['pos', pos]]);
  if (pos >= 0) {
    const n = w.get(tail);
    if (n) n.next = pos;
    t.emit('loop', 7, `The tail, ${w.label(tail)}, now points back at ${w.label(pos)}: following next from here goes round forever.`, w.viz({ tail, loopTo: pos }), [['tail.next', w.label(pos)]]);
  }
  w.head = values.length > 0 ? 0 : null;
  const marks: Record<string, number | null> = pos >= 0 ? { head: w.head, tail, loopTo: pos } : { head: w.head };
  t.emit('head', 9, w.head === null ? 'head is null: the list is empty.' : `head is ${w.label(w.head)}; from now on only next pointers are used.`, w.viz(marks), [['head', w.label(w.head)]]);
  return w.head;
}

const detectBrute: Approach<Loop, boolean> = {
  key: 'brute',
  name: 'Remember every node visited',
  idea: 'Walk the list and keep every node seen in a set. Meeting a node already in the set means the walk has gone round a loop; reaching null means there is none. O(n) time, but the set costs O(n) memory.',
  listing: solveFn(
    'values, pos',
    BUILD_LOOP,
    `  const seen = new Set();
  for (let cur = head; cur !== null; cur = cur.next) {
    if (seen.has(cur)) {
      return true;
    }
    seen.add(cur);
  }
  return false;`,
  ),
  syntaxLines: [5, 8, 14, 16, 18],
  notes: [
    fnLoopNote('reports whether the list has a loop'),
    ...buildLoopNotes,
    N(10, 'Creates an empty set of visited nodes.', 'A node seen twice can only happen if the list loops back.', 'A Set stores node references and answers has() in O(1) on average.', 'Storing nodes, not values, keeps equal values in separate nodes apart.', 'Remembering visited items during a walk.'),
    N(11, 'Walks the list one node at a time.', 'Either the walk reaches null (no loop) or it revisits a node (loop).', 'cur follows next pointers; without the set this loop would never end on a cyclic list.', 'The set is what makes an ordinary walk safe on a loop.', 'Traversing a structure that may contain cycles.'),
    N(12, 'Asks whether this node was visited before.', 'Coming back to a visited node proves the list loops.', 'has() checks the node reference.', 'Checking before adding catches the very first repeat.', 'Cycle detection with a visited set.'),
    N(13, 'Reports true at the first repeated node.', 'A repeat is proof of a loop; nothing more needs checking.', 'return ends the function with true.', 'Stopping at once also stops the walk from going round again.', 'Early exit once the answer is known.'),
    N(15, 'Marks the current node as visited.', 'Later nodes are checked against it.', 'add stores the node reference in the set.', 'Every node is added once, so the set grows to at most n entries.', 'Recording visited items.'),
    N(17, 'Reports false when the walk reaches null.', 'A list that ends cannot loop.', 'The for loop stops when cur becomes null.', 'Reaching the end is the only way to prove there is no loop.', 'The "no cycle" exit of a traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited and added to the set once, with O(1) average set operations, but the set may hold all n nodes.' },
  run(input, t) {
    const w = new World();
    const head = traceBuildLoop(t, w, input);
    const seen: number[] = [];
    t.emit('set', 10, 'seen starts empty; every node visited goes into it.', w.viz({ head }), [['seen', []]]);
    for (let cur = head; ; cur = w.nextOf(cur)) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}.` : 'cur is null: the list ended, so it has no loop.', w.viz({ head, cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const hit = seen.includes(cur);
      t.emit('lookup', 12, hit ? `${w.label(cur)} is already in seen: the walk came back round.` : `${w.label(cur)} has not been seen before.`, w.viz({ head, cur }), [['in seen', hit]]);
      if (hit) {
        t.emit('return', 13, 'Return true — a node was reached twice, so the list loops.', w.viz({ head, cur }), [['answer', true]]);
        return true;
      }
      seen.push(cur);
      t.emit('add', 15, `Add ${w.label(cur)} to seen.`, w.viz({ head, cur }), [['seen', seen.map((id) => `#${S(id)}`)]]);
    }
    t.emit('return', 17, 'Return false — the walk reached null.', w.viz({ head }), [['answer', false]]);
    return false;
  },
};

export const llDetectLoop: AlgorithmDef<Loop, boolean> = {
  id: 'll-detect-loop',
  title: 'Detect a loop in a linked list',
  source: credit(22, 'Detect a loop in LL', 227, 'detect-a-loop-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0022'],
  optimalName: 'Slow and fast pointers (tortoise and hare)',
  approaches: [detectBrute],
  fields: loopFields,
  limits: LOOP_LIMITS,
  parse: parseLoop,
  run(input, t) {
    const w = new World();
    const head = traceBuildLoop(t, w, input);
    let slow = head;
    let fast = head;
    t.emit('slow', 10, `slow starts at the head, ${w.label(slow)}; it moves one node per round.`, w.viz({ head, slow }), [['slow', w.label(slow)]]);
    t.emit('fast', 11, 'fast starts at the head too; it moves two nodes per round.', w.viz({ head, slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const go = fast !== null && w.nextOf(fast) !== null;
      t.emit('check', 12, go ? `fast (${w.label(fast)}) can take two steps.` : 'fast has reached the end of the list: a list with an end has no loop.', w.viz({ slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('slow', 13, `slow steps to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(w.nextOf(fast));
      t.emit('fast', 14, `fast jumps two nodes to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
      const met = slow === fast;
      t.emit('compare', 15, met ? `slow and fast are both on ${w.label(slow)}: fast has lapped slow inside a loop.` : 'slow and fast are on different nodes; keep going.', w.viz({ slow, fast }), [['same node', met]]);
      if (met) {
        t.emit('return', 16, 'Return true — the pointers met, so the list loops.', w.viz({ slow, fast }), [['answer', true]]);
        return true;
      }
    }
    t.emit('return', 19, 'Return false — fast found the end of the list.', w.viz({ slow, fast }), [['answer', false]]);
    return false;
  },
  oracle: ({ pos }) => pos >= 0,
  format: (b) => (b ? 'true — the list has a loop' : 'false — the list ends without a loop'),
  listing: solveFn(
    'values, pos',
    BUILD_LOOP,
    `  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      return true;
    }
  }
  return false;`,
  ),
  syntaxLines: [5, 8, 17, 18, 20],
  notes: [
    fnLoopNote('reports whether the list has a loop'),
    ...buildLoopNotes,
    N(10, 'Puts slow on the head.', 'slow moves one node per round.', 'A plain reference to the first node, or null for an empty list.', 'Two speeds need no memory beyond two pointers.', 'The tortoise of Floyd\'s cycle detection.'),
    N(11, 'Puts fast on the head too.', 'fast moves two nodes per round; inside a loop it gains one node on slow every round.', 'A second reference to the head.', 'Starting together means the first meeting can only come from lapping.', 'The hare of Floyd\'s cycle detection.'),
    N(12, 'Keeps going while fast can take two steps.', 'If fast ever finds null, the list has an end and so no loop.', 'fast !== null covers even lengths, fast.next !== null odd ones.', 'Only fast needs checking: slow is always behind it.', 'The guard of a two-step pointer.'),
    N(13, 'Moves slow one node forward.', 'slow advances at half fast\'s speed.', 'slow.next is the next node.', 'One step is what makes the gap shrink by one each round inside a loop.', 'Advancing the slow pointer.'),
    N(14, 'Moves fast two nodes forward.', 'Inside a loop, fast closes the gap on slow by one node per round, so it cannot jump over it.', 'fast.next.next is safe because the loop checked fast.next.', 'Any bigger jump could skip past slow; two always catches it.', 'Advancing the fast pointer.'),
    N(15, 'Checks whether the two pointers are on the same node.', 'They can only meet again if the list loops back on itself.', 'slow === fast compares node references.', 'Comparing nodes, not values, avoids false alarms on equal values.', 'Detecting a meeting of two walkers.'),
    N(16, 'Reports true once the pointers meet.', 'A meeting proves that fast has gone round a loop.', 'return ends the function with true.', 'Nothing more is needed to answer yes.', 'Early exit once the answer is known.'),
    N(19, 'Reports false once fast reaches the end.', 'A list with an end cannot contain a loop.', 'The while condition failed because fast or fast.next was null.', 'Reaching null is the only proof there is no loop.', 'The "no cycle" exit of Floyd\'s method.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Without a loop fast reaches the end in about n / 2 rounds; with one, slow enters it within n steps and fast catches it within one more lap. Only two pointers are kept.' },
  teaching: {
    statement: 'You are given the first node of a singly linked list, possibly empty. The last node may point back to an earlier node (or to itself) instead of to null, forming a loop. Report whether the list has a loop.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100), and pos: the 0-based index of the node the tail links back to, or -1 for no loop. pos only builds the list; the algorithm never sees it.',
    outputFormat: 'true if following next pointers from the head goes round a loop, false if it reaches the end.',
    intuition: 'On a circular running track, a faster runner eventually laps a slower one; on a straight road the fast runner simply finishes. Two pointers at different speeds tell the two cases apart without remembering anything.',
    bruteForce: 'Walk the list and put every node into a set; a node already in the set means a loop, and reaching null means none. O(n) time but O(n) memory.',
    optimal: 'Floyd\'s tortoise and hare: slow moves one node and fast two per round. If fast reaches null there is no loop; if they ever stand on the same node there is one. O(n) time, O(1) memory.',
    edgeCases: ['An empty list has no loop.', 'A single node pointing at itself is a loop (pos = 0).', 'The tail can link back to the head, making the whole list one loop.', 'Equal values in different nodes are not a loop; only the same node counts.'],
    mistakes: ['Comparing values instead of nodes, which reports loops on repeated values.', 'Checking slow === fast before moving them, which is true at the start.', 'Reading fast.next.next without first checking fast and fast.next.'],
    hints: ['What happens to a walk that follows next pointers around a loop?', 'Can you tell a loop from an end without remembering every node?', 'If one pointer moves one step and another two, how does the gap between them change inside a loop?'],
    interview: 'Start with the set version, then Floyd\'s method. Be ready to explain why fast cannot jump over slow (the gap shrinks by exactly one per round), and follow up with finding where the loop starts.',
  },
  examples: [
    { name: 'Loop in the middle', raw: { values: '5, 12, 3, 8, 1', pos: '2' }, why: 'The tail links back to node #2, so slow and fast meet inside the loop.' },
    { name: 'No loop', raw: { values: '6, 2, 9', pos: '-1' }, why: 'The list ends, so fast reaches null and the answer is false.' },
    { name: 'Empty list', raw: { values: '', pos: '-1' }, why: 'No nodes at all: fast is null from the start.' },
    { name: 'Self-loop', raw: { values: '4', pos: '0' }, why: 'One node pointing at itself: both pointers land on it after one round.' },
  ],
  generate: genLoop,
};

// ───────────────────────────── 228 Where the loop starts ─────────────────────────────

const fmtStart = (i: number): string => (i === -1 ? '-1 — the list has no loop' : `The loop starts at the node with index ${S(i)}`);

const startBrute: Approach<Loop, number> = {
  key: 'brute',
  name: 'Remember every node visited',
  idea: 'Walk the list and keep every node seen in a set. The first node met a second time is where the loop begins, because the walk enters the loop there and comes back to it first. O(n) time, but the set costs O(n) memory.',
  listing: solveFn(
    'values, pos',
    BUILD_LOOP,
    `  const seen = new Set();
  for (let cur = head; cur !== null; cur = cur.next) {
    if (seen.has(cur)) {
      return nodes.indexOf(cur);
    }
    seen.add(cur);
  }
  return -1;`,
  ),
  syntaxLines: [5, 8, 14, 16, 18],
  notes: [
    fnLoopNote('returns the index of the node where the loop starts, or -1'),
    ...buildLoopNotes,
    N(10, 'Creates an empty set of visited nodes.', 'The first node visited twice is where the loop begins.', 'A Set stores node references and answers has() in O(1) on average.', 'Storing nodes, not values, keeps equal values in separate nodes apart.', 'Remembering visited items during a walk.'),
    N(11, 'Walks the list one node at a time.', 'Either the walk reaches null (no loop) or it comes back to the loop\'s first node.', 'cur follows next pointers; the set is what stops it going round forever.', 'One walk finds both the loop and its start.', 'Traversing a structure that may contain cycles.'),
    N(12, 'Asks whether this node was visited before.', 'The walk returns first to the node where it entered the loop.', 'has() checks the node reference.', 'Checking before adding catches the very first repeat.', 'Cycle detection with a visited set.'),
    N(13, 'Returns the position of the first repeated node.', 'That node is where the tail links back, the start of the loop.', 'indexOf reads its position from the build array, only to report the answer as a number.', 'The original returns the node itself; its index identifies it even when values repeat.', 'Reporting which node was found.'),
    N(15, 'Marks the current node as visited.', 'Later nodes are checked against it.', 'add stores the node reference in the set.', 'Every node is added once, so the set grows to at most n entries.', 'Recording visited items.'),
    N(17, 'Returns -1 when the walk reaches null.', 'A list that ends has no loop and so no starting node.', 'The for loop stops when cur becomes null.', '-1 stands in for the original\'s null; indices are never negative.', 'The "no cycle" exit of a traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited and added to the set once, with O(1) average set operations, but the set may hold all n nodes.' },
  run(input, t) {
    const w = new World();
    const head = traceBuildLoop(t, w, input);
    const seen: number[] = [];
    t.emit('set', 10, 'seen starts empty; every node visited goes into it.', w.viz({ head }), [['seen', []]]);
    for (let cur = head; ; cur = w.nextOf(cur)) {
      t.emit('check', 11, cur !== null ? `cur is ${w.label(cur)}.` : 'cur is null: the list ended, so it has no loop.', w.viz({ head, cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const hit = seen.includes(cur);
      t.emit('lookup', 12, hit ? `${w.label(cur)} is already in seen: the walk is back at the loop's first node.` : `${w.label(cur)} has not been seen before.`, w.viz({ head, cur }), [['in seen', hit]]);
      if (hit) {
        t.emit('return', 13, `Return ${S(cur)}: the loop starts at node index ${S(cur)}.`, w.viz({ head, cur }), [['answer', cur]]);
        return cur;
      }
      seen.push(cur);
      t.emit('add', 15, `Add ${w.label(cur)} to seen.`, w.viz({ head, cur }), [['seen', seen.map((id) => `#${S(id)}`)]]);
    }
    t.emit('return', 17, 'Return -1 — the walk reached null, so there is no loop.', w.viz({ head }), [['answer', -1]]);
    return -1;
  },
};

export const llLoopStart: AlgorithmDef<Loop, number> = {
  id: 'll-loop-start',
  title: 'Where a linked list\'s loop starts',
  source: credit(220, 'Find the starting point in LL', 228, 'find-the-starting-point-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0220'],
  optimalName: 'Meet with slow and fast, then walk in from the head',
  approaches: [startBrute],
  fields: loopFields,
  limits: LOOP_LIMITS,
  parse: parseLoop,
  run(input, t) {
    const w = new World();
    const head = traceBuildLoop(t, w, input);
    let slow = head;
    let fast = head;
    t.emit('slow', 10, `slow starts at the head, ${w.label(slow)}; it moves one node per round.`, w.viz({ head, slow }), [['slow', w.label(slow)]]);
    t.emit('fast', 11, 'fast starts at the head too; it moves two nodes per round.', w.viz({ head, slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const go = fast !== null && w.nextOf(fast) !== null;
      t.emit('check', 12, go ? `fast (${w.label(fast)}) can take two steps.` : 'fast has reached the end of the list, so there is no loop.', w.viz({ slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('slow', 13, `slow steps to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(w.nextOf(fast));
      t.emit('fast', 14, `fast jumps two nodes to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
      const met = slow === fast;
      t.emit('compare', 15, met ? `slow and fast meet on ${w.label(slow)}: there is a loop.` : 'slow and fast are on different nodes; keep going.', w.viz({ slow, fast }), [['same node', met]]);
      if (met) {
        let entry = head;
        t.emit('entry', 16, `entry starts at the head, ${w.label(entry)}; it is as far from the loop start as slow is.`, w.viz({ slow, entry }), [['entry', w.label(entry)]]);
        for (;;) {
          t.emit('check', 17, entry !== slow ? `entry (${w.label(entry)}) and slow (${w.label(slow)}) differ: step both.` : `entry and slow are both on ${w.label(entry)}: this is where the loop starts.`, w.viz({ slow, entry }), [['entry', w.label(entry)], ['slow', w.label(slow)]]);
          if (entry === slow) break;
          entry = w.nextOf(entry);
          t.emit('entry', 18, `entry steps to ${w.label(entry)}.`, w.viz({ slow, entry }), [['entry', w.label(entry)]]);
          slow = w.nextOf(slow);
          t.emit('slow', 19, `slow steps to ${w.label(slow)}.`, w.viz({ slow, entry }), [['slow', w.label(slow)]]);
        }
        t.emit('return', 21, `Return ${S(entry)}: the loop starts at node index ${S(entry)}.`, w.viz({ slow, entry }), [['answer', entry]]);
        return entry ?? -1;
      }
    }
    t.emit('return', 24, 'Return -1 — fast found the end, so there is no loop.', w.viz({ slow, fast }), [['answer', -1]]);
    return -1;
  },
  oracle: ({ pos }) => pos,
  format: fmtStart,
  listing: solveFn(
    'values, pos',
    BUILD_LOOP,
    `  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let entry = head;
      while (entry !== slow) {
        entry = entry.next;
        slow = slow.next;
      }
      return nodes.indexOf(entry);
    }
  }
  return -1;`,
  ),
  syntaxLines: [5, 8, 20, 22, 23, 25],
  notes: [
    fnLoopNote('returns the index of the node where the loop starts, or -1'),
    ...buildLoopNotes,
    N(10, 'Puts slow on the head.', 'slow moves one node per round.', 'A plain reference to the first node, or null for an empty list.', 'Two speeds need no memory beyond two pointers.', 'The tortoise of Floyd\'s cycle detection.'),
    N(11, 'Puts fast on the head too.', 'fast moves two nodes per round and laps slow inside a loop.', 'A second reference to the head.', 'Starting together is what makes the distance argument below work.', 'The hare of Floyd\'s cycle detection.'),
    N(12, 'Keeps going while fast can take two steps.', 'If fast ever finds null, the list has an end and no loop.', 'fast !== null covers even lengths, fast.next !== null odd ones.', 'Only fast needs checking: slow is always behind it.', 'The guard of a two-step pointer.'),
    N(13, 'Moves slow one node forward.', 'slow advances at half fast\'s speed.', 'slow.next is the next node.', 'One step is what makes fast gain exactly one node per round.', 'Advancing the slow pointer.'),
    N(14, 'Moves fast two nodes forward.', 'Inside a loop, fast closes the gap by one node per round and lands on slow.', 'fast.next.next is safe because the loop checked fast.next.', 'Two steps always catches slow; bigger jumps could skip it.', 'Advancing the fast pointer.'),
    N(15, 'Checks whether the two pointers have met.', 'A meeting proves there is a loop; now its start must be found.', 'slow === fast compares node references.', 'Comparing nodes, not values, avoids false alarms on equal values.', 'Detecting a meeting of two walkers.'),
    N(16, 'Starts a new pointer, entry, at the head.', 'The head is exactly as many steps from the loop start as the meeting point is (going forward round the loop).', 'entry is a fresh reference to the first node.', 'This distance fact is what avoids a set: no node has to be remembered.', 'Phase two of Floyd\'s method.'),
    N(17, 'Repeats until entry and slow stand on the same node.', 'Moving at the same speed, they first meet at the loop\'s first node.', 'entry !== slow compares node references.', 'When the meeting point is already the start, the loop runs zero times.', 'Walking two pointers to a common node.'),
    N(18, 'Moves entry one node forward.', 'entry walks the straight part of the list towards the loop.', 'entry.next is the next node.', 'Same speed for both pointers keeps their distances to the start equal.', 'Advancing a pointer through a list.'),
    N(19, 'Moves slow one node forward round the loop.', 'slow is as far from the start as entry, so they arrive together.', 'slow.next is the next node in the loop.', 'Same speed for both pointers keeps their distances to the start equal.', 'Advancing a pointer through a list.'),
    N(21, 'Returns the position of the loop\'s first node.', 'entry is the node where the tail links back.', 'indexOf reads its position from the build array, only to report the answer as a number.', 'The original returns the node itself; its index identifies it even when values repeat.', 'Reporting which node was found.'),
    N(24, 'Returns -1 when fast reaches the end.', 'A list with an end has no loop and so no starting node.', 'The while condition failed because fast or fast.next was null.', '-1 stands in for the original\'s null; indices are never negative.', 'The "no cycle" exit of Floyd\'s method.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1) extra', reason: 'Meeting takes at most about n rounds and walking entry to the start at most n more steps; only three pointers are kept (the index lookup at the end is for reporting only).' },
  teaching: {
    statement: 'You are given the first node of a singly linked list, possibly empty, whose last node may point back to an earlier node (or itself), forming a loop. Find the node where the loop begins — the first node reached from the head that is part of the loop. Report its index, or -1 if there is no loop.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100), and pos: the 0-based index of the node the tail links back to, or -1 for no loop. pos only builds the list; the algorithm never sees it.',
    outputFormat: 'The 0-based index of the loop\'s first node, or -1 if the list has no loop. (The original returns the node itself, or null.)',
    intuition: 'Let the straight part be L nodes long. When slow and fast meet, a little algebra shows the meeting point is L steps (round the loop) short of the loop start. So a pointer from the head and one from the meeting point, both stepping once, reach the loop start together.',
    bruteForce: 'Walk the list putting every node in a set; the first node met a second time is the start of the loop. O(n) time but O(n) memory.',
    optimal: 'Run Floyd\'s slow/fast walk until they meet (or fast hits null: no loop). Then start entry at the head and move entry and slow one step at a time; where they meet is the loop start. O(n) time, O(1) memory.',
    edgeCases: ['No loop: fast reaches null and the answer is -1.', 'The tail links back to the head (pos = 0): the meeting point walk ends at the head.', 'A single node pointing at itself: the answer is index 0.', 'Repeated values: the answer is a node, so the index tells which one.'],
    mistakes: ['Returning the meeting point of slow and fast, which is usually not the loop start.', 'Moving entry two steps at a time in the second phase.', 'Starting the second phase from fast\'s position when fast has not stopped on the meeting node.'],
    hints: ['When slow and fast meet, how far has each travelled, and how do the two distances compare?', 'If the straight part has L nodes, how far is the meeting point from the loop start?', 'What happens if one pointer starts at the head and another at the meeting point, both moving one step?'],
    interview: 'Derive the distance argument (2 × slow\'s distance = fast\'s distance, so L is a whole number of laps minus the meeting offset) rather than just stating it. Mention the set version as the easy first answer.',
  },
  examples: [
    { name: 'Straight part then loop', raw: { values: '10, 4, 7, 2, 9, 3', pos: '1' }, why: 'The tail links back to index 1; entry and slow walk in from the head and the meeting point and meet there.' },
    { name: 'Tail loops onto itself', raw: { values: '8, 8, 8', pos: '2' }, why: 'Every value is 8, so only the index can say which node starts the loop: the tail itself.' },
    { name: 'No loop', raw: { values: '5, 1', pos: '-1' }, why: 'fast reaches the end, so the answer is -1.' },
    { name: 'Single self-loop', raw: { values: '0', pos: '0' }, why: 'One node pointing at itself: slow and fast meet on it, entry is already there.' },
  ],
  generate: genLoop,
};
