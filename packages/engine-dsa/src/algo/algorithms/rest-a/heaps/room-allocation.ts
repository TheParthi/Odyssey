import type { Parsed, Viz } from '../../../types.js';
import { N, err, nums, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly customers: number[][];
}

const MAX = 8;
const DAYS = 30;
const INT = /^\d+$/;

const header = solveNote(
  'returns the number of rooms needed followed by the room given to each customer, in input order',
  'customers, a list of [arrival day, departure day] pairs',
  'A plain function; the guests are visited through a sorted list of their positions so the answer keeps input order.',
  'Allocation of reusable resources: hotel rooms, meeting rooms, parking bays, CPU cores for timed jobs.',
);

function parseCustomers(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('customers', 'Enter at least one stay as "arrival departure", one per line or separated by ;.');
  if (parts.length > MAX) return err('customers', `${String(parts.length)} stays is over the limit of ${String(MAX)}.`);
  const customers: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('customers', `"${part}" should be two whole numbers: arrival day and departure day.`);
    const a = Number(t[0]);
    const d = Number(t[1]);
    if (a < 1 || d > DAYS) return err('customers', `"${part}": days must be between 1 and ${String(DAYS)}.`);
    if (a > d) return err('customers', `"${part}": the arrival day must not be after the departure day.`);
    customers.push([a, d]);
  }
  return { ok: true, input: { customers } };
}

function stayPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const items = input.customers.map(([a, d], id) => ({ id, start: a ?? 0, end: d ?? 0 }));
  const order = input.customers.map((_, id): number => id).sort((x, y) => (input.customers[x]?.[0] ?? 0) - (input.customers[y]?.[0] ?? 0) || x - y);
  const room = nums(v['room']);
  const chosen = room.flatMap((r, id) => (r > 0 ? [id] : []));
  const g = v['g'];
  return { kind: 'intervals', items, order, chosen, rejected: [], current: typeof g === 'number' && g < items.length ? g : null, boundary: null };
}

