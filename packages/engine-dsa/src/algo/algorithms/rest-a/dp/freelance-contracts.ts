import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, nums, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly contracts: number[][];
}

const MAX = 7;
const DAYS = 30;
const PAY = 100;
const INT = /^\d+$/;

const header = solveNote(
  'returns the largest total payment from contracts that never share a day',
  'contracts, a list of [start day, end day, payment] triples',
  'A plain function; the contracts are copied before sorting so the input stays as given.',
  'Weighted scheduling: booking paid jobs, renting one machine to bidders, choosing talks for one stage.',
);

function parseContracts(raw: string | undefined): Parsed<In> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err('contracts', 'Enter at least one contract as "start end pay", one per line or separated by ;.');
  if (parts.length > MAX) return err('contracts', `${String(parts.length)} contracts is over the limit of ${String(MAX)}.`);
  const contracts: number[][] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 3 || !t.every((x) => INT.test(x))) return err('contracts', `"${part}" should be three whole numbers: start day, end day and payment.`);
    const s = Number(t[0]);
    const e = Number(t[1]);
    const p = Number(t[2]);
    if (s < 1 || e > DAYS) return err('contracts', `"${part}": days must be between 1 and ${String(DAYS)}.`);
    if (s > e) return err('contracts', `"${part}": the start day must not be after the end day.`);
    if (p < 1 || p > PAY) return err('contracts', `"${part}": the payment must be between 1 and ${String(PAY)}.`);
    contracts.push([s, e, p]);
  }
  return { ok: true, input: { contracts } };
}

function sortedIds(contracts: ReadonlyArray<ReadonlyArray<number>>, key: number): number[] {
  return contracts.map((_, id): number => id).sort((a, b) => (contracts[a]?.[key] ?? 0) - (contracts[b]?.[key] ?? 0));
}

function intervalPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const items = input.contracts.map(([s, e], id) => ({ id, start: s ?? 0, end: e ?? 0 }));
  const order = sortedIds(input.contracts, 0);
  const i = v['i'];
  const current = typeof i === 'number' && i < order.length ? (order[i] ?? null) : null;
  const free = v['free'];
  return { kind: 'intervals', items, order, chosen: [], rejected: [], current, boundary: typeof free === 'number' && free <= DAYS ? free : null };
}

