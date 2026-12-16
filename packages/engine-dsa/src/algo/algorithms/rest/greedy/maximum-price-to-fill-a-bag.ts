import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly items: number[][];
  readonly capacity: number;
}

const MAX = 8;
const INT = /^\d+$/;

const header = solveNote(
  'returns the largest total price that fills the bag to exactly capacity (items may be cut), or -1 if all items together weigh too little',
  'items and capacity',
  'A plain function; the greedy needs nothing kept between calls.',
  'Fractional loading: filling a truck with goods sold by weight, best value first.',
);

function parseItems(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[\n;]+/).map((s) => s.trim()).filter((s) => s.length > 0);
  if (parts.length === 0) return err('items', 'Enter at least one item as "price weight", items separated by ; or new lines.');
  if (parts.length > MAX) return err('items', `${String(parts.length)} items is over the limit of ${String(MAX)}.`);
  const out: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('items', `"${part}" should be two whole numbers: price and weight.`);
    const p = Number(t[0]);
    const w = Number(t[1]);
    if (p < 1 || p > 50) return err('items', `"${part}": the price must be between 1 and 50.`);
    if (w < 1 || w > 10) return err('items', `"${part}": the weight must be between 1 and 10.`);
    out.push([p, w]);
  }
  return { ok: true, input: out };
}

