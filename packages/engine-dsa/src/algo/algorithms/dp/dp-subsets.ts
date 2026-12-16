import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at } from './dp-1.js';

/**
 * Dynamic programming on subsequences (Odyssey Sheet positions 443–448). Every problem here makes
 * the same choice for each number: leave it out or take it. Each one climbs the same ladder:
 * plain recursion over (index, what is left) with its call tree (brute), the same recursion with
 * a two-dimensional memo (better), then a bottom-up loop that keeps a single row indexed by the
 * sum or capacity (optimal). Inputs are kept small so the plain recursion's call tree stays
 * short enough to step through.
 */

const S = String;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];

/** A truth value as a table cell. */
const tf = (b: boolean): string => (b ? 'T' : 'F');

/** A table of cell texts as the grid picture, with the current cell lit and its inputs marked. */
function pic(cells: ReadonlyArray<ReadonlyArray<string>>, rowLabels: ReadonlyArray<string>, colLabels: ReadonlyArray<string>, cur: Pos | null, deps: ReadonlyArray<Pos>, depsLabel: string): Viz {
  const tones = cells.map((row, r) => row.map((text, c): Tone => (cur !== null && cur[0] === r && cur[1] === c ? 'on' : text === '' ? 'muted' : 'done')));
  return gridViz(cells, { rowLabels: [...rowLabels], colLabels: [...colLabels], tones, current: cur, deps: [...deps], depsLabel });
}

/** The memo as a picture: one row per number (index and value), one column per remaining sum. */
function memoPic(nums: ReadonlyArray<number>, cols: number, cell: (i: number, t: number) => string, cur: Pos | null, deps: ReadonlyArray<Pos> = []): Viz {
  const cells = nums.map((_, i) => Array.from({ length: cols }, (_, t) => cell(i, t)));
  return pic(cells, nums.map((v, i) => `i=${S(i)} (${S(v)})`), Array.from({ length: cols }, (_, t) => S(t)), cur, deps, 'memo cells it reads');
}

/** A single DP row as a picture, indexed 0 … length − 1. */
function rowPic(label: string, cells: ReadonlyArray<string>, cur: number | null, deps: ReadonlyArray<number> = []): Viz {
  return pic([cells], [label], cells.map((_, j) => S(j)), cur === null ? null : [0, cur], deps.map((d) => [0, d] as const), 'slots read to update it');
}

/** Every subset sum of nums, one entry per subset (by position), for the oracles. */
function allSubsetSums(nums: ReadonlyArray<number>): number[] {
  const out: number[] = [];
  for (let mask = 0; mask < 1 << nums.length; mask++) {
    let s = 0;
    for (let i = 0; i < nums.length; i++) if ((mask >> i) & 1) s += at(nums, i);
    out.push(s);
  }
  return out;
}

const randomNums = (rand: () => number, lo: number, hi: number, most: number): string => {
  const n = randInt(rand, 1, most);
  if (rand() < 0.15) {
    const v = randInt(rand, lo, hi);
    return Array.from({ length: n }, () => v).join(', ');
  }
  return Array.from({ length: n }, () => randInt(rand, lo, hi)).join(', ');
};

// ───────────────────────────── 443 Subset sum equals target ─────────────────────────────

interface NumsTarget {
  readonly nums: number[];
  readonly target: number;
}

const subsetHeader = N(
  1,
  'Declares solve, which takes the list of numbers and the target sum.',
  'Whether some subset reaches the target depends only on the numbers and the target.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any take-or-skip DP over a list of numbers and a sum.',
);

const subsetBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether the numbers have run out or nothing is left to reach.', 'Either way the question has a fixed answer that needs no more choices.', 'i < 0 means no numbers are left; t === 0 means the target has been met exactly.', 'Testing t === 0 first lets the empty subset count, which is what a target of 0 needs.', 'The base case of a take-or-skip recursion.'),
  N(ret, 'Returns true only if the remaining target is 0.', 'Reaching 0 means the numbers taken add up exactly; running out with t > 0 means this branch failed.', 'Returns the comparison t === 0 itself, which is the right truth value in both cases.', 'Two separate ifs would say the same thing in more lines.', 'Turning a base case into a yes-or-no answer.'),
];

