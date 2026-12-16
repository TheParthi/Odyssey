import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly arr: number[];
}

const header = solveNote(
  'returns the list with its first half in increasing order and its second half in decreasing order',
  'arr',
  'A plain function fits: one list in, one rearranged list out.',
  'Building "rise then fall" (bitonic) layouts, a common set-up step for bitonic sorting and display ordering.',
);

export const rearrangeArrayInIncreasingDecreasingOrder = problem<In, number[]>({
  id: 'rearrange-array-in-increasing-decreasing-order',
  title: 'Rearrange Array in Increasing-Decreasing Order',
  source: restCredit(933, 'Rearrange Array in Increasing-Decreasing Order', [
    tufPage('rearrange-array-in-increasing-decreasing-order', 'Rearrange Array in Increasing-Decreasing Order'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0933'],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'An even count (2 to 12) of whole numbers from 1 to 99, separated by commas.' }],
  limits: '2–12 numbers (an even count), each 1–99. (The original allows up to 100,000 numbers, each up to 10^6.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['arr'], 'arr', { min: 2, max: 12, lo: 1, hi: 99 });
    if (!a.ok) return a;
    if (a.input.length % 2 !== 0) return err('arr', `${String(a.input.length)} numbers is odd; the list must have an even count so it splits into two equal halves.`);
    return { ok: true, input: { arr: a.input } };
  },
  oracle({ arr }) {
    const h = arr.length / 2;
    const first = arr.slice(0, h);
    const second = arr.slice(h);
    const out: number[] = [];
    while (first.length > 0) {
      const m = Math.min(...first);
      out.push(m);
      first.splice(first.indexOf(m), 1);
    }
    while (second.length > 0) {
      const m = Math.max(...second);
      out.push(m);
      second.splice(second.indexOf(m), 1);
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const h = input.arr.length / 2;
    if (Array.isArray(v['a'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < input.arr.length) marks['i'] = v['i'];
      if (typeof v['j'] === 'number' && v['j'] < input.arr.length) marks['j'] = v['j'];
      const i = typeof v['i'] === 'number' ? v['i'] : 0;
      return arrayViz(v['a'] as number[], { marks, highlight: Object.values(marks), range: i < h ? [0, h - 1] : [h, input.arr.length - 1] });
    }
    if (Array.isArray(v['left']) && Array.isArray(v['right'])) {
      return arrayViz([...(v['left'] as number[]), ...(v['right'] as number[])], { range: [0, h - 1] });
    }
    if (Array.isArray(v['left'])) return arrayViz([...(v['left'] as number[]), ...input.arr.slice(h)], { range: [0, h - 1] });
    return arrayViz(input.arr, { range: [0, h - 1] });
  },
  brute: {
    name: 'Exchange sort inside each half',
    idea: 'Sort each half by hand: for every position, compare it with each later position of the same half and swap whenever the later value should come first (smaller in the first half, larger in the second). No library sort, but about n²/4 comparisons.',
    watch: ['h', 'i', 'j', 't', 'a'],
    listing: `function solve({ arr }) {
  const a = arr.slice();
  const h = a.length / 2;
  let i = 0;
  let j = 0;
  let t = 0;
  for (i = 0; i < a.length; i++) {
    for (j = i + 1; j < (i < h ? h : a.length); j++) {
      if ((i < h && a[j] < a[i]) || (i >= h && a[j] > a[i])) {
        t = a[i];
        a[i] = a[j];
        a[j] = t;
      }
    }
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Copies the input into a, which will be rearranged.', 'Swapping in place on a copy leaves the caller\'s list unchanged.', 'slice() with no arguments copies the whole list.', 'Working on arr directly is fine when the input may be changed.', 'Protecting input before in-place work.'),
      N(3, 'Finds h, the size of each half.', 'The length is even, so both halves have exactly h numbers.', 'Positions 0..h-1 are the first half, h..n-1 the second.', 'Math.floor is not needed: an even length divides exactly.', 'Splitting a list into two equal parts.'),
      N(4, 'Declares i, the position being settled.', 'Declared up front so the panel shows it throughout.', 'The outer loop sets it.', 'A let in the for header would hide it before the loop.', 'Setting up loop counters.'),
      N(5, 'Declares j, a later position compared with i.', 'The inner loop moves it.', 'The inner loop sets it.', 'Same reason as i.', 'Setting up loop counters.'),
      N(6, 'Declares t, the temporary used for swaps.', 'Swapping two cells needs one value parked somewhere.', 'It holds a[i] for the moment of the swap.', 'Destructuring [a[i], a[j]] = [a[j], a[i]] does the same in one line.', 'The three-step swap.'),
      N(7, 'Settles each position in turn.', 'When position i is settled it holds the value that belongs there for its half.', 'i runs over every position of the list.', 'Two separate loops, one per half, would be equally correct.', 'The outer loop of an exchange sort.'),
      N(8, 'Compares i with every later position in the same half.', 'Values never move across the middle: each half is sorted on its own.', 'The bound is h in the first half and the list end in the second.', 'Running j to the list end for the first half would mix the halves.', 'The inner loop of an exchange sort.'),
      N(9, 'Checks whether a[j] should come before a[i].', 'The first half wants smaller values first, the second half larger values first.', 'One test per half, joined with ||.', 'Sorting both halves increasing and reversing the second also works.', 'The order test of a sort with two directions.'),
      N(10, 'Parks a[i] in t.', 'a[i] is about to be overwritten.', 'A plain copy of the number.', 'Skipping t would lose the old a[i].', 'First step of a swap.'),
      N(11, 'Moves the better value into position i.', 'Position i should hold the smallest (or largest) value seen so far in its half.', 'a[i] takes a[j].', 'Recording the best index and swapping once per i is selection sort, with fewer swaps.', 'Second step of a swap.'),
      N(12, 'Puts the parked value into position j.', 'Nothing is lost: the old a[i] moves to j.', 'a[j] takes the parked value t.', 'Without this the list would contain a[j] twice.', 'Last step of a swap.'),
      N(16, 'Returns the rearranged list.', 'Every position of both halves has been settled.', 'a holds the first half rising and the second half falling.', 'Returning arr would give back the unsorted input.', 'The end of an in-place sort.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each half of n/2 numbers makes about (n/2)²/2 comparisons. The copy takes O(n) memory (O(1) if the input may be changed).' },
  },
  optimal: {
    name: 'Sort each half with the library sort',
    idea: 'Cut the list into its two halves, sort the first ascending and the second descending with an O(n log n) sort, and join them. The halves are independent, so two ordinary sorts with opposite comparators are all it takes.',
    watch: ['h', 'left', 'right'],
    listing: `function solve({ arr }) {
  const h = arr.length / 2;
  const left = arr.slice(0, h).sort((x, y) => x - y);
  const right = arr.slice(h).sort((x, y) => y - x);
  return left.concat(right);
}`,
    notes: [
      header,
      N(2, 'Finds h, the size of each half.', 'The length is even, so the halves are equal.', 'Positions 0..h-1 and h..n-1.', 'Math.floor would matter only for odd lengths, which the problem rules out.', 'Splitting a list into two equal parts.'),
      N(3, 'Sorts the first half in increasing order.', 'The first half must rise from left to right.', 'slice(0, h) copies it; the comparator x - y puts smaller numbers first.', 'The default sort compares numbers as text (10 before 9), so a comparator is required.', 'Sorting part of a list on its own.'),
      N(4, 'Sorts the second half in decreasing order.', 'The second half must fall from left to right.', 'slice(h) copies it; y - x puts larger numbers first.', 'Sorting increasing and calling reverse() costs one more pass for the same result.', 'Sorting with a reversed comparator.'),
      N(5, 'Joins the two sorted halves and returns them.', 'The answer is the rising half followed by the falling half.', 'concat builds a new list without touching either half.', 'Writing the halves back into arr in place saves the new list\'s memory.', 'Assembling a result from independent parts.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Two sorts of n/2 numbers each cost O(n log n) together; the half copies and the joined result take O(n) memory.' },
  },
  teaching: {
    statement: 'You get a list with an even number of whole numbers. Split it into its first half and its second half (by position). Sort the first half from smallest to largest and the second half from largest to smallest, keep each half in its own place, and return the whole list.',
    inputFormat: 'arr: an even count of whole numbers, separated by commas.',
    outputFormat: 'The rearranged list: first half increasing, second half decreasing, comma-separated.',
    intuition: 'Nothing ever crosses the middle: the halves are chosen by position, not by value. So the task is two independent sorts with opposite directions, then putting them side by side.',
    bruteForce: 'Exchange sort inside each half, swapping whenever a later value should come first: O(n²) time.',
    optimal: 'Sort the first half ascending and the second half descending with a library sort, then join: O(n log n) time, O(n) memory.',
    edgeCases: ['Two numbers → each half has one number, so the list comes back unchanged.', 'Repeated values stay next to each other within their half.', 'An already rising-then-falling list comes back unchanged.', 'The largest value may sit in the first half; it stays there, at that half\'s end.'],
    mistakes: ['Splitting by value (smallest half first) instead of by position.', 'Sorting numbers with the default sort, which compares them as text.', 'Sorting the whole list and then reversing the second half, which moves values across the middle.'],
    hints: ['Do any values move from one half to the other?', 'Once the halves are separate, what does each half need on its own?'],
    interview: 'Confirm that the halves are by position and the length is even. Then two sorts with opposite comparators; mention the comparator pitfall in JavaScript and that writing back in place avoids the extra list.',
  },
  examples: [
    { name: 'Eight mixed numbers', raw: { arr: '8, 3, 5, 1, 9, 2, 7, 4' }, why: 'Both halves are scrambled; the first becomes 1, 3, 5, 8 and the second 9, 7, 4, 2.' },
    { name: 'Smallest list', raw: { arr: '6, 2' }, why: 'Each half has a single number, so nothing moves.' },
    { name: 'Repeated values', raw: { arr: '4, 4, 1, 3, 3, 9' }, why: 'Duplicates in both halves must stay inside their own half.' },
    { name: 'Already arranged', raw: { arr: '1, 2, 9, 5' }, why: 'No swap is ever needed; the answer equals the input.' },
  ],
  generate(rand) {
    const n = 2 * randInt(rand, 1, 6);
    const hi = rand() < 0.4 ? 6 : 99;
    return { arr: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
