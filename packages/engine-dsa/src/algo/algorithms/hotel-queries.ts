import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { tufCredit, tufPage } from './sources.js';

interface In {
  readonly rooms: number[];
  readonly groups: number[];
}

const bruteListing = `function solve({ rooms, groups }) {
  const free = [...rooms];
  const out = [];
  for (const g of groups) {
    let k = 0;
    while (k < free.length && free[k] < g) k++;
    if (k === free.length) {
      out.push(0);
    } else {
      free[k] -= g;
      out.push(k + 1);
    }
  }
  return out;
}`;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Walk the street for every group',
  idea: 'For each group, start at the first hotel and walk right until one has enough free rooms, then take them. Easy to get right, but a group can walk past every hotel: O(n) per group, O(n · q) in total, far too slow for 200,000 hotels and groups.',
  listing: bruteListing,
  syntaxLines: [9, 12, 13, 15],
  notes: [
    N(1, 'Declares the function: free rooms per hotel and the groups in arrival order.', 'Each group takes the first hotel from the left with enough rooms, so later groups see fewer rooms.', 'Two arrays of whole numbers; the answer is one hotel number per group.', 'The direct simulation, used as the baseline for the segment tree.', 'First-fit allocation when the lists are short.'),
    N(2, 'Copies the free-room counts.', 'They go down as groups move in, and the input must stay unchanged.', 'A spread copy of rooms.', 'Changing rooms directly would save memory but surprise the caller.', 'Simulating changes on a working copy.'),
    N(3, 'Creates the empty answer list.', 'One hotel number is recorded per group, in arrival order.', 'Values are pushed on lines 8 and 11.', 'Collecting answers in an array to return them together.', 'Gathering query results.'),
    N(4, 'Serves the groups one at a time, in arrival order.', 'Each group changes the rooms the next group sees.', 'A for-of loop over the group sizes.', 'Order matters, so the groups cannot be sorted first.', 'Processing queries online.'),
    N(5, 'Starts the walk at the first hotel.', 'The rule is "first hotel from the left", so the search begins at the left end.', 'k = 0 is hotel 1.', 'Remembering where the last search stopped would be wrong: rooms can still be free further left.', 'Beginning a left-to-right search.'),
    N(6, 'Walks right past hotels with too few free rooms.', 'It stops at the first hotel with at least g rooms, or past the end.', 'Two conditions: stay on the street, and keep going while the hotel is too small.', 'The segment tree answers the same question in O(log n) instead of O(n).', 'Linear search for the first match.'),
    N(7, 'Checks whether the walk ran off the end of the street.', 'Then no hotel has enough rooms for this group.', 'k equal to the number of hotels means no hotel matched.', 'Testing k against the length is safer than reading free[k] past the end.', 'Telling "found" from "not found" after a search.'),
    N(8, 'Records 0 for a group that cannot be placed.', 'Hotel numbers start at 1, so 0 can mean "nowhere".', 'Pushes 0; no rooms change.', 'Using -1 is common too, but this problem asks for 0.', 'Reporting a failed query.'),
    N(10, 'Takes the group’s rooms from the chosen hotel.', 'Those rooms are no longer free for later groups.', 'Subtracts g from free[k].', 'A point update; the segment tree must also fix the maxima above it.', 'Updating state after a successful query.'),
    N(11, 'Records the hotel number, counting from 1.', 'People number hotels from 1, and 0 is reserved for "none".', 'Index k is hotel k + 1.', 'Returning the 0-based index would clash with the 0 meaning "none".', 'Translating an index into a human number.'),
    N(14, 'Returns the hotel numbers.', 'Every group has been served or refused.', 'One entry per group, in arrival order.', 'The same output as the segment tree version.', 'The end of a query sequence.'),
  ],
  complexity: { time: 'O(n · q)', space: 'O(n)', reason: 'Each of the q groups may walk past all n hotels; the working copy of free rooms holds n numbers.' },
  run({ rooms, groups }, t) {
    const free = [...rooms];
    const out: number[] = [];
    const pic = (marks: Record<string, number>, hl: number[]): Viz => arrayViz(free, { marks, highlight: hl });
    t.emit('copy', 2, `Free rooms per hotel: [${free.join(', ')}].`, pic({}, []), [['free', free]]);
    t.emit('out', 3, 'No group has been placed yet; the answer list is empty.', pic({}, []), [['out', out]]);
    for (const g of groups) {
      t.emit('group', 4, `A group of ${String(g)} arrives and needs ${String(g)} rooms in one hotel.`, pic({}, []), [['g', g]]);
      let k = 0;
      t.emit('start', 5, 'Start the walk at hotel 1, the left end of the street.', pic({ k }, [k]), [['g', g], ['k', k]]);
      for (;;) {
        const go = k < free.length && (free[k] ?? 0) < g;
        t.emit('walk', 6, k >= free.length ? 'Walked past the last hotel: stop.' : go ? `Hotel ${String(k + 1)} has only ${String(free[k])} free: keep walking.` : `Hotel ${String(k + 1)} has ${String(free[k])} free, enough: stop here.`, pic(k < free.length ? { k } : {}, k < free.length ? [k] : []), [['g', g], ['k', k]]);
        if (!go) break;
        k++;
      }
      const none = k === free.length;
      t.emit('found?', 7, none ? `No hotel has ${String(g)} free rooms.` : `Hotel ${String(k + 1)} is the first that fits.`, pic(none ? {} : { k }, none ? [] : [k]), [['g', g], ['k', k]]);
      if (none) {
        out.push(0);
        t.emit('none', 8, 'Record 0: this group cannot be placed.', pic({}, []), [['out', out]]);
      } else {
        free[k] = (free[k] ?? 0) - g;
        t.emit('take', 10, `Hotel ${String(k + 1)} now has ${String(free[k])} free room(s).`, pic({ k }, [k]), [['free', free]]);
        out.push(k + 1);
        t.emit('record', 11, `Record hotel ${String(k + 1)} for this group.`, pic({ k }, [k]), [['out', out]]);
      }
    }
    t.emit('done', 14, `Hotels assigned, in arrival order (0 = could not be placed): [${out.join(', ')}].`, pic({}, []), [['out', out]]);
    return out;
  },
};

