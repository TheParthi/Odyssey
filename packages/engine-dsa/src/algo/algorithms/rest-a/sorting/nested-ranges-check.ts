import type { Parsed, Viz } from '../../../types.js';
import { N, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly ranges: number[][];
}

type Out = number[][];

const MAX_RANGES = 8;
const INT = /^\d+$/;

const header = solveNote(
  'returns two rows of 0/1 flags: which ranges hold another range, and which ranges sit inside another',
  'ranges (a list of [start, end] pairs)',
  'A plain function; the answer is two flag arrays in the input order.',
  'Nesting questions over intervals: booking windows inside other bookings, code blocks inside blocks, events inside sessions.',
);

function parseRanges(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('ranges', 'Enter at least one range as "start end", one per line or separated by ;.');
  if (parts.length > MAX_RANGES) return err('ranges', `${String(parts.length)} ranges is over the limit of ${String(MAX_RANGES)}.`);
  const ranges: number[][] = [];
  const seen = new Set<string>();
  for (const part of parts) {
    const t = part.split(/[\s,-]+/).filter((x) => x.length > 0);
    if (t.length !== 2 || !t.every((x) => INT.test(x))) return err('ranges', `"${part}" should be two whole numbers: start and end.`);
    const a = Number(t[0]);
    const b = Number(t[1]);
    if (a < 1 || b > 100) return err('ranges', `"${part}": start and end must be between 1 and 100.`);
    if (a >= b) return err('ranges', `"${part}": the start must be smaller than the end.`);
    const key = `${String(a)} ${String(b)}`;
    if (seen.has(key)) return err('ranges', `"${part}" appears twice; every range must be different.`);
    seen.add(key);
    ranges.push([a, b]);
  }
  return { ok: true, input: { ranges } };
}

function picture(v: Readonly<Record<string, unknown>>, input: In, boundaryKey: string | null): Viz {
  const items = input.ranges.map(([s, e], id) => ({ id, start: s ?? 0, end: e ?? 0 }));
  const order = Array.isArray(v['order']) ? (v['order'] as number[]) : items.map((it) => it.id);
  const inside = Array.isArray(v['inside']) ? (v['inside'] as number[]) : [];
  const chosen = inside.flatMap((f, k) => (f === 1 ? [k] : []));
  const current = typeof v['i'] === 'number' && v['i'] < items.length ? v['i'] : null;
  const b = boundaryKey === null ? null : v[boundaryKey];
  return { kind: 'intervals', items, order, chosen, rejected: [], current, boundary: typeof b === 'number' && b <= 100 ? b : null };
}

