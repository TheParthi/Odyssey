import { intList } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed } from '../../types.js';
import {
  BUILD,
  N,
  READ,
  World,
  arrayRoundTrip,
  buildNotes,
  credit,
  err,
  fmtList,
  fnNote,
  genValues,
  parseNumber,
  parseValues,
  randInt,
  readNotes,
  solveFn,
  traceBuild,
  traceRead,
  VALUES_HINT,
} from './kit.js';

/**
 * Odyssey Sheet linked-list hard problems, part 1 (positions 229–234): the length of a loop,
 * reversing in groups of k, rotating right by k, merging two sorted lists, flattening a list of
 * sorted child lists, and sorting a list. Every listing builds real nodes from the input, works on
 * them, and returns plain values (see ./kit.ts for the shared convention). Pictures of a list with
 * a loop are safe: the list picture stops at a node it has already drawn.
 */

const S = String;

type Out = number[];

// ───────────────────────────── 229 Length of loop ─────────────────────────────

interface LoopIn {
  readonly values: number[];
  readonly pos: number;
}

/** Links the tail back to the node at index pos, when pos is not -1 (7 lines from line 6, the last a brace). */
const LINK = `  if (pos >= 0) {
    let at = head;
    for (let i = 0; i < pos; i++) at = at.next;
    let tail = head;
    while (tail.next !== null) tail = tail.next;
    tail.next = at;
  }`;

const linkNotes: LineNote[] = [
  N(6, 'Checks whether the input asks for a loop at all.', 'pos = -1 means the tail keeps pointing at null, so no loop is made.', 'Any pos of 0 or more names the node the tail must point back to.', 'Describing the loop by an index keeps the input a plain array plus one number.', 'Building a test list that contains a cycle.'),
  N(7, 'Starts at, the node the loop will return to, at the head.', 'The node at index pos is found by walking pos steps from the head.', 'at begins on index 0 and moves forward on the next line.', 'Keeping a reference is needed because the tail must point at this exact node, not a copy.', 'Finding the node at a given index.'),
  N(8, 'Steps at forward pos times to reach the node at index pos.', 'Each step moves one node along the list.', 'The loop body at = at.next runs once per step, so pos = 0 leaves at on the head.', 'A counted for loop is the clearest way to take an exact number of steps.', 'Walking to a fixed position in a list.'),
  N(9, 'Starts tail at the head to look for the last node.', 'The last node is the one whose next is still null.', 'tail moves forward on the next line until it finds that node.', 'The build loop could have remembered the tail, but a walk keeps the build lines standard.', 'Finding the tail of a list.'),
  N(10, 'Moves tail forward until it is the last node.', 'Only the last node has next === null before the loop is closed.', 'The while condition looks one node ahead, so tail stops on the last node itself.', 'Stopping on the last node, not after it, is what lets the next line change its pointer.', 'Reaching the tail to append or relink.'),
  N(11, 'Points the tail back at the chosen node, closing the loop.', 'This is the cycle the problem asks about: from here on the walk never reaches null.', 'tail.next = at replaces the null that ended the list.', 'Setting one pointer is all it takes to turn a straight list into a loop.', 'Creating a cycle on purpose.'),
];

const loopFnNote = fnNote('returns how many nodes are in the loop of the list, or 0 when there is no loop', 'values and pos');

/** The LINK lines' steps. */
function traceLink(t: Tracer, w: World, pos: number): void {
  t.emit('check', 6, pos >= 0 ? `pos is ${S(pos)}, so the tail will point back to the node at index ${S(pos)}.` : 'pos is -1, so the list stays straight and ends in null.', w.viz({ head: w.head }), [['pos', pos]]);
  if (pos < 0) return;
  let at = w.head;
  t.emit('start', 7, `at starts on the head, ${w.label(at)}.`, w.viz({ at }), [['at', w.label(at)]]);
  for (let i = 0; i < pos; i++) {
    at = w.nextOf(at);
    t.emit('move', 8, `Step ${S(i + 1)} of ${S(pos)}: at moves to ${w.label(at)}.`, w.viz({ at }), [['i', i], ['at', w.label(at)]]);
  }
  if (pos === 0) t.emit('check', 8, 'pos is 0, so at stays on the head without moving.', w.viz({ at }), [['at', w.label(at)]]);
  let tail = w.head;
  t.emit('start', 9, `tail starts on the head, ${w.label(tail)}.`, w.viz({ at, tail }), [['tail', w.label(tail)]]);
  while (w.nextOf(tail) !== null) {
    tail = w.nextOf(tail);
    t.emit('move', 10, `tail moves to ${w.label(tail)}.`, w.viz({ at, tail }), [['tail', w.label(tail)]]);
  }
  t.emit('check', 10, `${w.label(tail)} has next = null, so it is the tail.`, w.viz({ at, tail }), [['tail', w.label(tail)]]);
  const tn = w.get(tail);
  if (tn !== undefined) tn.next = at;
  t.emit('link', 11, `The tail now points back to ${w.label(at)}: the list has a loop.`, w.viz({ at, tail }), [['tail.next', w.label(at)]]);
}

const loopBrute: Approach<LoopIn, number> = {
  key: 'brute',
  name: 'Remember the step at which each node was first seen',
  idea: 'Walk the list and store every node in a map together with the step number at which it was reached. The first node that is already in the map is where the loop starts again, and the difference between the two step numbers is the loop length. Simple, but the map holds up to n nodes.',
  listing: solveFn(
    'values, pos',
    BUILD,
    LINK,
    `  const seen = new Map();
  let step = 0;
  for (let cur = head; cur !== null; cur = cur.next) {
    if (seen.has(cur)) return step - seen.get(cur);
    seen.set(cur, step);
    step++;
  }
  return 0;`,
  ),
  syntaxLines: [5, 12, 19, 21],
  notes: [
    loopFnNote,
    ...buildNotes(2),
    ...linkNotes,
    N(13, 'Creates a map from node to the step it was first reached at.', 'Seeing a node a second time is how the walk discovers the loop.', 'The keys are the node objects themselves, so two nodes with the same value stay apart.', 'A Set would only say "seen"; the map also remembers when, which gives the length.', 'Detecting repeats while walking any structure.'),
    N(14, 'Starts the step counter at zero for the head.', 'Each node is tagged with how many steps the walk took to reach it.', 'step goes up by one after every node.', 'Counting steps avoids a second walk around the loop later.', 'Numbering positions during a traversal.'),
    N(15, 'Walks the list one node at a time until it reaches null.', 'A straight list ends in null; a list with a loop never does.', 'cur follows next pointers; on a loop the return inside stops the walk.', 'The loop always ends: either null is reached or a node repeats within n + 1 steps.', 'Any traversal that might meet a cycle.'),
    N(16, 'Returns the loop length as soon as a node shows up a second time.', 'The steps between the two visits are exactly one trip around the loop.', 'step is the current step; seen.get(cur) is the step of the first visit.', 'Subtracting step numbers gives the length without walking the loop again.', 'Measuring the distance between two visits.'),
    N(17, 'Records this node with the step it was reached at.', 'A later visit to the same node needs its first step number.', 'seen.set(cur, step) stores the node object as the key.', 'Storing only values would break on repeated values such as 6, 1, 6, 1.', 'Remembering visited nodes.'),
    N(18, 'Moves the step counter on for the next node.', 'The next node is one step further from the head.', 'step++ after recording keeps the head at step 0.', 'Incrementing here keeps every step number equal to the node’s distance from the head.', 'Counting during a walk.'),
    N(20, 'Returns 0 when the walk reached null.', 'Reaching null proves there was no loop, so the loop has no nodes.', 'Only a straight list gets here; any loop returns from inside the walk.', 'Returning 0 rather than -1 follows the problem’s convention for no loop.', 'The fallback answer after a full traversal.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each node is visited once before a repeat or null is met, and the map stores every visited node with its step number.' },
  run({ values, pos }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    traceLink(t, w, pos);
    const seen = new Map<number, number>();
    const table = (): string => (seen.size === 0 ? '{}' : [...seen].map(([id, s]) => `#${S(id)}→${S(s)}`).join(', '));
    let step = 0;
    t.emit('map', 13, 'seen starts empty: no node has been visited yet.', w.viz({ head: w.head }), [['seen', '{}']]);
    t.emit('start', 14, 'step starts at 0, the step number of the head.', w.viz({ head: w.head }), [['step', 0]]);
    for (let cur = w.head; ; cur = w.nextOf(cur)) {
      t.emit('check', 15, cur !== null ? `cur is ${w.label(cur)}, reached at step ${S(step)}.` : 'cur is null: the walk fell off the end of the list.', w.viz({ cur }), [['cur', w.label(cur)], ['step', step]]);
      if (cur === null) break;
      const first = seen.get(cur);
      if (first !== undefined) {
        t.emit('return', 16, `${w.label(cur)} was first seen at step ${S(first)}; now it is step ${S(step)}, so the loop has ${S(step - first)} node(s).`, w.viz({ cur }), [['answer', step - first]]);
        return step - first;
      }
      t.emit('check', 16, `${w.label(cur)} is not in seen yet, so no loop has been closed so far.`, w.viz({ cur }), [['seen', table()]]);
      seen.set(cur, step);
      t.emit('store', 17, `Record ${w.label(cur)} as first seen at step ${S(step)}.`, w.viz({ cur }), [['seen', table()]]);
      step++;
      t.emit('count', 18, `step becomes ${S(step)} for the next node.`, w.viz({ cur }), [['step', step]]);
    }
    t.emit('return', 20, 'Return 0 — the list ended in null, so it has no loop.', w.viz({ head: w.head }), [['answer', 0]]);
    return 0;
  },
};

export const llLoopLength: AlgorithmDef<LoopIn, number> = {
  id: 'll-loop-length',
  title: 'Length of the loop in a linked list',
  source: credit(769, 'Length of loop in LL', 229, 'length-of-loop-in-ll'),
  family: 'linked-list',
  catalogueIds: ['t0769'],
  optimalName: 'Tortoise and hare, then count one lap',
  approaches: [loopBrute],
  fields: [
    { name: 'values', label: 'Node values', hint: 'Node values from head to tail, 0 to 100, commas between. 0 to 10 of them.' },
    { name: 'pos', label: 'Loop back to index', hint: 'The 0-based index of the node the tail points back to, or -1 for no loop.' },
  ],
  limits: '0–10 nodes, each value 0 to 100; pos is -1 or an index of the list. (The original allows up to 10^5 nodes; ten keeps every step visible.)',
  parse(raw) {
    const values = parseValues(raw, 0);
    if (!values.ok) return values;
    const pos = parseNumber(raw, 'pos', -1, 9);
    if (!pos.ok) return pos;
    if (pos.input >= values.input.length) return err('pos', `pos is ${S(pos.input)}, but the list has only ${S(values.input.length)} node(s), so the largest index is ${S(values.input.length - 1)}.`);
    return { ok: true, input: { values: values.input, pos: pos.input } };
  },
  run({ values, pos }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    traceLink(t, w, pos);
    let slow = w.head;
    let fast = w.head;
    t.emit('start', 13, `slow starts on the head, ${w.label(slow)}.`, w.viz({ slow }), [['slow', w.label(slow)]]);
    t.emit('start', 14, `fast also starts on the head, ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
    for (;;) {
      const go = fast !== null && w.nextOf(fast) !== null;
      t.emit('check', 15, go ? `fast is ${w.label(fast)} and has a next node, so both pointers can move.` : 'fast has reached the end of the list, so there is no loop.', w.viz({ slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
      if (!go) break;
      slow = w.nextOf(slow);
      t.emit('move', 16, `slow takes one step to ${w.label(slow)}.`, w.viz({ slow, fast }), [['slow', w.label(slow)]]);
      fast = w.nextOf(w.nextOf(fast));
      t.emit('move', 17, `fast takes two steps to ${w.label(fast)}.`, w.viz({ slow, fast }), [['fast', w.label(fast)]]);
      t.emit('check', 18, slow === fast ? `slow and fast meet on ${w.label(slow)}: they are inside a loop.` : 'slow and fast are on different nodes, so keep going.', w.viz({ slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
      if (slow === fast) {
        let count = 1;
        t.emit('count', 19, `count starts at 1 for the meeting node ${w.label(slow)}.`, w.viz({ slow }), [['count', 1]]);
        for (let cur = w.nextOf(slow); ; cur = w.nextOf(cur)) {
          t.emit('check', 20, cur !== slow ? `cur is ${w.label(cur)}, not back at the meeting node yet: count becomes ${S(count + 1)}.` : `cur is back on ${w.label(slow)}: one full lap done.`, w.viz({ slow, cur }), [['cur', w.label(cur)], ['count', cur !== slow ? count + 1 : count]]);
          if (cur === slow || cur === null) break;
          count++;
        }
        t.emit('return', 21, `Return ${S(count)}, the number of nodes in the loop.`, w.viz({ slow }), [['answer', count]]);
        return count;
      }
    }
    t.emit('return', 24, 'Return 0 — fast reached null, so the list has no loop.', w.viz({ head: w.head }), [['answer', 0]]);
    return 0;
  },
  oracle: ({ values, pos }) => (pos < 0 ? 0 : values.length - pos),
  format: (o) => S(o),
  listing: solveFn(
    'values, pos',
    BUILD,
    LINK,
    `  let slow = head;
  let fast = head;
  while (fast !== null && fast.next !== null) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) {
      let count = 1;
      for (let cur = slow.next; cur !== slow; cur = cur.next) count++;
      return count;
    }
  }
  return 0;`,
  ),
  syntaxLines: [5, 12, 22, 23, 25],
  notes: [
    loopFnNote,
    ...buildNotes(2),
    ...linkNotes,
    N(13, 'Puts the slow pointer (the tortoise) on the head.', 'Two pointers moving at different speeds must meet if there is a loop.', 'slow will move one node per round.', 'This needs no extra memory, unlike remembering every node in a map.', 'Floyd’s cycle detection on lists and on number sequences.'),
    N(14, 'Puts the fast pointer (the hare) on the head as well.', 'Starting together means the gap between them grows by one each round.', 'fast will move two nodes per round.', 'Starting both on the head keeps the meeting argument simple.', 'Floyd’s cycle detection.'),
    N(15, 'Keeps going while fast can still take two steps.', 'If fast or the node after it is null, the list ends and has no loop.', 'Both checks are needed because fast jumps two nodes at once.', 'Checking fast alone would crash on fast.next.next at the last node.', 'Any loop that jumps two nodes per step.'),
    N(16, 'Moves slow one node forward.', 'slow walks at speed one.', 'slow = slow.next is safe because fast is ahead and still has nodes.', 'Moving slow first or second makes no difference to the meeting point.', 'Advancing a pointer through a list.'),
    N(17, 'Moves fast two nodes forward.', 'Inside the loop fast gains one node on slow every round, so it must land on it.', 'fast.next.next is safe because the while condition checked fast.next.', 'Speed two is the smallest jump that still guarantees a meeting.', 'Floyd’s cycle detection.'),
    N(18, 'Checks whether the two pointers stand on the same node.', 'A meeting can only happen inside the loop, which proves the loop exists.', 'Comparing references, not values, so equal values on different nodes do not count.', 'Comparing node objects is what makes repeated values harmless.', 'Detecting that two references are the same object.'),
    N(19, 'Starts counting the loop with the meeting node itself.', 'The meeting node is one of the loop’s nodes.', 'count = 1 already includes the node slow stands on.', 'Starting at 1 and stopping when back at slow counts each loop node exactly once.', 'Counting the length of a cycle.'),
    N(20, 'Walks once around the loop, adding one for every other node.', 'Going around until slow is reached again visits every loop node exactly once.', 'cur starts at slow.next and the loop stops when cur is back on slow.', 'Walking one lap from a node known to be in the loop is all the counting needed.', 'Measuring a cycle once a node on it is known.'),
    N(21, 'Returns the number of nodes in the loop.', 'The lap just walked counted each loop node once.', 'count is at least 1 (a node pointing at itself).', 'Returning here ends both loops at once.', 'Finishing as soon as the answer is known.'),
    N(24, 'Returns 0 when fast reached the end.', 'A list with an end has no loop, so its loop length is 0.', 'Only a straight list lets the while loop finish.', 'Returning 0 follows the problem’s convention for no loop.', 'The fallback answer of a cycle check.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'fast catches slow within about n rounds once both are in the loop, and one lap around the loop takes at most n more steps; only a few pointers are kept.' },
  teaching: {
    statement: 'A singly linked list may have its tail pointing back to an earlier node, which makes a loop. Return how many nodes are in that loop, or 0 if the list ends in null. Here the loop is described by pos, the index the tail points back to (-1 for none).',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100) and pos, the 0-based index the tail links back to, or -1 for no loop.',
    outputFormat: 'One whole number: the number of nodes in the loop, or 0 when there is no loop.',
    intuition: 'Two runners on a track, one twice as fast, must meet if the track is circular. Once they meet you are standing on the loop, and walking until you return to the same node counts its nodes.',
    bruteForce: 'Walk the list and remember the step at which each node was first reached. The first node seen twice closes the loop, and the difference between the two step numbers is its length. O(n) time but O(n) extra memory.',
    optimal: 'Floyd’s tortoise and hare: slow moves one node, fast moves two. If fast hits null there is no loop; if they meet, walk one lap from the meeting node and count. O(n) time, O(1) extra memory.',
    edgeCases: ['No loop (pos = -1): the answer is 0.', 'The tail points at itself: the loop has exactly 1 node.', 'The tail points at the head: every node is in the loop.', 'An empty list: there is nothing to loop, so the answer is 0.'],
    mistakes: ['Comparing node values instead of node references, which breaks on repeated values.', 'Checking only fast !== null and then crashing on fast.next.next.', 'Counting the lap from 0 and stopping one node early, giving length − 1.'],
    hints: ['How can you tell you are inside a loop without remembering every node?', 'If two pointers move at speeds 1 and 2 around a circle, what must happen?', 'Once you stand on a node of the loop, how do you count the loop’s nodes?'],
    interview: 'Start with the map of visited nodes, then improve to Floyd’s two pointers for O(1) memory. Explain why the pointers must meet inside the loop, and mention that the same meeting point also finds where the loop starts.',
  },
  examples: [
    { name: 'Loop through the middle', raw: { values: '4, 9, 2, 7, 5', pos: '1' }, why: 'The tail 5 points back to 9, so the loop is 9 → 2 → 7 → 5: four nodes.' },
    { name: 'No loop', raw: { values: '3, 8, 6', pos: '-1' }, why: 'The list ends in null, so the answer is 0.' },
    { name: 'Tail points at itself', raw: { values: '12, 40', pos: '1' }, why: 'The last node links to itself: a loop of one node.' },
    { name: 'Everything is the loop', raw: { values: '6, 1, 6, 1, 6, 1', pos: '0' }, why: 'The tail returns to the head; repeated values must not be mistaken for a repeat node.' },
    { name: 'Empty list', raw: { values: '', pos: '-1' }, why: 'No nodes at all, so there can be no loop.' },
  ],
  generate(rand) {
    const values = genValues(rand, 0);
    const pos = values.length === 0 || rand() < 0.25 ? -1 : randInt(rand, 0, values.length - 1);
    return { values: values.join(', '), pos: S(pos) };
  },
};

// ───────────────────────────── 230 Reverse in groups of k ─────────────────────────────

interface ValsK {
  readonly values: number[];
  readonly k: number;
}

const kFnDoes = 'returns the list after every full group of k nodes is reversed';

const kGroupBrute = arrayRoundTrip<ValsK>({
  name: 'Reverse each block of k values in an array copy',
  idea: 'Copy the values into an array, reverse every complete block of k entries in place, leave a short last block alone, and build a fresh list from the result. Easy to get right, but it copies every value and rebuilds every node instead of relinking the ones already there.',
  params: 'values, k',
  does: kFnDoes,
  takes: 'values and k',
  edit: `  for (let s = 0; s + k <= arr.length; s += k) {
    const part = arr.slice(s, s + k).reverse();
    arr.splice(s, k, ...part);
  }`,
  editSyntax: [3],
  editNotes: [
    N(10, 'Visits the start of each complete block of k values.', 'Only full groups are reversed; a block that would run past the end is skipped.', 's jumps by k, and s + k <= arr.length keeps the whole block inside the array.', 'Testing the block’s end in the loop condition handles the short leftover for free.', 'Processing an array in fixed-size chunks.'),
    N(11, 'Copies the block and reverses the copy.', 'The block must come back in the opposite order.', 'slice(s, s + k) copies k values and reverse() flips that copy.', 'Swapping from both ends inside arr would avoid the copy but takes more lines.', 'Reversing part of an array.'),
    N(12, 'Writes the reversed block back over the original one.', 'The rest of the array must stay where it is.', 'splice(s, k, ...part) removes the k old values and inserts the reversed ones at s.', 'A small loop assigning arr[s + j] would do the same job.', 'Replacing a section of an array.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every value is copied out, each block is reversed once, and a fresh list of n nodes is built, so the array and the new nodes take O(n) memory.' },
  traceEdit({ k }, t, w, arr) {
    for (let s = 0; ; s += k) {
      const fits = s + k <= arr.length;
      t.emit('check', 10, fits ? `Block from index ${S(s)} to ${S(s + k - 1)} is complete, so it will be reversed.` : s < arr.length ? `Only ${S(arr.length - s)} value(s) remain from index ${S(s)}, fewer than k = ${S(k)}: they stay as they are.` : 'Every block has been handled.', w.viz({ head: w.head }), [['s', s], ['k', k]]);
      if (!fits) break;
      const part = arr.slice(s, s + k).reverse();
      t.emit('copy', 11, `The block reversed is [${part.join(', ')}].`, w.viz({ head: w.head }), [['part', [...part]]]);
      arr.splice(s, k, ...part);
      t.emit('write', 12, `Put it back at index ${S(s)}: arr is now [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    }
    return arr;
  },
});

