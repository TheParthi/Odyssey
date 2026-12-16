import { err, intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at, type Cell } from './dp-1.js';

/**
 * DP on subsequences with unlimited use, plus target sum and LIS — Odyssey Sheet positions
 * 449–454. Minimum coins, coin change II, unbounded knapsack and rod cutting all ask the same
 * question about items that may be used again and again: "using items 0..i only, what is the
 * best (or the number of ways) for this amount?". They share one recursion over (i, amount left)
 * — skip item i, or use it once more and stay on it — and climb the same ladder: plain recursion
 * (brute), the same recursion with a memo table (better), then one row filled amount by amount
 * (optimal). Target sum is counted the same way after a small piece of algebra, and LIS ends the
 * file with its own ladder. Inputs are kept small so the plain recursion stays short enough to
 * step through.
 */

const S = String;
const fmt = (v: number | null | undefined): string => (v === null || v === undefined ? '' : v === Infinity ? '∞' : S(v));

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];

/** One DP row over amounts 0..m, optionally under an input row of the same width. */
function rowPic(dp: ReadonlyArray<Cell>, label: string, cur: number | null, deps: ReadonlyArray<number> = [], top: ReadonlyArray<string> | null = null, topLabel = ''): Viz {
  const cells = dp.map(fmt);
  const dpTones = dp.map((v, j): Tone => (j === cur ? 'on' : v === null ? 'muted' : 'done'));
  const r = top === null ? 0 : 1;
  return gridViz(top === null ? [cells] : [[...top], cells], {
    rowLabels: top === null ? [label] : [topLabel, label],
    colLabels: dp.map((_, j) => S(j)),
    tones: top === null ? [dpTones] : [top.map((_, j): Tone => (j === cur ? 'on' : 'plain')), dpTones],
    current: cur === null ? null : [r, cur],
    deps: deps.map((d) => [r, d] as const),
    depsLabel: 'earlier answers read to compute it',
  });
}

/** A memo table: one row per item, one column per amount 0..m. */
function memoPic(rows: ReadonlyArray<string>, table: ReadonlyArray<ReadonlyArray<Cell>>, cur: Pos | null, deps: ReadonlyArray<Pos | null> = []): Viz {
  return gridViz(
    table.map((r) => r.map(fmt)),
    {
      rowLabels: [...rows],
      colLabels: (table[0] ?? []).map((_, j) => S(j)),
      tones: table.map((r, i) => r.map((v, j): Tone => (cur !== null && cur[0] === i && cur[1] === j ? 'on' : v === null ? 'muted' : 'done'))),
      current: cur,
      deps: deps.filter((d): d is Pos => d !== null),
      depsLabel: 'smaller answers read to compute it',
    },
  );
}

/**
 * One unbounded "skip item i, or use it once more" problem. The four listings that use it share
 * the line layout: brute 2 define, 3 call, 4 base, 6 skip, 7 fits?, 8 take, 10 return, 12+ final;
 * memo 2 memo, 3 define, 4 call, 5 base, 7 memo?, 8 hit, 10 skip, 11 fits?, 12 take, 14 store,
 * 15 return, 17+ final.
 */
interface Knap {
  readonly fn: string;
  readonly arg: string;
  readonly unit: string;
  readonly meaning: string;
  readonly n: number;
  readonly start: number;
  readonly rows: ReadonlyArray<string>;
  w(i: number): number;
  item(i: number): string;
  base(rem: number): readonly [number, string];
  take(i: number, rem: number, sofar: number, sub: number): readonly [number, string];
  finish(out: number): { readonly value: number; readonly steps: ReadonlyArray<readonly [number, string]> };
}

function knapBrute(k: Knap, t: Tracer): number {
  const calls = new CallTree();
  const name = (i: number, r: number): string => `${k.fn}(${S(i)}, ${S(r)})`;
  t.emit('define', 2, `Define ${k.fn}(i, ${k.arg}): ${k.meaning}.`, calls.pic(), [[k.unit + 's', k.n], [k.arg, k.start]]);
  const go = (i: number, r: number): number => {
    calls.enter(name(i, r));
    t.emit('call', 3, i === 0 ? `${name(i, r)} is called: only ${k.item(0)} may be used now.` : `${name(i, r)} is called: ${k.item(i)} and the ${k.unit}s before it may be used.`, calls.pic(), [['i', i], [k.arg, r], ['calls', calls.size]]);
    if (i === 0) {
      const [v, why] = k.base(r);
      calls.settle(fmt(v));
      t.emit('base', 4, why, calls.pic(), [['returns', fmt(v)]]);
      calls.pop();
      return v;
    }
    const skip = go(i - 1, r);
    t.emit('skip', 6, `Leaving ${k.item(i)} out from here on: ${name(i - 1, r)} = ${fmt(skip)}.`, calls.pic(), [['so far', fmt(skip)]]);
    const wi = k.w(i);
    const fits = wi <= r;
    t.emit('fits?', 7, fits ? `${k.item(i)} needs ${S(wi)} and ${S(r)} is left, so try using it once more.` : `${k.item(i)} needs ${S(wi)} but only ${S(r)} is left, so it cannot be used here.`, calls.pic(), [['needs', wi], [k.arg, r]]);
    let out = skip;
    if (fits) {
      const sub = go(i, r - wi);
      const [v, why] = k.take(i, r, skip, sub);
      out = v;
      t.emit('take', 8, why, calls.pic(), [['so far', fmt(out)]]);
    }
    calls.settle(fmt(out));
    t.emit('return', 10, `${name(i, r)} returns ${fmt(out)}.`, calls.pic(), [['returns', fmt(out)]]);
    calls.pop();
    return out;
  };
  const out = go(k.n - 1, k.start);
  const fin = k.finish(out);
  calls.finish(S(fin.value));
  for (const [off, text] of fin.steps) t.emit('answer', 12 + off, `${text} (${S(calls.size)} calls in all.)`, calls.pic(), [['answer', fin.value]]);
  return fin.value;
}

function knapMemo(k: Knap, t: Tracer): number {
  const memo: Cell[][] = Array.from({ length: k.n }, () => new Array<Cell>(k.start + 1).fill(null));
  const pic = (cur: Pos | null, deps: ReadonlyArray<Pos | null> = []) => memoPic(k.rows, memo, cur, deps);
  const name = (i: number, r: number): string => `${k.fn}(${S(i)}, ${S(r)})`;
  t.emit('memo', 2, `The memo has ${S(k.n)} row(s), one per ${k.unit}, and ${S(k.start + 1)} columns for ${k.arg} = 0 to ${S(k.start)}; every slot starts empty (−1).`, pic(null), [[k.unit + 's', k.n], [k.arg, k.start]]);
  t.emit('define', 3, `Define ${k.fn}(i, ${k.arg}), which reads and fills the memo.`, pic(null), [['memo', 'empty']]);
  const go = (i: number, r: number): number => {
    const here: Pos = [i, r];
    t.emit('call', 4, i === 0 ? `${name(i, r)} is called: only ${k.item(0)} may be used now.` : `${name(i, r)} is called: ${k.item(i)} and the ${k.unit}s before it may be used.`, pic(here), [['i', i], [k.arg, r]]);
    if (i === 0) {
      const [v, why] = k.base(r);
      t.emit('base', 5, why, pic(here), [['returns', fmt(v)]]);
      return v;
    }
    const known = memo[i]?.[r] ?? null;
    t.emit('memo?', 7, known === null ? `${name(i, r)} is not in the memo yet, so work it out.` : `${name(i, r)} is already in the memo: ${fmt(known)}.`, pic(here), [['i', i], [k.arg, r]]);
    if (known !== null) {
      t.emit('hit', 8, `Return the stored ${fmt(known)} without any further calls.`, pic(here), [['returns', fmt(known)]]);
      return known;
    }
    const skip = go(i - 1, r);
    t.emit('skip', 10, `Leaving ${k.item(i)} out from here on: ${name(i - 1, r)} = ${fmt(skip)}.`, pic(here, [[i - 1, r]]), [['so far', fmt(skip)]]);
    const wi = k.w(i);
    const fits = wi <= r;
    t.emit('fits?', 11, fits ? `${k.item(i)} needs ${S(wi)} and ${S(r)} is left, so try using it once more.` : `${k.item(i)} needs ${S(wi)} but only ${S(r)} is left, so it cannot be used here.`, pic(here), [['needs', wi], [k.arg, r]]);
    let out = skip;
    if (fits) {
      const sub = go(i, r - wi);
      const [v, why] = k.take(i, r, skip, sub);
      out = v;
      t.emit('take', 12, why, pic(here, [[i - 1, r], [i, r - wi]]), [['so far', fmt(out)]]);
    }
    const row = memo[i];
    if (row !== undefined) row[r] = out;
    t.emit('store', 14, `Store ${name(i, r)} = ${fmt(out)} in the memo.`, pic(here), [['stored', fmt(out)]]);
    t.emit('return', 15, `${name(i, r)} returns ${fmt(out)}.`, pic(here), [['returns', fmt(out)]]);
    return out;
  };
  const out = go(k.n - 1, k.start);
  const fin = k.finish(out);
  for (const [off, text] of fin.steps) t.emit('answer', 17 + off, text, pic([k.n - 1, k.start]), [['answer', fin.value]]);
  return fin.value;
}

// Notes that read the same in every memo listing of the knapsack family.

const memoLook = (line: number): LineNote =>
  N(line, 'Checks whether this (i, amount) pair has been worked out already.', 'A stored answer can be returned without any more calls.', 'Compares the memo slot with the −1 "empty" marker.', '−1 is safe because no real answer here is ever negative.', 'The cache look-up that comes before any real work.');
const memoHit = (line: number): LineNote =>
  N(line, 'Returns the stored answer for this pair.', 'This is what turns exponential work into one visit per table slot.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.');
const memoStore = (line: number): LineNote =>
  N(line, 'Stores the answer for this pair in the memo.', 'Any later call with the same i and amount gets it for free.', 'Writes the result into row i, column amount, replacing −1.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.');
const memoRet = (line: number): LineNote =>
  N(line, 'Returns the answer for this pair to its caller.', 'The caller combines it with its own other option.', 'A plain return of the value just stored.', 'Returning memo[i][amount] would give the same number.', 'The end of a memoised recursive call.');
const memoDefine = (line: number, fn: string): LineNote =>
  N(line, `Defines ${fn}, which now reads and fills the shared memo.`, 'Every call must see the same table for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.');

const byLine = (a: LineNote, b: LineNote): number => a.line - b.line;

// ───────────────────────────── 449 Minimum coins ─────────────────────────────

interface Coins {
  readonly coins: number[];
  readonly amount: number;
}

const MAX_COINS = 4;
const MAX_AMOUNT = 8;

const coinFields = [
  { name: 'coins', label: 'Coin values', hint: '1 to 4 different whole numbers from 1 to 10, commas between.' },
  { name: 'amount', label: 'Amount', hint: 'A whole number from 1 to 8.' },
];

function parseCoins(raw: Readonly<Record<string, string>>): Parsed<Coins> {
  const c = intList(raw['coins'], 'coins', { min: 1, max: MAX_COINS, lo: 1, hi: 10 });
  if (!c.ok) return c;
  if (new Set(c.input).size !== c.input.length) return err('coins', 'Each coin value may appear only once — every coin can already be used as often as you like.');
  const a = intValue(raw['amount'], 'amount', 1, MAX_AMOUNT);
  if (!a.ok) return a;
  return { ok: true, input: { coins: c.input, amount: a.input } };
}

/** Random distinct coins (sometimes the small 4, 3, 2, 1 set that makes the most calls) and an amount. */
function randomCoins(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_COINS);
  const pool = rand() < 0.2 ? [4, 3, 2, 1] : Array.from({ length: 10 }, (_, i) => i + 1).sort(() => rand() - 0.5);
  return { coins: pool.slice(0, n).join(', '), amount: S(randInt(rand, 1, MAX_AMOUNT)) };
}

const minHeader = N(
  1,
  'Declares solve, which takes the coin values and the amount to make.',
  'The fewest coins depends only on which values exist and on the amount.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Unbounded-choice DP where each item may be used any number of times.',
);

const minKnap = ({ coins, amount }: Coins): Knap => ({
  fn: 'f',
  arg: 'rem',
  unit: 'coin',
  meaning: 'the fewest coins, using only coins 0 to i, that add up to exactly rem',
  n: coins.length,
  start: amount,
  rows: coins.map((c, i) => `i = ${S(i)} (coin ${S(c)})`),
  w: (i) => at(coins, i),
  item: (i) => `coin ${S(at(coins, i))}`,
  base(r) {
    const c0 = at(coins, 0);
    return r % c0 === 0
      ? [r / c0, `Only coin ${S(c0)} is left and ${S(r)} is a multiple of it: ${S(r / c0)} coin(s) of ${S(c0)}.`]
      : [Infinity, `Only coin ${S(c0)} is left and ${S(r)} is not a multiple of it, so rem cannot be made: ∞.`];
  },
  take(i, r, so, sub) {
    const c = at(coins, i);
    const v = Math.min(so, 1 + sub);
    return [v, `Using one coin ${S(c)}: 1 + f(${S(i)}, ${S(r - c)}) = ${fmt(1 + sub)}; best = min(${fmt(so)}, ${fmt(1 + sub)}) = ${fmt(v)}.`];
  },
  finish(out) {
    const value = out === Infinity ? -1 : out;
    return {
      value,
      steps: [
        [0, `out = f(${S(coins.length - 1)}, ${S(amount)}) = ${fmt(out)}: the fewest coins with every coin value allowed.`],
        [1, out === Infinity ? 'No mix of coins makes the amount, so return −1.' : `The amount can be made, so return ${S(out)}.`],
      ],
    };
  },
});

const minBaseNotes = (line: number): LineNote[] => [
  N(line, 'Checks whether only the first coin is left to use.', 'With a single coin value the answer can be worked out directly, so the recursion stops.', 'i === 0 means coins 1 and later have all been ruled out.', 'Stopping at i < 0 instead needs one more level of calls and a special "no coins" value.', 'The base case of a take-or-skip recursion over items.'),
  N(line + 1, 'Returns how many first coins make rem, or Infinity if none can.', 'rem is reachable with one coin value only when it is an exact multiple of it.', 'rem % coins[0] tests divisibility; the quotient is the coin count.', 'Infinity stands for "impossible" and loses every Math.min, so no special checks are needed.', 'Using Infinity as the value of an impossible state.'),
];

const minSkip = (line: number): LineNote =>
  N(line, 'Prices leaving coin i out for the rest of this amount.', 'Every answer either never uses coin i again or uses it at least once more.', 'One recursive call with i − 1 and the same rem.', 'Working out the skip first gives the next lines something to compare against.', 'Take-or-skip recursions where items can be reused.');
const minFits = (line: number): LineNote =>
  N(line, 'Checks whether coin i still fits into what is left.', 'A coin larger than rem would overshoot the amount.', 'A plain comparison of the coin value with rem.', 'Letting rem go negative and returning Infinity there works too, with more calls.', 'Guarding a choice that is only sometimes possible.');
const minTake = (line: number): LineNote =>
  N(line, 'Prices using one more coin i and keeps the smaller count.', 'Taking coin i adds one coin and leaves rem − coins[i] to make, still allowed to use coin i.', 'Calls f(i, rem − coins[i]) — i stays the same — adds 1, and takes Math.min with best.', 'Staying on i (not moving to i − 1) is exactly what lets a coin be reused.', 'Unbounded knapsack transitions.');

