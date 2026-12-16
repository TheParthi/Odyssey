import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, nums as numsOf, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly hp: number;
  readonly damage: number[];
  readonly requirement: number[];
}

const header = solveNote(
  'returns the total number of points earned over every possible starting room',
  'hp, damage and requirement',
  'A plain function is enough: the rooms are fixed and only counting is needed.',
  'Summing a score over every starting point of a run, such as every suffix of a list.',
);

export const dungeonRuns = problem<In, number>({
  id: 'dungeon-runs',
  title: 'Dungeon Runs',
  source: restCredit(1295, 'Dungeon Runs', [tufPage('dungeon-runs', 'Dungeon Runs')]),
  family: 'search-sort',
  catalogueIds: ['t1295'],
  fields: [
    { name: 'hp', label: 'Starting health hp', hint: 'A whole number from 1 to 1000.' },
    { name: 'damage', label: 'Damage per room', hint: 'Whole numbers from 1 to 100, separated by commas. 1 to 8 rooms.' },
    { name: 'requirement', label: 'Health needed per room', hint: 'Whole numbers from 1 to 100, one per room (same count as damage).' },
  ],
  limits: 'hp 1–1000; 1–8 rooms; each damage and requirement 1–100. (The original allows hp up to 10^9 and up to 100,000 rooms with values up to 10^4; eight rooms keep every start visible.)',
  parse(raw): Parsed<In> {
    const hp = intValue(raw['hp'], 'hp', 1, 1000);
    if (!hp.ok) return hp;
    const d = intList(raw['damage'], 'damage', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!d.ok) return d;
    const r = intList(raw['requirement'], 'requirement', { min: 1, max: 8, lo: 1, hi: 100 });
    if (!r.ok) return r;
    if (r.input.length !== d.input.length) return err('requirement', `requirement has ${S(r.input.length)} values but damage has ${S(d.input.length)}; give one per room.`);
    return { ok: true, input: { hp: hp.input, damage: d.input, requirement: r.input } };
  },
  oracle({ hp, damage, requirement }) {
    let total = 0;
    damage.forEach((_, i) => {
      for (let j = 0; j <= i; j++) {
        const lost = damage.slice(j, i + 1).reduce((s, x) => s + x, 0);
        if (hp - lost >= (requirement[i] ?? 0)) total += 1;
      }
    });
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const pre = numsOf(v['pre']);
    if (pre.length > 0) {
      const marks: Record<string, number> = {};
      if (typeof v['lo'] === 'number' && v['lo'] < pre.length) marks['lo'] = v['lo'];
      if (typeof v['hi'] === 'number' && v['hi'] < pre.length) marks['hi'] = v['hi'];
      if (typeof v['mid'] === 'number' && v['mid'] < pre.length) marks['mid'] = v['mid'];
      if (typeof v['i'] === 'number' && v['i'] + 1 < pre.length) marks['i+1'] = v['i'] + 1;
      return arrayViz(pre, { marks, highlight: Object.values(marks) });
    }
    const marks: Record<string, number> = {};
    if (typeof v['j'] === 'number' && v['j'] < input.damage.length) marks['j'] = v['j'];
    if (typeof v['i'] === 'number' && v['i'] < input.damage.length) marks['i'] = v['i'];
    return arrayViz(input.damage, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Replay the dungeon from every start',
    idea: 'For each starting room j, reset health to hp and walk to the end, subtracting each room\'s damage and scoring a point when the health left is at least that room\'s requirement. Simple and faithful, but n starts × up to n rooms is quadratic.',
    watch: ['n', 'total', 'j', 'health', 'i'],
    listing: `function solve({ hp, damage, requirement }) {
  const n = damage.length;
  let total = 0;
  for (let j = 0; j < n; j++) {
    let health = hp;
    for (let i = j; i < n; i++) {
      health -= damage[i];
      if (health >= requirement[i]) {
        total++;
      }
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rooms, n.', 'Both loops run up to the last room.', 'damage has one entry per room.', 'requirement.length is the same value.', 'Naming a size used by several loops.'),
      N(3, 'Starts the running total of points at 0.', 'Points from every start are added into one sum.', 'Each scored room adds one.', 'Keeping a score per start and adding later also works.', 'Accumulating a sum over many runs.'),
      N(4, 'Picks the starting room j.', 'Every room can be a start, and each start is scored separately.', 'j runs from the first room to the last.', 'Starting only at room 0 would answer a different question.', 'Trying every starting point.'),
      N(5, 'Resets health to full for this start.', 'Each run begins fresh at hp, whatever earlier runs did.', 'A new variable per start holds the health.', 'Reusing health from the last run would carry damage over wrongly.', 'Restarting a simulation from a clean state.'),
      N(6, 'Walks room i from the start to the end.', 'After entering a room you always continue to the next one.', 'i starts at j and stops after the last room.', 'Stopping at zero health is wrong: the run continues regardless.', 'Simulating a run step by step.'),
      N(7, 'Takes this room\'s damage off the health.', 'Damage is applied before the check in each room.', 'Subtracts damage[i]; health may go negative.', 'Clamping at 0 would not change the checks, since requirements are ≥ 1.', 'Applying the cost of a step.'),
      N(8, 'Checks whether enough health is left for a point.', 'A room scores only when the remaining health reaches its requirement.', 'Compares the health now with requirement[i], using >=.', 'Using > would refuse a room met exactly.', 'Checking a threshold after a change.'),
      N(9, 'Adds a point to the total.', 'This room scored on this run.', 'total grows by one.', 'Counting per start first gives the same total.', 'Counting successes.'),
      N(13, 'Returns the total over all starts.', 'Every start and every room after it has been simulated.', 'total holds the sum of all scores.', 'Returning the per-start scores would be another output.', 'Finishing an exhaustive simulation.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Start j walks n - j rooms, so about n²/2 room visits in total; only counters are kept.' },
  },
  optimal: {
    name: 'Prefix sums, then binary search per room',
    idea: 'Turn the question around: count, for each room i, how many starts score there. Starting at j, the health in room i is hp - (pre[i+1] - pre[j]), so room i scores exactly when pre[j] ≥ pre[i+1] + requirement[i] - hp. The prefix sums only grow, so the good starts are a block at the right end of 0..i, found by binary search.',
    watch: ['n', 'pre', 'total', 'i', 'need', 'lo', 'hi', 'mid'],
    listing: `function solve({ hp, damage, requirement }) {
  const n = damage.length;
  const pre = [0];
  for (let i = 0; i < n; i++) {
    pre.push(pre[i] + damage[i]);
  }
  let total = 0;
  for (let i = 0; i < n; i++) {
    const need = pre[i + 1] + requirement[i] - hp;
    let lo = 0;
    let hi = i + 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pre[mid] >= need) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    total += i + 1 - lo;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of rooms, n.', 'Both loops below run over the rooms.', 'damage has one entry per room.', 'requirement.length is the same value.', 'Naming a size used by several loops.'),
      N(3, 'Starts the prefix sums with 0.', 'pre[j] is the damage taken before room j, and nothing is taken before room 0.', 'The array grows by one entry per room.', 'A preallocated array of n + 1 zeros works too.', 'Any range-sum question.'),
      N(4, 'Walks the rooms to build the prefix sums.', 'The damage of rooms j..i becomes one subtraction later.', 'i goes from the first room to the last.', 'Recomputing each range sum would bring back quadratic work.', 'Building a prefix-sum table.'),
      N(5, 'Appends the damage of the first i + 1 rooms.', 'Each prefix is the previous one plus this room.', 'pre[i] + damage[i] is pushed as pre[i + 1].', 'reduce over a slice is simpler but slower.', 'Extending a running total.'),
      N(7, 'Starts the total at 0.', 'Points per room are added here.', 'One number accumulates every room\'s count.', 'Using BigInt only matters at the original limits.', 'Accumulating counts.'),
      N(8, 'Picks the room i whose points are counted.', 'Summing over rooms gives the same total as summing over starts.', 'i runs over every room once.', 'Looping over starts would need a different search.', 'Swapping the order of a double sum.'),
      N(9, 'Computes the smallest prefix a start needs here.', 'Room i scores from start j when hp - (pre[i+1] - pre[j]) ≥ requirement[i], that is pre[j] ≥ need.', 'Moves the known values to one side of the inequality.', 'Testing each start j directly is the quadratic method.', 'Rearranging a condition so one side is a lookup.'),
      N(10, 'Puts lo at start 0.', 'Starts 0..i are the only ones that pass through room i.', 'lo is the left end of the search range.', 'A library lower-bound call would do the same.', 'Opening a lower-bound binary search.'),
      N(11, 'Puts hi just past the last allowed start, i + 1.', 'If no start qualifies, the search ends at i + 1, which counts zero.', 'An exclusive right end of the range.', 'An inclusive end would need a separate "none" check.', 'Opening a lower-bound binary search.'),
      N(12, 'Keeps halving while the range is not empty.', 'When lo meets hi, lo is the first start with pre[lo] ≥ need.', 'Each pass halves the range.', 'A linear scan over starts costs i + 1 checks.', 'The loop of a lower-bound search.'),
      N(13, 'Picks the middle start, mid.', 'Testing the middle discards half the range.', '>> 1 halves the sum, rounding down.', 'Math.floor((lo + hi) / 2) is equivalent.', 'Every binary-search step.'),
      N(14, 'Checks whether starting at mid scores in room i.', 'Prefix sums only grow, so if mid qualifies every later start does too.', 'Compares pre[mid] with need.', 'Using > would miss starts that leave exactly the requirement.', 'Testing a monotone condition.'),
      N(15, 'Moves hi down to mid.', 'mid qualifies, so the first qualifying start is mid or earlier.', 'hi = mid keeps mid in play.', 'hi = mid - 1 could lose the answer.', 'Shrinking from the right in a lower-bound search.'),
      N(17, 'Moves lo just past mid.', 'mid does not qualify, and nor does anything before it.', 'lo becomes mid + 1, dropping mid itself.', 'lo = mid could loop forever.', 'Shrinking from the left in a lower-bound search.'),
      N(20, 'Adds the number of starts that score in room i.', 'Starts lo..i all qualify: that is i + 1 - lo of them.', 'If lo is i + 1 nothing is added.', 'Counting with a loop would be quadratic again.', 'Turning a boundary index into a count.'),
      N(22, 'Returns the total over all rooms.', 'Each room\'s scoring starts were counted exactly once.', 'total equals the sum of every start\'s score.', 'The quadratic replay gives the same number more slowly.', 'Finishing a sum over swapped loops.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Prefix sums take one pass; each of the n rooms then does one binary search over at most n starts. The prefix table holds n + 1 numbers.' },
  },
  teaching: {
    statement: 'A dungeon is a row of rooms. Room i deals damage[i] when you enter it, and you earn a point there if your health afterwards is at least requirement[i]; either way you go on to the next room until the last one. A run may start in any room with full health hp. Add up the points of the runs from every starting room and return that sum.',
    inputFormat: 'hp: starting health. damage and requirement: lists of the same length, one value per room.',
    outputFormat: 'One number: the total points over all starting rooms.',
    intuition: 'Instead of replaying each start, ask each room which starts score there. The health left in room i depends only on how much damage lies between the start and room i, a prefix-sum difference. Because damage is always positive, the later you start the more health you have, so the scoring starts form one block found by binary search.',
    bruteForce: 'Replay the run from every start, subtracting damage and counting points: O(n²).',
    optimal: 'Prefix sums plus a lower-bound binary search per room on pre[j] ≥ pre[i+1] + requirement[i] - hp: O(n log n).',
    edgeCases: ['One room: the answer is 1 if hp - damage[0] ≥ requirement[0], else 0.', 'Health can go negative; the run still continues and later rooms simply fail.', 'Health left exactly equal to the requirement scores.', 'At the original limits the total can reach about 5·10^9, beyond a 32-bit int: use a 64-bit type.'],
    mistakes: ['Stopping the run when health drops to 0 or below.', 'Forgetting to reset health to hp for each new start.', 'Searching starts after room i, which never pass through it.', 'Storing the total in a 32-bit integer at the original limits.'],
    hints: ['If you start one room later, do you have more or less health in room i?', 'Write the health in room i for start j using prefix sums.', 'Count per room instead of per start.'],
    interview: 'Give the O(n²) replay first. Then swap the double sum to count per room, rewrite the condition with prefix sums, and point out that positive damage makes it monotone in j, which allows a binary search per room. Mention 64-bit totals, and that negative damage (healing) would break the monotonicity the search relies on.',
  },
  examples: [
    { name: 'Some rooms score from late starts', raw: { hp: '20', damage: '8, 6, 3, 5', requirement: '9, 4, 10, 2' }, why: 'Later starts keep more health, so rooms near the end score from more starts.' },
    { name: 'Single room, too weak', raw: { hp: '5', damage: '4', requirement: '3' }, why: 'The smallest case: 5 - 4 = 1 is below 3, so no start scores: 0.' },
    { name: 'Exactly enough health', raw: { hp: '10', damage: '3, 3, 3', requirement: '7, 4, 1' }, why: 'Health equal to the requirement still scores, so >= matters.' },
    { name: 'Health goes negative', raw: { hp: '6', damage: '9, 2, 1', requirement: '1, 3, 4' }, why: 'Starting in room 0 drops health below zero, yet the run continues; later starts still score.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const top = rand() < 0.5 ? 10 : 100;
    const damage = Array.from({ length: n }, (): number => randInt(rand, 1, top));
    const requirement = Array.from({ length: n }, (): number => randInt(rand, 1, top));
    const hp = randInt(rand, 1, Math.min(1000, top * n + 5));
    return { hp: S(hp), damage: damage.join(', '), requirement: requirement.join(', ') };
  },
});
