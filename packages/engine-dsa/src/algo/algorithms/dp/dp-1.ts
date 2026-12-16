import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The first dynamic-programming problems of the Odyssey Sheet (positions 426–430; 425, climbing
 * stairs, lives in ../climbing-stairs.ts and borrows the helpers below). Each one climbs the same
 * ladder: plain recursion (brute), recursion with a memo (better), then a bottom-up loop that keeps
 * only the values it still needs (optimal). The inputs are kept small so the plain recursion's
 * trace stays short enough to step through.
 */

const S = String;

/** Reads a[i] when i is known to be in range (the compiler cannot see that). */
export const at = (a: ReadonlyArray<number>, i: number): number => a[i] ?? 0;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
export type Cell = number | null;

/**
 * The live call tree of a plain recursion, drawn as the `calls` picture. `enter` opens a call
 * under the one on top of the stack, `settle` writes the value it returns, `pop` takes it off the
 * stack. The highlighted node is always the call on top of the stack.
 */
export class CallTree {
  private readonly tree: { id: number; parent: number | null; label: string; note: string; state: 'active' | 'returned' }[] = [];
  private readonly frames: string[] = [];
  private readonly stack: number[] = [];
  private answer: string | null = null;
  private top(): number | null {
    return this.stack.length > 0 ? (this.stack[this.stack.length - 1] ?? null) : null;
  }
  enter(label: string, note = ''): void {
    const id = this.tree.length;
    this.tree.push({ id, parent: this.top(), label, note, state: 'active' });
    this.frames.push(label);
    this.stack.push(id);
  }
  settle(value: string): void {
    const id = this.top();
    const node = id === null ? undefined : this.tree[id];
    if (node !== undefined) {
      node.note = `= ${value}`;
      node.state = 'returned';
    }
  }
  pop(): void {
    this.stack.pop();
    this.frames.pop();
  }
  finish(value: string): void {
    this.answer = value;
  }
  get size(): number {
    return this.tree.length;
  }
  pic(): Viz {
    return { kind: 'calls', frames: this.frames, tree: this.tree, current: this.top(), results: this.answer === null ? [] : [`answer ${this.answer}`] };
  }
}

/**
 * A one-row DP table under the input row it is computed from. `cur` is the slot being worked
 * out, `deps` the slots it reads, and slots below `dropBelow` are drawn as forgotten (the
 * space-saving loop no longer holds them).
 */
export function tablePic(
  top: ReadonlyArray<number> | null,
  topLabel: string,
  dp: ReadonlyArray<Cell>,
  dpLabel: string,
  cur: number | null,
  deps: ReadonlyArray<number> = [],
  dropBelow = -1,
): Viz {
  const dpTones = dp.map((v, j): Tone => (j === cur ? 'on' : v === null ? 'muted' : j < dropBelow ? 'off' : 'done'));
  const dpCells = dp.map((v) => (v === null ? '' : S(v)));
  const rows = top === null ? [dpCells] : [top.map(S), dpCells];
  const dpRow = top === null ? 0 : 1;
  const tones: Tone[][] = top === null ? [dpTones] : [top.map((_, j): Tone => (j === cur ? 'on' : 'plain')), dpTones];
  return gridViz(rows, {
    rowLabels: top === null ? [dpLabel] : [topLabel, dpLabel],
    colLabels: dp.map((_, j) => S(j)),
    tones,
    current: cur === null ? null : [dpRow, cur],
    deps: deps.map((d) => [dpRow, d] as const),
    depsLabel: 'earlier answers read to compute it',
  });
}

// ───────────────────────────── 426 Frog Jump ─────────────────────────────

interface Stones {
  readonly heights: number[];
}

const stonesField = {
  fields: [{ name: 'heights', label: 'Stone heights', hint: 'Whole numbers from 0 to 100, commas between. 1 to 10 stones.' }],
  limits: '1 to 10 stones, each height from 0 to 100. (The original allows up to 10,000 stones and heights up to 10,000; Odyssey stops at 10 so the plain recursion, which makes 143 calls for 10 stones, stays short enough to watch.)',
  parse(raw: Readonly<Record<string, string>>) {
    const h = intList(raw['heights'], 'heights', { min: 1, max: 10, lo: 0, hi: 100 });
    return h.ok ? { ok: true as const, input: { heights: h.input } } : h;
  },
};

const randomStones = (rand: () => number, most = 10): string => {
  const n = randInt(rand, 1, most);
  if (rand() < 0.15) {
    const v = randInt(rand, 0, 100);
    return Array.from({ length: n }, () => v).join(', ');
  }
  return Array.from({ length: n }, () => randInt(rand, 0, 100)).join(', ');
};

const frogHeader = N(
  1,
  'Declares solve, which takes the list of stone heights.',
  'The cheapest total energy depends only on the heights, in their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Any one-dimensional DP over a list of costs or values.',
);