function parseValsK(raw: Readonly<Record<string, string>>): Parsed<ValsK> {
  const values = parseValues(raw, 1);
  if (!values.ok) return values;
  const k = parseNumber(raw, 'k', 1, 10);
  if (!k.ok) return k;
  if (k.input > values.input.length) return err('k', `k is ${S(k.input)}, but the list has only ${S(values.input.length)} node(s); k must be between 1 and the number of nodes.`);
  return { ok: true, input: { values: values.input, k: k.input } };
}

export const llReverseKGroup: AlgorithmDef<ValsK, Out> = {
  id: 'll-reverse-k-group',
  title: 'Reverse a linked list in groups of k',
  source: credit(38, 'Reverse LL in group of given size K', 230, 'reverse-ll-in-group-of-given-size-k'),
  family: 'linked-list',
  catalogueIds: ['t0038'],
  optimalName: 'Relink each group in place behind a placeholder node',
  approaches: [kGroupBrute],
  fields: [
    { name: 'values', label: 'Node values', hint: VALUES_HINT },
    { name: 'k', label: 'Group size k', hint: 'How many nodes form one group: 1 up to the number of nodes.' },
  ],
  limits: '1–10 nodes, each 0 to 100, and 1 ≤ k ≤ the number of nodes. (The original allows up to 10^5 nodes; ten keeps every step visible.)',
  parse: parseValsK,
  run({ values, k }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const dummy = 50;
    w.add(dummy, 0, w.head);
    w.head = dummy;
    t.emit('dummy', 6, `A placeholder node is put in front of ${w.label(w.nextOf(dummy))}, so the first group is handled like every other.`, w.viz({ dummy }), [['dummy', w.label(dummy)]]);
    let groupPrev: number | null = dummy;
    t.emit('start', 7, 'groupPrev starts at the placeholder, the node just before the first group.', w.viz({ groupPrev }), [['groupPrev', w.label(groupPrev)]]);
    for (;;) {
      t.emit('loop', 8, 'Look for the next group of k nodes.', w.viz({ groupPrev }), [['groupPrev', w.label(groupPrev)]]);
      let kth: number | null = groupPrev;
      t.emit('start', 9, `kth starts at groupPrev, ${w.label(kth)}.`, w.viz({ groupPrev, kth }), [['kth', w.label(kth)]]);
      for (let i = 0; i < k && kth !== null; i++) {
        kth = w.nextOf(kth);
        t.emit('move', 10, kth !== null ? `Step ${S(i + 1)} of ${S(k)}: kth moves to ${w.label(kth)}.` : `Step ${S(i + 1)} of ${S(k)}: kth falls off the end, so this group is short.`, w.viz({ groupPrev, kth }), [['i', i], ['kth', w.label(kth)]]);
      }
      t.emit('check', 11, kth === null ? 'Fewer than k nodes remain, so they stay in order and the work is done.' : `kth is ${w.label(kth)}: a full group of ${S(k)} exists.`, w.viz({ groupPrev, kth }), [['kth', w.label(kth)]]);
      if (kth === null) break;
      const groupNext = w.nextOf(kth);
      t.emit('save', 12, `groupNext is ${w.label(groupNext)}, the first node after this group.`, w.viz({ groupPrev, kth, groupNext }), [['groupNext', w.label(groupNext)]]);
      let prev = groupNext;
      t.emit('start', 13, `prev starts at groupNext, so the group’s first node will end up pointing at ${w.label(groupNext)}.`, w.viz({ groupPrev, prev }), [['prev', w.label(prev)]]);
      let cur = w.nextOf(groupPrev);
      t.emit('start', 14, `cur starts on the group’s first node, ${w.label(cur)}.`, w.viz({ groupPrev, prev, cur }), [['cur', w.label(cur)]]);
      for (;;) {
        t.emit('check', 15, cur !== groupNext ? `cur is ${w.label(cur)}, still inside the group.` : 'cur has reached groupNext: every node of the group is reversed.', w.viz({ groupPrev, prev, cur, groupNext }), [['cur', w.label(cur)]]);
        if (cur === groupNext || cur === null) break;
        const next = w.nextOf(cur);
        t.emit('save', 16, `Remember next = ${w.label(next)} before the pointer of ${w.label(cur)} changes.`, w.viz({ prev, cur, next }), [['next', w.label(next)]]);
        const cn = w.get(cur);
        if (cn !== undefined) cn.next = prev;
        t.emit('link', 17, `${w.label(cur)} now points back to ${w.label(prev)}.`, w.viz({ prev, cur, next }), [['cur.next', w.label(prev)]]);
        prev = cur;
        t.emit('move', 18, `prev moves to ${w.label(prev)}.`, w.viz({ prev, cur, next }), [['prev', w.label(prev)]]);
        cur = next;
        t.emit('move', 19, `cur moves on to ${w.label(cur)}.`, w.viz({ prev, cur }), [['cur', w.label(cur)]]);
      }
      const first = w.nextOf(groupPrev);
      t.emit('save', 21, `first is ${w.label(first)}, which was the group’s first node and is now its last.`, w.viz({ groupPrev, first, kth }), [['first', w.label(first)]]);
      const gp = w.get(groupPrev);
      if (gp !== undefined) gp.next = kth;
      t.emit('link', 22, `groupPrev now points at ${w.label(kth)}, the new front of the reversed group.`, w.viz({ groupPrev, first, kth }), [['groupPrev.next', w.label(kth)]]);
      groupPrev = first;
      t.emit('move', 23, `groupPrev moves to ${w.label(first)}, just before the next group.`, w.viz({ groupPrev }), [['groupPrev', w.label(groupPrev)]]);
    }
    w.head = w.nextOf(dummy);
    t.emit('head', 25, `head is dummy.next, ${w.label(w.head)}.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 26);
  },
  oracle({ values, k }) {
    const out: number[] = [];
    let s = 0;
    for (; s + k <= values.length; s += k) for (let j = s + k - 1; j >= s; j--) out.push(values[j] ?? 0);
    for (; s < values.length; s++) out.push(values[s] ?? 0);
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'values, k',
    BUILD,
    `  const dummy = { val: 0, next: head };
  let groupPrev = dummy;
  while (true) {
    let kth = groupPrev;
    for (let i = 0; i < k && kth !== null; i++) kth = kth.next;
    if (kth === null) break;
    const groupNext = kth.next;
    let prev = groupNext;
    let cur = groupPrev.next;
    while (cur !== groupNext) {
      const next = cur.next;
      cur.next = prev;
      prev = cur;
      cur = next;
    }
    const first = groupPrev.next;
    groupPrev.next = kth;
    groupPrev = first;
  }
  head = dummy.next;`,
    READ,
  ),
  syntaxLines: [5, 20, 24, 29, 31],
  notes: [
    fnNote(kFnDoes, 'values and k'),
    ...buildNotes(2),
    N(6, 'Puts a placeholder node in front of the head.', 'The first group changes the head; with a node before it, every group is relinked the same way.', 'dummy.next is the real head; dummy.val is never read.', 'Without it, the first group would need its own code to update head.', 'Any list edit that may replace the head.'),
    N(7, 'Points groupPrev at the node just before the current group.', 'After a group is reversed, this node must be linked to the group’s new front.', 'groupPrev starts at the placeholder and later moves to the end of each reversed group.', 'Keeping the node before the group avoids searching for it again.', 'Reversing a section in the middle of a list.'),
    N(8, 'Repeats once per group until no full group is left.', 'The number of groups is not known in advance.', 'The break on line 11 ends the loop when fewer than k nodes remain.', 'An endless loop with one clear exit reads better than a complicated condition here.', 'Processing a list in chunks.'),
    N(9, 'Starts kth at groupPrev to look k nodes ahead.', 'The group’s last node must be found before reversing, to know the group is complete.', 'kth moves forward k times on the next line.', 'Checking the length first is what keeps a short last group untouched.', 'Looking ahead in a list.'),
    N(10, 'Steps kth forward up to k times, stopping early at the end of the list.', 'After k steps kth is the last node of a full group; if it falls off, the group is short.', 'The kth !== null test stops the walk safely when the list runs out.', 'Testing for null inside the loop avoids reading next of null.', 'Counting k nodes ahead.'),
    N(11, 'Stops when there is no full group left.', 'A leftover group shorter than k is kept in its original order.', 'kth is null only if the list ended within the k steps.', 'Breaking here leaves the tail exactly as it was.', 'Handling a short final chunk.'),
    N(12, 'Remembers the first node after the group.', 'The reversed group must end by pointing at it, and the walk stops when it is reached.', 'groupNext may be null when the group is at the very end.', 'Saving it before any pointer changes keeps it reachable.', 'Reversing a bounded section of a list.'),
    N(13, 'Starts prev at groupNext instead of null.', 'The group’s first node becomes its last and must point at the rest of the list.', 'The first reversed pointer then joins the group to what follows it.', 'Starting from null would cut the list after the group.', 'Reversing part of a list in place.'),
    N(14, 'Starts cur on the first node of the group.', 'Every node of the group has its pointer turned around, one at a time.', 'groupPrev.next is the group’s first node.', 'Walking from the front is the usual in-place reversal.', 'Reversing a list in place.'),
    N(15, 'Keeps reversing until cur reaches the node after the group.', 'Exactly the k nodes of the group must change.', 'The loop stops at groupNext, which may be null.', 'Stopping at groupNext rather than counting k again keeps the loop simple.', 'Reversing a bounded section.'),
    N(16, 'Saves the node after cur before its pointer is changed.', 'Once cur.next is overwritten the rest of the group would be lost.', 'next holds cur.next for the move on line 19.', 'This saved pointer is the heart of every in-place reversal.', 'Changing links while walking a list.'),
    N(17, 'Turns cur’s pointer around to point at prev.', 'This is the actual reversal of one link.', 'cur.next = prev makes cur point backwards.', 'Changing pointers reuses the existing nodes; no new nodes are made.', 'Reversing a list in place.'),
    N(18, 'Moves prev onto cur.', 'The next node must point at this one.', 'prev always holds the front of the part already reversed.', 'Updating prev before cur keeps the order of updates safe.', 'The three-pointer reversal.'),
    N(19, 'Moves cur on to the saved next node.', 'The walk continues with the rest of the group.', 'next was saved on line 16, before cur.next changed.', 'Using cur.next here would walk backwards into the reversed part.', 'The three-pointer reversal.'),
    N(21, 'Remembers the group’s old first node, which is now its last.', 'It is the node before the next group, so groupPrev will move there.', 'groupPrev.next still points at it, because that link has not changed yet.', 'Reading it before line 22 overwrites the link is essential.', 'Joining reversed sections together.'),
    N(22, 'Links the node before the group to the group’s new front.', 'kth, the old last node, is now the first node of the reversed group.', 'groupPrev.next = kth reconnects the list.', 'Without this the earlier part would still point at the old first node.', 'Reconnecting a reversed section.'),
    N(23, 'Moves groupPrev to the end of the reversed group.', 'That node sits just before the next group.', 'first was saved on line 21.', 'Moving to first, not kth, is what makes the next group start in the right place.', 'Chunked list processing.'),
    N(25, 'Takes the real head from after the placeholder.', 'The first group may have changed which node is first.', 'dummy.next is the new head.', 'Returning dummy itself would add a fake 0 in front.', 'Finishing any placeholder-node edit.'),
    ...readNotes(26),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each node is visited about twice, once while counting k ahead and once while its pointer is turned around; only a handful of pointers are kept.' },
  teaching: {
    statement: 'Given a singly linked list and a number k, reverse the nodes of every complete group of k consecutive nodes, from the head onwards. If fewer than k nodes are left at the end, leave them in their order. Change the links, not the values.',
    inputFormat: 'The node values from head to tail (1 to 10 of them, each 0 to 100) and k, from 1 up to the number of nodes.',
    outputFormat: 'The values of the list after the groups are reversed, head first.',
    intuition: 'It is the ordinary list reversal, done on one window of k nodes at a time. Before reversing, look k nodes ahead to make sure the window is full, and keep a hold on the node before the window and the node after it so the reversed piece can be joined back in.',
    bruteForce: 'Copy the values into an array, reverse each full block of k entries, and build a new list. O(n) time but O(n) extra memory, and it rebuilds nodes rather than relinking them.',
    optimal: 'Use a placeholder before the head. For each group, find its k-th node; if missing, stop. Reverse the group with prev starting at the node after the group, then link the node before the group to the new front and move on. O(n) time, O(1) extra memory.',
    edgeCases: ['k = 1: every group has one node, so the list is unchanged.', 'k equal to the length: the whole list is reversed.', 'Length not a multiple of k: the last few nodes stay in order.', 'A single node with k = 1.'],
    mistakes: ['Reversing the short leftover group too.', 'Starting prev at null, which cuts the list after the first group.', 'Forgetting to relink the node before the group, so the head never changes.'],
    hints: ['How do you know a group is complete before you start reversing it?', 'Which two nodes outside the group must you keep hold of?', 'After reversing, where does the group’s old first node end up?'],
    interview: 'Reuse the plain reversal, describe the placeholder node, and say how the leftover is handled before writing code. Mention the recursive version (O(n / k) stack) and that the in-place loop needs O(1) memory.',
  },
  examples: [
    { name: 'Groups of three with a leftover', raw: { values: '10, 20, 30, 40, 50, 60, 70', k: '3' }, why: 'Two full groups are reversed; the last node 70 is a short group and stays.' },
    { name: 'Exact multiple', raw: { values: '2, 4, 6, 8', k: '2' }, why: 'Two full pairs, each swapped, and nothing left over.' },
    { name: 'k equals the length', raw: { values: '7, 3, 9, 4', k: '4' }, why: 'One group covers the list, so the whole list is reversed.' },
    { name: 'k = 1', raw: { values: '5, 8, 2', k: '1' }, why: 'Groups of one change nothing.' },
    { name: 'Single node', raw: { values: '42', k: '1' }, why: 'The smallest case: one node, one group.' },
  ],
  generate(rand) {
    const values = genValues(rand, 1);
    return { values: values.join(', '), k: S(randInt(rand, 1, values.length)) };
  },
};

// ───────────────────────────── 231 Rotate right by k ─────────────────────────────

const rotDoes = 'returns the list rotated k places to the right';

function parseRotate(raw: Readonly<Record<string, string>>): Parsed<ValsK> {
  const values = parseValues(raw, 0);
  if (!values.ok) return values;
  const k = parseNumber(raw, 'k', 0, 50);
  if (!k.ok) return k;
  return { ok: true, input: { values: values.input, k: k.input } };
}

const rotBrute: Approach<ValsK, Out> = {
  key: 'brute',
  name: 'Move the last node to the front, k % n times',
  idea: 'One rotation to the right takes the last node and puts it in front of the head. Do that k % n times, each time walking to the node before the tail. Correct, but every single rotation is a full walk, so the work is about n × (k % n).',
  listing: solveFn(
    'values, k',
    BUILD,
    `  if (head !== null && head.next !== null) {
    let n = 0;
    for (let cur = head; cur !== null; cur = cur.next) n++;
    for (let r = 0; r < k % n; r++) {
      let before = head;
      while (before.next.next !== null) before = before.next;
      const last = before.next;
      before.next = null;
      last.next = head;
      head = last;
    }
  }`,
    READ,
  ),
  syntaxLines: [5, 16, 17, 21, 23],
  notes: [
    fnNote(rotDoes, 'values and k'),
    ...buildNotes(2),
    N(6, 'Skips the work for an empty list or a single node.', 'Rotating zero or one node always gives the same list back.', 'head.next !== null means there are at least two nodes to move around.', 'The guard also keeps before.next.next safe on line 11.', 'Guarding pointer code against tiny lists.'),
    N(7, 'Starts a node counter at zero.', 'Rotating n times brings the list back to where it started, so only k % n rotations matter.', 'n is filled in by the walk on the next line.', 'Without n, a huge k would mean a huge number of useless rotations.', 'Reducing a repeated operation with a modulus.'),
    N(8, 'Counts the nodes with one full walk.', 'n is needed to work out k % n.', 'Each node adds 1 to n; the walk ends at null.', 'A separate counting pass is cheap compared with the rotations that follow.', 'Measuring the length of a list.'),
    N(9, 'Repeats one single rotation k % n times.', 'k full rotations equal k % n of them, because n rotations change nothing.', 'r counts the rotations done so far.', 'Each rotation here costs a full walk; the optimal version does them all at once.', 'Repeating a simple step instead of finding a formula.'),
    N(10, 'Starts before on the head to find the node before the tail.', 'The tail will be cut off, so the node just before it must become the new tail.', 'before moves forward on the next line.', 'A singly linked list cannot step back from the tail, so the walk starts at the front.', 'Finding the second-to-last node.'),
    N(11, 'Moves before forward until the node after it is the tail.', 'before.next.next === null means before.next is the last node.', 'Looking two nodes ahead stops one node earlier than the tail.', 'Keeping a trailing pointer would work too; looking ahead keeps one variable.', 'Stopping one node before the end.'),
    N(12, 'Takes hold of the last node.', 'This node moves to the front in this rotation.', 'last is before.next.', 'Naming it keeps the next three lines readable.', 'Detaching the tail of a list.'),
    N(13, 'Cuts the last node off the end.', 'before becomes the new tail, so it must end the list.', 'before.next = null drops the link to the old tail.', 'Cutting first avoids briefly making a loop.', 'Removing the tail.'),
    N(14, 'Points the old tail at the current head.', 'The moved node goes in front of everything else.', 'last.next = head links it to the old first node.', 'Reusing the node keeps memory at O(1).', 'Inserting at the head.'),
    N(15, 'Makes the moved node the new head.', 'After one right rotation the old tail is first.', 'head = last updates the start of the list.', 'Forgetting this line would leave the moved node unreachable.', 'Updating the head after an insert.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O(n × (k % n))', space: 'O(1)', reason: 'Each of the k % n rotations walks almost the whole list to find the node before the tail; only a few pointers are kept.' },
  run({ values, k }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const ok = w.head !== null && w.nextOf(w.head) !== null;
    t.emit('check', 6, ok ? 'The list has at least two nodes, so rotating can change it.' : 'The list has fewer than two nodes, so any rotation gives it back unchanged.', w.viz({ head: w.head }), [['k', k]]);
    if (ok) {
      let n = 0;
      t.emit('start', 7, 'n starts at 0; the nodes are counted next.', w.viz({ head: w.head }), [['n', 0]]);
      for (let cur = w.head; cur !== null; cur = w.nextOf(cur)) {
        n++;
        t.emit('count', 8, `Count ${w.label(cur)}: n is now ${S(n)}.`, w.viz({ cur }), [['n', n]]);
      }
      for (let r = 0; ; r++) {
        t.emit('check', 9, r < k % n ? `Rotation ${S(r + 1)} of k % n = ${S(k)} % ${S(n)} = ${S(k % n)}.` : `All k % n = ${S(k % n)} rotation(s) are done.`, w.viz({ head: w.head }), [['r', r]]);
        if (r >= k % n) break;
        let before = w.head;
        t.emit('start', 10, `before starts on the head, ${w.label(before)}.`, w.viz({ before }), [['before', w.label(before)]]);
        while (w.nextOf(w.nextOf(before)) !== null) {
          before = w.nextOf(before);
          t.emit('move', 11, `before moves to ${w.label(before)}.`, w.viz({ before }), [['before', w.label(before)]]);
        }
        t.emit('check', 11, `${w.label(before)} is the node just before the tail.`, w.viz({ before }), [['before', w.label(before)]]);
        const last = w.nextOf(before);
        t.emit('save', 12, `last is the tail, ${w.label(last)}.`, w.viz({ before, last }), [['last', w.label(last)]]);
        const bn = w.get(before);
        if (bn !== undefined) bn.next = null;
        t.emit('cut', 13, `${w.label(before)} now ends the list; the tail is detached.`, w.viz({ before, last }), [['before.next', 'null']]);
        const ln = w.get(last);
        if (ln !== undefined) ln.next = w.head;
        t.emit('link', 14, `${w.label(last)} now points at the head, ${w.label(w.head)}.`, w.viz({ head: w.head, last }), [['last.next', w.label(w.head)]]);
        w.head = last;
        t.emit('head', 15, `head is now ${w.label(last)}: one rotation done.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
      }
    }
    return traceRead(t, w, 18);
  },
};

