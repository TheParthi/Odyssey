import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly eggs: number;
  readonly floors: number;
}

const MAXE = 3;
const MAXF = 6;

const header = solveNote(
  'returns the fewest drops that are always enough to find the highest safe floor, with the given eggs and floors',
  'eggs and floors',
  'A plain function (with a recursive helper where needed) is all the problem asks for.',
  'Worst-case testing budgets: how many trials guarantee finding a breaking point when each failure uses up a sample.',
);

export const superEggDrop = problem<In, number>({
  id: 'super-egg-drop',
  title: 'Super Egg Drop',
  source: restCredit(199, 'Super Egg Drop', [
    page('TakeUForward practice page: "Super Egg Drop"', 'https://takeuforward.org/practice/dsa/super-egg-drop'),
    doocs(887, 'Super Egg Drop'),
    leetcode('super-egg-drop', 887, 'Super Egg Drop'),
  ]),
  family: 'dp',
  catalogueIds: ['t0199'],
  fields: [
    { name: 'eggs', label: 'Eggs', hint: `How many identical eggs you have: a whole number from 1 to ${S(MAXE)}. (n on the TakeUForward page.)` },
    { name: 'floors', label: 'Floors', hint: `How many floors the building has: a whole number from 1 to ${S(MAXF)}. (k on the TakeUForward page.)` },
  ],
  limits: `1–${S(MAXE)} eggs and 1–${S(MAXF)} floors. (The original allows 1000 of each; these small limits keep the plain recursion, which retries every floor at every level, within the step budget.)`,
  parse(raw): Parsed<In> {
    const e = intValue(raw['eggs'], 'eggs', 1, MAXE);
    if (!e.ok) return e;
    const f = intValue(raw['floors'], 'floors', 1, MAXF);
    if (!f.ok) return f;
    return { ok: true, input: { eggs: e.input, floors: f.input } };
  },
  oracle({ eggs, floors }) {
    for (let m = 1; ; m++) {
      let reach = 0;
      let c = 1;
      for (let i = 1; i <= eggs; i++) {
        c = (c * (m - i + 1)) / i;
        reach += c;
      }
      if (reach >= floors) return m;
    }
  },
  format: (o) => S(o),
  pic(v, input) {
    if (Array.isArray(v['cover'])) {
      const marks: Record<string, number> = {};
      if (typeof v['e'] === 'number') marks['e'] = v['e'];
      return arrayViz(v['cover'] as number[], { marks, highlight: Object.values(marks) });
    }
    const floors = Array.from({ length: input.floors }, (_, i) => i + 1);
    const marks: Record<string, number> = {};
    const f = v['f'];
    const x = v['x'];
    if (typeof f === 'number' && typeof x === 'number' && x >= 1 && x <= f && x <= input.floors) marks['x'] = x - 1;
    return arrayViz(floors, { marks, highlight: Object.values(marks), range: typeof f === 'number' && f >= 1 ? [0, Math.min(f, input.floors) - 1] : null });
  },
  brute: {
    name: 'Try every first floor, recursively',
    idea: 'With e eggs and f floors still in doubt, try dropping from each floor x. If the egg breaks, the answer is below x with one egg fewer; if not, it is above x with the same eggs. The worst of the two, plus this drop, is the cost of x; take the cheapest x. Nothing is remembered.',
    watch: ['e', 'f', 'x', 'worst', 'best'],
    listing: `function solve({ eggs, floors }) {
  function drops(e, f) {
    if (f === 0) {
      return 0;
    }
    if (e === 1) {
      return f;
    }
    let best = f;
    let x = 1;
    let worst = 0;
    for (x = 1; x <= f; x++) {
      worst = 1 + Math.max(drops(e - 1, x - 1), drops(e, f - x));
      best = Math.min(best, worst);
    }
    return best;
  }
  return drops(eggs, floors);
}`,
    notes: [
      header,
      N(2, 'Defines drops(e, f): the fewest drops that always settle f floors with e eggs.', 'After any drop, what is left is the same question on fewer floors.', 'A recursive inner function; only the counts matter, not which floors.', 'Tracking actual floor numbers would add state without changing the answer.', 'Minimax recursion: we choose, the worst case answers.'),
      N(3, 'Checks whether no floors are left in doubt.', 'With nothing left to test, no drop is needed.', 'f === 0 ends this branch.', 'Treating f = 1 as a base case too is fine but not needed.', 'Base case of a recursion on size.'),
      N(4, 'Returns 0 drops.', 'Zero floors are settled already.', 'A literal 0 ends the branch.', 'Returning anything larger would overcount every path.', 'Base case value.'),
      N(6, 'Checks whether only one egg is left.', 'With one egg you cannot risk skipping floors.', 'e === 1 is a base case.', 'Leaving it to the loop also works, but much more slowly.', 'Base case that a constraint forces.'),
      N(7, 'Returns f: test floors one by one from the bottom.', 'If the only egg breaks after a skip, a floor stays unknown, so each floor needs its own drop.', 'Returns f directly.', 'The general loop would compute the same f.', 'Closed form for a degenerate case.'),
      N(9, 'Starts best at f drops.', 'Going floor by floor always works, so the answer is at most f.', 'best begins at f, then the loop lowers it.', 'Infinity also works but prints badly in a trace.', 'Seeding a minimum with a known upper bound.'),
      N(10, 'Declares x, the floor tried first.', 'Declared before the loop so each step can show it.', 'x runs from 1 to f in the loop.', 'Declaring it in the for header hides it afterwards.', 'Listings that watch loop variables.'),
      N(11, 'Declares worst, the cost of dropping from x.', 'Each candidate floor has a worst-case cost.', 'Recomputed for every x.', 'Inlining it into Math.min hides the value from the trace.', 'Scoring a candidate before comparing.'),
      N(12, 'Tries every floor x as the next drop.', 'We pick the floor whose worst case is smallest.', 'x runs over 1 to f.', 'Binary searching x works because one side grows and the other shrinks.', 'Minimising over choices.'),
      N(13, 'Computes the worst case of dropping from x.', 'Break → x - 1 floors below with e - 1 eggs; survive → f - x floors above with e eggs.', '1 for this drop plus the larger of the two outcomes.', 'Averaging the outcomes would answer an expected-cost question instead.', 'Adversary picks the worse branch.'),
      N(14, 'Keeps the cheapest worst case so far.', 'We control the choice of x, so we take the best one.', 'Math.min with the running best.', 'Recording x too would give the strategy, not just its cost.', 'Running minimum over choices.'),
      N(16, 'Returns the fewest drops for (e, f).', 'Every first floor has been tried.', 'Returns best, the cheapest worst case.', 'Storing it in a memo first is the better version.', 'Returning a minimax value.'),
      N(18, 'Starts with all eggs and all floors.', 'drops(eggs, floors) is the whole question.', 'Returns the top call\'s value.', 'A bottom-up table needs no recursion at all.', 'Kicking off the recursion.'),
    ],
    complexity: { time: 'O(3^floors)', space: 'O(floors)', reason: 'Each call branches into two calls for every floor, re-solving the same (e, f) pairs many times (each extra floor at most triples the number of calls, which gives the 3^floors bound); the call stack is at most floors + eggs deep.' },
  },
  better: {
    name: 'Same recursion with a memo table',
    idea: 'drops(e, f) depends only on e and f, so store each answer in memo[e][f] the first time. There are eggs × floors pairs, each trying up to f first floors: polynomial instead of exponential.',
    watch: ['memo', 'e', 'f', 'x', 'worst', 'best'],
    listing: `function solve({ eggs, floors }) {
  const memo = Array.from({ length: eggs + 1 }, () => new Array(floors + 1).fill(-1));
  function drops(e, f) {
    if (f === 0) {
      return 0;
    }
    if (e === 1) {
      return f;
    }
    if (memo[e][f] !== -1) {
      return memo[e][f];
    }
    let best = f;
    let x = 1;
    let worst = 0;
    for (x = 1; x <= f; x++) {
      worst = 1 + Math.max(drops(e - 1, x - 1), drops(e, f - x));
      best = Math.min(best, worst);
    }
    memo[e][f] = best;
    return best;
  }
  return drops(eggs, floors);
}`,
    notes: [
      header,
      N(2, 'Makes a memo table, one slot per (eggs, floors) pair.', 'The same pair is reached from many branches; each needs the same answer.', '-1 means "not computed"; real answers are never negative.', 'A Map keyed by "e,f" works the same.', 'Top-down DP over two counts.'),
      N(3, 'Defines drops(e, f), the fewest drops that always settle f floors with e eggs.', 'Same subproblem as the brute force, now cached.', 'A recursive inner function sharing memo.', 'A bottom-up table fills the same values in loops.', 'Memoised minimax recursion.'),
      N(4, 'Checks whether no floors are left.', 'Nothing left to test means no drops.', 'f === 0 ends this branch at once.', 'Storing base cases in memo is unnecessary; they are free.', 'Base case of a recursion on size.'),
      N(5, 'Returns 0 drops.', 'Zero floors are already settled.', 'A literal 0 ends this branch.', 'Any other value would overcount.', 'Base case value.'),
      N(7, 'Checks whether one egg is left.', 'One egg forces floor-by-floor testing.', 'e === 1 is answered without a loop.', 'Letting the loop handle it gives f too, slower.', 'Base case forced by a constraint.'),
      N(8, 'Returns f, one drop per floor.', 'Each floor needs its own drop when no egg may be lost early.', 'Returns f directly.', 'The loop would reach the same value.', 'Closed form for a degenerate case.'),
      N(10, 'Checks whether (e, f) is already solved.', 'Reusing the stored answer skips a whole subtree of calls.', 'Any value other than -1 is final.', 'Without this check the memo is never read.', 'Cache lookup in memoisation.'),
      N(11, 'Returns the stored answer.', 'It was computed exactly once before.', 'Reads memo[e][f].', 'Recomputing gives the same number at full cost.', 'A cache hit in memoised search.'),
      N(13, 'Starts best at f drops.', 'Floor-by-floor testing always works, an upper bound.', 'best begins at f.', 'Infinity also works but prints badly in a trace.', 'Seeding a minimum with an upper bound.'),
      N(14, 'Declares x, the first floor to try.', 'Declared before the loop so the trace shows it.', 'x runs from 1 to f.', 'Declaring it in the for header hides it afterwards.', 'Listings that watch loop variables.'),
      N(15, 'Declares worst, the cost of dropping from x.', 'Each candidate floor gets a worst-case cost.', 'Recomputed for every x.', 'Inlining it hides the value from the trace.', 'Scoring a candidate before comparing.'),
      N(16, 'Tries every floor x.', 'We choose the floor with the smallest worst case.', 'x runs over 1 to f.', 'Binary search on x cuts this loop to O(log f).', 'Minimising over choices.'),
      N(17, 'Computes the worst case of dropping from x.', 'Break → below with one egg fewer; survive → above with the same eggs.', '1 plus the larger of two memoised calls.', 'Averaging would answer an expected-cost question.', 'Adversary picks the worse branch.'),
      N(18, 'Keeps the cheapest worst case.', 'We control x, so we take the best.', 'Math.min with the running best.', 'Keeping x too would record the strategy.', 'Running minimum over choices.'),
      N(20, 'Stores the answer for (e, f).', 'Every later visit will reuse it.', 'memo[e][f] = best.', 'Storing before the loop would save a wrong value.', 'Filling the cache after the work.'),
      N(21, 'Returns the answer.', 'The caller adds its own drop.', 'Returns best, now also stored.', 'Returning memo[e][f] is the same number.', 'Returning from a memoised call.'),
      N(23, 'Starts with all eggs and all floors.', 'drops(eggs, floors) is the whole question.', 'Returns the top call\'s value.', 'Reading memo afterwards gives the same.', 'Kicking off a top-down DP.'),
    ],
    complexity: { time: 'O(eggs · floors²)', space: 'O(eggs · floors)', reason: 'There are eggs × floors states and each tries up to floors first drops; the memo holds one number per state.' },
  },
  optimal: {
    name: 'Flip the question: floors covered by m drops',
    idea: 'Instead of "how many drops for f floors", ask "how many floors can m drops settle with e eggs". One drop splits the building: below it, m - 1 drops and e - 1 eggs; above it, m - 1 drops and e eggs. So cover(m, e) = cover(m - 1, e - 1) + cover(m - 1, e) + 1. Add drops until cover reaches the floors.',
    watch: ['cover', 'moves', 'e'],
    listing: `function solve({ eggs, floors }) {
  const cover = new Array(eggs + 1).fill(0);
  let moves = 0;
  let e = 0;
  while (cover[eggs] < floors) {
    moves++;
    for (e = eggs; e >= 1; e--) {
      cover[e] = cover[e] + cover[e - 1] + 1;
    }
  }
  return moves;
}`,
    notes: [
      header,
      N(2, 'Makes cover, the floors settled per egg count, all 0.', 'With zero drops, no floor can be settled whatever the eggs.', 'cover[e] = floors that the current number of drops settles with e eggs; cover[0] stays 0.', 'A full 2-D table by drops and eggs works but needs more memory.', 'Rolling 1-D DP over a 2-D recurrence.'),
      N(3, 'Starts with 0 drops used.', 'The answer is the first drop count whose cover reaches the floors.', 'moves counts drops.', 'Binary searching moves is possible but unnecessary.', 'Searching for the smallest budget that suffices.'),
      N(4, 'Declares e, the egg count being updated.', 'Declared before the loop so the trace shows it.', 'e runs from eggs down to 1.', 'Declaring it in the for header hides it after the loop.', 'Listings that watch loop variables.'),
      N(5, 'Keeps adding drops while all the eggs cannot yet settle every floor.', 'The first moves with cover[eggs] >= floors is the answer.', 'Compares cover[eggs] with floors.', 'An upper limit of floors drops is never reached early, since cover grows each pass.', 'Growing a budget until it is enough.'),
      N(6, 'Uses one more drop.', 'cover is about to be updated for this many drops.', 'moves grows by one.', 'Counting down from floors does not fit the recurrence.', 'Incrementing the budget.'),
      N(7, 'Updates every egg count, from most eggs down.', 'Going downward reads cover[e - 1] before it changes in this pass, i.e. its value for one drop fewer.', 'e from eggs down to 1.', 'Going upward would read a value already updated for this drop.', 'In-place 1-D DP that needs the previous row.'),
      N(8, 'Applies cover(m, e) = cover(m - 1, e - 1) + cover(m - 1, e) + 1.', 'Drop at the right floor: a break leaves the floors below to e - 1 eggs, a survive leaves the floors above to e eggs; plus the floor dropped from.', 'cover[e] on the right is still the value for m - 1 drops.', 'Asking "drops for f floors" needs a min over floors; this needs none.', 'Inverting an optimisation into a counting recurrence.'),
      N(11, 'Returns the number of drops used.', 'It is the first count that settles every floor.', 'Returns moves, the smallest budget found.', 'Returning cover would answer the reverse question.', 'The end of a growing-budget search.'),
    ],
    complexity: { time: 'O(eggs · answer) ≤ O(eggs · floors)', space: 'O(eggs)', reason: 'Each extra drop updates eggs entries, and at most floors drops are ever needed; only one row of the table is kept.' },
  },
  teaching: {
    statement: 'A building has floors numbered 1 to floors. There is some unknown floor such that an egg dropped from it or anything lower survives, and from any higher floor it breaks (the answer may also be "every floor is safe"). You have eggs identical eggs; a broken egg is gone, a surviving one can be reused. Find the smallest number of drops that is always enough to know that floor exactly, however unlucky you are.',
    inputFormat: 'eggs: how many eggs (n on the TakeUForward page). floors: how many floors (k there).',
    outputFormat: 'One number: the fewest drops that guarantee finding the highest safe floor in the worst case.',
    intuition: 'A drop from floor x splits the problem: break → floors below with one egg fewer; survive → floors above with the same eggs. The answer is the best x against the worst outcome. Turned around, m drops and e eggs can settle cover(m - 1, e - 1) + cover(m - 1, e) + 1 floors.',
    bruteForce: 'Recursively try every first floor and take the min over floors of 1 + max(break, survive): exponential. Memoising (eggs, floors) gives O(eggs · floors²).',
    optimal: 'Count floors covered by m drops with a rolling 1-D array, increasing m until all floors are covered: O(eggs · answer) time, O(eggs) space.',
    edgeCases: ['One egg → floors drops (bottom up, one at a time).', 'One floor → 1 drop with any number of eggs.', 'Plenty of eggs → about log₂(floors + 1) drops, like a binary search.', 'More eggs than useful: extra eggs never hurt, the answer stops falling.'],
    mistakes: ['Thinking the answer is just binary search; with few eggs that can lose all eggs before finishing.', 'Updating the 1-D cover array from low eggs to high, which reads values already updated this round.', 'Mixing up which input is eggs and which is floors (LeetCode and TakeUForward name them differently).'],
    hints: ['After a drop from floor x, what two smaller problems might you face?', 'Instead of floors → drops, how many floors can m drops and e eggs handle?'],
    interview: 'Explain the minimax recurrence first, then the memo, then the "floors covered by m moves" inversion; mention binary search over x as the middle optimisation (O(eggs · floors · log floors)).',
  },
  examples: [
    { name: 'Two eggs, six floors', raw: { eggs: '2', floors: '6' }, why: 'With two eggs the first drop goes from floor 3: three drops always suffice, though six floors would need six with one egg.' },
    { name: 'One egg', raw: { eggs: '1', floors: '4' }, why: 'A single egg must test floors one by one: 4 drops.' },
    { name: 'One floor', raw: { eggs: '3', floors: '1' }, why: 'The smallest building: one drop settles it.' },
    { name: 'Three eggs, five floors', raw: { eggs: '3', floors: '5' }, why: 'Enough eggs to halve the range each time: 3 drops.' },
  ],
  generate(rand) {
    return { eggs: S(randInt(rand, 1, MAXE)), floors: S(randInt(rand, 1, MAXF)) };
  },
});
