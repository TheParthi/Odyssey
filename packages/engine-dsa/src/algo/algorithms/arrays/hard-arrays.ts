import { err, intList, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The Odyssey Sheet's harder array FAQs that were not already in the bank (positions 117–120):
 * majority element II, repeating and missing number, count inversions and reverse pairs.
 * Kadane's algorithm (115) and next permutation (116) live in their own legacy files.
 */

const S = String;
const idx = (n: number) => Array.from({ length: Math.max(0, n) }, (_, k) => k);
const fmtList = (o: ReadonlyArray<number>) => `[${o.join(', ')}]`;
const span = (lo: number, hi: number): [number, number] | null => (hi > lo ? [lo, hi - 1] : null);

interface Nums {
  readonly nums: number[];
}

// ───────────────────────────── 117. Majority element II ─────────────────────────────

const majInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. 2 to 12 of them.' }],
  limits: '2–12 numbers, each from -99 to 99. (The original allows up to 100,000 numbers from -10,000 to 10,000; twelve keeps every count visible.)',
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 2, max: 12, lo: -99, hi: 99 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
};

const majFn: LineNote = N(
  1,
  'Declares solve, which returns every value that appears more than n / 3 times.',
  'The playground and the tests call solve with the parsed list of numbers.',
  'The input object is destructured so the list can be used by its name, nums.',
  'Returning the values sorted ascending gives one fixed answer for the tests to compare.',
  'Frequency questions such as finding the dominant items in a stream.',
);

const majReturn = (line: number): LineNote =>
  N(line, 'Returns the qualifying values in ascending order.', 'At most two values can appear more than n / 3 times, and the order is fixed for comparison.', 'sort with (a, b) => a − b orders numbers by value, not as text.', 'Any order is acceptable in the original; sorting makes the answer unique.', 'Normalising a small result before returning it.');

const majBrute: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Count every value with its own scan',
  idea: 'For each value not already in the answer, scan the whole list and count its copies; keep it when the count passes n / 3. Simple and correct, but every value costs a full pass, so about n² comparisons.',
  listing: `function solve({ nums }) {
  const res = [];
  for (let i = 0; i < nums.length; i++) {
    if (res.includes(nums[i])) {
      continue;
    }
    let count = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
    if (count > Math.floor(nums.length / 3)) {
      res.push(nums[i]);
    }
  }
  return res.sort((a, b) => a - b);
}`,
  syntaxLines: [6, 11, 12, 15, 16, 18],
  notes: [
    majFn,
    N(2, 'Starts an empty list of qualifying values.', 'Values that pass the n / 3 test are collected here.', 'An array literal that grows with push.', 'A Set would avoid the includes scan on line 4, at the cost of converting at the end.', 'Collecting results while scanning.'),
    N(3, 'Picks each index i in turn as the candidate.', 'Any value in the list could be a majority, so each one is tried.', 'i runs from 0 to n − 1.', 'Trying each distinct value once (a hash map) avoids repeated counting.', 'Testing every element as a candidate.'),
    N(4, 'Checks whether this value is already in the answer.', 'Counting a value twice would add it to the answer twice.', 'includes scans res, which holds at most two values.', 'Checking res.length === 2 and stopping early is a further small saving.', 'Avoiding duplicate answers in a brute-force search.'),
    N(5, 'Skips straight to the next index.', 'This value has already been counted and accepted.', 'continue jumps to the next pass of the for loop.', 'Wrapping the rest of the body in an if does the same with more nesting.', 'Skipping work that is already done.'),
    N(7, 'Starts the count of this value at zero.', 'Every candidate is counted from scratch.', 'A fresh let for each i.', 'A shared map of counts would remember them across candidates (the better approach).', 'Counting occurrences of one value.'),
    N(8, 'Walks the whole list with j.', 'Copies of the candidate can be anywhere, before or after i.', 'j runs over every index, 0 to n − 1.', 'This full inner scan is what makes the approach quadratic.', 'Counting by linear scan.'),
    N(9, 'Checks whether the element at j equals the candidate.', 'Only exact copies count towards the frequency.', 'Strict equality compares the two numbers.', 'Sorting first would put copies side by side and avoid the inner scan.', 'Matching against a key while scanning.'),
    N(10, 'Adds one to the count.', 'One more copy of the candidate has been found.', 'count++ increases it by one.', 'Nothing simpler fits a running count.', 'Tallying matches.'),
    N(13, 'Tests whether the count is more than n / 3, rounded down.', 'That is exactly the condition the problem asks about.', 'Math.floor(n / 3) is the largest count that does not qualify.', 'Writing 3 * count > n avoids the division and the rounding.', 'Threshold checks on frequencies.'),
    N(14, 'Adds the candidate to the answer.', 'It appears more than n / 3 times.', 'push appends it to res.', 'Stopping once two values are found is safe: a third cannot also exceed n / 3.', 'Recording a value that passed its test.'),
    majReturn(17),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n candidates triggers a full scan of n elements; the answer holds at most two values.' },
  run({ nums }, t) {
    const n = nums.length;
    const limit = Math.floor(n / 3);
    const res: number[] = [];
    t.emit('res', 2, `res = []: a value qualifies by appearing more than ${S(limit)} times (n = ${S(n)}).`, arrayViz(nums), [['res', []], ['limit', limit]]);
    for (let i = 0; i < n; i++) {
      const v = nums[i] ?? 0;
      t.emit('pick', 3, `i = ${S(i)}: the candidate is ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['res', [...res]]]);
      const known = res.includes(v);
      t.emit('known?', 4, known ? `${S(v)} is already in res; counting it again would add nothing.` : `${S(v)} is not in res yet, so count its copies.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['res', [...res]]]);
      if (known) {
        t.emit('skip', 5, `Skip index ${S(i)} and move on to the next candidate.`, arrayViz(nums, { marks: { i } }), [['i', i]]);
        continue;
      }
      let count = 0;
      t.emit('count', 7, `count = 0: start counting copies of ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['count', count]]);
      t.emit('scan', 8, `j walks the whole list looking for copies of ${S(v)}.`, arrayViz(nums, { marks: { i }, range: [0, n - 1] }), [['i', i], ['count', count]]);
      for (let j = 0; j < n; j++) {
        const hit = nums[j] === v;
        t.emit('cmp', 9, hit ? `nums[${S(j)}] = ${S(nums[j])} is a copy of ${S(v)}.` : `nums[${S(j)}] = ${S(nums[j])} is not ${S(v)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['j', j], ['count', count]]);
        if (hit) {
          count++;
          t.emit('inc', 10, `count = ${S(count)} copies of ${S(v)} so far.`, arrayViz(nums, { marks: { i, j }, highlight: [j] }), [['j', j], ['count', count]]);
        }
      }
      const big = count > limit;
      t.emit('test', 13, big ? `${S(count)} > ${S(limit)}: ${S(v)} appears more than n / 3 times.` : `${S(count)} is not more than ${S(limit)}: ${S(v)} does not qualify.`, arrayViz(nums, { marks: { i } }), [['count', count], ['limit', limit]]);
      if (big) {
        res.push(v);
        t.emit('push', 14, `Add ${S(v)} to the answer: res = ${fmtList(res)}.`, arrayViz(nums, { marks: { i }, settled: idx(n).filter((k) => nums[k] === v) }), [['res', [...res]]]);
      }
    }
    res.sort((a, b) => a - b);
    t.emit('return', 17, `Every candidate has been counted. The answer, sorted, is ${fmtList(res)}.`, arrayViz(nums), [['answer', [...res]]]);
    return res;
  },
};

const hashViz = (nums: ReadonlyArray<number>, i: number, count: ReadonlyMap<number, number>, hot: number | null, found: boolean | null): Viz => ({
  kind: 'hash',
  values: [...nums],
  marks: i >= 0 ? { i } : {},
  highlight: i >= 0 ? [i] : [],
  table: [...count].map(([k, v]) => ({ key: S(k), value: S(v) })),
  hot: hot === null ? null : S(hot),
  found,
});

