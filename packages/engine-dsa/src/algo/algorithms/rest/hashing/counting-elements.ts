import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const MAX_LEN = 10;
const HI = 1000;

const header = solveNote(
  'returns how many entries x of arr have x + 1 somewhere in arr too, counting repeated entries separately',
  'arr',
  'A plain function fits: one list goes in and one number comes out.',
  'Checking for a successor: consecutive ids, a next version number, a following day in a log.',
);

export const countingElements = problem<In, number>({
  id: 'counting-elements',
  title: 'Counting Elements',
  source: restCredit(518, 'Counting Elements', [
    tufPage('counting-elements', 'Counting Elements'),
    doocs(1426, 'Counting Elements'),
    leetcode('counting-elements', 1426, 'Counting Elements'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0518'],
  fields: [{ name: 'arr', label: 'Numbers', hint: `1 to ${S(MAX_LEN)} whole numbers from 0 to ${S(HI)}, separated by commas.` }],
  limits: `1–${S(MAX_LEN)} numbers, each 0–${S(HI)}. (The original allows 1,000 numbers; ten keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 1, max: MAX_LEN, lo: 0, hi: HI });
    if (!a.ok) return a;
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    return arr.filter((x) => arr.includes(x + 1)).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.arr.length ? v['i'] : null;
    if (v['present'] instanceof Set) {
      const present = v['present'] as Set<number>;
      const rows = [...present].map((x) => [S(x), 'present'] as const);
      const want = i === null ? null : (input.arr[i] ?? 0) + 1;
      return hashViz(input.arr, [...rows, ['count', S(v['count'] ?? 0)] as const], i, want === null ? null : S(want), want === null ? null : present.has(want));
    }
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] < input.arr.length) marks['j'] = v['j'];
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Search the list for each successor',
    idea: 'For every entry x, walk the whole list looking for the value x + 1. If it is found, count x and stop that search. Each entry may cost a full pass, so the work grows with the square of the length.',
    watch: ['count', 'i', 'j'],
    listing: `function solve({ arr }) {
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    for (let j = 0; j < arr.length; j++) {
      if (arr[j] === arr[i] + 1) {
        count++;
        break;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of entries with a successor at 0.', 'Each entry that finds its x + 1 adds one.', 'A plain counter, raised at most once per entry.', 'Collecting the entries in a list would show which ones qualified.', 'Counting items that pass a test.'),
      N(3, 'Picks the entry at position i to test.', 'Every entry, repeats included, is counted on its own.', 'i runs over every index from 0 to the last.', 'Testing only distinct values would undercount repeated entries.', 'The outer loop of a search per item.'),
      N(4, 'Walks the whole list with j looking for the successor.', 'x + 1 may sit before or after x.', 'j runs from 0 to the last index.', 'Sorting first would let a binary search replace this loop.', 'A linear search inside a loop.'),
      N(5, 'Checks whether the entry at j is exactly one more than the entry at i.', 'Finding x + 1 anywhere is what makes x count.', 'One addition and a strict equality test.', 'Searching with arr.includes hides the same loop inside a call.', 'Testing a candidate match.'),
      N(6, 'Counts the entry at i.', 'Its successor exists in the list.', 'The ++ operator raises count by one.', 'Counting j matches instead would count x twice when x + 1 repeats.', 'Tallying a confirmed item.'),
      N(7, 'Stops searching for this entry.', 'One successor is enough; a second copy of x + 1 must not count x again.', 'break leaves the inner loop only.', 'A found flag checked in the loop condition works too.', 'Ending a search at the first hit.'),
      N(11, 'Returns how many entries had a successor.', 'Every entry has been tested.', 'count holds one per qualifying entry.', 'Returning the entries themselves is a different question.', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n entries may scan all n entries; only a counter is kept.' },
  },
  optimal: {
    name: 'Put every value in a set, then look up x + 1',
    idea: 'Load all values into a set once. Then for each entry x a single constant-time lookup says whether x + 1 is present. Repeated entries are still visited one by one, so each copy is counted.',
    watch: ['present', 'count', 'i'],
    listing: `function solve({ arr }) {
  const present = new Set(arr);
  let count = 0;
  for (let i = 0; i < arr.length; i++) {
    if (present.has(arr[i] + 1)) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Builds a set of every value in arr.', 'A set answers "is this value here?" in constant time.', 'new Set(arr) adds each value once; repeats collapse into one entry.', 'A boolean array of size 1002 indexed by value also works for these limits.', 'Preparing fast membership tests.'),
      N(3, 'Starts the count at 0.', 'Each entry whose successor is present adds one.', 'A plain counter.', 'filter(...).length gives the same in one line but hides the steps.', 'Counting items that pass a test.'),
      N(4, 'Walks over every entry of arr, repeats included.', 'Repeated entries each count on their own, so the list (not the set) is walked.', 'i runs from 0 to the last index.', 'Walking the set would count each value only once.', 'A single pass over the input.'),
      N(5, 'Checks whether x + 1 is in the set.', 'That is exactly the condition for x to count.', 'One addition and one constant-time lookup.', 'A sorted copy with binary search costs O(log n) per lookup.', 'Answering a membership question.'),
      N(6, 'Counts this entry.', 'Its successor is present.', 'The ++ operator raises count by one.', 'Adding the entry to a result list would show which ones counted.', 'Tallying a confirmed item.'),
      N(9, 'Returns how many entries had a successor.', 'Every entry was looked up once.', 'count holds one per qualifying entry.', 'Returning early is impossible: any entry may still count.', 'The end of a one-pass scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building the set and the pass each take n constant-time steps; the set may hold n values.' },
  },
  teaching: {
    statement: 'Given a list of non-negative whole numbers, count the entries x for which the number x + 1 also appears somewhere in the list. If a value appears several times, each copy is counted separately.',
    inputFormat: 'arr: a list of 1 or more whole numbers, each from 0 to 1000.',
    outputFormat: 'One number: how many entries of arr have their successor x + 1 in arr.',
    intuition: 'The question for every entry is the same: "is x + 1 here?" Answering it by searching the list each time is slow; a set answers it instantly once it is built.',
    bruteForce: 'For each entry, search the whole list for x + 1: O(n²) time, O(1) memory.',
    optimal: 'Put the values in a set, then make one pass doing a set lookup per entry: O(n) time, O(n) memory.',
    edgeCases: ['A single number → it cannot have a successor: 0.', 'Repeated x with one x + 1 → every copy of x counts.', 'Repeated x + 1 → x still counts only once per copy of x.', '0 counts when 1 is present.'],
    mistakes: ['Walking the set instead of the list, which loses the repeated copies.', 'Counting every copy of x + 1 found, so one x is counted several times.', 'Looking for x - 1 instead of x + 1.'],
    hints: ['What single question do you ask about each entry?', 'Which data structure answers "is this value present?" in constant time?'],
    interview: 'Confirm that repeated entries count separately. The brute-force search is fine to state; the set lookup is the expected answer, and a counting array works for small value ranges.',
  },
  examples: [
    { name: 'Two entries qualify', raw: { arr: '4, 5, 5, 9, 3' }, why: '4 has 5 and 3 has 4; 5 and 9 have no successor, so the count is 2.' },
    { name: 'Repeats count separately', raw: { arr: '2, 2, 3, 7, 7, 8' }, why: 'Both 2s see 3 and both 7s see 8, so the count is 4.' },
    { name: 'Zero and a repeated successor', raw: { arr: '0, 1, 1, 2' }, why: '0 sees 1, both 1s see 2, and 2 has no 3: the count is 3.' },
    { name: 'A single number', raw: { arr: '6' }, why: 'The smallest input: nothing can follow 6, so the count is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const hi = rand() < 0.6 ? 8 : HI;
    return { arr: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
});