const listing = `function solve({ rooms, groups }) {
  const n = rooms.length;
  let size = 1;
  while (size < n) size *= 2;
  const tree = new Array(2 * size).fill(0);
  for (let i = 0; i < n; i++) tree[size + i] = rooms[i];
  for (let v = size - 1; v >= 1; v--) tree[v] = Math.max(tree[2 * v], tree[2 * v + 1]);
  const out = [];
  for (const g of groups) {
    if (tree[1] < g) {
      out.push(0);
      continue;
    }
    let v = 1;
    while (v < size) v = tree[2 * v] >= g ? 2 * v : 2 * v + 1;
    out.push(v - size + 1);
    tree[v] -= g;
    for (v >>= 1; v >= 1; v >>= 1) tree[v] = Math.max(tree[2 * v], tree[2 * v + 1]);
  }
  return out;
}`;

export const hotelQueries: AlgorithmDef<In, number[]> = {
  id: 'hotel-queries',
  title: 'Hotel queries (segment tree)',
  source: tufCredit(1150, 'Hotel Queries', null, [tufPage('hotel-queries', 'Hotel Queries')]),
  family: 'range-tree',
  catalogueIds: ['t1150'],
  optimalName: 'Maximum segment tree with a leftmost descent',
  approaches: [brute],
  fields: [
    { name: 'rooms', label: 'Free rooms per hotel', hint: 'One number per hotel, in order along the street. Up to 8 hotels.' },
    { name: 'groups', label: 'Group sizes', hint: 'Groups in arrival order, each needing that many rooms in one hotel. Up to 8.' },
  ],
  limits: '1–8 hotels with 0–20 free rooms; 1–8 groups of 1–20 people.',
  parse(raw) {
    const rooms = intList(raw['rooms'], 'rooms', { min: 1, max: 8, lo: 0, hi: 20 });
    if (!rooms.ok) return rooms;
    const groups = intList(raw['groups'], 'groups', { min: 1, max: 8, lo: 1, hi: 20 });
    if (!groups.ok) return groups;
    return { ok: true, input: { rooms: rooms.input, groups: groups.input } };
  },
  run({ rooms, groups }, t) {
    const n = rooms.length;
    let size = 1;
    let tree: number[] = [];
    const out: number[] = [];
    let visiting: number[] = [];
    let used: number[] = [];
    let query: [number, number] | null = null;
    const rangeOf = (v: number): [number, number] | null => {
      let lo = v;
      let hi = v;
      while (lo < size) {
        lo = 2 * lo;
        hi = 2 * hi + 1;
      }
      const a = lo - size;
      const b = Math.min(hi - size, n - 1);
      return a > n - 1 ? null : [a, b];
    };
    const pic = (): Viz => ({
      kind: 'segtree',
      measure: 'maximum',
      values: tree.length === 0 ? [...rooms] : tree.slice(size, size + n),
      tree: tree.length === 0 ? [] : tree.map((x, v) => (v === 0 || rangeOf(v) === null ? null : x)),
      ranges: tree.length === 0 ? [] : tree.map((_, v) => (v === 0 ? null : rangeOf(v))),
      visiting,
      used,
      query,
      answers: out.map(String),
    });
    t.emit('n', 2, `There are ${String(n)} hotel(s) on the street.`, pic(), [['n', n]]);
    t.emit('size', 3, 'The tree needs a leaf per hotel, and the leaf count must be a power of two.', pic(), [['size', size]]);
    if (size >= n) t.emit('grow', 4, `${String(size)} leaf is already enough.`, pic(), [['size', size]]);
    while (size < n) {
      size *= 2;
      t.emit('grow', 4, size < n ? `${String(size)} leaves are not enough for ${String(n)} hotels; double again.` : `${String(size)} leaves: enough for ${String(n)} hotel(s).`, pic(), [['size', size]]);
    }
    tree = new Array<number>(2 * size).fill(0);
    t.emit('alloc', 5, `An array of ${String(2 * size)} slots. Node v has children 2v and 2v+1; node 1 is the root; leaves are ${String(size)} to ${String(2 * size - 1)}.`, pic(), [['size', size]]);
    for (let i = 0; i < n; i++) {
      tree[size + i] = rooms[i] ?? 0;
      visiting = [size + i];
      t.emit('leaf', 6, `Leaf ${String(size + i)} holds hotel ${String(i + 1)}'s ${String(rooms[i])} free room(s).`, pic(), [['i', i]]);
    }
    for (let v = size - 1; v >= 1; v--) {
      tree[v] = Math.max(tree[2 * v] ?? 0, tree[2 * v + 1] ?? 0);
      visiting = [v, 2 * v, 2 * v + 1];
      t.emit('build', 7, `Node ${String(v)} = the larger of its children, ${String(tree[2 * v])} and ${String(tree[2 * v + 1])}: ${String(tree[v])}. It is the most rooms free in any one hotel of its range.`, pic(), [['v', v]]);
    }
    visiting = [];
    t.emit('out', 8, 'No groups placed yet.', pic());
    for (const g of groups) {
      used = [];
      query = null;
      visiting = [1];
      t.emit('group', 9, `A group of ${String(g)} arrives. It goes to the first hotel, from the left, with at least ${String(g)} free rooms.`, pic(), [['g', g]]);
      if ((tree[1] ?? 0) < g) {
        t.emit('check', 10, `The root says no hotel has more than ${String(tree[1])} free rooms — fewer than ${String(g)}.`, pic(), [['g', g], ['tree[1]', tree[1]]]);
        out.push(0);
        t.emit('none', 11, 'Record 0: the group cannot be placed.', pic(), [['out', out]]);
        visiting = [];
        t.emit('next', 12, 'Nothing changes; on to the next group.', pic(), [['out', out]]);
        continue;
      }
      t.emit('check', 10, `The root says some hotel has ${String(tree[1])} free rooms — at least ${String(g)}. One exists; find the leftmost.`, pic(), [['g', g], ['tree[1]', tree[1]]]);
      let v = 1;
      t.emit('descend', 14, 'Start the search at the root.', pic(), [['v', v]]);
      while (v < size) {
        const left = tree[2 * v] ?? 0;
        v = left >= g ? 2 * v : 2 * v + 1;
        visiting = [...visiting, v];
        t.emit('descend', 15, left >= g ? `The left child's range has a hotel with ${String(left)} ≥ ${String(g)} rooms: go left, to node ${String(v)}.` : `The left child's range has at most ${String(left)} < ${String(g)}: the answer is on the right, node ${String(v)}.`, pic(), [['v', v]]);
      }
      const hotel = v - size + 1;
      out.push(hotel);
      used = [v];
      query = [hotel - 1, hotel - 1];
      t.emit('place', 16, `Leaf ${String(v)} is hotel ${String(hotel)}. Record it.`, pic(), [['out', out]]);
      tree[v] = (tree[v] ?? 0) - g;
      t.emit('take', 17, `Hotel ${String(hotel)} has ${String(tree[v])} free room(s) left.`, pic(), [['tree[v]', tree[v]]]);
      for (v >>= 1; v >= 1; v >>= 1) {
        tree[v] = Math.max(tree[2 * v] ?? 0, tree[2 * v + 1] ?? 0);
        visiting = [v];
        t.emit('update', 18, `Recompute node ${String(v)} from its children: ${String(tree[v])}. Only nodes above the changed leaf can change.`, pic(), [['v', v]]);
      }
    }
    visiting = [];
    used = [];
    query = null;
    t.emit('done', 20, `Hotels assigned, in arrival order (0 = could not be placed): [${out.join(', ')}].`, pic());
    return out;
  },
  oracle({ rooms, groups }) {
    // Scan the street from the left for every group.
    const free = [...rooms];
    return groups.map((g) => {
      const k = free.findIndex((r) => r >= g);
      if (k < 0) return 0;
      free[k] = (free[k] ?? 0) - g;
      return k + 1;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [13, 19, 21],
  notes: [
    { line: 1, what: 'Declares the function: free rooms per hotel and the groups in arrival order.', why: 'Each group must go to the first hotel with enough rooms, and that hotel then has fewer.', how: 'Two arrays of numbers.', choice: 'A segment tree, because the question mixes "find the first that fits" with "change one value" many times.', when: 'First-fit allocation: memory blocks, seats, bins.' },
    { line: 2, what: 'Counts the hotels.', why: 'It sizes the tree.', how: 'One constant, set once.', choice: 'Naming it n as usual.', when: 'Any array-backed tree.' },
    { line: 3, what: 'Starts the leaf count at 1.', why: 'It is doubled until there is a leaf for every hotel.', how: 'Grows on line 4.', choice: 'A power of two makes the tree perfect, so node v’s children are always 2v and 2v+1.', when: 'Sizing a bottom-up segment tree.' },
    { line: 4, what: 'Doubles the leaf count until it covers every hotel.', why: 'A perfect binary tree needs a power-of-two number of leaves.', how: 'At most log₂(n) doublings.', choice: 'Padding to a power of two wastes at most half the leaves; the non-padded iterative layout is tighter but harder to search top-down.', when: 'Building perfect trees over arbitrary lengths.' },
    { line: 5, what: 'Allocates the tree: 2 × size slots.', why: 'Nodes are numbered 1..2·size−1; slot 0 is unused.', how: 'Padding leaves stay 0, which never satisfies a group.', choice: 'A flat array instead of node objects: no pointers, children by arithmetic.', when: 'Array-stored complete trees.' },
    { line: 6, what: 'Writes each hotel’s free rooms into its leaf.', why: 'Leaves hold the raw values.', how: 'Hotel i is leaf size + i.', choice: 'Leaves at the end of the array, so leaf index − size is the hotel index.', when: 'Building any bottom-up segment tree.' },
    { line: 7, what: 'Fills every internal node with the larger of its children.', why: 'A node then says the most rooms free in any single hotel of its range — exactly what a group needs to know.', how: 'Going from size − 1 down to 1, children are always filled first.', choice: 'Maximum, not sum: the question is "does one hotel have enough", not "how many in total".', when: 'Choosing the combine function to match the query.' },
    { line: 8, what: 'Creates the answer list.', why: 'One hotel number per group.', how: 'Filled in arrival order.', choice: 'Collecting answers to return.', when: 'Collecting query results.' },
    { line: 9, what: 'Serves the groups in arrival order.', why: 'Each group changes the rooms the next group sees.', how: 'One pass over the groups.', choice: 'Online processing: each group is answered before the next is read.', when: 'Sequential queries with updates.' },
    { line: 10, what: 'Checks the root: does any hotel have enough rooms?', why: 'The root holds the maximum over every hotel.', how: 'One read answers it.', choice: 'Checking first means the descent below never fails.', when: 'Feasibility check against a maximum tree.' },
    { line: 11, what: 'Records 0 when no hotel fits.', why: 'The group cannot be placed.', how: 'Nothing is changed.', choice: '0 as "none", since hotel numbers start at 1.', when: 'Reporting an impossible query.' },
    { line: 12, what: 'Moves on to the next group.', why: 'There is nothing to update.', how: '`continue` skips the descent.', choice: 'Early `continue` rather than wrapping the rest in an else.', when: 'Skipping the rest of a loop body.' },
    { line: 14, what: 'Starts the search at the root.', why: 'The leftmost fitting hotel is found by walking down.', how: '`v` is the current node.', choice: 'A top-down descent: O(log n) instead of scanning every hotel.', when: 'Finding the first position that satisfies a threshold.' },
    { line: 15, what: 'Goes left if the left half has a hotel that fits, otherwise right.', why: 'Preferring the left half finds the leftmost fitting hotel.', how: 'Reads the left child’s maximum; stops at a leaf.', choice: 'Checking only the left child is enough: the root check guaranteed one side fits.', when: 'Descending a segment tree to the first match.' },
    { line: 16, what: 'Records the hotel number.', why: 'Leaf v is hotel v − size + 1, counting from 1.', how: 'Converts leaf index to hotel number.', choice: 'Numbering hotels from 1 as people do.', when: 'Translating tree positions back to array positions.' },
    { line: 17, what: 'Takes the group’s rooms from that hotel.', why: 'Those rooms are no longer free.', how: 'Changes one leaf.', choice: 'A point update; range updates would need lazy propagation.', when: 'Point updates in any tree.' },
    { line: 18, what: 'Recomputes every ancestor of the changed leaf.', why: 'Only nodes whose range contains that hotel can change.', how: 'Halves v until it passes the root: log₂(size) nodes.', choice: 'Bottom-up recomputation, the cheapest update for an array tree.', when: 'Every point update in a segment tree.' },
    { line: 20, what: 'Returns the hotel numbers.', why: 'One per group, in order.', how: '0 marks a group that could not be placed.', choice: 'Returning the list.', when: 'End of a query sequence.' },
  ],
  complexity: { time: 'O(n + q log n)', space: 'O(n)', reason: 'Building visits each of the ~2n nodes once. Each of the q groups reads the root, descends log n levels and updates log n ancestors. The tree has fewer than 4n slots.' },
  teaching: {
    statement: 'Hotels stand in a row, each with some free rooms. Groups arrive one by one; each group needs a given number of rooms in a single hotel and takes the first hotel from the left that has enough. Report the hotel each group gets (numbered from 1), or 0 if none has enough. A hotel’s free rooms go down by the group’s size.',
    inputFormat: 'Free rooms per hotel, in street order, and the group sizes in arrival order.',
    outputFormat: 'One hotel number per group, or 0.',
    intuition: 'Keep, for every block of hotels, the most free rooms any single hotel in it has. Then "is there a hotel with g rooms in this block?" is one look, and you can steer left or right toward the first one.',
    bruteForce: 'Scan the street from the left for each group: O(n) per group. Odyssey uses this to check the run.',
    optimal: 'A maximum segment tree: descend to the leftmost leaf with value ≥ g, subtract, recompute its ancestors. O(log n) per group.',
    edgeCases: ['A group larger than every hotel gets 0.', 'A hotel can be used again while rooms remain.', 'A hotel with 0 free rooms is never chosen.'],
    mistakes: ['Storing sums instead of maxima.', 'Going right before checking left, which finds a fitting hotel but not the first.', 'Forgetting to update ancestors after the subtraction.'],
    hints: ['What single number about a block of hotels tells you whether a group can fit in it?', 'If both halves of a block could fit the group, which half holds the answer?', 'After a hotel loses rooms, which stored numbers might be wrong?'],
    interview: 'Name it "first element ≥ x with point updates", give the max tree, the descent and the update, and quote O(log n) per query.',
  },
  examples: [
    { name: 'Five hotels', raw: { rooms: '2, 6, 1, 7, 3', groups: '5, 3, 2, 8, 1' }, why: 'Answers 2, 4, 1, 0, 2: the first group skips hotel 1, the group of 8 cannot be placed, and the last group returns to hotel 2.' },
    { name: 'One hotel', raw: { rooms: '5', groups: '2, 2, 2' }, why: 'The tree is a single leaf; the third group no longer fits.' },
    { name: 'Reused hotel', raw: { rooms: '1, 9, 1', groups: '1, 3, 3, 3, 1' }, why: 'Hotel 2 serves three groups in a row.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const q = randInt(rand, 1, 8);
    return {
      rooms: Array.from({ length: n }, () => randInt(rand, 0, 12)).join(', '),
      groups: Array.from({ length: q }, () => randInt(rand, 1, 10)).join(', '),
    };
  },
};
