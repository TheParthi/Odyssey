import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, doocs, gridViz, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly hens: number[];
  readonly grains: number[];
}

const MAX_HENS = 4;
const MAX_GRAINS = 6;
const MAX_POS = 20;

const header = solveNote(
  'returns the fewest seconds in which the hens, all moving at once, can between them reach every grain',
  'hens and grains (positions on a line)',
  'A plain function fits: two lists of positions go in, one number of seconds comes out.',
  'Dispatching several robots or vehicles along one corridor so that every pickup point is visited as soon as possible.',
);

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const numOr = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Three rows over the positions 0..max: where the hens stand, where the grains lie, how far the current hen reaches. */
function picture(v: Vars, input: In): Viz {
  const hens = input.hens.slice().sort((a, b) => a - b);
  const grains = input.grains.slice().sort((a, b) => a - b);
  const width = Math.max(...hens, ...grains) + 1;
  const h = numOr(v['h']);
  const g = grains[numOr(v['j']) ?? 0] ?? null;
  const j = numOr(v['j']) ?? 0;
  const reach = numOr(v['reach']);
  const count = (xs: number[], p: number): number => xs.filter((x) => x === p).length;
  const label = (c: number, ch: string): string => (c === 0 ? '' : c === 1 ? ch : `${ch}${S(c)}`);
  const henRow = Array.from({ length: width }, (_, p) => label(count(hens, p), 'H'));
  const grainRow = Array.from({ length: width }, (_, p) => label(count(grains, p), 'G'));
  const from = h === null ? null : g !== null && g < h ? g : h;
  const reachRow = Array.from({ length: width }, (_, p) => (h !== null && from !== null && reach !== null && p >= from && p <= reach ? '·' : ''));
  const eaten = (p: number): boolean => grains.some((x) => x === p) && grains.every((x, k) => x !== p || k < j);
  const tones: Tone[][] = [
    henRow.map((c, p): Tone => (p === h ? 'on' : c === '' ? 'plain' : 'muted')),
    grainRow.map((c, p): Tone => (c === '' ? 'plain' : eaten(p) ? 'done' : 'on')),
    reachRow.map((c): Tone => (c === '' ? 'plain' : 'on')),
  ];
  return gridViz([henRow, grainRow, reachRow], {
    rowLabels: ['hens', 'grains', 'reach'],
    colLabels: Array.from({ length: width }, (_, p) => S(p)),
    tones,
    current: h !== null && h < width ? [0, h] : null,
    depsLabel: 'covered by the current hen',
  });
}

/** Least time for one hen at h to visit every grain in the sorted block [a, b]. */
function blockCost(h: number, a: number, b: number): number {
  if (b <= h) return h - a;
  if (a >= h) return b - h;
  return Math.min(2 * (h - a) + (b - h), 2 * (b - h) + (h - a));
}

