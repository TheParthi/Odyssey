import { err, intList, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { arrayViz } from '../viz.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const out = new Array(nums.length);
  let pos = 0;
  let neg = 1;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] > 0) {
      out[pos] = nums[i];
      pos += 2;
    } else {
      out[neg] = nums[i];
      neg += 2;
    }
  }
  return out;
}`;

const bruteListing = `function solve({ nums }) {
  const pos = [];
  const neg = [];
  for (const x of nums) {
    if (x > 0) {
      pos.push(x);
    } else {
      neg.push(x);
    }
  }
  const out = [];
  for (let i = 0; i < pos.length; i++) {
    out.push(pos[i], neg[i]);
  }
  return out;
}`;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Split by sign, then merge alternately',
  idea: 'First pass: copy the positives into one list and the negatives into another, each in reading order. Second pass: take one from each list in turn. Simple and correct, but it reads the data twice and holds two extra lists.',
  listing: bruteListing,
  syntaxLines: [7, 9, 10, 14, 16],
  notes: [
    N(1, 'Declares solve, which returns the list with signs alternating.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input list is only read; new lists are built and returned.', 'Changing the caller\'s list in place would lose the original order.', 'Interleaving two groups of items while keeping their order.'),
    N(2, 'Creates the list that will hold the positives.', 'Positives must come out in the order they were read.', 'An empty array that grows with push.', 'The optimal approach skips this list and writes to final slots.', 'Splitting items into groups before recombining them.'),
    N(3, 'Creates the list that will hold the negatives.', 'Negatives must also keep their original order.', 'A second empty array, mirroring the positives list.', 'Same trade-off as the positives list on the line above.', 'Splitting items into groups before recombining them.'),
    N(4, 'Reads every number once, left to right.', 'Reading in order is what keeps each sign\'s original order.', 'for...of hands over each value without needing an index.', 'An index loop works too; the index is not needed here.', 'A single stable pass over the input.'),
    N(5, 'Checks whether the number is positive.', 'The sign decides which of the two lists it joins.', 'Zeros are refused by the input check, so not positive means negative.', 'A two-way branch suffices because the two classes cover everything.', 'Classifying items into two groups.'),
    N(6, 'Appends the positive to the positives list.', 'It is the next positive in reading order.', 'push adds it at the end, preserving order.', 'Writing straight into an even slot is the optimal shortcut.', 'Stable grouping of items.'),
    N(8, 'Appends the negative to the negatives list.', 'It is the next negative in reading order.', 'push adds it at the end, preserving order.', 'Mirrors the positive branch for the other class.', 'Stable grouping of items.'),
    N(11, 'Creates the output list for the merge.', 'The two groups are now woven together into it.', 'An empty array that grows two values per round.', 'Pre-sizing it and writing by index is equivalent.', 'Merging two lists into one.'),
    N(12, 'Runs once per pair of positive and negative.', 'The counts are equal, so each round has one of each.', 'i runs over the positives list; the negatives list has the same length.', 'Looping over the negatives instead gives the same count.', 'Zipping two equal-length lists.'),
    N(13, 'Appends one positive then one negative.', 'The result must start with a positive and alternate from there.', 'push with two arguments appends both, in that order.', 'Two separate push calls do the same thing.', 'Interleaving two lists pairwise.'),
    N(15, 'Returns the merged list.', 'Every positive and negative has been placed, alternating.', 'A plain return of the list built above.', 'Nothing else needs computing after the merge.', 'The end of a split-and-merge routine.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n numbers; the two group lists and the output each hold up to n values.' },
  run({ nums }, t) {
    const pos: number[] = [];
    const neg: number[] = [];
    t.emit('pos', 2, 'pos will collect the positives in reading order.', arrayViz(nums), [['pos', pos]]);
    t.emit('neg', 3, 'neg will collect the negatives in reading order.', arrayViz(nums), [['pos', pos], ['neg', neg]]);
    nums.forEach((x, i) => {
      t.emit('visit', 4, `Read ${String(x)} at index ${String(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x], ['pos', pos], ['neg', neg]]);
      t.emit('sign', 5, x > 0 ? `${String(x)} is positive.` : `${String(x)} is negative.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x], ['pos', pos], ['neg', neg]]);
      if (x > 0) {
        pos.push(x);
        t.emit('push+', 6, `pos is now [${pos.join(', ')}].`, arrayViz(nums, { marks: { i } }), [['x', x], ['pos', pos], ['neg', neg]]);
      } else {
        neg.push(x);
        t.emit('push-', 8, `neg is now [${neg.join(', ')}].`, arrayViz(nums, { marks: { i } }), [['x', x], ['pos', pos], ['neg', neg]]);
      }
    });
    const out: number[] = [];
    t.emit('out', 11, 'Both groups are ready; out starts empty for the merge.', arrayViz(out), [['pos', pos], ['neg', neg], ['out', out]]);
    for (let i = 0; i < pos.length; i++) {
      t.emit('pair', 12, `Round ${String(i)}: take pos[${String(i)}] = ${String(pos[i])} and neg[${String(i)}] = ${String(neg[i])}.`, arrayViz(out, { settled: out.map((_, k) => k) }), [['i', i], ['out', out]]);
      out.push(pos[i] ?? 0, neg[i] ?? 0);
      t.emit('push', 13, `out is now [${out.join(', ')}].`, arrayViz(out, { highlight: [out.length - 2, out.length - 1], settled: out.map((_, k) => k).slice(0, -2) }), [['i', i], ['out', out]]);
    }
    t.emit('done', 15, `Signs now alternate, positive first: [${out.join(', ')}].`, arrayViz(out, { settled: out.map((_, k) => k) }), [['out', out]]);
    return out;
  },
};

export const rearrangeBySign: AlgorithmDef<In, number[]> = {
  id: 'rearrange-by-sign',
  title: 'Rearrange array elements by sign',
  source: credit(375, 'Rearrange array elements by sign', 104, 'rearrange-array-elements-by-sign'),
  family: 'array',
  catalogueIds: ['t0375'],
  optimalName: 'One pass with two write pointers',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Equal numbers of positives and negatives, no zeros. Up to 16.' }],
  limits: '2–16 non-zero numbers from -99 to 99, half positive and half negative.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 2, max: 16, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    if (nums.input.includes(0)) return err('nums', 'Zero has no sign here; enter only positive and negative numbers.');
    const p = nums.input.filter((x) => x > 0).length;
    if (p * 2 !== nums.input.length) return err('nums', `There are ${String(p)} positive and ${String(nums.input.length - p)} negative numbers. The counts must be equal so the two can alternate.`);
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    const out: string[] = nums.map(() => '');
    let pos = 0;
    let neg = 1;
    const pic = (at: number | null): Viz => ({ kind: 'stack', tokens: nums.map(String), at, stack: [], output: [...out] });
    const v = (i?: number): Array<[string, unknown]> => [...(i === undefined ? [] : [['i', i] as [string, unknown]]), ['pos', pos], ['neg', neg]];
    t.emit('out', 2, 'An output array of the same length, empty for now.', pic(null), []);
    t.emit('pos', 3, 'pos = 0: positives go to the even slots 0, 2, 4, …', pic(null), [['pos', pos]]);
    t.emit('neg', 4, 'neg = 1: negatives go to the odd slots 1, 3, 5, …', pic(null), v());
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 5, `i = ${String(i)}: read ${String(x)}.`, pic(i), v(i));
      t.emit('sign', 6, x > 0 ? `${String(x)} is positive.` : `${String(x)} is negative.`, pic(i), v(i));
      if (x > 0) {
        out[pos] = String(x);
        t.emit('put+', 7, `Place ${String(x)} in slot ${String(pos)}, the next free even slot.`, pic(i), v(i));
        pos += 2;
        t.emit('pos+=2', 8, `pos = ${String(pos)}: skip the odd slot between, reserved for a negative.`, pic(i), v(i));
      } else {
        out[neg] = String(x);
        t.emit('put-', 10, `Place ${String(x)} in slot ${String(neg)}, the next free odd slot.`, pic(i), v(i));
        neg += 2;
        t.emit('neg+=2', 11, `neg = ${String(neg)}: the next odd slot.`, pic(i), v(i));
      }
    }
    t.emit('done', 14, 'Every value is placed: signs alternate, starting with a positive, and each sign keeps its original order.', pic(null), v());
    return out.map(Number);
  },
  oracle({ nums }) {
    const p = nums.filter((x) => x > 0);
    const q = nums.filter((x) => x < 0);
    return p.flatMap((x, i) => [x, q[i] ?? 0]);
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [9, 12, 13, 15],
  notes: [
    { line: 1, what: 'Declares the function; the input has as many positives as negatives.', why: 'Equal counts are what make a perfect alternation possible.', how: 'The input is only read; a new array is returned.', choice: 'An in-place version exists but cannot keep the original order cheaply.', when: 'Interleaving two classes of items while preserving order.' },
    { line: 2, what: 'Creates an output array of the same length.', why: 'Each value is written straight to its final slot.', how: 'Slots start empty and are all filled by the end.', choice: 'Two separate lists (positives, negatives) then a merge is equally O(n) but takes two passes.', when: 'When every item\'s final position can be computed on the fly.' },
    { line: 3, what: 'Next even slot, for positives.', why: 'The result must start with a positive, so positives take 0, 2, 4, …', how: 'pos starts at slot 0, the first even slot.', choice: 'Starting at 1 instead would put a negative first.', when: 'Writing into interleaved positions.' },
    { line: 4, what: 'Next odd slot, for negatives.', why: 'Negatives take 1, 3, 5, …', how: 'neg starts at slot 1, the first odd slot.', choice: 'Two independent write pointers, one per class.', when: 'Two-way interleaving.' },
    { line: 5, what: 'Reads every value once, left to right.', why: 'Left-to-right reading keeps each sign\'s original order.', how: 'n iterations, one placement each.', choice: 'One pass; the order guarantee comes from never reading backwards.', when: 'Stable distribution of items.' },
    { line: 6, what: 'Checks the sign.', why: 'The sign decides which slot sequence the value joins.', how: 'Zero is refused by the input check, so "not positive" means negative.', choice: 'A two-way branch is enough because the classes are exhaustive here.', when: 'Classifying into two groups.' },
    { line: 7, what: 'Writes the positive into the next even slot.', why: 'That is its final position.', how: 'Direct index assignment.', choice: 'No swaps needed because the output is a separate array.', when: 'Direct placement.' },
    { line: 8, what: 'Advances the positive pointer by two.', why: 'The slot in between belongs to a negative.', how: 'pos grows by 2 each time.', choice: 'Step 2 is the interleave stride; k-way interleaving would step by k.', when: 'Strided writes into interleaved slots.' },
    { line: 10, what: 'Writes the negative into the next odd slot.', why: 'That is its final position.', how: 'Direct index assignment.', choice: 'Mirrors line 7 for the other class.', when: 'Direct placement.' },
    { line: 11, what: 'Advances the negative pointer by two.', why: 'Skips the even slot reserved for a positive.', how: 'neg grows by 2 each time.', choice: 'Mirrors line 8 for the negatives.', when: 'Strided writes into interleaved slots.' },
    { line: 14, what: 'Returns the rearranged array.', why: 'All n slots are filled.', how: 'A new array; the input is untouched.', choice: 'Returning a new array is safer than mutating the caller\'s data.', when: 'End of a stable redistribution.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass, and an output array of n slots; two pointers of state.' },
  teaching: {
    statement: 'A list holds the same number of positive and negative whole numbers (no zeros). Rearrange it so signs alternate, starting with a positive, while positives keep their original order among themselves and so do negatives.',
    inputFormat: 'An even-length list of non-zero whole numbers, half positive.',
    outputFormat: 'The rearranged list, positive first, signs alternating.',
    intuition: 'Positives belong in slots 0, 2, 4…, negatives in 1, 3, 5…. Read left to right and drop each value into the next free slot of its kind.',
    bruteForce: 'Split into two lists, then merge them alternately: also O(n), with two passes and two extra lists.',
    optimal: 'One pass with two write pointers stepping by 2: O(n) time, O(n) output.',
    edgeCases: ['Already alternating → unchanged.', 'All positives first, then all negatives.', 'Two elements.'],
    mistakes: ['Swapping in place, which breaks the original order.', 'Starting negatives at slot 0.'],
    hints: ['Which slots does the k-th positive end up in?', 'Can you compute a value\'s final slot the moment you read it?'],
    interview: 'Ask whether order must be kept and whether counts are equal; the unequal-count variant appends the leftovers at the end.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '-6, 4, 7, -1, -3, 5' }, why: 'Positives 4, 7, 5 and negatives -6, -1, -3 interleave in order.' },
    { name: 'Negatives first', raw: { nums: '-1, -2, 7, 8' }, why: 'The negatives wait for the odd slots.' },
    { name: 'Already alternating', raw: { nums: '1, -1, 2, -2' }, why: 'Each value lands where it already was.' },
    { name: 'Two values', raw: { nums: '-5, 9' }, why: 'The smallest input: the lone positive must move in front of the lone negative.' },
  ],
  generate(rand) {
    const half = randInt(rand, 1, 7);
    const vals = [...Array.from({ length: half }, () => randInt(rand, 1, 30)), ...Array.from({ length: half }, () => -randInt(rand, 1, 30))];
    for (let k = vals.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [vals[k], vals[j]] = [vals[j] ?? 0, vals[k] ?? 0];
    }
    return { nums: vals.join(', ') };
  },
};
