import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly damage: number[];
  readonly armor: number;
}

const MAX = 10;

const header = solveNote(
  'returns the least starting health that stays above 0 through every level, using the armor on one level',
  'damage and armor',
  'A plain function; one pass over the levels is enough.',
  'Budgeting with one discount voucher: spend it where the bill is biggest.',
);

export const minimumHealthToBeatGame = problem<In, number>({
  id: 'minimum-health-to-beat-game',
  title: 'Minimum Health to Beat Game',
  source: restCredit(665, 'Minimum Health to Beat Game', [
    page('TakeUForward practice page: "Minimum Health to Beat Game"', 'https://takeuforward.org/practice/dsa/minimum-health-to-beat-game'),
    doocs(2214, 'Minimum Health to Beat Game'),
    leetcode('minimum-health-to-beat-game', 2214, 'Minimum Health to Beat Game'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0665'],
  fields: [
    { name: 'damage', label: 'Damage per level', hint: 'Whole numbers from 0 to 50, separated by commas, in level order. 1 to 10 levels.' },
    { name: 'armor', label: 'Armor', hint: 'A whole number from 0 to 60: the most damage the armor can block on one level.' },
  ],
  limits: '1–10 levels, damage 0–50 each; armor 0–60. (The original allows 10^5 levels and damage and armor up to 10^5, so the answer needs a 64-bit integer in other languages.)',
  parse(raw): Parsed<In> {
    const d = intList(raw['damage'], 'damage', { min: 1, max: MAX, lo: 0, hi: 50 });
    if (!d.ok) return d;
    const a = intValue(raw['armor'], 'armor', 0, 60);
    if (!a.ok) return a;
    return { ok: true, input: { damage: d.input, armor: a.input } };
  },
  oracle({ damage, armor }) {
    const desc = [...damage].sort((x, y) => y - x);
    const blocked = Math.min(desc[0] ?? 0, armor);
    return desc.reduce((s, x) => s + x, 0) - blocked + 1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const marks: Record<string, number> = {};
    for (const name of ['use', 'i']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < input.damage.length) marks[name] = x;
    }
    return arrayViz(input.damage, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try the armor on every level',
    idea: 'For each level, pretend the armor is used there, add up the damage of the whole game with that level reduced, and keep the smallest total. One more than that smallest total is the health needed.',
    watch: ['use', 'i', 'lost', 'best'],
    listing: `function solve({ damage, armor }) {
  let best = Infinity;
  let use = 0;
  let i = 0;
  let lost = 0;
  for (use = 0; use < damage.length; use++) {
    lost = 0;
    for (i = 0; i < damage.length; i++) {
      if (i === use) {
        lost += Math.max(0, damage[i] - armor);
      } else {
        lost += damage[i];
      }
    }
    best = Math.min(best, lost);
  }
  return best + 1;
}`,
    notes: [
      header,
      N(2, 'Starts best, the least total damage over all armor choices, at Infinity.', 'Any real total is smaller, so the first choice replaces it.', 'Infinity is larger than every number.', 'Starting from the first choice\'s total needs a special case.', 'A running minimum with a sentinel.'),
      N(3, 'Declares use, the level the armor is tried on.', 'Declared before the loop so it stays watchable.', 'The for loop sets it to 0.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
      N(4, 'Declares i, the level being added up.', 'Declared once for the inner loop.', 'Each inner loop resets it to 0.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
      N(5, 'Declares lost, the total damage for one armor choice.', 'Declared once and reset for each choice.', 'Starts at 0 before each choice.', 'A reduce call would hide the steps.', 'An accumulator reused across passes.'),
      N(6, 'Tries the armor on each level in turn.', 'The best level to protect is not known in advance.', 'use runs over every level.', 'Knowing the armor belongs on the biggest hit removes this loop.', 'Enumerating one choice among n.'),
      N(7, 'Resets lost for this choice.', 'Each armor placement is scored from scratch.', 'A plain assignment of 0.', 'Forgetting it would mix two choices together.', 'Resetting an accumulator.'),
      N(8, 'Adds up every level of the game.', 'Health must cover the damage of all levels.', 'i runs over every level.', 'Total minus the blocked part avoids this inner loop.', 'Summing a whole array.'),
      N(9, 'Checks whether level i is the protected one.', 'Only that level\'s damage is reduced.', 'Compares i with use.', 'Subtracting the blocked part after the loop is the same.', 'Applying a choice to one element.'),
      N(10, 'Adds the damage left after the armor on level i.', 'The armor blocks up to armor points, never below zero damage.', 'Math.max(0, damage − armor).', 'damage − Math.min(damage, armor) is the same number.', 'Clamping a reduction at zero.'),
      N(12, 'Adds the full damage of level i.', 'Unprotected levels hurt in full.', 'Adds damage[i] to lost.', 'Nothing simpler applies the damage.', 'Accumulating a sum.'),
      N(15, 'Keeps the smaller of best and this choice\'s total.', 'The cheapest armor placement gives the least health needed.', 'Math.min of the two.', 'An if (lost < best) does the same.', 'Updating a running minimum.'),
      N(17, 'Returns the least total damage plus 1.', 'Health must stay strictly above 0, so it must exceed the damage by at least 1.', 'Adds 1 to the least total damage.', 'Returning best alone would leave the player at exactly 0.', 'Turning "damage taken" into "health needed".'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'n armor placements, each adding up all n levels; only a few counters are stored.' },
  },
  optimal: {
    name: 'Total damage, minus what the armor blocks on the biggest hit',
    idea: 'Armor blocks min(damage, armor) on the level it is used. That is largest on the level with the biggest damage, so one pass collects the total and the biggest hit; the answer is total − min(biggest, armor) + 1.',
    watch: ['i', 'total', 'biggest'],
    listing: `function solve({ damage, armor }) {
  let total = 0;
  let biggest = 0;
  let i = 0;
  for (i = 0; i < damage.length; i++) {
    total += damage[i];
    biggest = Math.max(biggest, damage[i]);
  }
  return total - Math.min(biggest, armor) + 1;
}`,
    notes: [
      header,
      N(2, 'Starts the total damage at 0.', 'The health needed starts from the damage of every level.', 'Each level adds its damage.', 'A reduce call gives the same sum in one line.', 'A running sum of damage.'),
      N(3, 'Starts biggest, the largest single hit, at 0.', 'Damage is never negative, so 0 is a safe start.', 'Each level may raise it.', 'Math.max(...damage) finds it in a separate pass.', 'A running maximum.'),
      N(4, 'Declares i, the level index.', 'Declared before the loop so it stays watchable.', 'The for loop sets it to 0.', 'A loop-scoped let is the usual style.', 'Reusing a loop counter.'),
      N(5, 'Visits each level once.', 'Both the total and the biggest hit come from the same pass.', 'i runs over every level.', 'Two separate passes give the same two numbers.', 'One pass, two aggregates.'),
      N(6, 'Adds level i\'s damage to the total.', 'Every level costs its damage before the armor is counted.', 'total += damage[i].', 'In other languages the total needs a 64-bit type.', 'Accumulating a sum.'),
      N(7, 'Keeps the largest hit seen so far.', 'The armor saves the most on the level with the biggest damage.', 'Math.max of biggest and damage[i].', 'Sorting the damage would also put the biggest first, at O(n log n).', 'Updating a running maximum.'),
      N(9, 'Returns total − blocked + 1.', 'The armor blocks min(biggest, armor), and health must stay above 0, hence the +1.', 'One expression with Math.min.', 'Subtracting armor alone would over-block when armor exceeds the biggest hit.', 'Closing a greedy with a formula.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the levels computes the total and the largest hit; only two numbers are kept.' },
  },
  teaching: {
    statement: 'A game has levels in a fixed order, and each level takes away a known amount of health. You also have armor that can be used on at most one level, blocking up to armor points of that level\'s damage. Your health must stay strictly above 0 the whole time. Return the least starting health that lets you finish.',
    inputFormat: 'damage: a list of whole numbers of 0 or more, one per level in order. armor: a whole number of 0 or more.',
    outputFormat: 'One whole number: the smallest starting health that keeps health above 0 to the end.',
    intuition: 'Health only goes down, so the order of levels does not matter: you need more than the total damage taken. The armor blocks min(damage, armor), which is largest on the biggest hit.',
    bruteForce: 'Try the armor on every level and add up the remaining damage each time; keep the smallest total and add 1: O(n²).',
    optimal: 'One pass for the total and the biggest hit; answer total − min(biggest, armor) + 1: O(n) time, O(1) memory.',
    edgeCases: ['armor = 0 → the armor blocks nothing; the answer is total + 1.', 'Armor larger than every hit → it blocks the whole biggest hit, no more.', 'A single level → damage minus the blocked part, plus 1.', 'All damage 0 → health 1 is enough.'],
    mistakes: ['Forgetting the +1 (health must stay above 0, not reach 0).', 'Subtracting the full armor even when the biggest hit is smaller.', 'Using a 32-bit total in other languages where 10^5 × 10^5 overflows.'],
    hints: ['Does the order of the levels matter if health never goes back up?', 'On which level does the armor save the most?', 'Why add 1 at the end?'],
    interview: 'Point out that order is irrelevant because health only decreases. Show the O(n²) try-every-level baseline, then the one-pass formula, and mention the 64-bit total.',
  },
  examples: [
    { name: 'Armor smaller than the biggest hit', raw: { damage: '6, 2, 9, 4', armor: '5' }, why: 'Total 21; the armor blocks 5 of the 9: 21 − 5 + 1 = 17.' },
    { name: 'No armor', raw: { damage: '3, 1, 4', armor: '0' }, why: 'armor = 0 blocks nothing: 8 + 1 = 9.' },
    { name: 'Armor bigger than every hit', raw: { damage: '2, 8, 3', armor: '20' }, why: 'It can block at most the whole 8: 13 − 8 + 1 = 6.' },
    { name: 'Single harmless level', raw: { damage: '0', armor: '4' }, why: 'No damage at all, so health 1 is enough.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const damage = Array.from({ length: n }, () => S(randInt(rand, 0, 50)));
    const armor = rand() < 0.2 ? 0 : randInt(rand, 0, 60);
    return { damage: damage.join(', '), armor: S(armor) };
  },
});
