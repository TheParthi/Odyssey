import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let low = 0;
  let mid = 0;
  let high = nums.length - 1;
  while (mid <= high) {
    if (nums[mid] === 0) {
      [nums[low], nums[mid]] = [nums[mid], nums[low]];
      low++;
      mid++;
    } else if (nums[mid] === 1) {
      mid++;
    } else {
      [nums[mid], nums[high]] = [nums[high], nums[mid]];
      high--;
    }
  }
  return nums;
}`;

const S = String;
const every = (n: number) => Array.from({ length: n }, (_, k) => k);

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Use a general sort',
  idea: 'Hand the list to the built-in sort with a numeric comparator. Always correct, but a comparison sort takes O(n log n) and never uses the fact that only three values can appear.',
  listing: `function solve({ nums }) {
  nums.sort((x, y) => x - y);
  return nums;
}`,
  syntaxLines: [4],
  notes: [
    N(1, 'Declares solve, which sorts a list of 0s, 1s and 2s in place.', 'The playground and the tests call solve with the list.', 'The same array is sorted and returned.', 'Any general sort works here; the better approaches use the three-value fact.', 'The first answer to any sorting task.'),
    N(2, 'Sorts the list in place with the built-in sort.', 'A sorted list of 0s, 1s and 2s is exactly the answer.', 'The comparator x − y orders numbers by value; without it they are compared as text.', 'Counting the three values (the better approach) avoids comparisons entirely.', 'When the values have no special structure to exploit.'),
    N(3, 'Returns the sorted list.', 'Every 0 now comes before every 1, and every 1 before every 2.', 'The same array object, now in order.', 'Nothing else needs computing after the sort.', 'The end of a sorting routine.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(1)', reason: 'A comparison sort needs about n log n comparisons; it is described here as in place (engines may use O(log n) to O(n) internally).' },
  run({ nums }, t) {
    const a = [...nums].sort((x, y) => x - y);
    t.emit('sort', 2, `The built-in sort puts the values in order: [${a.join(', ')}]. It never uses the fact that only 0, 1 and 2 occur.`, arrayViz(a, { settled: every(a.length) }), [['nums', a]]);
    t.emit('return', 3, `Return the sorted list [${a.join(', ')}].`, arrayViz(a, { settled: every(a.length) }), [['answer', a]]);
    return a;
  },
};

const better: Approach<In, number[]> = {
  key: 'better',
  name: 'Count, then overwrite',
  idea: 'One pass counts the 0s and the 1s; a second pass writes that many 0s, then that many 1s, and 2s in every slot left. Linear time, but two passes over the list.',
  listing: `function solve({ nums }) {
  let c0 = 0;
  let c1 = 0;
  for (const v of nums) {
    if (v === 0) c0++;
    else if (v === 1) c1++;
  }
  for (let k = 0; k < nums.length; k++) {
    nums[k] = k < c0 ? 0 : k < c0 + c1 ? 1 : 2;
  }
  return nums;
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    N(1, 'Declares solve, which sorts a list of 0s, 1s and 2s in place.', 'The playground and the tests call solve with the list.', 'The same array is overwritten and returned.', 'Counting needs no comparisons between elements, unlike a general sort.', 'Sorting values drawn from a small known set.'),
    N(2, 'Starts the count of 0s at zero.', 'The number of 0s decides how many slots at the front get a 0.', 'A plain counter that only goes up.', 'An array of three counters works too and generalises to more values.', 'Counting sort over a tiny range.'),
    N(3, 'Starts the count of 1s at zero.', 'The number of 1s decides how many slots follow the 0s with a 1.', 'A plain counter that only goes up.', 'The 2s need no counter: they fill whatever slots are left.', 'Counting sort over a tiny range.'),
    N(4, 'Reads every value once, left to right.', 'Every value must be counted before anything is overwritten.', 'for...of gives the values directly, without indices.', 'An index loop does the same with one more variable.', 'A counting pass over a list.'),
    N(5, 'Counts the value if it is a 0.', 'Each 0 needs one slot in the 0 block at the front.', 'c0 grows by one when the value equals 0.', 'Nothing simpler: one comparison per value.', 'Tallying one category.'),
    N(6, 'Otherwise counts the value if it is a 1.', 'Each 1 needs one slot in the 1 block after the 0s.', 'else if, so a 0 is never counted twice; a 2 matches neither branch.', 'Counting 2s too would only confirm n − c0 − c1.', 'Tallying a second category.'),
    N(8, 'Walks every slot k to overwrite it.', 'The counts say exactly which value belongs in each slot.', 'k runs from 0 to n − 1 over the same array.', 'Three fill loops, one per value, do the same in three steps.', 'The write pass of a counting sort.'),
    N(9, 'Writes 0, 1 or 2 into slot k by its position.', 'Slots before c0 hold 0s, the next c1 slots hold 1s, the rest hold 2s.', 'A chained conditional compares k with c0 and with c0 + c1.', 'The optimal approach places each value in one pass, without counting first.', 'Rebuilding a list from counts.'),
    N(11, 'Returns the overwritten list, now sorted.', 'Every slot holds the value its position calls for.', 'The same array object, overwritten in place.', 'Nothing else needs computing after the write pass.', 'The end of a counting sort.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass to count and one pass to write, each over n values; only two counters are stored.' },
  run({ nums }, t) {
    const a = [...nums];
    let c0 = 0;
    let c1 = 0;
    t.emit('c0', 2, 'c0 = 0: no 0s counted yet.', arrayViz(a), [['c0', c0]]);
    t.emit('c1', 3, 'c1 = 0: no 1s counted yet.', arrayViz(a), [['c0', c0], ['c1', c1]]);
    for (let k = 0; k < a.length; k++) {
      const v = a[k] ?? 0;
      t.emit('read', 4, `Read value ${S(v)} at index ${S(k)}.`, arrayViz(a, { marks: { k }, highlight: [k] }), [['v', v]]);
      if (v === 0) c0++;
      t.emit('is-0', 5, v === 0 ? `It is a 0: c0 becomes ${S(c0)}.` : `${S(v)} is not a 0.`, arrayViz(a, { marks: { k }, highlight: [k] }), [['c0', c0], ['c1', c1]]);
      if (v !== 0) {
        if (v === 1) c1++;
        t.emit('is-1', 6, v === 1 ? `It is a 1: c1 becomes ${S(c1)}.` : 'It is a 2: no counter needed, 2s fill the slots left over.', arrayViz(a, { marks: { k }, highlight: [k] }), [['c0', c0], ['c1', c1]]);
      }
    }
    for (let k = 0; k < a.length; k++) {
      const val = k < c0 ? 0 : k < c0 + c1 ? 1 : 2;
      t.emit('slot', 8, `Slot ${S(k)}: ${k < c0 ? `before ${S(c0)}, inside the 0 block` : k < c0 + c1 ? `before ${S(c0 + c1)}, inside the 1 block` : 'past the 0s and 1s, inside the 2 block'}.`, arrayViz(a, { marks: { k }, highlight: [k], settled: every(k) }), [['k', k]]);
      a[k] = val;
      t.emit('write', 9, `Write ${S(val)} into slot ${S(k)}.`, arrayViz(a, { marks: { k }, highlight: [k], settled: every(k + 1) }), [['nums', [...a]]]);
    }
    t.emit('return', 11, `Return the sorted list [${a.join(', ')}].`, arrayViz(a, { settled: every(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const sortColors: AlgorithmDef<In, number[]> = {
  id: 'sort-colors',
  title: "Sort an array of 0s, 1s and 2s (Dutch national flag)",
  source: tufCredit(36, "Sort an array of 0's 1's and 2's", 114, [tufPage('sort-an-array-of-0s-1s-and-2s', "Sort an array of 0's 1's and 2's"), leetcode('sort-colors', 75, 'Sort Colors')]),
  family: 'two-pointer',
  catalogueIds: ['t0036'],
  fields: [{ name: 'nums', label: 'Values', hint: 'Only 0, 1 and 2, commas between. Up to 20.' }],
  limits: '1–20 values, each 0, 1 or 2.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 20, lo: 0, hi: 2 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Dutch national flag: three pointers, one pass',
  approaches: [brute, better],
  run({ nums: input }, t) {
    const a = [...input];
    let low = 0;
    let mid = 0;
    let high = a.length - 1;
    const settled = () => a.map((_, k) => k).filter((k) => k < low || k > high);
    const pic = (hl: number[] = []) => {
      const marks: Record<string, number> = {};
      if (low < a.length) marks['low'] = low;
      if (mid < a.length) marks['mid'] = mid;
      if (high >= 0) marks['high'] = high;
      return arrayViz(a, { marks, highlight: hl, range: mid <= high ? [mid, high] : null, settled: settled() });
    };
    const vars = (): Array<[string, unknown]> => [['low', low], ['mid', mid], ['high', high]];
    t.emit('low', 2, 'low = 0: everything before low will be 0.', pic(), [['low', low]]);
    t.emit('mid', 3, 'mid = 0: the reader. Everything from low up to mid − 1 will be 1.', pic(), [['low', low], ['mid', mid]]);
    t.emit('high', 4, `high = ${String(high)}: everything after high will be 2. The shaded window mid…high is still unknown.`, pic(), vars());
    for (;;) {
      const go = mid <= high;
      t.emit('check', 5, go ? `${String(high - mid + 1)} value(s) still unknown (mid ${String(mid)} ≤ high ${String(high)}).` : `mid has passed high: no unknown values remain.`, pic(), vars());
      if (!go) break;
      const v = a[mid] ?? 0;
      t.emit('is-0', 6, v === 0 ? `nums[mid] is 0: it belongs in the 0 region.` : `nums[mid] is ${String(v)}, not 0.`, pic([mid]), vars());
      if (v === 0) {
        [a[low], a[mid]] = [a[mid] ?? 0, a[low] ?? 0];
        t.emit('swap-low', 7, `Swap slots ${String(low)} and ${String(mid)}: the 0 joins the 0 region; what comes back is a 1 (or the same 0), already seen.`, pic([low, mid]), vars());
        low++;
        t.emit('low++', 8, `low = ${String(low)}: the 0 region grew.`, pic(), vars());
        mid++;
        t.emit('mid++', 9, `mid = ${String(mid)}: the value that came back is known, so move on.`, pic(), vars());
      } else {
        t.emit('is-1', 10, v === 1 ? 'nums[mid] is 1: it is already in the right region.' : 'nums[mid] is 2, not 1.', pic([mid]), vars());
        if (v === 1) {
          mid++;
          t.emit('mid++', 11, `mid = ${String(mid)}: the 1 region grew by itself.`, pic(), vars());
        } else {
          [a[mid], a[high]] = [a[high] ?? 0, a[mid] ?? 0];
          t.emit('swap-high', 13, `Swap slots ${String(mid)} and ${String(high)}: the 2 joins the 2 region. The value that came back is unknown, so mid stays.`, pic([mid, high]), vars());
          high--;
          t.emit('high--', 14, `high = ${String(high)}: the 2 region grew.`, pic(), vars());
        }
      }
    }
    t.emit('done', 17, `Sorted in one pass: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, k) => k) }), vars());
    return a;
  },
  oracle({ nums }) {
    // Independent: counting sort.
    const c = [0, 0, 0];
    for (const v of nums) c[v] = (c[v] ?? 0) + 1;
    return [...Array<number>(c[0] ?? 0).fill(0), ...Array<number>(c[1] ?? 0).fill(1), ...Array<number>(c[2] ?? 0).fill(2)];
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [12, 15, 16, 18],
  notes: [
    { line: 1, what: 'Declares the function; it sorts an array holding only 0, 1 and 2, in place.', why: 'Three known values allow a one-pass sort without comparisons between elements.', how: 'The same array is returned.', choice: 'Counting sort (the oracle) is two passes; this is one.', when: 'Three-way partitioning: quicksort with many duplicates.' },
    { line: 2, what: '`low` marks the end of the 0 region.', why: 'Slots before low hold only 0s.', how: 'Grows when a 0 is placed.', choice: 'Three pointers split the array into four regions: 0s, 1s, unknown, 2s.', when: 'Dijkstra\'s Dutch national flag partition.' },
    { line: 3, what: '`mid` is the reader: the first unknown slot.', why: 'Slots low … mid − 1 hold only 1s.', how: 'Moves right as values are classified.', choice: 'Reading from the left keeps the 1 region growing for free.', when: 'Any partition with a scanning pointer.' },
    { line: 4, what: '`high` marks the start of the 2 region, from the right.', why: 'Slots after high hold only 2s.', how: 'Moves left when a 2 is placed.', choice: 'Filling 2s from the back avoids a second pass.', when: 'Partitioning from both ends.' },
    { line: 5, what: 'Runs while unknown slots remain.', why: 'mid … high is the unclassified window.', how: 'Each iteration shrinks the window by one.', choice: '`<=`, not `<`: the slot where mid equals high is still unknown.', when: 'Every converging-window loop.' },
    { line: 6, what: 'Checks whether the value read is a 0.', why: 'A 0 belongs at the front.', how: 'Compares one value.', choice: 'Branching on the value instead of comparing elements is what makes this linear.', when: 'Classifying by a small set of keys.' },
    { line: 7, what: 'Swaps the 0 into the 0 region.', why: 'Slot low holds a 1 (or is mid itself), so the swap puts both in the right place.', how: 'Destructuring swap.', choice: 'The value coming back is already classified, which is why mid can advance.', when: 'Growing a region by swapping at its boundary.' },
    { line: 8, what: 'Grows the 0 region.', why: 'One more 0 is in place.', how: 'low grows by one.', choice: 'Always paired with mid++ on this branch.', when: 'After placing an item at a region boundary.' },
    { line: 9, what: 'Moves the reader on.', why: 'What came back from slot low was a 1, already known.', how: 'mid grows by one.', choice: 'Contrast line 14, where mid must not move.', when: 'When the swapped-in value is known.' },
    { line: 10, what: 'Otherwise, checks for a 1.', why: 'A 1 is already where 1s belong — between the 0s and the unknown window.', how: 'One comparison of nums[mid] with 1.', choice: '`else if` because the 0 case is already handled.', when: 'Second branch of a three-way split.' },
    { line: 11, what: 'Leaves the 1 and moves the reader.', why: 'The 1 region grows simply by moving mid.', how: 'mid grows by one; nothing moves.', choice: 'No swap needed — the cheapest branch.', when: 'Accepting an item already in place.' },
    { line: 13, what: 'Swaps the 2 into the 2 region.', why: 'A 2 belongs at the back.', how: 'Exchanges slots mid and high.', choice: 'mid does not advance: the value that came back from high has not been examined.', when: 'Placing at the far boundary.' },
    { line: 14, what: 'Grows the 2 region.', why: 'One more 2 is in place.', how: 'high shrinks by one.', choice: 'Forgetting that mid stays put is the classic bug here.', when: 'After placing at the right boundary.' },
    { line: 17, what: 'Returns the sorted array.', why: 'No unknown slots remain: 0s, then 1s, then 2s.', how: 'The same array object, now sorted.', choice: 'In place, one pass, O(1) memory.', when: 'End of a partition.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Every iteration shrinks the unknown window mid…high by exactly one, so at most n iterations; three indices of state.' },
  teaching: {
    statement: 'Sort a list containing only the values 0, 1 and 2 into non-decreasing order, in place and in one pass, without using a library sort.',
    inputFormat: 'A non-empty list whose values are each 0, 1 or 2.',
    outputFormat: 'The same list, sorted.',
    intuition: 'Keep four regions: 0s at the front, then 1s, then the unknown part, then 2s at the back. Look at the first unknown value and move it to its region.',
    bruteForce: 'Call a general sort: O(n log n), ignoring that only three values exist. Better: count the 0s, 1s and 2s, then overwrite the list: two passes, O(n).',
    optimal: 'Three pointers (low, mid, high), one pass, O(1) memory.',
    edgeCases: ['All the same value → no swaps that change anything.', 'Only 0s and 2s.', 'Already sorted → mid walks through without swapping 2s.'],
    mistakes: ['Advancing mid after swapping with high, which skips an unexamined value.', 'Loop condition `mid < high`, which leaves the last unknown slot unclassified.'],
    hints: ['How many regions are there while sorting?', 'After a swap with high, do you know what value is now at mid?'],
    interview: 'Draw the four regions and their invariants first; the code follows from them. Name it as the Dutch national flag problem.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '1, 2, 0, 2, 0, 1' }, why: 'Exercises all three branches.' },
    { name: '2 swapped back as 0', raw: { nums: '2, 1, 0' }, why: 'After swapping with high, a 0 arrives at mid and must be examined.' },
    { name: 'All ones', raw: { nums: '1, 1, 1' }, why: 'Only the middle branch runs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 18);
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, 2)).join(', ') };
  },
};
