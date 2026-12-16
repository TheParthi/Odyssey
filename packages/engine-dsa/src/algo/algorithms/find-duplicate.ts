import { err, intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly nums: number[];
}

const bruteListing = `function solve({ nums }) {
  const s = [...nums].sort((a, b) => a - b);
  let i = 1;
  while (s[i] !== s[i - 1]) i++;
  return s[i];
}`;

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Sort a copy, then compare neighbours',
  idea: 'After sorting, equal values sit next to each other, so the first neighbouring pair that matches is the duplicate. Simple, but sorting costs O(n log n) and the copy costs O(n) memory (sorting in place would break the rule that the list stays unchanged).',
  listing: bruteListing,
  syntaxLines: [6],
  notes: [
    N(1, 'Declares the function; n + 1 values from 1 to n with one value repeated.', 'The playground and the tests call solve with the parsed list.', 'The list itself is never changed; the work happens on a copy.', 'Sorting is the first idea most people reach for, so it is the baseline.', 'Any duplicate search where speed is not critical.'),
    N(2, 'Makes a sorted copy of the list.', 'In sorted order every copy of a value is next to the others.', 'Spread into a new array, then sort with a numeric comparator.', 'Sorting nums itself saves memory but changes the input, which the task forbids.', 'Grouping equal values together.'),
    N(3, 'Starts at the second position of the sorted copy.', 'Each position is compared with the one just before it.', 'i = 1, so s[i − 1] is the first element.', 'Starting at 0 would compare against a position that does not exist.', 'Comparing each element with its left neighbour.'),
    N(4, 'Walks right until two neighbours are equal.', 'The first equal pair in sorted order must be the repeated value.', 'The loop stops as soon as s[i] equals s[i − 1]; a duplicate always exists, so it stops in range.', 'A for loop with a break says the same thing in more lines.', 'Scanning for the first adjacent match.'),
    N(5, 'Returns the value at the matching pair.', 'It appears at least twice, so it is the duplicate.', 's[i] and s[i − 1] are equal; either one is the answer.', 'Returning the index would answer a different question.', 'The end of a sorted-neighbours scan.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the copy dominates at O(n log n); the scan afterwards is O(n) and the copy holds n + 1 numbers.' },
  run({ nums }, t) {
    const s = [...nums].sort((a, b) => a - b);
    t.emit('sort', 2, `Sorted copy: [${s.join(', ')}]. Equal values are now side by side.`, arrayViz(s), [['s', s]]);
    let i = 1;
    t.emit('i', 3, 'Start at index 1 and compare it with index 0.', arrayViz(s, { marks: { i }, highlight: [0, 1] }), [['i', i]]);
    for (;;) {
      const differ = s[i] !== s[i - 1];
      t.emit('cmp', 4, differ ? `${String(s[i - 1])} and ${String(s[i])} differ: move right.` : `${String(s[i - 1])} and ${String(s[i])} are equal: found it.`, arrayViz(s, { marks: { i }, highlight: [i - 1, i] }), [['i', i]]);
      if (!differ) break;
      i++;
    }
    const ans = s[i] ?? 0;
    t.emit('done', 5, `${String(ans)} sits next to a copy of itself, so it is the duplicate.`, arrayViz(s, { marks: { i }, highlight: [i - 1, i], settled: [i - 1, i] }), [['answer', ans]]);
    return ans;
  },
};

const betterListing = `function solve({ nums }) {
  const seen = new Array(nums.length).fill(false);
  let i = 0;
  while (!seen[nums[i]]) {
    seen[nums[i]] = true;
    i++;
  }
  return nums[i];
}`;