const canEatNotes = (at: number): LineNote[] => [
  N(at, 'Defines canEat(t): can the hens eat every grain within t seconds?', 'The answer is the smallest t for which this is yes, and the yes/no answer only flips once as t grows.', 'It walks the hens left to right, each one clearing the leftmost grains still left.', 'Trying every way of sharing grains between hens would be exponential.', 'The feasibility test behind "binary search on the answer".'),
  N(at + 1, 'Starts j at the first grain, none eaten yet.', 'j is the leftmost grain no hen has covered.', 'Grains are sorted, so all grains before j are eaten.', 'A set of eaten grains would cost more and give nothing extra.', 'A pointer into a sorted list in a greedy sweep.'),
  N(at + 2, 'Declares reach, the farthest point the current hen can cover.', 'Each hen sets it; declaring it once keeps it visible for the whole sweep.', 'It starts at 0 and is overwritten for every hen.', 'Declaring it inside the loop works too, but then it disappears between hens.', 'A per-item result kept in one variable.'),
  N(at + 3, 'Declares d, how far left the current hen must walk first.', 'It is set only for hens with a grain on their left; declaring it once keeps it visible.', 'It starts at 0 and is overwritten when needed.', 'A const inside the if block would vanish after it.', 'A per-item result kept in one variable.'),
  N(at + 4, 'Takes the hens one by one, from left to right.', 'The leftmost uneaten grain is best served by the leftmost hen that can still reach it.', 'for…of over the sorted hens.', 'Taking hens in any other order could leave a left grain stranded.', 'A greedy sweep over sorted workers.'),
  N(at + 5, 'Checks whether every grain is already eaten.', 'The hens that are left have nothing to do.', 'j has reached the number of grains.', 'Letting the loop run on gives the same answer, a little slower.', 'Stopping a sweep once the work is done.'),
  N(at + 6, 'Answers yes: t seconds are enough.', 'No grain is left uneaten, so the rest of the hens can stay put.', 'Returns true straight away.', 'A flag set here and checked after the loop does the same with more lines.', 'Early success exit.'),
  N(at + 8, 'Sets reach for a hen that only walks right.', 'If no grain lies to its left, the hen simply walks right for t seconds.', 'reach = h + t: walking right the whole time.', 'Walking left first is only worth it when a grain is there.', 'The default coverage of a worker.'),
  N(at + 9, 'Checks whether the leftmost uneaten grain lies left of the hen.', 'Then the hen must go left as well as right, which costs extra time; no hen further right could do it faster.', 'grains[j] < h compares two positions.', 'Using <= would treat a grain under the hen as "left", harmless but pointless.', 'Choosing between two movement cases.'),
  N(at + 10, 'Measures d, how far left the hen must walk.', 'The trip left decides how much time is left for the right side.', 'd = h - grains[j], a positive number of steps.', 'Math.abs is not needed: the grain is left of h here.', 'The cost of the forced part of the trip.'),
  N(at + 11, 'Checks whether that grain is farther than t.', 'If this hen cannot reach it, no hen further right can, so t is too small.', 'd > t compares the distance with the time.', 'Asking the next hen instead would only be farther away.', 'Proving infeasibility in a greedy test.'),
  N(at + 12, 'Answers no: t seconds are not enough.', 'The leftmost uneaten grain can never be eaten in time.', 'Returns false straight away.', 'Continuing the sweep would waste time on a lost case.', 'Early failure exit.'),
  N(at + 14, 'Sets reach to the better of the two routes: left first then right, or right first then back left.', 'Left first leaves t - 2d steps to the right; right first then left allows floor((t - d) / 2) steps right.', 'Math.max of the two right ends.', 'Always going left first is wrong when the left grain is very close to t.', 'Covering both sides of a point with one round trip.'),
  N(at + 16, 'Keeps eating while the next grain is within reach.', 'Everything from the leftmost uneaten grain up to reach is covered by this hen.', 'j moves forward while grains[j] <= reach.', 'Binary searching for the first grain past reach would be O(log m) per hen.', 'Advancing a pointer over a covered block.'),
  N(at + 17, 'Moves j past an eaten grain.', 'That grain is now covered by the current hen.', 'j grows by one with j++.', 'Removing grains from the array would cost O(m) each.', 'Advancing a pointer in a two-pointer sweep.'),
  N(at + 20, 'Answers whether every grain was covered.', 'All hens have been used; grains may still be left over.', 'Compares j with the number of grains.', 'Returning j would tell how many were eaten instead.', 'The final verdict of a feasibility test.'),
];

const CAN_EAT = `  function canEat(t) {
    let j = 0;
    let reach = 0;
    let d = 0;
    for (const h of hens) {
      if (j === grains.length) {
        return true;
      }
      reach = h + t;
      if (grains[j] < h) {
        d = h - grains[j];
        if (d > t) {
          return false;
        }
        reach = Math.max(h + t - 2 * d, h + Math.floor((t - d) / 2));
      }
      while (j < grains.length && grains[j] <= reach) {
        j++;
      }
    }
    return j === grains.length;
  }
}`;

const sortNotes = [
  N(2, 'Sorts the hens by position.', 'The greedy test walks hens from left to right.', 'sort with a - b orders numbers by value.', 'The default sort compares as text and would put 10 before 9.', 'Preparing data for a sweep.'),
  N(3, 'Sorts the grains by position.', 'Then the uneaten grains are always a suffix, tracked by one pointer.', 'Same numeric sort.', 'Without sorting, finding the leftmost uneaten grain costs a scan each time.', 'Preparing data for a two-pointer sweep.'),
];

