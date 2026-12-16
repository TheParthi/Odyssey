import { err, intList, randInt } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly start: number[];
  readonly end: number[];
}

const listing = `function solve({ start, end }) {
  const order = start.map((_, i) => i);
  order.sort((a, b) => end[a] - end[b] || a - b);
  let count = 0, freeAfter = -Infinity;
  for (const i of order) {
    if (start[i] > freeAfter) {
      count++;
      freeAfter = end[i];
    }
  }
  return count;
}`;

const idList = (ids: ReadonlyArray<number>) => ids.map((i) => `#${String(i)}`).join(', ');

const brute: Approach<In, number> = {
  key: 'brute',
  name: 'Try every subset of meetings',
  idea: 'Look at every non-empty group of meetings, put each group in start order and check that every meeting starts after the one before it ends; keep the size of the largest group that passes. It is plainly correct, but there are 2ⁿ − 1 groups, so it only works for a handful of meetings.',
  listing: `function solve({ start, end }) {
  const n = start.length;
  let best = 0;
  for (let mask = 1; mask < 1 << n; mask++) {
    const picked = start.map((_, i) => i).filter((i) => (mask >> i) & 1).sort((a, b) => start[a] - start[b]);
    const ok = picked.every((id, k) => k === 0 || start[id] > end[picked[k - 1]]);
    if (ok) best = Math.max(best, picked.length);
  }
  return best;
}`,
  syntaxLines: [8, 10],
  notes: [
    N(1, 'Declares solve, which returns the most meetings one room can hold.', 'The playground and the tests call solve with the parsed start and end lists.', 'The input object is destructured so start and end can be used by name.', 'A plain function keeps the search visible; a class would add nothing here.', 'Any exhaustive search used to check a faster idea.'),
    N(2, 'Stores how many meetings there are in n.', 'The number of subsets to try, 2 to the power n, depends on it.', 'Reads the length of the start list, which matches the end list.', 'Reading start.length each time works too but repeats itself.', 'Sizing a bitmask search before it starts.'),
    N(3, 'Starts the best group size at zero.', 'No group has been checked yet, so nothing has been proved possible.', 'A plain number that only ever grows as valid groups are found.', 'Starting at 1 would be right for a non-empty list but hides the logic.', 'Keeping a running maximum over many candidates.'),
    N(4, 'Walks through every non-empty subset of meetings as a bitmask.', 'Each subset is one possible choice of meetings to hold, and every choice must be tried.', 'Bit i of mask says whether meeting i is in the subset; 1 << n is 2 to the power n.', 'Recursion with take-or-skip visits the same subsets; a mask is shorter to write.', 'Brute-force search over all subsets of a small set.'),
    N(5, 'Lists the meetings in this subset, sorted by start time.', 'Once sorted, a clash can only be between neighbours in the list.', 'filter keeps the indices whose bit is set; sort orders them by start time.', 'Checking every pair would also work but costs more comparisons.', 'Turning a bitmask into the items it stands for.'),
    N(6, 'Checks that every meeting starts strictly after the previous one ends.', 'The room holds one meeting at a time, and starting at the very moment another ends counts as a clash.', 'every stops at the first neighbour pair that fails; the first meeting has nothing before it.', 'Strict > because back-to-back meetings are not allowed in this problem.', 'Validating a candidate schedule.'),
    N(7, 'Keeps the larger of the best so far and this subset size.', 'A clash-free subset is a schedule the room can really hold.', 'Math.max only raises best, never lowers it.', 'Comparing with an if statement does the same thing in more words.', 'Recording the best candidate in an exhaustive search.'),
    N(9, 'Returns the size of the largest clash-free subset.', 'Every subset was tried, so nothing larger can exist.', 'best is a whole number from 1 to n for a non-empty list.', 'Returning the subset itself would need a second variable for it.', 'The end of an exhaustive maximum search.'),
  ],
  complexity: { time: 'O(2ⁿ · n log n)', space: 'O(n)', reason: 'There are 2ⁿ − 1 subsets; each one is listed, sorted and checked, which costs up to n log n. Only one subset list is held at a time.' },
  run({ start, end }, t) {
    const n = start.length;
    const items = start.map((s, id) => ({ id, start: s, end: end[id] ?? s }));
    const all = items.map((m) => m.id);
    const pic = (chosen: number[], rejected: number[]): Viz => ({ kind: 'intervals', items, order: all, chosen, rejected, current: null, boundary: null });
    let best = 0;
    t.emit('size', 2, `There are ${String(n)} meeting(s), so ${String(2 ** n - 1)} non-empty subsets to try.`, pic([], []), [['n', n]]);
    t.emit('init', 3, 'No subset has been checked yet, so the best size so far is 0.', pic([], []), [['best', best]]);
    for (let mask = 1; mask < 1 << n; mask++) {
      const picked = all.filter((i) => ((mask >> i) & 1) === 1).sort((a, b) => (start[a] ?? 0) - (start[b] ?? 0));
      t.emit('subset', 4, `Subset ${String(mask)}: try holding meetings ${idList(picked)} together.`, pic(picked, []), [['mask', mask], ['best', best]]);
      t.emit('order', 5, `In start-time order they are ${idList(picked)}.`, pic(picked, []), [['mask', mask], ['picked', picked]]);
      let clash = -1;
      for (let k = 1; k < picked.length; k++) {
        if ((start[picked[k] ?? 0] ?? 0) <= (end[picked[k - 1] ?? 0] ?? 0)) {
          clash = k;
          break;
        }
      }
      if (clash === -1) {
        t.emit('fits', 6, picked.length === 1 ? 'A single meeting can never clash with anything.' : 'Each meeting starts after the one before it ends: no clash.', pic(picked, []), [['mask', mask], ['ok', true]]);
        best = Math.max(best, picked.length);
        t.emit('best', 7, `This subset holds ${String(picked.length)} meeting(s); the best so far is ${String(best)}.`, pic(picked, []), [['mask', mask], ['best', best]]);
      } else {
        const a = picked[clash - 1] ?? 0;
        const b = picked[clash] ?? 0;
        t.emit('clash', 6, `#${String(b)} starts at ${String(start[b])}, not after #${String(a)} ends at ${String(end[a])}: this subset clashes.`, pic([], [a, b]), [['mask', mask], ['ok', false]]);
      }
    }
    t.emit('done', 9, `The largest clash-free subset holds ${String(best)} meeting(s).`, pic([], []), [['best', best]]);
    return best;
  },
};

