import { intList, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { World } from './linked-list/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

/** A singly linked list node, as the listing sees it. */
export interface ListNode {
  val: number;
  next: ListNode | null;
}

interface In {
  readonly head: ListNode | null;
}

function build(values: ReadonlyArray<number>): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) head = { val: values[i] ?? 0, next: head };
  return head;
}

function valuesOf(head: ListNode | null): number[] {
  const out: number[] = [];
  for (let n = head; n !== null && out.length < 100; n = n.next) out.push(n.val);
  return out;
}

const listing = `function solve({ head }) {
  let prev = null;
  let cur = head;
  while (cur !== null) {
    const next = cur.next;
    cur.next = prev;
    prev = cur;
    cur = next;
  }
  return prev;
}`;

/** The numbered copy of the input list that the brute and better traces work on. */
function worldOf(head: ListNode | null): World {
  const w = new World();
  const values = valuesOf(head);
  values.forEach((v, i) => w.add(i, v, i + 1 < values.length ? i + 1 : null));
  w.head = values.length > 0 ? 0 : null;
  return w;
}

const bruteListing = `function solve({ head }) {
  const stack = [];
  for (let cur = head; cur !== null; cur = cur.next) {
    stack.push(cur.val);
  }
  for (let cur = head; cur !== null; cur = cur.next) {
    cur.val = stack.pop();
  }
  return head;
}`;

