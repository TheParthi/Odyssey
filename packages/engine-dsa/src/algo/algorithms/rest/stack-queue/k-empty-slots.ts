import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly flowers: number[];
  readonly k: number;
}

const MAX_N = 10;

/** Marks for 1-based slot numbers drawn in 0-based cells. */
function slotMarks(v: Readonly<Record<string, unknown>>, names: ReadonlyArray<string>, n: number): Record<string, number> {
  const marks: Record<string, number> = {};
  for (const name of names) {
    const p = v[name];
    if (typeof p === 'number' && p >= 1 && p <= n) marks[name] = p - 1;
  }
  return marks;
}

const header = solveNote(
  'returns the first day on which two open flowers have exactly k closed slots between them, or -1',
  'flowers (flowers[d - 1] is the slot that opens on day d) and k',
  'A plain function is enough: the work is a scan, with no state kept between calls.',
  'Questions about gaps between events placed on a line over time.',
);

export const kEmptySlots = problem<In, number>({
  id: 'k-empty-slots',
  title: 'K Empty Slots',
  source: restCredit(520, 'K Empty Slots', [tufPage('k-empty-slots', 'K Empty Slots'), doocs(683, 'K Empty Slots'), leetcode('k-empty-slots', 683, 'K Empty Slots')]),
  family: 'stack-queue',
  catalogueIds: ['t0520'],
  fields: [
    { name: 'flowers', label: 'Slot opening each day', hint: `The numbers 1 to n in any order, each once, separated by commas: the d-th number is the slot that opens on day d. n from 1 to ${S(MAX_N)}.` },
    { name: 'k', label: 'Closed slots between, k', hint: `A whole number from 0 to ${S(MAX_N)}.` },
  ],
  limits: `n from 1 to ${S(MAX_N)}, flowers a permutation of 1..n; k from 0 to ${S(MAX_N)}. (The original allows n up to 2·10⁴ and k up to 2·10⁴.)`,
  parse(raw): Parsed<In> {
    const f = intList(raw['flowers'], 'flowers', { min: 1, max: MAX_N, lo: 1, hi: MAX_N });
    if (!f.ok) return f;
    const n = f.input.length;
    const seen = new Set<number>();
    for (const x of f.input) {
      if (x > n) return err('flowers', `Slot ${S(x)} does not exist: with ${S(n)} days the slots are 1 to ${S(n)}.`);
      if (seen.has(x)) return err('flowers', `Slot ${S(x)} appears twice; each slot opens exactly once.`);
      seen.add(x);
    }
    const k = intValue(raw['k'], 'k', 0, MAX_N);
    if (!k.ok) return k;
    return { ok: true, input: { flowers: f.input, k: k.input } };
  },
  oracle({ flowers, k }) {
    const open: number[] = [];
    for (const [d, x] of flowers.entries()) {
      open.push(x);
      const sorted = [...open].sort((a, b) => a - b);
      for (let p = 1; p < sorted.length; p++) {
        if ((sorted[p] ?? 0) - (sorted[p - 1] ?? 0) === k + 1) return d + 1;
      }
    }
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const n = input.flowers.length;
    const days = Array.isArray(v['days']) ? (v['days'] as unknown[]).slice(1).map((x) => (typeof x === 'number' ? x : 0)) : Array.from({ length: n }, () => 0);
    const marks = slotMarks(v, ['left', 'i', 'right'], n);
    const left = v['left'];
    const right = v['right'];
    const range: readonly [number, number] | null = typeof left === 'number' && typeof right === 'number' && right <= n ? [left - 1, right - 1] : null;
    return arrayViz(days, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Open day by day, check the new flower\'s two partners',
    idea: 'Open the slots in day order. The pattern can only appear on the day one of its two end flowers opens, so after opening slot x look at slots x - k - 1 and x + k + 1: if one is open and every slot strictly between is closed, today is the answer. Each check walks k slots: O(n·k).',
    watch: ['n', 'on', 'day', 'x', 'y', 'clear', 'j'],
    pic(v, input) {
      const n = input.flowers.length;
      const on = Array.isArray(v['on']) ? (v['on'] as unknown[]) : [];
      const dayOf = new Map(input.flowers.map((x, d) => [x, d + 1] as const));
      const values = Array.from({ length: n }, (_, p) => (on[p + 1] === true ? (dayOf.get(p + 1) ?? 0) : 0));
      const marks = slotMarks(v, ['x', 'y', 'j'], n);
      const settled = values.flatMap((d, p) => (d > 0 ? [p] : []));
      return arrayViz(values, { marks, highlight: Object.values(marks), settled });
    },
    listing: `function solve({ flowers, k }) {
  const n = flowers.length;
  const on = new Array(n + 2).fill(false);
  let x = 0;
  let clear = true;
  let j = 0;
  for (let day = 1; day <= n; day++) {
    x = flowers[day - 1];
    on[x] = true;
    for (const y of [x - k - 1, x + k + 1]) {
      if (y >= 1 && y <= n && on[y]) {
        clear = true;
        for (j = Math.min(x, y) + 1; j < Math.max(x, y); j++) {
          if (on[j]) {
            clear = false;
          }
        }
        if (clear) {
          return day;
        }
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the number of slots and days, n.', 'Slots are numbered 1 to n and one opens per day.', 'flowers has one entry per day.', 'Reading flowers.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes on, an open/closed flag per slot, all closed.', 'The check needs to know which slots are open so far.', 'Indexes 1 to n are used; the two extra cells keep x + k + 1 checks simple.', 'A Set of open slots works too, with the same lookups.', 'A boolean array as a membership table.'),
      N(4, 'Declares x, the slot opening today, before the loop.', 'Declaring it outside keeps its value visible on every step.', 'Set at the top of each day.', 'A const inside the loop is the usual style.', 'A per-round variable.'),
      N(5, 'Declares clear, "every slot between is closed".', 'Each candidate pair needs this answer.', 'Reset to true before each check.', 'A helper function returning a boolean would also work.', 'A flag computed by a scan.'),
      N(6, 'Declares j, the index of the scan between two slots.', 'Declaring it outside keeps it visible on every step.', 'The inner for loop reuses it.', 'A for (let j …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(7, 'Goes through the days in order, day = 1, 2, …', 'The first day the pattern appears is wanted, so days are tried in order.', 'day runs from 1 to n.', 'Binary searching on the day would need a full rebuild per guess.', 'Replaying events in time order.'),
      N(8, 'Reads x, the slot that opens today.', 'Only pairs that include today\'s flower can be new.', 'flowers is 0-indexed while days start at 1, hence day - 1.', 'Storing days 0-based would change the answer by one.', 'Reading the next event.'),
      N(9, 'Marks slot x as open.', 'Later checks must see this flower.', 'Sets on[x] to true.', 'Opening it after the check would miss nothing here, but would be confusing.', 'Updating the state before checking it.'),
      N(10, 'Tries the two possible partners y: k + 1 slots to the left and to the right.', 'Exactly k slots between means the other flower is k + 1 away.', 'A two-element array lists both candidates.', 'Writing the check twice, once per side, repeats the code.', 'Checking a fixed offset on both sides.'),
      N(11, 'Checks that y is a real slot and already open.', 'A pair needs both flowers open; slots outside 1..n do not exist.', 'Range test first, then the flag.', 'Skipping the range test reads outside the array for the left side.', 'Guarding an array lookup.'),
      N(12, 'Assumes the slots between are closed until one is found open.', 'The scan below only has to find a counter-example.', 'clear becomes true.', 'Counting closed slots and comparing with k also works.', 'Starting an "all" check as true.'),
      N(13, 'Walks j over every slot strictly between x and y.', 'All k of them must be closed.', 'From the smaller slot + 1 up to the larger slot - 1.', 'Prefix counts of open slots would answer this in O(1), but need updating.', 'Scanning a range between two points.'),
      N(14, 'Checks whether slot j is open.', 'One open slot between them spoils the pair.', 'Reads the open flag of slot j.', 'Breaking out at the first open slot would save steps.', 'Testing a range element.'),
      N(15, 'Records that the gap is not clear.', 'This pair does not count.', 'clear becomes false.', 'Returning early from a helper function would end the scan at once.', 'Falsifying an "all" check.'),
      N(18, 'Checks whether all slots between were closed.', 'Then x and y have exactly k closed slots between them.', 'Reads the flag left by the scan.', 'Checking inside the scan would need a count instead.', 'Acting on the result of a scan.'),
      N(19, 'Returns today: the first day the pattern exists.', 'Earlier days were checked and had no such pair.', 'Ends the whole search.', 'Collecting all such days and taking the minimum does extra work.', 'Early exit at the first success.'),
      N(24, 'Returns -1: no day ever has such a pair.', 'Every day was tried.', 'Reached only when no return fired.', 'Returning 0 would be confused with a real day.', 'The "not found" answer.'),
    ],
    complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n days checks two partners, and each check may walk the k slots between them. The flags take O(n).' },
  },
  optimal: {
    name: 'Day-of-slot array and a jumping window',
    idea: 'Turn the input around: days[p] = the day slot p opens. A pair of slots (left, right = left + k + 1) works on day max(days[left], days[right]) exactly when every slot between opens later than both ends. Scan the slots between from left; the first one that opens earlier spoils this window and every window starting before it, so jump left to it. Each slot is passed once: O(n).',
    watch: ['n', 'days', 'd', 'best', 'left', 'right', 'i'],
    listing: `function solve({ flowers, k }) {
  const n = flowers.length;
  const days = new Array(n + 1).fill(0);
  let d = 1;
  for (d = 1; d <= n; d++) {
    days[flowers[d - 1]] = d;
  }
  let best = Infinity;
  let left = 1;
  let right = k + 2;
  let i = 2;
  while (right <= n) {
    if (i === right) {
      best = Math.min(best, Math.max(days[left], days[right]));
      left = right;
      right = left + k + 1;
      i = left + 1;
    } else if (days[i] < Math.max(days[left], days[right])) {
      left = i;
      right = left + k + 1;
      i = left + 1;
    } else {
      i++;
    }
  }
  return best === Infinity ? -1 : best;
}`,
    notes: [
      header,
      N(2, 'Stores the number of slots, n.', 'The window\'s right end must stay at or below n.', 'flowers has one entry per day and per slot.', 'Reading flowers.length each time works but repeats itself.', 'Naming the input size once.'),
      N(3, 'Makes days, the opening day of each slot (index 0 unused).', 'The window test compares opening days of slots, so a slot-to-day table is needed.', 'Indexes 1 to n, filled by the loop below.', 'Searching flowers for each slot would cost O(n) per lookup.', 'Inverting a permutation.'),
      N(4, 'Declares d, the day counter for the inversion loop.', 'Declaring it outside keeps it visible on every step.', 'Starts at 1, the first day.', 'A for (let d …) scoped to the loop is the usual style.', 'A shared loop index.'),
      N(5, 'Goes through the days d = 1 to n.', 'Every day opens exactly one slot, which gets that day stored.', 'd counts from 1 because days are numbered from 1.', 'flowers.forEach would do the same with an index callback.', 'Filling an inverse table.'),
      N(6, 'Stores d as the opening day of slot flowers[d - 1].', 'Now days[p] answers "when does slot p open?" in O(1).', 'The slot number becomes the index; the day becomes the value.', 'A Map would work, but slot numbers are already small integers.', 'Inverting a permutation.'),
      N(8, 'Starts best at Infinity, meaning no valid pair yet.', 'Any valid window\'s day is smaller, so the first one replaces it.', 'Converted to -1 at the end if nothing was found.', 'Starting at n + 1 would also work as a "too big" value.', 'A running minimum with a sentinel.'),
      N(9, 'Puts the window\'s left end on slot 1.', 'Windows are tried from the left edge of the row.', 'left is a slot number, 1-based.', 'Starting from the right edge works symmetrically.', 'Opening a fixed-width window.'),
      N(10, 'Puts the right end k + 1 slots further, at k + 2.', 'Exactly k slots lie strictly between left and right.', 'right = left + k + 1.', 'Storing the width and computing right each time adds work.', 'A window of fixed width.'),
      N(11, 'Starts i on the first slot inside the window.', 'Each inner slot must open later than both ends.', 'i = left + 1; when k = 0 it is already equal to right.', 'Checking all inner slots at once with a range-minimum table costs more memory.', 'Scanning the inside of a window.'),
      N(12, 'Keeps going while the window fits inside the row.', 'A right end past slot n means no more windows.', 'The test is right <= n, checked before every pass.', 'Looping over every left from 1 to n - k - 1 and rescanning is O(n·k).', 'The main loop of a sliding-window scan.'),
      N(13, 'Checks whether i has reached the right end.', 'Then every inner slot opened later than both ends: the window is valid.', 'A plain comparison: i === right.', 'Counting checked slots and comparing with k is the same test.', 'Detecting a fully checked window.'),
      N(14, 'Keeps the earlier of best and this window\'s day.', 'The window becomes true on the day its later end opens.', 'Math.max of the two end days, then Math.min with best.', 'Returning at once is wrong: a window further right may come true earlier.', 'Updating a running minimum.'),
      N(15, 'Starts the next window at the old right end.', 'Windows starting between old left and right contain old right inside, and it opens before their ends.', 'left jumps to right.', 'Sliding left by one would re-check slots already known to fail.', 'Jumping a window past a known blocker.'),
      N(16, 'Sets the new right end k + 1 slots after left.', 'The width is fixed by k.', 'right = left + k + 1.', 'Keeping width in a variable would also work.', 'Repositioning a fixed-width window.'),
      N(17, 'Restarts i on the first inner slot of the new window.', 'The new window has new inner slots to check.', 'i is set to left + 1.', 'Continuing i from where it was would skip nothing but mixes windows up.', 'Restarting the inner scan.'),
      N(18, 'Checks whether slot i opens before one of the ends.', 'Then the window is spoiled, and so is every window starting between left and i.', 'Compares days[i] with the later of the two end days.', 'Comparing with only one end would miss the other end opening late.', 'Finding a blocker inside a window.'),
      N(19, 'Moves the left end to the blocking slot i.', 'Every window starting between old left and i contains i inside, and i opened before those starts.', 'left takes the value of i.', 'Moving left by one keeps the same O(n) bound only if the scan resumes, which is harder to follow.', 'Jumping a window to a blocker.'),
      N(20, 'Sets the right end k + 1 slots after the new left.', 'The width stays fixed.', 'right = left + k + 1.', 'Computing right lazily in the loop test is less clear.', 'Repositioning a fixed-width window.'),
      N(21, 'Restarts i on the first inner slot of the new window.', 'Slots between the new left and right must be checked again.', 'i is set to left + 1.', 'Resuming from the old i would skip some of them.', 'Restarting the inner scan.'),
      N(23, 'Moves i to the next inner slot.', 'Slot i opens after both ends, so it does not spoil the window.', 'i grows by one each time a slot passes.', 'Checking two slots at a time would only complicate the jump.', 'Advancing an inner scan.'),
      N(26, 'Returns the earliest valid day, or -1 if there was none.', 'best still holds Infinity when no window was valid.', 'A conditional expression turns Infinity into -1.', 'Using -1 as the start value would break Math.min.', 'Turning a sentinel into the "not found" answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Building days takes n steps. In the scan, i only moves right, and every jump sets left to a slot i already reached, so the slots are passed a constant number of times. The days table takes O(n).' },
  },
  teaching: {
    statement: 'A row has n flower slots, numbered 1 to n, all closed. Every day exactly one slot opens: on day d it is slot flowers[d - 1], and each slot opens once. Given k, find the earliest day on which there are two open slots with exactly k slots between them, all of those still closed. Return that day, or -1 if it never happens.',
    inputFormat: 'flowers: the numbers 1 to n in some order (the slot opening on each day). k: a whole number, 0 or more.',
    outputFormat: 'One whole number: the earliest qualifying day (1-based), or -1 if no day qualifies.',
    intuition: 'Think in slots, not days: days[p] is when slot p opens. A pair (p, p + k + 1) works when every slot between opens later than both ends, and it becomes true on the later end\'s day. A slot between that opens too early blocks every window around it, so the scan can jump to it.',
    bruteForce: 'Open slots day by day; after opening x, check slots x ± (k + 1) and scan the k slots between: O(n·k) time, O(n) memory.',
    optimal: 'Invert to days[slot], then slide a window of width k + 2 and jump left to any blocker: O(n) time, O(n) memory. (Ordered sets or a Fenwick tree give O(n log n).)',
    edgeCases: ['n = 1: there is no pair, so the answer is -1.', 'k = 0: two neighbouring slots both open is enough.', 'k + 2 > n: no window fits, so the answer is -1.', 'The pair may first appear at the right end of the row; the scan must not stop at the first valid window.'],
    mistakes: ['Returning the first valid window found while scanning slots; it is the earliest by position, not by day.', 'Forgetting that the window becomes true on the later of its two end days.', 'Mixing 0-based days with 1-based slots, which shifts the answer by one.'],
    hints: ['Can you rewrite the input so that you know, for each slot, the day it opens?', 'If a slot inside a window opens before one of its ends, which other windows does it ruin?'],
    interview: 'State the day-by-day check first, then invert to days[slot]. The jumping window gives O(n); mention the TreeSet (find neighbours of each new flower) and Fenwick-tree variants at O(n log n) as alternatives.',
  },
  examples: [
    { name: 'Two windows qualify; the later one wins earlier', raw: { flowers: '4, 1, 6, 3, 2, 5', k: '1' }, why: 'Slots 1 and 3 qualify on day 4, but slots 4 and 6 qualify on day 3, further right in the row. Answer 3.' },
    { name: 'Slots open from left to right', raw: { flowers: '1, 2, 3, 4', k: '1' }, why: 'Every candidate gap already has its middle slot open: the answer is -1.' },
    { name: 'k = 0 needs two neighbours', raw: { flowers: '3, 1, 2', k: '0' }, why: 'Neighbours first appear on day 3, when slot 2 joins 1 and 3.' },
    { name: 'A single slot', raw: { flowers: '1', k: '0' }, why: 'The smallest case: one flower can never form a pair, so -1.' },
    { name: 'Gap wider than the row', raw: { flowers: '2, 1, 3', k: '5' }, why: 'No two slots are 6 apart in a row of 3, so no window fits: -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_N);
    const flowers = Array.from({ length: n }, (_, p) => p + 1);
    for (let p = n - 1; p > 0; p--) {
      const q = randInt(rand, 0, p);
      const tmp = flowers[p] ?? 1;
      flowers[p] = flowers[q] ?? 1;
      flowers[q] = tmp;
    }
    const k = randInt(rand, 0, rand() < 0.7 ? 3 : MAX_N);
    return { flowers: flowers.join(', '), k: S(k) };
  },
});