export const meetings: AlgorithmDef<In, number> = {
  id: 'meetings',
  title: 'N meetings in one room',
  source: credit(133, 'N meetings in one room', 259, 'n-meetings-in-one-room'),
  family: 'greedy',
  catalogueIds: ['t0133'],
  optimalName: 'Sort by end time, take each meeting that fits',
  approaches: [brute],
  fields: [
    { name: 'start', label: 'Start times', hint: 'One per meeting, commas between. Up to 9.' },
    { name: 'end', label: 'End times', hint: 'Same order and count as the start times; each end at or after its start.' },
  ],
  limits: '1–9 meetings, times from 0 to 50 (the original allows up to 100,000 meetings; 9 keeps the every-subset trace readable).',
  parse(raw) {
    const start = intList(raw['start'], 'start', { min: 1, max: 9, lo: 0, hi: 50 });
    if (!start.ok) return start;
    const end = intList(raw['end'], 'end', { min: 1, max: 9, lo: 0, hi: 50 });
    if (!end.ok) return end;
    if (end.input.length !== start.input.length) return err('end', `${String(end.input.length)} end times for ${String(start.input.length)} start times — they must pair up.`);
    const bad = start.input.findIndex((s, i) => (end.input[i] ?? 0) < s);
    if (bad >= 0) return err('end', `Meeting ${String(bad)} ends (${String(end.input[bad])}) before it starts (${String(start.input[bad])}).`);
    return { ok: true, input: { start: start.input, end: end.input } };
  },
  run({ start, end }, t) {
    const items = start.map((s, id) => ({ id, start: s, end: end[id] ?? s }));
    let order = items.map((m) => m.id);
    const chosen: number[] = [];
    const rejected: number[] = [];
    let current: number | null = null;
    let freeAfter = -Infinity;
    let count = 0;
    const pic = (): Viz => ({ kind: 'intervals', items, order, chosen, rejected, current, boundary: freeAfter === -Infinity ? null : freeAfter });
    const vars = () => [['count', count], ['freeAfter', freeAfter]] as const;
    t.emit('start', 2, 'List the meetings by number, in the order given.', pic());
    order = [...order].sort((a, b) => (end[a] ?? 0) - (end[b] ?? 0) || a - b);
    t.emit('sort', 3, `Sort by end time, earliest first (ties by number): ${order.map((i) => `#${String(i)}`).join(', ')}. The meeting that ends first leaves the most room for the rest.`, pic());
    t.emit('init', 4, 'No meeting chosen, and the room is free from the very beginning.', pic(), vars());
    for (const i of order) {
      current = i;
      t.emit('consider', 5, `Consider meeting #${String(i)}: ${String(start[i])} to ${String(end[i])}.`, pic(), [['i', i], ...vars()]);
      if ((start[i] ?? 0) > freeAfter) {
        t.emit('fits', 6, freeAfter === -Infinity ? 'Nothing is booked yet, so it fits.' : `It starts at ${String(start[i])}, after the room frees at ${String(freeAfter)}: it fits.`, pic(), [['i', i], ...vars()]);
        count++;
        chosen.push(i);
        t.emit('take', 7, `Take it. ${String(count)} meeting(s) so far.`, pic(), [['i', i], ...vars()]);
        freeAfter = end[i] ?? freeAfter;
        t.emit('boundary', 8, `The room is busy until ${String(freeAfter)}.`, pic(), [['i', i], ...vars()]);
      } else {
        rejected.push(i);
        t.emit('clash', 6, `It starts at ${String(start[i])}, not after ${String(freeAfter)}: it clashes with a meeting already taken. Skip it.`, pic(), [['i', i], ...vars()]);
      }
    }
    current = null;
    t.emit('done', 11, `${String(count)} meeting(s) fit in the one room.`, pic(), vars());
    return count;
  },
  oracle({ start, end }) {
    // Try every subset of meetings and keep the largest one in which no two clash.
    const n = start.length;
    let best = 0;
    for (let mask = 0; mask < 1 << n; mask++) {
      const ids = [...Array(n).keys()].filter((i) => (mask & (1 << i)) !== 0).sort((a, b) => (start[a] ?? 0) - (start[b] ?? 0));
      let ok = true;
      for (let k = 1; k < ids.length; k++) if ((start[ids[k] ?? 0] ?? 0) <= (end[ids[k - 1] ?? 0] ?? 0)) ok = false;
      if (ok) best = Math.max(best, ids.length);
    }
    return best;
  },
  format: (o) => String(o),
  listing,
  syntaxLines: [9, 10, 12],
  notes: [
    { line: 1, what: 'Declares the function and takes the start and end times.', why: 'Meeting i runs from `start[i]` to `end[i]`.', how: 'Two parallel arrays of the same length.', choice: 'Parallel arrays as given; pairing them into objects first would read more clearly and cost a little memory.', when: 'Interval scheduling of any kind.' },
    { line: 2, what: 'Makes a list of meeting numbers 0..n−1.', why: 'The meetings will be sorted, but the original arrays must stay paired.', how: '`map` over `start` produces the indices.', choice: 'Sorting indices rather than the arrays themselves keeps start and end in step.', when: 'Sorting parallel arrays together.' },
    { line: 3, what: 'Sorts meetings by end time, earliest first.', why: 'Taking the meeting that ends first leaves the room free as early as possible, which can never be worse than any other first choice.', how: 'Ties broken by meeting number so the order is deterministic.', choice: 'By end time — not by start time (a long early meeting would block everything) and not by length (a short meeting can still straddle two others).', when: 'Maximising the number of non-overlapping intervals: activity selection.' },
    { line: 4, what: 'Starts with no meetings and the room free from the start.', why: '`freeAfter` is the time the room becomes free; a new meeting must start after it.', how: '`-Infinity` means "free from the beginning".', choice: '`-Infinity` rather than -1, so it works for any start time.', when: 'Initialising a "last end" boundary.' },
    { line: 5, what: 'Considers meetings in end-time order.', why: 'The greedy choice is made in this order.', how: 'Each meeting is looked at once.', choice: 'One pass after the sort; the sort dominates the cost.', when: 'The scan of any greedy interval algorithm.' },
    { line: 6, what: 'Checks whether the meeting starts after the room frees.', why: 'Only one meeting at a time, and here a meeting may not start at the very moment the previous one ends.', how: 'Strict `>`. Use `>=` if back-to-back meetings are allowed.', choice: 'Comparing with only the last chosen end is enough: every earlier chosen meeting ended no later.', when: 'Testing compatibility with the latest choice.' },
    { line: 7, what: 'Takes the meeting.', why: 'It fits, and among the meetings that fit it ends earliest.', how: 'Adds one to the count.', choice: 'Counting only; push `i` into a list to report which meetings.', when: 'Committing a greedy choice.' },
    { line: 8, what: 'The room is now busy until this meeting ends.', why: 'The next meeting must start after this time.', how: 'Overwrites the boundary.', choice: 'One number is all the state the greedy needs.', when: 'Advancing a boundary.' },
    { line: 11, what: 'Returns how many meetings fit.', why: 'The greedy choice was never worse than any alternative, so this is the maximum.', how: 'At least 1 for a non-empty list.', choice: 'The count, as asked.', when: 'End of a greedy scan.' },
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n meetings costs O(n log n); the scan after it is O(n). The index list holds n numbers.' },
  teaching: {
    statement: 'There is one meeting room and n meetings, each with a start and end time. A meeting can only start after the previous one in the room has ended — not at the same moment. What is the largest number of meetings the room can hold?',
    inputFormat: 'A list of start times and a list of end times, paired by position.',
    outputFormat: 'The largest number of meetings that can be held.',
    intuition: 'Whatever you choose first, choosing the meeting that ends earliest instead leaves at least as much time for everything after. Repeat that choice.',
    bruteForce: 'Try every subset of meetings and keep the largest with no clashes: O(2ⁿ · n). Odyssey uses this to check the run.',
    optimal: 'Sort by end time and take each meeting that starts after the last one taken ended. O(n log n).',
    edgeCases: ['A single meeting: the answer is 1.', 'Back-to-back meetings (one ends at 5, the next starts at 5) clash under this rule.', 'All meetings overlap: 1.', 'Identical meetings: only one is taken.'],
    mistakes: ['Sorting by start time, which lets one long early meeting block many short ones.', 'Sorting by duration, which fails when a short meeting overlaps two others.', 'Using `>=` when the rule forbids back-to-back meetings, or `>` when it allows them.'],
    hints: ['If you could keep only one meeting to start with, which would leave the most room?', 'After choosing it, what does the rest of the problem look like?', 'What do you need to remember about the meetings already chosen?'],
    interview: 'State the exchange argument (swap any first choice for the earliest-ending one without losing meetings) and the strict-versus-non-strict boundary question.',
  },
  examples: [
    { name: 'Six meetings', raw: { start: '0, 6, 2, 9, 3, 11', end: '4, 8, 10, 12, 5, 12' }, why: 'Three fit: #0, #1 and #3. The long meeting #2 is skipped, and #4 and #5 clash with chosen ones.' },
    { name: 'Back to back', raw: { start: '1, 5', end: '5, 8' }, why: 'The second starts exactly when the first ends — a clash under this rule.' },
    { name: 'All overlap', raw: { start: '0, 1, 2', end: '10, 9, 8' }, why: 'Every pair overlaps; the one ending first is kept.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 9);
    const s = Array.from({ length: n }, () => randInt(rand, 0, 20));
    const e = s.map((x) => x + randInt(rand, 0, 8));
    return { start: s.join(', '), end: e.join(', ') };
  },
};
