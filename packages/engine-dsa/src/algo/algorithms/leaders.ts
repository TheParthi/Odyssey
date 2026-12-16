import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const out = [];
  let max = -Infinity;
  for (let i = nums.length - 1; i >= 0; i--) {
    if (nums[i] > max) {
      out.push(nums[i]);
      max = nums[i];
    }
  }
  return out.reverse();
}`;

const bruteListing = `function solve({ nums }) {
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    let leader = true;
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] >= nums[i]) {
        leader = false;
        break;
      }
    }
    if (leader) {
      out.push(nums[i]);
    }
  }
  return out;
}`;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Check everything to the right of each element',
  idea: 'Straight from the definition: for each element, look at every element after it. If any of them is greater or equal, it is not a leader; otherwise it is. Correct and already in left-to-right order, but about n² / 2 comparisons.',
  listing: bruteListing,
  syntaxLines: [9, 10, 13, 14, 16],
  notes: [
    N(1, 'Declares solve, which returns every leader of the list.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input object is destructured; the list is only read, never changed.', 'Returning the values; returning their indices would be a one-word change.', 'Any check of an element against all the elements after it.'),
    N(2, 'Creates the empty list of leaders.', 'Leaders are appended as they are confirmed, left to right.', 'An array literal that grows with push.', 'Scanning left to right means no reversal is needed at the end.', 'Collecting results during a forward scan.'),
    N(3, 'Picks each element in turn as a candidate leader.', 'Every element must be tested against the definition.', 'i runs from index 0 to the last index.', 'The optimal approach scans the other way and never rescans.', 'Testing every position against a rule.'),
    N(4, 'Assumes the candidate is a leader until proved otherwise.', 'One larger-or-equal element on the right is enough to disprove it.', 'A boolean flag that the inner loop may switch off.', 'A helper function returning early would do the same job.', 'Searching for a counterexample.'),
    N(5, 'Walks every element to the right of the candidate.', 'A leader must beat all of them, so all of them are checked.', 'j starts just after i and runs to the end.', 'Keeping the maximum of the right side avoids this rescan.', 'Comparing one item with all later items.'),
    N(6, 'Asks whether this right-side element is at least as big.', 'If it is, the candidate is not strictly greater than everything to its right.', 'The comparison uses >= because equal values disqualify a leader.', 'Using > would wrongly count the first of two equal values.', 'Checking a strict "greater than all" rule.'),
    N(7, 'Marks the candidate as not a leader.', 'A right-side element at least as large was found.', 'The flag becomes false and stays false for this candidate.', 'Pushing directly and removing later would be messier.', 'Recording that a counterexample exists.'),
    N(8, 'Stops scanning the right side early.', 'One counterexample is enough; the rest cannot change the verdict.', 'break leaves only the inner loop, not the outer one.', 'Scanning on would be correct but does needless work.', 'Early exit once a search has its answer.'),
    N(11, 'Checks whether the candidate survived the whole right side.', 'Only then is it strictly greater than everything after it.', 'Reads the flag the inner loop may have turned off.', 'Comparing j with nums.length after the loop is a trickier alternative.', 'Acting on the result of a search.'),
    N(12, 'Appends the confirmed leader to the output list.', 'It beat every element to its right, so it belongs in the answer.', 'push adds it at the end, keeping the original left-to-right order.', 'Storing the index instead is a small change if indices are wanted.', 'Accumulating results in input order.'),
    N(15, 'Returns the leaders in their original order.', 'Every candidate has been tested against its right side.', 'A plain return of the list built above.', 'No reversal is needed because the scan went left to right.', 'The end of an all-candidates scan.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1) besides the output', reason: 'Each element is compared with up to all elements to its right, about n² / 2 comparisons; only a flag is stored.' },
  run({ nums }, t) {
    const out: number[] = [];
    const chosen: number[] = [];
    t.emit('out', 2, 'out starts empty; leaders are added left to right.', arrayViz(nums), [['out', out]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('candidate', 3, `i = ${String(i)}: is ${String(x)} a leader?`, arrayViz(nums, { marks: { i }, highlight: [i], settled: chosen }), [['i', i], ['out', out]]);
      let leader = true;
      t.emit('assume', 4, `Assume ${String(x)} is a leader until something on its right is at least as big.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: chosen, range: i + 1 < nums.length ? [i + 1, nums.length - 1] : null }), [['i', i], ['leader', leader]]);
      for (let j = i + 1; j < nums.length; j++) {
        const y = nums[j] ?? 0;
        t.emit('scan', 5, `j = ${String(j)}: look at ${String(y)} to the right of ${String(x)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], settled: chosen }), [['i', i], ['j', j], ['leader', leader]]);
        const beaten = y >= x;
        t.emit('compare', 6, beaten ? `${String(y)} ≥ ${String(x)}: ${String(x)} is not strictly greater than it.` : `${String(y)} < ${String(x)}: ${String(x)} still beats everything seen so far.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], settled: chosen }), [['i', i], ['j', j], ['leader', leader]]);
        if (beaten) {
          leader = false;
          t.emit('fail', 7, `${String(x)} is not a leader.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: chosen }), [['i', i], ['j', j], ['leader', leader]]);
          t.emit('break', 8, 'Stop looking right: the verdict cannot change.', arrayViz(nums, { marks: { i, j }, settled: chosen }), [['i', i], ['leader', leader]]);
          break;
        }
      }
      t.emit('check', 11, leader ? `${String(x)} beat everything to its right.` : `${String(x)} was beaten, so it is skipped.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: chosen }), [['i', i], ['leader', leader]]);
      if (leader) {
        out.push(x);
        chosen.push(i);
        t.emit('push', 12, `Append ${String(x)}: out is now [${out.join(', ')}].`, arrayViz(nums, { marks: { i }, settled: chosen }), [['i', i], ['out', out]]);
      }
    }
    t.emit('done', 15, `The leaders, left to right: [${out.join(', ')}].`, arrayViz(nums, { settled: chosen }), [['out', out]]);
    return out;
  },
};

