import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly temperatures: number[];
}

const header = solveNote(
  'returns, for each day, how many days pass until a strictly warmer day (0 if none comes)',
  'temperatures',
  'A plain function is enough; one list of readings is the whole input.',
  'Answering "how long until the next bigger value" for every item of a sequence, such as waiting for a higher price.',
);

/** Independent check: walk right to left, jumping along the answers already found. */
function byJumps(t: ReadonlyArray<number>): number[] {
  const n = t.length;
  const ans: number[] = new Array<number>(n).fill(0);
  for (let i = n - 2; i >= 0; i--) {
    let j = i + 1;
    while (j < n && (t[j] ?? 0) <= (t[i] ?? 0)) {
      const step = ans[j] ?? 0;
      j = step === 0 ? n : j + step;
    }
    if (j < n) ans[i] = j - i;
  }
  return ans;
}

/** The readings as tokens, the stack (if any) and the answers known so far. */
function picture(v: Vars, input: In, finished: boolean, stackShown: boolean): Viz {
  const t = input.temperatures;
  const i = v['i'];
  const at = typeof i === 'number' && i >= 0 && i < t.length ? i : null;
  const wait = Array.isArray(v['wait']) ? (v['wait'] as unknown[]) : null;
  const output = t.map((_, k): string => {
    if (wait === null) return '';
    const w = wait[k];
    if (typeof w === 'number' && w > 0) return S(w);
    if (finished) return '0';
    if (!stackShown && at !== null && k < at) return '0';
    return '';
  });
  const stack = stackShown && Array.isArray(v['stack']) ? (v['stack'] as unknown[]).map((k): string => (typeof k === 'number' ? `day ${S(k)} (${S(t[k])})` : S(k))) : [];
  return { kind: 'stack', tokens: t.map((x) => S(x)), at, stack, output };
}

