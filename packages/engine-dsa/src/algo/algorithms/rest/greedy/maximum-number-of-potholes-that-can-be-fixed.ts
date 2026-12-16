import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly road: string;
  readonly budget: number;
}

const MAX_ROAD = 12;

const header = solveNote(
  'returns the most potholes that can be repaired without spending more than the budget',
  'road and budget',
  'A plain function is enough; the road is only read and one count comes back.',
  'Spending a fixed budget where every job has a set-up cost plus a per-unit cost.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);

function roadPic(v: Vars, input: In): Viz {
  const i = num(v['i']);
  return textViz([{ label: 'road', text: input.road, hot: i >= 0 && i < input.road.length ? [i] : [] }], 'the road, scanned left to right to measure each run of potholes');
}

export const maximumNumberOfPotholesThatCanBeFixed = problem<In, number>({
  id: 'maximum-number-of-potholes-that-can-be-fixed',
  title: 'Maximum Number of Potholes That Can Be Fixed',
  source: restCredit(435, 'Maximum Number of Potholes That Can Be Fixed', [
    page('TakeUForward practice page: "Maximum Number of Potholes That Can Be Fixed"', 'https://takeuforward.org/practice/dsa/maximum-number-of-potholes-that-can-be-fixed'),
    doocs(3119, 'Maximum Number of Potholes That Can Be Fixed'),
    leetcode('maximum-number-of-potholes-that-can-be-fixed', 3119, 'Maximum Number of Potholes That Can Be Fixed'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0435'],
  fields: [
    { name: 'road', label: 'Road', hint: 'A string of "." (good road) and "x" (pothole), 1 to 12 characters.' },
    { name: 'budget', label: 'Budget', hint: 'A whole number from 1 to 20.' },
  ],
  limits: `Road of 1–${S(MAX_ROAD)} characters, each "." or "x"; budget 1–20. (The original allows a road of 100,000 characters and a budget up to 100,001.)`,
  parse(raw): Parsed<In> {
    const road = (raw['road'] ?? '').trim();
    if (road === '') return err('road', 'Enter the road as a string of "." and "x", for example "x..xx".');
    if (road.length > MAX_ROAD) return err('road', `${S(road.length)} characters is over the limit of ${S(MAX_ROAD)}.`);
    if (!/^[.x]+$/.test(road)) return err('road', 'The road may only contain "." (good road) and "x" (pothole).');
    const b = intValue(raw['budget'], 'budget', 1, 20);
    if (!b.ok) return b;
    return { ok: true, input: { road, budget: b.input } };
  },
  oracle({ road, budget }) {
    const holes = [...road].flatMap((c, k) => (c === 'x' ? [k] : []));
    let best = 0;
    for (let mask = 0; mask < 1 << holes.length; mask++) {
      const chosen = holes.filter((_, b) => ((mask >> b) & 1) === 1);
      const groups = chosen.filter((pos, k) => k === 0 || chosen[k - 1] !== pos - 1).length;
      if (chosen.length + groups <= budget) best = Math.max(best, chosen.length);
    }
    return best;
  },
  format: (o) => S(o),
  pic: (v, input) => roadPic(v, input),
  brute: {
    name: 'Try every amount in every run',
    idea: 'Cut the road into runs of potholes. For each run, try fixing none of it or any 1 to L potholes of it (cost one more than the count), and recurse on the remaining runs with what is left of the budget. The best total over all choices is the answer, but the number of choices multiplies run by run.',
    watch: ['i', 'len', 'runs', 'r', 'left', 'c', 'top'],
    pic(v, input, line) {
      if (line <= 16) return roadPic(v, input);
      const runs = Array.isArray(v['runs']) ? (v['runs'] as number[]) : [];
      const r = num(v['r']);
      return arrayViz(runs, { marks: r >= 0 && r < runs.length ? { r } : {}, highlight: r >= 0 && r < runs.length ? [r] : [] });
    },
    listing: `function solve({ road, budget }) {
  const runs = [];
  let len = 0;
  let i = 0;
  for (i = 0; i < road.length; i++) {
    if (road[i] === 'x') {
      len++;
    } else if (len > 0) {
      runs.push(len);
      len = 0;
    }
  }
  if (len > 0) {
    runs.push(len);
  }
  return best(runs, 0, budget);
}
function best(runs, r, left) {
  if (r === runs.length) {
    return 0;
  }
  let top = best(runs, r + 1, left);
  let c = 1;
  for (c = 1; c <= runs[r] && c + 1 <= left; c++) {
    top = Math.max(top, c + best(runs, r + 1, left - c - 1));
  }
  return top;
}`,
    notes: [
      header,
      N(2, 'Creates the list of run lengths, runs.', 'Only the lengths of the pothole runs matter, not where they are.', 'Filled by the scan below, left to right.', 'Storing start and end positions would carry detail nobody uses.', 'Compressing a string into run lengths.'),
      N(3, 'Starts len, the length of the run being read, at 0.', 'It grows on each pothole and is saved when the run ends.', 'A counter reset to 0 after each run.', 'Finding runs with a regular expression is shorter but hides the steps.', 'Run-length counting.'),
      N(4, 'Declares the position i before the scan.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; the for header sets it again.', 'A let in the for header would be hidden before the loop.', 'Watched loop counters.'),
      N(5, 'Walks the road one character at a time.', 'Every pothole belongs to exactly one run.', 'i runs from 0 to the last index.', 'Splitting on "." gives the runs directly but cannot be traced line by line.', 'Scanning a string once.'),
      N(6, 'Checks whether position i is a pothole.', 'Potholes extend the current run.', 'Compares the character with "x".', 'Testing for "." first works the same with the branches swapped.', 'Classifying each character.'),
      N(7, 'Extends the current run by one pothole.', 'This pothole sits right after the previous one, or starts a new run.', 'len grows by one.', 'Tracking the run\'s start index and subtracting later also works.', 'Run-length counting.'),
      N(8, 'On good road right after a run, closes that run.', 'A "." ends the run of potholes before it.', 'Only taken when len is above 0, so empty runs are never saved.', 'Saving len on every "." would add zero-length runs.', 'Detecting the end of a run.'),
      N(9, 'Saves the finished run length.', 'It is one of the jobs the budget can pay for.', 'push appends it to runs.', 'Counting run lengths in a table is the optimal version\'s choice.', 'Collecting runs.'),
      N(10, 'Resets len for the next run.', 'The next pothole starts a fresh run.', 'A plain assignment back to 0.', 'Forgetting this would merge separate runs into one.', 'Run-length counting.'),
      N(13, 'Checks whether the road ended inside a run.', 'A run that touches the end of the road is never closed by a ".".', 'len above 0 means the last run is still open.', 'Appending a "." to the road first avoids this check.', 'Closing the last run after a scan.'),
      N(14, 'Saves that last run.', 'Without it the final potholes would be ignored.', 'push appends len to runs.', 'Same as closing a run inside the loop.', 'Closing the last run after a scan.'),
      N(16, 'Returns the best count over every choice, starting at run 0 with the full budget.', 'The helper explores all ways of spending the budget run by run.', 'best(runs, 0, budget).', 'A loop over all combinations would need its own counter array.', 'Starting an exhaustive recursive search.'),
      N(18, 'Defines best: the most potholes fixable in runs r onward with left to spend.', 'Breaking the choice down one run at a time makes every option reachable.', 'Takes the run list, the current run index and the remaining budget.', 'Memoising on (r, left) would turn this into dynamic programming.', 'Recursive choice per item, like a knapsack.'),
      N(19, 'Checks whether every run has been decided.', 'With no runs left, nothing more can be fixed.', 'r equal to the number of runs.', 'Checking left < 2 too would stop earlier but is not required.', 'The base case of a recursion over items.'),
      N(20, 'Returns 0 potholes for no runs.', 'Nothing remains to repair.', 'The base value the callers add to.', 'Returning -Infinity would only be right if something were required.', 'Base case value.'),
      N(22, 'Tries leaving run r alone entirely.', 'Skipping a run is always allowed and spends nothing.', 'Recurse on the next run with the same budget.', 'Starting top at 0 would miss what later runs can give.', 'The "skip this item" branch.'),
      N(23, 'Declares c, how many potholes of run r to fix.', 'Each possible count is tried in turn.', 'Starts at 1; 0 is the skip case above.', 'A let in the for header is equivalent but hidden before the loop.', 'Watched loop counters.'),
      N(24, 'Tries every count c that the run and the budget allow.', 'Fixing c potholes costs c + 1, so c is limited by both the run length and the money left.', 'c rises from 1 while c ≤ run length and c + 1 ≤ left.', 'Trying only the whole run would miss partial repairs.', 'Enumerating every option for one item.'),
      N(25, 'Keeps the better of the best so far and fixing c potholes here.', 'Fixing c here leaves left - c - 1 for the remaining runs.', 'c plus the best of the rest, compared with Math.max.', 'Storing all totals and taking the max later uses more memory.', 'The "take this item" branch with a running maximum.'),
      N(27, 'Returns the best count for runs r onward.', 'Every option for this run was compared.', 'top is the maximum over all choices.', 'Returning the choices too would let us print the plan.', 'Returning a subproblem\'s answer.'),
    ],
    complexity: { time: 'O(∏(Lᵣ + 1))', space: 'O(k)', reason: 'Each of the k runs of length Lᵣ offers Lᵣ + 1 choices and every combination is explored; the recursion is k levels deep.' },
  },
  better: {
    name: 'Sort the runs, longest first',
    idea: 'Every repair pays one extra unit on top of the potholes it fixes, so long runs waste the least. Sort the run lengths from longest to shortest and fix whole runs while the budget allows. When a run is too expensive, spend what is left on part of it: with b left, b - 1 potholes is the most any repair can give.',
    watch: ['i', 'len', 'runs', 'left', 'fixed'],
    pic(v, input, line) {
      if (line <= 17) return roadPic(v, input);
      const runs = Array.isArray(v['runs']) ? (v['runs'] as number[]) : [];
      const i = num(v['i']);
      return arrayViz(runs, { marks: i >= 0 && i < runs.length ? { i } : {}, highlight: i >= 0 && i < runs.length ? [i] : [], settled: runs.map((_, k) => k).filter((k) => k < i) });
    },
    listing: `function solve({ road, budget }) {
  const runs = [];
  let len = 0;
  let i = 0;
  let left = budget;
  let fixed = 0;
  for (i = 0; i < road.length; i++) {
    if (road[i] === 'x') {
      len++;
    } else if (len > 0) {
      runs.push(len);
      len = 0;
    }
  }
  if (len > 0) {
    runs.push(len);
  }
  runs.sort((a, b) => b - a);
  for (i = 0; i < runs.length && left > 1; i++) {
    if (left >= runs[i] + 1) {
      fixed += runs[i];
      left -= runs[i] + 1;
    } else {
      fixed += left - 1;
      left = 0;
    }
  }
  return fixed;
}`,
    notes: [
      header,
      N(2, 'Creates the list of run lengths, runs.', 'Only how long each run is matters for the cost.', 'Filled by the scan below.', 'Keeping positions would carry detail nobody uses.', 'Compressing a string into run lengths.'),
      N(3, 'Starts len, the length of the current run, at 0.', 'It grows on each pothole and is saved when the run ends.', 'A counter reset after each run.', 'A regular expression could find runs but hides the steps.', 'Run-length counting.'),
      N(4, 'Declares the index i, used by both loops.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; each for header sets it again.', 'Two separate let declarations in the headers also work.', 'Watched loop counters.'),
      N(5, 'Starts left, the money still to spend, at the full budget.', 'Each repair takes its cost out of it.', 'A copy of budget that shrinks.', 'Changing budget itself works but loses the original value.', 'Tracking a remaining allowance.'),
      N(6, 'Starts the count of fixed potholes at 0.', 'This is the answer being built.', 'Grows by each repair\'s pothole count.', 'Summing a list of repairs at the end costs a second pass.', 'Accumulating a greedy answer.'),
      N(7, 'Walks the road one character at a time.', 'Every pothole belongs to exactly one run.', 'i runs over every index.', 'Splitting on "." gives runs directly but cannot be traced.', 'Scanning a string once.'),
      N(8, 'Checks whether position i is a pothole.', 'Potholes extend the current run.', 'Compares the character with "x".', 'Testing for "." first is equivalent with the branches swapped.', 'Classifying each character.'),
      N(9, 'Extends the current run by one.', 'This pothole continues or starts a run.', 'len grows by one.', 'Tracking a start index and subtracting later also works.', 'Run-length counting.'),
      N(10, 'On good road right after a run, closes that run.', 'A "." ends the run before it.', 'Only taken when len is above 0.', 'Saving on every "." would add zero-length runs.', 'Detecting the end of a run.'),
      N(11, 'Saves the finished run length.', 'It is one job the budget can pay for.', 'push appends it.', 'A count table indexed by length is the optimal version\'s choice.', 'Collecting runs.'),
      N(12, 'Resets len for the next run.', 'The next pothole starts a new run.', 'A plain assignment back to 0.', 'Forgetting this merges separate runs.', 'Run-length counting.'),
      N(15, 'Checks whether the road ended inside a run.', 'A run at the very end is never closed by a ".".', 'len above 0 means a run is still open.', 'Appending a "." to the road avoids this check.', 'Closing the last run.'),
      N(16, 'Saves that last run.', 'Otherwise the final potholes would be ignored.', 'push appends len.', 'Same as closing a run in the loop.', 'Closing the last run.'),
      N(18, 'Sorts the runs from longest to shortest.', 'A run of length L returns L potholes for L + 1 units, the best rate for the longest runs.', 'The comparator b - a puts bigger numbers first.', 'Counting runs by length avoids the sort; that is the optimal version.', 'Greedy by best value per cost.'),
      N(19, 'Walks the runs, longest first, while at least 2 units remain.', 'With 1 unit or less no repair is possible.', 'i walks the sorted runs; left > 1 stops early.', 'Walking all runs regardless is correct but slower.', 'Consuming items in greedy order.'),
      N(20, 'Checks whether the whole run is affordable.', 'Fixing all L potholes of a run costs L + 1.', 'left compared with runs[i] + 1.', 'Always fixing partially would pay the extra unit again and again.', 'Taking a whole item when it fits.'),
      N(21, 'Counts the whole run as fixed.', 'All its potholes are repaired.', 'fixed grows by the run length.', 'Recording which runs were fixed would allow printing the plan.', 'Accumulating a greedy answer.'),
      N(22, 'Pays for the whole run.', 'The cost is its length plus one.', 'left drops by runs[i] + 1.', 'Paying per pothole and once per run separately is the same sum.', 'Paying for a chosen item.'),
      N(24, 'Fixes as much of this run as the money allows.', 'With b units left the most any repair can give is b - 1 potholes, and this run is long enough.', 'fixed grows by left - 1.', 'Moving on to shorter runs could only give fewer potholes for the same money.', 'Taking a fraction of an item, as in fractional knapsack.'),
      N(25, 'Spends the rest of the budget.', 'Nothing is left for any further repair.', 'left becomes 0, which also ends the loop.', 'A break statement would end the loop too.', 'Using up a budget.'),
      N(28, 'Returns the number of potholes fixed.', 'The runs were taken in the most efficient order until the money ran out.', 'fixed is the greedy total.', 'Returning the money left as well is a different question.', 'The end of a greedy pass.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Scanning the road is O(n); sorting up to n/2 runs is O(n log n); the run list takes O(n) memory.' },
  },
  optimal: {
    name: 'Count runs by length, spend from the longest',
    idea: 'Run lengths are between 1 and n, so instead of sorting, count how many runs have each length. Then walk the lengths from n down to 1: fix whole runs of that length while the budget allows, and if a run of this length remains but is too expensive, spend the rest of the budget on part of it.',
    watch: ['i', 'len', 'cnt', 'L', 'left', 'fixed'],
    pic(v, input, line) {
      if (line <= 19) return roadPic(v, input);
      const cnt = Array.isArray(v['cnt']) ? (v['cnt'] as number[]) : [];
      const L = num(v['L']);
      return arrayViz(cnt, { marks: L >= 0 && L < cnt.length ? { L } : {}, highlight: L >= 0 && L < cnt.length ? [L] : [] });
    },
    listing: `function solve({ road, budget }) {
  const n = road.length;
  const cnt = new Array(n + 1).fill(0);
  let len = 0;
  let i = 0;
  let L = 0;
  let left = budget;
  let fixed = 0;
  for (i = 0; i < n; i++) {
    if (road[i] === 'x') {
      len++;
    } else if (len > 0) {
      cnt[len]++;
      len = 0;
    }
  }
  if (len > 0) {
    cnt[len]++;
  }
  for (L = n; L >= 1 && left > 1; L--) {
    while (cnt[L] > 0 && left >= L + 1) {
      fixed += L;
      left -= L + 1;
      cnt[L]--;
    }
    if (cnt[L] > 0 && left > 1) {
      fixed += left - 1;
      left = 0;
    }
  }
  return fixed;
}`,
    notes: [
      header,
      N(2, 'Stores the road length, n.', 'No run can be longer than the road, so n sizes the count table.', 'Reads road.length once.', 'Using road.length everywhere is the same.', 'Sizing a counting table.'),
      N(3, 'Creates cnt, where cnt[L] is how many runs have length L.', 'Counting by length replaces sorting the runs.', 'n + 1 zeros, so index n exists.', 'A Map would skip empty lengths but needs its keys sorted.', 'Counting sort over a small key range.'),
      N(4, 'Starts len, the length of the current run, at 0.', 'It grows on each pothole and is recorded when the run ends.', 'A counter reset after each run.', 'A regular expression could find runs but hides the steps.', 'Run-length counting.'),
      N(5, 'Declares the road position i before the scan.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; the for header sets it again.', 'A let in the for header would be hidden before the loop.', 'Watched loop counters.'),
      N(6, 'Declares L, the run length being spent on.', 'The second loop walks lengths from long to short.', 'Starts at 0; the for header sets it to n.', 'Same reasoning as i.', 'Watched loop counters.'),
      N(7, 'Starts left, the money still to spend, at the full budget.', 'Each repair takes its cost out of it.', 'A shrinking copy of budget.', 'Changing budget itself loses the original value.', 'Tracking a remaining allowance.'),
      N(8, 'Starts the count of fixed potholes at 0.', 'This is the answer being built.', 'Grows by each repair\'s pothole count.', 'Summing repairs at the end costs a second pass.', 'Accumulating a greedy answer.'),
      N(9, 'Walks the road one character at a time.', 'Every pothole belongs to exactly one run.', 'i runs from 0 to n - 1.', 'Splitting on "." cannot be traced line by line.', 'Scanning a string once.'),
      N(10, 'Checks whether position i is a pothole.', 'Potholes extend the current run.', 'Compares the character with "x".', 'Testing for "." first is equivalent with the branches swapped.', 'Classifying each character.'),
      N(11, 'Extends the current run by one.', 'This pothole continues or starts a run.', 'len grows by one.', 'Tracking a start index and subtracting later also works.', 'Run-length counting.'),
      N(12, 'On good road right after a run, closes that run.', 'A "." ends the run before it.', 'Only taken when len is above 0.', 'Recording on every "." would count zero-length runs.', 'Detecting the end of a run.'),
      N(13, 'Counts one more run of length len.', 'The greedy only needs how many runs of each length exist.', 'cnt[len] grows by one.', 'Pushing len into a list would need a sort later.', 'Counting sort over a small key range.'),
      N(14, 'Resets len for the next run.', 'The next pothole starts a new run.', 'A plain assignment back to 0.', 'Forgetting this merges separate runs.', 'Run-length counting.'),
      N(17, 'Checks whether the road ended inside a run.', 'A run at the very end is never closed by a ".".', 'len above 0 means a run is still open.', 'Appending a "." to the road avoids this check.', 'Closing the last run.'),
      N(18, 'Counts that last run.', 'Otherwise the final potholes would be ignored.', 'cnt[len] grows by one.', 'Same as closing a run in the loop.', 'Closing the last run.'),
      N(20, 'Walks run lengths from n down to 1 while at least 2 units remain.', 'Longer runs give the most potholes per unit spent.', 'L counts down; left > 1 stops once no repair is affordable.', 'Walking upward would spend the budget on the worst runs first.', 'Reading a counting sort from the top.'),
      N(21, 'Repeats while a run of length L exists and is fully affordable.', 'Every whole run of the longest length is the best buy.', 'cnt[L] > 0 and left ≥ L + 1.', 'Taking min(cnt[L], left / (L + 1)) runs at once is faster but harder to follow.', 'Taking whole items while they fit.'),
      N(22, 'Counts the whole run as fixed.', 'All L potholes of it are repaired.', 'fixed grows by L.', 'Recording the runs fixed would allow printing the plan.', 'Accumulating a greedy answer.'),
      N(23, 'Pays for that run.', 'Its cost is L + 1.', 'left drops by L + 1.', 'Paying per pothole and per run separately is the same sum.', 'Paying for a chosen item.'),
      N(24, 'Uses up one run of length L.', 'That run is done and must not be fixed twice.', 'cnt[L] drops by one.', 'Not decrementing would loop forever while money lasts.', 'Consuming a counted item.'),
      N(26, 'Checks whether a run of length L is left that the money cannot fully cover.', 'With 2 or more units left, part of it can still be fixed.', 'cnt[L] > 0 and left > 1.', 'Moving to shorter runs could only give fewer potholes for the same money.', 'Taking a fraction of the next item.'),
      N(27, 'Fixes left - 1 potholes of that run.', 'Any repair of c potholes costs c + 1, so left - 1 is the most possible, and the run is longer than that.', 'fixed grows by left - 1.', 'Splitting the money over two runs would pay the extra unit twice.', 'Fractional use of an item.'),
      N(28, 'Spends the rest of the budget.', 'Nothing is left for any further repair.', 'left becomes 0, which also ends the loop.', 'A break statement would end the loop too.', 'Using up a budget.'),
      N(31, 'Returns the number of potholes fixed.', 'Runs were bought longest first until the money ran out.', 'fixed is the greedy total.', 'Returning the money left as well is a different question.', 'The end of a counting greedy.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One scan builds the count table and one walk over lengths 1 to n spends the budget; each run is consumed once. The table has n + 1 entries.' },
  },
  teaching: {
    statement: 'A road is written as a string where "x" is a pothole and "." is good road. Repairing a block of c potholes that sit next to each other costs c + 1. You may repair any number of such blocks, including only part of a longer stretch of potholes, as long as the total cost stays within the budget. Return the largest number of potholes you can repair.',
    inputFormat: 'road: a string of "." and "x". budget: a positive whole number, the most you may spend.',
    outputFormat: 'One whole number: the most potholes that can be repaired within the budget (0 if none).',
    intuition: 'Each repair has a fixed extra cost of 1 on top of one unit per pothole. To waste as little as possible on extras, make few, long repairs: buy the longest runs first, and with the last of the money fix part of the next run.',
    bruteForce: 'For each run, try fixing 0 to L of its potholes and recurse with the remaining budget; keep the best total. Exponential in the number of runs.',
    optimal: 'Count runs by length, then spend from the longest length down, taking whole runs while affordable and part of one run at the end: O(n).',
    edgeCases: ['A road with no potholes: the answer is 0.', 'A budget of 1: even a single pothole costs 2, so nothing can be fixed.', 'A single run longer than the budget allows: fix budget - 1 of it.', 'A run touching the end of the road must still be counted.'],
    mistakes: ['Forgetting the run at the very end of the road, which no "." closes.', 'Charging c instead of c + 1, or charging the extra unit per pothole.', 'Skipping a run that is too expensive instead of fixing part of it.', 'Spending on short runs first, which pays the extra unit more often.'],
    hints: ['How much does each repair cost beyond one unit per pothole?', 'Which runs give the most potholes per unit of money?', 'When the next run is too expensive, what is the most you can still fix with b units left?'],
    interview: 'State the cost model and argue the greedy with an exchange: swapping money from a shorter run to a longer one never loses potholes. Start with sorted runs, then remove the sort with a count table since lengths are at most n.',
  },
  examples: [
    { name: 'Longest run first, then a shorter one', raw: { road: 'xx.xxxx.x', budget: '8' }, why: 'Runs are 2, 4 and 1. The run of 4 costs 5, leaving 3, which fixes the run of 2 exactly: 6 potholes.' },
    { name: 'Part of a long run beats two short ones', raw: { road: 'xxx.xxxxxx.', budget: '6' }, why: 'The run of 6 needs 7. Fixing 5 of it costs exactly 6; fixing the run of 3 and one more pothole would give only 4.' },
    { name: 'Equal runs, money runs short', raw: { road: 'xx.xx.xx', budget: '7' }, why: 'Two runs of 2 cost 3 each, leaving 1, which cannot pay for anything: 4 potholes.' },
    { name: 'No potholes', raw: { road: '.....', budget: '3' }, why: 'Nothing to repair, so the answer is 0.' },
    { name: 'One pothole, budget 1', raw: { road: 'x', budget: '1' }, why: 'The smallest road. One pothole costs 2, so with 1 unit nothing is fixed.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_ROAD);
    const p = rand() * 0.8 + 0.1;
    let road = '';
    for (let k = 0; k < n; k++) road += rand() < p ? 'x' : '.';
    return { road, budget: S(randInt(rand, 1, 20)) };
  },
});
