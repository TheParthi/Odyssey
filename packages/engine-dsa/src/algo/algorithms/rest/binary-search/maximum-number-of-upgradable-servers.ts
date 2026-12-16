import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly count: number[];
  readonly upgrade: number[];
  readonly sell: number[];
  readonly money: number[];
}

const MAX_N = 5;
const MAX_COUNT = 12;
const MAX_V = 50;

const header = solveNote(
  'returns, for every data center, the largest number of its servers that can be upgraded',
  'count, upgrade, sell and money',
  'A plain function is enough: each data center is a separate small question, answered in turn.',
  'Trade-off budgeting: sell part of a stock to pay for improving the rest.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const upTo = (c: number): number[] => Array.from({ length: c + 1 }, (_, k) => k);

export const maximumNumberOfUpgradableServers = problem<In, number[]>({
  id: 'maximum-number-of-upgradable-servers',
  title: 'Maximum Number of Upgradable Servers',
  source: restCredit(566, 'Maximum Number of Upgradable Servers', [
    tufPage('maximum-number-of-upgradable-servers', 'Maximum Number of Upgradable Servers'),
    doocs(3155, 'Maximum Number of Upgradable Servers'),
    leetcode('maximum-number-of-upgradable-servers', 3155, 'Maximum Number of Upgradable Servers'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0566'],
  fields: [
    { name: 'count', label: 'Servers per data center', hint: '1 to 5 whole numbers from 1 to 12, one per data center.' },
    { name: 'upgrade', label: 'Upgrade cost per server', hint: 'One whole number from 1 to 50 per data center.' },
    { name: 'sell', label: 'Sale price per server', hint: 'One whole number from 1 to 50 per data center.' },
    { name: 'money', label: 'Starting money', hint: 'One whole number from 1 to 50 per data center.' },
  ],
  limits: '1–5 data centers; 1–12 servers each; costs, prices and money 1–50. (The original allows 100,000 data centers with every value up to 100,000; small numbers keep each candidate count visible.)',
  parse(raw): Parsed<In> {
    const c = intList(raw['count'], 'count', { min: 1, max: MAX_N, lo: 1, hi: MAX_COUNT });
    if (!c.ok) return c;
    const n = c.input.length;
    const rest: Record<string, number[]> = {};
    for (const name of ['upgrade', 'sell', 'money']) {
      const r = intList(raw[name], name, { min: 1, max: MAX_N, lo: 1, hi: MAX_V });
      if (!r.ok) return r;
      if (r.input.length !== n) return err(name, `${name} has ${S(r.input.length)} values but there are ${S(n)} data centers; give one per data center.`);
      rest[name] = r.input;
    }
    return { ok: true, input: { count: c.input, upgrade: rest['upgrade'] ?? [], sell: rest['sell'] ?? [], money: rest['money'] ?? [] } };
  },
  oracle({ count, upgrade, sell, money }) {
    return count.map((c, i) => {
      const u = upgrade[i] ?? 0;
      const s = sell[i] ?? 0;
      const m = money[i] ?? 0;
      const fits = upTo(c).filter((x) => x * u <= m + (c - x) * s);
      return fits[fits.length - 1] ?? 0;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const i = at(v['i']);
    const c = i === null ? undefined : input.count[i];
    if (c !== undefined) {
      const marks: Record<string, number> = {};
      const lo = at(v['lo']);
      const hi = at(v['hi']);
      const mid = at(v['mid']);
      const x = at(v['x']);
      if (lo !== null) marks['lo'] = lo;
      if (hi !== null) marks['hi'] = hi;
      if (mid !== null) marks['mid'] = mid;
      if (x !== null && x <= c) marks['x'] = x;
      return arrayViz(upTo(c), { marks, highlight: Object.values(marks), range: lo !== null && hi !== null && lo <= hi ? [lo, hi] : null });
    }
    return arrayViz(input.count, {});
  },
  brute: {
    name: 'Try every count, from all servers down',
    idea: 'For each data center, start by hoping to upgrade every server. While x upgrades cost more than the starting money plus the money from selling the other count - x servers, give up one upgrade. The first x that fits is the answer.',
    watch: ['i', 'x', 'ans'],
    listing: `function solve({ count, upgrade, sell, money }) {
  const ans = [];
  for (let i = 0; i < count.length; i++) {
    let x = count[i];
    while (x > 0 && x * upgrade[i] > money[i] + (count[i] - x) * sell[i]) {
      x--;
    }
    ans.push(x);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list, ans, empty.', 'One answer per data center goes in, in input order.', 'push adds each data center\'s answer when it is found.', 'Pre-sizing an array of zeros would also work.', 'Collecting one result per query.'),
      N(3, 'Picks data center i.', 'Each data center has its own servers and money; they never share.', 'i runs over every index of count.', 'Processing them in any other order gives the same answers.', 'Answering independent queries one by one.'),
      N(4, 'Starts by trying to upgrade all count[i] servers, x.', 'The most upgrades possible is every server; the scan works downward from there.', 'x is the number of servers to upgrade; the other count[i] - x are sold.', 'Scanning upward from 0 works too, stopping at the first count that fails.', 'Scanning candidate answers from the best downwards.'),
      N(5, 'Keeps lowering x while x upgrades are unaffordable.', 'The money available is the starting money plus the sale price of every server not upgraded.', 'x · upgrade[i] is the cost; money[i] + (count[i] - x) · sell[i] is the money; x > 0 stops at zero.', 'Testing x >= 0 would let x reach -1 when nothing is affordable.', 'Searching down for the first candidate that passes a test.'),
      N(6, 'Gives up one upgrade, x.', 'One fewer upgrade costs less and frees one more server to sell.', 'x drops by exactly one.', 'Jumping by more than one could skip the answer.', 'Stepping a linear search to its next candidate.'),
      N(8, 'Stores x, the most upgrades this data center can afford.', 'x is the first count, from the top, whose cost is covered.', 'push appends it at position i.', 'Writing ans[i] = x is the same.', 'Recording one query\'s answer.'),
      N(10, 'Returns the list of answers.', 'Every data center has been answered in input order.', 'ans holds one count per data center.', 'Returning the total of all answers would answer a different question.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(n·C)', space: 'O(1)', reason: 'Each of the n data centers may test every count from C (its servers) down to 0; only x is kept besides the answers.' },
  },
  better: {
    name: 'Binary search on the number of upgrades',
    idea: 'If x upgrades are affordable, so is any smaller number: fewer upgrades cost less and leave more servers to sell. That makes "is x affordable?" true up to some point and false after it, so a binary search on x between 0 and count[i] finds the last affordable value in about log₂ count[i] tests.',
    watch: ['i', 'lo', 'hi', 'mid', 'ans'],
    listing: `function solve({ count, upgrade, sell, money }) {
  const ans = [];
  for (let i = 0; i < count.length; i++) {
    let lo = 0;
    let hi = count[i];
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2);
      if (mid * upgrade[i] <= money[i] + (count[i] - mid) * sell[i]) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    ans.push(lo);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list, ans, empty.', 'One answer per data center goes in, in input order.', 'push adds each data center\'s answer when its search ends.', 'Pre-sizing an array of zeros would also work.', 'Collecting one result per query.'),
      N(3, 'Picks data center i.', 'Each data center is searched on its own.', 'i runs over every index of count.', 'The order of data centers does not change any answer.', 'Answering independent queries one by one.'),
      N(4, 'Opens the search at lo = 0 upgrades.', 'Zero upgrades always costs nothing, so 0 is always affordable.', 'lo is the largest count known to be affordable.', 'Starting at -1 would describe "nothing affordable", which never happens here.', 'Opening a binary search on the answer.'),
      N(5, 'Closes the search at hi = count[i].', 'No data center can upgrade more servers than it has.', 'hi is the largest count still possibly affordable.', 'Any larger bound only adds wasted steps.', 'Bounding a binary search on the answer.'),
      N(6, 'Keeps halving while lo and hi differ.', 'When they meet, that value is the largest affordable count.', 'lo < hi is tested before each pass.', 'lo <= hi suits a version that records the answer separately.', 'The loop of a "last true" binary search.'),
      N(7, 'Picks the middle count, mid, rounding up.', 'Rounding up guarantees progress when lo = mid is the update.', '(lo + hi + 1) / 2 rounded down equals the upper middle.', 'Rounding down here would loop forever once hi = lo + 1 and mid is affordable.', 'The midpoint of a search for the last passing value.'),
      N(8, 'Checks whether mid upgrades are affordable.', 'Cost mid · upgrade[i] must not exceed the money plus the sale of the other servers.', 'Both sides are whole numbers, so the test is exact.', 'Testing with < would refuse a plan that spends every coin.', 'The monotone test of a binary search on the answer.'),
      N(9, 'Raises lo to mid.', 'mid is affordable, so the answer is mid or more.', 'lo becomes mid, keeping mid as a candidate.', 'lo = mid + 1 would skip mid, which might be the answer.', 'Keeping the known-good half.'),
      N(11, 'Lowers hi to mid - 1.', 'mid is too expensive, so every larger count is too.', 'hi becomes mid - 1.', 'hi = mid would keep a value already known to fail.', 'Discarding the failing half.'),
      N(14, 'Stores lo, the largest affordable count.', 'The search range has shrunk to one value, which passed the test or is 0.', 'push appends it at position i.', 'Returning hi is the same value once the loop ends.', 'Recording a binary search result.'),
      N(16, 'Returns the list of answers.', 'Every data center has been searched in input order.', 'ans holds one count per data center.', 'Printing as we go would lose the list the caller expects.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(n log C)', space: 'O(1)', reason: 'Each of the n data centers runs a binary search over 0..C, about log₂ C affordability tests, each O(1).' },
  },
  optimal: {
    name: 'Solve the inequality directly',
    idea: 'x upgrades are affordable when x · upgrade ≤ money + (count - x) · sell. Move the x terms together: x · (upgrade + sell) ≤ money + count · sell. So the largest x is floor((money + count · sell) / (upgrade + sell)), capped at count. One division per data center.',
    watch: ['i', 'budget', 'x', 'ans'],
    listing: `function solve({ count, upgrade, sell, money }) {
  const ans = [];
  for (let i = 0; i < count.length; i++) {
    const budget = money[i] + count[i] * sell[i];
    const x = Math.floor(budget / (upgrade[i] + sell[i]));
    ans.push(Math.min(count[i], x));
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list, ans, empty.', 'One answer per data center goes in, in input order.', 'push adds each data center\'s answer as soon as it is computed.', 'A map call would build the list in one expression.', 'Collecting one result per query.'),
      N(3, 'Picks data center i.', 'Each data center gets one formula evaluation.', 'i runs over every index of count.', 'The order of data centers does not change any answer.', 'Answering independent queries one by one.'),
      N(4, 'Computes budget: the money if every server were sold.', 'Each upgraded server costs its upgrade price plus the sale it gives up, so measure everything against "sell them all".', 'money[i] + count[i] · sell[i].', 'Keeping the original two-sided inequality hides the closed form.', 'Rewriting a trade-off so the unknown appears once.'),
      N(5, 'Divides by upgrade + sell to get the largest x the budget allows.', 'Each upgraded server takes upgrade[i] + sell[i] out of the "sell them all" budget.', 'Math.floor keeps the whole number of servers.', 'Rounding to the nearest integer could promise one server too many.', 'Solving a linear inequality for a whole-number unknown.'),
      N(6, 'Stores the smaller of the formula and count[i].', 'The formula can exceed the number of servers there are; it cannot go higher than that.', 'Math.min caps x at count[i].', 'Forgetting the cap would report servers that do not exist.', 'Clamping a formula to a physical limit.'),
      N(8, 'Returns the list of answers.', 'Every data center has been answered in input order.', 'ans holds one count per data center.', 'Returning the sum of the counts would answer a different question.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One multiplication, one division and one minimum per data center; nothing but the answer list is stored.' },
  },
  teaching: {
    statement: 'You manage several data centers. Data center i has count[i] servers and starts with money[i] money. Upgrading one server costs upgrade[i]; selling one server earns sell[i]. A server that is sold cannot be upgraded. For each data center separately, find the largest number of servers you can upgrade, selling some of the others to raise money if needed. Return the answers in order.',
    inputFormat: 'count, upgrade, sell, money: four lists of the same length, one value per data center.',
    outputFormat: 'A list with one whole number per data center: the most servers it can upgrade.',
    intuition: 'Choose x servers to upgrade and sell the rest. The plan works when x · upgrade ≤ money + (count - x) · sell. The left side grows with x and the right side shrinks, so there is a largest x that works, and you can search for it or solve for it.',
    bruteForce: 'Try x = count, count - 1, … until the plan is affordable: O(C) tests per data center.',
    optimal: 'Rearrange to x ≤ (money + count · sell) / (upgrade + sell), round down and cap at count: O(1) per data center, O(n) in all. A binary search on x (O(log C) per data center) is the middle step.',
    edgeCases: ['One data center with one server and every value 1 → sell nothing, upgrade it: 1.', 'Too little money even after selling → upgrade 0 servers.', 'Plenty of money → the formula exceeds count, so the cap returns count.', 'Values up to 100,000 → count · sell reaches 10¹⁰, which overflows 32-bit integers in Java or C++.'],
    mistakes: ['Forgetting that a sold server cannot also be upgraded (using money + count · sell without subtracting the upgraded ones).', 'Missing the cap at count, so the answer exceeds the number of servers.', 'Rounding the division up instead of down.'],
    hints: ['If you upgrade x servers, how many can you sell, and how much money do you then have?', 'Is the plan for x upgrades affordable whenever the plan for x + 1 is?'],
    interview: 'Write the inequality first, point out that it is monotone in x (so binary search works), then solve it for x in O(1). Mention the overflow of count · sell in fixed-width languages.',
  },
  examples: [
    { name: 'Three different situations', raw: { count: '4, 3, 10', upgrade: '5, 7, 2', sell: '2, 1, 3', money: '3, 1, 40' }, why: 'The first center can afford 1 upgrade after selling 3 servers, the second none at all, and the third all 10 (the formula says 14, capped at 10).' },
    { name: 'Smallest case', raw: { count: '1', upgrade: '1', sell: '1', money: '1' }, why: 'One server and exactly enough money: upgrade it, answer 1.' },
    { name: 'Selling pays for the upgrades', raw: { count: '12', upgrade: '9', sell: '4', money: '6' }, why: 'Selling 8 servers raises 32, which with the starting 6 pays for 4 upgrades (36 ≤ 38); 5 upgrades would need 45 but only 34 is available.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const list = (lo: number, hi: number): string => Array.from({ length: n }, () => randInt(rand, lo, hi)).join(', ');
    return { count: list(1, MAX_COUNT), upgrade: list(1, MAX_V), sell: list(1, rand() < 0.5 ? 10 : MAX_V), money: list(1, MAX_V) };
  },
});
