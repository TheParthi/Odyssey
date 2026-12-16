import type { Parsed } from '../../../types.js';
import { N, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly boxes: number[];
  readonly warehouse: number[];
}

const MAX = 8;
const HI = 20;

const header = solveNote(
  'returns the largest number of boxes that can be pushed into the warehouse from its left end',
  'boxes and warehouse',
  'A plain function; only a count is returned, so no placement needs to be built.',
  'Loading problems: fitting items through a passage whose height changes along the way.',
);

export const putBoxesIntoTheWarehouseI = problem<In, number>({
  id: 'put-boxes-into-the-warehouse-i',
  title: 'Put Boxes into the Warehouse I',
  source: restCredit(404, 'Put Boxes into the Warehouse I', [
    tufPage('put-boxes-into-the-warehouse-i', 'Put Boxes into the Warehouse I'),
    doocs(1564, 'Put Boxes Into the Warehouse I'),
    leetcode('put-boxes-into-the-warehouse-i', 1564, 'Put Boxes Into the Warehouse I'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0404'],
  fields: [
    { name: 'boxes', label: 'Box heights', hint: `Whole numbers from 1 to ${String(HI)}, separated by commas. 1 to ${String(MAX)} boxes.` },
    { name: 'warehouse', label: 'Room heights, left to right', hint: `Whole numbers from 1 to ${String(HI)}, separated by commas. 1 to ${String(MAX)} rooms; the entrance is on the left.` },
  ],
  limits: `1–${String(MAX)} boxes and 1–${String(MAX)} rooms, heights 1 to ${String(HI)}. (The original allows 100,000 of each, heights up to 10^9.)`,
  parse(raw): Parsed<In> {
    const b = intList(raw['boxes'], 'boxes', { min: 1, max: MAX, lo: 1, hi: HI });
    if (!b.ok) return b;
    const w = intList(raw['warehouse'], 'warehouse', { min: 1, max: MAX, lo: 1, hi: HI });
    if (!w.ok) return w;
    return { ok: true, input: { boxes: b.input, warehouse: w.input } };
  },
  oracle({ boxes, warehouse }) {
    const reach: number[] = [];
    let low = Infinity;
    for (const h of warehouse) {
      low = Math.min(low, h);
      reach.push(low);
    }
    const asc = boxes.slice().sort((x, y) => x - y);
    let next = 0;
    for (let r = reach.length - 1; r >= 0 && next < asc.length; r--) {
      if ((asc[next] ?? Infinity) <= (reach[r] ?? 0)) next++;
    }
    return next;
  },
  format: (o) => `${String(o)} box${o === 1 ? '' : 'es'}`,
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['room'] === 'number' && v['room'] < input.warehouse.length) marks['room'] = v['room'];
    if (typeof v['r'] === 'number' && v['r'] < input.warehouse.length) marks['r'] = v['r'];
    const k = typeof v['room'] === 'number' ? v['room'] : 0;
    const settled = input.warehouse.flatMap((_, idx) => (idx < k ? [idx] : []));
    return arrayViz(input.warehouse, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every count, largest first, checking it room by room',
    idea: 'For k from the most possible down to 1, test whether the k smallest boxes fit into the first k rooms: the t-th smallest box goes to room k − 1 − t, and a box fits a room when it is no taller than every room up to and including it. The first k that passes is the answer. Each test rescans the rooms, so the cost is about n³.',
    watch: ['k', 't', 'ok', 'r', 'cap'],
    listing: `function solve({ boxes, warehouse }) {
  const b = boxes.slice().sort((x, y) => x - y);
  const n = warehouse.length;
  let k = 0;
  let t = 0;
  let ok = true;
  let cap = 0;
  let r = 0;
  for (k = Math.min(b.length, n); k > 0; k--) {
    ok = true;
    for (t = 0; t < k && ok; t++) {
      cap = warehouse[0];
      for (r = 1; r <= k - 1 - t; r++) {
        cap = Math.min(cap, warehouse[r]);
      }
      if (b[t] > cap) {
        ok = false;
      }
    }
    if (ok) {
      return k;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the box heights from smallest to largest, b.', 'If k boxes fit at all, the k smallest boxes fit too, so only they need testing.', 'slice copies; x - y sorts numbers by value.', 'Testing every subset of boxes would cost 2^n.', 'Choosing the easiest candidates first.'),
      N(3, 'Stores the number of rooms, n.', 'It bounds both the count of boxes and the room indices.', 'Reads warehouse.length once.', 'Writing warehouse.length everywhere is the same, just longer.', 'Naming a size used several times.'),
      N(4, 'Declares k, the number of boxes being tested.', 'Declared before the loops so the panel shows it at every step.', 'A let set to 0; the for loop starts it at the largest possible count.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Declares t, the box being checked (t-th smallest).', 'Each of the k boxes needs its own room check.', 'A let set to 0; the middle loop resets it.', 'Pairing boxes and rooms with two arrays is another layout.', 'Keeping watched loop counters in scope.'),
      N(6, 'Declares ok, whether every box tested so far fits.', 'One box that does not fit makes the whole count k fail.', 'A boolean set to true before each test.', 'Returning from a helper function would replace the flag.', 'Pass/fail flags in nested checks.'),
      N(7, 'Declares cap, the tallest box that can reach a given room.', 'A box must pass under every room on its way in, so the lowest of them limits it.', 'A let set to 0, recomputed for every box.', 'Precomputing all caps once is the key saving of the faster approach.', 'Running minimum along a path.'),
      N(8, 'Declares r, the room being read while computing cap.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the inner loop starts it at 1.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(9, 'Tries counts from the largest possible down to 1.', 'The first count that works is the maximum, so the search can stop there.', 'k starts at the smaller of the box count and the room count.', 'Counting upwards would need to test every k up to the first failure.', 'Searching downward for a maximum.'),
      N(10, 'Assumes this count works until a box fails.', 'The check below flips ok on the first box that does not fit.', 'A plain assignment to true.', 'Counting failures instead of a flag works too.', 'Resetting a pass/fail flag per candidate.'),
      N(11, 'Checks the k smallest boxes one by one, stopping at the first failure.', 'Every chosen box must fit its room for the count to work.', 't runs from 0 to k − 1 while ok is still true.', 'Checking all boxes even after a failure would waste steps.', 'Verifying every item of a candidate answer.'),
      N(12, 'Starts cap at the height of the first room.', 'Every box passes through room 0 on its way in.', 'Reads warehouse[0].', 'Starting at Infinity and including room 0 in the loop is the same.', 'Starting a running minimum.'),
      N(13, 'Walks the rooms from 1 up to this box\'s room, k − 1 − t.', 'The smallest box goes deepest (room k − 1) and taller boxes nearer the door.', 'r runs from 1 to k − 1 − t.', 'Putting the smallest box at the door would block taller boxes behind it.', 'Rescanning a path for its lowest point.'),
      N(14, 'Lowers cap to this room\'s height if it is lower.', 'The lowest room on the way decides what can pass.', 'Math.min of cap and warehouse[r].', 'An if (warehouse[r] < cap) does the same.', 'Updating a running minimum.'),
      N(16, 'Checks whether box t is taller than what can reach its room.', 'A taller box would get stuck on the way in.', 'Compares b[t] with cap.', 'Using >= would refuse a box exactly as tall as the room.', 'Fit test for one item.'),
      N(17, 'Marks this count as failed.', 'One box cannot reach its room, so k boxes do not fit this way.', 'ok becomes false, which also stops the middle loop.', 'A break would leave only the inner loop at once.', 'Signalling failure to an outer loop.'),
      N(20, 'Checks whether all k boxes fitted.', 'Counts are tried from the largest, so the first success is the answer.', 'Reads the ok flag left by the box checks.', 'Storing k and breaking would also work.', 'Stopping a downward search at the first success.'),
      N(21, 'Returns k, the largest count that fits.', 'Every larger count failed before this one.', 'Leaves the function with k.', 'Continuing the search would only find smaller counts.', 'Reporting the maximum found by a downward search.'),
      N(24, 'Returns 0: not even one box fits.', 'Even the smallest box is taller than the first room.', 'The loop ended without a success.', 'Returning -1 would misread the question, which asks for a count.', 'The "nothing works" result of a search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n)', reason: 'Up to n counts are tested; each checks up to n boxes and rescans up to n rooms for each. The sorted copy of the boxes takes O(n).' },
  },
  optimal: {
    name: 'Tallest boxes first, filling rooms from the door',
    idea: 'Sort the boxes from tallest to shortest and walk the rooms from the door. If the current box fits the current room, it takes that room; otherwise it fits nowhere deeper either, so drop it. Every earlier box was at least as tall and passed the rooms before, so only the current room needs checking.',
    watch: ['b', 'i', 'room'],
    listing: `function solve({ boxes, warehouse }) {
  const b = boxes.slice().sort((x, y) => y - x);
  let room = 0;
  let i = 0;
  for (i = 0; i < b.length && room < warehouse.length; i++) {
    if (b[i] <= warehouse[room]) {
      room++;
    }
  }
  return room;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the box heights from tallest to shortest, b.', 'Tall boxes are the hardest to place, so they get first pick of the rooms near the door.', 'slice copies; y - x sorts numbers in decreasing order.', 'Sorting ascending and filling from the back room is the other common greedy.', 'Placing the most constrained items first.'),
      N(3, 'Sets room to 0, the first free room from the door.', 'room is also the number of boxes placed so far.', 'A let set to 0: no box is placed yet.', 'Keeping a separate counter would always equal room.', 'A pointer that doubles as a count.'),
      N(4, 'Declares i, the box being tried.', 'Declared before the loop so the panel shows it at every step.', 'A let set to 0; the for loop resets it.', 'Declaring it in the for header hides it outside the loop.', 'Keeping watched loop counters in scope.'),
      N(5, 'Tries each box, tallest first, while free rooms remain.', 'Once every room is taken no more boxes can enter.', 'i runs over b; the loop also stops when room reaches the number of rooms.', 'Looping over rooms and searching for a box costs more.', 'A two-pointer greedy over two lists.'),
      N(6, 'Checks whether box i fits in the current room.', 'All earlier rooms held boxes at least this tall, so this box passes them; only this room\'s height is new.', 'Compares b[i] with warehouse[room].', 'Precomputing the lowest room so far is needed only when boxes come in another order.', 'The fit test of the greedy.'),
      N(7, 'Places the box and moves to the next room.', 'The box sits in this room; the next box must go one room deeper.', 'room grows by one.', 'A box that does not fit is simply skipped: shorter boxes come later.', 'Advancing the placement pointer.'),
      N(10, 'Returns the number of boxes placed.', 'room counts the rooms filled, one box each.', 'Leaves the function with room.', 'Counting separately would give the same number.', 'Reporting the result of a greedy fill.'),
    ],
    complexity: { time: 'O(m log m + n)', space: 'O(m)', reason: 'Sorting the m boxes costs O(m log m); the walk moves through boxes and rooms once, O(m + n). The sorted copy takes O(m).' },
  },
  teaching: {
    statement: 'A warehouse is a row of rooms with given heights, open only at the left end. Boxes (also with heights) are pushed in from the left, one per room, and cannot be stacked; a box cannot pass under a room lower than itself, and it blocks the boxes behind it. You may choose which boxes to use and in what order. Return the most boxes that can be placed.',
    inputFormat: `boxes: 1 to ${String(MAX)} box heights. warehouse: 1 to ${String(MAX)} room heights from the entrance inward. All whole numbers from 1 to ${String(HI)}.`,
    outputFormat: 'One number: the largest count of boxes that can be put inside, shown as "k boxes".',
    intuition: 'What a room can take is limited by the lowest room on the way to it. Tall boxes are the fussy ones, so give them the rooms nearest the door; going tallest-first, a box that does not fit the current room will not fit any deeper room, so it is skipped.',
    bruteForce: 'For each count k from the largest down, test whether the k smallest boxes fit the first k rooms (smallest deepest), rescanning the rooms for each box: O(n³).',
    optimal: 'Sort boxes tallest first, walk rooms from the door, place a box when it fits the current room and skip it otherwise: O(m log m + n).',
    edgeCases: ['One box and one room: it fits exactly when the box is no taller than the room.', 'No box fits through the first room: the answer is 0.', 'More boxes than rooms: at most one box per room.', 'A low room early on limits every room behind it.'],
    mistakes: ['Comparing a box only with its own room, forgetting the lower rooms it has to pass (only safe when boxes come tallest-first).', 'Stopping at the first box that does not fit instead of trying shorter ones.', 'Letting more boxes in than there are rooms.'],
    hints: ['Which room limits a box that has to reach room 4?', 'If the tallest remaining box does not fit the next free room, can it fit any room deeper in?'],
    interview: 'Clarify that boxes enter only from the left, cannot be stacked and may be reordered. Explain the "lowest room so far" limit, then either greedy: tallest boxes from the door, or shortest boxes from the back using prefix minimums.',
  },
  examples: [
    { name: 'Every box finds a room', raw: { boxes: '3, 6, 2, 5', warehouse: '7, 5, 6, 2, 4' }, why: 'Tallest first: 6, 5 and 3 take rooms 0–2 and 2 squeezes under the low room 3, so all 4 boxes fit.' },
    { name: 'Low room blocks the back', raw: { boxes: '9, 4, 8', warehouse: '8, 3, 7, 6' }, why: 'Room 1 is only 3 high, so nothing passes it; 9 does not fit at all and only one box gets in.' },
    { name: 'Nothing fits', raw: { boxes: '6', warehouse: '5' }, why: 'The smallest input: the only box is taller than the only room, so the answer is 0.' },
    { name: 'More boxes than rooms', raw: { boxes: '1, 1, 1, 1, 2', warehouse: '2, 2' }, why: 'Only two rooms exist, so at most two boxes go in even though all are small.' },
  ],
  generate(rand) {
    const hi = rand() < 0.5 ? 6 : HI;
    const m = randInt(rand, 1, MAX);
    const n = randInt(rand, 1, MAX);
    return {
      boxes: Array.from({ length: m }, () => randInt(rand, 1, hi)).join(', '),
      warehouse: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', '),
    };
  },
});
