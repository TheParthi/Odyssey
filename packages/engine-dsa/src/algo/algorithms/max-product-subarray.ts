import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let best = nums[0];
  let hi = nums[0];
  let lo = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    const a = hi * x;
    const b = lo * x;
    hi = Math.max(x, a, b);
    lo = Math.min(x, a, b);
    best = Math.max(best, hi);
  }
  return best;
}`;

const z = (v: number) => (Object.is(v, -0) ? 0 : v);
const S = (v: number) => String(z(v));

const fnNote = N(1, 'Declares solve, which returns the largest product of any run of consecutive numbers.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; the answer is a single number.', 'Starting with the plainest correct method makes the saving of each later idea visible.', 'A first, obviously correct answer to check faster ones against.');
const bestNote = N(2, 'Starts best at -Infinity, below every possible product.', 'The answer may be negative, so starting at 0 could report a product that does not exist.', 'Any real product is larger than -Infinity, so the first one replaces it.', 'Seeding with nums[0] also works; -Infinity keeps the loops uniform.', 'A maximum over a non-empty set of candidates.');
const startNote = N(3, 'Picks i, the first index of the subarray.', 'Every subarray starts somewhere, so trying every start misses none.', 'i runs from 0 up to the last index of the list.', 'Fixing the start and then the end lists every subarray exactly once.', 'Enumerating all contiguous ranges of a list.');

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Multiply out every subarray from scratch',
  idea: 'Try every start and every end, and multiply the values in between from scratch each time. Obviously correct, but recomputing each product makes it O(n³).',
  listing: `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i; j < nums.length; j++) {
      let prod = 1;
      for (let k = i; k <= j; k++) {
        prod *= nums[k];
      }
      best = Math.max(best, prod);
    }
  }
  return best;
}`,
  syntaxLines: [8, 10, 11, 13],
  notes: [
    fnNote,
    bestNote,
    startNote,
    N(4, 'Picks j, the last index of the subarray.', 'Together with i it names one subarray, nums[i..j].', 'j starts at i, so one-element subarrays are included too.', 'Starting j at i + 1 would skip single numbers, which can be the answer.', 'Enumerating all contiguous ranges of a list.'),
    N(5, 'Resets prod to 1 for this subarray.', 'This approach recomputes every product on its own, from nothing.', 'Multiplying by 1 changes nothing, so 1 is the right starting product.', 'Starting at 0 would make every product 0, a common slip.', 'Recomputing an aggregate over a range from scratch.'),
    N(6, 'Walks k over every index from i to j.', 'Every value of the subarray must be multiplied in.', 'k runs from i up to and including j.', 'This third nested loop is exactly what makes the method cubic.', 'Aggregating a range element by element.'),
    N(7, 'Multiplies nums[k] into the running product.', 'After the loop prod holds the product of nums[i..j].', 'The *= operator multiplies in one value per pass.', 'Calling reduce on a slice does the same work and also copies the slice.', 'Folding a list down to a single value.'),
    N(9, 'Keeps the larger of best and this product.', 'The answer is the largest product over all subarrays.', 'Math.max compares the two numbers and returns the larger.', 'Keeping i and j as well would let the subarray itself be returned.', 'A running maximum over many candidates.'),
    N(12, 'Returns the largest product found.', 'All n(n + 1)/2 subarrays have been multiplied out, so none is missed.', 'A single number, which can be negative or 0.', 'Stopping early is not possible: a later subarray may still be larger.', 'The end of an exhaustive search over ranges.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1)', reason: 'Three nested loops: n(n + 1)/2 subarrays, each multiplied out element by element, about n³/6 steps.' },
  run({ nums }, t) {
    let best = -Infinity;
    t.emit('best', 2, 'best = -Infinity: no product computed yet.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `i = ${String(i)}: try every subarray that starts at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['best', z(best)]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end', 4, `j = ${String(j)}: the subarray from index ${String(i)} to ${String(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j] }), [['i', i], ['j', j], ['best', z(best)]]);
        let prod = 1;
        t.emit('reset', 5, `prod = 1: the product of indices ${String(i)}…${String(j)} is rebuilt from nothing.`, arrayViz(nums, { marks: { i, j }, range: [i, j] }), [['i', i], ['j', j], ['prod', prod]]);
        for (let k = i; k <= j; k++) {
          t.emit('visit', 6, `k = ${String(k)}: multiply in nums[${String(k)}] = ${String(nums[k])}.`, arrayViz(nums, { marks: { i, j, k }, range: [i, j], highlight: [k] }), [['i', i], ['j', j], ['k', k], ['prod', z(prod)]]);
          const old = prod;
          prod *= nums[k] ?? 0;
          t.emit('mul', 7, `prod = ${S(old)} × ${String(nums[k])} = ${S(prod)}.`, arrayViz(nums, { marks: { i, j, k }, range: [i, j], highlight: [k] }), [['i', i], ['j', j], ['k', k], ['prod', z(prod)]]);
        }
        const better = prod > best;
        best = Math.max(best, prod);
        t.emit('best', 9, better ? `${S(prod)} is the largest product so far: best = ${S(best)}.` : `${S(prod)} does not beat best (${S(best)}).`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: better ? [i, j] : null }), [['i', i], ['j', j], ['prod', z(prod)], ['best', z(best)]]);
      }
    }
    t.emit('done', 12, `The largest product of any subarray is ${S(best)}.`, arrayViz(nums), [['best', z(best)]]);
    return z(best);
  },
};

