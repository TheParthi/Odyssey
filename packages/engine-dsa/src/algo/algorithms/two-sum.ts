import { intList, intValue, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { arrayViz } from '../viz.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}
type Out = number[];

const listing = `function solve({ nums, target }) {
  const seen = new Map();
  for (let j = 0; j < nums.length; j++) {
    const need = target - nums[j];
    if (seen.has(need)) {
      return [seen.get(need), j];
    }
    if (!seen.has(nums[j])) {
      seen.set(nums[j], j);
    }
  }
  return [];
}`;

const brute: Approach<In, Out> = {
  key: 'brute',
  name: 'Check every pair',
  idea: 'For each position j, try every earlier position i and test whether the two numbers add up to the target. The first hit has the smallest second index, as the answer requires. Needs no memory, but about n² / 2 sums.',
  listing: `function solve({ nums, target }) {
  for (let j = 1; j < nums.length; j++) {
    for (let i = 0; i < j; i++) {
      if (nums[i] + nums[j] === target) {
        return [i, j];
      }
    }
  }
  return [];
}`,
  syntaxLines: [6, 7, 8, 10],
  notes: [
    N(1, 'Declares solve, which returns the positions of two numbers adding up to target.', 'The playground and the tests call solve with the list and the target.', 'The input object is destructured so both inputs can be used by name.', 'Returning positions, not values, matches what the task asks for.', 'Any search over pairs of elements.'),
    N(2, 'Chooses the second position j, from 1 upwards.', 'Trying second positions in increasing order makes the first hit the one with the smallest j.', 'j starts at 1 because position 0 has nothing before it to pair with.', 'Making i the outer loop finds a valid pair too, but not always the one the answer asks for.', 'Enumerating pairs in a chosen order.'),
    N(3, 'Chooses the first position i, before j.', 'i < j means each pair is tried once and a number never pairs with itself.', 'i runs from 0 up to j − 1.', 'The optimal approach replaces this whole loop by one map lookup.', 'Enumerating pairs of different positions.'),
    N(4, 'Checks whether the two numbers add up to target.', 'That is exactly the condition the answer must satisfy.', 'One addition and one comparison.', 'Computing target − nums[j] once and comparing with nums[i] is the same test.', 'Testing a candidate pair against the goal.'),
    N(5, 'Returns the pair of positions [i, j].', 'Because j only grows and i grows inside it, this is the pair with the smallest j, then smallest i.', 'Returning ends both loops at once.', 'Collecting every pair would be needed only if the task asked for all of them.', 'Search problems where the first answer is enough.'),
    N(9, 'Returns an empty list when no pair adds up to target.', 'Every pair has been tried and none matched.', 'Reached only after both loops finish without returning.', 'An empty list rather than null lets the caller just check the length.', 'Searches that can legitimately find nothing.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to n(n − 1) / 2 pairs are summed; only the two loop counters are stored.' },
  run({ nums, target }, t) {
    const S = String;
    for (let j = 1; j < nums.length; j++) {
      t.emit('j', 2, `j = ${S(j)}: try ${S(nums[j])} as the second number of the pair.`, arrayViz(nums, { marks: { j }, highlight: [j] }), [['j', j]]);
      for (let i = 0; i < j; i++) {
        t.emit('i', 3, `i = ${S(i)}: pair it with ${S(nums[i])}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j]]);
        const x = nums[i] ?? 0;
        const y = nums[j] ?? 0;
        const hit = x + y === target;
        t.emit('sum', 4, hit ? `${S(x)} + ${S(y)} = ${S(target)}: the target.` : `${S(x)} + ${S(y)} = ${S(x + y)}, not ${S(target)}.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j] }), [['i', i], ['j', j]]);
        if (hit) {
          t.emit('found', 5, `Return [${S(i)}, ${S(j)}] after trying pairs up to this one.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], settled: [i, j] }), [['answer', [i, j]]]);
          return [i, j];
        }
      }
    }
    t.emit('none', 9, `No two numbers add up to ${S(target)}: return [].`, arrayViz(nums), [['answer', []]]);
    return [];
  },
};

export const twoSum: AlgorithmDef<In, Out> = {
  id: 'two-sum',
  title: 'Two Sum',
  source: credit(2, 'Two Sum', 111, 'two-sum'),
  family: 'hashing',
  catalogueIds: ['t0002'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers, separated by commas. Up to 12.' },
    { name: 'target', label: 'Target', hint: 'The sum two of them should make.' },
  ],
  limits: '1–12 numbers, each from -99 to 99; target from -200 to 200.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', -200, 200);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  optimalName: 'One pass with a value-to-index map',
  approaches: [brute],
  run({ nums, target }, t) {
    const seen = new Map<number, number>();
    const pic = (j: number | null, hot: string | null, found: boolean | null, hl: number[] = []): Viz => ({
      kind: 'hash',
      values: nums,
      marks: j === null ? {} : { j },
      highlight: hl,
      table: [...seen].map(([k, v]) => ({ key: String(k), value: String(v) })),
      hot,
      found,
    });
    t.emit('start', 2, `An empty map: nothing has been seen yet. It will map a value to the first index it appeared at.`, pic(null, null, null));
    for (let j = 0; j < nums.length; j++) {
      const x = nums[j] ?? 0;
      t.emit('visit', 3, `j = ${String(j)}: look at nums[${String(j)}] = ${String(x)}. The map holds only indices before ${String(j)}.`, pic(j, null, null, [j]), [['j', j]]);
      const need = target - x;
      t.emit('need', 4, `nums[${String(j)}] is ${String(x)}, so its partner would have to be ${String(target)} − ${String(x)} = ${String(need)}.`, pic(j, String(need), null, [j]), [['j', j], ['need', need]]);
      if (seen.has(need)) {
        const i = seen.get(need) ?? -1;
        t.emit('found', 6, `${String(need)} is in the map, at index ${String(i)}. nums[${String(i)}] + nums[${String(j)}] = ${String(need)} + ${String(x)} = ${String(target)}. Done after looking at ${String(j + 1)} of ${String(nums.length)} numbers.`, pic(j, String(need), true, [i, j]), [['j', j], ['need', need]]);
        return [i, j];
      }
      t.emit('miss', 5, `${String(need)} is not in the map, so no number before index ${String(j)} pairs with ${String(x)}.`, pic(j, String(need), false, [j]), [['j', j], ['need', need]]);
      if (!seen.has(x)) {
        seen.set(x, j);
        t.emit('store', 9, `Remember ${String(x)} → ${String(j)}, so a later number that needs ${String(x)} finds it in one lookup.`, pic(j, String(x), null, [j]), [['j', j]]);
      } else {
        t.emit('keep', 8, `${String(x)} is already in the map at an earlier index. Keeping the earlier one is what makes the answer the leftmost pair.`, pic(j, String(x), null, [j]), [['j', j]]);
      }
    }
    t.emit('none', 12, `Every number was checked and none found its partner, so no two numbers sum to ${String(target)}.`, pic(null, null, null));
    return [];
  },
  oracle({ nums, target }) {
    // Every matching pair, then the one with the smallest second index (ties: smallest first).
    let best: number[] = [];
    nums.forEach((x, i) => {
      nums.forEach((y, j) => {
        if (i >= j || x + y !== target) return;
        const [bi, bj] = best;
        if (bj === undefined || j < bj || (j === bj && i < (bi ?? 0))) best = [i, j];
      });
    });
    return best;
  },
  format: (o) => (o.length === 0 ? '[] — no pair' : `[${o.join(', ')}]`),
  listing,
  syntaxLines: [7, 10, 11, 13],
  notes: [
    { line: 1, what: 'Declares the function and unpacks the two inputs.', why: 'The playground calls `solve` with an object, so naming the fields keeps the body readable.', how: '`nums` is the array, `target` the sum wanted; nothing is copied.', choice: 'Destructuring the argument rather than reading `input.nums` each time — same behaviour, fewer characters on every line below.', when: 'Any function with more than one named input.' },
    { line: 2, what: 'Creates an empty map from a value to the index where it was first seen.', why: 'The whole speed-up comes from answering "have I seen this value before?" in one step instead of a scan.', how: 'A JavaScript `Map` hashes the key, so `has`, `get` and `set` take constant time on average.', choice: 'A `Map` rather than a plain object: object keys become strings, so `-1` and `"-1"` collide and inherited keys like `constructor` can surprise you. Sorting plus two pointers is the other option — O(n log n) and it loses the original indices unless you carry them.', when: 'Whenever you need "the earlier element that completes this one": pair sums, duplicates, complements.' },
    { line: 3, what: 'Visits every position once, left to right.', why: 'Each number gets one chance to find a partner among the numbers before it.', how: '`j` runs from 0 to the last index; the map only ever holds indices smaller than `j`.', choice: 'One pass rather than two (fill the map, then search it): a single pass cannot pair a number with itself, because its own index is not in the map yet.', when: 'Streaming data, where each item must be answered as it arrives.' },
    { line: 4, what: 'Works out the one value that would complete the pair.', why: 'Instead of trying every partner, ask for the exact one you need.', how: 'If `nums[j] + x = target` then `x = target - nums[j]`.', choice: 'Computing the complement turns an O(n) search per element into an O(1) lookup — the step that makes the whole solution linear.', when: 'Any "find a partner that satisfies an equation" problem.' },
    { line: 5, what: 'Asks the map whether that complement has already appeared.', why: 'If it has, the pair is found and nothing more needs to be read.', how: 'One hash lookup. It only searches earlier indices, because later ones have not been added.', choice: '`has` then `get` reads clearly; `get` alone with an `undefined` check is one lookup instead of two, at the cost of having to remember that a stored index can be 0, which is falsy.', when: 'Membership tests where the answer decides whether to stop.' },
    { line: 6, what: 'Returns the two indices: the earlier one from the map, then the current one.', why: 'The problem asks for positions, not values.', how: 'Ends the function immediately; the rest of the array is never read.', choice: 'Returning on the first pair found — the smallest second index — rather than collecting all pairs, which this problem does not ask for.', when: 'Search problems where the first answer is enough.' },
    { line: 8, what: 'Stores the current value only if it is not stored already.', why: 'Keeping the first index makes the answer the leftmost pair, which is what the expected output uses.', how: 'With `[3, 3]` and target 6, index 0 is kept, so the answer is `[0, 1]`.', choice: 'Overwriting would also find *a* pair, but with the latest earlier index — a different, equally valid answer, which would disagree with the checker here.', when: 'Whenever ties must be broken deterministically.' },
    { line: 9, what: 'Records value → index.', why: 'So a later number that needs this value finds it in one lookup.', how: 'Adds one entry; the map grows by at most one per element.', choice: 'Storing the index rather than a count, because the output is a position.', when: 'Building an index of what has been seen as you scan.' },
    { line: 12, what: 'Returns an empty array when no pair exists.', why: 'A function must always answer; "no pair" is a real answer, not an error.', how: 'Reached only after every number failed to find its partner.', choice: 'An empty array rather than `null` or `[-1, -1]`, so the caller can check `.length` without a special case.', when: 'Searches that can legitimately find nothing.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One loop over n numbers; inside it, map lookups and inserts are constant time on average. The map holds at most n entries.' },
  teaching: {
    statement: 'Given a list of whole numbers and a target, find two different positions whose numbers add up to the target, and report those positions. If several pairs work, report the one whose second position is smallest, and among those the smallest first position. If none works, report that there is none.',
    inputFormat: 'A list of whole numbers and one whole-number target.',
    outputFormat: 'Two indices `[i, j]` with i < j, or `[]` when no pair exists.',
    intuition: 'For each number you already know exactly what its partner must be: the target minus it. The only question is whether that partner has appeared earlier — and a map answers that instantly.',
    bruteForce: 'Try every pair (i, j) with i < j and check the sum: n(n−1)/2 checks, O(n²) time, no extra memory.',
    optimal: 'One pass with a value → index map: for each number, look up its complement among the numbers already seen; if absent, remember this number. O(n) time, O(n) memory.',
    edgeCases: ['No pair exists → `[]`.', 'The same value twice, e.g. `[3, 3]` with target 6 → `[0, 1]`.', 'A number cannot pair with itself: `[3]` with target 6 → `[]`.', 'Negative numbers and a negative target work unchanged.'],
    mistakes: ['Filling the map first and then searching it, which lets a number pair with itself.', 'Returning values instead of indices.', 'Testing `if (seen.get(need))` — index 0 is falsy, so a pair involving the first element is missed.'],
    hints: ['For a given number, which exact value would complete the pair?', 'How could you know, in one step, whether that value appeared earlier?', 'Look the complement up before you store the current number. Why does the order matter?'],
    interview: 'State the O(n²) pair check first, then the trade: spend O(n) memory to make each lookup O(1). Mention the self-pairing trap and how look-up-before-insert avoids it.',
  },
  examples: [
    { name: 'Pair in the middle', raw: { nums: '6, 13, 3, 8', target: '9' }, why: 'The common case: the partner appears earlier.' },
    { name: 'Same value twice', raw: { nums: '5, 5', target: '10' }, why: 'A value pairs with an earlier copy of itself, never with itself.' },
    { name: 'Repeated value, kept at its first index', raw: { nums: '4, 4, 1', target: '5' }, why: 'The second 4 is not stored again, so the answer pairs 1 with the first 4: [0, 2].' },
    { name: 'No pair', raw: { nums: '1, 2, 4', target: '10' }, why: 'Every number is checked and stored; the answer is empty.' },
    { name: 'Negatives', raw: { nums: '-3, 4, 3, 90', target: '0' }, why: 'The complement of −3 is 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const nums = Array.from({ length: n }, () => randInt(rand, -20, 20));
    return { nums: nums.join(', '), target: String(randInt(rand, -30, 30)) };
  },
};
