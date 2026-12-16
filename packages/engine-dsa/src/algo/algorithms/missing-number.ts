import { err, intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { hashViz } from './basics/kit.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const n = nums.length;
  let missing = (n * (n + 1)) / 2;
  for (let i = 0; i < n; i++) {
    missing -= nums[i];
  }
  return missing;
}`;

const S = String;
const fnNote = N(1, 'Declares solve, which finds the one value of 0…n that is absent.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; nums is only read, never changed.', 'Returning -1 for "nothing missing" is not needed: one value is always absent.', 'Finding a gap in a range of IDs or slots.');
const nNote = N(2, 'Names the length of the list n.', 'The possible values run from 0 to n, so n sets the range to check.', 'A constant read once from nums.length.', 'Writing nums.length everywhere works but is harder to read.', 'Whenever a size is used more than once.');

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Search the list for each value',
  idea: 'Try each candidate 0, 1, 2, … in turn and scan the whole list for it; the first candidate the scan cannot find is the answer. Needs no extra memory, but up to n scans of n values is O(n²).',
  listing: `function solve({ nums }) {
  const n = nums.length;
  for (let v = 0; v < n; v++) {
    let found = false;
    for (let i = 0; i < n; i++) {
      if (nums[i] === v) {
        found = true;
        break;
      }
    }
    if (!found) {
      return v;
    }
  }
  return n;
}`,
  syntaxLines: [9, 10, 13, 14, 16],
  notes: [
    fnNote,
    nNote,
    N(3, 'Tries each candidate value v from 0 up to n − 1.', 'One of 0…n is absent; checking them in order finds it.', 'v stops before n; if every smaller value is present, n is the answer.', 'Checking n inside the loop too would also work, at one more scan.', 'Trying every candidate answer in turn.'),
    N(4, 'Starts by assuming v is not in the list.', 'The scan below sets the flag only if it meets v.', 'A boolean reset for every new candidate.', 'Using nums.includes(v) hides the same scan inside one call.', 'Flag-and-scan searches.'),
    N(5, 'Scans every position of the list for v.', 'v could be stored anywhere, because the list is in no order.', 'i runs over all n positions unless the scan stops early.', 'Sorting first would let a binary search replace this scan.', 'Linear search in unsorted data.'),
    N(6, 'Compares the value at i with the candidate v.', 'A match proves v is present, so it is not the answer.', 'Strict equality between two whole numbers.', 'Nothing simpler tests whether two numbers are equal.', 'Looking for one particular value.'),
    N(7, 'Records that v was found in the list.', 'The check after the scan needs to know the result.', 'Sets the flag to true for this candidate.', 'Returning from inside the loop would need a helper function.', 'Remembering the result of a search.'),
    N(8, 'Stops scanning as soon as v is found.', 'The rest of the list cannot change the answer for this v.', 'break leaves only the inner loop; the outer one moves to v + 1.', 'Scanning to the end anyway gives the same result, more slowly.', 'Early exit from a search loop.'),
    N(11, 'Checks whether the scan failed to find v.', 'A candidate missing from the whole list is the absent value.', 'Negates the flag left by the scan.', 'Counting matches instead of a flag works but is more state.', 'Acting on the result of a search.'),
    N(12, 'Returns v, the value that is not in the list.', 'Exactly one value is absent, so the first one not found is it.', 'An early return ends both loops at once.', 'Continuing to look would waste time; there is only one gap.', 'Stopping at the first counterexample.'),
    N(15, 'Returns n when every value 0…n − 1 was found.', 'With all smaller values present, the top of the range is the gap.', 'Reached only after the outer loop runs out of candidates.', 'Letting the loop run to v <= n would also reach n, at one more scan.', 'The fall-through answer after a full search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to n candidates, each scanned against all n values, with only a flag and two counters stored.' },
  run({ nums }, t) {
    const n = nums.length;
    t.emit('n', 2, `n = ${S(n)}: the candidates are 0 to ${S(n)}.`, arrayViz(nums), [['n', n]]);
    for (let v = 0; ; v++) {
      if (v >= n) {
        t.emit('end', 3, `v = ${S(v)}: every value from 0 to ${S(n - 1)} was found.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['v', v]]);
        break;
      }
      t.emit('candidate', 3, `Candidate v = ${S(v)}: is it in the list?`, arrayViz(nums), [['v', v]]);
      let found = false;
      t.emit('flag', 4, `found = false until the scan meets ${S(v)}.`, arrayViz(nums), [['v', v], ['found', false]]);
      for (let i = 0; i < n; i++) {
        t.emit('scan', 5, `i = ${S(i)}: look at ${S(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['v', v], ['i', i]]);
        const hit = nums[i] === v;
        t.emit('compare', 6, hit ? `${S(nums[i])} equals ${S(v)}: v is present.` : `${S(nums[i])} is not ${S(v)}; keep looking.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['v', v], ['i', i]]);
        if (hit) {
          found = true;
          t.emit('found', 7, `found = true for v = ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: [i] }), [['found', true]]);
          t.emit('break', 8, `Stop scanning: ${S(v)} is not the missing value.`, arrayViz(nums, { marks: { i }, settled: [i] }), [['v', v]]);
          break;
        }
      }
      t.emit('check', 11, found ? `${S(v)} was found, so try the next candidate.` : `The scan never met ${S(v)}.`, arrayViz(nums), [['v', v], ['found', found]]);
      if (!found) {
        t.emit('return', 12, `${S(v)} is the missing number.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', v]]);
        return v;
      }
    }
    t.emit('return', 15, `Nothing below ${S(n)} is missing, so the answer is ${S(n)}.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['answer', n]]);
    return n;
  },
};

const better: Approach<In, number> = {
  key: 'better',
  name: 'Mark what is present, then find the gap',
  idea: 'One pass ticks off each value in a table of n + 1 slots; a second walk stops at the first unticked slot. That is O(n) time, but the table costs O(n) memory that the sum trick avoids.',
  listing: `function solve({ nums }) {
  const n = nums.length;
  const seen = new Array(n + 1).fill(false);
  for (let i = 0; i < n; i++) {
    seen[nums[i]] = true;
  }
  let v = 0;
  while (seen[v]) {
    v++;
  }
  return v;
}`,
  syntaxLines: [6, 10, 12],
  notes: [
    fnNote,
    nNote,
    N(3, 'Creates a table of n + 1 flags, one per possible value 0…n.', 'Each value can then be ticked off in constant time.', 'new Array(n + 1).fill(false) makes every flag start as absent.', 'A Set of the values works too, with hashing instead of indexing.', 'Counting or marking values in a small known range.'),
    N(4, 'Reads every value in the list once.', 'Every present value must be ticked off before looking for the gap.', 'i runs over all n positions.', 'A for...of loop over nums reads the same values.', 'Building a lookup table from a list.'),
    N(5, 'Ticks off the value found at position i.', 'The value itself is used as the index of its flag.', 'seen[nums[i]] = true; values are all in 0…n, so the index is valid.', 'A Set.add would do the same without the size limit.', 'Direct-address tables for small value ranges.'),
    N(7, 'Starts the search for the gap at value 0.', 'The answer is the smallest value whose flag was never set.', 'v counts upward from the bottom of the range.', 'A for loop with a return inside does the same walk.', 'Scanning a table for its first empty slot.'),
    N(8, 'Keeps going while value v was ticked off.', 'A ticked value is present, so it cannot be the missing one.', 'Stops at the first false flag; one is guaranteed to exist.', 'Without the guarantee, the loop would also need v <= n.', 'Finding the first gap in a marked range.'),
    N(9, 'Moves on to the next value.', 'v was present, so the gap must be higher up.', 'v grows by one each time round the loop.', 'Nothing simpler steps through the values in order.', 'Advancing a counter during a search.'),
    N(11, 'Returns the first value whose flag is still false.', 'That value never appeared in the list, so it is the missing one.', 'v is the index where the while loop stopped.', 'Returning n when the loop runs off the end is not needed here.', 'The end of a mark-then-scan search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to tick off the values and one walk to find the gap, but the table holds n + 1 flags.' },
  run({ nums }, t) {
    const n = nums.length;
    t.emit('n', 2, `n = ${S(n)}: the possible values are 0 to ${S(n)}.`, arrayViz(nums), [['n', n]]);
    const seen = new Array<boolean>(n + 1).fill(false);
    const table = () => seen.map((b, k) => [S(k), b ? 'present' : 'absent'] as const);
    t.emit('table', 3, `A table of ${S(n + 1)} flags, all absent so far.`, hashViz(nums, table(), null, null), [['seen', [...seen]]]);
    for (let i = 0; i < n; i++) {
      t.emit('visit', 4, `i = ${S(i)}: the value here is ${S(nums[i])}.`, hashViz(nums, table(), i, null), [['i', i]]);
      seen[nums[i] ?? 0] = true;
      t.emit('mark', 5, `Tick off ${S(nums[i])} as present.`, hashViz(nums, table(), i, S(nums[i]), true), [['seen', [...seen]]]);
    }
    let v = 0;
    t.emit('start', 7, 'Look for the first value still marked absent, from 0.', hashViz(nums, table(), null, S(v)), [['v', v]]);
    for (;;) {
      const here = seen[v] === true;
      t.emit('test', 8, here ? `${S(v)} is present, so it is not the gap.` : `${S(v)} is still absent: the gap is here.`, hashViz(nums, table(), null, S(v), here), [['v', v]]);
      if (!here) break;
      v++;
      t.emit('step', 9, `Move on to the value ${S(v)}.`, hashViz(nums, table(), null, S(v)), [['v', v]]);
    }
    t.emit('return', 11, `${S(v)} never appeared, so it is the missing number.`, hashViz(nums, table(), null, S(v), false), [['answer', v]]);
    return v;
  },
};

export const missingNumber: AlgorithmDef<In, number> = {
  id: 'missing-number',
  title: 'Find the missing number in 0…n',
  source: tufCredit(116, 'Find missing number', 99, [tufPage('find-missing-number', 'Find missing number'), leetcode('missing-number', 268, 'Missing Number')]),
  family: 'math',
  catalogueIds: ['t0116'],
  optimalName: 'Expected sum minus actual sum',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'n different whole numbers from 0 to n, one missing, any order. Up to 16.' }],
  limits: '1–16 different numbers, each from 0 to n where n is how many you enter.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: 0, hi: 16 });
    if (!nums.ok) return nums;
    const n = nums.input.length;
    const over = nums.input.find((v) => v > n);
    if (over !== undefined) return err('nums', `With ${String(n)} numbers the range is 0 to ${String(n)}; ${String(over)} is outside it.`);
    const seen = new Set<number>();
    for (const v of nums.input) {
      if (seen.has(v)) return err('nums', `${String(v)} appears twice. Every number must be different, so exactly one of 0…${String(n)} is missing.`);
      seen.add(v);
    }
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    const n = nums.length;
    t.emit('n', 2, `n = ${String(n)}: the full range would be 0…${String(n)}, which is ${String(n + 1)} numbers. ${String(n)} are present, so one is missing.`, arrayViz(nums), [['n', n]]);
    let missing = (n * (n + 1)) / 2;
    t.emit('total', 3, `0 + 1 + … + ${String(n)} = ${String(n)}·${String(n + 1)}/2 = ${String(missing)}. Subtract what is present; what remains is what is absent.`, arrayViz(nums), [['n', n], ['missing', missing]]);
    for (let i = 0; i < n; i++) {
      t.emit('visit', 4, `i = ${String(i)}: the number here is ${String(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i }, (_, k) => k) }), [['i', i], ['missing', missing]]);
      missing -= nums[i] ?? 0;
      t.emit('subtract', 5, `missing = ${String(missing + (nums[i] ?? 0))} − ${String(nums[i])} = ${String(missing)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: Array.from({ length: i + 1 }, (_, k) => k) }), [['i', i], ['missing', missing]]);
    }
    t.emit('done', 7, `Everything present has been subtracted. ${String(missing)} is the one number in 0…${String(n)} that never appeared.`, arrayViz(nums, { settled: nums.map((_, k) => k) }), [['missing', missing]]);
    return missing;
  },
  oracle({ nums }) {
    // Independent: mark what is present, then look for the gap.
    const present = new Set(nums);
    for (let v = 0; v <= nums.length; v++) if (!present.has(v)) return v;
    return -1;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [6, 8],
  notes: [
    { line: 1, what: 'Declares the function; the input holds n different numbers from 0 to n.', why: 'Exactly one of the n + 1 possible values is absent.', how: 'The array is only read, never changed.', choice: 'Any order is accepted; sorting first would also find the gap but costs O(n log n).', when: 'Finding a gap in an ID range.' },
    { line: 2, what: 'Names the array length n.', why: 'The range 0…n depends on it.', how: 'A constant, read once.', choice: 'Naming it once keeps the formula on line 3 readable.', when: 'Whenever a size is used more than once.' },
    { line: 3, what: 'Starts with the sum of every number 0…n.', why: 'Total of all values minus the values present leaves the missing one.', how: 'Gauss: 0 + 1 + … + n = n(n + 1)/2.', choice: 'XOR-ing 0…n with every element gives the same answer without any risk of overflow in fixed-width languages.', when: 'Find-the-one-absent problems.' },
    { line: 4, what: 'Visits each present number once.', why: 'Each must be subtracted.', how: 'n iterations, one subtraction each.', choice: 'One pass; a boolean "seen" array also works but needs O(n) memory.', when: 'Any accumulate-over-array loop.' },
    { line: 5, what: 'Subtracts the number present here.', why: 'What remains after all subtractions is exactly the absent value.', how: 'Running difference.', choice: 'Subtracting as you go avoids holding a second sum; in Java or C++ watch for int overflow with large n — use long, or XOR.', when: 'Maintaining a running total.' },
    { line: 7, what: 'Returns the missing number.', why: 'Total − (sum of present) = the one absent value.', how: 'A single number.', choice: 'The oracle here instead marks presence and scans for the gap: same answer, different method.', when: 'End of an accumulate-and-compare.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'A constant-time formula and one subtraction per element; one running number.' },
  teaching: {
    statement: 'You are given n different whole numbers, each between 0 and n inclusive. Exactly one number in that range is absent. Return it.',
    inputFormat: 'n different whole numbers from 0 to n, any order.',
    outputFormat: 'The one number from 0 to n that is absent.',
    intuition: 'You know what the whole range adds up to. Take away everything you were given; the leftover is the one you were not given.',
    bruteForce: 'For each v from 0 to n, search the array for v: O(n²). Ticking off values in a table of n + 1 flags and then finding the unticked one is O(n) time but O(n) memory.',
    optimal: 'Sum formula minus the array sum (or XOR of 0…n with the array): O(n) time, O(1) memory.',
    edgeCases: ['Missing 0 → answer 0.', 'Missing n → answer n.', 'n = 1: [0] → 1, [1] → 0.'],
    mistakes: ['Using 1…n instead of 0…n.', 'Integer overflow of the sum in fixed-width languages.', 'Assuming the array is sorted.'],
    hints: ['What do 0…n add up to?', 'What is the difference between that and what you were given?'],
    interview: 'Offer the sum formula, then the XOR version as the overflow-safe alternative.',
  },
  examples: [
    { name: 'Missing in the middle', raw: { nums: '4, 0, 1, 3' }, why: 'Range 0…4; 2 is absent.' },
    { name: 'Missing the top', raw: { nums: '0, 1, 2, 3' }, why: 'The answer is n itself.' },
    { name: 'Missing zero', raw: { nums: '1, 2' }, why: 'The answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    const all = Array.from({ length: n + 1 }, (_, k) => k);
    all.splice(randInt(rand, 0, n), 1);
    for (let k = all.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [all[k], all[j]] = [all[j] ?? 0, all[k] ?? 0];
    }
    return { nums: all.join(', ') };
  },
};
