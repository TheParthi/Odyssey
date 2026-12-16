import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const header = solveNote(
  'counts the index triples i < j < k whose three values add up to less than target',
  'nums and target',
  'A plain function is enough: the answer is one count, and no state outlives the call.',
  'Counting combinations that fit under a budget, such as three items whose total stays below a cap.',
);

/** The values the listing is walking: the sorted copy once it exists, the raw input before. */
function marked(v: Readonly<Record<string, unknown>>, input: In) {
  const values = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
  const marks: Record<string, number> = {};
  for (const name of ['i', 'j', 'k', 'lo', 'mid']) {
    const x = v[name];
    if (typeof x === 'number' && x >= 0 && x < values.length) marks[name] = x;
  }
  const highlight = ['i', 'j', 'k'].flatMap((n) => {
    const m = marks[n];
    return m === undefined ? [] : [m];
  });
  return arrayViz(values, { marks, highlight });
}

export const threeSumSmaller = problem<In, number>({
  id: '3sum-smaller',
  title: '3Sum Smaller',
  source: restCredit(360, '3Sum Smaller', [tufPage('3sum-smaller', '3Sum Smaller'), doocs(259, '3Sum Smaller'), leetcode('3sum-smaller', 259, '3Sum Smaller')]),
  family: 'two-pointer',
  catalogueIds: ['t0360'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -100 to 100, separated by commas. 0 to 10 of them (leave empty for none).' },
    { name: 'target', label: 'Target', hint: 'A whole number from -100 to 100. A triple counts when its sum is strictly below this.' },
  ],
  limits: '0–10 numbers, each -100 to 100; target from -100 to 100. (The original allows up to 3,500 numbers; ten keeps every triple visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 0, max: 10, lo: -100, hi: 100 });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', -100, 100);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, target: t.input } };
  },
  oracle({ nums, target }) {
    const pick = (from: number, left: number, sum: number): number => {
      if (left === 0) return sum < target ? 1 : 0;
      let total = 0;
      for (let p = from; p < nums.length; p++) total += pick(p + 1, left - 1, sum + (nums[p] ?? 0));
      return total;
    };
    return pick(0, 3, 0);
  },
  format: (o) => S(o),
  pic: marked,
  brute: {
    name: 'Try every triple',
    idea: 'Three nested loops pick every set of three different positions once and count the sets whose sum is below target. Simple and certainly right, but n numbers give about n³/6 triples.',
    watch: ['i', 'j', 'k', 'count'],
    listing: `function solve({ nums, target }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      for (let k = j + 1; k < nums.length; k++) {
        if (nums[i] + nums[j] + nums[k] < target) {
          count++;
        }
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of fitting triples at zero.', 'Nothing has been counted yet, and an input with fewer than three numbers must answer 0.', 'A plain counter that only ever goes up by one.', 'Collecting the triples in a list would also work but costs memory the question never asks for.', 'Any "how many" question answered by checking candidates one at a time.'),
      N(3, 'Chooses the first position of the triple, i.', 'Every position can be the leftmost member of some triple.', 'i runs over every index from 0 to the last one.', 'Stopping at length - 2 would skip passes that find nothing anyway; the plain bound is easier to read.', 'The outer loop of an all-triples search.'),
      N(4, 'Chooses the second position, j, always to the right of i.', 'Starting after i means each pair of positions is used once and never twice in a different order.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would count each triple six times, once per ordering.', 'Enumerating combinations rather than permutations.'),
      N(5, 'Chooses the third position, k, to the right of j.', 'With i < j < k fixed, every unordered triple appears exactly once.', 'k runs from j + 1 to the last index.', 'A recursive "choose 3" would do the same with more machinery.', 'The innermost loop of a choose-three enumeration.'),
      N(6, 'Checks whether this triple adds up to less than target.', 'Only triples strictly below target are counted.', 'Adds the three values and compares once with <.', 'Using <= would wrongly count triples whose sum equals target.', 'Filtering each candidate against a strict limit.'),
      N(7, 'Counts this triple.', 'Its sum is below target, so it is one of the triples asked for.', 'The counter goes up by one.', 'Storing the indices too would let you print the triples, which is not needed here.', 'Tallying the candidates that pass a test.'),
      N(12, 'Returns how many triples fitted.', 'Every triple has been checked exactly once, so the count is complete.', 'count is still 0 when fewer than three numbers were given.', 'Returning early is impossible: any later triple might still fit.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'The three nested loops visit n(n - 1)(n - 2)/6 triples; only a counter and three indices are stored.' },
  },
  better: {
    name: 'Sort, fix two, binary search the third',
    idea: 'Sort a copy. For each pair i < j the third value must be below target - a[i] - a[j]; in sorted order those values form a block right after j, and binary search finds where the block ends.',
    watch: ['a', 'i', 'j', 'limit', 'lo', 'hi', 'mid', 'count'],
    listing: `function solve({ nums, target }) {
  const a = nums.slice().sort((x, y) => x - y);
  let count = 0;
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      const limit = target - a[i] - a[j];
      let lo = j + 1;
      let hi = a.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (a[mid] < limit) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      count += lo - j - 1;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'Only the values matter for the count, and sorted values make the valid third members a contiguous block.', 'slice copies; sort with x - y compares as numbers rather than as text.', 'Sorting nums in place would change the caller\'s array.', 'Before any binary search or two-pointer pass over values.'),
      N(3, 'Starts the count at zero.', 'No pair has been examined yet.', 'A counter that grows by a whole block at a time.', 'Counting third members one by one would undo the speed-up.', 'Accumulating block sizes instead of single hits.'),
      N(4, 'Fixes the smallest member, a[i].', 'Each position may be the first of a triple in sorted order.', 'i runs over every index of the sorted copy.', 'The same loop as the brute force; the saving is in the third member.', 'The outer loop of "fix some, search the rest".'),
      N(5, 'Fixes the middle member, a[j], right of i.', 'With i and j fixed, only the third member is left to choose.', 'j runs from i + 1 to the end.', 'Keeping j > i keeps each triple counted once.', 'Fixing a pair before searching for the partner.'),
      N(6, 'Works out the bound the third value must stay below.', 'a[i] + a[j] + a[k] < target is the same as a[k] < target - a[i] - a[j].', 'One subtraction gives the limit for this pair.', 'Recomputing the full sum inside the search would repeat the same arithmetic.', 'Turning a sum condition into a single-value bound.'),
      N(7, 'Starts the search window just after j.', 'The third member must sit to the right of j.', 'lo is the first index that is allowed.', 'Searching from 0 would count positions at or before j.', 'Setting the left edge of a lower-bound search.'),
      N(8, 'Ends the search window past the last index.', 'If every remaining value fits, the boundary is the array length.', 'hi is exclusive: the window is lo up to hi - 1.', 'An inclusive hi needs a different loop test and update.', 'A half-open window for a lower-bound search.'),
      N(9, 'Keeps halving while the window is not empty.', 'When lo meets hi, lo is the first index whose value is not below the limit.', 'Each pass throws away about half the window.', 'A linear scan from j + 1 would be O(n) per pair.', 'The loop of every lower-bound binary search.'),
      N(10, 'Picks the middle of the window.', 'Testing the middle halves what is left to search.', 'Math.floor of the average of lo and hi.', 'lo + ((hi - lo) >> 1) avoids overflow in fixed-width languages; small numbers do not need it here.', 'The midpoint step of binary search.'),
      N(11, 'Checks whether the middle value still fits under the limit.', 'If it fits, every value left of it fits too, so the boundary is further right.', 'One comparison against limit.', 'Comparing with <= would count sums equal to target.', 'Deciding which half of a sorted window to keep.'),
      N(12, 'Moves the left edge past the middle.', 'The middle fits, so the first value that does not fit lies to its right.', 'lo becomes mid + 1.', 'lo = mid could loop forever when the window has two cells.', 'Discarding the lower half in a lower-bound search.'),
      N(14, 'Moves the right edge onto the middle.', 'The middle is too big, but it might be the first one that is too big.', 'hi becomes mid, keeping mid as a candidate boundary.', 'hi = mid - 1 would lose that candidate.', 'Discarding the upper half while keeping the candidate.'),
      N(17, 'Adds the size of the fitting block to the count.', 'Positions j + 1 up to lo - 1 all fit, so each makes one triple with i and j.', 'The block has lo - (j + 1) members.', 'Adding 1 per fitting k would bring back the inner loop.', 'Counting a contiguous run of matches by its length.'),
      N(20, 'Returns the total count.', 'Every pair has added the number of third members that work with it.', 'count is 0 when there are fewer than three numbers.', 'No early exit is possible; later pairs can still add triples.', 'The end of a counted search.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'About n²/2 pairs each run one binary search of O(log n) steps; the sorted copy takes O(n) memory.' },
  },
  optimal: {
    name: 'Sort, fix one, squeeze two pointers',
    idea: 'Sort a copy and fix the smallest member a[i]. Put j just after i and k at the end. If a[i] + a[j] + a[k] is below target, then every k\' between j and k also works with j, so add k - j at once and move j up; otherwise k is too big for this j and anything larger, so move k down.',
    watch: ['a', 'i', 'j', 'k', 'sum', 'count'],
    listing: `function solve({ nums, target }) {
  const a = nums.slice().sort((x, y) => x - y);
  let count = 0;
  for (let i = 0; i + 2 < a.length; i++) {
    let j = i + 1;
    let k = a.length - 1;
    while (j < k) {
      const sum = a[i] + a[j] + a[k];
      if (sum < target) {
        count += k - j;
        j++;
      } else {
        k--;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Makes a sorted copy of the numbers, a.', 'The count depends only on values, and sorting lets each pointer move change the sum in a known direction.', 'slice copies; sort with x - y orders by number value.', 'The default sort would put 10 before 9, comparing digits as text.', 'Before any two-pointer squeeze over values.'),
      N(3, 'Starts the count at zero.', 'Nothing has been counted, and short inputs must return 0.', 'A counter that grows by whole runs of k at a time.', 'Collecting triples would cost memory and is not asked for.', 'Counting with block additions.'),
      N(4, 'Fixes the smallest member of the triple, a[i].', 'At least two numbers must remain to its right for a triple.', 'i stops when fewer than two values are left after it.', 'Letting i run to the end is also correct but runs empty passes.', 'The outer loop of 3Sum-style problems.'),
      N(5, 'Puts j just right of i.', 'j is the smaller of the two remaining members.', 'j starts at i + 1, the smallest allowed value for this i.', 'Starting j anywhere else would skip triples.', 'Opening a squeeze from the left end.'),
      N(6, 'Puts k on the largest value.', 'k is the larger of the two remaining members.', 'k starts at the last index.', 'A binary search per j is the O(n² log n) version shown as "better".', 'Opening a squeeze from the right end.'),
      N(7, 'Keeps squeezing while j is left of k.', 'When they meet, there is no pair left for this i.', 'Each pass moves exactly one pointer, so a pass costs at most n steps per i.', 'A nested loop over j and k would be the cubic brute force.', 'The loop of a two-pointer squeeze.'),
      N(8, 'Adds the three values under i, j and k.', 'This is the candidate the decision is based on.', 'A plain sum of a[i], a[j] and a[k].', 'Writing the sum twice in the condition and the update would repeat work.', 'Scoring the current window ends.'),
      N(9, 'Checks whether the sum is below target.', 'The answer decides which pointer can safely move.', 'One strict comparison.', 'Using <= would count sums equal to target.', 'The branch point of every squeeze.'),
      N(10, 'Counts every triple (i, j, k\') with k\' from j + 1 to k.', 'Values between j and k are no bigger than a[k], so each of those sums is also below target.', 'That run has k - j members, added in one step.', 'Adding 1 here would miss the k\' values in between.', 'Counting a whole run that a sorted order guarantees.'),
      N(11, 'Moves j to the next larger value.', 'Every triple using this j has just been counted.', 'j grows by exactly one.', 'Moving k instead would lose triples still waiting for this j.', 'Advancing the left pointer after its pairs are settled.'),
      N(13, 'Moves k to the next smaller value.', 'Even the smallest j left gives a sum of target or more with this k, so k fits with nobody.', 'k shrinks by one.', 'Moving j up would only make the sum larger.', 'Advancing the right pointer when it is too big.'),
      N(17, 'Returns the total count.', 'Every i has counted all of its fitting (j, k) pairs.', 'count stays 0 for inputs with fewer than three numbers.', 'Nothing can be returned earlier: a later i might still add triples.', 'The end of a counted squeeze.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting costs O(n log n); each of n fixed values runs one squeeze of at most n steps. The sorted copy takes O(n) memory (O(log n) if you may sort the input in place).' },
  },
  teaching: {
    statement: 'You get a list of whole numbers and a target. Count how many ways you can choose three different positions i < j < k so that the three values add up to strictly less than the target. Only the number of such triples is needed, not the triples themselves.',
    inputFormat: 'nums: a list of whole numbers (possibly empty, possibly negative). target: one whole number, possibly negative.',
    outputFormat: 'One number: how many index triples have a sum below target.',
    intuition: 'Once the values are sorted and the smallest member is fixed, look at the smallest and largest of the rest. If even with the largest the sum is below target, every value in between works too, so a whole run is counted at once. If the sum is too big, the largest value can be dropped for good.',
    bruteForce: 'Try every triple with three nested loops and count those below target: O(n³) time, O(1) memory.',
    optimal: 'Sort, fix i, and squeeze j and k toward each other, adding k - j whenever the sum fits: O(n²) time after an O(n log n) sort.',
    edgeCases: ['Empty list (or fewer than three numbers) → 0.', 'Negative numbers and a negative target work the same way; nothing assumes positives.', 'A sum exactly equal to target does not count.', 'Repeated values are different positions, so each triple of positions counts separately.'],
    mistakes: ['Adding 1 instead of k - j when the sum fits, which loses the triples in between.', 'Using <= target instead of < target.', 'Sorting numbers with the default sort, which compares them as text.'],
    hints: ['Does the order of the numbers matter for the count? If not, what does sorting give you?', 'With i and j fixed and the array sorted, which values of k work — one, or a whole run?'],
    interview: 'Ask whether the triples are of positions (they are) and confirm the strict inequality. Start from the O(n³) loops, mention sort + binary search at O(n² log n), then the two-pointer squeeze at O(n²). Point out that sorting is allowed because the count does not depend on the original order.',
  },
  examples: [
    { name: 'Mixed signs', raw: { nums: '3, -2, 1, 0', target: '2' }, why: 'Sorted it is -2, 0, 1, 3; one step counts a run of two triples at once, and another has to drop k.' },
    { name: 'Empty list', raw: { nums: '', target: '0' }, why: 'No numbers at all, so there is no triple and the answer is 0.' },
    { name: 'Negative target', raw: { nums: '-1, 5, -1, -1', target: '-2' }, why: 'Only the triple of three -1s sums to -3, which is below -2.' },
    { name: 'Nothing fits', raw: { nums: '5, 6, 7', target: '3' }, why: 'The only triple sums to 18, so every check fails and k keeps moving down.' },
    { name: 'Everything fits', raw: { nums: '1, 1, 2, 2, 3', target: '20' }, why: 'All 10 triples are below 20, so the first check for each i counts the whole run.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 10);
    const span = rand() < 0.5 ? 10 : 100;
    const nums = Array.from({ length: n }, () => randInt(rand, -span, span));
    const target = randInt(rand, -Math.min(100, span * 2), Math.min(100, span * 2));
    return { nums: nums.join(', '), target: S(target) };
  },
});