export const dailyTemperatures = problem<In, number[]>({
  id: 'daily-temperatures',
  title: 'Daily Temperatures',
  source: xCredit('x025', 'Daily Temperatures', [
    page('TakeUForward article: "Daily Temperatures"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/daily-temperatures'),
    doocs(739, 'Daily Temperatures'),
    leetcode('daily-temperatures', 739, 'Daily Temperatures'),
  ]),
  family: 'stack-queue',
  catalogueIds: ['x025'],
  fields: [{ name: 'temperatures', label: 'Daily temperatures', hint: 'Whole numbers from 30 to 100, separated by commas. 1 to 10 of them.' }],
  limits: '1–10 days, each reading 30–100. (The original allows up to 100,000 days with the same 30–100 readings; ten keeps every comparison visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['temperatures'], 'temperatures', { min: 1, max: 10, lo: 30, hi: 100 });
    if (!a.ok) return a;
    return { ok: true, input: { temperatures: a.input } };
  },
  oracle({ temperatures }) {
    return byJumps(temperatures);
  },
  format: (o) => o.join(', '),
  pic(v, input, line) {
    return picture(v, input, line === 12, false);
  },
  brute: {
    name: 'Look ahead from every day',
    idea: 'For each day, walk forward one day at a time until a strictly warmer reading turns up; the distance walked is the answer. If the walk reaches the end, the answer stays 0. Easy to trust, but a long cooling stretch makes every day walk far.',
    watch: ['n', 'wait', 'i', 'j'],
    listing: `function solve({ temperatures }) {
  const n = temperatures.length;
  const wait = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (temperatures[j] > temperatures[i]) {
        wait[i] = j - i;
        break;
      }
    }
  }
  return wait;
}`,
    pic(v, input, line) {
      return picture(v, input, line === 12, false);
    },
    notes: [
      header,
      N(2, 'Stores n, the number of days.', 'Both loops and the answer list are sized by it.', 'temperatures.length read once into a constant.', 'Reading the length in every loop test works the same way.', 'Bounding nested loops over one list.'),
      N(3, 'Creates wait, one 0 per day.', 'A day with no warmer day after it must answer 0, so 0 is the right default.', 'new Array(n).fill(0) makes n zeros.', 'Filling with -1 would need a second pass to turn misses into 0.', 'Preparing an answer slot for every position.'),
      N(4, 'Picks the day i whose wait is being found.', 'Every day needs its own answer.', 'i runs from the first day to the last.', 'Going right to left also works for the brute force; left to right reads naturally.', 'Outer loop of a look-ahead search.'),
      N(5, 'Walks forward to a later day j.', 'Only days after i can be the warmer day it waits for.', 'j starts at i + 1 and moves one day at a time.', 'Starting j at 0 would look at the past, which the question ignores.', 'Scanning ahead for the first match.'),
      N(6, 'Checks whether day j is strictly warmer than day i.', 'An equal reading is not warmer, so it does not end the wait.', 'A strict > between the two readings.', 'Using >= would stop at an equally warm day and give a wrong, shorter wait.', 'Testing the condition that ends a search.'),
      N(7, 'Records the wait for day i as j - i.', 'The first warmer day is j, so day i waits that many days.', 'The difference of the two indices, written into wait[i].', 'Storing j itself would answer "which day", not "how many days".', 'Turning a found position into a distance.'),
      N(8, 'Stops looking further ahead for day i.', 'Only the first warmer day counts; later ones are further away.', 'break leaves the inner loop at once.', 'Continuing would overwrite the answer with a larger, wrong distance.', 'Early exit after the first match.'),
      N(12, 'Returns the list of waits.', 'Every day has either a distance or the default 0.', 'wait holds one number per day, in day order.', 'Returning a fresh copy is unnecessary; nothing else uses wait.', 'Finishing a per-position answer list.'),
    ],
    complexity: { time: 'O(n^2)', space: 'O(n)', reason: 'A steadily cooling run makes each day scan every later day; the answer list holds n numbers.' },
  },
  optimal: {
    name: 'Monotonic stack of days still waiting',
    idea: 'Walk the days left to right and keep a stack of the days that have not yet seen a warmer day; their readings never increase from bottom to top. A new reading that is warmer than the top settles that day (its wait is the index gap), then the next top, and so on; afterwards the new day joins the stack to wait itself.',
    watch: ['n', 'wait', 'stack', 'top', 'i'],
    listing: `function solve({ temperatures }) {
  const n = temperatures.length;
  const wait = new Array(n).fill(0);
  const stack = [];
  let top = -1;
  for (let i = 0; i < n; i++) {
    while (stack.length > 0 && temperatures[stack[stack.length - 1]] < temperatures[i]) {
      top = stack.pop();
      wait[top] = i - top;
    }
    stack.push(i);
  }
  return wait;
}`,
    pic(v, input, line) {
      return picture(v, input, line === 13, true);
    },
    notes: [
      header,
      N(2, 'Stores n, the number of days.', 'The loop and the answer list are sized by it.', 'temperatures.length read once into a constant.', 'Reading the length in the loop test works the same way.', 'Bounding a single pass over a list.'),
      N(3, 'Creates wait, one 0 per day.', 'Days still on the stack at the end never met a warmer day and must answer 0.', 'new Array(n).fill(0) makes n zeros.', 'Writing the zeros at the end by emptying the stack would be an extra loop.', 'Preparing an answer slot for every position.'),
      N(4, 'Creates the stack of waiting days.', 'It holds the indices of days whose warmer day has not appeared yet.', 'A plain array used with push and pop at its end.', 'Storing readings instead of indices would lose the positions needed for the gap.', 'Starting a monotonic stack.'),
      N(5, 'Declares top, the day just taken off the stack.', 'Declaring it outside the loops keeps it visible in every step.', 'Starts at -1, meaning no day has been settled yet.', 'A const inside the while loop would work but vanish between steps.', 'Holding the element just popped.'),
      N(6, 'Takes the next day i, left to right.', 'Each day may settle earlier days and then waits itself.', 'i runs over every index once.', 'Scanning right to left with a stack of candidates also works; this order settles days as answers appear.', 'The single pass of a monotonic-stack scan.'),
      N(7, 'Keeps popping while the top day is colder than today.', 'Today is the first warmer day for every such waiting day.', 'Checks the stack is not empty, then compares the top day\'s reading with today\'s.', 'Using <= would also settle equally warm days, which are not warmer.', 'Resolving all elements a new value beats.'),
      N(8, 'Takes the coldest waiting day off the stack into top.', 'Its warmer day has just arrived, so it no longer waits.', 'stack.pop() removes and returns the last index pushed.', 'Peeking without popping would settle the same day again and loop forever.', 'Removing a resolved element from a stack.'),
      N(9, 'Writes the wait for day top as i - top.', 'Day i is the first warmer day after it, so this gap is its answer.', 'The difference of the two indices, stored in wait[top].', 'Storing i itself would answer "which day" rather than "how many days".', 'Turning a match into a distance.'),
      N(11, 'Pushes today onto the stack to wait.', 'Today has not seen a warmer day yet; a later day may settle it.', 'stack.push(i) puts its index on top, which is now the stack\'s coldest day or equal.', 'Pushing before the while loop would compare today with itself.', 'Adding the current element after resolving.'),
      N(13, 'Returns the list of waits.', 'Settled days hold their gap; days left on the stack keep 0.', 'wait holds one number per day, in day order.', 'Clearing the stack first is not needed; its days already read 0.', 'Finishing a per-position answer list.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every day is pushed once and popped at most once, so the inner loop runs at most n times in total; the stack and answers hold up to n numbers.' },
  },
  teaching: {
    statement: 'You have one temperature reading per day, in order. For every day, report how many days you would wait after it to get a strictly warmer reading. If no later day is warmer, report 0 for that day.',
    inputFormat: 'temperatures: a list of whole numbers (one reading per day, earliest first).',
    outputFormat: 'A list of whole numbers, one per day: days until the next strictly warmer reading, or 0.',
    intuition: 'A day keeps waiting until something warmer shows up. If you remember the days still waiting, a warm day can settle many of them at once, and the coldest waiting days are always the most recent ones, so a stack keeps them in the right order.',
    bruteForce: 'From each day, scan forward until a warmer reading appears: O(n^2) time when the readings keep falling, O(n) for the answer list.',
    optimal: 'One left-to-right pass with a stack of waiting days; each new reading pops and settles every colder day on top, then is pushed. O(n) time, O(n) space.',
    edgeCases: ['A single day: nothing comes after it, so the answer is 0.', 'Equal readings are not warmer: a day followed only by equal days answers 0.', 'A steadily falling list: every answer is 0 and the stack ends holding every day.', 'Up to 100,000 days in the original: the quadratic scan is too slow there.'],
    mistakes: ['Treating an equal reading as warmer (>= instead of >).', 'Storing readings on the stack instead of indices, so the gap cannot be computed.', 'Forgetting that days left on the stack at the end must answer 0.'],
    hints: ['Which days are still waiting when you read a new day? In what order are their readings?', 'When a warm day arrives, which waiting days does it settle, and can it settle more than one?'],
    interview: 'Name it as "next greater element, reported as a distance". Give the O(n^2) scan, then the monotonic stack with the amortised argument: each index is pushed and popped at most once.',
  },
  examples: [
    { name: 'Mixed week', raw: { temperatures: '41, 38, 39, 36, 45, 43, 50' }, why: 'Day 1 (38) is settled by day 2 (39); the 45 on day 4 settles three waiting days at once; the 50 on the last day settles 45 and 43. The last day answers 0.' },
    { name: 'One day', raw: { temperatures: '70' }, why: 'The smallest input: no later day exists, so the only answer is 0.' },
    { name: 'Always cooler', raw: { temperatures: '95, 80, 80, 62, 31' }, why: 'No day is ever followed by a warmer one, including the equal 80s, so every answer is 0 and nothing is popped.' },
    { name: 'Ties then a rise', raw: { temperatures: '55, 55, 55, 60' }, why: 'Equal readings do not settle each other; the 60 settles all three with waits 3, 2 and 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.4 ? 34 : 100;
    const t: number[] = Array.from({ length: n }, (): number => randInt(rand, 30, hi));
    return { temperatures: t.join(', ') };
  },
});
