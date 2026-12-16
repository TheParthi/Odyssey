import type { Parsed } from '../../../types.js';
import { N, S, doocs, gridViz, intList, leetcode, page, problem, randInt, solveNote } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly nums1: number[];
  readonly nums2: number[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const header = solveNote(
  'returns every distinct value that appears in both lists',
  'nums1 and nums2',
  'A plain function is enough; the work is a lookup per value.',
  'Finding the customers on two mailing lists, or tags two posts share.',
);

function row(values: ReadonlyArray<number>, at: number | null, width: number): { cells: string[]; tones: Tone[] } {
  const cells = Array.from({ length: width }, (_, k): string => (k < values.length ? S(values[k]) : ''));
  const tones = Array.from({ length: width }, (_, k): Tone => (k === at ? 'on' : 'plain'));
  return { cells, tones };
}

export const intersectionOfTwoArrays = problem<In, number[]>({
  id: 'intersection-of-two-arrays',
  title: 'Intersection of Two Arrays',
  source: xCredit('x007', 'Intersection of Two Arrays', [
    page('TakeUForward article: "Intersection of Two Arrays"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/intersection-of-two-arrays'),
    doocs(349, 'Intersection of Two Arrays'),
    leetcode('intersection-of-two-arrays', 349, 'Intersection of Two Arrays'),
  ]),
  family: 'hashing',
  catalogueIds: ['x007'],
  fields: [
    { name: 'nums1', label: 'First list', hint: 'Whole numbers from 0 to 20, separated by commas. 1 to 10 of them, in any order.' },
    { name: 'nums2', label: 'Second list', hint: 'Whole numbers from 0 to 20, separated by commas. 1 to 10 of them, in any order.' },
  ],
  limits: '1–10 numbers in each list, each 0–20. (The original allows up to 1000 numbers per list, each 0–1000.) The answer is shown in ascending order.',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums1'], 'nums1', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!a.ok) return a;
    const b = intList(raw['nums2'], 'nums2', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!b.ok) return b;
    return { ok: true, input: { nums1: a.input, nums2: b.input } };
  },
  oracle({ nums1, nums2 }) {
    return nums1.filter((x, idx) => nums1.indexOf(x) === idx && nums2.indexOf(x) !== -1);
  },
  format: (o) => `[${[...o].sort((x, y) => x - y).join(', ')}]`,
  pic(v, input) {
    const sorted = Array.isArray(v['a']);
    const first = sorted ? (v['a'] as number[]) : input.nums1;
    const second = Array.isArray(v['b']) ? (v['b'] as number[]) : sorted ? [] : input.nums2;
    const res = Array.isArray(v['res']) ? (v['res'] as number[]) : [];
    const left = v['left'] instanceof Set ? [...(v['left'] as Set<number>)] : null;
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const width = Math.max(1, first.length, second.length, res.length);
    const rows = [row(left ?? first, left === null ? i : null, width), row(second, j, width), row(res, null, width)];
    const labels = [left !== null ? 'set left' : sorted ? 'a (sorted)' : 'nums1', sorted ? 'b (sorted)' : 'nums2', 'res'];
    return gridViz(rows.map((r) => r.cells), { rowLabels: labels, tones: rows.map((r) => r.tones) });
  },
  brute: {
    name: 'Search the second list for each value',
    idea: 'For each value of the first list, scan the whole second list for it. If it is there and not already in the answer, add it. Every pair of positions may be compared, so the work is about n × m.',
    watch: ['res', 'found', 'i', 'j'],
    listing: `function solve({ nums1, nums2 }) {
  const res = [];
  let found = false;
  for (let i = 0; i < nums1.length; i++) {
    found = false;
    for (let j = 0; j < nums2.length; j++) {
      if (nums1[i] === nums2[j]) {
        found = true;
        break;
      }
    }
    if (found && !res.includes(nums1[i])) {
      res.push(nums1[i]);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list res.', 'Common values are collected here as they are found.', 'An empty array literal.', 'A Set would drop repeats automatically; the list keeps the steps visible.', 'Collecting results during a search.'),
      N(3, 'Declares the flag found once, before the loops.', 'Each value of nums1 resets it, so one variable serves all of them.', 'Starts as false.', 'Declaring it inside the loop also works.', 'A yes/no flag for an inner search.'),
      N(4, 'Takes each value of the first list in turn, at index i.', 'Every value of nums1 could be in the answer.', 'i runs over every index of nums1.', 'Looping over nums2 outside instead gives the same set.', 'The outer loop of a pairwise comparison.'),
      N(5, 'Resets the flag for this new value.', 'The previous value\'s result must not carry over.', 'found = false before searching.', 'Forgetting this would mark later values as found.', 'Resetting state per outer pass.'),
      N(6, 'Scans the second list, index j.', 'The value might be anywhere in nums2.', 'j runs from 0 to the last index of nums2.', 'nums2.includes does this scan in one call, hiding the steps.', 'Linear search in an unsorted list.'),
      N(7, 'Compares the two values.', 'Equal values mean nums1[i] appears in both lists.', 'Strict equality on two numbers.', 'Loose == would also work for numbers but === is the habit.', 'The test inside a linear search.'),
      N(8, 'Marks the value as present in the second list.', 'The check after the scan needs to know the result.', 'found = true records the hit.', 'Pushing straight to res here would need the repeat check inside the loop.', 'Recording a search hit.'),
      N(9, 'Stops scanning the second list.', 'One match is enough; further matches add nothing.', 'break leaves only the inner loop.', 'Scanning to the end gives the same answer, slower.', 'Early exit from a linear search.'),
      N(12, 'Checks the value was found and is not already in the answer.', 'Each common value must appear once, even if it repeats in nums1.', 'found must be true and res.includes must be false.', 'A second Set of added values would make this lookup constant time.', 'Deduplicating while collecting.'),
      N(13, 'Adds the value to the answer.', 'It is common to both lists and new to res.', 'res.push appends at the end.', 'Inserting in sorted position would save a final sort.', 'Collecting a confirmed result.'),
      N(16, 'Returns the collected common values.', 'Every value of nums1 has been checked.', 'res holds each common value once.', 'Sorting here is optional; the problem allows any order.', 'The end of a pairwise search.'),
    ],
    complexity: { time: 'O(n × m)', space: 'O(1)', reason: 'Each of the n values of nums1 may scan all m values of nums2; apart from the answer, only a flag and indices are stored.' },
  },
  better: {
    name: 'Sort both, then walk them together',
    idea: 'Sort copies of both lists. Put a pointer at the start of each; move the one on the smaller value forward. When the values are equal it is a common value: record it once and move both.',
    watch: ['a', 'b', 'res', 'i', 'j'],
    listing: `function solve({ nums1, nums2 }) {
  const a = nums1.slice().sort((x, y) => x - y);
  const b = nums2.slice().sort((x, y) => x - y);
  const res = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] < b[j]) {
      i++;
    } else if (a[i] > b[j]) {
      j++;
    } else {
      if (res.length === 0 || res[res.length - 1] !== a[i]) {
        res.push(a[i]);
      }
      i++;
      j++;
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy a of the first list.', 'In sorted order, equal values line up and smaller values can be skipped safely.', 'slice copies; sort with x - y orders numbers by value.', 'Sorting nums1 itself would change the caller\'s data.', 'Preparing for a two-pointer merge.'),
      N(3, 'Makes a sorted copy b of the second list.', 'Both lists must be sorted for the walk to work.', 'Same copy-and-sort as for a.', 'The default sort would order numbers as text (10 before 9).', 'Preparing for a two-pointer merge.'),
      N(4, 'Creates the empty answer list res.', 'Common values are appended in ascending order.', 'An empty array literal.', 'A Set would also remove repeats but the sorted walk already makes that easy.', 'Collecting results during a merge.'),
      N(5, 'Puts pointer i at the start of a.', 'i marks the smallest value of a not yet handled.', 'Index 0, the smallest value of its copy.', 'Walking from the ends works too with reversed comparisons.', 'Opening a two-list walk.'),
      N(6, 'Puts pointer j at the start of b.', 'j marks the smallest value of b not yet handled.', 'Index 0, the smallest value of its copy.', 'Same choice as for i.', 'Opening a two-list walk.'),
      N(7, 'Keeps walking while both lists have values left.', 'Once one list is used up, nothing else can be common.', 'Both pointers must still be inside their lists.', 'Continuing on one list alone would compare with nothing.', 'The loop of a merge-style walk.'),
      N(8, 'Checks whether a\'s value is the smaller one.', 'A smaller value in a cannot match anything left in b.', 'Compares a[i] with b[j].', 'Binary searching b for a[i] also works, at O(log m) per value.', 'The branch of a sorted merge.'),
      N(9, 'Moves i past the smaller value.', 'That value has no partner in b.', 'i grows by one with i++.', 'Moving j would skip a value that might still match.', 'Advancing the pointer on the smaller side.'),
      N(10, 'Checks whether b\'s value is the smaller one.', 'Then b\'s value cannot match anything left in a.', 'Compares a[i] with b[j] the other way.', 'A plain else would merge this case with equality.', 'The second branch of a sorted merge.'),
      N(11, 'Moves j past the smaller value.', 'That value has no partner in a.', 'j grows by one with j++.', 'Moving i would skip a possible match.', 'Advancing the pointer on the smaller side.'),
      N(13, 'Checks this common value is not already the last one recorded.', 'In sorted order, repeats of a value come together, so only the last entry needs checking.', 'res is empty, or its last value differs from a[i].', 'res.includes would also work but scans the whole answer.', 'Deduplicating a sorted stream.'),
      N(14, 'Records the common value.', 'It is in both lists and not yet in the answer.', 'res.push appends it; res stays sorted.', 'Pushing every match would repeat values like 8, 8.', 'Collecting a confirmed result.'),
      N(16, 'Moves i past the matched value.', 'This copy of the value has been used.', 'i grows by one with i++.', 'Moving only one pointer would also work, with one more pass.', 'Advancing after a match.'),
      N(17, 'Moves j past the matched value.', 'This copy in b has been used too.', 'j grows by one with j++.', 'Same reasoning as for i.', 'Advancing after a match.'),
      N(20, 'Returns the common values in ascending order.', 'One list is used up, so no more matches are possible.', 'res is already sorted and free of repeats.', 'Returning a Set would need converting to a list.', 'The end of a merge-style walk.'),
    ],
    complexity: { time: 'O(n log n + m log m)', space: 'O(n + m)', reason: 'Sorting the two copies dominates; the walk then moves one pointer per step, at most n + m steps. The sorted copies take O(n + m) memory.' },
  },
  optimal: {
    name: 'Put the first list in a set, then probe it',
    idea: 'Load the first list into a set. Walk the second list; when a value is in the set, add it to the answer and remove it from the set, so a repeat in the second list is not added twice.',
    watch: ['left', 'res', 'j'],
    listing: `function solve({ nums1, nums2 }) {
  const left = new Set(nums1);
  const res = [];
  for (let j = 0; j < nums2.length; j++) {
    if (left.has(nums2[j])) {
      res.push(nums2[j]);
      left.delete(nums2[j]);
    }
  }
  return res;
}`,
    notes: [
      header,
      N(2, 'Builds a set left from the first list.', 'A set answers "is this value there?" in constant time and drops repeats.', 'new Set(nums1) inserts every value once.', 'With values bounded by 1000, an array of 1001 flags would do the same in fixed memory.', 'Turning a list into a membership test.'),
      N(3, 'Creates the empty answer list res.', 'Common values are appended as they are confirmed.', 'An empty array literal.', 'Building a second set and converting at the end also works.', 'Collecting results during a scan.'),
      N(4, 'Walks the second list, index j.', 'Each value of nums2 is checked against the set once.', 'j runs over every index of nums2.', 'Looping over the smaller list here keeps the set larger and the loop shorter; either is correct.', 'A single scan with lookups.'),
      N(5, 'Checks whether this value is still in the set.', 'If it is, the value appears in both lists and is not yet in the answer.', 'left.has(nums2[j]) is a constant-time lookup.', 'Scanning nums1 here would bring back the brute force.', 'Hash-set membership tests.'),
      N(6, 'Adds the value to the answer.', 'It is common to both lists.', 'res.push appends it.', 'Adding to an output set would also deduplicate.', 'Collecting a confirmed result.'),
      N(7, 'Removes the value from the set.', 'A later repeat of the same value in nums2 must not be added again.', 'left.delete removes it in constant time.', 'Keeping a separate "added" set costs more memory.', 'Consuming a match so it is used once.'),
      N(10, 'Returns the common values.', 'Every value of nums2 has been checked.', 'res holds each common value once, in the order met in nums2.', 'The display sorts the answer; any order is accepted.', 'The end of a scan.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(n)', reason: 'Building the set costs n steps and each of the m lookups and deletions is constant time on average; the set holds up to n values.' },
  },
  teaching: {
    statement: 'You get two lists of whole numbers, each in any order and possibly with repeats. Return every value that appears in both lists, each value only once. Any order is accepted; Odyssey shows the answer in ascending order.',
    inputFormat: 'nums1 and nums2: two lists of non-negative whole numbers.',
    outputFormat: 'A list of the distinct common values, shown in ascending order, for example [5, 8]. [] when there are none.',
    intuition: 'The question for each value is only "is it in the other list?". A set answers that in one step, and removing a value once it is used stops repeats from being reported twice.',
    bruteForce: 'For each value of the first list, scan the second list; add it if found and not yet recorded: O(n × m) time.',
    optimal: 'Put the first list into a set, walk the second list, and move each value found from the set to the answer: O(n + m) time, O(n) memory. Because values are at most 1000, a fixed array of 1001 flags gives the same result with constant extra memory.',
    edgeCases: ['Lists of one value each: the answer is that value or empty.', 'No value in common: the answer is the empty list.', 'Repeats on both sides (8, 8 and 8, 8) still give 8 once.', 'The value 0 is a real value, not "missing".'],
    mistakes: ['Reporting a value as many times as it repeats; this problem wants each value once.', 'Sorting numbers with the default sort, which compares them as text.', 'Checking membership with includes on a list inside a loop, which quietly brings back O(n × m).'],
    hints: ['Which data structure answers "is x in this list?" in one step?', 'Once a value has been added to the answer, how do you stop it being added again?', 'If the values are small, could a plain array of flags replace the set?'],
    interview: 'Ask whether repeats should appear once or as often as they occur in both lists (that is a different problem). Give the set solution, then mention the sorted two-pointer walk when memory is tight or the lists arrive sorted.',
  },
  examples: [
    { name: 'Repeats on both sides', raw: { nums1: '3, 8, 8, 1, 5', nums2: '8, 2, 5, 8, 9' }, why: '8 repeats in both lists but is reported once; 5 is the other common value.' },
    { name: 'Nothing in common', raw: { nums1: '1, 2', nums2: '3, 4' }, why: 'Every pointer move or lookup fails, so the answer is empty.' },
    { name: 'One value each', raw: { nums1: '7', nums2: '7' }, why: 'The smallest input: both lists hold the single value 7.' },
    { name: 'Zeros', raw: { nums1: '0, 0, 0', nums2: '0' }, why: '0 is a real value; it is common and reported once.' },
  ],
  generate(rand) {
    const hi = rand() < 0.5 ? 6 : 20;
    const a = Array.from({ length: randInt(rand, 1, 10) }, (): number => randInt(rand, 0, hi));
    const b = Array.from({ length: randInt(rand, 1, 10) }, (): number => randInt(rand, 0, hi));
    return { nums1: a.join(', '), nums2: b.join(', ') };
  },
});
