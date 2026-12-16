import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, intList, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the values of arr with every repeat dropped, each value kept where it first appeared',
  'arr',
  'A plain function is enough; the answer is a new array, so the input is never edited.',
  'Cleaning a list of ids, tags or readings where only the first sighting of each value matters.',
);

function picture(v: Vars, input: In): Viz {
  const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
  const table = out.map((x, k) => [S(x), `kept, position ${S(k)}`] as const);
  const i = typeof v['i'] === 'number' && v['i'] < input.arr.length ? v['i'] : null;
  const hot = i === null ? null : S(input.arr[i]);
  const set = v['seen'];
  const found = i === null ? null : set instanceof Set ? set.has(input.arr[i]) : typeof set === 'boolean' ? set : null;
  return hashViz(input.arr, table, i, hot, found);
}

export const removeDuplicatesFromUnsortedArray = problem<In, number[]>({
  id: 'remove-duplicates-from-unsorted-array',
  title: 'Remove Duplicates from Unsorted Array',
  source: restCredit(1000, 'Remove Duplicates from Unsorted Array', [
    tufPage('remove-duplicates-from-unsorted-array', 'Remove Duplicates from Unsorted Array'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1000'],
  fields: [{ name: 'arr', label: 'Numbers', hint: '1 to 10 whole numbers from 0 to 20, separated by commas. Repeats are welcome.' }],
  limits: '1–10 numbers, each 0–20. (The original allows up to 10⁶ numbers, each up to 10⁵; ten small values keep every lookup visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    return arr.filter((x, k) => arr.indexOf(x) === k);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: picture,
  brute: {
    name: 'Search the answer so far for each value',
    idea: 'Walk the array; for each value, scan the values already kept to see whether it is there. Keep it only if the scan finds nothing. Simple, but each scan can cost up to n checks, so the total is about n².',
    watch: ['i', 'j', 'seen', 'out'],
    listing: `function solve({ arr }) {
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    let seen = false;
    for (let j = 0; j < out.length; j++) {
      if (out[j] === arr[i]) {
        seen = true;
        break;
      }
    }
    if (!seen) {
      out.push(arr[i]);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list out, empty.', 'Kept values go here in the order they are first met.', 'A new array, so arr itself is left alone.', 'Editing arr in place would need shifting and a write index.', 'Building a filtered copy of a list.'),
      N(3, 'Visits each position i of arr from left to right.', 'Left to right is what makes the first copy of a value the one that is kept.', 'i runs from 0 to the last index.', 'Walking right to left would keep the last copy instead.', 'One pass over the input, deciding each item.'),
      N(4, 'Assumes, for now, that arr[i] has not been kept yet.', 'The scan below may prove otherwise; until then the value is new.', 'A boolean flag starts false for every i.', 'out.includes(arr[i]) would hide the scan inside one call.', 'A flag set by a search loop.'),
      N(5, 'Scans every value already in out.', 'Only a full scan can say the value is absent.', 'j runs over the indices of out.', 'Scanning arr[0..i-1] instead would also work but repeats duplicates.', 'Linear search in a small list.'),
      N(6, 'Checks whether this kept value equals arr[i].', 'A match means arr[i] is a repeat and must be dropped.', 'Strict equality between two numbers.', 'Comparing with == would also work for numbers but invites type surprises.', 'The test inside a linear search.'),
      N(7, 'Marks arr[i] as already kept.', 'The decision after the scan needs to know a match was found.', 'The flag flips to true.', 'Returning early is not possible here because the outer loop must continue.', 'Recording a search hit.'),
      N(8, 'Stops the scan at the first match.', 'One match is enough; the rest of out cannot change the answer.', 'break leaves only the inner loop.', 'Letting the scan finish gives the same answer with more work.', 'Ending a search once it succeeds.'),
      N(11, 'Checks whether the scan found no match.', 'Only values not seen before are kept.', '!seen is true when the flag stayed false.', 'Testing seen === false reads the same.', 'Acting on the outcome of a search.'),
      N(12, 'Keeps arr[i] by adding it to out.', 'This is its first appearance, so it belongs in the answer.', 'push appends at the end, which keeps first-appearance order.', 'Inserting in sorted position would change the required order.', 'Appending to a result list.'),
      N(15, 'Returns the list of kept values.', 'Every position has been decided, so out is complete.', 'out holds each distinct value once, in first-appearance order.', 'Returning its length instead is a different variant of the problem.', 'Ending a filtering pass.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n values the inner scan may read every kept value, up to n of them; out can hold n values.' },
  },
  optimal: {
    name: 'One pass with a set of seen values',
    idea: 'Keep a set of the values met so far. For each value in order: if the set already has it, skip it; otherwise add it to the set and to the answer. A set answers "seen before?" in constant time on average, so the whole pass is linear.',
    watch: ['i', 'seen', 'out'],
    listing: `function solve({ arr }) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < arr.length; i++) {
    if (seen.has(arr[i])) {
      continue;
    }
    seen.add(arr[i]);
    out.push(arr[i]);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set, seen, of values met so far.', 'The question for every value is "have I met it before?", which a set answers fast.', 'A Set stores each value once and checks membership in O(1) on average.', 'A boolean array of size 10⁵ + 1 also works because values are small.', 'Any first-occurrence filter.'),
      N(3, 'Starts the answer list out, empty.', 'A set has no promised order for the reader, so the answer keeps its own ordered list.', 'A new array; arr itself is left alone.', 'Returning [...seen] would also keep insertion order in JavaScript, but hides that rule.', 'Building a filtered copy of a list.'),
      N(4, 'Visits each position i of arr from left to right.', 'Left to right makes the first copy of each value the one kept.', 'i runs from 0 to the last index.', 'A for-of loop would hide the index the picture points at.', 'One pass over the input.'),
      N(5, 'Checks whether arr[i] was met before.', 'A value already in the set is a repeat.', 'seen.has looks the value up in the set.', 'Scanning out instead is the brute force, O(n) per check.', 'Membership tests with a hash set.'),
      N(6, 'Skips this repeat and moves to the next position.', 'Its first copy is already in the answer.', 'continue jumps to the next pass of the loop.', 'An if / else around the two lines below would do the same.', 'Dropping items that fail a filter.'),
      N(8, 'Remembers arr[i] in the set.', 'Later copies of this value must be recognised as repeats.', 'add inserts the value; the set ignores a second insert anyway.', 'A Map of counts would also work if the counts were needed.', 'Marking an item as seen.'),
      N(9, 'Keeps arr[i] by adding it to out.', 'This is the first time the value appears, so it belongs in the answer.', 'push appends, which keeps first-appearance order.', 'Writing into arr at a write index would do it in place.', 'Appending to a result list.'),
      N(11, 'Returns the list of kept values.', 'Every position has been decided, so out is complete.', 'out holds each distinct value once, in first-appearance order.', 'Returning the set would lose the guarantee about order for other languages.', 'Ending a filtering pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n values costs one set lookup and at most one insert, both O(1) on average; the set and out hold up to n values.' },
  },
  teaching: {
    statement: 'You get a list of whole numbers in no particular order, possibly with repeats. Return a new list in which each distinct value appears exactly once, at the place of its first appearance; later copies are dropped and the order of the survivors is unchanged.',
    inputFormat: 'arr: a list of whole numbers (0 or more, repeats allowed).',
    outputFormat: 'The kept values in first-appearance order, in square brackets.',
    intuition: 'Reading left to right, a value should be kept exactly when it is being met for the first time. So the only question per value is "have I met it before?" — and a set remembers that for you.',
    bruteForce: 'For each value, scan the values kept so far and keep it only if none matches: O(n²) time, O(n) for the answer.',
    optimal: 'Keep a set of seen values; skip a value if the set has it, else add it to the set and the answer: O(n) average time, O(n) memory.',
    edgeCases: ['A single value → it is kept.', 'All values equal → only one survives.', 'No repeats at all → the answer equals the input.', 'Repeats far apart (first and last positions) are still caught.'],
    mistakes: ['Sorting first: duplicates become neighbours, but the original order is lost.', 'Keeping the last copy instead of the first by walking from the right.', 'Removing items from the array while looping over it with the same index, which skips the element after each removal.'],
    hints: ['For each value, what single yes/no question decides whether it is kept?', 'Which structure answers "have I seen this?" without scanning?'],
    interview: 'Ask whether order must be kept (here: yes, first appearance) and whether in-place is required. Give the O(n²) scan, then the set pass; mention a boolean array when values are bounded, as here (≤ 10⁵).',
  },
  examples: [
    { name: 'Repeats scattered', raw: { arr: '4, 2, 4, 7, 2, 9, 7' }, why: 'Each repeat appears after its first copy, so 4, 2 and 7 are kept once: [4, 2, 7, 9].' },
    { name: 'All the same', raw: { arr: '5, 5, 5, 5' }, why: 'Only the first 5 survives.' },
    { name: 'Single value', raw: { arr: '0' }, why: 'The smallest input; 0 is a valid value and is kept.' },
    { name: 'No repeats', raw: { arr: '3, 1, 2' }, why: 'Nothing is dropped, so the answer is the input unchanged.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 4 : 20;
    return { arr: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
