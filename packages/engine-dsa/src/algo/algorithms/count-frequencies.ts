import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

type Out = Array<[number, number]>;

const bruteListing = `function solve({ nums }) {
  const n = nums.length;
  const done = new Array(n).fill(false);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (done[i]) continue;
    let count = 0;
    for (let j = i; j < n; j++) {
      if (nums[j] === nums[i]) {
        done[j] = true;
        count++;
      }
    }
    out.push([nums[i], count]);
  }
  return out;
}`;

const brute: Approach<In, Out> = {
  key: 'brute',
  name: 'Recount each value by scanning',
  idea: 'For every value not counted yet, scan the rest of the list and count its copies, ticking them off so they are not counted twice. No hash map is needed, but each new value costs a full scan: about n² / 2 comparisons.',
  listing: bruteListing,
  syntaxLines: [12, 13, 15, 17],
  notes: [
    N(1, 'Declares the function; it counts how often each value occurs.', 'The playground and the tests call solve with the parsed list of numbers.', 'The list is only read; the answer is a new list of [value, count] pairs.', 'This version uses only arrays, to show what the hash map later saves.', 'A first attempt when no lookup structure comes to mind.'),
    N(2, 'Stores the length of the list as n.', 'Both loops and the flag array use it several times.', 'A plain constant read once from nums.length.', 'Writing nums.length everywhere works too, only noisier to read.', 'Any loop-heavy function over one array.'),
    N(3, 'Creates one "already counted" flag per position.', 'A copy that was counted with an earlier value must not start a new pair.', 'An array of n false values; a flag turns true when its copy is counted.', 'Removing counted items from the list would shift indices and cost more.', 'Marking visited positions in a quadratic scan.'),
    N(4, 'Creates the empty answer list.', 'Pairs are added as each value is met for the first time.', 'Each entry will be a two-item array [value, count].', 'Pushing in first-seen order keeps the output predictable for checking.', 'Collecting results in a loop.'),
    N(5, 'Visits every position as a possible new value.', 'Each distinct value is first met at some position, so trying all of them finds every value.', 'i goes from 0 to n − 1, one step at a time.', 'The hash-map version also visits each position once, but does O(1) work there.', 'An outer loop over candidates.'),
    N(6, 'Skips a position whose copy was already counted.', 'Its value already has a pair; counting it again would duplicate that pair.', '`continue` jumps straight to the next i.', 'Checking the answer list for the value would cost another scan.', 'Avoiding double work in nested loops.'),
    N(7, 'Starts the count for this new value at zero.', 'The scan below adds one for every copy, including position i itself.', 'A fresh counter for each value.', 'Starting at 1 and scanning from i + 1 would work equally well.', 'Counting occurrences of one item.'),
    N(8, 'Scans from position i to the end of the list.', 'Earlier positions cannot hold this value, or it would have been counted already.', 'j runs from i up to n − 1.', 'Starting at 0 would also be correct but slower.', 'The inner loop of an all-pairs comparison.'),
    N(9, 'Tests whether position j holds the same value.', 'Only matching values add to this count.', 'Strict equality on two numbers.', 'A hash map would replace this whole scan with one lookup.', 'Matching items one by one.'),
    N(10, 'Marks position j as counted.', 'The outer loop must skip it when it gets there.', 'Sets that position’s flag to true.', 'A Set of indices would also work, but an array of flags is simpler.', 'Recording what has been processed.'),
    N(11, 'Adds one to the count of this value.', 'Position j is another copy of the value.', 'count++ adds one in place.', 'The count could be the length of a filtered copy, at the cost of memory.', 'Tallying matches.'),
    N(14, 'Adds the pair [value, count] to the answer.', 'The scan has now seen every copy of this value.', 'push appends to the end, so pairs stay in first-seen order.', 'The same order the hash-map version produces, so outputs match.', 'Reporting one result per distinct item.'),
    N(16, 'Returns all the pairs.', 'Every position has been counted or skipped.', 'The answer list built on line 14.', 'Returning pairs rather than printing keeps the function testable.', 'The end of a counting pass.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each new value scans the rest of the list, up to n² / 2 comparisons when all values differ; the flag array holds n booleans.' },
  run({ nums }, t) {
    const n = nums.length;
    const done: boolean[] = [];
    const out: Out = [];
    const pic = (marks: Record<string, number>, hl: number[]): Viz =>
      arrayViz(nums, { marks, highlight: hl, settled: done.flatMap((d, k) => (d ? [k] : [])) });
    t.emit('n', 2, `There are ${String(n)} number(s) to count.`, pic({}, []), [['n', n]]);
    for (let k = 0; k < n; k++) done.push(false);
    t.emit('flags', 3, 'Every position starts as not yet counted.', pic({}, []), [['n', n]]);
    t.emit('out', 4, 'The answer list starts empty; pairs go in as values are met.', pic({}, []), [['out', out]]);
    for (let i = 0; i < n; i++) {
      const x = nums[i] ?? 0;
      t.emit('i', 5, `i = ${String(i)}: the value there is ${String(x)}.`, pic({ i }, [i]), [['i', i]]);
      t.emit('skip?', 6, done[i] ? `${String(x)} at index ${String(i)} was counted with an earlier copy: skip it.` : `${String(x)} at index ${String(i)} is new: count all its copies.`, pic({ i }, [i]), [['i', i]]);
      if (done[i]) continue;
      let count = 0;
      t.emit('count', 7, `The count for ${String(x)} starts at 0.`, pic({ i }, [i]), [['i', i], ['count', count]]);
      for (let j = i; j < n; j++) {
        t.emit('j', 8, `j = ${String(j)}: look at ${String(nums[j])}.`, pic({ i, j }, [j]), [['i', i], ['j', j], ['count', count]]);
        const same = nums[j] === x;
        t.emit('same?', 9, same ? `${String(nums[j])} equals ${String(x)}: another copy.` : `${String(nums[j])} is not ${String(x)}: not counted.`, pic({ i, j }, [j]), [['i', i], ['j', j], ['count', count]]);
        if (same) {
          done[j] = true;
          t.emit('mark', 10, `Index ${String(j)} is now marked as counted.`, pic({ i, j }, [j]), [['i', i], ['j', j], ['count', count]]);
          count++;
          t.emit('inc', 11, `The count for ${String(x)} is now ${String(count)}.`, pic({ i, j }, [j]), [['i', i], ['j', j], ['count', count]]);
        }
      }
      out.push([x, count]);
      t.emit('push', 14, `Record the pair ${String(x)}: ${String(count)}.`, pic({ i }, [i]), [['out', out.map(([v, c]) => `${String(v)}:${String(c)}`)]]);
    }
    t.emit('done', 16, `${String(out.length)} distinct value(s), each with its count, in first-seen order.`, pic({}, []), [['out', out.map(([v, c]) => `${String(v)}:${String(c)}`)]]);
    return out;
  },
};

const listing = `function solve({ nums }) {
  const freq = new Map();
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i];
    freq.set(x, (freq.get(x) ?? 0) + 1);
  }
  return [...freq.entries()];
}`;

export const countFrequencies: AlgorithmDef<In, Out> = {
  id: 'count-frequencies',
  title: 'Count the frequency of each element',
  source: tufCredit(863, 'Counting Frequencies of Array Elements', null, [tufPage('counting-frequencies-of-array-elements', 'Counting Frequencies of Array Elements')]),
  family: 'hashing',
  catalogueIds: ['t0863'],
  optimalName: 'One pass with a hash map',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, repeats welcome, commas between. Up to 16.' }],
  limits: '1–16 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 16, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  run({ nums }, t) {
    const freq = new Map<number, number>();
    const pic = (i: number | null, hot: number | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: nums,
      marks: i === null ? {} : { i },
      highlight: i === null ? [] : [i],
      table: [...freq].map(([k, v]) => ({ key: String(k), value: String(v) })),
      hot: hot === null ? null : String(hot),
      found,
    });
    t.emit('map', 2, 'An empty map from value to count. Keys keep the order they were first seen.', pic(null, null, null), [['size', 0]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('visit', 3, `i = ${String(i)}: the next element to count.`, pic(i, null, null), [['i', i], ['size', freq.size]]);
      const x = nums[i] ?? 0;
      t.emit('read', 4, `x = ${String(x)}, the key to update.`, pic(i, x, null), [['i', i], ['x', x], ['size', freq.size]]);
      const before = freq.get(x);
      freq.set(x, (before ?? 0) + 1);
      t.emit('count', 5, before === undefined ? `${String(x)} is not in the map yet: its count starts at 1.` : `${String(x)} was seen ${String(before)} time(s): its count becomes ${String(before + 1)}.`, pic(i, x, before !== undefined), [['i', i], ['x', x], ['size', freq.size]]);
    }
    t.emit('done', 7, `${String(freq.size)} distinct value(s), each with its count, in first-seen order.`, pic(null, null, null), [['size', freq.size]]);
    return [...freq.entries()];
  },
  oracle({ nums }) {
    // Independent: for each first occurrence, count by scanning.
    const out: Out = [];
    nums.forEach((v, i) => {
      if (nums.indexOf(v) === i) out.push([v, nums.filter((x) => x === v).length]);
    });
    return out;
  },
  format: (o) => o.map(([v, c]) => `${String(v)}: ${String(c)}`).join(', '),
  listing,
  syntaxLines: [6, 8],
  notes: [
    { line: 1, what: 'Declares the function; it counts how often each value occurs.', why: 'Frequency counting is the building block of most hashing problems.', how: 'Read only; returns [value, count] pairs.', choice: 'Returning pairs in first-seen order makes the answer deterministic; a plain object would reorder integer keys.', when: 'Histograms, duplicate detection, anagram checks.' },
    { line: 2, what: 'Creates an empty hash map.', why: 'It gives average O(1) lookup and update per value.', how: '`Map` keeps keys in insertion order and accepts numbers as keys without converting them to strings.', choice: 'An array indexed by value works when values are small and non-negative; sorting and counting runs costs O(n log n).', when: 'Counting over an unknown or wide range of keys.' },
    { line: 3, what: 'Visits every element once.', why: 'Every occurrence must be counted.', how: 'n iterations, one map update each.', choice: 'One pass; the brute force recounts every value by scanning (O(n²)).', when: 'Any single-pass aggregation.' },
    { line: 4, what: 'Reads the current value.', why: 'It is the key to update.', how: 'A local name keeps line 5 readable.', choice: 'Inline `nums[i]` twice would also work.', when: 'Naming a value you use twice.' },
    { line: 5, what: 'Adds one to the value\'s count.', why: 'A missing key means "seen 0 times so far".', how: '`?? 0` supplies 0 when `get` returns undefined.', choice: 'In Java, `merge(x, 1, Integer::sum)`; in Python, `Counter` or `dict.get(x, 0) + 1`.', when: 'Every counting map update.' },
    { line: 7, what: 'Returns the counts as [value, count] pairs.', why: 'The caller can print, sort or filter them.', how: 'Spreads the map\'s entries in insertion order.', choice: 'Returning the Map itself is fine in-program; pairs print predictably.', when: 'End of an aggregation.' },
  ],
  complexity: { time: 'O(n) on average', space: 'O(d)', reason: 'One map update per element, each O(1) on average; the map holds one entry per distinct value d.' },
  teaching: {
    statement: 'Given a list of whole numbers, report how many times each distinct value occurs, listing values in the order they first appear.',
    inputFormat: 'A non-empty list of whole numbers.',
    outputFormat: 'Pairs "value: count", in first-appearance order.',
    intuition: 'Keep a tally sheet keyed by value. Each time you read a value, add a mark next to it.',
    bruteForce: 'For each value, scan the whole list counting it, skipping values already reported: O(n²).',
    optimal: 'One pass with a hash map from value to count: O(n) average time, O(d) memory.',
    edgeCases: ['All the same value → exactly one pair.', 'All different → every count is 1.', 'Negative values are keys like any other.', 'A single number → one pair with count 1.'],
    mistakes: ['Using a plain object and getting integer keys re-sorted, or numbers turned into strings.', 'Forgetting the default 0 and getting NaN.'],
    hints: ['What would you write on paper to keep a tally?', 'What should the count be the first time you meet a value?'],
    interview: 'Name the hash map, state average O(1) operations, and mention the array alternative when values are small.',
  },
  examples: [
    { name: 'Repeats with negatives', raw: { nums: '4, -2, 4, 9, -2, 4' }, why: '4 three times, -2 twice, 9 once — order of first appearance kept, negatives counted like any key.' },
    { name: 'All distinct', raw: { nums: '8, -1, 6' }, why: 'Each lookup misses; every count is 1.' },
    { name: 'All equal', raw: { nums: '7, 7, 7, 7' }, why: 'One key, updated four times; the brute skips three positions.' },
    { name: 'Single number', raw: { nums: '-3' }, why: 'Smallest case: one pair with count 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    return { nums: Array.from({ length: n }, () => randInt(rand, -5, 5)).join(', ') };
  },
};
