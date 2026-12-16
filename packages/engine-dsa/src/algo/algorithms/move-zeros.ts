import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let j = 0;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== 0) {
      [nums[i], nums[j]] = [nums[j], nums[i]];
      j++;
    }
  }
  return nums;
}`;

const S = String;
const upTo = (n: number) => Array.from({ length: n }, (_, k) => k);

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Collect the non-zeros, then copy back',
  idea: 'Gather every non-zero value into a second list in order, then write that list back over the original and fill the remaining slots with zeros. Simple and stable, but it needs a second list as long as the input.',
  listing: `function solve({ nums }) {
  const temp = [];
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] !== 0) {
      temp.push(nums[i]);
    }
  }
  for (let i = 0; i < nums.length; i++) {
    nums[i] = i < temp.length ? temp[i] : 0;
  }
  return nums;
}`,
  syntaxLines: [6, 7, 10, 12],
  notes: [
    N(1, 'Declares solve, which moves every zero to the back of the list.', 'The playground and the tests call solve with the parsed list.', 'The list is rewritten in place and then returned.', 'Building and returning a fresh list would also be accepted by a reader.', 'Any rearrange-the-list task, solved the plain way first.'),
    N(2, 'Creates temp, a list that will hold the non-zero values.', 'They are collected first, in their original order, then copied back.', 'An empty array literal that grows with push.', 'The optimal approach avoids this extra list by using a write pointer.', 'Filter-then-copy-back solutions to in-place tasks.'),
    N(3, 'Reads every slot of the list from left to right.', 'Every non-zero must be collected, and their order must be kept.', 'i runs from 0 up to the last index.', 'A for...of loop would also read every value in order.', 'Any single scan that filters values.'),
    N(4, 'Checks whether the value at i is non-zero.', 'Only non-zero values are kept; the zeros are recreated later.', 'Strict inequality with 0, so negative numbers count as kept values.', 'Testing nums[i] as a truthy value also works but hides the intent.', 'Choosing which items to keep in a filter.'),
    N(5, 'Appends the non-zero value to the end of temp.', 'temp keeps the non-zeros in exactly the order they were met.', 'push adds the value after the ones already collected.', 'Writing straight into nums needs a write pointer, as the optimal version does.', 'Collecting the items that pass a filter.'),
    N(8, 'Walks the list a second time to write the answer back.', 'The task wants the original list changed, not a new one returned.', 'i runs over every index again, from 0 to the end.', 'Returning temp padded with zeros skips this pass but is not in place.', 'Copying a computed result back into the input array.'),
    N(9, 'Writes the next kept value, or a zero once temp is used up.', 'The first temp.length slots get the non-zeros; every slot after must be a zero.', 'A conditional expression picks temp[i] or 0 by comparing i with temp.length.', 'Two separate loops (copy, then fill zeros) do the same work.', 'Padding a shortened list back to its full length.'),
    N(11, 'Returns the rearranged list to the caller.', 'Non-zeros now sit at the front in order and zeros fill the back.', 'The same array object that came in is returned.', 'Returning nothing (in place only) is the usual judge contract.', 'The end of a copy-back rearrangement.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the list, but temp can grow as long as the input when it has no zeros.' },
  run({ nums }, t) {
    const a = [...nums];
    const temp: number[] = [];
    t.emit('temp', 2, 'temp starts empty; it will collect the non-zero values in order.', arrayViz(a), [['temp', []]]);
    for (let i = 0; i < a.length; i++) {
      t.emit('visit', 3, `i = ${S(i)}: read the value ${S(a[i])}.`, arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i], ['temp', [...temp]]]);
      const nz = a[i] !== 0;
      t.emit('test', 4, nz ? `${S(a[i])} is not zero, so it is kept.` : 'A zero: skip it; zeros are written back at the end.', arrayViz(a, { marks: { i }, highlight: [i] }), [['i', i]]);
      if (nz) {
        temp.push(a[i] ?? 0);
        t.emit('push', 5, `temp is now [${temp.join(', ')}].`, arrayViz(a, { marks: { i }, highlight: [i] }), [['temp', [...temp]]]);
      }
    }
    for (let i = 0; i < a.length; i++) {
      t.emit('slot', 8, `Slot ${S(i)}: decide what value goes here.`, arrayViz(a, { marks: { i }, highlight: [i], settled: upTo(i) }), [['i', i], ['temp', [...temp]]]);
      a[i] = i < temp.length ? (temp[i] ?? 0) : 0;
      t.emit('write', 9, i < temp.length ? `Slot ${S(i)} gets ${S(a[i])}, kept value number ${S(i + 1)}.` : `temp is used up, so slot ${S(i)} gets a zero.`, arrayViz(a, { marks: { i }, highlight: [i], settled: upTo(i + 1) }), [['i', i]]);
    }
    t.emit('return', 11, `The answer is [${a.join(', ')}].`, arrayViz(a, { settled: upTo(a.length) }), [['answer', [...a]]]);
    return a;
  },
};

export const moveZeros: AlgorithmDef<In, number[]> = {
  id: 'move-zeros',
  title: 'Move zeros to the end',
  source: tufCredit(248, 'Move Zeros to End', 97, [tufPage('move-zeros-to-end', 'Move Zeros to End'), leetcode('move-zeroes', 283, 'Move Zeroes')]),
  family: 'two-pointer',
  catalogueIds: ['t0248'],
  optimalName: 'Read and write pointers with swaps',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers with some zeros, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums: input }, t) {
    const a = [...input];
    let j = 0;
    const front = () => Array.from({ length: j }, (_, x) => x);
    t.emit('init', 2, 'j = 0: the next slot for a non-zero value. Everything before j is non-zero and in original order.', arrayViz(a, { marks: { j } }), [['j', j]]);
    for (let i = 0; i < a.length; i++) {
      t.emit('visit', 3, `i = ${String(i)}: read ${String(a[i])}.`, arrayViz(a, { marks: { i, j }, highlight: [i], settled: front() }), [['i', i], ['j', j]]);
      const nz = a[i] !== 0;
      t.emit('test', 4, nz ? `${String(a[i])} is not zero: it belongs in slot ${String(j)}.` : 'A zero: leave it; a later swap will carry it backwards.', arrayViz(a, { marks: { i, j }, highlight: [i], settled: front() }), [['i', i], ['j', j]]);
      if (nz) {
        const x = a[i] ?? 0;
        a[i] = a[j] ?? 0;
        a[j] = x;
        t.emit('swap', 5, i === j ? `i and j are both ${String(i)}: the value swaps with itself — no zero has been seen yet.` : `Swap slots ${String(j)} and ${String(i)}: ${String(x)} moves forward, the zero at ${String(j)} moves back.`, arrayViz(a, { marks: { i, j }, highlight: [i, j], settled: front() }), [['i', i], ['j', j]]);
        j++;
        t.emit('grow', 6, `j = ${String(j)}: the next non-zero goes there.`, arrayViz(a, { marks: { i, j }, settled: front() }), [['i', i], ['j', j]]);
      }
    }
    t.emit('done', 9, `Non-zero values fill slots 0–${String(j - 1)} in their original order; zeros fill the rest.`, arrayViz(a, { settled: a.map((_, k) => k) }), [['j', j]]);
    return a;
  },
  oracle({ nums }) {
    const nz = nums.filter((x) => x !== 0);
    return [...nz, ...nums.filter((x) => x === 0)];
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [7, 8, 10],
  notes: [
    { line: 1, what: 'Declares the function; it rearranges the array in place.', why: 'The task forbids a second array.', how: 'The same array is returned.', choice: 'Copy-based solutions are simpler but use O(n) memory.', when: 'Stable partitioning in place.' },
    { line: 2, what: '`j` is where the next non-zero value goes.', why: 'Non-zero values must stay in their original order at the front.', how: 'Slots before j are final.', choice: 'A write pointer instead of shifting on every zero (which costs O(n²)).', when: 'Stable compaction with a read and a write pointer.' },
    { line: 3, what: 'Reads every slot once.', why: 'Every non-zero must be moved forward.', how: '`i` never falls behind `j`.', choice: 'Single pass; a two-pass version writes the non-zeros then fills zeros.', when: 'Any filter-in-place.' },
    { line: 4, what: 'Lets zeros pass without moving them.', why: 'Zeros are what get pushed to the back.', how: 'A zero is left where it is; the swap on a later non-zero moves it.', choice: '`!== 0` keeps negative numbers, which are non-zero too.', when: 'Choosing which items to keep.' },
    { line: 5, what: 'Swaps the non-zero into slot j.', why: 'Slot j holds a zero (or is the same slot), so the swap moves a zero backwards.', how: 'Destructuring swap of two slots.', choice: 'Swapping rather than overwriting means no second pass is needed to write zeros.', when: 'Partition steps in quicksort-style algorithms.' },
    { line: 6, what: 'Advances the write pointer j.', why: 'One more non-zero is in place.', how: 'j grows by one after each non-zero.', choice: 'Kept separate for clarity.', when: 'After each write in compaction.' },
    { line: 9, what: 'Returns the rearranged array.', why: 'All non-zeros are at the front in order; zeros follow.', how: 'The same array object, now rearranged.', choice: 'Return value makes chaining possible.', when: 'End of an in-place partition.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass; each step does at most one swap; two indices are all the extra state.' },
  teaching: {
    statement: 'Rearrange a list of whole numbers in place so all zeros are at the end, while the other numbers keep their original relative order. Return the list.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'The list with every zero moved to the end.',
    intuition: 'Keep a slot for the next non-zero. Each non-zero you read swaps into that slot, which pushes whatever zero was there backwards.',
    bruteForce: 'Copy the non-zeros into a new list and pad with zeros: O(n) time, O(n) memory.',
    optimal: 'Read pointer i, write pointer j; swap on every non-zero. O(n) time, O(1) memory, order kept.',
    edgeCases: ['No zeros → unchanged.', 'All zeros → unchanged.', 'Zeros only at the start → every value moves.'],
    mistakes: ['Removing zeros with `splice` while iterating, which skips elements.', 'Moving a zero by swapping with the last element, which breaks the order of the others.'],
    hints: ['Where should the next non-zero go?', 'What happens to a zero that a non-zero swaps with?'],
    interview: 'Point out that the order of non-zeros must be kept, which rules out swapping with the end.',
  },
  examples: [
    { name: 'Zeros spread out', raw: { nums: '5, 0, 0, 8, 0, 2' }, why: 'Each non-zero swaps forward past the zeros.' },
    { name: 'No zeros', raw: { nums: '4, -2, 7' }, why: 'Every swap is with itself.' },
    { name: 'Zeros first', raw: { nums: '0, 0, 0, 5, 6' }, why: 'The zeros travel to the end.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => (rand() < 0.4 ? 0 : randInt(rand, -20, 20))).join(', ') };
  },
};
