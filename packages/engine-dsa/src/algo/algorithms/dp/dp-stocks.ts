import { intList, intValue, randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { CallTree, at, type Cell } from './dp-1.js';

/**
 * DP on stocks, Odyssey Sheet positions 438–442 (437, the single trade, lives in
 * ../stock-buy-sell.ts because it needs no DP). Every problem here asks the same question —
 * "on this day, holding a share or not, what is the most profit still to be made?" — with one
 * rule changed: unlimited trades, at most 2, at most k, a fee per trade, or a cooldown day after
 * a sale. Each climbs the same ladder: plain recursion over (day, own[, left]) (brute), the same
 * recursion with a memo (better), then a loop from the last day back to the first that keeps only
 * the next day's values (optimal). Prices are capped at 6 days so the plain recursion — which
 * makes 127 calls for 6 days when trades are unlimited — stays short enough to step through.
 */

const S = String;
const MAX_DAYS = 6;

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';
type Pos = readonly [number, number];
type Vars = Array<readonly [string, unknown]>;

/** The daily prices: 1 to 6 whole numbers from 0 to 100. */
function parsePrices(raw: string | undefined): Parsed<number[]> {
  return intList(raw, 'prices', { min: 1, max: MAX_DAYS, lo: 0, hi: 100 });
}

const pricesField = { name: 'prices', label: 'Prices', hint: 'One price per day, whole numbers from 0 to 100, commas between. 1 to 6 days.' };

/** Random prices, sometimes rising, falling or flat. */
function randomPrices(rand: () => number): string {
  const n = randInt(rand, 1, MAX_DAYS);
  const shape = rand();
  let a = Array.from({ length: n }, () => randInt(rand, 0, 100));
  if (shape < 0.1) a = a.sort((x, y) => x - y);
  else if (shape < 0.2) a = a.sort((x, y) => y - x);
  else if (shape < 0.27) a = a.map(() => a[0] ?? 0);
  return a.join(', ');
}

/**
 * The rule that changes from problem to problem. `cap` is the most buy-sell trades allowed
 * (null: no limit), `fee` is paid once per completed trade, and `gap` is how many days after a
 * sale the next decision happens (2 with a cooldown day, 1 otherwise).
 */
interface Variant {
  readonly cap: number | null;
  readonly fee: number;
  readonly gap: number;
}

const OWN = ['free', 'own'];
const ownWord = (own: number): string => (own === 1 ? 'holding a share' : 'not holding a share');

function stateName(v: Variant, day: number, own: number, left: number): string {
  return v.cap === null ? `${S(day)},${OWN[own] ?? ''}` : `${S(day)},${OWN[own] ?? ''},${S(left)}`;
}

/** The DP rows drawn for a variant: free/own, once per number of trades left when capped. */
function stateRows(v: Variant): string[] {
  if (v.cap === null) return ['free: may buy', 'own: may sell'];
  const rows: string[] = [];
  for (let left = v.cap; left >= 1; left--) rows.push(`free, ${S(left)} left`, `own, ${S(left)} left`);
  return rows;
}

const rowOf = (v: Variant, own: number, left: number): number => (v.cap === null ? own : (v.cap - left) * 2 + own);

/**
 * The prices along the top, then one row per DP state; the columns are the days and a final
 * "end" column (no days left, worth 0). `cur` and `deps` are [state row, column]. Columns after
 * `keepTo` are drawn as forgotten (the space-saving loop no longer holds them).
 */
function stockPic(prices: ReadonlyArray<number>, labels: ReadonlyArray<string>, table: ReadonlyArray<ReadonlyArray<Cell>>, cur: Pos | null, deps: ReadonlyArray<Pos> = [], keepTo = Infinity): Viz {
  const top = [...prices.map(S), ''];
  const cells = [top, ...table.map((r) => r.map((x) => (x === null ? '' : S(x))))];
  const tones: Tone[][] = [
    top.map((_, c): Tone => (cur !== null && cur[1] === c ? 'on' : 'plain')),
    ...table.map((r, i) => r.map((x, c): Tone => (cur !== null && cur[0] === i && cur[1] === c ? 'on' : x === null ? 'muted' : c > keepTo ? 'off' : 'done'))),
  ];
  return gridViz(cells, {
    rowLabels: ['price', ...labels],
    colLabels: [...prices.map((_, d) => `day ${S(d)}`), 'end'],
    tones,
    current: cur === null ? null : [cur[0] + 1, cur[1]],
    deps: deps.map(([r, c]) => [r + 1, c] as const),
    depsLabel: 'later answers read to compute it',
  });
}

/** Plain recursion over (day, own[, left]); the five brute listings share this line layout. */
function bruteRun(prices: ReadonlyArray<number>, v: Variant, t: Tracer): number {
  const n = prices.length;
  const calls = new CallTree();
  t.emit('define', 2, `Define best(${v.cap === null ? 'day, own' : 'day, own, left'}): the most profit still to be made from day onwards.`, calls.pic(), [['days', n]]);
  const go = (day: number, own: number, left: number): number => {
    const name = `best(${stateName(v, day, own, left)})`;
    calls.enter(name);
    const ended = day >= n;
    const capped = v.cap !== null && left === 0;
    const vars: Vars = [['day', day], ['own', own]];
    if (v.cap !== null) vars.push(['left', left]);
    vars.push(['calls', calls.size]);
    t.emit('call', 3, ended ? `${name} is called: no days are left.` : capped ? `${name} is called: no trades are left.` : `${name} is called: day ${S(day)}, price ${S(at(prices, day))}, ${ownWord(own)}${v.cap === null ? '' : `, ${S(left)} trade(s) left`}.`, calls.pic(), vars);
    if (ended || capped) {
      calls.settle('0');
      t.emit('base', 4, ended ? 'No days are left, so no more profit can be made: 0.' : 'Every allowed trade has been used, so nothing more can be earned: 0.', calls.pic(), [['returns', 0]]);
      calls.pop();
      return 0;
    }
    const p = at(prices, day);
    const skip = go(day + 1, own, left);
    t.emit('skip', 6, `Doing nothing on day ${S(day)}: best(${stateName(v, day + 1, own, left)}) = ${S(skip)}.`, calls.pic(), [['skip', skip]]);
    t.emit('own?', 7, own === 1 ? `A share is held, so the other choice on day ${S(day)} is to sell it at ${S(p)}.` : `No share is held, so the other choice on day ${S(day)} is to buy one at ${S(p)}.`, calls.pic(), [['own', own]]);
    let out: number;
    if (own === 1) {
      const to = day + v.gap;
      const nl = v.cap === null ? left : left - 1;
      const rest = go(to, 0, nl);
      const sell = p - v.fee + rest;
      out = Math.max(skip, sell);
      calls.settle(S(out));
      t.emit('sell', 8, `Sell: ${S(p)}${v.fee > 0 ? ` − ${S(v.fee)}` : ''} + best(${stateName(v, to, 0, nl)}) = ${S(sell)}; the better of ${S(skip)} and ${S(sell)} is ${S(out)}.`, calls.pic(), [['returns', out]]);
    } else {
      const rest = go(day + 1, 1, left);
      const buy = rest - p;
      out = Math.max(skip, buy);
      calls.settle(S(out));
      t.emit('buy', 10, `Buy: −${S(p)} + best(${stateName(v, day + 1, 1, left)}) = ${S(buy)}; the better of ${S(skip)} and ${S(buy)} is ${S(out)}.`, calls.pic(), [['returns', out]]);
    }
    calls.pop();
    return out;
  };
  const out = go(0, 0, v.cap ?? 0);
  calls.finish(S(out));
  t.emit('answer', 12, `The most profit is ${S(out)}, found with ${S(calls.size)} calls.`, calls.pic(), [['answer', out]]);
  return out;
}

/** Recursion with a memo; the five memo listings share this line layout. */
function memoRun(prices: ReadonlyArray<number>, v: Variant, t: Tracer): number {
  const n = prices.length;
  const labels = stateRows(v);
  const memo: Cell[][] = labels.map(() => [...new Array<Cell>(n).fill(null), 0]);
  const pos = (day: number, own: number, left: number): Pos | null => (day > n || (v.cap !== null && left === 0) ? null : [rowOf(v, own, left), day]);
  const pic = (cur: Pos | null, deps: ReadonlyArray<Pos | null> = []) => stockPic(prices, labels, memo, cur, deps.filter((d): d is Pos => d !== null));
  t.emit('memo', 2, `The memo has one empty slot (−1) per day for each of the ${S(labels.length)} state(s); the end column is the base case, 0.`, pic(null), [['days', n]]);
  t.emit('define', 3, `Define best(${v.cap === null ? 'day, own' : 'day, own, left'}), which reads and fills the memo.`, pic(null), [['memo', 'empty']]);
  const go = (day: number, own: number, left: number): number => {
    const name = `best(${stateName(v, day, own, left)})`;
    const here = pos(day, own, left);
    const ended = day >= n;
    const capped = v.cap !== null && left === 0;
    t.emit('call', 4, ended ? `${name} is called: no days are left.` : capped ? `${name} is called: no trades are left.` : `${name} is called: day ${S(day)}, ${ownWord(own)}.`, pic(here), [['day', day], ['own', own]]);
    if (ended || capped) {
      t.emit('base', 5, ended ? 'No days are left, so no more profit can be made: 0.' : 'Every allowed trade has been used, so nothing more can be earned: 0.', pic(here), [['returns', 0]]);
      return 0;
    }
    const r = rowOf(v, own, left);
    const known = memo[r]?.[day] ?? null;
    t.emit('memo?', 7, known === null ? `${name} is not in the memo yet, so work it out.` : `${name} is already in the memo: ${S(known)}.`, pic(here), [['day', day], ['own', own]]);
    if (known !== null) {
      t.emit('hit', 8, `Return the stored ${S(known)} without any further calls.`, pic(here), [['returns', known]]);
      return known;
    }
    const p = at(prices, day);
    const skip = go(day + 1, own, left);
    t.emit('skip', 10, `Doing nothing on day ${S(day)}: best(${stateName(v, day + 1, own, left)}) = ${S(skip)}.`, pic(here, [pos(day + 1, own, left)]), [['skip', skip]]);
    let act: number;
    let dep: Pos | null;
    let how: string;
    if (own === 1) {
      const to = day + v.gap;
      const nl = v.cap === null ? left : left - 1;
      act = p - v.fee + go(to, 0, nl);
      dep = pos(to, 0, nl);
      how = `Sell at ${S(p)}${v.fee > 0 ? ` and pay the fee ${S(v.fee)}` : ''}: ${S(p)}${v.fee > 0 ? ` − ${S(v.fee)}` : ''} + best(${stateName(v, to, 0, nl)}) = ${S(act)}.`;
    } else {
      act = -p + go(day + 1, 1, left);
      dep = pos(day + 1, 1, left);
      how = `Buy at ${S(p)}: −${S(p)} + best(${stateName(v, day + 1, 1, left)}) = ${S(act)}.`;
    }
    t.emit('act', 11, how, pic(here, [dep]), [['act', act]]);
    const best = Math.max(skip, act);
    const row = memo[r];
    if (row !== undefined) row[day] = best;
    t.emit('store', 12, `Store ${name} = max(${S(skip)}, ${S(act)}) = ${S(best)} in the memo.`, pic(here, [pos(day + 1, own, left), dep]), [['stored', best]]);
    t.emit('return', 13, `${name} returns ${S(best)}.`, pic(here), [['returns', best]]);
    return best;
  };
  const out = go(0, 0, v.cap ?? 0);
  t.emit('answer', 15, `The most profit is ${S(out)}.`, pic(pos(0, 0, v.cap ?? 0)), [['answer', out]]);
  return out;
}

/** Two running values (no cap, no cooldown): the optimal loop of stock II and of the fee problem. */
function twoValueRun(prices: ReadonlyArray<number>, fee: number, t: Tracer): number {
  const n = prices.length;
  const labels = stateRows({ cap: null, fee, gap: 1 });
  const table: Cell[][] = labels.map(() => [...new Array<Cell>(n).fill(null), null]);
  let keep = n;
  const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => stockPic(prices, labels, table, cur, deps, keep);
  const put = (r: number, c: number, x: number) => {
    const row = table[r];
    if (row !== undefined) row[c] = x;
  };
  let free = 0;
  put(0, n, 0);
  t.emit('init', 2, 'free = 0: after the last day, with no share in hand, nothing more can be earned.', pic([0, n]), [['free', free]]);
  let own = 0;
  put(1, n, 0);
  t.emit('init', 3, 'own = 0: after the last day a share still held is worth nothing more.', pic([1, n]), [['own', own]]);
  for (let day = n - 1; ; day--) {
    keep = day + 1;
    t.emit('loop', 4, day >= 0 ? `Day ${S(day)}: work out both states from the values for day ${S(day + 1)}.` : 'Every day has been worked out, so the loop ends.', pic(null), [['day', day]]);
    if (day < 0) break;
    const p = at(prices, day);
    const newFree = Math.max(free, -p + own);
    t.emit('free', 5, `Free on day ${S(day)}: wait (${S(free)}) or buy (−${S(p)} + ${S(own)} = ${S(own - p)}); newFree = ${S(newFree)}.`, pic([0, day], [[0, day + 1], [1, day + 1]]), [['newFree', newFree]]);
    const newOwn = Math.max(own, p - fee + free);
    t.emit('own', 6, `Own on day ${S(day)}: hold (${S(own)}) or sell (${S(p)}${fee > 0 ? ` − ${S(fee)}` : ''} + ${S(free)} = ${S(p - fee + free)}); newOwn = ${S(newOwn)}.`, pic([1, day], [[1, day + 1], [0, day + 1]]), [['newOwn', newOwn]]);
    free = newFree;
    put(0, day, free);
    t.emit('shift', 7, `free = ${S(free)}: it now belongs to day ${S(day)}.`, pic([0, day]), [['free', free]]);
    own = newOwn;
    put(1, day, own);
    t.emit('shift', 8, `own = ${S(own)}: it now belongs to day ${S(day)}.`, pic([1, day]), [['own', own]]);
  }
  keep = 1;
  t.emit('done', 10, `Starting on day 0 with no share, the most profit is ${S(free)}.`, pic([0, 0]), [['answer', free]]);
  return free;
}

/**
 * An independent check: walk forward through every sequence of wait / buy / sell actions that
 * respects the rules and keep the best finished profit (a share still held at the end is not counted).
 */
function exhaust(prices: ReadonlyArray<number>, cap: number, fee: number, cooldown: boolean): number {
  let best = 0;
  const walk = (d: number, paid: number | null, trades: number, profit: number, blocked: boolean): void => {
    if (d === prices.length) {
      if (paid === null) best = Math.max(best, profit);
      return;
    }
    const p = at(prices, d);
    walk(d + 1, paid, trades, profit, false);
    if (paid === null && !blocked && trades < cap) walk(d + 1, p, trades + 1, profit, false);
    if (paid !== null) walk(d + 1, null, trades, profit + p - paid - fee, cooldown);
  };
  walk(0, null, 0, 0, false);
  return best;
}

// Notes shared by the recursive listings (the lines that read the same in every problem).

const skipNote = (line: number): LineNote =>
  N(line, 'Prices doing nothing today and moving on to the next day.', 'Waiting is always allowed and leaves the state unchanged for tomorrow.', 'One recursive call on day + 1 with own (and any count) unchanged.', 'Working out the waiting option first lets the next line compare against it.', 'Take-or-skip recursions over a sequence of days.');

const brute7 = N(7, 'Checks whether a share is currently held.', 'Holding a share allows only a sale; holding none allows only a purchase.', 'own is 1 while a share is held and 0 otherwise.', 'A boolean would work too; 0 and 1 double as memo indexes later.', 'Recursions whose state includes a yes/no flag.');

const brute10 = N(10, 'Prices buying today and returns the better of buying and waiting.', 'With no share in hand, a purchase is the only action besides waiting.', 'The price is subtracted now; the rest of the profit comes from the call with own = 1.', 'Paying the price at purchase means a later sale only has to add its own price.', 'Choice recursions where one action costs now and pays later.');

const memoCommon: LineNote[] = [
  N(7, 'Checks whether this state has been worked out already.', 'A stored answer can be returned without any more calls.', 'Compares the memo slot with the −1 "empty" marker.', '−1 is safe because the most profit from any state is never below 0.', 'The cache look-up that comes before any real work.'),
  N(8, 'Returns the stored answer for this state.', 'This is what turns exponential work into a few steps per state.', 'Reads the slot and returns it straight away.', 'Nothing simpler: the stored value is already final.', 'Cache hits that skip a whole subtree of calls.'),
  skipNote(10),
  N(12, 'Stores the better of waiting and acting in the memo.', 'Any later call for the same state gets it for free.', 'Math.max of the two options, written into the slot for this state.', 'Storing before returning is the whole difference from plain recursion.', 'Filling a cache as answers are found.'),
  N(13, 'Returns the most profit for this state.', 'The caller builds its own answer from this one.', 'A plain return of the value just stored.', 'Returning a local variable would give the same number.', 'The end of a memoised recursive call.'),
];

const byLine = (a: LineNote, b: LineNote): number => a.line - b.line;

// ───────────────────────────── 438 Stock II: as many trades as wanted ─────────────────────────────

interface Prices {
  readonly prices: number[];
}

const UNLIMITED: Variant = { cap: null, fee: 0, gap: 1 };

const iiHeader = N(
  1,
  'Declares solve, which takes the list of daily prices.',
  'With no limit on trades, the best profit depends only on the prices in their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; nothing else needs to be passed in.',
  'Decision problems over days where the state is "holding or not".',
);

const iiBrute: Approach<Prices, number> = {
  key: 'brute',
  name: 'Plain recursion over day and holding',
  idea: 'best(day, own) is the most profit still to be made from day onwards, holding a share or not. Each day there are two choices — wait, or act (buy if free, sell if holding) — so every call makes two more and the calls double with each day (127 calls for 6 days).',
  listing: `function solve({ prices }) {
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    const skip = best(day + 1, own);
    if (own === 1) {
      return Math.max(skip, prices[day] + best(day + 1, 0));
    }
    return Math.max(skip, -prices[day] + best(day + 1, 1));
  };
  return best(0, 0);
}`,
  syntaxLines: [5, 9, 11, 13],
  notes: [
    iiHeader,
    N(2, 'Defines best(day, own): the most profit from day onwards, holding a share if own is 1.', 'Today’s choice only depends on the day and on whether a share is in hand.', 'An arrow function of two numbers that calls itself by name.', 'Tracking the buying price instead would make the state much larger.', 'Recursion whose state is a position plus a small flag.'),
    N(3, 'Checks whether the days have run out.', 'After the last day nothing can be bought or sold.', 'day >= prices.length means every day has been decided.', 'Stopping on the last day itself would need its own buy/sell rules.', 'The base case of a recursion that walks forward through days.'),
    N(4, 'Returns 0 when no days are left.', 'No more trades means no more profit; a share still held is simply worth nothing.', 'An early return that ends this call at once.', 'Returning the share’s price would count a sale that never happens.', 'Base cases that anchor a maximum-profit recursion.'),
    skipNote(6),
    brute7,
    N(8, 'Prices selling today and returns the better of selling and waiting.', 'A sale adds today’s price and leaves the trader free to buy again tomorrow.', 'Adds prices[day] to best(day + 1, 0) and takes Math.max with skip.', 'Each branch here repeats work other calls already did — the reason for the memo.', 'Maximum-profit recurrences with two choices per day.'),
    brute10,
    N(12, 'Starts on day 0 with no share and returns the answer.', 'The trader begins with cash only.', 'One call; the helper makes every other call it needs.', 'Starting holding a share would assume a free purchase.', 'Kicking off a forward recursion from the first day.'),
  ],
  complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call on a real day makes two more, so the call tree has 2ⁿ⁺¹ − 1 calls (127 for 6 days); the call stack is n + 1 deep.' },
  run: ({ prices }, t) => bruteRun(prices, UNLIMITED, t),
};

const iiMemo: Approach<Prices, number> = {
  key: 'better',
  name: 'Recursion with a memo table',
  idea: 'The same recursion, but best(day, own) is stored in a days × 2 table the first time it is found. There are only 2n different states, each worked out once, so the work drops to O(n); the table and the call stack take O(n) memory.',
  listing: `function solve({ prices }) {
  const memo = prices.map(() => [-1, -1]);
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    if (memo[day][own] !== -1) {
      return memo[day][own];
    }
    const skip = best(day + 1, own);
    const act = own === 1 ? prices[day] + best(day + 1, 0) : -prices[day] + best(day + 1, 1);
    memo[day][own] = Math.max(skip, act);
    return memo[day][own];
  };
  return best(0, 0);
}`,
  syntaxLines: [6, 9, 14, 16],
  notes: [
    iiHeader,
    N(2, 'Creates the memo: for each day, two slots (free, own), −1 meaning "not worked out".', 'Each (day, own) pair has one answer, so it only needs computing once.', 'prices.map builds a fresh pair of −1s per day.', 'Array(n).fill([-1, -1]) would share one pair between all days — a classic bug.', 'Memoisation over a two-part state.'),
    N(3, 'Defines best(day, own), which now reads and fills the shared memo.', 'Every call must see the same table for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether the days have run out.', 'After the last day nothing can be bought or sold.', 'day >= prices.length means every day has been decided.', 'An extra memo row for "day n" would avoid this check but hides the base case.', 'The base case of a recursion that walks forward through days.'),
    N(5, 'Returns 0 when no days are left.', 'No more trades means no more profit.', 'An early return that ends this call at once.', 'A share still held at the end earns nothing, so 0 is right for both states.', 'Base cases that anchor a maximum-profit recursion.'),
    ...memoCommon,
    N(11, 'Prices the action open in this state: sell if holding, buy if free.', 'Besides waiting, exactly one action is possible, depending on own.', 'A conditional expression with one recursive call in each branch.', 'Two if branches work too; the expression keeps the store on one line below.', 'Recurrences where the state decides which move is legal.'),
    N(15, 'Starts on day 0 with no share and returns the answer.', 'The trader begins with cash only.', 'One call; the helper fills the table on the way.', 'A loop from the last day backwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised forward recursion.'),
  ].sort(byLine),
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 2n (day, own) states, each solved once with two look-ups; the memo has 2n slots and the call stack is n + 1 deep.' },
  run: ({ prices }, t) => memoRun(prices, UNLIMITED, t),
};

export const stockII: AlgorithmDef<Prices, number> = {
  id: 'stock-ii',
  title: 'Best time to buy and sell stock II (any number of trades)',
  source: credit(151, 'Best time to buy and sell stock II', 438, 'best-time-to-buy-and-sell-stock-ii'),
  family: 'dp',
  catalogueIds: ['t0151'],
  fields: [pricesField],
  limits: '1 to 6 prices, each from 0 to 100. (The original allows up to 100,000 days and prices up to 10,000; Odyssey stops at 6 so the plain recursion, which makes 127 calls (about 380 steps) for 6 days and doubles with each extra day, stays short enough to watch.)',
  parse(raw) {
    const p = parsePrices(raw['prices']);
    return p.ok ? { ok: true, input: { prices: p.input } } : p;
  },
  optimalName: 'Backwards loop with two running values',
  approaches: [iiBrute, iiMemo],
  listing: `function solve({ prices }) {
  let free = 0;
  let own = 0;
  for (let day = prices.length - 1; day >= 0; day--) {
    const newFree = Math.max(free, -prices[day] + own);
    const newOwn = Math.max(own, prices[day] + free);
    free = newFree;
    own = newOwn;
  }
  return free;
}`,
  syntaxLines: [9, 11],
  notes: [
    iiHeader,
    N(2, 'Holds the best profit from the next day onwards when no share is held.', 'Each day only reads the values of the day after it, so two numbers replace the table.', 'Starts at 0: after the last day nothing more can be earned.', 'A full table of n + 1 rows works too but keeps values that are never read again.', 'Rolling variables in place of a DP table.'),
    N(3, 'Holds the best profit from the next day onwards when a share is held.', 'Selling needs the "free" value and buying needs this one.', 'Starts at 0: a share still held after the last day is worth nothing.', 'Starting it at −Infinity would also be correct, but 0 matches the memo’s base case.', 'Rolling variables in place of a DP table.'),
    N(4, 'Visits the days from last to first.', 'best(day, ·) is built from best(day + 1, ·), so later days must be finished first.', 'A counting loop running backwards; one day still runs once.', 'Going backwards matches the memo’s recursion exactly, so the two are easy to compare.', 'Bottom-up DP filled in the order the recursion returns.'),
    N(5, 'Works out the free state for this day: wait, or buy at today’s price.', 'With no share in hand, waiting or buying are the only moves.', 'Math.max of free (wait) and own − price (buy now, continue holding).', 'A temporary is needed because free is still read on the next line.', 'Two-state DP transitions.'),
    N(6, 'Works out the holding state for this day: keep it, or sell at today’s price.', 'With a share in hand, holding or selling are the only moves.', 'Math.max of own (keep) and price + free (sell, then be free tomorrow).', 'Using the new free value here would let a share be bought and sold twice in one day.', 'Two-state DP transitions.'),
    N(7, 'Moves the free value back one day.', 'For the previous day, this day is now "the next day".', 'Copies newFree into free once both new values are known.', 'Updating free before line 6 ran would corrupt the selling option.', 'Shifting rolling DP values.'),
    N(8, 'Moves the holding value back one day.', 'Both states must move together so they always describe the same day.', 'Copies newOwn into own.', 'A destructuring swap [free, own] = [newFree, newOwn] does the same in one line.', 'Shifting rolling DP values.'),
    N(10, 'Returns the best profit starting on day 0 with no share.', 'After the loop free belongs to day 0, which is where the trader starts.', 'A plain return of the running value.', 'own would describe starting with a free share, which is not the question.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One backwards pass with two Math.max calls per day, and only two running values are kept instead of a 2 × n table.' },
  run: ({ prices }, t) => twoValueRun(prices, 0, t),
  oracle({ prices }) {
    // With no limit on trades, every rise from one day to the next can be captured on its own.
    let sum = 0;
    for (let d = 1; d < prices.length; d++) sum += Math.max(0, at(prices, d) - at(prices, d - 1));
    return sum;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a stock’s price on each of n days. You may buy and sell as many times as you like, but you can hold at most one share at a time, so a share must be sold before the next one is bought. What is the largest total profit you can make? Making no trades at all earns 0.',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 100: the price on each day, first to last.',
    outputFormat: 'One whole number: the largest total profit, or 0 if no trade helps.',
    intuition: 'On any day the only thing that matters for the future is whether a share is in hand. So the question best(day, own) — most profit from here on, holding or not — has just two choices each day: wait, or make the one move that is allowed (buy when free, sell when holding).',
    bruteForce: 'Recursion that tries waiting and acting on every day: correct, but it doubles with each day (127 calls for 6 days) because the same (day, own) states are reached over and over.',
    optimal: 'Walk from the last day back to the first keeping two numbers — best profit if free and if holding from the next day on — and update both each day. O(n) time and O(1) memory.',
    edgeCases: ['A single day: nothing can be sold after a purchase, so the answer is 0.', 'Prices that only fall or stay flat: no trade helps and the answer is 0.', 'Prices that only rise: one long trade earns the same as selling and rebuying every day.'],
    mistakes: ['Holding two shares at once by buying again before selling.', 'Updating free in place and then reading the new value for the selling option on the same day.', 'Returning own at the end, which assumes the trader started with a free share.'],
    hints: ['What single fact about the past decides which move you may make today?', 'Write the two choices for "free" and the two for "holding".', 'Which values does day d read, and from which day?'],
    interview: 'Give the (day, own) state and its two transitions, then go recursion → memo → two variables. Mention the greedy view — add every day-to-day rise — and explain why it is correct only because trades are unlimited and free.',
  },
  examples: [
    { name: 'Ups and downs', raw: { prices: '6, 2, 9, 4, 10, 1' }, why: 'Buy at 2, sell at 9 (+7); buy at 4, sell at 10 (+6). Total 13.' },
    { name: 'Only falling', raw: { prices: '20, 14, 14, 3' }, why: 'No price is ever above an earlier one, so no trade helps: 0.' },
    { name: 'Steady climb', raw: { prices: '1, 3, 4, 8' }, why: 'One trade from 1 to 8 earns 7, the same as three day-to-day trades 2 + 1 + 4.' },
    { name: 'One day', raw: { prices: '5' }, why: 'There is no later day to sell on, so the answer is 0.' },
  ],
  generate: (rand) => ({ prices: randomPrices(rand) }),
};

// ───────────────────────────── 439 Stock III: at most two trades ─────────────────────────────

/** The backwards loop with one row of free/own values per number of trades left (stock III and IV). */
function capsRun(prices: ReadonlyArray<number>, cap: number, t: Tracer): number {
  const n = prices.length;
  const v: Variant = { cap, fee: 0, gap: 1 };
  const labels = stateRows(v);
  const table: Cell[][] = labels.map(() => [...new Array<Cell>(n).fill(null), 0]);
  let keep = n;
  const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => stockPic(prices, labels, table, cur, deps, keep);
  let after: number[][] = [new Array<number>(cap + 1).fill(0), new Array<number>(cap + 1).fill(0)];
  t.emit('init', 2, `after holds the values for the day after the last one: all 0, for 0 to ${S(cap)} trades left.`, pic(null), [['after', 'all 0']]);
  for (let day = n - 1; ; day--) {
    keep = day + 1;
    t.emit('loop', 3, day >= 0 ? `Day ${S(day)}: work out every state from the values for day ${S(day + 1)}.` : 'Every day has been worked out, so the loop ends.', pic(null), [['day', day]]);
    if (day < 0) break;
    const p = at(prices, day);
    const cur: number[][] = [new Array<number>(cap + 1).fill(0), new Array<number>(cap + 1).fill(0)];
    t.emit('row', 4, `A fresh set of values for day ${S(day)}; with 0 trades left both stay 0.`, pic(null), [['day', day]]);
    for (let left = 1; ; left++) {
      t.emit('left', 5, left <= cap ? `Case: ${S(left)} trade(s) left on day ${S(day)}.` : `All ${S(cap)} trade count(s) are done for day ${S(day)}.`, pic(left <= cap ? [rowOf(v, 0, left), day] : null), [['left', left]]);
      if (left > cap) break;
      const a0 = after[0] ?? [];
      const a1 = after[1] ?? [];
      const c0 = cur[0] ?? [];
      const c1 = cur[1] ?? [];
      const wait0 = a0[left] ?? 0;
      const buy = -p + (a1[left] ?? 0);
      c0[left] = Math.max(wait0, buy);
      const r0 = table[rowOf(v, 0, left)];
      if (r0 !== undefined) r0[day] = c0[left] ?? 0;
      t.emit('free', 6, `Free with ${S(left)} left: wait (${S(wait0)}) or buy (−${S(p)} + ${S(a1[left] ?? 0)} = ${S(buy)}) → ${S(c0[left] ?? 0)}.`, pic([rowOf(v, 0, left), day], [[rowOf(v, 0, left), day + 1], [rowOf(v, 1, left), day + 1]]), [['free', c0[left] ?? 0]]);
      const wait1 = a1[left] ?? 0;
      const sell = p + (a0[left - 1] ?? 0);
      c1[left] = Math.max(wait1, sell);
      const r1 = table[rowOf(v, 1, left)];
      if (r1 !== undefined) r1[day] = c1[left] ?? 0;
      const deps: Pos[] = [[rowOf(v, 1, left), day + 1]];
      if (left > 1) deps.push([rowOf(v, 0, left - 1), day + 1]);
      t.emit('own', 7, `Own with ${S(left)} left: hold (${S(wait1)}) or sell, using up a trade (${S(p)} + ${S(a0[left - 1] ?? 0)} = ${S(sell)}) → ${S(c1[left] ?? 0)}.`, pic([rowOf(v, 1, left), day], deps), [['own', c1[left] ?? 0]]);
    }
    after = cur;
    t.emit('roll', 9, `Day ${S(day)}’s values become after for the day before it.`, pic(null), [['day', day]]);
  }
  keep = 1;
  const out = after[0]?.[cap] ?? 0;
  t.emit('done', 11, `Starting on day 0 with no share and ${S(cap)} trade(s) allowed, the most profit is ${S(out)}.`, pic(cap > 0 ? [rowOf(v, 0, cap), 0] : null), [['answer', out]]);
  return out;
}

const capBruteNotes = (header: LineNote, k: string): LineNote[] => [
  header,
  N(2, 'Defines best(day, own, left): the most profit from day onwards with left trades still allowed.', 'With a limit, the number of trades still allowed changes which futures are possible.', 'An arrow function of three numbers that calls itself by name.', 'Counting trades used instead of trades left works equally well.', 'Recursion whose state is a position, a flag and a budget.'),
  N(3, 'Checks whether the days or the allowed trades have run out.', 'Either way, no more profit can be made from here.', 'day >= prices.length or left === 0 ends this branch.', 'Checking left only before buying would also work but needs a check in two places.', 'Base cases of a recursion with a budget.'),
  N(4, 'Returns 0 when no days or no trades are left.', 'Nothing more can be earned; a share still held is simply worth nothing.', 'An early return that ends this call at once.', 'Returning the share’s price would count a sale that never happens.', 'Base cases that anchor a maximum-profit recursion.'),
  skipNote(6),
  brute7,
  N(8, 'Prices selling today, which completes a trade, and keeps the better choice.', 'A sale adds today’s price and uses up one of the allowed trades.', 'Calls best(day + 1, 0, left − 1) and adds the price, then takes Math.max with skip.', 'Counting the trade at the sale (not the purchase) means an unsold share never costs a trade.', 'Recurrences that spend a budget on one of the moves.'),
  brute10,
  N(12, `Starts on day 0 with no share and ${k} trades allowed.`, 'The trader begins with cash only and the full allowance.', 'One call; the helper makes every other call it needs.', 'Starting with fewer trades would answer a different question.', 'Kicking off a forward recursion from the first day.'),
];

const capMemoNotes = (header: LineNote, memoNote: LineNote, k: string): LineNote[] =>
  [
    header,
    memoNote,
    N(3, 'Defines best(day, own, left), which now reads and fills the shared memo.', 'Every call must see the same table for the caching to help.', 'An arrow function that calls itself by name; the memo is in its outer scope.', 'Passing the memo as a parameter works but clutters every call.', 'Recursive helpers that share state through a closure.'),
    N(4, 'Checks whether the days or the allowed trades have run out.', 'Either way, no more profit can be made from here.', 'day >= prices.length or left === 0 ends this branch.', 'Memo slots for left = 0 exist but are never read because of this check.', 'Base cases of a recursion with a budget.'),
    N(5, 'Returns 0 when no days or no trades are left.', 'Nothing more can be earned from here.', 'An early return that ends this call at once.', 'A share still held at the end earns nothing, so 0 is right for both states.', 'Base cases that anchor a maximum-profit recursion.'),
    ...memoCommon,
    N(11, 'Prices the action open in this state: sell (spending a trade) if holding, buy if free.', 'Besides waiting, exactly one action is possible, depending on own.', 'A conditional expression with one recursive call in each branch; only the sale lowers left.', 'Two if branches work too; the expression keeps the store on one line below.', 'Recurrences where the state decides which move is legal.'),
    N(15, `Starts on day 0 with no share and ${k} trades allowed.`, 'The trader begins with cash only and the full allowance.', 'One call; the helper fills the table on the way.', 'A loop from the last day backwards (the optimal approach) avoids recursion entirely.', 'Kicking off a memoised forward recursion.'),
  ].sort(byLine);

const capOptNotes = (header: LineNote, afterNote: LineNote, curNote: LineNote, k: string): LineNote[] => [
  header,
  afterNote,
  N(3, 'Visits the days from last to first.', 'Each day is built only from the day after it, so later days must be finished first.', 'A counting loop running backwards over the prices.', 'Going backwards matches the memo’s recursion, so the two are easy to compare.', 'Bottom-up DP filled in the order the recursion returns.'),
  curNote,
  N(5, `Goes through the number of trades left, from 1 to ${k}.`, 'Each count is its own state; 0 trades left is always worth 0, so it is skipped.', 'A counting loop starting at 1.', 'The order of the counts does not matter, because only after (the next day) is read.', 'Filling every state of one DP column.'),
  N(6, 'Works out the free state: wait, or buy at today’s price.', 'Buying does not use up a trade yet; it moves to the holding state with the same count.', 'Math.max of after[0][left] and −price + after[1][left].', 'Counting the trade at purchase instead would shift where left − 1 appears.', 'Budgeted DP transitions.'),
  N(7, 'Works out the holding state: keep it, or sell and use up a trade.', 'A sale completes a trade, so the rest of the days have one fewer allowed.', 'Math.max of after[1][left] and price + after[0][left − 1].', 'Reading cur instead of after would let one day hold both a purchase and a sale.', 'Budgeted DP transitions.'),
  N(9, 'Makes this day’s values the "after" values for the day before.', 'Older days are never read again, so they can be dropped.', 'A reference swap; the old arrays are left for garbage collection.', 'Copying element by element works too but needs a loop.', 'Rolling DP columns.'),
  N(11, `Returns the best profit from day 0 with no share and ${k} trades allowed.`, 'That is exactly the state the trader starts in.', 'Reads the free slot for the full allowance.', 'Taking the largest over all counts gives the same number, because more trades never hurt.', 'The end of a bottom-up DP.'),
];

const iiiHeader = N(
  1,
  'Declares solve, which takes the list of daily prices.',
  'With at most two trades, the best profit depends only on the prices in their order.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; the limit of 2 is written into the code.',
  'Decision problems over days with a small budget of moves.',
);

const TWO: Variant = { cap: 2, fee: 0, gap: 1 };

export const stockIII: AlgorithmDef<Prices, number> = {
  id: 'stock-iii',
  title: 'Best time to buy and sell stock III (at most two trades)',
  source: credit(159, 'Best time to buy and sell stock III', 439, 'best-time-to-buy-and-sell-stock-iii'),
  family: 'dp',
  catalogueIds: ['t0159'],
  fields: [pricesField],
  limits: '1 to 6 prices, each from 0 to 100. (The original allows up to 100,000 days and prices up to 1,000,000; Odyssey stops at 6 so the plain recursion, which makes 113 calls (about 330 steps) for 6 days, stays short enough to watch.)',
  parse(raw) {
    const p = parsePrices(raw['prices']);
    return p.ok ? { ok: true, input: { prices: p.input } } : p;
  },
  optimalName: 'Backwards loop with one column of states per day',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion over day, holding and trades left',
      idea: 'best(day, own, left) is the most profit from day onwards with left trades still allowed. Each day there are two choices — wait, or make the one allowed move — and a sale uses up a trade. Correct, but the same states are reached again and again, so the calls grow exponentially.',
      listing: `function solve({ prices }) {
  const best = (day, own, left) => {
    if (day >= prices.length || left === 0) {
      return 0;
    }
    const skip = best(day + 1, own, left);
    if (own === 1) {
      return Math.max(skip, prices[day] + best(day + 1, 0, left - 1));
    }
    return Math.max(skip, -prices[day] + best(day + 1, 1, left));
  };
  return best(0, 0, 2);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: capBruteNotes(iiiHeader, '2'),
      complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call on a real day with trades left makes two more, so the call tree grows exponentially (113 calls for 6 days); the stack is n + 1 deep.' },
      run: ({ prices }, t) => bruteRun(prices, TWO, t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion, with best(day, own, left) stored in a days × 2 × 3 table the first time it is found. There are only 4n states that matter, each worked out once, so the work is O(n); the table and the stack take O(n) memory.',
      listing: `function solve({ prices }) {
  const memo = prices.map(() => [[-1, -1, -1], [-1, -1, -1]]);
  const best = (day, own, left) => {
    if (day >= prices.length || left === 0) {
      return 0;
    }
    if (memo[day][own][left] !== -1) {
      return memo[day][own][left];
    }
    const skip = best(day + 1, own, left);
    const act = own === 1 ? prices[day] + best(day + 1, 0, left - 1) : -prices[day] + best(day + 1, 1, left);
    memo[day][own][left] = Math.max(skip, act);
    return memo[day][own][left];
  };
  return best(0, 0, 2);
}`,
      syntaxLines: [6, 9, 14, 16],
      notes: capMemoNotes(
        iiiHeader,
        N(2, 'Creates the memo: per day, two rows (free, own) of three slots (0, 1, 2 trades left), −1 meaning "not worked out".', 'Each (day, own, left) state has one answer, so it only needs computing once.', 'prices.map builds fresh nested arrays for every day.', 'A flat array indexed by day * 6 + own * 3 + left works too but is harder to read.', 'Memoisation over a three-part state.'),
        '2',
      ),
      complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 2 × 2 × n useful states (left = 1 or 2), each solved once with two look-ups; the memo has 6n slots and the stack is n + 1 deep.' },
      run: ({ prices }, t) => memoRun(prices, TWO, t),
    },
  ],
  listing: `function solve({ prices }) {
  let after = [[0, 0, 0], [0, 0, 0]];
  for (let day = prices.length - 1; day >= 0; day--) {
    const cur = [[0, 0, 0], [0, 0, 0]];
    for (let left = 1; left <= 2; left++) {
      cur[0][left] = Math.max(after[0][left], -prices[day] + after[1][left]);
      cur[1][left] = Math.max(after[1][left], prices[day] + after[0][left - 1]);
    }
    after = cur;
  }
  return after[0][2];
}`,
  syntaxLines: [8, 10, 12],
  notes: capOptNotes(
    iiiHeader,
    N(2, 'Holds the values of the day after the current one: free and own, for 0, 1 or 2 trades left.', 'Each day reads only the day after it, so one 2 × 3 block replaces the table.', 'All zeros: after the last day nothing more can be earned.', 'Four named variables (buy1, sell1, buy2, sell2) are the other well-known O(1) way.', 'Rolling DP state in place of a table.'),
    N(4, 'Starts a fresh 2 × 3 block for this day.', 'The next day’s block must stay unchanged while this one is built from it.', 'New arrays of zeros; the left = 0 slots stay 0.', 'Writing into after directly would mix today’s values into tomorrow’s.', 'Double-buffering two DP columns.'),
    '2',
  ),
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each day fills 2 × 2 slots with constant work, and only two 2 × 3 blocks are kept at a time.' },
  run: ({ prices }, t) => capsRun(prices, 2, t),
  oracle: ({ prices }) => exhaust(prices, 2, 0, false),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a stock’s price on each of n days. You may complete at most two trades (a trade is one purchase followed later by one sale), and you can hold at most one share at a time. What is the largest total profit? Making no trades earns 0.',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 100: the price on each day, first to last.',
    outputFormat: 'One whole number: the largest total profit with at most two trades.',
    intuition: 'Compared with unlimited trades, one more fact now shapes the future: how many trades are still allowed. Add it to the state — best(day, own, left) — and the same two choices per day work, with a sale using up one trade.',
    bruteForce: 'Recursion over (day, own, left) trying both choices each day: correct but exponential, because the same states are reached through many different paths.',
    optimal: 'Walk from the last day back to the first, keeping a 2 × 3 block of values (free or holding, 0–2 trades left) for the next day and building the current day from it. O(n) time and O(1) memory.',
    edgeCases: ['A single day: nothing can be sold after a purchase, so the answer is 0.', 'Falling or flat prices: no trade helps and the answer is 0.', 'Three good rises: only the best two can be taken, possibly by merging two of them into one trade.'],
    mistakes: ['Taking the two largest single rises, which can overlap or miss a better merged trade.', 'Spending the trade on both the purchase and the sale, so only one real trade fits.', 'Forgetting that left = 0 must stop all further buying.'],
    hints: ['What extra fact, beyond "holding or not", decides the future here?', 'Does a trade get used up when you buy or when you sell? Pick one and stay consistent.', 'How many (own, left) combinations are there per day?'],
    interview: 'Extend the stock II state with a trade count, give the recurrence, and walk recursion → memo → rolling 2 × 3 block. Mention the four-variable version (buy1, sell1, buy2, sell2) as an equivalent O(1) form.',
  },
  examples: [
    { name: 'Three rises, two trades', raw: { prices: '2, 9, 5, 6, 1, 8' }, why: 'The rises are +7, +1 and +7. Taking 2 → 9 and 1 → 8 earns 14; the small middle rise is left out.' },
    { name: 'Merge beats split', raw: { prices: '1, 7, 6, 12, 2, 9' }, why: 'The single rises are +6, +6 and +7, so the two biggest give 13. Merging the first two into one trade 1 → 12 (+11) and adding 2 → 9 (+7) earns 18.' },
    { name: 'Only falling', raw: { prices: '30, 22, 22, 7' }, why: 'No later price is higher, so no trade helps: 0.' },
    { name: 'One day', raw: { prices: '4' }, why: 'There is no later day to sell on, so the answer is 0.' },
  ],
  generate: (rand) => ({ prices: randomPrices(rand) }),
};

// ───────────────────────────── 440 Stock IV: at most k trades ─────────────────────────────

interface PricesK {
  readonly prices: number[];
  readonly k: number;
}

const ivHeader = N(
  1,
  'Declares solve, which takes the daily prices and k, the most trades allowed.',
  'The best profit depends on the prices in their order and on how many trades may be made.',
  'The input object is destructured so both values can be used by name.',
  'A plain function keeps the idea visible; k replaces the fixed 2 of the previous problem.',
  'Decision problems over days with a budget of moves given as input.',
);

export const stockIV: AlgorithmDef<PricesK, number> = {
  id: 'stock-iv',
  title: 'Best time to buy and sell stock IV (at most k trades)',
  source: credit(162, 'Best time to buy and sell stock IV', 440, 'best-time-to-buy-and-sell-stock-iv'),
  family: 'dp',
  catalogueIds: ['t0162'],
  fields: [pricesField, { name: 'k', label: 'Most trades k', hint: 'A whole number from 0 to 2.' }],
  limits: '1 to 6 prices, each from 0 to 100, and k from 0 to 2. (The original allows up to 1,000 days, prices up to 10,000 and k up to 100; Odyssey stops at 6 days and k = 2 so the plain recursion, which makes up to 113 calls (about 330 steps) for 6 days, and the three-part memo stay short enough to watch.)',
  parse(raw) {
    const p = parsePrices(raw['prices']);
    if (!p.ok) return p;
    const k = intValue(raw['k'], 'k', 0, 2);
    return k.ok ? { ok: true, input: { prices: p.input, k: k.input } } : k;
  },
  optimalName: 'Backwards loop with one column of states per day',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion over day, holding and trades left',
      idea: 'best(day, own, left) is the most profit from day onwards with left trades still allowed, starting from left = k. Each day: wait, or make the one allowed move, a sale using up a trade. Correct, but exponential: up to 113 calls for 6 days with k = 2.',
      listing: `function solve({ prices, k }) {
  const best = (day, own, left) => {
    if (day >= prices.length || left === 0) {
      return 0;
    }
    const skip = best(day + 1, own, left);
    if (own === 1) {
      return Math.max(skip, prices[day] + best(day + 1, 0, left - 1));
    }
    return Math.max(skip, -prices[day] + best(day + 1, 1, left));
  };
  return best(0, 0, k);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: capBruteNotes(ivHeader, 'k'),
      complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call on a real day with trades left makes two more, so the call tree grows exponentially (113 calls for 6 days with k = 2); the stack is n + 1 deep.' },
      run: ({ prices, k }, t) => bruteRun(prices, { cap: k, fee: 0, gap: 1 }, t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion, with best(day, own, left) stored in a days × 2 × (k + 1) table the first time it is found. There are 2nk states that matter, each worked out once, so the work is O(nk); the table takes O(nk) memory.',
      listing: `function solve({ prices, k }) {
  const memo = prices.map(() => [new Array(k + 1).fill(-1), new Array(k + 1).fill(-1)]);
  const best = (day, own, left) => {
    if (day >= prices.length || left === 0) {
      return 0;
    }
    if (memo[day][own][left] !== -1) {
      return memo[day][own][left];
    }
    const skip = best(day + 1, own, left);
    const act = own === 1 ? prices[day] + best(day + 1, 0, left - 1) : -prices[day] + best(day + 1, 1, left);
    memo[day][own][left] = Math.max(skip, act);
    return memo[day][own][left];
  };
  return best(0, 0, k);
}`,
      syntaxLines: [6, 9, 14, 16],
      notes: capMemoNotes(
        ivHeader,
        N(2, 'Creates the memo: per day, two rows (free, own) of k + 1 slots, −1 meaning "not worked out".', 'Each (day, own, left) state has one answer, so it only needs computing once.', 'prices.map builds fresh arrays for every day, sized by k.', 'A Map keyed by "day,own,left" also works, more slowly.', 'Memoisation over a three-part state.'),
        'k',
      ),
      complexity: { time: 'O(n·k)', space: 'O(n·k)', reason: 'There are 2 × n × k useful states, each solved once with two look-ups; the memo has 2n(k + 1) slots and the stack is n + 1 deep.' },
      run: ({ prices, k }, t) => memoRun(prices, { cap: k, fee: 0, gap: 1 }, t),
    },
  ],
  listing: `function solve({ prices, k }) {
  let after = [new Array(k + 1).fill(0), new Array(k + 1).fill(0)];
  for (let day = prices.length - 1; day >= 0; day--) {
    const cur = [new Array(k + 1).fill(0), new Array(k + 1).fill(0)];
    for (let left = 1; left <= k; left++) {
      cur[0][left] = Math.max(after[0][left], -prices[day] + after[1][left]);
      cur[1][left] = Math.max(after[1][left], prices[day] + after[0][left - 1]);
    }
    after = cur;
  }
  return after[0][k];
}`,
  syntaxLines: [8, 10, 12],
  notes: capOptNotes(
    ivHeader,
    N(2, 'Holds the values of the day after the current one: free and own, for 0 to k trades left.', 'Each day reads only the day after it, so a 2 × (k + 1) block replaces the table.', 'All zeros: after the last day nothing more can be earned.', 'A full n × 2 × (k + 1) table works too but keeps values that are never read again.', 'Rolling DP state in place of a table.'),
    N(4, 'Starts a fresh 2 × (k + 1) block for this day.', 'The next day’s block must stay unchanged while this one is built from it.', 'New arrays of zeros; the left = 0 slots stay 0.', 'Writing into after directly would mix today’s values into tomorrow’s.', 'Double-buffering two DP columns.'),
    'k',
  ),
  complexity: { time: 'O(n·k)', space: 'O(k)', reason: 'Each day fills 2k slots with constant work, and only two blocks of 2 × (k + 1) values are kept at a time.' },
  run: ({ prices, k }, t) => capsRun(prices, k, t),
  oracle: ({ prices, k }) => exhaust(prices, k, 0, false),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a stock’s price on each of n days and a number k. You may complete at most k trades (one purchase followed later by one sale), holding at most one share at a time. What is the largest total profit? Making no trades earns 0.',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 100 (the price on each day), and a whole number k from 0 to 2.',
    outputFormat: 'One whole number: the largest total profit with at most k trades.',
    intuition: 'This is stock III with the 2 replaced by k. The state best(day, own, left) still says everything the future needs; only the number of "left" values grows, from 3 to k + 1.',
    bruteForce: 'Recursion over (day, own, left) trying both choices each day: correct but exponential, up to 113 calls for 6 days with k = 2.',
    optimal: 'Walk from the last day back to the first, keeping a 2 × (k + 1) block for the next day and building the current day from it. O(n·k) time and O(k) memory.',
    edgeCases: ['k = 0: no trade may be made, so the answer is 0.', 'A single day: nothing can be sold after a purchase, so the answer is 0.', 'k at least n / 2: the limit can never bind, so the answer equals the unlimited (stock II) answer.'],
    mistakes: ['Allocating the memo with a fixed size of 3 copied from stock III instead of k + 1.', 'Not handling k = 0, where the loop over left never runs and the answer must be 0.', 'Spending a trade on both the purchase and the sale, which halves the allowance.'],
    hints: ['How does stock III change if 2 becomes any k?', 'How many states does each day have now?', 'When does the limit k stop mattering at all?'],
    interview: 'Present it as the general form of stocks II and III: state (day, own, left), the recurrence, then the rolling 2 × (k + 1) block. Mention that when k ≥ n / 2 you can switch to the unlimited greedy, which keeps huge k cheap.',
  },
  examples: [
    { name: 'Two trades', raw: { prices: '3, 11, 2, 7, 5, 13', k: '2' }, why: 'Buy 3 → sell 11 (+8), then buy 2 → sell 13 (+11): 19. Splitting the second trade would need a third.' },
    { name: 'One trade', raw: { prices: '3, 11, 2, 7, 5, 13', k: '1' }, why: 'Only one trade: buying at 2 and selling at 13 earns 11, the best single gain.' },
    { name: 'No trades allowed', raw: { prices: '4, 9, 1', k: '0' }, why: 'With k = 0 nothing may be bought, so the answer is 0 even though prices rise.' },
    { name: 'One day', raw: { prices: '7', k: '2' }, why: 'There is no later day to sell on, so the answer is 0.' },
  ],
  generate: (rand) => ({ prices: randomPrices(rand), k: S(randInt(rand, 0, 2)) }),
};

// ───────────────────────────── 441 Stock with a transaction fee ─────────────────────────────

interface PricesFee {
  readonly prices: number[];
  readonly fee: number;
}

/** A copy of `base` with the notes of the same lines replaced by `repl`. */
const swapNotes = (base: ReadonlyArray<LineNote>, repl: ReadonlyArray<LineNote>): LineNote[] =>
  base.map((n) => repl.find((r) => r.line === n.line) ?? n);

const feeHeader = N(
  1,
  'Declares solve, which takes the daily prices and the fee paid on every completed trade.',
  'The best profit depends on the prices in their order and on how much each trade costs.',
  'The input object is destructured so both values can be used by name.',
  'A plain function keeps the idea visible; the fee is read wherever a sale happens.',
  'Decision problems over days where every move has a cost.',
);

const feeNote = (line: number, what: string): LineNote =>
  N(line, what, 'The fee is charged once per trade; taking it at the sale charges every completed trade exactly once.', 'Subtracts fee from the sale price before adding the rest of the profit.', 'Charging it at the purchase instead gives the same answers, as long as it is charged only once.', 'DP transitions where one of the moves carries a cost.');

export const stockFee: AlgorithmDef<PricesFee, number> = {
  id: 'stock-fee',
  title: 'Best time to buy and sell stock with a transaction fee',
  source: credit(264, 'Best time to buy and sell stock with transaction fees', 441, 'best-time-to-buy-and-sell-stock-with-cooldown-and-transaction-fees'),
  family: 'dp',
  catalogueIds: ['t0264'],
  fields: [pricesField, { name: 'fee', label: 'Fee per trade', hint: 'A whole number from 0 to 100.' }],
  limits: '1 to 6 prices, each from 0 to 100, and a fee from 0 to 100. (The original allows up to 100,000 days and prices and fees up to 10,000; Odyssey stops at 6 days so the plain recursion, which makes 127 calls (about 380 steps) for 6 days, stays short enough to watch.)',
  parse(raw) {
    const p = parsePrices(raw['prices']);
    if (!p.ok) return p;
    const fee = intValue(raw['fee'], 'fee', 0, 100);
    return fee.ok ? { ok: true, input: { prices: p.input, fee: fee.input } } : fee;
  },
  optimalName: 'Backwards loop with two running values',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion over day and holding',
      idea: 'Exactly the stock II recursion, best(day, own), except that a sale earns the price minus the fee. Each day branches two ways, so the calls double with every day (127 for 6 days).',
      listing: `function solve({ prices, fee }) {
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    const skip = best(day + 1, own);
    if (own === 1) {
      return Math.max(skip, prices[day] - fee + best(day + 1, 0));
    }
    return Math.max(skip, -prices[day] + best(day + 1, 1));
  };
  return best(0, 0);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: swapNotes(iiBrute.notes, [feeHeader, feeNote(8, 'Prices selling today after paying the fee, and returns the better of selling and waiting.')]),
      complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call on a real day makes two more, so the call tree has 2ⁿ⁺¹ − 1 calls (127 for 6 days); the call stack is n + 1 deep.' },
      run: ({ prices, fee }, t) => bruteRun(prices, { cap: null, fee, gap: 1 }, t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion with best(day, own) stored in a days × 2 table the first time it is found. Only 2n states exist, so the work drops to O(n); the table and the stack take O(n) memory.',
      listing: `function solve({ prices, fee }) {
  const memo = prices.map(() => [-1, -1]);
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    if (memo[day][own] !== -1) {
      return memo[day][own];
    }
    const skip = best(day + 1, own);
    const act = own === 1 ? prices[day] - fee + best(day + 1, 0) : -prices[day] + best(day + 1, 1);
    memo[day][own] = Math.max(skip, act);
    return memo[day][own];
  };
  return best(0, 0);
}`,
      syntaxLines: [6, 9, 14, 16],
      notes: swapNotes(iiMemo.notes, [feeHeader, feeNote(11, 'Prices the action open in this state: sell (paying the fee) if holding, buy if free.')]),
      complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 2n (day, own) states, each solved once with two look-ups; the memo has 2n slots and the call stack is n + 1 deep.' },
      run: ({ prices, fee }, t) => memoRun(prices, { cap: null, fee, gap: 1 }, t),
    },
  ],
  listing: `function solve({ prices, fee }) {
  let free = 0;
  let own = 0;
  for (let day = prices.length - 1; day >= 0; day--) {
    const newFree = Math.max(free, -prices[day] + own);
    const newOwn = Math.max(own, prices[day] - fee + free);
    free = newFree;
    own = newOwn;
  }
  return free;
}`,
  syntaxLines: [9, 11],
  notes: swapNotes(stockII.notes, [feeHeader, feeNote(6, 'Works out the holding state for this day: keep the share, or sell it and pay the fee.')]),
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One backwards pass with two Math.max calls per day, and only two running values are kept instead of a 2 × n table.' },
  run: ({ prices, fee }, t) => twoValueRun(prices, fee, t),
  oracle: ({ prices, fee }) => exhaust(prices, Infinity, fee, false),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a stock’s price on each of n days and a fee. You may make as many trades as you like, holding at most one share at a time, but every completed trade (one purchase and its sale) costs the fee once. What is the largest total profit? Making no trades earns 0.',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 100 (the price on each day), and a whole number fee from 0 to 100.',
    outputFormat: 'One whole number: the largest total profit after fees.',
    intuition: 'It is stock II with a cost on each trade. The state (day, own) is unchanged; only the selling move now earns price − fee. The fee makes many small trades worse than one long one, which is why the simple "take every rise" rule stops working.',
    bruteForce: 'The stock II recursion with the fee subtracted at each sale: correct but exponential, 127 calls for 6 days.',
    optimal: 'Walk from the last day back to the first with two running values (free, holding), subtracting the fee in the selling option. O(n) time and O(1) memory.',
    edgeCases: ['A fee of 0: the answer is the same as stock II.', 'A fee larger than any possible gain: no trade pays off and the answer is 0.', 'Several small rises in a row: one long trade pays the fee once and beats many short ones.'],
    mistakes: ['Charging the fee on both the purchase and the sale, which counts it twice.', 'Using the greedy "add every rise" rule, which ignores that each trade pays the fee.', 'Letting the profit of a trade go below 0 and still taking it — waiting must always be an option.'],
    hints: ['Which single move in stock II changes when trading costs money?', 'Is it better to pay the fee once on a long rise or several times on short ones?', 'Where exactly does the fee appear in the two transitions?'],
    interview: 'Say it is stock II with one change, show where the fee enters the recurrence, and note it must be charged once per trade (on the buy or on the sell, not both). The two-variable loop is the expected final answer.',
  },
  examples: [
    { name: 'Fee merges trades', raw: { prices: '1, 6, 4, 10, 8, 12', fee: '3' }, why: 'Three short trades earn (5 − 3) + (6 − 3) + (4 − 3) = 6; one trade 1 → 12 earns 11 − 3 = 8, the best.' },
    { name: 'Two big rises', raw: { prices: '2, 12, 5, 15', fee: '3' }, why: 'Two trades earn (10 − 3) + (10 − 3) = 14, more than one trade 2 → 15 at 13 − 3 = 10.' },
    { name: 'No fee', raw: { prices: '1, 6, 4, 10, 8, 12', fee: '0' }, why: 'Without a fee every rise is worth taking: 5 + 6 + 4 = 15, the stock II answer.' },
    { name: 'Fee too high', raw: { prices: '5, 9, 3, 11', fee: '20' }, why: 'The biggest possible gain is 8, below the fee of 20, so not trading is best: 0.' },
    { name: 'One day', raw: { prices: '8', fee: '1' }, why: 'There is no later day to sell on, so the answer is 0.' },
  ],
  generate: (rand) => ({ prices: randomPrices(rand), fee: S(rand() < 0.15 ? randInt(rand, 0, 100) : randInt(rand, 0, 12)) }),
};

// ───────────────────────────── 442 Stock with a cooldown day ─────────────────────────────

const COOL: Variant = { cap: null, fee: 0, gap: 2 };

/** The optimal loop with a cooldown: free needs the next day, a sale needs the day after that. */
function coolRun(prices: ReadonlyArray<number>, t: Tracer): number {
  const n = prices.length;
  const labels = stateRows(COOL);
  const table: Cell[][] = labels.map(() => [...new Array<Cell>(n).fill(null), null]);
  let keep = n;
  const pic = (cur: Pos | null, deps: ReadonlyArray<Pos> = []) => stockPic(prices, labels, table, cur, deps, keep);
  const put = (r: number, c: number, x: number) => {
    const row = table[r];
    if (row !== undefined) row[c] = x;
  };
  let free1 = 0;
  put(0, n, 0);
  t.emit('init', 2, 'free1 = 0: the free value of the next day; after the last day nothing more can be earned.', pic([0, n]), [['free1', free1]]);
  let free2 = 0;
  t.emit('init', 3, 'free2 = 0: the free value two days ahead, where a sale lands after its cooldown day. Past the end it is 0 too.', pic(null), [['free2', free2]]);
  let own1 = 0;
  put(1, n, 0);
  t.emit('init', 4, 'own1 = 0: the holding value of the next day; a share held past the end is worth nothing.', pic([1, n]), [['own1', own1]]);
  for (let day = n - 1; ; day--) {
    keep = day + 2;
    t.emit('loop', 5, day >= 0 ? `Day ${S(day)}: work out both states from days ${S(day + 1)} and ${S(day + 2)}.` : 'Every day has been worked out, so the loop ends.', pic(null), [['day', day]]);
    if (day < 0) break;
    const p = at(prices, day);
    const free = Math.max(free1, -p + own1);
    t.emit('free', 6, `Free on day ${S(day)}: wait (${S(free1)}) or buy (−${S(p)} + ${S(own1)} = ${S(own1 - p)}) → ${S(free)}.`, pic([0, day], [[0, day + 1], [1, day + 1]]), [['free', free]]);
    const own = Math.max(own1, p + free2);
    const deps: Pos[] = [[1, day + 1]];
    if (day + 2 <= n) deps.push([0, day + 2]);
    t.emit('own', 7, `Own on day ${S(day)}: hold (${S(own1)}) or sell, skip a day, and be free on day ${S(day + 2)} (${S(p)} + ${S(free2)} = ${S(p + free2)}) → ${S(own)}.`, pic([1, day], deps), [['own', own]]);
    free2 = free1;
    t.emit('shift', 8, `free2 = ${S(free2)}: day ${S(day + 1)} is now two days after the next day to work out.`, pic(null), [['free2', free2]]);
    free1 = free;
    put(0, day, free);
    t.emit('shift', 9, `free1 = ${S(free1)}: it now belongs to day ${S(day)}.`, pic([0, day]), [['free1', free1]]);
    own1 = own;
    put(1, day, own);
    t.emit('shift', 10, `own1 = ${S(own1)}: it now belongs to day ${S(day)}.`, pic([1, day]), [['own1', own1]]);
  }
  keep = 1;
  t.emit('done', 12, `Starting on day 0 with no share, the most profit is ${S(free1)}.`, pic([0, 0]), [['answer', free1]]);
  return free1;
}

const coolHeader = N(
  1,
  'Declares solve, which takes the list of daily prices.',
  'With unlimited trades and a rest day after each sale, the answer depends only on the prices.',
  'The input object is destructured so the list can be used by its name.',
  'A plain function keeps the idea visible; the cooldown is built into the recurrence.',
  'Decision problems over days where a move blocks the next day.',
);

const coolBase = (line: number): LineNote =>
  N(line, 'Checks whether the days have run out.', 'After the last day nothing can be bought or sold.', 'Uses >= because a sale jumps two days ahead and can land one past the end.', 'Testing === would miss day n + 1 and read outside the list.', 'Base cases of recursions that can skip ahead.');

const coolSell = (line: number, what: string): LineNote =>
  N(line, what, 'After a sale the next day is a forced rest, so the next free decision is on day + 2.', 'Adds the price to best(day + 2, 0) — two days ahead instead of one.', 'Keeping a third "resting" state that lasts one day is an equivalent way to model it.', 'DP transitions where a move blocks the following step.');

export const stockCooldown: AlgorithmDef<Prices, number> = {
  id: 'stock-cooldown',
  title: 'Best time to buy and sell stock with a cooldown day',
  source: credit(210, 'Best Time to Buy and Sell Stock with Cooldown', 442, 'best-time-to-buy-and-sell-stock-with-cooldown'),
  family: 'dp',
  catalogueIds: ['t0210'],
  fields: [pricesField],
  limits: '1 to 6 prices, each from 0 to 100. (The original allows up to 5,000 days and prices up to 1,000; Odyssey stops at 6 so the plain recursion, which makes 73 calls (about 220 steps) for 6 days, stays short enough to watch, like the other stock problems.)',
  parse(raw) {
    const p = parsePrices(raw['prices']);
    return p.ok ? { ok: true, input: { prices: p.input } } : p;
  },
  optimalName: 'Backwards loop with three running values',
  approaches: [
    {
      key: 'brute',
      name: 'Plain recursion over day and holding',
      idea: 'The stock II recursion best(day, own), except that a sale jumps to day + 2 because the day after a sale is a rest day. Each day still branches two ways, so the calls grow exponentially (73 for 6 days).',
      listing: `function solve({ prices }) {
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    const skip = best(day + 1, own);
    if (own === 1) {
      return Math.max(skip, prices[day] + best(day + 2, 0));
    }
    return Math.max(skip, -prices[day] + best(day + 1, 1));
  };
  return best(0, 0);
}`,
      syntaxLines: [5, 9, 11, 13],
      notes: swapNotes(iiBrute.notes, [coolHeader, coolBase(3), coolSell(8, 'Prices selling today, then resting tomorrow, and returns the better of selling and waiting.')]),
      complexity: { time: 'O(2ⁿ)', space: 'O(n)', reason: 'Every call on a real day makes two more (a sale skips a day, so a little fewer than stock II): 73 calls for 6 days; the stack is n + 1 deep.' },
      run: ({ prices }, t) => bruteRun(prices, COOL, t),
    },
    {
      key: 'better',
      name: 'Recursion with a memo table',
      idea: 'The same recursion with best(day, own) stored in a days × 2 table the first time it is found. Only 2n states exist, so the work is O(n); the table and the stack take O(n) memory.',
      listing: `function solve({ prices }) {
  const memo = prices.map(() => [-1, -1]);
  const best = (day, own) => {
    if (day >= prices.length) {
      return 0;
    }
    if (memo[day][own] !== -1) {
      return memo[day][own];
    }
    const skip = best(day + 1, own);
    const act = own === 1 ? prices[day] + best(day + 2, 0) : -prices[day] + best(day + 1, 1);
    memo[day][own] = Math.max(skip, act);
    return memo[day][own];
  };
  return best(0, 0);
}`,
      syntaxLines: [6, 9, 14, 16],
      notes: swapNotes(iiMemo.notes, [coolHeader, coolBase(4), coolSell(11, 'Prices the action open in this state: sell and rest a day if holding, buy if free.')]),
      complexity: { time: 'O(n)', space: 'O(n)', reason: 'There are 2n (day, own) states, each solved once with two look-ups; the memo has 2n slots and the call stack is n + 1 deep.' },
      run: ({ prices }, t) => memoRun(prices, COOL, t),
    },
  ],
  listing: `function solve({ prices }) {
  let free1 = 0;
  let free2 = 0;
  let own1 = 0;
  for (let day = prices.length - 1; day >= 0; day--) {
    const free = Math.max(free1, -prices[day] + own1);
    const own = Math.max(own1, prices[day] + free2);
    free2 = free1;
    free1 = free;
    own1 = own;
  }
  return free1;
}`,
  syntaxLines: [11, 13],
  notes: [
    coolHeader,
    N(2, 'Holds the best profit from the next day onwards with no share (free).', 'Waiting while free, and buying, both continue from the next day.', 'Starts at 0: after the last day nothing more can be earned.', 'A full table of n + 2 rows works too but keeps values that are never read again.', 'Rolling variables in place of a DP table.'),
    N(3, 'Holds the free value two days ahead.', 'A sale is followed by a rest day, so selling continues from day + 2.', 'Starts at 0, which also covers day n + 1 past the end.', 'This third variable is the only extra memory the cooldown costs over stock II.', 'Rolling windows that look back more than one step.'),
    N(4, 'Holds the best profit from the next day onwards while holding a share.', 'Buying today continues from the next day holding a share.', 'Starts at 0: a share held past the end is worth nothing.', 'own two days ahead is never read, so it needs no variable.', 'Rolling variables in place of a DP table.'),
    N(5, 'Visits the days from last to first.', 'Each day is built from the one or two days after it, so later days must be finished first.', 'A counting loop running backwards; one day still runs once.', 'Going backwards matches the memo’s recursion, so the two are easy to compare.', 'Bottom-up DP filled in the order the recursion returns.'),
    N(6, 'Works out the free state for this day: wait, or buy at today’s price.', 'Buying has no cooldown, so it continues from the next day holding a share.', 'Math.max of free1 and own1 − price.', 'A new local name keeps free1 unchanged until both states are done.', 'Two-state DP transitions.'),
    N(7, 'Works out the holding state: keep the share, or sell it and rest tomorrow.', 'The day after a sale is a forced rest, so selling continues from free two days ahead.', 'Math.max of own1 and price + free2.', 'Reading free1 here would ignore the cooldown and give the stock II answer.', 'DP transitions where a move blocks the following step.'),
    N(8, 'Moves the "two days ahead" value back one day.', 'For the previous day, the current next day becomes two days ahead.', 'Copies free1 into free2 before free1 is overwritten.', 'Doing this after line 9 would lose the old free1 — the order matters.', 'Shifting a window of remembered values.'),
    N(9, 'Moves the free value back one day.', 'For the previous day, this day is now "the next day".', 'Copies the new free value into free1.', 'A destructuring assignment can shift all three values in one line.', 'Shifting rolling DP values.'),
    N(10, 'Moves the holding value back one day.', 'Both states must move together so they always describe the same day.', 'Copies the new own value into own1.', 'own needs no two-days-ahead copy because buying has no cooldown.', 'Shifting rolling DP values.'),
    N(12, 'Returns the best profit starting on day 0 with no share.', 'After the loop free1 belongs to day 0, which is where the trader starts.', 'A plain return of the running value.', 'own1 would describe starting with a free share, which is not the question.', 'The end of a bottom-up DP.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One backwards pass with two Math.max calls per day, and only three running values are kept instead of a 2 × n table.' },
  run: ({ prices }, t) => coolRun(prices, t),
  oracle: ({ prices }) => exhaust(prices, Infinity, 0, true),
  format: (o) => S(o),
  teaching: {
    statement: 'You are given a stock’s price on each of n days. You may make as many trades as you like, holding at most one share at a time, but after you sell you must wait one full day before buying again. What is the largest total profit? Making no trades earns 0.',
    inputFormat: 'A list of 1 to 6 whole numbers from 0 to 100: the price on each day, first to last.',
    outputFormat: 'One whole number: the largest total profit.',
    intuition: 'It is stock II with one change: a sale on day d means the next decision with cash in hand is on day d + 2. The state (day, own) stays the same; only the selling transition skips a day.',
    bruteForce: 'The stock II recursion with the sale jumping to day + 2: correct but exponential (73 calls for 6 days).',
    optimal: 'Walk from the last day back to the first keeping three values — free one day ahead, free two days ahead, holding one day ahead — and update them each day. O(n) time and O(1) memory.',
    edgeCases: ['A single day: nothing can be sold after a purchase, so the answer is 0.', 'Falling or flat prices: no trade helps and the answer is 0.', 'A sale followed by a dip the very next day: the dip cannot be bought, so one longer trade may be better.'],
    mistakes: ['Jumping to day + 1 after a sale, which ignores the cooldown and gives the stock II answer.', 'Putting the cooldown after a purchase instead of after a sale.', 'Testing day === n in the base case, which misses day n + 1 after a sale on the last day.'],
    hints: ['Which transition in stock II does the rest day change?', 'After selling on day d, on which day can you next decide with cash in hand?', 'How many days ahead does each state read, and how many values must the loop keep?'],
    interview: 'Present it as stock II with the selling move jumping two days, then keep three rolling values. A common alternative is three states (holding, just sold, resting) moving forward; mention that it is the same recurrence written the other way.',
  },
  examples: [
    { name: 'Rest day blocks a rebuy', raw: { prices: '2, 7, 3, 9' }, why: 'Without a cooldown 2 → 7 and 3 → 9 would earn 11, but day 2 is a rest day after selling on day 1. One trade 2 → 9 earns 7.' },
    { name: 'Room for the rest day', raw: { prices: '1, 4, 2, 2, 8' }, why: 'Sell 1 → 4 on day 1, rest on day 2, buy at 2 on day 3, sell at 8 on day 4: 3 + 6 = 9.' },
    { name: 'Only falling', raw: { prices: '9, 6, 6, 1' }, why: 'No later price is higher, so no trade helps: 0.' },
    { name: 'One day', raw: { prices: '3' }, why: 'There is no later day to sell on, so the answer is 0.' },
  ],
  generate: (rand) => ({ prices: randomPrices(rand) }),
};

/** DP on stocks, in sheet order (437, the single trade, is stockBuySell in ../stock-buy-sell.ts). */
export const DP_STOCKS = [stockII, stockIII, stockIV, stockFee, stockCooldown] as const;
