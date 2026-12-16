import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly power: number[];
}

const MAX_N = 4;

const header = solveNote(
  'returns the fewest days needed to defeat every monster when mana builds up by a growing daily gain',
  'power, the strength of each monster',
  'A plain function is enough: the powers are only read and one number comes back.',
  'Ordering jobs whose cost shrinks as you get stronger (levelling up between tasks).',
);

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['dp'])) {
    const dp = v['dp'] as number[];
    const marks: Record<string, number> = {};
    if (typeof v['mask'] === 'number' && v['mask'] < dp.length) marks['mask'] = v['mask'];
    return arrayViz(dp, { marks, highlight: Object.values(marks), settled: dp.flatMap((x, k) => (x !== -1 ? [k] : [])) });
  }
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < input.power.length) marks['i'] = v['i'];
  let dead: number[] = [];
  if (Array.isArray(v['killed'])) dead = (v['killed'] as unknown[]).flatMap((x, k) => (x === true ? [k] : []));
  else if (typeof v['mask'] === 'number') {
    const m = v['mask'];
    dead = input.power.flatMap((_, k) => (((m >> k) & 1) === 1 ? [k] : []));
  }
  return arrayViz(input.power, { marks, highlight: Object.values(marks), settled: dead });
}

export const minimumTimeToKillAllMonsters = problem<In, number>({
  id: 'minimum-time-to-kill-all-monsters',
  title: 'Minimum Time to Kill All Monsters',
  source: restCredit(650, 'Minimum Time to Kill All Monsters', [
    page('TakeUForward practice page: "Minimum Time to Kill All Monsters"', 'https://takeuforward.org/practice/dsa/minimum-time-to-kill-all-monstes'),
    doocs(2403, 'Minimum Time to Kill All Monsters'),
    leetcode('minimum-time-to-kill-all-monsters', 2403, 'Minimum Time to Kill All Monsters'),
  ]),
  family: 'dp',
  catalogueIds: ['t0650'],
  fields: [{ name: 'power', label: 'Monster powers', hint: `Whole numbers from 1 to 1000000000, separated by commas. 1 to ${S(MAX_N)} of them.` }],
  limits: `1–${S(MAX_N)} monsters, each power from 1 to 10^9. (The original allows 17 monsters; ${S(MAX_N)} keeps the plain try-every-order search inside the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intList(raw['power'], 'power', { min: 1, max: MAX_N, lo: 1, hi: 1_000_000_000 });
    if (!a.ok) return a;
    return { ok: true, input: { power: a.input } };
  },
  oracle({ power }) {
    const orders: number[][] = [[]];
    for (let len = 0; len < power.length; len++) {
      const next: number[][] = [];
      for (const o of orders) for (let k = 0; k < power.length; k++) if (!o.includes(k)) next.push([...o, k]);
      orders.splice(0, orders.length, ...next);
    }
    let best = Number.MAX_SAFE_INTEGER;
    for (const o of orders) {
      let days = 0;
      o.forEach((m, pos) => {
        const g = pos + 1;
        days += Math.floor(((power[m] ?? 0) + g - 1) / g);
      });
      best = Math.min(best, days);
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every order of kills',
    idea: 'The k-th kill happens with a daily gain of k, so a monster of power p then takes ceil(p / k) days. Recursively pick which monster to kill next, try them all, and keep the cheapest total: every one of the n! orders is visited.',
    watch: ['gain', 'i', 'days', 'total', 'best', 'killed'],
    listing: `function solve({ power }) {
  const n = power.length;
  const killed = power.map(() => false);
  function fight(gain) {
    if (gain === n + 1) {
      return 0;
    }
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (!killed[i]) {
        const days = Math.ceil(power[i] / gain);
        killed[i] = true;
        const total = days + fight(gain + 1);
        killed[i] = false;
        if (best === -1 || total < best) {
          best = total;
        }
      }
    }
    return best;
  }
  return fight(1);
}`,
    notes: [
      header,
      N(2, 'Stores the number of monsters, n.', 'The search ends after n kills, and the loops run over n monsters.', 'power.length read once into a constant.', 'Reading power.length everywhere works the same, only longer.', 'Naming a size used in several places.'),
      N(3, 'Marks every monster as still alive.', 'A monster can be defeated only once, so the search must remember who is gone.', 'One true/false flag per monster, all false at the start.', 'A bitmask number would do the same; the better approach uses one.', 'The "visited" flags of any backtracking search.'),
      N(4, 'Declares fight(gain): the fewest days to finish the living monsters when the daily gain is gain.', 'After k kills the gain is k + 1, so gain also counts how far the search has gone.', 'One parameter; who is alive lives in killed.', 'Passing the mana too is useless: mana is 0 after every kill.', 'A "one decision per level" backtracking recursion.'),
      N(5, 'Checks whether all n monsters are already defeated.', 'The gain becomes n + 1 only after the n-th kill.', 'Compares gain with n + 1.', 'Counting killed flags would test the same thing more slowly.', 'The base case of the recursion.'),
      N(6, 'Returns 0 more days.', 'Nobody is left, so no more waiting is needed.', 'A plain zero, so the callers\' sums stay right.', 'Returning -1 would be read as "no answer" by the caller.', 'The neutral value at the end of a path.'),
      N(8, 'Starts best at -1, meaning nothing tried yet.', 'The first monster tried at this level replaces it.', 'The update below treats -1 as "empty".', 'Infinity would also work but is avoided in traced values here.', 'A running minimum with a sentinel.'),
      N(9, 'Tries each monster i as the next kill.', 'Any living monster might be the best one to defeat now.', 'i runs over every index.', 'Sorting powers first is a tempting greedy that is not always right.', 'Branching over every choice.'),
      N(10, 'Skips monsters that are already defeated.', 'A dead monster cannot be fought again.', 'killed[i] is true for defeated ones.', 'Removing them from a list and putting them back is clumsier.', 'Pruning forbidden choices.'),
      N(11, 'Works out how many days monster i takes at this gain.', 'Mana grows by gain each day from 0, so it reaches power[i] after ceil(power[i] / gain) days.', 'Math.ceil of the division rounds a partial day up.', 'Simulating day by day gives the same number but is far slower for big powers.', 'Turning a rate and a target into a waiting time.'),
      N(12, 'Marks monster i as defeated.', 'Deeper calls must not choose it again.', 'Sets killed[i] to true before going deeper.', 'Copying the array for every call avoids undoing but costs memory.', 'The "choose" step of backtracking.'),
      N(13, 'Adds these days to the best finish with a gain one higher.', 'Killing i raises the gain by one and the rest is the same question again.', 'days + fight(gain + 1).', 'Passing a running total down and comparing at the leaves also works.', 'The "explore" step of backtracking.'),
      N(14, 'Brings monster i back to life.', 'The next choice at this level must see it as alive again.', 'Sets killed[i] back to false after the call returns.', 'Forgetting this leaves monsters dead and skips orders.', 'The "un-choose" step of backtracking.'),
      N(15, 'Checks whether this total is the first or a smaller one.', 'Only a cheaper order improves the answer for this level.', 'best === -1 catches the first candidate; otherwise compare.', 'Math.min would need a special case for the -1 sentinel.', 'Keeping a running minimum.'),
      N(16, 'Records the total as the new best.', 'It is the fewest days found so far from this state.', 'A plain assignment.', 'Storing the chosen monster too would let the order be printed.', 'Updating a running minimum.'),
      N(20, 'Returns the fewest days for the living monsters.', 'Every living monster has been tried as the next kill.', 'best holds the minimum.', 'Returning the order too is a different question.', 'Ending one level of backtracking.'),
      N(22, 'Starts with gain 1 and every monster alive.', 'That is the state on day 0.', 'fight(1) returns the whole answer.', 'Starting the gain at 0 would divide by zero.', 'Kicking off a backtracking search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'Every order of the n monsters is visited, with a loop of n at each level; the call stack and flags take O(n).' },
  },
  better: {
    name: 'Same search, remembering each set of defeated monsters',
    idea: 'The cost of finishing depends only on which monsters are already gone (a bitmask): that set also fixes the gain. Store each set\'s answer the first time it is worked out, so only 2^n sets are ever solved instead of n! orders.',
    watch: ['mask', 'gain', 'i', 'total', 'best', 'memo'],
    listing: `function solve({ power }) {
  const n = power.length;
  const memo = new Array(1 << n).fill(-1);
  function fight(mask, gain) {
    if (gain === n + 1) {
      return 0;
    }
    if (memo[mask] !== -1) {
      return memo[mask];
    }
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (((mask >> i) & 1) === 0) {
        const total = Math.ceil(power[i] / gain) + fight(mask | (1 << i), gain + 1);
        if (best === -1 || total < best) {
          best = total;
        }
      }
    }
    memo[mask] = best;
    return best;
  }
  return fight(0, 1);
}`,
    notes: [
      header,
      N(2, 'Stores the number of monsters, n.', 'It sizes the memo and bounds every loop.', 'power.length read once into a constant.', 'Reading power.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Makes one memo slot per set of defeated monsters, all -1.', 'There are 2^n sets; -1 marks "not solved yet" because real answers are at least 0.', '1 << n is 2^n; fill(-1) sets every slot.', 'A Map keyed by mask works too but is slower.', 'Memoising over subsets with a bitmask.'),
      N(4, 'Declares fight(mask, gain): fewest days to finish when the monsters in mask are gone.', 'Bit i of mask is 1 when monster i is defeated; gain is one more than the number of 1 bits.', 'gain is passed along so it need not be counted again.', 'Counting the bits of mask each time is the bottom-up version\'s choice.', 'A subset-state recursion.'),
      N(5, 'Checks whether every monster is defeated.', 'After n kills the gain is n + 1 and nothing is left.', 'Compares gain with n + 1.', 'mask === (1 << n) - 1 tests the same thing.', 'The base case of the recursion.'),
      N(6, 'Returns 0 more days.', 'No monster is left to wait for.', 'A plain zero keeps the callers\' sums right.', 'Storing it in the memo is unnecessary; it is instant.', 'The neutral value at the end of a path.'),
      N(8, 'Checks whether this set has been solved before.', 'Different kill orders reach the same set; its answer does not depend on the order.', 'A slot other than -1 holds a finished answer.', 'Skipping this check turns the method back into the brute force.', 'The lookup of top-down memoisation.'),
      N(9, 'Returns the stored answer at once.', 'Solving the same set again would repeat a whole subtree of work.', 'Reads memo[mask].', 'Nothing cheaper exists than a stored value.', 'Reusing an overlapping subproblem.'),
      N(11, 'Starts best at -1, meaning nothing tried yet.', 'The first living monster tried replaces it.', 'The update below treats -1 as "empty".', 'Infinity would also work but is avoided in traced values here.', 'A running minimum with a sentinel.'),
      N(12, 'Tries each monster i as the next kill.', 'Any living monster might be the best one to defeat now.', 'i runs over every index.', 'Looping only over zero bits needs bit tricks that are harder to read.', 'Branching over every choice.'),
      N(13, 'Skips monster i if its bit is already 1.', 'A defeated monster cannot be fought again.', '(mask >> i) & 1 reads bit i.', 'A separate killed array would duplicate what mask already says.', 'Testing membership in a bitmask set.'),
      N(14, 'Adds the days for monster i to the best finish after it is gone.', 'At this gain it takes ceil(power[i] / gain) days; then bit i is set and the gain rises by one.', 'mask | (1 << i) adds monster i to the set.', 'Simulating mana day by day gives the same days, far more slowly.', 'The transition of a subset DP.'),
      N(15, 'Checks whether this total is the first or a smaller one.', 'Only a cheaper choice improves this set\'s answer.', 'best === -1 catches the first candidate; otherwise compare.', 'Math.min would need a special case for the -1 sentinel.', 'Keeping a running minimum.'),
      N(16, 'Records the total as the new best.', 'It is the fewest days found so far for this set.', 'A plain assignment.', 'Storing the chosen monster too would let the order be rebuilt.', 'Updating a running minimum.'),
      N(20, 'Saves this set\'s answer in the memo.', 'The next time any order reaches this set, it is read instead of solved.', 'memo[mask] = best.', 'Saving before the loop would store an unfinished value.', 'The store of top-down memoisation.'),
      N(21, 'Returns the fewest days for this set.', 'Every living monster has been tried.', 'best holds the minimum.', 'Returning memo[mask] is the same value.', 'Ending one memoised call.'),
      N(23, 'Starts with nobody defeated and gain 1.', 'That is the state on day 0.', 'fight(0, 1): an empty mask and the starting gain.', 'Starting from the full set and removing monsters also works, backwards.', 'Kicking off a memoised search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n)', reason: 'Each of the 2^n sets is solved once with a loop over n monsters; the memo has 2^n slots and the stack is n deep.' },
  },
  optimal: {
    name: 'Bottom-up over subsets',
    idea: 'dp[mask] is the fewest days to defeat exactly the monsters in mask. The last of them was defeated when the gain equalled the size of mask, so dp[mask] = min over i in mask of dp[mask without i] + ceil(power[i] / size). Every smaller set has a smaller number, so counting masks upward fills the table in a valid order.',
    watch: ['mask', 'gain', 'i', 'cand', 'dp'],
    listing: `function solve({ power }) {
  const n = power.length;
  const full = 1 << n;
  const dp = new Array(full).fill(-1);
  dp[0] = 0;
  let mask = 0;
  let gain = 0;
  let i = 0;
  let cand = 0;
  for (mask = 1; mask < full; mask++) {
    gain = 0;
    for (i = 0; i < n; i++) {
      gain += (mask >> i) & 1;
    }
    for (i = 0; i < n; i++) {
      if ((mask >> i) & 1) {
        cand = dp[mask ^ (1 << i)] + Math.ceil(power[i] / gain);
        if (dp[mask] === -1 || cand < dp[mask]) {
          dp[mask] = cand;
        }
      }
    }
  }
  return dp[full - 1];
}`,
    notes: [
      header,
      N(2, 'Stores the number of monsters, n.', 'It decides how many sets exist and bounds the inner loops.', 'power.length read once into a constant.', 'Reading power.length each time works the same.', 'Naming a size used in several places.'),
      N(3, 'Works out how many sets there are, 2^n.', 'Masks run from 0 (nobody defeated) to full - 1 (everybody).', '1 << n shifts a 1 bit n places.', 'Math.pow(2, n) gives the same number.', 'Sizing a subset table.'),
      N(4, 'Makes the table, every entry -1 for "not filled yet".', 'Each set\'s answer is built from smaller sets\' answers.', 'An array of full slots.', 'A typed array would be faster but cannot hold -1 as clearly in a Uint array.', 'Allocating a bitmask DP table.'),
      N(5, 'Sets dp[0] to 0.', 'Defeating nobody takes no days; every other set builds on this.', 'A plain assignment to the empty set.', 'Leaving it -1 would make every set unreachable.', 'The base case of a subset DP.'),
      N(6, 'Declares the mask counter before the loop.', 'The watched names exist from the start, so every step can show them.', 'let with a starting value of 0.', 'Declaring inside the for header is usual but hides it from the trace.', 'Keeping traced loop variables in scope.'),
      N(7, 'Declares gain, the size of the current set.', 'It is the daily gain when the last monster of the set is defeated.', 'Reset and recounted for every mask.', 'A precomputed popcount table would save the inner count.', 'Keeping traced loop variables in scope.'),
      N(8, 'Declares i, the monster index used by both inner loops.', 'Both loops walk the same n monsters.', 'let i = 0, reused.', 'Separate loop variables would add names to watch.', 'Keeping traced loop variables in scope.'),
      N(9, 'Declares cand, the total for one choice of last monster.', 'Each candidate is compared with the best stored so far.', 'let cand = 0, overwritten before use.', 'Writing straight into dp needs the comparison inline.', 'Keeping traced loop variables in scope.'),
      N(10, 'Visits every non-empty set in increasing order.', 'Removing a bit makes a smaller number, so the sets a mask needs are already filled.', 'mask runs from 1 to full - 1.', 'Grouping masks by size works too but takes more code.', 'Filling a subset DP in numeric order.'),
      N(11, 'Resets the size counter for this set.', 'Each mask has its own number of defeated monsters.', 'Sets gain back to 0.', 'Carrying it between masks would count wrongly.', 'Resetting a per-row accumulator.'),
      N(12, 'Walks over the bits of mask to count them.', 'The size of the set is the gain at the last kill.', 'i runs over every monster index.', 'Kernighan\'s trick (mask & (mask - 1)) counts faster.', 'Counting set bits.'),
      N(13, 'Adds bit i of mask to the count.', 'Every defeated monster raised the gain by one.', '(mask >> i) & 1 is 1 or 0.', 'An if around gain++ does the same with a branch.', 'Summing the bits of a number.'),
      N(15, 'Tries each monster i as the last one defeated in this set.', 'Any member of the set could have been the final kill.', 'i runs over every index; non-members are skipped next.', 'Only the members matter; looping over all n is simplest.', 'Choosing the last element of a subset.'),
      N(16, 'Skips monsters that are not in this set.', 'Only a member can be the last one defeated.', '(mask >> i) & 1 is 1 for members.', 'Iterating set bits directly needs more bit tricks.', 'Testing membership in a bitmask set.'),
      N(17, 'Adds the days for monster i at gain = size to the best answer without it.', 'Before the last kill the other monsters were defeated in dp[mask ^ (1 << i)] days, then i needed ceil(power[i] / gain).', 'mask ^ (1 << i) clears bit i.', 'Working forward from each mask (push style) gives the same table.', 'The transition of a subset DP.'),
      N(18, 'Checks whether this candidate is the first or a smaller one.', 'dp[mask] keeps the cheapest choice of last monster.', '-1 means nothing stored yet.', 'Math.min with a special case for -1 is longer.', 'Keeping a running minimum in a table.'),
      N(19, 'Stores the candidate as this set\'s best so far.', 'It is the fewest days found for exactly these monsters.', 'A plain assignment into the table.', 'Keeping a parent pointer would allow the order to be printed.', 'Updating a DP cell.'),
      N(24, 'Returns the answer for the set of every monster.', 'full - 1 has all n bits set.', 'Reads the last cell of the table.', 'dp[(1 << n) - 1] is the same index.', 'Reading the final state of a subset DP.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(2^n)', reason: 'Each of the 2^n masks counts its bits and tries every monster as the last kill; the table holds 2^n numbers.' },
  },
  teaching: {
    statement: 'You face several monsters, each with a power. You start with 0 mana and a daily gain of 1: each day your mana grows by the gain. Whenever your mana is at least a living monster\'s power you may defeat it; your mana then drops to 0 and your gain goes up by 1. Mana you do not spend keeps adding up. Return the fewest days needed to defeat every monster, in whatever order you like.',
    inputFormat: 'power: a list of positive whole numbers, one per monster.',
    outputFormat: 'One whole number: the fewest days to defeat every monster.',
    intuition: 'After k kills the gain is k + 1 and mana is 0, so the (k + 1)-th monster p costs exactly ceil(p / (k + 1)) days. Only the order matters, and the cost of finishing depends only on which monsters are left, so a DP over the 2^n subsets replaces n! orders.',
    bruteForce: 'Try every order with backtracking, adding ceil(power / position) for each monster: O(n! · n) time.',
    optimal: 'dp over bitmasks: dp[mask] = min over i in mask of dp[mask without i] + ceil(power[i] / popcount(mask)). O(2^n · n) time, O(2^n) memory.',
    edgeCases: ['One monster → its power is the answer, since the gain is 1.', 'Powers near 10^9 → totals pass 2^31, so a 32-bit int would overflow; use 64-bit (JavaScript numbers are exact here).', 'Equal powers → every order costs the same.'],
    mistakes: ['Thinking killing the weakest first is always best; sometimes a strong monster should go last, sometimes not, so a greedy order fails.', 'Using floor instead of ceil for the waiting days.', 'Forgetting that mana resets to 0 after each kill and carrying it over.'],
    hints: ['After k kills, what are your mana and gain? Does the earlier history matter beyond k?', 'If you know which monsters are already gone, do you know the current gain?', 'n is at most 17: what has about 2^17 states?'],
    interview: 'Point out that the state is the set of defeated monsters because it fixes the gain; then write the subset DP. Mention O(2^n · n) ≈ 2.2 million operations for n = 17, and use 64-bit integers for the total.',
  },
  examples: [
    { name: 'Order matters', raw: { power: '9, 2, 5' }, why: 'Different orders give different totals; the subset DP must find the cheapest.' },
    { name: 'One monster', raw: { power: '7' }, why: 'The smallest input: the gain is 1, so it takes 7 days.' },
    { name: 'Huge powers', raw: { power: '1000000000, 999999999, 1000000000, 8' }, why: 'The total is 1083333341 days, half of the 32-bit int range already; with more monsters this size it would overflow a 32-bit int, the edge case from the constraints.' },
    { name: 'All equal', raw: { power: '6, 6, 6, 6' }, why: 'Every order costs 6 + 3 + 2 + 2 = 13 days, with four monsters.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const hi = rand() < 0.7 ? 20 : 1_000_000_000;
    return { power: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
