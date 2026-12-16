import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly c0: number;
  readonly d0: number;
  readonly specials: number[][];
}

const header = solveNote(
  'returns the largest profit that n units of base material can earn from basic and special items',
  'n, c0, d0 and specials',
  'A plain function is enough; the state is how much base material is left after each choice.',
  'Production planning: a shared budget split between an unlimited product and products with their own limited stock.',
);

/** The special item types as a table, with the type being decided lit. */
function typesPic(specials: ReadonlyArray<ReadonlyArray<number>>, t: unknown): Viz {
  const row = typeof t === 'number' && t < specials.length ? t : -1;
  return gridViz(
    specials.map((r) => r.map((x) => S(x))),
    {
      rowLabels: specials.map((_, i) => `type ${S(i + 1)}`),
      colLabels: ['a (stock)', 'b (stock per item)', 'c (base per item)', 'd (profit)'],
      tones: specials.map((r, i) => r.map(() => (i === row ? ('on' as const) : i < row || row < 0 ? ('done' as const) : ('plain' as const)))),
      current: row >= 0 ? [row, 0] : null,
      depsLabel: 'the type whose count is being chosen',
    },
  );
}

/** Parses lines of four whole numbers a b c d, one special type per line. */
function parseSpecials(raw: string | undefined): Parsed<number[][]> {
  const lines = (raw ?? '').split(/\n|;/).map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('specials', 'Enter at least one special type as four numbers "a b c d".');
  if (lines.length > 3) return err('specials', `${S(lines.length)} special types is over the limit of 3.`);
  const rows: number[][] = [];
  for (const line of lines) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 4) return err('specials', `"${line}" should hold exactly four numbers: a b c d.`);
    const row: number[] = [];
    for (const p of parts) {
      if (!/^\d+$/.test(p)) return err('specials', `"${p}" is not a whole number.`);
      const x = Number(p);
      if (x < 1 || x > 10) return err('specials', `${S(x)} in "${line}" is outside 1 to 10.`);
      row.push(x);
    }
    rows.push(row);
  }
  return { ok: true, input: rows };
}

