import { intList, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../types.js';
import { arrayViz } from '../viz.js';
import { N } from './maths/kit.js';
import { tufCredit, tufPage } from './sources.js';

/**
 * Odyssey sheet position 179, "Subsets I": the sum of every subset of a list (subset sums).
 * Listing the subsets themselves is the separate "Power set" problem (position 170).
 */

const S = String;

interface In {
  readonly nums: number[];
}

/** The live call tree for the `calls` picture (same shape as the one in recursion/recursion-medium-1.ts). */
interface CallNode {
  id: number;
  parent: number | null;
  label: string;
  note: string;
  state: 'active' | 'returned';
}

class Calls {
  readonly tree: CallNode[] = [];
  readonly frames: string[] = [];
  current: number | null = null;
  constructor(private readonly results: () => string[]) {}
  open(parent: number | null, label: string, note: string, frame: string): number {
    const id = this.tree.length;
    this.tree.push({ id, parent, label, note, state: 'active' });
    this.frames.push(frame);
    this.current = id;
    return id;
  }
  close(id: number, parent: number | null): void {
    this.frames.pop();
    const node = this.tree[id];
    if (node !== undefined) node.state = 'returned';
    this.current = parent;
  }
  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.tree, current: this.current, results: this.results() };
  }
}

const byValue = (a: number, b: number) => a - b;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Bit mask over every subset, summing each from scratch',
  idea: 'Every number from 0 to 2ⁿ − 1 is a row of n in/out bits; bit k says whether nums[k] is in. For each mask, walk all n bits and add up the chosen numbers. Each subset is summed from nothing, so the work is n steps per subset: O(n · 2ⁿ).',
  listing: `function solve({ nums }) {
  const out = [];
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    let sum = 0;
    for (let k = 0; k < nums.length; k++) {
      if (mask & (1 << k)) {
        sum += nums[k];
      }
    }
    out.push(sum);
  }
  out.sort((a, b) => a - b);
  return out;
}`,
  syntaxLines: [8, 9, 11, 14],
  notes: [
    N(1, 'Declares solve, which returns the sum of every subset of the numbers.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input object is destructured so nums can be used by name.', 'A plain function keeps the idea visible; nothing else is needed here.', 'Any enumeration over the subsets of a small list.'),
    N(2, 'Starts the list of subset sums, empty for now.', 'Each mask below contributes exactly one sum to this list.', 'An array literal that grows with push.', 'Only a count would need no list, but the task asks for every sum.', 'Collecting the results of an enumeration.'),
    N(3, 'Runs mask through every number from 0 to 2ⁿ − 1.', 'Each such number is one pattern of in/out choices, so each subset comes up exactly once.', '1 << nums.length is 2ⁿ, and the loop stops just below it.', 'The take/skip recursion visits the same 2ⁿ patterns as a tree instead.', 'Enumerating subsets with a bit mask.'),
    N(4, 'Starts this subset’s sum at zero.', 'Nothing has been added yet; the empty subset really does sum to 0.', 'A let, because the inner loop adds to it.', 'Reusing the sum of a smaller mask would save work; that is the optimal idea.', 'Seeding a running total for each candidate.'),
    N(5, 'Visits every position k of the list.', 'Bit k of mask belongs to nums[k], so every bit must be read.', 'A counting loop from 0 to n − 1.', 'Peeling bits off with mask >> 1 works too and stops early on small masks.', 'Reading the bits of a number one by one.'),
    N(6, 'Tests whether bit k of mask is switched on.', 'An on bit means nums[k] belongs to this subset.', 'mask & (1 << k) is non-zero exactly when bit k is set.', 'Math.floor(mask / 2^k) % 2 says the same with more arithmetic.', 'Bit tests in flags, permissions and subset masks.'),
    N(7, 'Adds nums[k] to this subset’s sum.', 'Its bit is on, so its value counts towards this subset.', 'sum += nums[k] adds the value in place.', 'Building the subset as an array first and summing it later costs extra memory.', 'Accumulating the values a mask selects.'),
    N(10, 'Records the finished sum of this subset.', 'Every bit of this mask has been read, so the sum is complete.', 'out.push appends it; equal sums from different subsets are all kept.', 'A Set would drop repeated sums, but every subset must be counted.', 'Recording one result per pattern.'),
    N(12, 'Sorts the sums from smallest to largest.', 'Any order is accepted, and a fixed order makes answers easy to compare.', 'A compare function a − b sorts numbers by value, not as text.', 'Without the compare function, 10 would sort before 9 as text.', 'Putting an unordered result into a canonical order.'),
    N(13, 'Returns all 2ⁿ subset sums.', 'Every mask has been read and summed.', 'A plain return of the sorted list.', 'Nothing else is left to compute after the sort.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(n · 2ⁿ)', space: 'O(1) besides the output', reason: '2ⁿ masks, each read bit by bit in n steps, then a sort of 2ⁿ sums (n · 2ⁿ again); only sum, mask and k are kept besides the answer.' },
  run({ nums }, t) {
    const out: number[] = [];
    const pic = (picked: number[], k: number | null): Viz => arrayViz(nums, { highlight: picked, marks: k === null ? {} : { k } });
    t.emit('init', 2, 'out = []: no subset sums collected yet.', pic([], null), [['out', []]]);
    const total = 1 << nums.length;
    for (let mask = 0; ; mask++) {
      t.emit(
        'mask',
        3,
        mask < total ? `mask = ${S(mask)}, binary ${mask.toString(2).padStart(nums.length, '0')}: one subset to sum.` : `mask = ${S(mask)}: all ${S(total)} masks are summed.`,
        pic([], null),
        [['mask', mask]],
      );
      if (mask >= total) break;
      let sum = 0;
      const picked: number[] = [];
      t.emit('sum', 4, `sum = 0: start the sum for mask ${S(mask)} from nothing.`, pic([], null), [['sum', 0]]);
      for (let k = 0; ; k++) {
        t.emit('k', 5, k < nums.length ? `k = ${S(k)}: look at bit ${S(k)}, which stands for ${S(nums[k])}.` : `k = ${S(k)}: every bit of mask ${S(mask)} is read.`, pic(picked, k < nums.length ? k : null), [['k', k]]);
        if (k >= nums.length) break;
        const on = (mask & (1 << k)) !== 0;
        t.emit('bit', 6, on ? `Bit ${S(k)} is on: ${S(nums[k])} is in this subset.` : `Bit ${S(k)} is off: ${S(nums[k])} is left out.`, pic(picked, k), [['bit', on ? 1 : 0]]);
        if (on) {
          sum += nums[k] ?? 0;
          picked.push(k);
          t.emit('add', 7, `Add ${S(nums[k])}: sum = ${S(sum)}.`, pic(picked, k), [['sum', sum]]);
        }
      }
      out.push(sum);
      t.emit('record', 10, `Record sum ${S(sum)}; ${S(out.length)} sum(s) so far.`, pic(picked, null), [['out', [...out]]]);
    }
    out.sort(byValue);
    t.emit('sort', 12, `Sort the sums: ${out.join(', ')}.`, pic([], null), [['out', [...out]]]);
    t.emit('return', 13, `All ${S(out.length)} subset sums are listed, smallest first.`, pic([], null), [['answer', [...out]]]);
    return out;
  },
};

