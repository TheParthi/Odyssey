import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Odyssey Sheet positions 372–377 (Heaps, FAQs, part 3): hand of straights, a small Twitter,
 * connecting sticks, the largest pair sums, a running median and the most frequent values.
 * The heap helpers are local to this file on purpose.
 */

const S = String;

/** A map drawn as a table beside the input values. */
function mapViz(values: ReadonlyArray<number>, table: ReadonlyArray<readonly [string, string]>, hot: string | null = null, found: boolean | null = null, highlight: ReadonlyArray<number> = []): Viz {
  return {
    kind: 'hash',
    values: [...values],
    marks: {},
    highlight: [...highlight],
    table: table.map(([key, value]) => ({ key, value })),
    hot,
    found,
  };
}

const countTable = (count: ReadonlyMap<number, number>): Array<readonly [string, string]> => [...count].map(([k, v]) => [S(k), S(v)] as const);

// ───────────────────────────── 372 Hand of Straights ─────────────────────────────

interface HandIn {
  readonly hand: number[];
  readonly groupSize: number;
}

const handFn: LineNote = N(
  1,
  'Declares solve, which says whether the cards split into runs of groupSize consecutive values.',
  'The playground and the tests call solve with the parsed hand and the group size.',
  'The input object is destructured so hand and groupSize can be used by name.',
  'A plain function keeps the greedy idea visible; a class would add nothing here.',
  'Any yes/no question about rearranging a multiset of numbers into groups.',
);
const handDivNote: LineNote = N(
  2,
  'Answers false at once when the number of cards is not a multiple of groupSize.',
  'Every group uses exactly groupSize cards, so a remainder can never be placed.',
  'The remainder operator % gives what is left over after making whole groups.',
  'The later checks would also fail, but only after wasted work; this costs one division.',
  'Any partition problem where the parts have a fixed size.',
);