export const nestedRangesCheck = problem<In, Out>({
  id: 'nested-ranges-check',
  title: 'Nested Ranges Check',
  source: restCredit(1138, 'Nested Ranges Check', [
    page('TakeUForward practice page: "Nested Ranges Check"', 'https://takeuforward.org/practice/dsa/nested-ranges-check'),
    page('CSES Problem Set: "Nested Ranges Check" (same task)', 'https://cses.fi/problemset/task/2168'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1138'],
  fields: [
    { name: 'ranges', label: 'Ranges', hint: 'One range per line (or separated by ;) as "start end", e.g. "2 7". Whole numbers 1 to 100, start < end, all different. 1 to 8 ranges.' },
  ],
  limits: '1–8 ranges; 1 ≤ start < end ≤ 100; no range repeated. (The original allows 200,000 ranges with ends up to 10^9.)',
  parse: (raw) => parseRanges(raw['ranges']),
  oracle({ ranges }) {
    const xs = [...new Set(ranges.map((r) => r[0] ?? 0))].sort((a, b) => a - b);
    const ys = [...new Set(ranges.map((r) => r[1] ?? 0))].sort((a, b) => a - b);
    const grid = Array.from({ length: xs.length + 1 }, () => new Array<number>(ys.length + 1).fill(0));
    for (const [s, e] of ranges) {
      const row = grid[xs.indexOf(s ?? 0) + 1];
      if (row !== undefined) row[ys.indexOf(e ?? 0) + 1] = 1;
    }
    const pre = Array.from({ length: xs.length + 1 }, () => new Array<number>(ys.length + 1).fill(0));
    for (let a = 1; a <= xs.length; a++) {
      for (let b = 1; b <= ys.length; b++) {
        pre[a]![b] = (grid[a]?.[b] ?? 0) + (pre[a - 1]?.[b] ?? 0) + (pre[a]?.[b - 1] ?? 0) - (pre[a - 1]?.[b - 1] ?? 0);
      }
    }
    const box = (a1: number, a2: number, b1: number, b2: number): number => {
      if (a1 > a2 || b1 > b2) return 0;
      const P = (a: number, b: number): number => pre[a]?.[b] ?? 0;
      return P(a2, b2) - P(a1 - 1, b2) - P(a2, b1 - 1) + P(a1 - 1, b1 - 1);
    };
    const holds: number[] = [];
    const within: number[] = [];
    for (const [s, e] of ranges) {
      const a = xs.indexOf(s ?? 0) + 1;
      const b = ys.indexOf(e ?? 0) + 1;
      holds.push(box(a, xs.length, 1, b) > 1 ? 1 : 0);
      within.push(box(1, a, b, ys.length) > 1 ? 1 : 0);
    }
    return [holds, within];
  },
  format: (o) => JSON.stringify(o),
  pic: (v, input) => picture(v, input, null),
  brute: {
    name: 'Compare every ordered pair',
    idea: 'For every pair (i, j) of different ranges, test whether i holds j: i starts no later and ends no earlier. If so, mark "i contains another" and "j is inside another". n ranges give n(n - 1) tests.',
    watch: ['n', 'contains', 'inside', 'i', 'j'],
    pic: (v, input) => picture(v, input, null),
    listing: `function solve({ ranges }) {
  const n = ranges.length;
  const contains = new Array(n).fill(0);
  const inside = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && ranges[i][0] <= ranges[j][0] && ranges[j][1] <= ranges[i][1]) {
        contains[i] = 1;
        inside[j] = 1;
      }
    }
  }
  return [contains, inside];
}`,
    notes: [
      header,
      N(2, 'Stores the number of ranges in n.', 'Both answer rows have one flag per range.', 'ranges.length, read once.', 'Reading ranges.length in every loop bound works but repeats itself.', 'Naming a size used several times.'),
      N(3, 'Creates the first answer row, all 0: "holds another range".', 'A range only gets a 1 once a range inside it is found.', 'new Array(n).fill(0) gives n zeros.', 'Booleans would read well but the output wants 0 and 1.', 'Flag arrays that start false and are switched on.'),
      N(4, 'Creates the second answer row, all 0: "sits inside another range".', 'A range only gets a 1 once a range around it is found.', 'Another n zeros.', 'A Set of indices would also work, but the output is an array in input order.', 'Flag arrays that start false and are switched on.'),
      N(5, 'Picks the possible outer range i.', 'Every range may be the one that holds another.', 'i runs over every index.', 'Sorting first lets a scan skip most pairs; this version does not.', 'The outer loop of an all-pairs check.'),
      N(6, 'Picks the possible inner range j.', 'Containment is not symmetric, so both orders of each pair are tested.', 'j runs over every index, including i, which the next line skips.', 'Starting j at i + 1 would need two tests per pair, one each way.', 'Enumerating ordered pairs.'),
      N(7, 'Checks that j is a different range and lies inside i.', 'i holds j when i starts at or before j and ends at or after j.', 'i !== j stops a range from holding itself; the two comparisons test the ends.', 'Strict < would miss ranges that share an end, which do count.', 'Testing one interval inside another.'),
      N(8, 'Marks i as holding another range.', 'One inner range is enough for a 1.', 'contains[i] becomes 1 (setting it again later changes nothing).', 'Breaking out here would skip marking other inner ranges as inside.', 'Switching a flag on.'),
      N(9, 'Marks j as sitting inside another range.', 'One outer range is enough for a 1.', 'inside[j] becomes 1.', 'Waiting for a separate pass would repeat the same comparisons.', 'Recording both sides of a relation at once.'),
      N(13, 'Returns the two rows.', 'Every ordered pair has been tested, so both rows are final.', 'An array holding contains then inside.', 'Returning an object with named fields reads better but the expected output is a 2 by n array.', 'The end of an exhaustive pairwise check.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'The two loops test n · n ordered pairs; the two flag rows hold n entries each.' },
  },
  optimal: {
    name: 'Sort by start, longer first, then sweep both ways',
    idea: 'Order the ranges by start ascending, and for equal starts by end descending. Then every range that could hold range x comes before it, and every range x could hold comes after it. A left-to-right sweep with the largest end seen answers "inside"; a right-to-left sweep with the smallest end seen answers "holds".',
    watch: ['n', 'order', 'contains', 'inside', 'maxEnd', 'minEnd', 'k', 'i'],
    pic: (v, input) => picture(v, input, typeof v['minEnd'] === 'number' ? 'minEnd' : 'maxEnd'),
    listing: `function solve({ ranges }) {
  const n = ranges.length;
  const order = ranges.map((_, i) => i);
  order.sort((a, b) => ranges[a][0] - ranges[b][0] || ranges[b][1] - ranges[a][1]);
  const contains = new Array(n).fill(0);
  const inside = new Array(n).fill(0);
  let maxEnd = 0;
  for (const i of order) {
    if (ranges[i][1] <= maxEnd) {
      inside[i] = 1;
    }
    maxEnd = Math.max(maxEnd, ranges[i][1]);
  }
  let minEnd = 1000000001;
  for (let k = n - 1; k >= 0; k--) {
    const i = order[k];
    if (ranges[i][1] >= minEnd) {
      contains[i] = 1;
    }
    minEnd = Math.min(minEnd, ranges[i][1]);
  }
  return [contains, inside];
}`,
    notes: [
      header,
      N(2, 'Stores the number of ranges in n.', 'The flag rows and the backward sweep need it.', 'ranges.length, read once.', 'Using ranges.length each time works but reads worse.', 'Naming a size used several times.'),
      N(3, 'Lists the indices 0..n-1 in order.', 'Sorting indices keeps each range\'s original position, which the answer is written in.', 'map turns each range into its own index.', 'Sorting copies of the ranges would lose their positions unless the index is stored with them.', 'Sorting by key while keeping original positions (argsort).'),
      N(4, 'Sorts the indices by start, and by end from largest to smallest when starts tie.', 'With this order, any range holding x comes before x, and any range x holds comes after x.', 'The comparator subtracts starts; if they are equal (0), || falls through to the reversed end comparison.', 'Sorting ends ascending on ties would put [2, 5] before [2, 8], breaking the "outer comes first" rule.', 'Tie-breaking a sort so a sweep sees containers before their contents.'),
      N(5, 'Creates the "holds another range" row, all 0.', 'The backward sweep switches entries on.', 'new Array(n).fill(0): n zeros.', 'Booleans would need converting to 0/1 at the end.', 'Flag arrays that start off.'),
      N(6, 'Creates the "sits inside another range" row, all 0.', 'The forward sweep switches entries on.', 'new Array(n).fill(0): n zeros.', 'A Set of indices would need turning into an array at the end.', 'Flag arrays that start off.'),
      N(7, 'Starts the largest end seen so far at 0.', 'Every real end is at least 2, so the first range is never marked inside.', 'maxEnd will hold the furthest end among ranges already passed.', 'Starting at -Infinity also works but prints badly in the variable panel.', 'A running maximum with a safe starting value.'),
      N(8, 'Walks the ranges in sorted order.', 'Every range before x in this order starts no later than x does.', 'for...of over the sorted index list; i is an original index.', 'An index loop over order works the same.', 'A forward sweep over sorted items.'),
      N(9, 'Checks whether some earlier range ends at or after this one\'s end.', 'An earlier range starts no later; if it also ends no earlier, it holds this one.', 'Comparing this end with maxEnd answers that for all earlier ranges at once.', 'Checking each earlier range separately is the O(n²) brute force.', 'Answering "does any earlier item beat me" with a running maximum.'),
      N(10, 'Marks this range as inside another.', 'The range that set maxEnd holds it.', 'inside[i] becomes 1 at the range\'s original position.', 'Writing at the sorted position k would scramble the answer order.', 'Recording a result at an item\'s original index.'),
      N(12, 'Updates the largest end seen.', 'Later ranges must be compared with this range too.', 'Math.max of maxEnd and this end.', 'Updating before the check would compare the range with itself.', 'Maintaining a running maximum after using it.'),
      N(14, 'Starts the smallest end seen from the right just above any allowed end.', 'No real range ends at 1,000,000,001, so the last range is never marked as holding.', 'minEnd will hold the nearest end among ranges after this one.', 'Infinity also works but shows up as null in the variable panel.', 'A running minimum with a safe starting value.'),
      N(15, 'Walks the sorted order backwards.', 'Every range after x in this order starts no earlier than x does.', 'k counts down from the last sorted position.', 'Sorting a second time the other way round would be slower and longer.', 'A backward sweep over sorted items.'),
      N(16, 'Looks up the original index at sorted position k.', 'The flags are written by original index.', 'order[k] holds that original index.', 'Keeping a parallel sorted copy of the ranges would also need the index.', 'Translating a sorted position into an original index.'),
      N(17, 'Checks whether some later range ends at or before this one\'s end.', 'A later range starts no earlier; if it also ends no later, this range holds it.', 'Comparing with minEnd answers that for all later ranges at once.', 'Testing each later range separately costs O(n) per range.', 'Answering "does any later item fit inside me" with a running minimum.'),
      N(18, 'Marks this range as holding another.', 'The range that set minEnd lies inside it.', 'contains[i] becomes 1.', 'Writing at position k instead of i would put the flag on the wrong range.', 'Recording a result at an item\'s original index.'),
      N(20, 'Updates the smallest end seen from the right.', 'Earlier ranges in the order must be compared with this one too.', 'Math.min of minEnd and this end.', 'Updating first would let a range hold itself.', 'Maintaining a running minimum after using it.'),
      N(22, 'Returns the two rows.', 'Both sweeps are finished, so every flag is final.', 'An array of contains then inside, both in input order.', 'Returning them in the other order would swap the meaning of the two rows.', 'Returning results in the original order after sorting.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the indices costs O(n log n); the two sweeps are O(n) each; the order and the flag rows take O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list of different closed ranges [start, end] of whole numbers. A range A holds a range B when A starts at or before B and ends at or after B. For each range, in the given order, report two things: does it hold at least one other range, and does at least one other range hold it?',
    inputFormat: 'ranges: one range per line as "start end", with start < end. No range appears twice.',
    outputFormat: 'Two rows of 0/1 flags, written as [[...], [...]]: the first row says "holds another range", the second says "is held by another range", both in input order.',
    intuition: 'Sort by start; on ties put the longer range first. Now anything that can hold x is before x, and anything x can hold is after x. So "is x held?" is "did anything before x end at or after x\'s end?", a running maximum; "does x hold something?" is "does anything after x end at or before x\'s end?", a running minimum from the right.',
    bruteForce: 'Test all n(n - 1) ordered pairs: O(n²) time, O(n) for the answer.',
    optimal: 'Sort indices by (start up, end down), then one forward sweep with a running maximum end and one backward sweep with a running minimum end: O(n log n) time, O(n) memory.',
    edgeCases: ['A single range: it neither holds nor sits inside anything, so both flags are 0.', 'Ranges sharing a start: the longer one holds the shorter, which is why ties sort by end descending.', 'Ranges sharing an end also nest (both ends are inclusive).', 'Ends up to 10^9: compare values directly; adding them could overflow 32-bit integers.'],
    mistakes: ['Sorting ties by end ascending, which lets the shorter range come first and be missed.', 'Writing flags at the sorted position instead of the original index.', 'Using strict < and > and so missing ranges that share an endpoint.', 'Letting a range hold itself by updating the running value before checking.'],
    hints: ['If the ranges were sorted by start, where in the list could a range holding x appear?', 'For the ranges before x, which single number tells you whether any of them reaches past x\'s end?'],
    interview: 'Clarify that ends are inclusive and ranges are distinct. Give the O(n²) check, then the sort with the reversed tie-break and the two sweeps. Counting how many ranges each one holds is the harder follow-up: it needs a Fenwick tree over compressed ends.',
  },
  examples: [
    { name: 'Mixed nesting', raw: { ranges: '2 9; 3 5; 5 9; 1 4' }, why: '[2, 9] holds two ranges, one of which shares its end; [1, 4] overlaps but nests with nothing.' },
    { name: 'Shared start', raw: { ranges: '4 6; 4 10; 7 10' }, why: 'Two ranges start at 4; the tie-break must put [4, 10] first so [4, 6] is seen as inside it.' },
    { name: 'One range', raw: { ranges: '5 7' }, why: 'The smallest case: nothing to compare with, both flags 0.' },
    { name: 'No nesting at all', raw: { ranges: '1 3; 4 6; 2 5' }, why: 'Ranges overlap but none fits inside another, so both rows stay 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_RANGES);
    const span = rand() < 0.6 ? 12 : 100;
    const seen = new Set<string>();
    const parts: string[] = [];
    for (let k = 0; k < n * 3 && parts.length < n; k++) {
      const a = randInt(rand, 1, span - 1);
      const b = randInt(rand, a + 1, span);
      const key = `${String(a)} ${String(b)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      parts.push(key);
    }
    return { ranges: parts.join('; ') };
  },
});