const minBrute: Approach<Coins, number> = {
  key: 'brute',
  name: 'Plain recursion: skip the coin or use it again',
  idea: 'f(i, rem) is the fewest coins from coins 0..i that make rem. Either coin i is never used again (move to i − 1) or one more coin i is used (rem shrinks, i stays). Correct, but the same (i, rem) pairs are reached along many paths: 116 calls for coins 4, 3, 2, 1 and amount 8.',
  listing: `function solve({ coins, amount }) {
  const f = (i, rem) => {
    if (i === 0) {
      return rem % coins[0] === 0 ? rem / coins[0] : Infinity;
    }
    let best = f(i - 1, rem);
    if (coins[i] <= rem) {
      best = Math.min(best, 1 + f(i, rem - coins[i]));
    }
    return best;
  };
  const out = f(coins.length - 1, amount);
  return out === Infinity ? -1 : out;
}`,
  syntaxLines: [5, 9, 11, 14],
  notes: [
    minHeader,
    N(2, 'Defines f(i, rem): the fewest coins, using coins 0 to i, that make exactly rem.', 'Limiting the coins to a prefix lets every choice shrink the problem.', 'An arrow function of two numbers that calls itself by name.', 'f(rem) alone, trying every coin each time, also works but is a different recursion.', 'Recursion whose state is an item index plus what is left to fill.'),
    ...minBaseNotes(3),
    minSkip(6),
    minFits(7),
    minTake(8),
    N(10, 'Returns the fewest coins for this (i, rem).', 'The caller builds its own answer from this one.', 'A plain return of the running minimum.', 'Nothing is stored, so the same pair will be solved again later.', 'The end of a recursive call that combines its options.'),
    N(12, 'Asks the question for the whole problem: every coin allowed, the full amount.', 'i = n − 1 means no coin has been ruled out yet.', 'One call; the helper makes every other call it needs.', 'Keeping the result in out lets the next line turn Infinity into −1.', 'Kicking off a top-down recursion from the full problem.'),
    N(13, 'Returns −1 when the amount cannot be made, otherwise the count.', 'The question asks for −1 when no mix of coins works.', 'A conditional expression on the Infinity marker.', 'Returning Infinity would leak an internal marker to the caller.', 'Translating an internal "impossible" value at the boundary.'),
  ],
  complexity: { time: 'O(2^amount)', space: 'O(amount)', reason: 'Each call can make two more and the same pairs are re-solved, so calls grow exponentially (116 for coins 4, 3, 2, 1 and amount 8); the stack is up to amount + n deep.' },
  run: (input, t) => knapBrute(minKnap(input), t),
};

const minMemo: Approach<Coins, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, with f(i, rem) stored in an n × (amount + 1) table the first time it is found. Each pair is worked out once with two look-ups, so the work is O(n·amount), and the table takes the same memory.',
  listing: `function solve({ coins, amount }) {
  const memo = coins.map(() => new Array(amount + 1).fill(-1));
  const f = (i, rem) => {
    if (i === 0) {
      return rem % coins[0] === 0 ? rem / coins[0] : Infinity;
    }
    if (memo[i][rem] !== -1) {
      return memo[i][rem];
    }
    let best = f(i - 1, rem);
    if (coins[i] <= rem) {
      best = Math.min(best, 1 + f(i, rem - coins[i]));
    }
    memo[i][rem] = best;
    return best;
  };
  const out = f(coins.length - 1, amount);
  return out === Infinity ? -1 : out;
}`,
  syntaxLines: [6, 9, 13, 16, 19],
  notes: [
    minHeader,
    N(2, 'Creates the memo: one row per coin, one slot per amount 0 to amount, all −1.', 'Each (i, rem) pair has one answer, so it only needs computing once.', 'coins.map builds a fresh row of amount + 1 slots for every coin.', 'Array(n).fill(row) would share one row between all coins — a classic bug.', 'Memoisation over a two-part state.'),
    memoDefine(3, 'f(i, rem)'),
    ...minBaseNotes(4),
    memoLook(7),
    memoHit(8),
    minSkip(10),
    minFits(11),
    minTake(12),
    memoStore(14),
    memoRet(15),
    N(17, 'Asks the question for the whole problem: every coin allowed, the full amount.', 'i = n − 1 means no coin has been ruled out yet.', 'One call; the helper fills the memo on the way.', 'A loop over amounts (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
    N(18, 'Returns −1 when the amount cannot be made, otherwise the count.', 'The question asks for −1 when no mix of coins works.', 'A conditional expression on the Infinity marker.', 'Returning Infinity would leak an internal marker to the caller.', 'Translating an internal "impossible" value at the boundary.'),
  ].sort(byLine),
  complexity: { time: 'O(n·amount)', space: 'O(n·amount)', reason: 'There are n × (amount + 1) pairs, each solved once with two look-ups; the memo holds all of them and the stack is up to amount + n deep.' },
  run: (input, t) => knapMemo(minKnap(input), t),
};

export const minimumCoins: AlgorithmDef<Coins, number> = {
  id: 'min-coins',
  title: 'Minimum coins to make an amount',
  source: credit(187, 'Minimum coins', 449, 'minimum-coins'),
  family: 'dp',
  catalogueIds: ['t0187'],
  fields: coinFields,
  limits: '1 to 4 different coin values from 1 to 10, and an amount from 1 to 8. (The original allows up to 100 coin values and amounts up to 1,000; Odyssey stops here because the plain recursion makes up to 116 calls — for coins 4, 3, 2, 1 and amount 8 — and passes 180 by amount 10.)',
  parse: parseCoins,
  optimalName: 'One row over amounts, one coin at a time',
  approaches: [minBrute, minMemo],
  listing: `function solve({ coins, amount }) {
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (const c of coins) {
    for (let a = c; a <= amount; a++) {
      dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    minHeader,
    N(2, 'Creates one row: dp[a] will be the fewest coins that make a.', 'The memo’s rows only ever read the row above and their own row, so one row can play every row in turn.', 'amount + 1 slots, all Infinity, meaning "not reachable yet".', 'Keeping the full n × (amount + 1) table works too but holds rows that are never read again.', 'Space-saving tabulation of an unbounded knapsack.'),
    N(3, 'Sets dp[0] to 0.', 'Making an amount of zero needs no coins; every other amount is built from it.', 'A single assignment after the fill.', 'Without it every slot would stay Infinity forever.', 'Seeding the base case of a bottom-up DP.'),
    N(4, 'Lets the coin values in one at a time.', 'After coin c is processed, dp holds the answers for "the coins seen so far".', 'A for…of loop over the coin list in its given order.', 'The order of coins does not change the final minimum, only the steps on the way.', 'Item-by-item tabulation where each item may be reused.'),
    N(5, 'Visits every amount a from c up to the full amount, lowest first.', 'Going upwards means dp[a − c] may already include coin c, which is how a coin gets reused.', 'Amounts below c cannot use coin c at all, so the loop starts at c.', 'Going downwards instead would allow each coin only once — the 0/1 knapsack.', 'Unbounded knapsack: inner loop in increasing order.'),
    N(6, 'Keeps the fewer of "without coin c" and "one more coin c".', 'dp[a] still holds the answer without coin c; dp[a − c] + 1 adds one coin c to a smaller amount.', 'Math.min of the old value and dp[a − c] + 1; Infinity + 1 stays Infinity.', 'This is f(i, rem) = min(f(i − 1, rem), 1 + f(i, rem − c)) with both rows folded into one.', 'Minimum-count recurrences with reusable items.'),
    N(9, 'Returns the fewest coins for the full amount, or −1 if it cannot be made.', 'The question asks for −1 when no mix of coins works.', 'A conditional expression on the Infinity marker.', 'Returning Infinity would leak an internal marker to the caller.', 'The end of a bottom-up DP with an impossible case.'),
  ],
  complexity: { time: 'O(n·amount)', space: 'O(amount)', reason: 'Each of the n coins sweeps the amounts once with constant work per slot, and only one row of amount + 1 numbers is kept.' },
  run({ coins, amount }, t) {
    const dp: Cell[] = new Array<Cell>(amount + 1).fill(Infinity);
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'fewest coins', cur, deps);
    t.emit('init', 2, `dp has ${S(amount + 1)} slots for amounts 0 to ${S(amount)}; all start at ∞ (not reachable yet).`, pic(null), [['amount', amount]]);
    dp[0] = 0;
    t.emit('init', 3, 'dp[0] = 0: making an amount of 0 needs no coins at all.', pic(0), [['dp[0]', 0]]);
    for (let ci = 0; ; ci++) {
      const c = coins[ci];
      t.emit('coin', 4, c !== undefined ? `Coin ${S(c)}: let every amount from ${S(c)} up use it.` : 'Every coin value has been let in, so the row is final.', pic(null), [['coin', c ?? 'done']]);
      if (c === undefined) break;
      t.emit('loop', 5, c <= amount ? `a runs from ${S(c)} up to ${S(amount)}, lowest first, so coin ${S(c)} can be used again on top of itself.` : `Coin ${S(c)} is bigger than ${S(amount)}, so no amount can use it.`, pic(null), [['coin', c]]);
      for (let a = c; a <= amount; a++) {
        const before = dp[a] ?? Infinity;
        const via = (dp[a - c] ?? Infinity) + 1;
        dp[a] = Math.min(before, via);
        t.emit('update', 6, `dp[${S(a)}] = min(${fmt(before)}, dp[${S(a - c)}] + 1 = ${fmt(via)}) = ${fmt(dp[a])}.`, pic(a, [a - c]), [['a', a], ['dp[a]', fmt(dp[a])]]);
      }
    }
    const best = dp[amount] ?? Infinity;
    const out = best === Infinity ? -1 : best;
    t.emit('done', 9, best === Infinity ? `dp[${S(amount)}] is still ∞: no mix of coins makes ${S(amount)}, so return −1.` : `The fewest coins that make ${S(amount)} is ${S(out)}.`, pic(amount), [['answer', out]]);
    return out;
  },
  oracle({ coins, amount }) {
    // Breadth-first search over the totals reachable with 0, 1, 2, … coins: the first layer that
    // contains the amount uses the fewest coins.
    let layer = [0];
    const seen = new Set<number>([0]);
    for (let used = 0; layer.length > 0; used++) {
      if (layer.includes(amount)) return used;
      const next: number[] = [];
      for (const s of layer) {
        for (const c of coins) {
          const v = s + c;
          if (v <= amount && !seen.has(v)) {
            seen.add(v);
            next.push(v);
          }
        }
      }
      layer = next;
    }
    return -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given some coin values, each available in unlimited supply, and an amount. What is the smallest number of coins whose values add up to exactly the amount? If no mix of coins can make it, the answer is −1.',
    inputFormat: 'A list of 1 to 4 different whole numbers from 1 to 10 (the coin values) and a whole number amount from 1 to 8.',
    outputFormat: 'One whole number: the fewest coins that make the amount, or −1 if it cannot be made.',
    intuition: 'Line the coins up and look at the last one. Any way of making the amount either never uses it — then only the earlier coins matter — or uses it at least once — then one coin is spent and the rest of the amount is made the same way, still allowed to use it. The answer is the better of those two.',
    bruteForce: 'Recursion over (coin index, amount left) that tries "skip this coin" and "use it once more": correct, but it re-solves the same pairs many times, so the calls grow exponentially.',
    optimal: 'Keep one row dp over amounts 0..amount, start with dp[0] = 0 and the rest ∞, and for each coin c sweep a upwards setting dp[a] = min(dp[a], dp[a − c] + 1). O(n·amount) time, O(amount) memory.',
    edgeCases: ['An amount that no mix of coins reaches (for example only even coins and an odd amount): −1.', 'A single coin value: the answer is amount / coin when it divides evenly, −1 otherwise.', 'Greedy fails: always taking the largest coin can use more coins than needed, or miss the amount entirely.'],
    mistakes: ['Taking the largest coin first, which is not always optimal for arbitrary coin values.', 'Sweeping the amounts downwards, which lets each coin be used only once.', 'Starting the row at 0 instead of Infinity, so unreachable amounts look free.', 'Returning Infinity instead of −1 when the amount cannot be made.'],
    hints: ['For the last coin in the list, what are the only two things that can happen to it?', 'If you use one coin c, what smaller problem is left — and may you still use c?', 'Which amount needs no coins at all?'],
    interview: 'State f(i, rem) = min(f(i − 1, rem), 1 + f(i, rem − coins[i])), explain why using a coin keeps i the same, then walk recursion → memo → one row with the inner loop going upwards. Be ready to show a coin set of your own where greedy fails.',
  },
  examples: [
    { name: 'Four coin values', raw: { coins: '3, 1, 2, 4', amount: '7' }, why: '4 + 3 makes 7 with 2 coins. Amount 3 is left both after one 4 and after two 2s, so the memo answers f(1, 3) the second time.' },
    { name: 'Greedy would fail', raw: { coins: '1, 4, 5', amount: '8' }, why: 'Taking 5 first leaves 3 = 1 + 1 + 1, four coins in all, but 4 + 4 needs only 2.' },
    { name: 'Cannot be made', raw: { coins: '4, 6', amount: '7' }, why: 'Every mix of 4s and 6s is even, so 7 is out of reach: −1.' },
    { name: 'One coin value', raw: { coins: '3', amount: '6' }, why: 'Only 3s are allowed and 6 = 3 + 3, so the answer is 2; the recursion stops at its base case at once.' },
  ],
  generate: (rand) => randomCoins(rand),
};

// ───────────────────────────── 450 Target sum ─────────────────────────────

interface Signs {
  readonly nums: number[];
  readonly target: number;
}

const MAX_SIGNED = 6;

/** Random numbers (sometimes with zeros) and a target that is often reachable. */
function randomSigns(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_SIGNED);
  const nums = Array.from({ length: n }, () => (rand() < 0.15 ? 0 : randInt(rand, 0, 8)));
  const signed = nums.reduce((s, x) => s + (rand() < 0.5 ? x : -x), 0);
  const target = rand() < 0.6 && Math.abs(signed) <= 30 ? signed : randInt(rand, -30, 30);
  return { nums: nums.join(', '), target: S(target) };
}

const signHeader = N(
  1,
  'Declares solve, which takes the numbers and the target value.',
  'The number of sign choices that hit the target depends only on these two inputs.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting DP over a list where every element gets one of two choices.',
);

const signSetupNotes = (): LineNote[] => [
  N(2, 'Adds up all the numbers.', 'If P is the sum given a plus and M the sum given a minus, then P + M is this total.', 'reduce with a running sum that starts at 0.', 'A for loop that adds each number works the same way.', 'Turning a sign-assignment question into a subset question.'),
  N(3, 'Checks whether the target is out of reach or has the wrong parity.', 'From P + M = total and P − M = target, the smaller group sums to (total − |target|) / 2, which must be a whole number and not negative.', 'Two tests joined by ||: |target| above the total, or an odd difference.', 'Skipping this check would divide an odd number by 2 and count a fractional sum.', 'Rejecting impossible cases before any DP runs.'),
  N(4, 'Returns 0 when no sign choice can reach the target.', 'Either the numbers are too small or every choice lands on the wrong parity.', 'An early return that ends solve at once.', 'Running the DP anyway would also give 0, but with a fractional need.', 'Early exits for impossible inputs.'),
  N(6, 'Works out need: the sum the smaller group of numbers must have.', 'Every way to pick a group summing to need gives exactly one sign choice that hits the target.', '(total − |target|) / 2; using |target| works for negative targets because flipping every sign mirrors the count.', 'Using (total + target) / 2 is also correct but can make the table twice as wide.', 'The algebra that turns target sum into "count subsets with a given sum".'),
];

const signSkip = (line: number): LineNote =>
  N(line, 'Counts the ways that leave nums[i] out of the group.', 'Every group either contains nums[i] or does not; these are the ways without it.', 'One recursive call with i + 1 and the same rem.', 'Counting this first gives the next lines something to add to.', 'Take-or-skip recursions that count, each item used at most once.');
const signFits = (line: number): LineNote =>
  N(line, 'Checks whether nums[i] fits into what the group still needs.', 'A number larger than rem would push the group past need.', 'A plain comparison of nums[i] with rem.', 'Letting rem go negative and returning 0 there also works, with more calls.', 'Guarding a choice that is only sometimes possible.');
const signTake = (line: number): LineNote =>
  N(line, 'Adds the ways that put nums[i] into the group.', 'Those are the groups that make rem − nums[i] from the numbers after i.', 'Recursive call with i + 1 and rem − nums[i], added to count.', 'Moving to i + 1 (not staying on i) is what makes each number usable once.', '0/1 subset counting transitions.');

const signBrute: Approach<Signs, number> = {
  key: 'brute',
  name: 'Plain recursion: try + and − on every number',
  idea: 'ways(i, sum) counts the sign choices for nums[i..] that turn the running sum into the target. Each number is tried with + and with −, so every one of the 2ⁿ choices is visited: 127 calls for 6 numbers, doubling with each extra number.',
  listing: `function solve({ nums, target }) {
  const ways = (i, sum) => {
    if (i === nums.length) {
      return sum === target ? 1 : 0;
    }
    const plus = ways(i + 1, sum + nums[i]);
    const minus = ways(i + 1, sum - nums[i]);
    return plus + minus;
  };
  return ways(0, 0);
}`,
  syntaxLines: [5, 9, 11],
  notes: [
    signHeader,
    N(2, 'Defines ways(i, sum): how many sign choices for nums[i..] end exactly on the target.', 'The signs before i only matter through the sum they produced so far.', 'An arrow function of two numbers that calls itself by name.', 'Building the full list of signs and checking it at the end works too but needs far more memory.', 'Counting recursion whose state is a position and a running total.'),
    N(3, 'Checks whether every number already has a sign.', 'Once all signs are chosen, the expression has a fixed value.', 'i === nums.length means there is no nums[i] left.', 'Stopping one earlier would need special code for the last number.', 'The base case of a recursion that walks forward through a list.'),
    N(4, 'Counts this finished choice as 1 way if it hits the target, else 0.', 'Each complete sign choice is one candidate expression.', 'A conditional expression comparing the finished sum with target.', 'Returning a boolean would need converting before the additions above.', 'Counting leaves of a choice tree.'),
    N(6, 'Counts the ways that give nums[i] a plus sign.', 'With +nums[i], the rest of the numbers start from sum + nums[i].', 'One recursive call with i + 1.', 'The order of the two signs does not matter for the count.', 'Two-way branching in counting recursions.'),
    N(7, 'Counts the ways that give nums[i] a minus sign.', 'With −nums[i], the rest of the numbers start from sum − nums[i].', 'One recursive call with i + 1.', 'For nums[i] = 0 both calls land on the same sum, so a zero doubles the count — as it should.', 'Two-way branching in counting recursions.'),
    N(8, 'Returns the total of both branches.', 'Every choice for nums[i..] starts with either + or −, never both.', 'A plain sum of the two counts.', 'Nothing is stored, so equal (i, sum) pairs reached twice are counted again from scratch.', 'Combining the children of a counting recursion.'),
    N(10, 'Starts with no signs chosen and a running sum of 0.', 'That is the state before the first number.', 'One call; the helper makes every other call it needs.', 'Starting at sum = target and walking back to 0 is the same idea in reverse.', 'Kicking off a forward counting recursion.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every number doubles the calls, so the call tree always has 2ⁿ⁺¹ − 1 calls (127 for 6 numbers); the stack is n + 1 deep.' },
  run({ nums, target }, t) {
    const n = nums.length;
    const calls = new CallTree();
    t.emit('define', 2, `Define ways(i, sum): how many sign choices for nums[i..] end exactly on ${S(target)}.`, calls.pic(), [['n', n], ['target', target]]);
    const go = (i: number, sum: number): number => {
      const name = `ways(${S(i)}, ${S(sum)})`;
      calls.enter(name);
      t.emit('call', 3, i === n ? `${name} is called: every number has a sign.` : `${name} is called: nums[${S(i)}] = ${S(at(nums, i))} still needs a sign.`, calls.pic(), [['i', i], ['sum', sum], ['calls', calls.size]]);
      if (i === n) {
        const v = sum === target ? 1 : 0;
        calls.settle(S(v));
        t.emit('base', 4, v === 1 ? `The finished sum is ${S(sum)}, the target, so this choice is 1 way.` : `The finished sum is ${S(sum)}, not ${S(target)}, so this choice counts 0.`, calls.pic(), [['returns', v]]);
        calls.pop();
        return v;
      }
      const x = at(nums, i);
      const plus = go(i + 1, sum + x);
      t.emit('plus', 6, `With +${S(x)}: ways(${S(i + 1)}, ${S(sum + x)}) = ${S(plus)}.`, calls.pic(), [['plus', plus]]);
      const minus = go(i + 1, sum - x);
      t.emit('minus', 7, `With −${S(x)}: ways(${S(i + 1)}, ${S(sum - x)}) = ${S(minus)}.`, calls.pic(), [['plus', plus], ['minus', minus]]);
      calls.settle(S(plus + minus));
      t.emit('return', 8, `${name} returns ${S(plus)} + ${S(minus)} = ${S(plus + minus)}.`, calls.pic(), [['returns', plus + minus]]);
      calls.pop();
      return plus + minus;
    };
    const out = go(0, 0);
    calls.finish(S(out));
    t.emit('answer', 10, `${S(out)} sign choice(s) reach ${S(target)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
    return out;
  },
};

