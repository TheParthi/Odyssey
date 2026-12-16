import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly coins: number[];
}

const MAX_N = 6;
const MAX_COIN = 10;

const header = solveNote(
  'returns, in increasing order, every total that some non-empty group of the coins adds up to',
  'n (how many coins) and coins (their values)',
  'A plain function; the work is a search or a table of reachable totals.',
  'Payments: which exact amounts can be paid with the notes in a wallet, without change.',
);

export const moneySums = problem<In, number[]>({
  id: 'money-sums',
  title: 'Money Sums',
  source: restCredit(1136, 'Money Sums', [
    tufPage('money-sums', 'Money Sums'),
    page('CSES Problem Set: "Money Sums"', 'https://cses.fi/problemset/task/1745'),
  ]),
  family: 'dp',
  catalogueIds: ['t1136'],
  fields: [
    { name: 'n', label: 'Coins n', hint: `A whole number from 1 to ${String(MAX_N)}: how many coins there are.` },
    { name: 'coins', label: 'Coin values', hint: `Exactly n whole numbers from 1 to ${String(MAX_COIN)}, separated by commas.` },
  ],
  limits: `1–${String(MAX_N)} coins, each worth 1 to ${String(MAX_COIN)}. (The original allows 100 coins worth up to 1000 each; these sizes keep every table cell and every choice visible.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    const c = intList(raw['coins'], 'coins', { min: 1, max: MAX_N, lo: 1, hi: MAX_COIN });
    if (!c.ok) return c;
    if (c.input.length !== n.input) return err('coins', `n is ${S(n.input)}, but ${S(c.input.length)} coin values were given.`);
    return { ok: true, input: { n: n.input, coins: c.input } };
  },
  oracle({ coins }) {
    let reach = new Set<number>([0]);
    for (const c of coins) reach = new Set([...reach, ...[...reach].map((t) => t + c)]);
    reach.delete(0);
    return [...reach].sort((x, y) => x - y);
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['can'])) {
      const s = typeof v['s'] === 'number' ? v['s'] : null;
      return arrayViz((v['can'] as boolean[]).map((b) => (b ? 1 : 0)), { marks: s === null ? {} : { s }, highlight: s === null ? [] : [s], settled: [] });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.n ? v['i'] : null;
    return arrayViz(input.coins, { marks: i === null ? {} : { i }, highlight: i === null ? [] : [i] });
  },
  brute: {
    name: 'Take or skip each coin',
    idea: 'Decide coin by coin whether it goes into the group. After the last decision the running total is one subset sum; put every non-zero total in a set. There are 2^n ways to decide, so this only works for a handful of coins.',
    watch: ['sums', 'i', 'total'],
    listing: `function solve({ n, coins }) {
  const sums = new Set();
  function pick(i, total) {
    if (i === n) {
      if (total > 0) {
        sums.add(total);
      }
      return;
    }
    pick(i + 1, total + coins[i]);
    pick(i + 1, total);
  }
  pick(0, 0);
  return [...sums].sort((x, y) => x - y);
}`,
    notes: [
      header,
      N(2, 'Creates sums, the set of totals found so far.', 'Different groups can give the same total; a set keeps each once.', 'A Set ignores a value added a second time.', 'An array would need a duplicate check on every insert.', 'Collecting distinct results of a search.'),
      N(3, 'Defines pick(i, total): coins before i are decided and add up to total.', 'Each call makes one decision about coin i.', 'Two recursive calls, one per choice.', 'Counting through bitmasks 0 to 2^n - 1 visits the same groups.', 'Include/exclude recursion over a list.'),
      N(4, 'Checks whether every coin has been decided.', 'Only then is total the sum of one complete group.', 'i equals n after the last coin.', 'Recording totals at every call would also work but repeats them.', 'The base case of a subset recursion.'),
      N(5, 'Checks that the group was not empty.', 'Taking no coin gives 0, which the problem does not count.', 'All coins are positive, so total is 0 only for the empty group.', 'Removing 0 from the set at the end also works.', 'Leaving out the empty choice.'),
      N(6, 'Adds this group\'s total to the set.', 'It is one amount that can be paid exactly.', 'Set.add keeps it once even if found again.', 'Counting how often each total appears is a different question.', 'Recording a leaf of the search.'),
      N(8, 'Ends this branch of the search.', 'There are no more coins to decide.', 'A bare return goes back to the caller.', 'Falling through would read coins[n], which does not exist.', 'Leaving a base case.'),
      N(10, 'Takes coin i and moves on to the next coin.', 'Every group either contains coin i or not; this explores "contains".', 'total grows by coins[i] for this branch only.', 'Changing a shared total would need undoing after the call.', 'The include branch.'),
      N(11, 'Skips coin i and moves on to the next coin.', 'This explores the groups without coin i.', 'total is passed on unchanged.', 'The order of the two calls does not change the set.', 'The exclude branch.'),
      N(13, 'Starts the search at coin 0 with total 0.', 'Nothing has been decided yet.', 'One call explores all 2^n groups.', 'Starting from the last coin works the same.', 'Launching a recursive search.'),
      N(14, 'Returns the totals in increasing order.', 'The answer lists each reachable amount once, smallest first.', 'Spread the set into an array and sort numerically.', 'The default sort would order 10 before 9.', 'Turning a set into a sorted answer.'),
    ],
    complexity: { time: 'O(2^n · log)', space: 'O(n + S)', reason: 'All 2^n groups are visited (the log is the set and sort cost); the recursion is n deep and the set holds at most S totals, S the sum of all coins.' },
  },
  optimal: {
    name: 'Table of reachable totals (0/1 knapsack)',
    idea: 'Keep can[s]: is total s reachable with the coins seen so far? Start with only 0 reachable. For each coin, every reachable s makes s + coin reachable. Walk s downwards so one coin is not used twice in the same round.',
    watch: ['can', 'top', 'i', 's', 'out'],
    listing: `function solve({ n, coins }) {
  const total = coins.reduce((acc, c) => acc + c, 0);
  const can = Array(total + 1).fill(false);
  can[0] = true;
  let top = 0;
  for (let i = 0; i < n; i++) {
    top += coins[i];
    for (let s = top; s >= coins[i]; s--) {
      if (can[s - coins[i]]) {
        can[s] = true;
      }
    }
  }
  const out = [];
  for (let s = 1; s <= total; s++) {
    if (can[s]) {
      out.push(s);
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Adds up all coins into total, the largest possible amount.', 'The table needs one cell for every amount from 0 to total.', 'reduce sums the list, starting from 0.', 'Using the original upper bound (100 × 1000) would also work but wastes cells.', 'Sizing a subset-sum table.'),
      N(3, 'Creates can, with every amount marked unreachable.', 'can[s] will say whether some group of coins adds up to s.', 'An array of total + 1 false values.', 'A bitset shifted by each coin does the same faster in C++.', 'The table of a 0/1 knapsack.'),
      N(4, 'Marks amount 0 as reachable.', 'The empty group adds up to 0; every other total grows from it.', 'A single assignment.', 'Without it nothing could ever become reachable.', 'Seeding a reachability table.'),
      N(5, 'Starts top, the largest amount reachable so far, at 0.', 'No amount above top can be reached yet, so the inner loop starts there.', 'top grows by each coin as it is added.', 'Starting every pass at total also works, with more empty steps.', 'Trimming the range a DP pass needs to visit.'),
      N(6, 'Takes coin i into consideration.', 'After this pass, can covers all groups of the first i + 1 coins.', 'i runs over every coin once.', 'Order does not matter; any order gives the same table.', 'The outer loop of a 0/1 knapsack.'),
      N(7, 'Raises top by this coin.', 'Using every coin so far reaches at most this amount.', 'top += coins[i].', 'Skipping this would make the inner loop scan cells that cannot change.', 'Tracking the reachable range.'),
      N(8, 'Walks amount s from top down to the coin\'s value.', 'Going downwards reads cells from before this coin, so it is used at most once.', 's stops at coins[i], the smallest amount this coin can complete.', 'Going upwards would let one coin be used again and again (unbounded).', 'The inner loop of a 0/1 knapsack.'),
      N(9, 'Checks whether s minus this coin was reachable before.', 'If so, adding this coin to that group reaches s.', 'can[s - coins[i]] still holds the value from earlier coins.', 'A second copy of the table also works, at twice the memory.', 'The transition of a subset-sum DP.'),
      N(10, 'Marks amount s as reachable.', 'A group with this coin adds up to s.', 'Cells only turn true, never back.', 'Writing can[s] = can[s] || ... does the same in one line.', 'Filling a reachability table.'),
      N(14, 'Creates out, the list of answers.', 'Reachable amounts are collected in increasing order.', 'An empty array, filled by push.', 'Filtering indices of can gives the same list.', 'Reading a DP table back into an answer.'),
      N(15, 'Walks every amount s from 1 to total.', 'Amount 0 is the empty group and is not counted.', 'Increasing s gives the sorted order for free.', 'Starting at 0 would wrongly include the empty group.', 'Scanning a table in order.'),
      N(16, 'Checks whether s is reachable.', 'Only reachable amounts belong in the answer.', 'A plain read of can[s].', 'Nothing simpler decides it.', 'Selecting table cells that pass.'),
      N(17, 'Appends s to the answer.', 'Some group of coins adds up to exactly s.', 'push keeps increasing order.', 'Counting instead of listing answers how many totals there are.', 'Building a sorted output.'),
      N(20, 'Returns the reachable amounts.', 'Every amount has been checked.', 'out is already sorted and has no repeats.', 'Returning can itself would expose the table, not the answer.', 'The end of a subset-sum DP.'),
    ],
    complexity: { time: 'O(n · S)', space: 'O(S)', reason: 'Each of the n coins makes one pass over at most S + 1 amounts, S the sum of all coins; the table has S + 1 cells.' },
  },
  teaching: {
    statement: 'You have n coins with given values; coins of equal value are still separate coins. Using each coin at most once, list every total you can make by choosing at least one coin. Print each total once, smallest first.',
    inputFormat: 'n: how many coins. coins: their n values, each a positive whole number.',
    outputFormat: 'The reachable totals in increasing order, each once. Choosing no coins (total 0) does not count.',
    intuition: 'Totals are built one coin at a time: if s is reachable without a coin, s + coin is reachable with it. A table of booleans indexed by amount stores what is reachable so far, and it never needs more than the sum of all coins.',
    bruteForce: 'Try every group of coins (2^n of them) by deciding take or skip for each, and keep the totals in a set: O(2^n) time.',
    optimal: 'A 0/1 knapsack table can[s], updated once per coin with s walking downwards: O(n · S) time and O(S) memory, S = sum of the coins (at most 100,000 in the original).',
    edgeCases: ['n = 1 → the only total is that coin\'s value.', 'Equal coins (2 and 2) can be used together: 4 is reachable.', 'Many groups can give the same total; it is listed once.', 'Total 0 (no coins) is left out.'],
    mistakes: ['Walking s upwards, which uses the same coin several times.', 'Including 0 in the answer.', 'Sizing the table by the largest coin instead of the sum of all coins.'],
    hints: ['If you know every total reachable with the first k coins, what does coin k + 1 add?', 'How large can a total possibly be? That bounds the table.'],
    interview: 'Recognise subset sum. Explain why the inner loop runs downwards (each coin once). Mention the size: 100 coins × 100,000 amounts is ten million steps, fine; a bitset makes it about 64 times faster.',
  },
  examples: [
    { name: 'Equal coins add up together', raw: { n: '4', coins: '4, 2, 5, 2' }, why: 'The two 2s are separate coins, so 4 + 2 + 2 = 8 is reachable; nine totals in all.' },
    { name: 'One coin', raw: { n: '1', coins: '7' }, why: 'The smallest case: the only total is 7.' },
    { name: 'Gaps in the totals', raw: { n: '3', coins: '3, 1, 9' }, why: 'Some amounts (2, 5 to 8, 11) cannot be paid at all; the table shows the holes.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.5 ? 4 : MAX_COIN;
    return { n: S(n), coins: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
});
