import { err, intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  let x = 0;
  for (const v of nums) {
    x ^= v;
  }
  return x;
}`;

const S = String;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Count each value by scanning the whole list',
  idea: 'For every position, walk the entire list again and count how many times that value appears; the value whose count is 1 is the answer. No extra memory, but n scans of n values is quadratic work.',
  listing: `function solve({ nums }) {
  let answer = -1;
  for (let i = 0; i < nums.length; i++) {
    let count = 0;
    for (let j = 0; j < nums.length; j++) {
      if (nums[j] === nums[i]) {
        count++;
      }
    }
    if (count === 1) {
      answer = nums[i];
    }
  }
  return answer;
}`,
  syntaxLines: [8, 9, 12, 13, 15],
  notes: [
    N(1, 'Declares solve, which finds the value that appears only once.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function keeps the counting idea visible on its own.', 'The first, plainest attempt at any find-the-odd-one-out task.'),
    N(2, 'Starts the answer at -1, meaning "not found yet".', 'The loop below overwrites it once the lonely value is met.', 'Values are never negative here, so -1 cannot be confused with a real answer.', 'Returning from inside the loop is shorter but hides the final answer step.', 'Keeping a result that a search fills in later.'),
    N(3, 'Picks each position i in turn as the candidate value.', 'Every value has to be tested; any one of them could be the single one.', 'i runs from 0 to the last index of the list.', 'Testing each distinct value once would need a set, which is the better approach.', 'The outer loop of a check-every-candidate search.'),
    N(4, 'Resets the counter for the new candidate value.', 'Each candidate is counted from scratch over the whole list.', 'A plain integer that the inner loop increases.', 'Remembering earlier counts is exactly what the hash-map approach adds.', 'Counting how often one thing occurs.'),
    N(5, 'Walks the whole list again with a second index j.', 'Every copy of nums[i], wherever it sits, must be counted.', 'j runs over every index, including i itself.', 'Starting j at i + 1 would miss copies that came earlier in the list.', 'The inner loop of a nested, all-pairs comparison.'),
    N(6, 'Compares the value at j with the candidate value.', 'Only equal values add to the count of nums[i].', 'Strict equality on two whole numbers.', 'Comparing indices instead of values would count positions, not copies.', 'Matching items against a chosen target.'),
    N(7, 'Adds one to the count for this matching copy.', 'The candidate is the answer only if exactly one copy (itself) is found.', 'The ++ operator increases count by one.', 'Stopping once the count reaches 2 would save a little work.', 'Tallying matches in a scan.'),
    N(10, 'Checks whether the candidate was seen exactly once.', 'That is the definition of the value being asked for.', 'The count includes the candidate itself, so 1 means no partner.', 'Checking count !== 2 also works under the pairing promise.', 'Deciding after a count whether a value qualifies.'),
    N(11, 'Remembers the candidate as the answer.', 'It has no partner anywhere in the list.', 'Plain assignment into the answer variable.', 'An early return would also be correct; the variable keeps one exit point.', 'Recording the result of a successful search.'),
    N(14, 'Returns the value that appeared once.', 'Every candidate has now been counted and the single one recorded.', 'The integer stored in answer is handed back to the caller.', 'No further checks are needed because the input promise guarantees one single value.', 'The end of a search over every candidate.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'For each of the n positions the whole list of n values is scanned again, but only two counters are kept.' },
  run({ nums }, t) {
    let answer = -1;
    t.emit('init', 2, 'answer starts at -1, a value that cannot be a real answer here.', arrayViz(nums), [['answer', answer]]);
    for (let i = 0; i < nums.length; i++) {
      const v = nums[i] ?? 0;
      t.emit('pick', 3, `Candidate i = ${S(i)}: the value ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['nums[i]', v]]);
      let count = 0;
      t.emit('reset', 4, `count = 0 before counting copies of ${S(v)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['count', 0]]);
      for (let j = 0; j < nums.length; j++) {
        t.emit('scan', 5, `j = ${S(j)}: look at the value ${S(nums[j])}.`, arrayViz(nums, { marks: { i, j }, highlight: [i] }), [['j', j], ['count', count]]);
        const same = nums[j] === v;
        t.emit('cmp', 6, same ? `${S(nums[j])} equals the candidate ${S(v)}.` : `${S(nums[j])} is not the candidate ${S(v)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['j', j]]);
        if (same) {
          count++;
          t.emit('inc', 7, `Another copy found: count = ${S(count)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['count', count]]);
        }
      }
      const once = count === 1;
      t.emit('test', 10, once ? `${S(v)} appeared once: it has no partner.` : `${S(v)} appeared ${S(count)} times, so it is paired.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['count', count]]);
      if (once) {
        answer = v;
        t.emit('found', 11, `answer = ${S(v)}.`, arrayViz(nums, { marks: { i }, best: [i, i] }), [['answer', answer]]);
      }
    }
    t.emit('return', 14, `Every candidate is counted; the single value is ${S(answer)}.`, arrayViz(nums), [['answer', answer]]);
    return answer;
  },
};