/** Lines 2–6 of the memo and table listings: the total, the impossible check and need. */
function signSetup(nums: ReadonlyArray<number>, target: number, t: Tracer): number | null {
  const pic = () => rowPic(nums, 'nums', null);
  const total = nums.reduce((a, b) => a + b, 0);
  t.emit('total', 2, `The numbers add up to ${S(total)}.`, pic(), [['total', total]]);
  const bad = total < Math.abs(target) || (total - Math.abs(target)) % 2 !== 0;
  t.emit('check', 3, total < Math.abs(target) ? `|${S(target)}| is more than the total ${S(total)}, so no signs can reach it.` : (total - Math.abs(target)) % 2 !== 0 ? `${S(total)} − |${S(target)}| = ${S(total - Math.abs(target))} is odd, so the two groups cannot split it evenly.` : `${S(total)} − |${S(target)}| = ${S(total - Math.abs(target))} is even and not negative, so the target may be reachable.`, pic(), [['total', total], ['target', target]]);
  if (bad) {
    t.emit('none', 4, 'No sign choice can reach the target: return 0.', pic(), [['answer', 0]]);
    return null;
  }
  const need = (total - Math.abs(target)) / 2;
  t.emit('need', 6, `need = (${S(total)} − ${S(Math.abs(target))}) / 2 = ${S(need)}: count the groups of numbers that add up to ${S(need)}.`, pic(), [['need', need]]);
  return need;
}

const signMemo: Approach<Signs, number> = {
  key: 'better',
  name: 'Count groups that sum to need, with a memo',
  idea: 'Call P the sum of the numbers given +, M the sum given −. Then P + M = total and P − M = target, so the smaller group must sum to need = (total − |target|) / 2. Counting the groups with that sum is a take-or-skip recursion over (i, rem) with only n × (need + 1) different states, each worked out once.',
  listing: `function solve({ nums, target }) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < Math.abs(target) || (total - Math.abs(target)) % 2 !== 0) {
    return 0;
  }
  const need = (total - Math.abs(target)) / 2;
  const memo = nums.map(() => new Array(need + 1).fill(-1));
  const ways = (i, rem) => {
    if (i === nums.length) {
      return rem === 0 ? 1 : 0;
    }
    if (memo[i][rem] !== -1) {
      return memo[i][rem];
    }
    let count = ways(i + 1, rem);
    if (nums[i] <= rem) {
      count += ways(i + 1, rem - nums[i]);
    }
    memo[i][rem] = count;
    return count;
  };
  return ways(0, need);
}`,
  syntaxLines: [5, 11, 14, 18, 21, 23],
  notes: [
    signHeader,
    ...signSetupNotes(),
    N(7, 'Creates the memo: one row per number, one slot per sum 0 to need, all −1.', 'Each (i, rem) pair has one answer, so it only needs computing once.', 'nums.map builds a fresh row of need + 1 slots for every number.', 'Array(n).fill(row) would share one row between all numbers — a classic bug.', 'Memoisation over a two-part state.'),
    memoDefine(8, 'ways(i, rem)'),
    N(9, 'Checks whether every number has been decided.', 'Past the last number the group is finished.', 'i === nums.length means there is no nums[i] left.', 'Stopping at the last number needs special code for zeros.', 'The base case of a forward take-or-skip recursion.'),
    N(10, 'Counts 1 if the group hit need exactly, else 0.', 'Only groups whose sum is exactly need give a valid sign choice.', 'A conditional expression on rem === 0.', 'Returning a boolean would need converting before the additions.', 'Counting leaves of a choice tree.'),
    memoLook(12),
    memoHit(13),
    signSkip(15),
    signFits(16),
    signTake(17),
    memoStore(19),
    memoRet(20),
    N(22, 'Counts the groups of all the numbers that sum to need.', 'That count equals the number of sign choices that hit the target.', 'One call from the first number with the full need.', 'A loop over sums (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised counting recursion.'),
  ].sort(byLine),
  complexity: { time: 'O(n·need)', space: 'O(n·need)', reason: 'There are n × (need + 1) pairs, each solved once with two look-ups; the memo holds all of them, and need is at most half the total.' },
  run({ nums, target }, t) {
    const need = signSetup(nums, target, t);
    if (need === null) return 0;
    const n = nums.length;
    const memo: Cell[][] = nums.map(() => new Array<Cell>(need + 1).fill(null));
    const rows = nums.map((x, i) => `i = ${S(i)} (${S(x)})`);
    const pic = (cur: Pos | null, deps: ReadonlyArray<Pos | null> = []) => memoPic(rows, memo, cur, deps);
    const at2 = (i: number, r: number): Pos | null => (i < n && r >= 0 ? [i, r] : null);
    t.emit('memo', 7, `The memo has ${S(n)} row(s), one per number, and ${S(need + 1)} columns for sums 0 to ${S(need)}; all start empty (−1).`, pic(null), [['need', need]]);
    t.emit('define', 8, 'Define ways(i, rem): how many groups of nums[i..] add up to exactly rem.', pic(null), [['memo', 'empty']]);
    const go = (i: number, r: number): number => {
      const name = `ways(${S(i)}, ${S(r)})`;
      const here = at2(i, r);
      t.emit('call', 9, i === n ? `${name} is called: every number has been decided.` : `${name} is called: decide nums[${S(i)}] = ${S(at(nums, i))}.`, pic(here), [['i', i], ['rem', r]]);
      if (i === n) {
        const v = r === 0 ? 1 : 0;
        t.emit('base', 10, v === 1 ? 'Nothing is left to add: the group hits need exactly, so 1 way.' : `The group is still ${S(r)} short, so this branch counts 0.`, pic(here), [['returns', v]]);
        return v;
      }
      const known = memo[i]?.[r] ?? null;
      t.emit('memo?', 12, known === null ? `${name} is not in the memo yet, so work it out.` : `${name} is already in the memo: ${S(known)}.`, pic(here), [['i', i], ['rem', r]]);
      if (known !== null) {
        t.emit('hit', 13, `Return the stored ${S(known)} without any further calls.`, pic(here), [['returns', known]]);
        return known;
      }
      const x = at(nums, i);
      let count = go(i + 1, r);
      t.emit('skip', 15, `Leaving ${S(x)} out of the group: ways(${S(i + 1)}, ${S(r)}) = ${S(count)}.`, pic(here, [at2(i + 1, r)]), [['count', count]]);
      t.emit('fits?', 16, x <= r ? `${S(x)} fits into the ${S(r)} still needed, so also try putting it in.` : `${S(x)} is more than the ${S(r)} still needed, so it cannot join the group.`, pic(here), [['x', x], ['rem', r]]);
      if (x <= r) {
        const sub = go(i + 1, r - x);
        count += sub;
        t.emit('take', 17, `Putting ${S(x)} in: ways(${S(i + 1)}, ${S(r - x)}) = ${S(sub)}; count = ${S(count)}.`, pic(here, [at2(i + 1, r), at2(i + 1, r - x)]), [['count', count]]);
      }
      const row = memo[i];
      if (row !== undefined) row[r] = count;
      t.emit('store', 19, `Store ${name} = ${S(count)} in the memo.`, pic(here), [['stored', count]]);
      t.emit('return', 20, `${name} returns ${S(count)}.`, pic(here), [['returns', count]]);
      return count;
    };
    const out = go(0, need);
    t.emit('answer', 22, `${S(out)} group(s) sum to ${S(need)}, so ${S(out)} sign choice(s) reach ${S(target)}.`, pic([0, need]), [['answer', out]]);
    return out;
  },
};