const subsetBrute: Approach<NumsTarget, boolean> = {
  key: 'brute',
  name: 'Plain recursion: skip or take each number',
  idea: 'can(i, t) asks whether some of the numbers 0 … i add up to t. Number i is either left out, giving can(i − 1, t), or taken, giving can(i − 1, t − nums[i]). Correct, but the same (i, t) pairs are asked again and again, so the calls can double with every number.',
  listing: `function solve({ nums, target }) {
  const can = (i, t) => {
    if (i < 0 || t === 0) {
      return t === 0;
    }
    return can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
  };
  return can(nums.length - 1, target);
}`,
  syntaxLines: [5, 7, 9],
  notes: [
    subsetHeader,
    N(2, 'Defines can(i, t): can some of the numbers at positions 0 … i add up to exactly t?', 'The whole question is can(last index, target), and each call shrinks it by one number.', 'An arrow function that calls itself by name and reads nums from the outer scope.', 'Walking forward from index 0 is the same idea; walking backward makes i < 0 the stop.', 'Top-down recursion over (index, remaining sum).'),
    ...subsetBaseNotes(3, 4),
    N(6, 'Tries leaving number i out, and if that fails, tries taking it.', 'Every subset either contains number i or it does not, so these two cases cover everything.', 'The left call skips it; the right call runs only if the skip failed and nums[i] still fits in t.', 'The || stops early once a yes is found, which is fine for a yes-or-no question.', 'The take-or-skip choice at the heart of subset DP.'),
    N(8, 'Starts the recursion with every number available and the full target.', 'That call is exactly the question the problem asks.', 'One call with the last index and the target; the helper makes every other call.', 'Nothing else is needed to start.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, one per choice for its number, so the calls form a binary tree up to 2ⁿ⁺¹ − 1 nodes; the call stack is at most n + 1 deep.' },
  run({ nums, target }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define can(i, t): can some of nums[0 … i] add up to t? Start with target ${S(target)}.`, calls.pic(), [['n', nums.length], ['target', target]]);
    const go = (i: number, rest: number): boolean => {
      calls.enter(`can(${S(i)},${S(rest)})`);
      const base = i < 0 || rest === 0;
      t.emit('call', 3, rest === 0 ? `can(${S(i)}, 0): nothing is left to reach.` : i < 0 ? `can(−1, ${S(rest)}): no numbers are left but ${S(rest)} is still missing.` : `can(${S(i)}, ${S(rest)}): number ${S(at(nums, i))} can be skipped or taken.`, calls.pic(), [['i', i], ['t', rest], ['calls', calls.size]]);
      if (base) {
        const r = rest === 0;
        calls.settle(tf(r));
        t.emit('base', 4, r ? `Returns true: the numbers taken on this branch add up exactly.` : `Returns false: this branch ran out of numbers with ${S(rest)} still missing.`, calls.pic(), [['returns', S(r)]]);
        calls.pop();
        return r;
      }
      const x = at(nums, i);
      const skip = go(i - 1, rest);
      let take = false;
      if (!skip && x <= rest) take = go(i - 1, rest - x);
      const r = skip || take;
      calls.settle(tf(r));
      const how = skip ? `skipping ${S(x)} already works, so taking it is not tried` : x > rest ? `skipping ${S(x)} fails and ${S(x)} is bigger than ${S(rest)}, so it cannot be taken` : `skipping ${S(x)} fails; taking it leaves ${S(rest - x)}, which ${take ? 'works' : 'fails too'}`;
      t.emit('combine', 6, `can(${S(i)}, ${S(rest)}) = ${S(r)}: ${how}.`, calls.pic(), [['returns', S(r)]]);
      calls.pop();
      return r;
    };
    const out = go(nums.length - 1, target);
    calls.finish(S(out));
    t.emit('answer', 8, `The answer is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', S(out)]]);
    return out;
  },
};

const subsetMemo: Approach<NumsTarget, boolean> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but each answer can(i, t) is written into an n × (target + 1) table the first time it is found and read back after that. Each pair is solved once, so the work drops to O(n · target), at the cost of the table and the call stack.',
  listing: `function solve({ nums, target }) {
  const memo = nums.map(() => new Array(target + 1).fill(null));
  const can = (i, t) => {
    if (i < 0 || t === 0) {
      return t === 0;
    }
    if (memo[i][t] !== null) {
      return memo[i][t];
    }
    memo[i][t] = can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
    return memo[i][t];
  };
  return can(nums.length - 1, target);
}`,
  syntaxLines: [6, 9, 12, 14],
  notes: [
    subsetHeader,
    N(2, 'Creates the memo: one row per number, one column per sum from 0 to target, all null.', 'null means "not worked out yet", which cannot be mistaken for a stored true or false.', 'nums.map builds a fresh row of target + 1 nulls for every number.', 'A Map keyed by "i,t" works too; a table matches the two indices directly.', 'Memoisation of a function of two whole numbers.'),
    N(3, 'Defines can(i, t), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and nums from the outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...subsetBaseNotes(4, 5),
    N(7, 'Checks whether this (i, t) pair has been answered before.', 'A known answer can be returned at once instead of exploring the same subtree again.', 'Any stored value is true or false, never null, so !== null means known.', 'Using -1, 0 and 1 for unknown, false and true is the other common style.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored answer.', 'This is the saving: a repeated pair costs one look-up instead of a whole tree of calls.', 'Reads memo[i][t] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(10, 'Works out skip-or-take for this pair and stores the answer.', 'Storing it is what makes every later visit to (i, t) cheap.', 'The same || expression as the plain recursion, its result written into memo[i][t].', 'Filling the table bottom-up (the optimal approach) needs no recursion at all.', 'Top-down dynamic programming.'),
    N(11, 'Returns the answer just stored.', 'The caller uses it in its own skip-or-take decision.', 'Reads memo[i][t] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(13, 'Starts the recursion with every number and the full target.', 'That pair is the question the problem asks.', 'One call; the helper fills the memo as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(n · target)', space: 'O(n · target)', reason: 'There are n · (target + 1) different (i, t) pairs and each is worked out once with constant work; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ nums, target }, t) {
    const memo: (boolean | null)[][] = nums.map(() => new Array<boolean | null>(target + 1).fill(null));
    const cell = (i: number, c: number): string => {
      const v = memo[i]?.[c];
      return v === null || v === undefined ? '' : tf(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => memoPic(nums, target + 1, cell, cur, deps);
    t.emit('memo', 2, `The memo has ${S(nums.length)} rows and ${S(target + 1)} columns, all empty.`, view(null), [['target', target]]);
    t.emit('define', 3, 'Define can(i, t), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, rest: number): boolean => {
      const base = i < 0 || rest === 0;
      const cur: Pos | null = i >= 0 ? [i, rest] : null;
      t.emit('call', 4, rest === 0 ? `can(${S(i)}, 0): nothing is left to reach.` : i < 0 ? `can(−1, ${S(rest)}): no numbers are left.` : `can(${S(i)}, ${S(rest)}) is not a base case.`, view(cur), [['i', i], ['t', rest]]);
      if (base) {
        t.emit('base', 5, rest === 0 ? 'Returns true: the target was met exactly.' : 'Returns false: the numbers ran out first.', view(cur), [['returns', S(rest === 0)]]);
        return rest === 0;
      }
      const known = memo[i]?.[rest] ?? null;
      t.emit('memo?', 7, known === null ? `The memo has nothing for (${S(i)}, ${S(rest)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(rest)}).`, view(cur), [['memo[i][t]', known === null ? 'null' : S(known)]]);
      if (known !== null) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', S(known)]]);
        return known;
      }
      const x = at(nums, i);
      const skip = go(i - 1, rest);
      let take = false;
      if (!skip && x <= rest) take = go(i - 1, rest - x);
      const r = skip || take;
      const row = memo[i];
      if (row !== undefined) row[rest] = r;
      const deps: Pos[] = [];
      if (i > 0) {
        deps.push([i - 1, rest]);
        if (!skip && x <= rest) deps.push([i - 1, rest - x]);
      }
      t.emit('store', 10, `memo[${S(i)}][${S(rest)}] = ${S(r)}: skipping ${S(x)} gives ${S(skip)}${skip ? '' : x > rest ? `, and ${S(x)} does not fit` : `, taking it gives ${S(take)}`}.`, view(cur, deps), [['memo[i][t]', S(r)]]);
      t.emit('return', 11, `can(${S(i)}, ${S(rest)}) returns ${S(r)}.`, view(cur), [['returns', S(r)]]);
      return r;
    };
    const out = go(nums.length - 1, target);
    t.emit('answer', 13, `The answer is ${S(out)}; each pair was worked out at most once.`, view(null), [['answer', S(out)]]);
    return out;
  },
};

export const subsetSumTarget: AlgorithmDef<NumsTarget, boolean> = {
  id: 'subset-sum-target',
  title: 'Subset sum equals target',
  source: credit(84, 'Subset sum equals to target', 443, 'subset-sum-equals-to-target'),
  family: 'dp',
  catalogueIds: ['t0084'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 10, commas between. 1 to 6 numbers.' },
    { name: 'target', label: 'Target', hint: 'A whole number from 0 to 15.' },
  ],
  limits: '1 to 6 numbers, each from 1 to 10; target from 0 to 15. (The original allows up to 100 numbers up to 100 and a target up to 5,000; Odyssey stops here so the plain recursion, at most 127 calls, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<NumsTarget> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 10 });
    if (!nums.ok) return nums;
    const target = intValue(raw['target'], 'target', 0, 15);
    if (!target.ok) return target;
    return { ok: true, input: { nums: nums.input, target: target.input } };
  },
  optimalName: 'Bottom-up, one row of reachable sums',
  approaches: [subsetBrute, subsetMemo],
  listing: `function solve({ nums, target }) {
  const can = new Array(target + 1).fill(false);
  can[0] = true;
  for (const x of nums) {
    for (let t = target; t >= x; t--) {
      can[t] = can[t] || can[t - x];
    }
  }
  return can[target];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    subsetHeader,
    N(2, 'Makes one row: can[t] says whether some of the numbers seen so far add up to t.', 'Before any number is looked at, no positive sum can be made.', 'new Array(target + 1).fill(false) gives one slot for every sum from 0 to target.', 'A full n × (target + 1) table works too but keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(3, 'Marks sum 0 as reachable.', 'The empty subset adds up to 0, so a target of 0 is always met.', 'A single assignment to slot 0.', 'Leaving it false would make every other sum unreachable as well.', 'Seeding the base case of a reachability table.'),
    N(4, 'Takes the numbers one at a time.', 'After number x is processed, the row describes subsets of the numbers up to and including x.', 'A for … of loop over the values; the index is not needed.', 'An index loop works the same; this form reads more plainly.', 'Adding one item at a time to a knapsack-style table.'),
    N(5, 'Walks the sums from target down to x.', 'Going downward means can[t − x] still holds the value from before x was added, so x is used at most once.', 'A counting loop that stops at x, because smaller sums cannot include x.', 'Going upward would let x be taken again and again, which is a different problem.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(6, 'Marks t reachable if it already was, or if t − x was reachable before x.', 'A subset reaching t either skips x (old can[t]) or takes x (old can[t − x] plus x).', 'One || between the two cases, written back into slot t.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array updates in subset DP.'),
    N(9, 'Returns whether the target itself is reachable.', 'After every number has been processed the row covers all subsets.', 'Reads slot target and returns it.', 'Stopping early once can[target] turns true is a small speed-up for big inputs.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · target)', space: 'O(target)', reason: 'Two nested loops touch each (number, sum) pair at most once with one || operation; only one row of target + 1 truth values is kept.' },
  run({ nums, target }, t) {
    const can = new Array<boolean>(target + 1).fill(false);
    const cells = () => can.map(tf);
    t.emit('init', 2, `can = ${S(target + 1)} slots of F: no sum is known to be reachable yet.`, rowPic('can[t]', cells(), null), [['target', target]]);
    can[0] = true;
    t.emit('zero', 3, 'can[0] = T: taking no numbers at all makes the sum 0.', rowPic('can[t]', cells(), 0), [['can[0]', 'true']]);
    for (const x of nums) {
      t.emit('number', 4, `Add the number ${S(x)}. The row still describes the numbers before it.`, rowPic('can[t]', cells(), null), [['x', x]]);
      t.emit('range', 5, x > target ? `${S(x)} is bigger than the target ${S(target)}, so no sum can use it; the inner loop does not run.` : `Sweep t from ${S(target)} down to ${S(x)}, so each sum reads the row from before ${S(x)}.`, rowPic('can[t]', cells(), null), [['x', x]]);
      for (let s = target; s >= x; s--) {
        const before = can[s] ?? false;
        const from = can[s - x] ?? false;
        can[s] = before || from;
        t.emit('update', 6, before ? `can[${S(s)}] was already T, so it stays T.` : from ? `can[${S(s - x)}] is T, so adding ${S(x)} reaches ${S(s)}: can[${S(s)}] = T.` : `Neither can[${S(s)}] nor can[${S(s - x)}] is T, so ${S(s)} stays unreachable.`, rowPic('can[t]', cells(), s, [s - x]), [['x', x], ['t', s]]);
      }
    }
    const out = can[target] ?? false;
    t.emit('answer', 9, `can[${S(target)}] is ${S(out)}: ${out ? 'some subset adds up to the target' : 'no subset adds up to the target'}.`, rowPic('can[t]', cells(), target), [['answer', S(out)]]);
    return out;
  },
  oracle: ({ nums, target }) => allSubsetSums(nums).includes(target),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of positive whole numbers and a target. Decide whether you can pick some of the numbers (each one at most once, in any combination, possibly none) so that the picked numbers add up to exactly the target.',
    inputFormat: 'A comma-separated list of 1 to 6 whole numbers, each from 1 to 10, and a target from 0 to 15.',
    outputFormat: 'true if some subset adds up to exactly the target, otherwise false.',
    intuition: 'Look at the last number. A subset reaching the target either leaves it out, so the rest must reach the target, or takes it, so the rest must reach target minus that number. That turns one question into two smaller ones.',
    bruteForce: 'Recurse on (index, remaining target), trying skip and take for each number. Up to 2ⁿ subsets are explored, and the same (index, remaining) pairs repeat.',
    optimal: 'Keep one row can[0 … target]. Start with only can[0] true; for each number x sweep t downward and set can[t] ||= can[t − x]. O(n · target) time, O(target) memory.',
    edgeCases: ['A target of 0 is always reachable with the empty subset, so the answer is true.', 'A number bigger than the target can never be taken and is simply skipped.', 'Equal numbers are still separate picks; two 4s can make 8, but one 4 cannot be used twice.'],
    mistakes: ['Sweeping the one-row loop upward, which lets the same number be used several times.', 'Forgetting to set can[0] = true, which makes every sum unreachable.', 'Returning false when the target is 0 because no number was picked.'],
    hints: ['For the last number there are only two possibilities. What are they?', 'Which smaller question does each possibility leave?', 'If the row is updated in place, in which direction must t move so a number is used once?'],
    interview: 'State the take-or-skip recurrence, note the overlap of (index, target) pairs, memoise, then compress to one boolean row swept right to left. Mention that the downward sweep is what keeps it 0/1.',
  },
  examples: [
    { name: 'Reachable', raw: { nums: '6, 2, 9, 3', target: '11' }, why: '2 + 9 = 11, so the answer is true; several branches fail first.' },
    { name: 'Not reachable', raw: { nums: '4, 4, 4', target: '7' }, why: 'Only multiples of 4 can be made, so 7 is false and the memo gets repeat visits.' },
    { name: 'Target zero', raw: { nums: '5, 8', target: '0' }, why: 'The empty subset reaches 0 at once: true without taking anything.' },
    { name: 'Too big to take', raw: { nums: '10, 3', target: '3' }, why: '10 is larger than the target and is never taken; 3 alone works.' },
  ],
  generate: (rand) => ({ nums: randomNums(rand, 1, 10, 6), target: S(rand() < 0.1 ? 0 : randInt(rand, 1, 15)) }),
};

// ───────────────────────────── 444 Partition equal subset sum ─────────────────────────────

interface Nums {
  readonly nums: number[];
}

/** Line numbers that the shared skip-or-take traces below report against. */
interface CanLines {
  readonly check: number;
  readonly base: number;
  readonly memo?: number | undefined;
  readonly hit?: number | undefined;
  readonly combine: number;
  readonly ret?: number | undefined;
}

/** Traces can(i, t) as a plain recursion on a call tree (the brute of 444). */
function traceCanCalls(nums: ReadonlyArray<number>, target: number, t: import('../../tracer.js').Tracer, calls: CallTree, L: CanLines): boolean {
  const go = (i: number, rest: number): boolean => {
    calls.enter(`can(${S(i)},${S(rest)})`);
    t.emit('call', L.check, rest === 0 ? `can(${S(i)}, 0): nothing is left to reach.` : i < 0 ? `can(−1, ${S(rest)}): no numbers are left but ${S(rest)} is still missing.` : `can(${S(i)}, ${S(rest)}): number ${S(at(nums, i))} can be skipped or taken.`, calls.pic(), [['i', i], ['t', rest], ['calls', calls.size]]);
    if (i < 0 || rest === 0) {
      calls.settle(tf(rest === 0));
      t.emit('base', L.base, rest === 0 ? 'Returns true: the numbers taken on this branch add up exactly.' : `Returns false: this branch ran out of numbers with ${S(rest)} still missing.`, calls.pic(), [['returns', S(rest === 0)]]);
      calls.pop();
      return rest === 0;
    }
    const x = at(nums, i);
    const skip = go(i - 1, rest);
    const take = !skip && x <= rest ? go(i - 1, rest - x) : false;
    const r = skip || take;
    calls.settle(tf(r));
    const how = skip ? `skipping ${S(x)} already works, so taking it is not tried` : x > rest ? `skipping ${S(x)} fails and ${S(x)} is bigger than ${S(rest)}` : `skipping ${S(x)} fails; taking it leaves ${S(rest - x)}, which ${take ? 'works' : 'fails too'}`;
    t.emit('combine', L.combine, `can(${S(i)}, ${S(rest)}) = ${S(r)}: ${how}.`, calls.pic(), [['returns', S(r)]]);
    calls.pop();
    return r;
  };
  return go(nums.length - 1, target);
}

/** Traces can(i, t) with a memo table (the better approach of 444). */
function traceCanMemo(nums: ReadonlyArray<number>, target: number, t: import('../../tracer.js').Tracer, memo: (boolean | null)[][], L: CanLines): boolean {
  const cell = (i: number, c: number): string => {
    const v = memo[i]?.[c];
    return v === null || v === undefined ? '' : tf(v);
  };
  const view = (cur: Pos | null, deps: Pos[] = []) => memoPic(nums, target + 1, cell, cur, deps);
  const go = (i: number, rest: number): boolean => {
    const cur: Pos | null = i >= 0 ? [i, rest] : null;
    t.emit('call', L.check, rest === 0 ? `can(${S(i)}, 0): nothing is left to reach.` : i < 0 ? `can(−1, ${S(rest)}): no numbers are left.` : `can(${S(i)}, ${S(rest)}) is not a base case.`, view(cur), [['i', i], ['t', rest]]);
    if (i < 0 || rest === 0) {
      t.emit('base', L.base, rest === 0 ? 'Returns true: the target was met exactly.' : 'Returns false: the numbers ran out first.', view(cur), [['returns', S(rest === 0)]]);
      return rest === 0;
    }
    const known = memo[i]?.[rest] ?? null;
    t.emit('memo?', L.memo ?? L.check, known === null ? `The memo has nothing for (${S(i)}, ${S(rest)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(rest)}).`, view(cur), [['memo[i][t]', known === null ? 'null' : S(known)]]);
    if (known !== null) {
      t.emit('hit', L.hit ?? L.check, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', S(known)]]);
      return known;
    }
    const x = at(nums, i);
    const skip = go(i - 1, rest);
    const tried = !skip && x <= rest;
    const take = tried ? go(i - 1, rest - x) : false;
    const r = skip || take;
    const row = memo[i];
    if (row !== undefined) row[rest] = r;
    const deps: Pos[] = i > 0 ? (tried ? [[i - 1, rest], [i - 1, rest - x]] : [[i - 1, rest]]) : [];
    t.emit('store', L.combine, `memo[${S(i)}][${S(rest)}] = ${S(r)}: skipping ${S(x)} gives ${S(skip)}${skip ? '' : x > rest ? `, and ${S(x)} does not fit` : `, taking it gives ${S(take)}`}.`, view(cur, deps), [['memo[i][t]', S(r)]]);
    t.emit('return', L.ret ?? L.combine, `can(${S(i)}, ${S(rest)}) returns ${S(r)}.`, view(cur), [['returns', S(r)]]);
    return r;
  };
  return go(nums.length - 1, target);
}

/** Traces the one-row reachable-sums loop (the optimal of 444). Lines: outer, inner, update. */
function traceCanRow(nums: ReadonlyArray<number>, target: number, t: import('../../tracer.js').Tracer, can: boolean[], outer: number, inner: number, update: number): void {
  const cells = () => can.map(tf);
  for (const x of nums) {
    t.emit('number', outer, `Add the number ${S(x)}. The row still describes the numbers before it.`, rowPic('can[t]', cells(), null), [['x', x]]);
    t.emit('range', inner, x > target ? `${S(x)} is bigger than ${S(target)}, so no sum in the row can use it; the inner loop does not run.` : `Sweep t from ${S(target)} down to ${S(x)}, so each sum reads the row from before ${S(x)}.`, rowPic('can[t]', cells(), null), [['x', x]]);
    for (let s = target; s >= x; s--) {
      const before = can[s] ?? false;
      const from = can[s - x] ?? false;
      can[s] = before || from;
      t.emit('update', update, before ? `can[${S(s)}] was already T, so it stays T.` : from ? `can[${S(s - x)}] is T, so adding ${S(x)} reaches ${S(s)}: can[${S(s)}] = T.` : `Neither can[${S(s)}] nor can[${S(s - x)}] is T, so ${S(s)} stays unreachable.`, rowPic('can[t]', cells(), s, [s - x]), [['x', x], ['t', s]]);
    }
  }
}

const sumOf = (nums: ReadonlyArray<number>): number => nums.reduce((a, b) => a + b, 0);

const partHeader = N(
  1,
  'Declares solve, which takes the list of numbers to split.',
  'Whether an equal split exists depends only on the numbers themselves.',
  'The input object is destructured so the list can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any partition question that reduces to a subset sum.',
);

const partPrelude = [
  partHeader,
  N(2, 'Adds up all the numbers.', 'Two halves with equal sums must each hold exactly half of the total.', 'reduce with a running sum that starts at 0.', 'A for loop that adds each number works the same way.', 'Turning a partition question into a target sum.'),
  N(3, 'Checks whether the total is odd.', 'Whole numbers cannot split an odd total into two equal whole halves.', 'total % 2 === 1 is true exactly for odd totals (all numbers are positive).', 'Skipping this check would make the half a fraction that no subset can hit.', 'A quick parity test before doing real work.'),
  N(4, 'Returns false for an odd total.', 'No split can work, so there is nothing to search.', 'An early return that ends solve at once.', 'Letting the DP run would also give false, only more slowly.', 'Early exits for impossible inputs.'),
];

const partBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether the numbers have run out or the half has been met.', 'Either way the answer is fixed and needs no more choices.', 'i < 0 means no numbers are left; t === 0 means the numbers taken add up to the half.', 'Testing t === 0 is what lets a branch succeed before every number is looked at.', 'The base case of a take-or-skip recursion.'),
  N(ret, 'Returns true only if nothing is left to reach.', 'Meeting the half exactly means the other numbers form the second half automatically.', 'Returns the comparison t === 0 itself.', 'Two separate ifs would say the same in more lines.', 'Turning a base case into a yes-or-no answer.'),
];

const partCombineNote = (line: number, memo: boolean) =>
  N(line, memo ? 'Works out skip-or-take for this pair and stores the answer in the memo.' : 'Tries leaving number i out of the first half, and if that fails, tries putting it in.', 'Every number lands in one half or the other, so these two cases cover every split.', memo ? 'The same || expression as the plain recursion, its result written into memo[i][t].' : 'The left call skips it; the right call runs only if the skip failed and nums[i] still fits.', memo ? 'Building the table bottom-up (the optimal approach) needs no recursion.' : 'The || stops early once one split is found, which is all a yes-or-no question needs.', 'The take-or-skip choice at the heart of subset DP.');

const partBrute: Approach<Nums, boolean> = {
  key: 'brute',
  name: 'Plain recursion for a subset with half the total',
  idea: 'If the total is even, an equal split exists exactly when some subset adds up to half of it. can(i, t) tries skipping and taking each number. Correct, but the same (i, t) pairs come up again and again, so the calls can double with every number.',
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2 === 1) {
    return false;
  }
  const can = (i, t) => {
    if (i < 0 || t === 0) {
      return t === 0;
    }
    return can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
  };
  return can(nums.length - 1, total / 2);
}`,
  syntaxLines: [5, 9, 11, 13],
  notes: [
    ...partPrelude,
    N(6, 'Defines can(i, t): can some of the numbers at positions 0 … i add up to exactly t?', 'An equal split is the same thing as one subset that reaches half of the total.', 'An arrow function that calls itself by name and reads nums from the outer scope.', 'Tracking both halves\' sums works too, but one sum is enough when the total is known.', 'Top-down recursion over (index, remaining sum).'),
    ...partBaseNotes(7, 8),
    partCombineNote(10, false),
    N(12, 'Asks whether some subset reaches half of the total.', 'If one half reaches total / 2, the numbers left over make the other half.', 'One call with the last index and total / 2; the helper makes every other call.', 'Asking for the full total would always say yes and prove nothing.', 'Reducing a partition question to a subset-sum call.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, one per choice for its number, so the calls form a binary tree up to 2ⁿ⁺¹ − 1 nodes; the call stack is at most n + 1 deep.' },
  run({ nums }, t) {
    const calls = new CallTree();
    const total = sumOf(nums);
    t.emit('total', 2, `The numbers add up to ${S(total)}.`, calls.pic(), [['total', total]]);
    t.emit('odd?', 3, total % 2 === 1 ? `${S(total)} is odd, so it cannot be split into two equal whole halves.` : `${S(total)} is even; each half must add up to ${S(total / 2)}.`, calls.pic(), [['total', total]]);
    if (total % 2 === 1) {
      t.emit('odd', 4, 'Return false without searching: an odd total has no equal split.', calls.pic(), [['answer', 'false']]);
      return false;
    }
    t.emit('define', 6, `Define can(i, t) and look for a subset adding up to ${S(total / 2)}.`, calls.pic(), [['half', total / 2]]);
    const out = traceCanCalls(nums, total / 2, t, calls, { check: 7, base: 8, combine: 10 });
    calls.finish(S(out));
    t.emit('answer', 12, out ? `A subset reaches ${S(total / 2)}, so the rest reaches it too: true, found with ${S(calls.size)} calls.` : `No subset reaches ${S(total / 2)}: false, after ${S(calls.size)} calls.`, calls.pic(), [['answer', S(out)]]);
    return out;
  },
};

const partMemo: Approach<Nums, boolean> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same search for a subset with half the total, but each answer can(i, t) is stored in an n × (half + 1) table the first time it is found. Each pair is solved once, so the work drops to O(n · total), at the cost of the table and the call stack.',
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2 === 1) {
    return false;
  }
  const half = total / 2;
  const memo = nums.map(() => new Array(half + 1).fill(null));
  const can = (i, t) => {
    if (i < 0 || t === 0) {
      return t === 0;
    }
    if (memo[i][t] !== null) {
      return memo[i][t];
    }
    memo[i][t] = can(i - 1, t) || (nums[i] <= t && can(i - 1, t - nums[i]));
    return memo[i][t];
  };
  return can(nums.length - 1, half);
}`,
  syntaxLines: [5, 11, 14, 17, 19],
  notes: [
    ...partPrelude,
    N(6, 'Works out the sum each half must reach.', 'The search is for one subset with exactly this sum.', 'Divides the even total by 2, which is a whole number.', 'Writing total / 2 in every place works but repeats itself.', 'Naming the target of a reduced problem.'),
    N(7, 'Creates the memo: one row per number, one column per sum from 0 to half, all null.', 'null means "not worked out yet", which cannot be confused with a stored true or false.', 'nums.map builds a fresh row of half + 1 nulls for every number.', 'A Map keyed by "i,t" works too; a table matches the two indices directly.', 'Memoisation of a function of two whole numbers.'),
    N(8, 'Defines can(i, t), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo and nums from the outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...partBaseNotes(9, 10),
    N(12, 'Checks whether this (i, t) pair has been answered before.', 'A known answer can be returned at once instead of exploring the same subtree again.', 'Any stored value is true or false, never null, so !== null means known.', 'Using -1, 0 and 1 for unknown, false and true is the other common style.', 'Cache look-ups before doing work.'),
    N(13, 'Returns the stored answer.', 'A repeated pair now costs one look-up instead of a whole tree of calls.', 'Reads memo[i][t] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    partCombineNote(15, true),
    N(16, 'Returns the answer just stored.', 'The caller uses it in its own skip-or-take decision.', 'Reads memo[i][t] back and returns it.', 'Returning the expression directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(18, 'Asks whether some subset reaches half of the total.', 'If one half reaches it, the numbers left over form the other half.', 'One call with the last index and half; the memo fills as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(n · total)', space: 'O(n · total)', reason: 'There are n · (half + 1) different (i, t) pairs and each is worked out once with constant work; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ nums }, t) {
    const total = sumOf(nums);
    const start = rowPic('nums', nums.map(S), null);
    t.emit('total', 2, `The numbers add up to ${S(total)}.`, start, [['total', total]]);
    t.emit('odd?', 3, total % 2 === 1 ? `${S(total)} is odd, so it cannot be split into two equal whole halves.` : `${S(total)} is even, so an equal split might exist.`, start, [['total', total]]);
    if (total % 2 === 1) {
      t.emit('odd', 4, 'Return false without searching: an odd total has no equal split.', start, [['answer', 'false']]);
      return false;
    }
    const half = total / 2;
    t.emit('half', 6, `Each half must add up to ${S(half)}.`, start, [['half', half]]);
    const memo: (boolean | null)[][] = nums.map(() => new Array<boolean | null>(half + 1).fill(null));
    const empty = memoPic(nums, half + 1, () => '', null);
    t.emit('memo', 7, `The memo has ${S(nums.length)} rows and ${S(half + 1)} columns, all empty.`, empty, [['half', half]]);
    t.emit('define', 8, 'Define can(i, t), which reads and fills the memo.', empty, [['memo', 'empty']]);
    const out = traceCanMemo(nums, half, t, memo, { check: 9, base: 10, memo: 12, hit: 13, combine: 15, ret: 16 });
    const fin = memoPic(nums, half + 1, (i, c) => { const v = memo[i]?.[c]; return v === null || v === undefined ? '' : tf(v); }, null);
    t.emit('answer', 18, out ? `A subset reaches ${S(half)}, so the numbers split evenly: true.` : `No subset reaches ${S(half)}, so no equal split exists: false.`, fin, [['answer', S(out)]]);
    return out;
  },
};

export const partitionEqualSubset: AlgorithmDef<Nums, boolean> = {
  id: 'partition-equal-subset',
  title: 'Partition equal subset sum',
  source: credit(86, 'Partition equal subset sum', 444, 'partition-equal-subset-sum'),
  family: 'dp',
  catalogueIds: ['t0086'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 5, commas between. 1 to 6 numbers.' }],
  limits: '1 to 6 numbers, each from 1 to 5. (The original allows up to 100 numbers up to 1,000; Odyssey stops here so the plain recursion, at most 127 calls, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Nums> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 5 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Half the total, one row of reachable sums',
  approaches: [partBrute, partMemo],
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total % 2 === 1) {
    return false;
  }
  const half = total / 2;
  const can = new Array(half + 1).fill(false);
  can[0] = true;
  for (const x of nums) {
    for (let t = half; t >= x; t--) {
      can[t] = can[t] || can[t - x];
    }
  }
  return can[half];
}`,
  syntaxLines: [5, 12, 13, 15],
  notes: [
    ...partPrelude,
    N(6, 'Works out the sum each half must reach.', 'The question is now whether one subset hits exactly this sum.', 'Divides the even total by 2, which is a whole number.', 'Writing total / 2 in every place works but repeats itself.', 'Naming the target of a reduced problem.'),
    N(7, 'Makes one row: can[t] says whether some of the numbers seen so far add up to t.', 'Before any number is looked at, no positive sum can be made.', 'new Array(half + 1).fill(false) gives a slot for every sum from 0 to half.', 'A full table with one row per number works but keeps rows never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(8, 'Marks sum 0 as reachable.', 'Taking no numbers gives 0, and every other sum is built from it.', 'A single assignment to slot 0.', 'Leaving it false would make every sum unreachable.', 'Seeding the base case of a reachability table.'),
    N(9, 'Takes the numbers one at a time.', 'After x is processed the row covers every subset of the numbers so far.', 'A for … of loop over the values.', 'An index loop works the same; this form reads more plainly.', 'Adding one item at a time to a knapsack-style table.'),
    N(10, 'Walks the sums from half down to x.', 'Going downward means can[t − x] is still the value from before x, so x is used at most once.', 'A counting loop that stops at x, because smaller sums cannot include x.', 'Going upward would let x be reused, which is a different problem.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(11, 'Marks t reachable if it already was, or if t − x was reachable before x.', 'A subset reaching t either leaves x out or puts x in on top of a subset reaching t − x.', 'One || between the two cases, written back into slot t.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array updates in subset DP.'),
    N(14, 'Returns whether half of the total is reachable.', 'If one subset reaches half, the remaining numbers reach the other half.', 'Reads slot half and returns it.', 'Stopping as soon as can[half] turns true is a small speed-up.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · total)', space: 'O(total)', reason: 'Two nested loops touch each (number, sum up to half) pair at most once; only one row of half + 1 truth values is kept.' },
  run({ nums }, t) {
    const total = sumOf(nums);
    const start = rowPic('nums', nums.map(S), null);
    t.emit('total', 2, `The numbers add up to ${S(total)}.`, start, [['total', total]]);
    t.emit('odd?', 3, total % 2 === 1 ? `${S(total)} is odd, so it cannot be split into two equal whole halves.` : `${S(total)} is even, so an equal split might exist.`, start, [['total', total]]);
    if (total % 2 === 1) {
      t.emit('odd', 4, 'Return false without any table: an odd total has no equal split.', start, [['answer', 'false']]);
      return false;
    }
    const half = total / 2;
    t.emit('half', 6, `Each half must add up to ${S(half)}.`, start, [['half', half]]);
    const can = new Array<boolean>(half + 1).fill(false);
    t.emit('init', 7, `can = ${S(half + 1)} slots of F: no sum is known to be reachable yet.`, rowPic('can[t]', can.map(tf), null), [['half', half]]);
    can[0] = true;
    t.emit('zero', 8, 'can[0] = T: taking no numbers makes the sum 0.', rowPic('can[t]', can.map(tf), 0), [['can[0]', 'true']]);
    traceCanRow(nums, half, t, can, 9, 10, 11);
    const out = can[half] ?? false;
    t.emit('answer', 14, out ? `can[${S(half)}] is T: the numbers split into two halves of ${S(half)}.` : `can[${S(half)}] is F: no subset reaches ${S(half)}, so no equal split.`, rowPic('can[t]', can.map(tf), half), [['answer', S(out)]]);
    return out;
  },
  oracle: ({ nums }) => {
    const total = sumOf(nums);
    return allSubsetSums(nums).some((s) => 2 * s === total);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of positive whole numbers. Decide whether they can be split into two groups, every number in exactly one group, so that both groups have the same sum.',
    inputFormat: 'A comma-separated list of 1 to 6 whole numbers, each from 1 to 5.',
    outputFormat: 'true if such an equal split exists, otherwise false.',
    intuition: 'If the two groups are equal, each one holds exactly half of the total. So the question becomes: is there a subset whose sum is total / 2? The other numbers then form the second group on their own.',
    bruteForce: 'Check that the total is even, then recurse on (index, remaining half), trying to leave out or put in each number. Up to 2ⁿ choices, with many repeated (index, remaining) pairs.',
    optimal: 'If the total is odd, answer false. Otherwise keep one boolean row can[0 … half], start with can[0] true, and for each number x sweep t downward setting can[t] ||= can[t − x]. O(n · total) time, O(total) memory.',
    edgeCases: ['A single number can never be split into two equal non-overlapping groups, since all numbers are positive.', 'An odd total is impossible at once, without any search.', 'Equal numbers in pairs, such as 3, 3, always split.'],
    mistakes: ['Searching for a subset with the full total instead of half of it.', 'Forgetting the odd-total check and dividing to a fractional half.', 'Sweeping the row upward, which lets one number be counted in a half twice.'],
    hints: ['If both groups have the same sum, what must that sum be?', 'Once one group is chosen, is the other group free to choose?', 'This is the previous problem with a particular target. Which one?'],
    interview: 'Reduce to subset sum with target total / 2 after the parity check, then give the memo and the one-row table. Mention that the total bounds the table, so it is pseudo-polynomial.',
  },
  examples: [
    { name: 'Splits evenly', raw: { nums: '3, 1, 4, 2, 2' }, why: 'Total 12, half 6: 4 + 2 = 6, so true.' },
    { name: 'Even total, no split', raw: { nums: '2, 2, 3, 5' }, why: 'Total 12, half 6, but no subset makes 6: false, and the memo answers repeat visits.' },
    { name: 'Odd total', raw: { nums: '2, 3, 4' }, why: 'Total 9 is odd, so the answer is false at once.' },
    { name: 'One number', raw: { nums: '4' }, why: 'Total 4, half 2, but the only number is 4: false.' },
    { name: 'Twins', raw: { nums: '5, 5' }, why: 'Half is 5 and one 5 is enough: true.' },
  ],
  generate: (rand) => ({ nums: randomNums(rand, 1, 5, 6) }),
};

// ───────────────────────────── 445 Partition into two subsets with minimum difference ─────────────────────────────

const diffHeader = N(
  1,
  'Declares solve, which takes the list of numbers to split into two groups.',
  'The smallest possible difference depends only on the numbers themselves.',
  'The input object is destructured so the list can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Partition questions that compare two group sums.',
);

const diffTotal = N(2, 'Adds up all the numbers.', 'Once one group\'s sum a is known, the other group holds total − a, so the difference is |total − 2a|.', 'reduce with a running sum that starts at 0.', 'Tracking both group sums separately works but carries a value that the total already implies.', 'Turning a two-group question into a one-sum question.');

const diffBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether every number has been placed.', 'With no numbers left, group A\'s sum is final and the difference can be measured.', 'i < 0 means positions 0 … i are empty, so nothing remains to decide.', 'Counting placed numbers upward from 0 to n is the same idea read forward.', 'The base case of a recursion that decides one item per level.'),
  N(ret, 'Returns the difference between the two finished groups.', 'Group A holds a and group B holds total − a, so they differ by |total − 2a|.', 'Math.abs keeps the difference non-negative whichever group is larger.', 'Returning a and comparing later would need the total at every level.', 'Scoring a complete choice at the leaf of a search tree.'),
];

const diffBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Plain recursion: put each number in group A or B',
  idea: 'best(i, a) is the smallest difference reachable when the numbers 0 … i are still to be placed and group A already holds a. Each number goes into A or into B, so try both and keep the smaller result. All 2ⁿ splits are tried, and the same (i, a) pairs repeat.',
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  const best = (i, a) => {
    if (i < 0) {
      return Math.abs(total - 2 * a);
    }
    return Math.min(best(i - 1, a + nums[i]), best(i - 1, a));
  };
  return best(nums.length - 1, 0);
}`,
  syntaxLines: [6, 8, 10],
  notes: [
    diffHeader,
    diffTotal,
    N(3, 'Defines best(i, a): the smallest difference reachable from here, with group A already at a.', 'The answer is best(last index, 0), and each call decides one more number.', 'An arrow function that calls itself and reads nums and total from the outer scope.', 'Returning every reachable sum and scanning them afterwards also works but stores 2ⁿ values.', 'Top-down recursion over (index, sum so far).'),
    ...diffBaseNotes(4, 5),
    N(7, 'Tries number i in group A and in group B, and keeps the smaller difference.', 'Every number must go somewhere, and the best split uses whichever choice turns out better.', 'The first call adds nums[i] to a; the second leaves a alone, which puts it in B.', 'Both calls always run: unlike a yes-or-no search there is no early stop.', 'Minimising over a binary choice for each item.'),
    N(9, 'Starts with every number unplaced and group A empty.', 'That call explores every possible split.', 'One call with the last index and a = 0.', 'Starting from index 0 and moving forward is the same search.', 'Kicking off a top-down recursion from the full problem.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call below the leaves makes exactly two more, so the call tree has 2ⁿ⁺¹ − 1 nodes (63 for five numbers); the stack is at most n + 1 deep.' },
  run({ nums }, t) {
    const calls = new CallTree();
    const total = sumOf(nums);
    t.emit('total', 2, `The numbers add up to ${S(total)}, so a group with sum a leaves ${S(total)} − a for the other.`, calls.pic(), [['total', total]]);
    t.emit('define', 3, 'Define best(i, a): the least difference once numbers 0 … i are placed, with group A at a.', calls.pic(), [['n', nums.length]]);
    const go = (i: number, a: number): number => {
      calls.enter(`best(${S(i)},${S(a)})`);
      t.emit('call', 4, i < 0 ? `best(−1, ${S(a)}): every number is placed; group A holds ${S(a)}.` : `best(${S(i)}, ${S(a)}): number ${S(at(nums, i))} still has to go into A or B.`, calls.pic(), [['i', i], ['a', a], ['calls', calls.size]]);
      if (i < 0) {
        const d = Math.abs(total - 2 * a);
        calls.settle(S(d));
        t.emit('leaf', 5, `Groups of ${S(a)} and ${S(total - a)} differ by ${S(d)}.`, calls.pic(), [['returns', d]]);
        calls.pop();
        return d;
      }
      const x = at(nums, i);
      const inA = go(i - 1, a + x);
      const inB = go(i - 1, a);
      const r = Math.min(inA, inB);
      calls.settle(S(r));
      t.emit('min', 7, `best(${S(i)}, ${S(a)}) = min(${S(inA)} with ${S(x)} in A, ${S(inB)} with ${S(x)} in B) = ${S(r)}.`, calls.pic(), [['returns', r]]);
      calls.pop();
      return r;
    };
    const out = go(nums.length - 1, 0);
    calls.finish(S(out));
    t.emit('answer', 9, `The smallest difference is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const diffMemo: Approach<Nums, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but best(i, a) is stored in an n × (total + 1) table the first time it is found. Different early choices that give group A the same sum now share one answer, so the work drops to O(n · total).',
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  const memo = nums.map(() => new Array(total + 1).fill(-1));
  const best = (i, a) => {
    if (i < 0) {
      return Math.abs(total - 2 * a);
    }
    if (memo[i][a] !== -1) {
      return memo[i][a];
    }
    memo[i][a] = Math.min(best(i - 1, a + nums[i]), best(i - 1, a));
    return memo[i][a];
  };
  return best(nums.length - 1, 0);
}`,
  syntaxLines: [7, 10, 13, 15],
  notes: [
    diffHeader,
    diffTotal,
    N(3, 'Creates the memo: one row per number, one column per possible sum of group A, all -1.', 'A difference is never negative, so -1 safely means "not worked out yet".', 'nums.map builds a fresh row of total + 1 slots of -1 for every number.', 'A Map keyed by "i,a" works too and only stores the pairs that occur.', 'Memoisation of a function of two whole numbers.'),
    N(4, 'Defines best(i, a), the same question as before, now able to see the memo.', 'The recurrence does not change; only the bookkeeping around it does.', 'An arrow function that calls itself and reads memo, nums and total from outside.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers with shared state.'),
    ...diffBaseNotes(5, 6),
    N(8, 'Checks whether this (i, a) pair has been answered before.', 'Two different ways of filling group A with the same sum lead to the same future.', 'Any stored difference is 0 or more, so !== -1 means known.', 'Using null for unknown works the same way.', 'Cache look-ups before doing work.'),
    N(9, 'Returns the stored difference.', 'A repeated pair now costs one look-up instead of a whole subtree.', 'Reads memo[i][a] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    N(11, 'Tries number i in each group, keeps the smaller difference, and stores it.', 'Storing it is what makes every later visit to (i, a) cheap.', 'The same Math.min of two calls as before, written into memo[i][a].', 'Filling a reachable-sums row bottom-up (the optimal approach) needs no recursion.', 'Top-down dynamic programming.'),
    N(12, 'Returns the difference just stored.', 'The caller compares it with its other choice.', 'Reads memo[i][a] back and returns it.', 'Returning the Math.min directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    N(14, 'Starts with every number unplaced and group A empty.', 'That call explores every split, now with shared answers.', 'One call; the memo fills as it goes.', 'Nothing else is needed to start.', 'Kicking off a memoised recursion.'),
  ],
  complexity: { time: 'O(n · total)', space: 'O(n · total)', reason: 'There are at most n · (total + 1) different (i, a) pairs and each is worked out once; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ nums }, t) {
    const total = sumOf(nums);
    const memo: number[][] = nums.map(() => new Array<number>(total + 1).fill(-1));
    const cell = (i: number, c: number): string => {
      const v = memo[i]?.[c] ?? -1;
      return v === -1 ? '' : S(v);
    };
    const view = (cur: Pos | null, deps: Pos[] = []) => memoPic(nums, total + 1, cell, cur, deps);
    t.emit('total', 2, `The numbers add up to ${S(total)}.`, rowPic('nums', nums.map(S), null), [['total', total]]);
    t.emit('memo', 3, `The memo has ${S(nums.length)} rows and ${S(total + 1)} columns (a = 0 … ${S(total)}), all empty.`, view(null), [['total', total]]);
    t.emit('define', 4, 'Define best(i, a), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, a: number): number => {
      const cur: Pos | null = i >= 0 ? [i, a] : null;
      t.emit('call', 5, i < 0 ? `best(−1, ${S(a)}): every number is placed.` : `best(${S(i)}, ${S(a)}): number ${S(at(nums, i))} is still to be placed.`, view(cur), [['i', i], ['a', a]]);
      if (i < 0) {
        const d = Math.abs(total - 2 * a);
        t.emit('leaf', 6, `Groups of ${S(a)} and ${S(total - a)} differ by ${S(d)}.`, view(null), [['returns', d]]);
        return d;
      }
      const known = memo[i]?.[a] ?? -1;
      t.emit('memo?', 8, known === -1 ? `The memo has nothing for (${S(i)}, ${S(a)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(a)}).`, view(cur), [['memo[i][a]', known]]);
      if (known !== -1) {
        t.emit('hit', 9, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const x = at(nums, i);
      const inA = go(i - 1, a + x);
      const inB = go(i - 1, a);
      const r = Math.min(inA, inB);
      const row = memo[i];
      if (row !== undefined) row[a] = r;
      const deps: Pos[] = i > 0 ? [[i - 1, a + x], [i - 1, a]] : [];
      t.emit('store', 11, `memo[${S(i)}][${S(a)}] = min(${S(inA)}, ${S(inB)}) = ${S(r)}.`, view(cur, deps), [['memo[i][a]', r]]);
      t.emit('return', 12, `best(${S(i)}, ${S(a)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(nums.length - 1, 0);
    t.emit('answer', 14, `The smallest difference is ${S(out)}.`, view(null), [['answer', out]]);
    return out;
  },
};

