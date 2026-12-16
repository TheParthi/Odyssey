import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, nums, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly technique1: number[];
  readonly technique2: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the most points obtainable when every task is done once, with at least k of them done by technique 1',
  'technique1, technique2 and k',
  'A plain function is enough: the inputs are two lists of scores and one count.',
  'Choosing one of two options per item under a "use option A at least k times" rule.',
);

export const maximizePointsAfterChoosingKTasks = problem<In, number>({
  id: 'maximize-points-after-choosing-k-tasks',
  title: 'Maximize Points After Choosing K Tasks',
  source: restCredit(1327, 'Maximize Points After Choosing K Tasks', [
    page('TakeUForward practice page: "Maximize Points After Choosing K Tasks"', 'https://takeuforward.org/practice/dsa/maximize-points-after-choosing-k-tasks'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1327'],
  fields: [
    { name: 'technique1', label: 'Points with technique 1', hint: '1 to 7 whole numbers from 1 to 99, one per task.' },
    { name: 'technique2', label: 'Points with technique 2', hint: 'The same number of values as technique 1, each from 1 to 99.' },
    { name: 'k', label: 'k (minimum technique-1 tasks)', hint: 'A whole number from 0 to the number of tasks.' },
  ],
  limits: '1–7 tasks, points 1–99, 0 ≤ k ≤ tasks. (The original allows up to 100,000 tasks and points up to 100,000; seven keeps the exhaustive search readable.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['technique1'], 'technique1', { min: 1, max: 7, lo: 1, hi: 99 });
    if (!a.ok) return a;
    const b = intList(raw['technique2'], 'technique2', { min: 1, max: 7, lo: 1, hi: 99 });
    if (!b.ok) return b;
    if (b.input.length !== a.input.length) return err('technique2', `technique2 has ${S(b.input.length)} values but technique1 has ${S(a.input.length)}; give one value per task in both.`);
    const k = intValue(raw['k'], 'k', 0, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { technique1: a.input, technique2: b.input, k: k.input } };
  },
  oracle({ technique1, technique2, k }) {
    const NEG = -1e15;
    let dp: number[] = Array.from({ length: k + 1 }, (_, c): number => (c === 0 ? 0 : NEG));
    for (let t = 0; t < technique1.length; t++) {
      const next: number[] = Array.from({ length: k + 1 }, (): number => NEG);
      for (let c = 0; c <= k; c++) {
        const here = dp[c] ?? NEG;
        if (here === NEG) continue;
        const up = Math.min(k, c + 1);
        next[up] = Math.max(next[up] ?? NEG, here + (technique1[t] ?? 0));
        next[c] = Math.max(next[c] ?? NEG, here + (technique2[t] ?? 0));
      }
      dp = next;
    }
    return dp[k] ?? NEG;
  },
  format: (o) => S(o),
  pic(v, input) {
    const gain = nums(v['gain']);
    const marks: Record<string, number> = {};
    if (gain.length === input.technique1.length) {
      if (typeof v['r'] === 'number' && v['r'] < gain.length) marks['r'] = v['r'];
      return arrayViz(gain, { marks, highlight: Object.values(marks) });
    }
    if (typeof v['i'] === 'number' && v['i'] < input.technique1.length) marks['i'] = v['i'];
    return arrayViz(input.technique1, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Try both techniques for every task',
    idea: 'Decide task by task: do it with technique 1 or with technique 2, and recurse on the remaining tasks while counting how many used technique 1. When all tasks are decided, the plan counts only if that number reached k. The best total over all 2^n plans is the answer.',
    watch: ['n', 'i', 'ones', 'a', 'b'],
    listing: `function solve({ technique1, technique2, k }) {
  const n = technique1.length;
  function best(i, ones) {
    if (i === n) {
      return ones >= k ? 0 : -Infinity;
    }
    const a = technique1[i] + best(i + 1, ones + 1);
    const b = technique2[i] + best(i + 1, ones);
    return Math.max(a, b);
  }
  return best(0, 0);
}`,
    notes: [
      header,
      N(2, 'Stores the number of tasks as n.', 'The recursion stops once all n tasks have a technique.', 'Reads the length of technique1 once.', 'technique2.length is the same value; either works.', 'Naming the depth of a recursive search.'),
      N(3, 'Declares best(i, ones): the most points from tasks i onward, given ones technique-1 tasks so far.', 'Each call decides one task and hands the rest to deeper calls.', 'i is the next undecided task; ones counts technique-1 choices made already.', 'A loop over all bitmasks of n bits explores the same 2^n plans.', 'Exhaustive search over two choices per item.'),
      N(4, 'Checks whether every task has been decided.', 'Then only the rule about k remains to be checked.', 'i has reached n, one past the last task.', 'Checking ones against k earlier could prune plans that can no longer reach k.', 'The base case of a choice recursion.'),
      N(5, 'Returns 0 if at least k tasks used technique 1, otherwise minus infinity.', 'Minus infinity makes a plan that breaks the rule lose every comparison.', 'A ternary on ones >= k.', 'Returning null and filtering it out works too but needs extra checks.', 'Marking an invalid leaf so max ignores it.'),
      N(7, 'Scores doing task i with technique 1, plus the best for the rest.', 'This branch adds one to the technique-1 count.', 'Calls best on i + 1 with ones + 1 and adds technique1[i].', 'Remembering results per (i, ones) would make this a DP in O(n·k).', 'Taking the first of two choices.'),
      N(8, 'Scores doing task i with technique 2, plus the best for the rest.', 'This branch leaves the technique-1 count unchanged.', 'Calls best on i + 1 with the same ones and adds technique2[i].', 'Same remark: memoisation would remove repeated work.', 'Taking the second of two choices.'),
      N(9, 'Returns the better of the two choices for task i.', 'The best plan from task i takes whichever branch scores more.', 'Math.max of a and b.', 'An if comparing a and b does the same.', 'Combining the answers of a branching search.'),
      N(11, 'Starts the search at task 0 with no technique-1 tasks yet.', 'The answer is the best plan over all tasks.', 'Since k ≤ n, the plan "technique 1 everywhere" is always valid, so the result is finite.', 'Starting from the last task backwards works the same.', 'The top-level call of a recursion.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'Every task branches two ways, so 2^n complete plans are scored; the recursion is n calls deep.' },
  },
  optimal: {
    name: 'Start from technique 2 and switch the best gains',
    idea: 'Begin with every task on technique 2. Switching task i to technique 1 changes the total by gain = technique1[i] - technique2[i]. Sort the gains from largest to smallest: the k largest must be taken (at least k switches are forced, and the largest ones hurt least), and any further gain that is positive is worth taking too.',
    watch: ['n', 'total', 'gain', 'i', 'r'],
    listing: `function solve({ technique1, technique2, k }) {
  const n = technique1.length;
  let total = 0;
  const gain = [];
  for (let i = 0; i < n; i++) {
    total += technique2[i];
    gain.push(technique1[i] - technique2[i]);
  }
  gain.sort((x, y) => y - x);
  for (let r = 0; r < n; r++) {
    if (r < k || gain[r] > 0) {
      total += gain[r];
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Stores the number of tasks as n.', 'Both loops run over all tasks.', 'Reads the length of technique1 once.', 'technique2.length is the same value; either works.', 'Naming a size used by several loops.'),
      N(3, 'Starts the running total at 0.', 'It will first hold the all-technique-2 score, then the switches are added.', 'A plain number that only grows by sums.', 'Starting from the all-technique-1 score and switching the other way works too.', 'A running sum with a neutral start.'),
      N(4, 'Makes an empty list for the gain of switching each task.', 'The decision only depends on how much each switch adds or costs.', 'One number per task, pushed in the loop below.', 'Storing pairs (gain, index) would also say which tasks switched.', 'Reducing two options per item to one difference.'),
      N(5, 'Walks over every task.', 'Each task contributes to the base total and to the gain list.', 'i runs from 0 to n - 1.', 'Two separate loops would work but one pass is enough.', 'A single pass that prepares data.'),
      N(6, 'Adds the technique-2 points of task i to the total.', 'The starting plan uses technique 2 for every task.', 'A += onto the running total.', 'Summing technique2 with reduce gives the same number.', 'Building the baseline of an exchange argument.'),
      N(7, 'Records what switching task i to technique 1 would add.', 'A positive gain improves the total; a negative one costs points.', 'technique1[i] - technique2[i], pushed onto gain.', 'Keeping both arrays and comparing later repeats this subtraction.', 'Turning a choice into a signed difference.'),
      N(9, 'Sorts the gains from largest to smallest.', 'The forced switches should be the ones that cost least, and the free ones the ones that help most.', 'A comparator y - x gives descending order.', 'A heap or quickselect finds the k largest without a full sort.', 'Greedy choices that take the best items first.'),
      N(10, 'Walks over the sorted gains by rank r.', 'Rank decides whether a switch is forced (r < k) or optional.', 'r runs from 0 to n - 1.', 'Stopping at the first non-positive gain past k is a small speed-up.', 'Scanning a sorted list with a rule per position.'),
      N(11, 'Checks whether this switch is forced or simply profitable.', 'The first k switches are required; later ones are taken only if they add points.', 'r < k covers the forced ones, gain[r] > 0 the helpful ones.', 'Splitting this into two loops (first k, then the rest) is equivalent.', 'Applying a quota plus an optional bonus.'),
      N(12, 'Applies the switch by adding its gain.', 'The task now counts technique-1 points instead of technique-2 points.', 'A += with a gain that may be negative for a forced switch.', 'Recomputing the total from scratch after choosing would repeat work.', 'Updating a total by a difference.'),
      N(15, 'Returns the best total.', 'At least k switches were made and no other switch could add points.', 'total holds the base plus all chosen gains.', 'Returning the chosen tasks as well would need indices in gain.', 'The end of an exchange-argument greedy.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'One pass builds the n gains, sorting them costs n log n, and one more pass picks them; the gain list holds n numbers.' },
  },
  teaching: {
    statement: 'There are n tasks, and each must be done exactly once with one of two techniques. Doing task i with technique 1 earns technique1[i] points; doing it with technique 2 earns technique2[i] points. At least k tasks must be done with technique 1. Return the largest total number of points.',
    inputFormat: 'technique1 and technique2: n whole numbers each (the points per task); k: a whole number from 0 to n.',
    outputFormat: 'One number: the maximum total points.',
    intuition: 'Fix the plan "technique 2 everywhere" and ask what each switch to technique 1 adds. The answer is the base total plus a chosen set of gains, with at least k of them chosen. To maximise, take the k largest gains (forced) and then every other gain that is positive.',
    bruteForce: 'Recursively try both techniques for every task, counting technique-1 choices, and keep the best plan that uses technique 1 at least k times: O(2^n).',
    optimal: 'Sum technique 2, compute gains technique1 - technique2, sort them in decreasing order, add the first k and any later positive ones: O(n log n).',
    edgeCases: ['One task with k = 1: it must use technique 1, even if technique 2 pays more.', 'k = 0: every task simply takes its better technique.', 'k = n: every task uses technique 1.', 'Equal points on both techniques: switching is free, so ties do not matter.', 'With up to 100,000 tasks (original) the 2^n search is hopeless; the sort is needed.'],
    mistakes: ['Taking the k tasks with the largest technique-1 points instead of the largest gains.', 'Stopping after the k forced switches and missing later positive gains.', 'Skipping a forced switch because its gain is negative.'],
    hints: ['What changes in the total if one task moves from technique 2 to technique 1?', 'Which k switches cost the least?', 'After the forced ones, which other switches are still worth making?'],
    interview: 'Present it as an exchange argument: base plan plus signed gains, a quota of k, then free choices. Mention that the totals can exceed 32-bit range in the original limits (100,000 × 100,000), so a 64-bit sum is needed.',
  },
  examples: [
    { name: 'No quota', raw: { technique1: '5, 2, 7, 1', technique2: '3, 6, 4, 8', k: '0' }, why: 'With k = 0 each task takes its better technique: 5 + 6 + 7 + 8 = 26.' },
    { name: 'A forced costly switch', raw: { technique1: '5, 2, 7, 1', technique2: '3, 6, 4, 8', k: '3' }, why: 'Gains sorted are 3, 2, -4, -7; the first three are forced, giving 21 + 3 + 2 - 4 = 22.' },
    { name: 'Every task forced', raw: { technique1: '1, 2', technique2: '9, 9', k: '2' }, why: 'k = n, so both tasks use technique 1 despite the loss: 3.' },
    { name: 'Equal points', raw: { technique1: '3, 3, 3', technique2: '3, 3, 3', k: '1' }, why: 'Every gain is 0, so any plan gives 9.' },
    { name: 'One task', raw: { technique1: '4', technique2: '6', k: '1' }, why: 'The smallest case: the single task must use technique 1, scoring 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 7);
    const hi = rand() < 0.5 ? 9 : 99;
    const a = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    const b = Array.from({ length: n }, (): number => randInt(rand, 1, hi));
    return { technique1: a.join(', '), technique2: b.join(', '), k: S(randInt(rand, 0, n)) };
  },
});