export const targetSum: AlgorithmDef<Signs, number> = {
  id: 'target-sum',
  title: 'Target sum: count the + / − sign choices',
  source: credit(219, 'Target sum', 450, 'target-sum'),
  family: 'dp',
  catalogueIds: ['t0219'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: '1 to 6 whole numbers from 0 to 8, commas between.' },
    { name: 'target', label: 'Target', hint: 'A whole number from −30 to 30.' },
  ],
  limits: '1 to 6 numbers from 0 to 8, and a target from −30 to 30. (The original allows up to 100 numbers up to 1,000 and asks for the count modulo 1,000,000,007; Odyssey stops at 6 numbers because the plain recursion always makes 2ⁿ⁺¹ − 1 calls — 127 for 6 — and the counts stay far below the modulus.)',
  parse(raw) {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_SIGNED, lo: 0, hi: 8 });
    if (!a.ok) return a;
    const tg = intValue(raw['target'], 'target', -30, 30);
    return tg.ok ? { ok: true, input: { nums: a.input, target: tg.input } } : tg;
  },
  optimalName: 'Subset count in one row, sums swept downwards',
  approaches: [signBrute, signMemo],
  listing: `function solve({ nums, target }) {
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < Math.abs(target) || (total - Math.abs(target)) % 2 !== 0) {
    return 0;
  }
  const need = (total - Math.abs(target)) / 2;
  const dp = new Array(need + 1).fill(0);
  dp[0] = 1;
  for (const x of nums) {
    for (let s = need; s >= x; s--) {
      dp[s] += dp[s - x];
    }
  }
  return dp[need];
}`,
  syntaxLines: [5, 12, 13, 15],
  notes: [
    signHeader,
    ...signSetupNotes(),
    N(7, 'Creates one row: dp[s] will count the groups of the numbers seen so far that sum to s.', 'Each number only reads the counts from before it, so one row can be updated in place.', 'need + 1 slots, all 0.', 'Keeping a full (n + 1) × (need + 1) table works too but holds rows never read again.', 'Space-saving tabulation of subset counting.'),
    N(8, 'Sets dp[0] to 1.', 'Before any number is seen, the empty group is the one way to make 0.', 'A single assignment after the fill.', 'Leaving it 0 would make every count 0.', 'Seeding the base case of a counting DP.'),
    N(9, 'Lets the numbers in one at a time.', 'After x is processed, dp counts the groups that may include x.', 'A for…of loop over nums in order.', 'The order of numbers does not change the final count.', 'Item-by-item tabulation where each item is used at most once.'),
    N(10, 'Visits the sums from need down to x.', 'Going downwards means dp[s − x] still holds the count from before x, so x is used at most once.', 'Sums below x cannot contain x, so the loop stops there; for x = 0 it runs down to 0.', 'Going upwards would let x join the same group again and again — the unbounded version.', '0/1 knapsack: inner loop in decreasing order.'),
    N(11, 'Adds the groups that put x in to the groups that leave it out.', 'dp[s] still counts the groups without x; dp[s − x] counts those that become s once x is added.', 'An in-place +=; for x = 0 it doubles dp[s], since a zero may join or not.', 'This is ways(i, rem) = ways(i + 1, rem) + ways(i + 1, rem − x) with the rows folded into one.', '0/1 subset counting transitions.'),
    N(14, 'Returns the number of groups that sum to need.', 'Each such group is exactly one sign choice that reaches the target.', 'Reads the last slot of the row.', 'Nothing else is left to compute.', 'The end of a bottom-up counting DP.'),
  ].sort(byLine),
  complexity: { time: 'O(n·need)', space: 'O(need)', reason: 'Each of the n numbers sweeps the sums 0..need once with constant work, and only one row of need + 1 counts is kept.' },
  run({ nums, target }, t) {
    const need = signSetup(nums, target, t);
    if (need === null) return 0;
    const dp: Cell[] = new Array<Cell>(need + 1).fill(0);
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'ways', cur, deps);
    t.emit('init', 7, `dp has ${S(need + 1)} slots for sums 0 to ${S(need)}, all 0.`, pic(null), [['need', need]]);
    dp[0] = 1;
    t.emit('init', 8, 'dp[0] = 1: the empty group is the one way to make 0.', pic(0), [['dp[0]', 1]]);
    for (let k = 0; ; k++) {
      const x = nums[k];
      t.emit('num', 9, x !== undefined ? `Number ${S(x)}: count the groups that may now include it.` : 'Every number has been let in, so the row is final.', pic(null), [['x', x ?? 'done']]);
      if (x === undefined) break;
      t.emit('loop', 10, x <= need ? `s runs from ${S(need)} down to ${S(x)}, highest first, so ${S(x)} joins each group at most once.` : `${S(x)} is more than need = ${S(need)}, so no sum changes.`, pic(null), [['x', x]]);
      for (let s = need; s >= x; s--) {
        const before = dp[s] ?? 0;
        const add = dp[s - x] ?? 0;
        dp[s] = before + add;
        t.emit('update', 11, `dp[${S(s)}] = ${S(before)} + dp[${S(s - x)}] (${S(add)}) = ${S(before + add)}.`, pic(s, [s - x]), [['s', s], ['dp[s]', before + add]]);
      }
    }
    const out = dp[need] ?? 0;
    t.emit('done', 14, `${S(out)} group(s) sum to ${S(need)}, so ${S(out)} sign choice(s) reach ${S(target)}.`, pic(need), [['answer', out]]);
    return out;
  },
  oracle({ nums, target }) {
    // Try every one of the 2ⁿ sign patterns: bit k set means nums[k] gets a minus sign.
    let count = 0;
    for (let mask = 0; mask < 1 << nums.length; mask++) {
      let v = 0;
      nums.forEach((x, k) => {
        v += (mask >> k) & 1 ? -x : x;
      });
      if (v === target) count++;
    }
    return count;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of whole numbers that are not negative and a target. Put a plus or a minus sign in front of every number, then add them up. How many different sign choices give exactly the target?',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 8, and a whole number target from −30 to 30.',
    outputFormat: 'One whole number: how many sign choices make the expression equal the target.',
    intuition: 'Split the numbers into a plus group (sum P) and a minus group (sum M). Then P + M is the total and P − M is the target, so M = (total − target) / 2 is fixed. Counting sign choices becomes counting groups of numbers with one particular sum — a take-or-skip count.',
    bruteForce: 'Recursion that tries + and − on every number and checks the finished sum: always 2ⁿ choices, 127 calls for 6 numbers.',
    optimal: 'Reject impossible targets (|target| above the total, or an odd difference), set need = (total − |target|) / 2, and count subsets summing to need with one row swept downwards: dp[s] += dp[s − x]. O(n·need) time, O(need) memory.',
    edgeCases: ['A zero can take either sign without changing the sum, so every zero doubles the count.', 'A negative target: flipping every sign mirrors the count, so it equals the count for |target|.', 'A target whose distance from the total is odd, or larger than the total: the answer is 0.'],
    mistakes: ['Forgetting the parity check and dividing an odd difference by 2.', 'Sweeping the sums upwards, which lets one number join a group twice.', 'Treating a zero as a single choice, which undercounts by a factor of 2 per zero.', 'Using a negative index for a negative target instead of taking |target|.'],
    hints: ['Name the sum of the plus numbers P and of the minus numbers M. What two equations do you know?', 'Once M is fixed, what are you really counting?', 'What does a 0 in the list do to the number of choices?'],
    interview: 'Show the plain ± recursion first, then the algebra P − M = target, P + M = total, and reduce to counting subsets with sum (total − target) / 2. Mention the impossible cases, zeros doubling the count, and the one-row DP with a downward sweep.',
  },
  examples: [
    { name: 'Three ways', raw: { nums: '2, 1, 3, 1', target: '1' }, why: 'need = (7 − 1) / 2 = 3, and three groups sum to 3: {2, first 1}, {2, second 1} and {3}. So 3 sign choices give 1.' },
    { name: 'Negative target', raw: { nums: '4, 2, 2', target: '-4' }, why: 'need = (8 − 4) / 2 = 2, made by either 2 alone: −4 + 2 − 2 and −4 − 2 + 2. The answer is 2.' },
    { name: 'Zeros double it', raw: { nums: '0, 6, 0', target: '6' }, why: 'need = 0. The empty group, each zero alone, and both zeros all sum to 0, so 4 choices give 6.' },
    { name: 'Odd difference', raw: { nums: '3, 5', target: '1' }, why: '8 − 1 = 7 is odd, so no split works: 0. Indeed ±3 ± 5 can only be 8, 2, −2 or −8.' },
  ],
  generate: (rand) => randomSigns(rand),
};

// ───────────────────────────── 451 Coin change II ─────────────────────────────

const waysHeader = N(
  1,
  'Declares solve, which takes the coin values and the amount to make.',
  'The number of combinations depends only on which values exist and on the amount.',
  'The input object is destructured so both can be used by name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Counting DP where each item may be used any number of times.',
);

const waysKnap = ({ coins, amount }: Coins): Knap => ({
  fn: 'ways',
  arg: 'rem',
  unit: 'coin',
  meaning: 'how many combinations of coins 0 to i (order ignored) add up to exactly rem',
  n: coins.length,
  start: amount,
  rows: coins.map((c, i) => `i = ${S(i)} (coin ${S(c)})`),
  w: (i) => at(coins, i),
  item: (i) => `coin ${S(at(coins, i))}`,
  base(r) {
    const c0 = at(coins, 0);
    return r % c0 === 0
      ? [1, `Only coin ${S(c0)} is left and ${S(r)} is a multiple of it: exactly 1 way (${S(r / c0)} coin(s) of ${S(c0)}).`]
      : [0, `Only coin ${S(c0)} is left and ${S(r)} is not a multiple of it: 0 ways.`];
  },
  take(i, r, so, sub) {
    const c = at(coins, i);
    return [so + sub, `Using one more coin ${S(c)}: ways(${S(i)}, ${S(r - c)}) = ${S(sub)}; count = ${S(so)} + ${S(sub)} = ${S(so + sub)}.`];
  },
  finish: (out) => ({ value: out, steps: [[0, `ways(${S(coins.length - 1)}, ${S(amount)}) = ${S(out)}: the number of combinations with every coin allowed.`]] }),
});

const waysBase = (line: number): LineNote[] => [
  N(line, 'Checks whether only the first coin is left to use.', 'With a single coin value the count can be worked out directly, so the recursion stops.', 'i === 0 means coins 1 and later have all been ruled out.', 'Stopping at i < 0 instead needs one more level of calls.', 'The base case of a take-or-skip recursion over items.'),
  N(line + 1, 'Counts 1 if rem is a multiple of the first coin, else 0.', 'With one value there is either exactly one way (rem / coin of them) or none.', 'rem % coins[0] === 0 tests divisibility; rem = 0 counts as one way, the empty mix.', 'Returning the quotient would count coins, not combinations.', 'Base cases of a counting recursion.'),
];

const waysSkip = (line: number): LineNote =>
  N(line, 'Counts the combinations that never use coin i again.', 'Every combination either has no more coin i or at least one more; these are the first kind.', 'One recursive call with i − 1 and the same rem.', 'Counting this first gives the next lines something to add to.', 'Take-or-skip recursions where items can be reused.');
const waysTake = (line: number): LineNote =>
  N(line, 'Adds the combinations that use at least one more coin i.', 'Take one coin i, and count the ways to make the rest — still allowed to use coin i.', 'Recursive call ways(i, rem − coins[i]) added to count; i stays the same.', 'Going through coins in a fixed order is what stops 2 + 3 and 3 + 2 from both being counted.', 'Unbounded counting transitions.');

export const coinChangeII: AlgorithmDef<Coins, number> = {
  id: 'coin-change-ii',
  title: 'Coin change II: count the combinations',
  source: credit(95, 'Coin change II', 451, 'coin-change-ii'),
  family: 'dp',
  catalogueIds: ['t0095'],
  fields: coinFields,
  limits: '1 to 4 different coin values from 1 to 10, and an amount from 1 to 8. (The original allows up to 1,000 coins and amounts up to 1,000 and asks for the count modulo 1,000,000,007; Odyssey stops here because the plain recursion makes up to 116 calls — for coins 4, 3, 2, 1 and amount 8 — and the counts stay far below the modulus.)',
  parse: parseCoins,
  optimalName: 'One row over amounts, one coin at a time',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion: skip the coin or use it again',
      idea: 'ways(i, rem) counts the combinations of coins 0..i that make rem. Every combination either never uses coin i again (move to i − 1) or uses one more (rem shrinks, i stays), and the two kinds never overlap. Correct, but the same pairs are reached along many paths: 116 calls for coins 4, 3, 2, 1 and amount 8.',
      listing: `function solve({ coins, amount }) {
  const ways = (i, rem) => {
    if (i === 0) {
      return rem % coins[0] === 0 ? 1 : 0;
    }
    let count = ways(i - 1, rem);
    if (coins[i] <= rem) {
      count += ways(i, rem - coins[i]);
    }
    return count;
  };
  return ways(coins.length - 1, amount);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: [
        waysHeader,
        N(2, 'Defines ways(i, rem): the combinations of coins 0 to i that make exactly rem.', 'Fixing an order on the coins makes each combination be counted exactly once.', 'An arrow function of two numbers that calls itself by name.', 'Trying every coin at every step (no i) counts orders, so 2 + 3 and 3 + 2 would both count.', 'Counting recursion whose state is an item index plus what is left.'),
        ...waysBase(3),
        waysSkip(6),
        minFits(7),
        waysTake(8),
        N(10, 'Returns the number of combinations for this (i, rem).', 'The caller adds it to its own other count.', 'A plain return of the running count.', 'Nothing is stored, so the same pair will be counted again later.', 'The end of a recursive call that combines its options.'),
        N(12, 'Counts the combinations for the whole problem: every coin allowed, the full amount.', 'i = n − 1 means no coin has been ruled out yet.', 'One call; the helper makes every other call it needs.', 'Starting with i = 0 and moving up works the same with the coins read in reverse.', 'Kicking off a top-down counting recursion.'),
      ],
      complexity: { time: 'O(2^amount)', space: 'O(amount)', reason: 'Each call can make two more and the same pairs are re-solved, so calls grow exponentially (116 for coins 4, 3, 2, 1 and amount 8); the stack is up to amount + n deep.' },
      run: (input, t) => knapBrute(waysKnap(input), t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion, with ways(i, rem) stored in an n × (amount + 1) table the first time it is found. Each pair is counted once with two look-ups, so the work is O(n·amount), and the table takes the same memory.',
      listing: `function solve({ coins, amount }) {
  const memo = coins.map(() => new Array(amount + 1).fill(-1));
  const ways = (i, rem) => {
    if (i === 0) {
      return rem % coins[0] === 0 ? 1 : 0;
    }
    if (memo[i][rem] !== -1) {
      return memo[i][rem];
    }
    let count = ways(i - 1, rem);
    if (coins[i] <= rem) {
      count += ways(i, rem - coins[i]);
    }
    memo[i][rem] = count;
    return count;
  };
  return ways(coins.length - 1, amount);
}`,
      syntaxLines: [6, 9, 13, 16, 18],
      notes: [
        waysHeader,
        N(2, 'Creates the memo: one row per coin, one slot per amount 0 to amount, all −1.', 'Each (i, rem) pair has one count, so it only needs computing once.', 'coins.map builds a fresh row of amount + 1 slots for every coin.', 'Array(n).fill(row) would share one row between all coins — a classic bug.', 'Memoisation over a two-part state.'),
        memoDefine(3, 'ways(i, rem)'),
        ...waysBase(4),
        memoLook(7),
        memoHit(8),
        waysSkip(10),
        minFits(11),
        waysTake(12),
        memoStore(14),
        memoRet(15),
        N(17, 'Counts the combinations for the whole problem: every coin allowed, the full amount.', 'i = n − 1 means no coin has been ruled out yet.', 'One call; the helper fills the memo on the way.', 'A loop over amounts (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised counting recursion.'),
      ].sort(byLine),
      complexity: { time: 'O(n·amount)', space: 'O(n·amount)', reason: 'There are n × (amount + 1) pairs, each counted once with two look-ups; the memo holds all of them and the stack is up to amount + n deep.' },
      run: (input, t) => knapMemo(waysKnap(input), t),
    },
  ],
  listing: `function solve({ coins, amount }) {
  const dp = new Array(amount + 1).fill(0);
  dp[0] = 1;
  for (const c of coins) {
    for (let a = c; a <= amount; a++) {
      dp[a] += dp[a - c];
    }
  }
  return dp[amount];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    waysHeader,
    N(2, 'Creates one row: dp[a] will count the combinations of the coins seen so far that make a.', 'The memo’s rows only read the row above and their own row, so one row can play every row in turn.', 'amount + 1 slots, all 0.', 'Keeping the full n × (amount + 1) table works too but holds rows never read again.', 'Space-saving tabulation of unbounded counting.'),
    N(3, 'Sets dp[0] to 1.', 'There is exactly one way to make 0: use no coins.', 'A single assignment after the fill.', 'Leaving it 0 would make every count 0.', 'Seeding the base case of a counting DP.'),
    N(4, 'Lets the coin values in one at a time, in a fixed order.', 'Coins outside, amounts inside is what counts combinations, not orders.', 'A for…of loop over the coin list.', 'Swapping the two loops would count 2 + 3 and 3 + 2 separately (permutations).', 'Item-by-item tabulation where each item may be reused.'),
    N(5, 'Visits every amount a from c up to the full amount, lowest first.', 'Going upwards means dp[a − c] may already use coin c, which is how a coin gets reused.', 'Amounts below c cannot use coin c, so the loop starts at c.', 'Going downwards instead would allow each coin only once.', 'Unbounded knapsack: inner loop in increasing order.'),
    N(6, 'Adds the combinations that use at least one coin c.', 'dp[a] still counts those without coin c; dp[a − c] counts those that become a with one more c.', 'An in-place += on the row.', 'This is ways(i, rem) = ways(i − 1, rem) + ways(i, rem − c) with the rows folded into one.', 'Unbounded counting transitions.'),
    N(9, 'Returns the number of combinations that make the full amount.', 'After the last coin, dp counts mixes of every coin value.', 'Reads the last slot of the row.', 'Nothing else is left to compute.', 'The end of a bottom-up counting DP.'),
  ],
  complexity: { time: 'O(n·amount)', space: 'O(amount)', reason: 'Each of the n coins sweeps the amounts once with constant work per slot, and only one row of amount + 1 counts is kept.' },
  run({ coins, amount }, t) {
    const dp: Cell[] = new Array<Cell>(amount + 1).fill(0);
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'ways', cur, deps);
    t.emit('init', 2, `dp has ${S(amount + 1)} slots for amounts 0 to ${S(amount)}, all 0.`, pic(null), [['amount', amount]]);
    dp[0] = 1;
    t.emit('init', 3, 'dp[0] = 1: the empty mix is the one way to make 0.', pic(0), [['dp[0]', 1]]);
    for (let ci = 0; ; ci++) {
      const c = coins[ci];
      t.emit('coin', 4, c !== undefined ? `Coin ${S(c)}: count the mixes that may now use it.` : 'Every coin value has been let in, so the row is final.', pic(null), [['coin', c ?? 'done']]);
      if (c === undefined) break;
      t.emit('loop', 5, c <= amount ? `a runs from ${S(c)} up to ${S(amount)}, lowest first, so coin ${S(c)} can be used again on top of itself.` : `Coin ${S(c)} is bigger than ${S(amount)}, so no amount can use it.`, pic(null), [['coin', c]]);
      for (let a = c; a <= amount; a++) {
        const before = dp[a] ?? 0;
        const add = dp[a - c] ?? 0;
        dp[a] = before + add;
        t.emit('update', 6, `dp[${S(a)}] = ${S(before)} + dp[${S(a - c)}] (${S(add)}) = ${S(before + add)}.`, pic(a, [a - c]), [['a', a], ['dp[a]', before + add]]);
      }
    }
    const out = dp[amount] ?? 0;
    t.emit('done', 9, `${S(out)} combination(s) of the coins make ${S(amount)}.`, pic(amount), [['answer', out]]);
    return out;
  },
  oracle({ coins, amount }) {
    // Choose how many of each coin to use, coin by coin, and count the choices that land exactly.
    const pick = (k: number, left: number): number => {
      if (k === coins.length) return left === 0 ? 1 : 0;
      let total = 0;
      for (let m = 0; m * at(coins, k) <= left; m++) total += pick(k + 1, left - m * at(coins, k));
      return total;
    };
    return pick(0, amount);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given some different coin values, each available in unlimited supply, and an amount. In how many different ways can coins be chosen so their values add up to exactly the amount? Two choices that use the same coins in a different order count as one.',
    inputFormat: 'A list of 1 to 4 different whole numbers from 1 to 10 (the coin values) and a whole number amount from 1 to 8.',
    outputFormat: 'One whole number: the number of combinations, or 0 if none exists.',
    intuition: 'To avoid counting 2 + 3 and 3 + 2 twice, decide the coins in a fixed order. For the last coin, every combination either uses no more of it or at least one more of it — two kinds that never overlap — so the count is the sum of the two smaller counts.',
    bruteForce: 'Recursion over (coin index, amount left) adding "skip this coin" and "use it once more": correct, but the same pairs are counted again and again, so the calls grow exponentially.',
    optimal: 'Keep one row dp over amounts with dp[0] = 1, and for each coin c sweep a upwards adding dp[a − c] into dp[a]. Coins in the outer loop count combinations. O(n·amount) time, O(amount) memory.',
    edgeCases: ['No combination exists (for example only even coins and an odd amount): the answer is 0.', 'A single coin value: 1 if it divides the amount, 0 otherwise.', 'The answer counts combinations, so a different order of the same coins is not a new way.'],
    mistakes: ['Putting the amount loop outside the coin loop, which counts orders (permutations) instead of combinations.', 'Seeding dp[0] with 0, which makes every count 0.', 'Sweeping amounts downwards, which allows each coin only once.'],
    hints: ['How can you make sure 2 + 3 and 3 + 2 are counted once?', 'For the last coin, what are the two kinds of combination?', 'How many ways are there to make 0?'],
    interview: 'Contrast it with minimum coins: the recurrence is the same shape with + in place of min and 1/0 in place of a coin count. Stress the loop order — coins outside gives combinations, amounts outside gives permutations — and walk recursion → memo → one row.',
  },
  examples: [
    { name: 'Three coin values', raw: { coins: '2, 3, 5', amount: '8' }, why: '5 + 3, 3 + 3 + 2 and 2 + 2 + 2 + 2: 3 combinations.' },
    { name: 'Four coin values', raw: { coins: '1, 4, 2, 3', amount: '6' }, why: 'Every way to split 6 into parts from 1 to 4: 9 combinations. 3 + 3 and 2 + 2 + 2 both leave 0 for the first two coins, so the memo answers ways(1, 0) the second time.' },
    { name: 'None at all', raw: { coins: '6, 4', amount: '7' }, why: 'Every mix of 6s and 4s is even, so 7 cannot be made: 0.' },
    { name: 'One coin value', raw: { coins: '2', amount: '8' }, why: 'Only 2s are allowed and 8 = 2 + 2 + 2 + 2, so there is exactly 1 combination.' },
  ],
  generate: (rand) => randomCoins(rand),
};

