import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly target: number;
}

const TITLE = 'Last Occurrence - II';
const MAX = 10;
const BIG = 10_000;

const header = solveNote(
  'returns the largest index holding target, or -1 when target is absent, using a recursive helper',
  'nums and target',
  'The recursion lives in a helper so solve stays a plain entry point; the list is only read.',
  'Recursion practice on arrays: searching a list without writing a loop.',
);

export const lastOccurrenceII = problem<In, number>({
  id: 'last-occurrence-ii',
  title: TITLE,
  source: restCredit(1429, TITLE, [tufPage('last-occurrence-ii', TITLE)]),
  family: 'recursion',
  catalogueIds: ['t1429'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: `Whole numbers from -${S(BIG)} to ${S(BIG)}, separated by commas. 1 to ${S(MAX)} of them; the list need not be sorted.` },
    { name: 'target', label: 'Target', hint: `A whole number from -${S(BIG)} to ${S(BIG)}.` },
  ],
  limits: `1–${S(MAX)} numbers, each -10,000 to 10,000; target from -10,000 to 10,000. (The original allows up to 100 numbers; ten keep every call readable.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX, lo: -BIG, hi: BIG });
    if (!a.ok) return a;
    const t = intValue(raw['target'], 'target', -BIG, BIG);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input.map((x): number => (x === 0 ? 0 : x)), target: t.input === 0 ? 0 : t.input } };
  },
  oracle({ nums, target }) {
    return nums.lastIndexOf(target);
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    const len = input.nums.length;
    if (typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < len) marks['i'] = v['i'];
    if (typeof v['best'] === 'number' && v['best'] >= 0) marks['best'] = v['best'];
    const hits = input.nums.map((_, k): number => k).filter((k) => input.nums[k] === input.target);
    return arrayViz(input.nums, { marks, highlight: Object.values(marks), settled: hits });
  },
  brute: {
    name: 'Recurse from the left and keep the latest match',
    idea: 'scan(i, best) looks at index i, replaces best with i when nums[i] equals target, and hands best on to scan(i + 1). The call past the end returns best. Every index is visited even when the answer sits at the very end.',
    watch: ['i', 'best'],
    listing: `function solve({ nums, target }) {
  function scan(i, best) {
    if (i === nums.length) {
      return best;
    }
    if (nums[i] === target) {
      best = i;
    }
    return scan(i + 1, best);
  }
  return scan(0, -1);
}`,
    notes: [
      header,
      N(2, 'Enters scan(i, best): best is the latest match among indices before i.', 'Carrying best down the calls lets the base case hand back the answer directly.', 'i is this call\'s index; best is -1 until a match has been met.', 'Returning a value up the calls instead of passing best down also works.', 'Recursion with an accumulator parameter.'),
      N(3, 'Checks for the base case: i has passed the last index.', 'Every index has been looked at, so best is final.', 'nums.length is one past the last valid index.', 'Stopping at the last index would need its own match test duplicated.', 'The stopping point of a left-to-right recursion.'),
      N(4, 'Returns best, the largest matching index or -1.', 'A later match always overwrote an earlier one, so best holds the last one.', 'The value travels back up through every waiting call unchanged.', 'Returning i here would give the length, not an answer.', 'The base case handing back the accumulated answer.'),
      N(6, 'Checks whether the value at index i equals target.', 'Only an equal value can be an occurrence of target.', 'Strict equality on two whole numbers, negatives included.', 'Comparing with == would behave the same here, since both are numbers.', 'Testing one candidate in a linear search.'),
      N(7, 'Moves best to index i.', 'i is larger than every earlier match, so it is the latest so far.', 'A plain assignment to this call\'s own copy of best.', 'Stopping here would give the first occurrence, which is a different question.', 'Keeping the most recent match while scanning forward.'),
      N(9, 'Calls scan on the next index and returns what it gives back.', 'The rest of the list is the same task starting one index later.', 'best is passed on, so the next call knows the latest match so far.', 'Since nothing happens after this call, it is a tail call and could become a loop.', 'The recursive step on a smaller remaining range.'),
      N(11, 'Starts the recursion at index 0 with no match yet.', 'The search must begin at the front with best meaning "not found".', '-1 is never a real index, so it doubles as the "absent" answer.', 'Starting at the end instead is the optimal version.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'n + 1 calls with constant work each, always; the call stack holds n + 1 frames at its deepest.' },
  },
  optimal: {
    name: 'Recurse from the right and stop at the first match',
    idea: 'back(i) looks at index i, starting from the last one. If it matches, i is the largest matching index, so it is returned at once; otherwise back(i - 1) carries on. Falling below index 0 means target never appears, so -1 comes back.',
    watch: ['i'],
    listing: `function solve({ nums, target }) {
  function back(i) {
    if (i < 0) {
      return -1;
    }
    if (nums[i] === target) {
      return i;
    }
    return back(i - 1);
  }
  return back(nums.length - 1);
}`,
    notes: [
      header,
      N(2, 'Enters back(i), which finds the last match among indices 0 to i.', 'Walking from the right means the first match met is the answer.', 'i is the only parameter; nums and target are read through the closure.', 'Passing the list itself, shortened each time, would copy it on every call.', 'Recursion over an index that shrinks.'),
      N(3, 'Checks for the base case: i has gone below the first index.', 'Every index has been checked and none matched.', 'The guard runs before any read, so nums[-1] is never touched.', 'Testing i === 0 instead would need the match test repeated for index 0.', 'The stopping point of a right-to-left recursion.'),
      N(4, 'Returns -1 because target does not appear.', 'The problem asks for -1 when there is no occurrence.', 'Every waiting call passes this value straight back up.', 'Returning null would need converting before it is reported.', 'The "not found" answer of a search.'),
      N(6, 'Checks whether the value at index i equals target.', 'Every larger index has already failed, so a match here is the last one.', 'Strict equality on two whole numbers, negatives included.', 'Comparing with == would behave the same here, since both are numbers.', 'Testing one candidate in a linear search.'),
      N(7, 'Returns i straight away as the answer.', 'No index after i holds target, so i is the largest match.', 'The remaining indices on the left are never visited.', 'Carrying on to the left would only find smaller, useless indices.', 'Stopping early once the answer is certain.'),
      N(9, 'Calls back on the index one to the left and returns its answer.', 'The indices before i are the same task, one shorter.', 'Its answer is passed back up unchanged.', 'A loop from the end down to 0 does the same without the call stack.', 'The recursive step on a smaller input.'),
      N(11, 'Starts the recursion at the last index.', 'The largest index is checked first, so the first match found is final.', 'nums.length - 1 is the final index; the list has at least one value.', 'Starting at 0 needs the left-to-right brute force with its extra parameter.', 'The entry call of a recursive helper.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'At most n + 1 calls with constant work each, fewer when a match sits near the end; the stack is as deep as the number of calls made.' },
  },
  teaching: {
    statement: 'You are given a list of whole numbers, not necessarily sorted, and a target number. Using recursion, find the largest index (counting from 0) where the target appears. If the target is not in the list at all, the answer is -1.',
    inputFormat: 'nums: a list of 1 or more whole numbers, possibly negative or repeated. target: one whole number.',
    outputFormat: 'One number: the largest index holding target, or -1.',
    intuition: 'The last occurrence is the first one you meet when you read the list from the right. So a function that checks the last index, and otherwise asks the same question about the list one shorter, can stop at its first match. Running off the left end means there was no match.',
    bruteForce: 'Recurse from the left over every index, overwriting the remembered match each time one is met; the call past the end returns it. Always n + 1 calls: O(n) time and O(n) stack.',
    optimal: 'Recurse from the right: return i on the first match, -1 when i drops below 0. O(n) time and stack in the worst case, but it stops as soon as the answer is known.',
    edgeCases: ['A single value: the answer is 0 if it equals target, otherwise -1.', 'Target appears several times: only the largest index counts.', 'Negative values and a negative target compare like any others.', 'Target absent: every index is checked and -1 comes back.'],
    mistakes: ['Stopping at the first match while scanning from the left, which gives the first occurrence.', 'Reading nums[i] before checking that i is still inside the list.', 'Forgetting to return the recursive call\'s answer, so the caller gets undefined.'],
    hints: ['If you read the list from the right, which match do you meet first?', 'What should the function return once there are no indices left to check?'],
    interview: 'State the base case (index below 0 returns -1) and the step (match returns i, otherwise recurse one to the left). Mention the O(n) stack depth versus an O(1)-memory loop, and that a sorted list would allow a binary search for the last occurrence instead.',
  },
  examples: [
    { name: 'Two matches', raw: { nums: '6, -2, 9, 6, 1', target: '6' }, why: 'Target sits at indices 0 and 3; the answer is the later one, 3.' },
    { name: 'Absent target', raw: { nums: '5, -7, 0, 3', target: '-1' }, why: 'Nothing matches, so every index is checked and -1 is returned.' },
    { name: 'One negative value', raw: { nums: '-8', target: '-8' }, why: 'The smallest list, holding a negative value equal to a negative target: the answer is 0.' },
    { name: 'Match at the very end', raw: { nums: '2, 2, 4, 2', target: '2' }, why: 'The right-to-left search stops on its first call, while the brute force still visits every index.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX);
    const hi = rand() < 0.8 ? 5 : BIG;
    const nums = Array.from({ length: n }, (): number => randInt(rand, -hi, hi));
    const pick = nums[randInt(rand, 0, n - 1)] ?? 0;
    const target = rand() < 0.7 ? pick : randInt(rand, -hi, hi);
    return { nums: nums.join(', '), target: S(target) };
  },
});
