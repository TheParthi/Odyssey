import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, gridViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface Product {
  readonly id: number;
  readonly price: number;
  readonly quantity: number;
}

interface In {
  readonly products: ReadonlyArray<Product>;
  readonly targetId: number;
}

const header = solveNote(
  'returns the position of the product whose id equals targetId, or -1 when no product has that id',
  'products (a list of {id, price, quantity} records) and targetId',
  'A plain function over a list of records is all that is needed; price and quantity are carried along but never compared.',
  'Looking a record up by its key in a small, unsorted list, such as a cart or a stock list.',
);

const DEC = /^\d{1,10}(\.\d{1,6})?$/;

/** A list of non-negative decimals with at most six places, possibly empty. */
function decimalList(raw: string | undefined, field: string, max: number, hi: number): Parsed<number[]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  for (const p of parts) if (!DEC.test(p)) return err(field, `"${p}" is not a price such as 12 or 4.75 (at most six decimal places).`);
  if (parts.length > max) return err(field, `${S(parts.length)} prices is over the limit of ${S(max)}.`);
  const vals = parts.map(Number);
  const bad = vals.find((x) => x > hi);
  if (bad !== undefined) return err(field, `${S(bad)} is above ${S(hi)}.`);
  return { ok: true, input: vals };
}

/** One row per product; the row being checked is lit, a confirmed match is marked done. */
function table(products: ReadonlyArray<Product>, i: unknown, found: ReadonlyArray<number>): Viz {
  const rows = products.map((p) => [S(p.id), S(p.price), S(p.quantity)]);
  const cur = typeof i === 'number' && i < products.length ? i : -1;
  return gridViz(rows.length === 0 ? [['(no products)', '', '']] : rows, {
    rowLabels: rows.length === 0 ? ['—'] : products.map((_, k) => `[${S(k)}]`),
    colLabels: ['id', 'price', 'quantity'],
    tones: rows.length === 0 ? [['muted', 'muted', 'muted']] : rows.map((_, k) => [found.includes(k) ? ('done' as const) : k === cur ? ('on' as const) : ('plain' as const), 'muted' as const, 'muted' as const]),
    current: cur >= 0 ? [cur, 0] : null,
    depsLabel: 'only the id column is compared with targetId',
  });
}

const asNums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : []);