// ───────────────────────────── 452 Unbounded knapsack ─────────────────────────────

interface Sack {
  readonly wt: number[];
  readonly val: number[];
  readonly W: number;
}

const MAX_ITEMS = 4;
const MAX_CAP = 8;

/** Random items with different weights (sometimes the light 4, 3, 2, 1 set) and a capacity. */
function randomSack(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_ITEMS);
  const pool = rand() < 0.2 ? [4, 3, 2, 1] : Array.from({ length: 10 }, (_, i) => i + 1).sort(() => rand() - 0.5);
  const wt = pool.slice(0, n);
  return { wt: wt.join(', '), val: wt.map(() => randInt(rand, 1, 30)).join(', '), W: S(randInt(rand, 1, MAX_CAP)) };
}

const sackHeader = N(
  1,
  'Declares solve, which takes the weights, the values and the capacity W.',
  'The best value depends on what each item weighs, what it is worth and how much fits.',
  'The input object is destructured so the three can be used by name.',
  'Two parallel arrays keep the input close to how the problem is stated.',
  'Knapsack DP where every item may be packed any number of times.',
);

const sackKnap = ({ wt, val, W }: Sack): Knap => ({
  fn: 'best',
  arg: 'cap',
  unit: 'item',
  meaning: 'the most value that fits in capacity cap using items 0 to i, each as often as wanted',
  n: wt.length,
  start: W,
  rows: wt.map((w, i) => `i = ${S(i)} (w ${S(w)}, v ${S(at(val, i))})`),
  w: (i) => at(wt, i),
  item: (i) => `item ${S(i)} (weight ${S(at(wt, i))})`,
  base(cap) {
    const w0 = at(wt, 0);
    const v0 = at(val, 0);
    const k = Math.floor(cap / w0);
    return [k * v0, `Only item 0 (weight ${S(w0)}, value ${S(v0)}) is left: ${S(k)} of it fit in ${S(cap)}, worth ${S(k * v0)}.`];
  },
  take(i, cap, so, sub) {
    const v = at(val, i);
    const most = Math.max(so, v + sub);
    return [most, `Packing one more item ${S(i)}: ${S(v)} + best(${S(i)}, ${S(cap - at(wt, i))}) = ${S(v + sub)}; most = max(${S(so)}, ${S(v + sub)}) = ${S(most)}.`];
  },
  finish: (out) => ({ value: out, steps: [[0, `best(${S(wt.length - 1)}, ${S(W)}) = ${S(out)}: the most value with every item allowed.`]] }),
});

const sackBase = (line: number): LineNote[] => [
  N(line, 'Checks whether only the first item is left to pack.', 'With a single item the best is worked out directly, so the recursion stops.', 'i === 0 means items 1 and later have all been ruled out.', 'Stopping at i < 0 instead needs one more level of calls.', 'The base case of a take-or-skip recursion over items.'),
  N(line + 1, 'Packs as many copies of the first item as fit and returns their value.', 'Values are positive, so filling the room with item 0 is best when nothing else is allowed.', 'Math.floor(cap / wt[0]) copies, each worth val[0].', 'Recursing one copy at a time gives the same number with many more calls.', 'Closed-form base cases of unbounded knapsack.'),
];

const sackSkip = (line: number): LineNote =>
  N(line, 'Prices never packing item i again.', 'Every packing either has no more of item i or at least one more; this is the first kind.', 'One recursive call with i − 1 and the same capacity.', 'Working out the skip first gives the next lines something to compare against.', 'Take-or-skip recursions where items can be reused.');
const sackFits = (line: number): LineNote =>
  N(line, 'Checks whether item i still fits into the room left.', 'An item heavier than cap would break the weight limit.', 'A plain comparison of wt[i] with cap.', 'Letting cap go negative and returning −Infinity there works too, with more calls.', 'Guarding a choice that is only sometimes possible.');
const sackTake = (line: number): LineNote =>
  N(line, 'Prices packing one more item i and keeps the larger value.', 'One copy earns val[i] and leaves cap − wt[i] to fill, still allowed to use item i.', 'Calls best(i, cap − wt[i]) — i stays the same — adds val[i], and takes Math.max.', 'Staying on i (not moving to i − 1) is the one difference from the 0/1 knapsack.', 'Unbounded knapsack transitions.');