export const llRotate: AlgorithmDef<ValsK, Out> = {
  id: 'll-rotate',
  title: 'Rotate a linked list to the right by k places',
  source: credit(149, 'Rotate a LL', 231, 'rotate-a-ll'),
  family: 'linked-list',
  catalogueIds: ['t0149'],
  optimalName: 'Close the list into a ring, then cut it at the right place',
  approaches: [rotBrute],
  fields: [
    { name: 'values', label: 'Node values', hint: 'Node values from head to tail, 0 to 100, commas between. 0 to 10 of them.' },
    { name: 'k', label: 'Places to rotate (k)', hint: 'How many places to rotate to the right, 0 to 50. It may be larger than the number of nodes.' },
  ],
  limits: '0–10 nodes, each 0 to 100, and k from 0 to 50. (The original allows 10^5 nodes and k up to 5 × 10^5; small sizes keep every step visible.)',
  parse: parseRotate,
  run({ values, k }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const go = w.head !== null && k > 0;
    t.emit('check', 6, go ? `The list is not empty and k = ${S(k)} > 0, so there may be work to do.` : w.head === null ? 'The list is empty, so there is nothing to rotate.' : 'k is 0, so the list stays as it is.', w.viz({ head: w.head }), [['k', k]]);
    if (go) {
      let n = 1;
      t.emit('start', 7, 'n starts at 1, counting the head.', w.viz({ head: w.head }), [['n', 1]]);
      let tail = w.head;
      t.emit('start', 8, `tail starts on the head, ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
      for (;;) {
        t.emit('check', 9, w.nextOf(tail) !== null ? `${w.label(tail)} has a next node, so the tail is further on.` : `${w.label(tail)} has no next node: it is the tail, and n = ${S(n)}.`, w.viz({ tail }), [['tail', w.label(tail)], ['n', n]]);
        if (w.nextOf(tail) === null) break;
        tail = w.nextOf(tail);
        t.emit('move', 10, `tail moves to ${w.label(tail)}.`, w.viz({ tail }), [['tail', w.label(tail)]]);
        n++;
        t.emit('count', 11, `n becomes ${S(n)}.`, w.viz({ tail }), [['n', n]]);
      }
      const steps = k % n;
      t.emit('mod', 13, `steps = ${S(k)} % ${S(n)} = ${S(steps)}: rotating ${S(n)} places changes nothing, so only the remainder counts.`, w.viz({ tail }), [['steps', steps]]);
      t.emit('check', 14, steps > 0 ? `steps is ${S(steps)}, so the last ${S(steps)} node(s) move to the front.` : 'steps is 0: the rotation brings the list back to where it started.', w.viz({ tail }), [['steps', steps]]);
      if (steps > 0) {
        let newTail = w.head;
        t.emit('start', 15, `newTail starts on the head; it must reach node ${S(n - steps)} of ${S(n)}.`, w.viz({ tail, newTail }), [['newTail', w.label(newTail)]]);
        for (let i = 1; i < n - steps; i++) {
          newTail = w.nextOf(newTail);
          t.emit('move', 16, `i = ${S(i)}: newTail moves to ${w.label(newTail)}.`, w.viz({ tail, newTail }), [['i', i], ['newTail', w.label(newTail)]]);
        }
        if (n - steps === 1) t.emit('check', 16, 'n − steps is 1, so newTail stays on the head.', w.viz({ tail, newTail }), [['newTail', w.label(newTail)]]);
        const tn = w.get(tail);
        if (tn !== undefined) tn.next = w.head;
        t.emit('link', 17, `The tail ${w.label(tail)} now points at the head: the list is briefly a ring.`, w.viz({ tail, newTail }), [['tail.next', w.label(w.head)]]);
        w.head = w.nextOf(newTail);
        t.emit('head', 18, `The new head is the node after newTail, ${w.label(w.head)}.`, w.viz({ head: w.head, newTail }), [['head', w.label(w.head)]]);
        const nt = w.get(newTail);
        if (nt !== undefined) nt.next = null;
        t.emit('cut', 19, `${w.label(newTail)} now ends the list, breaking the ring.`, w.viz({ head: w.head, newTail }), [['newTail.next', 'null']]);
      }
    }
    return traceRead(t, w, 22);
  },
  oracle({ values, k }) {
    const n = values.length;
    if (n === 0) return [];
    return values.map((_, i) => values[(i - (k % n) + n) % n] ?? 0);
  },
  format: fmtList,
  listing: solveFn(
    'values, k',
    BUILD,
    `  if (head !== null && k > 0) {
    let n = 1;
    let tail = head;
    while (tail.next !== null) {
      tail = tail.next;
      n++;
    }
    const steps = k % n;
    if (steps > 0) {
      let newTail = head;
      for (let i = 1; i < n - steps; i++) newTail = newTail.next;
      tail.next = head;
      head = newTail.next;
      newTail.next = null;
    }
  }`,
    READ,
  ),
  syntaxLines: [5, 12, 20, 21, 25, 27],
  notes: [
    fnNote(rotDoes, 'values and k'),
    ...buildNotes(2),
    N(6, 'Only works on a non-empty list with a positive k.', 'An empty list or k = 0 gives the list back unchanged.', 'Both tests must pass before any pointer is touched.', 'Checking early keeps tail.next from being read on a null head.', 'Guarding list code against trivial inputs.'),
    N(7, 'Starts the node count at 1 for the head.', 'The length n is needed to reduce k and to find the cut point.', 'The walk below adds one for every node after the head.', 'Starting at 1 lets the same walk also stop on the tail.', 'Measuring a list while finding its end.'),
    N(8, 'Starts tail on the head to find the last node.', 'The last node will be joined to the head to make a ring.', 'tail moves forward in the loop below.', 'One walk finds both the length and the tail.', 'Finding the tail of a list.'),
    N(9, 'Walks while there is another node after tail.', 'The loop stops on the last node, the one with next === null.', 'Looking at tail.next stops on the tail itself, not after it.', 'Stopping on the node keeps a reference to it for line 17.', 'Reaching the last node.'),
    N(10, 'Moves tail one node forward.', 'tail must end on the last node.', 'tail = tail.next follows the pointer.', 'Nothing simpler steps through a list.', 'Advancing a pointer.'),
    N(11, 'Counts the node tail just moved onto.', 'n must equal the number of nodes when the loop ends.', 'n++ once per move, plus the 1 the head started with.', 'Counting in the same walk saves a second pass.', 'Counting during a walk.'),
    N(13, 'Reduces k to the rotations that actually matter.', 'Rotating by n puts every node back where it was, so only k % n counts.', '% gives the remainder, between 0 and n − 1.', 'Without it, a k bigger than n would walk past the end.', 'Any cyclic shift.'),
    N(14, 'Does nothing more when the remainder is 0.', 'A rotation by a whole number of laps leaves the list unchanged.', 'steps > 0 means some nodes really move.', 'Skipping avoids making a ring and cutting it in the same place.', 'Handling the no-op case of a rotation.'),
    N(15, 'Starts newTail on the head to find where to cut.', 'After rotating, node n − steps (counting from 1) becomes the last node.', 'newTail moves forward on the next line.', 'Counting from the front works because the length is now known.', 'Locating the k-th node from the end.'),
    N(16, 'Moves newTail to node number n − steps.', 'The steps nodes after it are the ones that move to the front.', 'Starting at i = 1 on the head, the loop makes n − steps − 1 moves.', 'A slow and fast pointer pair could find it without n, but n is already known.', 'Walking to a computed position.'),
    N(17, 'Joins the tail to the head, closing the list into a ring.', 'In a ring, rotating is just choosing a different starting node.', 'tail.next = head replaces the null at the end.', 'Making a ring avoids moving nodes one at a time.', 'Turning a list into a cycle on purpose.'),
    N(18, 'Makes the node after newTail the new head.', 'That node is the first of the steps nodes that rotate to the front.', 'head = newTail.next picks it from the ring.', 'Reading newTail.next before cutting it is required.', 'Choosing a new start in a circular list.'),
    N(19, 'Cuts the ring after newTail.', 'newTail is the new last node, so it must point at null.', 'newTail.next = null opens the ring again.', 'Forgetting this leaves a loop and the output never ends.', 'Breaking a cycle.'),
    ...readNotes(22),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One walk finds the length and the tail, a second partial walk finds the cut point, and three pointer changes finish it; only a few pointers are kept.' },
  teaching: {
    statement: 'Given a singly linked list and a whole number k, rotate the list to the right by k places: each rotation moves the last node to the front. k may be larger than the number of nodes. Return the rotated list.',
    inputFormat: 'The node values from head to tail (0 to 10 of them, each 0 to 100) and k, from 0 to 50.',
    outputFormat: 'The values of the rotated list, head first.',
    intuition: 'Rotating by the list length changes nothing, so only k % n matters. If you join the tail to the head, the list becomes a ring, and rotating is just choosing where to cut the ring open again.',
    bruteForce: 'Count the nodes, then repeat k % n times: walk to the node before the tail, detach the tail and put it in front of the head. O(n × (k % n)) time and O(1) memory.',
    optimal: 'Walk once to find the tail and the length n. Let steps = k % n; if it is 0, stop. Walk to node n − steps, join the tail to the head, make the next node the head, and cut after node n − steps. O(n) time, O(1) memory.',
    edgeCases: ['An empty list or a single node: the result is the same list.', 'k = 0 or k a multiple of the length: nothing moves.', 'k larger than the length: only k % n places count.'],
    mistakes: ['Not reducing k with % n, so a large k walks off the end or wastes time.', 'Forgetting to set the new tail’s next to null, leaving a loop.', 'Counting to n − steps off by one and cutting at the wrong node.'],
    hints: ['What does rotating by exactly n places do?', 'After the rotation, which node is last? Can you name it by its position?', 'What if the tail pointed at the head for a moment?'],
    interview: 'State the k % n reduction first, then the ring-and-cut idea, then handle empty lists and k = 0. Note that a left rotation is a right rotation by n − k.',
  },
  examples: [
    { name: 'Two places', raw: { values: '11, 22, 33, 44, 55', k: '2' }, why: 'The last two nodes, 44 and 55, move to the front.' },
    { name: 'k larger than the length', raw: { values: '1, 2, 3', k: '7' }, why: '7 % 3 = 1, so this is the same as rotating once.' },
    { name: 'Whole laps', raw: { values: '9, 8, 7, 6', k: '8' }, why: '8 is two full laps of 4, so the list comes back unchanged.' },
    { name: 'Empty list', raw: { values: '', k: '3' }, why: 'There is nothing to rotate.' },
    { name: 'Single node', raw: { values: '30', k: '5' }, why: 'One node rotated any number of times is still itself.' },
  ],
  generate(rand) {
    const values = rand() < 0.1 ? [] : genValues(rand, 1);
    const k = rand() < 0.15 ? 0 : randInt(rand, 1, rand() < 0.5 ? 12 : 50);
    return { values: values.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 232 Merge two sorted lists ─────────────────────────────

interface Two {
  readonly a: number[];
  readonly b: number[];
}

/** Builds the list `list` from the array `arr` (4 lines, the last a brace). */
const buildAs = (arr: string, list: string): string => `  let ${list} = null;
  for (let i = ${arr}.length - 1; i >= 0; i--) {
    ${list} = { val: ${arr}[i], next: ${list} };
  }`;

function buildAsNotes(at: number, arr: string, list: string, role: string): LineNote[] {
  return [
    N(at, `Starts ${list}, the ${role}, as empty.`, `Nodes are added in front of ${list} one by one, so it must start as null.`, 'null is the usual marker for "no node" at the end of a list.', 'Starting from null avoids a special case for the first node created.', 'Building any linked structure from scratch.'),
    N(at + 1, `Walks the values of ${arr} from the last one back to the first.`, `Each new node goes in front, so building from the back leaves ${arr}[0] first.`, `i counts down from ${arr}.length − 1 to 0; an empty array skips the loop.`, 'Building forwards also works but needs a tail pointer to append at the end.', 'Turning an array into a linked list.'),
    N(at + 2, `Creates a node for ${arr}[i] in front of the nodes built so far.`, `The new node points at the rest of ${list} and becomes its first node.`, 'An object literal { val, next } is the node; the variable then refers to it.', 'A class ListNode would work the same; a plain object is enough here.', 'Pushing onto the front of a list or a stack.'),
  ];
}

/** The steps of `buildAs`; node ids run from `base`, and the new list's first id is returned. */
function traceBuildAs(t: Tracer, w: World, arr: ReadonlyArray<number>, at: number, base: number, list: string): number | null {
  let head: number | null = null;
  t.emit('start', at, `${list} starts as null; ${S(arr.length)} value(s) will become its nodes.`, w.viz({ [list]: null }), [[list, 'null']]);
  for (let i = arr.length - 1; ; i--) {
    t.emit('check', at + 1, i >= 0 ? `i = ${S(i)}: the next value to turn into a node is ${S(arr[i])}.` : `i = -1: every value of ${list} now has its node.`, w.viz({ [list]: head }), [['i', i]]);
    if (i < 0) break;
    w.add(base + i, arr[i] ?? 0, head);
    head = base + i;
    t.emit('create', at + 2, `New ${w.label(head)} points at ${w.label(w.nextOf(head))} and becomes the front of ${list}.`, w.viz({ [list]: head }), [['i', i], [list, w.label(head)]]);
  }
  return head;
}

function parseSorted(raw: Readonly<Record<string, string>>, field: string): Parsed<number[]> {
  const v = intList(raw[field], field, { min: 0, max: 8, lo: 0, hi: 100 });
  if (!v.ok) return v;
  for (let i = 1; i < v.input.length; i++)
    if ((v.input[i] ?? 0) < (v.input[i - 1] ?? 0)) return err(field, `The list must be sorted: ${S(v.input[i])} comes after ${S(v.input[i - 1])}.`);
  return v;
}

function genSorted(rand: () => number, min: number, max: number): number[] {
  const hi = rand() < 0.4 ? 8 : 100;
  return Array.from({ length: randInt(rand, min, max) }, () => randInt(rand, 0, hi)).sort((x, y) => x - y);
}

const sortedHint = 'Node values from head to tail in non-decreasing order, 0 to 100, commas between. 0 to 8 of them.';
const mergeDoes = 'returns one sorted list made from the nodes of two sorted lists';

const mergeBrute: Approach<Two, Out> = {
  key: 'brute',
  name: 'Pour both lists into an array, sort it, build a new list',
  idea: 'Ignore that the inputs are already sorted: copy every value of both lists into one array, sort the array, and build a fresh list from it. Correct, but sorting costs O((n + m) log(n + m)) and the array and new nodes cost O(n + m) memory.',
  listing: solveFn(
    'a, b',
    buildAs('a', 'l1'),
    buildAs('b', 'l2'),
    `  const arr = [];
  for (let cur = l1; cur !== null; cur = cur.next) arr.push(cur.val);
  for (let cur = l2; cur !== null; cur = cur.next) arr.push(cur.val);
  arr.sort((x, y) => x - y);
  let head = null;
  for (let i = arr.length - 1; i >= 0; i--) {
    head = { val: arr[i], next: head };
  }`,
    READ,
  ),
  syntaxLines: [5, 9, 17, 21, 23],
  notes: [
    fnNote(mergeDoes, 'a and b, the two sorted value arrays'),
    ...buildAsNotes(2, 'a', 'l1', 'first sorted list'),
    ...buildAsNotes(6, 'b', 'l2', 'second sorted list'),
    N(10, 'Starts an empty array for every value of both lists.', 'The brute force sorts values in an array instead of moving nodes.', 'An array literal that grows as both lists are walked.', 'This array is the O(n + m) memory the merge avoids.', 'Converting linked data to an array.'),
    N(11, 'Copies every value of the first list into the array.', 'All values must be in one place before sorting.', 'cur follows next pointers and push appends each value.', 'One-line loops keep the copying short.', 'Collecting values from a list.'),
    N(12, 'Copies every value of the second list after them.', 'The order inside the array does not matter, because it is sorted next.', 'The same walk as the line above, on l2.', 'Appending is enough; no merging logic is needed here.', 'Collecting values from a list.'),
    N(13, 'Sorts all the values in increasing order.', 'The answer must be in non-decreasing order.', 'The comparison x - y sorts numbers by value, not as text.', 'Without the comparator, JavaScript would sort 10 before 9.', 'Sorting numbers in JavaScript.'),
    N(14, 'Starts the answer list as empty.', 'A fresh list is built from the sorted array.', 'head is null until the first node is created.', 'Building new nodes is simpler here but uses extra memory.', 'Building a list from an array.'),
    N(15, 'Walks the sorted array from the back to the front.', 'Each new node goes in front, so the smallest value ends up first.', 'i counts down from arr.length − 1 to 0.', 'Building backwards needs no tail pointer.', 'Turning an array into a linked list.'),
    N(16, 'Creates a node for arr[i] in front of the answer so far.', 'Each node points at the part already built behind it.', 'An object literal { val, next }; head then refers to it.', 'Reusing the input nodes is what the merge approach does instead.', 'Pushing onto the front of a list.'),
    ...readNotes(18),
  ],
  complexity: { time: 'O((n + m) log(n + m))', space: 'O(n + m)', reason: 'Sorting the combined array dominates, and the array plus the n + m new nodes take linear extra memory.' },
  run({ a, b }, t) {
    const w = new World();
    const l1 = traceBuildAs(t, w, a, 2, 0, 'l1');
    w.head = l1;
    const l2 = traceBuildAs(t, w, b, 6, 20, 'l2');
    const arr: number[] = [];
    t.emit('array', 10, 'arr starts empty; the values of both lists go into it.', w.viz({ l1, l2 }), [['arr', []]]);
    for (let cur = l1; cur !== null; cur = w.nextOf(cur)) {
      arr.push(w.val(cur));
      t.emit('copy', 11, `Copy ${S(w.val(cur))} from l1; arr is [${arr.join(', ')}].`, w.viz({ l1, l2, cur }), [['arr', [...arr]]]);
    }
    if (l1 === null) t.emit('check', 11, 'l1 is empty, so it adds nothing to arr.', w.viz({ l1, l2 }), [['arr', [...arr]]]);
    for (let cur = l2; cur !== null; cur = w.nextOf(cur)) {
      arr.push(w.val(cur));
      t.emit('copy', 12, `Copy ${S(w.val(cur))} from l2; arr is [${arr.join(', ')}].`, w.viz({ l1, l2, cur }), [['arr', [...arr]]]);
    }
    if (l2 === null) t.emit('check', 12, 'l2 is empty, so it adds nothing to arr.', w.viz({ l1, l2 }), [['arr', [...arr]]]);
    arr.sort((x, y) => x - y);
    t.emit('sort', 13, `Sort the values: arr is [${arr.join(', ')}].`, w.viz({ l1, l2 }), [['arr', [...arr]]]);
    w.head = null;
    t.emit('start', 14, 'The answer list starts empty; fresh nodes will be built from arr.', w.viz({ head: null }), [['head', 'null']]);
    for (let i = arr.length - 1; ; i--) {
      t.emit('check', 15, i >= 0 ? `i = ${S(i)}: build a node for ${S(arr[i])}.` : 'i = -1: the sorted list is complete.', w.viz({ head: w.head }), [['i', i]]);
      if (i < 0) break;
      w.add(60 + i, arr[i] ?? 0, w.head);
      w.head = 60 + i;
      t.emit('create', 16, `Fresh ${w.label(w.head)} goes in front and becomes the head.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    }
    return traceRead(t, w, 18);
  },
};

export const llMergeSorted: AlgorithmDef<Two, Out> = {
  id: 'll-merge-sorted',
  title: 'Merge two sorted linked lists',
  source: credit(65, 'Merge two Sorted Lists', 232, 'merge-sorted-lists-'),
  family: 'linked-list',
  catalogueIds: ['t0065'],
  optimalName: 'Splice the smaller front node each time, behind a placeholder',
  approaches: [mergeBrute],
  fields: [
    { name: 'a', label: 'First sorted list', hint: sortedHint },
    { name: 'b', label: 'Second sorted list', hint: sortedHint },
  ],
  limits: '0–8 nodes per list, each 0 to 100, each list in non-decreasing order. (The original allows 5 × 10^4 nodes per list and negative values; small sizes keep every step visible.)',
  parse(raw) {
    const a = parseSorted(raw, 'a');
    if (!a.ok) return a;
    const b = parseSorted(raw, 'b');
    if (!b.ok) return b;
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  run({ a, b }, t) {
    const w = new World();
    let l1 = traceBuildAs(t, w, a, 2, 0, 'l1');
    w.head = l1;
    let l2 = traceBuildAs(t, w, b, 6, 20, 'l2');
    const dummy = 40;
    w.add(dummy, 0, null);
    w.head = dummy;
    t.emit('dummy', 10, 'A placeholder node is made; the merged list will hang off its next pointer.', w.viz({ dummy, l1, l2 }), [['dummy', w.label(dummy)]]);
    let tail = dummy;
    t.emit('start', 11, 'tail starts at the placeholder, the end of the (still empty) merged list.', w.viz({ tail, l1, l2 }), [['tail', w.label(tail)]]);
    const link = (to: number | null): void => {
      const tn = w.get(tail);
      if (tn !== undefined) tn.next = to;
    };
    for (;;) {
      const both = l1 !== null && l2 !== null;
      t.emit('check', 12, both ? `Both lists still have nodes: l1 is ${w.label(l1)}, l2 is ${w.label(l2)}.` : 'One list is used up, so the comparing stops.', w.viz({ tail, l1, l2 }), [['l1', w.label(l1)], ['l2', w.label(l2)]]);
      if (!both) break;
      const takeL1 = w.val(l1) <= w.val(l2);
      t.emit('compare', 13, takeL1 ? `${S(w.val(l1))} ≤ ${S(w.val(l2))}, so l1’s node comes next.` : `${S(w.val(l1))} > ${S(w.val(l2))}, so l2’s node comes next.`, w.viz({ tail, l1, l2 }), [['l1.val', w.val(l1)], ['l2.val', w.val(l2)]]);
      if (takeL1) {
        link(l1);
        t.emit('link', 14, `tail now points at ${w.label(l1)} from l1.`, w.viz({ tail, l1, l2 }), [['tail.next', w.label(l1)]]);
        l1 = w.nextOf(l1);
        t.emit('move', 15, `l1 moves on to ${w.label(l1)}.`, w.viz({ tail, l1, l2 }), [['l1', w.label(l1)]]);
      } else {
        link(l2);
        t.emit('link', 17, `tail now points at ${w.label(l2)} from l2.`, w.viz({ tail, l1, l2 }), [['tail.next', w.label(l2)]]);
        l2 = w.nextOf(l2);
        t.emit('move', 18, `l2 moves on to ${w.label(l2)}.`, w.viz({ tail, l1, l2 }), [['l2', w.label(l2)]]);
      }
      tail = w.nextOf(tail) ?? tail;
      t.emit('move', 20, `tail moves onto the node just added, ${w.label(tail)}.`, w.viz({ tail, l1, l2 }), [['tail', w.label(tail)]]);
    }
    const rest = l1 !== null ? l1 : l2;
    link(rest);
    t.emit('link', 22, rest === null ? 'Both lists are used up, so the merged list ends here.' : `The rest of ${l1 !== null ? 'l1' : 'l2'}, from ${w.label(rest)}, is already sorted and is attached as it is.`, w.viz({ tail, l1, l2 }), [['tail.next', w.label(rest)]]);
    w.head = w.nextOf(dummy);
    t.emit('head', 23, `head is dummy.next, ${w.label(w.head)}, the smallest value.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 24);
  },
  oracle({ a, b }) {
    const out: number[] = [];
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
      if (j >= b.length || (i < a.length && (a[i] ?? 0) <= (b[j] ?? 0))) out.push(a[i++] ?? 0);
      else out.push(b[j++] ?? 0);
    }
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'a, b',
    buildAs('a', 'l1'),
    buildAs('b', 'l2'),
    `  const dummy = { val: 0, next: null };
  let tail = dummy;
  while (l1 !== null && l2 !== null) {
    if (l1.val <= l2.val) {
      tail.next = l1;
      l1 = l1.next;
    } else {
      tail.next = l2;
      l2 = l2.next;
    }
    tail = tail.next;
  }
  tail.next = l1 !== null ? l1 : l2;
  const head = dummy.next;`,
    READ,
  ),
  syntaxLines: [5, 9, 16, 19, 21, 27, 29],
  notes: [
    fnNote(mergeDoes, 'a and b, the two sorted value arrays'),
    ...buildAsNotes(2, 'a', 'l1', 'first sorted list'),
    ...buildAsNotes(6, 'b', 'l2', 'second sorted list'),
    N(10, 'Creates a placeholder node in front of the merged list.', 'The first node is then attached the same way as every later one.', 'dummy.val is never read; dummy.next will be the real head.', 'Without it, choosing the head would need its own comparison.', 'Building a list by appending at the tail.'),
    N(11, 'Points tail at the last node of the merged list so far.', 'Each chosen node is attached after tail.', 'tail starts on the placeholder and follows each new node.', 'Walking to the end for every append would cost O(n) each time.', 'Appending in O(1) with a tail pointer.'),
    N(12, 'Keeps choosing while both lists still have nodes.', 'Only when both have a front node is there a comparison to make.', 'The loop ends as soon as either l1 or l2 is null.', 'The leftovers are handled in one step after the loop.', 'Merging two sorted sequences.'),
    N(13, 'Compares the two front values.', 'The smaller front value is the smallest value not yet placed.', 'Using <= takes l1 first on ties, which keeps equal values in their original order.', 'Either choice on a tie gives a sorted answer; <= also makes the merge stable.', 'The merge step of merge sort.'),
    N(14, 'Attaches l1’s front node to the merged list.', 'It holds the smaller value, so it comes next.', 'tail.next = l1 reuses the existing node; nothing is copied.', 'Relinking nodes keeps the extra memory at O(1).', 'Splicing a node into another list.'),
    N(15, 'Moves l1 on to its next node.', 'The node just attached is now part of the merged list.', 'l1 = l1.next may become null when l1 runs out.', 'Advancing the input pointer is safe because the old node is already linked.', 'Advancing a pointer.'),
    N(17, 'Attaches l2’s front node to the merged list.', 'Its value is smaller than l1’s front, so it comes next.', 'tail.next = l2 reuses the node from the second list.', 'The same relinking as for l1, on the other list.', 'Splicing a node into another list.'),
    N(18, 'Moves l2 on to its next node.', 'Its old front node now belongs to the merged list.', 'l2 = l2.next may become null when l2 runs out.', 'Same step as for l1.', 'Advancing a pointer.'),
    N(20, 'Moves tail onto the node just attached.', 'The next chosen node must go after this one.', 'tail.next is the node set a moment ago.', 'Keeping tail current avoids walking the merged list again.', 'Appending in O(1) with a tail pointer.'),
    N(22, 'Attaches whatever is left of the unfinished list.', 'The leftover is already sorted and every value in it is at least as big as the last one placed.', 'At most one of l1 and l2 is non-null here; if both are null, null is attached.', 'One link finishes the job instead of a loop over the leftover nodes.', 'Finishing any two-way merge.'),
    N(23, 'Takes the real head from after the placeholder.', 'The placeholder was only there to make appending uniform.', 'dummy.next is the smallest node, or null when both lists were empty.', 'Returning dummy itself would add a fake 0 in front.', 'Finishing a placeholder-node construction.'),
    ...readNotes(24),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Every comparison places one node, so there are at most n + m steps, and the existing nodes are relinked rather than copied.' },
  teaching: {
    statement: 'Two singly linked lists are each sorted in non-decreasing order. Join them into one sorted list made from their nodes and return its head.',
    inputFormat: 'Two lists of node values, each in non-decreasing order, 0 to 8 values each, every value 0 to 100. Either list may be empty.',
    outputFormat: 'The values of the merged list, head first, in non-decreasing order.',
    intuition: 'The smallest value overall must be the front of one of the two lists. Take it, move that list on, and repeat: each step needs just one comparison of the two front nodes.',
    bruteForce: 'Copy all values into an array, sort it, and build a new list: O((n + m) log(n + m)) time and O(n + m) extra memory, and the sortedness of the inputs is wasted.',
    optimal: 'Keep a placeholder node and a tail. While both lists have nodes, attach the smaller front node after tail and advance that list. Then attach the leftover list in one link. O(n + m) time, O(1) extra memory.',
    edgeCases: ['One list empty: the answer is the other list.', 'Both lists empty: the answer is empty.', 'Equal values in both lists: both copies stay in the answer.', 'All of one list smaller than the other: the leftover is attached in one step.'],
    mistakes: ['Forgetting to attach the leftover list after the loop.', 'Not moving tail forward, so each new node overwrites the previous one.', 'Returning the placeholder instead of dummy.next.'],
    hints: ['Where must the smallest value of the answer come from?', 'How can you avoid a special case for the first node?', 'When one list ends, what do you know about the rest of the other one?'],
    interview: 'Mention the placeholder node, the <= for stability, and the single link for the leftover. This merge is the building block of merge sort on lists and of merging k sorted lists.',
  },
  examples: [
    { name: 'Interleaved with ties', raw: { a: '1, 4, 4, 9', b: '2, 4, 10' }, why: 'The values alternate between the lists, three 4s stay, and 10 is the leftover from the second list.' },
    { name: 'One list entirely smaller', raw: { a: '50, 60', b: '5, 6, 7' }, why: 'The second list runs out first, so 50 and 60 are attached in one step.' },
    { name: 'One list empty', raw: { a: '', b: '3, 5' }, why: 'Nothing to compare: the answer is the second list.' },
    { name: 'Both empty', raw: { a: '', b: '' }, why: 'The smallest case: the merged list is empty.' },
  ],
  generate(rand) {
    return { a: genSorted(rand, 0, 8).join(', '), b: genSorted(rand, 0, 8).join(', ') };
  },
};

// ───────────────────────────── 233 Flattening ─────────────────────────────

interface Lists {
  readonly lists: number[][];
}

/** Builds the top-level list of child lists (9 lines from line 2; lines 7 and 10 are braces). */
const FLAT_BUILD = `  let head = null;
  for (let r = lists.length - 1; r >= 0; r--) {
    let top = null;
    for (let i = lists[r].length - 1; i >= 0; i--) {
      top = { val: lists[r][i], next: null, child: top };
    }
    top.next = head;
    head = top;
  }`;

/** Reads the flattened list along its child pointers (5 lines; the fourth is a brace). */
const FLAT_READ = `  const out = [];
  for (let cur = result; cur !== null; cur = cur.child) {
    out.push(cur.val);
  }
  return out;`;

const flatBuildNotes: LineNote[] = [
  N(2, 'Starts the top-level list as empty.', 'The top nodes are joined by next pointers, and that chain is built from the back.', 'head stays null until the first top node is linked in.', 'Building from the back means no tail pointer is needed for the top row.', 'Building a two-level linked structure.'),
  N(3, 'Walks the rows from the last one back to the first.', 'Each top node is put in front of the ones built so far, so row 0 ends up first.', 'r counts down from lists.length − 1 to 0.', 'Going backwards mirrors how a single list is built front-first.', 'Turning nested arrays into linked nodes.'),
  N(4, 'Starts the child list for row r as empty.', 'Every row becomes its own vertical list joined by child pointers.', 'top will end up as the first node of the row, the one on the top level.', 'A fresh variable per row keeps the rows apart.', 'Building one list inside another.'),
  N(5, 'Walks the values of row r from its last one back to the first.', 'Building from the back leaves the row’s smallest value at the top.', 'i counts down from lists[r].length − 1 to 0.', 'The same backwards build as for any single list.', 'Turning an array into a linked list.'),
  N(6, 'Creates a node with an empty next and a child pointer to the nodes below it.', 'Only top nodes use next; every node uses child to point down its own row.', 'The object has three fields: val, next and child.', 'Two pointer fields per node is what makes this list two-dimensional.', 'Multi-level linked lists.'),
  N(8, 'Links this row’s top node to the top node of the next row.', 'The top nodes form the horizontal list that joins the rows.', 'top.next = head points at the row built just before, which comes after this one.', 'Only the top node gets a next pointer; the nodes under it keep next = null.', 'Joining lists side by side.'),
  N(9, 'Makes this row’s top node the new head of the top level.', 'Rows are added in front, so after the loop head is row 0.', 'head = top replaces the previous first row.', 'Pushing in front avoids keeping a tail for the top level.', 'Pushing onto the front of a list.'),
];

function flatReadNotes(at: number): LineNote[] {
  return [
    N(at, 'Starts the output array for the flattened list.', 'The answer is given as the values in order along the child pointers.', 'An empty array literal that grows as the list is walked.', 'Returning plain values keeps the answer easy to compare and print.', 'Printing or checking a linked list.'),
    N(at + 1, 'Walks the flattened list down its child pointers.', 'After flattening, the whole answer hangs off child pointers, as the problem asks.', 'cur moves along child and stops at null.', 'Following next here would only see the first node.', 'Traversing a list linked through a field other than next.'),
    N(at + 2, 'Adds the current value to the output.', 'The output must list the nodes in their linked order.', 'push appends, so out matches the list from top to bottom.', 'Nothing simpler records one value per node.', 'Collecting values while walking.'),
    N(at + 4, 'Returns the values of the flattened list.', 'The walk reached null, so every node has been recorded.', 'out is in non-decreasing order if the flattening is right.', 'Returning the head node would need the caller to walk it again.', 'The end of a list exercise.'),
  ];
}

const flatDoes = 'returns every value of a list of sorted child lists as one sorted list';

/** The FLAT_BUILD steps: node r·10 + i is value i of row r; `nextOf` in the world is the child pointer. */
function traceFlatBuild(t: Tracer, w: World, lists: ReadonlyArray<ReadonlyArray<number>>, top: Map<number, number | null>): number | null {
  let head: number | null = null;
  const rows = (): Record<string, number | null> => Object.fromEntries([...top.keys()].map((id) => [`row${S(Math.floor(id / 10))}`, id]));
  t.emit('start', 2, 'head starts as null. In the picture each arrow is a child pointer; the next links between top nodes are listed in the variables.', w.viz({ head }), [['head', 'null']]);
  for (let r = lists.length - 1; ; r--) {
    t.emit('check', 3, r >= 0 ? `r = ${S(r)}: build row ${S(r)}, [${(lists[r] ?? []).join(', ')}].` : 'r = -1: every row is built and linked.', w.viz({ ...rows(), head }), [['r', r]]);
    if (r < 0) break;
    const row = lists[r] ?? [];
    let tp: number | null = null;
    t.emit('start', 4, `top starts as null for row ${S(r)}.`, w.viz({ ...rows(), top: tp }), [['top', 'null']]);
    for (let i = row.length - 1; ; i--) {
      t.emit('check', 5, i >= 0 ? `i = ${S(i)}: the next value of row ${S(r)} is ${S(row[i])}.` : `i = -1: row ${S(r)} is complete.`, w.viz({ ...rows(), top: tp }), [['i', i]]);
      if (i < 0) break;
      w.add(r * 10 + i, row[i] ?? 0, tp);
      tp = r * 10 + i;
      t.emit('create', 6, `New ${w.label(tp)} has child ${w.label(w.nextOf(tp))} and next null.`, w.viz({ ...rows(), top: tp }), [['top', w.label(tp)]]);
    }
    if (tp === null) continue;
    top.set(tp, head);
    t.emit('link', 8, `${w.label(tp)}.next is ${w.label(head)}, the top node of the row after it.`, w.viz({ ...rows(), top: tp }), [['top.next', w.label(head)]]);
    head = tp;
    w.head = head;
    t.emit('head', 9, `head is now ${w.label(head)}, the top of row ${S(r)}.`, w.viz({ ...rows(), head }), [['head', w.label(head)]]);
  }
  return head;
}

function parseLists(raw: Readonly<Record<string, string>>): Parsed<Lists> {
  const rows = (raw['lists'] ?? '').split(/[\n;]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  if (rows.length === 0) return err('lists', 'Enter at least one row: the values of one child list, smallest first.');
  if (rows.length > 4) return err('lists', `${S(rows.length)} rows is over the limit of 4 — the picture would stop being readable.`);
  const out: number[][] = [];
  for (const [r, text] of rows.entries()) {
    const v = intList(text, 'lists', { min: 1, max: 4, lo: 0, hi: 100 });
    if (!v.ok) return v;
    for (let i = 1; i < v.input.length; i++)
      if ((v.input[i] ?? 0) < (v.input[i - 1] ?? 0)) return err('lists', `Row ${S(r + 1)} must be sorted: ${S(v.input[i])} comes after ${S(v.input[i - 1])}.`);
    out.push(v.input);
  }
  return { ok: true, input: { lists: out } };
}

const flatBrute: Approach<Lists, Out> = {
  key: 'brute',
  name: 'Collect every value, sort, and build one child chain',
  idea: 'Visit every row and every node in it, copy all values into an array, sort the array, and build a fresh list joined by child pointers. Correct and simple, but it ignores that each row is already sorted and uses O(T) extra memory for T nodes.',
  listing: solveFn(
    'lists',
    FLAT_BUILD,
    `  const arr = [];
  for (let col = head; col !== null; col = col.next) {
    for (let cur = col; cur !== null; cur = cur.child) {
      arr.push(cur.val);
    }
  }
  arr.sort((x, y) => x - y);
  let result = null;
  for (let i = arr.length - 1; i >= 0; i--) {
    result = { val: arr[i], next: null, child: result };
  }`,
    FLAT_READ,
  ),
  syntaxLines: [7, 10, 15, 16, 21, 25, 27],
  notes: [
    fnNote(flatDoes, 'lists, one array of sorted values per row'),
    ...flatBuildNotes,
    N(11, 'Starts an empty array for every value in the structure.', 'The brute force sorts values in an array instead of merging nodes.', 'The array grows to hold all T values.', 'This array is the O(T) extra memory the merge approach avoids.', 'Converting linked data to an array.'),
    N(12, 'Walks the top-level list, one row at a time.', 'Every row must be visited to collect all values.', 'col follows next pointers between the top nodes.', 'The top level is the only place next pointers are used.', 'Walking the outer level of a nested structure.'),
    N(13, 'Walks down the current row along child pointers.', 'Each row is a vertical list hanging from its top node.', 'cur starts at the top node and follows child until null.', 'A nested loop is the natural shape for a list of lists.', 'Walking the inner level of a nested structure.'),
    N(14, 'Copies the current value into the array.', 'All values go into one place before sorting.', 'push appends; the order does not matter because a sort follows.', 'Nothing simpler copies one value per node.', 'Collecting values from a list.'),
    N(17, 'Sorts all the values in increasing order.', 'The flattened list must be in non-decreasing order.', 'The comparator x - y sorts numbers by value, not as text.', 'Without the comparator, 100 would sort before 20.', 'Sorting numbers in JavaScript.'),
    N(18, 'Starts the flattened list as empty.', 'A fresh chain of child pointers is built from the sorted array.', 'result is null until the first node is created.', 'Building new nodes is simpler here but uses extra memory.', 'Building a list from an array.'),
    N(19, 'Walks the sorted array from the back to the front.', 'Each new node goes on top, so the smallest value ends up first.', 'i counts down from arr.length − 1 to 0.', 'Building backwards needs no tail pointer.', 'Turning an array into a linked list.'),
    N(20, 'Creates a node for arr[i] whose child is the chain built so far.', 'The answer is linked through child pointers, with next left as null.', 'An object literal with val, next and child.', 'Reusing the original nodes is what the merge approach does instead.', 'Building a list linked through a chosen field.'),
    ...flatReadNotes(22),
  ],
  complexity: { time: 'O(T log T)', space: 'O(T)', reason: 'All T values are copied and sorted, and the array plus the T new nodes take linear extra memory.' },
  run({ lists }, t) {
    const w = new World();
    const top = new Map<number, number | null>();
    const head = traceFlatBuild(t, w, lists, top);
    const arr: number[] = [];
    t.emit('array', 11, 'arr starts empty; every value of every row goes into it.', w.viz({ head }), [['arr', []]]);
    for (let col = head; ; col = top.get(col) ?? null) {
      t.emit('check', 12, col !== null ? `col is ${w.label(col)}, the top of the next row.` : 'col is null: every row has been read.', w.viz({ head, col }), [['col', w.label(col)]]);
      if (col === null) break;
      for (let cur: number | null = col; ; cur = w.nextOf(cur)) {
        t.emit('check', 13, cur !== null ? `cur is ${w.label(cur)} in this row.` : 'cur is null: the bottom of this row is reached.', w.viz({ col, cur }), [['cur', w.label(cur)]]);
        if (cur === null) break;
        arr.push(w.val(cur));
        t.emit('copy', 14, `Copy ${S(w.val(cur))}; arr is [${arr.join(', ')}].`, w.viz({ col, cur }), [['arr', [...arr]]]);
      }
    }
    arr.sort((x, y) => x - y);
    t.emit('sort', 17, `Sort the values: arr is [${arr.join(', ')}].`, w.viz({ head }), [['arr', [...arr]]]);
    w.head = null;
    t.emit('start', 18, 'result starts empty; fresh nodes will be chained through child.', w.viz({ result: null }), [['result', 'null']]);
    for (let i = arr.length - 1; ; i--) {
      t.emit('check', 19, i >= 0 ? `i = ${S(i)}: build a node for ${S(arr[i])}.` : 'i = -1: the flattened list is complete.', w.viz({ result: w.head }), [['i', i]]);
      if (i < 0) break;
      w.add(100 + i, arr[i] ?? 0, w.head);
      w.head = 100 + i;
      t.emit('create', 20, `Fresh ${w.label(w.head)} goes on top and becomes result.`, w.viz({ result: w.head }), [['result', w.label(w.head)]]);
    }
    return traceRead(t, w, 22);
  },
};

export const llFlatten: AlgorithmDef<Lists, Out> = {
  id: 'll-flatten',
  title: 'Flatten a linked list of sorted child lists',
  source: credit(235, 'Flattening of LL', 233, 'flattening-of-ll'),
  family: 'linked-list',
  catalogueIds: ['t0235'],
  optimalName: 'Merge the rows into the result one at a time',
  approaches: [flatBrute],
  fields: [
    {
      name: 'lists',
      label: 'Rows (one child list per line)',
      hint: 'One line per top node: that node’s value first, then the values below it, smallest first (e.g. 3, 9, 20). 1 to 4 lines of 1 to 4 values, each 0 to 100. A ; also separates lines.',
    },
  ],
  limits: '1–4 top nodes, each with a sorted child list of 1–4 values (counting the top node), each value 0 to 100. (The original allows 100 top nodes with up to 100 nodes each and values to 1000; small sizes keep every step visible.)',
  parse: parseLists,
  run({ lists }, t) {
    const w = new World();
    const top = new Map<number, number | null>();
    const head = traceFlatBuild(t, w, lists, top);
    const dummy = 90;
    let result: number | null = null;
    t.emit('start', 11, 'result starts empty; each row will be merged into it in turn.', w.viz({ head, result }), [['result', 'null']]);
    let col = head;
    const pending = (from: number | null): Record<string, number | null> => {
      const m: Record<string, number | null> = {};
      for (let c = from; c !== null; c = top.get(c) ?? null) m[`row${S(Math.floor(c / 10))}`] = c;
      return m;
    };
    t.emit('start', 12, `col starts on the first top node, ${w.label(col)}.`, w.viz({ ...pending(col), col, result }), [['col', w.label(col)]]);
    for (;;) {
      t.emit('check', 13, col !== null ? `col is ${w.label(col)}: merge this row into result.` : 'col is null: every row has been merged.', w.viz({ ...pending(col), result }), [['col', w.label(col)]]);
      if (col === null) break;
      const nextCol = top.get(col) ?? null;
      t.emit('save', 14, `nextCol is ${w.label(nextCol)}, saved before col’s next pointer is cleared.`, w.viz({ ...pending(nextCol), col, result }), [['nextCol', w.label(nextCol)]]);
      top.set(col, null);
      t.emit('cut', 15, `${w.label(col)}.next is set to null: in the answer only child pointers are used.`, w.viz({ ...pending(nextCol), col, result }), [['col.next', 'null']]);
      w.add(dummy, 0, null);
      t.emit('dummy', 16, 'A placeholder node is made; the merged chain will hang off its child pointer.', w.viz({ ...pending(nextCol), dummy, col, result }), [['dummy', w.label(dummy)]]);
      let tail = dummy;
      t.emit('start', 17, 'tail starts on the placeholder.', w.viz({ ...pending(nextCol), tail, col, result }), [['tail', w.label(tail)]]);
      let a = result;
      t.emit('start', 18, `a starts on the front of result, ${w.label(a)}.`, w.viz({ ...pending(nextCol), tail, a, col }), [['a', w.label(a)]]);
      let b: number | null = col;
      t.emit('start', 19, `b starts on the top of this row, ${w.label(b)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['b', w.label(b)]]);
      const link = (to: number | null): void => {
        const tn = w.get(tail);
        if (tn !== undefined) tn.next = to;
      };
      for (;;) {
        const both = a !== null && b !== null;
        t.emit('check', 20, both ? `Both still have nodes: a is ${w.label(a)}, b is ${w.label(b)}.` : 'One side is used up, so the comparing stops.', w.viz({ ...pending(nextCol), tail, a, b }), [['a', w.label(a)], ['b', w.label(b)]]);
        if (!both) break;
        const takeA = w.val(a) <= w.val(b);
        t.emit('compare', 21, takeA ? `${S(w.val(a))} ≤ ${S(w.val(b))}, so a’s node comes next.` : `${S(w.val(a))} > ${S(w.val(b))}, so b’s node comes next.`, w.viz({ ...pending(nextCol), tail, a, b }), [['a.val', w.val(a)], ['b.val', w.val(b)]]);
        if (takeA) {
          link(a);
          t.emit('link', 22, `tail.child now points at ${w.label(a)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['tail.child', w.label(a)]]);
          a = w.nextOf(a);
          t.emit('move', 23, `a moves down to ${w.label(a)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['a', w.label(a)]]);
        } else {
          link(b);
          t.emit('link', 25, `tail.child now points at ${w.label(b)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['tail.child', w.label(b)]]);
          b = w.nextOf(b);
          t.emit('move', 26, `b moves down to ${w.label(b)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['b', w.label(b)]]);
        }
        tail = w.nextOf(tail) ?? tail;
        t.emit('move', 28, `tail moves onto ${w.label(tail)}.`, w.viz({ ...pending(nextCol), tail, a, b }), [['tail', w.label(tail)]]);
      }
      const rest = a !== null ? a : b;
      link(rest);
      t.emit('link', 30, rest === null ? 'Both sides are used up; the merged chain ends here.' : `The rest of ${a !== null ? 'result' : 'this row'}, from ${w.label(rest)}, is already sorted and is attached as it is.`, w.viz({ ...pending(nextCol), dummy, tail }), [['tail.child', w.label(rest)]]);
      result = w.nextOf(dummy);
      w.head = result;
      const at = w.nodes.findIndex((n) => n.id === dummy);
      if (at >= 0) w.nodes.splice(at, 1);
      t.emit('result', 31, `result is now ${w.label(result)}: the rows so far form one sorted chain.`, w.viz({ ...pending(nextCol), result }), [['result', w.label(result)]]);
      col = nextCol;
      t.emit('move', 32, `col moves on to ${w.label(col)}.`, w.viz({ ...pending(col), col, result }), [['col', w.label(col)]]);
    }
    return traceRead(t, w, 34);
  },
  oracle: ({ lists }) => lists.flat().sort((x, y) => x - y),
  format: fmtList,
  listing: solveFn(
    'lists',
    FLAT_BUILD,
    `  let result = null;
  let col = head;
  while (col !== null) {
    const nextCol = col.next;
    col.next = null;
    const dummy = { val: 0, next: null, child: null };
    let tail = dummy;
    let a = result;
    let b = col;
    while (a !== null && b !== null) {
      if (a.val <= b.val) {
        tail.child = a;
        a = a.child;
      } else {
        tail.child = b;
        b = b.child;
      }
      tail = tail.child;
    }
    tail.child = a !== null ? a : b;
    result = dummy.child;
    col = nextCol;
  }`,
    FLAT_READ,
  ),
  syntaxLines: [7, 10, 24, 27, 29, 33, 37, 39],
  notes: [
    fnNote(flatDoes, 'lists, one array of sorted values per row'),
    ...flatBuildNotes,
    N(11, 'Starts the flattened result as empty.', 'Rows are merged into result one at a time, so it starts with none.', 'Merging an empty result with the first row simply gives that row.', 'Starting empty avoids treating the first row specially.', 'Folding many sorted lists into one.'),
    N(12, 'Starts col on the first top node.', 'col walks the top level, one row per pass.', 'Rows are reached through the next pointers of the top nodes.', 'An iterative walk avoids the recursion depth of the recursive version.', 'Walking the outer level of a nested list.'),
    N(13, 'Repeats once for every row.', 'Each pass merges one more row into the result.', 'The loop ends when col runs past the last top node.', 'A while loop is used because col is moved by hand at the end.', 'Processing a list of lists.'),
    N(14, 'Saves the next row before anything changes.', 'col.next is cleared on the next line, and the walk still needs it.', 'nextCol holds the following top node, or null after the last row.', 'Reading it first is what keeps the outer walk working.', 'Changing links while walking.'),
    N(15, 'Clears this row’s next pointer.', 'In the flattened answer only child pointers are used, so next must not point anywhere.', 'col.next = null detaches the top node from the row after it.', 'Clearing it here means every node in the answer ends with next = null.', 'Tidying links after restructuring a list.'),
    N(16, 'Creates a placeholder node for this merge.', 'The first chosen node is then attached exactly like the others.', 'dummy.child will be the new front of result.', 'Without it, picking the first node would need its own comparison.', 'Building a list by appending at the tail.'),
    N(17, 'Points tail at the end of the merged chain so far.', 'Each chosen node is attached under tail.', 'tail starts on the placeholder.', 'Keeping a tail avoids walking the chain for every append.', 'Appending in O(1) with a tail pointer.'),
    N(18, 'Starts a on the front of the result built so far.', 'result is already sorted, so it is one side of a two-way merge.', 'a moves down result along child pointers.', 'Merging into the accumulated result keeps every step a simple two-way merge.', 'Merging two sorted lists.'),
    N(19, 'Starts b on the top of the current row.', 'The row is sorted from its top node downwards, so it is the other side.', 'b moves down the row along child pointers.', 'The top node is part of the row, so it is merged like the rest.', 'Merging two sorted lists.'),
    N(20, 'Keeps choosing while both sides still have nodes.', 'A comparison only makes sense when both sides have a front node.', 'The loop ends as soon as a or b is null.', 'The leftover side is attached in one step after the loop.', 'The merge step of merge sort.'),
    N(21, 'Compares the two front values.', 'The smaller one is the smallest value not yet placed.', 'Using <= takes from result first on ties.', 'Either choice on a tie keeps the order sorted.', 'The merge step of merge sort.'),
    N(22, 'Hangs a’s node under tail.', 'It has the smaller value, so it comes next.', 'tail.child = a reuses the existing node.', 'Relinking nodes keeps the extra memory at O(1).', 'Splicing nodes between lists.'),
    N(23, 'Moves a down to its child.', 'Its old node is now in the merged chain.', 'a = a.child may become null when result runs out.', 'Advancing is safe because the node is already linked.', 'Advancing a pointer.'),
    N(25, 'Hangs b’s node under tail.', 'Its value is smaller than a’s, so it comes next.', 'tail.child = b reuses the node from the row.', 'The same relinking as for a, on the other side.', 'Splicing nodes between lists.'),
    N(26, 'Moves b down to its child.', 'Its old node is now in the merged chain.', 'b = b.child may become null when the row runs out.', 'Same step as for a.', 'Advancing a pointer.'),
    N(28, 'Moves tail onto the node just attached.', 'The next chosen node must go under this one.', 'tail.child is the node set a moment ago.', 'Keeping tail current avoids walking the chain again.', 'Appending in O(1) with a tail pointer.'),
    N(30, 'Attaches the leftover side in one link.', 'The leftover is already sorted and no smaller than anything placed.', 'At most one of a and b is non-null here.', 'One link replaces a loop over the remaining nodes.', 'Finishing a two-way merge.'),
    N(31, 'Makes the merged chain the new result.', 'result now holds every row merged so far, in order.', 'dummy.child is the smallest node so far.', 'The placeholder is dropped here; a new one is made for the next row.', 'Folding lists one at a time.'),
    N(32, 'Moves col on to the saved next row.', 'The next pass merges that row into result.', 'nextCol was saved on line 14, before col.next was cleared.', 'Using col.next here would read the null just written.', 'Walking a list whose links are being changed.'),
    ...flatReadNotes(34),
  ],
  complexity: { time: 'O(n × T)', space: 'O(1)', reason: 'Each of the n rows is merged into a result that can hold up to T nodes, so every merge is O(T); nodes are relinked, not copied. A min-heap of the row fronts would bring this to O(T log n) with O(n) memory.' },
  teaching: {
    statement: 'A linked list of top nodes is joined by next pointers. Each top node also starts a sorted vertical list joined by child pointers. Flatten everything into one sorted list joined only by child pointers and return its first node. Here each input line is one top node followed by the values below it.',
    inputFormat: 'One line per top node, in order: that node’s value and then the values below it, smallest first. 1 to 4 lines of 1 to 4 values, each 0 to 100.',
    outputFormat: 'The values of the flattened list, top to bottom along child pointers, in non-decreasing order.',
    intuition: 'Each vertical list is already sorted, so this is merging several sorted lists. Merge the first two, then merge the third into that result, and so on: every step is the familiar merge of two sorted lists, done with child pointers.',
    bruteForce: 'Collect every value into an array, sort it and build a fresh child chain. O(T log T) time and O(T) extra memory for T nodes, and it ignores that the rows are sorted.',
    optimal: 'Walk the top level; for each row, save the next top node, clear its next pointer, and merge the row into the running result with a placeholder and a tail, using child pointers. O(n × T) time and O(1) extra memory; the recursive version merges from the right and does the same work.',
    edgeCases: ['A single row: it is already the answer.', 'Rows of one node each: the answer is the top nodes sorted.', 'Equal values in different rows: every copy stays in the answer.', 'A value of 0, the smallest allowed.'],
    mistakes: ['Losing the next row by clearing col.next before saving it.', 'Following next instead of child inside a row or in the answer.', 'Leaving the old next pointers in place, so the answer is not a clean child chain.'],
    hints: ['Each vertical list is sorted. Which earlier problem does that turn this into?', 'If you could merge two sorted lists, how would you handle many?', 'Which pointer must you save before relinking a top node?'],
    interview: 'Say it reduces to merging sorted lists, then write the two-list merge with child pointers. Mention the recursive version (merge flatten(head.next) with head) and the min-heap version that gives O(T log n).',
  },
  examples: [
    { name: 'Three rows', raw: { lists: '3, 9, 20\n5, 6\n1, 12, 15' }, why: 'Rows interleave: merging them in turn gives 1, 3, 5, 6, 9, 12, 15, 20.' },
    { name: 'A single row', raw: { lists: '4, 8, 8' }, why: 'One sorted row is already flat; the merge just takes it as it is.' },
    { name: 'One node per row', raw: { lists: '7\n2\n9' }, why: 'Every row is just its top node, so the answer is the top values sorted.' },
    { name: 'Ties across rows', raw: { lists: '10, 10\n0, 10, 30' }, why: 'Equal values in different rows all stay; 0 is the smallest allowed value.' },
  ],
  generate(rand) {
    const rows = Array.from({ length: randInt(rand, 1, 4) }, () => genSorted(rand, 1, 4).join(', '));
    return { lists: rows.join('\n') };
  },
};

// ───────────────────────────── 234 Sort a linked list ─────────────────────────────

interface Vals {
  readonly values: number[];
}

const sortDoes = 'returns the values of the list sorted in non-decreasing order';
const sortHint = 'Node values from head to tail, 0 to 100, commas between. 0 to 8 of them.';

const sortBrute = arrayRoundTrip<Vals>({
  name: 'Copy into an array, sort it, write a new list',
  idea: 'Copy the values into an array, sort the array with the built-in sort, and build a fresh list from it. Short and O(n log n), but it needs O(n) extra memory for the array and the new nodes.',
  params: 'values',
  does: sortDoes,
  edit: '  arr.sort((x, y) => x - y);',
  editSyntax: [],
  editNotes: [
    N(10, 'Sorts the copied values in increasing order.', 'Once the values sit in an array, the built-in sort does all the work.', 'The comparator x - y orders numbers by value, not as text.', 'Without the comparator, JavaScript would put 100 before 20.', 'Sorting numbers in JavaScript.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The built-in sort costs O(n log n), and the array plus the n rebuilt nodes take linear extra memory.' },
  traceEdit(_input, t, w, arr) {
    arr.sort((x, y) => x - y);
    t.emit('sort', 10, `Sort the values: arr is [${arr.join(', ')}].`, w.viz({ head: w.head }), [['arr', [...arr]]]);
    return arr;
  },
});

export const llSort: AlgorithmDef<Vals, Out> = {
  id: 'll-sort',
  title: 'Sort a linked list',
  source: credit(124, 'Sort LL', 234, 'sort-ll'),
  family: 'linked-list',
  catalogueIds: ['t0124'],
  optimalName: 'Merge sort on the list: split at the middle, sort both halves, merge',
  approaches: [sortBrute],
  fields: [{ name: 'values', label: 'Node values', hint: sortHint }],
  limits: '0–8 nodes, each 0 to 100. (The original allows up to 1000 nodes and negative values; eight keeps every split and merge visible.)',
  parse(raw) {
    const values = intList(raw['values'], 'values', { min: 0, max: 8, lo: 0, hi: 100 });
    if (!values.ok) return values;
    return { ok: true, input: { values: values.input } };
  },
  run({ values }, t) {
    const w = new World();
    traceBuild(t, w, values, 2);
    const dummy = 100;
    const vals = (id: number | null): string => {
      const out: number[] = [];
      for (let c = id; c !== null && out.length < 20; c = w.nextOf(c)) out.push(w.val(c));
      return `[${out.join(', ')}]`;
    };
    t.emit('define', 6, 'Define merge, which joins two sorted lists into one.', w.viz({ head: w.head }), [['merge', 'defined']]);
    t.emit('define', 22, 'Define sort, the recursive merge sort on a list.', w.viz({ head: w.head }), [['sort', 'defined']]);
    const merge = (a0: number | null, b0: number | null): number | null => {
      let a = a0;
      let b = b0;
      w.add(dummy, 0, null);
      t.emit('dummy', 7, `Merge ${vals(a)} with ${vals(b)}: a placeholder node starts the merged list.`, w.viz({ dummy, a, b }), [['a', vals(a)], ['b', vals(b)]]);
      let tail = dummy;
      t.emit('start', 8, 'tail starts on the placeholder.', w.viz({ tail, a, b }), [['tail', w.label(tail)]]);
      const link = (to: number | null): void => {
        const tn = w.get(tail);
        if (tn !== undefined) tn.next = to;
      };
      for (;;) {
        const both = a !== null && b !== null;
        t.emit('check', 9, both ? `Both halves have nodes: a is ${w.label(a)}, b is ${w.label(b)}.` : 'One half is used up, so the comparing stops.', w.viz({ tail, a, b }), [['a', w.label(a)], ['b', w.label(b)]]);
        if (!both) break;
        const takeA = w.val(a) <= w.val(b);
        t.emit('compare', 10, takeA ? `${S(w.val(a))} ≤ ${S(w.val(b))}, so a’s node comes next.` : `${S(w.val(a))} > ${S(w.val(b))}, so b’s node comes next.`, w.viz({ tail, a, b }), [['a.val', w.val(a)], ['b.val', w.val(b)]]);
        if (takeA) {
          link(a);
          t.emit('link', 11, `tail now points at ${w.label(a)}.`, w.viz({ tail, a, b }), [['tail.next', w.label(a)]]);
          a = w.nextOf(a);
          t.emit('move', 12, `a moves on to ${w.label(a)}.`, w.viz({ tail, a, b }), [['a', w.label(a)]]);
        } else {
          link(b);
          t.emit('link', 14, `tail now points at ${w.label(b)}.`, w.viz({ tail, a, b }), [['tail.next', w.label(b)]]);
          b = w.nextOf(b);
          t.emit('move', 15, `b moves on to ${w.label(b)}.`, w.viz({ tail, a, b }), [['b', w.label(b)]]);
        }
        tail = w.nextOf(tail) ?? tail;
        t.emit('move', 17, `tail moves onto ${w.label(tail)}.`, w.viz({ tail, a, b }), [['tail', w.label(tail)]]);
      }
      const rest = a !== null ? a : b;
      link(rest);
      t.emit('link', 19, rest === null ? 'Both halves are used up.' : `Attach the rest, from ${w.label(rest)}, which is already sorted.`, w.viz({ dummy, tail }), [['tail.next', w.label(rest)]]);
      const res = w.nextOf(dummy);
      const at = w.nodes.findIndex((n) => n.id === dummy);
      if (at >= 0) w.nodes.splice(at, 1);
      t.emit('return', 20, `merge returns ${vals(res)}.`, w.viz({ merged: res }), [['merged', vals(res)]]);
      return res;
    };
    const sort = (h: number | null): number | null => {
      const base = h === null || w.nextOf(h) === null;
      t.emit('check', 23, base ? `sort(${vals(h)}): ${h === null ? 'an empty list' : 'one node'} is already sorted, so return it.` : `sort(${vals(h)}): two or more nodes, so split it.`, w.viz({ h }), [['h', vals(h)]]);
      if (base) return h;
      let slow = h;
      t.emit('start', 24, `slow starts on ${w.label(slow)}.`, w.viz({ h, slow }), [['slow', w.label(slow)]]);
      let fast = w.nextOf(h);
      t.emit('start', 25, `fast starts one ahead, on ${w.label(fast)}.`, w.viz({ h, slow, fast }), [['fast', w.label(fast)]]);
      for (;;) {
        const go = fast !== null && w.nextOf(fast) !== null;
        t.emit('check', 26, go ? `fast (${w.label(fast)}) can take two more steps.` : `fast cannot take two steps, so slow (${w.label(slow)}) ends the first half.`, w.viz({ h, slow, fast }), [['slow', w.label(slow)], ['fast', w.label(fast)]]);
        if (!go) break;
        slow = w.nextOf(slow) ?? slow; // never null: fast is ahead of slow
        t.emit('move', 27, `slow moves to ${w.label(slow)}.`, w.viz({ h, slow, fast }), [['slow', w.label(slow)]]);
        fast = w.nextOf(w.nextOf(fast));
        t.emit('move', 28, `fast moves two steps to ${w.label(fast)}.`, w.viz({ h, slow, fast }), [['fast', w.label(fast)]]);
      }
      const right = w.nextOf(slow);
      t.emit('save', 30, `right is ${w.label(right)}, the start of the second half.`, w.viz({ h, slow, right }), [['right', w.label(right)]]);
      const sn = w.get(slow);
      if (sn !== undefined) sn.next = null;
      t.emit('cut', 31, `Cut after ${w.label(slow)}: the halves are ${vals(h)} and ${vals(right)}.`, w.viz({ h, right }), [['left', vals(h)], ['right', vals(right)]]);
      t.emit('call', 32, `Sort ${vals(h)} and ${vals(right)} separately, then merge them.`, w.viz({ h, right }), [['left', vals(h)], ['right', vals(right)]]);
      const l = sort(h);
      const r = sort(right);
      const m = merge(l, r);
      t.emit('return', 32, `sort returns ${vals(m)}.`, w.viz({ sorted: m }), [['sorted', vals(m)]]);
      return m;
    };
    t.emit('call', 34, `Call sort on the whole list ${vals(w.head)}.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    w.head = sort(w.head);
    t.emit('head', 34, `head is now ${w.label(w.head)}, the front of the sorted list.`, w.viz({ head: w.head }), [['head', w.label(w.head)]]);
    return traceRead(t, w, 35);
  },
  oracle: ({ values }) => {
    const out: number[] = [];
    for (const v of values) {
      let i = out.length;
      while (i > 0 && (out[i - 1] ?? 0) > v) i--;
      out.splice(i, 0, v);
    }
    return out;
  },
  format: fmtList,
  listing: solveFn(
    'values',
    BUILD,
    `  const merge = (a, b) => {
    const dummy = { val: 0, next: null };
    let tail = dummy;
    while (a !== null && b !== null) {
      if (a.val <= b.val) {
        tail.next = a;
        a = a.next;
      } else {
        tail.next = b;
        b = b.next;
      }
      tail = tail.next;
    }
    tail.next = a !== null ? a : b;
    return dummy.next;
  };
  const sort = (h) => {
    if (h === null || h.next === null) return h;
    let slow = h;
    let fast = h.next;
    while (fast !== null && fast.next !== null) {
      slow = slow.next;
      fast = fast.next.next;
    }
    const right = slow.next;
    slow.next = null;
    return merge(sort(h), sort(right));
  };
  head = sort(head);`,
    READ,
  ),
  syntaxLines: [5, 13, 16, 18, 21, 29, 33, 38, 40],
  notes: [
    fnNote(sortDoes),
    ...buildNotes(2),
    N(6, 'Defines merge, which joins two sorted lists into one sorted list.', 'Merge sort needs a way to combine two sorted halves.', 'An arrow function taking the fronts of two sorted lists.', 'Merging relinks existing nodes, so no array is needed.', 'Merge sort and merging sorted lists.'),
    N(7, 'Creates a placeholder node in front of the merged list.', 'The first chosen node is attached like every later one.', 'dummy.next will be the merged list’s front.', 'Without it, picking the first node needs its own comparison.', 'Building a list by appending at the tail.'),
    N(8, 'Points tail at the end of the merged list so far.', 'Each chosen node is attached after tail.', 'tail starts on the placeholder.', 'A tail pointer makes each append O(1).', 'Appending in O(1) with a tail pointer.'),
    N(9, 'Keeps choosing while both halves have nodes.', 'A comparison needs a front node on both sides.', 'The loop ends when a or b becomes null.', 'The leftover half is attached in one step afterwards.', 'The merge step of merge sort.'),
    N(10, 'Compares the two front values.', 'The smaller one is the smallest value not yet placed.', 'Using <= takes from a first on ties, which keeps the sort stable.', 'A stable merge keeps equal values in their original order.', 'The merge step of merge sort.'),
    N(11, 'Attaches a’s front node to the merged list.', 'It holds the smaller value, so it comes next.', 'tail.next = a reuses the node itself.', 'Relinking keeps the merge free of extra arrays.', 'Splicing nodes between lists.'),
    N(12, 'Moves a on to its next node.', 'Its old front is now in the merged list.', 'a = a.next may become null.', 'Changing the parameter is fine; the caller does not use it again.', 'Advancing a pointer.'),
    N(14, 'Attaches b’s front node to the merged list.', 'Its value is smaller than a’s front, so it comes next.', 'tail.next = b reuses the node.', 'The same relinking as for a.', 'Splicing nodes between lists.'),
    N(15, 'Moves b on to its next node.', 'Its old front is now in the merged list.', 'b = b.next may become null.', 'Same step as for a.', 'Advancing a pointer.'),
    N(17, 'Moves tail onto the node just attached.', 'The next chosen node goes after it.', 'tail.next is the node set a moment ago.', 'Keeping tail current avoids walking the merged list again.', 'Appending in O(1) with a tail pointer.'),
    N(19, 'Attaches whatever is left of the unfinished half.', 'The leftover is sorted and no smaller than anything placed.', 'At most one of a and b is non-null here.', 'One link replaces a loop over the remaining nodes.', 'Finishing a two-way merge.'),
    N(20, 'Returns the front of the merged list.', 'The placeholder was only there to make appending uniform.', 'dummy.next is the smallest node of the two halves.', 'Returning dummy would add a fake 0 in front.', 'Finishing a placeholder-node construction.'),
    N(22, 'Defines sort, the recursive merge sort on a list.', 'Sorting a list is splitting it, sorting both halves, and merging them.', 'sort takes the front of a list and returns the front of its sorted version.', 'Merge sort suits lists because it never needs to jump to an index.', 'Divide and conquer on linked data.'),
    N(23, 'Returns a list of zero or one node as it is.', 'Such a list is already sorted, and this stops the recursion.', 'h.next === null means a single node.', 'Without this base case the recursion would never end.', 'The base case of any recursive sort.'),
    N(24, 'Starts slow on the first node to find the middle.', 'The list is split at its middle so both halves are about the same size.', 'slow moves one node per round.', 'Counting the nodes first would need an extra pass.', 'Finding the middle of a list.'),
    N(25, 'Starts fast one node ahead of slow.', 'Starting one ahead makes slow stop at the end of the first half, even for two nodes.', 'fast moves two nodes per round.', 'Starting both on h would leave slow on the second node of a pair, and the split would never shrink.', 'Choosing the left middle of a list.'),
    N(26, 'Keeps going while fast can take two steps.', 'When fast reaches the end, slow is at the middle.', 'Both fast and fast.next must exist to jump two.', 'Checking fast alone would crash on fast.next.next.', 'The tortoise and hare walk.'),
    N(27, 'Moves slow one node.', 'slow ends on the last node of the first half.', 'slow = slow.next.', 'Moving at half of fast’s speed is what lands it in the middle.', 'Finding the middle of a list.'),
    N(28, 'Moves fast two nodes.', 'fast reaches the end in half as many rounds.', 'fast = fast.next.next is safe after the loop check.', 'Speed two is what makes slow stop halfway.', 'Finding the middle of a list.'),
    N(30, 'Remembers where the second half starts.', 'The link after slow is about to be cut.', 'right = slow.next is the first node of the second half.', 'Saving it first keeps the second half reachable.', 'Splitting a list in two.'),
    N(31, 'Cuts the list after slow.', 'The two halves must be separate lists to be sorted on their own.', 'slow.next = null ends the first half.', 'Without the cut, sorting the first half would run into the second.', 'Splitting a list in two.'),
    N(32, 'Sorts both halves and merges them.', 'Two sorted halves merge into one sorted list in linear time.', 'sort(h) runs first, then sort(right), then merge joins the results.', 'Each level of halving costs O(n) in total, and there are log n levels.', 'The combine step of merge sort.'),
    N(34, 'Sorts the whole list and keeps its new front.', 'The smallest node may not be the old head.', 'head is replaced by whatever sort returns.', 'Keeping the old head would lose the nodes in front of it.', 'Calling a recursive helper on the whole input.'),
    ...readNotes(35),
  ],
  complexity: { time: 'O(n log n)', space: 'O(log n)', reason: 'The list is halved about log n times and each level merges all n nodes once; nodes are relinked, so the only extra memory is the recursion stack of depth log n.' },
  teaching: {
    statement: 'Given a singly linked list of whole numbers, sort it into non-decreasing order and return its head. Rearranging the nodes is the goal, not copying the values out.',
    inputFormat: 'The node values from head to tail: 0 to 8 of them, each 0 to 100.',
    outputFormat: 'The values of the sorted list, head first.',
    intuition: 'Arrays are sorted by jumping to indices; lists cannot jump. Merge sort only ever splits and merges, and both are natural on a list: find the middle with slow and fast pointers, cut there, sort both halves, and merge them.',
    bruteForce: 'Copy the values into an array, sort it with the built-in sort, and build a new list. O(n log n) time but O(n) extra memory.',
    optimal: 'Merge sort on the list: a list of 0 or 1 node is sorted; otherwise find the middle (fast starts one ahead of slow), cut after it, sort both halves recursively, and merge them with a placeholder node. O(n log n) time and O(log n) stack.',
    edgeCases: ['An empty list: return it as it is.', 'A single node: already sorted.', 'Repeated values: all copies stay, in their original order.', 'An already sorted or reverse-sorted list.'],
    mistakes: ['Starting fast on the same node as slow, so a two-node list never splits and the recursion runs forever.', 'Forgetting to cut after the middle, so the halves still overlap.', 'Using bubble or insertion sort by swapping values, which is O(n²).'],
    hints: ['Which O(n log n) sort never needs to reach an element by index?', 'How can you find the middle of a list in one pass?', 'What must you do to the link after the middle before recursing?'],
    interview: 'Explain why merge sort fits lists, show the middle-finding with fast one ahead, and mention the stack depth. A bottom-up merge sort brings the extra memory down to O(1) if asked.',
  },
  examples: [
    { name: 'Shuffled values', raw: { values: '23, 5, 61, 14, 8, 40, 2' }, why: 'An odd length: the halves are 4 and 3 nodes, and the merges rebuild the order 2, 5, 8, 14, 23, 40, 61.' },
    { name: 'Repeats and reverse order', raw: { values: '9, 7, 7, 3, 0, 0' }, why: 'Every repeated value stays, and a reverse-sorted list needs every comparison to take from the right half.' },
    { name: 'Already sorted', raw: { values: '1, 2, 3, 4' }, why: 'Each merge takes the whole left half first, then attaches the right half in one link.' },
    { name: 'Empty list', raw: { values: '' }, why: 'Nothing to sort: the base case returns null at once.' },
    { name: 'Single node', raw: { values: '17' }, why: 'One node is already sorted.' },
  ],
  generate(rand) {
    return { values: genValues(rand, 0, 8).join(', ') };
  },
};