const better: Approach<In, number> = {
  key: 'better',
  name: 'Mark each value as seen',
  idea: 'Values run from 1 to n, so an array of n + 1 flags can record which values have appeared. The first value whose flag is already set is the duplicate. One pass, O(n) time, but O(n) extra memory, which the optimal method avoids.',
  listing: betterListing,
  syntaxLines: [7, 9],
  notes: [
    N(1, 'Declares the function; n + 1 values from 1 to n with one value repeated.', 'The playground and the tests call solve with the parsed list.', 'The list is only read; a separate flag array does the remembering.', 'Trading memory for speed: one pass instead of a sort.', 'Duplicate detection when O(n) extra memory is allowed.'),
    N(2, 'Creates one "seen" flag per possible value.', 'Values are 1 to n, so indices 0 to n cover them all (index 0 stays unused).', 'An array of n + 1 false values.', 'A Set works for any values; a plain array is enough because the range is small.', 'Counting or marking over a known small range.'),
    N(3, 'Starts reading at the first position.', 'Values are checked in list order.', 'i = 0 points at nums[0].', 'A for-of loop with an early return is the same idea.', 'Scanning a list from the start.'),
    N(4, 'Keeps going while the current value has not been seen.', 'The first value met a second time is the duplicate.', 'Reads the flag at index nums[i]; the loop stops when it is already true.', 'The loop always stops, because some value must repeat.', 'Finding the first repeat in one pass.'),
    N(5, 'Marks the current value as seen.', 'A later copy of it will find this flag set.', 'Sets the flag at index nums[i] to true.', 'Counting occurrences would also work, but a yes/no flag is enough.', 'Recording membership.'),
    N(6, 'Moves to the next position.', 'The current value was new, so the search continues.', 'i++ advances by one.', 'Nothing is skipped: every value is read once at most.', 'The step of a linear scan.'),
    N(8, 'Returns the value whose flag was already set.', 'It has now been met twice, so it is the duplicate.', 'nums[i] is the value at the stopping position.', 'Returning i would give the position of the second copy instead.', 'The end of a first-repeat search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each position is read at most once with an O(1) flag check, but the flag array holds n + 1 entries.' },
  run({ nums }, t) {
    const seen: number[] = [];
    const pic = (i: number | null) => arrayViz(nums, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i], settled: nums.flatMap((v, k) => (seen.includes(v) && nums.indexOf(v) === k ? [k] : [])) });
    t.emit('flags', 2, `${String(nums.length)} flags, one per possible value, all unset.`, pic(null), [['seen', seen]]);
    let i = 0;
    t.emit('i', 3, 'Start reading at index 0.', pic(i), [['i', i], ['seen', seen]]);
    for (;;) {
      const v = nums[i] ?? 0;
      const fresh = !seen.includes(v);
      t.emit('test', 4, fresh ? `${String(v)} has not been seen yet: mark it.` : `${String(v)} was already seen: this is the repeat.`, pic(i), [['i', i], ['seen', seen]]);
      if (!fresh) break;
      seen.push(v);
      t.emit('mark', 5, `Flag ${String(v)} is now set.`, pic(i), [['i', i], ['seen', seen]]);
      i++;
      t.emit('next', 6, `Move on to index ${String(i)}.`, pic(i), [['i', i], ['seen', seen]]);
    }
    const ans = nums[i] ?? 0;
    t.emit('done', 8, `${String(ans)} was met twice, so it is the duplicate.`, pic(i), [['answer', ans]]);
    return ans;
  },
};

const listing = `function solve({ nums }) {
  let slow = nums[0];
  let fast = nums[0];
  do {
    slow = nums[slow];
    fast = nums[nums[fast]];
  } while (slow !== fast);
  slow = nums[0];
  while (slow !== fast) {
    slow = nums[slow];
    fast = nums[fast];
  }
  return slow;
}`;

