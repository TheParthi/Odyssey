import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly prices: number[];
}

const MAX = 12;

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.map((y) => (typeof y === 'number' ? y : 0)) : []);

/** Two rows: the prices, and f (cheapest total from fruit i onward when fruit i is bought). */
function picture(v: Vars, input: In, window: ReadonlyArray<number>): Viz {
  const n = input.prices.length;
  const f = nums(v['f']);
  const i = typeof v['i'] === 'number' && v['i'] >= 0 && v['i'] < n ? v['i'] : null;
  const fRow = Array.from({ length: n }, (_, k) => (i !== null && k >= i && f[k] !== undefined ? S(f[k]) : ''));
  const tones = [
    input.prices.map((_, k) => (i !== null && k === i ? ('on' as const) : ('plain' as const))),
    fRow.map((c, k) => (c === '' ? ('muted' as const) : k === i ? ('on' as const) : ('done' as const))),
  ];
  return gridViz([input.prices.map(S), fRow], {
    rowLabels: ['price', 'f (cost from here)'],
    colLabels: input.prices.map((_, k) => `fruit ${S(k + 1)}`),
    tones,
    current: i === null ? null : [1, i],
    deps: window.filter((k) => k >= 0 && k < n).map((k) => [1, k] as const),
    depsLabel: 'candidates for the next fruit to buy',
  });
}

const header = solveNote(
  'returns the fewest coins needed to end up with every fruit, when buying fruit number i also hands over the next i fruits for free',
  'prices (prices[0] is fruit number 1)',
  'A plain function with one array for the costs keeps the recurrence easy to follow line by line.',
  'Planning problems where one purchase covers a stretch that depends on where it is made, such as passes or bundles.',
);

const nNote = N(2, 'Stores the number of fruits in n.', 'n is used to see whether a purchase already reaches the last fruit.', 'prices.length is read once and kept in a constant.', 'Reading prices.length every time works too, but n reads better in the formulas.', 'Any loop that runs over an array from the back.');
const fNote = N(3, 'Makes f, one slot per fruit, all starting at 0.', 'f[i] will hold the cheapest total for fruits i to the end, given fruit i is bought.', 'new Array(n).fill(0) gives n zero slots to overwrite from right to left.', 'A recursive function with a memo would compute the same values top-down.', 'Bottom-up dynamic programming over suffixes of an array.');