export const maximumItemProfit = problem<In, number>({
  id: 'maximum-item-profit',
  title: 'Maximum Item Profit',
  source: restCredit(1173, 'Maximum Item Profit', [tufPage('maximum-item-profit', 'Maximum Item Profit')]),
  family: 'dp',
  catalogueIds: ['t1173'],
  fields: [
    { name: 'n', label: 'Base material n', hint: 'A whole number from 1 to 10.' },
    { name: 'c0', label: 'Basic item cost c0', hint: 'Base material one basic item uses, 1 to 10.' },
    { name: 'd0', label: 'Basic item profit d0', hint: 'Profit of one basic item, 1 to 10.' },
    { name: 'specials', label: 'Special types', hint: 'One type per line (or separated by ;), four numbers a b c d from 1 to 10 each; 1 to 3 types. m is the number of lines.' },
  ],
  limits: 'n from 1 to 10; 1 to 3 special types (m is the number of rows); c0, d0, a, b, c, d from 1 to 10. (The original allows n up to 1000, m up to 10 and values up to 100; these sizes keep the brute-force search and the whole table visible.)',
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, 10);
    if (!n.ok) return n;
    const c0 = intValue(raw['c0'], 'c0', 1, 10);
    if (!c0.ok) return c0;
    const d0 = intValue(raw['d0'], 'd0', 1, 10);
    if (!d0.ok) return d0;
    const sp = parseSpecials(raw['specials']);
    if (!sp.ok) return sp;
    return { ok: true, input: { n: n.input, c0: c0.input, d0: d0.input, specials: sp.input } };
  },
  oracle({ n, c0, d0, specials }) {
    const caps: number[] = specials.map((r) => Math.floor((r[0] ?? 0) / (r[1] ?? 1)));
    const counts: number[] = specials.map((): number => 0);
    let best = 0;
    let finished = false;
    while (!finished) {
      let used = 0;
      let gain = 0;
      specials.forEach((r, i) => {
        used += (counts[i] ?? 0) * (r[2] ?? 0);
        gain += (counts[i] ?? 0) * (r[3] ?? 0);
      });
      for (let basic = 0; used + basic * c0 <= n; basic++) best = Math.max(best, gain + basic * d0);
      let p = 0;
      while (p < counts.length && (counts[p] ?? 0) === (caps[p] ?? 0)) {
        counts[p] = 0;
        p++;
      }
      if (p === counts.length) finished = true;
      else counts[p] = (counts[p] ?? 0) + 1;
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const dp = Array.isArray(v['dp']) ? (v['dp'] as number[]) : [];
    const j = v['j'];
    const k = v['k'];
    const c = v['c'];
    const marks: Record<string, number> = {};
    const highlight: number[] = [];
    if (typeof j === 'number' && j >= 0 && j < dp.length) {
      marks['j'] = j;
      highlight.push(j);
      if (typeof k === 'number' && typeof c === 'number' && j - k * c >= 0) highlight.push(j - k * c);
    }
    return dp.length === 0 ? typesPic(input.specials, null) : arrayViz(dp, { marks, highlight });
  },
  brute: {
    name: 'Try every count of every special type',
    idea: 'Go through the special types one at a time and try every number of copies the stock and the remaining material allow. When all types are decided, spend whatever material is left on basic items. Keep the best total. Correct, but the number of count combinations multiplies across types.',
    watch: ['t', 'left', 'k', 'res'],
    pic(v, input) {
      return typesPic(input.specials, v['t']);
    },
    listing: `function solve({ n, c0, d0, specials }) {
  function best(t, left) {
    if (t === specials.length) {
      return Math.floor(left / c0) * d0;
    }
    const [a, b, c, d] = specials[t];
    let res = 0;
    for (let k = 0; k * b <= a && k * c <= left; k++) {
      res = Math.max(res, k * d + best(t + 1, left - k * c));
    }
    return res;
  }
  return best(0, n);
}`,
    notes: [
      header,
      N(2, 'Enters best(t, left): the most profit from types t onwards with left material.', 'Later choices depend only on which type is next and how much material remains.', 't is the index of the next special type; left is the unused base material.', 'Passing the profit so far and keeping a global maximum works too.', 'Recursion over item types with a budget.'),
      N(3, 'Checks whether every special type has been decided.', 'Then only basic items remain to spend the material on.', 't equal to the number of types means none are left.', 'Treating the basic item as one more type in the loop would also work.', 'The base case of a choice recursion.'),
      N(4, 'Spends all remaining material on basic items.', 'Basic items are unlimited and always profitable, so as many as fit is best.', 'floor(left / c0) copies, each earning d0.', 'Looping over every basic count gives the same maximum more slowly.', 'Filling the rest of a budget with an unlimited item.'),
      N(6, 'Reads the four numbers of special type t.', 'The stock limits and costs decide which counts are possible.', 'a is the stock, b the stock per item, c the base per item, d the profit.', 'Indexing specials[t][0] and so on works but reads worse.', 'Unpacking a record of item data.'),
      N(7, 'Starts the best profit for this state at zero.', 'Choosing zero copies is always possible, so the loop will raise it.', 'res = 0 is below any real result.', 'Starting at -Infinity is needed only if a state can be infeasible.', 'Seeding a running maximum.'),
      N(8, 'Tries k copies of type t, from none upward.', 'Every count that fits both the type\'s own stock and the base material is a choice.', 'k * b <= a respects the stock; k * c <= left respects the material.', 'Computing the cap as min(floor(a/b), floor(left/c)) first is equivalent.', 'Enumerating the counts of a bounded item.'),
      N(9, 'Keeps the better of the old best and making k copies.', 'k copies earn k * d and leave left - k * c material for later types.', 'Recurses to type t + 1 and adds this type\'s profit.', 'Memoising best on (t, left) turns this into the dynamic programme.', 'Combining a choice with the best of what follows.'),
      N(11, 'Returns the best profit from type t onwards.', 'The caller adds its own choice to this value.', 'res holds the maximum over every count of type t.', 'Storing it in a table first would avoid recomputing equal states.', 'Returning the result of a choice recursion.'),
      N(13, 'Starts with type 0 and all n units of material.', 'Nothing has been made yet.', 'best(0, n) searches all combinations and returns the maximum.', 'Starting from the last type and going backwards works just as well.', 'The entry call of a recursion.'),
    ],
    complexity: { time: 'O((n+1)^m)', space: 'O(m)', reason: 'Each of the m types can take up to n + 1 counts, so the search can visit (n+1)^m combinations; the recursion is m deep.' },
  },
  optimal: {
    name: 'Budget table, one type at a time',
    idea: 'Let dp[j] be the best profit using at most j units of material. Start with basic items only: dp[j] = floor(j / c0) * d0. Then add each special type as a bounded choice: for every budget j, from high to low, try making k copies on top of dp[j - k * c]. Going from high j to low keeps each type from being used twice in one round.',
    watch: ['dp', 'j', 'most', 'k', 'c'],
    listing: `function solve({ n, c0, d0, specials }) {
  const dp = [];
  for (let j = 0; j <= n; j++) {
    dp.push(Math.floor(j / c0) * d0);
  }
  for (const [a, b, c, d] of specials) {
    const most = Math.floor(a / b);
    for (let j = n; j >= 0; j--) {
      for (let k = 1; k <= most && k * c <= j; k++) {
        dp[j] = Math.max(dp[j], dp[j - k * c] + k * d);
      }
    }
  }
  return dp[n];
}`,
    notes: [
      header,
      N(2, 'Creates the budget table dp.', 'dp[j] will hold the best profit with at most j units of material.', 'An empty array filled for budgets 0 to n below.', 'A Map keyed by budget works too but an array is natural here.', 'Setting up a one-dimensional knapsack table.'),
      N(3, 'Visits every budget from 0 to n.', 'Each budget needs a starting value before special types are added.', 'j runs over 0, 1, …, n.', 'Array.from with a mapping function does the same in one line.', 'Filling a table row by index.'),
      N(4, 'Fills budget j using basic items only.', 'Basic items are unlimited, so as many as fit is the best basic-only profit.', 'floor(j / c0) copies times d0 profit each.', 'An unbounded-knapsack loop over j would give the same values.', 'Initialising a DP with the unlimited option.'),
      N(6, 'Takes the next special type and its four numbers.', 'Types are added to the table one at a time.', 'Destructures [a, b, c, d] from each row of specials.', 'Indexing with a counter t would also work.', 'Processing groups in a grouped knapsack.'),
      N(7, 'Works out how many copies the type\'s own stock allows.', 'Each copy uses b of the a units of this type\'s resource.', 'most = floor(a / b).', 'Testing k * b <= a in the inner loop gives the same limit.', 'Turning a resource limit into a count limit.'),
      N(8, 'Visits budgets from n down to 0.', 'Going downward means dp[j - k * c] still holds the value before this type, so the type is never counted twice.', 'j starts at n and decreases.', 'A copy of the table for the previous round allows any order.', 'The reverse loop of a bounded or 0/1 knapsack.'),
      N(9, 'Tries making k copies of this type within budget j.', 'Any count from 1 up to the stock limit that fits in j is a candidate.', 'k <= most respects the stock; k * c <= j respects the budget.', 'Splitting counts into powers of two would cut the work for large stocks.', 'Enumerating the counts of a bounded item.'),
      N(10, 'Keeps the better of the old dp[j] and k copies plus the best of the rest.', 'k copies earn k * d and leave j - k * c for everything already in the table.', 'Math.max compares the current value with dp[j - k * c] + k * d.', 'Writing to a new table would avoid the need for the reverse order.', 'The transition of a bounded knapsack.'),
      N(14, 'Returns the best profit with the whole n units.', 'dp[n] includes every option with at most n material used.', 'dp[n] after all types have been added.', 'Taking the maximum over all dp[j] is the same, since dp only grows with j.', 'Reading the answer from a DP table.'),
    ],
    complexity: { time: 'O(m * n * K)', space: 'O(n)', reason: 'For each of the m types and each of the n + 1 budgets, up to K = max(a / b) counts are tried; only one table of n + 1 values is kept.' },
  },
  teaching: {
    statement: 'You have n units of base material. A basic item costs c0 units and earns d0, and you can make as many as the material allows. There are also m special item types: type i has its own stock of a_i units of a private resource; one copy uses b_i of that stock plus c_i units of base material and earns d_i. Choose how many of each item to make, using at most n base material, to earn the largest total profit.',
    inputFormat: 'n, c0, d0: whole numbers from 1 to 10. specials: 1 to 3 lines, each four whole numbers a b c d from 1 to 10; m is the number of lines.',
    outputFormat: 'One whole number: the largest total profit.',
    intuition: 'Each special type is a bounded item: at most floor(a / b) copies, each with a base-material cost and a profit. The basic item is unlimited. That is a knapsack with one unlimited item and several bounded ones, over a budget of n.',
    bruteForce: 'Recursively try every count of every special type that fits, then fill the rest with basic items. Exponential in m.',
    optimal: 'A table dp[j] of the best profit with at most j material: start with basic items only, then add each special type by trying every count on top of dp[j - k * c], with j going downward. O(m · n · K) time and O(n) space.',
    edgeCases: ['n = 1: often nothing fits, and the profit is 0.', 'm = 1: a single special type against the basic item.', 'A special type with a < b allows zero copies, so it changes nothing.', 'The basic item can beat every special type, so the best plan may use no special items at all.'],
    mistakes: ['Looping j upward in the bounded step, which lets one type be used more times than its stock allows.', 'Forgetting the type\'s own stock and treating special items as unlimited.', 'Assuming the whole budget must be used exactly; leftover material is fine.'],
    hints: ['Ignore the special items first: what is the best profit with j material and only basic items?', 'How many copies of type i can ever be made, no matter how much base material there is?'],
    interview: 'Name it as a knapsack: one unbounded item and m bounded items over a budget of n. Give the dp[j] table, explain why j runs downward, and mention binary splitting of counts if the stocks were large.',
  },
  examples: [
    { name: 'Mix of everything', raw: { n: '9', c0: '3', d0: '2', specials: '6 2 2 7\n4 1 1 3' }, why: 'Type 1 allows 3 copies and type 2 allows 4; three copies of each type use all 9 units for 21 + 9 = 30, more than any plan with basic items.' },
    { name: 'Basic items win', raw: { n: '8', c0: '2', d0: '5', specials: '9 3 4 6' }, why: 'Each special copy uses 4 material for 6, while two basic items use 4 for 10, so only basic items are made.' },
    { name: 'Smallest budget', raw: { n: '1', c0: '2', d0: '4', specials: '5 1 3 9' }, why: 'n = 1 and m = 1: nothing fits, so the profit is 0.' },
    { name: 'Stock too small', raw: { n: '6', c0: '4', d0: '3', specials: '2 5 1 10\n3 1 2 4' }, why: 'Type 1 needs 5 stock per copy but has only 2, so it can never be made; three copies of type 2 use all 6 units for 12, which beats one basic item plus one copy (7).' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.4 ? 5 : 10);
    const m = randInt(rand, 1, rand() < 0.5 ? 2 : 3);
    const rows: string[] = [];
    for (let i = 0; i < m; i++) rows.push([randInt(rand, 1, 10), randInt(rand, 1, 5), randInt(rand, 1, 5), randInt(rand, 1, 10)].map((x) => S(x)).join(' '));
    return { n: S(n), c0: S(randInt(rand, 1, 5)), d0: S(randInt(rand, 1, 10)), specials: rows.join('\n') };
  },
});
