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
  let k = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] !== nums[k - 1]) {
      nums[k] = nums[i];
      k++;
    }
  }
  return nums.slice(0, k);
}`;

const S = String;
const fnNote = N(1, 'Declares solve, which returns each distinct value of the list once.', 'The playground and the tests call solve with the parsed, sorted list.', 'The input object is destructured; this version only reads nums.', 'Rewriting nums in place is what the optimal approach does instead.', 'De-duplicating a list before counting or merging it.');

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Search the output before adding',
  idea: 'Build a new list; add each value only if a search of that list does not find it already. It never uses the fact that the input is sorted, and every search can scan the whole output, so it is O(n²).',
  listing: `function solve({ nums }) {
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (!out.includes(nums[i])) {
      out.push(nums[i]);
    }
  }
  return out;
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    fnNote,
    N(2, 'Creates out, the list of distinct values found so far.', 'Each value is added to it the first time it is seen.', 'An empty array literal that grows with push.', 'Rewriting the front of nums avoids this second list (the optimal approach).', 'Building a filtered copy of a list.'),
    N(3, 'Reads every value of the input from left to right.', 'Any value might be the first copy of something new.', 'i runs from 0 up to the last index.', 'A for...of loop would read the same values in the same order.', 'Any single scan over a list.'),
    N(4, 'Searches out to see whether this value is already there.', 'A value already in out is a repeat and must not be added twice.', 'includes walks out from the start and compares each entry.', 'A Set answers the same question in constant time (the better approach).', 'Membership tests on a short list.'),
    N(5, 'Adds the new value at the end of out.', 'It has not been seen before, so it belongs in the answer.', 'push appends; out stays in the order values were first met.', 'Nothing simpler adds one value to the end of a list.', 'Collecting the items that pass a filter.'),
    N(8, 'Returns the list of distinct values.', 'Every value of nums appears in out exactly once, in order.', 'out is a new list; nums is left unchanged.', 'Returning only out.length matches the usual count-only contract.', 'The end of a filter-into-new-list routine.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n values may scan an output list of up to n values, and that list is extra memory.' },
  run({ nums }, t) {
    const out: number[] = [];
    t.emit('out', 2, 'out starts empty: no distinct values found yet.', arrayViz(nums), [['out', []]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 3, `i = ${S(i)}: read the value ${S(nums[i])}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['out', [...out]]]);
      const fresh = !out.includes(nums[i] ?? 0);
      t.emit('search', 4, fresh ? `${S(nums[i])} is not in [${out.join(', ')}]: it is new.` : `${S(nums[i])} is already in out: a repeat, skip it.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i]]);
      if (fresh) {
        out.push(nums[i] ?? 0);
        t.emit('push', 5, `out is now [${out.join(', ')}].`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['out', [...out]]]);
      }
    }
    t.emit('return', 8, `The distinct values are [${out.join(', ')}].`, arrayViz(out, { settled: out.map((_, k) => k) }), [['answer', [...out]]]);
    return out;
  },
};