export const findDuplicate: AlgorithmDef<In, number> = {
  id: 'find-duplicate',
  title: 'Find the duplicate number (cycle detection)',
  source: tufCredit(59, 'Find the Duplicate Number', null, [tufPage('find-the-duplicate-number', 'Find the Duplicate Number'), leetcode('find-the-duplicate-number', 287, 'Find the Duplicate Number')]),
  family: 'two-pointer',
  catalogueIds: ['t0059'],
  optimalName: "Floyd's tortoise and hare on the index graph",
  approaches: [brute, better],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'n + 1 numbers, each from 1 to n; exactly one value repeats. Up to 13.' }],
  limits: '2–13 numbers; with n + 1 numbers each is from 1 to n, and exactly one value appears more than once.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 2, max: 13, lo: 1, hi: 12 });
    if (!nums.ok) return nums;
    const n = nums.input.length - 1;
    const over = nums.input.find((v) => v > n);
    if (over !== undefined) return err('nums', `With ${String(n + 1)} numbers every value must be from 1 to ${String(n)}; ${String(over)} is not.`);
    const counts = new Map<number, number>();
    for (const v of nums.input) counts.set(v, (counts.get(v) ?? 0) + 1);
    const dups = [...counts].filter(([, c]) => c > 1).length;
    if (dups !== 1) return err('nums', `Exactly one value may repeat; ${String(dups)} values repeat here.`);
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    let slow = nums[0] ?? 0;
    let fast = nums[0] ?? 0;
    const pic = (hl: number[] = []) => arrayViz(nums, { marks: slow === fast ? { 'slow=fast': slow } : { slow, fast }, highlight: hl });
    t.emit('slow', 2, `Read each value as a pointer to an index. slow starts at nums[0] = ${String(slow)}.`, arrayViz(nums, { marks: { slow }, highlight: [0] }), [['slow', slow]]);
    t.emit('fast', 3, `fast also starts at ${String(fast)}.`.concat(' It will move two steps per turn.'), pic([0]), [['slow', slow], ['fast', fast]]);
    let first = true;
    while (first || slow !== fast) {
      first = false;
      t.emit('turn', 4, 'Phase 1: move both pointers until they meet inside the cycle.', pic(), [['slow', slow], ['fast', fast]]);
      slow = nums[slow] ?? 0;
      t.emit('slow', 5, `slow takes one step: slow = ${String(slow)}.`, pic([slow]), [['slow', slow], ['fast', fast]]);
      fast = nums[nums[fast] ?? 0] ?? 0;
      t.emit('fast', 6, `fast takes two steps: fast = ${String(fast)}.`, pic([fast]), [['slow', slow], ['fast', fast]]);
      t.emit('meet?', 7, slow === fast ? `They meet at ${String(slow)}: there is a cycle, and the meeting point is inside it.` : `${String(slow)} ≠ ${String(fast)}: keep going.`, pic([slow, fast]), [['slow', slow], ['fast', fast]]);
    }
    slow = nums[0] ?? 0;
    t.emit('reset', 8, `Phase 2: slow goes back to the start (${String(slow)}); fast stays at the meeting point.`, pic([slow]), [['slow', slow], ['fast', fast]]);
    for (;;) {
      const go = slow !== fast;
      t.emit('check', 9, go ? `${String(slow)} ≠ ${String(fast)}: step both by one.` : `Both are at ${String(slow)}: that is where the cycle begins.`, pic([slow, fast]), [['slow', slow], ['fast', fast]]);
      if (!go) break;
      slow = nums[slow] ?? 0;
      t.emit('slow1', 10, `slow = ${String(slow)}.`.concat(' One step.'), pic([slow]), [['slow', slow], ['fast', fast]]);
      fast = nums[fast] ?? 0;
      t.emit('fast1', 11, `fast = ${String(fast)}.`.concat(' Also one step now.'), pic([fast]), [['slow', slow], ['fast', fast]]);
    }
    t.emit('done', 13, `The cycle's entrance, ${String(slow)}, is the value two different indices point to — the duplicate.`, pic([slow]), [['slow', slow]]);
    return slow;
  },
  oracle({ nums }) {
    const seen = new Set<number>();
    for (const v of nums) {
      if (seen.has(v)) return v;
      seen.add(v);
    }
    return -1;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [12, 14],
  notes: [
    { line: 1, what: 'Declares the function; n + 1 values, each from 1 to n, one repeated.', why: 'By the pigeonhole principle some value must repeat; the task is to find it.', how: 'The array is only read — the usual rules forbid changing it or using O(n) memory.', choice: 'A Set finds it in O(n) memory (the oracle); sorting changes the array.', when: 'Duplicate detection under strict memory limits.' },
    { line: 2, what: 'Starts the slow pointer one hop from index 0.', why: 'Treat i → nums[i] as a linked list; index 0 is never a target, so it is the head.', how: 'slow = nums[0], one hop from index 0.', choice: 'Starting both at index 0 and hopping first is equivalent.', when: 'Viewing an array as a functional graph.' },
    { line: 3, what: 'Starts the fast pointer at the same place.', why: 'Floyd\'s method needs both to start together.', how: 'fast = nums[0], the same starting point.', choice: 'Brent\'s algorithm is an alternative with fewer steps on average.', when: 'Cycle detection in linked structures.' },
    { line: 4, what: 'Begins phase 1, which runs at least once.', why: 'Both pointers start equal, so the meeting test must come after the first move.', how: '`do … while` checks at the bottom.', choice: 'A `while (true)` with a break is equivalent.', when: 'Loops whose condition is true at the start.' },
    { line: 5, what: 'Moves slow one hop.', why: 'The tortoise: the slower of the two walkers.', how: 'slow = nums[slow].', choice: 'One hop versus two guarantees the gap closes by one per turn inside the cycle.', when: 'Tortoise-and-hare.' },
    { line: 6, what: 'Moves fast two hops.', why: 'The hare: it laps slow inside the cycle.', how: 'Two array reads.', choice: 'Any speed difference works; 2 is the simplest.', when: 'Tortoise-and-hare.' },
    { line: 7, what: 'Repeats until the pointers meet.', why: 'A meeting proves a cycle and gives a point inside it.', how: 'Compares the two values.', choice: 'The meeting point is not yet the duplicate — phase 2 finds that.', when: 'Detecting that a cycle exists.' },
    { line: 8, what: 'Sends slow back to the start.', why: 'The distance from the start to the cycle entrance equals the distance from the meeting point to it (modulo the cycle length).', how: 'slow = nums[0], fast unchanged.', choice: 'This is the step most people forget; without it you return the meeting point.', when: 'Finding where a cycle begins.' },
    { line: 9, what: 'Loops until the two meet again.', why: 'They meet exactly at the cycle entrance.', how: 'Both move at the same speed now.', choice: 'Entering at the same speed is what makes the distances line up.', when: 'Phase 2 of Floyd.' },
    { line: 10, what: 'Moves slow one hop.', why: 'Walking from the start towards the entrance.', how: 'slow = nums[slow].', choice: 'Same speed as fast in this phase.', when: 'Phase 2 of Floyd.' },
    { line: 11, what: 'Moves fast one hop.', why: 'Walking from the meeting point towards the entrance.', how: 'fast = nums[fast] — one hop, not two.', choice: 'Two hops here would break the distance argument.', when: 'Phase 2 of Floyd.' },
    { line: 13, what: 'Returns the cycle entrance.', why: 'The entrance has two incoming arrows — two indices holding the same value — so it is the duplicate.', how: 'A single value, the cycle entrance.', choice: 'O(1) memory and the array untouched, which is the point of this method.', when: 'End of cycle-start detection.' },
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Both phases take a number of hops bounded by a small multiple of n; two pointers are the only state, and the array is never modified.' },
  teaching: {
    statement: 'A list has n + 1 whole numbers, each between 1 and n, and exactly one value appears more than once. Find that value without changing the list and using only a constant amount of extra memory.',
    inputFormat: 'n + 1 whole numbers from 1 to n, one value repeated (possibly several times).',
    outputFormat: 'The one value that appears more than once.',
    intuition: 'Read each value as "go to that index". Two indices point to the duplicate, so following the arrows from index 0 runs into a loop whose entrance is the duplicate.',
    bruteForce: 'Compare every pair (O(n²)), sort a copy (O(n log n), O(n) memory) or use a set (O(n) memory).',
    optimal: 'Floyd\'s tortoise and hare on the index graph: O(n) time, O(1) memory, array unchanged.',
    edgeCases: ['The duplicate appears many times.', 'Smallest case: [1, 1].', 'The cycle passes through every index.'],
    mistakes: ['Returning the meeting point of phase 1.', 'Moving fast two steps in phase 2.', 'Starting phase 2 at index 0 instead of nums[0] when phase 1 started at nums[0].'],
    hints: ['If you treat nums[i] as a pointer, what structure do you get?', 'Why must that structure contain a cycle, and where does it start?'],
    interview: 'Explain the graph view first, then the two phases and why the distances match.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '5, 2, 6, 4, 1, 3, 4' }, why: 'Seven numbers from 1 to 6; the duplicate is 4.' },
    { name: 'Repeated many times', raw: { nums: '2, 4, 2, 2, 1' }, why: 'Only one value repeats, but it appears three times and 3 is missing.' },
    { name: 'Smallest', raw: { nums: '1, 1' }, why: 'n = 1: the loop is 1 → 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const d = randInt(rand, 1, n);
    const c = randInt(rand, 2, Math.min(n + 1, 4));
    const others = Array.from({ length: n }, (_, k) => k + 1).filter((v) => v !== d);
    for (let k = others.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [others[k], others[j]] = [others[j] ?? 0, others[k] ?? 0];
    }
    const vals = [...Array<number>(c).fill(d), ...others.slice(0, n + 1 - c)];
    for (let k = vals.length - 1; k > 0; k--) {
      const j = randInt(rand, 0, k);
      [vals[k], vals[j]] = [vals[j] ?? 0, vals[k] ?? 0];
    }
    return { nums: vals.join(', ') };
  },
};