export const subsets: AlgorithmDef<In, number[]> = {
  id: 'subsets',
  title: 'Subsets I',
  source: tufCredit(7, 'Subsets I', 179, [tufPage('subsets-i', 'Subsets I')]),
  family: 'recursion',
  catalogueIds: ['t0007'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 4 whole numbers from 0 to 20, commas between. Repeats are allowed.' }],
  limits:
    '1–4 numbers, each from 0 to 20; repeats allowed. (The original allows up to 15 numbers up to 10,000; four already make 16 subsets and 31 calls.) Any order of sums is accepted; Odyssey prints them smallest first, keeping repeated sums.',
  parse(raw): Parsed<In> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 4, lo: 0, hi: 20 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Take/skip recursion carrying the running sum',
  approaches: [brute],
  listing: `function solve({ nums }) {
  const out = [];
  function go(i, sum) {
    if (i === nums.length) {
      out.push(sum);
      return;
    }
    go(i + 1, sum + nums[i]);
    go(i + 1, sum);
  }
  go(0, 0);
  out.sort((a, b) => a - b);
  return out;
}`,
  syntaxLines: [7, 10, 14],
  notes: [
    N(1, 'Declares solve, which returns the sum of every subset of the numbers.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input object is destructured so nums can be used by name.', 'A plain function keeps the idea visible; nothing else is needed here.', 'Any enumeration over the subsets of a small list.'),
    N(2, 'Starts the list of subset sums, empty for now.', 'Each leaf of the recursion adds exactly one sum here.', 'An array literal shared by every call of go.', 'Returning lists from each call and joining them works but copies more.', 'Collecting the leaves of a recursion.'),
    N(3, 'Defines go(i, sum): decide about nums[i] onward, with sum already chosen.', 'A subset is one take-or-skip decision per number; sum is the total of the numbers taken so far.', 'A nested function that reads nums and out from solve.', 'Carrying the sum as an argument means no list of picked numbers and no undo step.', 'Recursion over a sequence of choices with a running total.'),
    N(4, 'Checks whether every number has been decided.', 'Then sum is the total of one complete subset.', 'i equals the length once all n decisions are made.', 'Stopping at nums.length − 1 would leave the last number undecided.', 'The base case of a decision recursion.'),
    N(5, 'Records the sum of the finished subset.', 'Each leaf is a different subset, so each one adds its own sum, even if equal to another.', 'A number is a value, so no copy is needed, unlike recording a list.', 'Adding to a Set would merge equal sums, but every subset must be counted.', 'Recording a leaf of the search.'),
    N(6, 'Ends this call and goes back to the caller.', 'Nothing is left to decide on this path of choices.', 'An early return instead of an else around the rest.', 'An else block around lines 8–9 works equally well.', 'Ending a recursion branch.'),
    N(8, 'First choice: take nums[i], adding it to the running sum.', 'Every subset that contains nums[i] is reached down this branch.', 'The new sum is passed as an argument; the caller’s sum stays unchanged.', 'Skipping first and taking second also works; only the order of the leaves changes.', 'The "take it" branch of include/exclude recursion.'),
    N(9, 'Second choice: skip nums[i], keeping the sum as it is.', 'Every subset without nums[i] is reached down this branch.', 'The same sum is passed on; nothing needs undoing because sum was never changed.', 'Two calls per level give 2ⁿ leaves, one per subset, with O(1) work per call.', 'The "leave it" branch of include/exclude recursion.'),
    N(11, 'Starts the recursion at the first number with a sum of 0.', 'Nothing has been decided yet, and nothing has been added.', 'One top-level call, go(0, 0).', 'An explicit stack of (i, sum) pairs would avoid recursion at the cost of clarity.', 'Kicking off a recursive search.'),
    N(12, 'Sorts the sums from smallest to largest.', 'Any order is accepted, and a fixed order makes answers easy to compare.', 'A compare function a − b sorts numbers by value, not as text.', 'Without the compare function, 10 would sort before 9 as text.', 'Putting an unordered result into a canonical order.'),
    N(13, 'Returns all 2ⁿ subset sums.', 'Each leaf of the decision tree recorded one sum.', 'A plain return of the sorted list.', 'Nothing else is left to compute after the sort.', 'The end of an enumeration.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n) besides the output', reason: 'The recursion makes 2ⁿ⁺¹ − 1 calls, each doing O(1) work because the sum is carried down instead of recomputed; the call stack is n + 1 deep. (Sorting the sums for display adds O(n · 2ⁿ), which the task itself does not need.)' },
  run({ nums }, t) {
    const out: number[] = [];
    const calls = new Calls(() => out.map(S));
    t.emit('init', 2, 'out = []: no subset sums collected yet.', calls.pic(), [['out', []]]);
    const go = (i: number, sum: number, parent: number | null): void => {
      const id = calls.open(parent, S(sum), `i = ${S(i)}`, `go(${S(i)}, ${S(sum)})`);
      const vars = [['i', i], ['sum', sum]] as const;
      t.emit('call', 3, `Call go(${S(i)}, ${S(sum)}): ${S(i)} number(s) decided, their chosen total is ${S(sum)}.`, calls.pic(), vars);
      const base = i === nums.length;
      t.emit('base?', 4, base ? `i = ${S(i)} = nums.length: every number is decided.` : `i = ${S(i)} < ${S(nums.length)}: ${S(nums[i])} is still undecided.`, calls.pic(), vars);
      if (base) {
        out.push(sum);
        t.emit('record', 5, `Record sum ${S(sum)}; ${S(out.length)} sum(s) so far.`, calls.pic(), vars);
        calls.close(id, parent);
        t.emit('return', 6, `go(${S(i)}, ${S(sum)}) returns to its caller.`, calls.pic(), vars);
        return;
      }
      const x = nums[i] ?? 0;
      t.emit('take', 8, `Take ${S(x)}: call go(${S(i + 1)}, ${S(sum)} + ${S(x)} = ${S(sum + x)}).`, calls.pic(), vars);
      go(i + 1, sum + x, id);
      calls.current = id;
      t.emit('skip', 9, `Back in go(${S(i)}, ${S(sum)}). Skip ${S(x)}: call go(${S(i + 1)}, ${S(sum)}).`, calls.pic(), vars);
      go(i + 1, sum, id);
      calls.current = id;
      calls.close(id, parent);
      t.emit('done-call', 9, `Both choices for ${S(x)} are explored; go(${S(i)}, ${S(sum)}) returns.`, calls.pic(), vars);
    };
    t.emit('start', 11, 'Start at the first number with nothing added: go(0, 0).', calls.pic(), []);
    go(0, 0, null);
    out.sort(byValue);
    t.emit('sort', 12, `Sort the sums: ${out.join(', ')}.`, calls.pic(), [['out', [...out]]]);
    t.emit('return', 13, `${S(out.length)} subset sums: two choices for each of ${S(nums.length)} number(s).`, calls.pic(), [['answer', [...out]]]);
    return out;
  },
  oracle({ nums }) {
    // Start from the empty subset's sum; each number doubles the list by adding itself to every sum so far.
    let sums = [0];
    for (const x of nums) sums = sums.concat(sums.map((s) => s + x));
    return sums.sort(byValue);
  },
  format: (o) => `${S(o.length)} sums: ${[...o].sort(byValue).join(' ')}`,
  teaching: {
    statement: 'Given a list of whole numbers, find the sum of every one of its subsets — from the empty subset (sum 0) to the whole list — and return all of those sums. Two different subsets can have the same sum; each one still counts. Any order is accepted; Odyssey prints them smallest first.',
    inputFormat: 'A list of 1 to 4 whole numbers from 0 to 20, commas between. The same number may appear more than once.',
    outputFormat: 'How many sums there are (always 2ⁿ), then the sums in ascending order, repeats included.',
    intuition: 'Take the numbers one at a time and decide: take it or skip it. Carry the total of what has been taken down the recursion; when every number is decided, that total is one subset’s sum.',
    bruteForce: 'Count from 0 to 2ⁿ − 1, read each mask’s bits as in/out choices and add up the chosen numbers from scratch: O(n · 2ⁿ).',
    optimal: 'Take/skip recursion that passes the running sum as an argument. Each call does O(1) work, so all 2ⁿ sums come out in O(2ⁿ) time with an O(n) call stack.',
    edgeCases: ['One number x: the sums are 0 and x.', 'A zero in the list doubles every sum, because taking or skipping it changes nothing.', 'Repeated numbers (or different subsets with equal totals) give repeated sums, and all are kept.'],
    mistakes: ['Collecting the sums in a Set, which drops repeats that the answer must keep.', 'Forgetting the empty subset, whose sum 0 is always part of the answer.', 'Sorting numbers without a compare function in JavaScript, which puts 10 before 9.'],
    hints: ['How many subsets does a list of n numbers have?', 'When you decide to take nums[i], what is the only thing about the subset you need to remember for the sum?', 'Instead of storing the picked numbers, could you pass something smaller down the recursion?'],
    interview: 'Draw the take/skip tree for three numbers with the running sum at each node, explain why carrying the sum makes each call O(1), compare with the bit-mask loop, and mention that sorting is only for presentation.',
  },
  examples: [
    { name: 'Three numbers', raw: { nums: '3, 1, 2' }, why: 'Eight sums from fifteen calls; {3} and {1, 2} both give 3, and both are kept.' },
    { name: 'One number', raw: { nums: '7' }, why: 'The smallest input: the empty subset gives 0 and {7} gives 7.' },
    { name: 'A zero', raw: { nums: '0, 5' }, why: 'Taking or skipping 0 changes nothing, so every sum appears twice: 0, 0, 5, 5.' },
    { name: 'Repeated number', raw: { nums: '4, 4' }, why: 'Equal numbers give equal sums from different subsets: 0, 4, 4, 8.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 4);
    const small = rand() < 0.25;
    const nums = Array.from({ length: n }, () => (small ? randInt(rand, 0, 2) : randInt(rand, 0, 20)));
    return { nums: nums.join(', ') };
  },
};
