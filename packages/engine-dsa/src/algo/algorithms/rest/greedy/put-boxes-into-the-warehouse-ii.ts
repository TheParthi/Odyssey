import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly boxes: number[];
  readonly warehouse: number[];
}

const MAX = 6;

const header = solveNote(
  'returns the most boxes that can be pushed into the warehouse from its two ends',
  'boxes and warehouse',
  'A plain function is enough; both lists are only read and one count comes back.',
  'Loading items through narrow openings at both ends of a corridor, shelf or tunnel.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);
const list = (v: unknown): number[] => (Array.isArray(v) ? (v as number[]) : []);

export const putBoxesIntoTheWarehouseIi = problem<In, number>({
  id: 'put-boxes-into-the-warehouse-ii',
  title: 'Put Boxes into the Warehouse II',
  source: restCredit(445, 'Put Boxes into the Warehouse II', [
    page('TakeUForward practice page: "Put Boxes into the Warehouse II"', 'https://takeuforward.org/practice/dsa/put-boxes-into-the-warehouse-ii'),
    doocs(1580, 'Put Boxes Into the Warehouse II'),
    leetcode('put-boxes-into-the-warehouse-ii', 1580, 'Put Boxes Into the Warehouse II'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0445'],
  fields: [
    { name: 'boxes', label: 'Box heights', hint: `Whole numbers from 1 to 99, separated by commas. 1 to ${S(MAX)} boxes.` },
    { name: 'warehouse', label: 'Room heights, left to right', hint: `Whole numbers from 1 to 99, separated by commas. 1 to ${S(MAX)} rooms.` },
  ],
  limits: `1–${S(MAX)} boxes and 1–${S(MAX)} rooms, heights 1–99. (The original allows 100,000 of each with heights up to 10^9.)`,
  parse(raw): Parsed<In> {
    const b = intList(raw['boxes'], 'boxes', { min: 1, max: MAX, lo: 1, hi: 99 });
    if (!b.ok) return b;
    const w = intList(raw['warehouse'], 'warehouse', { min: 1, max: MAX, lo: 1, hi: 99 });
    if (!w.ok) return w;
    return { ok: true, input: { boxes: b.input, warehouse: w.input } };
  },
  oracle({ boxes, warehouse }) {
    const n = warehouse.length;
    const memo = new Map<number, number>();
    const go = (rooms: number, used: number): number => {
      const key = rooms * 128 + used;
      const hit = memo.get(key);
      if (hit !== undefined) return hit;
      let best = 0;
      boxes.forEach((h, b) => {
        if (((used >> b) & 1) === 1) return;
        let p = -1;
        while (p + 1 < n && ((rooms >> (p + 1)) & 1) === 0 && (warehouse[p + 1] ?? 0) >= h) p++;
        if (p >= 0) best = Math.max(best, 1 + go(rooms | (1 << p), used | (1 << b)));
        let q = n;
        while (q - 1 >= 0 && ((rooms >> (q - 1)) & 1) === 0 && (warehouse[q - 1] ?? 0) >= h) q--;
        if (q < n) best = Math.max(best, 1 + go(rooms | (1 << q), used | (1 << b)));
      });
      memo.set(key, best);
      return best;
    };
    return go(0, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = num(v['i']);
    return arrayViz(input.warehouse, { marks: i >= 0 && i < input.warehouse.length ? { i } : {}, highlight: i >= 0 && i < input.warehouse.length ? [i] : [] });
  },
  brute: {
    name: 'Scan both sides of every room, then try each count',
    idea: 'For each room, scan everything to its left and everything to its right to find the tallest box that can reach it from either end. Then try putting in the c smallest boxes for c from the most possible down to 1: they fit if the largest of them goes in the room with the most clearance, the next largest in the next, and so on.',
    watch: ['i', 'k', 'fromLeft', 'fromRight', 'reach', 'small', 'c', 'ok'],
    pic(v, input, line) {
      if (line <= 21) {
        const i = num(v['i']);
        const k = num(v['k']);
        const marks: Record<string, number> = {};
        if (i >= 0 && i < input.warehouse.length) marks['i'] = i;
        if (k >= 0 && k < input.warehouse.length && line >= 13) marks['k'] = k;
        return arrayViz(input.warehouse, { marks, highlight: Object.values(marks) });
      }
      const reach = list(v['reach']);
      const k = num(v['k']);
      const c = num(v['c']);
      return arrayViz(reach, { marks: k >= 0 && k < reach.length ? { k } : {}, highlight: k >= 0 && k < reach.length ? [k] : [], range: c > 0 && c <= reach.length ? [0, c - 1] : null });
    },
    listing: `function solve({ boxes, warehouse }) {
  const n = warehouse.length;
  const reach = [];
  const small = boxes.slice().sort((x, y) => x - y);
  let i = 0;
  let k = 0;
  let fromLeft = 0;
  let fromRight = 0;
  let c = 0;
  let ok = true;
  for (i = 0; i < n; i++) {
    fromLeft = warehouse[i];
    for (k = 0; k < i; k++) {
      fromLeft = Math.min(fromLeft, warehouse[k]);
    }
    fromRight = warehouse[i];
    for (k = i + 1; k < n; k++) {
      fromRight = Math.min(fromRight, warehouse[k]);
    }
    reach.push(Math.max(fromLeft, fromRight));
  }
  reach.sort((x, y) => y - x);
  for (c = Math.min(small.length, n); c > 0; c--) {
    ok = true;
    for (k = 0; k < c; k++) {
      if (small[c - 1 - k] > reach[k]) {
        ok = false;
      }
    }
    if (ok) {
      return c;
    }
  }
  return 0;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rooms, n.', 'Every room gets its own clearance value.', 'Reads warehouse.length once.', 'Using warehouse.length everywhere is equivalent.', 'Sizing the room loops.'),
      N(3, 'Creates reach, the tallest box each room can receive.', 'A room\'s own height is not enough: the box must also pass every room on its way in.', 'Filled with one value per room by the loop below.', 'Computing it on demand inside the fit test would repeat the scans.', 'Turning a path constraint into one number per position.'),
      N(4, 'Makes a copy of the boxes sorted from smallest to largest, small.', 'If c boxes fit, the c smallest boxes fit too, so only those need checking.', 'slice copies; the comparator x - y sorts by value.', 'Trying every subset of boxes would give the same answer far more slowly.', 'Choosing the cheapest items first.'),
      N(5, 'Declares the room index i before the loops.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; the for header sets it again.', 'A let in the for header would be hidden before the loop.', 'Watched loop counters.'),
      N(6, 'Declares the inner index k, reused by several loops.', 'It walks the rooms on each side, and later the boxes being checked.', 'Starts at 0; each for header sets it again.', 'Separate names for each loop would be clearer but add variables.', 'Watched loop counters.'),
      N(7, 'Declares fromLeft, the lowest ceiling on the way in from the left.', 'A box entering from the left must pass every room up to i.', 'Recomputed for each room.', 'A running prefix minimum avoids the rescan; that is the optimal version.', 'Bottleneck of a path.'),
      N(8, 'Declares fromRight, the lowest ceiling on the way in from the right.', 'A box entering from the right must pass every room from the end down to i.', 'Recomputed for each room.', 'A suffix minimum array avoids the rescan.', 'Bottleneck of a path.'),
      N(9, 'Declares c, how many boxes are being tried.', 'The answer is the largest c that fits.', 'Set by the second loop.', 'A binary search on c also works, since fitting is monotone.', 'Searching for the largest feasible count.'),
      N(10, 'Declares ok, whether the current c boxes fit.', 'One failing box rules out this c.', 'Reset to true for each c.', 'Returning early from a helper would hide the steps.', 'A pass/fail flag.'),
      N(11, 'Walks every room i.', 'Each room needs its own clearance value.', 'i runs from 0 to n - 1.', 'There is no shortcut in this brute version.', 'Per-position computation.'),
      N(12, 'Starts fromLeft at room i\'s own height.', 'A box must fit in the room itself as well as on the way.', 'Plain assignment.', 'Starting at Infinity and including room i in the loop is the same.', 'Initialising a minimum.'),
      N(13, 'Walks every room to the left of i.', 'A left entry passes through all of them.', 'k runs from 0 to i - 1.', 'Remembering the previous room\'s value avoids this loop.', 'Rescanning a prefix.'),
      N(14, 'Lowers fromLeft to the smallest ceiling seen.', 'The lowest room on the path limits the box.', 'Math.min of the current value and room k.', 'An if with assignment is the same.', 'Running minimum over a path.'),
      N(16, 'Starts fromRight at room i\'s own height.', 'Same reasoning as from the left.', 'Plain assignment.', 'Starting at Infinity and including room i is the same.', 'Initialising a minimum.'),
      N(17, 'Walks every room to the right of i.', 'A right entry passes through all of them.', 'k runs from i + 1 to n - 1.', 'A suffix minimum array avoids this loop.', 'Rescanning a suffix.'),
      N(18, 'Lowers fromRight to the smallest ceiling seen.', 'The lowest room on that path limits the box.', 'Math.min of the current value and room k.', 'An if with assignment is the same.', 'Running minimum over a path.'),
      N(20, 'Records the better of the two entrances for room i.', 'A box may come in from whichever end is more open.', 'Math.max of the two bottlenecks.', 'Taking the minimum would wrongly require both entrances to work.', 'Best of two routes.'),
      N(22, 'Sorts the reach values from largest to smallest.', 'The roomiest rooms should take the largest boxes.', 'The comparator y - x orders downward.', 'Sorting upward and indexing from the end works too.', 'Pairing sorted lists.'),
      N(23, 'Tries box counts from the most possible down to 1.', 'The first count that fits is the answer.', 'c starts at min(number of boxes, number of rooms).', 'Counting up and remembering the last success is the same.', 'Searching downward for the largest feasible size.'),
      N(24, 'Assumes the c boxes fit until a box fails.', 'Each c is tested from scratch.', 'ok becomes true.', 'Counting failures instead of a flag also works.', 'Resetting a pass/fail flag.'),
      N(25, 'Walks the c chosen boxes, largest first.', 'The k-th largest box is matched with the k-th roomiest room.', 'k runs from 0 to c - 1.', 'Any other pairing can only make a fit look impossible when it is possible.', 'Checking a sorted matching.'),
      N(26, 'Checks whether this box is taller than its room allows.', 'If the k-th largest box cannot use the k-th roomiest room, the c boxes cannot all fit.', 'small[c - 1 - k] is the k-th largest of the c smallest boxes.', 'Breaking out on the first failure saves steps.', 'Testing one pair of a matching.'),
      N(27, 'Marks this count as not fitting.', 'At least one box has nowhere to go.', 'ok becomes false.', 'Returning straight to the next c needs a labelled continue.', 'Recording a failed test.'),
      N(30, 'Checks whether all c boxes fit.', 'If so, c is the largest count that works.', 'Reads the flag set by the inner loop.', 'Checking inside the inner loop would decide too early.', 'Accepting the first feasible size.'),
      N(31, 'Returns c boxes.', 'Larger counts were already ruled out.', 'Leaves the function.', 'Storing c and breaking is the same.', 'The end of a downward search.'),
      N(34, 'Returns 0 when not even one box fits.', 'Every count from the top down to 1 failed.', 'The loop finished without returning.', 'Returning c after the loop gives the same 0.', 'The fall-back answer.'),
    ],
    complexity: { time: 'O(n² + m log m + min(m, n)²)', space: 'O(n + m)', reason: 'Each room rescans the rooms on both sides (n² in total); then each count c checks up to c boxes. reach and the sorted copy of the boxes take linear memory.' },
  },
  optimal: {
    name: 'Prefix and suffix minimums, then match sorted lists',
    idea: 'The lowest ceiling met from the left up to each room is a running minimum, and the same from the right; one pass each. A room can take the larger of its two values. Sort those clearances and the boxes upward, then give each room in turn the smallest box still waiting if it fits.',
    watch: ['i', 'left', 'right', 'reach', 'small', 'b'],
    pic(v, input, line) {
      const i = num(v['i']);
      if (line <= 16) return arrayViz(input.warehouse, { marks: i >= 0 && i < input.warehouse.length ? { i } : {}, highlight: i >= 0 && i < input.warehouse.length ? [i] : [] });
      const reach = list(v['reach']);
      const ok = i >= 0 && i < reach.length;
      return arrayViz(reach, { marks: ok ? { i } : {}, highlight: ok ? [i] : [], settled: line >= 21 && ok ? reach.map((_, k) => k).filter((k) => k < i) : [] });
    },
    listing: `function solve({ boxes, warehouse }) {
  const n = warehouse.length;
  const left = new Array(n).fill(0);
  const right = new Array(n).fill(0);
  const reach = new Array(n).fill(0);
  const small = boxes.slice().sort((x, y) => x - y);
  let i = 0;
  let b = 0;
  left[0] = warehouse[0];
  for (i = 1; i < n; i++) {
    left[i] = Math.min(left[i - 1], warehouse[i]);
  }
  right[n - 1] = warehouse[n - 1];
  for (i = n - 2; i >= 0; i--) {
    right[i] = Math.min(right[i + 1], warehouse[i]);
  }
  for (i = 0; i < n; i++) {
    reach[i] = Math.max(left[i], right[i]);
  }
  reach.sort((x, y) => x - y);
  for (i = 0; i < n && b < small.length; i++) {
    if (small[b] <= reach[i]) {
      b++;
    }
  }
  return b;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rooms, n.', 'All three helper arrays have one slot per room.', 'Reads warehouse.length once.', 'Using warehouse.length everywhere is equivalent.', 'Sizing helper arrays per room.'),
      N(3, 'Creates left: the lowest ceiling from the left end up to each room.', 'A box entering from the left must pass every one of those rooms.', 'n zeros, filled by a running minimum.', 'Rescanning the prefix for each room is the brute force\'s O(n²).', 'Prefix minimum over a path.'),
      N(4, 'Creates right: the lowest ceiling from the right end down to each room.', 'A box entering from the right must pass those rooms.', 'n zeros, filled by a running minimum from the end.', 'Rescanning the suffix for each room costs O(n²).', 'Suffix minimum over a path.'),
      N(5, 'Creates reach: the tallest box each room can receive from either end.', 'This turns the path rule into one number per room.', 'n zeros, filled from left and right.', 'Overwriting warehouse in place saves memory but changes the input.', 'Combining two directions.'),
      N(6, 'Makes a copy of the boxes sorted from smallest to largest, small.', 'Small boxes fit more rooms, so they should be placed first.', 'slice copies; x - y sorts by value.', 'Sorting the input itself would change the caller\'s data.', 'Greedy by smallest item first.'),
      N(7, 'Declares the room index i, reused by every loop.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; each for header sets it again.', 'A let in each header is equivalent but hidden between loops.', 'Watched loop counters.'),
      N(8, 'Declares b, the next box to place, which is also the number placed.', 'Boxes are placed smallest first, so the count and the index are the same.', 'Starts at 0, nothing placed yet.', 'A separate counter would always equal b.', 'One pointer per sorted list.'),
      N(9, 'Sets left[0] to the first room\'s height.', 'From the left, room 0 is entered directly.', 'Plain copy of warehouse[0].', 'Starting the loop at 0 with a special case does the same.', 'Seeding a prefix minimum.'),
      N(10, 'Walks the rooms from the second one rightwards.', 'Each room\'s value builds on the one before it.', 'i runs from 1 to n - 1.', 'Rescanning from 0 each time is the brute force.', 'Building a prefix minimum.'),
      N(11, 'Takes the smaller of the previous bottleneck and this room.', 'Passing up to room i means passing up to i - 1 and also fitting in i.', 'Math.min of left[i - 1] and warehouse[i].', 'An if with assignment is the same.', 'Running minimum.'),
      N(13, 'Sets right[n - 1] to the last room\'s height.', 'From the right, the last room is entered directly.', 'Plain copy of warehouse[n - 1].', 'Starting the loop at n - 1 with a special case is the same.', 'Seeding a suffix minimum.'),
      N(14, 'Walks the rooms from the second-to-last one leftwards.', 'Each value builds on the room to its right.', 'i runs from n - 2 down to 0.', 'Reversing the array and reusing the prefix code is equivalent.', 'Building a suffix minimum.'),
      N(15, 'Takes the smaller of the next bottleneck and this room.', 'Passing down to room i from the right means passing i + 1 and fitting in i.', 'Math.min of right[i + 1] and warehouse[i].', 'An if with assignment is the same.', 'Running minimum.'),
      N(17, 'Walks every room once more.', 'Each room combines its two directions.', 'i runs from 0 to n - 1.', 'Merging this into the suffix loop saves a pass.', 'Combining per-position values.'),
      N(18, 'Records the larger of the two bottlenecks for room i.', 'A box may use whichever entrance is more open.', 'Math.max of left[i] and right[i].', 'The minimum would wrongly require both entrances.', 'Best of two routes.'),
      N(20, 'Sorts the clearances from smallest to largest.', 'Matching two sorted lists greedily wastes no room.', 'The comparator x - y sorts upward.', 'Sorting downward and walking from the end is the same.', 'Pairing sorted lists.'),
      N(21, 'Walks the rooms from tightest to roomiest while boxes remain.', 'Each room is offered the smallest box not yet placed.', 'i walks the rooms; b < small.length stops when all boxes are in.', 'Walking boxes and searching for a room costs more.', 'Two pointers over two sorted lists.'),
      N(22, 'Checks whether the smallest waiting box fits this room.', 'If it does not fit, no waiting box does, so the room stays empty.', 'Compares small[b] with reach[i].', 'Trying a bigger box here could only use the room worse.', 'Greedy matching test.'),
      N(23, 'Places that box and moves to the next one.', 'Using the tightest room that fits saves roomier rooms for bigger boxes.', 'b grows by one, to the next box.', 'Recording which room each box took would allow printing the plan.', 'Greedy matching step.'),
      N(26, 'Returns how many boxes were placed.', 'b counts every box that found a room.', 'b is at most the number of boxes and rooms.', 'Returning the placement itself is a different question.', 'The end of a two-pointer matching.'),
    ],
    complexity: { time: 'O(n log n + m log m)', space: 'O(n + m)', reason: 'Building left, right and reach takes three linear passes; sorting the rooms and the boxes dominates. The helper arrays and the sorted copy take linear memory.' },
  },
  teaching: {
    statement: 'A warehouse is a row of rooms, each with a ceiling height, and it is open at both ends. Boxes are pushed in one at a time from either end; a box slides through rooms only while each ceiling is at least as tall as the box, and it cannot pass a room that already holds a box. Boxes cannot be stacked, and you choose which boxes to use and in what order. Return the most boxes that can end up inside.',
    inputFormat: 'boxes: the heights of the boxes. warehouse: the ceiling heights of the rooms, from the left end to the right end.',
    outputFormat: 'One whole number: the largest number of boxes that can be placed in the warehouse.',
    intuition: 'Getting to a room from the left means fitting under the lowest ceiling on the way, and likewise from the right. So each room has a clearance: the larger of its two bottlenecks. After that the order of rooms no longer matters; it is a plain matching of box heights to clearances, best done with both lists sorted.',
    bruteForce: 'Rescan both sides of every room to get its clearance (O(n²)), then try counts of the smallest boxes from the largest down until one fits.',
    optimal: 'Prefix and suffix minimums give every clearance in O(n); sort clearances and boxes and match the smallest box to the tightest room that fits: O(n log n + m log m).',
    edgeCases: ['One room and one box: 1 if the box fits, 0 otherwise.', 'No box fits through either entrance: the answer is 0.', 'A tall room hidden behind a low room on one side can still be reached from the other end.', 'More boxes than rooms: at most one box per room.'],
    mistakes: ['Using only the left-to-right bottleneck, ignoring the right entrance.', 'Using a room\'s own height without the rooms in front of it.', 'Taking the minimum of the two bottlenecks instead of the maximum.', 'Placing the largest boxes first in the tightest rooms.'],
    hints: ['What is the tallest box that can reach room i from the left? From the right?', 'Once every room has one clearance number, does the position of the rooms still matter?', 'Which box should the tightest room get?'],
    interview: 'Reduce the path rule to a per-room clearance with prefix and suffix minimums, then explain the sorted greedy matching and why the smallest boxes are always the right ones to use. Mention that the clearances form a valley, so filling from both ends in this order is physically possible.',
  },
  examples: [
    { name: 'Some boxes are too tall', raw: { boxes: '6, 2, 5, 3', warehouse: '4, 7, 2, 6, 5' }, why: 'Clearances are 4, 4, 2, 5, 5: the room of height 7 is hidden behind the 4 on the left and the 2 on the right. Boxes 2, 3 and 5 fit; 6 does not: 3.' },
    { name: 'Both entrances are used', raw: { boxes: '7, 8, 2', warehouse: '8, 1, 9' }, why: 'The middle ceiling is 1, so only the two outer rooms can hold a box. The 7 enters from the left and the 8 from the right: 2.' },
    { name: 'Nothing fits', raw: { boxes: '9, 8', warehouse: '3, 5, 4' }, why: 'Every box is taller than both entrances, so the answer is 0.' },
    { name: 'One room, one box', raw: { boxes: '4', warehouse: '4' }, why: 'The smallest input; a box exactly as tall as the ceiling fits.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, MAX);
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 9 : 99;
    const boxes = Array.from({ length: m }, () => randInt(rand, 1, hi));
    const warehouse = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { boxes: boxes.join(', '), warehouse: warehouse.join(', ') };
  },
});
