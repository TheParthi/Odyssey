import { intList, intValue, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit } from './sources.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const listing = `function solve({ nums, k }) {
  const n = nums.length;
  k = k % n;
  reverse(nums, 0, k - 1);
  reverse(nums, k, n - 1);
  reverse(nums, 0, n - 1);
  return nums;
}
function reverse(a, i, j) {
  while (i < j) {
    [a[i], a[j]] = [a[j], a[i]];
    i++;
    j--;
  }
}`;

const S = String;

const fnNote = N(1, 'Declares the function; it rotates nums left by k places, in place.', 'Left rotation by k moves the first k elements, in order, to the back.', 'The array is changed and the same array is returned so it can be shown.', 'Returning a fresh rotated array is fine when the caller needs the original.', 'Circular buffers, schedules, string rotation checks.');
const nNote = N(2, 'Names the length of the list.', 'It is used several times below and never changes.', 'Read once from nums.length.', 'Writing nums.length everywhere works but is noisier.', 'Any size that is reused.');
const modNote = N(3, 'Reduces k to k mod n.', 'Rotating by n places gives back the same list, so only the remainder matters.', 'k = 6 on 4 elements is the same as k = 2.', 'Without it, k ≥ n would do useless full turns or index past the end.', 'Every cyclic shift.');
const retNote = N(11, 'Returns the rotated list.', 'All elements now sit in their rotated places.', 'It is the same array object the caller passed in.', 'Returning nothing matches the in-place contract; returning helps the playground.', 'The end of an in-place transformation.');

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Rotate by one, k times',
  idea: 'Rotating left by k is rotating left by one, k times over. Each single rotation saves the first element, shifts the rest left and puts it at the end. Correct, but every round moves the whole list: O(n·k).',
  listing: `function solve({ nums, k }) {
  const n = nums.length;
  k = k % n;
  for (let r = 0; r < k; r++) {
    const first = nums[0];
    for (let i = 1; i < n; i++) {
      nums[i - 1] = nums[i];
    }
    nums[n - 1] = first;
  }
  return nums;
}`,
  syntaxLines: [8, 10, 12],
  notes: [
    fnNote,
    nNote,
    modNote,
    N(4, 'Repeats a rotation by one, k times.', 'k single steps to the left add up to a rotation by k.', 'r counts the rounds from 0 to k − 1.', 'Moving each element straight to its final slot avoids the repeats (better and optimal).', 'Building a big step out of repeated small ones.'),
    N(5, 'Saves the element at the front.', 'Slot 0 is about to be overwritten, and this value goes to the back.', 'One number copied out per round.', 'Saving the last element instead is how a right rotation starts.', 'Protecting a value before an overwrite.'),
    N(6, 'Visits every element after the first.', 'Each of them moves one slot to the left.', 'i runs from 1 to n − 1.', 'The loop must run left to right so each value is read before its slot is reused.', 'Shifting a block left by one.'),
    N(7, 'Moves the element at i into slot i − 1.', 'This is the one-place shift itself.', 'One assignment per element per round.', 'copyWithin(0, 1) does the same shift in one call.', 'In-place shifting.'),
    N(9, 'Puts the saved element into the last slot.', 'It went round from the front to the back.', 'n − 1 is the last valid index.', 'Forgetting the save on line 5 would lose this value.', 'Closing the cycle of one rotation.'),
    retNote,
  ],
  complexity: { time: 'O(n·k)', space: 'O(1)', reason: 'k rounds (after k mod n, fewer than n), each shifting n − 1 elements; only one saved value is extra.' },
  run({ nums: input, k: k0 }, t) {
    const a = [...input];
    const n = a.length;
    t.emit('n', 2, `n = ${S(n)}: the length of the list.`, arrayViz(a), [['n', n], ['k', k0]]);
    const k = k0 % n;
    t.emit('wrap', 3, k0 >= n ? `${S(k0)} mod ${S(n)} = ${S(k)}: full turns change nothing.` : `k = ${S(k)} is already less than n, so it stays.`, arrayViz(a), [['n', n], ['k', k]]);
    for (let r = 0; r < k; r++) {
      t.emit('round', 4, `Round ${S(r + 1)} of ${S(k)}: rotate left by one.`, arrayViz(a), [['r', r], ['k', k]]);
      const first = a[0] ?? 0;
      t.emit('save', 5, `Save the front element, ${S(first)}.`, arrayViz(a, { marks: { first: 0 }, highlight: [0] }), [['r', r], ['first', first]]);
      for (let i = 1; i < n; i++) {
        t.emit('visit', 6, `i = ${S(i)}: ${S(a[i])} moves one slot left.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['r', r], ['i', i], ['first', first]]);
        a[i - 1] = a[i] ?? 0;
        t.emit('shift', 7, `Slot ${S(i - 1)} now holds ${S(a[i - 1])}.`, arrayViz(a, { marks: { i }, highlight: [i - 1] }), [['r', r], ['i', i], ['first', first]]);
      }
      a[n - 1] = first;
      t.emit('tail', 9, `The saved ${S(first)} goes into the last slot: [${a.join(', ')}].`, arrayViz(a, { highlight: [n - 1] }), [['r', r], ['first', first]]);
    }
    t.emit('done', 11, `Rotated left by ${S(k)}: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, x) => x) }), [['n', n], ['k', k]]);
    return a;
  },
};

const better: Approach<In, number[]> = {
  key: 'better',
  name: 'Save the first k in a temporary list',
  idea: 'Copy the first k elements aside, slide the other n − k elements k places left, then write the saved k at the end. Every element moves once (O(n)), but the temporary list costs O(k) memory.',
  listing: `function solve({ nums, k }) {
  const n = nums.length;
  k = k % n;
  const temp = nums.slice(0, k);
  for (let i = k; i < n; i++) {
    nums[i - k] = nums[i];
  }
  for (let j = 0; j < k; j++) {
    nums[n - k + j] = temp[j];
  }
  return nums;
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    fnNote,
    nNote,
    modNote,
    N(4, 'Copies the first k elements into temp.', 'Their slots are about to be overwritten, and they belong at the back.', 'slice(0, k) copies indices 0 … k − 1; with k = 0 it is empty.', 'The three-reversal trick (optimal) needs no copy at all.', 'Saving a block before overwriting it.'),
    N(5, 'Visits the elements that move to the front.', 'Indices k … n − 1 each move exactly k places left.', 'i runs from k to n − 1.', 'Left to right is required: each slot is read before it is written.', 'Shifting a block left by a fixed amount.'),
    N(6, 'Moves the element at i into slot i − k.', 'That is its final place after the rotation.', 'One assignment per element; no element moves twice.', 'Writing into a brand-new array of n would need O(n) memory.', 'Direct placement by index arithmetic.'),
    N(8, 'Visits the saved elements.', 'They fill the last k slots, in their original order.', 'j runs from 0 to k − 1.', 'temp.forEach would do the same with a callback.', 'Writing a saved block back.'),
    N(9, 'Writes temp[j] into slot n − k + j.', 'The saved block lands at the back, keeping its order.', 'n − k is the first of the last k slots.', 'Off by one here (n − k − 1) is the classic slip.', 'Placing a block at the end of an array.'),
    retNote,
  ],
  complexity: { time: 'O(n)', space: 'O(k)', reason: 'Every element is moved once (n − k shifts plus k write-backs), and temp holds k elements.' },
  run({ nums: input, k: k0 }, t) {
    const a = [...input];
    const n = a.length;
    t.emit('n', 2, `n = ${S(n)}: the length of the list.`, arrayViz(a), [['n', n], ['k', k0]]);
    const k = k0 % n;
    t.emit('wrap', 3, k0 >= n ? `${S(k0)} mod ${S(n)} = ${S(k)}: full turns change nothing.` : `k = ${S(k)} is already less than n, so it stays.`, arrayViz(a, { range: k > 0 ? [0, k - 1] : null }), [['n', n], ['k', k]]);
    const temp = a.slice(0, k);
    t.emit('temp', 4, `temp = [${temp.join(', ')}]: the first ${S(k)} element(s), saved before they are overwritten.`, arrayViz(a, { range: k > 0 ? [0, k - 1] : null }), [['k', k], ['temp', [...temp]]]);
    for (let i = k; i < n; i++) {
      t.emit('visit', 5, `i = ${S(i)}: ${S(a[i])} moves ${S(k)} place(s) left.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i], ['temp', [...temp]]]);
      a[i - k] = a[i] ?? 0;
      t.emit('shift', 6, `Slot ${S(i - k)} now holds ${S(a[i - k])}, its final value.`, arrayViz(a, { marks: { i }, highlight: [i - k], settled: Array.from({ length: i - k + 1 }, (_, x) => x) }), [['i', i], ['temp', [...temp]]]);
    }
    for (let j = 0; j < k; j++) {
      t.emit('visit-temp', 8, `j = ${S(j)}: temp[${S(j)}] = ${S(temp[j])} goes back in.`, arrayViz(a, { marks: { at: n - k + j }, highlight: [n - k + j] }), [['j', j], ['temp', [...temp]]]);
      a[n - k + j] = temp[j] ?? 0;
      t.emit('place', 9, `Slot ${S(n - k + j)} now holds ${S(temp[j])}.`, arrayViz(a, { marks: { at: n - k + j }, highlight: [n - k + j], settled: Array.from({ length: n - k + j + 1 }, (_, x) => x) }), [['j', j], ['temp', [...temp]]]);
    }
    t.emit('done', 11, `Rotated left by ${S(k)}: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, x) => x) }), [['n', n], ['k', k]]);
    return a;
  },
};

