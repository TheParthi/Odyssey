import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let i = nums.length - 2;
  while (i >= 0 && nums[i] >= nums[i + 1]) i--;
  if (i >= 0) {
    let j = nums.length - 1;
    while (nums[j] <= nums[i]) j--;
    [nums[i], nums[j]] = [nums[j], nums[i]];
  }
  let l = i + 1;
  let r = nums.length - 1;
  while (l < r) {
    [nums[l], nums[r]] = [nums[r], nums[l]];
    l++;
    r--;
  }
  return nums;
}`;

const S = String;
const idx = (n: number) => Array.from({ length: n }, (_, k) => k);

const bruteListing = `function solve({ nums }) {
  const perms = [];
  const build = (used, cur) => {
    if (cur.length === nums.length) {
      perms.push(cur.join(''));
      return;
    }
    for (let k = 0; k < nums.length; k++) {
      if (!used[k]) {
        used[k] = true;
        cur.push(nums[k]);
        build(used, cur);
        cur.pop();
        used[k] = false;
      }
    }
  };
  build([], []);
  perms.sort();
  const me = nums.join('');
  const next = perms.find((p) => p > me) ?? perms[0];
  return next.split('').map(Number);
}`;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'List every arrangement, sort, pick the next',
  idea: 'Build every arrangement of the digits by recursion, write each as a string, sort the strings, and answer the first one larger than the input (or the smallest when none is larger). Correct, but there are n! arrangements, so it is only usable for a handful of digits.',
  listing: bruteListing,
  syntaxLines: [7, 15, 16, 17, 23],
  notes: [
    N(1, 'Declares solve, which returns the next arrangement of the digits in dictionary order.', 'The playground and the tests call solve with the parsed list of digits.', 'The input object is destructured; this version reads nums and builds a new answer.', 'Changing nums in place (the optimal approach) avoids building anything new.', 'Exhaustive answers to ordering questions on tiny inputs.'),
    N(2, 'Starts an empty list that will hold every arrangement.', 'All arrangements are needed before they can be put in order.', 'Each arrangement is stored as a string of digits, such as "132".', 'Storing arrays works too but needs a custom comparison to sort them.', 'Collecting every candidate before choosing among them.'),
    N(3, 'Defines build(used, cur), which places one more digit and recurses.', 'Each call fills the next position of cur with a digit not used yet.', 'used[k] marks positions of nums already placed; cur is the arrangement so far.', 'Heap\'s algorithm makes arrangements with fewer moves but is harder to read.', 'Backtracking: generating permutations, subsets and combinations.'),
    N(4, 'Checks whether cur already holds every digit.', 'A full cur is one finished arrangement.', 'Its length equals the number of digits exactly when nothing is left to place.', 'Counting placed digits in a separate variable says the same at more length.', 'The base case of a backtracking search.'),
    N(5, 'Records the finished arrangement as a string.', 'Strings of single digits, all the same length, sort in dictionary order by default.', 'join(\'\') glues the digits together without separators.', 'Pushing cur.slice() keeps arrays, but then sorting needs a comparator.', 'Saving a leaf of the search tree.'),
    N(6, 'Returns to the caller after recording.', 'Nothing can be added to a full arrangement.', 'A bare return ends this call; the caller undoes its last choice next.', 'Letting the loop below run would find every position used anyway, but wastes a pass.', 'Leaving a recursive call at a leaf.'),
    N(8, 'Tries every position k of nums for the next place.', 'Any unused digit could come next, so each is tried in turn.', 'k runs over every index of nums.', 'Skipping equal digits here would avoid duplicate arrangements; the search below copes with them anyway.', 'The choice loop of a backtracking search.'),
    N(9, 'Skips positions already placed in cur.', 'Each digit of the input is used exactly once per arrangement.', 'used[k] is undefined (falsy) until position k is taken.', 'Removing digits from a copied list would also work, but copies at every call.', 'Marking choices as taken while searching.'),
    N(10, 'Marks position k as taken.', 'Deeper calls must not place this digit again.', 'Sets used[k] to true before recursing.', 'A bit mask in one number does the same for up to 31 digits.', 'Choosing in a backtracking search.'),
    N(11, 'Puts the digit at index k into the next place.', 'cur grows by one digit per level of the recursion.', 'push adds it to the end of cur.', 'Writing into a fixed slot cur[depth] works the same way.', 'Building a candidate one piece at a time.'),
    N(12, 'Recurses to fill the remaining places.', 'Every arrangement that starts with cur is built below this call.', 'The call returns only when all of those arrangements are recorded.', 'An explicit stack can replace the recursion.', 'Depth-first search over choices.'),
    N(13, 'Takes the digit back out of the last place.', 'The next k must start from the same cur as this one did.', 'pop removes the last element pushed.', 'Copying cur for every call avoids the undo but costs memory.', 'Undoing a choice when backtracking.'),
    N(14, 'Marks position k as free again.', 'Other branches may place this digit somewhere else.', 'Sets used[k] back to false.', 'Pairs with line 10; forgetting it leaves the digit blocked forever.', 'Undoing a choice when backtracking.'),
    N(18, 'Starts the search with nothing used and nothing placed.', 'The first call builds every arrangement of the input.', 'Two empty arrays: used and cur.', 'Nothing else is needed to begin.', 'Kicking off a recursive helper.'),
    N(19, 'Sorts every arrangement into dictionary order.', 'The next permutation is defined by that order.', 'The default sort compares strings character by character.', 'Only safe because every value is a single digit and all strings have the same length.', 'Putting candidates in order before searching them.'),
    N(20, 'Writes the input itself as a string.', 'It is compared with the sorted strings.', 'The same join(\'\') used for every arrangement.', 'Comparing arrays element by element works too, at more length.', 'Turning a value into the form its peers are stored in.'),
    N(21, 'Finds the first arrangement larger than the input, or else the smallest one.', 'In sorted order, the first larger string is the next arrangement; none larger means wrap around.', 'find stops at the first match; ?? falls back to perms[0] when find returns undefined.', 'Searching for an equal string and taking the one after it fails when digits repeat.', 'Successor lookup in a sorted list.'),
    N(22, 'Turns the chosen string back into a list of digits.', 'The answer must be a list, like the input.', 'split(\'\') gives the characters; map(Number) makes them numbers.', 'Storing arrays all along would avoid this step but complicate the sort.', 'Converting between text and numbers.'),
  ],
  complexity: { time: 'O(n!·n log n!)', space: 'O(n!·n)', reason: 'n! arrangements of n digits are built and stored, then sorted with about n! log n! string comparisons of length n.' },
  run({ nums }, t) {
    const n = nums.length;
    const perms: string[] = [];
    t.emit('perms', 2, 'perms = []: every arrangement will be written here as a string of digits.', arrayViz(nums), [['perms', 0]]);
    t.emit('def', 3, 'Define build(used, cur), which places one more unused digit and recurses.', arrayViz(nums), [['n', n]]);
    const used: boolean[] = new Array<boolean>(n).fill(false);
    const cur: number[] = [];
    const build = (top: boolean): void => {
      if (cur.length === n) {
        t.emit('full', 4, `cur = [${cur.join(', ')}] holds all ${S(n)} digits: one finished arrangement.`, arrayViz(cur, { settled: idx(n) }), [['cur', [...cur]], ['perms', perms.length]]);
        perms.push(cur.join(''));
        t.emit('push', 5, `Record "${cur.join('')}" as arrangement number ${S(perms.length)}.`, arrayViz(cur, { settled: idx(n) }), [['cur', [...cur]], ['perms', perms.length]]);
        t.emit('back', 6, 'Return to the caller, which will undo its last choice and try the next.', arrayViz(cur, { settled: idx(n) }), [['perms', perms.length]]);
        return;
      }
      if (top) t.emit('root', 4, `cur is empty, not ${S(n)} digits long: choose which digit goes first.`, arrayViz(nums), [['cur', []]]);
      for (let k = 0; k < n; k++) {
        const free = !(used[k] ?? false);
        if (top) {
          t.emit('k', 8, `k = ${S(k)}: try the digit ${S(nums[k])} in the first place.`, arrayViz(nums, { marks: { k }, highlight: [k] }), [['k', k]]);
          t.emit('free?', 9, free ? `Position ${S(k)} is not used yet, so its digit may be placed.` : `Position ${S(k)} is already used; skip it.`, arrayViz(nums, { marks: { k }, highlight: [k] }), [['k', k]]);
        }
        if (free) {
          used[k] = true;
          if (top) t.emit('use', 10, `Mark position ${S(k)} as used.`, arrayViz(nums, { marks: { k }, settled: [k] }), [['k', k]]);
          cur.push(nums[k] ?? 0);
          if (top) t.emit('place', 11, `Place ${S(nums[k])} first: cur = [${cur.join(', ')}].`, arrayViz(cur), [['cur', [...cur]]]);
          if (top) t.emit('recurse', 12, `Build every arrangement that starts with ${S(nums[k])}. (Deeper levels run the same loop; only finished arrangements are drawn.)`, arrayViz(cur), [['cur', [...cur]], ['perms', perms.length]]);
          build(false);
          cur.pop();
          if (top) t.emit('pop', 13, `Take ${S(nums[k])} back out of the first place.`, arrayViz(nums, { marks: { k } }), [['cur', [...cur]], ['perms', perms.length]]);
          used[k] = false;
          if (top) t.emit('free', 14, `Position ${S(k)} is free again for the next choice.`, arrayViz(nums, { marks: { k } }), [['k', k]]);
        }
      }
    };
    t.emit('start', 18, 'Start building with nothing used and nothing placed.', arrayViz(nums), [['n', n]]);
    build(true);
    perms.sort();
    t.emit('sort', 19, `Sort all ${S(perms.length)} strings: the smallest is "${perms[0] ?? ''}", the largest "${perms[perms.length - 1] ?? ''}".`, arrayViz(nums), [['perms', perms.length]]);
    const me = nums.join('');
    t.emit('me', 20, `The input written the same way is "${me}".`, arrayViz(nums), [['me', me]]);
    const found = perms.find((p) => p > me);
    const next = found ?? perms[0] ?? '';
    t.emit('find', 21, found !== undefined ? `The first string larger than "${me}" in sorted order is "${found}".` : `No arrangement is larger than "${me}": wrap around to the smallest, "${next}".`, arrayViz(nums), [['me', me], ['next', next]]);
    const out = next.split('').map(Number);
    t.emit('return', 22, `The next permutation is [${out.join(', ')}].`, arrayViz(out, { settled: idx(out.length) }), [['answer', [...out]]]);
    return out;
  },
};

export const nextPermutation: AlgorithmDef<In, number[]> = {
  id: 'next-permutation',
  title: 'Next permutation',
  source: tufCredit(94, 'Next Permutation', 93, [leetcode('next-permutation', 31, 'Next Permutation')]),
  family: 'array',
  catalogueIds: ['t0094'],
  optimalName: 'Find the pivot, swap, reverse the suffix',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 9, repeats allowed. Up to 6.' }],
  limits: '1–6 numbers, each from 0 to 9. (The original allows up to 100 numbers from 0 to 100; six keeps the list-every-arrangement approach, 720 arrangements, inside the step budget.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 0, hi: 9 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums: input }, t) {
    const a = [...input];
    const n = a.length;
    let i = n - 2;
    const marks = (m: Record<string, number>) => Object.fromEntries(Object.entries(m).filter(([, x]) => x >= 0 && x < n));
    t.emit('i', 2, `i = ${String(i)}: start at the second-last element and look for the first dip from the right.`, arrayViz(a, { marks: marks({ i }) }), [['i', i]]);
    for (;;) {
      const go = i >= 0 && (a[i] ?? 0) >= (a[i + 1] ?? 0);
      t.emit('scan', 3, i < 0 ? 'i fell off the left end: the whole array is non-increasing — the last permutation.' : go ? `${String(a[i])} ≥ ${String(a[i + 1])}: still descending from the right; move left.` : `${String(a[i])} < ${String(a[i + 1])}: the pivot. Everything right of index ${String(i)} is non-increasing.`, arrayViz(a, { marks: marks({ i }), highlight: i >= 0 ? [i, i + 1] : [], range: i + 1 < n ? [i + 1, n - 1] : null }), [['i', i]]);
      if (!go) break;
      i--;
    }
    t.emit('pivot?', 4, i >= 0 ? `A pivot exists at index ${String(i)}, so a larger permutation exists.` : 'No pivot: wrap around to the smallest permutation by reversing everything.', arrayViz(a, { marks: marks({ i }) }), [['i', i]]);
    if (i >= 0) {
      let j = n - 1;
      t.emit('j', 5, `j = ${String(j)}: find, from the right, the first value larger than the pivot ${String(a[i])}.`, arrayViz(a, { marks: marks({ i, j }), highlight: [j] }), [['i', i], ['j', j]]);
      for (;;) {
        const go = (a[j] ?? 0) <= (a[i] ?? 0);
        t.emit('find', 6, go ? `${String(a[j])} ≤ ${String(a[i])}: too small; move left.` : `${String(a[j])} > ${String(a[i])}: the smallest value right of the pivot that is still larger than it.`, arrayViz(a, { marks: marks({ i, j }), highlight: [j] }), [['i', i], ['j', j]]);
        if (!go) break;
        j--;
      }
      [a[i], a[j]] = [a[j] ?? 0, a[i] ?? 0];
      t.emit('swap', 7, `Swap indices ${String(i)} and ${String(j)}: the prefix grows by the smallest possible step.`, arrayViz(a, { marks: marks({ i, j }), highlight: [i, j] }), [['i', i], ['j', j]]);
    }
    let l = i + 1;
    t.emit('l', 9, `l = ${String(l)}: the suffix after the pivot starts here.`, arrayViz(a, { marks: marks({ l }) }), [['l', l]]);
    let r = n - 1;
    t.emit('r', 10, `r = ${String(r)}: the suffix is still non-increasing — the largest arrangement. Reverse it to the smallest.`, arrayViz(a, { marks: marks({ l, r }), range: l <= r ? [l, r] : null }), [['l', l], ['r', r]]);
    for (;;) {
      const go = l < r;
      t.emit('check', 11, go ? `l (${String(l)}) < r (${String(r)}): swap this pair.` : 'The suffix is reversed.', arrayViz(a, { marks: marks({ l, r }), range: go ? [l, r] : null }), [['l', l], ['r', r]]);
      if (!go) break;
      [a[l], a[r]] = [a[r] ?? 0, a[l] ?? 0];
      t.emit('rev', 12, `Swap indices ${String(l)} and ${String(r)}.`, arrayViz(a, { marks: marks({ l, r }), highlight: [l, r] }), [['l', l], ['r', r]]);
      l++;
      t.emit('l++', 13, `l moves right to ${String(l)}.`, arrayViz(a, { marks: marks({ l, r }) }), [['l', l], ['r', r]]);
      r--;
      t.emit('r--', 14, `r moves left to ${String(r)}.`, arrayViz(a, { marks: marks({ l, r }) }), [['l', l], ['r', r]]);
    }
    t.emit('done', 16, `The next permutation is [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, k) => k) }), []);
    return a;
  },
  oracle({ nums }) {
    // Independent: list every distinct arrangement, sort them, and take the one after the input.
    const all = new Set<string>();
    const rec = (left: number[], acc: number[]) => {
      if (left.length === 0) {
        all.add(acc.join(','));
        return;
      }
      const used = new Set<number>();
      left.forEach((v, k) => {
        if (used.has(v)) return;
        used.add(v);
        rec([...left.slice(0, k), ...left.slice(k + 1)], [...acc, v]);
      });
    };
    rec(nums, []);
    const sorted = [...all].map((s) => s.split(',').map(Number)).sort((x, y) => {
      for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) return (x[k] ?? 0) - (y[k] ?? 0);
      return 0;
    });
    const at = sorted.findIndex((p) => p.join(',') === nums.join(','));
    return sorted[(at + 1) % sorted.length] ?? [];
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [8, 15, 17],
  notes: [
    { line: 1, what: 'Declares the function; it rearranges the array into the next larger arrangement.', why: '"Next" means next in dictionary order; after the largest comes the smallest.', how: 'Changes the array in place and returns it.', choice: 'Generating all permutations and sorting them (the brute force shown first) costs O(n!·n log n!).', when: 'Enumerating arrangements in order; C++ `std::next_permutation`.' },
    { line: 2, what: 'Starts the pivot search at the second-last index.', why: 'The pivot is compared with its right neighbour.', how: 'i = n − 2, the last index with a right neighbour.', choice: 'Scanning from the right because the change must be as far right as possible.', when: 'Searching for the rightmost position satisfying a condition.' },
    { line: 3, what: 'Moves left past the non-increasing suffix.', why: 'A non-increasing suffix is already its largest arrangement; it cannot grow by itself.', how: 'Stops at the first i with nums[i] < nums[i + 1], or at −1.', choice: '`>=` treats equal values as part of the suffix, which handles repeats correctly.', when: 'Finding the boundary of a monotone suffix.' },
    { line: 4, what: 'Checks whether a pivot was found.', why: 'Without one the array is the last arrangement and wraps to the first.', how: 'i is −1 exactly when no pivot exists.', choice: 'Letting the reversal below handle the wrap keeps one code path.', when: 'Handling the "already maximal" case.' },
    { line: 5, what: 'Starts looking from the right end for a swap partner.', why: 'The suffix is non-increasing, so the rightmost larger value is the smallest larger value.', how: 'j = n − 1, the last index.', choice: 'A binary search on the suffix also works; a linear scan is simpler and n is small.', when: 'Finding a successor in a sorted run.' },
    { line: 6, what: 'Skips values not larger than the pivot.', why: 'The partner must be larger, and as small as possible.', how: 'Stops at the first value > nums[i] from the right.', choice: '`<=` skips equal values, so repeats are not swapped pointlessly.', when: 'Successor search.' },
    { line: 7, what: 'Swaps the pivot with its partner.', why: 'This makes the prefix the smallest possible step larger.', how: 'Destructuring swap; the suffix stays non-increasing.', choice: 'Swapping with any other larger value would skip permutations.', when: 'The core step of lexicographic successors.' },
    { line: 9, what: 'Marks the start of the suffix.', why: 'After the swap the suffix must become as small as possible.', how: 'l = i + 1 (0 when there was no pivot).', choice: 'The same code reverses the whole array in the wrap-around case.', when: 'Resetting the tail after a carry — like an odometer.' },
    { line: 10, what: 'Marks the end of the suffix.', why: 'The reversal runs from both ends.', how: 'r = n − 1, the last index.', choice: 'Reversing instead of sorting: the suffix is already non-increasing, so reversing sorts it in O(n).', when: 'Turning a descending run into an ascending one.' },
    { line: 11, what: 'Loops until the pointers meet.', why: 'Each pass fixes two positions.', how: 'About half the suffix length iterations.', choice: '`<` skips the middle self-swap.', when: 'Converging two-pointer reversal.' },
    { line: 12, what: 'Swaps the ends of the suffix.', why: 'Reversal, one pair at a time.', how: 'Destructuring swap.', choice: 'A temporary variable is the C/Java form.', when: 'Every in-place pair swap.' },
    { line: 13, what: 'Moves the left end in.', why: 'Its slot is final.', how: 'l grows by one per swap.', choice: 'Separate line for clarity.', when: 'Shrinking a window from the left.' },
    { line: 14, what: 'Moves the right end in.', why: 'Its slot is final.', how: 'r shrinks by one.', choice: 'Symmetric with line 13.', when: 'Shrinking a window from the right.' },
    { line: 16, what: 'Returns the next permutation.', why: 'Prefix bumped minimally, suffix minimised.', how: 'The same array object.', choice: 'Returning a boolean "did not wrap" is the C++ convention.', when: 'End of an in-place transform.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most three linear scans of the suffix (find pivot, find partner, reverse); a few indices of state.' },
  teaching: {
    statement: 'Rearrange a list of digits into the next larger arrangement in dictionary order, in place. If it is already the largest arrangement, rearrange it into the smallest (sorted ascending).',
    inputFormat: 'A non-empty list of digits 0–9; repeats allowed.',
    outputFormat: 'The list after rearranging it to the next permutation.',
    intuition: 'Like an odometer: find the rightmost place that can still go up, bump it by the smallest amount, and reset everything after it to the smallest arrangement.',
    bruteForce: 'Generate every arrangement, sort them, and take the first one larger than the input (or the smallest if none is larger): O(n!·n log n!) time and O(n!·n) memory.',
    optimal: 'Find the pivot from the right, swap it with the smallest larger value to its right, then reverse the suffix: O(n), O(1) memory.',
    edgeCases: ['Largest arrangement → wraps to sorted ascending.', 'Repeated digits.', 'One element → unchanged.'],
    mistakes: ['Sorting the suffix instead of reversing it (correct but O(n log n)).', 'Swapping with the first larger value from the left.', 'Using `>` on line 3, which breaks with repeats.'],
    hints: ['Which suffix can never get larger by rearranging only itself?', 'After bumping the pivot, what should the suffix look like?'],
    interview: 'Walk [1, 3, 5, 4, 2] by hand: pivot 3, partner 4, then reverse [5, 3, 2].',
  },
  examples: [
    { name: 'Typical', raw: { nums: '1, 3, 5, 4, 2' }, why: 'Pivot 3, partner 4, suffix reversed: [1, 4, 2, 3, 5].' },
    { name: 'Last permutation', raw: { nums: '3, 2, 1' }, why: 'No pivot; wraps to [1, 2, 3].' },
    { name: 'Repeats', raw: { nums: '1, 1, 5' }, why: 'Equal values are skipped correctly: [1, 5, 1].' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, 4)).join(', ') };
  },
};