export const unboundedKnapsack: AlgorithmDef<Sack, number> = {
  id: 'unbounded-knapsack',
  title: 'Unbounded knapsack: most value, items reusable',
  source: credit(744, 'Unbounded knapsack', 452, 'unbounded-knapsack'),
  family: 'dp',
  catalogueIds: ['t0744'],
  fields: [
    { name: 'wt', label: 'Weights', hint: '1 to 4 different whole numbers from 1 to 10, commas between.' },
    { name: 'val', label: 'Values', hint: 'One value per weight, whole numbers from 1 to 30.' },
    { name: 'W', label: 'Capacity W', hint: 'A whole number from 1 to 8.' },
  ],
  limits: '1 to 4 items with different weights from 1 to 10, values from 1 to 30, and a capacity from 1 to 8. (The original allows up to 500 items, repeated weights and capacities up to 1,000; Odyssey asks for different weights and stops at capacity 8 because the plain recursion makes up to 116 calls — for weights 4, 3, 2, 1 — and repeated light weights would push it past 380.)',
  parse(raw) {
    const w = intList(raw['wt'], 'wt', { min: 1, max: MAX_ITEMS, lo: 1, hi: 10 });
    if (!w.ok) return w;
    if (new Set(w.input).size !== w.input.length) return err('wt', 'Give each item a different weight — of two items with the same weight, only the more valuable one would ever be packed.');
    const v = intList(raw['val'], 'val', { min: 1, max: MAX_ITEMS, lo: 1, hi: 30 });
    if (!v.ok) return v;
    if (v.input.length !== w.input.length) return err('val', `Give exactly one value per weight: ${S(w.input.length)} weight(s) but ${S(v.input.length)} value(s).`);
    const c = intValue(raw['W'], 'W', 1, MAX_CAP);
    return c.ok ? { ok: true, input: { wt: w.input, val: v.input, W: c.input } } : c;
  },
  optimalName: 'One row over capacities, one item at a time',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion: skip the item or pack it again',
      idea: 'best(i, cap) is the most value from items 0..i in capacity cap. Either item i is never packed again (move to i − 1) or one more copy is packed (cap shrinks, i stays). Correct, but the same pairs are reached along many paths: 116 calls for weights 4, 3, 2, 1 and capacity 8.',
      listing: `function solve({ wt, val, W }) {
  const best = (i, cap) => {
    if (i === 0) {
      return Math.floor(cap / wt[0]) * val[0];
    }
    let most = best(i - 1, cap);
    if (wt[i] <= cap) {
      most = Math.max(most, val[i] + best(i, cap - wt[i]));
    }
    return most;
  };
  return best(wt.length - 1, W);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: [
        sackHeader,
        N(2, 'Defines best(i, cap): the most value from items 0 to i that fits in cap.', 'Limiting the items to a prefix lets every choice shrink the problem.', 'An arrow function of two numbers that calls itself by name.', 'best(cap) alone, trying every item each time, also works for this problem.', 'Recursion whose state is an item index plus the room left.'),
        ...sackBase(3),
        sackSkip(6),
        sackFits(7),
        sackTake(8),
        N(10, 'Returns the most value for this (i, cap).', 'The caller compares it with its own other option.', 'A plain return of the running maximum.', 'Nothing is stored, so the same pair will be solved again later.', 'The end of a recursive call that combines its options.'),
        N(12, 'Asks for the whole problem: every item allowed, the full capacity.', 'i = n − 1 means no item has been ruled out yet.', 'One call; the helper makes every other call it needs.', 'Starting with i = 0 and moving up works the same with the items read in reverse.', 'Kicking off a top-down recursion from the full problem.'),
      ],
      complexity: { time: 'O(2^W)', space: 'O(W)', reason: 'Each call can make two more and the same pairs are re-solved, so calls grow exponentially (116 for weights 4, 3, 2, 1 and capacity 8); the stack is up to W + n deep.' },
      run: (input, t) => knapBrute(sackKnap(input), t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion, with best(i, cap) stored in an n × (W + 1) table the first time it is found. Each pair is worked out once with two look-ups, so the work is O(n·W), and the table takes the same memory.',
      listing: `function solve({ wt, val, W }) {
  const memo = wt.map(() => new Array(W + 1).fill(-1));
  const best = (i, cap) => {
    if (i === 0) {
      return Math.floor(cap / wt[0]) * val[0];
    }
    if (memo[i][cap] !== -1) {
      return memo[i][cap];
    }
    let most = best(i - 1, cap);
    if (wt[i] <= cap) {
      most = Math.max(most, val[i] + best(i, cap - wt[i]));
    }
    memo[i][cap] = most;
    return most;
  };
  return best(wt.length - 1, W);
}`,
      syntaxLines: [6, 9, 13, 16, 18],
      notes: [
        sackHeader,
        N(2, 'Creates the memo: one row per item, one slot per capacity 0 to W, all −1.', 'Each (i, cap) pair has one answer, so it only needs computing once.', 'wt.map builds a fresh row of W + 1 slots for every item.', 'Array(n).fill(row) would share one row between all items — a classic bug.', 'Memoisation over a two-part state.'),
        memoDefine(3, 'best(i, cap)'),
        ...sackBase(4),
        memoLook(7),
        memoHit(8),
        sackSkip(10),
        sackFits(11),
        sackTake(12),
        memoStore(14),
        memoRet(15),
        N(17, 'Asks for the whole problem: every item allowed, the full capacity.', 'i = n − 1 means no item has been ruled out yet.', 'One call; the helper fills the memo on the way.', 'A loop over capacities (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
      ].sort(byLine),
      complexity: { time: 'O(n·W)', space: 'O(n·W)', reason: 'There are n × (W + 1) pairs, each solved once with two look-ups; the memo holds all of them and the stack is up to W + n deep.' },
      run: (input, t) => knapMemo(sackKnap(input), t),
    },
  ],
  listing: `function solve({ wt, val, W }) {
  const dp = new Array(W + 1).fill(0);
  for (let i = 0; i < wt.length; i++) {
    for (let cap = wt[i]; cap <= W; cap++) {
      dp[cap] = Math.max(dp[cap], dp[cap - wt[i]] + val[i]);
    }
  }
  return dp[W];
}`,
  syntaxLines: [6, 7, 9],
  notes: [
    sackHeader,
    N(2, 'Creates one row: dp[cap] will be the most value that fits in cap.', 'The memo’s rows only read the row above and their own row, so one row can play every row in turn.', 'W + 1 slots, all 0 — an empty sack is worth nothing.', 'Keeping the full n × (W + 1) table works too but holds rows never read again.', 'Space-saving tabulation of unbounded knapsack.'),
    N(3, 'Lets the items in one at a time.', 'After item i is processed, dp holds the answers for items 0 to i.', 'A counting loop over the item indexes.', 'For this problem the loops may also be swapped, since only the best value is asked for.', 'Item-by-item tabulation where each item may be reused.'),
    N(4, 'Visits every capacity from wt[i] up to W, lowest first.', 'Going upwards means dp[cap − wt[i]] may already contain item i, which is how it gets packed again.', 'Capacities below wt[i] cannot hold item i, so the loop starts there.', 'Going downwards instead would pack each item at most once — the 0/1 knapsack.', 'Unbounded knapsack: inner loop in increasing order.'),
    N(5, 'Keeps the better of "no more item i" and "one more item i".', 'dp[cap] still holds the value without another item i; dp[cap − wt[i]] + val[i] packs one more.', 'Math.max of the two, written back into the row.', 'This is best(i, cap) = max(best(i − 1, cap), val[i] + best(i, cap − wt[i])) folded into one row.', 'Maximum-value recurrences with reusable items.'),
    N(8, 'Returns the most value that fits in the full capacity.', 'After the last item, dp holds the answers with every item allowed.', 'Reads the last slot of the row.', 'Nothing else is left to compute.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n·W)', space: 'O(W)', reason: 'Each of the n items sweeps the capacities once with constant work per slot, and only one row of W + 1 values is kept.' },
  run({ wt, val, W }, t) {
    const dp: Cell[] = new Array<Cell>(W + 1).fill(0);
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'best value', cur, deps);
    t.emit('init', 2, `dp has ${S(W + 1)} slots for capacities 0 to ${S(W)}, all 0: an empty sack is worth nothing.`, pic(null), [['W', W]]);
    for (let i = 0; ; i++) {
      const ok = i < wt.length;
      t.emit('item', 3, ok ? `Item ${S(i)} (weight ${S(at(wt, i))}, value ${S(at(val, i))}): let every capacity pack it.` : 'Every item has been let in, so the row is final.', pic(null), [['i', i]]);
      if (!ok) break;
      const w = at(wt, i);
      const v = at(val, i);
      t.emit('loop', 4, w <= W ? `cap runs from ${S(w)} up to ${S(W)}, lowest first, so item ${S(i)} can be packed again on top of itself.` : `Item ${S(i)} weighs ${S(w)}, more than ${S(W)}, so no capacity can hold it.`, pic(null), [['w', w]]);
      for (let cap = w; cap <= W; cap++) {
        const before = dp[cap] ?? 0;
        const via = (dp[cap - w] ?? 0) + v;
        dp[cap] = Math.max(before, via);
        t.emit('update', 5, `dp[${S(cap)}] = max(${S(before)}, dp[${S(cap - w)}] + ${S(v)} = ${S(via)}) = ${S(Math.max(before, via))}.`, pic(cap, [cap - w]), [['cap', cap], ['dp[cap]', Math.max(before, via)]]);
      }
    }
    const out = dp[W] ?? 0;
    t.emit('done', 8, `The most value that fits in capacity ${S(W)} is ${S(out)}.`, pic(W), [['answer', out]]);
    return out;
  },
  oracle({ wt, val, W }) {
    // Choose how many copies of each item to pack, item by item, and keep the best total that fits.
    const pick = (k: number, room: number): number => {
      if (k === wt.length) return 0;
      let most = 0;
      for (let m = 0; m * at(wt, k) <= room; m++) most = Math.max(most, m * at(val, k) + pick(k + 1, room - m * at(wt, k)));
      return most;
    };
    return pick(0, W);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'There are n kinds of item; an item of kind i weighs wt[i] and is worth val[i], and there are as many copies of each kind as you like. Pack a sack that can carry a total weight of at most W. What is the largest total value you can pack?',
    inputFormat: 'A list of 1 to 4 different weights from 1 to 10, a list of the same length of values from 1 to 30, and a capacity W from 1 to 8.',
    outputFormat: 'One whole number: the largest total value whose total weight is at most W (0 if nothing fits).',
    intuition: 'It is the 0/1 knapsack with one change. For the last item kind, every packing either uses no more of it or at least one more — and after packing one copy, the same kind is still available. So the "take" branch stays on item i instead of moving to i − 1.',
    bruteForce: 'Recursion over (item index, capacity left) that tries "skip this kind" and "pack one more": correct, but it re-solves the same pairs, so the calls grow exponentially.',
    optimal: 'Keep one row dp over capacities 0..W, all 0, and for each item sweep cap upwards from wt[i]: dp[cap] = max(dp[cap], dp[cap − wt[i]] + val[i]). O(n·W) time, O(W) memory.',
    edgeCases: ['Every item is heavier than W: nothing fits and the answer is 0.', 'A single item kind: pack ⌊W / wt⌋ copies.', 'A light, cheap item packed many times can beat a heavy, valuable one.'],
    mistakes: ['Moving to i − 1 after packing an item, which turns it into the 0/1 knapsack.', 'Sweeping capacities downwards in the one-row version, which also gives the 0/1 answer.', 'Picking items greedily by value per weight, which can leave unusable room.'],
    hints: ['What is the only difference from the 0/1 knapsack, and which index does it change?', 'If you pack one copy of item i, which items may the rest of the sack still use?', 'In the one-row version, which direction lets an item be reused?'],
    interview: 'Write the 0/1 recurrence first, then change "take" to stay on i, and explain why. Walk recursion → memo → one row with the inner loop going upwards, and point out that rod cutting and coin problems are the same shape.',
  },
  examples: [
    { name: 'Same item twice', raw: { wt: '3, 4, 5', val: '8, 12, 13', W: '8' }, why: 'Two copies of the weight-4 item fill the sack exactly for 24; 3 + 5 gives only 21.' },
    { name: 'Light item four times', raw: { wt: '5, 1, 2, 4', val: '11, 1, 5, 9', W: '8' }, why: 'Four copies of the weight-2 item give 20, more than 4 + 4 (18). Room 4 is left both after one weight-4 item and after two weight-2 items, so the memo answers best(1, 4) the second time.' },
    { name: 'Nothing fits', raw: { wt: '6, 9', val: '20, 30', W: '5' }, why: 'Both items are heavier than 5, so the sack stays empty: 0.' },
    { name: 'One item kind', raw: { wt: '2', val: '7', W: '7' }, why: 'Three copies fit (weight 6) for 21; the recursion stops at its base case at once.' },
  ],
  generate: (rand) => randomSack(rand),
};

// ───────────────────────────── 453 Rod cutting ─────────────────────────────

interface Rod {
  readonly price: number[];
}

const MAX_ROD = 8;

/** Random prices, sometimes rising steeply (no cut is best) or flat (all length-1 pieces). */
function randomRod(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_ROD);
  const shape = rand();
  const price = Array.from({ length: n }, (_, i) => (shape < 0.15 ? Math.min(40, (i + 1) * (i + 2)) : shape < 0.25 ? 4 : randInt(rand, 1, 40)));
  return { price: price.join(', ') };
}

const rodHeader = N(
  1,
  'Declares solve, which takes the price list; price[k] is what a piece of length k + 1 sells for.',
  'The rod is as long as the list, so the prices alone decide the best total.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; the rod length is read from the list.',
  'Unbounded knapsack where the item weights are the lengths 1 to n.',
);

const rodKnap = ({ price }: Rod): Knap => ({
  fn: 'best',
  arg: 'len',
  unit: 'piece length',
  meaning: 'the most money from a rod of length len cut into pieces of length 1 to i + 1',
  n: price.length,
  start: price.length,
  rows: price.map((p, i) => `length ${S(i + 1)} (price ${S(p)})`),
  w: (i) => i + 1,
  item: (i) => `a piece of length ${S(i + 1)}`,
  base(len) {
    const p0 = at(price, 0);
    return [len * p0, `Only length-1 pieces are left: ${S(len)} of them sell for ${S(len)} × ${S(p0)} = ${S(len * p0)}.`];
  },
  take(i, len, so, sub) {
    const p = at(price, i);
    const most = Math.max(so, p + sub);
    return [most, `Cutting one more piece of length ${S(i + 1)}: ${S(p)} + best(${S(i)}, ${S(len - i - 1)}) = ${S(p + sub)}; most = max(${S(so)}, ${S(p + sub)}) = ${S(most)}.`];
  },
  finish: (out) => ({ value: out, steps: [[0, `best(${S(price.length - 1)}, ${S(price.length)}) = ${S(out)}: the most money with every piece length allowed.`]] }),
});

const rodBase = (line: number): LineNote[] => [
  N(line, 'Checks whether only pieces of length 1 are left.', 'With one piece length the best is worked out directly, so the recursion stops.', 'i === 0 means lengths 2 and up have all been ruled out.', 'Stopping at i < 0 instead needs one more level of calls.', 'The base case of a take-or-skip recursion over items.'),
  N(line + 1, 'Cuts the whole rod into length-1 pieces and returns their price.', 'A rod of length len makes exactly len pieces of length 1.', 'len copies, each worth price[0].', 'Recursing one piece at a time gives the same number with many more calls.', 'Closed-form base cases of unbounded knapsack.'),
];

const rodSkip = (line: number): LineNote =>
  N(line, 'Prices never cutting another piece of length i + 1.', 'Every way to cut either has no more pieces of this length or at least one more.', 'One recursive call with i − 1 and the same length.', 'Working out the skip first gives the next lines something to compare against.', 'Take-or-skip recursions where items can be reused.');
const rodFits = (line: number): LineNote =>
  N(line, 'Checks whether a piece of length i + 1 fits in what is left of the rod.', 'A piece longer than the rod cannot be cut from it.', 'The piece length is the index plus 1, compared with len.', 'Keeping a separate list of lengths would also work but just repeats 1, 2, 3, ….', 'Guarding a choice that is only sometimes possible.');
const rodTake = (line: number): LineNote =>
  N(line, 'Prices cutting one more piece of length i + 1 and keeps the larger total.', 'The piece sells for price[i] and leaves len − (i + 1) to cut, still allowed to use this length.', 'Calls best(i, len − (i + 1)) — i stays the same — adds price[i], and takes Math.max.', 'Staying on i is what allows several pieces of the same length.', 'Unbounded knapsack transitions.');

export const rodCutting: AlgorithmDef<Rod, number> = {
  id: 'rod-cutting',
  title: 'Rod cutting: most money from one rod',
  source: credit(135, 'Rod cutting problem', 453, 'rod-cutting-problem'),
  family: 'dp',
  catalogueIds: ['t0135'],
  fields: [{ name: 'price', label: 'Prices', hint: 'Price of a piece of length 1, 2, 3, …: 1 to 8 whole numbers from 1 to 40. The rod is as long as the list.' }],
  limits: 'A rod of length 1 to 8 (one price per length), each price from 1 to 40. (The original allows rods up to length 1,000 and prices up to 100,000; Odyssey stops at length 8 because the plain recursion makes 76 calls there and 104 at length 9, and the memo trace grows with the square of the length.)',
  parse(raw) {
    const p = intList(raw['price'], 'price', { min: 1, max: MAX_ROD, lo: 1, hi: 40 });
    return p.ok ? { ok: true, input: { price: p.input } } : p;
  },
  optimalName: 'One row over rod lengths, one piece length at a time',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion: skip the piece length or cut it again',
      idea: 'best(i, len) is the most money from a rod of length len using pieces of length 1 to i + 1. Either no more pieces of length i + 1 are cut (move to i − 1) or one more is (len shrinks, i stays). Correct, but the same pairs are reached along many paths: 76 calls for a rod of length 8.',
      listing: `function solve({ price }) {
  const best = (i, len) => {
    if (i === 0) {
      return len * price[0];
    }
    let most = best(i - 1, len);
    if (i + 1 <= len) {
      most = Math.max(most, price[i] + best(i, len - (i + 1)));
    }
    return most;
  };
  return best(price.length - 1, price.length);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: [
        rodHeader,
        N(2, 'Defines best(i, len): the most money from length len using pieces of length 1 to i + 1.', 'Limiting the piece lengths to a prefix lets every choice shrink the problem.', 'An arrow function of two numbers that calls itself by name.', 'best(len) alone, trying every first cut, is the other well-known recursion.', 'Recursion whose state is an item index plus the room left.'),
        ...rodBase(3),
        rodSkip(6),
        rodFits(7),
        rodTake(8),
        N(10, 'Returns the most money for this (i, len).', 'The caller compares it with its own other option.', 'A plain return of the running maximum.', 'Nothing is stored, so the same pair will be solved again later.', 'The end of a recursive call that combines its options.'),
        N(12, 'Asks for the whole rod with every piece length allowed.', 'The rod is as long as the price list, and i = n − 1 allows lengths up to n.', 'One call; the helper makes every other call it needs.', 'Starting with i = 0 and moving up works the same with the lengths read in reverse.', 'Kicking off a top-down recursion from the full problem.'),
      ],
      complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Each call can make two more and the same pairs are re-solved, so calls grow exponentially (76 for length 8, 144 for length 10); the stack is up to 2n deep.' },
      run: (input, t) => knapBrute(rodKnap(input), t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion, with best(i, len) stored in an n × (n + 1) table the first time it is found. Each pair is worked out once with two look-ups, so the work is O(n²), and the table takes the same memory.',
      listing: `function solve({ price }) {
  const memo = price.map(() => new Array(price.length + 1).fill(-1));
  const best = (i, len) => {
    if (i === 0) {
      return len * price[0];
    }
    if (memo[i][len] !== -1) {
      return memo[i][len];
    }
    let most = best(i - 1, len);
    if (i + 1 <= len) {
      most = Math.max(most, price[i] + best(i, len - (i + 1)));
    }
    memo[i][len] = most;
    return most;
  };
  return best(price.length - 1, price.length);
}`,
      syntaxLines: [6, 9, 13, 16, 18],
      notes: [
        rodHeader,
        N(2, 'Creates the memo: one row per piece length, one slot per rod length 0 to n, all −1.', 'Each (i, len) pair has one answer, so it only needs computing once.', 'price.map builds a fresh row of n + 1 slots for every piece length.', 'Array(n).fill(row) would share one row between all piece lengths — a classic bug.', 'Memoisation over a two-part state.'),
        memoDefine(3, 'best(i, len)'),
        ...rodBase(4),
        memoLook(7),
        memoHit(8),
        rodSkip(10),
        rodFits(11),
        rodTake(12),
        memoStore(14),
        memoRet(15),
        N(17, 'Asks for the whole rod with every piece length allowed.', 'The rod is as long as the price list, and i = n − 1 allows lengths up to n.', 'One call; the helper fills the memo on the way.', 'A loop over rod lengths (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised top-down recursion.'),
      ].sort(byLine),
      complexity: { time: 'O(n²)', space: 'O(n²)', reason: 'There are n × (n + 1) pairs, each solved once with two look-ups; the memo holds all of them and the stack is up to 2n deep.' },
      run: (input, t) => knapMemo(rodKnap(input), t),
    },
  ],
  listing: `function solve({ price }) {
  const n = price.length;
  const dp = new Array(n + 1).fill(0);
  for (let len = 1; len <= n; len++) {
    for (let cap = len; cap <= n; cap++) {
      dp[cap] = Math.max(dp[cap], dp[cap - len] + price[len - 1]);
    }
  }
  return dp[n];
}`,
  syntaxLines: [7, 8, 10],
  notes: [
    rodHeader,
    N(2, 'Reads the rod length from the price list.', 'There is one price per piece length 1 to n, and the rod itself has length n.', 'price.length, named n for the loops below.', 'Passing n separately would allow a mismatch with the list.', 'Naming the size of the problem once.'),
    N(3, 'Creates one row: dp[cap] will be the most money from a rod of length cap.', 'The memo’s rows only read the row above and their own row, so one row can play every row in turn.', 'n + 1 slots, all 0 — a rod of length 0 earns nothing.', 'Keeping the full n × (n + 1) table works too but holds rows never read again.', 'Space-saving tabulation of unbounded knapsack.'),
    N(4, 'Lets the piece lengths in one at a time, 1 to n.', 'After length len is processed, dp holds the answers for pieces of length 1 to len.', 'A counting loop starting at 1, the shortest piece.', 'Swapping the loops (best first cut for each rod length) gives the same answers here.', 'Item-by-item tabulation where each item may be reused.'),
    N(5, 'Visits every rod length cap from len up to n, shortest first.', 'Going upwards means dp[cap − len] may already contain a piece of this length, so it can be cut again.', 'Rods shorter than len cannot give a piece of length len, so the loop starts there.', 'Going downwards instead would allow each piece length only once.', 'Unbounded knapsack: inner loop in increasing order.'),
    N(6, 'Keeps the better of "no more pieces of length len" and "one more".', 'dp[cap] still holds the best without another such piece; dp[cap − len] + price[len − 1] cuts one more.', 'Math.max of the two, written back into the row; price[len − 1] because lengths start at 1.', 'This is best(i, len) = max(best(i − 1, len), price[i] + best(i, len − (i + 1))) folded into one row.', 'Maximum-value recurrences with reusable items.'),
    N(9, 'Returns the most money from the whole rod.', 'After the last piece length, dp[n] has tried every way to cut a rod of length n.', 'Reads the last slot of the row.', 'Nothing else is left to compute.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n piece lengths sweeps at most n rod lengths with constant work, and only one row of n + 1 values is kept.' },
  run({ price }, t) {
    const n = price.length;
    t.emit('n', 2, `The rod has length ${S(n)}: one price for each piece length 1 to ${S(n)}.`, rowPic(price, 'price', null), [['n', n]]);
    const dp: Cell[] = new Array<Cell>(n + 1).fill(0);
    const top = ['', ...price.map(S)];
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'best money', cur, deps, top, 'price of this length');
    t.emit('init', 3, `dp has ${S(n + 1)} slots for rod lengths 0 to ${S(n)}, all 0: a rod of length 0 earns nothing.`, pic(null), [['n', n]]);
    for (let len = 1; ; len++) {
      const ok = len <= n;
      t.emit('len', 4, ok ? `Piece length ${S(len)} (price ${S(at(price, len - 1))}): let every rod length use it.` : 'Every piece length has been let in, so the row is final.', pic(null), [['len', len]]);
      if (!ok) break;
      const p = at(price, len - 1);
      t.emit('loop', 5, `cap runs from ${S(len)} up to ${S(n)}, shortest first, so pieces of length ${S(len)} can be cut again.`, pic(null), [['len', len]]);
      for (let cap = len; cap <= n; cap++) {
        const before = dp[cap] ?? 0;
        const via = (dp[cap - len] ?? 0) + p;
        dp[cap] = Math.max(before, via);
        t.emit('update', 6, `dp[${S(cap)}] = max(${S(before)}, dp[${S(cap - len)}] + ${S(p)} = ${S(via)}) = ${S(Math.max(before, via))}.`, pic(cap, [cap - len]), [['cap', cap], ['dp[cap]', Math.max(before, via)]]);
      }
    }
    const out = dp[n] ?? 0;
    t.emit('done', 9, `The most money from a rod of length ${S(n)} is ${S(out)}.`, pic(n), [['answer', out]]);
    return out;
  },
  oracle({ price }) {
    // Try every set of cut points: bit k set means "cut after unit k + 1". Sum the pieces' prices.
    const n = price.length;
    let best = 0;
    for (let mask = 0; mask < 1 << (n - 1); mask++) {
      let total = 0;
      let run = 1;
      for (let k = 0; k < n - 1; k++) {
        if ((mask >> k) & 1) {
          total += at(price, run - 1);
          run = 1;
        } else run++;
      }
      best = Math.max(best, total + at(price, run - 1));
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A rod of length n can be cut into pieces of whole-number lengths, and a piece of length k sells for price[k − 1]. Cutting is free and not cutting at all is allowed. What is the most money the rod can be sold for?',
    inputFormat: 'A list of 1 to 8 whole numbers from 1 to 40: the prices of pieces of length 1, 2, 3, …. The rod is as long as the list.',
    outputFormat: 'One whole number: the most money from cutting and selling the rod.',
    intuition: 'Piece lengths 1 to n are items with weight = length and value = price, the rod is a sack of capacity n, and any length can be cut many times. That is exactly the unbounded knapsack, so the same skip-or-take-again recursion applies.',
    bruteForce: 'Recursion over (piece length index, rod left) that tries "no more of this length" and "cut one more": correct, but the same pairs are re-solved, so the calls grow exponentially (76 for length 8).',
    optimal: 'Keep one row dp over rod lengths 0..n, all 0, and for each piece length len sweep cap upwards: dp[cap] = max(dp[cap], dp[cap − len] + price[len − 1]). O(n²) time, O(n) memory.',
    edgeCases: ['A rod of length 1: it can only be sold whole, for price[0].', 'Steeply rising prices: not cutting at all is best.', 'Flat prices: cutting everything into length-1 pieces is best.'],
    mistakes: ['Reading price[len] instead of price[len − 1], which is off by one because lengths start at 1.', 'Allowing each piece length only once (moving to i − 1 after a cut).', 'Choosing the piece with the best price per unit greedily, which can leave a leftover that sells badly.'],
    hints: ['If each piece length were an item, what would its weight and value be?', 'After cutting one piece of length 3, may you cut another piece of length 3?', 'What is the capacity of the "sack" here?'],
    interview: 'Map it to unbounded knapsack (weight = length, value = price, capacity = n) and reuse that recurrence. Mention the other classic view, best(len) = max over the first piece, which gives the same O(n²) table.',
  },
  examples: [
    { name: 'Three equal pieces', raw: { price: '3, 7, 10, 13, 14, 19' }, why: 'Three pieces of length 2 sell for 7 × 3 = 21, more than 19 for the whole rod or 20 for 3 + 3. A leftover of 0 is reached both after one length-6 cut and after two length-3 cuts, so the memo answers best(1, 0) twice.' },
    { name: 'Do not cut', raw: { price: '1, 3, 9' }, why: 'The whole rod sells for 9; 2 + 1 gives 4 and 1 + 1 + 1 gives 3.' },
    { name: 'All single pieces', raw: { price: '4, 5, 6, 7' }, why: 'Four pieces of length 1 earn 16, more than any longer piece.' },
    { name: 'Length one', raw: { price: '9' }, why: 'There is nothing to cut: the rod sells whole for 9.' },
  ],
  generate: (rand) => randomRod(rand),
};

// ───────────────────────────── 454 Longest increasing subsequence ─────────────────────────────

interface Seq {
  readonly nums: number[];
}

const MAX_SEQ = 6;

/** Random values from −50 to 50, sometimes already increasing (the worst case), falling or repeated. */
function randomSeq(rand: () => number): Record<string, string> {
  const n = randInt(rand, 1, MAX_SEQ);
  const shape = rand();
  let a = Array.from({ length: n }, () => randInt(rand, -50, 50));
  if (shape < 0.15) a = a.sort((x, y) => x - y);
  else if (shape < 0.25) a = a.sort((x, y) => y - x);
  else if (shape < 0.35) a = a.map((x) => Math.round(x / 25) * 25);
  return { nums: a.join(', ') };
}

const lisHeader = N(
  1,
  'Declares solve, which takes the list of numbers.',
  'The longest increasing subsequence depends only on the values in their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'DP over a sequence where each answer looks at every earlier position.',
);

/** The numbers on top and the tails list underneath; `lo`..`hi − 1` are the slots still searched. */
function tailsPic(nums: ReadonlyArray<number>, k: number | null, tails: ReadonlyArray<number>, cur: number | null, lo = 0, hi = 0): Viz {
  const width = nums.length;
  const tailCells = Array.from({ length: width }, (_, j) => (j < tails.length ? S(tails[j]) : ''));
  const deps: Pos[] = [];
  for (let j = lo; j < hi; j++) if (j !== cur) deps.push([1, j]);
  return gridViz([nums.map(S), tailCells], {
    rowLabels: ['nums', 'tails'],
    colLabels: nums.map((_, j) => S(j)),
    tones: [
      nums.map((_, j): Tone => (j === k ? 'on' : k !== null && j < k ? 'off' : 'plain')),
      tailCells.map((_, j): Tone => (j === cur ? 'on' : j < tails.length ? 'done' : 'muted')),
    ],
    current: cur !== null ? [1, cur] : k !== null ? [0, k] : null,
    deps,
    depsLabel: 'tails slots still in the search range',
  });
}

const lisBrute: Approach<Seq, number> = {
  key: 'brute',
  name: 'Plain recursion: longest run ending at each index',
  idea: 'end(i) is the longest strictly increasing subsequence that ends at nums[i]: 1, or one more than end(j) for any earlier j with a smaller value. The answer is the largest end(i). Correct, but end(j) is recomputed by every later index that calls it: an increasing list of 6 makes 63 calls, doubling with each extra number.',
  listing: `function solve({ nums }) {
  const end = (i) => {
    let best = 1;
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) {
        best = Math.max(best, end(j) + 1);
      }
    }
    return best;
  };
  let answer = 0;
  for (let i = 0; i < nums.length; i++) {
    answer = Math.max(answer, end(i));
  }
  return answer;
}`,
  syntaxLines: [7, 8, 10, 14, 16],
  notes: [
    lisHeader,
    N(2, 'Defines end(i): the longest strictly increasing subsequence that ends exactly at nums[i].', 'Fixing the last element makes the question small: only earlier, smaller values can come before it.', 'An arrow function of one index that calls itself by name.', 'The take-or-skip recursion over (index, previous index) is the other common brute force.', 'Recursion on "the answer that ends here".'),
    N(3, 'Starts end(i) at 1.', 'nums[i] on its own is already an increasing subsequence of length 1.', 'A let that the loop below may raise.', 'Starting at 0 would make a lone element count for nothing.', 'Seeding a running maximum with the smallest real answer.'),
    N(4, 'Tries every earlier index j as the element just before nums[i].', 'Any earlier position might hold the previous element of the best subsequence.', 'A counting loop from 0 up to i − 1; for i = 0 it does not run.', 'Looking only at j = i − 1 would miss subsequences that skip elements.', 'Trying every predecessor in a sequence DP.'),
    N(5, 'Checks that nums[j] is strictly smaller than nums[i].', 'The subsequence must strictly increase, so equal values cannot follow each other.', 'A strict < comparison.', 'Using <= would count non-decreasing subsequences, a different question.', 'Filtering predecessors by an ordering rule.'),
    N(6, 'Extends the best run ending at j by nums[i] and keeps the longest.', 'Any increasing subsequence ending at j stays increasing with nums[i] added.', 'Recursively finds end(j), adds 1, and takes Math.max with best.', 'This recursive call repeats work that other indexes already did — the reason for the table.', 'Longest-chain recurrences.'),
    N(9, 'Returns the longest run ending at i.', 'The caller compares it with its own other options.', 'A plain return of the running maximum.', 'Nothing is stored, so end(i) will be recomputed by every later caller.', 'The end of a recursive call that combines its options.'),
    N(11, 'Starts the overall answer at 0.', 'The longest subsequence may end at any index, so they all have to be compared.', 'A let that the loop below raises.', 'Starting at 1 also works because the list is never empty.', 'Initialising a running maximum.'),
    N(12, 'Tries every index as the place the subsequence ends.', 'The best subsequence ends somewhere, but nobody knows where in advance.', 'A counting loop over all indexes.', 'Adding a sentinel larger than every value at the end would let one call do this.', 'Taking the best over several possible end states.'),
    N(13, 'Keeps the longest run found so far.', 'Only the overall maximum is asked for.', 'Math.max of answer and end(i).', 'Collecting every end(i) and taking the max at the end uses more memory.', 'Running maximum over candidate answers.'),
    N(15, 'Returns the length of the longest strictly increasing subsequence.', 'Every possible ending index has been compared.', 'A plain return of the running maximum.', 'Nothing else is left to compute.', 'The end of a maximum over choices.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'On an increasing list end(i) calls every earlier end(j), so it makes 2ⁱ calls and the whole run 2ⁿ − 1 (63 for 6 numbers); the stack is at most n deep.' },
  run({ nums }, t) {
    const n = nums.length;
    const calls = new CallTree();
    t.emit('define', 2, 'Define end(i): the length of the longest strictly increasing subsequence that ends at nums[i].', calls.pic(), [['n', n]]);
    const go = (i: number): number => {
      const v = at(nums, i);
      calls.enter(`end(${S(i)})`);
      let best = 1;
      t.emit('call', 3, `end(${S(i)}) is called for nums[${S(i)}] = ${S(v)}; on its own it is a subsequence of length 1.`, calls.pic(), [['i', i], ['best', 1], ['calls', calls.size]]);
      for (let j = 0; ; j++) {
        t.emit('loop', 4, j < i ? `j = ${S(j)}: could nums[${S(j)}] = ${S(at(nums, j))} come just before ${S(v)}?` : i === 0 ? 'Nothing comes before index 0, so there is no earlier value to try.' : `Every index before ${S(i)} has been tried.`, calls.pic(), [['i', i], ['j', j]]);
        if (j >= i) break;
        const u = at(nums, j);
        const ok = u < v;
        t.emit('cmp', 5, ok ? `${S(u)} < ${S(v)}, so a run ending at index ${S(j)} can be extended by ${S(v)}.` : `${S(u)} is not smaller than ${S(v)}, so it cannot come just before it.`, calls.pic(), [['nums[j]', u], ['nums[i]', v]]);
        if (ok) {
          const sub = go(j);
          const before = best;
          best = Math.max(best, sub + 1);
          t.emit('take', 6, `end(${S(j)}) + 1 = ${S(sub + 1)}; best = max(${S(before)}, ${S(sub + 1)}) = ${S(best)}.`, calls.pic(), [['best', best]]);
        }
      }
      calls.settle(S(best));
      t.emit('return', 9, `end(${S(i)}) returns ${S(best)}.`, calls.pic(), [['returns', best]]);
      calls.pop();
      return best;
    };
    let answer = 0;
    t.emit('init', 11, 'answer = 0 until some ending index has been tried.', calls.pic(), [['answer', 0]]);
    for (let i = 0; ; i++) {
      t.emit('outer', 12, i < n ? `Try every subsequence that ends at index ${S(i)}.` : 'Every ending index has been tried.', calls.pic(), [['i', i]]);
      if (i >= n) break;
      const e = go(i);
      const before = answer;
      answer = Math.max(answer, e);
      t.emit('best', 13, `end(${S(i)}) = ${S(e)}; answer = max(${S(before)}, ${S(e)}) = ${S(answer)}.`, calls.pic(), [['answer', answer]]);
    }
    calls.finish(S(answer));
    t.emit('answer', 15, `The longest strictly increasing subsequence has length ${S(answer)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', answer]]);
    return answer;
  },
};

const lisTable: Approach<Seq, number> = {
  key: 'better',
  name: 'Table of longest runs ending at each index',
  idea: 'The same end(i), worked out from left to right and stored in dp[i], so each value is computed once from the stored values before it. Every pair (j, i) is compared once: O(n²) time and O(n) memory.',
  listing: `function solve({ nums }) {
  const dp = new Array(nums.length).fill(1);
  for (let i = 1; i < nums.length; i++) {
    for (let j = 0; j < i; j++) {
      if (nums[j] < nums[i]) {
        dp[i] = Math.max(dp[i], dp[j] + 1);
      }
    }
  }
  return Math.max(...dp);
}`,
  syntaxLines: [7, 8, 9, 11],
  notes: [
    lisHeader,
    N(2, 'Creates the table: dp[i] will be the longest increasing run that ends at nums[i].', 'Every element alone is a run of length 1, so 1 is the right starting value everywhere.', 'n slots filled with 1.', 'Filling with 0 and adding 1 later works too but is easier to get wrong.', 'Bottom-up DP on "the answer that ends here".'),
    N(3, 'Visits every index from 1 to n − 1, left to right.', 'dp[i] reads only dp[j] for j < i, which are finished by then; dp[0] is already 1.', 'A counting loop starting at 1.', 'Going left to right is what lets the loop replace the recursion.', 'Bottom-up dynamic programming over a list.'),
    N(4, 'Tries every earlier index j as the element just before nums[i].', 'Any earlier position might hold the previous element of the best run.', 'A counting loop from 0 up to i − 1.', 'Looking only at j = i − 1 would miss runs that skip elements.', 'Trying every predecessor in a sequence DP.'),
    N(5, 'Checks that nums[j] is strictly smaller than nums[i].', 'The subsequence must strictly increase, so equal values cannot follow each other.', 'A strict < comparison.', 'Using <= would count non-decreasing subsequences, a different question.', 'Filtering predecessors by an ordering rule.'),
    N(6, 'Extends the run ending at j by nums[i] if that is longer.', 'dp[j] is final, so dp[j] + 1 is the exact length of that extension.', 'A table read and a Math.max, written back into dp[i].', 'Storing the j that won as well would let the subsequence itself be rebuilt.', 'Longest-chain recurrences.'),
    N(10, 'Returns the largest value in the table.', 'The longest subsequence can end at any index.', 'Math.max with the table spread into its arguments.', 'Tracking the maximum inside the loop saves the final pass.', 'Taking the best over all end states.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Every pair j < i is compared once — about n² / 2 comparisons — and the table holds one number per element.' },
  run({ nums }, t) {
    const n = nums.length;
    const dp: Cell[] = new Array<Cell>(n).fill(1);
    const top = nums.map(S);
    const pic = (cur: number | null, deps: number[] = []) => rowPic(dp, 'dp', cur, deps, top, 'nums');
    t.emit('init', 2, `dp has ${S(n)} slot(s), all 1: every element on its own is an increasing run of length 1.`, pic(null), [['n', n]]);
    for (let i = 1; ; i++) {
      t.emit('outer', 3, i < n ? `Index ${S(i)} (value ${S(at(nums, i))}): find the longest run that ends here.` : 'Every index has its longest run, so the table is final.', pic(i < n ? i : null), [['i', i]]);
      if (i >= n) break;
      const v = at(nums, i);
      for (let j = 0; ; j++) {
        t.emit('inner', 4, j < i ? `j = ${S(j)}: could ${S(at(nums, j))} come just before ${S(v)}?` : `Every index before ${S(i)} has been tried; dp[${S(i)}] = ${S(dp[i] ?? 1)}.`, pic(i, j < i ? [j] : []), [['i', i], ['j', j]]);
        if (j >= i) break;
        const u = at(nums, j);
        const ok = u < v;
        t.emit('cmp', 5, ok ? `${S(u)} < ${S(v)}, so the run ending at ${S(j)} can be extended.` : `${S(u)} is not smaller than ${S(v)}, so skip index ${S(j)}.`, pic(i, [j]), [['nums[j]', u], ['nums[i]', v]]);
        if (ok) {
          const before = dp[i] ?? 1;
          const via = (dp[j] ?? 1) + 1;
          dp[i] = Math.max(before, via);
          t.emit('take', 6, `dp[${S(i)}] = max(${S(before)}, dp[${S(j)}] + 1 = ${S(via)}) = ${S(Math.max(before, via))}.`, pic(i, [j]), [['dp[i]', Math.max(before, via)]]);
        }
      }
    }
    const out = Math.max(...dp.map((x) => x ?? 1));
    t.emit('done', 10, `The largest value in dp is ${S(out)}: the longest strictly increasing subsequence.`, pic(dp.findIndex((x) => x === out)), [['answer', out]]);
    return out;
  },
};

export const longestIncreasingSubsequence: AlgorithmDef<Seq, number> = {
  id: 'lis',
  title: 'Longest strictly increasing subsequence',
  source: credit(35, 'Longest Increasing Subsequence', 454, 'longest-increasing-subsequence'),
  family: 'dp',
  catalogueIds: ['t0035'],
  fields: [{ name: 'nums', label: 'Numbers', hint: '1 to 6 whole numbers from −50 to 50, commas between.' }],
  limits: '1 to 6 numbers, each from −50 to 50. (The original allows up to 100,000 numbers from −1,000,000 to 1,000,000; Odyssey stops at 6 because the plain recursion makes 2ⁿ − 1 calls on an increasing list — 63 for 6 numbers, about 380 steps — and doubles with each extra number.)',
  parse(raw) {
    const a = intList(raw['nums'], 'nums', { min: 1, max: MAX_SEQ, lo: -50, hi: 50 });
    return a.ok ? { ok: true, input: { nums: a.input } } : a;
  },
  optimalName: 'Smallest tails with binary search',
  approaches: [lisBrute, lisTable],
  listing: `function solve({ nums }) {
  const tails = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    tails[lo] = x;
  }
  return tails.length;
}`,
  syntaxLines: [10, 12, 13, 15, 17],
  notes: [
    lisHeader,
    N(2, 'Creates tails: tails[k] will be the smallest value that can end an increasing subsequence of length k + 1.', 'A smaller ending value leaves more room for later values to extend it, so only the smallest matters.', 'An empty array that grows by at most one slot per number.', 'The O(n²) table keeps one length per index instead and has to look back at all of them.', 'Patience-sorting style LIS.'),
    N(3, 'Takes the numbers one at a time, in order.', 'A subsequence keeps the original order, so values must be placed as they come.', 'A for…of loop over nums.', 'Indexes are not needed: only the values go into tails.', 'Single-pass algorithms over a sequence.'),
    N(4, 'Starts the search range at the first tail.', 'The place for x is the first tail that is not smaller than x.', 'lo = 0 is the left end of the range.', 'A library lower-bound function would do this search in one call.', 'Binary search for the first position meeting a condition.'),
    N(5, 'Ends the search range one past the last tail.', 'If every tail is smaller than x, x belongs in a new slot at the end.', 'hi = tails.length, an exclusive bound.', 'An inclusive hi of length − 1 needs a separate "append" check afterwards.', 'Half-open ranges in binary search.'),
    N(6, 'Keeps searching while the range still holds more than one candidate place.', 'When lo meets hi, that position is the place for x.', 'A while loop on lo < hi.', 'lo <= hi with an inclusive hi is the other common shape and needs different updates.', 'Binary search loop conditions.'),
    N(7, 'Picks the middle of the range.', 'Halving the range each time is what makes the search O(log n).', '(lo + hi) >> 1 halves the sum and rounds down.', 'Math.floor((lo + hi) / 2) is the same; overflow is not a worry in JavaScript here.', 'Choosing the probe in binary search.'),
    N(8, 'Checks whether the middle tail is strictly smaller than x.', 'Then x can extend a run of that length, so its place is further right.', 'A strict < comparison.', 'Using <= would place equal values after each other — the non-decreasing version.', 'The test that steers a lower-bound search.'),
    N(9, 'Moves the left end past the middle.', 'Every place up to mid holds a tail smaller than x, so none of them is the answer.', 'lo = mid + 1, the first place not yet ruled out.', 'lo = mid would loop forever when lo and hi are neighbours.', 'Shrinking a binary search range from the left.'),
    N(11, 'Moves the right end to the middle.', 'tails[mid] is at least x, so mid may be the place; everything after it is not the first.', 'hi = mid keeps mid in the range.', 'hi = mid − 1 would skip a possible answer.', 'Shrinking a binary search range from the right.'),
    N(14, 'Puts x at the place found: appends it or replaces a larger tail.', 'Appending means a longer run now exists; replacing gives that length a smaller ending value.', 'A plain assignment; when lo equals tails.length the array grows by one.', 'The tails array is not itself a valid subsequence — only its length is meaningful.', 'Maintaining the best ending value per length.'),
    N(16, 'Returns how many tails there are.', 'One tail per achievable length means the count is the longest length.', 'The length of the tails array, nothing more.', 'Returning tails would show ending values, not a real subsequence.', 'The end of the binary-search LIS.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each of the n numbers does one binary search over at most n tails, and the tails array holds at most n values.' },
  run({ nums }, t) {
    const tails: number[] = [];
    t.emit('init', 2, 'tails starts empty: tails[k] will be the smallest value that can end an increasing subsequence of length k + 1.', tailsPic(nums, null, tails, null), [['tails', '[]']]);
    for (let k = 0; ; k++) {
      const x = nums[k];
      t.emit('next', 3, x !== undefined ? `Next value x = ${S(x)}.` : 'Every value has been placed.', tailsPic(nums, x !== undefined ? k : null, tails, null), [['x', x ?? 'done']]);
      if (x === undefined) break;
      let lo = 0;
      t.emit('lo', 4, `lo = 0: the search for the first tail not smaller than ${S(x)} starts at the left.`, tailsPic(nums, k, tails, null, 0, tails.length), [['lo', lo]]);
      let hi = tails.length;
      t.emit('hi', 5, `hi = ${S(hi)}: one past the last tail, meaning "${S(x)} is bigger than every tail".`, tailsPic(nums, k, tails, null, lo, hi), [['hi', hi]]);
      for (;;) {
        t.emit('while', 6, lo < hi ? `lo = ${S(lo)} < hi = ${S(hi)}: the place for ${S(x)} is still somewhere in between.` : `lo = hi = ${S(lo)}: the place for ${S(x)} is found.`, tailsPic(nums, k, tails, lo < hi ? null : lo, lo, hi), [['lo', lo], ['hi', hi]]);
        if (lo >= hi) break;
        const mid = (lo + hi) >> 1;
        const tm = tails[mid] ?? 0;
        t.emit('mid', 7, `mid = ${S(mid)}, where tails[${S(mid)}] = ${S(tm)}.`, tailsPic(nums, k, tails, mid, lo, hi), [['mid', mid]]);
        const less = tm < x;
        t.emit('cmp', 8, less ? `${S(tm)} < ${S(x)}: ${S(x)} could extend that run, so its place is to the right of mid.` : `${S(tm)} is not smaller than ${S(x)}: mid might be the place, so keep it and look left.`, tailsPic(nums, k, tails, mid, lo, hi), [['tails[mid]', tm], ['x', x]]);
        if (less) {
          lo = mid + 1;
          t.emit('right', 9, `lo = mid + 1 = ${S(lo)}.`, tailsPic(nums, k, tails, null, lo, hi), [['lo', lo]]);
        } else {
          hi = mid;
          t.emit('left', 11, `hi = mid = ${S(hi)}.`, tailsPic(nums, k, tails, null, lo, hi), [['hi', hi]]);
        }
      }
      const grew = lo === tails.length;
      const old = tails[lo];
      tails[lo] = x;
      t.emit('place', 14, grew ? `${S(x)} is bigger than every tail: append it, so an increasing run of length ${S(lo + 1)} now exists.` : `Replace tails[${S(lo)}] = ${S(old ?? 0)} with ${S(x)}: a run of length ${S(lo + 1)} can now end ${S(x) === S(old ?? 0) ? 'at the same value' : 'lower'}.`, tailsPic(nums, k, tails, lo), [['tails', tails.join(', ')]]);
    }
    t.emit('done', 16, `tails holds ${S(tails.length)} value(s), so the longest strictly increasing subsequence has length ${S(tails.length)}.`, tailsPic(nums, null, tails, null), [['answer', tails.length]]);
    return tails.length;
  },
  oracle({ nums }) {
    // Check every subset of positions (kept in order) and keep the longest that strictly increases.
    let best = 0;
    for (let mask = 1; mask < 1 << nums.length; mask++) {
      const picked = nums.filter((_, k) => (mask >> k) & 1);
      if (picked.every((v, k) => k === 0 || at(picked, k - 1) < v)) best = Math.max(best, picked.length);
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a list of whole numbers. A subsequence keeps some of the numbers in their original order and drops the rest. How long is the longest subsequence in which every number is strictly greater than the one before it?',
    inputFormat: 'A list of 1 to 6 whole numbers from −50 to 50.',
    outputFormat: 'One whole number: the length of the longest strictly increasing subsequence.',
    intuition: 'Fix where the subsequence ends. The longest one ending at nums[i] is nums[i] alone, or nums[i] added to the longest one ending at some earlier, smaller value. For speed, notice that for each length only the smallest possible ending value matters — keep those in a sorted list and place each new number with a binary search.',
    bruteForce: 'Recursion end(i) = 1 + max end(j) over earlier smaller values, tried for every i: correct, but it recomputes end(j) for every caller, so an increasing list makes 2ⁿ − 1 calls.',
    optimal: 'Keep tails, where tails[k] is the smallest value ending an increasing run of length k + 1. For each x, binary-search the first tail ≥ x and replace it (or append x if none). The answer is the length of tails: O(n log n) time, O(n) memory.',
    edgeCases: ['A single number: the answer is 1.', 'All numbers equal: strict increase allows only one of them, so the answer is 1.', 'A strictly falling list: every number alone is the best, so the answer is 1.', 'Negative numbers compare like any others; −8 < −5.'],
    mistakes: ['Using <= and counting equal neighbours, which answers the non-decreasing question.', 'Treating the tails array as the subsequence itself — only its length is meaningful.', 'Returning dp[n − 1] instead of the maximum of dp, since the best run need not end at the last element.', 'Searching for the first tail > x instead of ≥ x, which lets equal values extend a run.'],
    hints: ['What is the longest increasing subsequence that must end at index i?', 'For runs of the same length, why is the one with the smaller last value always at least as useful?', 'The tails list is always sorted — what does that let you do?'],
    interview: 'Give the O(n²) dp[i] first and state its recurrence, then explain the tails idea and why tails stays sorted, so a lower-bound binary search places each value. Mention that tails is not the subsequence and how to rebuild one with parent pointers if asked.',
  },
  examples: [
    { name: 'Mixed values', raw: { nums: '4, 9, 2, 6, 7, 3' }, why: '4, 6, 7 (or 2, 6, 7) strictly increase, and no run of 4 exists: the answer is 3.' },
    { name: 'With negatives', raw: { nums: '-2, -8, 0, -5, 3' }, why: '−2, 0, 3 and −8, −5, 3 both have length 3; nothing longer exists.' },
    { name: 'All equal', raw: { nums: '5, 5, 5' }, why: 'Equal values do not strictly increase, so only one 5 can be kept: 1.' },
    { name: 'One number', raw: { nums: '8' }, why: 'A single number is an increasing subsequence of length 1.' },
  ],
  generate: (rand) => randomSeq(rand),
};