const handBrute: Approach<HandIn, boolean> = {
  key: 'brute',
  name: 'Sort, then pull each run out by searching',
  idea: 'Sort the cards. The smallest remaining card must start a run, so search for each next value and cut it out of the array. Each search and each cut can walk the whole array, so the work grows with n².',
  listing: `function solve({ hand, groupSize }) {
  if (hand.length % groupSize !== 0) return false;
  const rest = hand.slice().sort((a, b) => a - b);
  while (rest.length > 0) {
    const start = rest[0];
    for (let v = start; v < start + groupSize; v++) {
      const at = rest.indexOf(v);
      if (at === -1) return false;
      rest.splice(at, 1);
    }
  }
  return true;
}`,
  syntaxLines: [10, 11, 13],
  notes: [
    handFn,
    handDivNote,
    N(3, 'Copies the cards and sorts the copy into ascending order.', 'With the cards in order, the smallest remaining card is always at the front.', 'slice() copies, then sort with (a, b) => a - b compares numerically.', 'Without sorting, finding the smallest card would need a scan every round.', 'Greedy methods that always take the smallest item first.'),
    N(4, 'Keeps forming runs while any card is left.', 'Each pass of the loop removes one complete run of groupSize cards.', 'rest.length > 0 means some card has not been placed in a run yet.', 'Counting runs up to hand.length / groupSize would work just as well.', 'Draining a pool of items one group at a time.'),
    N(5, 'Takes the smallest remaining card as the start of the next run.', 'No smaller card is left, so this card cannot sit in the middle of any run: it must start one.', 'The array is sorted, so index 0 holds the smallest remaining value.', 'Taking any other card first could block the run that this card needs.', 'Greedy choices that are forced by the smallest element.'),
    N(6, 'Walks the values start, start + 1, … up to start + groupSize − 1.', 'A run needs exactly those consecutive values, one card each.', 'v counts up from start and stops after groupSize values.', 'Checking only the last value would miss a gap in the middle of the run.', 'Building a run of consecutive integers.'),
    N(7, 'Searches the remaining cards for one with value v.', 'The run cannot be built unless a card of that value is still unplaced.', 'indexOf scans from the left and returns the first match, or -1.', 'A count map answers the same question in O(1) (the optimal approach).', 'Linear search in a small unsorted or sorted list.'),
    N(8, 'Answers false when no card of value v is left.', 'The forced run starting at start has a hole, so no split can exist.', 'indexOf returns -1 when the value is absent.', 'Continuing would only waste work: one missing card already decides it.', 'Early exits in greedy feasibility checks.'),
    N(9, 'Removes the found card from the remaining cards.', 'It now belongs to this run and must not be used again.', 'splice(at, 1) cuts one element out and shifts the rest left.', 'Lowering a count in a map avoids the shift (the optimal approach).', 'Removing an item from the middle of an array.'),
    N(12, 'Answers true: every card was placed in a complete run.', 'The loop only ends normally once the pool is empty.', 'A plain return of the boolean true.', 'Nothing else is left to check once every run was built.', 'The success exit of a feasibility check.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every card is found with indexOf and removed with splice, and each of those can walk the whole array of n cards.' },
  run({ hand, groupSize }, t) {
    const div = hand.length % groupSize === 0;
    t.emit('size', 2, div ? `${S(hand.length)} cards make ${S(hand.length / groupSize)} groups of ${S(groupSize)}.` : `${S(hand.length)} cards cannot be cut into groups of ${S(groupSize)}: answer false.`, arrayViz(hand), [['n', hand.length]]);
    if (!div) return false;
    const rest = hand.slice().sort((a, b) => a - b);
    t.emit('sort', 3, `Sorted copy: ${rest.join(', ')}.`, arrayViz(rest), [['rest', [...rest]]]);
    for (;;) {
      t.emit('loop', 4, rest.length > 0 ? `${S(rest.length)} card(s) still to place.` : 'No cards left: every run is complete.', arrayViz(rest), [['left', rest.length]]);
      if (rest.length === 0) break;
      const start = rest[0] ?? 0;
      t.emit('start', 5, `The smallest card ${S(start)} must start a run.`, arrayViz(rest, { highlight: [0] }), [['start', start]]);
      for (let v = start; v < start + groupSize; v++) {
        t.emit('value', 6, `The run needs a card of value ${S(v)}.`, arrayViz(rest), [['v', v]]);
        const at = rest.indexOf(v);
        t.emit('search', 7, at === -1 ? `No card of value ${S(v)} is left.` : `Found ${S(v)} at index ${S(at)}.`, arrayViz(rest, { highlight: at === -1 ? [] : [at] }), [['at', at]]);
        if (at === -1) {
          t.emit('fail', 8, `The run from ${S(start)} has a hole at ${S(v)}: answer false.`, arrayViz(rest), [['answer', false]]);
          return false;
        }
        t.emit('found', 8, `Value ${S(v)} is present, so the run can go on.`, arrayViz(rest, { highlight: [at] }), [['at', at]]);
        rest.splice(at, 1);
        t.emit('remove', 9, `Card ${S(v)} joins the run and leaves the pool.`, arrayViz(rest), [['rest', [...rest]]]);
      }
    }
    t.emit('return', 12, 'Every card sits in a run of consecutive values: answer true.', arrayViz([]), [['answer', true]]);
    return true;
  },
};

export const handOfStraights: AlgorithmDef<HandIn, boolean> = {
  id: 'hand-of-straights',
  title: 'Hand of Straights',
  source: credit(228, 'Hand of Straights', 372, 'hand-of-straights'),
  family: 'heap',
  catalogueIds: ['t0228'],
  fields: [
    { name: 'hand', label: 'Cards', hint: 'Card values from 0 to 20, commas between. Up to 10.' },
    { name: 'groupSize', label: 'Group size', hint: 'How many consecutive cards make one group, 1 to the number of cards.' },
  ],
  limits: '1–10 cards, each from 0 to 20; group size from 1 to the number of cards. (The original allows 10⁴ cards up to 10⁹; ten small cards keep each run visible.)',
  parse(raw): Parsed<HandIn> {
    const hand = intList(raw['hand'], 'hand', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!hand.ok) return hand;
    const g = intValue(raw['groupSize'], 'groupSize', 1, 10);
    if (!g.ok) return g;
    if (g.input > hand.input.length) return err('groupSize', `The group size ${S(g.input)} is larger than the ${S(hand.input.length)} card(s) in the hand.`);
    return { ok: true, input: { hand: hand.input, groupSize: g.input } };
  },
  optimalName: 'Count map over the sorted distinct cards',
  approaches: [handBrute],
  listing: `function solve({ hand, groupSize }) {
  if (hand.length % groupSize !== 0) return false;
  const count = new Map();
  for (const card of hand) count.set(card, (count.get(card) ?? 0) + 1);
  const keys = [...count.keys()].sort((a, b) => a - b);
  for (const start of keys) {
    const need = count.get(start);
    if (need === 0) continue;
    for (let v = start; v < start + groupSize; v++) {
      const have = count.get(v) ?? 0;
      if (have < need) return false;
      count.set(v, have - need);
    }
  }
  return true;
}`,
  syntaxLines: [13, 14, 16],
  notes: [
    handFn,
    handDivNote,
    N(3, 'Creates an empty map from card value to how many copies are still unplaced.', 'Counts replace searching: asking how many 7s are left becomes one lookup.', 'new Map() keeps numeric keys exactly, without turning them into text.', 'A plain object would also work but turns the keys into strings.', 'Counting duplicates before a greedy pass.'),
    N(4, 'Counts every card in the hand.', 'The greedy pass below needs to know how many copies of each value exist.', 'count.get(card) ?? 0 reads the old count (0 when new) and set stores one more.', 'Sorting and counting runs of equal values would also work, with more code.', 'Building a frequency table in one pass.'),
    N(5, 'Lists the distinct card values in ascending order.', 'Runs must be started from the smallest value upwards, like taking the minimum from a min-heap.', 'Spreading the map keys into an array and sorting them numerically.', 'A min-heap of the keys gives the same order; a sorted list is simpler when nothing new arrives.', 'Visiting distinct values in order: sorted keys, ordered maps, heaps.'),
    N(6, 'Visits each distinct value from smallest to largest as a possible run start.', 'The smallest value with copies left can only be the first card of a run.', 'A for…of loop over the sorted keys.', 'Re-scanning the whole map for the minimum each time would cost more.', 'Greedy sweeps over sorted distinct values.'),
    N(7, 'Reads how many copies of start are still unplaced.', 'Each of those copies must open its own run, so that many runs start here together.', 'count.get(start) returns the current remaining count.', 'Starting one run at a time works too but repeats the same walk need times.', 'Batching identical greedy steps into one.'),
    N(8, 'Skips start when all its copies were already used by earlier runs.', 'Nothing needs to begin here, so there is nothing to check.', 'continue jumps to the next distinct value.', 'Removing used keys from the map would also work, but needs care while looping.', 'Skipping exhausted entries in a counting sweep.'),
    N(9, 'Walks the values the runs need: start up to start + groupSize − 1.', 'Every run that begins at start needs one card of each of those values.', 'v counts up from start and stops after groupSize values.', 'Nothing simpler: each needed value must be checked.', 'Building runs of consecutive integers.'),
    N(10, 'Reads how many cards of value v are still free.', 'The runs opened at start need need of them.', 'count.get(v) ?? 0 treats a value never seen as 0 copies.', 'A sorted array would need a search; the map lookup is O(1).', 'Constant-time membership and count checks.'),
    N(11, 'Answers false when there are fewer cards of v than runs that need one.', 'Some run starting at start would have a hole at v, and no other order can fix it.', 'Compares the free count with need.', 'Nothing simpler: one shortage already decides the answer.', 'Early exits in greedy feasibility checks.'),
    N(12, 'Uses need cards of value v.', 'Those cards now belong to the runs and must not be counted again.', 'count.set stores the lowered count.', 'Deleting keys at zero is optional; the check on line 8 handles zeros.', 'Consuming stock from a frequency table.'),
    N(15, 'Answers true: every distinct value was used up by complete runs.', 'No shortage was found, so every card sits in a run.', 'A plain return of the boolean true.', 'Nothing else is left to check once the sweep ends.', 'The success exit of a feasibility check.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Counting is one pass; sorting the distinct keys costs O(n log n); each card value is lowered once per run that uses it.' },
  run({ hand, groupSize }, t) {
    const div = hand.length % groupSize === 0;
    t.emit('size', 2, div ? `${S(hand.length)} cards make ${S(hand.length / groupSize)} groups of ${S(groupSize)}.` : `${S(hand.length)} cards cannot be cut into groups of ${S(groupSize)}: answer false.`, mapViz(hand, []), [['n', hand.length]]);
    if (!div) return false;
    const count = new Map<number, number>();
    t.emit('map', 3, 'Start an empty map from card value to copies left.', mapViz(hand, []), [['count', '{}']]);
    hand.forEach((card, i) => {
      count.set(card, (count.get(card) ?? 0) + 1);
      t.emit('count', 4, `Card ${S(card)}: count is now ${S(count.get(card))}.`, mapViz(hand, countTable(count), S(card), true, [i]), [['card', card]]);
    });
    const keys = [...count.keys()].sort((a, b) => a - b);
    t.emit('keys', 5, `Distinct values in order: ${keys.join(', ')}.`, mapViz(keys, countTable(count)), [['keys', [...keys]]]);
    for (const start of keys) {
      t.emit('start', 6, `Look at value ${S(start)} as a run start.`, mapViz(keys, countTable(count), S(start), true), [['start', start]]);
      const need = count.get(start) ?? 0;
      t.emit('need', 7, `${S(need)} copie(s) of ${S(start)} are free, so ${S(need)} run(s) start here.`, mapViz(keys, countTable(count), S(start), true), [['need', need]]);
      t.emit('skip?', 8, need === 0 ? `Every ${S(start)} is already in a run: skip it.` : `need is ${S(need)}, so these runs must be built.`, mapViz(keys, countTable(count), S(start), true), [['need', need]]);
      if (need === 0) continue;
      for (let v = start; v < start + groupSize; v++) {
        t.emit('value', 9, `Each of these runs needs a ${S(v)}.`, mapViz(keys, countTable(count), S(v), count.has(v)), [['v', v]]);
        const have = count.get(v) ?? 0;
        t.emit('have', 10, `${S(have)} card(s) of value ${S(v)} are free.`, mapViz(keys, countTable(count), S(v), have > 0), [['have', have]]);
        if (have < need) {
          t.emit('fail', 11, `Only ${S(have)} of value ${S(v)} for ${S(need)} run(s): answer false.`, mapViz(keys, countTable(count), S(v), false), [['answer', false]]);
          return false;
        }
        t.emit('enough', 11, `${S(have)} ≥ ${S(need)}: enough cards of value ${S(v)}.`, mapViz(keys, countTable(count), S(v), true), [['have', have]]);
        count.set(v, have - need);
        t.emit('use', 12, `Use ${S(need)} card(s) of value ${S(v)}; ${S(have - need)} left.`, mapViz(keys, countTable(count), S(v), true), [['count', `${S(v)} → ${S(have - need)}`]]);
      }
    }
    t.emit('return', 15, 'Every value was used up by complete runs: answer true.', mapViz(keys, countTable(count)), [['answer', true]]);
    return true;
  },
  oracle({ hand, groupSize }) {
    // Try every way: repeatedly take the smallest card, and require its run (independent of the listings' bookkeeping).
    const left = [...hand];
    if (left.length % groupSize !== 0) return false;
    while (left.length > 0) {
      const lo = Math.min(...left);
      for (let k = 0; k < groupSize; k++) {
        const at = left.findIndex((c) => c === lo + k);
        if (at < 0) return false;
        left.splice(at, 1);
      }
    }
    return true;
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'You hold a hand of numbered cards and a group size g. Decide whether every card can be placed into groups of exactly g cards where each group holds g consecutive values, such as 4, 5, 6 for g = 3. Repeated values are allowed, but each card is used once.',
    inputFormat: 'A list of 1 to 10 card values (0 to 20) and the group size g, from 1 to the number of cards.',
    outputFormat: 'true if the whole hand splits into such groups, otherwise false.',
    intuition: 'Look at the smallest card. Nothing is smaller, so it cannot be in the middle or at the end of a run: it must start one. That run is forced, so remove it and repeat with the new smallest card.',
    bruteForce: 'Sort the cards, then repeatedly take the first card and search for start + 1, start + 2, … with indexOf, cutting each one out with splice. O(n²) because every search and cut can scan the whole array.',
    optimal: 'Count each value in a map and visit the distinct values in ascending order (a min-heap of the keys gives the same order). If value v has c copies left, c runs start at v, so v + 1 … v + g − 1 each need at least c copies. O(n log n) time for the sort, O(n) space.',
    edgeCases: ['The number of cards is not a multiple of g: answer false at once.', 'g = 1: every card is a group by itself, so the answer is always true.', 'Duplicates: two copies of the smallest value open two runs at the same time.'],
    mistakes: ['Starting runs from an arbitrary card instead of the smallest, which can block a forced run.', 'Forgetting the length check, then reading a missing count as a failure later or not at all.', 'Lowering counts by one at a time for duplicates without checking that enough copies of the next values exist.'],
    hints: ['Which card is forced to be the first card of its group?', 'After you form that group, what problem is left?', 'How can you know how many 7s are left without searching?'],
    interview: 'Say the forced-choice argument out loud: the smallest card must start a run. Then mention that an ordered map or a min-heap of keys gives the same O(n log n) bound when values are huge.',
  },
  examples: [
    { name: 'Two runs', raw: { hand: '7, 5, 9, 6, 10, 8', groupSize: '3' }, why: 'Six shuffled cards split into 5, 6, 7 and 8, 9, 10.' },
    { name: 'Overlapping duplicates', raw: { hand: '3, 2, 4, 3, 5, 4', groupSize: '3' }, why: 'Repeated values: the runs 2, 3, 4 and 3, 4, 5 share values.' },
    { name: 'A hole', raw: { hand: '4, 5, 8, 7, 9, 10', groupSize: '3' }, why: 'The run from 4 needs a 6 that is not there, so the answer is false.' },
    { name: 'Not a multiple', raw: { hand: '11, 12, 13, 14', groupSize: '3' }, why: 'Four cards cannot fill groups of three: false before any work.' },
    { name: 'Single card', raw: { hand: '6', groupSize: '1' }, why: 'The smallest case: one card is one group of size one.' },
  ],
  generate(rand) {
    const g = randInt(rand, 1, 4);
    let hand: number[];
    if (rand() < 0.5) {
      const groups = randInt(rand, 1, Math.floor(10 / g));
      hand = [];
      for (let k = 0; k < groups; k++) {
        const s = randInt(rand, 0, 20 - g + 1);
        for (let v = s; v < s + g; v++) hand.push(v);
      }
      if (rand() < 0.3 && hand.length > 1) hand[randInt(rand, 0, hand.length - 1)] = randInt(rand, 0, 20);
      hand.sort(() => rand() - 0.5);
    } else {
      hand = Array.from({ length: randInt(rand, Math.max(1, g), 10) }, () => randInt(rand, 0, 8));
    }
    return { hand: hand.join(', '), groupSize: S(Math.min(g, hand.length)) };
  },
};

// ───────────────────────────── A tiny binary min-heap, shared by the listings below ─────────────────────────────

/**
 * The heap helpers every heap listing in this file opens with (lines 2–19). `tuple` heaps hold
 * arrays and order them by their first element; plain heaps hold numbers. A max-heap is a
 * min-heap of negated keys.
 */
function heapCode(tuple: boolean): string {
  const k = tuple ? '[0]' : '';
  return `  const push = (h, x) => {
    h.push(x);
    for (let i = h.length - 1; i > 0 && h[i]${k} < h[(i - 1) >> 1]${k}; i = (i - 1) >> 1) {
      [h[i], h[(i - 1) >> 1]] = [h[(i - 1) >> 1], h[i]];
    }
  };
  const pop = (h) => {
    const top = h[0], last = h.pop();
    if (h.length > 0) {
      h[0] = last;
      for (let i = 0, m = 0; ; i = m) {
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && h[c]${k} < h[m]${k}) m = c;
        if (m === i) break;
        [h[i], h[m]] = [h[m], h[i]];
      }
    }
    return top;
  };`;
}

/** First line of the main code after the helpers. */
const AFTER_HEAP = 20;
const PUSH = 2;
const POP = 8;
const HEAP_SYNTAX = [6, 7, 16, 17, 19];

function heapNotes(tuple: boolean, top: string): LineNote[] {
  const key = tuple ? 'first element of each entry' : 'value';
  return [
    N(PUSH, `Defines push, which adds one entry to the heap h while keeping ${top} at h[0].`, 'JavaScript has no built-in priority queue, so the listing carries its own small one.', 'The heap is an array: the children of index i sit at 2i + 1 and 2i + 2, its parent at (i − 1) >> 1.', 'A sorted array also gives the top in O(1), but every insert then costs O(n) shifting.', 'Any time the smallest (or largest) item must be taken again and again while new ones arrive.'),
    N(PUSH + 1, 'Puts the new entry in the first free slot at the end of the array.', 'That keeps the tree complete: every level full except the last, filled from the left.', 'Array push appends at index h.length − 1.', 'Inserting at the right sorted place would shift many elements; one append is O(1).', 'The first half of every binary-heap insert.'),
    N(PUSH + 2, `Lets the new entry rise while its ${key} is smaller than its parent's.`, 'A parent must never be larger than its child, and only the new entry can break that.', 'i starts at the new slot; each pass moves i to its parent index (i − 1) >> 1 until the order holds or i is the root.', 'Re-sorting the whole array would also restore order, at O(n log n) instead of O(log n).', 'Sift-up: heap insert, decrease-key in Dijkstra.'),
    N(PUSH + 3, 'Swaps the entry with its parent, one level up.', 'The smaller one belongs above, so they trade places.', 'Destructuring assignment swaps both slots at once without a temporary.', 'Moving the parent down and writing the entry once at the end saves a few writes.', 'Swapping two entries of an array.'),
    N(POP, `Defines pop, which removes and returns ${top}.`, 'The algorithm below repeatedly needs the current best entry and must then forget it.', 'It takes the root, moves the last entry into the hole and sifts it down.', 'Removing h[0] with shift() would break the parent/child positions of everything else.', 'Every priority-queue extract: schedulers, merges, shortest paths.'),
    N(POP + 1, 'Saves the root as the answer and takes the last entry off the end.', 'The root is the entry to return; the last entry will refill the hole the root leaves.', 'h[0] is the top; h.pop() shortens the array by one and returns its last element.', 'Swapping root and last, then popping, does the same in two steps.', 'The first half of every binary-heap delete.'),
    N(POP + 2, 'Checks whether any entries are left after the removal.', 'If the heap is now empty there is no hole to refill and no order to repair.', 'h.length > 0 after pop means at least one entry remains.', 'Skipping the check would write the removed entry back into an empty heap.', 'Guarding the empty case of a container operation.'),
    N(POP + 3, 'Moves the last entry into the root slot.', 'The tree stays complete; only the order at the top may now be wrong.', 'A plain assignment to index 0.', 'Promoting a child into the hole level by level does the same work in a less regular way.', 'Refilling a hole while keeping a complete tree.'),
    N(POP + 4, 'Starts a sift-down from the root, with m as the index of the smallest of a node and its children.', 'The moved entry may be larger than a child and must sink until it is not.', 'i and m both start at 0; after each swap the loop continues from the child m.', 'A recursive sift-down reads the same but uses the call stack.', 'Sift-down: heap delete, building a heap in O(n).'),
    N(POP + 5, `Compares the node with its two children and keeps in m the index whose ${key} is smallest.`, 'Only the smaller child may move up, or the other child would end up above a smaller entry.', 'The two child indices are 2i + 1 and 2i + 2; c < h.length skips children that do not exist.', 'Writing the two comparisons out separately is the same logic in more lines.', 'Choosing the winner among a node and its children.'),
    N(POP + 6, 'Stops when the node is already no larger than both children.', 'Then the order holds everywhere, because the rest of the heap was never touched.', 'm === i means no child beat the node.', 'Continuing to the bottom every time would waste comparisons.', 'The stopping test of every sift-down.'),
    N(POP + 7, 'Swaps the node with its smaller child.', 'The smaller child belongs above; the node continues sinking from the child slot.', 'Destructuring assignment swaps both slots; the loop update then sets i = m.', 'Holding the entry aside and writing it once at its final place saves writes.', 'Swapping two entries of an array.'),
    N(POP + 10, 'Returns the entry that was at the root.', 'It is the best entry the heap held before this call.', 'top was saved before the array changed.', 'Returning h[0] at the end would give the new root instead.', 'The result of a priority-queue extract.'),
  ];
}

interface HeapView<T> {
  readonly name: string;
  readonly lab: (x: T) => string;
  /** Word for "comes first": smaller, larger, newer. */
  readonly better: string;
  readonly pic: (hi: number[]) => Viz;
}

function tPush<T>(h: T[], x: T, key: (x: T) => number, t: Tracer, v: HeapView<T>): void {
  t.emit('push', PUSH, `Push ${v.lab(x)} onto ${v.name}.`, v.pic([]), [['x', v.lab(x)]]);
  h.push(x);
  t.emit('append', PUSH + 1, `${v.lab(x)} goes into the free slot at index ${S(h.length - 1)}.`, v.pic([h.length - 1]), [[v.name, h.map(v.lab)]]);
  let i = h.length - 1;
  for (;;) {
    const p = (i - 1) >> 1;
    const cur = h[i] as T;
    const par = h[p] as T;
    const up = i > 0 && key(cur) < key(par);
    t.emit('sift-up', PUSH + 2, i === 0 ? `${v.lab(cur)} is at the root: nothing above it.` : up ? `${v.lab(cur)} is ${v.better} than its parent ${v.lab(par)}: it moves up.` : `${v.lab(cur)} is not ${v.better} than its parent ${v.lab(par)}: it stays.`, v.pic(i > 0 ? [i, p] : [i]), [['i', i]]);
    if (!up) break;
    h[p] = cur;
    h[i] = par;
    t.emit('swap', PUSH + 3, `Swap: ${v.lab(cur)} rises to index ${S(p)}.`, v.pic([p, i]), [[v.name, h.map(v.lab)]]);
    i = p;
  }
}

function tPop<T>(h: T[], key: (x: T) => number, t: Tracer, v: HeapView<T>): T {
  t.emit('pop', POP, `Pop the top of ${v.name}.`, v.pic([0]), [[v.name, h.map(v.lab)]]);
  const top = h[0] as T;
  const last = h.pop() as T;
  t.emit('take', POP + 1, h.length === 0 ? `${v.lab(top)} was the only entry; it is taken.` : `The top is ${v.lab(top)}; the last entry ${v.lab(last)} comes off the end.`, v.pic([]), [['top', v.lab(top)]]);
  t.emit('left?', POP + 2, h.length > 0 ? `${S(h.length)} entr${h.length === 1 ? 'y is' : 'ies are'} left, so the root hole must be refilled.` : `${v.name} is now empty: nothing to repair.`, v.pic([]), [['size', h.length]]);
  if (h.length > 0) {
    h[0] = last;
    t.emit('refill', POP + 3, `Move ${v.lab(last)} into the root.`, v.pic([0]), [[v.name, h.map(v.lab)]]);
    for (let i = 0; ; ) {
      t.emit('sink', POP + 4, `Sift down from index ${S(i)}.`, v.pic([i]), [['i', i]]);
      let m = i;
      for (const c of [2 * i + 1, 2 * i + 2]) if (c < h.length && key(h[c] as T) < key(h[m] as T)) m = c;
      const kids = [2 * i + 1, 2 * i + 2].filter((c) => c < h.length);
      t.emit('kids', POP + 5, kids.length === 0 ? `Index ${S(i)} has no children.` : `Children: ${kids.map((c) => v.lab(h[c] as T)).join(' and ')}; the ${v.better} of the three is ${v.lab(h[m] as T)}.`, v.pic([i, ...kids]), [['m', m]]);
      t.emit('stop?', POP + 6, m === i ? `No child is ${v.better} than ${v.lab(h[i] as T)}: the heap order holds.` : `${v.lab(h[m] as T)} is ${v.better}, so ${v.lab(h[i] as T)} keeps sinking.`, v.pic([i, m]), [['m', m]]);
      if (m === i) break;
      const a = h[i] as T;
      h[i] = h[m] as T;
      h[m] = a;
      t.emit('swap', POP + 7, `Swap: ${v.lab(a)} moves down to index ${S(m)}.`, v.pic([i, m]), [[v.name, h.map(v.lab)]]);
      i = m;
    }
  }
  t.emit('return', POP + 10, `pop returns ${v.lab(top)}.`, v.pic([]), [['top', v.lab(top)]]);
  return top;
}

// ───────────────────────────── 373 Design Twitter ─────────────────────────────

type TwOp = readonly ['post' | 'follow' | 'unfollow' | 'feed', number, number];
interface TwIn {
  readonly ops: TwOp[];
}
type TwOut = number[][];

const MAX_TW = 12;

function parseTwitter(raw: string | undefined): Parsed<TwIn> {
  const lines = (raw ?? '').split(/[\n,;]+/).map((l) => l.trim().toLowerCase()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, e.g. "post 1 5" or "feed 1".');
  if (lines.length > MAX_TW) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_TW)}.`);
  const ops: TwOp[] = [];
  const ids = new Set<number>();
  for (const l of lines) {
    const p = l.split(/\s+/);
    const kind = p[0];
    const nums = p.slice(1).map(Number);
    if (!p.slice(1).every((x) => /^\d+$/.test(x))) return err('ops', `"${l}" should contain whole numbers after the command.`);
    if (kind === 'feed') {
      if (nums.length !== 1) return err('ops', `"${l}" should be "feed <user>".`);
    } else if (kind === 'post' || kind === 'follow' || kind === 'unfollow') {
      if (nums.length !== 2) return err('ops', `"${l}" should be "${kind} <number> <number>".`);
    } else return err('ops', `"${l}" is not post, follow, unfollow or feed.`);
    const a = nums[0] ?? 0;
    const b = nums[1] ?? 0;
    if (a < 1 || a > 5) return err('ops', `User ${S(a)} in "${l}" is outside 1 to 5.`);
    if (kind === 'post') {
      if (b > 99) return err('ops', `Tweet id ${S(b)} is over 99.`);
      if (ids.has(b)) return err('ops', `Tweet id ${S(b)} is used twice; every tweet id must be unique.`);
      ids.add(b);
    }
    if (kind === 'follow' || kind === 'unfollow') {
      if (b < 1 || b > 5) return err('ops', `User ${S(b)} in "${l}" is outside 1 to 5.`);
      if (a === b) return err('ops', `"${l}": a user cannot ${kind} themselves.`);
    }
    ops.push([kind as TwOp[0], a, kind === 'feed' ? 0 : b]);
  }
  if (!ops.some((o) => o[0] === 'feed')) return err('ops', 'Add at least one "feed <user>" line: the feeds are the output.');
  return { ok: true, input: { ops } };
}

const twText = (o: TwOp) => (o[0] === 'feed' ? `feed ${S(o[1])}` : `${o[0]} ${S(o[1])} ${S(o[2])}`);
const fmtFeeds = (o: TwOut) => o.map((f) => `[${f.join(', ')}]`).join(', ');

const twFn: LineNote = N(1, 'Declares solve, which replays the operations and returns every requested news feed.', 'The playground and the tests call solve with the parsed list of operations.', 'Each operation arrives as [type, a, b]; a feed request uses only a.', 'A real Twitter class with four methods holds the same state; one replay function is easier to run.', 'Testing a design question by replaying a script of calls.');
const twFollowNotes = (line: number): LineNote[] => [
  N(line, 'Makes sure user a has a (possibly empty) set of people they follow.', 'The follow, unfollow and feed branches can then use the set without checking.', 'follows.has tests for the key; a new Set() is stored the first time a user appears.', 'Checking inside every branch repeats the same test three times.', 'Lazily creating per-key containers in a map.'),
  N(line + 1, 'Checks whether the operation posts a tweet.', 'Each kind of operation changes different state.', 'The first element of the operation names its kind.', 'A switch statement over type is equally clear.', 'Dispatching on a command name.'),
];
const twBranchNotes = (follow: number): LineNote[] => [
  N(follow, 'Checks whether the operation is a follow.', 'Following adds b to the people whose tweets a sees.', 'An else-if chain tests the kinds one after another.', 'A switch statement would read the same.', 'Dispatching on a command name.'),
  N(follow + 1, 'Records that a now follows b.', 'b\'s tweets must show up in a\'s future feeds.', 'Set.add ignores a repeat, so following twice changes nothing.', 'An array would need a duplicate check before every push.', 'Storing a relation without duplicates.'),
  N(follow + 2, 'Checks whether the operation is an unfollow.', 'Unfollowing removes b from the people a sees.', 'The next test in the else-if chain.', 'A switch statement would read the same.', 'Dispatching on a command name.'),
  N(follow + 3, 'Forgets that a follows b.', 'b\'s tweets must disappear from a\'s later feeds.', 'Set.delete does nothing when b was not followed.', 'An array would need indexOf and splice.', 'Removing one relation in O(1).'),
];

const twBrute: Approach<TwIn, TwOut> = {
  key: 'brute',
  name: 'Filter every tweet, then sort by time',
  idea: 'Keep one list of every tweet ever posted. For a feed, filter the tweets by the user and the people they follow, sort them newest first and keep ten. Every feed request rescans and sorts all tweets.',
  listing: `function solve({ ops }) {
  const posts = [], follows = new Map(), feeds = [];
  for (const [type, a, b] of ops) {
    if (!follows.has(a)) follows.set(a, new Set());
    if (type === 'post') {
      posts.push({ user: a, id: b, time: posts.length });
    } else if (type === 'follow') {
      follows.get(a).add(b);
    } else if (type === 'unfollow') {
      follows.get(a).delete(b);
    } else {
      const mine = posts.filter((p) => p.user === a || follows.get(a).has(p.user));
      mine.sort((p, q) => q.time - p.time);
      feeds.push(mine.slice(0, 10).map((p) => p.id));
    }
  }
  return feeds;
}`,
  syntaxLines: [11, 15, 16, 18],
  notes: [
    twFn,
    N(2, 'Starts the list of all tweets, the follow map and the list of answers.', 'Every later step reads or writes one of these three.', 'posts is an array, follows maps a user to a Set, feeds collects one array per feed request.', 'Per-user tweet lists (the optimal approach) avoid scanning everyone\'s tweets.', 'Holding the whole state of a small simulation.'),
    N(3, 'Replays the operations in order.', 'Each operation changes the state the later ones see.', 'for…of with destructuring names the three parts of each operation.', 'An index loop works too but needs ops[k][0] everywhere.', 'Replaying a log of commands.'),
    ...twFollowNotes(4),
    N(6, 'Stores the tweet with its author and the time it was posted.', 'The feed is ordered by posting time, so the time must be kept.', 'posts.length is a counter that grows by one per tweet, so it doubles as the clock.', 'A separate clock variable works the same way.', 'Stamping events with a sequence number.'),
    ...twBranchNotes(7),
    N(12, 'Collects every tweet written by a or by someone a follows.', 'Those are exactly the tweets that may appear in a\'s feed.', 'filter keeps a tweet when its author is a or is in a\'s follow set.', 'Walking only the followed users\' own lists is faster when there are many users.', 'Selecting rows that match a condition.'),
    N(13, 'Sorts the matching tweets from newest to oldest.', 'The feed shows the most recent tweets first.', 'q.time − p.time is positive when q is newer, so newer tweets come first.', 'Sorting everything is wasteful when only ten are needed; a heap merge stops after ten.', 'Ordering events by recency.'),
    N(14, 'Keeps the ten newest tweet ids as this request\'s feed.', 'A feed holds at most ten tweets.', 'slice(0, 10) takes up to ten; map turns each tweet into its id.', 'Nothing simpler once the list is sorted.', 'Taking the top k of a sorted list.'),
    N(17, 'Returns one feed per feed request, in request order.', 'Those are the outputs of the replayed calls.', 'A plain return of the collected arrays.', 'Printing each feed as it is produced would lose them for the tests.', 'The result of replaying a command log.'),
  ],
  complexity: { time: 'O(f · T log T)', space: 'O(T + F)', reason: 'Each of the f feed requests filters all T tweets and sorts the matches; T tweets and F follow pairs are stored.' },
  run({ ops }, t) {
    const posts: Array<{ user: number; id: number; time: number }> = [];
    const follows = new Map<number, Set<number>>();
    const feeds: TwOut = [];
    const state = (hot: string | null = null) => mapViz(posts.map((p) => p.id), [...follows].map(([u, s]) => [`user ${S(u)} follows`, s.size === 0 ? '(nobody)' : [...s].join(', ')] as const), hot);
    t.emit('init', 2, 'No tweets, no follows, no feeds yet.', state(), [['posts', 0]]);
    for (const op of ops) {
      const [type, a, b] = op;
      t.emit('op', 3, `Next operation: ${twText(op)}.`, state(), [['op', twText(op)]]);
      const isNew = !follows.has(a);
      if (isNew) follows.set(a, new Set());
      t.emit('user', 4, isNew ? `User ${S(a)} appears for the first time: give them an empty follow set.` : `User ${S(a)} already has a follow set.`, state(`user ${S(a)} follows`), [['a', a]]);
      t.emit('post?', 5, type === 'post' ? `It is a post of tweet ${S(b)}.` : `It is not a post (it is ${type}).`, state(), [['type', type]]);
      if (type === 'post') {
        posts.push({ user: a, id: b, time: posts.length });
        t.emit('post', 6, `Tweet ${S(b)} by user ${S(a)} gets time ${S(posts.length - 1)}.`, state(), [['posts', posts.length]]);
        continue;
      }
      t.emit('follow?', 7, type === 'follow' ? `It is a follow: ${S(a)} → ${S(b)}.` : 'It is not a follow either.', state(), [['type', type]]);
      if (type === 'follow') {
        follows.get(a)?.add(b);
        t.emit('follow', 8, `User ${S(a)} now follows user ${S(b)}.`, state(`user ${S(a)} follows`), [['a', a], ['b', b]]);
        continue;
      }
      t.emit('unfollow?', 9, type === 'unfollow' ? `It is an unfollow: ${S(a)} drops ${S(b)}.` : 'It is a feed request.', state(), [['type', type]]);
      if (type === 'unfollow') {
        follows.get(a)?.delete(b);
        t.emit('unfollow', 10, `User ${S(a)} no longer follows user ${S(b)}.`, state(`user ${S(a)} follows`), [['a', a], ['b', b]]);
        continue;
      }
      const fset = follows.get(a) ?? new Set<number>();
      const mine = posts.filter((p) => p.user === a || fset.has(p.user));
      t.emit('filter', 12, mine.length === 0 ? `No tweet by user ${S(a)} or anyone they follow.` : `Tweets user ${S(a)} may see: ${mine.map((p) => S(p.id)).join(', ')}.`, arrayViz(mine.map((p) => p.id)), [['mine', mine.map((p) => p.id)]]);
      mine.sort((p, q) => q.time - p.time);
      t.emit('sort', 13, mine.length === 0 ? 'Sorting an empty list changes nothing.' : `Newest first: ${mine.map((p) => S(p.id)).join(', ')}.`, arrayViz(mine.map((p) => p.id)), [['mine', mine.map((p) => p.id)]]);
      const feed = mine.slice(0, 10).map((p) => p.id);
      feeds.push(feed);
      t.emit('feed', 14, `Feed for user ${S(a)}: [${feed.join(', ')}].`, arrayViz(feed, { settled: feed.map((_, k) => k) }), [['feed', feed]]);
    }
    t.emit('return', 17, `All feeds: ${fmtFeeds(feeds)}.`, state(), [['feeds', fmtFeeds(feeds)]]);
    return feeds;
  },
};

type TwE = [number, number, number];

export const designTwitter: AlgorithmDef<TwIn, TwOut> = {
  id: 'design-twitter',
  title: 'Design Twitter',
  source: credit(250, 'Design Twitter', 373, 'design-twitter'),
  family: 'heap',
  catalogueIds: ['t0250'],
  fields: [{ name: 'ops', label: 'Operations', hint: 'One per line: "post <user> <tweetId>", "follow <a> <b>", "unfollow <a> <b>" or "feed <user>". Up to 12.', multiline: true }],
  limits: '1–12 operations; users 1 to 5; tweet ids 0 to 99, all different; nobody follows themselves; at least one feed request. A feed shows at most 10 tweets, as in the original. Unfollowing someone not followed is ignored. (The original allows 10⁴ operations and 500 users.)',
  parse: (raw) => parseTwitter(raw['ops']),
  optimalName: 'Merge the followed timelines with a heap',
  approaches: [twBrute],
  listing: `function solve({ ops }) {
${heapCode(true)}
  const tweets = new Map(), follows = new Map(), feeds = [];
  let time = 0;
  for (const [type, a, b] of ops) {
    if (!follows.has(a)) follows.set(a, new Set());
    if (type === 'post') {
      if (!tweets.has(a)) tweets.set(a, []);
      tweets.get(a).push([time++, b]);
    } else if (type === 'follow') {
      follows.get(a).add(b);
    } else if (type === 'unfollow') {
      follows.get(a).delete(b);
    } else {
      const heap = [], feed = [];
      for (const u of [a, ...follows.get(a)]) {
        const list = tweets.get(u) ?? [];
        if (list.length > 0) push(heap, [-list[list.length - 1][0], u, list.length - 1]);
      }
      while (heap.length > 0 && feed.length < 10) {
        const [, u, k] = pop(heap);
        const list = tweets.get(u);
        feed.push(list[k][1]);
        if (k > 0) push(heap, [-list[k - 1][0], u, k - 1]);
      }
      feeds.push(feed);
    }
  }
  return feeds;
}`,
  syntaxLines: [...HEAP_SYNTAX, 31, 36, 42, 44, 45, 47],
  notes: [
    twFn,
    ...heapNotes(true, 'the newest tweet (the entry with the smallest negated time)'),
    N(20, 'Starts the per-user tweet lists, the follow map and the list of answers.', 'Keeping each user\'s tweets apart lets a feed look only at the people who matter.', 'tweets maps a user to [time, id] pairs in posting order; follows maps a user to a Set.', 'One global list (the brute approach) forces a scan of everyone\'s tweets.', 'Indexing data by owner for fast per-owner reads.'),
    N(21, 'Starts a clock at 0.', 'The feed is ordered by posting time across all users.', 'time++ later hands out 0, 1, 2, … one per tweet.', 'A real timestamp could tie; a counter never does.', 'Giving events a total order.'),
    N(22, 'Replays the operations in order.', 'Each operation changes the state the later ones see.', 'for…of with destructuring names the three parts of each operation.', 'An index loop works too but needs ops[k][0] everywhere.', 'Replaying a log of commands.'),
    ...twFollowNotes(23),
    N(25, 'Creates user a\'s tweet list the first time they post.', 'The next line appends to that list.', 'tweets.has checks for the key; an empty array is stored once.', 'Creating lists for every user up front would need the user count first.', 'Lazily creating per-key containers in a map.'),
    N(26, 'Appends [time, tweet id] to the author\'s list and moves the clock on.', 'Each list stays in posting order, so its last entry is that user\'s newest tweet.', 'time++ uses the current time and then adds one.', 'Inserting at the front would make the newest first but costs a shift each time.', 'Append-only per-owner logs.'),
    ...twBranchNotes(27),
    N(32, 'Starts an empty heap and an empty feed for this request.', 'The heap holds at most one candidate per followed user: their newest tweet not yet shown.', 'Two array literals; the heap helpers keep the newest candidate at heap[0].', 'Putting every tweet in the heap works but costs more memory and time.', 'k-way merge of sorted lists.'),
    N(33, 'Visits the user and everyone they follow.', 'A feed shows the user\'s own tweets as well as the followed users\' tweets.', 'The array [a, ...set] lists a first and then the followed users in follow order.', 'Adding a to their own follow set would also work but changes what "follows" means.', 'Gathering the sources of a merge.'),
    N(34, 'Reads that user\'s tweet list, or an empty one.', 'A followed user may never have posted.', 'tweets.get(u) ?? [] falls back to an empty array.', 'Checking tweets.has first is the same thing in two steps.', 'Safe reads from a map.'),
    N(35, 'Pushes the user\'s newest tweet as their candidate.', 'Each list is sorted by time, so only its newest tweet can be next in the feed.', 'The entry is [−time, user, index]; negating the time turns the min-heap into a newest-first heap.', 'Writing a separate max-heap works too; negation reuses the min-heap code.', 'Seeding a k-way merge with the head of each list.'),
    N(37, 'Keeps taking tweets while candidates remain and the feed has fewer than ten.', 'A feed shows at most ten tweets, and it stops early when nobody has more.', 'Both conditions are checked before every pop.', 'Merging everything and cutting at ten wastes work on old tweets.', 'Stopping a merge after k results.'),
    N(38, 'Pops the newest remaining candidate.', 'The heap top is newer than every other candidate, and each candidate is the newest of its list.', 'Destructuring skips the time and names the user u and the list index k.', 'Scanning the candidates for the newest costs O(users) per tweet instead of O(log users).', 'Taking the next item of a k-way merge.'),
    N(39, 'Looks up that user\'s tweet list.', 'The next older tweet of the same user is needed below.', 'tweets.get(u) returns the stored [time, id] list.', 'Storing the list itself in the heap entry would also work.', 'Following a reference back to its source list.'),
    N(40, 'Adds the popped tweet\'s id to the feed.', 'It is the newest tweet not yet shown.', 'list[k][1] is the tweet id of the entry at index k.', 'Nothing simpler.', 'Emitting the next merged item.'),
    N(41, 'Pushes the same user\'s next older tweet, if there is one.', 'That tweet is now this user\'s newest unseen one, so it becomes their new candidate.', 'k − 1 is the previous entry in the posting-order list.', 'Pushing all of the user\'s tweets at once would enlarge the heap for nothing.', 'Advancing one list in a k-way merge.'),
    N(43, 'Stores this feed as the answer to the request.', 'Each feed request produces one output.', 'feeds.push appends the array.', 'Nothing simpler.', 'Collecting results of replayed calls.'),
    N(46, 'Returns one feed per feed request, in request order.', 'Those are the outputs of the replayed calls.', 'A plain return of the collected arrays.', 'Printing each feed as it is produced would lose them for the tests.', 'The result of replaying a command log.'),
  ],
  complexity: { time: 'O(P + f · (U + 10) log U)', space: 'O(T + F)', reason: 'A post or follow is O(1). A feed request seeds a heap with one tweet per followed user (U of them) and pops at most ten, each pop and push costing O(log U).' },
  run({ ops }, t) {
    const tweets = new Map<number, Array<[number, number]>>();
    const follows = new Map<number, Set<number>>();
    const feeds: TwOut = [];
    let time = 0;
    const table = () => [...new Set([...tweets.keys(), ...follows.keys()])].sort((x, y) => x - y).map((u) => [`user ${S(u)}`, `tweets ${(tweets.get(u) ?? []).map((e) => S(e[1])).join(', ') || '(none)'}; follows ${[...(follows.get(u) ?? [])].join(', ') || '(nobody)'}`] as const);
    const state = (hot: number | null = null) => mapViz([], table(), hot === null ? null : `user ${S(hot)}`);
    t.emit('init', 20, 'No tweets, no follows, no feeds yet.', state(), [['feeds', 0]]);
    t.emit('clock', 21, 'The clock starts at 0.', state(), [['time', 0]]);
    for (const op of ops) {
      const [type, a, b] = op;
      t.emit('op', 22, `Next operation: ${twText(op)}.`, state(), [['op', twText(op)]]);
      const isNew = !follows.has(a);
      if (isNew) follows.set(a, new Set());
      t.emit('user', 23, isNew ? `User ${S(a)} appears for the first time: give them an empty follow set.` : `User ${S(a)} already has a follow set.`, state(a), [['a', a]]);
      t.emit('post?', 24, type === 'post' ? `It is a post of tweet ${S(b)}.` : `It is not a post (it is ${type}).`, state(), [['type', type]]);
      if (type === 'post') {
        const fresh = !tweets.has(a);
        if (fresh) tweets.set(a, []);
        t.emit('list', 25, fresh ? `User ${S(a)} gets an empty tweet list.` : `User ${S(a)} already has a tweet list.`, state(a), [['a', a]]);
        tweets.get(a)?.push([time, b]);
        time++;
        t.emit('post', 26, `Tweet ${S(b)} is stored with time ${S(time - 1)}; the clock moves to ${S(time)}.`, state(a), [['time', time]]);
        continue;
      }
      t.emit('follow?', 27, type === 'follow' ? `It is a follow: ${S(a)} → ${S(b)}.` : 'It is not a follow either.', state(), [['type', type]]);
      if (type === 'follow') {
        follows.get(a)?.add(b);
        t.emit('follow', 28, `User ${S(a)} now follows user ${S(b)}.`, state(a), [['a', a], ['b', b]]);
        continue;
      }
      t.emit('unfollow?', 29, type === 'unfollow' ? `It is an unfollow: ${S(a)} drops ${S(b)}.` : 'It is a feed request.', state(), [['type', type]]);
      if (type === 'unfollow') {
        follows.get(a)?.delete(b);
        t.emit('unfollow', 30, `User ${S(a)} no longer follows user ${S(b)}.`, state(a), [['a', a], ['b', b]]);
        continue;
      }
      const heap: TwE[] = [];
      const feed: number[] = [];
      const idOf = (e: TwE) => (tweets.get(e[1]) ?? [])[e[2]]?.[1] ?? -1;
      const view: HeapView<TwE> = {
        name: 'heap',
        lab: (e) => `tweet ${S(idOf(e))} (time ${S(-e[0])})`,
        better: 'newer',
        pic: (hi) => ({ kind: 'heap', values: heap.map(idOf), highlight: hi, pending: heap.map((e) => `tweet ${S(idOf(e))}: user ${S(e[1])}, time ${S(-e[0])}`), output: [...feed] }),
      };
      t.emit('start', 32, `Build the feed of user ${S(a)} with an empty heap.`, view.pic([]), [['feed', []]]);
      for (const u of [a, ...(follows.get(a) ?? [])]) {
        t.emit('source', 33, u === a ? `Source: user ${S(a)}'s own tweets.` : `Source: followed user ${S(u)}.`, view.pic([]), [['u', u]]);
        const list = tweets.get(u) ?? [];
        t.emit('list', 34, list.length === 0 ? `User ${S(u)} has not posted anything.` : `User ${S(u)} has ${S(list.length)} tweet(s); the newest is ${S(list[list.length - 1]?.[1])}.`, view.pic([]), [['list', list.map((e) => e[1])]]);
        if (list.length > 0) {
          t.emit('seed', 35, `Offer user ${S(u)}'s newest tweet as a candidate.`, view.pic([]), [['u', u]]);
          tPush<TwE>(heap, [-(list[list.length - 1]?.[0] ?? 0), u, list.length - 1], (e) => e[0], t, view);
        } else t.emit('seed', 35, `Nothing to offer for user ${S(u)}.`, view.pic([]), [['u', u]]);
      }
      for (;;) {
        const go = heap.length > 0 && feed.length < 10;
        t.emit('loop', 37, go ? `${S(heap.length)} candidate(s) and ${S(feed.length)} tweet(s) in the feed: take the newest.` : feed.length >= 10 ? 'The feed already holds ten tweets: stop.' : 'No candidates left: the feed is complete.', view.pic([]), [['feed', [...feed]]]);
        if (!go) break;
        t.emit('take', 38, 'Pop the newest candidate.', view.pic([0]), [['heap', heap.length]]);
        const [, u, k] = tPop(heap, (e) => e[0], t, view);
        const list = tweets.get(u) ?? [];
        t.emit('owner', 39, `It came from user ${S(u)}'s list, index ${S(k)}.`, view.pic([]), [['u', u], ['k', k]]);
        feed.push(list[k]?.[1] ?? -1);
        t.emit('emit', 40, `Feed so far: [${feed.join(', ')}].`, view.pic([]), [['feed', [...feed]]]);
        if (k > 0) {
          t.emit('next', 41, `User ${S(u)} has an older tweet: offer tweet ${S(list[k - 1]?.[1])}.`, view.pic([]), [['k', k - 1]]);
          tPush<TwE>(heap, [-(list[k - 1]?.[0] ?? 0), u, k - 1], (e) => e[0], t, view);
        } else t.emit('next', 41, `User ${S(u)} has no older tweet to offer.`, view.pic([]), [['k', k]]);
      }
      feeds.push(feed);
      t.emit('feed', 43, `Feed for user ${S(a)}: [${feed.join(', ')}].`, view.pic([]), [['feeds', fmtFeeds(feeds)]]);
    }
    t.emit('return', 46, `All feeds: ${fmtFeeds(feeds)}.`, state(), [['feeds', fmtFeeds(feeds)]]);
    return feeds;
  },
  oracle({ ops }) {
    // Replay from scratch at each feed request: rebuild who follows whom, then walk the posts backwards.
    const out: TwOut = [];
    ops.forEach((op, at) => {
      if (op[0] !== 'feed') return;
      const user = op[1];
      const seen: number[] = [user];
      for (let j = 0; j < at; j++) {
        const o = ops[j];
        if (o === undefined || o[1] !== user) continue;
        if (o[0] === 'follow' && !seen.includes(o[2])) seen.push(o[2]);
        if (o[0] === 'unfollow') {
          const x = seen.indexOf(o[2]);
          if (x > 0) seen.splice(x, 1);
        }
      }
      const feed: number[] = [];
      for (let j = at - 1; j >= 0 && feed.length < 10; j--) {
        const o = ops[j];
        if (o !== undefined && o[0] === 'post' && seen.includes(o[1])) feed.push(o[2]);
      }
      out.push(feed);
    });
    return out;
  },
  format: fmtFeeds,
  teaching: {
    statement: 'Build a tiny Twitter. Users can post a tweet with a unique id, follow or unfollow another user, and ask for their news feed: the ids of the ten most recent tweets written by themselves or by anyone they currently follow, newest first. Replay a list of such operations and return every feed that was asked for.',
    inputFormat: 'Up to 12 operations, one per line: "post u id", "follow a b", "unfollow a b" or "feed u". Users are 1 to 5, tweet ids 0 to 99 and all different, and nobody follows themselves.',
    outputFormat: 'One list of tweet ids per feed request, in the order the requests appear, each newest first and at most ten long.',
    intuition: 'Each user\'s tweets are already in time order when stored as they arrive. A feed is the newest ten of several sorted lists, which is exactly a k-way merge: compare only the newest unseen tweet of each list.',
    bruteForce: 'Keep every tweet in one list. For a feed, filter by author, sort by time and take ten. Each request costs O(T log T) for T tweets, even if the user follows one quiet person.',
    optimal: 'Keep a tweet list per user. For a feed, push each followed user\'s newest tweet into a max-heap on time, then pop ten times, pushing the popped user\'s next older tweet each time. O(U log U) to seed and O(10 log U) to merge, for U followed users.',
    edgeCases: ['A user who never posted and follows nobody gets an empty feed.', 'More than ten matching tweets: only the ten newest are shown.', 'After an unfollow, that user\'s older tweets vanish from the feed too, not only the new ones.', 'A user\'s own tweets are always in their own feed.'],
    mistakes: ['Forgetting to include the user\'s own tweets in their feed.', 'Using a min-heap on time and getting the oldest tweets first.', 'Pushing every tweet of every followed user into the heap, which turns the merge into a full sort.', 'Letting a user follow themselves and then counting their tweets twice.'],
    hints: ['How is each user\'s own list of tweets already ordered?', 'If you only look at the newest unseen tweet of each followed user, which one is next in the feed?', 'What data structure hands you the newest of several candidates quickly?'],
    interview: 'State the data model first (per-user tweet lists with a global clock, per-user follow sets), then present the feed as a k-way merge with a heap. Mention the trade-off with fan-out on write, where each tweet is copied into followers\' feeds when posted.',
  },
  examples: [
    { name: 'Follow and merge', raw: { ops: 'post 1 40\npost 2 41\npost 1 42\nfollow 1 2\npost 2 43\nfeed 1\nfeed 2' }, why: 'User 1 sees both timelines merged; user 2 follows nobody and sees only their own tweets.' },
    { name: 'Unfollow', raw: { ops: 'post 3 7\nfollow 2 3\nfeed 2\nunfollow 2 3\nfeed 2' }, why: 'The same request before and after an unfollow: the tweet disappears.' },
    { name: 'More than ten', raw: { ops: 'post 1 10\npost 1 11\npost 1 12\npost 1 13\npost 1 14\npost 1 15\npost 1 16\npost 1 17\npost 1 18\npost 1 19\npost 1 20\nfeed 1' }, why: 'Eleven tweets but a feed holds ten: the oldest one is left out.' },
    { name: 'Three followed users', raw: { ops: 'post 1 5\npost 2 6\npost 3 9\npost 4 8\nfollow 1 2\nfollow 1 3\nfollow 1 4\nfeed 1\nfeed 5' }, why: 'Four candidates in the heap at once; user 5 has never acted and gets an empty feed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_TW);
    const ids = Array.from({ length: 100 }, (_, k) => k).sort(() => rand() - 0.5);
    const users = randInt(rand, 1, 4);
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      const a = randInt(rand, 1, users);
      const r = rand();
      if (k === n - 1 || r < 0.2) lines.push(`feed ${S(a)}`);
      else if (r < 0.65 || users === 1) lines.push(`post ${S(a)} ${S(ids[k] ?? k)}`);
      else {
        let b = randInt(rand, 1, users);
        if (b === a) b = (a % users) + 1;
        lines.push(`${r < 0.85 ? 'follow' : 'unfollow'} ${S(a)} ${S(b)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
};

// ───────────────────────────── 374 Minimum Cost to Connect Sticks ─────────────────────────────

interface StickIn {
  readonly sticks: number[];
}

const stickFn: LineNote = N(1, 'Declares solve, which returns the cheapest total cost of joining every stick into one.', 'The playground and the tests call solve with the parsed stick lengths.', 'The input object is destructured so the list can be used by name.', 'A plain function keeps the greedy rule visible; nothing needs to be remembered between calls.', 'Merge-cost problems: Huffman codes, merging sorted files, joining ropes.');
const stickRet = (line: number): LineNote => N(line, 'Returns the total cost of all the joins.', 'Exactly one stick is left, so every join has been paid for.', 'A plain return of the running total.', 'Nothing else to compute once the loop ends.', 'The result of a greedy merge loop.');
const stickCost = (line: number): LineNote => N(line, 'Adds the length of the new stick to the total cost.', 'Joining two sticks costs the sum of their lengths.', 'cost += adds in place.', 'Keeping a list of every join cost would also work, then summing it at the end.', 'Accumulating the price of each step of a merge.');

const stickBrute: Approach<StickIn, number> = {
  key: 'brute',
  name: 'Re-sort before every join',
  idea: 'The two shortest sticks should always be joined first. Sorting the whole list before every join finds them, but n − 1 sorts of up to n sticks cost O(n² log n).',
  listing: `function solve({ sticks }) {
  const rest = sticks.slice();
  let cost = 0;
  while (rest.length > 1) {
    rest.sort((a, b) => a - b);
    const joined = rest[0] + rest[1];
    cost += joined;
    rest.splice(0, 2, joined);
  }
  return cost;
}`,
  syntaxLines: [9, 11],
  notes: [
    stickFn,
    N(2, 'Copies the sticks into rest: the sticks still separate.', 'Sticks are removed and joined ones added, so the caller\'s list must not change.', 'slice() with no arguments copies the whole array.', 'Working on the input directly would change the caller\'s data.', 'Defensive copies before mutation.'),
    N(3, 'Starts the total cost at 0.', 'No join has been paid for yet.', 'A let, because every join adds to it.', 'A total could also be summed from a list at the end.', 'Running totals of a repeated cost.'),
    N(4, 'Keeps joining while more than one stick is left.', 'Each join turns two sticks into one, so n − 1 joins finish the job.', 'rest.length > 1 means at least two sticks are still separate.', 'Counting n − 1 joins with a for loop is equivalent.', 'Draining a pool by merging pairs.'),
    N(5, 'Sorts the remaining sticks from shortest to longest.', 'The two shortest sticks are then at the front.', 'sort with (a, b) => a - b compares numerically.', 'A min-heap finds the two shortest in O(log n) instead of a full sort (the optimal approach).', 'Finding the smallest items, the slow but simple way.'),
    N(6, 'Joins the two shortest sticks.', 'A short stick joined early is paid for again in every later join, so the shortest should go first.', 'rest[0] and rest[1] are the two smallest after the sort.', 'Joining any other pair can only make the total larger or equal.', 'The greedy step of Huffman coding.'),
    stickCost(7),
    N(8, 'Replaces the two short sticks with the joined one.', 'The new stick takes part in later joins like any other.', 'splice(0, 2, joined) removes two elements from the front and inserts one.', 'A heap removes and inserts in O(log n) instead of shifting the array.', 'Replacing a pair with its merge.'),
    stickRet(10),
  ],
  complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'n − 1 rounds, each sorting up to n sticks in O(n log n); the copy holds n sticks.' },
  run({ sticks }, t) {
    const rest = sticks.slice();
    let cost = 0;
    t.emit('copy', 2, `Separate sticks: ${rest.join(', ')}.`, arrayViz(rest), [['rest', [...rest]]]);
    t.emit('cost', 3, 'The total cost starts at 0.', arrayViz(rest), [['cost', 0]]);
    for (;;) {
      t.emit('loop', 4, rest.length > 1 ? `${S(rest.length)} sticks are still separate.` : 'Only one stick is left: done.', arrayViz(rest), [['left', rest.length]]);
      if (rest.length <= 1) break;
      rest.sort((a, b) => a - b);
      t.emit('sort', 5, `Sorted: ${rest.join(', ')}.`, arrayViz(rest, { highlight: [0, 1] }), [['rest', [...rest]]]);
      const joined = (rest[0] ?? 0) + (rest[1] ?? 0);
      t.emit('join', 6, `Join ${S(rest[0])} and ${S(rest[1])} into a stick of ${S(joined)}.`, arrayViz(rest, { highlight: [0, 1] }), [['joined', joined]]);
      cost += joined;
      t.emit('pay', 7, `That join costs ${S(joined)}; total ${S(cost)}.`, arrayViz(rest, { highlight: [0, 1] }), [['cost', cost]]);
      rest.splice(0, 2, joined);
      t.emit('replace', 8, `The sticks are now ${rest.join(', ')}.`, arrayViz(rest, { highlight: [0] }), [['rest', [...rest]]]);
    }
    t.emit('return', 10, `The cheapest total cost is ${S(cost)}.`, arrayViz(rest, { settled: [0] }), [['answer', cost]]);
    return cost;
  },
};

export const connectSticks: AlgorithmDef<StickIn, number> = {
  id: 'connect-sticks',
  title: 'Minimum Cost to Connect Sticks',
  source: credit(352, 'Minimum Cost to Connect Sticks', 374, 'minimum-cost-to-connect-sticks'),
  family: 'heap',
  catalogueIds: ['t0352'],
  fields: [{ name: 'sticks', label: 'Stick lengths', hint: 'Whole numbers from 1 to 50, commas between. Up to 10.' }],
  limits: '1–10 sticks, each from 1 to 50. (The original allows 10⁴ sticks up to 10⁴ long; ten keeps every join visible.)',
  parse(raw): Parsed<StickIn> {
    const s = intList(raw['sticks'], 'sticks', { min: 1, max: 10, lo: 1, hi: 50 });
    return s.ok ? { ok: true, input: { sticks: s.input } } : s;
  },
  optimalName: 'Always join the two shortest, using a min-heap',
  approaches: [stickBrute],
  listing: `function solve({ sticks }) {
${heapCode(false)}
  const heap = [];
  for (const s of sticks) push(heap, s);
  let cost = 0;
  while (heap.length > 1) {
    const a = pop(heap), b = pop(heap);
    cost += a + b;
    push(heap, a + b);
  }
  return cost;
}`,
  syntaxLines: [...HEAP_SYNTAX, 27, 29],
  notes: [
    stickFn,
    ...heapNotes(false, 'the shortest stick'),
    N(AFTER_HEAP, 'Starts an empty min-heap of stick lengths.', 'The heap hands back the shortest stick in O(log n), again and again.', 'An array literal; push and pop keep it in heap order.', 'A sorted array would need O(n) shifting for every new joined stick.', 'Priority queues for repeated minimum extraction.'),
    N(21, 'Pushes every stick onto the heap.', 'All sticks start out separate and are candidates for the first join.', 'One push per stick, each O(log n).', 'Building the heap bottom-up in O(n) is faster for big inputs; n pushes are simpler to follow.', 'Loading a priority queue.'),
    N(22, 'Starts the total cost at 0.', 'No join has been paid for yet.', 'A let, because every join adds to it.', 'A total could also be summed from a list at the end.', 'Running totals of a repeated cost.'),
    N(23, 'Keeps joining while more than one stick is left.', 'Each join turns two sticks into one, so n − 1 joins finish the job.', 'heap.length > 1 means at least two sticks are still separate.', 'Counting n − 1 joins with a for loop is equivalent.', 'Draining a priority queue by merging pairs.'),
    N(24, 'Takes the two shortest sticks off the heap.', 'A short stick joined early is paid for again in every later join, so the two shortest go first.', 'Two pops: the first returns the shortest, the second the next shortest.', 'Joining any other pair can only make the total larger or equal.', 'The greedy step of Huffman coding.'),
    stickCost(25),
    N(26, 'Pushes the joined stick back onto the heap.', 'It takes part in later joins like any other stick.', 'One push restores heap order in O(log n).', 'Re-sorting a list costs O(n log n) per join.', 'Feeding a merge result back into a priority queue.'),
    stickRet(28),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'n pushes to fill the heap, then n − 1 rounds of two pops and one push, each O(log n); the heap holds at most n sticks.' },
  run({ sticks }, t) {
    const heap: number[] = [];
    const joins: number[] = [];
    let cost = 0;
    const view: HeapView<number> = {
      name: 'the heap',
      lab: S,
      better: 'shorter',
      pic: (hi) => ({ kind: 'heap', values: heap, highlight: hi, pending: [`total cost so far: ${S(cost)}`], output: joins }),
    };
    t.emit('init', AFTER_HEAP, 'Start with an empty min-heap.', view.pic([]), [['heap', []]]);
    for (const s of sticks) {
      t.emit('load', 21, `Add the stick of length ${S(s)}.`, view.pic([]), [['s', s]]);
      tPush(heap, s, (x) => x, t, view);
    }
    t.emit('cost', 22, 'The total cost starts at 0.', view.pic([]), [['cost', 0]]);
    for (;;) {
      t.emit('loop', 23, heap.length > 1 ? `${S(heap.length)} sticks are still separate.` : 'Only one stick is left: done.', view.pic([]), [['size', heap.length]]);
      if (heap.length <= 1) break;
      t.emit('take', 24, 'Take the two shortest sticks.', view.pic([0]), [['heap', [...heap]]]);
      const a = tPop(heap, (x) => x, t, view);
      const b = tPop(heap, (x) => x, t, view);
      cost += a + b;
      joins.push(a + b);
      t.emit('pay', 25, `Joining ${S(a)} and ${S(b)} costs ${S(a + b)}; total ${S(cost)}.`, view.pic([]), [['cost', cost]]);
      t.emit('back', 26, `Put the new stick of length ${S(a + b)} back.`, view.pic([]), [['joined', a + b]]);
      tPush(heap, a + b, (x) => x, t, view);
    }
    t.emit('return', 28, `The cheapest total cost is ${S(cost)}.`, view.pic([]), [['answer', cost]]);
    return cost;
  },
  oracle({ sticks }) {
    // Two-queue Huffman: joined sticks come out in non-decreasing order, so two sorted queues replace the heap.
    const q1 = [...sticks].sort((x, y) => x - y);
    const q2: number[] = [];
    let i = 0;
    let j = 0;
    let total = 0;
    const take = () => ((q2[j] ?? Infinity) < (q1[i] ?? Infinity) ? (q2[j++] ?? 0) : (q1[i++] ?? 0));
    while (q1.length - i + (q2.length - j) > 1) {
      const s = take() + take();
      total += s;
      q2.push(s);
    }
    return total;
  },
  format: S,
  teaching: {
    statement: 'You have sticks of whole-number lengths. Joining two sticks makes one stick whose length is their sum, and that join costs the same sum. Join all the sticks into one and return the smallest possible total cost.',
    inputFormat: 'A list of 1 to 10 stick lengths, each from 1 to 50.',
    outputFormat: 'One whole number: the minimum total cost (0 when there is only one stick).',
    intuition: 'Every stick\'s length is paid once for each join it takes part in, and sticks joined early take part in more joins. So the shortest sticks should be the ones joined earliest: always join the two shortest that remain.',
    bruteForce: 'Sort the remaining sticks before every join and join the first two. Correct, but n − 1 sorts make it O(n² log n).',
    optimal: 'Keep the sticks in a min-heap. Pop the two shortest, add their sum to the cost and push the sum back, until one stick is left. O(n log n) time, O(n) space.',
    edgeCases: ['A single stick: no join is needed, so the cost is 0.', 'All sticks equal: they pair up level by level like a balanced tree.', 'Two sticks: exactly one join, costing their sum.'],
    mistakes: ['Joining in input order or always onto one growing stick, which pays the big stick again and again.', 'Forgetting to push the joined stick back, so it never takes part in later joins.', 'Adding only one of the two lengths to the cost.'],
    hints: ['How many times is a stick\'s length paid if it is joined first? Last?', 'Which two sticks should be joined first?', 'Which structure gives you the smallest item quickly, again and again, while new items arrive?'],
    interview: 'Name it as Huffman merging and give the exchange argument: swapping a longer stick deeper into the merge tree with a shorter one never lowers the cost. Then implement with a min-heap.',
  },
  examples: [
    { name: 'Four sticks', raw: { sticks: '4, 9, 2, 7' }, why: 'The joined stick of 6 is joined again with 7, and 9 waits until the end.' },
    { name: 'Equal sticks', raw: { sticks: '5, 5, 5, 5' }, why: 'Ties: two joins of 10, then one of 20.' },
    { name: 'Single stick', raw: { sticks: '12' }, why: 'Nothing to join: the cost is 0.' },
    { name: 'Mixed sizes', raw: { sticks: '1, 20, 3, 8, 2' }, why: 'The very long stick is joined last, so it is paid only once.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.3 ? 6 : 50;
    return { sticks: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
};

// ───────────────────────────── 375 Maximum Sum Combination ─────────────────────────────

interface MscIn {
  readonly nums1: number[];
  readonly nums2: number[];
  readonly k: number;
}
type MscE = [number, number, number];

const mscFn: LineNote = N(1, 'Declares solve, which returns the k largest sums of one number from each list.', 'The playground and the tests call solve with both lists and k.', 'The input object is destructured so nums1, nums2 and k can be used by name.', 'A plain function is enough; nothing is kept between calls.', 'Top-k questions over pairs: cheapest flight pairs, best item combinations.');
const mscRet = (line: number): LineNote => N(line, 'Returns the k largest sums, largest first.', 'That is the requested answer, in non-increasing order.', 'A plain return of the array.', 'Nothing else to compute.', 'The result of a top-k selection.');

const mscBrute: Approach<MscIn, number[]> = {
  key: 'brute',
  name: 'All n² sums, sorted',
  idea: 'Add every number of the first list to every number of the second, sort all n² sums from largest down and keep k. Simple, but it builds and sorts n² sums even when k is 1.',
  listing: `function solve({ nums1, nums2, k }) {
  const sums = [];
  for (const x of nums1) {
    for (const y of nums2) {
      sums.push(x + y);
    }
  }
  sums.sort((p, q) => q - p);
  return sums.slice(0, k);
}`,
  syntaxLines: [6, 7, 10],
  notes: [
    mscFn,
    N(2, 'Starts an empty list of pair sums.', 'Every pair (one from each list) will add its sum here.', 'An array literal that grows in the loops.', 'A heap of size k would keep only the best so far, using less memory.', 'Collecting every candidate before choosing.'),
    N(3, 'Visits every number x of the first list.', 'Each one can be paired with every number of the second list.', 'A for…of loop over nums1.', 'Index loops would also work but are not needed here.', 'The outer loop of an all-pairs scan.'),
    N(4, 'Visits every number y of the second list.', 'Together with the outer loop this reaches all n × n pairs.', 'A for…of loop over nums2.', 'Nothing simpler: every pair is needed in this approach.', 'The inner loop of an all-pairs scan.'),
    N(5, 'Records the sum of this pair.', 'It is one candidate for the k largest.', 'sums.push appends x + y; equal sums from different pairs are kept separately.', 'Keeping the indices too would allow printing the pairs.', 'Enumerating candidates.'),
    N(8, 'Sorts all sums from largest to smallest.', 'The k largest are then at the front.', 'q − p is positive when q is larger, so larger sums come first.', 'A size-k min-heap or a frontier heap avoids sorting all n² sums.', 'Ordering candidates before taking the top k.'),
    N(9, 'Returns the first k sums.', 'They are the k largest, already in non-increasing order.', 'slice(0, k) copies the first k elements.', 'Nothing simpler once the list is sorted.', 'Taking the top k of a sorted list.'),
  ],
  complexity: { time: 'O(n² log n)', space: 'O(n²)', reason: 'Two nested loops make n² sums, and sorting them costs O(n² log n²) = O(n² log n); all n² are stored.' },
  run({ nums1, nums2, k }, t) {
    const sums: number[] = [];
    t.emit('init', 2, 'No pair sums yet.', arrayViz(sums), [['sums', []]]);
    for (const [i, x] of nums1.entries()) {
      t.emit('x', 3, `Pair ${S(x)} (nums1[${S(i)}]) with every number of nums2.`, arrayViz(sums), [['x', x]]);
      for (const y of nums2) {
        t.emit('y', 4, `Take y = ${S(y)} from nums2.`, arrayViz(sums), [['y', y]]);
        sums.push(x + y);
        t.emit('sum', 5, `Pair sum ${S(x)} + ${S(y)} = ${S(x + y)}.`, arrayViz(sums, { highlight: [sums.length - 1] }), [['sums', sums.length]]);
      }
    }
    sums.sort((p, q) => q - p);
    t.emit('sort', 8, `All ${S(sums.length)} sums, largest first.`, arrayViz(sums, { range: [0, k - 1] }), [['sums', [...sums]]]);
    const out = sums.slice(0, k);
    t.emit('return', 9, `The ${S(k)} largest: ${out.join(', ')}.`, arrayViz(out, { settled: out.map((_, q) => q) }), [['answer', out]]);
    return out;
  },
};

export const maxSumCombination: AlgorithmDef<MscIn, number[]> = {
  id: 'max-sum-combination',
  title: 'Maximum Sum Combination',
  source: credit(175, 'Maximum Sum Combination', 375, 'maximum-sum-combination'),
  family: 'heap',
  catalogueIds: ['t0175'],
  fields: [
    { name: 'nums1', label: 'First list', hint: 'Whole numbers from 1 to 20, commas between. Up to 6.' },
    { name: 'nums2', label: 'Second list', hint: 'The same count of numbers, 1 to 20.' },
    { name: 'k', label: 'k', hint: 'How many sums to return, 1 to n × n.' },
  ],
  limits: 'Both lists hold the same count n, from 1 to 6; values 1 to 20; k from 1 to n². (The original allows n up to 10⁵ and values up to 10⁴; six keeps every pair visible.)',
  parse(raw): Parsed<MscIn> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: 6, lo: 1, hi: 20 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: 6, lo: 1, hi: 20 });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('nums2', `The lists must be the same length: ${S(a.input.length)} and ${S(b.input.length)}.`);
    const n = a.input.length;
    const k = intValue(raw['k'], 'k', 1, n * n);
    if (!k.ok) return k;
    return { ok: true, input: { nums1: a.input, nums2: b.input, k: k.input } };
  },
  optimalName: 'Sort both lists, grow a frontier with a max-heap',
  approaches: [mscBrute],
  listing: `function solve({ nums1, nums2, k }) {
${heapCode(true)}
  const a = nums1.slice().sort((x, y) => y - x);
  const b = nums2.slice().sort((x, y) => y - x);
  const heap = [[-(a[0] + b[0]), 0, 0]], seen = new Set(['0,0']), out = [];
  while (out.length < k) {
    const [neg, i, j] = pop(heap);
    out.push(-neg);
    for (const [x, y] of [[i + 1, j], [i, j + 1]]) {
      if (x < a.length && y < b.length && !seen.has(x + ',' + y)) {
        seen.add(x + ',' + y);
        push(heap, [-(a[x] + b[y]), x, y]);
      }
    }
  }
  return out;
}`,
  syntaxLines: [...HEAP_SYNTAX, 30, 31, 32, 34],
  notes: [
    mscFn,
    ...heapNotes(true, 'the largest sum (the entry with the smallest negated sum)'),
    N(AFTER_HEAP, 'Copies the first list and sorts it from largest to smallest.', 'Then a[0] + b[0] is the largest sum, and moving right in either list can only lower a sum.', 'slice() copies; (x, y) => y − x sorts in descending order.', 'Ascending order works too if the frontier starts at the ends instead.', 'Sorting to turn a pair search into a walk over a grid.'),
    N(21, 'Copies the second list and sorts it from largest to smallest.', 'Both lists must share the same direction for the frontier idea to hold.', 'The same descending sort as the line above.', 'Nothing simpler.', 'Sorting both inputs of a pair search.'),
    N(22, 'Starts the heap with the best pair (0, 0), marks it seen, and starts the output.', 'The largest possible sum uses the largest number of each list.', 'Entries are [−sum, i, j]; negating the sum makes the min-heap give the largest sum first. seen holds "i,j" keys.', 'Without the seen set, pair (1, 1) would be reached from both (0, 1) and (1, 0) and counted twice.', 'Best-first search over a sorted grid.'),
    N(23, 'Repeats until k sums have been collected.', 'Each round takes exactly one more pair, the largest not yet taken.', 'out.length < k is checked before every pop.', 'Popping all n² pairs would be the slow way of sorting them.', 'Extracting the top k with a priority queue.'),
    N(24, 'Pops the pair with the largest sum among the frontier.', 'Every pair not yet in the frontier is below some frontier pair, so the frontier holds the next largest.', 'Destructuring names the negated sum and the two indices.', 'Scanning all candidates would cost O(k) per step instead of O(log k).', 'Best-first extraction.'),
    N(25, 'Adds the sum of that pair to the answer.', 'It is the largest sum not taken yet.', 'Negating again turns the stored key back into the sum.', 'Storing the sum and a separate key would avoid the double negation.', 'Emitting the next best result.'),
    N(26, 'Looks at the two neighbours of (i, j): one step down each list.', 'They are the only pairs that can become the next largest once (i, j) is taken.', 'The array lists the pairs (i + 1, j) and (i, j + 1); for…of destructures each into x and y.', 'Pushing all of row i at once would fill the heap with n entries per row.', 'Expanding a node in a best-first search.'),
    N(27, 'Checks that the neighbour exists and has not been added before.', 'Indices past the end are not pairs, and a pair must enter the heap only once.', 'Bounds checks first, then a lookup of the "x,y" key in the seen set.', 'Encoding the pair as x * n + y is a faster key than a string.', 'Visited sets in graph and grid searches.'),
    N(28, 'Marks the neighbour as seen.', 'Its other parent may reach it later and must not add it again.', 'Set.add stores the "x,y" text key.', 'A 2-D boolean grid of n × n would also work.', 'Marking visited states before exploring them.'),
    N(29, 'Pushes the neighbour with its negated sum.', 'It joins the frontier and competes for the next pop.', 'a[x] + b[y] is the pair\'s sum; negating it keeps the largest on top.', 'Nothing simpler.', 'Adding a node to a best-first frontier.'),
    mscRet(33),
  ],
  complexity: { time: 'O(n log n + k log k)', space: 'O(n + k)', reason: 'Two sorts cost O(n log n); each of k rounds pops once and pushes at most twice on a heap of O(k) entries; the seen set holds O(k) keys.' },
  run({ nums1, nums2, k }, t) {
    const a = nums1.slice().sort((x, y) => y - x);
    const b = nums2.slice().sort((x, y) => y - x);
    const heap: MscE[] = [];
    const out: number[] = [];
    const seen = new Set<string>();
    const sumOf = (e: MscE) => -e[0];
    const view: HeapView<MscE> = {
      name: 'the heap',
      lab: (e) => `${S(sumOf(e))} (a[${S(e[1])}] + b[${S(e[2])}])`,
      better: 'larger',
      pic: (hi) => ({ kind: 'heap', values: heap.map(sumOf), highlight: hi, pending: heap.map((e) => `${S(sumOf(e))} = ${S(a[e[1]])} + ${S(b[e[2]])}`), output: [...out] }),
    };
    t.emit('sort-a', AFTER_HEAP, `First list, largest first: ${a.join(', ')}.`, arrayViz(a), [['a', [...a]]]);
    t.emit('sort-b', 21, `Second list, largest first: ${b.join(', ')}.`, arrayViz(b), [['b', [...b]]]);
    heap.push([-((a[0] ?? 0) + (b[0] ?? 0)), 0, 0]);
    seen.add('0,0');
    t.emit('start', 22, `The best pair is (0, 0): ${S(a[0])} + ${S(b[0])} = ${S((a[0] ?? 0) + (b[0] ?? 0))}.`, view.pic([0]), [['seen', ['0,0']]]);
    for (;;) {
      t.emit('loop', 23, out.length < k ? `${S(out.length)} of ${S(k)} sums found: take the next largest.` : `All ${S(k)} sums found.`, view.pic([]), [['out', [...out]]]);
      if (out.length >= k) break;
      t.emit('take', 24, 'Pop the pair with the largest sum.', view.pic([0]), [['heap', heap.length]]);
      const [neg, i, j] = tPop(heap, (e) => e[0], t, view);
      out.push(-neg);
      t.emit('emit', 25, `Sum ${S(-neg)} from pair (${S(i)}, ${S(j)}) joins the answer.`, view.pic([]), [['out', [...out]]]);
      for (const [x, y] of [[i + 1, j], [i, j + 1]] as const) {
        t.emit('neighbour', 26, `Neighbour (${S(x)}, ${S(y)}).`, view.pic([]), [['x', x], ['y', y]]);
        const key = `${S(x)},${S(y)}`;
        const ok = x < a.length && y < b.length && !seen.has(key);
        t.emit('check', 27, ok ? `(${S(x)}, ${S(y)}) exists and is new.` : x >= a.length || y >= b.length ? `(${S(x)}, ${S(y)}) is past the end of a list.` : `(${S(x)}, ${S(y)}) is already in the frontier or taken.`, view.pic([]), [['ok', ok]]);
        if (ok) {
          seen.add(key);
          t.emit('mark', 28, `Mark (${S(x)}, ${S(y)}) as seen.`, view.pic([]), [['seen', [...seen]]]);
          t.emit('offer', 29, `Offer ${S(a[x])} + ${S(b[y])} = ${S((a[x] ?? 0) + (b[y] ?? 0))}.`, view.pic([]), [['sum', (a[x] ?? 0) + (b[y] ?? 0)]]);
          tPush<MscE>(heap, [-((a[x] ?? 0) + (b[y] ?? 0)), x, y], (e) => e[0], t, view);
        }
      }
    }
    t.emit('return', 33, `The ${S(k)} largest sums: ${out.join(', ')}.`, view.pic([]), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums1, nums2, k }) {
    // Count how many pairs give each possible sum (2 to 40), then read the counts from the top.
    const cnt = new Array<number>(41).fill(0);
    for (const x of nums1) for (const y of nums2) cnt[x + y] = (cnt[x + y] ?? 0) + 1;
    const out: number[] = [];
    for (let s = 40; s >= 2 && out.length < k; s--) for (let r = 0; r < (cnt[s] ?? 0) && out.length < k; r++) out.push(s);
    return out;
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'Two lists of the same length n are given, along with a number k. A combination takes one number from the first list and one from the second (by position, so equal values at different positions are different combinations). Return the k largest combination sums, largest first.',
    inputFormat: 'Two lists of n numbers each (n from 1 to 6, values 1 to 20) and k from 1 to n².',
    outputFormat: 'k sums in non-increasing order, separated by commas.',
    intuition: 'Sort both lists from largest down. The sums then form a grid that shrinks to the right and downwards, so the largest is at (0, 0), and the next largest is always a right or down neighbour of a pair already taken.',
    bruteForce: 'Compute all n² sums, sort them, keep the first k. O(n² log n) time and O(n²) memory.',
    optimal: 'Sort both lists descending. Start a max-heap with (0, 0). Pop k times; after popping (i, j), push (i + 1, j) and (i, j + 1) if they exist and were never pushed. O(n log n + k log k) time, O(n + k) space.',
    edgeCases: ['n = 1: the only sum is the answer.', 'Equal sums from different pairs are all listed, once per pair.', 'k = n²: every pair is taken and the heap empties exactly at the end.'],
    mistakes: ['Forgetting the seen set, so a pair reachable from two neighbours is counted twice.', 'Sorting the lists in ascending order but still starting at (0, 0).', 'Removing duplicate sums, when each pair counts separately.'],
    hints: ['After sorting both lists, where is the largest sum?', 'Once you take pair (i, j), which pairs could be the next largest?', 'How do you avoid adding the same pair twice?'],
    interview: 'Draw the sorted sum grid and show it is monotone in both directions; then the heap frontier is a best-first search. Mention the same idea solves "k-th smallest in a sorted matrix" and "k pairs with smallest sums".',
  },
  examples: [
    { name: 'Three each', raw: { nums1: '3, 8, 5', nums2: '6, 1, 4', k: '4' }, why: 'The frontier grows down and to the right; the fourth sum comes from a second row.' },
    { name: 'All equal', raw: { nums1: '2, 2', nums2: '3, 3', k: '4' }, why: 'Every pair sums to 5; each pair must be counted once, not more.' },
    { name: 'One each', raw: { nums1: '7', nums2: '9', k: '1' }, why: 'The smallest case: one pair, one sum.' },
    { name: 'Every pair', raw: { nums1: '1, 4, 6', nums2: '10, 2, 5', k: '9' }, why: 'k = n² takes every sum, down to the smallest.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const hi = rand() < 0.3 ? 3 : 20;
    const mk = () => Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ');
    return { nums1: mk(), nums2: mk(), k: S(randInt(rand, 1, n * n)) };
  },
};

// ───────────────────────────── 376 Find Median from Data Stream ─────────────────────────────

type MedOp = { readonly type: 'add'; readonly value: number } | { readonly type: 'median' };
interface MedIn {
  readonly ops: MedOp[];
}
const MAX_MED = 12;

function parseMedian(raw: string | undefined): Parsed<MedIn> {
  const parts = (raw ?? '').split(/[\n,;]+/).map((p) => p.trim().toLowerCase()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one operation, e.g. "add 4, median".');
  if (parts.length > MAX_MED) return err('ops', `${S(parts.length)} operations is over the limit of ${S(MAX_MED)}.`);
  const ops: MedOp[] = [];
  let added = 0;
  for (const p of parts) {
    if (p === 'median') {
      if (added === 0) return err('ops', 'A "median" comes before any "add": there is no number to take the median of yet.');
      ops.push({ type: 'median' });
      continue;
    }
    const m = /^add\s+(-?\d+)$/.exec(p);
    if (m === null) return err('ops', `"${p}" is not "add <number>" or "median".`);
    const value = Number(m[1]);
    if (value < -99 || value > 99) return err('ops', `${S(value)} is outside -99 to 99.`);
    ops.push({ type: 'add', value });
    added++;
  }
  if (!ops.some((o) => o.type === 'median')) return err('ops', 'Add at least one "median": the medians are the output.');
  return { ok: true, input: { ops } };
}

const medText = (o: MedOp) => (o.type === 'add' ? `add ${S(o.value)}` : 'median');
const fmtMed = (o: number[]) => o.map((m) => m.toFixed(1)).join(', ');

const medFn: LineNote = N(1, 'Declares solve, which replays the adds and returns the median at every median request.', 'The playground and the tests call solve with the parsed list of operations.', 'Each operation is an object: { type: "add", value } or { type: "median" }.', 'A MedianFinder class with two methods holds the same state; one replay function is easier to run.', 'Testing a streaming design by replaying a script of calls.');
const medRet = (line: number): LineNote => N(line, 'Returns every median that was asked for, in request order.', 'Those are the outputs of the replayed median calls.', 'A plain return of the collected numbers.', 'Returning null for each add as well would match a class-based harness, but adds no information.', 'The result of replaying a command log.');

const medBrute: Approach<MedIn, number[]> = {
  key: 'brute',
  name: 'Keep one sorted list',
  idea: 'Insert each new number into a sorted list at the right place, found by scanning; the median is then read from the middle. Reading is O(1), but each insert scans and shifts up to n numbers.',
  listing: `function solve({ ops }) {
  const sorted = [], out = [];
  for (const op of ops) {
    if (op.type === 'add') {
      let i = 0;
      while (i < sorted.length && sorted[i] < op.value) i++;
      sorted.splice(i, 0, op.value);
    } else {
      const n = sorted.length, mid = n >> 1;
      out.push(n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
    }
  }
  return out;
}`,
  syntaxLines: [8, 11, 12, 14],
  notes: [
    medFn,
    N(2, 'Starts an empty sorted list and an empty list of answers.', 'Every number seen so far lives in sorted, always in ascending order.', 'Two array literals.', 'Two heaps (the optimal approach) avoid keeping everything in order.', 'Holding the state of a small simulation.'),
    N(3, 'Replays the operations in order.', 'Each median must reflect exactly the numbers added before it.', 'A for…of loop over the operation objects.', 'An index loop works too but needs ops[k] everywhere.', 'Replaying a log of commands.'),
    N(4, 'Checks whether the operation adds a number.', 'Adds change the list; median requests only read it.', 'op.type names the kind of operation.', 'A switch statement would read the same.', 'Dispatching on a command name.'),
    N(5, 'Starts the search for the insert position at the front.', 'The new number belongs before the first larger-or-equal number.', 'i is an index into sorted.', 'Binary search finds the spot in O(log n), but the insert still shifts O(n) numbers.', 'Linear search for an insertion point.'),
    N(6, 'Moves i right past every number smaller than the new one.', 'Then i is where the new number keeps the list sorted.', 'The loop stops at the end of the list or at the first number not below op.value.', 'findIndex expresses the same scan in one call.', 'Insertion sort\'s inner step.'),
    N(7, 'Inserts the new number at index i.', 'The list stays sorted, so the middle is always the median.', 'splice(i, 0, value) removes nothing and inserts one element, shifting the rest right.', 'Pushing and re-sorting costs O(n log n) per add.', 'Inserting into a sorted array.'),
    N(9, 'Reads the count and the middle index.', 'The median depends on whether the count is odd or even.', 'n >> 1 is n divided by 2, rounded down.', 'Math.floor(n / 2) is the same value.', 'Finding the middle of a sorted array.'),
    N(10, 'Records the median: the middle number, or the mean of the two middle numbers.', 'With an even count there is no single middle, so the two around it are averaged.', 'An odd n uses sorted[mid]; an even n averages sorted[mid − 1] and sorted[mid].', 'Nothing simpler once the list is sorted.', 'Median of a sorted list.'),
    medRet(13),
  ],
  complexity: { time: 'O(n) per add, O(1) per median', space: 'O(n)', reason: 'Each add scans up to n numbers and splice shifts up to n; a median is two index reads. All n numbers are stored.' },
  run({ ops }, t) {
    const sorted: number[] = [];
    const out: number[] = [];
    t.emit('init', 2, 'The sorted list and the answers both start empty.', arrayViz(sorted), [['sorted', []]]);
    for (const op of ops) {
      t.emit('op', 3, `Next operation: ${medText(op)}.`, arrayViz(sorted), [['op', medText(op)]]);
      t.emit('add?', 4, op.type === 'add' ? `This operation adds ${S(op.value)}.` : 'It asks for the median.', arrayViz(sorted), [['type', op.type]]);
      if (op.type === 'add') {
        let i = 0;
        t.emit('i', 5, `Look for the place of ${S(op.value)} from index 0.`, arrayViz(sorted, { marks: { i } }), [['i', 0]]);
        for (;;) {
          const more = i < sorted.length && (sorted[i] ?? 0) < op.value;
          t.emit('scan', 6, i >= sorted.length ? `Reached the end: ${S(op.value)} goes at index ${S(i)}.` : more ? `${S(sorted[i])} < ${S(op.value)}: move right.` : `${S(sorted[i])} is not below ${S(op.value)}: insert here, at index ${S(i)}.`, arrayViz(sorted, { marks: i < sorted.length ? { i } : {}, highlight: i < sorted.length ? [i] : [] }), [['i', i]]);
          if (!more) break;
          i++;
        }
        sorted.splice(i, 0, op.value);
        t.emit('insert', 7, `Insert ${S(op.value)}: ${sorted.join(', ')}.`, arrayViz(sorted, { highlight: [i] }), [['sorted', [...sorted]]]);
      } else {
        const n = sorted.length;
        const mid = n >> 1;
        t.emit('mid', 9, `${S(n)} number(s); the middle index is ${S(mid)}.`, arrayViz(sorted, { marks: { mid } }), [['n', n], ['mid', mid]]);
        const med = n % 2 === 1 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
        out.push(med);
        t.emit('median', 10, n % 2 === 1 ? `Odd count: the median is ${med.toFixed(1)}.` : `Even count: (${S(sorted[mid - 1])} + ${S(sorted[mid])}) / 2 = ${med.toFixed(1)}.`, arrayViz(sorted, { highlight: n % 2 === 1 ? [mid] : [mid - 1, mid] }), [['out', fmtMed(out)]]);
      }
    }
    t.emit('return', 13, `Medians: ${fmtMed(out)}.`, arrayViz(sorted), [['answer', fmtMed(out)]]);
    return out;
  },
};

export const medianStream: AlgorithmDef<MedIn, number[]> = {
  id: 'median-stream',
  title: 'Find Median from Data Stream',
  source: credit(31, 'Find Median from Data Stream', 376, 'find-median-from-data-stream'),
  family: 'heap',
  catalogueIds: ['t0031'],
  fields: [{ name: 'ops', label: 'Operations', hint: '"add <number>" or "median", one per line or separated by commas. Up to 12.', multiline: true }],
  limits: '1–12 operations; added numbers from -99 to 99; every "median" comes after at least one "add", and there is at least one "median". Medians are shown with one decimal place (they are always whole or .5). (The original allows 10⁴ operations with numbers from -10⁴ to 10⁴.)',
  parse: (raw) => parseMedian(raw['ops']),
  optimalName: 'Two heaps: a max-heap for the low half, a min-heap for the high half',
  approaches: [medBrute],
  listing: `function solve({ ops }) {
${heapCode(false)}
  const low = [], high = [], out = [];
  for (const op of ops) {
    if (op.type === 'add') {
      push(low, -op.value);
      push(high, -pop(low));
      if (high.length > low.length) push(low, -pop(high));
    } else if (low.length > high.length) {
      out.push(-low[0]);
    } else {
      out.push((-low[0] + high[0]) / 2);
    }
  }
  return out;
}`,
  syntaxLines: [...HEAP_SYNTAX, 28, 30, 31, 33],
  notes: [
    medFn,
    ...heapNotes(false, 'the smallest stored value'),
    N(AFTER_HEAP, 'Starts the two halves and the list of answers.', 'low holds the smaller half of the numbers, high the larger half; the median sits at their tops.', 'low stores negated numbers, so its min-heap top is the largest of the low half; high stores numbers as they are.', 'Writing a second, max-heap version of push and pop works too; negation reuses one pair.', 'Two-heap running medians, percentiles and sliding windows.'),
    N(21, 'Replays the operations in order.', 'Each median must reflect exactly the numbers added before it.', 'A for…of loop over the operation objects.', 'An index loop works too but needs ops[k] everywhere.', 'Replaying a log of commands.'),
    N(22, 'Checks whether the operation adds a number.', 'Adds change the halves; median requests only read their tops.', 'op.type names the kind of operation.', 'A switch statement would read the same.', 'Dispatching on a command name.'),
    N(23, 'Puts the new number into the low half first.', 'It may belong to either half; passing it through low decides that safely.', 'The value is negated so that low acts as a max-heap.', 'Comparing with low\'s top first and choosing a half also works, with more cases.', 'The first step of the classic two-heap insert.'),
    N(24, 'Moves the largest number of the low half over to the high half.', 'That keeps every number in low no larger than every number in high.', 'pop(low) returns the stored negative; negating again gives the real number for high.', 'Without this hand-over a large new number could stay in the low half.', 'Keeping two heaps ordered against each other.'),
    N(25, 'Moves the smallest of the high half back if high became bigger.', 'low must hold the same count as high, or one more, so the median is always at the tops.', 'Compares the sizes; pop(high) is negated before it goes into low.', 'Allowing either half to be the bigger one works too, but needs more cases when reading.', 'Rebalancing two heaps after an insert.'),
    N(26, 'For a median request, checks whether low holds one more number than high.', 'Then the count is odd and the median is a single number.', 'The halves differ by at most one, so a larger low means an odd total.', 'Tracking the total count separately gives the same test.', 'Deciding between the odd and even median.'),
    N(27, 'Records the top of low as the median.', 'With an odd count, the largest of the low half is the middle number.', 'low[0] is stored negated, so it is negated back.', 'Nothing simpler.', 'Reading a max-heap top in O(1).'),
    N(29, 'Records the mean of the two tops as the median.', 'With an even count, the median is halfway between the largest low and the smallest high number.', 'The low top is negated back, then the two are added and divided by 2.', 'Nothing simpler.', 'Median of an even-sized collection.'),
    medRet(32),
  ],
  complexity: { time: 'O(log n) per add, O(1) per median', space: 'O(n)', reason: 'An add does at most three pushes and two pops on heaps of about n / 2 numbers; a median reads one or two tops. All n numbers are stored.' },
  run({ ops }, t) {
    const low: number[] = [];
    const high: number[] = [];
    const out: number[] = [];
    const both = (hl: number[], hh: number[]): Viz => ({
      kind: 'heap',
      values: [...low.map((x) => -x), ...high],
      highlight: [...hl, ...hh.map((i) => i + low.length)],
      pending: [`low half (max-heap): ${low.map((x) => S(-x)).join(', ') || 'empty'}`, `high half (min-heap): ${high.join(', ') || 'empty'}`],
      output: [...out],
    });
    const lowV: HeapView<number> = { name: 'low', lab: (x) => S(-x), better: 'larger', pic: (hi) => both(hi, []) };
    const highV: HeapView<number> = { name: 'high', lab: S, better: 'smaller', pic: (hi) => both([], hi) };
    const id = (x: number) => x;
    t.emit('init', AFTER_HEAP, 'Both halves and the answer list start empty.', both([], []), [['low', []], ['high', []]]);
    for (const op of ops) {
      t.emit('op', 21, `Next operation: ${medText(op)}.`, both([], []), [['op', medText(op)]]);
      t.emit('add?', 22, op.type === 'add' ? `This operation adds ${S(op.value)}.` : 'It asks for the median.', both([], []), [['type', op.type]]);
      if (op.type === 'add') {
        t.emit('to-low', 23, `Put ${S(op.value)} into low (stored as ${S(-op.value)} so the min-heap acts as a max-heap).`, both([], []), [['value', op.value]]);
        tPush(low, -op.value, id, t, lowV);
        t.emit('hand-over', 24, 'Move the largest number of low over to high.', both([0], []), [['low', low.map((x) => -x)]]);
        const m = tPop(low, id, t, lowV);
        tPush(high, -m, id, t, highV);
        const fix = high.length > low.length;
        t.emit('balance', 25, fix ? `high has ${S(high.length)}, low has ${S(low.length)}: move high's smallest back.` : `low has ${S(low.length)}, high has ${S(high.length)}: balanced.`, both([], []), [['low', low.length], ['high', high.length]]);
        if (fix) {
          const h = tPop(high, id, t, highV);
          tPush(low, -h, id, t, lowV);
        }
      } else {
        const odd = low.length > high.length;
        t.emit('odd?', 26, odd ? `low holds one more number than high: the count ${S(low.length + high.length)} is odd.` : `Both halves hold ${S(low.length)}: the count is even.`, both([0], odd ? [] : [0]), [['odd', odd]]);
        if (odd) {
          out.push(-(low[0] ?? 0));
          t.emit('median', 27, `The median is low's top: ${(out[out.length - 1] ?? 0).toFixed(1)}.`, both([0], []), [['out', fmtMed(out)]]);
        } else {
          out.push((-(low[0] ?? 0) + (high[0] ?? 0)) / 2);
          t.emit('median', 29, `The median is (${S(-(low[0] ?? 0))} + ${S(high[0])}) / 2 = ${(out[out.length - 1] ?? 0).toFixed(1)}.`, both([0], [0]), [['out', fmtMed(out)]]);
        }
      }
    }
    t.emit('return', 32, `Medians: ${fmtMed(out)}.`, both([], []), [['answer', fmtMed(out)]]);
    return out;
  },
  oracle({ ops }) {
    // Sort everything seen so far at each request and read the middle.
    const seen: number[] = [];
    const out: number[] = [];
    for (const op of ops) {
      if (op.type === 'add') {
        seen.push(op.value);
        continue;
      }
      const s = [...seen].sort((x, y) => x - y);
      const n = s.length;
      out.push(n % 2 ? (s[(n - 1) / 2] ?? 0) : ((s[n / 2 - 1] ?? 0) + (s[n / 2] ?? 0)) / 2);
    }
    return out;
  },
  format: fmtMed,
  teaching: {
    statement: 'Numbers arrive one at a time. At any moment you may be asked for the median of all numbers seen so far: the middle one when the count is odd, or the mean of the two middle ones when it is even. Replay a list of "add" and "median" operations and return each median requested.',
    inputFormat: 'Up to 12 operations, each "add x" (x from -99 to 99) or "median". The first median comes after at least one add.',
    outputFormat: 'The medians in request order, each with one decimal place, separated by commas. (A class-based version would return nothing for each add; only the medians are listed here.)',
    intuition: 'The median only needs the boundary between the smaller half and the larger half. Keep the smaller half in a max-heap and the larger half in a min-heap; their tops sit on either side of the middle.',
    bruteForce: 'Keep all numbers in one sorted list, inserting each by scanning for its place. A median is O(1), but every add costs O(n).',
    optimal: 'Two heaps: low (max-heap) and high (min-heap), with low holding the same count as high or one more. Each add passes the number through low into high and rebalances, O(log n). The median is low\'s top, or the mean of both tops.',
    edgeCases: ['Only one number: the median is that number.', 'Negative numbers and an even count can give a median ending in .5 below zero, such as -2.5.', 'Repeated values: equal numbers may sit in both halves, and the median is still right.'],
    mistakes: ['Pushing into one heap without moving its top across, so the halves stop being ordered against each other.', 'Letting the sizes drift apart by more than one.', 'Using integer division for the even case and losing the .5.', 'Forgetting to negate when reading the top of a max-heap stored as negatives.'],
    hints: ['To know the median, do you need the whole order, or only what is around the middle?', 'How could you keep the smaller half and the larger half apart?', 'Which number of each half do you need, and which heap gives it in O(1)?'],
    interview: 'Draw the two halves with their tops facing each other and state the two invariants (every low ≤ every high; sizes equal or low one bigger). Mention the follow-ups: counting buckets when values are in a small range, and lazy deletion for a sliding-window median.',
  },
  examples: [
    { name: 'Odd and even', raw: { ops: 'add 6\nmedian\nadd 1\nmedian\nadd 9\nmedian' }, why: 'The median after one, two and three numbers: whole, then a .5 mean, then the middle one.' },
    { name: 'Negatives', raw: { ops: 'add -4\nadd -10\nadd 3\nmedian\nadd -1\nmedian' }, why: 'Negative numbers, ending with a negative .5 median.' },
    { name: 'Same value', raw: { ops: 'add 2\nadd 2\nadd 2\nmedian' }, why: 'Equal numbers end up in both halves.' },
    { name: 'Rebalancing', raw: { ops: 'add 10\nadd 20\nadd 30\nadd 5\nadd 15\nmedian\nadd 1\nadd 40\nadd 12\nmedian' }, why: 'More numbers, so both heaps sift and the halves are rebalanced several times.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_MED);
    const hi = rand() < 0.3 ? 4 : 99;
    const lines: string[] = [`add ${S(randInt(rand, -hi, hi))}`];
    for (let k = 1; k < n - 1; k++) lines.push(rand() < 0.65 ? `add ${S(randInt(rand, -hi, hi))}` : 'median');
    lines.push('median');
    return { ops: lines.join('\n') };
  },
};

// ───────────────────────────── 377 Top K Frequent Elements ─────────────────────────────

interface TopIn {
  readonly nums: number[];
  readonly k: number;
}

/** Counts per value, highest first (ties: smaller value first). */
function rankCounts(nums: ReadonlyArray<number>): Array<[number, number]> {
  const c = new Map<number, number>();
  for (const x of nums) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c].sort((p, q) => q[1] - p[1] || p[0] - q[0]);
}

/** k is valid when the k-th and (k+1)-th counts differ, so the chosen set is unique. */
const uniqueAt = (ranked: ReadonlyArray<[number, number]>, k: number) => k >= ranked.length || (ranked[k - 1]?.[1] ?? 0) > (ranked[k]?.[1] ?? 0);

const topFn: LineNote = N(1, 'Declares solve, which returns the k values that occur most often.', 'The playground and the tests call solve with the numbers and k.', 'The input object is destructured so nums and k can be used by name.', 'A plain function is enough; nothing is kept between calls.', 'Top-k frequency questions: trending tags, most common errors, hot products.');
const topCountNotes = (line: number): LineNote[] => [
  N(line, 'Creates an empty map from value to how often it occurs.', 'Every approach first needs the frequency of each distinct value.', 'new Map() keeps numeric keys exactly, including negatives.', 'An array indexed by value works only for a small, known range.', 'Frequency tables.'),
  N(line + 1, 'Counts every number.', 'After this pass each distinct value maps to its number of occurrences.', 'count.get(x) ?? 0 reads the old count (0 when new) and set stores one more.', 'Sorting and counting runs of equal values works too, at O(n log n).', 'Building a frequency table in one pass.'),
];
const topSortNote = (line: number): LineNote =>
  N(line, 'Returns the chosen values ordered by count, most frequent first, ties by smaller value.', 'The set is fixed already; this fixes one clear order so every approach prints the same thing.', 'The comparator sorts by count descending, and || falls back to value ascending on equal counts.', 'Any order is accepted by the original; a fixed order makes answers easy to compare.', 'Deterministic output order for unordered results.');
const topSort = (res: number[], count: ReadonlyMap<number, number>) => res.sort((p, q) => (count.get(q) ?? 0) - (count.get(p) ?? 0) || p - q);

function traceCount(nums: number[], t: Tracer, line: number): Map<number, number> {
  const count = new Map<number, number>();
  t.emit('map', line, 'Start an empty map from value to count.', mapViz(nums, []), [['count', '{}']]);
  nums.forEach((x, i) => {
    count.set(x, (count.get(x) ?? 0) + 1);
    t.emit('count', line + 1, `Value ${S(x)} has now been seen ${S(count.get(x))} time(s).`, mapViz(nums, countTable(count), S(x), true, [i]), [['x', x]]);
  });
  return count;
}

const topBrute: Approach<TopIn, number[]> = {
  key: 'brute',
  name: 'Count, then sort every distinct value',
  idea: 'Count each value, sort all distinct values by count and keep the first k. Simple and correct, but sorting all U distinct values costs O(U log U) even when k is 1.',
  listing: `function solve({ nums, k }) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
  const all = [...count.keys()];
  all.sort((p, q) => count.get(q) - count.get(p) || p - q);
  return all.slice(0, k);
}`,
  syntaxLines: [7],
  notes: [
    topFn,
    ...topCountNotes(2),
    N(4, 'Lists every distinct value.', 'Each one is a candidate for the top k.', 'Spreading the map keys gives them in first-seen order.', 'Nothing simpler.', 'Turning a map into a list of candidates.'),
    N(5, 'Sorts the distinct values by count, highest first, ties by smaller value.', 'The k most frequent then sit at the front, already in the output order.', 'count.get(q) − count.get(p) puts larger counts first; || p − q breaks ties.', 'A size-k heap or count buckets avoid sorting every distinct value.', 'Ranking items by a score.'),
    N(6, 'Returns the first k values.', 'They are the k most frequent, in the fixed output order.', 'slice(0, k) copies the first k elements.', 'Nothing simpler once the list is sorted.', 'Taking the top k of a ranked list.'),
  ],
  complexity: { time: 'O(n + U log U)', space: 'O(U)', reason: 'Counting is one pass over n numbers; sorting the U distinct values costs O(U log U); the map holds U entries.' },
  run({ nums, k }, t) {
    const count = traceCount(nums, t, 2);
    const all = [...count.keys()];
    t.emit('keys', 4, `Distinct values: ${all.join(', ')}.`, mapViz(all, countTable(count)), [['all', [...all]]]);
    topSort(all, count);
    t.emit('sort', 5, `Ranked by count: ${all.map((x) => `${S(x)} (${S(count.get(x))})`).join(', ')}.`, mapViz(all, countTable(count), null, null, all.slice(0, k).map((_, q) => q)), [['all', [...all]]]);
    const res = all.slice(0, k);
    t.emit('return', 6, `The ${S(k)} most frequent: ${res.join(', ')}.`, arrayViz(res, { settled: res.map((_, q) => q) }), [['answer', res]]);
    return res;
  },
};

type TopE = [number, number];

const topBetter: Approach<TopIn, number[]> = {
  key: 'better',
  name: 'Size-k min-heap of counts',
  idea: 'Keep a min-heap of at most k (count, value) pairs. Each new value is pushed, and if the heap grows past k the least frequent is popped. O(U log k) instead of sorting everything, but still a log factor.',
  listing: `function solve({ nums, k }) {
${heapCode(true)}
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
  const heap = [];
  for (const [x, c] of count) {
    push(heap, [c, x]);
    if (heap.length > k) pop(heap);
  }
  const res = heap.map((e) => e[1]);
  return res.sort((p, q) => count.get(q) - count.get(p) || p - q);
}`,
  syntaxLines: [...HEAP_SYNTAX, 26, 29],
  notes: [
    topFn,
    ...heapNotes(true, 'the least frequent value kept so far (smallest count)'),
    ...topCountNotes(AFTER_HEAP),
    N(22, 'Starts an empty min-heap of [count, value] pairs.', 'It will hold the k most frequent values seen so far, with the weakest on top.', 'An array literal; push and pop order it by count.', 'A max-heap of all U values works too but holds U entries instead of k.', 'Keeping the best k of a stream.'),
    N(23, 'Visits every distinct value with its count.', 'Each one must be compared against the current top k.', 'Iterating a Map gives [key, value] pairs in first-seen order.', 'Nothing simpler.', 'Walking a frequency table.'),
    N(24, 'Offers the value to the heap.', 'It may belong to the top k.', 'The pair is [count, value] so the heap orders by count.', 'Comparing with the heap top first and skipping weak values saves a push.', 'Feeding candidates into a bounded heap.'),
    N(25, 'Drops the least frequent entry when the heap holds more than k.', 'Only k values are wanted, and the least frequent of k + 1 cannot be one of them.', 'pop removes the top, which has the smallest count.', 'Without the cap the heap grows to U entries and costs O(log U) per step.', 'Bounded top-k selection.'),
    N(27, 'Takes the values out of the remaining heap entries.', 'Exactly the k most frequent values are left.', 'map keeps the second element of each pair.', 'Popping k times would give them in count order, at O(k log k).', 'Reading the result out of a bounded heap.'),
    topSortNote(28),
  ],
  complexity: { time: 'O(n + U log k)', space: 'O(U + k)', reason: 'Counting is one pass; each of the U distinct values costs one push and maybe one pop on a heap of at most k + 1 entries.' },
  run({ nums, k }, t) {
    const count = traceCount(nums, t, AFTER_HEAP);
    const heap: TopE[] = [];
    const view: HeapView<TopE> = {
      name: 'the heap',
      lab: (e) => `${S(e[1])} (×${S(e[0])})`,
      better: 'less frequent',
      pic: (hi) => ({ kind: 'heap', values: heap.map((e) => e[1]), highlight: hi, pending: heap.map((e) => `${S(e[1])}: ${S(e[0])} time(s)`), output: [] }),
    };
    t.emit('heap', 22, 'Start an empty min-heap of [count, value] pairs.', view.pic([]), [['heap', []]]);
    for (const [x, c] of count) {
      t.emit('value', 23, `Value ${S(x)} occurs ${S(c)} time(s).`, view.pic([]), [['x', x], ['c', c]]);
      t.emit('offer', 24, `Offer ${S(x)} to the heap.`, view.pic([]), [['x', x]]);
      tPush<TopE>(heap, [c, x], (e) => e[0], t, view);
      const over = heap.length > k;
      t.emit('cap?', 25, over ? `The heap holds ${S(heap.length)} > ${S(k)}: drop the least frequent.` : `The heap holds ${S(heap.length)} ≤ ${S(k)}: keep everything.`, view.pic(over ? [0] : []), [['size', heap.length]]);
      if (over) tPop(heap, (e) => e[0], t, view);
    }
    const res = heap.map((e) => e[1]);
    t.emit('read', 27, `Values left in the heap: ${res.join(', ')}.`, view.pic([]), [['res', [...res]]]);
    topSort(res, count);
    t.emit('return', 28, `The ${S(k)} most frequent, in output order: ${res.join(', ')}.`, arrayViz(res, { settled: res.map((_, q) => q) }), [['answer', [...res]]]);
    return res;
  },
};

export const topKFrequent: AlgorithmDef<TopIn, number[]> = {
  id: 'top-k-frequent',
  title: 'Top K Frequent Elements',
  source: credit(98, 'Top K Frequent Elements', 377, 'top-k-frequent-elements'),
  family: 'heap',
  catalogueIds: ['t0098'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -20 to 20, commas between. Up to 12.' },
    { name: 'k', label: 'k', hint: 'How many values to return, 1 to the number of distinct values.' },
  ],
  limits: '1–12 numbers, each from -20 to 20; k from 1 to the number of distinct values, and (as in the original) the answer must be unique: the k-th and (k + 1)-th highest counts must differ. The original accepts any order; here the answer is listed by count, highest first, ties by smaller value. (The original allows 10⁵ numbers from -10⁴ to 10⁴.)',
  parse(raw): Parsed<TopIn> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -20, hi: 20 });
    if (!nums.ok) return nums;
    const ranked = rankCounts(nums.input);
    const k = intValue(raw['k'], 'k', 1, ranked.length);
    if (!k.ok) return k;
    if (!uniqueAt(ranked, k.input)) return err('k', `With k = ${S(k.input)} two values tie for the last place (both occur ${S(ranked[k.input]?.[1])} time(s)), so the answer would not be unique. Pick another k.`);
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  optimalName: 'Bucket the values by count',
  approaches: [topBrute, topBetter],
  listing: `function solve({ nums, k }) {
  const count = new Map();
  for (const x of nums) count.set(x, (count.get(x) ?? 0) + 1);
  const buckets = Array.from({ length: nums.length + 1 }, () => []);
  for (const [x, c] of count) buckets[c].push(x);
  const res = [];
  for (let c = nums.length; c > 0 && res.length < k; c--) {
    for (const x of buckets[c]) res.push(x);
  }
  return res.sort((p, q) => count.get(q) - count.get(p) || p - q);
}`,
  syntaxLines: [9, 11],
  notes: [
    topFn,
    ...topCountNotes(2),
    N(4, 'Makes one empty bucket for every possible count, 0 to n.', 'No value can occur more than n times, so counts index a small array.', 'Array.from with a length and a factory makes n + 1 separate empty arrays.', 'new Array(n + 1).fill([]) would share one array between all buckets, a classic bug.', 'Bucket sort when the keys are small whole numbers.'),
    N(5, 'Drops each distinct value into the bucket for its count.', 'Values with equal counts end up side by side, and buckets are already in count order.', 'buckets[c].push(x) for every [value, count] pair of the map.', 'Sorting by count costs O(U log U); bucketing is O(U).', 'Grouping by a small integer key.'),
    N(6, 'Starts the result list empty.', 'Values are added from the highest count down.', 'An array literal that grows in the loop.', 'Nothing simpler.', 'Collecting a result in order.'),
    N(7, 'Walks the buckets from the highest count down, until k values are collected.', 'The most frequent values live in the highest non-empty buckets.', 'c starts at n and stops at 1, or as soon as res holds k values.', 'Walking all buckets and cutting at k afterwards wastes the tail of the walk.', 'Reading a bucket sort in descending order.'),
    N(8, 'Adds every value in bucket c to the result.', 'They all share this count; because the answer is unique, a bucket is never split by the k limit.', 'A one-line for…of that pushes each value.', 'Taking only part of a bucket would be needed if ties at the boundary were allowed.', 'Emptying a bucket into the output.'),
    topSortNote(10),
  ],
  complexity: { time: 'O(n + k log k)', space: 'O(n)', reason: 'Counting, bucketing and the bucket walk are each linear in n; only the final ordering of the k answers costs k log k. The buckets hold n + 1 slots.' },
  run({ nums, k }, t) {
    const count = traceCount(nums, t, 2);
    const buckets: number[][] = Array.from({ length: nums.length + 1 }, () => []);
    const rows = () => buckets.map((b, c) => [`count ${S(c)}`, b.length === 0 ? '—' : b.join(', ')] as const).slice(1);
    t.emit('buckets', 4, `Make ${S(nums.length + 1)} empty buckets, one per possible count 0 to ${S(nums.length)}.`, mapViz(nums, rows()), [['buckets', nums.length + 1]]);
    for (const [x, c] of count) {
      buckets[c]?.push(x);
      t.emit('drop', 5, `Value ${S(x)} occurs ${S(c)} time(s): into bucket ${S(c)}.`, mapViz(nums, rows(), `count ${S(c)}`, true), [['x', x], ['c', c]]);
    }
    const res: number[] = [];
    t.emit('res', 6, 'The result starts empty.', mapViz(res, rows()), [['res', []]]);
    for (let c = nums.length; ; c--) {
      const go = c > 0 && res.length < k;
      t.emit('bucket', 7, go ? `Look at bucket ${S(c)}.` : res.length >= k ? `${S(k)} value(s) collected: stop.` : 'No buckets left.', mapViz(res, rows(), go ? `count ${S(c)}` : null, go ? (buckets[c] ?? []).length > 0 : null), [['c', c]]);
      if (!go) break;
      const b = buckets[c] ?? [];
      if (b.length === 0) t.emit('empty', 8, `No value occurs exactly ${S(c)} time(s).`, mapViz(res, rows(), `count ${S(c)}`, false), [['res', [...res]]]);
      for (const x of b) {
        res.push(x);
        t.emit('take', 8, `Take ${S(x)} (${S(c)} time(s)); result ${res.join(', ')}.`, mapViz(res, rows(), `count ${S(c)}`, true), [['res', [...res]]]);
      }
    }
    topSort(res, count);
    t.emit('return', 10, `The ${S(k)} most frequent, in output order: ${res.join(', ')}.`, arrayViz(res, { settled: res.map((_, q) => q) }), [['answer', [...res]]]);
    return res;
  },
  oracle({ nums, k }) {
    // For every value, count it by a fresh scan; then pick the best k by repeated selection.
    const vals = [...new Set(nums)];
    const freq = (v: number) => nums.filter((x) => x === v).length;
    const out: number[] = [];
    while (out.length < k) {
      let best: number | null = null;
      for (const v of vals) {
        if (out.includes(v)) continue;
        if (best === null || freq(v) > freq(best) || (freq(v) === freq(best) && v < best)) best = v;
      }
      if (best === null) break;
      out.push(best);
    }
    return out;
  },
  format: (o) => o.join(', '),
  teaching: {
    statement: 'Given a list of whole numbers and k, return the k values that occur most often. The input guarantees one clear answer: the k-th most frequent value occurs more often than the next one. List the answer by count, highest first, and equal counts by smaller value first.',
    inputFormat: 'A list of 1 to 12 numbers (-20 to 20) and k, from 1 to the number of distinct values, chosen so the answer is unique.',
    outputFormat: 'The k most frequent values, separated by commas, highest count first and ties by smaller value.',
    intuition: 'First count. Then the question is only about ranking the distinct values by count, and counts are small whole numbers between 1 and n, so they can index buckets directly instead of being sorted.',
    bruteForce: 'Count each value with a map, sort the distinct values by count, keep k: O(n + U log U) for U distinct values.',
    optimal: 'Count, then put each value into bucket[count] and walk the buckets from n down until k values are collected: O(n) for the selection, plus O(k log k) to print them in a fixed order. A size-k min-heap (the better approach) gives O(n + U log k).',
    edgeCases: ['One number: it is the only answer for k = 1.', 'All values distinct: every count is 1, so k must equal the number of values and all are returned.', 'Negative values are counted like any others.', 'Ties inside the answer are fine; a tie at the cut-off is ruled out by the input.'],
    mistakes: ['Returning the most frequent counts instead of the values.', 'Building buckets with fill([]) so every bucket is the same array.', 'Using a max-heap of all values and popping k times, which is correct but holds U entries instead of k.', 'Forgetting that a value can occur n times, so the bucket array needs n + 1 slots.'],
    hints: ['What do you need to know about each value before ranking anything?', 'What is the largest possible count?', 'If counts are small whole numbers, do you need a comparison sort at all?'],
    interview: 'Give the three levels: sort by count, then a size-k min-heap (good for streams), then bucket sort (linear). Mention quickselect as another linear-on-average option, and state the output order you chose.',
  },
  examples: [
    { name: 'Clear leaders', raw: { nums: '4, -2, 4, 7, -2, 4, 9', k: '2' }, why: '4 occurs three times and -2 twice; 7 and 9 are left out.' },
    { name: 'Tie inside the answer', raw: { nums: '6, 6, 2, 2, 3', k: '2' }, why: '6 and 2 share the top count, so the smaller value is listed first.' },
    { name: 'All distinct', raw: { nums: '5, 1, 3', k: '3' }, why: 'Every count is 1, so every value is returned, in value order.' },
    { name: 'Single number', raw: { nums: '8', k: '1' }, why: 'The smallest case.' },
    { name: 'Heap trims', raw: { nums: '0, -3, 8, 0, -3, 5, 0, 8, -3, 0', k: '3' }, why: 'Four distinct values for three places: the heap pops the least frequent and sifts down.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const r = rand() < 0.5 ? randInt(rand, 1, 4) : 20;
    const nums = Array.from({ length: n }, () => randInt(rand, -r, r));
    const ranked = rankCounts(nums);
    const ks = Array.from({ length: ranked.length }, (_, q) => q + 1).filter((k) => uniqueAt(ranked, k));
    return { nums: nums.join(', '), k: S(ks[randInt(rand, 0, ks.length - 1)] ?? ranked.length) };
  },
};