type Row = { key: string; value: string };

const better: Approach<In, number> = {
  key: 'better',
  name: 'Count every value once in a hash map',
  idea: 'One pass fills a map from value to how often it appears, and a second pass over the map finds the value counted once. Linear time, but the map grows with the number of distinct values.',
  listing: `function solve({ nums }) {
  const count = new Map();
  for (const v of nums) {
    count.set(v, (count.get(v) || 0) + 1);
  }
  let answer = -1;
  for (const [v, c] of count) {
    if (c === 1) {
      answer = v;
    }
  }
  return answer;
}`,
  syntaxLines: [5, 10, 11, 13],
  notes: [
    N(1, 'Declares solve, which finds the value that appears only once.', 'The playground and the tests call solve with the parsed list.', 'The input object is destructured so nums can be used by name.', 'A plain function; the map lives only inside this call.', 'Frequency-counting solutions to find-the-odd-one-out tasks.'),
    N(2, 'Creates an empty map from value to count.', 'Remembering counts avoids rescanning the list for every value.', 'A JavaScript Map keyed by the number itself.', 'An array indexed by value works when values are small and non-negative.', 'Any time you need how often each value occurs.'),
    N(3, 'Visits every value in the list once.', 'Each value must add one to its own count.', 'A for...of loop reads the values in order.', 'An index loop would work the same; the index is not needed.', 'Building a frequency table in one pass.'),
    N(4, 'Adds one to the count stored for v.', 'After the loop, each value maps to how many times it appeared.', 'get returns undefined for a new value, so || 0 starts it at zero.', 'Checking has(v) first is longer but says the same thing.', 'The update step of every frequency count.'),
    N(6, 'Starts the answer at -1, meaning "not found yet".', 'The second loop overwrites it when the single value is met.', 'Values here are never negative, so -1 is a safe placeholder.', 'Returning from inside the loop also works; one exit is easier to trace.', 'A result that a later search fills in.'),
    N(7, 'Walks the map, one distinct value with its count at a time.', 'The answer is the key whose count is 1.', 'Destructuring each [key, value] entry into v and c.', 'Walking nums again and looking each value up works too, but repeats lookups.', 'Searching a frequency table for a qualifying entry.'),
    N(8, 'Checks whether this value was seen exactly once.', 'That is the value with no partner.', 'Compares the stored count with 1.', 'Checking c % 2 === 1 would also work under the pairing promise.', 'Filtering entries of a frequency table.'),
    N(9, 'Records the value counted once as the answer.', 'It is the only value whose count is not 2.', 'Plain assignment into the answer variable.', 'Breaking out of the loop here would save a few iterations.', 'Saving the result of a successful search.'),
    N(12, 'Returns the value that appeared once.', 'Every entry of the map has been checked.', 'The integer stored in answer is handed back.', 'No checks are needed afterwards because the input promise guarantees one single value.', 'The end of a frequency-table search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One pass to count and one pass over at most n map entries, but the map holds up to about n / 2 + 1 distinct values.' },
  run({ nums }, t) {
    const count = new Map<number, number>();
    const table = (): Row[] => [...count].map(([k, c]) => ({ key: S(k), value: S(c) }));
    const pic = (i: number | null, hot: string | null, found: boolean | null): Viz => ({
      kind: 'hash',
      values: [...nums],
      marks: i === null ? {} : { i },
      highlight: i === null ? [] : [i],
      table: table(),
      hot,
      found,
    });
    t.emit('map', 2, 'count starts as an empty map from value to how often it appears.', pic(null, null, null), [['count', '{}']]);
    for (const [i, v] of nums.entries()) {
      t.emit('next', 3, `Value ${S(i + 1)} of ${S(nums.length)}: ${S(v)}.`, pic(i, S(v), count.has(v)), [['v', v]]);
      count.set(v, (count.get(v) ?? 0) + 1);
      t.emit('set', 4, `${S(v)} has now been seen ${S(count.get(v))} time(s).`, pic(i, S(v), true), [['v', v], ['count[v]', count.get(v) ?? 0]]);
    }
    let answer = -1;
    t.emit('init', 6, 'answer starts at -1 until the single value is found in the map.', pic(null, null, null), [['answer', answer]]);
    for (const [v, c] of count) {
      t.emit('entry', 7, `Map entry: ${S(v)} was seen ${S(c)} time(s).`, pic(null, S(v), true), [['v', v], ['c', c]]);
      t.emit('test', 8, c === 1 ? `${S(v)} was seen exactly once.` : `${S(v)} was seen ${S(c)} times, so it is paired.`, pic(null, S(v), c === 1), [['c', c]]);
      if (c === 1) {
        answer = v;
        t.emit('found', 9, `answer = ${S(v)}.`, pic(null, S(v), true), [['answer', answer]]);
      }
    }
    t.emit('return', 12, `The value with no partner is ${S(answer)}.`, pic(null, null, null), [['answer', answer]]);
    return answer;
  },
};

export const singleNumber: AlgorithmDef<In, number> = {
  id: 'single-number',
  title: 'Single Number I',
  source: tufCredit(63, 'Single Number - I', 247, [tufPage('single-number---i', 'Single Number - I'), leetcode('single-number', 136, 'Single Number')]),
  family: 'bits',
  catalogueIds: ['t0063'],
  optimalName: 'XOR every value together',
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Every value twice except one, in any order. 0 to 255, up to 15 numbers.' }],
  limits: '1–15 numbers from 0 to 255; every value appears exactly twice except one, which appears once.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 15, lo: 0, hi: 255 });
    if (!nums.ok) return nums;
    const count = new Map<number, number>();
    for (const v of nums.input) count.set(v, (count.get(v) ?? 0) + 1);
    const singles = [...count].filter(([, c]) => c === 1);
    const odd = [...count].find(([, c]) => c > 2);
    if (odd !== undefined) return err('nums', `${String(odd[0])} appears ${String(odd[1])} times; each value may appear at most twice.`);
    if (singles.length !== 1) return err('nums', singles.length === 0 ? 'Every value appears twice; exactly one should appear once.' : `${String(singles.length)} values appear once (${singles.map(([v]) => String(v)).join(', ')}); exactly one should.`);
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    let x = 0;
    const pic = (rows: Array<{ label: string; value: number }>, hot: number | null): Viz => ({ kind: 'bits', width: 8, rows, hot });
    t.emit('init', 2, 'x starts at 0. XOR with 0 changes nothing, so 0 is the neutral starting value.', pic([{ label: 'x', value: 0 }], 0), [['x', 0]]);
    for (const [k, v] of nums.entries()) {
      t.emit('next', 3, `Value ${String(k + 1)} of ${String(nums.length)}: ${String(v)}.`, pic([{ label: 'x', value: x }, { label: 'v', value: v }], 1), [['x', x], ['v', v]]);
      const before = x;
      x ^= v;
      t.emit('xor', 4, `x ^ v: each bit of the result is 1 exactly where x and v differ. ${String(before)} ^ ${String(v)} = ${String(x)}.`, pic([{ label: 'x (before)', value: before }, { label: 'v', value: v }, { label: 'x ^ v', value: x }], 2), [['x', x], ['v', v]]);
    }
    t.emit('done', 6, `Every value that appeared twice cancelled itself out (a ^ a = 0). What is left is the one that appeared once: ${String(x)}.`, pic([{ label: 'x', value: x }], 0), [['x', x]]);
    return x;
  },
  oracle({ nums }) {
    // Count every value and return the one seen once.
    const count = new Map<number, number>();
    for (const v of nums) count.set(v, (count.get(v) ?? 0) + 1);
    for (const [v, c] of count) if (c === 1) return v;
    return -1;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [5, 7],
  notes: [
    { line: 1, what: 'Declares the function and takes the list.', why: 'Every value appears twice except one; that one is the answer.', how: '`nums` is only read.', choice: 'The input promise (pairs plus one) is what makes the XOR trick valid; Odyssey checks it before running.', when: 'Problems with a "everything is paired except" guarantee.' },
    { line: 2, what: 'Starts the running XOR at 0.', why: '0 ^ v = v, so 0 does not disturb the result.', how: 'One integer of state.', choice: 'Starting at 0 rather than at nums[0], so an empty loop body would still be correct.', when: 'Initialising any fold: 0 for sum and XOR, 1 for product.' },
    { line: 3, what: 'Visits every value once.', why: 'Each value must be folded into x.', how: 'Order does not matter: XOR is commutative and associative.', choice: 'One pass with no extra memory, versus a hash map of counts (O(n) memory) or sorting (O(n log n)).', when: 'Single-pass aggregation.' },
    { line: 4, what: 'Folds the value into x with exclusive-or.', why: 'a ^ a = 0 and a ^ 0 = a, so each pair cancels and the single value survives.', how: 'Bit by bit: the result bit is 1 where exactly one input bit is 1.', choice: 'XOR instead of counting; addition would also cancel pairs only if you knew the sum of the distinct values twice, which needs a set.', when: 'Finding the odd one out, toggling flags, swap tricks, parity checks.' },
    { line: 6, what: 'Returns what is left.', why: 'All paired values cancelled to 0, leaving the unpaired one.', how: 'A single number.', choice: 'No final check is needed because the input promise guarantees exactly one single value.', when: 'The end of a fold.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n values with one XOR each, and a single integer of state regardless of n.' },
  teaching: {
    statement: 'In a list of whole numbers, every value appears exactly twice except one, which appears once. Find that one value, ideally with constant extra memory.',
    inputFormat: 'A list of non-negative whole numbers satisfying the pairing promise.',
    outputFormat: 'The value that appears once.',
    intuition: 'XOR is "difference": x ^ x is 0 and x ^ 0 is x, and the order of XORs does not matter. XOR everything and the pairs vanish.',
    bruteForce: 'For every value, scan the whole list and count its copies; the one counted once is the answer (O(n²) time, O(1) memory). A hash map of counts brings it to O(n) time but O(n) memory. Odyssey uses the map to check the run.',
    optimal: 'XOR all values together. O(n) time, O(1) memory.',
    edgeCases: ['A single value: it is the answer.', 'The single value is 0: XOR of everything is 0, which is correct.', 'Pairs need not be next to each other.'],
    mistakes: ['Using the trick when values can appear three times, where it fails.', 'Confusing `^` (XOR) with exponentiation.', 'Sorting first — correct but slower and unnecessary.'],
    hints: ['What is v ^ v, for any value v?', 'Does the order you XOR values in change the result?', 'What happens to every value that appears twice?'],
    interview: 'State the two XOR identities and commutativity, then mention the follow-ups: two single values (split by a set bit) and "every value thrice" (count bits mod 3).',
  },
  examples: [
    { name: 'Five values', raw: { nums: '6, 3, 9, 6, 3' }, why: 'The 6s and 3s cancel; 9 remains.' },
    { name: 'One value', raw: { nums: '7' }, why: '0 ^ 7 = 7: the only value is the answer.' },
    { name: 'The single value is 0', raw: { nums: '5, 0, 5' }, why: 'Everything cancels to 0, which is the answer.' },
  ],
  generate(rand) {
    const pairs = randInt(rand, 0, 7);
    const used = new Set<number>();
    const pick = () => {
      let v = randInt(rand, 0, 255);
      while (used.has(v)) v = (v + 1) % 256;
      used.add(v);
      return v;
    };
    const nums = [pick()];
    for (let k = 0; k < pairs; k++) {
      const v = pick();
      nums.push(v, v);
    }
    for (let k = nums.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [nums[k], nums[j]] = [nums[j] ?? 0, nums[k] ?? 0];
    }
    return { nums: nums.join(', ') };
  },
};