export const minimumTimeToEatAllGrains = problem<In, number>({
  id: 'minimum-time-to-eat-all-grains',
  title: 'Minimum Time To Eat All Grains',
  source: restCredit(684, 'Minimum Time To Eat All Grains', [
    tufPage('minimum-time-to-eat-all-grains', 'Minimum Time To Eat All Grains'),
    doocs(2604, 'Minimum Time to Eat All Grains'),
    leetcode('minimum-time-to-eat-all-grains', 2604, 'Minimum Time to Eat All Grains'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0684'],
  fields: [
    { name: 'hens', label: 'Hen positions', hint: '1 to 4 whole numbers from 0 to 20, separated by commas.' },
    { name: 'grains', label: 'Grain positions', hint: '1 to 6 whole numbers from 0 to 20, separated by commas.' },
  ],
  limits: '1–4 hens and 1–6 grains, positions 0–20. (The original allows 20,000 of each at positions up to 10^9; small positions keep the line drawable.)',
  parse(raw): Parsed<In> {
    const h = intList(raw['hens'], 'hens', { min: 1, max: MAX_HENS, lo: 0, hi: MAX_POS });
    if (!h.ok) return h;
    const g = intList(raw['grains'], 'grains', { min: 1, max: MAX_GRAINS, lo: 0, hi: MAX_POS });
    if (!g.ok) return g;
    return { ok: true, input: { hens: h.input, grains: g.input } };
  },
  oracle({ hens, grains }) {
    const hs = hens.slice().sort((a, b) => a - b);
    const gs = grains.slice().sort((a, b) => a - b);
    const m = gs.length;
    let best: number[] = Array.from({ length: m + 1 }, (_, j) => (j === 0 ? 0 : Infinity));
    for (const h of hs) {
      const next = best.slice();
      for (let j = 1; j <= m; j++) {
        for (let i = 0; i < j; i++) {
          const a = gs[i] ?? 0;
          const b = gs[j - 1] ?? 0;
          next[j] = Math.min(next[j] ?? Infinity, Math.max(best[i] ?? Infinity, blockCost(h, a, b)));
        }
      }
      best = next;
    }
    return best[m] ?? -1;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Try every time from 0 upward',
    idea: 'Ask "can the hens finish in t seconds?" for t = 0, 1, 2, … and stop at the first yes. Each question is answered by a greedy sweep: hens from left to right, each clearing the leftmost grains it can reach. Correct, but the answer can be as large as the distance between the far ends, so this may ask up to about 10^9 questions.',
    watch: ['t', 'ok', 'j', 'h', 'd', 'reach'],
    listing: `function solve({ hens, grains }) {
  hens.sort((a, b) => a - b);
  grains.sort((a, b) => a - b);
  let t = 0;
  let ok = false;
  while (true) {
    ok = canEat(t);
    if (ok) {
      return t;
    }
    t++;
  }
${CAN_EAT}`,
    notes: [
      header,
      ...sortNotes,
      N(4, 'Starts with t = 0 seconds.', 'If every grain sits under a hen, no time is needed at all.', 'The smallest possible answer is tried first.', 'Starting higher could skip the true answer.', 'The start of a linear search over answers.'),
      N(5, 'Declares ok, the answer of the latest test.', 'It holds whether the current t is enough, so the if below can read it.', 'It starts false and is overwritten on every pass.', 'Declaring it inside the loop works but hides it between passes.', 'Keeping the result of a costly call for a later test.'),
      N(6, 'Keeps asking until some t works.', 'Some t always works: one hen can walk to every grain eventually.', 'An endless loop left by the return inside.', 'A for loop with an upper bound would also do.', 'Searching for the first value that passes a test.'),
      N(7, 'Asks whether t seconds are enough and stores the answer in ok.', 'The test is the expensive part; storing it keeps the if free of side effects.', 'canEat(t) runs the greedy sweep.', 'Calling canEat inside the if would run it a second time for the record.', 'Running a feasibility test.'),
      N(8, 'Checks the answer.', 'The first t that works is the smallest, so it is the answer.', 'ok is true or false.', 'Checking ok === true is the same here.', 'Acting on a feasibility test.'),
      N(9, 'Returns t, the first time that works.', 'All smaller times were tried and failed.', 'Ends solve with t.', 'Keeping a "best" variable is unnecessary when going upward.', 'The end of a linear search.'),
      N(11, 'Tries one second more.', 't was not enough.', 't grows by one with t++.', 'Doubling t would find a bound faster; that is a step toward binary search.', 'Advancing a linear search.'),
      ...canEatNotes(13),
    ],
    complexity: { time: 'O(n log n + m log m + T · (n + m))', space: 'O(log n + log m)', reason: 'Sorting both lists, then one O(n + m) sweep for each t up to the answer T, which may be as large as the positions.' },
  },
  optimal: {
    name: 'Binary search on the time',
    idea: 'If the hens can finish in t seconds they can also finish in t + 1, so "can finish in t" is false up to the answer and true from then on. Binary search t between 0 and a time that surely works (the first hen walking to the leftmost grain and then to the rightmost one), using the same greedy sweep as the test.',
    watch: ['lo', 'hi', 'mid', 'ok', 'j', 'h', 'd', 'reach'],
    listing: `function solve({ hens, grains }) {
  hens.sort((a, b) => a - b);
  grains.sort((a, b) => a - b);
  let lo = 0;
  let hi = Math.abs(hens[0] - grains[0]) + grains[grains.length - 1] - grains[0];
  let ok = false;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    ok = canEat(mid);
    if (ok) {
      hi = mid;
    } else {
      lo = mid + 1;
    }
  }
  return lo;
${CAN_EAT}`,
    notes: [
      header,
      ...sortNotes,
      N(4, 'Starts lo at 0 seconds, the smallest possible answer.', 'The answer is never negative and may be 0.', 'lo is the low end of the times still possible.', 'Starting at 1 would miss the case where every grain sits under a hen.', 'The low bound of a binary search on the answer.'),
      N(5, 'Sets hi to a time that always works.', 'The first hen can walk to the leftmost grain and then to the rightmost one, eating everything.', '|hens[0] - grains[0]| plus the span of the grains.', 'A huge constant like 2·10^9 works too, at a few more halvings.', 'A safe upper bound for a binary search on the answer.'),
      N(6, 'Declares ok, the answer of the latest test.', 'It holds whether mid seconds are enough, so the if below can read it.', 'It starts false and is overwritten on every pass.', 'Declaring it inside the loop works but hides it between passes.', 'Keeping the result of a costly call for a later test.'),
      N(7, 'Keeps halving while more than one time is possible.', 'When lo meets hi, that time is the smallest that works.', 'The range [lo, hi] shrinks every pass.', 'Testing every time from lo upward is the brute force.', 'The loop of a binary search on the answer.'),
      N(8, 'Picks the middle time, mid.', 'Testing the middle splits the possible answers in two.', 'Math.floor rounds down, so mid < hi.', 'Rounding up would need lo = mid and hi = mid - 1 instead.', 'The midpoint of a binary search.'),
      N(9, 'Asks whether mid seconds are enough and stores the answer in ok.', 'The test is the costly part; storing it keeps the if free of side effects.', 'canEat(mid) runs the greedy sweep.', 'Calling canEat inside the if would run it twice.', 'Running a feasibility test.'),
      N(10, 'Checks the answer.', 'It decides which half of the times can be thrown away.', 'ok is true or false.', 'There is no third case, so if/else is enough.', 'The decision of a binary search.'),
      N(11, 'Moves hi down to mid.', 'mid works, so the answer is mid or smaller.', 'hi = mid keeps mid as a candidate.', 'hi = mid - 1 would lose mid when it is the answer.', 'Shrinking from above in a "first true" search.'),
      N(13, 'Moves lo up past mid.', 'mid is not enough, and nothing smaller is either.', 'lo becomes mid + 1.', 'lo = mid would loop forever when hi = lo + 1.', 'Shrinking from below in a "first true" search.'),
      N(16, 'Returns lo, the fewest seconds that work.', 'lo and hi have met on the first time that passes.', 'lo equals hi here.', 'Returning mid would be wrong: it is only the last time tested.', 'The result of a binary search on the answer.'),
      ...canEatNotes(17),
    ],
    complexity: { time: 'O(n log n + m log m + (n + m) log U)', space: 'O(log n + log m)', reason: 'Sorting both lists, then O(log U) tests of O(n + m) each, where U is the starting upper bound; only the sort uses extra memory.' },
  },
  teaching: {
    statement: 'Hens and grains lie at whole-number positions on a straight line. Every second, each hen may move one step left or right, and all hens move at the same time. A hen eats a grain the moment it stands on it, takes no time to eat, and can eat any number of grains. Return the smallest number of seconds after which every grain has been eaten.',
    inputFormat: 'hens: the hens\' positions. grains: the grains\' positions. Both are lists of whole numbers; several may share a position.',
    outputFormat: 'One whole number: the fewest seconds needed to eat every grain.',
    intuition: 'Turn the question round: for a fixed time t, can the hens do it? Sorted, the leftmost hen should take care of the leftmost grains; it walks left to the first uneaten grain if it must, and covers as far right as the time allows. If t works, any larger t works too, so binary search finds the smallest t.',
    bruteForce: 'Test t = 0, 1, 2, … with the greedy sweep and stop at the first success: O(T · (n + m)) after sorting, where T is the answer.',
    optimal: 'Binary search t between 0 and a surely-enough bound, testing each mid with the greedy sweep: O(n log n + m log m + (n + m) log U) time.',
    edgeCases: ['One hen and one grain → the answer is just their distance.', 'Every grain under a hen → the answer is 0.', 'Grains on both sides of a hen → it must choose the cheaper of "left first" and "right first".', 'Positions up to 10^9 in the original: the bound and sums need 64-bit integers in languages that have fixed sizes.'],
    mistakes: ['Assuming a hen should always go left first: going right first and coming back can be cheaper.', 'Forgetting that one hen can eat many grains.', 'Sending the rightmost hens to the leftmost grains: in the greedy test the leftmost hen must handle the leftmost grain.', 'Putting the costly test call inside the if condition, so it runs twice.'],
    hints: ['If the hens can finish in 5 seconds, can they finish in 6? What does that let you search?', 'For a fixed time, which hen should eat the leftmost grain?', 'A hen at h with a grain d steps to its left: how far right can it still get in t seconds?'],
    interview: 'State the monotone property first ("feasible at t ⇒ feasible at t + 1"), then explain the greedy test and the two route shapes for a hen with grains on both sides. Mention the overflow risk with positions up to 10^9 and that sorting dominates unless the range is huge.',
  },
  examples: [
    { name: 'Hens on both sides', raw: { hens: '9, 3, 15', grains: '1, 5, 8, 12, 17' }, why: 'Each hen takes a block of grains. The hen at 3 must eat both 1 and 5, which takes 6 seconds, and that is the slowest block.' },
    { name: 'Turn round first', raw: { hens: '6', grains: '4, 10' }, why: 'One hen with grains 2 steps left and 4 steps right: left first costs 2 + 2 + 4 = 8, right first 4 + 4 + 2 = 10, so 8.' },
    { name: 'Out of reach for small t', raw: { hens: '20, 2', grains: '0, 14' }, why: 'The hen at 2 must walk left to 0; small times fail on the distance check, larger ones on the right grain. The answer is 6.' },
    { name: 'Already done', raw: { hens: '7, 7, 3', grains: '7' }, why: 'The only grain lies under a hen, so 0 seconds are enough and later hens have nothing left to do.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_HENS);
    const m = randInt(rand, 1, MAX_GRAINS);
    const top = rand() < 0.5 ? 10 : MAX_POS;
    const hens = Array.from({ length: n }, () => randInt(rand, 0, top));
    const grains = Array.from({ length: m }, () => randInt(rand, 0, top));
    return { hens: hens.join(', '), grains: grains.join(', ') };
  },
});
