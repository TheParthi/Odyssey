import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intList, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly penalty: number[];
  readonly m: number;
}

const header = solveNote(
  'returns, for every k from 1 to n, the least total penalty of eating exactly k sweets at most m per day',
  'penalty and m',
  'A plain function is enough; the answers are built in one list.',
  'Scheduling where later slots cost more and many prefix answers are wanted at once.',
);

export const sweetsEating = problem<In, number[]>({
  id: 'sweets-eating',
  title: 'Sweets Eating',
  source: restCredit(1101, 'Sweets Eating', [
    page('TakeUForward practice page: "Sweets Eating"', 'https://takeuforward.org/practice/dsa/sweets-eating'),
    page('Codeforces 1253C: a similar sweets-per-day problem', 'https://codeforces.com/problemset/problem/1253/C', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1101'],
  fields: [
    { name: 'penalty', label: 'Penalties', hint: 'Whole numbers from 1 to 50, separated by commas. 1 to 8 sweets.' },
    { name: 'm', label: 'Sweets per day m', hint: 'A whole number from 1 up to the number of sweets.' },
  ],
  limits: '1–8 sweets, each penalty 1–50; 1 ≤ m ≤ n. (The original allows 200,000 sweets with penalties up to 200,000, so answers need 64-bit integers.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['penalty'], 'penalty', { min: 1, max: 8, lo: 1, hi: 50 });
    if (!a.ok) return a;
    const m = intValue(raw['m'], 'm', 1, 8);
    if (!m.ok) return m;
    if (m.input > a.input.length) return err('m', `m = ${S(m.input)} is more than the ${S(a.input.length)} sweets given.`);
    return { ok: true, input: { penalty: a.input, m: m.input } };
  },
  oracle({ penalty, m }) {
    const n = penalty.length;
    const out: number[] = [];
    for (let k = 1; k <= n; k++) {
      let least = Infinity;
      for (let mask = 0; mask < 1 << n; mask++) {
        const picked = penalty.filter((_, b) => ((mask >> b) & 1) === 1);
        if (picked.length !== k) continue;
        picked.sort((x, y) => y - x);
        const cost = picked.reduce((s, x, j) => s + x * (Math.floor(j / m) + 1), 0);
        least = Math.min(least, cost);
      }
      out.push(least);
    }
    return out;
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const row = Array.isArray(v['a']) ? (v['a'] as number[]) : input.penalty;
    const marks: Record<string, number> = {};
    if (typeof v['k'] === 'number' && v['k'] - 1 < row.length) marks['k'] = v['k'] - 1;
    if (typeof v['k'] === 'number' && typeof v['j'] === 'number' && v['j'] < v['k']) marks['pick'] = v['k'] - 1 - v['j'];
    const range: [number, number] | null = typeof v['k'] === 'number' && v['k'] >= 1 ? [0, Math.min(v['k'], row.length) - 1] : null;
    return arrayViz(row, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Rebuild each day plan from scratch',
    idea: 'For each k, the k cheapest sweets are eaten, and the most painful of them go on the earliest days. Rebuild that plan for every k: the j-th largest chosen sweet lands on day floor(j / m) + 1. That repeats the work for each k, about n²/2 steps.',
    watch: ['a', 'answer', 'k', 'total', 'j', 'day'],
    listing: `function solve({ penalty, m }) {
  const a = penalty.slice().sort((x, y) => x - y);
  const answer = [];
  for (let k = 1; k <= a.length; k++) {
    let total = 0;
    for (let j = 0; j < k; j++) {
      const day = Math.floor(j / m) + 1;
      total += day * a[k - 1 - j];
    }
    answer.push(total);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the penalties from smallest to largest.', 'For any k the cheapest k sweets are the best set, and sorting puts them first.', 'slice copies; sort with x - y orders the numbers by value.', 'Sorting penalty itself would change the caller\'s list.', 'Greedy selection of the k smallest items.'),
      N(3, 'Creates the list of answers, one per k.', 'The task wants an answer for every k from 1 to n.', 'An empty array that grows by one entry per k.', 'Pre-sizing with new Array(n) works too but needs index writes.', 'Collecting a family of results.'),
      N(4, 'Picks how many sweets, k, to eat this time.', 'Each k is a separate question with its own best plan.', 'k runs from 1 to the number of sweets.', 'Starting at 0 would add an answer the task does not ask for.', 'Answering every prefix size.'),
      N(5, 'Starts this plan\'s total penalty at zero.', 'The plan for k is costed from nothing, independent of earlier k.', 'A fresh running sum per k.', 'Reusing the previous total is exactly what the faster method does.', 'Recomputing a sum from scratch.'),
      N(6, 'Takes the chosen sweets from the most painful down.', 'The largest penalties should get the smallest day numbers.', 'j counts 0, 1, … ; the sweet used is a[k - 1 - j], walking down from the largest chosen.', 'Taking them smallest first would put big penalties on late days.', 'Pairing large weights with small multipliers.'),
      N(7, 'Works out which day the j-th sweet is eaten on.', 'Up to m sweets fit in one day, so every m sweets the day number grows.', 'floor(j / m) + 1 gives day 1 for the first m sweets, day 2 for the next m, and so on.', 'A counter reset every m sweets says the same with more lines.', 'Bucketing items into groups of m.'),
      N(8, 'Adds this sweet\'s cost, day times penalty.', 'That is how the task prices eating a sweet on a given day.', 'Multiplies the day by the chosen penalty and adds it to total.', 'Summing per day first, then multiplying, gives the same number.', 'Accumulating a weighted sum.'),
      N(10, 'Stores the total for this k.', 'It is the least penalty for eating exactly k sweets.', 'push appends it at position k - 1.', 'Writing answer[k - 1] = total does the same.', 'Recording one answer of a family.'),
      N(12, 'Returns the answers for k = 1 … n.', 'Every k has been planned and costed.', 'answer holds n numbers in order of k.', 'Returning only the last answer would drop the others.', 'Reporting a list of results.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Sorting costs O(n log n); then plan k takes k steps, about n²/2 in total. The sorted copy and the answers use O(n) memory.' },
  },
  optimal: {
    name: 'Reuse the answer from m sweets ago',
    idea: 'Going from k - m sweets to k sweets adds m new small sweets on day 1 and pushes every earlier sweet one day later. Each sweet in the plan therefore costs one more penalty unit than before, so the answer for k is the answer for k - m plus the sum of the k smallest penalties.',
    watch: ['a', 'answer', 'prefix', 'k', 'earlier'],
    listing: `function solve({ penalty, m }) {
  const a = penalty.slice().sort((x, y) => x - y);
  const answer = [];
  let prefix = 0;
  for (let k = 1; k <= a.length; k++) {
    prefix += a[k - 1];
    const earlier = k > m ? answer[k - m - 1] : 0;
    answer.push(prefix + earlier);
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Sorts a copy of the penalties from smallest to largest.', 'The best set for any k is its k smallest penalties, now the first k entries.', 'slice copies; sort with x - y orders numbers by value.', 'A counting sort would be faster for small penalty ranges.', 'Greedy choice of the cheapest items.'),
      N(3, 'Creates the list of answers, one per k.', 'Earlier answers are read back to build later ones.', 'An empty array that grows by one each round.', 'A separate dp array plus a copy would repeat the data.', 'A table that later entries reuse.'),
      N(4, 'Starts the running sum of the smallest penalties.', 'Each answer needs the sum of the first k sorted penalties.', 'prefix grows by one value per k.', 'Building a full prefix-sum array first also works.', 'Maintaining a prefix sum on the fly.'),
      N(5, 'Moves to the next k.', 'Answers are built in order, so the answer for k - m is ready when needed.', 'k runs from 1 to n.', 'Any other order would read answers not yet built.', 'Filling a table in dependency order.'),
      N(6, 'Adds the k-th smallest penalty to the running sum.', 'prefix must equal the sum of the k smallest penalties.', 'a[k - 1] is the newest sweet in the set.', 'Recomputing the sum each time would bring back the n² cost.', 'Updating a prefix sum by one step.'),
      N(7, 'Fetches the answer for k - m, or 0 if k ≤ m.', 'Those older sweets all move one day later, which the prefix sum pays for; their old cost is that earlier answer.', 'answer[k - m - 1] holds the answer for k - m; with k ≤ m everything fits on day 1.', 'Shifting by 1 instead of m would be wrong: only m sweets fit on the new day 1.', 'A recurrence that looks m steps back.'),
      N(8, 'Stores the answer for k: prefix plus the earlier answer.', 'Every chosen sweet pays its penalty once more than in the k - m plan, plus the new ones pay once.', 'Adds the two and appends.', 'Writing out the day for every sweet again is what the slower method does.', 'Combining a prefix sum with a stored subresult.'),
      N(10, 'Returns the answers for k = 1 … n.', 'Every k has been filled in.', 'answer holds n numbers in order of k.', 'Printing as you go would also work in a contest.', 'Reporting a filled table.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting dominates at O(n log n); the loop does constant work per k. The sorted copy and the answers use O(n) memory.' },
  },
  teaching: {
    statement: 'There are n sweets, each with a penalty. You can eat at most m sweets per day, and a sweet eaten on day d costs d times its penalty. For every k from 1 to n, find the least total penalty of eating exactly k of the sweets (you choose which ones and on which days).',
    inputFormat: 'penalty: a list of n positive whole numbers. m: the most sweets per day, between 1 and n.',
    outputFormat: 'n numbers: the least total penalty for k = 1, 2, …, n, in that order.',
    intuition: 'For a fixed k it is best to eat the k smallest penalties, and to put the biggest of them on day 1, the next biggest on day 2 once day 1 is full, and so on. When k grows by m, all the old sweets slide one day later and m new ones fill day 1, which adds exactly the sum of the k smallest penalties.',
    bruteForce: 'Sort once, then for each k rebuild the day plan and add day × penalty over the chosen sweets: O(n²).',
    optimal: 'Sort once, keep a prefix sum, and use answer(k) = prefix(k) + answer(k - m), with answer(k) = prefix(k) when k ≤ m: O(n log n).',
    edgeCases: ['m = n → everything fits on day 1, so the answers are plain prefix sums.', 'm = 1 → one sweet per day; the k-th answer adds every chosen penalty once more.', 'A single sweet → one answer, its own penalty.', 'Equal penalties → the order among them does not matter.'],
    mistakes: ['Putting the smallest penalties on the earliest days, which is backwards.', 'Using answer(k - 1) instead of answer(k - m) in the recurrence.', 'Using 32-bit integers when n and the penalties are large; totals can reach about 4 · 10^15.'],
    hints: ['For a fixed k, which sweets would you never choose?', 'Compare the plan for k with the plan for k - m: what happens to the sweets that were already in it?'],
    interview: 'Settle the greedy for a single k first (smallest set, largest on earliest days), give the O(n²) rebuild, then derive the k - m recurrence from how the plan shifts by one day.',
  },
  examples: [
    { name: 'Two per day', raw: { penalty: '7, 3, 5, 1, 8, 2', m: '2' }, why: 'Answers from k = 3 on reuse the answer two places back: 1, 3, 7, 14, 25, 40.' },
    { name: 'One per day', raw: { penalty: '6, 2, 9, 4', m: '1' }, why: 'm = 1, so each new sweet pushes all others one day later.' },
    { name: 'Everything on day 1', raw: { penalty: '4, 4, 2', m: '3' }, why: 'm = n, so the answers are just prefix sums of the sorted penalties.' },
    { name: 'Single sweet', raw: { penalty: '5', m: '1' }, why: 'The smallest input: one sweet, eaten on day 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const hi = rand() < 0.5 ? 9 : 50;
    const penalty = Array.from({ length: n }, () => randInt(rand, 1, hi));
    return { penalty: penalty.join(', '), m: S(randInt(rand, 1, n)) };
  },
});
