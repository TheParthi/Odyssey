import { intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The Odyssey Sheet's array fundamentals that were not already in the bank (positions 91 and 95).
 * The other four fundamentals (largest, second largest, consecutive ones, rotate by k) live in
 * their own legacy files and gained their brute (and better) approaches there.
 */

const S = String;
const all = (n: number) => Array.from({ length: Math.max(0, n) }, (_, k) => k);
const fmtList = (o: ReadonlyArray<number>) => `[${o.join(', ')}]`;

// ───────────────────────────── 91. Linear search ─────────────────────────────

interface SearchIn {
  readonly nums: number[];
  readonly target: number;
}

const searchFn: LineNote = N(
  1,
  'Declares solve, which gets the list and the value to look for.',
  'The playground and the tests call solve with the parsed list and target.',
  'The input object is destructured so nums and target can be used by name.',
  'Returning an index (not true/false) tells the caller where the value is as well as whether it is there.',
  'Any lookup in a list that has no order to exploit.',
);

const searchBrute: Approach<SearchIn, number> = {
  key: 'brute',
  name: 'Collect every match, then read the first',
  idea: 'Walk the whole list, write down the index of every element equal to the target, and at the end answer the first index written (or −1 if none). Correct, but it never stops early and it stores every match.',
  listing: `function solve({ nums, target }) {
  const hits = [];
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === target) {
      hits.push(i);
    }
  }
  return hits.length > 0 ? hits[0] : -1;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    searchFn,
    N(2, 'Starts an empty list of matching indices.', 'Every index whose value equals the target will be recorded here.', 'An array literal that grows with push inside the loop.', 'Keeping only the first match needs no list at all (the optimal approach).', 'Gathering every position that satisfies a test.'),
    N(3, 'Visits every index from left to right.', 'Any position could hold the target, so every one is checked.', 'i runs from 0 to nums.length − 1; n iterations in all.', 'The loop has no early exit, so it always does n checks even after a match.', 'Full scans that need every element.'),
    N(4, 'Checks whether this element equals the target.', 'Only an exact match counts as finding the value.', 'Strict equality, ===, compares numbers without any conversion.', 'Using == would also work for numbers but invites type surprises elsewhere.', 'Testing one element against a search key.'),
    N(5, 'Records the index of the match.', 'The answer will be the smallest recorded index.', 'push appends, so the indices stay in increasing order.', 'Recording only the first index and stopping would save time and memory.', 'Collecting results while scanning.'),
    N(8, 'Returns the first recorded index, or −1 when nothing matched.', 'The first index pushed is the smallest one, which is what is asked for.', 'An empty hits list means the target is not in the array at all.', 'Returning hits would answer a different question: every position.', 'Reading a summary after a full scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Always n comparisons, even when the target is at index 0, and the list of matches can hold up to n indices.' },
  run({ nums, target }, t) {
    const hits: number[] = [];
    t.emit('hits', 2, 'hits = []: no matching index recorded yet.', arrayViz(nums), [['hits', []], ['target', target]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 3, `i = ${S(i)}: the element there is ${S(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['hits', [...hits]]]);
      const hit = nums[i] === target;
      t.emit('compare', 4, hit ? `${S(nums[i])} equals the target ${S(target)}: a match.` : `${S(nums[i])} is not the target ${S(target)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['hits', [...hits]]]);
      if (hit) {
        hits.push(i);
        t.emit('record', 5, `Record index ${S(i)}: hits = ${fmtList(hits)}. The scan keeps going anyway.`, arrayViz(nums, { marks: { i }, highlight: [...hits] }), [['i', i], ['hits', [...hits]]]);
      }
    }
    const answer = hits.length > 0 ? (hits[0] ?? -1) : -1;
    t.emit(
      'return',
      8,
      answer >= 0 ? `The first recorded index is ${S(answer)}: return it.` : `hits is empty: ${S(target)} is not in the list, so return −1.`,
      arrayViz(nums, answer >= 0 ? { marks: { found: answer }, best: [answer, answer] } : {}),
      [['answer', answer]],
    );
    return answer;
  },
};

export const linearSearch: AlgorithmDef<SearchIn, number> = {
  id: 'linear-search',
  title: 'Linear search',
  source: credit(838, 'Linear Search', 91, 'linear-search'),
  family: 'search-sort',
  catalogueIds: ['t0838', 't1428'],
  optimalName: 'Scan and stop at the first match',
  approaches: [searchBrute],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 12.' },
    { name: 'target', label: 'Target', hint: 'The value to look for, from -99 to 99.' },
  ],
  limits: '1–12 numbers from -99 to 99; target from -99 to 99. (The original allows up to 100,000 numbers; twelve keeps every check visible.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', -99, 99);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  run({ nums, target }, t) {
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 2, `i = ${S(i)}: the next element to check is ${S(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: all(i) }), [['i', i], ['target', target]]);
      const hit = nums[i] === target;
      t.emit('compare', 3, hit ? `${S(nums[i])} equals the target ${S(target)}: found it.` : `${S(nums[i])} is not ${S(target)}; move on.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: all(i) }), [['i', i], ['target', target]]);
      if (hit) {
        t.emit('found', 4, `Return ${S(i)}: the first index holding ${S(target)}. Nothing after it is looked at.`, arrayViz(nums, { marks: { found: i }, best: [i, i], settled: all(i) }), [['answer', i]]);
        return i;
      }
    }
    t.emit('missing', 7, `All ${S(nums.length)} elements were checked and none equals ${S(target)}: return −1.`, arrayViz(nums, { settled: all(nums.length) }), [['answer', -1]]);
    return -1;
  },
  oracle({ nums, target }) {
    // Independent: the built-in search.
    return nums.indexOf(target);
  },
  format: (o) => String(o),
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
    searchFn,
    N(2, 'Visits the indices from left to right.', 'Scanning from the left means the first match found is the smallest index.', 'i runs from 0 up to nums.length − 1, one check per element.', 'Scanning from the right would find the last occurrence instead of the first.', 'Searching an unsorted list.'),
    N(3, 'Compares this element with the target.', 'An equal value means the search is over.', 'Strict equality, ===, compares two numbers directly.', 'On a sorted list binary search would skip most of these checks.', 'Testing one element against a search key.'),
    N(4, 'Returns the index of the first match straight away.', 'Nothing later can give a smaller index, so the rest of the list is not needed.', 'return leaves the loop and the function in one step.', 'A found flag plus break does the same in more lines.', 'Any search that wants the first hit.'),
    N(7, 'Returns −1 after the loop finishes.', 'Reaching this line means no element equalled the target.', '−1 can never be a real index, so the caller can tell the two cases apart.', 'Returning null or throwing are alternatives; −1 is the usual convention.', 'Signalling "not found" from an index search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n comparisons, stopping at the first match; only the loop index is stored.' },
  teaching: {
    statement: 'Given a list of whole numbers and a target value, return the index (counting from 0) of the first place the target appears. If it does not appear, return −1.',
    inputFormat: 'A non-empty list of whole numbers (negatives allowed) and one whole number, the target.',
    outputFormat: 'One number: the smallest index holding the target, or −1 if it is absent.',
    intuition: 'With no order to exploit, the only way to know is to look. Check the elements left to right; the first one that matches is the answer, and if none does the answer is −1.',
    bruteForce: 'Scan everything, collect every matching index, then read the first: O(n) time always and O(n) extra memory for the list of matches.',
    optimal: 'Scan from the left and return the moment an element matches: O(n) in the worst case, often far less, and O(1) memory.',
    edgeCases: ['One element that matches → 0.', 'Target absent → −1.', 'Target appears several times → the first index, not the last.', 'Negative target → compared like any other value.'],
    mistakes: ['Returning the last match by not stopping at the first one.', 'Returning 0 or false for "not found", which looks like a real index.', 'Starting the count at 1 when indices are 0-based.'],
    hints: ['Which direction should you scan if you want the first occurrence?', 'Once you find a match, does anything after it matter?', 'What value can never be a real index?'],
    interview: 'State that linear search is O(n) and is the right tool when the data is unsorted or searched once; mention binary search for sorted data and a hash set for many repeated lookups.',
  },
  examples: [
    { name: 'Repeated target', raw: { nums: '4, 8, -3, 8, 1', target: '8' }, why: 'The target is at indices 1 and 3; the answer is the first, 1.' },
    { name: 'Not present', raw: { nums: '5, 2, 9', target: '7' }, why: 'Every element is checked and none matches: −1.' },
    { name: 'Single element', raw: { nums: '-6', target: '-6' }, why: 'The smallest list, with a negative target, matches at index 0.' },
    { name: 'Match at the end', raw: { nums: '3, 1, 4, 1, 5', target: '5' }, why: 'The worst case that still finds it: every element is looked at.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const hi = rand() < 0.5 ? 9 : 99;
    const vals = Array.from({ length: n }, () => randInt(rand, -hi, hi));
    const target = rand() < 0.6 ? (vals[randInt(rand, 0, n - 1)] ?? 0) : randInt(rand, -hi, hi);
    return { nums: vals.join(', '), target: String(target) };
  },
};

// ───────────────────────────── 95. Left rotate by one ─────────────────────────────

interface RotIn {
  readonly nums: number[];
}

const rotFn: LineNote = N(
  1,
  'Declares solve, which rotates the list left by one place.',
  'The playground and the tests call solve with the parsed list.',
  'The list is changed in place and the same array is returned so it can be shown.',
  'Building and returning a fresh array is also fine when the caller needs the original.',
  'Shifting a queue, a circular buffer or a carousel by one step.',
);

const rotReturn = (line: number): LineNote =>
  N(line, 'Returns the rotated list.', 'The original task changes the list in place; returning it lets the result be printed.', 'It is the same array object that came in, now rotated.', 'Returning nothing matches the in-place contract exactly; returning helps the playground.', 'The end of an in-place transformation.');

const rotBrute: Approach<RotIn, number[]> = {
  key: 'brute',
  name: 'Build the rotated order in a second list',
  idea: 'Copy every element after the first into a new list, add the first element at its end, then copy the new list back over the original. Easy to see it is right, but it uses a second list as long as the input.',
  listing: `function solve({ nums }) {
  const out = [];
  for (let i = 1; i < nums.length; i++) {
    out.push(nums[i]);
  }
  out.push(nums[0]);
  for (let i = 0; i < nums.length; i++) {
    nums[i] = out[i];
  }
  return nums;
}`,
  syntaxLines: [5, 9, 11],
  notes: [
    rotFn,
    N(2, 'Starts an empty helper list.', 'It will hold the elements in their rotated order.', 'An array literal that grows with push.', 'Rotating inside nums with one saved value avoids this list (the optimal approach).', 'Building a rearranged copy before writing it back.'),
    N(3, 'Visits every element after the first.', 'These all move one place to the left, so they come first in the result.', 'i runs from 1 to nums.length − 1.', 'slice(1) copies the same elements in one call but hides the loop.', 'Copying a suffix of a list.'),
    N(4, 'Appends the current element to the helper list.', 'The elements keep their relative order after a rotation.', 'push adds at the end, so out fills left to right.', 'Writing out[i − 1] = nums[i] directly is the same thing with indices.', 'Appending while copying.'),
    N(6, 'Appends the old first element at the very end.', 'A left rotation sends the first element round to the back.', 'nums[0] is still untouched, so it can be read here.', 'Forgetting this line loses the first element entirely.', 'Wrapping an element around in a cyclic shift.'),
    N(7, 'Visits every slot of the original list.', 'The task changes nums itself, so the result is copied back.', 'i runs over all n slots once.', 'Returning out instead would skip the copy but would not change nums in place.', 'Writing a computed result back over its source.'),
    N(8, 'Copies one element from the helper list into nums.', 'After this loop nums holds the rotated order.', 'out[i] is the element that belongs in slot i.', 'A built-in like splice could do this, but the loop shows the work.', 'Overwriting an array element by element.'),
    rotReturn(10),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n elements, and the helper list holds all n of them.' },
  run({ nums: input }, t) {
    const a = [...input];
    const n = a.length;
    const out: number[] = [];
    t.emit('out', 2, 'out = []: it will collect the elements in rotated order.', arrayViz(a), [['out', []]]);
    for (let i = 1; i < n; i++) {
      t.emit('visit', 3, `i = ${S(i)}: ${S(a[i])} is the next element after the first.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i], ['out', [...out]]]);
      out.push(a[i] ?? 0);
      t.emit('push', 4, `Append ${S(a[i])}: out = ${fmtList(out)}.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i], ['out', [...out]]]);
    }
    out.push(a[0] ?? 0);
    t.emit('tail', 6, `Append the first element, ${S(a[0])}, at the end: out = ${fmtList(out)}.`, arrayViz(a, { marks: { first: 0 }, highlight: [0] }), [['out', [...out]]]);
    for (let i = 0; i < n; i++) {
      t.emit('copy-at', 7, `i = ${S(i)}: slot ${S(i)} receives out[${S(i)}] = ${S(out[i])}.`, arrayViz(a, { marks: { i }, highlight: [i], settled: all(i) }), [['i', i], ['out', [...out]]]);
      a[i] = out[i] ?? 0;
      t.emit('copy', 8, `nums[${S(i)}] is now ${S(a[i])}, copied from out.`, arrayViz(a, { marks: { i }, highlight: [i], settled: all(i + 1) }), [['i', i], ['out', [...out]]]);
    }
    t.emit('done', 10, `Rotated left by one: ${fmtList(a)}.`, arrayViz(a, { settled: all(n) }), [['answer', [...a]]]);
    return a;
  },
};

export const leftRotateOne: AlgorithmDef<RotIn, number[]> = {
  id: 'left-rotate-one',
  title: 'Left rotate an array by one place',
  source: credit(832, 'Left Rotate Array by One', 95, 'left-rotate-array-by-one'),
  family: 'array',
  catalogueIds: ['t0832'],
  optimalName: 'Save the first, shift the rest left',
  approaches: [rotBrute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 12.' }],
  limits: '1–12 numbers, each from -99 to 99. (The original allows up to 100,000 numbers; twelve keeps every shift visible.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums: input }, t) {
    const a = [...input];
    const n = a.length;
    const first = a[0] ?? 0;
    t.emit('save', 2, `Save the first element, ${S(first)}, before its slot is overwritten.`, arrayViz(a, { marks: { first: 0 }, highlight: [0] }), [['first', first]]);
    for (let i = 1; i < n; i++) {
      t.emit('visit', 3, `i = ${S(i)}: ${S(a[i])} moves one slot to the left.`, arrayViz(a, { marks: { i }, highlight: [i], settled: all(i - 1) }), [['i', i], ['first', first]]);
      a[i - 1] = a[i] ?? 0;
      t.emit('shift', 4, `Slot ${S(i - 1)} now holds ${S(a[i - 1])}.`, arrayViz(a, { marks: { i }, highlight: [i - 1], settled: all(i) }), [['i', i], ['first', first]]);
    }
    a[n - 1] = first;
    t.emit('wrap', 6, n === 1 ? `Only one element: the saved ${S(first)} goes back into slot 0.` : `The saved ${S(first)} goes into the last slot, ${S(n - 1)}.`, arrayViz(a, { highlight: [n - 1], settled: all(n) }), [['first', first]]);
    t.emit('done', 7, `Rotated left by one: ${fmtList(a)}.`, arrayViz(a, { settled: all(n) }), [['answer', [...a]]]);
    return a;
  },
  oracle({ nums }) {
    // Independent: slice and concatenate.
    return nums.slice(1).concat(nums.slice(0, 1));
  },
  format: fmtList,
  listing: `function solve({ nums }) {
  const first = nums[0];
  for (let i = 1; i < nums.length; i++) {
    nums[i - 1] = nums[i];
  }
  nums[nums.length - 1] = first;
  return nums;
}`,
  syntaxLines: [5, 8],
  notes: [
    rotFn,
    N(2, 'Saves the first element in a variable.', 'Slot 0 is about to be overwritten, and this value must end up at the back.', 'One number is copied out; nothing else is stored.', 'Saving the last element instead is how a right rotation by one starts.', 'Any shift that would otherwise overwrite a value it still needs.'),
    N(3, 'Visits every element after the first.', 'Each of them moves exactly one slot to the left.', 'i runs from 1 to nums.length − 1, so i − 1 is always a valid slot.', 'Going left to right is required: each write lands in a slot already read.', 'Shifting a block of an array left.'),
    N(4, 'Moves the element at i into slot i − 1.', 'After the move, slot i − 1 holds its rotated value for good.', 'One assignment; slot i is overwritten on the next pass.', 'A swap of neighbours would also work but does twice the writes.', 'In-place shifting of array elements.'),
    N(6, 'Puts the saved first element in the last slot.', 'A left rotation sends the front element round to the back.', 'nums.length − 1 is the last valid index; with one element it is 0.', 'Skipping the save on line 2 would put a copy of nums[1] here instead.', 'Closing the cycle of a rotation.'),
    rotReturn(7),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass moves each of the n − 1 later elements once; only the saved first value is extra.' },
  teaching: {
    statement: 'Rotate a list of whole numbers one place to the left, in place: every element moves one slot towards the front and the first element goes to the end.',
    inputFormat: 'A non-empty list of whole numbers; negatives allowed.',
    outputFormat: 'The same list after the rotation.',
    intuition: 'Everything slides one step left, which overwrites the front. So put the front element in your pocket first, slide the rest, then drop it into the empty last slot.',
    bruteForce: 'Write the rotated order into a second list (elements 1 … n − 1, then element 0) and copy it back: O(n) time, O(n) extra memory.',
    optimal: 'Save nums[0], shift every later element one slot left, and write the saved value at the end: O(n) time, O(1) extra memory.',
    edgeCases: ['One element → unchanged.', 'Two elements → they swap.', 'Negative numbers move like any others.', 'All elements equal → looks unchanged.'],
    mistakes: ['Shifting before saving nums[0], which loses the first element.', 'Looping right to left, which copies one value into every slot.', 'Running the loop to nums.length and reading past the end.'],
    hints: ['Which value is in danger of being overwritten first?', 'In which direction must the loop go so that every value is read before its slot is reused?'],
    interview: 'Give the one-variable in-place version and its O(1) memory; then mention that rotating by k this way k times is O(n·k), which is why the k version uses reversals.',
  },
  examples: [
    { name: 'Five numbers', raw: { nums: '1, 2, 3, 4, 5' }, why: 'Every element shifts left and 1 goes to the end.' },
    { name: 'Negatives', raw: { nums: '-4, 0, 7, -2' }, why: 'Values do not matter, only positions.' },
    { name: 'Single element', raw: { nums: '9' }, why: 'The shifting loop never runs; the element returns to its own slot.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    return { nums: Array.from({ length: n }, () => randInt(rand, -99, 99)).join(', ') };
  },
};