const frogBrute: Approach<Stones, number> = {
  key: 'brute',
  name: 'Plain recursion from the last stone',
  idea: 'The frog lands on the last stone either from one stone back or from two stones back, so cost(i) is the smaller of those two routes. Asking that question again for every earlier stone is correct, but the same stones are asked about over and over: the calls grow like the Fibonacci numbers.',
  listing: `function solve({ heights }) {
  const cost = (i) => {
    if (i === 0) {
      return 0;
    }
    let best = cost(i - 1) + Math.abs(heights[i] - heights[i - 1]);
    if (i > 1) {
      best = Math.min(best, cost(i - 2) + Math.abs(heights[i] - heights[i - 2]));
    }
    return best;
  };
  return cost(heights.length - 1);
}`,
  syntaxLines: [5, 9, 11, 13],
  notes: [
    frogHeader,
    N(2, 'Defines cost(i): the least energy needed to get from stone 0 to stone i.', 'The whole answer is cost of the last stone, and it is defined through smaller stones.', 'An arrow function that calls itself by name and reads heights from the outer scope.', 'A separate top-level function with heights passed in works the same way.', 'Top-down recursion over the positions of a list.'),
    N(3, 'Checks whether i is the starting stone.', 'The recursion has to stop somewhere, and stone 0 needs no jump at all.', 'A strict comparison of the index with zero.', 'Stopping at i < 0 instead would need an extra impossible value.', 'The base case of a recursion that walks back to the start.'),
    N(4, 'Returns 0 for the starting stone.', 'The frog is already standing there, so no energy has been spent.', 'An early return that ends this call at once.', 'No other value makes sense for a journey of zero jumps.', 'Base cases that anchor a minimum-cost recursion.'),
    N(6, 'Prices the route whose last jump is one stone long.', 'Every route to stone i ends with a jump from i − 1 or from i − 2.', 'Recursively finds cost(i − 1), then adds the height gap of that last jump.', 'Writing the two options as two lines keeps each jump easy to read.', 'Splitting a count or a cost by the last move made.'),
    N(7, 'Checks whether a two-stone jump onto stone i is possible.', 'Stone 1 has only one stone behind it, so a jump from i − 2 does not exist there.', 'i > 1 means stone i − 2 is a real stone.', 'Treating the missing stone as infinitely expensive works too, at the cost of a special value.', 'Guarding an option that only exists away from the edge.'),
    N(8, 'Keeps the cheaper of the one-jump and two-jump routes.', 'The question asks for the least energy, so only the cheaper route matters.', 'Recursively finds cost(i − 2), adds the gap, and takes Math.min with the first route.', 'This second call is where the repeated work starts: cost(i − 2) was already found inside cost(i − 1).', 'Minimum-cost recurrences with two choices.'),
    N(10, 'Returns the cheapest energy for stone i.', 'The caller builds its own answer from this one.', 'A plain return of the best value found.', 'Nothing is stored, which is exactly why the same stones are recomputed.', 'The end of a recursive call that combines its children.'),
    N(12, 'Starts the recursion at the last stone and returns its answer.', 'Reaching the last stone is what the problem asks about.', 'One call; the helper makes every other call it needs.', 'Starting from stone 0 and moving forward is the same idea read the other way.', 'Kicking off a top-down recursion from the goal.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more, so the calls form a tree that grows like the Fibonacci numbers (143 calls for 10 stones); the call stack is at most n deep.' },
  run({ heights }, t) {
    const calls = new CallTree();
    t.emit('define', 2, 'Define cost(i): the least energy needed to get from stone 0 to stone i.', calls.pic(), [['stones', heights.length]]);
    const go = (i: number): number => {
      calls.enter(`cost(${S(i)})`);
      t.emit('call', 3, i === 0 ? 'cost(0) is called: stone 0 is where the frog starts.' : `cost(${S(i)}) is called: stone ${S(i)} is not the start, so look at the jumps onto it.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      if (i === 0) {
        calls.settle('0');
        t.emit('base', 4, 'cost(0) = 0: the frog is already on stone 0, so no energy is spent.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      const gap1 = Math.abs(at(heights, i) - at(heights, i - 1));
      const sub1 = go(i - 1);
      let best = sub1 + gap1;
      t.emit('one', 6, `Last jump from stone ${S(i - 1)}: cost(${S(i - 1)}) + |${S(at(heights, i))} − ${S(at(heights, i - 1))}| = ${S(sub1)} + ${S(gap1)} = ${S(best)}.`, calls.pic(), [['i', i], ['best', best]]);
      t.emit('two?', 7, i > 1 ? `Stone ${S(i - 2)} exists, so a two-stone jump onto stone ${S(i)} is possible too.` : 'Stone 1 has no stone two back, so only the one-stone jump counts.', calls.pic(), [['i', i]]);
      if (i > 1) {
        const gap2 = Math.abs(at(heights, i) - at(heights, i - 2));
        const sub2 = go(i - 2);
        const before = best;
        best = Math.min(best, sub2 + gap2);
        t.emit('two', 8, `Last jump from stone ${S(i - 2)}: ${S(sub2)} + ${S(gap2)} = ${S(sub2 + gap2)}. The cheaper of ${S(before)} and ${S(sub2 + gap2)} is ${S(best)}.`, calls.pic(), [['i', i], ['best', best]]);
      }
      calls.settle(S(best));
      t.emit('return', 10, `cost(${S(i)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const out = go(heights.length - 1);
    calls.finish(S(out));
    t.emit('answer', 12, `The least energy to reach the last stone is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const frogMemo: Approach<Stones, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, but the answer for each stone is written into a memo the first time it is found and read back after that. Every stone is solved once, so the work drops to O(n), but the memo and the call stack still take O(n) memory.',
  listing: `function solve({ heights }) {
  const memo = new Array(heights.length).fill(-1);
  const cost = (i) => {
    if (i === 0) {
      return 0;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    let best = cost(i - 1) + Math.abs(heights[i] - heights[i - 1]);
    if (i > 1) {
      best = Math.min(best, cost(i - 2) + Math.abs(heights[i] - heights[i - 2]));
    }
    memo[i] = best;
    return best;
  };
  return cost(heights.length - 1);
}`,
  syntaxLines: [6, 9, 13, 16, 18],
  notes: [
    frogHeader,
    N(2, 'Creates the memo: one slot per stone, −1 meaning "not worked out yet".', 'Remembered answers do not have to be recomputed by later calls.', 'new Array(n).fill(-1) gives n slots that all start empty.', 'A Map works the same; −1 is safe because a real cost is never negative.', 'Memoisation: caching the results of a recursive function.'),
    N(3, 'Defines cost(i), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether i is the starting stone.', 'The recursion stops at stone 0, which needs no jump.', 'A strict comparison of the index with zero.', 'Storing memo[0] = 0 up front would also work in place of this check.', 'The base case of a recursion that walks back to the start.'),
    N(5, 'Returns 0 for the starting stone.', 'The frog is already standing there, so nothing has been spent.', 'An early return that ends this call at once.', 'No other value makes sense for a journey of zero jumps.', 'Base cases that anchor a minimum-cost recursion.'),
    N(7, 'Checks whether stone i has already been solved.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', 'memo.has(i) with a Map would read the same way.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored answer for stone i.', 'This is the step that turns exponential work into linear work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Prices the route whose last jump is one stone long.', 'Every route to stone i ends with a jump from i − 1 or from i − 2.', 'Recursively finds cost(i − 1), then adds the height gap of that jump.', 'The same line as the plain recursion; only the memo around it is new.', 'Splitting a cost by the last move made.'),
    N(11, 'Checks whether a two-stone jump onto stone i is possible.', 'Stone 1 has only one stone behind it, so i − 2 does not exist there.', 'i > 1 means stone i − 2 is a real stone.', 'An Infinity value for the missing jump is the other common way.', 'Guarding an option that only exists away from the edge.'),
    N(12, 'Keeps the cheaper of the one-jump and two-jump routes.', 'Only the least energy matters for this stone.', 'cost(i − 2) is now a memo hit, so this call returns at once.', 'Without the memo this call would redo everything below stone i − 2.', 'Minimum-cost recurrences with two choices.'),
    N(14, 'Stores the answer for stone i in the memo.', 'Any later call for the same stone gets it for free.', 'Writes best into slot i, replacing the −1 marker.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(15, 'Returns the cheapest energy for stone i.', 'The caller builds its own answer from this one.', 'A plain return of the value just stored.', 'Returning memo[i] would be the same number.', 'The end of a memoised recursive call.'),
    N(17, 'Starts the recursion at the last stone and returns its answer.', 'Reaching the last stone is what the problem asks about.', 'One call; the helper fills the memo on the way down.', 'A loop from stone 1 upwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each stone is solved once and afterwards answered from the memo, so there are about 2n calls; the memo has n slots and the call stack is up to n deep.' },
  run({ heights }, t) {
    const memo: Cell[] = new Array<Cell>(heights.length).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => tablePic(heights, 'height', memo, 'memo', cur, deps);
    t.emit('memo', 2, `The memo has ${S(heights.length)} empty slot(s), one per stone.`, pic(null), [['stones', heights.length]]);
    t.emit('define', 3, 'Define cost(i), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number): number => {
      t.emit('call', 4, i === 0 ? 'cost(0) is called: stone 0 is where the frog starts.' : `cost(${S(i)}) is called: not the start.`, pic(i), [['i', i]]);
      if (i === 0) {
        t.emit('base', 5, 'cost(0) = 0: no jump is needed to stand on stone 0.', pic(0), [['returns', 0]]);
        return 0;
      }
      const known = memo[i];
      t.emit('memo?', 7, known === null || known === undefined ? `Stone ${S(i)} is not in the memo yet, so work it out.` : `Stone ${S(i)} is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
      if (known !== null && known !== undefined) {
        t.emit('hit', 8, `Return the stored cost(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
        return known;
      }
      const gap1 = Math.abs(at(heights, i) - at(heights, i - 1));
      const sub1 = go(i - 1);
      let best = sub1 + gap1;
      t.emit('one', 10, `Last jump from stone ${S(i - 1)}: ${S(sub1)} + |${S(at(heights, i))} − ${S(at(heights, i - 1))}| = ${S(best)}.`, pic(i, [i - 1]), [['best', best]]);
      t.emit('two?', 11, i > 1 ? `Stone ${S(i - 2)} exists, so try the two-stone jump as well.` : 'Stone 1 has no stone two back, so only the one-stone jump counts.', pic(i), [['i', i]]);
      if (i > 1) {
        const gap2 = Math.abs(at(heights, i) - at(heights, i - 2));
        const sub2 = go(i - 2);
        const before = best;
        best = Math.min(best, sub2 + gap2);
        t.emit('two', 12, `Last jump from stone ${S(i - 2)}: ${S(sub2)} + ${S(gap2)} = ${S(sub2 + gap2)}. The cheaper of ${S(before)} and ${S(sub2 + gap2)} is ${S(best)}.`, pic(i, [i - 1, i - 2]), [['best', best]]);
      }
      memo[i] = best;
      t.emit('store', 14, `Store cost(${S(i)}) = ${S(best)} in the memo.`, pic(i), [['memo[' + S(i) + ']', best]]);
      t.emit('return', 15, `cost(${S(i)}) returns ${S(best)}.`, pic(i), [['returns', best]]);
      return best;
    };
    const out = go(heights.length - 1);
    t.emit('answer', 17, `The least energy to reach the last stone is ${S(out)}.`, pic(heights.length - 1), [['answer', out]]);
    return out;
  },
};

export const frogJump: AlgorithmDef<Stones, number> = {
  id: 'frog-jump',
  title: 'Frog jump: least energy to the last stone',
  source: credit(321, 'Frog Jump', 426, 'frog-jump'),
  family: 'dp',
  catalogueIds: ['t0321'],
  ...stonesField,
  optimalName: 'Bottom-up with two running values',
  approaches: [frogBrute, frogMemo],
  listing: `function solve({ heights }) {
  let prev2 = 0;
  let prev1 = 0;
  for (let i = 1; i < heights.length; i++) {
    const one = prev1 + Math.abs(heights[i] - heights[i - 1]);
    const two = i > 1 ? prev2 + Math.abs(heights[i] - heights[i - 2]) : Infinity;
    prev2 = prev1;
    prev1 = Math.min(one, two);
  }
  return prev1;
}`,
  syntaxLines: [9, 11],
  notes: [
    frogHeader,
    N(2, 'Holds the cheapest cost of the stone two behind the current one.', 'A two-stone jump starts there, so its cost is one of the two options.', 'A let that starts at 0 and is first read when i reaches 2.', 'A full dp array of n slots works too but keeps values that are never read again.', 'Rolling variables in place of a DP table.'),
    N(3, 'Holds the cheapest cost of the stone just behind the current one.', 'A one-stone jump starts there; it begins as stone 0, which costs nothing.', 'A let that ends up holding the answer for the last stone.', 'Naming them prev1 and prev2 says how far back each one looks.', 'Rolling variables in place of a DP table.'),
    N(4, 'Visits stones 1 to n − 1 in order.', 'Each stone needs the two stones before it to be finished already.', 'A counting loop; with a single stone it does not run at all.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over a list.'),
    N(5, 'Prices landing on stone i with a one-stone jump.', 'That route is the best way onto stone i − 1 plus the gap of the last jump.', 'prev1 plus the absolute difference of the two heights.', 'Math.abs is needed because a jump down costs as much as a jump up.', 'Splitting a cost by the last move made.'),
    N(6, 'Prices landing on stone i with a two-stone jump, if one exists.', 'Stone 1 has no stone two back, so that route is impossible there.', 'A conditional expression; Infinity makes the impossible route lose any comparison.', 'An if statement works too; Infinity keeps the next line free of special cases.', 'Using Infinity as "this option is not available".'),
    N(7, 'Moves the window forward: the old prev1 becomes the new prev2.', 'For the next stone, the current stone − 1 is two steps back.', 'Copies prev1 into prev2 before prev1 is overwritten.', 'Doing this after line 8 would lose the old prev1 — the order matters.', 'Shifting a window of two remembered values.'),
    N(8, 'Stores the cheapest way onto stone i in prev1.', 'Only the cheaper route can be part of the best journey.', 'Math.min of the two routes priced above.', 'This is dp[i] = min(...) from the table version, kept in one variable.', 'Minimum-cost recurrences with a constant look-back.'),
    N(10, 'Returns the cheapest cost of the last stone.', 'After the loop prev1 belongs to stone n − 1, and for one stone it is still 0.', 'A plain return of the running value.', 'Nothing else is left to compute.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the stones with constant work each, and only two running costs are kept instead of a table of n.' },
  run({ heights }, t) {
    const n = heights.length;
    const dp: Cell[] = new Array<Cell>(n).fill(null);
    dp[0] = 0;
    const pic = (cur: number | null, deps: number[] = []) => tablePic(heights, 'height', dp, 'cost', cur, deps, cur === null ? n - 2 : cur - 2);
    let prev2 = 0;
    t.emit('init', 2, 'prev2 = 0. It will hold the cost of the stone two behind; it is first read at stone 2.', pic(0), [['prev2', prev2]]);
    let prev1 = 0;
    t.emit('init', 3, 'prev1 = 0: the frog starts on stone 0, so reaching it costs nothing.', pic(0), [['prev1', prev1]]);
    for (let i = 1; ; i++) {
      t.emit('loop', 4, i < n ? `Stone ${S(i)}: find the cheapest way to land on it.` : `No stones after stone ${S(n - 1)}, so the loop ends.`, pic(i < n ? i : null), [['i', i]]);
      if (i >= n) break;
      const hi = at(heights, i);
      const one = prev1 + Math.abs(hi - at(heights, i - 1));
      t.emit('one', 5, `One-stone jump from stone ${S(i - 1)}: ${S(prev1)} + |${S(hi)} − ${S(at(heights, i - 1))}| = ${S(one)}.`, pic(i, [i - 1]), [['one', one]]);
      const two = i > 1 ? prev2 + Math.abs(hi - at(heights, i - 2)) : Infinity;
      t.emit('two', 6, i > 1 ? `Two-stone jump from stone ${S(i - 2)}: ${S(prev2)} + |${S(hi)} − ${S(at(heights, i - 2))}| = ${S(two)}.` : 'Stone 1 has no stone two back, so the two-stone route is Infinity (impossible).', pic(i, i > 1 ? [i - 2] : []), [['two', i > 1 ? two : 'Infinity']]);
      prev2 = prev1;
      t.emit('shift', 7, `prev2 = ${S(prev2)}: the cost of stone ${S(i - 1)} is now two behind the next stone.`, pic(i), [['prev2', prev2]]);
      prev1 = Math.min(one, two);
      dp[i] = prev1;
      t.emit('best', 8, `prev1 = min(${S(one)}, ${i > 1 ? S(two) : '∞'}) = ${S(prev1)}: the cheapest way onto stone ${S(i)}.`, pic(i), [['prev1', prev1]]);
    }
    t.emit('done', 10, `The least energy to reach the last stone is ${S(prev1)}.`, pic(n - 1), [['answer', prev1]]);
    return prev1;
  },
  oracle({ heights }) {
    // Walk forward through every possible sequence of jumps and keep the cheapest total.
    let best = Infinity;
    const walk = (pos: number, spent: number): void => {
      if (pos === heights.length - 1) {
        best = Math.min(best, spent);
        return;
      }
      for (const step of [1, 2]) {
        const to = pos + step;
        if (to < heights.length) walk(to, spent + Math.abs(at(heights, to) - at(heights, pos)));
      }
    };
    walk(0, 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A frog sits on the first of n stones laid in a row; stone i has height heights[i]. It wants to reach the last stone. From any stone it may hop to the next stone or skip one and land two stones ahead, and a hop from stone a to stone b costs |heights[a] − heights[b]| energy. What is the least total energy needed?',
    inputFormat: 'A list of 1 to 10 whole numbers from 0 to 100: the heights of the stones, first to last.',
    outputFormat: 'One whole number: the smallest total energy to get from the first stone to the last.',
    intuition: 'Look at the final hop. The frog arrived on the last stone either from one stone back or from two stones back. If the cheapest cost of those two stones were known, the answer would be the smaller of "cost there + this hop". The same question then applies to every earlier stone.',
    bruteForce: 'Recursion that tries both last hops for every stone: correct, but it re-solves the same stones many times, so the calls grow exponentially (143 calls for 10 stones).',
    optimal: 'Work forwards from stone 0, keeping only the cheapest costs of the previous two stones: each new stone takes the smaller of its two possible last hops. O(n) time and O(1) memory.',
    edgeCases: ['A single stone: the frog is already there, so the answer is 0.', 'Two stones: there is only one possible hop, so the answer is their height difference.', 'All stones the same height: every hop is free and the answer is 0.'],
    mistakes: ['Choosing the cheaper hop greedily at each stone, which can lead onto a stone that makes later hops expensive.', 'Forgetting Math.abs, so a hop down appears to give energy back.', 'Reading heights[i − 2] at stone 1, which is outside the list.', 'Updating prev1 before copying it into prev2, which loses the value two back.'],
    hints: ['Which stones could the very last hop have started from?', 'If you knew the best cost for every earlier stone, how would you get the next one?', 'How many earlier answers does each stone ever look at?'],
    interview: 'State the recurrence cost(i) = min(cost(i − 1) + gap, cost(i − 2) + gap), then walk the ladder: recursion, memo, table, two variables. Mention that a greedy choice per hop is wrong and be ready with a small counter-example of your own.',
  },
  examples: [
    { name: 'Six stones', raw: { heights: '5, 25, 10, 40, 15, 30' }, why: 'The costs come out 0, 20, 5, 35, 10, 25: skipping stones 1 and 3 is cheapest, so the answer is 25.' },
    { name: 'One stone', raw: { heights: '7' }, why: 'The frog starts on the last stone; no hop is needed, so the answer is 0.' },
    { name: 'Two stones', raw: { heights: '3, 9' }, why: 'Only one hop is possible: |3 − 9| = 6.' },
    { name: 'Flat row', raw: { heights: '4, 4, 4, 4' }, why: 'Every hop is free, so the answer is 0 whichever route is taken.' },
  ],
  generate: (rand) => ({ heights: randomStones(rand) }),
};

// ───────────────────────────── 427 Frog jump with K distances ─────────────────────────────

interface StonesK {
  readonly heights: number[];
  readonly k: number;
}

const frogKHeader = N(
  1,
  'Declares solve, which takes the stone heights and the longest hop k.',
  'The cheapest total energy depends on the heights and on how far one hop may reach.',
  'The input object is destructured so both values can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'One-dimensional DP where each answer looks back a fixed number of places.',
);

const frogKBrute: Approach<StonesK, number> = {
  key: 'brute',
  name: 'Plain recursion over every last hop',
  idea: 'The last hop onto stone i started from one of the k stones before it, so cost(i) is the smallest of "cost(i − j) + gap" for j = 1 to k. Recursing on every option is correct but re-solves the same stones constantly: with k at least n − 1 the calls double with each stone (128 calls for 8 stones).',
  listing: `function solve({ heights, k }) {
  const cost = (i) => {
    if (i === 0) {
      return 0;
    }
    let best = Infinity;
    for (let j = 1; j <= k && j <= i; j++) {
      best = Math.min(best, cost(i - j) + Math.abs(heights[i] - heights[i - j]));
    }
    return best;
  };
  return cost(heights.length - 1);
}`,
  syntaxLines: [5, 9, 11, 13],
  notes: [
    frogKHeader,
    N(2, 'Defines cost(i): the least energy needed to get from stone 0 to stone i.', 'The answer is the cost of the last stone, and each cost is built from earlier stones.', 'An arrow function that calls itself by name and reads heights and k from outside.', 'A top-level function with the inputs passed along works the same way.', 'Top-down recursion over the positions of a list.'),
    N(3, 'Checks whether i is the starting stone.', 'The recursion has to stop, and stone 0 needs no hop at all.', 'A strict comparison of the index with zero.', 'Stopping on negative indices instead would need an extra impossible value.', 'The base case of a recursion that walks back to the start.'),
    N(4, 'Returns 0 for the starting stone.', 'The frog is already standing there, so no energy has been spent.', 'An early return that ends this call at once.', 'No other value makes sense for a journey of zero hops.', 'Base cases that anchor a minimum-cost recursion.'),
    N(6, 'Starts the best cost for stone i at Infinity.', 'Any real route is cheaper, so the first one tried replaces it.', 'A let that the loop below keeps lowering.', 'Starting from the one-stone route would need that route priced separately.', 'Seeding a running minimum.'),
    N(7, 'Tries every hop length j from 1 up to k.', 'The last hop onto stone i could have been any of those lengths.', 'j also stops at i, because a hop cannot start before stone 0.', 'Checking j <= i inside the loop body would work but reads less clearly.', 'Trying every choice of the last move.'),
    N(8, 'Prices the route whose last hop has length j and keeps the cheapest.', 'The best route onto stone i is the best of these k options.', 'Recursively finds cost(i − j), adds the height gap, and takes Math.min with best.', 'Each recursive call here repeats work other calls already did — the reason for the memo.', 'Minimum-cost recurrences with k choices.'),
    N(10, 'Returns the cheapest energy for stone i.', 'The caller builds its own answer from this one.', 'A plain return of the running minimum.', 'Nothing is stored, so the same stones will be solved again.', 'The end of a recursive call that combines its children.'),
    N(12, 'Starts the recursion at the last stone and returns its answer.', 'Reaching the last stone is what the problem asks about.', 'One call; the helper makes every other call it needs.', 'Walking forward from stone 0 explores the same routes in the other direction.', 'Kicking off a top-down recursion from the goal.'),
  ],
  complexity: { time: 'O(kⁿ)', space: 'O(n)', reason: 'Each call makes up to k more, so the call tree grows exponentially (2ⁿ⁻¹ calls when k ≥ n − 1); the call stack is at most n deep.' },
  run({ heights, k }, t) {
    const calls = new CallTree();
    t.emit('define', 2, `Define cost(i): the least energy to reach stone i with hops of 1 to ${S(k)} stones.`, calls.pic(), [['k', k]]);
    const go = (i: number): number => {
      calls.enter(`cost(${S(i)})`);
      t.emit('call', 3, i === 0 ? 'cost(0) is called: stone 0 is where the frog starts.' : `cost(${S(i)}) is called: not the start, so try every last hop.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      if (i === 0) {
        calls.settle('0');
        t.emit('base', 4, 'cost(0) = 0: the frog is already on stone 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let best = Infinity;
      t.emit('init', 6, `best = Infinity until a route onto stone ${S(i)} has been priced.`, calls.pic(), [['i', i], ['best', 'Infinity']]);
      for (let j = 1; ; j++) {
        const ok = j <= k && j <= i;
        t.emit('loop', 7, ok ? `Try a last hop of ${S(j)} stone(s), from stone ${S(i - j)}.` : `No more hop lengths to try for stone ${S(i)}.`, calls.pic(), [['i', i], ['j', j]]);
        if (!ok) break;
        const gap = Math.abs(at(heights, i) - at(heights, i - j));
        const sub = go(i - j);
        const before = best;
        best = Math.min(best, sub + gap);
        t.emit('try', 8, `From stone ${S(i - j)}: ${S(sub)} + ${S(gap)} = ${S(sub + gap)}; best is now min(${before === Infinity ? '∞' : S(before)}, ${S(sub + gap)}) = ${S(best)}.`, calls.pic(), [['i', i], ['best', best]]);
      }
      calls.settle(S(best));
      t.emit('return', 10, `cost(${S(i)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    const out = go(heights.length - 1);
    calls.finish(S(out));
    t.emit('answer', 12, `The least energy to reach the last stone is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const frogKMemo: Approach<StonesK, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same recursion, but each stone’s cheapest cost is stored the first time it is found and read back afterwards. Every stone is solved once and looks back at most k stones, so the work is O(n·k); the memo and the call stack take O(n) memory.',
  listing: `function solve({ heights, k }) {
  const memo = new Array(heights.length).fill(-1);
  const cost = (i) => {
    if (i === 0) {
      return 0;
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    let best = Infinity;
    for (let j = 1; j <= k && j <= i; j++) {
      best = Math.min(best, cost(i - j) + Math.abs(heights[i] - heights[i - j]));
    }
    memo[i] = best;
    return best;
  };
  return cost(heights.length - 1);
}`,
  syntaxLines: [6, 9, 13, 16, 18],
  notes: [
    frogKHeader,
    N(2, 'Creates the memo: one slot per stone, −1 meaning "not worked out yet".', 'Remembered answers do not have to be recomputed by later calls.', 'new Array(n).fill(-1) gives n slots that all start empty.', 'A Map works the same; −1 is safe because a real cost is never negative.', 'Memoisation: caching the results of a recursive function.'),
    N(3, 'Defines cost(i), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether i is the starting stone.', 'The recursion stops at stone 0, which needs no hop.', 'A strict comparison of the index with zero.', 'Storing memo[0] = 0 up front would also work in place of this check.', 'The base case of a recursion that walks back to the start.'),
    N(5, 'Returns 0 for the starting stone.', 'The frog is already standing there, so nothing has been spent.', 'An early return that ends this call at once.', 'No other value makes sense for a journey of zero hops.', 'Base cases that anchor a minimum-cost recursion.'),
    N(7, 'Checks whether stone i has already been solved.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', 'memo.has(i) with a Map would read the same way.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored answer for stone i.', 'This is what turns exponential work into O(n·k) work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Starts the best cost for stone i at Infinity.', 'Any real route is cheaper, so the first one tried replaces it.', 'A let that the loop below keeps lowering.', 'Starting from the one-stone route would need that route priced separately.', 'Seeding a running minimum.'),
    N(11, 'Tries every hop length j from 1 up to k.', 'The last hop onto stone i could have been any of those lengths.', 'j also stops at i, because a hop cannot start before stone 0.', 'The same loop as the plain recursion; only the memo around it is new.', 'Trying every choice of the last move.'),
    N(12, 'Prices the route whose last hop has length j and keeps the cheapest.', 'The best route onto stone i is the best of these options.', 'cost(i − j) is often a memo hit now, so many of these calls return at once.', 'Without the memo each of these calls would redo all the stones below it.', 'Minimum-cost recurrences with k choices.'),
    N(14, 'Stores the answer for stone i in the memo.', 'Any later call for the same stone gets it for free.', 'Writes best into slot i, replacing the −1 marker.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(15, 'Returns the cheapest energy for stone i.', 'The caller builds its own answer from this one.', 'A plain return of the value just stored.', 'Returning memo[i] would be the same number.', 'The end of a memoised recursive call.'),
    N(17, 'Starts the recursion at the last stone and returns its answer.', 'Reaching the last stone is what the problem asks about.', 'One call; the helper fills the memo on the way down.', 'A loop from stone 1 upwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each stone is solved once and looks back at most k stones; the memo has n slots and the call stack is up to n deep.' },
  run({ heights, k }, t) {
    const memo: Cell[] = new Array<Cell>(heights.length).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => tablePic(heights, 'height', memo, 'memo', cur, deps);
    t.emit('memo', 2, `The memo has ${S(heights.length)} empty slot(s), one per stone.`, pic(null), [['k', k]]);
    t.emit('define', 3, 'Define cost(i), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number): number => {
      t.emit('call', 4, i === 0 ? 'cost(0) is called: stone 0 is where the frog starts.' : `cost(${S(i)}) is called: not the start.`, pic(i), [['i', i]]);
      if (i === 0) {
        t.emit('base', 5, 'cost(0) = 0: no hop is needed to stand on stone 0.', pic(0), [['returns', 0]]);
        return 0;
      }
      const known = memo[i];
      t.emit('memo?', 7, known === null || known === undefined ? `Stone ${S(i)} is not in the memo yet, so work it out.` : `Stone ${S(i)} is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
      if (known !== null && known !== undefined) {
        t.emit('hit', 8, `Return the stored cost(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
        return known;
      }
      let best = Infinity;
      t.emit('init', 10, `best = Infinity until a route onto stone ${S(i)} has been priced.`, pic(i), [['best', 'Infinity']]);
      for (let j = 1; ; j++) {
        const ok = j <= k && j <= i;
        t.emit('loop', 11, ok ? `Try a last hop of ${S(j)} stone(s), from stone ${S(i - j)}.` : `No more hop lengths to try for stone ${S(i)}.`, pic(i, ok ? [i - j] : []), [['i', i], ['j', j]]);
        if (!ok) break;
        const gap = Math.abs(at(heights, i) - at(heights, i - j));
        const sub = go(i - j);
        const before = best;
        best = Math.min(best, sub + gap);
        t.emit('try', 12, `From stone ${S(i - j)}: ${S(sub)} + ${S(gap)} = ${S(sub + gap)}; best is now min(${before === Infinity ? '∞' : S(before)}, ${S(sub + gap)}) = ${S(best)}.`, pic(i, [i - j]), [['best', best]]);
      }
      memo[i] = best;
      t.emit('store', 14, `Store cost(${S(i)}) = ${S(best)} in the memo.`, pic(i), [['memo[' + S(i) + ']', best]]);
      t.emit('return', 15, `cost(${S(i)}) returns ${S(best)}.`, pic(i), [['returns', best]]);
      return best;
    };
    const out = go(heights.length - 1);
    t.emit('answer', 17, `The least energy to reach the last stone is ${S(out)}.`, pic(heights.length - 1), [['answer', out]]);
    return out;
  },
};

export const frogJumpK: AlgorithmDef<StonesK, number> = {
  id: 'frog-jump-k',
  title: 'Frog jump with hops of up to k stones',
  source: credit(714, 'Frog jump with K distances', 427, 'frog-jump-with-k-distances'),
  family: 'dp',
  catalogueIds: ['t0714'],
  fields: [
    { name: 'heights', label: 'Stone heights', hint: 'Whole numbers from 0 to 100, commas between. 1 to 8 stones.' },
    { name: 'k', label: 'Longest hop k', hint: 'A whole number from 1 to 10.' },
  ],
  limits: '1 to 8 stones, each height from 0 to 100; 1 ≤ k ≤ 10. (The original allows up to 10,000 stones and heights up to 10,000; Odyssey stops at 8 stones because the plain recursion makes 2ⁿ⁻¹ calls when k ≥ n − 1 — 128 calls for 8 stones, but already 512 for 10.)',
  parse(raw) {
    const h = intList(raw['heights'], 'heights', { min: 1, max: 8, lo: 0, hi: 100 });
    if (!h.ok) return h;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    return { ok: true, input: { heights: h.input, k: k.input } };
  },
  optimalName: 'Bottom-up table, looking back k stones',
  approaches: [frogKBrute, frogKMemo],
  listing: `function solve({ heights, k }) {
  const dp = new Array(heights.length).fill(0);
  for (let i = 1; i < heights.length; i++) {
    dp[i] = Infinity;
    for (let j = 1; j <= k && j <= i; j++) {
      dp[i] = Math.min(dp[i], dp[i - j] + Math.abs(heights[i] - heights[i - j]));
    }
  }
  return dp[heights.length - 1];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    frogKHeader,
    N(2, 'Creates the table: dp[i] will be the least energy to reach stone i.', 'Each stone needs up to k earlier answers, so they are kept in a table.', 'n slots filled with 0, which is already right for stone 0.', 'Two variables are enough when k = 2; for general k a ring of k slots would save memory.', 'Bottom-up DP with a look-back wider than two.'),
    N(3, 'Visits stones 1 to n − 1 in order.', 'Each stone reads only stones before it, which are finished by then.', 'A counting loop; with a single stone it does not run at all.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over a list.'),
    N(4, 'Starts stone i at Infinity.', 'Any real route is cheaper, so the first hop priced replaces it.', 'Overwrites the 0 the slot was created with.', 'Seeding with the one-stone route would need that route written out separately.', 'Seeding a running minimum inside a table.'),
    N(5, 'Tries every hop length j from 1 up to k.', 'The last hop onto stone i could have been any of those lengths.', 'j also stops at i, because a hop cannot start before stone 0.', 'Starting the loop at max(0, i − k) and counting stones instead reads the same.', 'Trying every choice of the last move.'),
    N(6, 'Prices the route whose last hop has length j and keeps the cheapest.', 'dp[i − j] is already final, so the route cost is exact.', 'A table read, a height gap and a Math.min — no recursion at all.', 'This is the memo recursion turned around so no call stack is needed.', 'Minimum-cost recurrences with k choices.'),
    N(9, 'Returns the cheapest cost of the last stone.', 'That slot answers the question asked.', 'Reads the final slot of the table.', 'Returning the whole table would give every stone’s answer at once.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n stones looks back at most k stones, and the table holds one number per stone.' },
  run({ heights, k }, t) {
    const n = heights.length;
    const dp: Cell[] = new Array<Cell>(n).fill(null);
    dp[0] = 0;
    const pic = (cur: number | null, deps: number[] = []) => tablePic(heights, 'height', dp, 'dp', cur, deps);
    t.emit('table', 2, `A table of ${S(n)} slot(s); dp[0] = 0 because the frog starts on stone 0.`, pic(0), [['k', k]]);
    for (let i = 1; ; i++) {
      t.emit('loop', 3, i < n ? `Stone ${S(i)}: find the cheapest way to land on it.` : `No stones after stone ${S(n - 1)}, so the loop ends.`, pic(i < n ? i : null), [['i', i]]);
      if (i >= n) break;
      let cur = Infinity;
      t.emit('init', 4, `dp[${S(i)}] = Infinity until a hop onto stone ${S(i)} has been priced.`, pic(i), [['i', i], ['dp[i]', 'Infinity']]);
      for (let j = 1; ; j++) {
        const ok = j <= k && j <= i;
        t.emit('inner', 5, ok ? `Hop of ${S(j)} stone(s), from stone ${S(i - j)}.` : `Every allowed hop onto stone ${S(i)} has been tried.`, pic(i, ok ? [i - j] : []), [['i', i], ['j', j]]);
        if (!ok) break;
        const route = (dp[i - j] ?? 0) + Math.abs(at(heights, i) - at(heights, i - j));
        const before = cur;
        cur = Math.min(cur, route);
        dp[i] = cur;
        t.emit('try', 6, `dp[${S(i - j)}] + |${S(at(heights, i))} − ${S(at(heights, i - j))}| = ${S(route)}; dp[${S(i)}] = min(${before === Infinity ? '∞' : S(before)}, ${S(route)}) = ${S(cur)}.`, pic(i, [i - j]), [['dp[i]', cur]]);
      }
    }
    const out = dp[n - 1] ?? 0;
    t.emit('done', 9, `The least energy to reach the last stone is ${S(out)}.`, pic(n - 1), [['answer', out]]);
    return out;
  },
  oracle({ heights, k }) {
    // Walk forward through every possible sequence of hops and keep the cheapest total.
    let best = Infinity;
    const walk = (pos: number, spent: number): void => {
      if (pos === heights.length - 1) {
        best = Math.min(best, spent);
        return;
      }
      for (let step = 1; step <= k && pos + step < heights.length; step++) {
        walk(pos + step, spent + Math.abs(at(heights, pos + step) - at(heights, pos)));
      }
    };
    walk(0, 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A frog sits on the first of n stones in a row; stone i has height heights[i]. From any stone it may hop forward by 1, 2, … up to k stones, and a hop from stone a to stone b costs |heights[a] − heights[b]| energy. What is the least total energy needed to reach the last stone?',
    inputFormat: 'A list of 1 to 8 whole numbers from 0 to 100 (the stone heights, first to last) and a whole number k from 1 to 10.',
    outputFormat: 'One whole number: the smallest total energy to get from the first stone to the last.',
    intuition: 'The same idea as the two-hop frog, widened: the last hop onto stone i came from one of the k stones before it, so the best cost of stone i is the smallest "best cost there + this hop" over those k stones.',
    bruteForce: 'Recursion that tries all k last hops for every stone: correct, but it re-solves the same stones again and again — 128 calls for 8 stones when every hop length is allowed, doubling with each extra stone.',
    optimal: 'Fill a table from stone 0 upwards; each slot takes the minimum over its k predecessors. O(n·k) time and O(n) memory (O(k) with a ring of k slots).',
    edgeCases: ['A single stone: no hop is needed, so the answer is 0.', 'k = 1: the frog must visit every stone, so the answer is the sum of all neighbouring gaps.', 'k larger than the number of stones: the frog may jump straight to the last stone, but that is not always cheapest.'],
    mistakes: ['Letting j run past i, which reads heights at a negative index.', 'Starting the minimum at 0 instead of Infinity, so every stone appears to cost nothing.', 'Assuming the longest hop is always best because it uses fewer hops.'],
    hints: ['Which stones could the very last hop have started from?', 'How many earlier answers does each stone look at now, compared with the two-hop frog?', 'Is there any stone whose answer you know without working?'],
    interview: 'Show that the two-hop frog is the case k = 2 of this one, give the O(n·k) table, and mention that memory can drop to O(k) by keeping only the last k answers in a ring.',
  },
  examples: [
    { name: 'Seven stones, k = 3', raw: { heights: '12, 30, 18, 4, 22, 9, 15', k: '3' }, why: 'The table fills 0, 18, 6, 8, 10, 13, 17: the best route is 0 → 2 → 4 → 6 for 6 + 4 + 7 = 17.' },
    { name: 'k = 1', raw: { heights: '8, 3, 6', k: '1' }, why: 'Only single hops are allowed, so the answer is 5 + 3 = 8.' },
    { name: 'One stone', raw: { heights: '50', k: '4' }, why: 'The frog is already on the last stone: 0.' },
    { name: 'k beyond the row', raw: { heights: '10, 40, 20, 35', k: '10' }, why: 'Jumping straight to the end costs 25, and so does 0 → 2 → 3 (10 + 15): the answer is 25.' },
  ],
  generate: (rand) => ({ heights: randomStones(rand, 8), k: S(randInt(rand, 1, 10)) }),
};

// ───────────────────────────── 428 Maximum sum of non-adjacent elements ─────────────────────────────

interface Nums {
  readonly nums: number[];
}

const randomValues = (rand: () => number, most: number, hi: number): string => {
  const n = randInt(rand, 1, most);
  if (rand() < 0.15) return Array.from({ length: n }, () => (rand() < 0.5 ? 0 : randInt(rand, 0, hi))).join(', ');
  return Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ');
};

const nonAdjHeader = N(
  1,
  'Declares solve, which takes the list of numbers.',
  'The best total depends only on the values and on which ones sit side by side.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'One-dimensional "take it or skip it" DP over a list.',
);

const nonAdjBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Plain recursion: take it or skip it',
  idea: 'For the last element there are two choices: take it (then its left neighbour is off-limits) or skip it. best(i) is the larger of the two, each worked out by asking the same question further left. Correct, but the same prefixes are solved again and again, so the calls grow like the Fibonacci numbers.',
  listing: `function solve({ nums }) {
  const best = (i) => {
    if (i < 0) {
      return 0;
    }
    if (i === 0) {
      return nums[0];
    }
    const take = nums[i] + best(i - 2);
    const skip = best(i - 1);
    return Math.max(take, skip);
  };
  return best(nums.length - 1);
}`,
  syntaxLines: [5, 8, 12, 14],
  notes: [
    nonAdjHeader,
    N(2, 'Defines best(i): the largest sum that can be picked from nums[0..i] with no two picks side by side.', 'The answer is best of the whole list, and each best is defined through shorter prefixes.', 'An arrow function that calls itself by name and reads nums from outside.', 'Recursing from the left end instead works the same, with the prefix becoming a suffix.', 'Top-down recursion over prefixes of a list.'),
    N(3, 'Checks for an empty prefix (i has gone past the start).', 'Taking element 1 sends the recursion to index −1, which has nothing left.', 'i < 0 means no elements remain to choose from.', 'Guarding the call site instead would need a check before every recursive call.', 'Base cases for "nothing left to choose".'),
    N(4, 'Returns 0 for an empty prefix.', 'Choosing nothing adds nothing to the sum.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(6, 'Checks for a prefix with exactly one element.', 'With one element, taking it is always best because values are never negative.', 'A strict comparison of the index with zero.', 'Without this case the recursion would still work through i < 0, with one more call.', 'A second base case that shortens the recursion.'),
    N(7, 'Returns nums[0], the only element of that prefix.', 'Taking it beats taking nothing, since nums[0] ≥ 0.', 'Reads the first value and returns it.', 'Math.max(nums[0], 0) would be needed if negatives were allowed.', 'Base cases that anchor a maximum-sum recursion.'),
    N(9, 'Prices taking nums[i]: its value plus the best of the prefix that ends two places back.', 'Taking element i rules out element i − 1, so the rest must come from nums[0..i − 2].', 'One recursive call on i − 2, then an addition.', 'Naming the two options take and skip makes the choice easy to read.', 'The "take it" branch of a take-or-skip recursion.'),
    N(10, 'Prices skipping nums[i]: the best of the prefix that ends one place back.', 'Skipping element i leaves element i − 1 free to be taken or not.', 'One recursive call on i − 1.', 'This call re-solves best(i − 2) inside it — the repeated work a memo removes.', 'The "skip it" branch of a take-or-skip recursion.'),
    N(11, 'Returns the better of taking and skipping.', 'Every valid choice of picks either includes element i or does not, so these two cover them all.', 'Math.max of the two totals.', 'Nothing is stored, so the same prefixes will be solved again.', 'Maximum over the choices at one position.'),
    N(13, 'Starts the recursion at the last index and returns its answer.', 'The whole list is the prefix that ends at the last index.', 'One call; the helper makes every other call it needs.', 'Starting at the first index with suffixes is the mirror image.', 'Kicking off a top-down recursion from the end.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call makes two more, so the calls grow like the Fibonacci numbers (177 calls for 10 values); the call stack is at most n deep.' },
  run({ nums }, t) {
    const calls = new CallTree();
    t.emit('define', 2, 'Define best(i): the largest sum from nums[0..i] with no two picks side by side.', calls.pic(), [['n', nums.length]]);
    const go = (i: number): number => {
      calls.enter(`best(${S(i)})`);
      t.emit('call', 3, i < 0 ? `best(${S(i)}) is called: the prefix is empty.` : `best(${S(i)}) is called: the prefix nums[0..${S(i)}] is not empty.`, calls.pic(), [['i', i], ['calls', calls.size]]);
      if (i < 0) {
        calls.settle('0');
        t.emit('empty', 4, `best(${S(i)}) = 0: with nothing left, the sum is 0.`, calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      t.emit('one?', 6, i === 0 ? 'Only nums[0] is left in this prefix.' : `More than one element is left (indices 0 to ${S(i)}).`, calls.pic(), [['i', i]]);
      if (i === 0) {
        const v = at(nums, 0);
        calls.settle(S(v));
        t.emit('first', 7, `best(0) = nums[0] = ${S(v)}: take the only element.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const sub2 = go(i - 2);
      const take = at(nums, i) + sub2;
      t.emit('take', 9, `Take nums[${S(i)}] = ${S(at(nums, i))}: ${S(at(nums, i))} + best(${S(i - 2)}) = ${S(at(nums, i))} + ${S(sub2)} = ${S(take)}.`, calls.pic(), [['take', take]]);
      const skip = go(i - 1);
      t.emit('skip', 10, `Skip nums[${S(i)}]: best(${S(i - 1)}) = ${S(skip)}.`, calls.pic(), [['take', take], ['skip', skip]]);
      const out = Math.max(take, skip);
      calls.settle(S(out));
      t.emit('return', 11, `best(${S(i)}) = max(${S(take)}, ${S(skip)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      calls.pop();
      return out;
    };
    const out = go(nums.length - 1);
    calls.finish(S(out));
    t.emit('answer', 13, `The largest sum with no two neighbours is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const nonAdjMemo: Approach<Nums, number> = {
  key: 'better',
  name: 'Recursion with a memo',
  idea: 'The same take-or-skip recursion, but best(i) is stored the first time it is found and read back afterwards. Each prefix is solved once, so the work is O(n); the memo and the call stack take O(n) memory.',
  listing: `function solve({ nums }) {
  const memo = new Array(nums.length).fill(-1);
  const best = (i) => {
    if (i < 0) {
      return 0;
    }
    if (i === 0) {
      return nums[0];
    }
    if (memo[i] !== -1) {
      return memo[i];
    }
    const take = nums[i] + best(i - 2);
    const skip = best(i - 1);
    memo[i] = Math.max(take, skip);
    return memo[i];
  };
  return best(nums.length - 1);
}`,
  syntaxLines: [6, 9, 12, 17, 19],
  notes: [
    nonAdjHeader,
    N(2, 'Creates the memo: one slot per index, −1 meaning "not worked out yet".', 'Remembered answers do not have to be recomputed by later calls.', 'new Array(n).fill(-1) gives n slots that all start empty.', 'A Map works the same; −1 is safe because a real sum is never negative.', 'Memoisation: caching the results of a recursive function.'),
    N(3, 'Defines best(i), which now reads and fills the shared memo.', 'Every call must see the same memo for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks for an empty prefix (i has gone past the start).', 'Taking element 1 sends the recursion to index −1, which has nothing left.', 'i < 0 means no elements remain to choose from.', 'Guarding every call site instead would repeat the check in two places.', 'Base cases for "nothing left to choose".'),
    N(5, 'Returns 0 for an empty prefix.', 'Choosing nothing adds nothing to the sum.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(7, 'Checks for a prefix with exactly one element.', 'With one element, taking it is best because values are never negative.', 'A strict comparison of the index with zero.', 'Storing memo[0] = nums[0] up front would replace this check.', 'A second base case that shortens the recursion.'),
    N(8, 'Returns nums[0], the only element of that prefix.', 'Taking it beats taking nothing, since nums[0] ≥ 0.', 'Reads the first value and returns it.', 'Math.max(nums[0], 0) would be needed if negatives were allowed.', 'Base cases that anchor a maximum-sum recursion.'),
    N(10, 'Checks whether best(i) has already been worked out.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', 'memo.has(i) with a Map would read the same way.', 'The cache look-up that comes before any real work.'),
    N(11, 'Returns the stored answer for index i.', 'This is what turns exponential work into linear work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(13, 'Prices taking nums[i]: its value plus the best of the prefix two places back.', 'Taking element i rules out element i − 1.', 'One recursive call on i − 2, then an addition.', 'The same line as the plain recursion; only the memo around it is new.', 'The "take it" branch of a take-or-skip recursion.'),
    N(14, 'Prices skipping nums[i]: the best of the prefix one place back.', 'Skipping element i leaves element i − 1 free.', 'Inside this call, best(i − 2) is now a memo hit.', 'Without the memo this call would redo everything below index i − 1.', 'The "skip it" branch of a take-or-skip recursion.'),
    N(15, 'Stores the better of taking and skipping in the memo.', 'Any later call for the same prefix gets it for free.', 'Math.max of the two totals, written into slot i.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(16, 'Returns the stored best for index i.', 'The caller builds its own answer from this one.', 'Reads back the slot just written.', 'Returning the Math.max result directly would be the same number.', 'The end of a memoised recursive call.'),
    N(18, 'Starts the recursion at the last index and returns its answer.', 'The whole list is the prefix that ends at the last index.', 'One call; the helper fills the memo on the way down.', 'A loop from the left (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is solved once and afterwards answered from the memo, so there are about 2n calls; the memo has n slots and the stack is up to n deep.' },
  run({ nums }, t) {
    const memo: Cell[] = new Array<Cell>(nums.length).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => tablePic(nums, 'value', memo, 'memo', cur, deps);
    t.emit('memo', 2, `The memo has ${S(nums.length)} empty slot(s), one per index.`, pic(null), [['n', nums.length]]);
    t.emit('define', 3, 'Define best(i), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (i: number): number => {
      t.emit('call', 4, i < 0 ? `best(${S(i)}) is called: the prefix is empty.` : `best(${S(i)}) is called: the prefix is not empty.`, pic(i < 0 ? null : i), [['i', i]]);
      if (i < 0) {
        t.emit('empty', 5, `best(${S(i)}) = 0: with nothing left, the sum is 0.`, pic(null), [['returns', 0]]);
        return 0;
      }
      t.emit('one?', 7, i === 0 ? 'Only nums[0] is left in this prefix.' : 'More than one element is left in this prefix.', pic(i), [['i', i]]);
      if (i === 0) {
        t.emit('first', 8, `best(0) = nums[0] = ${S(at(nums, 0))}.`, pic(0), [['returns', at(nums, 0)]]);
        return at(nums, 0);
      }
      const known = memo[i];
      t.emit('memo?', 10, known === null || known === undefined ? `best(${S(i)}) is not in the memo yet, so work it out.` : `best(${S(i)}) is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
      if (known !== null && known !== undefined) {
        t.emit('hit', 11, `Return the stored best(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
        return known;
      }
      const sub2 = go(i - 2);
      const take = at(nums, i) + sub2;
      t.emit('take', 13, `Take nums[${S(i)}]: ${S(at(nums, i))} + best(${S(i - 2)}) = ${S(at(nums, i))} + ${S(sub2)} = ${S(take)}.`, pic(i, i >= 2 ? [i - 2] : []), [['take', take]]);
      const skip = go(i - 1);
      t.emit('skip', 14, `Skip nums[${S(i)}]: best(${S(i - 1)}) = ${S(skip)}.`, pic(i, [i - 1]), [['take', take], ['skip', skip]]);
      const out = Math.max(take, skip);
      memo[i] = out;
      t.emit('store', 15, `memo[${S(i)}] = max(${S(take)}, ${S(skip)}) = ${S(out)}.`, pic(i), [['memo[' + S(i) + ']', out]]);
      t.emit('return', 16, `best(${S(i)}) returns ${S(out)}.`, pic(i), [['returns', out]]);
      return out;
    };
    const out = go(nums.length - 1);
    t.emit('answer', 18, `The largest sum with no two neighbours is ${S(out)}.`, pic(nums.length - 1), [['answer', out]]);
    return out;
  },
};

export const maxSumNonAdjacent: AlgorithmDef<Nums, number> = {
  id: 'max-sum-non-adjacent',
  title: 'Largest sum with no two neighbours picked',
  source: credit(114, 'Maximum sum of non adjacent elements', 428, 'maximum-sum-of-non-adjacent-elements'),
  family: 'dp',
  catalogueIds: ['t0114'],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 1,000, commas between. 1 to 8 of them.' }],
  limits: '1 to 8 numbers, each from 0 to 1,000. (The original allows up to 100,000 numbers; Odyssey stops at 8 so the plain recursion, which makes 67 calls for 8 numbers, stays short enough to watch.)',
  parse(raw) {
    const v = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 1000 });
    return v.ok ? { ok: true, input: { nums: v.input } } : v;
  },
  optimalName: 'Bottom-up with two running values',
  approaches: [nonAdjBrute, nonAdjMemo],
  listing: `function solve({ nums }) {
  let prev2 = 0;
  let prev1 = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const take = nums[i] + prev2;
    const skip = prev1;
    prev2 = prev1;
    prev1 = Math.max(take, skip);
  }
  return prev1;
}`,
  syntaxLines: [9, 11],
  notes: [
    nonAdjHeader,
    N(2, 'Holds the best sum of the prefix that ends two places back.', 'Taking the current element means the rest must come from that shorter prefix.', 'Starts at 0: before index 0 there is nothing to pick.', 'A full dp array of n slots works too but keeps values that are never read again.', 'Rolling variables in place of a DP table.'),
    N(3, 'Holds the best sum of the prefix that ends one place back; it starts as nums[0].', 'With only the first element, taking it is best because values are never negative.', 'A let that ends up holding the answer for the whole list.', 'Starting the loop at 0 with prev1 = 0 works too, at the cost of one more pass.', 'Rolling variables in place of a DP table.'),
    N(4, 'Visits indices 1 to n − 1 in order.', 'Each prefix needs the two shorter prefixes to be finished first.', 'A counting loop; with one number it does not run at all.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over prefixes.'),
    N(5, 'Prices taking nums[i]: its value plus the best two places back.', 'Taking element i rules out element i − 1.', 'One addition with the running value prev2.', 'This is dp[i − 2] + nums[i] from the table version.', 'The "take it" branch of a take-or-skip DP.'),
    N(6, 'Prices skipping nums[i]: the best one place back, unchanged.', 'Skipping element i leaves the best of the shorter prefix as it was.', 'Copies prev1 into a named value for the comparison below.', 'Using prev1 directly in line 8 would work but hides the choice being made.', 'The "skip it" branch of a take-or-skip DP.'),
    N(7, 'Moves the window forward: the old prev1 becomes the new prev2.', 'For the next index, this prefix is two places back.', 'Copies prev1 into prev2 before prev1 is overwritten.', 'Doing this after line 8 would lose the old prev1 — the order matters.', 'Shifting a window of two remembered values.'),
    N(8, 'Stores the best sum of the prefix ending at i in prev1.', 'Every valid choice either takes element i or skips it, so the larger covers both.', 'Math.max of the two totals priced above.', 'This is dp[i] = max(...) from the table version, kept in one variable.', 'Maximum-sum recurrences with a two-place look-back.'),
    N(10, 'Returns the best sum of the whole list.', 'After the loop prev1 belongs to the last index; for one number it is nums[0].', 'A plain return of the running value.', 'Nothing else is left to compute.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the list with constant work per element, and only two running sums are kept instead of a table.' },
  run({ nums }, t) {
    const n = nums.length;
    const dp: Cell[] = new Array<Cell>(n).fill(null);
    const pic = (cur: number | null, deps: number[] = []) => tablePic(nums, 'value', dp, 'best', cur, deps, cur === null ? n - 2 : cur - 2);
    let prev2 = 0;
    t.emit('init', 2, 'prev2 = 0: before the first element nothing can be picked.', pic(null), [['prev2', prev2]]);
    let prev1 = at(nums, 0);
    dp[0] = prev1;
    t.emit('init', 3, `prev1 = nums[0] = ${S(prev1)}: with one element, take it.`, pic(0), [['prev1', prev1]]);
    for (let i = 1; ; i++) {
      t.emit('loop', 4, i < n ? `Index ${S(i)}: take nums[${S(i)}] = ${S(at(nums, i))} or skip it?` : 'Every element has been considered, so the loop ends.', pic(i < n ? i : null), [['i', i]]);
      if (i >= n) break;
      const take = at(nums, i) + prev2;
      t.emit('take', 5, `Take it: ${S(at(nums, i))} + ${S(prev2)} = ${S(take)}.`, pic(i, i >= 2 ? [i - 2] : []), [['take', take]]);
      const skip = prev1;
      t.emit('skip', 6, `Skip it: keep the best so far, ${S(skip)}.`, pic(i, [i - 1]), [['take', take], ['skip', skip]]);
      prev2 = prev1;
      t.emit('shift', 7, `prev2 = ${S(prev2)}: the best up to index ${S(i - 1)} is now two places behind the next index.`, pic(i), [['prev2', prev2]]);
      prev1 = Math.max(take, skip);
      dp[i] = prev1;
      t.emit('best', 8, `prev1 = max(${S(take)}, ${S(skip)}) = ${S(prev1)}: the best sum using indices 0 to ${S(i)}.`, pic(i), [['prev1', prev1]]);
    }
    t.emit('done', 10, `The largest sum with no two neighbours is ${S(prev1)}.`, pic(n - 1), [['answer', prev1]]);
    return prev1;
  },
  oracle({ nums }) {
    // Try every subset whose chosen positions never touch, and keep the largest sum.
    let best = 0;
    for (let mask = 0; mask < 1 << nums.length; mask++) {
      if ((mask & (mask << 1)) !== 0) continue;
      let sum = 0;
      nums.forEach((v, i) => {
        if (((mask >> i) & 1) === 1) sum += v;
      });
      best = Math.max(best, sum);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of non-negative whole numbers, pick some of them so that no two picked numbers stand next to each other in the list. Return the largest possible total of the picked numbers.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from 0 to 1,000.',
    outputFormat: 'One whole number: the largest total of a pick with no two neighbours.',
    intuition: 'Look at the last number. Either it is picked — then its neighbour is not, and the rest comes from the list two places shorter — or it is not picked, and the answer is the best of the list one place shorter. The larger of the two is the answer.',
    bruteForce: 'Recursion over "take it or skip it" for every index: correct, but the same prefixes are solved many times, so the calls grow exponentially (177 calls for 10 numbers).',
    optimal: 'Walk left to right keeping two running values: the best up to the previous index and the best up to the one before. Each step is max(take, skip). O(n) time and O(1) memory.',
    edgeCases: ['One number: pick it; the answer is that number.', 'Two numbers: they are neighbours, so only the larger can be picked.', 'Zeros in the list: picking a 0 never helps, but skipping it may let both its neighbours be picked.'],
    mistakes: ['Picking every other index (all even or all odd positions), which misses gaps of two or more.', 'Greedily taking the largest number first, which can block two neighbours whose sum is larger.', 'Overwriting prev1 before copying it into prev2.'],
    hints: ['What are the only two possibilities for the last number?', 'If the last number is picked, which part of the list can the other picks come from?', 'How many earlier answers does each step look at?'],
    interview: 'This is House Robber on a straight street. Give the take-or-skip recurrence, show the memo and the two-variable loop, and mention that the circular version (the next problem) runs this twice.',
  },
  examples: [
    { name: 'Six numbers', raw: { nums: '6, 2, 9, 4, 1, 7' }, why: 'The running best goes 6, 6, 15, 15, 16, 22: picking 6, 9 and 7 (indices 0, 2, 5) gives 22.' },
    { name: 'One number', raw: { nums: '42' }, why: 'Nothing to compare: the answer is 42.' },
    { name: 'Two neighbours', raw: { nums: '3, 8' }, why: 'Only one can be picked, so the answer is the larger, 8.' },
    { name: 'Gap of two', raw: { nums: '5, 0, 0, 5' }, why: 'Picking the two ends (positions 0 and 3) gives 10, which taking every other index misses.' },
  ],
  generate: (rand) => ({ nums: randomValues(rand, 8, 1000) }),
};

// ───────────────────────────── 429 House robber (houses in a circle) ─────────────────────────────

interface Money {
  readonly money: number[];
}

/**
 * The houses, then one row per pass: pass 0 leaves out the last house, pass 1 the first. The
 * house the active pass leaves out is drawn as off.
 */
function circlePic(money: ReadonlyArray<number>, rows: readonly [Cell[], Cell[]], pass: 0 | 1 | null, cur: number | null, deps: ReadonlyArray<number> = [], dropBelow = -1): Viz {
  const n = money.length;
  const left = pass === 0 ? n - 1 : pass === 1 ? 0 : -1;
  const rowTones = (r: 0 | 1): Tone[] =>
    rows[r].map((v, j): Tone => (pass === r && j === cur ? 'on' : v === null ? 'muted' : pass === r && j < dropBelow ? 'off' : 'done'));
  const gridRow = pass === null ? 0 : pass + 1;
  return gridViz([money.map(S), ...rows.map((r) => r.map((v) => (v === null ? '' : S(v))))], {
    rowLabels: ['money', 'skip last house', 'skip first house'],
    colLabels: money.map((_, j) => S(j)),
    tones: [money.map((_, j): Tone => (j === left && n > 1 ? 'off' : j === cur ? 'on' : 'plain')), rowTones(0), rowTones(1)],
    current: pass === null || cur === null ? null : [gridRow, cur],
    deps: pass === null ? [] : deps.map((d) => [gridRow, d] as const),
    depsLabel: 'earlier answers of this pass read to compute it',
  });
}

const robHeader = N(
  1,
  'Declares solve, which takes the money in each house, in order round the circle.',
  'The best haul depends only on the amounts and on which houses are neighbours.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Take-or-skip DP on a circle, solved as two straight lines.',
);
const robN = N(2, 'Names the number of houses n.', 'It is needed for the single-house case and for both passes.', 'Reads money.length once.', 'Writing money.length each time works but is longer to read.', 'Naming a length that is used several times.');
const robOne = N(3, 'Checks whether there is only one house.', 'With one house, "leave out the first" and "leave out the last" would both leave nothing.', 'A strict comparison of n with 1.', 'Letting the passes handle it would wrongly return 0 for a single house.', 'Special-casing the size where a general rule breaks.');
const robOneRet = N(4, 'Returns the money of the only house.', 'A lone house has no neighbours, so robbing it is safe and best.', 'Reads money[0] and returns it.', 'No other value can be larger, since amounts are never negative.', 'Handling the smallest input directly.');
const robSplit = (line: number): ReturnType<typeof N> =>
  N(line, 'Returns the better of the two passes: without the last house, and without the first house.', 'The first and last houses touch, so at least one of them is left alone; each pass covers one of those cases.', 'Two straight-line solves over 0..n − 2 and 1..n − 1, then Math.max.', 'Trying "first robbed" and "first not robbed" as two cases is the same split in other words.', 'Breaking a circle into two straight lines.');

const robBrute: Approach<Money, number> = {
  key: 'brute',
  name: 'Plain recursion, once per straight line',
  idea: 'Leave out the last house and solve the straight street that remains, then leave out the first house and do it again; the answer is the larger. Each straight street is solved with the take-or-skip recursion, which re-solves the same prefixes many times.',
  listing: `function solve({ money }) {
  const n = money.length;
  if (n === 1) {
    return money[0];
  }
  const best = (lo, i) => {
    if (i < lo) {
      return 0;
    }
    if (i === lo) {
      return money[lo];
    }
    const take = money[i] + best(lo, i - 2);
    const skip = best(lo, i - 1);
    return Math.max(take, skip);
  };
  return Math.max(best(0, n - 2), best(1, n - 1));
}`,
  syntaxLines: [5, 9, 12, 16, 18],
  notes: [
    robHeader,
    robN,
    robOne,
    robOneRet,
    N(6, 'Defines best(lo, i): the largest haul from houses lo..i of a straight street.', 'Each pass is a straight street that starts at lo, so lo is passed along.', 'An arrow function that calls itself by name and reads money from outside.', 'Copying each street into its own array works too, at the cost of memory.', 'Top-down recursion over a slice of a list.'),
    N(7, 'Checks for an empty street (i has gone past lo).', 'Robbing house lo + 1 sends the recursion to lo − 1, where nothing is left.', 'i < lo means no houses remain in this street.', 'Guarding each call site instead would repeat the check twice.', 'Base cases for "nothing left to choose".'),
    N(8, 'Returns 0 for an empty street.', 'Robbing nothing gains nothing.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(10, 'Checks for a street of exactly one house.', 'With one house left, robbing it is best because amounts are never negative.', 'A strict comparison of i with the street start lo.', 'Without this case the recursion still works through i < lo, with an extra call.', 'A second base case that shortens the recursion.'),
    N(11, 'Returns the money of that one house.', 'Taking it beats taking nothing.', 'Reads money[lo] and returns it.', 'Math.max(money[lo], 0) would be needed if amounts could be negative.', 'Base cases that anchor a maximum-sum recursion.'),
    N(13, 'Prices robbing house i: its money plus the best of the street two houses back.', 'Robbing house i makes house i − 1 off-limits.', 'One recursive call on i − 2, then an addition.', 'Naming the options take and skip makes the choice easy to read.', 'The "take it" branch of a take-or-skip recursion.'),
    N(14, 'Prices leaving house i alone: the best of the street one house back.', 'House i − 1 is then free to be robbed or not.', 'One recursive call on i − 1.', 'This call re-solves best(lo, i − 2) inside it — the repeated work a memo removes.', 'The "skip it" branch of a take-or-skip recursion.'),
    N(15, 'Returns the better of robbing and skipping house i.', 'Every plan either robs house i or does not.', 'Math.max of the two totals.', 'Nothing is stored, so the same prefixes will be solved again.', 'Maximum over the choices at one position.'),
    robSplit(17),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each pass is a take-or-skip recursion whose calls grow like the Fibonacci numbers (109 calls per pass for 10 houses); the stack is at most n deep.' },
  run({ money }, t) {
    const n = money.length;
    const calls = new CallTree();
    calls.enter('solve');
    t.emit('n', 2, `There are ${S(n)} house(s) in the circle.`, calls.pic(), [['n', n]]);
    t.emit('one?', 3, n === 1 ? 'Only one house: it has no neighbours.' : 'More than one house, so the first and last houses are neighbours.', calls.pic(), [['n', n]]);
    if (n === 1) {
      const v = at(money, 0);
      calls.settle(S(v));
      calls.finish(S(v));
      t.emit('single', 4, `Rob the only house: ${S(v)}.`, calls.pic(), [['answer', v]]);
      return v;
    }
    t.emit('define', 6, 'Define best(lo, i): the largest haul from houses lo..i of a straight street.', calls.pic(), [['n', n]]);
    const go = (lo: number, i: number): number => {
      calls.enter(`best(${S(lo)},${S(i)})`);
      t.emit('call', 7, i < lo ? `best(${S(lo)}, ${S(i)}) is called: no houses are left.` : `best(${S(lo)}, ${S(i)}) is called: houses ${S(lo)} to ${S(i)} are left.`, calls.pic(), [['lo', lo], ['i', i], ['calls', calls.size]]);
      if (i < lo) {
        calls.settle('0');
        t.emit('empty', 8, 'Nothing is left to rob, so this street is worth 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      t.emit('one?', 10, i === lo ? `Only house ${S(lo)} is left in this street.` : 'More than one house is left in this street.', calls.pic(), [['lo', lo], ['i', i]]);
      if (i === lo) {
        const v = at(money, lo);
        calls.settle(S(v));
        t.emit('first', 11, `Rob house ${S(lo)}: ${S(v)}.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const sub2 = go(lo, i - 2);
      const take = at(money, i) + sub2;
      t.emit('take', 13, `Rob house ${S(i)}: ${S(at(money, i))} + best(${S(lo)}, ${S(i - 2)}) = ${S(at(money, i))} + ${S(sub2)} = ${S(take)}.`, calls.pic(), [['take', take]]);
      const skip = go(lo, i - 1);
      t.emit('skip', 14, `Leave house ${S(i)}: best(${S(lo)}, ${S(i - 1)}) = ${S(skip)}.`, calls.pic(), [['take', take], ['skip', skip]]);
      const out = Math.max(take, skip);
      calls.settle(S(out));
      t.emit('return', 15, `best(${S(lo)}, ${S(i)}) = max(${S(take)}, ${S(skip)}) = ${S(out)}.`, calls.pic(), [['returns', out]]);
      calls.pop();
      return out;
    };
    t.emit('passA', 17, `First pass: leave out the last house (${S(n - 1)}) and solve houses 0 to ${S(n - 2)}.`, calls.pic(), [['n', n]]);
    const a = go(0, n - 2);
    t.emit('passB', 17, `Second pass: leave out the first house and solve houses 1 to ${S(n - 1)}.`, calls.pic(), [['without last', a]]);
    const b = go(1, n - 1);
    const out = Math.max(a, b);
    calls.settle(S(out));
    calls.finish(S(out));
    t.emit('answer', 17, `max(${S(a)}, ${S(b)}) = ${S(out)}: the best haul that never robs two neighbours, found with ${S(calls.size - 1)} calls.`, calls.pic(), [['without last', a], ['without first', b], ['answer', out]]);
    return out;
  },
};

const robMemo: Approach<Money, number> = {
  key: 'better',
  name: 'Recursion with a memo, once per straight line',
  idea: 'The same two passes, but inside each pass best(i) is stored the first time it is found and read back afterwards. Each house is solved once per pass, so the work is O(n); each memo and the call stack take O(n) memory.',
  listing: `function solve({ money }) {
  const n = money.length;
  if (n === 1) {
    return money[0];
  }
  const line = (lo, hi) => {
    const memo = new Array(n).fill(-1);
    const best = (i) => {
      if (i < lo) {
        return 0;
      }
      if (i === lo) {
        return money[lo];
      }
      if (memo[i] !== -1) {
        return memo[i];
      }
      memo[i] = Math.max(money[i] + best(i - 2), best(i - 1));
      return memo[i];
    };
    return best(hi);
  };
  return Math.max(line(0, n - 2), line(1, n - 1));
}`,
  syntaxLines: [5, 11, 14, 17, 20, 22, 24],
  notes: [
    robHeader,
    robN,
    robOne,
    robOneRet,
    N(6, 'Defines line(lo, hi): the best haul from the straight street of houses lo..hi.', 'The circle is solved as two straight streets, so one helper serves both.', 'An arrow function whose own memo and recursion live inside it.', 'Writing the street solver twice would work but repeats every line.', 'A helper that solves one sub-case of a split problem.'),
    N(7, 'Creates a fresh memo for this street, −1 meaning "not worked out yet".', 'The two streets have different houses, so their answers must not mix.', 'new Array(n).fill(-1), created anew on each call of line.', 'Sharing one memo across both passes would return answers from the wrong street.', 'Memoisation scoped to one sub-problem.'),
    N(8, 'Defines best(i): the largest haul from houses lo..i of this street.', 'Every call shares this street’s memo and its lo.', 'An arrow function that calls itself by name.', 'Passing lo along as in the plain recursion works too; here it is in scope.', 'Recursive helpers that share state through a closure.'),
    N(9, 'Checks for an empty street (i has gone past lo).', 'Robbing house lo + 1 sends the recursion to lo − 1, where nothing is left.', 'i < lo means no houses remain in this street.', 'Guarding each call site instead would repeat the check twice.', 'Base cases for "nothing left to choose".'),
    N(10, 'Returns 0 for an empty street.', 'Robbing nothing gains nothing.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(12, 'Checks for a street of exactly one house.', 'With one house left, robbing it is best because amounts are never negative.', 'A strict comparison of i with the street start lo.', 'Storing memo[lo] = money[lo] up front would replace this check.', 'A second base case that shortens the recursion.'),
    N(13, 'Returns the money of that one house.', 'Taking it beats taking nothing.', 'Reads money[lo] and returns it.', 'Math.max(money[lo], 0) would be needed if amounts could be negative.', 'Base cases that anchor a maximum-sum recursion.'),
    N(15, 'Checks whether best(i) is already known for this street.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', 'memo.has(i) with a Map would read the same way.', 'The cache look-up that comes before any real work.'),
    N(16, 'Returns the stored answer for house i.', 'This is what turns exponential work into linear work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(18, 'Stores the better of robbing house i and leaving it.', 'Robbing it adds best(i − 2); leaving it keeps best(i − 1).', 'Two recursive calls inside Math.max; best(i − 2) is a memo hit inside the second.', 'Splitting take and skip onto two lines reads more slowly but traces more finely.', 'The take-or-skip recurrence with a cache.'),
    N(19, 'Returns the stored best for house i.', 'The caller builds its own answer from this one.', 'Reads back the slot just written.', 'Returning the Math.max result directly would be the same number.', 'The end of a memoised recursive call.'),
    N(21, 'Starts this street’s recursion at its last house hi.', 'The whole street is the prefix that ends at hi.', 'One call; best fills this street’s memo on the way down.', 'A loop over lo..hi (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
    robSplit(23),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes; in each, every house is solved once and afterwards answered from that pass’s memo. Each memo has n slots and the stack is up to n deep.' },
  run({ money }, t) {
    const n = money.length;
    const rows: [Cell[], Cell[]] = [new Array<Cell>(n).fill(null), new Array<Cell>(n).fill(null)];
    let pass: 0 | 1 | null = null;
    const pic = (cur: number | null, deps: number[] = []) => circlePic(money, rows, pass, cur, deps);
    t.emit('n', 2, `There are ${S(n)} house(s) in the circle.`, pic(null), [['n', n]]);
    t.emit('one?', 3, n === 1 ? 'Only one house: it has no neighbours.' : 'More than one house, so the first and last houses are neighbours.', pic(null), [['n', n]]);
    if (n === 1) {
      t.emit('single', 4, `Rob the only house: ${S(at(money, 0))}.`, pic(0), [['answer', at(money, 0)]]);
      return at(money, 0);
    }
    t.emit('define', 6, 'Define line(lo, hi), which solves one straight street with its own memo.', pic(null), [['n', n]]);
    const line = (p: 0 | 1, lo: number, hi: number): number => {
      pass = p;
      const memo = rows[p];
      t.emit('memo', 7, `A fresh memo for houses ${S(lo)} to ${S(hi)}.`, pic(null), [['lo', lo], ['hi', hi]]);
      t.emit('define', 8, `Define best(i) for the street that starts at house ${S(lo)}.`, pic(null), [['lo', lo]]);
      const go = (i: number): number => {
        t.emit('call', 9, i < lo ? `best(${S(i)}) is called: no houses are left in this street.` : `best(${S(i)}) is called: houses ${S(lo)} to ${S(i)} are left.`, pic(i < lo ? null : i), [['i', i]]);
        if (i < lo) {
          t.emit('empty', 10, 'Nothing is left to rob, so this street is worth 0.', pic(null), [['returns', 0]]);
          return 0;
        }
        t.emit('one?', 12, i === lo ? `Only house ${S(lo)} is left in this street.` : 'More than one house is left in this street.', pic(i), [['i', i]]);
        if (i === lo) {
          t.emit('first', 13, `Rob house ${S(lo)}: ${S(at(money, lo))}.`, pic(i), [['returns', at(money, lo)]]);
          return at(money, lo);
        }
        const known = memo[i];
        t.emit('memo?', 15, known === null || known === undefined ? `best(${S(i)}) is not in this street’s memo yet.` : `best(${S(i)}) is already in the memo: ${S(known)}.`, pic(i), [['i', i]]);
        if (known !== null && known !== undefined) {
          t.emit('hit', 16, `Return the stored best(${S(i)}) = ${S(known)} without any further calls.`, pic(i), [['returns', known]]);
          return known;
        }
        const take = at(money, i) + go(i - 2);
        const skip = go(i - 1);
        const out = Math.max(take, skip);
        memo[i] = out;
        t.emit('store', 18, `memo[${S(i)}] = max(rob it: ${S(take)}, leave it: ${S(skip)}) = ${S(out)}.`, pic(i, i - 2 >= lo ? [i - 2, i - 1] : [i - 1]), [['take', take], ['skip', skip], ['memo[' + S(i) + ']', out]]);
        t.emit('return', 19, `best(${S(i)}) returns ${S(out)}.`, pic(i), [['returns', out]]);
        return out;
      };
      const out = go(hi);
      t.emit('street', 21, `The street of houses ${S(lo)} to ${S(hi)} is worth at most ${S(out)}.`, pic(hi), [['street best', out]]);
      return out;
    };
    t.emit('passA', 23, `First pass: leave out the last house (${S(n - 1)}).`, pic(null), [['n', n]]);
    const a = line(0, 0, n - 2);
    t.emit('passB', 23, 'Second pass: leave out the first house (0).', pic(null), [['without last', a]]);
    const b = line(1, 1, n - 1);
    const out = Math.max(a, b);
    pass = null;
    t.emit('answer', 23, `max(${S(a)}, ${S(b)}) = ${S(out)}: the best haul that never robs two neighbours.`, pic(null), [['without last', a], ['without first', b], ['answer', out]]);
    return out;
  },
};

export const houseRobberCircular: AlgorithmDef<Money, number> = {
  id: 'house-robber-circular',
  title: 'House robber: houses in a circle',
  source: credit(99, 'House robber', 429, 'house-robber'),
  family: 'dp',
  catalogueIds: ['t0099'],
  fields: [{ name: 'money', label: 'Money in each house', hint: 'Whole numbers from 0 to 1,000, commas between, in order round the circle. 1 to 8 houses.' }],
  limits: '1 to 8 houses, each holding 0 to 1,000. (The original allows up to 100,000 houses; Odyssey stops at 8 so the plain recursion, run once for each of the two streets, stays short enough to watch.)',
  parse(raw) {
    const v = intList(raw['money'], 'money', { min: 1, max: 8, lo: 0, hi: 1000 });
    return v.ok ? { ok: true, input: { money: v.input } } : v;
  },
  optimalName: 'Two straight-line passes with two running values',
  approaches: [robBrute, robMemo],
  listing: `function solve({ money }) {
  const n = money.length;
  if (n === 1) {
    return money[0];
  }
  const line = (lo, hi) => {
    let prev2 = 0;
    let prev1 = 0;
    for (let i = lo; i <= hi; i++) {
      const take = money[i] + prev2;
      prev2 = prev1;
      prev1 = Math.max(take, prev1);
    }
    return prev1;
  };
  return Math.max(line(0, n - 2), line(1, n - 1));
}`,
  syntaxLines: [5, 13, 15, 17],
  notes: [
    robHeader,
    robN,
    robOne,
    robOneRet,
    N(6, 'Defines line(lo, hi): the best haul from the straight street of houses lo..hi.', 'The circle is solved as two straight streets, so one helper serves both.', 'An arrow function holding the two running values of one pass.', 'Writing the loop twice would work but repeats every line.', 'A helper that solves one sub-case of a split problem.'),
    N(7, 'Holds the best haul of the street up to two houses back.', 'Robbing the current house means the rest must come from there.', 'Starts at 0: before the street begins nothing can be robbed.', 'A dp array of n slots works too but keeps values that are never read again.', 'Rolling variables in place of a DP table.'),
    N(8, 'Holds the best haul of the street up to the previous house.', 'Leaving the current house alone keeps exactly that haul.', 'Starts at 0 and ends up holding the street’s answer.', 'Starting it at money[lo] and the loop at lo + 1 is the same thing unrolled once.', 'Rolling variables in place of a DP table.'),
    N(9, 'Visits the houses of this street from lo to hi.', 'Each house needs the two before it in the same street to be finished.', 'A counting loop over an inclusive range.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over a slice of a list.'),
    N(10, 'Prices robbing house i: its money plus the best two houses back.', 'Robbing house i rules out house i − 1.', 'One addition with the running value prev2.', 'This is dp[i − 2] + money[i] from the table version.', 'The "take it" branch of a take-or-skip DP.'),
    N(11, 'Moves the window forward: the old prev1 becomes the new prev2.', 'For the next house, the current one − 1 is two houses back.', 'Copies prev1 into prev2; prev1 itself is still the old value until the next line.', 'Doing this after line 12 would lose the old prev1 — the order matters.', 'Shifting a window of two remembered values.'),
    N(12, 'Stores the better of robbing house i and leaving it.', 'Leaving it keeps the old prev1, which this line still reads before overwriting.', 'Math.max of take and the old best, written into prev1.', 'A separate skip variable, as in the previous problem, says the same thing.', 'Maximum-sum recurrences with a two-place look-back.'),
    N(14, 'Returns the best haul of this street.', 'After the loop prev1 belongs to the street’s last house.', 'A plain return of the running value.', 'Nothing else is left to compute for this street.', 'The end of a bottom-up pass.'),
    robSplit(16),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over at most n − 1 houses each, with constant work per house, and only two running values per pass.' },
  run({ money }, t) {
    const n = money.length;
    const rows: [Cell[], Cell[]] = [new Array<Cell>(n).fill(null), new Array<Cell>(n).fill(null)];
    let pass: 0 | 1 | null = null;
    const pic = (cur: number | null, deps: number[] = []) => circlePic(money, rows, pass, cur, deps, cur === null ? -1 : cur - 2);
    t.emit('n', 2, `There are ${S(n)} house(s) in the circle.`, pic(null), [['n', n]]);
    t.emit('one?', 3, n === 1 ? 'Only one house: it has no neighbours.' : 'More than one house, so the first and last houses are neighbours.', pic(null), [['n', n]]);
    if (n === 1) {
      t.emit('single', 4, `Rob the only house: ${S(at(money, 0))}.`, pic(0), [['answer', at(money, 0)]]);
      return at(money, 0);
    }
    t.emit('define', 6, 'Define line(lo, hi), which solves one straight street with two running values.', pic(null), [['n', n]]);
    const line = (p: 0 | 1, lo: number, hi: number): number => {
      pass = p;
      const row = rows[p];
      let prev2 = 0;
      t.emit('init', 7, `Street ${S(lo)}..${S(hi)}: prev2 = 0, nothing robbed before the street starts.`, pic(null), [['prev2', 0]]);
      let prev1 = 0;
      t.emit('init', 8, 'prev1 = 0: the best haul so far in this street.', pic(null), [['prev1', 0]]);
      for (let i = lo; ; i++) {
        t.emit('loop', 9, i <= hi ? `House ${S(i)}: rob it or leave it?` : `House ${S(hi)} was the last of this street, so the loop ends.`, pic(i <= hi ? i : null), [['i', i]]);
        if (i > hi) break;
        const take = at(money, i) + prev2;
        t.emit('take', 10, `Rob it: ${S(at(money, i))} + ${S(prev2)} = ${S(take)}.`, pic(i, i - 2 >= lo ? [i - 2] : []), [['take', take]]);
        const old = prev1;
        prev2 = prev1;
        t.emit('shift', 11, `prev2 = ${S(prev2)}: the best up to the previous house is now two houses behind the next one.`, pic(i), [['prev2', prev2]]);
        prev1 = Math.max(take, old);
        row[i] = prev1;
        t.emit('best', 12, `prev1 = max(rob it: ${S(take)}, leave it: ${S(old)}) = ${S(prev1)}.`, pic(i, i - 1 >= lo ? [i - 1] : []), [['prev1', prev1]]);
      }
      t.emit('street', 14, `The street of houses ${S(lo)} to ${S(hi)} is worth at most ${S(prev1)}.`, pic(hi), [['street best', prev1]]);
      return prev1;
    };
    t.emit('passA', 16, `First pass: leave out the last house (${S(n - 1)}).`, pic(null), [['n', n]]);
    const a = line(0, 0, n - 2);
    t.emit('passB', 16, 'Second pass: leave out the first house (0).', pic(null), [['without last', a]]);
    const b = line(1, 1, n - 1);
    const out = Math.max(a, b);
    pass = null;
    t.emit('answer', 16, `max(${S(a)}, ${S(b)}) = ${S(out)}: the best haul that never robs two neighbours.`, pic(null), [['without last', a], ['without first', b], ['answer', out]]);
    return out;
  },
  oracle({ money }) {
    // Try every set of houses; reject any set with two neighbours, counting the first and last as neighbours.
    const n = money.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      if ((mask & (mask << 1)) !== 0) continue;
      if (n > 1 && (mask & 1) === 1 && ((mask >> (n - 1)) & 1) === 1) continue;
      let sum = 0;
      money.forEach((v, i) => {
        if (((mask >> i) & 1) === 1) sum += v;
      });
      best = Math.max(best, sum);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Houses stand in a circle, so the last house is next to the first. Each house holds some money (a non-negative whole number). A thief may not rob two neighbouring houses. What is the most money the thief can take?',
    inputFormat: 'A list of 1 to 10 whole numbers from 0 to 1,000: the money in each house, in order round the circle.',
    outputFormat: 'One whole number: the largest total that never robs two neighbours.',
    intuition: 'In a circle the first and last houses are neighbours, so at least one of them is left alone. Leaving out the last house turns the circle into a straight street; so does leaving out the first. Solve both streets with the straight-line take-or-skip DP and keep the larger.',
    bruteForce: 'Run the take-or-skip recursion on each of the two streets: correct, but each run re-solves the same prefixes many times, so the calls grow exponentially.',
    optimal: 'Two passes of the two-variable loop, one over houses 0..n − 2 and one over 1..n − 1; return the larger. O(n) time and O(1) memory.',
    edgeCases: ['One house: rob it — it has no neighbours (both passes would be empty, so it is handled first).', 'Two or three houses: every pair is neighbouring, so the answer is the richest single house.', 'The straight-line answer can be wrong: it may rob both the first and the last house.'],
    mistakes: ['Solving it as a straight street, which may rob the first and last houses together.', 'Forgetting the one-house case, so both passes are empty and the answer comes out 0.', 'Sharing one memo between the two passes, so answers from one street leak into the other.'],
    hints: ['Can the first and the last house both be robbed?', 'If the last house is definitely not robbed, what problem is left?', 'Which earlier problem solves a straight street?'],
    interview: 'Reduce to the straight-street problem: answer = max(rob(0..n − 2), rob(1..n − 1)), with n = 1 handled separately. State O(n) time and O(1) memory, and explain why the two cases cover every valid plan.',
  },
  examples: [
    { name: 'Seven houses', raw: { money: '4, 1, 2, 7, 5, 3, 1' }, why: 'Without the last house the best is 4 + 7 + 3 = 14; without the first it is 11. The answer is 14.' },
    { name: 'The ends touch', raw: { money: '9, 2, 3, 8' }, why: 'On a straight street 9 + 8 = 17 would win, but those houses are neighbours here. The passes give 12 and 10, so the answer is 12.' },
    { name: 'One house', raw: { money: '6' }, why: 'A single house has no neighbours: the answer is 6.' },
    { name: 'Three houses', raw: { money: '5, 9, 4' }, why: 'Every pair touches in a circle of three, so only the richest house can be robbed: 9.' },
  ],
  generate: (rand) => ({ money: randomValues(rand, 8, 1000) }),
};

// ───────────────────────────── 430 Ninja's training ─────────────────────────────

interface Days {
  readonly points: number[][];
}

/** One line per day, exactly three whole numbers from 0 to 1,000 on each. */
function dayRows(raw: string | undefined, field: string, maxDays: number): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one day: three whole numbers on a line.');
  if (lines.length > maxDays) return err(field, `${S(lines.length)} days is over the limit of ${S(maxDays)}.`);
  const rows: number[][] = [];
  for (const [d, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const notNum = parts.find((p) => !/^\d+$/.test(p));
    if (notNum !== undefined) return err(field, `Day ${S(d + 1)}: "${notNum}" is not a whole number from 0 up.`);
    if (parts.length !== 3) return err(field, `Day ${S(d + 1)} has ${S(parts.length)} number(s); every day needs exactly 3, one per activity.`);
    const nums = parts.map(Number);
    const big = nums.find((x) => x > 1000);
    if (big !== undefined) return err(field, `Day ${S(d + 1)}: ${S(big)} is over the limit of 1,000.`);
    rows.push(nums);
  }
  return { ok: true, input: rows };
}

const LAST = ['0', '1', '2', 'none'];
const lastText = (last: number) => (last === 3 ? 'no activity is barred' : `activity ${S(last)} is barred`);
const pt = (points: ReadonlyArray<ReadonlyArray<number>>, d: number, a: number): number => points[d]?.[a] ?? 0;

/**
 * Days down the side; the three activities' points, then the four DP columns: the best total up
 * to that day when activity 0, 1 or 2 is barred on it (because the next day does it), or none is.
 */
function ninjaPic(
  points: ReadonlyArray<ReadonlyArray<number>>,
  dp: ReadonlyArray<ReadonlyArray<Cell>>,
  cur: readonly [number, number] | null,
  deps: ReadonlyArray<readonly [number, number]> = [],
  task: readonly [number, number] | null = null,
  dropBelowDay = -1,
): Viz {
  const cells = points.map((row, d) => [...row.map(S), ...(dp[d] ?? []).map((v) => (v === null ? '' : S(v)))]);
  const tones = points.map((row, d) => [
    ...row.map((_, a): Tone => (task !== null && task[0] === d && task[1] === a ? 'on' : 'plain')),
    ...(dp[d] ?? []).map((v, l): Tone => (cur !== null && cur[0] === d && cur[1] === l + 3 ? 'on' : v === null ? 'muted' : d < dropBelowDay ? 'off' : 'done')),
  ]);
  return gridViz(cells, {
    rowLabels: points.map((_, d) => `day ${S(d)}`),
    colLabels: ['pts 0', 'pts 1', 'pts 2', 'best ≠0', 'best ≠1', 'best ≠2', 'best any'],
    tones,
    current: cur,
    deps,
    depsLabel: 'points and earlier totals read to compute it',
  });
}

const ninjaHeader = N(
  1,
  'Declares solve, which takes the points table: one row per day, one column per activity.',
  'The best total depends only on the points and on the rule about consecutive days.',
  'The input object is destructured so the table can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Two-dimensional DP where the state is a position plus the last choice made.',
);

const ninjaBrute: Approach<Days, number> = {
  key: 'brute',
  name: 'Plain recursion over day and barred activity',
  idea: 'best(day, last) is the most points from days 0..day when activity last may not be done on day (because day + 1 does it). Try each allowed activity and recurse on the day before with that activity barred. Correct, but each call branches two or three ways, so the calls grow like 3 · 2ⁿ⁻¹.',
  listing: `function solve({ points }) {
  const best = (day, last) => {
    if (day < 0) {
      return 0;
    }
    let most = 0;
    for (let task = 0; task < 3; task++) {
      if (task !== last) {
        most = Math.max(most, points[day][task] + best(day - 1, task));
      }
    }
    return most;
  };
  return best(points.length - 1, 3);
}`,
  syntaxLines: [5, 10, 11, 13, 15],
  notes: [
    ninjaHeader,
    N(2, 'Defines best(day, last): the most points from days 0..day when activity last is barred on day.', 'The choice on one day limits only the day before, so "which activity is barred" is all a call needs to know.', 'An arrow function of two numbers; last = 3 means nothing is barred.', 'Using −1 for "nothing barred" works too; 3 lets the same index fit a 4-slot memo later.', 'Recursion whose state is a position plus the previous choice.'),
    N(3, 'Checks whether the days have run out.', 'Before day 0 there is nothing left to train.', 'day < 0 means every day has been decided.', 'Stopping at day 0 with its own loop would repeat the loop below.', 'The base case of a recursion that walks back to the start.'),
    N(4, 'Returns 0 when no days are left.', 'No days means no points.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(6, 'Starts the best total for this call at 0.', 'Points are never negative, so any allowed choice is at least as good.', 'A let that the loop below keeps raising.', 'Starting at −Infinity would also be safe if points could be negative.', 'Seeding a running maximum.'),
    N(7, 'Tries each of the three activities on this day.', 'Any activity except the barred one could be the best choice for today.', 'A counting loop over 0, 1, 2.', 'Writing the three cases out by hand works but repeats the same line.', 'Trying every choice at one position.'),
    N(8, 'Skips the barred activity.', 'The same activity may not be done on two days in a row.', 'A strict inequality with last; when last is 3 nothing is skipped.', 'A continue statement says the same thing with the condition reversed.', 'Enforcing a "not the same as before" rule.'),
    N(9, 'Prices doing task today: its points plus the best of the earlier days with task barred.', 'Doing task today forbids it yesterday, which is exactly best(day − 1, task).', 'One recursive call, an addition, and Math.max with the running best.', 'Each call branches two or three ways and repeats work — the reason for the memo.', 'Maximum-sum recurrences with a remembered last choice.'),
    N(12, 'Returns the most points for this day and barred activity.', 'The caller builds its own answer from this one.', 'A plain return of the running maximum.', 'Nothing is stored, so the same (day, last) pairs will be solved again.', 'The end of a recursive call that combines its children.'),
    N(14, 'Starts at the last day with nothing barred and returns the answer.', 'No day follows the last one, so every activity is allowed there.', 'One call with last = 3; the helper makes every other call.', 'Starting at day 0 and moving forward is the same idea read the other way.', 'Kicking off a top-down recursion from the goal.'),
  ],
  complexity: { time: 'O(3 · 2ⁿ)', space: 'O(n)', reason: 'The first call branches three ways and every later one two ways, so there are about 3 · 2ⁿ calls (94 for 5 days); the call stack is n + 1 deep.' },
  run({ points }, t) {
    const calls = new CallTree();
    t.emit('define', 2, 'Define best(day, last): the most points from days 0..day when activity last is barred on day.', calls.pic(), [['days', points.length]]);
    const go = (day: number, last: number): number => {
      calls.enter(`best(${S(day)},${LAST[last] ?? ''})`);
      t.emit('call', 3, day < 0 ? `best(${S(day)}, ${LAST[last] ?? ''}) is called: no days are left.` : `best(${S(day)}, ${LAST[last] ?? ''}) is called: days 0 to ${S(day)} are left and ${lastText(last)}.`, calls.pic(), [['day', day], ['last', LAST[last] ?? ''], ['calls', calls.size]]);
      if (day < 0) {
        calls.settle('0');
        t.emit('empty', 4, 'No days are left, so no more points can be earned: 0.', calls.pic(), [['returns', 0]]);
        calls.pop();
        return 0;
      }
      let most = 0;
      t.emit('init', 6, `most = 0 until an activity for day ${S(day)} has been priced.`, calls.pic(), [['most', 0]]);
      for (let task = 0; ; task++) {
        t.emit('loop', 7, task < 3 ? `Consider activity ${S(task)} on day ${S(day)}.` : `All three activities have been considered for day ${S(day)}.`, calls.pic(), [['day', day], ['task', task]]);
        if (task >= 3) break;
        t.emit('allowed?', 8, task !== last ? `Activity ${S(task)} is allowed on day ${S(day)}.` : `Activity ${S(task)} is barred on day ${S(day)}: the next day already does it.`, calls.pic(), [['task', task], ['last', LAST[last] ?? '']]);
        if (task !== last) {
          const sub = go(day - 1, task);
          const before = most;
          most = Math.max(most, pt(points, day, task) + sub);
          t.emit('try', 9, `Activity ${S(task)}: ${S(pt(points, day, task))} + best(${S(day - 1)}, ${S(task)}) = ${S(pt(points, day, task))} + ${S(sub)} = ${S(pt(points, day, task) + sub)}; most = max(${S(before)}, that) = ${S(most)}.`, calls.pic(), [['most', most]]);
        }
      }
      calls.settle(S(most));
      t.emit('return', 12, `best(${S(day)}, ${LAST[last] ?? ''}) returns ${S(most)}.`, calls.pic(), [['returns', most]]);
      calls.pop();
      return most;
    };
    const out = go(points.length - 1, 3);
    calls.finish(S(out));
    t.emit('answer', 14, `The most points over all ${S(points.length)} day(s) is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

const ninjaMemo: Approach<Days, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but best(day, last) is stored in a days × 4 table the first time it is found and read back afterwards. There are only 4n different calls, each trying three activities, so the work is O(n); the table and the call stack take O(n) memory.',
  listing: `function solve({ points }) {
  const memo = points.map(() => [-1, -1, -1, -1]);
  const best = (day, last) => {
    if (day < 0) {
      return 0;
    }
    if (memo[day][last] !== -1) {
      return memo[day][last];
    }
    let most = 0;
    for (let task = 0; task < 3; task++) {
      if (task !== last) {
        most = Math.max(most, points[day][task] + best(day - 1, task));
      }
    }
    memo[day][last] = most;
    return most;
  };
  return best(points.length - 1, 3);
}`,
  syntaxLines: [6, 9, 14, 15, 18, 20],
  notes: [
    ninjaHeader,
    N(2, 'Creates the memo: for each day, four slots (activity 0, 1 or 2 barred, or none), −1 meaning "not worked out".', 'Each (day, last) pair has one answer, so it only needs computing once.', 'points.map builds one fresh row of four −1s per day.', 'Array(n).fill([...]) would share one row between all days — a classic bug.', 'Memoisation over a two-part state.'),
    N(3, 'Defines best(day, last), which now reads and fills the shared memo.', 'Every call must see the same table for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether the days have run out.', 'Before day 0 there is nothing left to train.', 'day < 0 means every day has been decided.', 'A row for "day −1" in the memo would avoid this check but confuse the indices.', 'The base case of a recursion that walks back to the start.'),
    N(5, 'Returns 0 when no days are left.', 'No days means no points.', 'An early return that ends this call at once.', 'No other value is neutral for a sum.', 'Base cases that anchor a maximum-sum recursion.'),
    N(7, 'Checks whether this (day, last) pair has been solved already.', 'A stored answer can be returned without any more calls.', 'Compares the slot with the −1 "empty" marker.', 'A Map keyed by "day,last" would also work, more slowly.', 'The cache look-up that comes before any real work.'),
    N(8, 'Returns the stored answer.', 'This is what turns exponential work into linear work.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
    N(10, 'Starts the best total for this call at 0.', 'Points are never negative, so any allowed choice is at least as good.', 'A let that the loop below keeps raising.', 'Starting at −Infinity would also be safe if points could be negative.', 'Seeding a running maximum.'),
    N(11, 'Tries each of the three activities on this day.', 'Any activity except the barred one could be the best choice for today.', 'A counting loop over 0, 1, 2.', 'The same loop as the plain recursion; only the memo around it is new.', 'Trying every choice at one position.'),
    N(12, 'Skips the barred activity.', 'The same activity may not be done on two days in a row.', 'A strict inequality with last; when last is 3 nothing is skipped.', 'A continue statement says the same thing with the condition reversed.', 'Enforcing a "not the same as before" rule.'),
    N(13, 'Prices doing task today: its points plus the best of the earlier days with task barred.', 'Doing task today forbids it yesterday, which is exactly best(day − 1, task).', 'Many of these calls are now memo hits that return at once.', 'Without the memo each call would redo every earlier day.', 'Maximum-sum recurrences with a remembered last choice.'),
    N(16, 'Stores the answer for this (day, last) pair.', 'Any later call for the same pair gets it for free.', 'Writes most into the table, replacing the −1 marker.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
    N(17, 'Returns the most points for this day and barred activity.', 'The caller builds its own answer from this one.', 'A plain return of the value just stored.', 'Returning memo[day][last] would be the same number.', 'The end of a memoised recursive call.'),
    N(19, 'Starts at the last day with nothing barred and returns the answer.', 'No day follows the last one, so every activity is allowed there.', 'One call with last = 3; the helper fills the table on the way down.', 'A loop from day 0 upwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 4n (day, last) pairs, each solved once with three tries (12n steps of work); the table has 4n slots and the stack is n + 1 deep.' },
  run({ points }, t) {
    const memo: Cell[][] = points.map(() => [null, null, null, null]);
    const pic = (cur: readonly [number, number] | null, deps: ReadonlyArray<readonly [number, number]> = [], task: readonly [number, number] | null = null) => ninjaPic(points, memo, cur, deps, task);
    t.emit('memo', 2, `The memo has ${S(points.length)} row(s) of four empty slots.`, pic(null), [['days', points.length]]);
    t.emit('define', 3, 'Define best(day, last), which reads and fills the memo.', pic(null), [['memo', 'empty']]);
    const go = (day: number, last: number): number => {
      const here = day < 0 ? null : ([day, last + 3] as const);
      t.emit('call', 4, day < 0 ? `best(${S(day)}, ${LAST[last] ?? ''}) is called: no days are left.` : `best(${S(day)}, ${LAST[last] ?? ''}) is called: ${lastText(last)} on day ${S(day)}.`, pic(here), [['day', day], ['last', LAST[last] ?? '']]);
      if (day < 0) {
        t.emit('empty', 5, 'No days are left, so no more points can be earned: 0.', pic(null), [['returns', 0]]);
        return 0;
      }
      const known = memo[day]?.[last];
      t.emit('memo?', 7, known === null || known === undefined ? 'This pair is not in the memo yet, so work it out.' : `This pair is already in the memo: ${S(known)}.`, pic(here), [['day', day], ['last', LAST[last] ?? '']]);
      if (known !== null && known !== undefined) {
        t.emit('hit', 8, `Return the stored ${S(known)} without any further calls.`, pic(here), [['returns', known]]);
        return known;
      }
      let most = 0;
      t.emit('init', 10, `most = 0 until an activity for day ${S(day)} has been priced.`, pic(here), [['most', 0]]);
      for (let task = 0; ; task++) {
        t.emit('loop', 11, task < 3 ? `Consider activity ${S(task)} on day ${S(day)}.` : `All three activities have been considered for day ${S(day)}.`, pic(here, [], task < 3 ? [day, task] : null), [['task', task]]);
        if (task >= 3) break;
        t.emit('allowed?', 12, task !== last ? `Activity ${S(task)} is allowed on day ${S(day)}.` : `Activity ${S(task)} is barred on day ${S(day)}: the next day already does it.`, pic(here, [], [day, task]), [['task', task]]);
        if (task !== last) {
          const sub = go(day - 1, task);
          const before = most;
          most = Math.max(most, pt(points, day, task) + sub);
          t.emit('try', 13, `Activity ${S(task)}: ${S(pt(points, day, task))} + ${S(sub)} = ${S(pt(points, day, task) + sub)}; most = max(${S(before)}, that) = ${S(most)}.`, pic(here, day > 0 ? [[day - 1, task + 3]] : [], [day, task]), [['most', most]]);
        }
      }
      const row = memo[day];
      if (row !== undefined) row[last] = most;
      t.emit('store', 16, `Store ${S(most)} for day ${S(day)} with ${lastText(last)}.`, pic(here), [['stored', most]]);
      t.emit('return', 17, `best(${S(day)}, ${LAST[last] ?? ''}) returns ${S(most)}.`, pic(here), [['returns', most]]);
      return most;
    };
    const out = go(points.length - 1, 3);
    t.emit('answer', 19, `The most points over all ${S(points.length)} day(s) is ${S(out)}.`, pic([points.length - 1, 6]), [['answer', out]]);
    return out;
  },
};

export const ninjaTraining: AlgorithmDef<Days, number> = {
  id: 'ninja-training',
  title: "Ninja's training: most points with no activity two days running",
  source: credit(125, "Ninja's training", 430, "ninja's-training"),
  family: 'dp',
  catalogueIds: ['t0125'],
  fields: [{ name: 'points', label: 'Points per day', hint: 'One day per line, three whole numbers from 0 to 1,000 (activities 0, 1, 2). 1 to 5 days.', multiline: true }],
  limits: '1 to 5 days, 3 activities, points from 0 to 1,000. (The original allows up to 10,000 days; Odyssey stops at 5 so the plain recursion, which makes 94 calls for 5 days and doubles with each extra day, stays short enough to watch.)',
  parse(raw) {
    const g = dayRows(raw['points'], 'points', 5);
    return g.ok ? { ok: true, input: { points: g.input } } : g;
  },
  optimalName: 'Bottom-up, one row of four totals per day',
  approaches: [ninjaBrute, ninjaMemo],
  listing: `function solve({ points }) {
  let prev = [0, 0, 0, 0];
  for (let day = 0; day < points.length; day++) {
    const cur = [0, 0, 0, 0];
    for (let last = 0; last < 4; last++) {
      for (let task = 0; task < 3; task++) {
        if (task !== last) {
          cur[last] = Math.max(cur[last], points[day][task] + prev[task]);
        }
      }
    }
    prev = cur;
  }
  return prev[3];
}`,
  syntaxLines: [9, 10, 11, 13, 15],
  notes: [
    ninjaHeader,
    N(2, 'Holds the four totals of the previous day; before day 0 they are all 0.', 'Each day only needs the row for the day before, so one row is kept instead of a table.', 'prev[l] is the best total so far when activity l is barred on the next day; prev[3] means nothing is barred.', 'A full days × 4 table works too and makes it easy to rebuild the chosen schedule.', 'Rolling one DP row in place of a full table.'),
    N(3, 'Visits the days from first to last.', 'Each day’s row is built from the finished row of the day before.', 'A counting loop over the rows of points.', 'Going forwards is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over a sequence.'),
    N(4, 'Starts a fresh row of four totals for this day.', 'The previous row must stay unchanged while this one is built from it.', 'A new array of four zeros; zero is safe because points are never negative.', 'Writing into prev directly would mix today’s values into yesterday’s.', 'Double-buffering two DP rows.'),
    N(5, 'Goes through the four cases for what tomorrow does: activity 0, 1, 2, or nothing yet.', 'Today’s best depends on which activity tomorrow will bar.', 'A counting loop over 0..3; 3 stands for "nothing barred".', 'Only three cases are needed on most days; the fourth gives the final answer.', 'Filling every state of one DP row.'),
    N(6, 'Tries each of the three activities for today.', 'Any activity except the barred one could be the best choice.', 'A counting loop over 0, 1, 2.', 'Writing the cases out by hand works but repeats the same line.', 'Trying every choice for one state.'),
    N(7, 'Skips the activity that tomorrow will do.', 'The same activity may not be done on two days in a row.', 'A strict inequality; when last is 3 nothing is skipped.', 'A continue statement says the same thing with the condition reversed.', 'Enforcing a "not the same as before" rule.'),
    N(8, 'Prices doing task today: its points plus yesterday’s best with task barred.', 'Doing task today forbids it yesterday, which is exactly prev[task].', 'An addition and a Math.max into the slot for this case.', 'This is the memo recursion turned around, so no call stack is needed.', 'Maximum-sum recurrences with a remembered last choice.'),
    N(12, 'Makes today’s row the previous row for tomorrow.', 'The older row is never read again, so it can be dropped.', 'A reference swap; the old prev array is left for garbage collection.', 'Copying the values into prev would work but needs a loop.', 'Rolling DP rows forward one step.'),
    N(14, 'Returns the last day’s total with nothing barred.', 'No day follows the last one, so every activity was allowed on it.', 'Reads slot 3 of the final row.', 'Taking the largest of prev[0..2] is not the same — each of those bars one activity.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day fills 4 slots with 3 tries each, a constant amount of work, and only two rows of four totals are kept.' },
  run({ points }, t) {
    const n = points.length;
    const dp: Cell[][] = points.map(() => [null, null, null, null]);
    let day = 0;
    const pic = (cur: readonly [number, number] | null, deps: ReadonlyArray<readonly [number, number]> = [], task: readonly [number, number] | null = null) => ninjaPic(points, dp, cur, deps, task, day - 1);
    let prev = [0, 0, 0, 0];
    t.emit('init', 2, 'prev = [0, 0, 0, 0]: before day 0 no points have been earned whatever is barred.', pic(null), [['prev', '[0, 0, 0, 0]']]);
    for (; ; day++) {
      t.emit('loop', 3, day < n ? `Day ${S(day)}: build its row of four totals from the row before.` : `All ${S(n)} day(s) are done, so the loop ends.`, pic(null), [['day', day]]);
      if (day >= n) break;
      const cur = [0, 0, 0, 0];
      const row = dp[day] ?? [];
      t.emit('row', 4, `A fresh row for day ${S(day)}, all zeros.`, pic(null), [['cur', '[0, 0, 0, 0]']]);
      for (let last = 0; ; last++) {
        t.emit('state', 5, last < 4 ? `Case: ${last === 3 ? 'nothing is barred on day ' + S(day) : 'the next day does activity ' + S(last) + ', so it is barred on day ' + S(day)}.` : `All four cases for day ${S(day)} are filled.`, pic(last < 4 ? [day, last + 3] : null), [['last', last < 4 ? (LAST[last] ?? '') : 'done']]);
        if (last >= 4) break;
        row[last] = 0;
        for (let task = 0; ; task++) {
          t.emit('task', 6, task < 3 ? `Consider activity ${S(task)} on day ${S(day)}.` : `All three activities tried for this case.`, pic([day, last + 3], [], task < 3 ? [day, task] : null), [['task', task]]);
          if (task >= 3) break;
          t.emit('allowed?', 7, task !== last ? `Activity ${S(task)} is allowed in this case.` : `Activity ${S(task)} is barred in this case.`, pic([day, last + 3], [], [day, task]), [['task', task]]);
          if (task !== last) {
            const before = cur[last] ?? 0;
            const route = pt(points, day, task) + (prev[task] ?? 0);
            cur[last] = Math.max(before, route);
            row[last] = cur[last] ?? 0;
            t.emit('try', 8, `${S(pt(points, day, task))} + prev[${S(task)}] (${S(prev[task] ?? 0)}) = ${S(route)}; the slot becomes max(${S(before)}, ${S(route)}) = ${S(cur[last] ?? 0)}.`, pic([day, last + 3], day > 0 ? [[day - 1, task + 3]] : [], [day, task]), [['cur[' + S(last) + ']', cur[last] ?? 0]]);
          }
        }
      }
      prev = cur;
      t.emit('roll', 12, `Day ${S(day)}’s row [${prev.join(', ')}] becomes prev for the next day.`, pic(null), [['prev', `[${prev.join(', ')}]`]]);
    }
    const out = prev[3] ?? 0;
    t.emit('done', 14, `The most points over all ${S(n)} day(s) is ${S(out)} (the last day, nothing barred).`, pic([n - 1, 6]), [['answer', out]]);
    return out;
  },
  oracle({ points }) {
    // Try every schedule of activities and keep the best one that never repeats on consecutive days.
    let best = 0;
    const walk = (d: number, prevTask: number, sum: number): void => {
      if (d === points.length) {
        best = Math.max(best, sum);
        return;
      }
      for (const a of [0, 1, 2]) if (a !== prevTask) walk(d + 1, a, sum + pt(points, d, a));
    };
    walk(0, -1, 0);
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A trainee has n days of practice and three activities, numbered 0, 1 and 2. points[d][a] is what activity a earns on day d. Each day exactly one activity is done, and the same activity may never be done on two days in a row. What is the largest total that can be earned?',
    inputFormat: 'One line per day (1 to 5 days), each with three whole numbers from 0 to 1,000: the points for activities 0, 1 and 2 on that day.',
    outputFormat: 'One whole number: the largest total over all the days.',
    intuition: 'Picking the best activity each day fails when two good days want the same activity. The fix is to remember one extra thing: which activity the following day does. best(day, last) is then a small, well-defined question, and the answer is best(last day, nothing barred).',
    bruteForce: 'Recursion that tries every allowed activity each day: correct, but it branches two or three ways per day, so the calls grow like 3 · 2ⁿ (94 for 5 days).',
    optimal: 'Go forwards one day at a time, keeping a row of four totals (activity 0, 1 or 2 barred, or nothing barred). Each new row reads only the previous one. O(n) time and O(1) memory.',
    edgeCases: ['One day: take its largest number.', 'One activity is best every day: the schedule must alternate, giving up points on every other day.', 'All points equal: any alternating schedule earns n times that value.'],
    mistakes: ['Greedily taking the best activity each day, then the best different one, which can lose overall.', 'Building the memo with Array(n).fill([-1, -1, -1, -1]), which shares one row between all days.', 'Returning the largest of prev[0..2] at the end; each of those bars an activity on the last day.'],
    hints: ['Why is "best total up to day d" not enough information on its own?', 'What one extra fact about the next day would make the question well defined?', 'How many different (day, barred activity) pairs are there?'],
    interview: 'Spot that the state needs the last choice as well as the day — the step from 1-D to 2-D DP. Give the recurrence, the memo of n × 4, and the rolling row of four values, and say how the table version could rebuild the actual schedule.',
  },
  examples: [
    { name: 'Greedy loses', raw: { points: '5 9 1\n2 10 3\n8 4 6' }, why: 'Taking the best each day starts 9, then must avoid activity 1, ending at 20. Doing 0, 1, 0 earns 5 + 10 + 8 = 23.' },
    { name: 'One day', raw: { points: '3 7 2' }, why: 'With a single day nothing is barred: the answer is its largest value, 7.' },
    { name: 'Same favourite every day', raw: { points: '10 0 0\n10 0 0\n10 0 0\n10 0 0' }, why: 'Activity 0 can only be done every other day, so the answer is 10 + 0 + 10 + 0 = 20.' },
    { name: 'All equal', raw: { points: '4 4 4\n4 4 4' }, why: 'Any two different activities earn 4 + 4 = 8.' },
  ],
  generate(rand) {
    const days = randInt(rand, 1, 5);
    const same = rand() < 0.2;
    const fav = [randInt(rand, 0, 1000), randInt(rand, 0, 1000), randInt(rand, 0, 1000)];
    return { points: Array.from({ length: days }, () => (same ? fav : [randInt(rand, 0, 1000), randInt(rand, 0, 1000), randInt(rand, 0, 1000)]).join(' ')).join('\n') };
  },
};

/** The first dynamic-programming problems of the Odyssey Sheet, in sheet order (425, climbing stairs, is in ../climbing-stairs.ts). */
export const DP_1 = [frogJump, frogJumpK, maxSumNonAdjacent, houseRobberCircular, ninjaTraining] as const;
