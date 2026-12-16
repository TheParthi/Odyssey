import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intList, intValue, page, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly t: number;
}

const header = solveNote(
  'returns the shortest time in which the machines, all running at once, can make at least t products together',
  'nums (seconds each machine needs per product) and t (the products wanted)',
  'A plain function is enough; the only state is a time and a product count.',
  'Planning how long a batch job takes on workers of different speeds, such as printers, servers or kitchen stations.',
);

function picture(v: Vars, input: In): Viz {
  const at = typeof v['mid'] === 'number' ? v['mid'] : typeof v['time'] === 'number' ? v['time'] : null;
  if (at === null) return arrayViz(input.nums, { marks: {}, highlight: [] });
  return arrayViz(
    input.nums.map((k) => Math.floor(at / k)),
    { marks: {}, highlight: [] },
  );
}

export const factoryMachines = problem<In, number>({
  id: 'factory-machines',
  title: 'Factory Machines',
  source: restCredit(1130, 'Factory Machines', [
    tufPage('factory-machines', 'Factory Machines'),
    page('CSES Problem Set: "Factory Machines" (a related statement)', 'https://cses.fi/problemset/task/1620', 'related'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t1130'],
  fields: [
    { name: 'nums', label: 'Seconds per product', hint: 'Whole numbers from 1 to 8, one per machine, separated by commas. 1 to 6 machines.' },
    { name: 't', label: 'Products wanted t', hint: 'A whole number from 1 to 10.' },
  ],
  limits: '1–6 machines, each 1–8 seconds per product; t from 1 to 10. (The original allows 2 × 10^5 machines, times up to 10^9 and t up to 10^9; these limits keep the second-by-second simulation inside the step budget.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 6, lo: 1, hi: 8 });
    if (!a.ok) return a;
    const t = intValue(raw['t'], 't', 1, 10);
    if (!t.ok) return t;
    return { ok: true, input: { nums: a.input, t: t.input } };
  },
  oracle({ nums, t }) {
    const nextDone = nums.slice();
    let last = 0;
    for (let made = 0; made < t; made++) {
      let best = 0;
      for (let i = 1; i < nextDone.length; i++) if ((nextDone[i] ?? 0) < (nextDone[best] ?? 0)) best = i;
      last = nextDone[best] ?? 0;
      nextDone[best] = last + (nums[best] ?? 0);
    }
    return last;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Tick the clock one second at a time',
    idea: 'Try time = 1, 2, 3, … and at each time count how many products the machines have finished: a machine taking k seconds has finished ⌊time / k⌋. Stop at the first time the total reaches t. Simple, but the answer itself can be as large as min(k) · t, so the clock may tick a very long time.',
    watch: ['time', 'made', 'k'],
    listing: `function solve({ nums, t }) {
  let time = 0;
  let made = 0;
  while (made < t) {
    time++;
    made = 0;
    for (const k of nums) {
      made += Math.floor(time / k);
    }
  }
  return time;
}`,
    notes: [
      header,
      N(2, 'Starts the clock at 0 seconds.', 'Nothing has been made yet at time 0.', 'time grows by one second per pass of the loop.', 'Starting at 1 would need the check moved to the loop\'s end.', 'Simulating a process step by step.'),
      N(3, 'Starts the product count at 0.', 'The loop below runs until this count reaches t.', 'made is recomputed from scratch at every second.', 'Adding only the products that finish this second works too but needs a divisibility test per machine.', 'A counter that a simulation checks against a goal.'),
      N(4, 'Keeps ticking while fewer than t products exist.', 'The first second at which the total reaches t is the answer.', 'The test uses the count for the current time.', 'A for loop up to min(k) · t would also end, since one machine alone reaches t by then.', 'Searching for the first moment a condition becomes true.'),
      N(5, 'Moves the clock forward one second.', 'Every whole second is a candidate answer, tried in order.', 'time grows by 1.', 'Jumping straight to the next finishing moment would skip seconds but complicates the code.', 'A unit step in a time simulation.'),
      N(6, 'Resets the count before recounting.', 'The total for this second is computed fresh from every machine.', 'made goes back to 0.', 'Keeping a running count would need a test per machine for "finished exactly now".', 'Recomputing a total from scratch.'),
      N(7, 'Takes the next machine\'s seconds per product, k.', 'Every machine works in parallel, so all of them contribute.', 'for…of visits each entry of nums.', 'Sorting machines does not change the total.', 'Summing a contribution per worker.'),
      N(8, 'Adds the products this machine has finished by now.', 'A machine taking k seconds completes one product every k seconds.', 'Math.floor(time / k) whole products are done; partial ones do not count.', 'time / k without flooring would count half-made products.', 'Counting completed cycles of a periodic process.'),
      N(11, 'Returns the first time with at least t products.', 'Every earlier second was tried and fell short.', 'time is the second at which the loop stopped.', 'Returning made would give the products, not the time.', 'The end of a linear search over time.'),
    ],
    complexity: { time: 'O(n · T)', space: 'O(1)', reason: 'T, the answer, can be as large as min(k) · t; each second sums over all n machines. Only a few numbers are stored.' },
  },
  optimal: {
    name: 'Binary search on the answer',
    idea: 'The number of products finished by time T only grows as T grows. So binary search T between 1 and min(k) · t (one fastest machine alone reaches t by then): if the products by mid are enough, the answer is mid or earlier; otherwise it is later.',
    watch: ['lo', 'hi', 'mid', 'made', 'k'],
    listing: `function solve({ nums, t }) {
  let lo = 1;
  let hi = Math.min(...nums) * t;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    let made = 0;
    for (const k of nums) {
      made += Math.floor(mid / k);
    }
    if (made >= t) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
}`,
    notes: [
      header,
      N(2, 'Sets the earliest possible answer, 1 second.', 'No product can be finished in 0 seconds, and t is at least 1.', 'lo is the smallest time still possible.', 'Starting at 0 also works but adds a pointless step.', 'The low end of a binary search on the answer.'),
      N(3, 'Sets a time that is surely enough.', 'The fastest machine alone makes t products in min(k) · t seconds.', 'Math.min over nums times t; in Java or C++ this needs a 64-bit integer.', 'max(k) · t is also safe but searches a wider range.', 'Choosing an upper bound that always works.'),
      N(4, 'Narrows the range until one time remains.', 'lo is then the first time with enough products.', 'Each pass halves the range [lo, hi].', 'Scanning every second is the brute force above.', 'Binary search on a monotone yes/no question.'),
      N(5, 'Picks the middle time to test.', 'One test rules out half the range.', 'Floor of the average of lo and hi.', 'lo + Math.floor((hi - lo) / 2) avoids overflow in fixed-width languages.', 'The midpoint of a binary search.'),
      N(6, 'Starts counting products made by time mid.', 'The count decides which half to keep.', 'made starts at 0.', 'Stopping the sum once it reaches t saves work and avoids overflow in other languages.', 'Evaluating the feasibility test of a binary search.'),
      N(7, 'Takes the next machine\'s seconds per product, k.', 'All machines run at once, so each one adds to the total.', 'for…of visits each entry of nums.', 'The order of the machines does not matter.', 'Summing a contribution per worker.'),
      N(8, 'Adds the products this machine finishes by mid.', 'It completes one every k seconds.', 'Math.floor(mid / k) whole products.', 'Counting partial products would make the answer too small.', 'Counting completed cycles of a periodic process.'),
      N(10, 'Checks whether mid seconds are enough.', 'If they are, every later time is also enough, so the answer is mid or earlier.', 'Compares the count with t.', 'Testing made > t would miss the case of exactly t products.', 'The decision step of a binary search on the answer.'),
      N(11, 'Keeps mid and looks earlier.', 'mid works, but an earlier time might too.', 'hi moves down to mid, keeping mid in range.', 'hi = mid - 1 could throw away the answer itself.', 'Shrinking the right end towards the first "yes".'),
      N(13, 'Rules out mid and every earlier time.', 'mid is not enough, and earlier times make even fewer products.', 'lo jumps to mid + 1.', 'lo = mid could loop forever when lo and hi are neighbours.', 'Shrinking the left end past a "no".'),
      N(16, 'Returns the shortest enough time.', 'lo and hi met at the first time with at least t products.', 'lo holds that time.', 'Returning hi is the same value here.', 'Reading the answer of a binary search on the answer.'),
    ],
    complexity: { time: 'O(n log(min(k) · t))', space: 'O(1)', reason: 'The search range has min(k) · t times, so it takes about log₂ of that many passes, each summing over the n machines.' },
  },
  teaching: {
    statement: 'A factory has several machines. Machine i needs nums[i] seconds to make one product, and all machines work at the same time without pause. What is the shortest time after which the machines together have made at least t products?',
    inputFormat: 'nums: seconds per product for each machine (positive whole numbers). t: the number of products wanted.',
    outputFormat: 'One number: the shortest time in seconds.',
    intuition: 'Turn the question around: given a time T, it is easy to count the products (sum of ⌊T / k⌋). That count only grows with T, so the smallest T with count ≥ t can be found by binary search.',
    bruteForce: 'Tick the clock one second at a time and recount: O(n · T) where T, the answer, can reach 10^18.',
    optimal: 'Binary search T in [1, min(k) · t] with the counting test: O(n log(min(k) · t)) time, O(1) memory.',
    edgeCases: ['One machine → the answer is k · t.', 't = 1 → the fastest machine\'s time.', 'With t and k near 10^9 the upper bound min(k) · t reaches 10^18, so Java and C++ need 64-bit integers; the product sum can also overflow unless it stops once it reaches t.', 'Several machines with the same speed simply add up.'],
    mistakes: ['Using 32-bit integers for the bound or the product count.', 'Moving hi to mid - 1 after a successful test and skipping the answer.', 'Choosing an upper bound that is too small, such as t alone.'],
    hints: ['If you were told the time, could you quickly say how many products are done?', 'If T seconds are enough, are T + 1 seconds also enough?'],
    interview: 'State the monotone test, then binary search on the answer. Pick a safe upper bound, mention 64-bit overflow and stopping the sum early once it reaches t.',
  },
  examples: [
    { name: 'Three machines', raw: { nums: '2, 3, 5', t: '7' }, why: 'At 7 seconds only 6 products exist (3 + 2 + 1); at 8 seconds there are 7.' },
    { name: 'One machine', raw: { nums: '3', t: '4' }, why: 'A single machine needs k · t = 12 seconds.' },
    { name: 'One product', raw: { nums: '6, 4, 8', t: '1' }, why: 't = 1: the fastest machine finishes first, at 4 seconds.' },
    { name: 'Equal fast machines', raw: { nums: '1, 1, 1', t: '10' }, why: 'Three machines making one product a second reach 10 products at 4 seconds.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const hi = rand() < 0.5 ? 3 : 8;
    return { nums: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', '), t: S(randInt(rand, 1, 10)) };
  },
});