const better: Approach<In, number[]> = {
  key: 'better',
  name: 'Remember seen values in a Set',
  idea: 'Keep a Set of values already taken, so checking for a repeat costs constant time instead of a scan. That brings time down to O(n), but the Set and the output still cost O(n) extra memory, and sortedness is still unused.',
  listing: `function solve({ nums }) {
  const seen = new Set();
  const out = [];
  for (let i = 0; i < nums.length; i++) {
    if (!seen.has(nums[i])) {
      seen.add(nums[i]);
      out.push(nums[i]);
    }
  }
  return out;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fnNote,
    N(2, 'Creates seen, a Set of the values already taken.', 'A Set answers "have I met this value?" in constant time.', 'new Set() starts empty; add puts a value in, has asks about it.', 'Searching out instead (the brute approach) costs a scan per value.', 'Fast membership tests while scanning.'),
    N(3, 'Creates out, the list of distinct values in order.', 'A Set alone does not give a plain list to return.', 'An empty array literal that grows with push.', 'Spreading the Set at the end ([...seen]) gives the same list.', 'Keeping first-seen order next to a Set.'),
    N(4, 'Reads every value of the input from left to right.', 'Any value might be the first copy of something new.', 'i runs from 0 up to the last index.', 'A for...of loop would read the same values in the same order.', 'Any single scan over a list.'),
    N(5, 'Asks the Set whether this value was taken before.', 'Only a value never seen before belongs in the answer.', 'has is a hash lookup, not a walk through a list.', 'Comparing with the last kept value works only because nums is sorted.', 'Skipping repeats in unsorted data.'),
    N(6, 'Records the value in the Set.', 'Later copies of it must be recognised as repeats.', 'add puts the value in; adding it twice would change nothing.', 'Nothing simpler records membership in constant time.', 'Marking an item as processed.'),
    N(7, 'Appends the new value to out.', 'It is the first copy of this value, so it joins the answer.', 'push appends, keeping the order values were first met.', 'Nothing simpler adds one value to the end of a list.', 'Collecting the items that pass a filter.'),
    N(10, 'Returns the list of distinct values.', 'Every value of nums appears in out exactly once, in order.', 'out is a new list; nums is left unchanged.', 'Returning seen.size gives the count-only answer.', 'The end of a de-duplicating scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass with constant-time Set lookups, but the Set and out can each hold every value.' },
  run({ nums }, t) {
    const seen = new Set<number>();
    const out: number[] = [];
    const table = () => [...seen].map((v) => [S(v), 'seen'] as const);
    t.emit('set', 2, 'seen starts empty: no value has been taken yet.', hashViz(nums, table(), null, null), [['seen', []]]);
    t.emit('out', 3, 'out starts empty as well; it keeps the order.', hashViz(nums, table(), null, null), [['out', []]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${S(i)}: read the value ${S(x)}.`, hashViz(nums, table(), i, null), [['i', i]]);
      const found = seen.has(x);
      t.emit('lookup', 5, found ? `${S(x)} is in seen: a repeat, skip it.` : `${S(x)} is not in seen: it is new.`, hashViz(nums, table(), i, S(x), found), [['i', i]]);
      if (!found) {
        seen.add(x);
        t.emit('add', 6, `Record ${S(x)} in seen.`, hashViz(nums, table(), i, S(x), true), [['seen', [...seen]]]);
        out.push(x);
        t.emit('push', 7, `out is now [${out.join(', ')}].`, hashViz(nums, table(), i, S(x), true), [['out', [...out]]]);
      }
    }
    t.emit('return', 10, `The distinct values are [${out.join(', ')}].`, hashViz(out, table(), null, null), [['answer', [...out]]]);
    return out;
  },
};