export const leaders: AlgorithmDef<In, number[]> = {
  id: 'leaders',
  title: 'Leaders in an array',
  source: credit(512, 'Leaders in an Array', 103, 'leaders-in-an-array'),
  family: 'array',
  catalogueIds: ['t0512'],
  optimalName: 'Right-to-left scan with a running maximum',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const out: number[] = [];
    const chosen: number[] = [];
    let max = -Infinity;
    t.emit('out', 2, 'out collects the leaders, found from right to left.', arrayViz(nums), [['out', out]]);
    t.emit('max', 3, 'max = −Infinity: nothing lies to the right of the last element, so it beats "nothing".', arrayViz(nums), [['out', out], ['max', max]]);
    for (let i = nums.length - 1; i >= 0; i--) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${String(i)}: everything to the right has been scanned; its largest value is ${max === -Infinity ? 'none yet' : String(max)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: chosen, range: i + 1 < nums.length ? [i + 1, nums.length - 1] : null }), [['i', i], ['max', max], ['out', out]]);
      t.emit('compare', 5, x > max ? `${String(x)} > ${max === -Infinity ? '−Infinity' : String(max)}: larger than everything to its right, so it is a leader.` : `${String(x)} ≤ ${String(max)}: something to its right is at least as big, so it is not a leader.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: chosen }), [['i', i], ['max', max], ['out', out]]);
      if (x > max) {
        out.push(x);
        chosen.push(i);
        t.emit('push', 6, `Record ${String(x)} as a leader.`, arrayViz(nums, { marks: { i }, settled: chosen }), [['i', i], ['max', max], ['out', out]]);
        max = x;
        t.emit('max', 7, `max = ${String(x)}: the largest value from index ${String(i)} to the end.`, arrayViz(nums, { marks: { i }, settled: chosen }), [['i', i], ['max', max], ['out', out]]);
      }
    }
    const res = [...out].reverse();
    t.emit('done', 10, `Reverse so the leaders appear in their original left-to-right order: [${res.join(', ')}].`, arrayViz(nums, { settled: chosen }), [['out', res]]);
    return res;
  },
  oracle({ nums }) {
    // Independent: check every element against everything to its right.
    return nums.filter((x, i) => nums.slice(i + 1).every((y) => x > y));
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [8, 9, 11],
  notes: [
    { line: 1, what: 'Declares the function; it returns every leader of the array.', why: 'A leader is larger than every element to its right.', how: 'The array is only read, never changed.', choice: 'Returning the values; returning indices is a one-word change.', when: 'Suffix-maximum questions: "visible from the right", record highs looking back.' },
    { line: 2, what: 'Creates the list of leaders.', why: 'There can be many leaders; the last element is always one.', how: 'Filled right to left, so it is reversed at the end.', choice: '`unshift` would keep the order directly but costs O(n) per call.', when: 'Collecting results during a backwards scan.' },
    { line: 3, what: 'Starts the running maximum of the right side below every value.', why: 'The last element has nothing to its right and must count as a leader.', how: '−Infinity is smaller than any number.', choice: 'Starting from the last element and skipping it in the loop also works but needs its own push.', when: 'Running maxima with an empty starting range.' },
    { line: 4, what: 'Scans from right to left.', why: 'Going backwards, the maximum of "everything to the right" is just a running maximum.', how: 'i runs from n − 1 down to 0.', choice: 'A left-to-right scan would need the suffix maxima precomputed (O(n) memory) or rescanned (O(n²)).', when: 'Any condition about everything after an index.' },
    { line: 5, what: 'Asks whether this element beats everything to its right.', why: 'max holds the largest value to the right of i.', how: 'Strict `>`: an equal value on the right disqualifies it.', choice: 'Use `>=` if the problem calls equal values leaders too — check the definition first.', when: 'Comparing against a suffix summary.' },
    { line: 6, what: 'Records the leader.', why: 'It passed the test of line 5.', how: 'Pushed to the end of `out`.', choice: 'Pushing then reversing once is O(n) total.', when: 'Accumulating results in reverse.' },
    { line: 7, what: 'Raises the running maximum.', why: 'For elements further left, this value is now part of "everything to the right".', how: 'Only changes when a leader is found — a leader is always a new maximum.', choice: 'Writing `max = Math.max(max, nums[i])` on every step is equivalent but less telling.', when: 'Maintaining a suffix maximum.' },
    { line: 10, what: 'Returns the leaders in left-to-right order.', why: 'They were collected right to left.', how: '`reverse` flips the array in place.', choice: 'Returning them right-to-left is fine if the caller agrees.', when: 'End of a backwards scan.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1) besides the output', reason: 'One backwards pass with one running maximum; the output list is the only growing structure.' },
  teaching: {
    statement: 'An element is a leader if it is strictly greater than every element to its right; the last element is always a leader. Return all leaders in the order they appear in the list.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'The leaders, left to right, as a list.',
    intuition: 'Stand at the right end and walk left, remembering the tallest value behind you. Anything taller than that is a leader.',
    bruteForce: 'For each element, scan everything to its right: O(n²).',
    optimal: 'Scan right to left keeping the maximum seen: O(n) time.',
    edgeCases: ['A single element → it is a leader.', 'Strictly decreasing → every element is a leader.', 'Strictly increasing → only the last.', 'Equal values → only the rightmost copy can lead.'],
    mistakes: ['Scanning left to right and comparing only with the next element.', 'Forgetting that the last element is always a leader.', 'Returning leaders in reverse order without saying so.'],
    hints: ['What do you need to know about the part of the array to the right of i?', 'Which direction makes that easy to keep up to date?'],
    interview: 'Clarify strict versus non-strict, then show the right-to-left running maximum.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '8, 21, 6, 2, 9, 4' }, why: 'Leaders are 21, 9 and 4.' },
    { name: 'Decreasing', raw: { nums: '9, 7, 4, 1' }, why: 'Every element leads.' },
    { name: 'Equal values', raw: { nums: '5, 3, 5' }, why: 'The first 5 is not strictly greater than the last 5.' },
    { name: 'Negatives', raw: { nums: '-2, 6, -1, -7, -8' }, why: 'Negative values follow the same rule: 6, -1, -7 and -8 lead.' },
    { name: 'Single value', raw: { nums: '4' }, why: 'The smallest input: a lone element has nothing to its right, so it leads.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -20, 20)).join(', ') };
  },
};
