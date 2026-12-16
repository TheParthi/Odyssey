import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly candies: number[];
  readonly costs: number[];
}

const MAX_N = 8;
const MAX_A = 36;
const MAX_B = 12;

const header = solveNote(
  'returns the fewest price tags needed when each candy type may be packed in any divisor-sized pack and one tag covers a run of equal pack prices',
  'candies (how many candies of each type) and costs (the price of one candy of that type)',
  'A plain function is enough; the answer is one count.',
  'Grouping neighbouring items under one shared label, such as one price sign over a shelf run.',
);

const at = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const candyStore = problem<In, number>({
  id: 'candy-store',
  title: 'Candy Store',
  source: restCredit(1124, 'Candy Store', [
    tufPage('candy-store', 'Candy Store'),
    page('Codeforces 1798C "Candy Store" (the same tag-grouping question)', 'https://codeforces.com/problemset/problem/1798/C'),
  ]),
  family: 'math',
  catalogueIds: ['t1124'],
  fields: [
    { name: 'candies', label: 'Candies per type', hint: `2 to ${String(MAX_N)} whole numbers from 1 to ${String(MAX_A)}, separated by commas.` },
    { name: 'costs', label: 'Cost of one candy', hint: `One whole number from 1 to ${String(MAX_B)} per type, in the same order.` },
  ],
  limits: `2–${String(MAX_N)} types; candies 1–${String(MAX_A)}, costs 1–${String(MAX_B)}. (The original allows 200,000 types, candies up to 10⁹ and costs up to 10⁴; small numbers keep every divisor and every price visible.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['candies'], 'candies', { min: 2, max: MAX_N, lo: 1, hi: MAX_A });
    if (!a.ok) return a;
    const b = intList(raw['costs'], 'costs', { min: 2, max: MAX_N, lo: 1, hi: MAX_B });
    if (!b.ok) return b;
    if (a.input.length !== b.input.length) return err('costs', `There are ${S(a.input.length)} candy counts but ${S(b.input.length)} costs; give one cost per type.`);
    return { ok: true, input: { candies: a.input, costs: b.input } };
  },
  oracle({ candies, costs }) {
    const n = candies.length;
    const fits = (from: number, to: number): boolean => {
      const limit = Math.min(...candies.slice(from, to).map((x, k) => x * (costs[from + k] ?? 1)));
      for (let price = 1; price <= limit; price++) {
        let ok = true;
        for (let k = from; k < to; k++) {
          const b = costs[k] ?? 1;
          if (price % b !== 0 || (candies[k] ?? 1) % (price / b) !== 0) ok = false;
        }
        if (ok) return true;
      }
      return false;
    };
    const fewest = Array.from({ length: n + 1 }, () => Infinity);
    fewest[0] = 0;
    for (let to = 1; to <= n; to++) {
      for (let from = 0; from < to; from++) if (fits(from, to)) fewest[to] = Math.min(fewest[to] ?? Infinity, (fewest[from] ?? Infinity) + 1);
    }
    return fewest[n] ?? -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['prices'])) {
      const prices = v['prices'] as number[];
      const d = at(v['d']);
      return arrayViz(prices, { marks: d === null ? {} : { d: Math.min(prices.length - 1, Math.max(0, d - 1)) }, highlight: [] });
    }
    const i = at(v['i']);
    const start = at(v['start']);
    const marks: Record<string, number> = {};
    if (i !== null && i < input.costs.length) marks['i'] = i;
    if (start !== null) marks['start'] = start;
    const totals = input.candies.map((x, k) => x * (input.costs[k] ?? 1));
    return arrayViz(totals, { marks, highlight: i === null || i >= totals.length ? [] : [i], range: start !== null && i !== null ? [start, Math.min(i, totals.length - 1)] : null });
  },
  brute: {
    name: 'Keep the list of every price the current tag could show',
    idea: 'Start a tag at the first type and list every pack price it could use: cost times each divisor of its candy count. Move right; keep only the prices the next type can also reach. When the list becomes empty, the run must end, so start a new tag at that type.',
    watch: ['i', 'start', 'd', 'prices', 'tags'],
    listing: `function solve({ candies, costs }) {
  let tags = 0;
  let prices = [];
  for (let i = 0; i < candies.length; i++) {
    prices = prices.filter((c) => c % costs[i] === 0 && candies[i] % (c / costs[i]) === 0);
    if (prices.length === 0) {
      tags++;
      const start = i;
      for (let d = 1; d <= candies[start]; d++) {
        if (candies[start] % d === 0) prices.push(costs[start] * d);
      }
    }
  }
  return tags;
}`,
    notes: [
      header,
      N(2, 'Starts the tag count at zero.', 'The first type always opens a tag, which the loop adds itself.', 'A plain counter, increased each time a run starts.', 'Starting at 1 with special handling of type 0 would duplicate code.', 'Counting the groups of a greedy partition.'),
      N(3, 'Starts with no candidate prices.', 'An empty list tells the loop that no tag is open yet.', 'prices will hold every pack price the open tag could still use.', 'A Set would also work; a list keeps the order easy to show.', 'Holding the set of choices that are still possible.'),
      N(4, 'Visits each candy type i from left to right.', 'A tag covers a contiguous run, so types are joined to it in order.', 'i runs over every index.', 'Trying every cut point instead is the slow partition search.', 'The sweep of a greedy grouping.'),
      N(5, 'Keeps only the prices type i can also reach.', 'A price c works for type i when it is cost times a divisor of the candy count.', 'c must be a multiple of costs[i], and c / costs[i] must divide candies[i].', 'Recomputing all of type i\'s prices and intersecting gives the same list.', 'Narrowing a candidate set as each constraint arrives.'),
      N(6, 'Checks whether no shared price is left.', 'An empty list means type i cannot join the open tag.', 'The length of the filtered list is compared with zero.', 'Checking before filtering would need a copy of the list.', 'Detecting when a greedy group must close.'),
      N(7, 'Opens a new tag.', 'Type i needs a tag of its own run, starting here.', 'tags grows by one.', 'Recording run boundaries would let the runs be printed too.', 'Starting a new group in a greedy partition.'),
      N(8, 'Remembers that the new run starts at type i.', 'The new candidate prices come from this type alone.', 'start is a copy of i, used in the divisor loop.', 'Using i directly works; start makes the picture show the run.', 'Marking the left end of the current group.'),
      N(9, 'Tries every possible pack size d for the first type of the run.', 'A pack size must divide the candy count, and every divisor is a choice.', 'd runs from 1 up to candies[start].', 'Stopping at the square root and adding both divisors is faster.', 'Listing divisors by trial.'),
      N(10, 'Adds cost times d when d divides the candy count.', 'That pack price is one the new tag could show.', 'The modulo test checks divisibility; push appends the price.', 'Listing divisors in pairs up to the square root would halve the work.', 'Building the candidate list of a new group.'),
      N(14, 'Returns the number of tags used.', 'Every type is covered by exactly one run, and each run uses one tag.', 'The counter is returned unchanged.', 'Returning the runs instead would answer a different question.', 'The end of a greedy partition.'),
    ],
    complexity: { time: 'O(n · A)', space: 'O(A)', reason: 'Each new run lists divisors by trying all A values up to the candy count, and each step filters a list of at most d(A) prices; that list is the extra memory.' },
  },
  optimal: {
    name: 'Greedy with gcd and lcm',
    idea: 'A run can share a price P exactly when P is a multiple of every cost (so lcm of the costs divides P) and P divides every candies × cost (so P divides their gcd). So a run fits exactly when lcm(costs) divides gcd(candies × costs). Extend the run while that holds; otherwise start a new one.',
    watch: ['i', 'g', 'l', 'ng', 'nl', 'tags', 'a', 'b'],
    listing: `function solve({ candies, costs }) {
  let tags = 1;
  let g = candies[0] * costs[0];
  let l = costs[0];
  for (let i = 1; i < candies.length; i++) {
    const ng = gcd(g, candies[i] * costs[i]);
    const nl = l / gcd(l, costs[i]) * costs[i];
    if (ng % nl === 0) {
      g = ng;
      l = nl;
    } else {
      tags++;
      g = candies[i] * costs[i];
      l = costs[i];
    }
  }
  return tags;
}
function gcd(a, b) {
  while (b !== 0) {
    [a, b] = [b, a % b];
  }
  return a;
}`,
    notes: [
      header,
      N(2, 'Starts with one tag, for the run that holds type 0.', 'There is at least one type, so at least one tag is needed.', 'tags begins at 1 and grows whenever a run is closed.', 'Starting at 0 and opening the first run in the loop also works.', 'Seeding a greedy partition with its first group.'),
      N(3, 'Sets g to the total value of type 0: candies times cost.', 'A shared price must divide every candies × cost in the run; g is their gcd so far.', 'For one type the gcd is just its own product.', 'Storing every product and recomputing the gcd later would repeat work.', 'Keeping a running gcd for a run.'),
      N(4, 'Sets l to the cost of type 0.', 'A shared price must be a multiple of every cost; l is their lcm so far.', 'For one type the lcm is just its cost.', 'Keeping the costs in a list and recomputing the lcm would be slower.', 'Keeping a running lcm for a run.'),
      N(5, 'Visits each later type i from left to right.', 'Each type either joins the open run or starts a new one.', 'i runs from 1 to the last index.', 'A dynamic program over all cut points is correct but needless here.', 'The sweep of a greedy grouping.'),
      N(6, 'Computes ng, the gcd of the run including type i.', 'If type i joins, the shared price must also divide its candies × cost.', 'gcd(g, x) folds one more value into a running gcd.', 'Factoring every number into primes would also work, far more slowly.', 'Updating a gcd incrementally.'),
      N(7, 'Computes nl, the lcm of the run\'s costs including type i.', 'If type i joins, the shared price must also be a multiple of its cost.', 'lcm(l, c) = l / gcd(l, c) × c; dividing first keeps the numbers small.', 'Multiplying first, l × c / gcd, can overflow in typed languages.', 'Updating an lcm incrementally.'),
      N(8, 'Checks whether nl divides ng.', 'A price exists for the whole run exactly when the lcm of costs divides the gcd of totals.', 'A remainder of zero means some multiple of nl divides every total; nl itself works.', 'Testing each candidate price, as the slower method does, reaches the same verdict.', 'Turning a "does some value exist" question into one divisibility test.'),
      N(9, 'Keeps the larger run\'s gcd.', 'Type i joined, so the run\'s gcd now includes it.', 'g takes the value ng.', 'Recomputing it later from the run\'s members would repeat work.', 'Committing a running aggregate.'),
      N(10, 'Keeps the larger run\'s lcm.', 'Type i joined, so the run\'s lcm now includes its cost.', 'l takes the value nl.', 'nl never exceeds ng here, so it cannot grow without bound.', 'Committing a running aggregate.'),
      N(12, 'Closes the run and opens a new tag at type i.', 'No single price fits the run plus type i, so a new run must start.', 'tags grows by one.', 'Ending the run earlier never helps, because a shorter run only removes constraints.', 'Starting a new group in a greedy partition.'),
      N(13, 'Resets g to type i\'s own candies × cost.', 'The new run contains type i alone so far.', 'A fresh gcd seed for the new run.', 'Carrying the old g over would wrongly keep old constraints.', 'Restarting an aggregate for a new group.'),
      N(14, 'Resets l to type i\'s own cost.', 'The new run\'s lcm starts from its only cost.', 'A fresh lcm seed for the new run.', 'Carrying the old l over would make the run fail too early.', 'Restarting an aggregate for a new group.'),
      N(17, 'Returns the number of tags.', 'The greedy runs are as long as possible, which gives the fewest runs.', 'The counter is returned unchanged.', 'A dynamic program would return the same count with more work.', 'The end of a greedy partition.'),
      N(19, 'Enters gcd with the two numbers a and b.', 'Both the running gcd and the lcm formula need a greatest common divisor.', 'A separate helper keeps the main loop readable.', 'A recursive version is shorter but adds call frames.', 'Euclid\'s algorithm, the standard gcd.'),
      N(20, 'Repeats while b is not zero.', 'Euclid\'s algorithm ends when the remainder reaches zero.', 'Each pass replaces the pair with a smaller one.', 'Repeated subtraction also works but is much slower.', 'The loop of Euclid\'s algorithm.'),
      N(21, 'Replaces (a, b) with (b, a mod b).', 'Any common divisor of a and b also divides a mod b, so the gcd is unchanged.', 'Array destructuring swaps both values in one statement.', 'A temporary variable does the same in three lines.', 'The step of Euclid\'s algorithm.'),
      N(23, 'Returns a, the greatest common divisor.', 'When b is zero, a is the last non-zero remainder, which is the gcd.', 'a is returned as is.', 'Returning b would always give zero here.', 'Finishing Euclid\'s algorithm.'),
    ],
    complexity: { time: 'O(n log C)', space: 'O(1)', reason: 'Each type costs two gcd computations of O(log C) steps, where C bounds candies × cost; only a few numbers are kept.' },
  },
  teaching: {
    statement: 'A shop sells n kinds of candy in a row. Kind i has candies[i] candies, each costing costs[i]. For every kind you choose a pack size d that divides candies[i] exactly; a pack then costs costs[i] × d. A single price tag can be hung over a run of neighbouring kinds only if their pack prices are all equal. Choose the pack sizes to use as few tags as possible and return that number.',
    inputFormat: 'candies: positive whole numbers, one per kind. costs: positive whole numbers, one per kind, in the same order.',
    outputFormat: 'One whole number: the fewest tags.',
    intuition: 'A run can share a price P when P is a multiple of every cost and P divides every candies × cost. Such P exists exactly when lcm(costs) divides gcd(candies × costs). Removing a kind from a run only loosens these rules, so taking each run as long as possible is optimal.',
    bruteForce: 'Keep the explicit list of prices the open run could use (cost × divisor of the first kind), filter it as kinds join, and start a new run when it empties. Listing divisors by trial costs O(A) per run.',
    optimal: 'Sweep once keeping the run\'s gcd of candies × cost and lcm of costs; when lcm does not divide gcd, start a new run. O(n log C) time, O(1) memory.',
    edgeCases: ['All kinds can share one price → the answer is 1.', 'No two neighbours can share → the answer is n.', 'A pack size of 1 or of the whole candy count is always allowed.', 'With 200,000 kinds, trying every cut point is too slow.'],
    mistakes: ['Checking only neighbouring pairs: three kinds can fail together even when each pair fits.', 'Computing lcm as a × b / gcd in 32-bit integers, which overflows.', 'Choosing a pack size that does not divide the candy count.'],
    hints: ['For a fixed run, what must a shared price be a multiple of, and what must it divide?', 'If a run works, does every shorter run inside it also work?', 'Which two running values summarise a run in O(1) space?'],
    interview: 'Rewrite the condition on one shared price as "lcm of costs divides gcd of candies × cost", argue that runs are hereditary so greedy longest runs are optimal, and mention overflow care when updating the lcm.',
  },
  examples: [
    { name: 'One run, then a break', raw: { candies: '12, 6, 10, 7', costs: '2, 3, 1, 5' }, why: 'The first two kinds can share price 6, but the third (total 10) cannot join them; the last two then share price 5, so the answer is 2.' },
    { name: 'Everyone shares', raw: { candies: '8, 4, 24', costs: '3, 6, 1' }, why: 'Edge case: price 24 fits all three kinds, so one tag is enough.' },
    { name: 'Nobody shares', raw: { candies: '1, 1, 1', costs: '2, 3, 2' }, why: 'Edge case: one candy per kind fixes each price, and neighbours differ, so each kind needs its own tag.' },
    { name: 'A third kind breaks the run', raw: { candies: '6, 30, 10', costs: '5, 3, 2' }, why: 'The first two share 15 or 30; adding the third makes the lcm of costs 30, which does not divide the gcd 10, so a second tag starts.' },
    { name: 'Two tags of two', raw: { candies: '9, 3, 4, 2', costs: '1, 3, 5, 10' }, why: 'The first two kinds share price 9 and the last two share 20 (or 10), but no price links the middle pair, so the row splits into two runs.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, MAX_N);
    const small = rand() < 0.5;
    const candies = Array.from({ length: n }, () => randInt(rand, 1, small ? 12 : MAX_A));
    const costs = Array.from({ length: n }, () => randInt(rand, 1, small ? 4 : MAX_B));
    return { candies: candies.join(', '), costs: costs.join(', ') };
  },
});