const better: Approach<In, number> = {
  key: 'better',
  name: 'Running product from every start',
  idea: 'Fix a start and grow the end one step at a time, multiplying each new value into a running product. It drops the innermost loop but still checks all n(n + 1)/2 subarrays: O(n²).',
  listing: `function solve({ nums }) {
  let best = -Infinity;
  for (let i = 0; i < nums.length; i++) {
    let prod = 1;
    for (let j = i; j < nums.length; j++) {
      prod *= nums[j];
      best = Math.max(best, prod);
    }
  }
  return best;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    N(1, 'Declares solve, which returns the largest product of any run of consecutive numbers.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; each start reuses one running product.', "It keeps the brute force's two outer loops but drops the third one.", 'A quadratic answer that is still simple to trust.'),
    bestNote,
    startNote,
    N(4, 'Resets prod to 1 for a new start index.', 'A product that began at another start does not belong to these subarrays.', 'Multiplying by 1 changes nothing, so 1 is the right starting product.', 'Resetting once per start, not once per subarray, removes a whole loop.', 'Running totals restarted at each anchor point.'),
    N(5, 'Grows the subarray one index at a time, from i to the end.', 'Each new j is the previous subarray times exactly one more value.', 'j starts at i, so the one-element subarray comes first.', 'Growing the range keeps the product valid without recomputing it.', 'Incremental computation over growing ranges.'),
    N(6, 'Multiplies nums[j] into the running product.', 'Now prod is the product of nums[i..j], updated in one step.', 'The *= operator multiplies in the newly included value.', "This one-step update replaces the brute force's whole inner loop.", 'Maintaining an aggregate as a range grows.'),
    N(7, 'Keeps the larger of best and this product.', 'Every subarray starting at i is a candidate as soon as it is formed.', 'Math.max compares the two numbers and returns the larger.', 'Checking after every multiplication means no end index is skipped.', 'A running maximum over many candidates.'),
    N(10, 'Returns the largest product found.', 'Every start has been grown to every end, so no subarray is missed.', 'A single number, which can be negative or 0.', 'The optimal approach gets the same answer in one pass by tracking hi and lo.', 'The end of an exhaustive search over ranges.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit every subarray once, and the running product makes each visit O(1).' },
  run({ nums }, t) {
    let best = -Infinity;
    t.emit('best', 2, 'best = -Infinity: no product computed yet.', arrayViz(nums), [['best', best]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `i = ${String(i)}: grow subarrays that start at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['best', z(best)]]);
      let prod = 1;
      t.emit('reset', 4, `prod = 1: a fresh running product for start ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['prod', prod]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end', 5, `j = ${String(j)}: extend the subarray to index ${String(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j] }), [['i', i], ['j', j], ['prod', z(prod)]]);
        const old = prod;
        prod *= nums[j] ?? 0;
        t.emit('mul', 6, `prod = ${S(old)} × ${String(nums[j])} = ${S(prod)}, the product of indices ${String(i)}…${String(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j] }), [['i', i], ['j', j], ['prod', z(prod)]]);
        const up = prod > best;
        best = Math.max(best, prod);
        t.emit('best', 7, up ? `${S(prod)} is the largest product so far: best = ${S(best)}.` : `${S(prod)} does not beat best (${S(best)}).`, arrayViz(nums, { marks: { i, j }, range: [i, j], best: up ? [i, j] : null }), [['i', i], ['j', j], ['prod', z(prod)], ['best', z(best)]]);
      }
    }
    t.emit('done', 10, `The largest product of any subarray is ${S(best)}.`, arrayViz(nums), [['best', z(best)]]);
    return z(best);
  },
};

export const maxProductSubarray: AlgorithmDef<In, number> = {
  id: 'max-product-subarray',
  title: 'Maximum product subarray',
  source: tufCredit(48, 'Maximum Product Subarray in an Array', 121, [tufPage('maximum-product-subarray-in-an-array', 'Maximum Product Subarray in an Array'), leetcode('maximum-product-subarray', 152, 'Maximum Product Subarray')]),
  family: 'dp',
  catalogueIds: ['t0048'],
  optimalName: 'Track the largest and smallest product ending here',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -9 to 9, commas between. Up to 12.' }],
  limits: '1–12 numbers, each from -9 to 9 (keeps every product exact).',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -9, hi: 9 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    let best = nums[0] ?? 0;
    let hi = best;
    let lo = best;
    const v = (i?: number): Array<[string, unknown]> => [...(i === undefined ? [] : [['i', i] as [string, unknown]]), ['hi', z(hi)], ['lo', z(lo)], ['best', z(best)]];
    t.emit('best', 2, `best = ${String(best)}: a one-element subarray is always a candidate.`, arrayViz(nums, { highlight: [0] }), [['best', best]]);
    t.emit('hi', 3, `hi = ${String(hi)}: the largest product of a subarray ending at index 0.`, arrayViz(nums, { highlight: [0] }), [['hi', hi], ['best', best]]);
    t.emit('lo', 4, `lo = ${String(lo)}: the smallest such product. It matters because a negative times a negative is large.`, arrayViz(nums, { highlight: [0] }), v());
    for (let i = 1; i < nums.length; i++) {
      t.emit('visit', 5, `i = ${String(i)}: extend every subarray ending at ${String(i - 1)}, or start fresh here.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v(i));
      const x = nums[i] ?? 0;
      t.emit('x', 6, `x = ${String(x)} ${x < 0 ? '(negative: hi and lo will swap roles)' : x === 0 ? '(zero: every product through here is 0)' : '(positive)'}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [...v(i), ['x', x]]);
      const a = hi * x;
      t.emit('a', 7, `a = hi × x = ${String(z(hi))} × ${String(x)} = ${String(z(a))}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [...v(i), ['x', x], ['a', z(a)]]);
      const b = lo * x;
      t.emit('b', 8, `b = lo × x = ${String(z(lo))} × ${String(x)} = ${String(z(b))}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [...v(i), ['x', x], ['a', z(a)], ['b', z(b)]]);
      hi = Math.max(x, a, b);
      t.emit('new-hi', 9, `hi = max(${String(x)}, ${String(z(a))}, ${String(z(b))}) = ${String(z(hi))}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [...v(i), ['x', x], ['a', z(a)], ['b', z(b)]]);
      lo = Math.min(x, a, b);
      t.emit('new-lo', 10, `lo = min(${String(x)}, ${String(z(a))}, ${String(z(b))}) = ${String(z(lo))}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [...v(i), ['x', x], ['a', z(a)], ['b', z(b)]]);
      best = Math.max(best, hi);
      t.emit('best', 11, `best = ${String(z(best))}, the largest product ending anywhere so far.`, arrayViz(nums, { marks: { i }, highlight: [i] }), v(i));
    }
    t.emit('done', 13, `The largest product of any subarray is ${String(z(best))}.`, arrayViz(nums), v());
    return z(best);
  },
  oracle({ nums }) {
    let best = -Infinity;
    for (let i = 0; i < nums.length; i++) {
      let p = 1;
      for (let j = i; j < nums.length; j++) {
        p *= nums[j] ?? 0;
        if (p > best) best = p;
      }
    }
    return z(best);
  },
  format: (o) => String(z(o)),
  listing,
  syntaxLines: [12, 14],
  notes: [
    { line: 1, what: 'Declares the function; the input is one array of whole numbers.', why: 'The answer is the largest product of a contiguous, non-empty run.', how: 'The array is only read, never changed.', choice: 'Products need care with zeros and signs that sums do not.', when: 'Multiplicative versions of Kadane-style problems.' },
    { line: 2, what: 'Seeds the answer with the first element.', why: 'A one-element subarray always exists, so the answer can be negative.', how: '[-3] answers -3.', choice: 'Seeding with 0 would be wrong for an all-negative single element.', when: 'Maximum over non-empty choices.' },
    { line: 3, what: 'hi: the largest product of a subarray ending here.', why: 'This is the state that gets extended.', how: 'Starts as nums[0].', choice: 'Unlike Kadane, one state is not enough — see line 4.', when: 'DP over "best ending here".' },
    { line: 4, what: 'lo: the smallest product of a subarray ending here.', why: 'A very negative product becomes very positive after one more negative.', how: 'Starts as nums[0].', choice: 'Tracking both extremes is the key idea; without lo, [-2, 3, -4] fails.', when: 'Any DP where a sign flip can swap best and worst.' },
    { line: 5, what: 'Visits each later index.', why: 'Each index ends some subarrays; all are considered via hi and lo.', how: 'n − 1 iterations.', choice: 'One pass instead of every start and end (O(n²), the oracle).', when: 'Linear DP over an array.' },
    { line: 6, what: 'Names the current value.', why: 'It is used three times below.', how: 'A local constant.', choice: 'Naming it keeps lines 7–10 readable.', when: 'Any value read more than once.' },
    { line: 7, what: 'Extends the largest product with x.', why: 'If x is positive, this is likely the new largest.', how: 'One multiplication.', choice: 'Computed before hi changes, so line 10 still sees the old hi.', when: 'Computing candidates before updating state.' },
    { line: 8, what: 'Extends the smallest product with x.', why: 'If x is negative, this is likely the new largest.', how: 'One multiplication.', choice: 'Using the old lo; updating hi first and then reading it here is a classic bug.', when: 'Simultaneous updates.' },
    { line: 9, what: 'New largest product ending here.', why: 'It is x alone, or x extending the best or worst run.', how: 'Max of three candidates.', choice: 'Including x alone handles restarting after a zero.', when: 'Restart-or-extend decisions.' },
    { line: 10, what: 'New smallest product ending here.', why: 'Kept for the next negative number.', how: 'Min of the same three.', choice: 'Swapping hi and lo when x < 0 is an equivalent formulation.', when: 'Tracking both extremes.' },
    { line: 11, what: 'Updates the overall best.', why: 'The best subarray can end at any index.', how: 'best never decreases.', choice: 'Checked every iteration so the last index is not missed.', when: 'Running maximum over all positions.' },
    { line: 13, what: 'Returns the largest product.', why: 'Every end index has been considered.', how: 'A single number.', choice: 'Track start indices too if the subarray itself is needed.', when: 'End of a linear DP.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with three numbers of state (hi, lo, best) and constant work per element.' },
  teaching: {
    statement: 'Given a list of whole numbers, find the largest product you can get by multiplying a run of one or more consecutive numbers.',
    inputFormat: 'A non-empty list of whole numbers (here from -9 to 9).',
    outputFormat: 'One number: the largest product.',
    intuition: 'Keep both the largest and the smallest product ending at each index: a negative number turns the smallest into the largest.',
    bruteForce: 'Multiply out every subarray from scratch: O(n³). Keeping a running product for each start brings it to O(n²).',
    optimal: 'Track hi and lo ending at each index and a global best: O(n) time, O(1) memory.',
    edgeCases: ['Zeros split the array into independent pieces.', 'One negative number alone.', 'An even number of negatives makes the whole stretch positive.'],
    mistakes: ['Tracking only the maximum, as in Kadane.', 'Updating hi before computing lo from the old hi.', 'Seeding best with 0.'],
    hints: ['What happens to the smallest product when you multiply by a negative number?', 'Which three candidates can the best product ending at i come from?'],
    interview: 'Start from Kadane, show the counterexample [-2, 3, -4], then add lo.',
  },
  examples: [
    { name: 'Two negatives', raw: { nums: '-2, 3, -4' }, why: 'The whole array multiplies to 24; tracking only hi misses it.' },
    { name: 'Zero in the middle', raw: { nums: '2, 3, -2, 4, 0, 5' }, why: 'The zero resets everything; the answer is 6.' },
    { name: 'Single negative', raw: { nums: '-3' }, why: 'The answer is negative.' },
  ],
  generate(rand) {
    // About one input in five is drawn at the stated limits (10 to 12 numbers of size 6 to 9), so the
    // hidden tests reach products past 2^31 and the Java and C++ answer type is inferred as 64-bit.
    if (rand() < 0.2) {
      const n = randInt(rand, 10, 12);
      return { nums: Array.from({ length: n }, () => (rand() < 0.5 ? -1 : 1) * randInt(rand, 6, 9)).join(', ') };
    }
    const n = randInt(rand, 1, 10);
    return { nums: Array.from({ length: n }, () => randInt(rand, -5, 5)).join(', ') };
  },
};