export const minimumNumberOfCoinsForFruitsIi = problem<In, number>({
  id: 'minimum-number-of-coins-for-fruits-ii',
  title: 'Minimum Number of Coins for Fruits II',
  source: restCredit(780, 'Minimum Number of Coins for Fruits II', [
    tufPage('minimum-number-of-coins-for-fruits-ii', 'Minimum Number of Coins for Fruits II'),
    doocs(2969, 'Minimum Number of Coins for Fruits II'),
    leetcode('minimum-number-of-coins-for-fruits-ii', 2969, 'Minimum Number of Coins for Fruits II'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['t0780'],
  fields: [{ name: 'prices', label: 'Fruit prices', hint: `Whole numbers from 1 to 99, separated by commas, fruit 1 first. 1 to ${S(MAX)} of them.` }],
  limits: `1–${S(MAX)} fruits, each price 1–99. (The original allows up to 10⁵ fruits with prices up to 10⁵; twelve keep every window readable.)`,
  parse(raw): Parsed<In> {
    const p = intList(raw['prices'], 'prices', { min: 1, max: MAX, lo: 1, hi: 99 });
    if (!p.ok) return p;
    return { ok: true, input: { prices: p.input } };
  },
  oracle({ prices }) {
    const n = prices.length;
    let best = Number.MAX_SAFE_INTEGER;
    for (let mask = 1; mask < 1 << n; mask++) {
      const got = new Array<boolean>(n).fill(false);
      let cost = 0;
      for (let b = 0; b < n; b++) {
        if ((mask & (1 << b)) === 0) continue;
        cost += prices[b] ?? 0;
        for (let k = b; k <= Math.min(n - 1, 2 * b + 1); k++) got[k] = true;
      }
      if (got.every((x) => x)) best = Math.min(best, cost);
    }
    return best;
  },
  format: (o) => S(o),
  pic: (v, input) => picture(v, input, typeof v['j'] === 'number' ? [v['j']] : []),
  brute: {
    name: 'Suffix costs, scanning every next purchase',
    idea: 'Work from the last fruit back. If fruit i is bought, the next fruit that must be paid for is somewhere from i + 1 up to just past the free stretch. f[i] is its price plus the cheapest f in that range, found by checking every candidate: O(n²) in the worst case.',
    watch: ['n', 'f', 'i', 'best', 'j'],
    listing: `function solve({ prices }) {
  const n = prices.length;
  const f = new Array(n).fill(0);
  let i = 0;
  let j = 0;
  let best = 0;
  for (i = n - 1; i >= 0; i--) {
    if (2 * i + 2 >= n) {
      f[i] = prices[i];
      continue;
    }
    best = f[i + 1];
    for (j = i + 2; j <= 2 * i + 2; j++) {
      if (f[j] < best) {
        best = f[j];
      }
    }
    f[i] = prices[i] + best;
  }
  return f[0];
}`,
    notes: [
      header,
      nNote,
      fNote,
      N(4, 'Declares i, the fruit being priced, before the loop.', 'Declaring it outside lets the picture show i at every step.', 'let i = 0 is overwritten by the loop start straight away.', 'for (let i ...) is the usual form; this keeps the watch panel quiet.', 'Loops whose counter is watched from outside.'),
      N(5, 'Declares j, the candidate next purchase.', 'j scans the range of fruits that could be the next one paid for.', 'let j = 0 is a placeholder until the inner loop sets it.', 'A for (let j ...) form would hide j between passes.', 'Nested loops whose inner counter is displayed.'),
      N(6, 'Declares best, the cheapest f seen in the current range.', 'Each fruit needs the minimum over its candidates for the next purchase.', 'Starts at 0 and is reset for each fruit before use.', 'Math.min over a slice would hide the scan this approach is about.', 'Keeping a running minimum over a range.'),
      N(7, 'Walks the fruits from the last one back to the first.', 'f[i] depends only on f values to its right, so those must be ready first.', 'i starts at n - 1 and goes down by one to 0.', 'Going left to right would need f values that do not exist yet.', 'Suffix dynamic programming filled from the end.'),
      N(8, 'Checks whether buying fruit i already covers the rest.', 'Fruit i (number i + 1) brings i + 1 free fruits, reaching index 2i + 1; if that is the end, nothing else must be bought.', 'Index 2i + 2 would be the first fruit not covered; if it is n or more, none is left.', 'Clamping the range and taking a minimum over nothing would need a special value.', 'The base case of a jump-style recurrence.'),
      N(9, 'Sets f[i] to just the price of fruit i.', 'Every later fruit comes free with it, so its price is the whole cost.', 'A plain copy of prices[i].', 'Adding 0 from an empty range says the same thing less directly.', 'Filling base cases of a suffix table.'),
      N(10, 'Skips to the next fruit to the left.', 'This fruit is finished; the range scan below is not needed.', 'continue jumps to the loop update i--.', 'An else block around the rest would do the same with deeper nesting.', 'Leaving a loop pass early once its answer is known.'),
      N(12, 'Starts best at f[i + 1], the nearest candidate.', 'The very next fruit is always a possible next purchase, so the range is never empty.', 'Reads f at index i + 1, already filled.', 'Starting from Infinity would also work but prints poorly.', 'Seeding a running minimum with the first candidate.'),
      N(13, 'Tries every other candidate j for the next purchase.', 'Any fruit up to index 2i + 2 can be the next one paid for: paying for a free fruit is allowed.', 'j runs from i + 2 up to 2i + 2 inclusive.', 'A monotonic queue finds the same minimum without rescanning the range each time.', 'Taking a minimum over a sliding range of a table.'),
      N(14, 'Checks whether f[j] is cheaper than the best so far.', 'Only a cheaper continuation improves the plan for fruit i.', 'A single comparison against best.', 'Math.min in one line is equivalent but hides the decision.', 'Updating a running minimum.'),
      N(15, 'Records f[j] as the new cheapest continuation.', 'Buying fruit j next is now the best known plan after fruit i.', 'A plain assignment over the old best.', 'Storing j as well would let the plan itself be printed.', 'Keeping the best candidate found so far.'),
      N(18, 'Sets f[i] to the price of fruit i plus the best continuation.', 'Buying fruit i and then the cheapest next purchase is the cheapest way to finish from i.', 'prices[i] + best, stored in the table.', 'Recomputing this from scratch per call is what a memo-less recursion would do.', 'The transition of a suffix recurrence.'),
      N(20, 'Returns f[0], the cost when fruit 1 is bought.', 'Fruit 1 is never free, so it must be bought; f[0] is the cheapest total from there.', 'Reads the first slot of the table.', 'Returning Math.min(...f) would be wrong: later starts skip fruit 1.', 'Reading the answer of a suffix table at its start.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Fruit i scans about i candidates for the next purchase, so the scans add up to about n²/4; f takes one slot per fruit.' },
  },
  optimal: {
    name: 'Suffix costs with a monotonic queue',
    idea: 'The same recurrence, but the candidates for the next purchase form a window that slides left as i decreases. A queue of indices kept in increasing order of f gives the window minimum at its front: expired indices leave from the front, and a new index removes every index at the back that is no cheaper. Each index enters and leaves once, so the whole run is O(n).',
    watch: ['n', 'f', 'i', 'dq', 'head'],
    pic: (v, input) => {
      const dq = nums(v['dq']);
      const head = typeof v['head'] === 'number' ? v['head'] : 0;
      return picture(v, input, dq.slice(head));
    },
    listing: `function solve({ prices }) {
  const n = prices.length;
  const f = new Array(n).fill(0);
  const dq = [];
  let head = 0;
  let i = 0;
  for (i = n - 1; i >= 0; i--) {
    while (head < dq.length && dq[head] > 2 * i + 2) {
      head++;
    }
    if (2 * i + 2 >= n) {
      f[i] = prices[i];
    } else {
      f[i] = prices[i] + f[dq[head]];
    }
    while (dq.length > head && f[dq[dq.length - 1]] >= f[i]) {
      dq.pop();
    }
    dq.push(i);
  }
  return f[0];
}`,
    notes: [
      header,
      nNote,
      fNote,
      N(4, 'Makes dq, the queue of candidate indices for the next purchase.', 'Its live part holds indices whose f values increase from front to back, so the front is the window minimum.', 'A plain array: new indices are pushed at the back, old ones leave from the front or back.', 'A heap would also give the minimum, at O(log n) per step instead of O(1).', 'Sliding-window minimum or maximum problems.'),
      N(5, 'Sets head, the position of the queue front, to 0.', 'Moving head forward removes the front without shifting the whole array.', 'Entries before head are expired and ignored.', 'dq.shift() reads more simply but copies the array each time, which is not O(1).', 'Queues built on arrays where the front only moves forward.'),
      N(6, 'Declares i, the fruit being priced, before the loop.', 'Declaring it outside lets the picture show i at every step.', 'let i = 0 is overwritten by the loop start straight away.', 'for (let i ...) is the usual form; this keeps the watch panel quiet.', 'Loops whose counter is watched from outside.'),
      N(7, 'Walks the fruits from the last one back to the first.', 'f[i] needs f values to its right, and the window of candidates slides left with i.', 'i starts at n - 1 and goes down by one.', 'Left to right would need values not yet computed.', 'Suffix dynamic programming with a sliding window.'),
      N(8, 'Checks whether the front index has left the window.', 'Only indices up to 2i + 2 may be the next purchase for fruit i; anything further would leave a fruit uncovered.', 'Compares the front index with 2i + 2 while the queue is not empty.', 'Checking every entry would be slower; only the front can be the oldest and furthest.', 'Expiring old entries of a sliding window.'),
      N(9, 'Drops the expired front by moving head forward.', 'That index is too far right to be the next purchase for this fruit or any fruit further left.', 'head grows by one; the entry stays in the array but is ignored.', 'shift() would remove it physically at a higher cost.', 'Popping the front of an array-backed queue.'),
      N(11, 'Checks whether buying fruit i already covers the rest.', 'Index 2i + 2 is the first fruit not covered; if it is n or more, nothing else must be bought.', 'A comparison with n, no queue needed.', 'Leaving the window empty and testing for that would say the same thing less clearly.', 'The base case of a jump-style recurrence.'),
      N(12, 'Sets f[i] to just the price of fruit i.', 'All later fruits come free with it.', 'A plain copy of prices[i].', 'Adding 0 for an empty continuation is equivalent.', 'Filling base cases of a suffix table.'),
      N(14, 'Sets f[i] to its price plus the cheapest f in the window.', 'The front of the queue is the cheapest allowed next purchase.', 'Reads f at index dq[head]; the window is never empty here because i + 1 was just pushed.', 'Scanning the window each time is the brute force this replaces.', 'The transition of a recurrence that needs a window minimum.'),
      N(16, 'Checks whether the back index is no cheaper than f[i].', 'Index i stays in the window longer than anything to its right, so a back entry that costs as much or more can never be the minimum again.', 'Compares f at the last index with f[i] while the live queue is not empty.', 'Using > instead of >= keeps equal entries; harmless, just more of them.', 'Keeping a monotonic queue in order.'),
      N(17, 'Removes that dominated index from the back.', 'It is beaten by i for every future window, so it is useless.', 'pop takes the last entry off.', 'Leaving it in would break the increasing order the front relies on.', 'Pruning a monotonic queue.'),
      N(19, 'Adds i at the back of the queue.', 'i becomes a candidate next purchase for the fruits to its left.', 'push appends the index; the queue stays in increasing order of f.', 'Pushing the value instead of the index would lose when it expires.', 'Entering a new element into a sliding window.'),
      N(21, 'Returns f[0], the cost when fruit 1 is bought.', 'Fruit 1 is never free, so the plan starts by buying it.', 'Reads the first slot of the table.', 'Taking the minimum of all f would skip fruit 1 and be wrong.', 'Reading the answer of a suffix table at its start.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each index is pushed once and leaves the queue at most once, from the front or the back; f and the queue each take up to n slots.' },
  },
  teaching: {
    statement: 'A stall sells fruits in a row; prices[i] is the price of fruit number i + 1. When you pay for fruit number k, you may also take the next k fruits for free. Taking a fruit for free does not stop you from paying for it anyway, to claim its own free fruits. Return the fewest coins that get you every fruit.',
    inputFormat: 'prices: a list of positive whole numbers, fruit 1 first.',
    outputFormat: 'One whole number: the smallest total number of coins that ends with every fruit in hand.',
    intuition: 'Fruit 1 must be paid for. After paying for a fruit, the next paid fruit can be anywhere from the one right after it up to the first fruit its free stretch misses. So the cost from fruit i onward is its price plus the cheapest cost from any allowed next purchase, and those allowed ranges slide left as i moves left.',
    bruteForce: 'Fill f from the right; for each fruit scan its whole range of possible next purchases for the cheapest f. O(n²) time, O(n) memory.',
    optimal: 'Keep the range minimum in a monotonic queue of indices: expire from the front, drop no-cheaper entries from the back, read the minimum at the front. O(n) time, O(n) memory.',
    edgeCases: ['A single fruit: its price is the answer.', 'Two fruits: buying fruit 1 gives fruit 2 free, so only the first price counts.', 'A very cheap fruit far right can still be worth paying for, to cover what follows it.', 'With up to 10⁵ fruits the O(n²) scan is too slow, which is why the queue matters.'],
    mistakes: ['Treating fruit i as giving i free fruits with 0-based i: fruit at index i gives i + 1.', 'Letting the next purchase go past 2i + 2, which leaves a fruit uncovered.', 'Forgetting that a free fruit may still be bought; skipping that option misses cheaper plans.'],
    hints: ['Fruit 1 is always paid for. Where can the next paid fruit be?', 'As i moves left, the allowed range for the next purchase also moves left. Which structure keeps a sliding minimum?'],
    interview: 'Start by stating the recurrence on suffixes and its O(n²) cost, then notice that the windows slide monotonically and swap the inner scan for a monotonic deque. A heap with lazy deletion is an acceptable O(n log n) middle step if the deque does not come to mind.',
  },
  examples: [
    { name: 'Cheap fruit at the end', raw: { prices: '6, 4, 9, 7, 8, 5, 9, 1' }, why: 'The last fruit is so cheap it stays at the front of the queue until it leaves the window, showing an expiry.' },
    { name: 'Single fruit', raw: { prices: '13' }, why: 'The smallest input: one fruit, bought outright.' },
    { name: 'Paying for a free fruit pays off', raw: { prices: '3, 20, 2, 20, 20, 20, 20' }, why: 'Fruit 3 could come free by paying 20 for fruit 2, but paying 2 for fruit 3 directly is cheaper and covers fruits 4 to 6; fruit 7 is then bought on its own.' },
    { name: 'Rising prices', raw: { prices: '2, 3, 5, 8, 12, 17' }, why: 'Every later cost is larger, so new indices push older ones out from the back.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const hi = rand() < 0.5 ? 9 : 99;
    return { prices: Array.from({ length: n }, () => S(randInt(rand, 1, hi))).join(', ') };
  },
});
