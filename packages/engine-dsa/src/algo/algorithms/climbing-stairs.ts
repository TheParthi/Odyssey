import { intValue, randInt } from '../inputs.js';
import { gridViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { CallTree, tablePic, type Cell } from './dp/dp-1.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly n: number;
}

const S = String;

const stairsHeader = N(
  1,
  'Declares solve, which takes the number of stairs n.',
  'The number of move sequences depends only on how many stairs there are.',
  'The input object is destructured so n can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'The classic first dynamic-programming problem; the same shape counts tilings and paths.',
);

const stairsBrute: Approach<In, number> = {
  key: 'brute',
  name: 'Plain recursion on the last move',
  idea: 'Every way onto stair n ends with a 1-stair move from n − 1 or a 2-stair move from n − 2, so ways(n) = ways(n − 1) + ways(n − 2). Calling solve twice per stair is correct, but the same stairs are counted again and again: the calls grow like the Fibonacci numbers (177 calls for n = 10).',
  listing: `function solve({ n }) {
  if (n <= 1) {
    return 1;
  }
  return solve({ n: n - 1 }) + solve({ n: n - 2 });
}`,
  syntaxLines: [4, 6],
  notes: [
    stairsHeader,
    N(2, 'Checks for the two smallest staircases, n = 0 and n = 1.', 'The recursion has to stop, and these two have exactly one way each.', 'n <= 1 covers both: n = 0 is reached from n = 2 by a 2-stair move.', 'Stopping at n = 1 and n = 2 instead also works, with two separate checks.', 'Base cases of a recurrence that looks two steps back.'),
    N(3, 'Returns 1: one way to climb nothing, and one way to climb a single stair.', 'Standing still is one (empty) sequence, and one stair needs one 1-stair move.', 'An early return that ends this call at once.', 'Returning 0 for n = 0 would make ways(2) come out as 1, which is wrong.', 'Base cases chosen so the general rule needs no exceptions.'),
    N(5, 'Adds the ways that end with a 1-stair move and the ways that end with a 2-stair move.', 'Every sequence ends in exactly one of those two moves, so the groups do not overlap.', 'Two recursive calls; both finish, then their results are added.', 'Remembering each count once (the memo approach) stops the repeated work.', 'Counting by splitting on the last move — tree-shaped recursion.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call makes two more, so the calls form a tree with about 1.6ⁿ nodes (177 for n = 10); the call stack is at most n deep.' },
  run({ n }, t) {
    const calls = new CallTree();
    const go = (k: number): number => {
      calls.enter(`ways(${S(k)})`);
      t.emit('call', 2, k <= 1 ? `Call #${S(calls.size)}: ways(${S(k)}) is a base case.` : `Call #${S(calls.size)}: ways(${S(k)}) needs ways(${S(k - 1)}) and ways(${S(k - 2)}).`, calls.pic(), [['n', k], ['calls', calls.size]]);
      if (k <= 1) {
        calls.settle('1');
        t.emit('base', 3, `ways(${S(k)}) = 1: ${k === 0 ? 'there is one way to climb nothing — make no move' : 'a single 1-stair move'}.`, calls.pic(), [['returns', 1]]);
        calls.pop();
        return 1;
      }
      const a = go(k - 1);
      const b = go(k - 2);
      calls.settle(S(a + b));
      t.emit('add', 5, `ways(${S(k)}) = ways(${S(k - 1)}) + ways(${S(k - 2)}) = ${S(a)} + ${S(b)} = ${S(a + b)}.`, calls.pic(), [['returns', a + b], ['calls', calls.size]]);
      calls.pop();
      return a + b;
    };
    const out = go(n);
    calls.finish(S(out));
    t.emit('answer', 5, `There are ${S(out)} ways to climb ${S(n)} stair(s), counted with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const stairsMemo: Approach<In, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, but each count is stored the first time it is worked out and read back after that. Every stair is counted once, so there are O(n) calls, but the memo and the call stack take O(n) memory.',
  listing: `function solve({ n }) {
  const memo = new Array(n + 1).fill(0);
  const ways = (k) => {
    if (k <= 1) {
      return 1;
    }
    if (memo[k] !== 0) {
      return memo[k];
    }
    memo[k] = ways(k - 1) + ways(k - 2);
    return memo[k];
  };
  return ways(n);
}`,
  syntaxLines: [6, 9, 12, 14],
  notes: [
    stairsHeader,
    N(2, 'Creates the memo: one slot per stair 0..n, 0 meaning "not counted yet".', 'Remembered counts do not have to be recomputed by later calls.', 'new Array(n + 1).fill(0); 0 is safe as "empty" because every real count is at least 1.', 'A Map works the same; an array is simpler when the keys are 0..n.', 'Memoisation: caching the results of a recursive function.'),
    N(3, 'Defines ways(k), which reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Calling solve recursively would create a new memo on every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks for the two smallest staircases, k = 0 and k = 1.', 'The recursion stops there; each has exactly one way.', 'k <= 1 covers both cases in one comparison.', 'Storing memo[0] = memo[1] = 1 up front would replace this check.', 'Base cases of a recurrence that looks two steps back.'),
    N(5, 'Returns 1 for the base cases.', 'One way to climb nothing, one way to climb a single stair.', 'An early return that ends this call at once.', 'Returning 0 for k = 0 would make ways(2) wrong.', 'Base cases chosen so the general rule needs no exceptions.'),
    N(7, 'Checks whether ways(k) has already been counted.', 'A stored count can be returned without any more calls.', 'Compares the slot with the 0 "empty" marker.', 'memo.has(k) with a Map would read the same way.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored count for stair k.', 'This is what turns exponential work into linear work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored count is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Counts stair k from the two stairs below and stores the result.', 'Every sequence ends with a 1-stair or a 2-stair move; ways(k − 2) is a memo hit by now.', 'Two recursive calls, an addition, and a write into slot k.', 'Building upwards from 0 avoids recursion entirely (the table approach).', 'Top-down dynamic programming.'),
    N(11, 'Returns the stored count for stair k.', 'The caller builds its own count from this one.', 'Reads back the slot just written.', 'Returning the sum directly would be the same number.', 'The end of a memoised recursive call.'),
    N(13, 'Starts the recursion at stair n and returns its count.', 'Climbing all n stairs is what the problem asks about.', 'One call; the helper fills the memo on the way down.', 'A loop from stair 2 upwards (the table approach) gives the same counts.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each stair is counted once and afterwards answered from the memo, so there are about 2n calls; the memo has n + 1 slots and the stack is up to n deep.' },
  run({ n }, t) {
    const memo: Cell[] = new Array<Cell>(n + 1).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => tablePic(null, '', memo, 'memo', cur, deps);
    t.emit('memo', 2, `The memo has ${S(n + 1)} empty slots, one for each stair from 0 to ${S(n)}.`, pic(null), [['n', n]]);
    t.emit('define', 3, 'Define ways(k), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (k: number): number => {
      t.emit('call', 4, k <= 1 ? `ways(${S(k)}) is a base case.` : `ways(${S(k)}): not a base case.`, pic(k), [['k', k]]);
      if (k <= 1) {
        t.emit('base', 5, `ways(${S(k)}) = 1.`, pic(k), [['returns', 1]]);
        return 1;
      }
      const known = memo[k];
      t.emit('memo?', 7, known === null || known === undefined ? `ways(${S(k)}) is not in the memo yet, so count it.` : `ways(${S(k)}) is already in the memo: ${S(known)}.`, pic(k), [['k', k]]);
      if (known !== null && known !== undefined) {
        t.emit('hit', 8, `Return the stored ways(${S(k)}) = ${S(known)} without any further calls.`, pic(k), [['returns', known]]);
        return known;
      }
      const a = go(k - 1);
      const b = go(k - 2);
      memo[k] = a + b;
      t.emit('store', 10, `memo[${S(k)}] = ways(${S(k - 1)}) + ways(${S(k - 2)}) = ${S(a)} + ${S(b)} = ${S(a + b)}.`, pic(k, [k - 1, k - 2].filter((d) => d >= 2)), [['memo[k]', a + b]]);
      t.emit('return', 11, `ways(${S(k)}) returns ${S(a + b)}.`, pic(k), [['returns', a + b]]);
      return a + b;
    };
    const out = go(n);
    t.emit('answer', 13, `There are ${S(out)} ways to climb ${S(n)} stair(s).`, pic(n), [['answer', out]]);
    return out;
  },
};

const listing = `function solve({ n }) {
  const ways = new Array(n + 1).fill(0);
  ways[0] = 1;
  ways[1] = 1;
  for (let i = 2; i <= n; i++) {
    ways[i] = ways[i - 1] + ways[i - 2];
  }
  return ways[n];
}`;

export const climbingStairs: AlgorithmDef<In, number> = {
  id: 'climbing-stairs',
  title: 'Climbing stairs',
  source: tufCredit(8, 'Climbing stairs', 425, [tufPage('climbing-stairs', 'Climbing stairs'), leetcode('climbing-stairs', 70, 'Climbing Stairs')]),
  family: 'dp',
  catalogueIds: ['t0008'],
  fields: [{ name: 'n', label: 'Number of stairs', hint: 'A whole number from 1 to 10.' }],
  limits: 'n from 1 to 10. (The original allows up to 45; Odyssey stops at 10 because the plain recursion makes 177 calls at n = 10 and 21,891 at n = 20, too many steps to watch.)',
  optimalName: 'Bottom-up table',
  approaches: [stairsBrute, stairsMemo],
  parse(raw) {
    const n = intValue(raw['n'], 'n', 1, 10);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  run({ n }, t) {
    const ways: Array<number | null> = new Array<number | null>(n + 1).fill(null);
    let cur: number | null = null;
    const pic = (deps: number[] = []): Viz =>
      gridViz([ways.map((w) => (w === null ? '' : String(w)))], {
        rowLabels: ['ways'],
        colLabels: ways.map((_, i) => String(i)),
        tones: [ways.map((w, i) => (i === cur ? 'on' : w === null ? 'muted' : 'done'))],
        current: cur === null ? null : [0, cur],
        deps: deps.map((d) => [0, d] as const),
      });
    t.emit('table', 2, `A table with one slot per step from 0 to ${String(n)}. ways[i] will be the number of ways to stand on step i.`, pic());
    ways[0] = 1;
    cur = 0;
    t.emit('base', 3, 'ways[0] = 1: standing at the bottom, there is exactly one way to have climbed nothing — do nothing.', pic(), [['ways[0]', 1]]);
    ways[1] = 1;
    cur = 1;
    t.emit('base', 4, 'ways[1] = 1: the only way onto step 1 is a single step from the ground.', pic(), [['ways[1]', 1]]);
    for (let i = 2; i <= n; i++) {
      cur = i;
      t.emit('loop', 5, `Step ${String(i)}. The last move onto it was either 1 step (from ${String(i - 1)}) or 2 steps (from ${String(i - 2)}).`, pic([i - 1, i - 2]), [['i', i]]);
      ways[i] = (ways[i - 1] ?? 0) + (ways[i - 2] ?? 0);
      t.emit('fill', 6, `ways[${String(i)}] = ways[${String(i - 1)}] + ways[${String(i - 2)}] = ${String(ways[i - 1])} + ${String(ways[i - 2])} = ${String(ways[i])}. Both earlier answers are already in the table, so nothing is recomputed.`, pic([i - 1, i - 2]), [['i', i], [`ways[${String(i)}]`, ways[i]]]);
    }
    cur = n;
    t.emit('done', 8, `There are ${String(ways[n])} ways to climb ${String(n)} stair(s).`, pic(), [['answer', ways[n]]]);
    return ways[n] ?? 0;
  },
  oracle({ n }) {
    // Count by trying every move: plain recursion, no table.
    const count = (k: number): number => (k <= 1 ? 1 : count(k - 1) + count(k - 2));
    return count(n);
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [7, 9],
  notes: [
    { line: 1, what: 'Declares the function and takes the number of stairs.', why: 'The answer depends only on n.', how: '`n` is at least 1 here.', choice: 'A single number in, a single number out — the smallest possible DP.', when: 'The classic first dynamic-programming problem; the same shape counts tilings and paths.' },
    { line: 2, what: 'Creates a table with a slot for every step 0..n.', why: 'Each answer is built from smaller answers, so they are kept instead of recomputed.', how: '`n + 1` slots because step 0 (the ground) counts.', choice: 'A full table first, for clarity; two variables are enough (see "Why this way" on line 6).', when: 'Bottom-up DP: fill answers for small inputs first.' },
    { line: 3, what: 'One way to stand on the ground: do nothing.', why: 'It is the starting point every count builds on.', how: 'Sets the first slot.', choice: 'Defining ways[0] = 1 makes ways[2] = 2 come out of the same rule as every other step.', when: 'Choosing base cases so the recurrence needs no special cases.' },
    { line: 4, what: 'One way onto step 1: a single step.', why: 'Step 1 cannot be reached by a 2-step move.', how: 'Sets the second slot.', choice: 'Two base cases because the rule on line 6 looks two steps back.', when: 'A recurrence that reads k earlier values needs k base cases.' },
    { line: 5, what: 'Fills steps 2 to n in increasing order.', why: 'Each step needs the two before it, so those must be filled first.', how: 'One pass, n − 1 iterations.', choice: 'Increasing order is what makes bottom-up DP work without recursion.', when: 'Ordering the table so every dependency is ready.' },
    { line: 6, what: 'Adds the ways from one step below and two steps below.', why: 'Every way onto step i ends with either a 1-step move from i−1 or a 2-step move from i−2, and those two groups do not overlap.', how: 'Two table reads and one addition.', choice: 'Keeping only the last two values (`a, b = b, a + b`) gives O(1) memory; plain recursion without the table recomputes the same steps exponentially often — Odyssey uses it to check this run.', when: 'Any count that splits by "what was the last move?".' },
    { line: 8, what: 'Returns the count for step n.', why: 'That is the question asked.', how: 'Reads the last slot.', choice: 'Returning the number; return the table if every step’s count is wanted.', when: 'The end of a bottom-up DP.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'One loop of n − 1 iterations, each a constant amount of work. The table has n + 1 slots; keeping only the last two values brings memory down to O(1).' },
  teaching: {
    statement: 'You are at the bottom of a staircase with n stairs. Each move climbs either 1 stair or 2 stairs. In how many different sequences of moves can you reach the top?',
    inputFormat: 'A whole number n ≥ 1.',
    outputFormat: 'The number of distinct move sequences.',
    intuition: 'Think about the last move. You arrived at the top from one stair below or two stairs below. So the count for n is the count for n−1 plus the count for n−2.',
    bruteForce: 'Recursion that tries both moves at every stair: correct, but it recomputes the same stairs over and over, about 1.6ⁿ calls.',
    optimal: 'Fill a table from the bottom: ways[i] = ways[i−1] + ways[i−2]. O(n) time; O(1) memory if only the last two are kept.',
    edgeCases: ['n = 1: exactly 1 way, a single 1-stair move; the loop never runs.', 'n = 2: 2 ways (1+1 or 2).', 'The counts grow like Fibonacci numbers, so large n needs big integers.'],
    mistakes: ['Setting ways[0] = 0, which breaks ways[2].', 'Filling the table in the wrong order, reading slots not computed yet.', 'Counting the same sequence twice by splitting on the first move and the last move at once.'],
    hints: ['What was the very last move onto the top stair?', 'If you knew the answers for n−1 and n−2, could you get n?', 'Which small answers do you know without any work?'],
    interview: 'Go from the recursion to memoisation to the bottom-up table to two variables, and say what each step saves.',
  },
  examples: [
    { name: 'Five stairs', raw: { n: '5' }, why: 'The table fills 1, 1, 2, 3, 5, 8.' },
    { name: 'One stair', raw: { n: '1' }, why: 'The loop never runs; the base case is the answer.' },
    { name: 'Two stairs', raw: { n: '2' }, why: 'One pass of the loop: 1 + 1 = 2.' },
  ],
  generate(rand) {
    return { n: String(randInt(rand, 1, 10)) };
  },
};