export const removeDuplicatesSorted: AlgorithmDef<In, number[]> = {
  id: 'remove-duplicates-sorted',
  title: 'Remove duplicates from a sorted array',
  source: tufCredit(196, 'Remove duplicates from sorted array', 98, [tufPage('remove-duplicates-from-sorted-array', 'Remove duplicates from sorted array'), leetcode('remove-duplicates-from-sorted-array', 26, 'Remove Duplicates from Sorted Array')]),
  family: 'two-pointer',
  catalogueIds: ['t0196'],
  optimalName: 'Read and write pointers in place',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Sorted numbers', hint: 'Non-decreasing whole numbers (repeats welcome), commas between. Up to 16.' }],
  limits: '1–16 non-decreasing numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const bad = nums.input.findIndex((v, i) => i > 0 && v < (nums.input[i - 1] ?? v));
    if (bad > 0) return err('nums', `The list must be sorted (non-decreasing); ${String(nums.input[bad - 1])} is followed by ${String(nums.input[bad])}. The method relies on repeats being next to each other.`);
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums: input }, t) {
    const a = [...input];
    let k = 1;
    const front = () => Array.from({ length: k }, (_, x) => x);
    t.emit('init', 2, `k = 1: the first value, ${String(a[0])}, is always unique so far. Indices before k hold the distinct values found.`, arrayViz(a, { marks: { k }, settled: front() }), [['k', k]]);
    for (let i = 1; i < a.length; i++) {
      t.emit('visit', 3, `i = ${String(i)}: read ${String(a[i])}.`, arrayViz(a, { marks: { i, k }, highlight: [i], settled: front() }), [['i', i], ['k', k]]);
      const differs = a[i] !== a[k - 1];
      t.emit('compare', 4, differs ? `${String(a[i])} differs from the last kept value ${String(a[k - 1])}: it is new.` : `${String(a[i])} equals the last kept value: a repeat, skip it.`, arrayViz(a, { marks: { i, k }, highlight: [i, k - 1], settled: front() }), [['i', i], ['k', k]]);
      if (differs) {
        a[k] = a[i] ?? 0;
        t.emit('write', 5, `Write ${String(a[i])} into slot ${String(k)}.`, arrayViz(a, { marks: { i, k }, highlight: [k], settled: front() }), [['i', i], ['k', k]]);
        k++;
        t.emit('grow', 6, `k = ${String(k)}: ${String(k)} distinct values are now at the front.`, arrayViz(a, { marks: { i, k }, settled: front() }), [['i', i], ['k', k]]);
      }
    }
    t.emit('done', 9, `The first ${String(k)} slots hold every distinct value once, in order: [${a.slice(0, k).join(', ')}]. Slots from ${String(k)} on are leftovers.`, arrayViz(a, { settled: front(), range: [0, k - 1] }), [['k', k]]);
    return a.slice(0, k);
  },
  oracle({ nums }) {
    return [...new Set(nums)];
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [7, 8, 10],
  notes: [
    { line: 1, what: 'Declares the function; the input array is sorted.', why: 'Sorting puts equal values next to each other, which is what the method relies on.', how: 'The array is rewritten in place; the distinct prefix is returned.', choice: 'The common contract returns only the count k; returning the prefix makes the answer visible and checkable.', when: 'De-duplicating sorted data: merged logs, sorted IDs.' },
    { line: 2, what: 'k counts the distinct values written so far — and is the next slot to write.', why: 'The first value is always distinct, so k starts at 1.', how: 'Slots 0 … k − 1 are the answer so far.', choice: 'A write pointer instead of a Set keeps memory at O(1); a Set works for unsorted input at O(n) memory.', when: 'The slow/fast (read/write) two-pointer pattern.' },
    { line: 3, what: 'Reads every value after the first.', why: 'Each might be new.', how: '`i` is the fast (read) pointer; it never falls behind `k`.', choice: 'One pass is enough because duplicates are adjacent.', when: 'Any compaction or filter-in-place.' },
    { line: 4, what: 'Compares the value read with the last value kept.', why: 'In sorted data, a value is new exactly when it differs from the last kept one.', how: '`nums[k - 1]` is the last slot written.', choice: 'Comparing with `nums[i - 1]` also works here; comparing with the kept value generalises to "keep at most two copies" (`nums[k - 2]`).', when: 'Deciding keep-or-skip during compaction.' },
    { line: 5, what: 'Writes the new value into the next free slot.', why: 'It belongs right after the last distinct value.', how: 'May overwrite a duplicate already read; never a value not yet read, because k ≤ i.', choice: 'Writing even when k === i is harmless and avoids a branch.', when: 'Moving kept items forward in place.' },
    { line: 6, what: 'Advances the write pointer.', why: 'One more distinct value is in place.', how: 'k grows by one per distinct value.', choice: 'Separate from line 5 for clarity; `nums[k++] = nums[i]` is the compact form.', when: 'After every write in read/write compaction.' },
    { line: 9, what: 'Returns the distinct prefix.', why: 'Slots from k on are leftovers and carry no meaning.', how: '`slice` copies the first k values.', choice: 'Return `k` alone to match the usual judge contract; the prefix is what you would check by eye.', when: 'End of an in-place compaction.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass with two indices; the rewrite happens inside the input array (the returned slice is only for display).' },
  teaching: {
    statement: 'Given a list of whole numbers sorted in non-decreasing order, rearrange it in place so that each distinct value appears once, in order, at the front. Return those distinct values (their count is the number of slots used).',
    inputFormat: 'A non-empty, sorted list of whole numbers; repeats allowed.',
    outputFormat: 'The distinct values in order.',
    intuition: 'Sorted means repeats sit together. Keep a write slot; whenever the reader finds a value different from the last one written, write it and move the slot.',
    bruteForce: 'Add each value to a new list only if a search of that list misses it: O(n²). A Set makes the check constant time (O(n) time, O(n) memory), but neither uses the sorted order.',
    optimal: 'Read pointer i and write pointer k; write nums[i] to nums[k] when it differs from nums[k − 1]. O(n) time, O(1) memory.',
    edgeCases: ['All values equal → one value.', 'No repeats → unchanged.', 'One value → that value.'],
    mistakes: ['Removing with `splice` inside the loop, which is O(n²) and shifts the indices being read.', 'Starting k at 0 and comparing with nums[−1].', 'Applying the method to unsorted data.'],
    hints: ['Where are the copies of a value in a sorted array?', 'How do you know a value is new, using only the last one you kept?'],
    interview: 'Name the read/write two-pointer pattern; note it extends to "at most two copies" by comparing with nums[k − 2].',
  },
  examples: [
    { name: 'Several runs', raw: { nums: '1, 1, 2, 4, 4, 4, 6, 7, 7, 9' }, why: 'Each run collapses to one value.' },
    { name: 'All equal', raw: { nums: '5, 5, 5, 5' }, why: 'Nothing is written after the first slot.' },
    { name: 'Already distinct', raw: { nums: '-3, -1, 2, 8' }, why: 'Every value is written onto itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    const vals = Array.from({ length: n }, () => randInt(rand, -6, 6)).sort((a, b) => a - b);
    return { nums: vals.join(', ') };
  },
};