export const freelanceContracts = problem<In, number>({
  id: 'freelance-contracts',
  title: 'Freelance Contracts',
  source: restCredit(1196, 'Freelance Contracts', [tufPage('freelance-contracts', 'Freelance Contracts')]),
  family: 'dp',
  catalogueIds: ['t1196'],
  fields: [{ name: 'contracts', label: 'Contracts', hint: `One contract per line (or separated by ;) as "start end pay", e.g. "3 5 40". Days 1 to ${String(DAYS)}, start ≤ end, pay 1 to ${String(PAY)}. 1 to ${String(MAX)} contracts.` }],
  limits: `1–${String(MAX)} contracts; 1 ≤ start ≤ end ≤ ${String(DAYS)}; pay 1–${String(PAY)}. (The original allows 200,000 contracts with days and pay up to 10^9, so the total needs 64-bit integers there.)`,
  parse: (raw) => parseContracts(raw['contracts']),
  oracle({ contracts }) {
    const n = contracts.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      const picked = contracts.filter((_, k) => (mask >> k) & 1);
      let fits = true;
      for (const a of picked) {
        for (const b of picked) {
          if (a !== b && !((a[1] ?? 0) < (b[0] ?? 0) || (b[1] ?? 0) < (a[0] ?? 0))) fits = false;
        }
      }
      if (fits) best = Math.max(best, picked.reduce((sum, c): number => sum + (c[2] ?? 0), 0));
    }
    return best;
  },
  format: (o) => S(o),
  pic: intervalPic,
  brute: {
    name: 'Take or skip every contract',
    idea: 'Sort the contracts by start day. For each one in turn, either skip it or (when it starts after the last taken contract ended) take it and move on. Trying both choices everywhere explores every valid schedule.',
    watch: ['i', 'free', 'skip', 'take'],
    listing: `function solve({ contracts }) {
  const jobs = [...contracts].sort((a, b) => a[0] - b[0]);
  function best(i, free) {
    if (i === jobs.length) return 0;
    const skip = best(i + 1, free);
    let take = 0;
    if (jobs[i][0] >= free) take = jobs[i][2] + best(i + 1, jobs[i][1] + 1);
    return Math.max(skip, take);
  }
  return best(0, 1);
}`,
    notes: [
      header,
      N(2, 'Copies the contracts and orders them by start day.', 'With starts in order, every later choice only has to compare against one "free from" day.', 'Spreads into a new array, then sorts by the first field of each triple.', 'Sorting the input in place would change the caller\'s data.', 'Preparing intervals before a left-to-right take-or-skip search.'),
      N(3, 'Defines best(i, free): the most money from contracts i onwards when the freelancer is free from day free.', 'Those two numbers are all the search needs to know about the choices made so far.', 'It reads jobs from solve and calls itself on i + 1.', 'Passing the whole list of taken contracts would carry more than is needed.', 'Writing the state of a choice recursion as small numbers.'),
      N(4, 'Stops when no contracts are left.', 'With nothing left to take, the remaining money is zero.', 'Returns 0 when i has run past the last contract.', 'Returning -Infinity here would wrongly mark a finished schedule as impossible.', 'The base case of every take-or-skip recursion.'),
      N(5, 'Scores the choice of skipping contract i.', 'Skipping is always allowed and leaves the free day unchanged.', 'Recurses on i + 1 with the same free day.', 'Only taking contracts greedily would miss schedules where a small job blocks a big one.', 'The "leave it" branch of a subset search.'),
      N(6, 'Starts the take branch at zero.', 'When contract i clashes, taking it is not an option and must not win.', 'A plain number that the next line may overwrite.', 'Using -Infinity works too but prints worse in the variables panel.', 'Giving an impossible choice a value that never wins a max.'),
      N(7, 'Takes contract i when it starts on or after the free day.', 'The next contract may begin only the day after the previous one ends.', 'Adds the pay to best of the rest, now free from end + 1.', 'Comparing with the end day itself would allow two contracts on the same day.', 'The "use it" branch when a resource must be idle first.'),
      N(8, 'Keeps the better of skipping and taking.', 'Both choices lead to valid schedules; the richer one is the answer for this state.', 'Math.max of skip and take.', 'Summing them would count two different schedules at once.', 'Combining the branches of a maximising recursion.'),
      N(10, 'Starts the search at the first contract, free from day 1.', 'Day 1 is the earliest day any contract can start.', 'Calls best(0, 1) and returns its value.', 'Starting with free = 0 gives the same answer because every start is at least 1.', 'Launching a top-down recursion from the empty schedule.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every contract can be skipped or taken, so up to 2^n schedules are walked; the recursion is at most n deep.' },
  },
  optimal: {
    name: 'Sort by end day, DP with binary search',
    idea: 'Sort by end day. dp[k] is the most money using only the first k contracts. Contract k is either left out (dp[k]) or taken together with the best of the contracts that end before it starts; because ends are sorted, binary search finds how many of those there are.',
    watch: ['k', 'lo', 'hi', 'mid', 'dp'],
    listing: `function solve({ contracts }) {
  const jobs = [...contracts].sort((a, b) => a[1] - b[1]);
  const dp = [0];
  for (let k = 0; k < jobs.length; k++) {
    let lo = 0;
    let hi = k;
    while (lo < hi) {
      const mid = Math.floor((lo + hi + 1) / 2);
      if (jobs[mid - 1][1] < jobs[k][0]) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    dp.push(Math.max(dp[k], dp[lo] + jobs[k][2]));
  }
  return dp[jobs.length];
}`,
    pic(v) {
      const dp = nums(v['dp']);
      const marks: Record<string, number> = {};
      for (const key of ['lo', 'hi', 'mid']) {
        const x = v[key];
        if (typeof x === 'number' && x < dp.length) marks[key] = x;
      }
      const lo = v['lo'];
      const hi = v['hi'];
      return arrayViz(dp, { marks, range: typeof lo === 'number' && typeof hi === 'number' && lo <= hi && hi < dp.length ? [lo, hi] : null });
    },
    notes: [
      header,
      N(2, 'Copies the contracts and orders them by end day.', 'Then every contract that can come before contract k sits in one prefix of the list.', 'Spreads into a new array and sorts by the second field.', 'Sorting by start day breaks the prefix property the binary search needs.', 'The first step of weighted interval scheduling.'),
      N(3, 'Starts the table with dp[0] = 0.', 'Using none of the contracts earns nothing.', 'An array that gains one entry per contract.', 'A fixed array of n + 1 zeros works as well.', 'Seeding a prefix DP with the empty prefix.'),
      N(4, 'Handles the contracts in order of end day.', 'dp[k + 1] needs only entries with smaller indices, which are already filled.', 'k runs over the sorted positions.', 'Going in input order would read entries that are not ready.', 'Filling a prefix DP from left to right.'),
      N(5, 'Sets the low end of the search to zero contracts.', 'Zero earlier contracts is always compatible, so it is a safe answer.', 'lo is a count of contracts, from 0 up to k.', 'Searching over indices instead of counts needs a -1 special case.', 'Starting a "last true" binary search at a known-good value.'),
      N(6, 'Sets the high end of the search to all k earlier contracts.', 'At most the k contracts before contract k can end before it starts.', 'hi is the largest count still possible.', 'Searching the whole list would include contract k itself and later ones.', 'Bounding a binary search to the already-sorted prefix.'),
      N(7, 'Narrows the range until one count is left.', 'When lo meets hi, it is the largest count whose last contract ends in time.', 'Loops while lo < hi.', 'A linear scan backwards gives the same count in O(n) per contract.', 'The loop of a binary search for the last position that passes a test.'),
      N(8, 'Picks the middle count, rounding up.', 'Rounding up guarantees progress when lo is set to mid.', 'Math.floor of (lo + hi + 1) / 2.', 'Rounding down would loop forever when lo + 1 equals hi and the test passes.', 'The midpoint of an upper-biased binary search.'),
      N(9, 'Checks whether the mid-th contract ends before contract k starts.', 'If it does, all shorter prefixes do too, so the answer is at least mid.', 'Compares the end of jobs[mid - 1] with the start of jobs[k], strictly.', 'Using <= would let a contract start on the day another ends.', 'The monotone test inside a binary search on sorted ends.'),
      N(10, 'Keeps mid as a possible answer and searches above it.', 'The first mid contracts all fit before contract k.', 'Moves lo up to mid.', 'Setting lo = mid + 1 would skip a valid answer.', 'Moving the low end in a last-true search.'),
      N(12, 'Rules out mid and everything above it.', 'The mid-th contract overlaps contract k, and so would every later one.', 'Moves hi down to mid - 1.', 'Setting hi = mid would keep an invalid count in range.', 'Moving the high end in a last-true search.'),
      N(15, 'Stores the best money from the first k + 1 contracts.', 'Either contract k is left out (dp[k]) or added to the best compatible prefix (dp[lo]).', 'Pushes the max of dp[k] and dp[lo] plus the pay of contract k.', 'Adding to dp[k] instead of dp[lo] could pair overlapping contracts.', 'The take-or-leave step of weighted interval scheduling.'),
      N(17, 'Returns the answer for all contracts.', 'The last table entry has considered every contract.', 'Reads dp at index jobs.length.', 'Taking the max of the whole table is unnecessary: dp only grows.', 'Reading the final cell of a prefix DP.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting costs n log n and each contract does one binary search over the earlier ones; the table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'A freelancer is offered several contracts. Each contract has a first working day, a last working day and a payment. Only one contract can be worked on at a time, and a contract that ends on day X leaves the freelancer free from day X + 1. Choose a set of contracts with no shared days that pays the most, and return that total.',
    inputFormat: 'contracts: 1 to 7 triples "start end pay", one per line (or separated by ;), with 1 ≤ start ≤ end ≤ 30 and pay 1 to 100.',
    outputFormat: 'One number: the largest total payment of a clash-free set of contracts.',
    intuition: 'Line the contracts up by end day. For the latest-ending one, you either do not take it, or you take it and add the best plan made only of contracts that end before it starts. Those contracts form a prefix of the sorted list, so a binary search finds the prefix and a table remembers the best plan for every prefix.',
    bruteForce: 'Sort by start, then for each contract try skipping it and (if it starts after the free day) taking it: up to 2^n schedules.',
    optimal: 'Sort by end. dp[k + 1] = max(dp[k], pay[k] + dp[p]) where p is the number of contracts ending before contract k starts, found by binary search: O(n log n) time, O(n) space.',
    edgeCases: ['A single contract: the answer is its payment.', 'Two contracts touching on the same day (one ends on day 3, the next starts on day 3) clash.', 'A long, well-paid contract can beat several short ones it overlaps.', 'With pay up to 10^9 and 200,000 contracts in the original, the total overflows 32-bit integers.'],
    mistakes: ['Allowing a contract to start on the day the previous one ends.', 'Sorting by start day and then binary-searching on ends that are not sorted.', 'Greedily choosing the best-paid contracts first.'],
    hints: ['If you decide about the latest-ending contract first, what is left to solve?', 'After sorting by end day, which contracts can come before contract k?'],
    interview: 'Name it as weighted interval scheduling. State the recurrence, explain why sorting by end makes the compatible contracts a prefix, and mention 64-bit totals for the original limits.',
  },
  examples: [
    { name: 'Short jobs beat a long one', raw: { contracts: '1 4 5; 3 6 8; 5 9 4; 7 10 3' }, why: 'Different overlapping pairs compete; the best plan mixes an early and a late contract.' },
    { name: 'A chain with no clashes', raw: { contracts: '1 2 3; 3 4 3; 5 6 3' }, why: 'Every contract fits after the previous one, so all three are taken.' },
    { name: 'Touching days clash', raw: { contracts: '1 3 4; 3 5 6' }, why: 'Both need day 3, so only the better-paid one can be taken.' },
    { name: 'One contract', raw: { contracts: '2 2 7' }, why: 'The smallest input: the single contract is taken.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const span = rand() < 0.5 ? 12 : DAYS;
    const rows = Array.from({ length: n }, (): string => {
      const s = randInt(rand, 1, span);
      const e = Math.min(span, s + randInt(rand, 0, 4));
      return `${String(s)} ${String(e)} ${String(randInt(rand, 1, rand() < 0.5 ? 10 : PAY))}`;
    });
    return { contracts: rows.join('; ') };
  },
});