const majBetter: Approach<Nums, number[]> = {
  key: 'better',
  name: 'Count everything in a hash map',
  idea: 'One pass fills a map from value to count, and a value joins the answer at the moment its count first reaches ⌊n / 3⌋ + 1. Linear time, but the map can hold up to n different values.',
  listing: `function solve({ nums }) {
  const count = new Map();
  const res = [];
  const need = Math.floor(nums.length / 3) + 1;
  for (const x of nums) {
    count.set(x, (count.get(x) ?? 0) + 1);
    if (count.get(x) === need) {
      res.push(x);
    }
  }
  return res.sort((a, b) => a - b);
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    majFn,
    N(2, 'Creates an empty map from value to how often it has appeared.', 'Counting every value in one pass needs somewhere to keep the counts.', 'new Map() keeps numbers as numbers, including negative ones.', 'A plain object would turn keys into strings; an array cannot be indexed by -5.', 'Frequency tables of any kind.'),
    N(3, 'Starts an empty list of qualifying values.', 'Values are added the moment their count crosses the threshold.', 'An array literal that grows with push.', 'Filtering the whole map after the loop works too and needs no threshold check inside it.', 'Collecting results while scanning.'),
    N(4, 'Works out the smallest count that qualifies.', 'More than ⌊n / 3⌋ copies means at least ⌊n / 3⌋ + 1.', 'Math.floor rounds the division down before adding one.', 'Testing count > n / 3 on every step says the same without the variable.', 'Turning a "more than" rule into an exact target.'),
    N(5, 'Visits every value once, left to right.', 'Each value adds one to its own count.', 'for…of gives the values directly; no index is needed.', 'An index loop reads the same values with more syntax.', 'Single-pass counting.'),
    N(6, 'Adds one to the count of x.', 'The map must always hold how many copies of x were seen so far.', 'count.get(x) is undefined the first time, and ?? 0 turns that into 0.', 'Checking count.has(x) first takes two lines for the same thing.', 'Incrementing a counter in a map.'),
    N(7, 'Checks whether x has just reached the qualifying count.', 'Testing for equality, not "at least", adds each value exactly once.', 'The count rises by one at a time, so it equals need exactly once.', 'Using >= would push the same value again on every later copy.', 'Firing an action once when a counter crosses a line.'),
    N(8, 'Adds x to the answer.', 'It now appears more than n / 3 times.', 'push appends it to res.', 'A Set of answers would also prevent duplicates, but equality already does.', 'Recording a value that passed its test.'),
    majReturn(11),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'One pass with constant-time map updates, then sorting an answer of at most two values; the map can hold n different values. (Plain O(n) time if the order is not fixed.)' },
  run({ nums }, t) {
    const count = new Map<number, number>();
    t.emit('map', 2, 'count = an empty map: no value has been seen yet.', hashViz(nums, -1, count, null, null), [['count', 'Map(0)']]);
    const res: number[] = [];
    t.emit('res', 3, 'res = []: no value has reached the threshold yet.', hashViz(nums, -1, count, null, null), [['res', []]]);
    const need = Math.floor(nums.length / 3) + 1;
    t.emit('need', 4, `need = ⌊${S(nums.length)} / 3⌋ + 1 = ${S(need)} copies to qualify.`, hashViz(nums, -1, count, null, null), [['need', need]]);
    nums.forEach((x, i) => {
      t.emit('visit', 5, `x = ${S(x)}, the value at index ${S(i)}.`, hashViz(nums, i, count, x, count.has(x)), [['x', x], ['res', [...res]]]);
      const c = (count.get(x) ?? 0) + 1;
      count.set(x, c);
      t.emit('inc', 6, c === 1 ? `First sight of ${S(x)}: its count becomes 1.` : `${S(x)} seen again: its count becomes ${S(c)}.`, hashViz(nums, i, count, x, true), [['x', x], ['count(x)', c]]);
      const hit = c === need;
      t.emit('test', 7, hit ? `count(${S(x)}) = ${S(c)} has just reached ${S(need)}.` : `count(${S(x)}) = ${S(c)} is not exactly ${S(need)}; nothing to add.`, hashViz(nums, i, count, x, true), [['count(x)', c], ['need', need]]);
      if (hit) {
        res.push(x);
        t.emit('push', 8, `Add ${S(x)} to the answer: res = ${fmtList(res)}.`, hashViz(nums, i, count, x, true), [['res', [...res]]]);
      }
    });
    res.sort((a, b) => a - b);
    t.emit('return', 11, `Every value is counted. The answer, sorted, is ${fmtList(res)}.`, hashViz(nums, -1, count, null, null), [['answer', [...res]]]);
    return res;
  },
};

export const majorityElementII: AlgorithmDef<Nums, number[]> = {
  id: 'majority-element-ii',
  title: 'Majority element II — values above n / 3',
  source: credit(119, 'Majority Element-II', 117, 'majority-element-ii'),
  family: 'array',
  catalogueIds: ['t0119'],
  ...majInput,
  optimalName: 'Two-candidate voting, then a check',
  approaches: [majBrute, majBetter],
  listing: `function solve({ nums }) {
  let el1 = null;
  let el2 = null;
  let c1 = 0;
  let c2 = 0;
  for (const x of nums) {
    if (c1 === 0 && x !== el2) {
      el1 = x;
      c1 = 1;
    } else if (c2 === 0 && x !== el1) {
      el2 = x;
      c2 = 1;
    } else if (x === el1) {
      c1++;
    } else if (x === el2) {
      c2++;
    } else {
      c1--;
      c2--;
    }
  }
  const res = [];
  for (const el of [el1, el2]) {
    let count = 0;
    for (const x of nums) {
      if (x === el) {
        count++;
      }
    }
    if (count > Math.floor(nums.length / 3)) {
      res.push(el);
    }
  }
  return res.sort((p, q) => p - q);
}`,
  syntaxLines: [17, 20, 21, 28, 29, 32, 33, 35],
  notes: [
    majFn,
    N(2, 'Starts the first candidate slot empty.', 'At most two values can appear more than n / 3 times, so two slots are enough.', 'null means "no candidate yet" and never equals a number.', 'Using a number such as 0 as "empty" would clash with a real 0 in the list.', 'Extended Boyer–Moore voting for the top k − 1 values above n / k.'),
    N(3, 'Starts the second candidate slot empty.', 'The second possible answer needs its own slot.', 'null, for the same reason as el1.', 'An array of two slots works too, but names read more clearly.', 'Tracking a fixed small number of candidates.'),
    N(4, 'Starts the first candidate\'s vote count at zero.', 'A count of 0 means the slot is free to take a new value.', 'c1 rises when el1 is seen and falls when a third value cancels it.', 'Counting real frequencies would need a map (the better approach).', 'Vote counters in streaming majority algorithms.'),
    N(5, 'Starts the second candidate\'s vote count at zero.', 'Each slot has its own independent count.', 'c2 behaves exactly like c1, for el2.', 'Nothing simpler keeps the two slots apart.', 'Vote counters in streaming majority algorithms.'),
    N(6, 'Visits each value once.', 'Every value either votes for a candidate, takes a free slot, or cancels one vote from each.', 'for…of gives the values in order.', 'An index loop works the same with more syntax.', 'Single pass over a stream.'),
    N(7, 'Checks whether slot 1 is free and x is not already the other candidate.', 'A free slot takes the new value, unless that value already lives in slot 2.', 'Both parts must hold; the second keeps the two candidates different.', 'Leaving out x !== el2 can put the same value in both slots and lose a real answer.', 'Claiming a free slot in a voting scheme.'),
    N(8, 'Makes x the first candidate.', 'Slot 1 was free and x is not in slot 2.', 'A plain assignment.', 'Nothing simpler fits.', 'Claiming a free slot in a voting scheme.'),
    N(9, 'Gives the new candidate its first vote.', 'x itself counts as one appearance.', 'c1 is set to exactly 1.', 'Writing c1++ from 0 says the same less clearly.', 'Resetting a counter for a new candidate.'),
    N(10, 'Otherwise, checks whether slot 2 is free and x is not the first candidate.', 'The second slot takes a new value the same way the first does.', 'Reached only when the first test failed.', 'Testing slot 2 before slot 1 also works; the order only changes which slot is used.', 'Claiming a free slot in a voting scheme.'),
    N(11, 'Makes x the second candidate.', 'Slot 2 was free and x is not in slot 1.', 'A plain assignment.', 'Nothing simpler fits.', 'Claiming a free slot in a voting scheme.'),
    N(12, 'Gives the second candidate its first vote.', 'x itself counts as one appearance.', 'c2 is set to exactly 1.', 'Nothing simpler fits.', 'Resetting a counter for a new candidate.'),
    N(13, 'Otherwise, checks whether x is the first candidate.', 'A copy of a candidate strengthens it.', 'Reached only when neither slot was claimed above.', 'These matches could be tested first; the free-slot tests above already guard against duplicates.', 'Voting for a known candidate.'),
    N(14, 'Adds a vote to the first candidate.', 'One more copy of el1 has been seen.', 'c1++ raises it by one.', 'Nothing simpler fits a running count.', 'Voting for a known candidate.'),
    N(15, 'Otherwise, checks whether x is the second candidate.', 'A copy of the second candidate strengthens it.', 'Reached only when x is not el1.', 'Nothing simpler fits.', 'Voting for a known candidate.'),
    N(16, 'Adds a vote to the second candidate.', 'One more copy of el2 has been seen.', 'c2++ raises it by one.', 'Nothing simpler fits a running count.', 'Voting for a known candidate.'),
    N(18, 'Takes one vote from the first candidate.', 'x differs from both candidates, so three different values cancel each other out.', 'c1-- lowers the count; at 0 the slot becomes free.', 'Removing triples of different values cannot remove a value that fills more than a third.', 'Cancelling votes in the Boyer–Moore family.'),
    N(19, 'Takes one vote from the second candidate.', 'The same triple cancels one vote from each slot.', 'c2-- lowers the count.', 'Nothing simpler fits.', 'Cancelling votes in the Boyer–Moore family.'),
    N(22, 'Starts the answer list.', 'The candidates are only possible answers; each must be checked.', 'An array literal that grows with push.', 'Skipping the check would wrongly answer for lists with no majority.', 'Verifying candidates after a voting pass.'),
    N(23, 'Takes each of the two candidates in turn.', 'Each must be counted for real.', 'for…of over a two-element array.', 'Two copies of the counting code would say the same at twice the length.', 'Verifying a small fixed set of candidates.'),
    N(24, 'Starts this candidate\'s real count at zero.', 'The vote counts are not real frequencies, so the list is counted again.', 'A fresh let per candidate.', 'Nothing simpler fits.', 'Counting occurrences of one value.'),
    N(25, 'Walks the whole list once more.', 'Copies of the candidate can be anywhere.', 'for…of over nums.', 'Counting both candidates in one pass saves a pass but needs two counters.', 'Counting by linear scan.'),
    N(26, 'Checks whether this value equals the candidate.', 'Only exact copies count.', 'Strict equality; a null candidate never matches.', 'Nothing simpler fits.', 'Matching against a key while scanning.'),
    N(27, 'Adds one to the real count.', 'One more copy has been found.', 'count++ raises it by one.', 'Nothing simpler fits a running count.', 'Tallying matches.'),
    N(30, 'Tests whether the real count is more than n / 3, rounded down.', 'Only then is the candidate a true answer.', 'Math.floor(n / 3) is the largest count that does not qualify.', 'Writing 3 * count > n avoids the division.', 'Threshold checks on frequencies.'),
    N(31, 'Adds the confirmed candidate to the answer.', 'It really appears more than n / 3 times.', 'push appends it to res.', 'Nothing simpler fits.', 'Recording a value that passed its test.'),
    majReturn(34),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One voting pass and two counting passes over n values, with four variables and an answer of at most two values.' },
  run({ nums }, t) {
    let el1: number | null = null;
    let el2: number | null = null;
    let c1 = 0;
    let c2 = 0;
    const vars = (i: number) => [['i', i], ['el1', el1], ['c1', c1], ['el2', el2], ['c2', c2]] as const;
    const at = (i: number) => arrayViz(nums, { marks: { i }, highlight: [i] });
    const sh = (v: number | null) => (v === null ? 'null' : S(v));
    t.emit('el1', 2, 'el1 = null: the first candidate slot is empty.', arrayViz(nums), [['el1', el1]]);
    t.emit('el2', 3, 'el2 = null: the second candidate slot is empty.', arrayViz(nums), [['el1', el1], ['el2', el2]]);
    t.emit('c1', 4, 'c1 = 0: the first slot has no votes, so it is free.', arrayViz(nums), [['c1', c1]]);
    t.emit('c2', 5, 'c2 = 0: the second slot has no votes, so it is free.', arrayViz(nums), [['c1', c1], ['c2', c2]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 6, `x = ${S(x)}, the value at index ${S(i)}.`, at(i), vars(i));
      const take1 = c1 === 0 && x !== el2;
      t.emit('free1?', 7, take1 ? `Slot 1 is free and ${S(x)} is not el2, so ${S(x)} takes slot 1.` : c1 !== 0 ? `Slot 1 is taken by ${sh(el1)} with ${S(c1)} vote(s).` : `Slot 1 is free, but ${S(x)} is already el2.`, at(i), vars(i));
      if (take1) {
        el1 = x;
        t.emit('set1', 8, `el1 = ${S(x)}: the first slot now holds it.`, at(i), vars(i));
        c1 = 1;
        t.emit('one1', 9, `c1 = 1: ${S(x)} has its first vote.`, at(i), vars(i));
        continue;
      }
      const take2 = c2 === 0 && x !== el1;
      t.emit('free2?', 10, take2 ? `Slot 2 is free and ${S(x)} is not el1, so ${S(x)} takes slot 2.` : c2 !== 0 ? `Slot 2 is taken by ${sh(el2)} with ${S(c2)} vote(s).` : `Slot 2 is free, but ${S(x)} is already el1.`, at(i), vars(i));
      if (take2) {
        el2 = x;
        t.emit('set2', 11, `el2 = ${S(x)}: the second slot now holds it.`, at(i), vars(i));
        c2 = 1;
        t.emit('one2', 12, `c2 = 1: ${S(x)} has its first vote.`, at(i), vars(i));
        continue;
      }
      const is1 = x === el1;
      t.emit('is1?', 13, is1 ? `${S(x)} is the first candidate.` : `${S(x)} is not the first candidate, ${sh(el1)}.`, at(i), vars(i));
      if (is1) {
        c1++;
        t.emit('vote1', 14, `One more vote for ${S(x)}: c1 = ${S(c1)}.`, at(i), vars(i));
        continue;
      }
      const is2 = x === el2;
      t.emit('is2?', 15, is2 ? `${S(x)} is the second candidate.` : `${S(x)} is not the second candidate, ${sh(el2)}, either.`, at(i), vars(i));
      if (is2) {
        c2++;
        t.emit('vote2', 16, `One more vote for ${S(x)}: c2 = ${S(c2)}.`, at(i), vars(i));
        continue;
      }
      c1--;
      t.emit('cancel1', 18, `${S(x)} differs from both candidates: cancel one vote of ${sh(el1)}, c1 = ${S(c1)}.`, at(i), vars(i));
      c2--;
      t.emit('cancel2', 19, `…and one vote of ${sh(el2)}, c2 = ${S(c2)}. Three different values knocked each other out.`, at(i), vars(i));
    }
    const res: number[] = [];
    const limit = Math.floor(nums.length / 3);
    t.emit('res', 22, `Candidates are ${sh(el1)} and ${sh(el2)}; now check each against the real limit, more than ${S(limit)} copies.`, arrayViz(nums), [['res', []], ['limit', limit]]);
    for (const el of [el1, el2]) {
      t.emit('cand', 23, `Check the candidate ${sh(el)}.`, arrayViz(nums), [['el', el]]);
      let count = 0;
      t.emit('count', 24, `count = 0: count the copies of ${sh(el)} for real.`, arrayViz(nums), [['el', el], ['count', count]]);
      t.emit('scan', 25, `Walk the whole list looking for ${sh(el)}.`, arrayViz(nums, { range: [0, nums.length - 1] }), [['el', el], ['count', count]]);
      nums.forEach((x, i) => {
        const hit = x === el;
        t.emit('cmp', 26, hit ? `nums[${S(i)}] = ${S(x)} is a copy of ${sh(el)}.` : `nums[${S(i)}] = ${S(x)} is not ${sh(el)}.`, at(i), [['el', el], ['count', count]]);
        if (hit) {
          count++;
          t.emit('inc', 27, `count = ${S(count)} copies of ${sh(el)} so far.`, at(i), [['el', el], ['count', count]]);
        }
      });
      const big = count > limit;
      t.emit('test', 30, big ? `${S(count)} > ${S(limit)}: ${sh(el)} really appears more than n / 3 times.` : `${S(count)} is not more than ${S(limit)}: ${sh(el)} is not an answer.`, arrayViz(nums), [['count', count], ['limit', limit]]);
      if (big && el !== null) {
        res.push(el);
        t.emit('push', 31, `Add ${S(el)} to the answer: res = ${fmtList(res)}.`, arrayViz(nums, { settled: idx(nums.length).filter((k) => nums[k] === el) }), [['res', [...res]]]);
      }
    }
    res.sort((p, q) => p - q);
    t.emit('return', 34, `Both candidates checked. The answer, sorted, is ${fmtList(res)}.`, arrayViz(nums), [['answer', [...res]]]);
    return res;
  },
  oracle({ nums }) {
    const freq: Record<string, number> = {};
    for (const x of nums) freq[S(x)] = (freq[S(x)] ?? 0) + 1;
    return Object.keys(freq)
      .map(Number)
      .filter((v) => 3 * (freq[S(v)] ?? 0) > nums.length)
      .sort((a, b) => a - b);
  },
  format: fmtList,
  teaching: {
    statement: 'Given a list of whole numbers, return every value that appears more than ⌊n / 3⌋ times, where n is the length of the list. Return the values in ascending order, or an empty list if there are none.',
    inputFormat: 'A list of 2 to 12 whole numbers, each from -99 to 99.',
    outputFormat: 'A list of zero, one or two numbers in ascending order.',
    intuition: 'No more than two values can each fill more than a third of the list. If three different values are crossed out together, again and again, any value above a third still survives — so two candidate slots with vote counts are enough, followed by one honest count.',
    bruteForce: 'For each value, scan the whole list and count it: O(n²) time. A hash map of counts brings it to one pass, at the cost of O(n) memory.',
    optimal: 'Extended Boyer–Moore voting: keep two candidates with vote counts, let each new value vote, claim a free slot, or cancel one vote from each candidate. Then count both candidates for real. O(n) time, O(1) memory.',
    edgeCases: ['No value qualifies, such as [1, 2, 3, 4] → [].', 'Two values qualify at once, such as [2, 2, 2, 5, 5, 5, 7].', 'Negative values and a list of only two numbers, where both or one may qualify.'],
    mistakes: ['Returning the voting candidates without counting them again: they may not qualify.', 'Letting both slots hold the same value by not checking x against the other candidate.', 'Using "at least n / 3" instead of "more than ⌊n / 3⌋".'],
    hints: ['How many different values can each appear more than n / 3 times?', 'What happens to a value above a third if you keep removing three different values at once?', 'After the voting pass, what do you still need to confirm?'],
    interview: 'Start with the hash map, then argue why at most two answers exist and generalise Boyer–Moore to two slots. Stress the second counting pass and walk a list with no answer to show why it is needed.',
  },
  examples: [
    { name: 'Two answers', raw: { nums: '4, 8, 4, 4, 6, 8, 8' }, why: 'Both 4 and 8 appear three times out of seven; every branch of the voting pass runs.' },
    { name: 'No answer', raw: { nums: '1, 2, 3, 4' }, why: 'Every value appears once; the candidates fail the final count and the answer is empty.' },
    { name: 'One answer, negatives', raw: { nums: '-4, 7, -4, 0, -4, 7' }, why: '-4 appears three times out of six; 7 appears twice, which is not more than two.' },
    { name: 'Smallest list', raw: { nums: '5, 9' }, why: 'With n = 2 the limit is 0, so each value that appears even once qualifies: [5, 9].' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 12);
    const hi = rand() < 0.6 ? 3 : 99;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
};

// ───────────────────────────── 118. Repeating and missing number ─────────────────────────────

const rmFn: LineNote = N(
  1,
  'Declares solve, which returns the repeated value and the missing value, in that order.',
  'The playground and the tests call solve with the parsed list.',
  'The input object is destructured so the list can be used by its name, nums.',
  'A two-element list [repeating, missing] is the order the original asks for.',
  'Finding what is wrong with a list that should be a permutation of 1 to n.',
);

const rmReturn = (line: number): LineNote =>
  N(line, 'Returns the pair [repeating, missing].', 'Both values have been found.', 'An array literal with the repeated value first.', 'Returning an object { repeating, missing } is clearer but not the expected shape.', 'Returning two results from one function.');

const rmBrute: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Count each value from 1 to n',
  idea: 'For every value v from 1 to n, scan the list and count v. A count of 2 is the repeated value and a count of 0 is the missing one. About n² comparisons, no extra memory.',
  listing: `function solve({ nums }) {
  const n = nums.length;
  let repeating = -1;
  let missing = -1;
  for (let v = 1; v <= n; v++) {
    let count = 0;
    for (let i = 0; i < n; i++) {
      if (nums[i] === v) {
        count++;
      }
    }
    if (count === 2) {
      repeating = v;
    } else if (count === 0) {
      missing = v;
    }
  }
  return [repeating, missing];
}`,
  syntaxLines: [10, 11, 16, 17, 19],
  notes: [
    rmFn,
    N(2, 'Reads the length n of the list.', 'The values should be exactly 1 to n.', 'nums.length, stored once.', 'Reading nums.length inline works but repeats it.', 'Naming a size used in several places.'),
    N(3, 'Starts the repeated value as unknown.', 'It is filled in when some value is counted twice.', '-1 can never be a real value, which runs from 1 to n.', 'null works too as the "not found yet" marker.', 'Placeholders for results found during a scan.'),
    N(4, 'Starts the missing value as unknown.', 'It is filled in when some value is counted zero times.', '-1, for the same reason as repeating.', 'Nothing simpler fits.', 'Placeholders for results found during a scan.'),
    N(5, 'Takes each value v from 1 to n in turn.', 'Each of these values should appear exactly once.', 'v runs over 1, 2, …, n inclusive.', 'Counting all values in one pass with an array avoids the repeated scans (the better approach).', 'Checking a list against an expected set of values.'),
    N(6, 'Starts the count of v at zero.', 'Each value is counted from scratch.', 'A fresh let for each v.', 'A shared array of counts would remember them all at once.', 'Counting occurrences of one value.'),
    N(7, 'Walks the whole list with i.', 'Copies of v can be anywhere in the list.', 'i runs from 0 to n − 1.', 'This inner scan for every value is what makes the approach quadratic.', 'Counting by linear scan.'),
    N(8, 'Checks whether the element at i is v.', 'Only exact copies of v count.', 'Strict equality compares the two numbers.', 'Nothing simpler fits.', 'Matching against a key while scanning.'),
    N(9, 'Adds one to the count of v.', 'One more copy of v has been found.', 'count++ raises it by one.', 'Nothing simpler fits a running count.', 'Tallying matches.'),
    N(12, 'Checks whether v appeared twice.', 'Exactly one value is repeated, and it appears twice.', 'Equality with 2.', 'count > 1 would also work for this input shape.', 'Classifying a count.'),
    N(13, 'Records v as the repeated value.', 'It appeared twice.', 'A plain assignment.', 'Stopping the search once both are found is a small saving.', 'Recording a finding during a scan.'),
    N(14, 'Otherwise, checks whether v never appeared.', 'Exactly one value from 1 to n is absent.', 'Equality with 0, tested only when the count was not 2.', 'Testing 0 first works equally well.', 'Classifying a count.'),
    N(15, 'Records v as the missing value.', 'It appeared zero times.', 'A plain assignment.', 'Nothing simpler fits.', 'Recording a finding during a scan.'),
    rmReturn(18),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n values the whole list of n numbers is scanned; only a few numbers are stored.' },
  run({ nums }, t) {
    const n = nums.length;
    let repeating = -1;
    let missing = -1;
    t.emit('n', 2, `n = ${S(n)}: the values should be exactly 1 to ${S(n)}.`, arrayViz(nums), [['n', n]]);
    t.emit('rep', 3, 'repeating = -1: not found yet.', arrayViz(nums), [['repeating', repeating]]);
    t.emit('miss', 4, 'missing = -1: not found yet.', arrayViz(nums), [['repeating', repeating], ['missing', missing]]);
    for (let v = 1; v <= n; v++) {
      t.emit('v', 5, `v = ${S(v)}: how many times does ${S(v)} appear?`, arrayViz(nums), [['v', v], ['repeating', repeating], ['missing', missing]]);
      let count = 0;
      t.emit('count', 6, `count = 0: start counting copies of ${S(v)}.`, arrayViz(nums), [['v', v], ['count', count]]);
      t.emit('scan', 7, `i walks the whole list looking for ${S(v)}.`, arrayViz(nums, { range: [0, n - 1] }), [['v', v], ['count', count]]);
      for (let i = 0; i < n; i++) {
        const hit = nums[i] === v;
        t.emit('cmp', 8, hit ? `nums[${S(i)}] = ${S(nums[i])} is a copy of ${S(v)}.` : `nums[${S(i)}] = ${S(nums[i])} is not ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['v', v], ['count', count]]);
        if (hit) {
          count++;
          t.emit('inc', 9, `count = ${S(count)} copies of ${S(v)} so far.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['v', v], ['count', count]]);
        }
      }
      t.emit('two?', 12, count === 2 ? `${S(v)} appears twice: it is the repeated value.` : `${S(v)} appears ${S(count)} time(s), not twice.`, arrayViz(nums), [['v', v], ['count', count]]);
      if (count === 2) {
        repeating = v;
        t.emit('setRep', 13, `repeating = ${S(v)}. Recorded.`, arrayViz(nums, { settled: idx(n).filter((k) => nums[k] === v) }), [['repeating', repeating], ['missing', missing]]);
      } else {
        t.emit('zero?', 14, count === 0 ? `${S(v)} never appears: it is the missing value.` : `${S(v)} appears once, as it should.`, arrayViz(nums), [['v', v], ['count', count]]);
        if (count === 0) {
          missing = v;
          t.emit('setMiss', 15, `missing = ${S(v)}. Recorded.`, arrayViz(nums), [['repeating', repeating], ['missing', missing]]);
        }
      }
    }
    t.emit('return', 18, `${S(repeating)} is repeated and ${S(missing)} is missing: [${S(repeating)}, ${S(missing)}].`, arrayViz(nums), [['answer', [repeating, missing]]]);
    return [repeating, missing];
  },
};

const rmBetter: Approach<Nums, number[]> = {
  key: 'better',
  name: 'Tally every value in an array',
  idea: 'One pass fills a tally array indexed by value; a second pass over 1 to n reads off the value tallied twice and the one tallied zero times. Linear time, but it needs n + 1 extra slots.',
  listing: `function solve({ nums }) {
  const n = nums.length;
  const seen = new Array(n + 1).fill(0);
  for (const x of nums) {
    seen[x]++;
  }
  let repeating = -1;
  let missing = -1;
  for (let v = 1; v <= n; v++) {
    if (seen[v] === 2) {
      repeating = v;
    } else if (seen[v] === 0) {
      missing = v;
    }
  }
  return [repeating, missing];
}`,
  syntaxLines: [6, 14, 15, 17],
  notes: [
    rmFn,
    N(2, 'Reads the length n of the list.', 'Values run from 1 to n, so n sizes the tally.', 'nums.length, stored once.', 'Reading nums.length inline works but repeats it.', 'Naming a size used in several places.'),
    N(3, 'Creates a tally with one slot per value 0 to n, all zero.', 'Values are small whole numbers, so they can index an array directly.', 'new Array(n + 1).fill(0); slot 0 is never used.', 'A Map works for any values but is slower and heavier.', 'Counting sort and frequency arrays.'),
    N(4, 'Visits every value once.', 'Each value adds one to its own slot.', 'for…of gives the values directly.', 'An index loop works the same with more syntax.', 'Single-pass counting.'),
    N(5, 'Adds one to the slot for x.', 'After the loop, seen[v] says how often v appeared.', 'seen[x]++ increments in place.', 'Flipping a boolean would lose the difference between once and twice.', 'Building a frequency table.'),
    N(7, 'Starts the repeated value as unknown.', 'It is read from the tally below.', '-1 can never be a real value.', 'null works too as the marker.', 'Placeholders for results found during a scan.'),
    N(8, 'Starts the missing value as unknown.', 'It is read from the tally below.', '-1, for the same reason.', 'Nothing simpler fits.', 'Placeholders for results found during a scan.'),
    N(9, 'Visits each value from 1 to n in the tally.', 'Each should have been seen exactly once.', 'v runs over 1, 2, …, n.', 'Only n slots to read, each in constant time.', 'Reading a frequency table.'),
    N(10, 'Checks whether v was seen twice.', 'That is the repeated value.', 'A direct read of seen[v].', 'Nothing simpler fits.', 'Classifying a count.'),
    N(11, 'Records v as the repeated value.', 'Its tally is 2: it appeared twice.', 'A plain assignment.', 'Nothing simpler fits.', 'Recording a finding during a scan.'),
    N(12, 'Otherwise, checks whether v was never seen.', 'That is the missing value.', 'Tested only when the tally was not 2.', 'Testing 0 first works equally well.', 'Classifying a count.'),
    N(13, 'Records v as the missing value.', 'Its tally is 0: it never appeared.', 'A plain assignment.', 'Nothing simpler fits.', 'Recording a finding during a scan.'),
    rmReturn(16),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to fill the tally and one pass over 1 to n to read it; the tally itself has n + 1 slots.' },
  run({ nums }, t) {
    const n = nums.length;
    t.emit('n', 2, `n = ${S(n)}: the values should be exactly 1 to ${S(n)}.`, arrayViz(nums), [['n', n]]);
    const seen: number[] = new Array<number>(n + 1).fill(0);
    t.emit('seen', 3, `seen = ${S(n + 1)} zeros, one slot per value 0 to ${S(n)}.`, arrayViz(seen), [['seen', [...seen]]]);
    nums.forEach((x, i) => {
      t.emit('visit', 4, `x = ${S(x)}, the value at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['x', x], ['seen', [...seen]]]);
      seen[x] = (seen[x] ?? 0) + 1;
      t.emit('tally', 5, `seen[${S(x)}] becomes ${S(seen[x])}.`, arrayViz(seen, { marks: { x }, highlight: [x] }), [['x', x], ['seen', [...seen]]]);
    });
    let repeating = -1;
    let missing = -1;
    t.emit('rep', 7, 'repeating = -1: read it from the tally next.', arrayViz(seen), [['repeating', repeating]]);
    t.emit('miss', 8, 'missing = -1: read it from the tally next.', arrayViz(seen), [['repeating', repeating], ['missing', missing]]);
    for (let v = 1; v <= n; v++) {
      const c = seen[v] ?? 0;
      t.emit('v', 9, `v = ${S(v)}: its tally is ${S(c)}.`, arrayViz(seen, { marks: { v }, highlight: [v] }), [['v', v], ['seen[v]', c]]);
      t.emit('two?', 10, c === 2 ? `seen[${S(v)}] = 2: ${S(v)} is the repeated value.` : `seen[${S(v)}] = ${S(c)}, not 2.`, arrayViz(seen, { marks: { v }, highlight: [v] }), [['v', v], ['seen[v]', c]]);
      if (c === 2) {
        repeating = v;
        t.emit('setRep', 11, `repeating = ${S(v)}. Recorded.`, arrayViz(seen, { marks: { v }, settled: [v] }), [['repeating', repeating], ['missing', missing]]);
      } else {
        t.emit('zero?', 12, c === 0 ? `seen[${S(v)}] = 0: ${S(v)} is the missing value.` : `seen[${S(v)}] = 1: ${S(v)} appears once, as it should.`, arrayViz(seen, { marks: { v }, highlight: [v] }), [['v', v], ['seen[v]', c]]);
        if (c === 0) {
          missing = v;
          t.emit('setMiss', 13, `missing = ${S(v)}. Recorded.`, arrayViz(seen, { marks: { v }, settled: [v] }), [['repeating', repeating], ['missing', missing]]);
        }
      }
    }
    t.emit('return', 16, `${S(repeating)} is repeated and ${S(missing)} is missing: [${S(repeating)}, ${S(missing)}].`, arrayViz(nums), [['answer', [repeating, missing]]]);
    return [repeating, missing];
  },
};