const reverseBrute: Approach<In, ListNode | null> = {
  key: 'brute',
  name: 'Copy the values onto a stack, write them back',
  idea: 'Walk the list pushing every value onto a stack, then walk it again popping values back into the nodes. A stack gives the values back last-first, so the list now reads in reverse. O(n) time but O(n) extra memory, and it moves values rather than turning links round.',
  listing: bruteListing,
  syntaxLines: [5, 8, 10],
  notes: [
    N(1, 'Declares solve, which takes the head of the list and returns the head of the reversed list.', 'A linked list is reached only through its first node; there is no index to jump to.', 'head is a node object { val, next }, or null for an empty list.', 'This version keeps every link as it is and only moves the values around.', 'Every linked-list function starts from a node reference.'),
    N(2, 'Starts an empty stack for the values.', 'A stack returns items in the opposite order to the one they went in.', 'A JavaScript array with push and pop is a stack.', 'This array is the O(n) extra memory that the pointer version avoids.', 'Reversing any sequence with a stack.'),
    N(3, 'Walks the list from head to the end.', 'Every value must be on the stack before any is written back.', 'cur follows next pointers until it becomes null.', 'A while loop is the same walk written differently.', 'Any full traversal of a linked list.'),
    N(4, 'Pushes the current value onto the stack.', 'The head value goes in first, so it will come out last.', 'push adds to the top of the stack.', 'Pushing the nodes themselves would also work, then relinking them as they pop.', 'Collecting values to reverse them.'),
    N(6, 'Walks the list a second time from the head.', 'Each node receives one value from the stack, in order.', 'cur starts again at head; the links have not changed.', 'A second pass is the price of separating reading from writing.', 'Two-pass algorithms over a list.'),
    N(7, 'Writes the most recently pushed value into this node.', 'The first node gets the old last value, the second node the one before it, and so on.', 'pop removes and returns the top of the stack.', 'Overwriting values is fine here, but not when nodes carry other data with their values.', 'Rewriting a list in place.'),
    N(9, 'Returns the same head node, which now holds the old last value.', 'The links were never changed, so the first node is still the first.', 'An empty list returns null because head was null.', 'Contrast with the pointer version, which must return a different node.', 'Returning a list changed in place.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two walks over the n nodes with constant work per node, but the stack holds all n values at once.' },
  run({ head }, t) {
    const w = worldOf(head);
    const stack: number[] = [];
    t.emit('stack', 2, 'stack starts empty; the values will be pushed onto it.', w.viz({ head: w.head }), [['stack', []]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 3, cur !== null ? `cur is ${w.label(cur)}, a value to push.` : 'cur is null: every value is on the stack.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      stack.push(w.val(cur));
      t.emit('push', 4, `Push ${String(w.val(cur))}; stack is [${stack.join(', ')}] (top on the right).`, w.viz({ cur }), [['stack', [...stack]]]);
    }
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 6, cur !== null ? `cur is ${w.label(cur)}, the next node to overwrite.` : 'cur is null: every node holds its new value.', w.viz({ cur }), [['cur', w.label(cur)]]);
      if (cur === null) break;
      const node = w.get(cur);
      const v = stack.pop() ?? 0;
      if (node !== undefined) node.value = v;
      t.emit('pop', 7, `Pop ${String(v)} into this node; stack is [${stack.join(', ')}].`, w.viz({ cur }), [['stack', [...stack]]]);
    }
    t.emit('done', 9, w.head === null ? 'Return null: the list is empty.' : `Return head, ${w.label(w.head)}: the same node, now holding the old last value.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return build(w.values());
  },
};

const betterListing = `function solve({ head }) {
  function rev(node) {
    if (node === null || node.next === null) {
      return node;
    }
    const newHead = rev(node.next);
    node.next.next = node;
    node.next = null;
    return newHead;
  }
  return rev(head);
}`;

const reverseBetter: Approach<In, ListNode | null> = {
  key: 'better',
  name: 'Recursion: reverse the rest, then hook this node on the end',
  idea: 'Reverse everything after the head recursively; the node right after the head is then the tail of that reversed part, so point it back at the head and cut the head off. Links are turned round with no extra list, but each node waits on the call stack, so memory is O(n) and very long lists can overflow it.',
  listing: betterListing,
  syntaxLines: [5, 10, 12],
  notes: [
    N(1, 'Declares solve, which takes the head of the list and returns the head of the reversed list.', 'A linked list is reached only through its first node; there is no index to jump to.', 'head is a node object { val, next }, or null for an empty list.', 'The work is done by the inner recursive function rev.', 'Every linked-list function starts from a node reference.'),
    N(2, 'Defines rev, which reverses the list starting at node and returns its new head.', 'A list is a node followed by a smaller list, which suits recursion.', 'rev calls itself on node.next, one node shorter each time.', 'Recursion is shorter to write than the loop but costs one stack frame per node.', 'Recursive definitions of linked structures.'),
    N(3, 'Stops at an empty list or a single node.', 'Both are already their own reverse, and the recursion needs somewhere to stop.', 'node.next is read only after node is known not to be null.', 'Stopping at one node (not only at null) means the last node is returned as the new head.', 'Base cases of list recursion.'),
    N(4, 'Returns the node itself as the reversed list.', 'For the last node this is the new head of the whole reversed list.', 'The same node is returned unchanged up through every call.', 'Returning node rather than null passes the new head back to the top.', 'Base cases of list recursion.'),
    N(6, 'Reverses everything after this node first.', 'Once the rest is reversed, only this one node is left to place.', 'newHead is the old tail, which every call simply passes back up.', 'Doing the recursive call first is what lets the relinking happen on the way back.', 'Post-order processing of a list.'),
    N(7, 'Makes the node after this one point back at this one.', 'node.next is now the tail of the reversed rest, so this node goes after it.', 'node.next.next = node turns that single link round.', 'This works because node.next was not changed by the recursive call.', 'Reattaching a node at the end of a reversed part.'),
    N(8, 'Cuts this node’s old forward link.', 'This node is now the tail of the reversed part, so it must point to null.', 'Without it the first two nodes would point at each other in a cycle.', 'Callers further up overwrite it again, except for the original head.', 'Ending a list correctly after relinking.'),
    N(9, 'Passes the new head back up to the caller.', 'Every level returns the same node: the old tail.', 'newHead came from the deepest call.', 'Returning node instead would lose the new head.', 'Threading a result up a recursion.'),
    N(11, 'Starts the recursion at the head and returns its answer.', 'rev(head) is the whole list reversed.', 'For an empty list rev returns null at once.', 'Wrapping rev keeps the solve signature the same as the other versions.', 'Calling a recursive helper.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n) call stack', reason: 'There is one call per node and constant work per call, but all n calls are on the stack at the deepest point before any returns.' },
  run({ head }, t) {
    const w = worldOf(head);
    t.emit('define', 2, 'rev is defined: it reverses the list starting at the node it is given.', w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    t.emit('call', 11, `Call rev on the head, ${w.label(w.head)}.`, w.viz({ head: w.head }), [['node', w.label(w.head)]]);
    const rev = (node: number | null, depth: number): number | null => {
      const base = node === null || w.nextOf(node) === null;
      t.emit('check', 3, base ? `${w.label(node)} has no next node: it is already reversed.` : `${w.label(node)} has more nodes after it, so reverse those first.`, w.viz({ node }), [['node', w.label(node)], ['depth', depth]]);
      if (base) {
        t.emit('return', 4, `Return ${w.label(node)} as the head of this reversed part.`, w.viz({ node }), [['returns', w.label(node)]]);
        return node;
      }
      const after = w.nextOf(node);
      t.emit('call', 6, `Reverse the list starting at ${w.label(after)} first.`, w.viz({ node, next: after }), [['node', w.label(node)], ['depth', depth]]);
      const newHead = rev(after, depth + 1);
      const afterNode = w.get(after);
      if (afterNode !== undefined) afterNode.next = node;
      t.emit('relink', 7, `${w.label(after)} now points back at ${w.label(node)}.`, w.viz({ node, newHead }), [['node', w.label(node)], ['newHead', w.label(newHead)]]);
      const self = w.get(node);
      if (self !== undefined) self.next = null;
      t.emit('cut', 8, `${w.label(node)}.next becomes null: it is the tail of the reversed part for now.`, w.viz({ node, newHead }), [['node', w.label(node)]]);
      t.emit('return', 9, `Pass the new head ${w.label(newHead)} back up.`, w.viz({ node, newHead }), [['returns', w.label(newHead)]]);
      return newHead;
    };
    w.head = rev(w.head, 1);
    t.emit('done', 11, w.head === null ? 'Return null: the list is empty.' : `Return ${w.label(w.head)}, the old tail and new head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return build(w.values());
  },
};

export const reverseList: AlgorithmDef<In, ListNode | null> = {
  id: 'reverse-list',
  title: 'Reverse a linked list',
  source: tufCredit(4, 'Reverse a LL', 221, [tufPage('reverse-a-ll', 'Reverse a LL'), leetcode('reverse-linked-list', 206, 'Reverse Linked List')]),
  family: 'linked-list',
  catalogueIds: ['t0004'],
  optimalName: 'Turn the links round with three pointers',
  approaches: [reverseBrute, reverseBetter],
  fields: [{ name: 'values', label: 'List values', hint: 'Values from head to tail, commas between. Up to 10. Leave empty for an empty list.' }],
  limits: '0–10 nodes, each value from -99 to 99.',
  parse(raw) {
    const values = intList(raw['values'], 'values', { min: 0, max: 10, lo: -99, hi: 99 });
    if (!values.ok) return values;
    return { ok: true, input: { head: build(values.input) } };
  },
  run({ head }, t) {
    // The run works on its own numbered copy of the nodes, so the input stays untouched for the
    // oracle; `next` holds a node number instead of an object so every step can be drawn.
    const values = valuesOf(head);
    const nodes = values.map((value, id) => ({ id, value, next: id + 1 < values.length ? id + 1 : null }));
    const headId = values.length > 0 ? 0 : null;
    let prev: number | null = null;
    let cur: number | null = headId;
    let next: number | null = null;
    const label = (id: number | null) => (id === null ? 'null' : `node ${String(nodes[id]?.value)} (#${String(id)})`);
    const pic = (): Viz => ({ kind: 'list', nodes, head: headId, marks: { prev, cur, next } });
    const vars = () => [['prev', label(prev)], ['cur', label(cur)], ['next', label(next)]] as const;
    t.emit('start', 2, 'prev starts as null: the reversed part is empty, and its end will point to nothing.', pic(), vars());
    t.emit('start', 3, `cur starts at the head, ${label(cur)}: the first node still to be turned round.`, pic(), vars());
    while (cur !== null) {
      t.emit('check', 4, `cur is ${label(cur)}, not null, so there is a node left to reverse.`, pic(), vars());
      const node = nodes[cur];
      if (node === undefined) break;
      next = node.next;
      t.emit('save', 5, `Save cur.next = ${label(next)} before overwriting it — otherwise the rest of the list would be lost.`, pic(), vars());
      node.next = prev;
      t.emit('relink', 6, `Point ${label(cur)} back at ${label(prev)}. This one assignment is the reversal.`, pic(), vars());
      prev = cur;
      t.emit('advance', 7, `prev moves to ${label(prev)}: the reversed part now starts here.`, pic(), vars());
      cur = next;
      t.emit('advance', 8, `cur moves to the saved ${label(cur)}.`, pic(), vars());
    }
    t.emit('check', 4, 'cur is null: every node has been turned round.', pic(), vars());
    t.emit('done', 10, `Return prev, ${label(prev)} — the old tail, now the head of the reversed list.`, pic(), vars());
    const order: number[] = [];
    for (let id = prev; id !== null; id = nodes[id]?.next ?? null) order.push(nodes[id]?.value ?? 0);
    return build(order);
  },
  oracle({ head }) {
    return build(valuesOf(head).reverse());
  },
  format: (o) => (o === null ? 'null — empty list' : `${valuesOf(o).join(' → ')} → null`),
  listing,
  syntaxLines: [9, 11],
  notes: [
    { line: 1, what: 'Declares the function and takes the head of the list.', why: 'A linked list is reached only through its first node; there is no index to jump to.', how: '`head` is a node object `{ val, next }`, or `null` for an empty list.', choice: 'Taking the head rather than an array, because the point of the exercise is to rewire pointers, not to reverse an array.', when: 'Every linked-list function starts from a node reference.' },
    { line: 2, what: 'Starts the reversed part as empty.', why: 'The first node reversed becomes the new tail, so its `next` must become `null` — and `prev` supplies that value.', how: '`prev` will always point at the head of the part already reversed.', choice: 'A `null` start instead of a special case for the first node: the loop then treats every node the same way.', when: 'Building a list in reverse, one node at a time.' },
    { line: 3, what: 'Points `cur` at the first node still to be reversed.', why: 'The loop works on one node per pass, starting from the head.', how: 'Nothing is changed yet; `head` itself is not modified.', choice: 'A separate `cur` variable rather than moving `head`, so the code reads as "the node being worked on".', when: 'Any traversal that needs to remember where it started.' },
    { line: 4, what: 'Repeats while there is a node left to reverse.', why: 'When `cur` is null the whole list has been turned round.', how: 'Runs once per node, so n times for n nodes, and not at all for an empty list.', choice: 'Iteration rather than recursion: the recursive version is shorter but uses one stack frame per node, which can overflow on long lists.', when: 'Walking a list to its end.' },
    { line: 5, what: 'Saves the node after `cur` before its link is overwritten.', why: 'Line 6 replaces `cur.next`; without this copy the rest of the list would be unreachable.', how: 'Stores a reference only — no node is copied.', choice: 'Saving first is the one order that works with a single pass and O(1) memory; a stack of nodes would also work but costs O(n).', when: 'Any time you overwrite a pointer you still need to follow.' },
    { line: 6, what: 'Turns `cur` round to point at the reversed part.', why: 'This is the reversal itself: one link changed per node.', how: 'For the first node this sets `next` to null, making it the new tail.', choice: 'Changing links in place rather than creating new nodes, so the extra memory stays O(1) and existing references to the nodes stay valid.', when: 'In-place list surgery: reversing, splicing, removing.' },
    { line: 7, what: 'Makes `cur` the head of the reversed part.', why: 'The next node reversed must point at this one.', how: '`prev` now refers to the node just turned round.', choice: 'Moving `prev` before `cur` — the other order would lose the reference to the node just reversed.', when: 'Advancing a pair of trailing pointers.' },
    { line: 8, what: 'Moves on to the node saved on line 5.', why: 'That is the next node still pointing the old way.', how: 'Becomes null after the last node, which ends the loop.', choice: 'Using the saved `next` because `cur.next` now points backwards.', when: 'Continuing a traversal after modifying the current node.' },
    { line: 10, what: 'Returns the new head.', why: 'When the loop ends, `prev` is the old tail, which is now first.', how: 'Returns null for an empty list, because `prev` was never moved.', choice: 'Returning `prev`, not `head` — `head` is now the last node.', when: 'Any function that changes which node is first must return the new first node.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'The loop visits each of the n nodes once and does a constant amount of work for it. Only three references are kept, whatever the length.' },
  teaching: {
    statement: 'Given the first node of a singly linked list, reverse the list so that the last node becomes the first, and return the new first node.',
    inputFormat: 'The head of a singly linked list (each node has a value and a reference to the next node), possibly empty.',
    outputFormat: 'The head of the reversed list.',
    intuition: 'Walk the list once. At each node, turn its arrow round to point at the node before it. You need to remember the node before (to point at) and the node after (so you can keep walking once the arrow is turned).',
    bruteForce: 'Copy the values into an array, then write them back in reverse order, or push every node onto a stack and pop them off: O(n) time but O(n) extra memory.',
    optimal: 'Three references — prev, cur, next — and one pass that flips each `next` pointer. O(n) time, O(1) extra memory.',
    edgeCases: ['An empty list returns null.', 'A single node is its own reverse.', 'Duplicate values change nothing: links are reversed, not values.'],
    mistakes: ['Overwriting `cur.next` before saving it, which loses the rest of the list.', 'Returning `head`, which is now the tail.', 'Forgetting that the old head must end up pointing at null, which leaves a cycle.'],
    hints: ['What does each node need to point at once the list is reversed?', 'Before you change a node’s next pointer, what must you remember?', 'You need exactly three references. What are they?'],
    interview: 'Draw three boxes and walk the four assignments for one node; mention the recursive version and why it costs O(n) stack.',
  },
  examples: [
    { name: 'Four nodes', raw: { values: '1, 2, 3, 4' }, why: 'The ordinary case: four links flipped, one per pass.' },
    { name: 'One node', raw: { values: '7' }, why: 'One pass; the node points at null and is returned.' },
    { name: 'Empty list', raw: { values: '' }, why: 'The loop never runs; null is returned.' },
    { name: 'Repeated values', raw: { values: '5, 5, 2' }, why: 'Reversing moves links, not values: the two 5s are different nodes.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 9);
    return { values: Array.from({ length: n }, () => randInt(rand, -20, 20)).join(', ') };
  },
};
