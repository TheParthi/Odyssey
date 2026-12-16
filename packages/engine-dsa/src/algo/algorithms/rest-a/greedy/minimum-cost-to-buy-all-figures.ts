import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the fewest coins needed to buy figures 1..n when the dearest figure of each multi-figure visit is free',
  's',
  'A plain function over the visit string is enough; no class is needed.',
  'Scheduling purchases to collect as many "free item per visit" discounts as possible.',
);

export const minimumCostToBuyAllFigures = problem<In, number>({
  id: 'minimum-cost-to-buy-all-figures',
  title: 'Minimum Cost to Buy All Figures',
  source: restCredit(1167, 'Minimum Cost to Buy All Figures', [page('TakeUForward practice page: "Minimum Cost to Buy All Figures"', 'https://takeuforward.org/practice/dsa/minimum-cost-to-buy-all-figures')]),
  family: 'greedy',
  catalogueIds: ['t1167'],
  fields: [{ name: 's', label: 'Visit days', hint: '1 to 10 characters, each 0 or 1; the last one must be 1.' }],
  limits: '1–10 days; s uses only 0 and 1 and ends with 1. (The original allows 400,000 days.)',
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s.length === 0) return err('s', 'Enter the visit days as a string of 0s and 1s.');
    if (s.length > 10) return err('s', `${S(s.length)} days is over the limit of 10.`);
    if (!/^[01]+$/.test(s)) return err('s', 'Only the characters 0 and 1 are accepted.');
    if (!s.endsWith('1')) return err('s', 'The last day must be 1: figure n is only on sale from day n.');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    const n = s.length;
    const full = (1 << n) - 1;
    let dp: number[] = new Array<number>(1 << n).fill(Infinity);
    dp[0] = 0;
    for (let day = 1; day <= n; day++) {
      if (s[day - 1] !== '1') continue;
      const avail = (1 << day) - 1;
      const nd: number[] = dp.slice();
      for (let mask = 0; mask <= full; mask++) {
        const here = dp[mask] ?? Infinity;
        if (here === Infinity) continue;
        const free = avail & ~mask;
        for (let sub = free; sub > 0; sub = (sub - 1) & free) {
          let sum = 0;
          let top = 0;
          let size = 0;
          for (let f = 0; f < n; f++) {
            if ((sub >> f) & 1) {
              sum += f + 1;
              top = f + 1;
              size++;
            }
          }
          const cost = here + sum - (size >= 2 ? top : 0);
          const to = mask | sub;
          if (cost < (nd[to] ?? Infinity)) nd[to] = cost;
        }
      }
      dp = nd;
    }
    return dp[full] ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const visits: number[] = input.s.split('').map((c): number => (c === '1' ? 1 : 0));
    const marks: Record<string, number> = {};
    const settled: number[] = [];
    if (Array.isArray(v['days'])) {
      const days = v['days'] as number[];
      const keep = typeof v['k'] === 'number' ? v['k'] : typeof v['lo'] === 'number' ? v['lo'] : 0;
      for (const d of days.slice(days.length - keep)) if (keep > 0) settled.push(d - 1);
      if (typeof v['start'] === 'number' && typeof v['j'] === 'number') {
        const d = days[v['start'] + v['j']];
        if (d !== undefined) marks['day'] = d - 1;
      }
    }
    if (typeof v['d'] === 'number' && v['d'] <= input.s.length) marks['d'] = v['d'] - 1;
    return arrayViz(visits, { marks, highlight: Object.values(marks), settled });
  },
  brute: {
    name: 'Try every number of free figures',
    idea: 'For each k, make the k latest visit days the free figures (figure d free on day d) and check that each can get its own cheaper paid partner. Keep the cheapest feasible k. Checking every k costs O(n) each, O(n²) in all.',
    watch: ['d', 'days', 'total', 'best', 'k', 'chosen', 'j', 'ok', 'saved'],
    listing: `function solve({ s }) {
  const n = s.length;
  const days = [];
  for (let d = 1; d <= n; d++) {
    if (s[d - 1] === '1') {
      days.push(d);
    }
  }
  const total = n * (n + 1) / 2;
  let best = total;
  for (let k = 1; k <= days.length; k++) {
    const chosen = days.slice(days.length - k);
    let ok = true;
    let saved = 0;
    for (let j = 0; j < k; j++) {
      if (chosen[j] - (j + 1) < j + 1) {
        ok = false;
      }
      saved += chosen[j];
    }
    if (ok) {
      best = Math.min(best, total - saved);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of days (and figures), n.', 'Figure i costs i coins and appears on day i, so n bounds both.', 's.length read once.', 'Reading s.length each time works the same.', 'Naming a size used several times.'),
      N(3, 'Makes days, the list of days the shop can be visited.', 'Only those days can host a purchase, and a free figure needs its own visit.', 'An empty list filled in increasing order.', 'Scanning s each time it is needed repeats work.', 'Turning a 0/1 string into positions.'),
      N(4, 'Walks d over every day from 1 to n.', 'Each day is either a visit day or not.', 'd grows by one; s is 0-based so day d is s[d − 1].', 'Using 0-based days throughout shifts every cost by one.', 'Scanning a schedule.'),
      N(5, 'Checks whether day d is a visit day.', 'Only visit days can be used.', 'Compares the character with \'1\'.', 'Converting s to numbers first changes nothing.', 'Filtering positions by a flag.'),
      N(6, 'Adds d to the visit-day list.', 'Figure d bought on day d can be the free one that day.', 'push keeps the list increasing.', 'Storing indices from 0 would need +1 everywhere else.', 'Collecting candidate positions.'),
      N(9, 'Computes the full price of all figures, 1 + 2 + … + n.', 'Every saving is subtracted from this.', 'The formula n(n + 1)/2.', 'Adding in a loop gives the same total.', 'Paying full price, then subtracting discounts.'),
      N(10, 'Starts best at the full price (no free figure at all).', 'k = 0 is always possible: buy each figure alone.', 'best only goes down from here.', 'Starting at Infinity needs a separate k = 0 case.', 'A running minimum with a safe start.'),
      N(11, 'Tries every count k of free figures.', 'The best plan frees some number of figures; each count is tested.', 'k runs from 1 to the number of visit days (one free figure per visit).', 'Binary search on k is the optimal approach below.', 'Trying every value of a parameter.'),
      N(12, 'Picks the k latest visit days as the free figures.', 'Later days are dearer figures, so they are the best to get free.', 'slice takes the last k entries, still in increasing order.', 'Trying every k-subset is exponential and never beats the latest ones.', 'Greedy choice of what to discount.'),
      N(13, 'Assumes this choice is feasible until a check fails.', 'Every free figure needs its own cheaper paid partner bought on the same day.', 'A flag set to true.', 'Returning early from a helper would avoid the flag.', 'Checking all conditions of a candidate.'),
      N(14, 'Starts the coins saved by this choice at 0.', 'Each free figure d saves d coins.', 'A running sum, starting empty.', 'Summing chosen with reduce does the same.', 'Totalling a candidate\'s value.'),
      N(15, 'Walks j over the chosen days, earliest first.', 'Partners must be checked from the earliest free figure upward.', 'j runs from 0 to k − 1.', 'Checking only the earliest day misses later shortages.', 'Checking a matching condition position by position.'),
      N(16, 'Checks whether too few paid figures lie before the (j+1)-th free day.', 'Before chosen[j] there are chosen[j] − 1 figures, j of them free; the j + 1 free figures up to here each need a paid partner among the rest.', 'Paid figures below = chosen[j] − (j + 1); they must be at least j + 1.', 'A full bipartite matching gives the same answer much more slowly.', 'A Hall-style counting test for a matching.'),
      N(17, 'Marks this k as infeasible.', 'Some free figure would have no cheaper paid partner.', 'The flag becomes false.', 'Breaking out here is fine too; the loop finishes to total the saving.', 'Recording a failed condition.'),
      N(19, 'Adds this free figure\'s price to the saving.', 'Figure chosen[j] costs chosen[j] coins and is now free.', 'saved grows by chosen[j].', 'Using the k-term sum formula needs the days to be consecutive, which they are not.', 'Totalling a candidate\'s value.'),
      N(21, 'Checks whether this k passed every test.', 'Only feasible plans may be priced.', 'Reads the ok flag from the loop.', 'Pricing infeasible plans would report an impossible saving.', 'Acting on a feasibility check.'),
      N(22, 'Keeps the cheaper of the best so far and this plan.', 'A feasible plan costs the full price minus its saving.', 'Math.min of the two.', 'Since larger k saves more, the last feasible k is enough; min is the safe general form.', 'Updating a running minimum.'),
      N(25, 'Returns the smallest total found.', 'Every k has been tried.', 'best holds the minimum.', 'Returning the k would answer a different question.', 'The end of a parameter sweep.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n values of k, each checked over k chosen days; the visit-day list holds up to n numbers.' },
  },
  optimal: {
    name: 'Binary search on how many figures are free',
    idea: 'If freeing the k latest visit days works, freeing k − 1 also works, and a bigger feasible k always saves more. So binary search for the largest feasible k with the same O(n) check, then subtract those k prices from the full price.',
    watch: ['d', 'days', 'lo', 'hi', 'k', 'start', 'j', 'ok', 'cost'],
    listing: `function solve({ s }) {
  const n = s.length;
  const days = [];
  for (let d = 1; d <= n; d++) {
    if (s[d - 1] === '1') {
      days.push(d);
    }
  }
  let lo = 0;
  let hi = days.length;
  while (lo < hi) {
    const k = Math.ceil((lo + hi) / 2);
    const start = days.length - k;
    let ok = true;
    for (let j = 0; j < k; j++) {
      if (days[start + j] < 2 * (j + 1)) {
        ok = false;
      }
    }
    if (ok) {
      lo = k;
    } else {
      hi = k - 1;
    }
  }
  let cost = n * (n + 1) / 2;
  for (let j = days.length - lo; j < days.length; j++) {
    cost -= days[j];
  }
  return cost;
}`,
    notes: [
      header,
      N(2, 'Stores the number of days (and figures), n.', 'Figure i costs i coins and appears on day i.', 's.length read once.', 'Reading s.length each time works the same.', 'Naming a size used several times.'),
      N(3, 'Makes days, the list of visit days in increasing order.', 'Free figures are chosen from the latest of these.', 'An empty list filled by the loop.', 'A suffix count array would also allow the check.', 'Turning a 0/1 string into positions.'),
      N(4, 'Walks d over every day from 1 to n.', 'Each day is either a visit day or not.', 'd grows by one; day d is s[d − 1].', '0-based days would shift every price by one.', 'Scanning a schedule.'),
      N(5, 'Checks whether day d is a visit day.', 'Only visit days can host a purchase.', 'Compares the character with \'1\'.', 'Parsing s into numbers first changes nothing.', 'Filtering positions by a flag.'),
      N(6, 'Adds d to the visit-day list.', 'Figure d bought on day d may be that day\'s free figure.', 'push keeps the list increasing.', 'Storing 0-based indices needs +1 later.', 'Collecting candidate positions.'),
      N(9, 'Sets the low end of the search: k = 0 is always feasible.', 'Buying every figure alone needs no partners.', 'lo is the largest k known to work.', 'Starting at 1 would miss the case n = 1.', 'Binary search on the answer.'),
      N(10, 'Sets the high end: at most one free figure per visit day.', 'Only one figure per visit can be free.', 'hi is the largest k not yet ruled out.', 'n would also be safe but searches a wider range.', 'Binary search on the answer.'),
      N(11, 'Repeats while the search range has more than one value.', 'When lo meets hi, that is the largest feasible k.', 'Each pass halves the range.', 'A linear scan of k is the brute force.', 'The loop of a binary search for the last true value.'),
      N(12, 'Picks the middle k, rounding up.', 'Rounding up guarantees progress when lo = k on success.', 'Math.ceil of the average.', 'Rounding down could loop forever with lo = mid.', 'Binary search for the last true value.'),
      N(13, 'Finds where the k latest visit days start in the list.', 'Those k days are the free figures being tested.', 'days.length − k.', 'Copying them with slice costs extra memory.', 'Indexing a suffix of a list.'),
      N(14, 'Assumes this k is feasible until a check fails.', 'Each free figure needs its own cheaper paid partner.', 'A flag set to true.', 'A helper returning a boolean reads the same.', 'Checking all conditions of a candidate.'),
      N(15, 'Walks j over the k chosen days, earliest first.', 'The condition must hold for every prefix of the chosen days.', 'j runs from 0 to k − 1.', 'Checking only the earliest day misses later shortages.', 'Checking a matching condition position by position.'),
      N(16, 'Checks that the (j+1)-th free day has at least j + 1 paid figures below it.', 'Paid figures below day D are D − (j + 1); needing at least j + 1 means D ≥ 2(j + 1).', 'Compares days[start + j] with 2 * (j + 1).', 'A full matching algorithm gives the same verdict slowly.', 'A Hall-style counting test.'),
      N(17, 'Marks this k as infeasible.', 'Some free figure would lack a paid partner.', 'The flag becomes false.', 'break would stop the check sooner with the same result.', 'Recording a failed condition.'),
      N(20, 'Checks whether k passed.', 'The answer decides which half to keep.', 'Reads the ok flag from the loop.', 'Testing infeasibility first works the same.', 'The branch of a binary search.'),
      N(21, 'Keeps k as the new low end.', 'k works, so the answer is k or larger.', 'lo takes the value of k.', 'lo = k + 1 would lose k itself.', 'Binary search for the last true value.'),
      N(23, 'Moves the high end below k.', 'k fails, so every larger k fails too.', 'hi becomes k − 1.', 'hi = k would never shrink the range.', 'Binary search for the last true value.'),
      N(26, 'Starts the cost at the full price, 1 + 2 + … + n.', 'The free figures are subtracted next.', 'The formula n(n + 1)/2.', 'A loop sum gives the same total.', 'Paying full price, then subtracting discounts.'),
      N(27, 'Walks j over the lo latest visit days.', 'Those are the free figures of the best plan.', 'j runs from days.length − lo to the end.', 'Keeping a suffix-sum array gives this in O(1).', 'Summing a suffix of a list.'),
      N(28, 'Subtracts this free figure\'s price.', 'Figure days[j] costs nothing in the best plan.', 'cost drops by days[j].', 'Subtracting a precomputed sum works the same.', 'Applying discounts.'),
      N(30, 'Returns the minimum number of coins.', 'The largest feasible k gives the biggest saving.', 'cost holds the answer.', 'Returning lo would answer "how many free figures".', 'The end of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Binary search takes O(log n) rounds, each an O(n) check; the visit-day list holds up to n numbers.' },
  },
  teaching: {
    statement: 'A shop sells n figures. Figure i costs i coins and is on sale from day i to day n. A string s of 0s and 1s says on which days you can visit (s[i] = 1 means day i + 1); the last day is always a visit day. On a visit you may buy any figures that are on sale and not yet bought; if you buy two or more, the most expensive of them is free. Buy every figure exactly once for the fewest coins.',
    inputFormat: 's: a string of 0s and 1s of length n, ending in 1.',
    outputFormat: 'One number: the minimum total coins.',
    intuition: 'Each visit can make at most one figure free, so the plan is "which figures are free". The dearest candidates are the latest visit days, with figure d freed on day d. A free figure needs a cheaper paid partner on the same day, so the test is a counting check; and freeing more is always better, so search for the most you can free.',
    bruteForce: 'For every k, free the k latest visit days and check each has a partner: O(n²).',
    optimal: 'Feasibility is monotone in k, so binary search for the largest feasible k (O(n) check per round), then subtract those days from n(n + 1)/2: O(n log n).',
    edgeCases: ['n = 1 → the single figure is bought alone: cost 1.', 'Every day a visit day → about half of the figures can be free.', 'Only the last day is a visit day → one figure free (figure n).', 'A visit day early on (like day 1) cannot be free: nothing cheaper exists to pair with.'],
    mistakes: ['Pairing each free figure with the cheapest partner greedily from the right, which can waste the small figures an early free day needs.', 'Assuming a free figure needs only any cheaper figure, forgetting that partners must be distinct and not free themselves.', 'Using 32-bit integers: n(n + 1)/2 for n = 400,000 overflows.'],
    hints: ['At most how many figures can be free per visit, and which figure is the best one to get free on day d?', 'If you can free k figures, can you always free k − 1? What does that suggest?'],
    interview: 'Frame it as choosing the free set: one per visit day, best taken from the latest days. Prove the counting condition (Hall\'s theorem on a "partner must be cheaper" matching), then binary search on k. Mention 64-bit totals.',
  },
  examples: [
    { name: 'Every day open', raw: { s: '111111' }, why: 'Days 4, 5 and 6 can be free with partners 1, 2 and 3: cost 21 − 15 = 6.' },
    { name: 'Single day', raw: { s: '1' }, why: 'n = 1: nothing cheaper exists to pair with, so the figure costs 1.' },
    { name: 'Only the last day', raw: { s: '00001' }, why: 'Everything is bought on day 5; figure 5 is free: 15 − 5 = 10.' },
    { name: 'Early free day needs a small partner', raw: { s: '0100000011' }, why: 'Days 2, 9 and 10 can all be free (partners 1, 3, 4); a check that is too greedy would stop at two.' },
    { name: 'Gaps in the week', raw: { s: '1101011' }, why: 'Visit days 1, 2, 4, 6, 7: freeing 4, 6, 7 works, freeing 2 as well does not.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.5 ? 5 : 10);
    const p = rand();
    const chars: string[] = Array.from({ length: n }, (_, i): string => (i === n - 1 || rand() < p ? '1' : '0'));
    return { s: chars.join('') };
  },
});