export const roomAllocation = problem<In, number[]>({
  id: 'room-allocation',
  title: 'Room Allocation',
  source: restCredit(1197, 'Room Allocation', [
    tufPage('room-allocation', 'Room Allocation'),
    page('CSES Problem Set: "Room Allocation" (similar task)', 'https://cses.fi/problemset/task/1164', 'related'),
  ]),
  family: 'heap',
  catalogueIds: ['t1197'],
  fields: [{ name: 'customers', label: 'Stays', hint: `One stay per line (or separated by ;) as "arrival departure", e.g. "2 5". Days 1 to ${String(DAYS)}, arrival ≤ departure. 1 to ${String(MAX)} stays.` }],
  limits: `1–${String(MAX)} stays; 1 ≤ arrival ≤ departure ≤ ${String(DAYS)}. (The original allows 200,000 stays with days up to 10^9.) Any valid allocation is accepted in the original; here guests are served by arrival (ties: earlier in the list first) and each takes the lowest-numbered free room, so the answer is one fixed list.`,
  parse: (raw) => parseCustomers(raw['customers']),
  oracle({ customers }) {
    const room: number[] = customers.map((): number => 0);
    const done: number[] = [];
    const queue = customers.map((_, id): number => id);
    queue.sort((x, y) => (customers[x]?.[0] ?? 0) - (customers[y]?.[0] ?? 0) || x - y);
    for (const g of queue) {
      const arrive = customers[g]?.[0] ?? 0;
      const taken = new Set<number>();
      for (const h of done) {
        if ((customers[h]?.[1] ?? 0) >= arrive) taken.add(room[h] ?? 0);
      }
      let r = 1;
      while (taken.has(r)) r++;
      room[g] = r;
      done.push(g);
    }
    return [Math.max(...room), ...room];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: stayPic,
  brute: {
    name: 'Scan every room for each guest',
    idea: 'Serve guests by arrival. Keep, for every room opened so far, the day its last guest leaves. A new guest walks the rooms from number 1 and takes the first whose last guest left before the arrival day; if none is free, a new room is opened.',
    watch: ['g', 'r', 'until', 'room'],
    listing: `function solve({ customers }) {
  const order = customers.map((_, i) => i).sort((a, b) => customers[a][0] - customers[b][0] || a - b);
  const until = [];
  const room = new Array(customers.length).fill(0);
  for (const g of order) {
    let r = 0;
    while (r < until.length && until[r] >= customers[g][0]) {
      r++;
    }
    if (r === until.length) {
      until.push(0);
    }
    until[r] = customers[g][1];
    room[g] = r + 1;
  }
  return [until.length, ...room];
}`,
    notes: [
      header,
      N(2, 'Lists the guest positions in order of arrival day.', 'A guest can only reuse a room whose stay is already over, so earlier arrivals must be placed first.', 'Sorts the indices 0..n-1 by arrival, breaking ties by position in the list.', 'Sorting the stays themselves would lose which guest is which.', 'Processing intervals by start time while keeping their identities.'),
      N(3, 'Starts with no rooms open.', 'until[r] will hold the departure day of the latest guest in room r + 1.', 'An empty array that grows when a room is opened.', 'A fixed array of size n would also work, with a separate room count.', 'Tracking when each reusable resource becomes free.'),
      N(4, 'Prepares the answer: a room number for every guest, 0 meaning not placed yet.', 'The output lists rooms in the input order, not the arrival order.', 'An array of n zeros indexed by guest position.', 'Pushing in arrival order would scramble the output.', 'Writing results back to the original positions after sorting.'),
      N(5, 'Visits the guests in arrival order.', 'When a guest arrives, every earlier guest is already placed.', 'for…of over the sorted positions.', 'Visiting in input order could give a room away that an earlier arrival needs.', 'The main sweep of an interval allocation.'),
      N(6, 'Starts the room search at room 1 (index 0).', 'The lowest-numbered free room is wanted, so the scan goes upwards.', 'r is an index into until.', 'Starting from the last room would pick a high number first.', 'A linear search for the first fitting slot.'),
      N(7, 'Skips rooms whose guest is still there on the arrival day.', 'A room is free only if its last guest left strictly before this guest arrives.', 'Loops while r is a valid room and until[r] is on or after the arrival day.', 'Using > instead of >= would let two guests share a room on the same day.', 'First-fit search over resources.'),
      N(8, 'Moves on to the next room.', 'The current room is still occupied on the arrival day.', 'Adds 1 to r to try the next room.', 'Jumping by more could skip a free room.', 'Advancing a linear scan.'),
      N(10, 'Checks whether every open room is busy.', 'Then the guest needs a brand-new room.', 'r equals the number of open rooms only when the scan found no free one.', 'Keeping a separate flag would say the same thing with an extra variable.', 'Detecting that a first-fit search failed.'),
      N(11, 'Opens a new room.', 'There must be a room at index r before it can be filled.', 'Pushes a placeholder that the next line overwrites.', 'Pushing the departure day here and skipping the next line splits one idea over two branches.', 'Growing the pool of resources on demand.'),
      N(13, 'Books room r + 1 until this guest leaves.', 'The next guest who wants this room must arrive after this departure day.', 'Stores the departure day in until[r].', 'Storing the arrival day would make the room look free too early.', 'Updating the time a resource is released.'),
      N(14, 'Records the room for this guest.', 'The answer reports rooms numbered from 1.', 'Writes r + 1 at the guest\'s original position.', 'Writing r would number rooms from 0.', 'Recording an assignment in input order.'),
      N(16, 'Returns the room count followed by every guest\'s room.', 'The number of rooms ever opened is the minimum needed.', 'Builds a new array with until.length first, then the rooms.', 'Returning only the count would drop the allocation.', 'Packing a count and a list into one result.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'After sorting, each of the n guests may scan all k open rooms; the arrays hold one entry per guest and per room.' },
  },
  optimal: {
    name: 'Two min-heaps: busy rooms and free rooms',
    idea: 'Keep the occupied rooms in a min-heap by departure day and the released rooms in a min-heap by room number. When a guest arrives, release every room whose guest left before that day, then take the smallest free room number, or open a new room if none is free.',
    watch: ['g', 'rooms', 'busy', 'free', 'room', 'c', 'p', 'top'],
    listing: `function solve({ customers }) {
  const order = customers.map((_, i) => i).sort((a, b) => customers[a][0] - customers[b][0] || a - b);
  const busy = [];
  const free = [];
  const room = new Array(customers.length).fill(0);
  let rooms = 0;
  function less(a, b) {
    return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  }
  function push(h, item) {
    h.push(item);
    let c = h.length - 1;
    while (c > 0 && less(h[c], h[(c - 1) >> 1])) {
      [h[c], h[(c - 1) >> 1]] = [h[(c - 1) >> 1], h[c]];
      c = (c - 1) >> 1;
    }
  }
  function pop(h) {
    const top = h[0];
    const last = h.pop();
    if (h.length > 0) {
      h[0] = last;
      let p = 0;
      while (2 * p + 1 < h.length) {
        let c = 2 * p + 1;
        if (c + 1 < h.length && less(h[c + 1], h[c])) c++;
        if (!less(h[c], h[p])) break;
        [h[c], h[p]] = [h[p], h[c]];
        p = c;
      }
    }
    return top;
  }
  for (const g of order) {
    while (busy.length > 0 && busy[0][0] < customers[g][0]) {
      push(free, [pop(busy)[1], 0]);
    }
    if (free.length > 0) {
      room[g] = pop(free)[0];
    } else {
      rooms++;
      room[g] = rooms;
    }
    push(busy, [customers[g][1], room[g]]);
  }
  return [rooms, ...room];
}`,
    notes: [
      header,
      N(2, 'Lists the guest positions in order of arrival day.', 'Rooms are released by time, so guests must be served as time moves forward.', 'Sorts indices by arrival, ties by position in the list.', 'Sorting the stays themselves would lose who is who in the answer.', 'The sweep order of any interval allocation.'),
      N(3, 'Creates the heap of occupied rooms.', 'The room that frees up first must be found quickly.', 'An array used as a binary min-heap of [departure day, room] pairs.', 'A sorted list costs O(k) per insert instead of O(log k).', 'Tracking the next release time among many resources.'),
      N(4, 'Creates the heap of released rooms.', 'The lowest-numbered free room must be found quickly.', 'An array used as a min-heap of [room, 0] pairs, so the same compare works.', 'A plain stack of free rooms would hand out rooms in a different order.', 'Reusing the smallest free id.'),
      N(5, 'Prepares the answer row: one room per guest, in input order.', 'Guests are processed out of order but reported in order.', 'An array of n zeros.', 'Building it in arrival order would need a second pass.', 'Writing results back to original positions.'),
      N(6, 'Counts the rooms opened so far.', 'It is both the next new room number and the final answer k.', 'A plain counter starting at 0.', 'Reading the size of both heaps would give the same number less directly.', 'Counting resources created on demand.'),
      N(7, 'Defines how two heap entries compare.', 'Both heaps need the smaller first field first, with the room number as a tie-break.', 'Takes two pairs and compares them field by field.', 'Comparing only the first field would make tied departures pop in any order.', 'Lexicographic order for heap entries.'),
      N(8, 'Says whether a should come before b.', 'This is the heap order: smaller departure (or room), then smaller room.', 'Compares first fields, then second fields on a tie.', 'Subtracting and checking the sign works too but is harder to read.', 'A tuple compare in one expression.'),
      N(10, 'Defines push: add an item to a heap.', 'Both heaps need inserts that keep the smallest item at the front.', 'Appends and then moves the item up past larger parents.', 'Sorting the whole array after each push costs O(k log k).', 'The insert of a binary heap.'),
      N(11, 'Places the new item at the end of the heap.', 'The end is the only spot that keeps the tree shape complete.', 'Array push adds it after the last leaf.', 'Inserting at the front would break every parent index.', 'The first half of a heap insert.'),
      N(12, 'Starts at the new item\'s position.', 'It will climb while it is smaller than its parent.', 'c is the last index of the array.', 'Starting from the root would need a different walk.', 'Setting up a sift-up.'),
      N(13, 'Keeps climbing while the item is smaller than its parent.', 'A parent must never be larger than its children.', 'The parent of index c is (c - 1) >> 1.', 'Climbing all the way regardless of order would break the heap.', 'The loop of a sift-up.'),
      N(14, 'Swaps the item with its parent.', 'The smaller one must sit above.', 'Destructuring swap of two array cells.', 'A temporary variable swap works the same.', 'One step of a sift-up.'),
      N(15, 'Moves up to the parent\'s position.', 'The item now lives there and may need to climb again.', 'c becomes (c - 1) >> 1.', 'Leaving c unchanged would compare the wrong cells.', 'Advancing a sift-up.'),
      N(18, 'Defines pop: remove and return the smallest item.', 'Arrivals need the earliest departure, and new guests need the lowest free room.', 'Takes the root, moves the last item to the root and sifts it down.', 'Searching the whole array for the minimum costs O(k).', 'The extract-min of a binary heap.'),
      N(19, 'Remembers the smallest item.', 'It is the answer, and the root cell is about to be overwritten.', 'Reads h[0], the root of the heap.', 'Reading it after the overwrite would return the wrong item.', 'Saving the result of an extract-min.'),
      N(20, 'Removes the last item from the array.', 'It will fill the hole at the root, keeping the shape complete.', 'Array pop takes the final cell off.', 'Splicing out index 0 would shift every index and break the tree.', 'The second step of an extract-min.'),
      N(21, 'Checks whether anything is left to fix.', 'If the heap had one item, it is now empty and nothing moves.', 'Compares the length with 0.', 'Skipping the check would write the removed item back into an empty heap.', 'Guarding the empty-heap case of a pop.'),
      N(22, 'Moves the last item to the root.', 'The root is empty after the minimum was taken.', 'Overwrites h[0].', 'Choosing a random item would not keep the tree shape.', 'Refilling the root before a sift-down.'),
      N(23, 'Starts the sift-down at the root.', 'The moved item is probably too large for the top.', 'p is the index being repaired.', 'Starting at a leaf would never move the root.', 'Setting up a sift-down.'),
      N(24, 'Keeps going while p has at least one child.', 'A node with no children is already in place.', 'The left child of p is 2p + 1.', 'Looping to the array end without the check reads undefined children.', 'The loop of a sift-down.'),
      N(25, 'Takes the left child as the candidate.', 'The smaller child must be compared with the parent.', 'Sets c to 2p + 1, the left child index.', 'Always using the left child would break the heap when the right one is smaller.', 'Picking a child in a sift-down.'),
      N(26, 'Switches to the right child if it is smaller.', 'Swapping with the smaller child keeps both subtrees valid.', 'Checks the right child exists and compares with less.', 'Skipping this test is the most common heap bug.', 'Choosing the smaller child.'),
      N(27, 'Stops when the parent is no larger than its smaller child.', 'Then the heap order holds everywhere again.', 'Breaks out of the loop.', 'Continuing would make needless swaps or wrong ones.', 'The early exit of a sift-down.'),
      N(28, 'Swaps the parent with its smaller child.', 'The smaller value must move up.', 'Destructuring swap.', 'A temporary variable swap is equivalent.', 'One step of a sift-down.'),
      N(29, 'Follows the moved item down.', 'It may still be larger than its new children.', 'Sets p to c, the child it swapped with.', 'Restarting from the root each time costs more.', 'Advancing a sift-down.'),
      N(32, 'Returns the smallest item.', 'The caller needs the departure pair or the free room.', 'Returns the saved top.', 'Returning h[0] would give the new root instead.', 'Finishing an extract-min.'),
      N(34, 'Visits the guests in arrival order.', 'Each arrival first releases the rooms that are already empty.', 'for…of over the sorted positions.', 'Input order would release rooms at the wrong times.', 'The main sweep of an interval allocation.'),
      N(35, 'Releases every room whose guest left before this arrival day.', 'Those rooms can be reused by this guest.', 'Loops while the earliest departure in busy is smaller than the arrival day.', 'Releasing only one room per guest would leave free rooms locked and hand out bigger numbers.', 'Draining expired items from a time-ordered heap.'),
      N(36, 'Moves the released room into the free heap.', 'Free rooms are ordered by number so the smallest one is handed out next.', 'Pops busy and pushes [room, 0] onto free.', 'Pushing the departure day would order free rooms wrongly.', 'Moving a resource from busy to idle.'),
      N(38, 'Checks whether a released room is waiting.', 'Reusing a room is always better than opening one.', 'Tests the size of the free heap.', 'Opening a new room every time would not minimise the count.', 'Preferring reuse over creation.'),
      N(39, 'Gives the guest the lowest-numbered free room.', 'The fixed rule here is "lowest free room number".', 'Pops the free heap and reads the room number.', 'Taking any free room gives a valid but different answer.', 'Allocating the smallest free id.'),
      N(41, 'Opens a new room.', 'No room is free on this arrival day.', 'Adds 1 to rooms.', 'Searching the busy heap for a room cannot help: all are occupied.', 'Creating a resource on demand.'),
      N(42, 'Gives the guest the new room.', 'Its number is the new count.', 'Writes rooms at the guest\'s position.', 'Writing rooms - 1 would number from 0.', 'Recording an assignment.'),
      N(44, 'Marks the room busy until this guest leaves.', 'Later arrivals must see when it frees up.', 'Pushes [departure day, room] onto busy.', 'Pushing the arrival day would free the room too early.', 'Scheduling a release.'),
      N(46, 'Returns the room count followed by every guest\'s room.', 'The rooms ever opened is the smallest number that works.', 'Builds a new array: rooms, then the room list.', 'Returning busy.length would miss rooms that are free at the end.', 'Packing a count and a list into one result.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting is n log n and each guest causes at most one push and pop on each heap; the heaps and answer hold O(n) items.' },
  },
  teaching: {
    statement: 'A hotel receives booking requests; each guest stays from an arrival day to a departure day, both inclusive. Two guests may use the same room only if the first one leaves strictly before the second one arrives. Find the fewest rooms that can hold everyone and give each guest a room number from 1 upwards. To make the answer unique here, serve guests by arrival day (ties: earlier in the list first) and give each the lowest-numbered room that is free on their arrival day.',
    inputFormat: 'customers: 1 to 8 stays "arrival departure", one per line (or separated by ;), with 1 ≤ arrival ≤ departure ≤ 30.',
    outputFormat: 'A list of n + 1 numbers: the room count k, then the room of each guest in the order they were given.',
    intuition: 'Walk through time. When a guest arrives, every room whose guest has already left can be reused. Opening a new room only when nothing is free uses the fewest rooms, because at that moment every open room is occupied on the same day.',
    bruteForce: 'For each guest in arrival order, scan the rooms 1, 2, 3… and take the first one whose last guest left before the arrival day: O(n·k).',
    optimal: 'A min-heap of busy rooms by departure day and a min-heap of free rooms by number: release, then take the smallest free room or open a new one. O(n log n).',
    edgeCases: ['A guest leaving on the day another arrives cannot share the room with them.', 'All stays overlapping → every guest gets their own room.', 'One guest → one room, numbered 1.', 'With days up to 10^9 in the original, sums of days can overflow 32-bit integers; this solution only compares days.'],
    mistakes: ['Letting a room be reused on the departure day itself.', 'Releasing only one finished room per arrival.', 'Reporting rooms in sorted order instead of the original order.'],
    hints: ['When a guest arrives, which rooms are certainly free?', 'Which data structure gives the earliest departure quickly?'],
    interview: 'Tell the interviewer the count equals the largest number of stays that share a day, and that a heap of departure times gives both the count and an allocation. Ask whether any allocation is accepted; if so, one heap of [departure, room] is enough.',
  },
  examples: [
    { name: 'Rooms freed and reused', raw: { customers: '1 3; 2 4; 2 5; 3 6; 7 8; 7 9' }, why: 'Four overlapping stays fill four rooms; later guests reuse the lowest-numbered rooms.' },
    { name: 'Same-day handover clashes', raw: { customers: '1 2; 2 4; 4 4' }, why: 'Day 2 and day 4 are shared, so neighbours need different rooms; the third guest returns to room 1.' },
    { name: 'No overlaps', raw: { customers: '1 2; 3 4; 5 6' }, why: 'Each guest leaves before the next arrives, so one room is enough.' },
    { name: 'One guest', raw: { customers: '5 9' }, why: 'The smallest input: one room.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const span = rand() < 0.5 ? 10 : DAYS;
    const rows = Array.from({ length: n }, (): string => {
      const a = randInt(rand, 1, span);
      const d = Math.min(span, a + randInt(rand, 0, 5));
      return `${String(a)} ${String(d)}`;
    });
    return { customers: rows.join('; ') };
  },
});