export const minSubsetDifference: AlgorithmDef<Nums, number> = {
  id: 'min-subset-difference',
  title: 'Partition into two subsets with minimum difference',
  source: credit(330, 'Partition a set into two subsets with minimum absolute sum difference', 445, 'partition-a-set-into-two-subsets-with-minimum-absolute-sum-difference'),
  family: 'dp',
  catalogueIds: ['t0330'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 6, commas between. 1 to 5 numbers.' }],
  limits: '1 to 5 numbers, each from 1 to 6. (The original allows much larger inputs, bounded by n · sum ≤ 10⁶ and values up to 10⁴; Odyssey stops here because the plain recursion always tries every split, 63 calls for five numbers, and that tree must stay short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Nums> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 5, lo: 1, hi: 6 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Reachable sums up to half, then the closest one',
  approaches: [diffBrute, diffMemo],
  listing: `function solve({ nums }) {
  const total = nums.reduce((a, b) => a + b, 0);
  const half = Math.floor(total / 2);
  const can = new Array(half + 1).fill(false);
  can[0] = true;
  for (const x of nums) {
    for (let t = half; t >= x; t--) {
      can[t] = can[t] || can[t - x];
    }
  }
  let low = half;
  while (!can[low]) {
    low--;
  }
  return total - 2 * low;
}`,
  syntaxLines: [9, 10, 14, 16],
  notes: [
    diffHeader,
    diffTotal,
    N(3, 'Works out the largest sum the smaller group could have.', 'The smaller group holds at most half the total, and the difference shrinks as it gets closer to half.', 'Math.floor rounds down when the total is odd.', 'Scanning all sums up to total works too but checks each split twice.', 'Bounding a search by symmetry.'),
    N(4, 'Makes one row: can[t] says whether some of the numbers seen so far add up to t.', 'Only sums up to half matter, because the other group is just the rest.', 'new Array(half + 1).fill(false) gives a slot for every sum from 0 to half.', 'A full table with one row per number keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(5, 'Marks sum 0 as reachable.', 'One group may be empty, and every other sum is built on top of 0.', 'A single assignment to slot 0.', 'Leaving it false would make every sum unreachable.', 'Seeding the base case of a reachability table.'),
    N(6, 'Takes the numbers one at a time.', 'After x is processed the row covers every subset of the numbers so far.', 'A for … of loop over the values.', 'An index loop works the same; this form reads more plainly.', 'Adding one item at a time to a knapsack-style table.'),
    N(7, 'Walks the sums from half down to x.', 'Going downward means can[t − x] is still the value from before x, so x is used at most once.', 'A counting loop that stops at x, because smaller sums cannot include x.', 'Going upward would let x be reused, which is a different problem.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(8, 'Marks t reachable if it already was, or if t − x was reachable before x.', 'A group reaching t either leaves x out or adds x to a group reaching t − x.', 'One || between the two cases, written back into slot t.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array updates in subset DP.'),
    N(11, 'Starts looking for the best group sum at half.', 'A group sum closest to half gives the smallest difference.', 'low begins at the top of the row and will only move down.', 'Scanning upward from 0 and remembering the last T works too.', 'Searching a finished DP row for the best entry.'),
    N(12, 'Keeps going while low is not a reachable sum.', 'Only sums some group can really make count as candidates.', 'The loop always stops, at 0 at the latest, because can[0] is true.', 'A for loop with a break would do the same.', 'Walking down to the nearest valid entry.'),
    N(13, 'Moves one sum lower.', 'The next lower sum is the next-closest to half.', 'A plain decrement.', 'Nothing smarter is needed: the row is at most half + 1 long.', 'Linear scans over small arrays.'),
    N(15, 'Returns the difference between the group with sum low and the rest.', 'The other group holds total − low, so the gap is total − 2 · low.', 'low ≤ half, so the result is never negative.', 'Math.abs is not needed here, because low is the smaller group.', 'Turning the best DP entry into the requested answer.'),
  ],
  complexity: { time: 'O(n · total)', space: 'O(total)', reason: 'The nested loops touch each (number, sum up to half) pair once, and the final scan is at most half + 1 steps; only one row of truth values is kept.' },
  run({ nums }, t) {
    const total = sumOf(nums);
    const half = Math.floor(total / 2);
    const start = rowPic('nums', nums.map(S), null);
    t.emit('total', 2, `The numbers add up to ${S(total)}.`, start, [['total', total]]);
    t.emit('half', 3, `The smaller group can hold at most ${S(half)}.`, start, [['half', half]]);
    const can = new Array<boolean>(half + 1).fill(false);
    t.emit('init', 4, `can = ${S(half + 1)} slots of F: no sum is known to be reachable yet.`, rowPic('can[t]', can.map(tf), null), [['half', half]]);
    can[0] = true;
    t.emit('zero', 5, 'can[0] = T: an empty group has sum 0.', rowPic('can[t]', can.map(tf), 0), [['can[0]', 'true']]);
    traceCanRow(nums, half, t, can, 6, 7, 8);
    let low = half;
    t.emit('scan', 11, `Start the search for the best group sum at ${S(half)}.`, rowPic('can[t]', can.map(tf), low), [['low', low]]);
    for (;;) {
      const ok = can[low] ?? true;
      t.emit('check', 12, ok ? `can[${S(low)}] is T: a group can hold exactly ${S(low)}.` : `can[${S(low)}] is F: no group adds up to ${S(low)}.`, rowPic('can[t]', can.map(tf), low), [['low', low]]);
      if (ok) break;
      low--;
      t.emit('down', 13, `Try the next lower sum, ${S(low)}.`, rowPic('can[t]', can.map(tf), low), [['low', low]]);
    }
    const out = total - 2 * low;
    t.emit('answer', 15, `Groups of ${S(low)} and ${S(total - low)} differ by ${S(out)}, the smallest possible.`, rowPic('can[t]', can.map(tf), low), [['answer', out]]);
    return out;
  },
  oracle: ({ nums }) => {
    const total = sumOf(nums);
    return Math.min(...allSubsetSums(nums).map((s) => Math.abs(total - 2 * s)));
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of positive whole numbers. Put every number into one of two groups (a group may end up empty) so that the two group sums are as close as possible. Report the smallest possible absolute difference between the two sums.',
    inputFormat: 'A comma-separated list of 1 to 5 whole numbers, each from 1 to 6.',
    outputFormat: 'One whole number: the smallest possible absolute difference between the two group sums.',
    intuition: 'Once one group\'s sum s is fixed, the other group is total − s, and the difference is |total − 2s|. So find every sum a subset can make, and pick the one closest to half of the total.',
    bruteForce: 'Recurse over the numbers, putting each one in group A or group B, and score each finished split by |total − 2a|. That tries all 2ⁿ splits.',
    optimal: 'Build one boolean row can[0 … ⌊total / 2⌋] of reachable subset sums, sweeping downward for each number, then walk down from half to the first reachable sum low. Answer total − 2 · low. O(n · total) time, O(total) memory.',
    edgeCases: ['A single number leaves the other group empty, so the answer is that number.', 'If an equal split exists the answer is 0.', 'When the total is odd the answer is at least 1.'],
    mistakes: ['Scanning for the largest reachable sum above half, which gives a negative or doubled difference.', 'Forgetting that can[0] is true, so the scan could run past the start of the row.', 'Sweeping the row upward, which lets one number count twice.'],
    hints: ['If one group adds up to s, what does the other group add up to?', 'Which values of s make |total − 2s| small?', 'Can the subset-sum row from the earlier problem tell you every possible s at once?'],
    interview: 'Express the difference as total − 2s, build the reachable-sums row up to total / 2, then scan down. Mention that this is the same table as subset sum, read out differently.',
  },
  examples: [
    { name: 'Close but not equal', raw: { nums: '4, 1, 5, 3' }, why: 'Total 13: the best is 6 against 7, a difference of 1; the final scan steps down once.' },
    { name: 'Equal split', raw: { nums: '2, 1, 1' }, why: 'Total 4: 2 against 1 + 1, so 0; the memo reuses a repeated pair.' },
    { name: 'One number', raw: { nums: '5' }, why: 'The other group is empty, so the difference is 5 and the scan walks down to 0.' },
    { name: 'Lopsided', raw: { nums: '5, 5, 1' }, why: 'Total 11: 5 + 1 against 5 gives 1.' },
  ],
  generate: (rand) => ({ nums: randomNums(rand, 1, 6, 5) }),
};

// ───────────────────────────── 446 Count subsets with sum K ─────────────────────────────

const MOD = 1_000_000_007;

/** Line numbers the shared counting traces report against. */
interface WaysLines {
  readonly check: number;
  readonly base: number;
  readonly memo?: number | undefined;
  readonly hit?: number | undefined;
  readonly combine: number;
  readonly ret?: number | undefined;
}

type Tracer = import('../../tracer.js').Tracer;

/** Traces ways(i, t), the number of subsets of nums[0 … i] adding up to t, on a call tree. */
function traceWaysCalls(nums: ReadonlyArray<number>, target: number, t: Tracer, calls: CallTree, L: WaysLines): number {
  const go = (i: number, rest: number): number => {
    calls.enter(`ways(${S(i)},${S(rest)})`);
    t.emit('call', L.check, i < 0 ? `ways(−1, ${S(rest)}): every number has been decided.` : `ways(${S(i)}, ${S(rest)}): number ${S(at(nums, i))} can be skipped or taken.`, calls.pic(), [['i', i], ['t', rest], ['calls', calls.size]]);
    if (i < 0) {
      const r = rest === 0 ? 1 : 0;
      calls.settle(S(r));
      t.emit('base', L.base, r === 1 ? 'Returns 1: the numbers taken on this branch add up exactly, so this is one subset.' : `Returns 0: this branch is still ${S(rest)} short, so it is not a subset that counts.`, calls.pic(), [['returns', r]]);
      calls.pop();
      return r;
    }
    const x = at(nums, i);
    const skip = go(i - 1, rest);
    const fits = x <= rest;
    const take = fits ? go(i - 1, rest - x) : 0;
    const r = (skip + take) % MOD;
    calls.settle(S(r));
    t.emit('add', L.combine, fits ? `ways(${S(i)}, ${S(rest)}) = ${S(skip)} without ${S(x)} + ${S(take)} with it = ${S(r)}.` : `ways(${S(i)}, ${S(rest)}) = ${S(skip)}: ${S(x)} is bigger than ${S(rest)}, so only skipping it counts.`, calls.pic(), [['returns', r]]);
    calls.pop();
    return r;
  };
  return go(nums.length - 1, target);
}

/** Traces ways(i, t) with a memo table of counts (-1 = unknown). */
function traceWaysMemo(nums: ReadonlyArray<number>, target: number, t: Tracer, memo: number[][], L: WaysLines): number {
  const cell = (i: number, c: number): string => {
    const v = memo[i]?.[c] ?? -1;
    return v === -1 ? '' : S(v);
  };
  const view = (cur: Pos | null, deps: Pos[] = []) => memoPic(nums, target + 1, cell, cur, deps);
  const go = (i: number, rest: number): number => {
    const cur: Pos | null = i >= 0 ? [i, rest] : null;
    t.emit('call', L.check, i < 0 ? `ways(−1, ${S(rest)}): every number has been decided.` : `ways(${S(i)}, ${S(rest)}) is not a base case.`, view(cur), [['i', i], ['t', rest]]);
    if (i < 0) {
      const r = rest === 0 ? 1 : 0;
      t.emit('base', L.base, r === 1 ? 'Returns 1: this branch adds up exactly.' : `Returns 0: this branch is ${S(rest)} short.`, view(null), [['returns', r]]);
      return r;
    }
    const known = memo[i]?.[rest] ?? -1;
    t.emit('memo?', L.memo ?? L.check, known === -1 ? `The memo has nothing for (${S(i)}, ${S(rest)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(rest)}).`, view(cur), [['memo[i][t]', known]]);
    if (known !== -1) {
      t.emit('hit', L.hit ?? L.check, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
      return known;
    }
    const x = at(nums, i);
    const skip = go(i - 1, rest);
    const fits = x <= rest;
    const take = fits ? go(i - 1, rest - x) : 0;
    const r = (skip + take) % MOD;
    const row = memo[i];
    if (row !== undefined) row[rest] = r;
    const deps: Pos[] = i > 0 ? (fits ? [[i - 1, rest], [i - 1, rest - x]] : [[i - 1, rest]]) : [];
    t.emit('store', L.combine, fits ? `memo[${S(i)}][${S(rest)}] = ${S(skip)} without ${S(x)} + ${S(take)} with it = ${S(r)}.` : `memo[${S(i)}][${S(rest)}] = ${S(skip)}: ${S(x)} does not fit into ${S(rest)}.`, view(cur, deps), [['memo[i][t]', r]]);
    t.emit('return', L.ret ?? L.combine, `ways(${S(i)}, ${S(rest)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
    return r;
  };
  return go(nums.length - 1, target);
}

/** Traces the one-row counting loop: ways[t] += ways[t − x], sweeping t downward. */
function traceWaysRow(nums: ReadonlyArray<number>, target: number, t: Tracer, ways: number[], outer: number, inner: number, update: number): void {
  const cells = () => ways.map(S);
  for (const x of nums) {
    t.emit('number', outer, `Add the number ${S(x)}. The row still counts subsets of the numbers before it.`, rowPic('ways[t]', cells(), null), [['x', x]]);
    t.emit('range', inner, x > target ? `${S(x)} is bigger than ${S(target)}, so no counted sum can use it; the inner loop does not run.` : `Sweep t from ${S(target)} down to ${S(x)}, so each sum reads counts from before ${S(x)}.`, rowPic('ways[t]', cells(), null), [['x', x]]);
    for (let s = target; s >= x; s--) {
      const before = ways[s] ?? 0;
      const from = ways[s - x] ?? 0;
      ways[s] = (before + from) % MOD;
      t.emit('update', update, x === 0 ? `ways[${S(s)}] = ${S(before)} + ${S(from)} = ${S(ways[s] ?? 0)}: a 0 can join any subset without changing its sum, so the count doubles.` : `ways[${S(s)}] = ${S(before)} without ${S(x)} + ${S(from)} with it (from ways[${S(s - x)}]) = ${S(ways[s] ?? 0)}.`, rowPic('ways[t]', cells(), s, [s - x]), [['x', x], ['t', s]]);
    }
  }
}

const countHeader = N(
  1,
  'Declares solve, which takes the list of numbers and the sum k to count.',
  'The number of matching subsets depends only on the numbers and k.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting DPs over subsets of a list.',
);

const modNote = N(2, 'Names the modulus 1,000,000,007 that the count is reported under.', 'With many numbers the count can grow past what an int holds, so the original asks for it modulo this prime.', 'A constant used after every addition; within Odyssey\'s limits it never actually changes a value.', 'Taking the remainder only at the end would let intermediate sums overflow in fixed-size integers.', 'Counting problems whose answers grow exponentially.');

const waysBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether every number has been decided.', 'Only when no numbers are left can a branch be judged as one finished subset.', 'i < 0 means positions 0 … i are empty.', 'Stopping early at t === 0 would miss subsets that add zeros; here every number is positive, but the full check is the safe habit.', 'The base case of a counting recursion over items.'),
  N(ret, 'Counts 1 if this finished subset adds up exactly, otherwise 0.', 'Each leaf of the recursion stands for one subset, so it contributes one or nothing.', 'A conditional expression on t === 0.', 'Returning a boolean and converting later would only add noise.', 'Turning a complete choice into a count.'),
];

const countRecNote = (line: number) => N(line, 'Defines ways(i, t): how many subsets of the numbers at positions 0 … i add up to exactly t.', 'The answer is ways(last index, k), and each call decides one number.', 'An arrow function that calls itself by name and reads nums from the outer scope.', 'Walking forward from index 0 is the same idea; walking backward makes i < 0 the stop.', 'Top-down recursion over (index, remaining sum).');

const countAddNote = (line: number, memo: boolean) =>
  N(line, memo ? 'Adds the subsets without number i to those with it, and stores the count.' : 'Adds the subsets that leave number i out to the subsets that take it.', 'Every subset either contains number i or does not, and no subset is in both groups, so the counts add.', 'The take part is 0 when nums[i] is bigger than t; the sum is reduced modulo MOD.', memo ? 'Filling a single row bottom-up (the optimal approach) needs no recursion.' : 'Both branches always run, because a count needs every subset, not just the first one found.', 'The sum rule for counting by cases.');

const countStartNote = (line: number) => N(line, 'Starts the count with every number available and the full sum k.', 'That call counts exactly the subsets the problem asks about.', 'One call with the last index and k.', 'Nothing else is needed to start.', 'Kicking off a top-down recursion from the full problem.');

const countBrute: Approach<NumsK, number> = {
  key: 'brute',
  name: 'Plain recursion: count with and without each number',
  idea: 'ways(i, t) counts the subsets of the numbers 0 … i that add up to t: those without number i plus those with it. Every subset becomes one leaf, so the calls can double with every number, and the same (i, t) pairs are counted again and again.',
  listing: `function solve({ nums, k }) {
  const MOD = 1000000007;
  const ways = (i, t) => {
    if (i < 0) {
      return t === 0 ? 1 : 0;
    }
    return (ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD;
  };
  return ways(nums.length - 1, k);
}`,
  syntaxLines: [6, 8, 10],
  notes: [countHeader, modNote, countRecNote(3), ...waysBaseNotes(4, 5), countAddNote(7, false), countStartNote(9)],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, so the calls form a binary tree with up to 2ⁿ⁺¹ − 1 nodes; the call stack is at most n + 1 deep.' },
  run({ nums, k }, t) {
    const calls = new CallTree();
    t.emit('mod', 2, 'Counts are kept modulo 1,000,000,007, as the original asks.', calls.pic(), [['MOD', MOD]]);
    t.emit('define', 3, `Define ways(i, t) and count the subsets adding up to ${S(k)}.`, calls.pic(), [['k', k]]);
    const out = traceWaysCalls(nums, k, t, calls, { check: 4, base: 5, combine: 7 });
    calls.finish(S(out));
    t.emit('answer', 9, `${S(out)} subset${out === 1 ? '' : 's'} add up to ${S(k)}, counted with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const countMemo: Approach<NumsK, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same count, but ways(i, t) is stored in an n × (k + 1) table the first time it is found and read back after that. Each pair is counted once, so the work drops to O(n · k), at the cost of the table and the call stack.',
  listing: `function solve({ nums, k }) {
  const MOD = 1000000007;
  const memo = nums.map(() => new Array(k + 1).fill(-1));
  const ways = (i, t) => {
    if (i < 0) {
      return t === 0 ? 1 : 0;
    }
    if (memo[i][t] !== -1) {
      return memo[i][t];
    }
    memo[i][t] = (ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD;
    return memo[i][t];
  };
  return ways(nums.length - 1, k);
}`,
  syntaxLines: [7, 10, 13, 15],
  notes: [
    countHeader,
    modNote,
    N(3, 'Creates the memo: one row per number, one column per sum from 0 to k, all -1.', 'A count is never negative, so -1 safely means "not worked out yet".', 'nums.map builds a fresh row of k + 1 slots of -1 for every number.', 'A Map keyed by "i,t" works too and stores only the pairs visited.', 'Memoisation of a function of two whole numbers.'),
    countRecNote(4),
    ...waysBaseNotes(5, 6),
    N(8, 'Checks whether this (i, t) pair has been counted before.', 'A known count can be returned at once instead of recounting a whole subtree.', 'Any stored count is 0 or more, so !== -1 means known.', 'Using null for unknown works the same way.', 'Cache look-ups before doing work.'),
    N(9, 'Returns the stored count.', 'A repeated pair now costs one look-up instead of a whole subtree.', 'Reads memo[i][t] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    countAddNote(11, true),
    N(12, 'Returns the count just stored.', 'The caller adds it into its own count.', 'Reads memo[i][t] back and returns it.', 'Returning the sum directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    countStartNote(14),
  ],
  complexity: { time: 'O(n · k)', space: 'O(n · k)', reason: 'There are n · (k + 1) different (i, t) pairs and each is counted once with constant work; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ nums, k }, t) {
    const memo: number[][] = nums.map(() => new Array<number>(k + 1).fill(-1));
    const empty = memoPic(nums, k + 1, () => '', null);
    t.emit('mod', 2, 'Counts are kept modulo 1,000,000,007, as the original asks.', empty, [['MOD', MOD]]);
    t.emit('memo', 3, `The memo has ${S(nums.length)} rows and ${S(k + 1)} columns, all unknown.`, empty, [['k', k]]);
    t.emit('define', 4, 'Define ways(i, t), which reads and fills the memo.', empty, [['memo', 'empty']]);
    const out = traceWaysMemo(nums, k, t, memo, { check: 5, base: 6, memo: 8, hit: 9, combine: 11, ret: 12 });
    const fin = memoPic(nums, k + 1, (i, c) => { const v = memo[i]?.[c] ?? -1; return v === -1 ? '' : S(v); }, null);
    t.emit('answer', 14, `${S(out)} subset${out === 1 ? '' : 's'} add up to ${S(k)}.`, fin, [['answer', out]]);
    return out;
  },
};

interface NumsK {
  readonly nums: number[];
  readonly k: number;
}

export const countSubsetsSumK: AlgorithmDef<NumsK, number> = {
  id: 'count-subsets-sum-k',
  title: 'Count subsets with sum K',
  source: credit(731, 'Count subsets with sum K', 446, 'count-subsets-with-sum-k'),
  family: 'dp',
  catalogueIds: ['t0731'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 10, commas between. 1 to 6 numbers.' },
    { name: 'k', label: 'Sum K', hint: 'A whole number from 1 to 15.' },
  ],
  limits: '1 to 6 numbers, each from 1 to 10; K from 1 to 15. The answer is reported modulo 1,000,000,007, which never changes it at this size. (The original allows up to 100 numbers and K up to 1,000; Odyssey stops here so the plain recursion, at most 127 calls, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<NumsK> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 10 });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, 15);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
  optimalName: 'Bottom-up, one row of counts',
  approaches: [countBrute, countMemo],
  listing: `function solve({ nums, k }) {
  const MOD = 1000000007;
  const ways = new Array(k + 1).fill(0);
  ways[0] = 1;
  for (const x of nums) {
    for (let t = k; t >= x; t--) {
      ways[t] = (ways[t] + ways[t - x]) % MOD;
    }
  }
  return ways[k];
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    countHeader,
    modNote,
    N(3, 'Makes one row: ways[t] counts the subsets of the numbers seen so far that add up to t.', 'Before any number is looked at, no positive sum can be made in any way.', 'new Array(k + 1).fill(0) gives a slot for every sum from 0 to k.', 'A full table with one row per number works but keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(4, 'Counts the empty subset once, as a way to make 0.', 'Every subset is built by adding numbers on top of the empty one.', 'A single assignment to slot 0.', 'Leaving it 0 would make every count 0.', 'Seeding the base case of a counting table.'),
    N(5, 'Takes the numbers one at a time.', 'After x is processed the row counts every subset of the numbers so far.', 'A for … of loop over the values.', 'An index loop works the same; this form reads more plainly.', 'Adding one item at a time to a knapsack-style table.'),
    N(6, 'Walks the sums from k down to x.', 'Going downward means ways[t − x] is still the count from before x, so x is used at most once per subset.', 'A counting loop that stops at x, because smaller sums cannot include x.', 'Going upward would count subsets that use x twice.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(7, 'Adds the subsets that take x to those that leave it out.', 'Subsets reaching t without x are already in ways[t]; those with x are the ones that reached t − x before.', 'One addition reduced modulo MOD, written back into slot t.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array counting in subset DP.'),
    N(10, 'Returns the count for k.', 'After every number has been processed the row covers all subsets.', 'Reads slot k and returns it.', 'Nothing else is needed: the other slots were only stepping stones.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · k)', space: 'O(k)', reason: 'Two nested loops touch each (number, sum) pair at most once with one addition; only one row of k + 1 counts is kept.' },
  run({ nums, k }, t) {
    t.emit('mod', 2, 'Counts are kept modulo 1,000,000,007, as the original asks.', rowPic('nums', nums.map(S), null), [['MOD', MOD]]);
    const ways = new Array<number>(k + 1).fill(0);
    t.emit('init', 3, `ways = ${S(k + 1)} zeros: no sum can be made yet.`, rowPic('ways[t]', ways.map(S), null), [['k', k]]);
    ways[0] = 1;
    t.emit('zero', 4, 'ways[0] = 1: the empty subset makes 0 in exactly one way.', rowPic('ways[t]', ways.map(S), 0), [['ways[0]', 1]]);
    traceWaysRow(nums, k, t, ways, 5, 6, 7);
    const out = ways[k] ?? 0;
    t.emit('answer', 10, `ways[${S(k)}] = ${S(out)}: that many subsets add up to ${S(k)}.`, rowPic('ways[t]', ways.map(S), k), [['answer', out]]);
    return out;
  },
  oracle: ({ nums, k }) => allSubsetSums(nums).filter((s) => s === k).length % MOD,
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of positive whole numbers and a sum K. Count how many subsets add up to exactly K. Subsets are told apart by which positions they use, so two equal numbers at different positions give different subsets. Report the count modulo 1,000,000,007.',
    inputFormat: 'A comma-separated list of 1 to 6 whole numbers, each from 1 to 10, and K from 1 to 15.',
    outputFormat: 'One whole number: the count of subsets with sum K, modulo 1,000,000,007.',
    intuition: 'Split the subsets by whether they use the last number. Those that do not are subsets of the rest adding up to K; those that do are subsets of the rest adding up to K minus that number. The two groups never overlap, so their counts add.',
    bruteForce: 'Recurse on (index, remaining sum): count without the number plus count with it, and score each finished branch 1 if the remainder is 0. Every subset becomes a leaf, so up to 2ⁿ leaves.',
    optimal: 'Keep one row ways[0 … K] with ways[0] = 1. For each number x sweep t downward and add ways[t − x] into ways[t], modulo 1,000,000,007. O(n · K) time, O(K) memory.',
    edgeCases: ['No subset reaches K: the answer is 0.', 'Equal numbers at different positions count separately, so 4, 4 with K = 4 gives 2.', 'A number larger than K can never be taken and only the skip branch counts.'],
    mistakes: ['Stopping a branch as soon as the remainder hits 0, which breaks as soon as zeros are allowed (see the next problem).', 'Sweeping upward in the one-row loop, which counts subsets that reuse a number.', 'Forgetting ways[0] = 1, which makes every count 0.'],
    hints: ['Every subset either uses the last number or it does not. Can a subset be in both groups?', 'What should a branch that has used every number report?', 'Which earlier problem has the same table with true/false in place of counts?'],
    interview: 'Give the sum-rule recurrence, memoise on (index, sum), then compress to one row swept right to left. Mention the modulus and that positions, not values, tell subsets apart.',
  },
  examples: [
    { name: 'Three ways', raw: { nums: '2, 3, 5, 1, 4', k: '5' }, why: '2 + 3, 5 alone and 1 + 4 all make 5, so the count is 3.' },
    { name: 'Equal numbers', raw: { nums: '4, 4, 4', k: '8' }, why: 'Any two of the three 4s make 8, so 3 subsets; the memo answers repeat pairs.' },
    { name: 'None', raw: { nums: '7, 9', k: '3' }, why: 'Both numbers are bigger than 3, so the count is 0.' },
    { name: 'Smallest K', raw: { nums: '1, 1, 1', k: '1' }, why: 'Each single 1 is its own subset: 3.' },
  ],
  generate: (rand) => ({ nums: randomNums(rand, 1, 10, 6), k: S(randInt(rand, 1, 15)) }),
};

// ───────────────────────────── 447 Count partitions with given difference ─────────────────────────────

interface NumsD {
  readonly nums: number[];
  readonly d: number;
}

const cpHeader = N(
  1,
  'Declares solve, which takes the list of numbers and the required difference d.',
  'The number of valid splits depends only on the numbers and d.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Partition questions that reduce to counting subsets.',
);

const cpPrelude = [
  cpHeader,
  N(2, 'Names the modulus 1,000,000,007 that the count is reported under.', 'With many numbers the count of splits can grow huge, so the original asks for it modulo this prime.', 'A constant used after every addition; within Odyssey\'s limits it never actually changes a value.', 'Taking the remainder only at the end would let intermediate sums overflow in fixed-size integers.', 'Counting problems whose answers grow exponentially.'),
  N(3, 'Adds up all the numbers.', 'If the bigger group is S1 and the smaller S2, then S1 + S2 = total and S1 − S2 = d, so S2 = (total − d) / 2.', 'reduce with a running sum that starts at 0.', 'A for loop that adds each number works the same way.', 'Turning a two-group condition into one target sum.'),
  N(4, 'Checks whether (total − d) / 2 is a whole number that is not negative.', 'A smaller group cannot have a negative or fractional sum, so no split can work otherwise.', 'total < d catches the negative case; an odd total − d catches the fractional one.', 'Skipping this check would ask the DP for an impossible target.', 'Feasibility checks before a reduced problem.'),
  N(5, 'Returns 0 when no split can have difference d.', 'There is nothing to count.', 'An early return that ends solve at once.', 'Letting a DP run on a bad target would need extra guards.', 'Early exits for impossible inputs.'),
];

const cpBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether every number has been decided.', 'A branch can only be judged once every number, zeros included, has been placed in one group or the other.', 'i < 0 means positions 0 … i are empty.', 'Stopping early when t reaches 0 would miss the zeros still to come, each of which doubles the count.', 'The base case of a counting recursion over items.'),
  N(ret, 'Counts 1 if the smaller group came out exactly right, otherwise 0.', 'Each leaf of the recursion is one full split of the numbers, so it contributes one or nothing.', 'A conditional expression on t === 0.', 'Returning a boolean and converting later would only add noise.', 'Turning a complete choice into a count.'),
];

const cpRecNote = (line: number) => N(line, 'Defines ways(i, t): how many subsets of the numbers at positions 0 … i add up to exactly t.', 'Each subset adding up to (total − d) / 2 is the smaller group of exactly one valid split.', 'An arrow function that calls itself by name and reads nums from the outer scope.', 'Tracking both group sums directly also works but needs a bigger state.', 'Top-down recursion over (index, remaining sum).');

const cpAddNote = (line: number, memo: boolean) =>
  N(line, memo ? 'Adds the subsets without number i to those with it, and stores the count.' : 'Adds the subsets that leave number i out to the subsets that take it.', 'Every subset either contains number i or does not, so the counts add; a 0 fits every t, so it doubles the count.', 'The take part is 0 when nums[i] is bigger than t; the sum is reduced modulo MOD.', memo ? 'Filling a single row bottom-up (the optimal approach) needs no recursion.' : 'Both branches always run, because a count needs every subset.', 'The sum rule for counting by cases.');

const cpStartNote = (line: number) => N(line, 'Counts the subsets that add up to (total − d) / 2.', 'Each such subset is the smaller group of one split with difference d.', 'One call with the last index and the reduced target.', 'Counting the bigger group, (total + d) / 2, gives the same number.', 'Reducing a partition count to a subset count.');

/** The prelude shared by all three approaches; returns the target, or null after emitting the early exit. */
function cpStart(nums: ReadonlyArray<number>, d: number, t: Tracer, viz: Viz): number | null {
  const total = sumOf(nums);
  t.emit('mod', 2, 'Counts are kept modulo 1,000,000,007, as the original asks.', viz, [['MOD', MOD]]);
  t.emit('total', 3, `The numbers add up to ${S(total)}.`, viz, [['total', total]]);
  const bad = total < d || (total - d) % 2 === 1;
  t.emit('ok?', 4, total < d ? `${S(total)} is less than ${S(d)}: even putting everything in one group cannot make the difference ${S(d)}.` : (total - d) % 2 === 1 ? `${S(total)} − ${S(d)} = ${S(total - d)} is odd, so the smaller group would need a fractional sum.` : `The smaller group must add up to (${S(total)} − ${S(d)}) / 2 = ${S((total - d) / 2)}.`, viz, [['total', total], ['d', d]]);
  if (bad) {
    t.emit('none', 5, 'Return 0: no split has this difference.', viz, [['answer', 0]]);
    return null;
  }
  return (total - d) / 2;
}

const cpBrute: Approach<NumsD, number> = {
  key: 'brute',
  name: 'Plain recursion counting subsets with the smaller sum',
  idea: 'A split with difference d has a smaller group adding up to (total − d) / 2, so count the subsets with that sum: those without each number plus those with it. Every subset becomes a leaf, so the calls can double with every number.',
  listing: `function solve({ nums, d }) {
  const MOD = 1000000007;
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < d || (total - d) % 2 === 1) {
    return 0;
  }
  const ways = (i, t) => {
    if (i < 0) {
      return t === 0 ? 1 : 0;
    }
    return (ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD;
  };
  return ways(nums.length - 1, (total - d) / 2);
}`,
  syntaxLines: [6, 10, 12, 14],
  notes: [...cpPrelude, cpRecNote(7), ...cpBaseNotes(8, 9), cpAddNote(11, false), cpStartNote(13)],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, so the calls form a binary tree with up to 2ⁿ⁺¹ − 1 nodes (every number 0 gives the full tree); the stack is at most n + 1 deep.' },
  run({ nums, d }, t) {
    const calls = new CallTree();
    const target = cpStart(nums, d, t, calls.pic());
    if (target === null) return 0;
    t.emit('define', 7, `Define ways(i, t) and count the subsets adding up to ${S(target)}.`, calls.pic(), [['target', target]]);
    const out = traceWaysCalls(nums, target, t, calls, { check: 8, base: 9, combine: 11 });
    calls.finish(S(out));
    t.emit('answer', 13, `${S(out)} split${out === 1 ? '' : 's'} have difference ${S(d)}, counted with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const cpMemo: Approach<NumsD, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same count of subsets adding up to (total − d) / 2, but ways(i, t) is stored in an n × (target + 1) table the first time it is found. Each pair is counted once, so the work drops to O(n · total).',
  listing: `function solve({ nums, d }) {
  const MOD = 1000000007;
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < d || (total - d) % 2 === 1) {
    return 0;
  }
  const target = (total - d) / 2;
  const memo = nums.map(() => new Array(target + 1).fill(-1));
  const ways = (i, t) => {
    if (i < 0) {
      return t === 0 ? 1 : 0;
    }
    if (memo[i][t] !== -1) {
      return memo[i][t];
    }
    memo[i][t] = (ways(i - 1, t) + (nums[i] <= t ? ways(i - 1, t - nums[i]) : 0)) % MOD;
    return memo[i][t];
  };
  return ways(nums.length - 1, target);
}`,
  syntaxLines: [6, 12, 15, 18, 20],
  notes: [
    ...cpPrelude,
    N(7, 'Works out the sum the smaller group must have.', 'Counting subsets with this sum counts the splits with difference d.', 'The check above made total − d even and not negative, so this is a whole number.', 'Writing the expression in every place works but repeats itself.', 'Naming the target of a reduced problem.'),
    N(8, 'Creates the memo: one row per number, one column per sum from 0 to target, all -1.', 'A count is never negative, so -1 safely means "not worked out yet".', 'nums.map builds a fresh row of target + 1 slots of -1 for every number.', 'A Map keyed by "i,t" works too and stores only the pairs visited.', 'Memoisation of a function of two whole numbers.'),
    cpRecNote(9),
    ...cpBaseNotes(10, 11),
    N(13, 'Checks whether this (i, t) pair has been counted before.', 'A known count can be returned at once instead of recounting a whole subtree.', 'Any stored count is 0 or more, so !== -1 means known.', 'Using null for unknown works the same way.', 'Cache look-ups before doing work.'),
    N(14, 'Returns the stored count.', 'A repeated pair now costs one look-up instead of a whole subtree.', 'Reads memo[i][t] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    cpAddNote(16, true),
    N(17, 'Returns the count just stored.', 'The caller adds it into its own count.', 'Reads memo[i][t] back and returns it.', 'Returning the sum directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    cpStartNote(19),
  ],
  complexity: { time: 'O(n · total)', space: 'O(n · total)', reason: 'There are n · (target + 1) different (i, t) pairs, with target at most total / 2, and each is counted once; the memo holds them all and the stack is up to n + 1 deep.' },
  run({ nums, d }, t) {
    const target = cpStart(nums, d, t, rowPic('nums', nums.map(S), null));
    if (target === null) return 0;
    const memo: number[][] = nums.map(() => new Array<number>(target + 1).fill(-1));
    const empty = memoPic(nums, target + 1, () => '', null);
    t.emit('target', 7, `Count the subsets adding up to ${S(target)}.`, empty, [['target', target]]);
    t.emit('memo', 8, `The memo has ${S(nums.length)} rows and ${S(target + 1)} columns, all unknown.`, empty, [['target', target]]);
    t.emit('define', 9, 'Define ways(i, t), which reads and fills the memo.', empty, [['memo', 'empty']]);
    const out = traceWaysMemo(nums, target, t, memo, { check: 10, base: 11, memo: 13, hit: 14, combine: 16, ret: 17 });
    const fin = memoPic(nums, target + 1, (i, c) => { const v = memo[i]?.[c] ?? -1; return v === -1 ? '' : S(v); }, null);
    t.emit('answer', 19, `${S(out)} split${out === 1 ? '' : 's'} have difference ${S(d)}.`, fin, [['answer', out]]);
    return out;
  },
};

export const countPartitionsDifference: AlgorithmDef<NumsD, number> = {
  id: 'count-partitions-difference',
  title: 'Count partitions with given difference',
  source: credit(722, 'Count partitions with given difference', 447, 'count-partitions-with-given-difference'),
  family: 'dp',
  catalogueIds: ['t0722'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 6, commas between. 1 to 6 numbers.' },
    { name: 'd', label: 'Difference d', hint: 'A whole number from 0 to 15.' },
  ],
  limits: '1 to 6 numbers, each from 0 to 6; d from 0 to 15. The answer is reported modulo 1,000,000,007, which never changes it at this size. (The original allows up to 200 numbers up to 50 and d up to 10,000; Odyssey stops here so the plain recursion, at most 127 calls, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<NumsD> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 0, hi: 6 });
    if (!nums.ok) return nums;
    const d = intValue(raw['d'], 'd', 0, 15);
    if (!d.ok) return d;
    return { ok: true, input: { nums: nums.input, d: d.input } };
  },
  optimalName: 'Reduce to a subset count, one row of counts',
  approaches: [cpBrute, cpMemo],
  listing: `function solve({ nums, d }) {
  const MOD = 1000000007;
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < d || (total - d) % 2 === 1) {
    return 0;
  }
  const target = (total - d) / 2;
  const ways = new Array(target + 1).fill(0);
  ways[0] = 1;
  for (const x of nums) {
    for (let t = target; t >= x; t--) {
      ways[t] = (ways[t] + ways[t - x]) % MOD;
    }
  }
  return ways[target];
}`,
  syntaxLines: [6, 13, 14, 16],
  notes: [
    ...cpPrelude,
    N(7, 'Works out the sum the smaller group must have.', 'Counting subsets with this sum counts the splits with difference d.', 'The check above made total − d even and not negative, so this is a whole number.', 'Writing the expression in every place works but repeats itself.', 'Naming the target of a reduced problem.'),
    N(8, 'Makes one row: ways[t] counts the subsets of the numbers seen so far that add up to t.', 'Before any number is looked at, only the sum 0 can be made.', 'new Array(target + 1).fill(0) gives a slot for every sum from 0 to target.', 'A full table with one row per number keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(9, 'Counts the empty subset once, as a way to make 0.', 'Every subset is built by adding numbers on top of the empty one.', 'A single assignment to slot 0.', 'Leaving it 0 would make every count 0.', 'Seeding the base case of a counting table.'),
    N(10, 'Takes the numbers one at a time.', 'After x is processed the row counts every subset of the numbers so far.', 'A for … of loop over the values.', 'An index loop works the same; this form reads more plainly.', 'Adding one item at a time to a knapsack-style table.'),
    N(11, 'Walks the sums from target down to x (down to 0 when x is 0).', 'Going downward means ways[t − x] is still the count from before x, so x is used at most once per subset.', 'A counting loop that stops at x; a 0 reaches every slot, including slot 0.', 'Going upward would count subsets that use x twice.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(12, 'Adds the subsets that take x to those that leave it out.', 'Subsets reaching t without x are already in ways[t]; those with x reached t − x before. For x = 0 that doubles the slot.', 'One addition reduced modulo MOD, written back into slot t.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array counting in subset DP.'),
    N(15, 'Returns the count for the target sum.', 'Each subset with that sum is the smaller group of exactly one valid split.', 'Reads slot target and returns it.', 'Nothing else is needed: the other slots were only stepping stones.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · total)', space: 'O(total)', reason: 'Two nested loops touch each (number, sum up to target) pair at most once with one addition; only one row of target + 1 counts is kept.' },
  run({ nums, d }, t) {
    const target = cpStart(nums, d, t, rowPic('nums', nums.map(S), null));
    if (target === null) return 0;
    t.emit('target', 7, `Count the subsets adding up to ${S(target)}.`, rowPic('nums', nums.map(S), null), [['target', target]]);
    const ways = new Array<number>(target + 1).fill(0);
    t.emit('init', 8, `ways = ${S(target + 1)} zeros: no sum has been counted yet.`, rowPic('ways[t]', ways.map(S), null), [['target', target]]);
    ways[0] = 1;
    t.emit('zero', 9, 'ways[0] = 1: the empty subset makes 0 in exactly one way.', rowPic('ways[t]', ways.map(S), 0), [['ways[0]', 1]]);
    traceWaysRow(nums, target, t, ways, 10, 11, 12);
    const out = ways[target] ?? 0;
    t.emit('answer', 15, `ways[${S(target)}] = ${S(out)}: that many splits have difference ${S(d)}.`, rowPic('ways[t]', ways.map(S), target), [['answer', out]]);
    return out;
  },
  oracle: ({ nums, d }) => {
    const total = sumOf(nums);
    return allSubsetSums(nums).filter((small) => total - small - small === d).length % MOD;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of non-negative whole numbers and a difference d. Count the ways to put every number into one of two groups so that the larger group sum minus the smaller group sum is exactly d. Numbers are told apart by position, so a 0 can sit in either group and gives two different splits. Report the count modulo 1,000,000,007.',
    inputFormat: 'A comma-separated list of 1 to 6 whole numbers, each from 0 to 6, and d from 0 to 15.',
    outputFormat: 'One whole number: the number of splits with difference d, modulo 1,000,000,007.',
    intuition: 'If the groups add up to S1 ≥ S2, then S1 + S2 = total and S1 − S2 = d, so S2 = (total − d) / 2. Each valid split is fixed by its smaller group, so count the subsets with that sum.',
    bruteForce: 'Check that (total − d) / 2 is a whole number that is not negative, then count subsets with that sum by recursion: without each number plus with it, scoring a finished branch 1 if the remainder is 0. Up to 2ⁿ leaves.',
    optimal: 'After the same check, keep one row ways[0 … target] with ways[0] = 1 and, for each number x, sweep t from target down to x adding ways[t − x] into ways[t]. O(n · total) time, O(total) memory.',
    edgeCases: ['total < d or an odd total − d: no split works and the answer is 0.', 'Every 0 doubles the count, because it can join either group without changing the sums.', 'd = 0 asks for equal groups; with 5, 5 the two splits put either 5 first.'],
    mistakes: ['Stopping a branch when the remaining sum hits 0, which drops the zeros still to be placed and undercounts.', 'Forgetting the parity check and dividing an odd number by 2.', 'Counting subsets with sum (total + d) / 2 and the smaller sum both, which counts every split twice.'],
    hints: ['Write two equations for S1 and S2. What does S2 equal?', 'Is a split decided once you know which numbers are in the smaller group?', 'What does a number 0 do to the count of subsets with a given sum?'],
    interview: 'Derive S2 = (total − d) / 2, handle the impossible cases, then reuse the count-subsets DP. Point out the zeros trap: the base case must be at the end of the list, not at a remainder of 0.',
  },
  examples: [
    { name: 'A zero doubles', raw: { nums: '3, 1, 2, 0', d: '2' }, why: 'The smaller group must make 2: {2} and {2, 0} both work, so 2 splits.' },
    { name: 'Repeated pairs', raw: { nums: '2, 2, 1, 1', d: '0' }, why: 'Each group must make 3: any 2 with any 1, so 4 splits; the memo answers repeat pairs.' },
    { name: 'Too big', raw: { nums: '1, 2, 3', d: '7' }, why: 'The total 6 is less than 7, so the answer is 0 at once.' },
    { name: 'Odd gap', raw: { nums: '4, 2', d: '1' }, why: '6 − 1 = 5 is odd, so no split works: 0.' },
    { name: 'All zeros', raw: { nums: '0, 0', d: '0' }, why: 'Both zeros can go either way: 4 splits, all with difference 0.' },
  ],
  generate: (rand) => ({ nums: randomNums(rand, 0, 6, 6), d: S(rand() < 0.2 ? 0 : randInt(rand, 0, 15)) }),
};

// ───────────────────────────── 448 0/1 Knapsack ─────────────────────────────

interface Knap {
  readonly weights: number[];
  readonly values: number[];
  readonly capacity: number;
}

const knapHeader = N(
  1,
  'Declares solve, which takes the item weights, the item values and the bag capacity.',
  'The best total value depends only on the items and how much the bag can hold.',
  'The input object is destructured so all three can be used by name.',
  'Parallel arrays keep the input simple; a list of {weight, value} objects works too.',
  'Any 0/1 knapsack: each item taken whole or not at all.',
);

const knapRecNote = (line: number) => N(line, 'Defines best(i, w): the most value from items 0 … i in a bag with w capacity left.', 'The answer is best(last item, capacity), and each call decides one item.', 'An arrow function that calls itself and reads weights and values from the outer scope.', 'Walking forward from item 0 is the same idea; walking backward makes i < 0 the stop.', 'Top-down recursion over (item, remaining capacity).');

const knapBaseNotes = (check: number, ret: number) => [
  N(check, 'Checks whether every item has been decided.', 'With no items left, nothing more can be added to the bag.', 'i < 0 means positions 0 … i are empty.', 'Stopping when w reaches 0 also works, since every weight is at least 1, but this check is simpler.', 'The base case of a recursion that decides one item per level.'),
  N(ret, 'Returns 0: no items left means no more value.', 'The value already packed is counted by the callers, not here.', 'An early return that ends this call at once.', 'No other value fits an empty choice.', 'Base cases that anchor a maximum-value recursion.'),
];

const knapMaxNote = (line: number, memo: boolean) =>
  N(line, memo ? 'Takes the better of leaving item i out or packing it, and stores the result.' : 'Takes the better of leaving item i out or packing it.', 'Each item is either in the bag or not, and the best packing is the better of the two cases.', 'Skip gives best(i − 1, w); take, only if weights[i] fits, gives values[i] plus best(i − 1, w − weights[i]).', memo ? 'Filling one row bottom-up (the optimal approach) needs no recursion.' : 'Using 0 when the item does not fit is safe because skipping always gives at least 0.', 'The take-or-skip maximum of 0/1 knapsack.');

const knapStartNote = (line: number) => N(line, 'Starts with every item available and the whole capacity.', 'That call is exactly the question the problem asks.', 'One call with the last index and capacity.', 'Nothing else is needed to start.', 'Kicking off a top-down recursion from the full problem.');

const knapBrute: Approach<Knap, number> = {
  key: 'brute',
  name: 'Plain recursion: skip or pack each item',
  idea: 'best(i, w) is the most value from items 0 … i with w capacity left: the better of skipping item i and, if it fits, packing it. Every packing is tried, so the calls can double with every item, and the same (i, w) pairs come up again and again.',
  listing: `function solve({ weights, values, capacity }) {
  const best = (i, w) => {
    if (i < 0) {
      return 0;
    }
    return Math.max(best(i - 1, w), weights[i] <= w ? values[i] + best(i - 1, w - weights[i]) : 0);
  };
  return best(weights.length - 1, capacity);
}`,
  syntaxLines: [5, 7, 9],
  notes: [knapHeader, knapRecNote(2), ...knapBaseNotes(3, 4), knapMaxNote(6, false), knapStartNote(8)],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, so the calls form a binary tree with up to 2ⁿ⁺¹ − 1 nodes; the call stack is at most n + 1 deep.' },
  run({ weights, values, capacity }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define best(i, w): the most value from items 0 … i with w capacity left. The bag holds ${S(capacity)}.`, calls.pic(), [['items', weights.length], ['capacity', capacity]]);
    const go = (i: number, w: number): number => {
      calls.enter(`best(${S(i)},${S(w)})`);
      t.emit('call', 3, i < 0 ? `best(−1, ${S(w)}): every item has been decided.` : `best(${S(i)}, ${S(w)}): item ${S(i)} (weight ${S(at(weights, i))}, value ${S(at(values, i))}) can be skipped or packed.`, calls.pic(), [['i', i], ['w', w], ['calls', calls.size]]);
      if (i < 0) {
        calls.settle('0');
        t.emit('base', 4, 'Returns 0: no items are left to add value.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const wt = at(weights, i);
      const v = at(values, i);
      const skip = go(i - 1, w);
      const fits = wt <= w;
      const take = fits ? v + go(i - 1, w - wt) : 0;
      const r = Math.max(skip, take);
      calls.settle(S(r));
      t.emit('max', 6, fits ? `best(${S(i)}, ${S(w)}) = max(${S(skip)} skipping, ${S(v)} + ${S(take - v)} = ${S(take)} packing) = ${S(r)}.` : `best(${S(i)}, ${S(w)}) = ${S(skip)}: weight ${S(wt)} does not fit into ${S(w)}, so the item is skipped.`, calls.pic(), [['returns', r]]);
      calls.pop();
      return r;
    };
    const out = go(weights.length - 1, capacity);
    calls.finish(S(out));
    t.emit('answer', 8, `The most value that fits is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

/** The knapsack memo as a picture: one row per item (its weight and value), one column per capacity. */
function knapPic(weights: ReadonlyArray<number>, values: ReadonlyArray<number>, capacity: number, memo: ReadonlyArray<ReadonlyArray<number>>, cur: Pos | null, deps: ReadonlyArray<Pos> = []): Viz {
  const cells = weights.map((_, i) => Array.from({ length: capacity + 1 }, (_, w) => {
    const v = memo[i]?.[w] ?? -1;
    return v === -1 ? '' : S(v);
  }));
  return pic(cells, weights.map((wt, i) => `i=${S(i)} (w${S(wt)} v${S(at(values, i))})`), Array.from({ length: capacity + 1 }, (_, w) => S(w)), cur, deps, 'memo cells it reads');
}

const knapMemo: Approach<Knap, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but best(i, w) is stored in an n × (capacity + 1) table the first time it is found and read back after that. Each pair is solved once, so the work drops to O(n · capacity), at the cost of the table and the call stack.',
  listing: `function solve({ weights, values, capacity }) {
  const memo = weights.map(() => new Array(capacity + 1).fill(-1));
  const best = (i, w) => {
    if (i < 0) {
      return 0;
    }
    if (memo[i][w] !== -1) {
      return memo[i][w];
    }
    memo[i][w] = Math.max(best(i - 1, w), weights[i] <= w ? values[i] + best(i - 1, w - weights[i]) : 0);
    return memo[i][w];
  };
  return best(weights.length - 1, capacity);
}`,
  syntaxLines: [6, 9, 12, 14],
  notes: [
    knapHeader,
    N(2, 'Creates the memo: one row per item, one column per capacity from 0 to capacity, all -1.', 'A packed value is never negative, so -1 safely means "not worked out yet".', 'weights.map builds a fresh row of capacity + 1 slots of -1 for every item.', 'A Map keyed by "i,w" works too and stores only the pairs visited.', 'Memoisation of a function of two whole numbers.'),
    knapRecNote(3),
    ...knapBaseNotes(4, 5),
    N(7, 'Checks whether this (i, w) pair has been solved before.', 'A known answer can be returned at once instead of exploring the same subtree again.', 'Any stored value is 0 or more, so !== -1 means known.', 'Using null for unknown works the same way.', 'Cache look-ups before doing work.'),
    N(8, 'Returns the stored best value.', 'A repeated pair now costs one look-up instead of a whole subtree.', 'Reads memo[i][w] and returns it.', 'Nothing simpler is possible once the value is known.', 'Cache hits that skip work.'),
    knapMaxNote(10, true),
    N(11, 'Returns the value just stored.', 'The caller compares it with its own other choice.', 'Reads memo[i][w] back and returns it.', 'Returning the Math.max directly works too; reading the slot shows it was saved.', 'The end of a memoised call.'),
    knapStartNote(13),
  ],
  complexity: { time: 'O(n · capacity)', space: 'O(n · capacity)', reason: 'There are n · (capacity + 1) different (i, w) pairs and each is solved once with constant work; the memo holds all of them and the stack is up to n + 1 deep.' },
  run({ weights, values, capacity }, t) {
    const memo: number[][] = weights.map(() => new Array<number>(capacity + 1).fill(-1));
    const view = (cur: Pos | null, deps: Pos[] = []) => knapPic(weights, values, capacity, memo, cur, deps);
    t.emit('memo', 2, `The memo has ${S(weights.length)} rows and ${S(capacity + 1)} columns, all unknown.`, view(null), [['capacity', capacity]]);
    t.emit('define', 3, 'Define best(i, w), which reads and fills the memo.', view(null), [['memo', 'empty']]);
    const go = (i: number, w: number): number => {
      const cur: Pos | null = i >= 0 ? [i, w] : null;
      t.emit('call', 4, i < 0 ? `best(−1, ${S(w)}): every item has been decided.` : `best(${S(i)}, ${S(w)}) is not a base case.`, view(cur), [['i', i], ['w', w]]);
      if (i < 0) {
        t.emit('base', 5, 'Returns 0: no items are left to add value.', view(null), [['returns', 0]]);
        return 0;
      }
      const known = memo[i]?.[w] ?? -1;
      t.emit('memo?', 7, known === -1 ? `The memo has nothing for (${S(i)}, ${S(w)}) yet.` : `The memo already holds ${S(known)} for (${S(i)}, ${S(w)}).`, view(cur), [['memo[i][w]', known]]);
      if (known !== -1) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any new calls.`, view(cur), [['returns', known]]);
        return known;
      }
      const wt = at(weights, i);
      const v = at(values, i);
      const skip = go(i - 1, w);
      const fits = wt <= w;
      const take = fits ? v + go(i - 1, w - wt) : 0;
      const r = Math.max(skip, take);
      const row = memo[i];
      if (row !== undefined) row[w] = r;
      const deps: Pos[] = i > 0 ? (fits ? [[i - 1, w], [i - 1, w - wt]] : [[i - 1, w]]) : [];
      t.emit('store', 10, fits ? `memo[${S(i)}][${S(w)}] = max(${S(skip)} skipping, ${S(take)} packing) = ${S(r)}.` : `memo[${S(i)}][${S(w)}] = ${S(skip)}: weight ${S(wt)} does not fit into ${S(w)}.`, view(cur, deps), [['memo[i][w]', r]]);
      t.emit('return', 11, `best(${S(i)}, ${S(w)}) returns ${S(r)}.`, view(cur), [['returns', r]]);
      return r;
    };
    const out = go(weights.length - 1, capacity);
    t.emit('answer', 13, `The most value that fits is ${S(out)}.`, view(null), [['answer', out]]);
    return out;
  },
};

export const knapsack01: AlgorithmDef<Knap, number> = {
  id: 'knapsack-01',
  title: '0/1 Knapsack',
  source: credit(186, '0 and 1 Knapsack', 448, '0-and-1-knapsack'),
  family: 'dp',
  catalogueIds: ['t0186'],
  fields: [
    { name: 'weights', label: 'Weights', hint: 'Whole numbers from 1 to 8, commas between. 1 to 6 items.' },
    { name: 'values', label: 'Values', hint: 'Whole numbers from 1 to 30, one per item, in the same order.' },
    { name: 'capacity', label: 'Capacity', hint: 'A whole number from 1 to 15.' },
  ],
  limits: '1 to 6 items, weights from 1 to 8, values from 1 to 30, capacity from 1 to 15. (The original allows up to 500 items with weights and values up to 500 and a capacity up to 1,000; Odyssey stops here so the plain recursion, at most 127 calls, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<Knap> {
    const weights = intList(raw['weights'], 'weights', { min: 1, max: 6, lo: 1, hi: 8 });
    if (!weights.ok) return weights;
    const values = intList(raw['values'], 'values', { min: 1, max: 6, lo: 1, hi: 30 });
    if (!values.ok) return values;
    if (values.input.length !== weights.input.length) return err('values', `There are ${S(weights.input.length)} weights but ${S(values.input.length)} values; give one value per item.`);
    const capacity = intValue(raw['capacity'], 'capacity', 1, 15);
    if (!capacity.ok) return capacity;
    return { ok: true, input: { weights: weights.input, values: values.input, capacity: capacity.input } };
  },
  optimalName: 'Bottom-up, one row by capacity',
  approaches: [knapBrute, knapMemo],
  listing: `function solve({ weights, values, capacity }) {
  const best = new Array(capacity + 1).fill(0);
  for (let i = 0; i < weights.length; i++) {
    for (let w = capacity; w >= weights[i]; w--) {
      best[w] = Math.max(best[w], values[i] + best[w - weights[i]]);
    }
  }
  return best[capacity];
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    knapHeader,
    N(2, 'Makes one row: best[w] is the most value from the items seen so far in a bag of capacity w.', 'With no items considered, every capacity holds value 0.', 'new Array(capacity + 1).fill(0) gives a slot for every capacity from 0 to capacity.', 'A full table with one row per item keeps rows that are never read again.', 'Space-saving DP that keeps only the row it still needs.'),
    N(3, 'Takes the items one at a time.', 'After item i is processed the row describes the best packings of items 0 … i.', 'A counting loop over the item indices, since both weights[i] and values[i] are needed.', 'Looping over capacities on the outside does not work with a single row.', 'Adding one item at a time to a knapsack table.'),
    N(4, 'Walks the capacities from the largest down to this item\'s weight.', 'Going downward means best[w − weight] still holds the value from before this item, so it is packed at most once.', 'A counting loop that stops at weights[i], because a smaller bag cannot hold the item.', 'Going upward would let the same item be packed again and again: that is the unbounded knapsack.', 'The right-to-left sweep of a 0/1 knapsack row.'),
    N(5, 'Keeps the better of the old best[w] and packing item i on top of best[w − weight].', 'The best bag of capacity w either leaves item i out or contains it plus the best of what is left.', 'Math.max of the two cases, written back into slot w.', 'Two rows, prev and cur, make the old values explicit but double the memory.', 'Rolling-array updates in knapsack DP.'),
    N(8, 'Returns the best value for the full capacity.', 'After every item has been processed the row covers all packings.', 'Reads slot capacity and returns it.', 'Nothing else is needed: smaller capacities were stepping stones.', 'Reading the answer out of a finished DP row.'),
  ],
  complexity: { time: 'O(n · capacity)', space: 'O(capacity)', reason: 'Two nested loops touch each (item, capacity) pair at most once with one Math.max; only one row of capacity + 1 values is kept.' },
  run({ weights, values, capacity }, t) {
    const best = new Array<number>(capacity + 1).fill(0);
    const view = (cur: number | null, deps: number[] = []) => rowPic('best[w]', best.map(S), cur, deps);
    t.emit('init', 2, `best = ${S(capacity + 1)} zeros: with no items, every bag holds value 0.`, view(null), [['capacity', capacity]]);
    for (let i = 0; i < weights.length; i++) {
      const wt = at(weights, i);
      const v = at(values, i);
      t.emit('item', 3, `Consider item ${S(i)}: weight ${S(wt)}, value ${S(v)}.`, view(null), [['i', i], ['weight', wt], ['value', v]]);
      t.emit('range', 4, wt > capacity ? `Weight ${S(wt)} is more than the capacity ${S(capacity)}, so the item never fits; the inner loop does not run.` : `Sweep w from ${S(capacity)} down to ${S(wt)}, so each slot reads values from before item ${S(i)}.`, view(null), [['i', i]]);
      for (let w = capacity; w >= wt; w--) {
        const keep = best[w] ?? 0;
        const pack = v + (best[w - wt] ?? 0);
        best[w] = Math.max(keep, pack);
        t.emit('update', 5, pack > keep ? `best[${S(w)}] = ${S(v)} + best[${S(w - wt)}] = ${S(pack)}, better than the old ${S(keep)}.` : `best[${S(w)}] stays ${S(keep)}: packing gives only ${S(pack)}.`, view(w, [w - wt]), [['i', i], ['w', w]]);
      }
    }
    const out = best[capacity] ?? 0;
    t.emit('answer', 8, `best[${S(capacity)}] = ${S(out)}: the most value that fits.`, view(capacity), [['answer', out]]);
    return out;
  },
  oracle: ({ weights, values, capacity }) => {
    let top = 0;
    for (let mask = 0; mask < 1 << weights.length; mask++) {
      let w = 0;
      let v = 0;
      for (let i = 0; i < weights.length; i++) {
        if ((mask >> i) & 1) {
          w += at(weights, i);
          v += at(values, i);
        }
      }
      if (w <= capacity) top = Math.max(top, v);
    }
    return top;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You have a bag that can carry a total weight of at most capacity, and a list of items, each with a weight and a value. Each item can be packed once or left behind; it cannot be split. Find the largest total value you can pack without going over the capacity.',
    inputFormat: 'Weights: 1 to 6 whole numbers from 1 to 8. Values: one whole number from 1 to 30 per item, in the same order. Capacity: a whole number from 1 to 15.',
    outputFormat: 'One whole number: the largest total value that fits in the bag.',
    intuition: 'Look at the last item. The best bag either leaves it out, so it is the best bag of the other items, or packs it, so it is its value plus the best bag of the other items with less room. Taking the better of the two answers the whole question.',
    bruteForce: 'Recurse on (item, remaining capacity): the max of skipping the item and, if it fits, packing it. All 2ⁿ packings are explored, with repeated (item, capacity) pairs.',
    optimal: 'Keep one row best[0 … capacity] of zeros. For each item sweep w from capacity down to its weight and set best[w] = max(best[w], value + best[w − weight]). O(n · capacity) time, O(capacity) memory.',
    edgeCases: ['No item fits: the answer is 0.', 'A single item that fits exactly gives its own value.', 'The best packing need not use the most valuable item, nor fill the bag completely.'],
    mistakes: ['Sweeping capacities upward, which packs the same item more than once.', 'Choosing items greedily by value or by value per weight, which fails for whole items.', 'Returning best[capacity] from the wrong table row when using a full table.'],
    hints: ['For the last item there are two choices. What does each leave behind?', 'Which two numbers describe a smaller version of the same question?', 'If you keep one row by capacity, in which direction must you sweep so each item is used once?'],
    interview: 'State the skip-or-pack recurrence on (item, capacity), memoise, then compress to one row swept right to left. Mention that the time is pseudo-polynomial and contrast with the fractional knapsack, where greedy works.',
  },
  examples: [
    { name: 'Two of three', raw: { weights: '3, 4, 2', values: '8, 10, 5', capacity: '6' }, why: 'Weights 4 + 2 give value 15, beating 3 + 2 for 13.' },
    { name: 'Shared remainders', raw: { weights: '1, 2, 3, 2', values: '4, 7, 9, 3', capacity: '5' }, why: 'Weights 2 + 3 give 16; the memo answers repeated (item, capacity) pairs.' },
    { name: 'Nothing fits', raw: { weights: '5, 5', values: '7, 9', capacity: '4' }, why: 'Both items are heavier than the bag, so the answer is 0.' },
    { name: 'One item', raw: { weights: '2', values: '6', capacity: '2' }, why: 'The single item fits exactly: 6.' },
  ],
  generate: (rand) => {
    const n = randInt(rand, 1, 6);
    return {
      weights: Array.from({ length: n }, () => randInt(rand, 1, 8)).join(', '),
      values: Array.from({ length: n }, () => randInt(rand, 1, 30)).join(', '),
      capacity: S(randInt(rand, 1, 15)),
    };
  },
};
