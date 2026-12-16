import { err, intList, intValue, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const listing = `function solve({ nums, target }) {
  let lo = 0;
  let hi = nums.length - 1;
  while (lo <= hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (nums[mid] === target) {
      return mid;
    }
    if (nums[mid] < target) {
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return -1;
}`;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Check every index from the left',
  idea: 'Compare the target with each value in turn, starting at index 0, and stop at a match. It is always correct, but it never uses the sorted order, so it can take n comparisons where binary search needs about log₂ n.',
  listing: `function solve({ nums, target }) {
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      return i;
    }
  }
  return -1;
}`,
  syntaxLines: [5, 6, 8],
  notes: [
    N(1, 'Declares solve over the sorted list and the target.', 'The playground and the tests call solve with both in one object.', 'The list is only read, never changed.', 'This version ignores the sorted order on purpose, to show what binary search saves.', 'A first, obviously correct answer to compare a faster one against.'),
    N(2, 'Visits each index from left to right.', 'The target could be at any index, so each one is checked in turn.', 'i runs from 0 up to the last index, one step at a time.', 'Binary search looks at about log₂ n indices; this loop may look at all n.', 'Searching short or unsorted lists.'),
    N(3, 'Asks whether the value at i is the target.', 'A match is the answer; anything else means keep looking.', 'Strict equality between two numbers.', 'A sorted list would allow stopping once values pass the target; this plain scan does not.', 'Linear lookups by value.'),
    N(4, 'Returns the index of the match.', 'Values are distinct, so the first match is the only one.', 'The return ends both the loop and the function.', 'Continuing the loop after a match would only waste reads.', 'Early exit in a linear search.'),
    N(7, 'Returns -1 when no value matched.', 'The whole list was read without finding the target.', '-1 is never a valid index, so it clearly means "absent".', 'Returning null would give callers a second type to handle.', 'The not-found case of any search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'In the worst case (target absent or last) every one of the n values is compared once; only i is stored.' },
  run({ nums, target }, t) {
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i] ?? 0;
      t.emit('visit', 2, `i = ${String(i)}: look at nums[${String(i)}] = ${String(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      t.emit('check', 3, v === target ? `${String(v)} is the target ${String(target)}.` : `${String(v)} is not ${String(target)}; move on to the next index.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      if (v === target) {
        t.emit('found', 4, `Return ${String(i)}: the target sits at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['answer', i]]);
        return i;
      }
    }
    t.emit('absent', 7, `All ${String(nums.length)} value(s) checked and none is ${String(target)}: return -1.`, arrayViz(nums), [['answer', -1]]);
    return -1;
  },
};

export const binarySearch: AlgorithmDef<In, number> = {
  id: 'binary-search',
  title: 'Binary search in a sorted array',
  source: tufCredit(3, 'Search X in sorted array', 129, [tufPage('search-x-in-sorted-array', 'Search X in sorted array'), leetcode('binary-search', 704, 'Binary Search')]),
  family: 'search-sort',
  catalogueIds: ['t0003'],
  optimalName: 'Binary search on an inclusive window',
  approaches: [brute],
  fields: [
    { name: 'nums', label: 'Sorted numbers', hint: 'Strictly increasing whole numbers, commas between. Up to 20.' },
    { name: 'target', label: 'Find', hint: 'The value to look for.' },
  ],
  limits: '1–20 strictly increasing numbers from -999 to 999.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 20, lo: -999, hi: 999 });
    if (!nums.ok) return nums;
    const bad = nums.input.findIndex((v, i) => i > 0 && v <= (nums.input[i - 1] ?? v));
    if (bad > 0) {
      return err('nums', `The list must be strictly increasing; ${String(nums.input[bad - 1])} is followed by ${String(nums.input[bad])}. Binary search on an unsorted list gives confident wrong answers, so it is not run.`);
    }
    const target = intValue(raw['target'], 'target', -999, 999);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  run({ nums, target }, t) {
    let lo = 0;
    t.emit('lo', 2, `The left edge of the search window starts at index 0.`, arrayViz(nums, { marks: { lo } }), [['lo', lo]]);
    let hi = nums.length - 1;
    const pic = (mid: number | null, hl: number[] = []) =>
      arrayViz(nums, { marks: mid === null ? { lo, hi } : { lo, mid, hi }, range: lo <= hi ? [lo, hi] : null, highlight: hl });
    t.emit('hi', 3, `The right edge starts at the last index, ${String(hi)}. If ${String(target)} is present, it is somewhere in indices ${String(lo)}–${String(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
    while (lo <= hi) {
      t.emit('window', 4, `${String(hi - lo + 1)} candidate(s) left, indices ${String(lo)}–${String(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
      const mid = lo + Math.floor((hi - lo) / 2);
      const v = nums[mid] ?? 0;
      t.emit('mid', 5, `Look at the middle, index ${String(mid)}: ${String(v)}.`, pic(mid, [mid]), [['lo', lo], ['mid', mid], ['hi', hi]]);
      t.emit('check', 6, `Is ${String(v)} the value we want, ${String(target)}?`, pic(mid, [mid]), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (v === target) {
        t.emit('found', 7, `${String(v)} is the target. Found at index ${String(mid)}.`, pic(mid, [mid]), [['lo', lo], ['mid', mid], ['hi', hi]]);
        return mid;
      }
      t.emit('compare', 9, `${String(v)} is not ${String(target)}. Is it smaller or larger?`, pic(mid, [mid]), [['lo', lo], ['mid', mid], ['hi', hi]]);
      if (v < target) {
        lo = mid + 1;
        t.emit('right', 10, `${String(v)} < ${String(target)}, and everything left of it is smaller still, so indices up to ${String(mid)} are discarded.`, pic(null), [['lo', lo], ['mid', mid], ['hi', hi]]);
      } else {
        hi = mid - 1;
        t.emit('left', 12, `${String(v)} > ${String(target)}, so indices from ${String(mid)} on are discarded.`, pic(null), [['lo', lo], ['mid', mid], ['hi', hi]]);
      }
    }
    t.emit('absent', 15, `lo (${String(lo)}) has passed hi (${String(hi)}): no candidates remain, so ${String(target)} is not in the array.`, pic(null), [['lo', lo], ['hi', hi]]);
    return -1;
  },
  oracle({ nums, target }) {
    return nums.indexOf(target);
  },
  format: (o) => (o === -1 ? '-1 — not present' : String(o)),
  listing,
  syntaxLines: [8, 11, 13, 14, 16],
  notes: [
    { line: 1, what: 'Declares the function over a sorted array and a target.', why: 'The playground passes both in one object.', how: 'The array is only read.', choice: 'Sortedness is checked before this runs; inside, it is assumed — which is exactly what binary search must be able to assume.', when: 'Any lookup in sorted data: indexes, sorted logs, version lists.' },
    { line: 2, what: 'Sets the left edge of the search window.', why: 'The window lo..hi always contains the target if it is present at all.', how: 'Starts at the first index.', choice: 'An inclusive window [lo, hi]. The half-open [lo, hi) style is equally valid but changes the loop test and the updates — mixing the two is the classic off-by-one.', when: 'Every bounded search.' },
    { line: 3, what: 'Sets the right edge to the last index.', why: 'Inclusive window: hi is a real candidate.', how: '`nums.length - 1`.', choice: 'Inclusive bounds pair with `lo <= hi` and `mid ± 1`; see line 2.', when: 'Every bounded search, together with line 2.' },
    { line: 4, what: 'Continues while at least one candidate remains.', why: 'When lo passes hi the window is empty and the target is absent.', how: '`lo <= hi` — equal means exactly one candidate left, which must still be checked.', choice: '`lo < hi` would skip that last candidate in this inclusive style.', when: 'Loops that shrink a window to nothing.' },
    { line: 5, what: 'Picks the middle of the window.', why: 'Halving the window each step is what makes the search logarithmic.', how: '`lo + floor((hi - lo) / 2)` rounds down.', choice: 'Written this way rather than `(lo + hi) / 2` because in fixed-width integers (Java, C++) `lo + hi` can overflow. In JavaScript it cannot here, but the habit carries over.', when: 'Every divide-and-conquer split.' },
    { line: 6, what: 'Checks whether the middle is the target.', why: 'The one case where the search can stop early.', how: 'Strict equality on numbers.', choice: 'Checking equality first keeps the two "go left / go right" cases simple.', when: 'Exact-match lookups. For "first position ≥ x" (lower bound) you would not stop here.' },
    { line: 7, what: 'Returns the index where it was found.', why: 'The problem asks for a position.', how: 'Ends the function immediately.', choice: 'With strictly increasing values the position is unique, so the first match found is the answer.', when: 'Lookups by a unique key, such as an id in a sorted table.' },
    { line: 9, what: 'Decides which half can still contain the target.', why: 'Sortedness means one comparison rules out half the window.', how: 'If the middle is too small, so is everything to its left.', choice: 'This comparison is the whole idea; a linear scan compares against every element.', when: 'Whenever a yes/no question is monotone over the index — the same idea finds the first failing build, the smallest feasible capacity, an integer square root.' },
    { line: 10, what: 'Moves the left edge past the middle.', why: 'mid and everything before it are too small.', how: 'lo = mid + 1 — the +1 is what guarantees progress.', choice: '`lo = mid` would loop forever on a two-element window.', when: 'Discarding a prefix.' },
    { line: 12, what: 'Moves the right edge before the middle.', why: 'mid and everything after it are too large.', how: 'hi = mid − 1, so the window shrinks by at least one.', choice: 'Symmetric with line 10, and for the same reason.', when: 'Discarding a suffix.' },
    { line: 15, what: 'Reports that the target is absent.', why: 'The window emptied without a match.', how: 'Returns −1, a value no index can have.', choice: '−1 is the common convention; returning `lo` instead gives the insertion point, which answers a different, also useful question.', when: 'Searches that may fail.' },
  ],
  complexity: { time: 'O(log n)', space: 'O(1)', reason: 'Each loop iteration halves the window, so at most ⌊log₂ n⌋ + 1 iterations run; only three indices are stored.' },
  teaching: {
    statement: 'Given a list of numbers in strictly increasing order and a value, report the position of that value in the list, or −1 if it is not there.',
    inputFormat: 'A strictly increasing list of whole numbers and one whole number to find.',
    outputFormat: 'The index of the value, or −1 when it is absent.',
    intuition: 'Look at the middle. Because the list is sorted, that one comparison tells you which half the value must be in — so throw the other half away, and repeat.',
    bruteForce: 'Scan from the front until the value turns up: O(n).',
    optimal: 'Keep a window [lo, hi]; compare the middle; discard the half that cannot contain the value. O(log n).',
    edgeCases: ['Value smaller than everything → −1 after the window shrinks left.', 'Value larger than everything → −1.', 'A one-element list: one comparison decides the answer.', 'Value at either end of the list, found after several halvings.'],
    mistakes: ['`while (lo < hi)` with inclusive bounds, which never checks the last candidate.', '`lo = mid` instead of `mid + 1`, which can loop forever.', 'Running it on an unsorted array — it returns an answer, and the answer is wrong.'],
    hints: ['What does comparing with the middle element tell you about the elements to its left?', 'After that comparison, which indices can you stop considering?', 'When should the loop stop?'],
    interview: 'State the invariant — if present, the target is in [lo, hi] — and show each update keeps it. Mention overflow-safe midpoints and the lower-bound variant.',
  },
  examples: [
    { name: 'Present', raw: { nums: '-1, 0, 3, 5, 9, 12', target: '9' }, why: 'Found after two halvings.' },
    { name: 'Absent', raw: { nums: '-1, 0, 3, 5, 9, 12', target: '2' }, why: 'The window empties between 0 and 3.' },
    { name: 'Smallest', raw: { nums: '2, 4, 6, 8, 10, 12, 14', target: '2' }, why: 'Moves left until the first index.' },
    { name: 'Larger than all', raw: { nums: '1, 3, 5', target: '99' }, why: 'Moves right off the end.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 18);
    const set = new Set<number>();
    while (set.size < n) set.add(randInt(rand, -60, 60));
    const nums = [...set].sort((a, b) => a - b);
    const target = rand() < 0.6 ? (nums[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -70, 70);
    return { nums: nums.join(', '), target: String(target) };
  },
};