export const findAProductById = problem<In, number>({
  id: 'find-a-product-by-id',
  title: 'Find a Product by ID',
  source: restCredit(1448, 'Find a Product by ID', [tufPage('find-a-product-by-id', 'Find a Product by ID')]),
  family: 'array',
  catalogueIds: ['t1448'],
  fields: [
    { name: 'ids', label: 'Product ids', hint: 'Up to 8 different whole numbers from 0 to 10^9, in list order. Leave empty for no products.' },
    { name: 'prices', label: 'Prices', hint: 'One price per product, such as 19.99, with at most six decimal places.' },
    { name: 'quantities', label: 'Quantities', hint: 'One whole number per product, from 0 to 10^9.' },
    { name: 'targetId', label: 'Target id', hint: 'The id to look for, from 0 to 10^9.' },
  ],
  limits: 'Up to 8 products here (the original allows 0 to 10^4). Ids, prices, quantities and targetId lie between 0 and 10^9; prices have at most six decimal places; ids are unique.',
  parse(raw): Parsed<In> {
    const ids = intList(raw['ids'], 'ids', { min: 0, max: 8, lo: 0, hi: 1e9 });
    if (!ids.ok) return ids;
    if (new Set(ids.input).size !== ids.input.length) return err('ids', 'Product ids must all be different.');
    const prices = decimalList(raw['prices'], 'prices', 8, 1e9);
    if (!prices.ok) return prices;
    if (prices.input.length !== ids.input.length) return err('prices', `Give exactly one price per product: ${S(ids.input.length)} expected, ${S(prices.input.length)} given.`);
    const qty = intList(raw['quantities'], 'quantities', { min: 0, max: 8, lo: 0, hi: 1e9 });
    if (!qty.ok) return qty;
    if (qty.input.length !== ids.input.length) return err('quantities', `Give exactly one quantity per product: ${S(ids.input.length)} expected, ${S(qty.input.length)} given.`);
    const t = intValue(raw['targetId'], 'targetId', 0, 1e9);
    if (!t.ok) return t;
    const products = ids.input.map((id, k) => ({ id, price: prices.input[k] ?? 0, quantity: qty.input[k] ?? 0 }));
    return { ok: true, input: { products, targetId: t.input } };
  },
  oracle({ products, targetId }) {
    return products.map((p) => p.id).indexOf(targetId);
  },
  format: (o) => S(o),
  pic(v: Vars, input) {
    return table(input.products, v['i'], []);
  },
  brute: {
    name: 'Collect every match, then decide',
    idea: 'Walk the whole list without stopping and write down the position of every product whose id equals targetId. Afterwards, an empty list means -1, otherwise the first position written down is the answer. It always looks at all n products, even when the match is the very first one.',
    watch: ['matches', 'i'],
    pic(v: Vars, input) {
      return table(input.products, v['i'], asNums(v['matches']));
    },
    listing: `function solve({ products, targetId }) {
  const matches = [];
  for (let i = 0; i < products.length; i++) {
    if (products[i].id === targetId) {
      matches.push(i);
    }
  }
  if (matches.length === 0) {
    return -1;
  }
  return matches[0];
}`,
    notes: [
      header,
      N(2, 'Creates an empty list for the positions that match.', 'The brute force records every match first and decides only after the full walk.', 'An empty array literal; push adds positions to its end in list order.', 'A single variable would be enough because ids are unique, which is what the optimal version uses.', 'Gathering all hits before choosing one, a common first draft of a search.'),
      N(3, 'Visits every product position from 0 to n - 1.', 'Every product has to be compared, since the list is in no particular order.', 'i starts at 0 and grows by one until it reaches products.length.', 'A for...of loop would hide the index, and the index is the answer.', 'Scanning an unsorted list from front to back.'),
      N(4, 'Compares the id of product i with targetId.', 'Only the id decides a match; price and quantity are ignored.', 'Strict equality === on two whole numbers.', 'Comparing whole records would be wrong: two products may share a price.', 'Matching a record by its key field.'),
      N(5, 'Writes down position i as a match.', 'The answer is a position in the list, not the product itself.', 'push(i) appends i, so the earliest match stays at the front.', 'Stopping here at once would save work; the brute force deliberately does not.', 'Collecting the positions that satisfy a test.'),
      N(8, 'Checks whether no product matched at all.', 'With no match the answer must be -1, including when the list is empty.', 'An empty matches list has length 0.', 'Returning matches[0] blindly would give undefined instead of -1.', 'Handling the not-found case of a search.'),
      N(9, 'Returns -1 for "not found".', 'The task asks for -1 when no product has targetId.', 'A negative number cannot be a real position, so it is a safe signal.', 'Returning null would also signal absence, but the task fixes -1.', 'The usual not-found value of an index search.'),
      N(11, 'Returns the first recorded position.', 'Ids are unique, so there is exactly one match and it is at the front.', 'matches[0] reads the earliest position pushed.', 'matches.length is always 1 here; [0] keeps it right even if ids repeated.', 'Choosing the earliest of several hits.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The loop always visits all n products, and in the worst case the matches list could hold up to n positions if ids were not unique.' },
  },
  optimal: {
    name: 'Linear scan with an early return',
    idea: 'Walk the list from the front and compare each product\'s id with targetId. The moment one matches, its position is the answer, so return it straight away. Reaching the end of the list means no product has that id, so return -1.',
    watch: ['i', 'product'],
    pic(v: Vars, input) {
      return table(input.products, v['i'], []);
    },
    listing: `function solve({ products, targetId }) {
  for (let i = 0; i < products.length; i++) {
    const product = products[i];
    if (product.id === targetId) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Visits product positions from 0 upwards.', 'The list is unsorted, so any position could hold the target id.', 'i starts at 0 and stops at products.length; an empty list skips the loop.', 'Binary search would need the list sorted by id, and it is not.', 'Searching an unsorted list from front to back.'),
      N(3, 'Takes the product record at position i.', 'Naming it makes the comparison on the next line read clearly.', 'products[i] is one {id, price, quantity} object; nothing is copied.', 'Writing products[i].id inline works the same way.', 'Pulling one record out of a list of records.'),
      N(4, 'Compares this product\'s id with targetId.', 'Only the id identifies a product; other fields never matter.', 'Strict equality between two whole numbers.', 'Comparing price or quantity as well would be a mistake.', 'Matching a record by its key field.'),
      N(5, 'Returns i as soon as the ids match.', 'Ids are unique, so no later product can match; stopping saves the rest of the walk.', 'The return ends the function with the current position.', 'Storing i and breaking out of the loop does the same with more lines.', 'Early exit from a search once the answer is known.'),
      N(8, 'Returns -1 after the loop finishes.', 'Getting here means every product was checked and none matched, or there were none.', 'Only reachable when the loop never returned.', 'Throwing an error would break callers that expect -1.', 'The not-found result of a linear search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each product is compared at most once and the scan stops at the match; only the loop counter is stored.' },
  },
  teaching: {
    statement: 'A shop keeps its products in a list. Every product has a whole-number id, a price that may have decimals, and a whole-number quantity in stock. No two products share an id. Given the list and a target id, report the 0-based position of the product with that id, or -1 if the list has no such product. The list must not be reordered, and price and quantity play no part in the answer.',
    inputFormat: 'ids: the product ids in list order (may be empty). prices: one price per product. quantities: one stock count per product. targetId: the id to look for.',
    outputFormat: 'One integer: the position of the matching product, counted from 0, or -1.',
    intuition: 'A product is identified only by its id. Since the list is not sorted, the only way to find an id is to look at the products one by one, and since ids are unique the first match is the only one.',
    bruteForce: 'Scan the whole list, collect the positions of all matches, and answer with the first one or -1. Always O(n) time and up to O(n) extra memory.',
    optimal: 'Scan from the front and return the position the moment the id matches; return -1 after the loop. O(n) time in the worst case, O(1) memory, and it stops early on a hit.',
    edgeCases: ['No products at all (n = 0): the answer is -1.', 'The target is the first product: the answer is 0.', 'The target is the last product.', 'An id of 0 is a real id and can be the target.', 'Two products have the same price or quantity: that must not confuse the search.'],
    mistakes: ['Comparing the whole record, or the price, instead of only the id.', 'Returning the product instead of its position.', 'Sorting the list to search it faster, which changes the positions the answer refers to.', 'Returning 0 or n instead of -1 when nothing matches.'],
    hints: ['Which single field tells two products apart?', 'Once you find the id, can any later product also have it?', 'What should the loop do when the list is empty?'],
    interview: 'This is a linear search over records. Expect follow-ups: many lookups on the same list call for a hash map from id to position, built once in O(n) and then queried in O(1); a list kept sorted by id allows binary search in O(log n).',
  },
  examples: [
    { name: 'Found in the middle', raw: { ids: '44 17 260 8', prices: '3.5 120 9.99 0.25', quantities: '10 0 4 300', targetId: '260' }, why: 'Id 260 sits at position 2; price and quantity are carried along but never compared.' },
    { name: 'Not in the list', raw: { ids: '5 6 7', prices: '1 2 3', quantities: '1 1 1', targetId: '9' }, why: 'No id equals 9, so the answer is -1 after every product is checked.' },
    { name: 'No products', raw: { ids: '', prices: '', quantities: '', targetId: '0' }, why: 'With n = 0 there is nothing to compare, so the answer is -1 straight away.' },
    { name: 'First product, id 0', raw: { ids: '0 31', prices: '45.125 45.125', quantities: '2 2', targetId: '0' }, why: 'Id 0 is a real id at position 0; the two equal prices show that only the id matters.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? randInt(rand, 0, 1) : randInt(rand, 2, 8);
    const big = rand() < 0.2;
    const pool = new Set<number>();
    while (pool.size < n) pool.add(big ? randInt(rand, 0, 1e9) : randInt(rand, 0, 40));
    const ids = [...pool];
    const prices = ids.map((): string => (rand() < 0.5 ? S(randInt(rand, 0, 500)) : `${S(randInt(rand, 0, 500))}.${S(randInt(rand, 1, 99))}`));
    const qty = ids.map((): number => randInt(rand, 0, 50));
    const target = n > 0 && rand() < 0.6 ? (ids[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, 0, 45);
    return { ids: ids.join(' '), prices: prices.join(' '), quantities: qty.join(' '), targetId: S(target) };
  },
});
