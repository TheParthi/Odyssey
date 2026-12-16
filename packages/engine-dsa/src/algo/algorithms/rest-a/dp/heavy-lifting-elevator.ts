import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly x: number;
  readonly weights: number[];
}

const header = solveNote(
  'returns the fewest elevator rides needed to carry everyone when one ride holds at most x in total weight',
  'x and weights',
  'A plain function is enough; the whole search or table lives inside one call.',
  'Packing items into the fewest equal-capacity loads: trucks, bins, batches of jobs.',
);

export const heavyLiftingElevator = problem<In, number>({
  id: 'heavy-lifting-elevator',
  title: 'Heavy Lifting Elevator',
  source: restCredit(1144, 'Heavy Lifting Elevator', [
    page('TakeUForward practice page: "Heavy Lifting Elevator"', 'https://takeuforward.org/practice/dsa/heavy-lifting-elevator'),
  ]),
  family: 'dp',
  catalogueIds: ['t1144'],
  fields: [
    { name: 'x', label: 'Weight limit x', hint: 'A whole number from 1 to 1000000000: the most one ride may carry.' },
    { name: 'weights', label: 'Weights', hint: 'One weight per person, whole numbers from 1 to x, separated by commas. 1 to 5 people (n is the count).' },
  ],
  limits: '1–5 people, x from 1 to 10⁹, every weight from 1 to x. (The original allows n up to 20; five keeps the 2⁵ = 32 table states and the brute-force search readable.)',
  parse(raw): Parsed<In> {
    const x = intValue(raw['x'], 'x', 1, 1000000000);
    if (!x.ok) return x;
    const w = intList(raw['weights'], 'weights', { min: 1, max: 5, lo: 1, hi: 1000000000 });
    if (!w.ok) return w;
    const heavy = w.input.find((v) => v > x.input);
    if (heavy !== undefined) return err('weights', `${S(heavy)} is heavier than the limit x = ${S(x.input)}; every person must fit alone.`);
    return { ok: true, input: { x: x.input, weights: w.input } };
  },
  oracle({ x, weights }) {
    const n = weights.length;
    const full = (1 << n) - 1;
    const fits: boolean[] = [];
    for (let s = 0; s <= full; s++) {
      let sum = 0;
      for (let b = 0; b < n; b++) if ((s >> b) & 1) sum += weights[b] ?? 0;
      fits.push(sum <= x);
    }
    const f: number[] = [0];
    for (let m = 1; m <= full; m++) {
      const low = m & -m;
      let best = Infinity;
      for (let s = m; s > 0; s = (s - 1) & m) if ((s & low) !== 0 && fits[s] === true) best = Math.min(best, (f[m ^ s] ?? Infinity) + 1);
      f.push(best);
    }
    return f[full] ?? 0;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['rides'])) {
      const rides = v['rides'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['mask'] === 'number' && v['mask'] < rides.length) marks['mask'] = v['mask'];
      if (typeof v['next'] === 'number' && v['next'] < rides.length) marks['next'] = v['next'];
      return arrayViz(rides, { marks, highlight: Object.values(marks) });
    }
    const loads = Array.isArray(v['loads']) ? (v['loads'] as number[]) : [];
    if (loads.length > 0) {
      const marks: Record<string, number> = {};
      if (typeof v['r'] === 'number' && v['r'] < loads.length) marks['r'] = v['r'];
      return arrayViz(loads, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number' && v['i'] < input.weights.length) marks['i'] = v['i'];
    return arrayViz(input.weights, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Place each person in every possible ride',
    idea: 'Take the people in order. Each one either joins a ride already started (if it still fits under x) or starts a new ride. Recursion tries every such choice and keeps the smallest number of rides at the end. The number of groupings grows faster than exponentially.',
    watch: ['loads', 'best', 'i', 'r'],
    listing: `function solve({ x, weights }) {
  const loads = [];
  let best = weights.length;
  function place(i) {
    if (i === weights.length) {
      best = Math.min(best, loads.length);
      return;
    }
    for (let r = 0; r < loads.length; r++) {
      if (loads[r] + weights[i] <= x) {
        loads[r] += weights[i];
        place(i + 1);
        loads[r] -= weights[i];
      }
    }
    loads.push(weights[i]);
    place(i + 1);
    loads.pop();
  }
  place(0);
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates loads, the total weight of each ride started so far.', 'Whether a person can join a ride depends only on that ride\'s current load.', 'An empty array: no rides yet.', 'Storing the people in each ride would allow printing the groups but costs more.', 'Bin-packing searches that track only bin fill levels.'),
      N(3, 'Starts best at n, one ride per person.', 'Every weight is at most x, so everyone riding alone always works; the answer is never more.', 'weights.length is n.', 'Starting at Infinity also works but n is a true, reachable answer.', 'Seeding a minimum with a known valid solution.'),
      N(4, 'Declares place, which decides the ride for person i.', 'Each call makes one choice and passes the rest to deeper calls.', 'i is the index of the person being placed; loads is shared and undone after each try.', 'Passing a copy of loads avoids the undo lines but copies on every call.', 'Backtracking over assignments of items to groups.'),
      N(5, 'Checks whether everyone has been placed.', 'A complete grouping has a ride count that can be compared with the best.', 'i reaching n means persons 0 to n - 1 all have rides.', 'Counting placed people separately says the same thing with more state.', 'The base case of an assignment search.'),
      N(6, 'Keeps the smaller of best and the rides used here.', 'This grouping might use fewer rides than any seen before.', 'loads.length is the number of rides started.', 'An if with an assignment does the same.', 'Recording one complete candidate.'),
      N(7, 'Returns from a complete grouping.', 'Nobody is left to place on this path.', 'A bare return goes back to the caller\'s loop.', 'Continuing would only run an empty loop and a useless new ride.', 'Leaving a recursion\'s base case.'),
      N(9, 'Tries every ride r that has already started.', 'Person i may share any ride that still has room.', 'r runs over the indices of loads.', 'Trying only the fullest or emptiest ride is a heuristic and can miss the best grouping.', 'The choice loop of a bin-packing search.'),
      N(10, 'Checks that person i fits into ride r.', 'A ride may never carry more than x.', 'Adds the weight to the ride\'s load and compares with x.', 'Using < would wrongly refuse a ride that lands exactly on x.', 'A capacity test before placing an item.'),
      N(11, 'Puts person i into ride r.', 'The deeper calls must see the ride\'s new load.', 'Adds the weight to loads[r].', 'Copying loads with the change avoids undoing, at a copying cost.', 'The "choose" half of backtracking.'),
      N(12, 'Places everyone after person i, given this choice.', 'Each choice for i leads to its own set of groupings to explore.', 'A recursive call on the next index.', 'An explicit stack would do the same with more code.', 'The "explore" half of backtracking.'),
      N(13, 'Takes person i out of ride r again.', 'The next choice in the loop must start from the old load.', 'Subtracts the weight that line 11 added.', 'Forgetting this leaves ghost weight in the ride and blocks later choices.', 'The "unchoose" half of backtracking.'),
      N(16, 'Starts a new ride with person i in it.', 'Opening a fresh ride is always possible, since no weight is over x.', 'push adds a load equal to this person\'s weight.', 'Trying a new ride first finds poor answers first; order does not change the result.', 'The "open a new bin" choice.'),
      N(17, 'Places everyone after person i, with the new ride open.', 'This choice also has its own groupings to explore.', 'The same recursive call as line 12.', 'Nothing simpler explores the rest.', 'The "explore" half of backtracking.'),
      N(18, 'Closes the ride opened on line 16.', 'The caller must see loads exactly as it was before this call.', 'pop removes the last ride.', 'Skipping it would keep adding rides forever across branches.', 'The "unchoose" half of backtracking.'),
      N(20, 'Starts the search with person 0 and no rides.', 'The recursion fills in every grouping from the empty one.', 'place(0) is the root call.', 'Opening the first ride by hand would only repeat line 16.', 'Launching a recursive search.'),
      N(21, 'Returns the fewest rides found.', 'Every grouping has been tried.', 'best holds the minimum ride count.', 'Returning the groups needs them stored during the search.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(Bₙ · n)', space: 'O(n)', reason: 'The search visits every way to split n people into rides (the Bell number Bₙ, which grows faster than 2ⁿ), looping over up to n rides at each call.' },
  },
  optimal: {
    name: 'Bitmask DP: fewest rides, then lightest last ride',
    idea: 'For each set of people already carried (a bitmask), store the fewest rides used and, among those, the lightest load of the ride still open. Adding one more person either fits in that open ride or opens a new one. The answer is the entry for the set of everyone.',
    watch: ['full', 'rides', 'last', 'mask', 'p', 'next', 'r', 'load'],
    listing: `function solve({ x, weights }) {
  const n = weights.length;
  const full = 1 << n;
  const rides = new Array(full).fill(n + 1);
  const last = new Array(full).fill(0);
  rides[0] = 1;
  let next = 0;
  let r = 0;
  let load = 0;
  for (let mask = 0; mask < full; mask++) {
    for (let p = 0; p < n; p++) {
      if ((mask & (1 << p)) === 0) {
        next = mask | (1 << p);
        r = rides[mask];
        load = last[mask] + weights[p];
        if (load > x) {
          r = r + 1;
          load = weights[p];
        }
        if (r < rides[next] || (r === rides[next] && load < last[next])) {
          rides[next] = r;
          last[next] = load;
        }
      }
    }
  }
  return rides[full - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of people as n.', 'The table has one entry per subset of the n people.', 'weights.length counts the people.', 'Reading weights.length everywhere works but is longer.', 'Sizing a subset DP.'),
      N(3, 'Computes full = 2ⁿ, the number of subsets.', 'Each subset is a number from 0 to 2ⁿ - 1, one bit per person.', '1 << n shifts a 1 left n places.', 'Math.pow(2, n) gives the same number less directly.', 'Any DP over subsets with bitmasks.'),
      N(4, 'Creates rides, filled with n + 1 for "not reached yet".', 'No subset needs more than n rides, so n + 1 is larger than any real answer.', 'One slot per subset.', 'Infinity works too but prints badly in the table.', 'Initialising a minimisation table with a too-big value.'),
      N(5, 'Creates last, the load of the open ride for each subset.', 'Two ways to carry the same people with the same ride count differ only in how full the open ride is.', 'One slot per subset, starting at 0.', 'Storing every ride\'s load would be needed only for a different, harder state.', 'Keeping a tie-breaker beside the main DP value.'),
      N(6, 'Sets the empty set to 1 ride with load 0.', 'Treating an empty open ride as ride number 1 means the first person always joins it.', 'rides[0] = 1 and last[0] is already 0.', 'Starting at 0 rides needs a special case for the first person.', 'A base case chosen so the transition needs no exceptions.'),
      N(7, 'Declares next, the subset a transition leads to.', 'Declaring it once at the top keeps it visible at every step of the trace.', 'Starts at 0 and is overwritten before each use.', 'Declaring it inside the loop with const is the usual style; it reads the same.', 'Hoisting scratch variables of a DP transition.'),
      N(8, 'Declares r, the ride count a transition produces.', 'The transition computes a candidate count before comparing it with the table.', 'Starts at 0 and is overwritten before each use.', 'A const inside the loop works too, but is out of view between transitions.', 'Hoisting scratch variables of a DP transition.'),
      N(9, 'Declares load, the open-ride load a transition produces.', 'It is the tie-breaker paired with r for each candidate.', 'Starts at 0 and is overwritten before each use.', 'A let inside the loop works too, but is out of view between transitions.', 'Hoisting scratch variables of a DP transition.'),
      N(10, 'Visits every subset mask in increasing order.', 'Adding a person only sets a bit, which makes the number larger, so every mask is final before it is used.', 'mask runs from 0 to 2ⁿ - 1.', 'A queue over subsets would also work but is more code.', 'Ordering subset states so each is complete before use.'),
      N(11, 'Tries every person p as the next one to carry.', 'Any person not yet carried could be next.', 'p runs from 0 to n - 1.', 'Iterating only the unset bits is faster but harder to read.', 'The transition loop of a subset DP.'),
      N(12, 'Checks that person p is not in mask yet.', 'A person is carried only once.', 'mask & (1 << p) is 0 when bit p is clear.', 'The parentheses around the & matter: === binds tighter than &.', 'Testing membership of an element in a bitmask.'),
      N(13, 'Sets next to the subset with person p added.', 'This is the state the transition leads to.', 'mask | (1 << p) sets bit p.', 'mask + (1 << p) is the same here because the bit was clear.', 'Adding an element to a bitmask.'),
      N(14, 'Sets r to the ride count of mask.', 'If p fits in the open ride, the count does not change.', 'Copies rides[mask].', 'Nothing simpler gives the starting count.', 'Reading the source state of a transition.'),
      N(15, 'Tries putting p into the open ride: load = open load + weight.', 'This is the cheapest option when it fits.', 'Adds weights[p] to last[mask].', 'Checking the fit before adding gives the same result.', 'Trying the cheap transition first.'),
      N(16, 'Checks whether the open ride would go over x.', 'If it would, p must start a new ride.', 'Compares the trial load with x.', 'Using >= would refuse a ride exactly at x, which is allowed.', 'A capacity test inside a DP transition.'),
      N(17, 'Counts one more ride.', 'p cannot join the open ride, so a new one begins.', 'r grows by one; the old open ride is closed.', 'Nothing else changes the count.', 'Opening a new bin in a packing DP.'),
      N(18, 'Makes p the only person in the new open ride.', 'The new ride\'s load is just p\'s weight.', 'load is reset to weights[p].', 'Keeping the old load would be wrong: that ride is closed.', 'Resetting the open bin\'s level.'),
      N(20, 'Checks whether this way of reaching next beats the stored one.', 'Fewer rides is better; with equal rides, a lighter open ride leaves more room for later people.', 'Compares r first, then load as a tie-breaker.', 'Comparing only r would throw away the useful lighter-load states.', 'Lexicographic comparison of (rides, load) pairs.'),
      N(21, 'Stores the better ride count for next.', 'next can now be reached with r rides.', 'Assigns into the table.', 'Nothing simpler records the improvement.', 'Relaxing a DP entry.'),
      N(22, 'Stores the matching open-ride load for next.', 'The load belongs with the ride count just stored.', 'Assigns into the second table.', 'Storing the pair as one array entry works too.', 'Relaxing the tie-breaker alongside the main value.'),
      N(27, 'Returns the ride count for the set of everyone.', 'full - 1 has all n bits set: every person carried.', 'Reads the last table entry.', 'Taking a minimum over other entries is not needed; this one is the answer.', 'Reading the final state of a subset DP.'),
    ],
    complexity: { time: 'O(2ⁿ · n)', space: 'O(2ⁿ)', reason: 'Each of the 2ⁿ subsets tries n people with O(1) work; two tables of 2ⁿ entries are stored.' },
  },
  teaching: {
    statement: 'n people with given weights wait for an elevator that can carry at most x total weight per ride. Every person weighs at most x. Split everyone into rides so that no ride is overloaded, and return the smallest possible number of rides.',
    inputFormat: 'x: the weight limit of one ride. weights: one weight per person (n is the count).',
    outputFormat: 'One whole number: the fewest rides.',
    intuition: 'Greedy filling can fail, so search is needed. The search is cheaper over sets of people than over orders: for the set already carried, only two numbers matter — how many rides were used, and how full the last ride is. Fewer rides is better; with equal rides, a lighter last ride is better.',
    bruteForce: 'Recursively place each person in any started ride that has room, or a new ride: tries every grouping, Bell-number many.',
    optimal: 'DP over bitmasks storing (rides, load of the open ride) and taking the best pair: O(2ⁿ · n) time, O(2ⁿ) memory — fine for n ≤ 20.',
    edgeCases: ['One person: one ride.', 'Every pair is too heavy: everyone rides alone, so the answer is n.', 'Everyone fits together: one ride.', 'A ride exactly at x is allowed.'],
    mistakes: ['Using first-fit or sorting greedily, which can use one ride too many.', 'Keeping only the ride count per subset and dropping the open-ride load tie-break.', 'Writing mask & 1 << p === 0 without parentheses, which compares before masking.'],
    hints: ['Once a set of people has been carried, what two numbers describe everything that matters for the rest?', 'If two ways use the same number of rides, which one is better for later people?'],
    interview: 'Say greedy fails (give a small example), then propose the subset DP with the (rides, last load) pair and explain why the pair ordering is safe. Mention n ≤ 20 makes 2ⁿ · n about 2 × 10⁷ operations.',
  },
  examples: [
    { name: 'Two rides by pairing', raw: { x: '10', weights: '7, 2, 5, 3' }, why: 'The total is 17, so at least 2 rides; 7 + 3 and 2 + 5 achieve it.' },
    { name: 'One person', raw: { x: '5', weights: '5' }, why: 'The smallest input; a ride exactly at the limit is allowed.' },
    { name: 'Nobody can share', raw: { x: '6', weights: '4, 5, 6' }, why: 'Every pair is over 6, so each person rides alone: 3.' },
    { name: 'First-fit is not enough', raw: { x: '10', weights: '5, 4, 3, 3, 5' }, why: 'Filling rides in order uses 3 (5 + 4, 3 + 3, 5); the best split 5 + 5 and 4 + 3 + 3 uses 2.' },
  ],
  generate(rand) {
    const n = rand() < 0.8 ? randInt(rand, 1, 3) : randInt(rand, 4, 5);
    const x = rand() < 0.85 ? randInt(rand, 5, 20) : randInt(rand, 1, 1000000000);
    const w = Array.from({ length: n }, () => randInt(rand, 1, x));
    return { x: S(x), weights: w.join(', ') };
  },
});