export const leftRotateK: AlgorithmDef<In, number[]> = {
  id: 'left-rotate-k',
  title: 'Left rotate an array by k places',
  source: tufCredit(237, 'Left Rotate Array by K Places', 73, [
    leetcode('rotate-array', 189, 'Rotate Array', 'related', 'it rotates to the right; a right rotation by k is a left rotation by n − k'),
  ]),
  family: 'array',
  catalogueIds: ['t0237'],
  optimalName: 'Three reversals in place',
  approaches: [brute, better],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 12.' },
    { name: 'k', label: 'k', hint: 'How many places to rotate left, 0 to 50.' },
  ],
  limits: '1–12 numbers from -99 to 99; k from 0 to 50 (k larger than n wraps around).',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 0, 50);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  run({ nums: input, k: k0 }, t) {
    const a = [...input];
    const n = a.length;
    t.emit('n', 2, `n = ${String(n)}: the array's length.`, arrayViz(a), [['n', n], ['k', k0]]);
    const k = k0 % n;
    t.emit('wrap', 3, k0 >= n ? `Rotating by ${String(k0)} is the same as by ${String(k0)} mod ${String(n)} = ${String(k)}: every n rotations bring the array back.` : `k = ${String(k)} is already less than n.`, arrayViz(a, { range: k > 0 ? [0, k - 1] : null }), [['n', n], ['k', k]]);
    const reverse = (from: number, to: number, line: number, why: string) => {
      t.emit('call', line, `${why} reverse(${String(from)}, ${String(to)})${from >= to ? ' — fewer than two elements, nothing to do' : ''}.`, arrayViz(a, { range: from <= to ? [from, to] : null }), [['n', n], ['k', k]]);
      let i = from;
      let j = to;
      t.emit('enter', 9, `Inside reverse: i = ${String(i)}, j = ${String(j)}.`, arrayViz(a, { marks: from <= to ? { i, j } : {}, range: from <= to ? [from, to] : null }), [['i', i], ['j', j]]);
      for (;;) {
        const go = i < j;
        t.emit('check', 10, go ? `i (${String(i)}) < j (${String(j)}): swap this pair.` : 'The pointers met or crossed: this segment is reversed.', arrayViz(a, { marks: i < n && j >= 0 && from <= to ? { i, j } : {}, range: from <= to ? [from, to] : null }), [['i', i], ['j', j]]);
        if (!go) break;
        const x = a[i] ?? 0;
        a[i] = a[j] ?? 0;
        a[j] = x;
        t.emit('swap', 11, `Swap slots ${String(i)} and ${String(j)}.`, arrayViz(a, { marks: { i, j }, highlight: [i, j], range: [from, to] }), [['i', i], ['j', j]]);
        i++;
        t.emit('i++', 12, `i moves right to ${String(i)}.`, arrayViz(a, { marks: { i, j }, range: [from, to] }), [['i', i], ['j', j]]);
        j--;
        t.emit('j--', 13, `j moves left to ${String(j)}.`, arrayViz(a, { marks: { i, j }, range: [from, to] }), [['i', i], ['j', j]]);
      }
    };
    reverse(0, k - 1, 4, `Reverse the first k = ${String(k)} elements — the part that will move to the back.`);
    reverse(k, n - 1, 5, 'Reverse the rest — the part that will move to the front.');
    reverse(0, n - 1, 6, 'Reverse the whole array: each part lands at its new end, and the double reversal restores its inner order.');
    t.emit('done', 7, `Rotated left by ${String(k)}: [${a.join(', ')}].`, arrayViz(a, { settled: a.map((_, x) => x) }), [['n', n], ['k', k]]);
    return a;
  },
  oracle({ nums, k }) {
    // Independent: index arithmetic into a new array.
    const n = nums.length;
    return nums.map((_, i) => nums[(i + k) % n] ?? 0);
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [8, 14, 15],
  notes: [
    { line: 1, what: 'Declares the function; it rotates the array left by k, in place.', why: 'Left rotation by k moves the first k elements to the back, keeping order.', how: 'Mutates and returns the same array.', choice: 'Rotating one step at a time k times is O(n·k); a temporary copy of k elements is O(k) memory; three reversals need neither.', when: 'Circular buffers, string rotation checks.' },
    { line: 2, what: 'Names the length.', why: 'Used three times below.', how: 'Read once; the array length never changes.', choice: 'Naming it avoids repeating `nums.length`.', when: 'Any reused size.' },
    { line: 3, what: 'Reduces k modulo n.', why: 'Rotating n places returns to the start, so only k mod n matters.', how: 'k = 7 on 5 elements is the same as k = 2.', choice: 'Without it, k ≥ n would index outside the array.', when: 'Any cyclic shift.' },
    { line: 4, what: 'Reverses the first k elements.', why: 'This block will end up at the back; reversing it now cancels out with the final full reversal.', how: 'Calls the helper on indices 0 … k − 1; with k = 0 the range is empty.', choice: 'The reversal trick works for right rotation too, with the blocks swapped.', when: 'Block swaps in place.' },
    { line: 5, what: 'Reverses the remaining n − k elements.', why: 'Same reason: this block will move to the front.', how: 'Indices k … n − 1.', choice: 'Order of lines 4 and 5 does not matter; line 6 must be last.', when: 'Second half of a block swap.' },
    { line: 6, what: 'Reverses the whole array.', why: 'Swaps the two blocks\' positions, and reverses each block back to its original order.', how: 'reverse(reverse(A) + reverse(B)) = B + A.', choice: 'Elegant and O(1) memory; the juggling algorithm (gcd cycles) is the other in-place method.', when: 'Rotations, swapping adjacent blocks.' },
    { line: 7, what: 'Returns the rotated array.', why: 'All three reversals are done.', how: 'The same array object the caller passed in.', choice: 'Return lets callers chain.', when: 'End of an in-place transform.' },
    { line: 9, what: 'A helper that reverses a[i … j] in place.', why: 'Used three times, so it is a function.', how: 'Two pointers moving inward.', choice: 'The same routine as "reverse an array", restricted to a segment.', when: 'Any segment reversal.' },
    { line: 10, what: 'Loops while the pointers have not met.', why: 'Meeting or crossing means the segment is done.', how: 'At most (j − i + 1)/2 iterations.', choice: '`<` skips the pointless self-swap in odd segments.', when: 'Converging two-pointer loops.' },
    { line: 11, what: 'Swaps the two ends.', why: 'Each pair trades places.', how: 'Destructuring swap.', choice: 'A temporary variable is the C/Java form.', when: 'Every in-place swap.' },
    { line: 12, what: 'Moves the left pointer in.', why: 'Its slot is final.', how: 'i grows by one per swap.', choice: 'Separate lines for clarity.', when: 'Shrinking from the left.' },
    { line: 13, what: 'Moves the right pointer in.', why: 'Its slot is final.', how: 'j shrinks by one per swap.', choice: 'Symmetric with line 12.', when: 'Shrinking from the right.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'The three reversals touch each element at most twice in total; only a few indices are stored.' },
  teaching: {
    statement: 'Rotate a list of whole numbers to the left by k places, in place: the first k elements move, in order, to the end. k may be larger than the length.',
    inputFormat: 'A non-empty list and a whole number k ≥ 0.',
    outputFormat: 'The list after rotating it left by k places.',
    intuition: 'Reverse the part that goes to the back, reverse the rest, then reverse everything: the parts swap places and each comes out the right way round.',
    bruteForce: 'Shift everything left by one, k times: O(n·k). Or copy into a new array at (i − k) mod n: O(n) memory.',
    optimal: 'Three in-place reversals after reducing k mod n: O(n) time, O(1) memory.',
    edgeCases: ['k = 0 or a multiple of n → unchanged.', 'k > n → use k mod n.', 'One element → unchanged.'],
    mistakes: ['Forgetting k mod n.', 'Doing the full reversal first, which gives a right rotation.', 'Reversing [k, n] instead of [k, n − 1].'],
    hints: ['What is reverse(reverse(A) + reverse(B))?', 'Which block should end up at the front?'],
    interview: 'Show the identity on a small example, and mention the left/right difference: the same trick with the blocks swapped.',
  },
  examples: [
    { name: 'Rotate by 2', raw: { nums: '4, 9, 2, 7, 5, 8, 1', k: '2' }, why: 'The three-reversal walkthrough on seven values.' },
    { name: 'k larger than n', raw: { nums: '3, 4, 1, 5', k: '6' }, why: '6 mod 4 = 2.' },
    { name: 'k = 0', raw: { nums: '9, 8', k: '0' }, why: 'The first reversal is empty; the last two undo each other.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    return { nums: Array.from({ length: n }, () => randInt(rand, -20, 20)).join(', '), k: String(randInt(rand, 0, 25)) };
  },
};