export const repeatingAndMissing: AlgorithmDef<Nums, number[]> = {
  id: 'repeating-and-missing',
  title: 'Find the repeating and the missing number',
  source: credit(138, 'Find the repeating and missing number', 118, 'find-the-repeating-and-missing-number'),
  family: 'array',
  catalogueIds: ['t0138'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'n values from 1 to n: one value twice, one value missing. 2 to 12 of them.' }],
  limits: '2–12 numbers. With n numbers, every value is from 1 to n, exactly one value appears twice and exactly one is missing. (The original allows up to 100,000 numbers.)',
  parse(raw) {
    const p = intList(raw['nums'], 'nums', { min: 2, max: 12, lo: 1, hi: 12 });
    if (!p.ok) return p;
    const nums = p.input;
    const n = nums.length;
    const big = nums.find((x) => x > n);
    if (big !== undefined) return err('nums', `${S(big)} is larger than n = ${S(n)}; every value must be from 1 to ${S(n)}.`);
    const tally: number[] = new Array<number>(n + 1).fill(0);
    for (const x of nums) tally[x] = (tally[x] ?? 0) + 1;
    const counts = tally.slice(1);
    if (counts.some((c) => c > 2) || counts.filter((c) => c === 2).length !== 1 || counts.filter((c) => c === 0).length !== 1)
      return err('nums', 'Exactly one value from 1 to n must appear twice and exactly one must be missing; every other value appears once.');
    return { ok: true, input: { nums } };
  },
  optimalName: 'Two equations from sums and sums of squares',
  approaches: [rmBrute, rmBetter],
  listing: `function solve({ nums }) {
  const n = nums.length;
  let diff = 0;
  let sqDiff = 0;
  for (let i = 0; i < n; i++) {
    diff += nums[i] - (i + 1);
    sqDiff += nums[i] * nums[i] - (i + 1) * (i + 1);
  }
  const sum = sqDiff / diff;
  const repeating = (diff + sum) / 2;
  const missing = repeating - diff;
  return [repeating, missing];
}`,
  syntaxLines: [8, 13],
  notes: [
    rmFn,
    N(2, 'Reads the length n of the list.', 'The list should have held each of 1 to n exactly once.', 'nums.length, stored once.', 'Reading nums.length inline works but repeats it.', 'Naming a size used in several places.'),
    N(3, 'Starts the running difference of sums at zero.', 'Actual sum minus expected sum equals repeating − missing: every other value cancels.', 'It will add each value and subtract each of 1 to n.', 'The formula n(n + 1) / 2 for the expected sum works too; one loop keeps both sums together.', 'Finding what changed between a list and the list it should be.'),
    N(4, 'Starts the running difference of squares at zero.', 'Actual minus expected sum of squares equals repeating² − missing².', 'It will add each square and subtract each of 1² to n².', 'XOR tricks give the same answer without large numbers; squares are easier to explain.', 'Getting a second equation for a second unknown.'),
    N(5, 'Walks every position once.', 'Each value and each expected value 1 to n is used once.', 'i from 0 to n − 1; the expected value at step i is i + 1.', 'Two loops (one for the list, one for 1 to n) do the same work.', 'Accumulating several totals in one pass.'),
    N(6, 'Adds the value and subtracts the expected value i + 1.', 'After the loop diff = repeating − missing.', 'The pairing is arbitrary; only the totals matter.', 'Large lists in fixed-width languages need 64-bit totals here.', 'Running differences between two sums.'),
    N(7, 'Adds the value squared and subtracts (i + 1) squared.', 'After the loop sqDiff = repeating² − missing².', 'Squares grow fast, so the original needs 64-bit numbers.', 'Using the sum of squares formula n(n + 1)(2n + 1) / 6 also works.', 'Building a second, independent equation.'),
    N(9, 'Divides to get repeating + missing.', 'r² − m² = (r − m)(r + m), and diff = r − m is never 0.', 'sqDiff / diff is a whole number here.', 'Solving the two equations by substitution gives the same result.', 'Factoring a difference of squares.'),
    N(10, 'Works out the repeating value.', '(r − m) + (r + m) = 2r.', 'Halve the sum of diff and sum.', 'Nothing simpler fits two linear equations.', 'Solving two equations in two unknowns.'),
    N(11, 'Works out the missing value.', 'm = r − (r − m).', 'Subtract diff from repeating.', 'repeating − diff and sum − repeating give the same value.', 'Solving two equations in two unknowns.'),
    rmReturn(12),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One loop over n numbers keeping two running totals, then three arithmetic steps; nothing grows with n.' },
  run({ nums }, t) {
    const n = nums.length;
    let diff = 0;
    let sqDiff = 0;
    t.emit('n', 2, `n = ${S(n)}: the list should have held 1 to ${S(n)}, each once.`, arrayViz(nums), [['n', n]]);
    t.emit('diff', 3, 'diff = 0: it will become (actual sum) − (expected sum).', arrayViz(nums), [['diff', diff]]);
    t.emit('sq', 4, 'sqDiff = 0: it will become (actual sum of squares) − (expected sum of squares).', arrayViz(nums), [['diff', diff], ['sqDiff', sqDiff]]);
    for (let i = 0; i < n; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 5, `i = ${S(i)}: the value is ${S(x)}, the expected value is ${S(i + 1)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['diff', diff], ['sqDiff', sqDiff]]);
      diff += x - (i + 1);
      t.emit('d', 6, `diff += ${S(x)} − ${S(i + 1)}, so diff = ${S(diff)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['diff', diff], ['sqDiff', sqDiff]]);
      sqDiff += x * x - (i + 1) * (i + 1);
      t.emit('s', 7, `sqDiff += ${S(x * x)} − ${S((i + 1) * (i + 1))}, so sqDiff = ${S(sqDiff)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['diff', diff], ['sqDiff', sqDiff]]);
    }
    const sum = sqDiff / diff;
    t.emit('sum', 9, `repeating − missing = ${S(diff)} and repeating² − missing² = ${S(sqDiff)}, so repeating + missing = ${S(sqDiff)} / ${S(diff)} = ${S(sum)}.`, arrayViz(nums), [['diff', diff], ['sqDiff', sqDiff], ['sum', sum]]);
    const repeating = (diff + sum) / 2;
    t.emit('rep', 10, `repeating = (${S(diff)} + ${S(sum)}) / 2 = ${S(repeating)}.`, arrayViz(nums, { settled: idx(n).filter((k) => nums[k] === repeating) }), [['diff', diff], ['sum', sum], ['repeating', repeating]]);
    const missing = repeating - diff;
    t.emit('miss', 11, `missing = ${S(repeating)} − ${S(diff)} = ${S(missing)}.`, arrayViz(nums), [['repeating', repeating], ['missing', missing]]);
    t.emit('return', 12, `${S(repeating)} is repeated and ${S(missing)} is missing: [${S(repeating)}, ${S(missing)}].`, arrayViz(nums), [['answer', [repeating, missing]]]);
    return [repeating, missing];
  },
  oracle({ nums }) {
    const present = new Set(nums);
    const rep = nums.find((x, k) => nums.indexOf(x) !== k) ?? -1;
    let miss = -1;
    for (let v = 1; v <= nums.length; v++) if (!present.has(v)) miss = v;
    return [rep, miss];
  },
  format: fmtList,
  teaching: {
    statement: 'A list of n numbers should contain each value from 1 to n exactly once, but one value appears twice and so one value is absent. Return the repeated value and the missing value, in that order.',
    inputFormat: 'A list of n numbers (2 ≤ n ≤ 12), each from 1 to n, with exactly one value twice and one value missing.',
    outputFormat: 'A list of two numbers: [repeating, missing].',
    intuition: 'Compare the list with the list it should have been. The sums differ by repeating − missing, and the sums of squares differ by repeating² − missing². Two equations, two unknowns.',
    bruteForce: 'Count each value 1 to n with a full scan: O(n²) time. A tally array brings it to O(n) time at the cost of O(n) memory.',
    optimal: 'In one pass compute diff = Σx − Σ(1..n) and sqDiff = Σx² − Σ(1..n)². Then repeating + missing = sqDiff / diff, repeating = (diff + that) / 2, missing = repeating − diff. O(n) time, O(1) memory.',
    edgeCases: ['n = 2, such as [2, 2] → [2, 1] or [1, 1] → [1, 2].', 'The missing value is n, the largest one.', 'The repeated value is larger than the missing one, or smaller: diff can be negative.'],
    mistakes: ['Returning [missing, repeating] instead of [repeating, missing].', 'Using 32-bit totals for the squares in a typed language with large n: they overflow.', 'Using only the plain sum: one equation cannot separate two unknowns.'],
    hints: ['What does the plain sum of the list tell you compared with 1 + 2 + … + n?', 'You have two unknowns. Where can a second equation come from?', 'How does a² − b² factor?'],
    interview: 'Offer the tally first, then the two-equation trick, and mention the XOR alternative. Name the overflow risk of the squares and that 64-bit totals fix it.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '5, 2, 2, 1, 3' }, why: '2 appears twice and 4 is missing: [2, 4]. diff is negative.' },
    { name: 'Repeat larger than missing', raw: { nums: '4, 1, 2, 4, 5' }, why: '4 appears twice and 3 is missing: [4, 3]. diff is positive.' },
    { name: 'Smallest list', raw: { nums: '2, 2' }, why: 'With n = 2 the only shapes are [2, 2] and [1, 1]; here 1 is missing.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 12);
    const vals = Array.from({ length: n }, (_, k) => k + 1);
    const m = randInt(rand, 1, n);
    let r = randInt(rand, 1, n - 1);
    if (r >= m) r++;
    vals[m - 1] = r;
    for (let k = n - 1; k > 0; k--) {
      const s = randInt(rand, 0, k);
      [vals[k], vals[s]] = [vals[s] ?? 0, vals[k] ?? 0];
    }
    return { nums: vals.join(', ') };
  },
};

// ───────────────────────────── 119 and 120. Pair counting with merge sort ─────────────────────────────

const pairInput = {
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99. (The original allows far more; ten keeps every merge step visible.)',
  parse(raw: Readonly<Record<string, string>>) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
};

function genPairs(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, 10);
  const hi = rand() < 0.4 ? 5 : 99;
  const vals = Array.from({ length: n }, () => randInt(rand, -hi, hi));
  const r = rand();
  if (r < 0.15) vals.sort((a, b) => a - b);
  else if (r < 0.3) vals.sort((a, b) => b - a);
  return { nums: vals.join(', ') };
}

const pairFn = (what: string): LineNote =>
  N(1, `Declares solve, which counts ${what}.`, 'The playground and the tests call solve with the parsed list.', 'The input object is destructured; the caller\'s list is never changed.', 'Returning only the count keeps the contract small; listing the pairs would cost O(n²) output.', 'Measuring how far a list is from sorted, and ranking disagreements.');

const pairBruteNotes = (test: string, why: string, alt: string): LineNote[] => [
  N(2, 'Starts the count of pairs at zero.', 'Each qualifying pair adds one.', 'A let that only grows.', 'Nothing simpler fits a running count.', 'Counting matches over all pairs.'),
  N(3, 'Picks the earlier index i of a pair.', 'Every pair has an earlier and a later index.', 'i runs from 0 to n − 1.', 'The merge-sort approach counts whole groups of pairs at once instead.', 'Enumerating ordered pairs.'),
  N(4, 'Picks a later index j, after i.', 'Only pairs with i < j count, each once.', 'j starts at i + 1.', 'Starting j at 0 would count pairs twice and compare an element with itself.', 'Enumerating ordered pairs.'),
  N(5, `Tests whether ${test}.`, why, 'A direct comparison of the two values.', alt, 'Testing one pair against a rule.'),
  N(6, 'Adds one to the count.', 'This pair qualifies.', 'count++ raises it by one.', 'Nothing simpler fits a running count.', 'Tallying matches.'),
  N(10, 'Returns the number of qualifying pairs.', 'Every pair (i, j) with i < j has been tested once.', 'A plain return of the count.', 'Nothing else needs computing.', 'The end of an all-pairs count.'),
];

const pairBruteListing = (cond: string) => `function solve({ nums }) {
  let count = 0;
  for (let i = 0; i < nums.length; i++) {
    for (let j = i + 1; j < nums.length; j++) {
      if (${cond}) {
        count++;
      }
    }
  }
  return count;
}`;

function pairBruteRun(nums: ReadonlyArray<number>, t: Tracer, test: (a: number, b: number) => boolean, say: (a: number, b: number, ok: boolean) => string): number {
  let count = 0;
  t.emit('count', 2, 'count = 0: no qualifying pair found yet.', arrayViz(nums), [['count', count]]);
  for (let i = 0; i < nums.length; i++) {
    t.emit('i', 3, `i = ${S(i)}: pair nums[${S(i)}] = ${S(nums[i])} with every later element.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['count', count]]);
    for (let j = i + 1; j < nums.length; j++) {
      t.emit('j', 4, `j = ${S(j)}: the pair (${S(nums[i])}, ${S(nums[j])}).`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j], ['count', count]]);
      const a = nums[i] ?? 0;
      const b = nums[j] ?? 0;
      const ok = test(a, b);
      t.emit('test', 5, say(a, b, ok), arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j], ['count', count]]);
      if (ok) {
        count++;
        t.emit('inc', 6, `count = ${S(count)} qualifying pair(s) so far.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j], ['count', count]]);
      }
    }
  }
  t.emit('return', 10, `Every pair has been tested: ${S(count)} qualify.`, arrayViz(nums), [['answer', count]]);
  return count;
}

const mergeHead = (lineDef: number): LineNote[] => [
  N(2, 'Makes a working copy of the list.', 'The count sorts the copy as it goes, and the caller\'s list must stay as it was.', 'slice() with no arguments copies the whole array.', 'Sorting the caller\'s array in place saves the copy when it is not needed afterwards.', 'Defensive copies before mutation.'),
  N(3, 'Allocates one buffer the size of the list.', 'Every merge writes into it, so no call needs a new list of its own.', 'new Array(n), shared by all calls.', 'Slicing new halves in every call is simpler but costs O(n log n) memory.', 'Reusing scratch space across recursive calls.'),
  N(lineDef, 'Defines sort(lo, hi), which sorts a[lo..hi−1] and returns the pairs counted inside it.', 'Every pair lies inside the left half, inside the right half, or across the two: count each kind once.', 'An arrow function that calls itself; hi is exclusive.', 'A bottom-up loop of merges does the same without recursion.', 'Divide-and-conquer counting.'),
  N(5, 'Checks for a range of 0 or 1 numbers.', 'A range that small holds no pairs and is already sorted.', 'hi − lo is the length of the range.', 'Stopping at larger ranges with a brute count is a common speed-up.', 'Base cases of divide and conquer.'),
  N(6, 'Returns 0 pairs for the tiny range.', 'With at most one number there is no pair to count.', 'A bare return of 0 ends this call.', 'Nothing else fits a range with no pairs.', 'Base cases of recursion.'),
  N(8, 'Finds the middle of the range.', 'Halving keeps the recursion log n levels deep.', 'Math.floor of the average of lo and hi.', 'Splitting off one element instead would make n levels and quadratic time.', 'Halving a range.'),
  N(9, 'Counts and sorts the left half first.', 'Pairs entirely inside the left half are that call\'s job.', 'The call returns the left half\'s count and leaves a[lo..mid−1] sorted.', 'The order of the two calls does not matter.', 'Recursing on the first half of a range.'),
  N(10, 'Adds the count from the right half.', 'Pairs entirely inside the right half are that call\'s job.', 'The call leaves a[mid..hi−1] sorted.', 'Writing both calls on one line hides the order the trace shows.', 'Recursing on the second half of a range.'),
];

const copyBack = (forLine: number): LineNote[] => [
  N(forLine, 'Walks the range again to copy the merged run back.', 'The caller expects a[lo..hi−1] sorted after this call.', 'k from lo to hi − 1.', 'Swapping the roles of a and buf each level saves the copy but complicates the code.', 'Copying back from scratch space.'),
  N(forLine + 1, 'Copies one merged value back into a.', 'After the loop the whole range is sorted.', 'A plain assignment from buf.', 'Array.prototype.splice could copy the run in one call, with a new array.', 'Copying back from a buffer.'),
];

// ───────────────────────────── 119. Count inversions ─────────────────────────────

const invBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Test every pair',
  idea: 'Check every pair of positions i < j and count those where the earlier number is larger. It is the definition itself, written as two loops: about n² / 2 comparisons.',
  listing: pairBruteListing('nums[i] > nums[j]'),
  syntaxLines: [7, 8, 9, 11],
  notes: [
    pairFn('the pairs i < j whose earlier number is larger'),
    ...pairBruteNotes('the earlier number is larger than the later one', 'That is exactly what makes a pair an inversion.', 'Using >= would also count equal pairs, which are not inversions.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops test all n(n − 1) / 2 pairs; only the count is stored.' },
  run({ nums }, t) {
    return pairBruteRun(nums, t, (a, b) => a > b, (a, b, ok) => (ok ? `${S(a)} > ${S(b)}: an inversion.` : `${S(a)} ≤ ${S(b)}: this pair is in order.`));
  },
};

export const countInversions: AlgorithmDef<Nums, number> = {
  id: 'count-inversions',
  title: 'Count inversions',
  source: credit(131, 'Count Inversions', 119, 'count-inversions'),
  family: 'search-sort',
  catalogueIds: ['t0131'],
  ...pairInput,
  optimalName: 'Count while merge sorting',
  approaches: [invBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const buf = new Array(a.length);
  const sort = (lo, hi) => {
    if (hi - lo <= 1) {
      return 0;
    }
    const mid = Math.floor((lo + hi) / 2);
    let count = sort(lo, mid);
    count += sort(mid, hi);
    let i = lo;
    let j = mid;
    for (let k = lo; k < hi; k++) {
      if (j >= hi || (i < mid && a[i] <= a[j])) {
        buf[k] = a[i++];
      } else {
        count += mid - i;
        buf[k] = a[j++];
      }
    }
    for (let k = lo; k < hi; k++) {
      a[k] = buf[k];
    }
    return count;
  };
  return sort(0, a.length);
}`,
  syntaxLines: [7, 16, 19, 20, 23, 25, 27],
  notes: [
    pairFn('the pairs i < j whose earlier number is larger'),
    ...mergeHead(4),
    N(11, 'Points i at the front of the sorted left half.', 'It marks the smallest left number not merged yet.', 'A let that only moves right.', 'Nothing simpler fits a two-pointer merge.', 'Two-pointer merge of sorted runs.'),
    N(12, 'Points j at the front of the sorted right half.', 'It marks the smallest right number not merged yet.', 'A let that only moves right.', 'Nothing simpler fits a two-pointer merge.', 'Two-pointer merge of sorted runs.'),
    N(13, 'Fills buffer slots lo to hi − 1 in order.', 'Each slot gets the next smallest number of the two halves.', 'k walks the range once.', 'A while loop on i and j with leftover loops says the same at length.', 'Writing a merged run.'),
    N(14, 'Decides to take from the left: the right is used up, or the left front is not bigger.', 'Taking the smaller front keeps the merged run sorted; ties go left so equal values are never counted.', 'One condition: j past the end, or i inside and a[i] ≤ a[j].', 'Using < here would count equal pairs as inversions.', 'Two-pointer merge with a tie rule.'),
    N(15, 'Takes the left front and moves i on.', 'It is the smallest number not merged yet.', 'a[i++] reads the value, then advances i.', 'Nothing simpler fits.', 'Two-pointer merge.'),
    N(17, 'Counts every left number still waiting as an inversion with a[j].', 'The left half is sorted, so if a[i] > a[j] then a[i..mid−1] are all bigger than a[j], and each sits before it.', 'mid − i is how many left numbers are not merged yet.', 'Counting them one by one would bring back the quadratic cost.', 'Counting a whole block of pairs at once thanks to sortedness.'),
    N(18, 'Takes the right front and moves j on.', 'It is smaller than every left number still waiting.', 'a[j++] reads the value, then advances j.', 'Nothing simpler fits.', 'Two-pointer merge.'),
    ...copyBack(21),
    N(24, 'Returns the pairs counted in this range.', 'Left pairs + right pairs + cross pairs covers every pair in a[lo..hi−1] once.', 'count already holds all three parts.', 'Using a shared outer counter instead of return values also works.', 'Combining results in divide and conquer.'),
    N(26, 'Counts the whole list and returns the total.', 'The range 0 to n covers every pair.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'log n levels of merging, each touching n numbers once with the cross pairs counted in blocks; one buffer of n plus a call stack log n deep.' },
  run({ nums }, t) {
    const a = nums.slice();
    const buf: number[] = new Array<number>(a.length).fill(0);
    t.emit('copy', 2, 'Work on a copy of the numbers; it will end up sorted.', arrayViz(a), [['a', [...a]]]);
    t.emit('buf', 3, `One buffer of ${S(a.length)} slots, shared by every merge.`, arrayViz(a), [['buf', a.length]]);
    t.emit('def', 4, 'Define sort(lo, hi): sort a[lo..hi−1] and return the inversions inside it.', arrayViz(a), [['n', a.length]]);
    const sort = (lo: number, hi: number): number => {
      t.emit('base?', 5, hi - lo <= 1 ? `Range ${S(lo)}–${S(hi - 1)} has at most one number.` : `Count inside the range ${S(lo)}–${S(hi - 1)}.`, arrayViz(a, { range: span(lo, hi) }), [['lo', lo], ['hi', hi]]);
      if (hi - lo <= 1) {
        t.emit('base', 6, 'At most one number: no pairs here, return 0.', arrayViz(a, { range: span(lo, hi) }), [['lo', lo], ['returns', 0]]);
        return 0;
      }
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 8, `The middle is index ${S(mid)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { mid } }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      t.emit('left', 9, `Count and sort the left half ${S(lo)}–${S(mid - 1)}.`, arrayViz(a, { range: [lo, mid - 1] }), [['lo', lo], ['mid', mid]]);
      let count = sort(lo, mid);
      t.emit('right', 10, `The left half held ${S(count)}. Now count and sort the right half ${S(mid)}–${S(hi - 1)}.`, arrayViz(a, { range: [mid, hi - 1] }), [['mid', mid], ['hi', hi], ['count', count]]);
      const r = sort(mid, hi);
      count += r;
      t.emit('sum', 10, `The right half held ${S(r)}; ${S(count)} so far for range ${S(lo)}–${S(hi - 1)}. Both halves are sorted now.`, arrayViz(a, { range: [lo, hi - 1], marks: { mid } }), [['count', count]]);
      let i = lo;
      t.emit('i', 11, `i = ${S(i)}, the front of the left half.`, arrayViz(a, { range: [lo, hi - 1], marks: { i } }), [['i', i], ['count', count]]);
      let j = mid;
      t.emit('j', 12, `j = ${S(j)}, the front of the right half.`, arrayViz(a, { range: [lo, hi - 1], marks: { i, j } }), [['i', i], ['j', j], ['count', count]]);
      for (let k = lo; k < hi; k++) {
        const ptrs = { ...(i < mid ? { i } : {}), ...(j < hi ? { j } : {}) };
        t.emit('slot', 13, `Fill buffer slot ${S(k)}.`, arrayViz(a, { range: [lo, hi - 1], marks: ptrs }), [['k', k], ['count', count]]);
        const left = j >= hi || (i < mid && (a[i] ?? 0) <= (a[j] ?? 0));
        t.emit('pick', 14, j >= hi ? 'The right half is used up: take from the left.' : i >= mid ? 'The left half is used up: take from the right.' : left ? `${S(a[i])} ≤ ${S(a[j])}: take the left front; no inversion.` : `${S(a[i])} > ${S(a[j])}: the right front is smaller.`, arrayViz(a, { range: [lo, hi - 1], marks: ptrs }), [['i', i], ['j', j], ['count', count]]);
        if (left) {
          buf[k] = a[i] ?? 0;
          i++;
          t.emit('takeL', 15, `buf[${S(k)}] = ${S(buf[k])} from the left half.`, arrayViz(buf.slice(lo, k + 1), { settled: idx(k - lo + 1) }), [['buf', buf.slice(lo, k + 1)], ['count', count]]);
        } else {
          const add = mid - i;
          count += add;
          t.emit('cross', 17, `${S(a[j])} is smaller than all ${S(add)} left number(s) still waiting (index ${S(i)} to ${S(mid - 1)}): count += ${S(add)} → ${S(count)}.`, arrayViz(a, { range: [i, mid - 1], marks: { j }, highlight: [j] }), [['i', i], ['j', j], ['count', count]]);
          buf[k] = a[j] ?? 0;
          j++;
          t.emit('takeR', 18, `buf[${S(k)}] = ${S(buf[k])} from the right half.`, arrayViz(buf.slice(lo, k + 1), { settled: idx(k - lo + 1) }), [['buf', buf.slice(lo, k + 1)], ['count', count]]);
        }
      }
      t.emit('back', 21, `Copy the merged run ${S(lo)}–${S(hi - 1)} back into a.`, arrayViz(a, { range: [lo, hi - 1] }), [['lo', lo], ['hi', hi]]);
      for (let k = lo; k < hi; k++) {
        a[k] = buf[k] ?? 0;
        t.emit('write', 22, `a[${S(k)}] = ${S(a[k])}, copied back.`, arrayViz(a, { range: [lo, hi - 1], highlight: [k] }), [['a', [...a]]]);
      }
      t.emit('return', 24, `Range ${S(lo)}–${S(hi - 1)} holds ${S(count)} inversion(s) and is now sorted.`, arrayViz(a, { range: [lo, hi - 1] }), [['returns', count]]);
      return count;
    };
    t.emit('start', 26, 'Count the inversions of the whole list.', arrayViz(a, { range: span(0, a.length) }), [['n', a.length]]);
    const total = sort(0, a.length);
    t.emit('total', 26, `The list has ${S(total)} inversion(s) in all.`, arrayViz(a, { settled: idx(a.length) }), [['answer', total]]);
    return total;
  },
  oracle({ nums }) {
    // Independent: walk from the right, counting for each element how many smaller values were already seen after it.
    const seen: number[] = [];
    let total = 0;
    for (let k = nums.length - 1; k >= 0; k--) {
      const x = nums[k] ?? 0;
      total += seen.filter((y) => y < x).length;
      seen.push(x);
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, count the pairs of positions i < j where the number at i is larger than the number at j. Such a pair is called an inversion.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'One number: how many inversions the list has.',
    intuition: 'Merge sort already compares numbers across the two halves. When a right number is placed before some left numbers, those left numbers are all larger and all came earlier — each one is an inversion, and their number is simply how many are still waiting.',
    bruteForce: 'Test every pair i < j: O(n²) time, O(1) memory.',
    optimal: 'Merge sort the list; while merging, each time the right front is taken, add the number of left numbers still waiting. O(n log n) time, O(n) memory.',
    edgeCases: ['A sorted list has 0 inversions.', 'A list sorted in reverse has the most: n(n − 1) / 2.', 'Equal values never form an inversion.', 'One number → 0.'],
    mistakes: ['Taking from the right on ties, which counts equal pairs.', 'Adding 1 instead of mid − i when the right front is taken.', 'Using a 32-bit counter for large n: the answer can reach about n² / 2.'],
    hints: ['If both halves are sorted, and a right number is smaller than the left front, what do you know about the rest of the left half?', 'Every pair lies in the left half, the right half, or across them. Who counts each kind?'],
    interview: 'Present it as "merge sort with one extra line". Walk one merge by hand to show the mid − i count, state the tie rule, and mention that the answer needs 64-bit storage.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '5, 3, 2, 4, 1' }, why: 'Eight inversions; several cross-half counts of more than one.' },
    { name: 'Already sorted', raw: { nums: '1, 2, 3, 4' }, why: 'No inversions: the right front is never smaller, so the count stays 0.' },
    { name: 'Reversed with a repeat', raw: { nums: '4, 3, 3, 1' }, why: 'Five inversions; the two 3s are equal and do not count.' },
    { name: 'Single', raw: { nums: '7' }, why: 'One number has no pairs.' },
  ],
  generate: genPairs,
};

// ───────────────────────────── 120. Reverse pairs ─────────────────────────────

const rpBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Test every pair',
  idea: 'Check every pair of positions i < j and count those where the earlier number is more than twice the later one. Straight from the definition, about n² / 2 comparisons.',
  listing: pairBruteListing('nums[i] > 2 * nums[j]'),
  syntaxLines: [7, 8, 9, 11],
  notes: [
    pairFn('the pairs i < j whose earlier number is more than twice the later one'),
    ...pairBruteNotes('the earlier number is more than twice the later one', 'That is exactly what makes a pair a reverse pair.', 'In fixed-width languages 2 * nums[j] can overflow; use 64-bit numbers.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops test all n(n − 1) / 2 pairs; only the count is stored.' },
  run({ nums }, t) {
    return pairBruteRun(nums, t, (a, b) => a > 2 * b, (a, b, ok) => (ok ? `${S(a)} > 2 × ${S(b)} = ${S(2 * b)}: a reverse pair.` : `${S(a)} is not more than 2 × ${S(b)} = ${S(2 * b)}.`));
  },
};

export const reversePairs: AlgorithmDef<Nums, number> = {
  id: 'reverse-pairs',
  title: 'Reverse pairs',
  source: credit(152, 'Reverse Pairs', 120, 'reverse-pairs'),
  family: 'search-sort',
  catalogueIds: ['t0152'],
  ...pairInput,
  optimalName: 'Count across halves, then merge',
  approaches: [rpBrute],
  listing: `function solve({ nums }) {
  const a = nums.slice();
  const buf = new Array(a.length);
  const sort = (lo, hi) => {
    if (hi - lo <= 1) {
      return 0;
    }
    const mid = Math.floor((lo + hi) / 2);
    let count = sort(lo, mid);
    count += sort(mid, hi);
    let j = mid;
    for (let i = lo; i < mid; i++) {
      while (j < hi && a[i] > 2 * a[j]) {
        j++;
      }
      count += j - mid;
    }
    let p = lo;
    let q = mid;
    for (let k = lo; k < hi; k++) {
      buf[k] = q >= hi || (p < mid && a[p] <= a[q]) ? a[p++] : a[q++];
    }
    for (let k = lo; k < hi; k++) {
      a[k] = buf[k];
    }
    return count;
  };
  return sort(0, a.length);
}`,
  syntaxLines: [7, 15, 17, 22, 25, 27, 29],
  notes: [
    pairFn('the pairs i < j whose earlier number is more than twice the later one'),
    ...mergeHead(4),
    N(11, 'Points j at the start of the sorted right half.', 'j will mark how many right numbers are small enough for the current left number.', 'It starts at mid and only ever moves right.', 'A binary search per left number also works, at O(log n) each.', 'Two pointers over two sorted runs.'),
    N(12, 'Takes each left number in increasing order.', 'A larger left number beats every right number a smaller one beat, and maybe more.', 'i from lo to mid − 1 over the sorted left half.', 'Because both halves are sorted, j never has to move back.', 'Monotone two-pointer counting.'),
    N(13, 'Moves j past every right number that a[i] is more than twice.', 'Those right numbers each form a reverse pair with a[i].', 'Stops at the first right number with a[i] ≤ 2·a[j], or at the end.', 'Doing this count inside the merge mixes two different comparisons and goes wrong.', 'Advancing a pointer while a condition holds.'),
    N(14, 'Moves j one step right.', 'a[j] forms a pair with a[i], so the next one is tested.', 'j++ raises it by one.', 'Nothing simpler fits.', 'Advancing a pointer.'),
    N(16, 'Adds the number of right numbers that pair with a[i].', 'Exactly a[mid..j−1] are less than half of a[i].', 'j − mid counts them in one step.', 'Counting them one by one would bring back the quadratic cost.', 'Counting a whole block of pairs at once thanks to sortedness.'),
    N(18, 'Points p at the front of the left half for merging.', 'The counting pass is done; now the halves are merged into one sorted run.', 'A separate pointer, so the counting pointers stay untouched.', 'Reusing i would work but blurs the two passes.', 'Two-pointer merge of sorted runs.'),
    N(19, 'Points q at the front of the right half for merging.', 'It marks the smallest right number not merged yet.', 'A let that only moves right.', 'Nothing simpler fits a two-pointer merge.', 'Two-pointer merge of sorted runs.'),
    N(20, 'Fills buffer slots lo to hi − 1 in order.', 'Each slot gets the next smallest number of the two halves.', 'k walks the range once.', 'A while loop with leftover loops says the same at length.', 'Writing a merged run.'),
    N(21, 'Takes the smaller front number and moves that pointer on.', 'The parent call needs this range sorted for its own count.', 'Left if the right is used up or the left front is not bigger; otherwise right.', 'Sorting the range with a library sort is simpler but costs O(n log n) per call.', 'Two-pointer merge.'),
    ...copyBack(23),
    N(26, 'Returns the pairs counted in this range.', 'Left pairs + right pairs + cross pairs covers every pair in a[lo..hi−1] once.', 'count already holds all three parts.', 'A shared outer counter instead of return values also works.', 'Combining results in divide and conquer.'),
    N(28, 'Counts the whole list and returns the total.', 'The range 0 to n covers every pair.', 'One call; the helper does the rest.', 'Nothing else is needed.', 'Kicking off a recursive helper.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the log n levels does one linear counting pass and one linear merge over n numbers; one buffer of n plus a call stack log n deep.' },
  run({ nums }, t) {
    const a = nums.slice();
    const buf: number[] = new Array<number>(a.length).fill(0);
    t.emit('copy', 2, 'Work on a copy of the numbers; it will end up sorted.', arrayViz(a), [['a', [...a]]]);
    t.emit('buf', 3, `One buffer of ${S(a.length)} slots, shared by every merge.`, arrayViz(a), [['buf', a.length]]);
    t.emit('def', 4, 'Define sort(lo, hi): sort a[lo..hi−1] and return the reverse pairs inside it.', arrayViz(a), [['n', a.length]]);
    const sort = (lo: number, hi: number): number => {
      t.emit('base?', 5, hi - lo <= 1 ? `Range ${S(lo)}–${S(hi - 1)} has at most one number.` : `Count inside the range ${S(lo)}–${S(hi - 1)}.`, arrayViz(a, { range: span(lo, hi) }), [['lo', lo], ['hi', hi]]);
      if (hi - lo <= 1) {
        t.emit('base', 6, 'At most one number: no pairs here, return 0.', arrayViz(a, { range: span(lo, hi) }), [['lo', lo], ['returns', 0]]);
        return 0;
      }
      const mid = Math.floor((lo + hi) / 2);
      t.emit('mid', 8, `The middle is index ${S(mid)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { mid } }), [['lo', lo], ['mid', mid], ['hi', hi]]);
      t.emit('left', 9, `Count and sort the left half ${S(lo)}–${S(mid - 1)}.`, arrayViz(a, { range: [lo, mid - 1] }), [['lo', lo], ['mid', mid]]);
      let count = sort(lo, mid);
      t.emit('right', 10, `The left half held ${S(count)}. Now count and sort the right half ${S(mid)}–${S(hi - 1)}.`, arrayViz(a, { range: [mid, hi - 1] }), [['mid', mid], ['hi', hi], ['count', count]]);
      const r = sort(mid, hi);
      count += r;
      t.emit('sum', 10, `The right half held ${S(r)}; ${S(count)} so far for range ${S(lo)}–${S(hi - 1)}. Both halves are sorted now.`, arrayViz(a, { range: [lo, hi - 1], marks: { mid } }), [['count', count]]);
      let j = mid;
      t.emit('j', 11, `j = ${S(j)}: no right number has been matched yet.`, arrayViz(a, { range: [lo, hi - 1], marks: { j } }), [['j', j], ['count', count]]);
      for (let i = lo; i < mid; i++) {
        t.emit('i', 12, `i = ${S(i)}: which right numbers is ${S(a[i])} more than twice?`, arrayViz(a, { range: [lo, hi - 1], marks: { i, ...(j < hi ? { j } : {}) }, highlight: [i] }), [['i', i], ['j', j], ['count', count]]);
        for (;;) {
          const go = j < hi && (a[i] ?? 0) > 2 * (a[j] ?? 0);
          t.emit('while', 13, j >= hi ? 'j has passed the end of the right half.' : go ? `${S(a[i])} > 2 × ${S(a[j])} = ${S(2 * (a[j] ?? 0))}: a pair; keep going.` : `${S(a[i])} is not more than 2 × ${S(a[j])} = ${S(2 * (a[j] ?? 0))}: stop here.`, arrayViz(a, { range: [lo, hi - 1], marks: { i, ...(j < hi ? { j } : {}) }, highlight: j < hi ? [i, j] : [i] }), [['i', i], ['j', j], ['count', count]]);
          if (!go) break;
          j++;
          t.emit('j++', 14, `j moves right to ${S(j)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { i, ...(j < hi ? { j } : {}) } }), [['i', i], ['j', j], ['count', count]]);
        }
        count += j - mid;
        t.emit('add', 16, `${S(a[i])} pairs with the ${S(j - mid)} right number(s) before j: count = ${S(count)}.`, arrayViz(a, { range: span(mid, j) ?? [lo, hi - 1], marks: { i }, highlight: [i] }), [['i', i], ['j', j], ['count', count]]);
      }
      let p = lo;
      t.emit('p', 18, `Counting done. p = ${S(p)}, the front of the left half for merging.`, arrayViz(a, { range: [lo, hi - 1], marks: { p } }), [['p', p], ['count', count]]);
      let q = mid;
      t.emit('q', 19, `q = ${S(q)}, the front of the right half for merging.`, arrayViz(a, { range: [lo, hi - 1], marks: { p, q } }), [['p', p], ['q', q], ['count', count]]);
      for (let k = lo; k < hi; k++) {
        t.emit('slot', 20, `Fill buffer slot ${S(k)}.`, arrayViz(a, { range: [lo, hi - 1], marks: { ...(p < mid ? { p } : {}), ...(q < hi ? { q } : {}) } }), [['k', k]]);
        const left = q >= hi || (p < mid && (a[p] ?? 0) <= (a[q] ?? 0));
        buf[k] = left ? (a[p++] ?? 0) : (a[q++] ?? 0);
        t.emit('take', 21, `Take ${S(buf[k])} from the ${left ? 'left' : 'right'} half.`, arrayViz(buf.slice(lo, k + 1), { settled: idx(k - lo + 1) }), [['buf', buf.slice(lo, k + 1)]]);
      }
      t.emit('back', 23, `Copy the merged run ${S(lo)}–${S(hi - 1)} back into a.`, arrayViz(a, { range: [lo, hi - 1] }), [['lo', lo], ['hi', hi]]);
      for (let k = lo; k < hi; k++) {
        a[k] = buf[k] ?? 0;
        t.emit('write', 24, `a[${S(k)}] = ${S(a[k])}, copied back.`, arrayViz(a, { range: [lo, hi - 1], highlight: [k] }), [['a', [...a]]]);
      }
      t.emit('return', 26, `Range ${S(lo)}–${S(hi - 1)} holds ${S(count)} reverse pair(s) and is now sorted.`, arrayViz(a, { range: [lo, hi - 1] }), [['returns', count]]);
      return count;
    };
    t.emit('start', 28, 'Count the reverse pairs of the whole list.', arrayViz(a, { range: span(0, a.length) }), [['n', a.length]]);
    const total = sort(0, a.length);
    t.emit('total', 28, `The list has ${S(total)} reverse pair(s) in all.`, arrayViz(a, { settled: idx(a.length) }), [['answer', total]]);
    return total;
  },
  oracle({ nums }) {
    // Independent: for each later element, count the earlier elements more than twice it.
    let total = 0;
    nums.forEach((y, j) => {
      total += nums.slice(0, j).filter((x) => x > 2 * y).length;
    });
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of whole numbers, count the pairs of positions i < j where the number at i is more than twice the number at j.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from -99 to 99.',
    outputFormat: 'One number: how many such pairs the list has.',
    intuition: 'Like counting inversions with merge sort, but the rule for "pairs across the halves" is not the rule for "which goes first in the merge". So, with both halves sorted, count the cross pairs in their own two-pointer pass, then merge as usual.',
    bruteForce: 'Test every pair i < j: O(n²) time, O(1) memory.',
    optimal: 'Merge sort; before each merge, walk the sorted left half with a pointer into the sorted right half that only moves forward, adding how many right numbers each left number is more than twice. O(n log n) time, O(n) memory.',
    edgeCases: ['Negative numbers: -3 > 2 × -2 = -4, so (-3, -2) is a pair even though -3 < -2.', 'Zeros: (1, 0) is a pair, (0, 0) is not.', 'One number → 0.'],
    mistakes: ['Counting inside the merge with the merge\'s own comparison: the two rules differ.', 'Moving j back to mid for every left number, which makes it quadratic again.', 'Overflow of 2 × nums[j] with 32-bit integers in typed languages.'],
    hints: ['If both halves are sorted and a[i] beats the first few right numbers, what about a[i + 1]?', 'Why can the cross count not be done while merging, as in counting inversions?'],
    interview: 'Relate it to counting inversions first, then explain why the cross count needs its own pass. Call out the overflow of 2·x in Java or C++ and use a long.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '6, 1, 4, 2, 1' }, why: 'Four pairs: 6 with 1, 2 and the last 1, and 4 with the last 1.' },
    { name: 'Negatives', raw: { nums: '-3, -2, 5, -1, 2' }, why: 'Negative values pair in surprising ways: -3 > 2 × -2 and 5 > 2 × -1.' },
    { name: 'Strictly decreasing', raw: { nums: '9, 4, 2, 1' }, why: 'Each number is more than twice every later one: 6 pairs, every while loop step runs.' },
    { name: 'Single', raw: { nums: '7' }, why: 'One number has no pairs.' },
  ],
  generate: genPairs,
};