export const maximumPriceToFillABag = problem<In, number>({
  id: 'maximum-price-to-fill-a-bag',
  title: 'Maximum Price to Fill a Bag',
  source: restCredit(596, 'Maximum Price to Fill a Bag', [
    page('TakeUForward practice page: "Maximum Price to Fill a Bag"', 'https://takeuforward.org/practice/dsa/maximum-price-to-fill-a-bag'),
    doocs(2548, 'Maximum Price to Fill a Bag'),
    leetcode('maximum-price-to-fill-a-bag', 2548, 'Maximum Price to Fill a Bag'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0596'],
  fields: [
    { name: 'items', label: 'Items', hint: 'One item per line (or separated by ;) as "price weight", e.g. "12 4". Price 1 to 50, weight 1 to 10. 1 to 8 items.' },
    { name: 'capacity', label: 'Bag capacity', hint: 'A whole number from 1 to 40: the weight the bag must hold exactly.' },
  ],
  limits: '1–8 items, price 1–50, weight 1–10; capacity 1–40. The answer is printed with 5 decimals. (The original allows 10^5 items, price and weight up to 10^4, capacity up to 10^9, and accepts answers within 10^-5.)',
  parse(raw): Parsed<In> {
    const it = parseItems(raw['items']);
    if (!it.ok) return it;
    const c = intValue(raw['capacity'], 'capacity', 1, 40);
    if (!c.ok) return c;
    return { ok: true, input: { items: it.input, capacity: c.input } };
  },
  oracle({ items, capacity }) {
    const units = items.flatMap(([p = 0, w = 1]) => Array.from({ length: w }, () => p / w)).sort((x, y) => y - x);
    if (units.length < capacity) return -1;
    return units.slice(0, capacity).reduce((s, x) => s + x, 0);
  },
  format: (o) => (o === -1 ? '-1' : o.toFixed(5)),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['i', 'best', 'id']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.items.length) marks[name] = x;
    }
    const used = Array.isArray(v['used']) ? (v['used'] as unknown[]).flatMap((u, k) => (u === true ? [k] : [])) : [];
    return arrayViz(input.items.map((r) => r[0] ?? 0), { marks, highlight: Object.values(marks), settled: used });
  },
  brute: {
    name: 'Rescan for the best rate every time',
    idea: 'Before each fill, scan every unused item for the highest price per unit of weight, pour in as much of it as fits, and mark it used. No sorting, but each of up to n rounds rescans all n items.',
    watch: ['room', 'total', 'best', 'i', 'take', 'used'],
    listing: `function solve({ items, capacity }) {
  const used = items.map(() => false);
  let room = capacity;
  let total = 0;
  let best = -1;
  let take = 0;
  let i = 0;
  while (room > 0) {
    best = -1;
    for (i = 0; i < items.length; i++) {
      if (!used[i] && (best === -1 || items[i][0] * items[best][1] > items[best][0] * items[i][1])) {
        best = i;
      }
    }
    if (best === -1) {
      return -1;
    }
    used[best] = true;
    take = Math.min(room, items[best][1]);
    total += items[best][0] * take / items[best][1];
    room -= take;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Makes a used flag for every item, all false at first.', 'An item poured into the bag must not be picked again in a later round.', 'map turns each item into false, giving an array of the same length.', 'Removing items from a copy of the list would also work but shifts indices.', 'Repeated selection where each choice is taken once.'),
      N(3, 'Sets room to the full capacity of the bag.', 'room is the weight still missing; the bag is full when it reaches 0.', 'A plain copy of capacity, which itself is never changed.', 'Counting the weight already loaded instead needs a comparison with capacity each time.', 'Tracking what is left of a budget.'),
      N(4, 'Starts the total price at 0.', 'Nothing has been loaded yet, so nothing has been earned.', 'Each round adds the price of the part it pours in.', 'A list of the parts taken would allow printing them later.', 'A running sum of value loaded.'),
      N(5, 'Declares best, the index of the best item in a round.', 'Declared once outside the loops so the watched variable always exists.', 'It starts at -1, meaning no item chosen yet.', 'Declaring it inside the loop would hide it between rounds.', 'Sentinel index for a "none found" state.'),
      N(6, 'Declares take, the weight poured in a round.', 'It is set fresh each round and shown in the variables panel.', 'Starts at 0 and is overwritten before each use.', 'A const inside the loop works too but is hidden outside it.', 'A scratch variable reused across passes.'),
      N(7, 'Declares the scan index i before the loops.', 'The inner scan reuses it every round.', 'It starts at 0; the for loop resets it.', 'let i inside the for header is the usual style; here it stays watchable.', 'Reusing one loop counter across rounds.'),
      N(8, 'Keeps filling while the bag still has room.', 'Once room is 0 the bag is exactly full and the total is final.', 'Each round either empties room or uses up one whole item.', 'Looping a fixed n times also works with an extra exit check.', 'A fill loop that stops on a budget.'),
      N(9, 'Resets best to -1 for this round.', 'The best item must be found again among the items still unused.', 'A plain assignment of the sentinel.', 'Keeping the old best would pick a used item.', 'Starting a fresh selection pass.'),
      N(10, 'Scans every item by index i.', 'The best rate can be anywhere, so each item is looked at.', 'i goes from 0 to the last item.', 'A sorted order would make the scan unnecessary.', 'The selection scan of a selection-style greedy.'),
      N(11, 'Checks whether item i is unused and has a better rate than best.', 'Only unused items may be chosen, and a higher price per weight is better.', 'The rates p_i/w_i and p_best/w_best are compared by cross-multiplying, so no fractions are needed.', 'Dividing would give the same answer but with rounding in the comparison.', 'Comparing ratios exactly with whole numbers.'),
      N(12, 'Remembers item i as the best so far.', 'It has the highest rate among the unused items seen this round.', 'A plain assignment of the index.', 'Storing the rate too would save recomputing it.', 'Updating a running best index.'),
      N(15, 'Checks whether no unused item was left.', 'The bag still has room but every item is already inside it.', 'best stays -1 only when the scan found nothing unused.', 'Checking total weight first would catch this before any work.', 'Detecting that the goods run out.'),
      N(16, 'Returns -1: the bag cannot be filled.', 'All items together weigh less than capacity, and the problem says to answer -1.', 'The function stops here with the sentinel answer.', 'Returning the partial total would answer a different question.', 'Signalling an impossible request.'),
      N(18, 'Marks the chosen item as used.', 'Its weight is going into the bag now, so later rounds must skip it.', 'Sets the flag at index best to true.', 'Setting it after pouring gives the same result.', 'Taking an item out of the pool.'),
      N(19, 'Works out how much of the item fits: take.', 'The whole item goes in if there is room; otherwise only the part that fits.', 'The smaller of the room left and the item\'s weight.', 'Always taking the whole item would overfill the bag.', 'The cut of fractional knapsack.'),
      N(20, 'Adds the price of the part poured in.', 'A part of weight take is worth that share of the item\'s price.', 'price × take / weight, which is the full price when take is the whole weight.', 'Multiplying the rate by take gives the same value.', 'Paying pro rata for a cut item.'),
      N(21, 'Takes the poured weight off the room left.', 'The bag now holds take more weight.', 'Subtracts take from room; it reaches 0 exactly when the bag is full.', 'Tracking loaded weight instead is equivalent.', 'Spending from a budget.'),
      N(23, 'Returns the total price of a full bag.', 'room reached 0, so the bag holds exactly capacity.', 'total is the sum of every poured part.', 'Rounding here would lose accuracy; the output format rounds instead.', 'The end of a greedy fill.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n rounds, each scanning all n items for the best rate; the used flags take O(n) memory.' },
  },
  optimal: {
    name: 'Sort by price per weight, then pour',
    idea: 'Sort the item indices once by price per unit of weight, best first. Walk that order, pouring each item in whole until one no longer fits; cut that one to the room left. If the walk ends with room left over, answer -1.',
    watch: ['order', 'room', 'total', 'pos', 'id', 'take'],
    listing: `function solve({ items, capacity }) {
  const order = items.map((_, k) => k).sort((a, b) => items[b][0] * items[a][1] - items[a][0] * items[b][1]);
  let room = capacity;
  let total = 0;
  let take = 0;
  let pos = 0;
  let id = 0;
  for (pos = 0; pos < order.length && room > 0; pos++) {
    id = order[pos];
    take = Math.min(room, items[id][1]);
    total += items[id][0] * take / items[id][1];
    room -= take;
  }
  if (room > 0) {
    return -1;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Sorts the item indices by price per weight, highest first: order.', 'Each unit of bag space should hold the most valuable weight available.', 'The comparator cross-multiplies p_b·w_a − p_a·w_b, so the better rate comes first without dividing.', 'Sorting by p / w as a decimal works too, with a little rounding.', 'The sort step of every ratio greedy.'),
      N(3, 'Sets room to the full capacity.', 'room is the weight still missing from the bag.', 'A copy of capacity; capacity itself stays unchanged.', 'Counting loaded weight instead needs a comparison with capacity.', 'Tracking what is left of a budget.'),
      N(4, 'Starts the total price at 0.', 'The bag is empty, so it is worth nothing yet.', 'Each pour adds its share of an item\'s price.', 'Keeping a list of parts would allow showing them.', 'A running sum of value loaded.'),
      N(5, 'Declares take, the weight poured in one pass.', 'Declared once so the variables panel can always show it.', 'Starts at 0 and is overwritten before use.', 'A const inside the loop is the usual style.', 'A scratch variable reused across passes.'),
      N(6, 'Declares pos, the position in the sorted order.', 'Declared before the loop so it stays watchable.', 'The for loop resets it to 0.', 'let pos in the for header would scope it to the loop.', 'Reusing a loop counter.'),
      N(7, 'Declares id, the item at position pos.', 'The loop reads the original item through this index.', 'Starts at 0 and is overwritten each pass.', 'Sorting the items themselves would remove the need for id.', 'Indirect access through a sorted index list.'),
      N(8, 'Walks the sorted order while items remain and the bag has room.', 'Stopping as soon as room is 0 avoids pouring nothing into a full bag.', 'Both conditions are checked before every pass.', 'Breaking inside the loop when room hits 0 does the same.', 'A greedy walk with an early stop.'),
      N(9, 'Picks the next best item, id.', 'Items come out in falling order of price per weight.', 'Reads order[pos].', 'Using items[order[pos]] everywhere would repeat the lookup.', 'Following a sorted permutation.'),
      N(10, 'Works out how much of item id fits: take.', 'The whole item if there is room for it, otherwise only the part that fits.', 'The smaller of room and the item\'s weight.', 'Pouring the whole item could overfill the bag.', 'The single cut of fractional knapsack.'),
      N(11, 'Adds the price of the poured part.', 'A part of an item is worth the same share of its price.', 'price × take / weight.', 'rate × take is the same number.', 'Pro-rata value of a cut item.'),
      N(12, 'Takes the poured weight off room.', 'The bag now holds take more.', 'room reaches 0 exactly when the bag is full.', 'Adding to a loaded counter is equivalent.', 'Spending from a budget.'),
      N(14, 'Checks whether room is still left after every item.', 'If all items are inside and the bag is not full, it can never be filled.', 'room > 0 only when the total weight is below capacity.', 'Summing all weights before sorting would catch this first.', 'Detecting an impossible fill.'),
      N(15, 'Returns -1: not enough weight exists.', 'The problem asks for -1 when the bag cannot be filled exactly.', 'Stops with the sentinel answer.', 'Returning the partial total answers another question.', 'Signalling an impossible request.'),
      N(17, 'Returns the total price of the full bag.', 'Every unit of space holds the best weight available, so no other choice earns more.', 'total is the sum of all pours.', 'Rounding is left to the output format.', 'The end of a greedy fill.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n indices costs O(n log n); the pour walk is one pass. The index list takes O(n) (O(log n) sort stack if items are sorted in place).' },
  },
  teaching: {
    statement: 'Each item has a price and a weight, and any item may be cut: a part of it weighs a share of its weight and costs the same share of its price. Fill a bag so that it holds exactly capacity weight and the total price is as large as possible. If all items together weigh less than capacity, answer -1.',
    inputFormat: 'items: a list of "price weight" pairs of positive whole numbers. capacity: a positive whole number, the exact weight to load.',
    outputFormat: 'The largest total price printed with 5 decimals (for example 28.00000), or -1 if the bag cannot be filled.',
    intuition: 'Every unit of space is interchangeable, so fill it with the most valuable weight first: the item with the highest price per unit weight. Only the last item poured ever needs cutting.',
    bruteForce: 'Each round, scan all unused items for the best price per weight, pour it in, repeat: O(n²) time, O(n) memory.',
    optimal: 'Sort once by price per weight (best first) and pour in that order, cutting the last item to fit: O(n log n) time.',
    edgeCases: ['A single item heavier than the bag → only a part of it is taken.', 'Total weight below capacity → -1, even though some price could be loaded.', 'Items with equal price per weight → their order does not change the answer.', 'The bag fills exactly at an item boundary → nothing is cut.'],
    mistakes: ['Sorting by price alone instead of price per weight.', 'Forgetting the -1 case and returning a partly filled bag.', 'Comparing ratios with integer division, which throws away the fractional part.', 'Multiplying large prices and weights in 32-bit integers in other languages.'],
    hints: ['What is one unit of weight from each item worth?', 'If you could load just one more unit, which item would you take it from?', 'How many items can end up cut?'],
    interview: 'Call it fractional knapsack and explain why greedy is safe here (items are divisible) but not in 0/1 knapsack. Ask how the answer is checked (a tolerance) and mention comparing ratios by cross-multiplying.',
  },
  examples: [
    { name: 'Last item is cut', raw: { items: '12 4; 9 3; 10 5; 3 1', capacity: '10' }, why: 'Three items have rate 3 and fill 8 units; 2 units of the rate-2 item finish the bag: 24 + 4 = 28.' },
    { name: 'Not enough weight', raw: { items: '5 2; 8 3', capacity: '9' }, why: 'The items weigh 5 in total, below 9, so the answer is -1.' },
    { name: 'One item, partly taken', raw: { items: '7 3', capacity: '2' }, why: 'Two thirds of the only item: 14 / 3 = 4.66667.' },
    { name: 'Fills at an item boundary', raw: { items: '4 4; 6 2', capacity: '6' }, why: 'The rate-3 item goes first, then the whole rate-1 item: 6 + 4 = 10, no cut needed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const items = Array.from({ length: n }, () => `${S(randInt(rand, 1, 50))} ${S(randInt(rand, 1, 10))}`);
    return { items: items.join('; '), capacity: S(randInt(rand, 1, 40)) };
  },
});
