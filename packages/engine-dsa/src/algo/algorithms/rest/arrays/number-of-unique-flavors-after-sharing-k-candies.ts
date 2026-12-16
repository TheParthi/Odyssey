import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly candies: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the most different flavours you can keep after giving away k candies in a row',
  'candies and k',
  'A plain function fits: the list is only read, and one number comes back.',
  'Choosing which block of consecutive items to remove so that what remains is as varied as possible.',
);

/** The candies with the given-away block shaded, beside the table of flavours kept. */
function shareViz(values: ReadonlyArray<number>, start: number, end: number, at: number | null, table: ReadonlyArray<{ key: string; value: string }>): Viz {
  const highlight: number[] = [];
  for (let x = Math.max(0, start); x <= Math.min(end, values.length - 1); x++) highlight.push(x);
  const marks: Record<string, number> = {};
  if (at !== null && at >= 0 && at < values.length) marks['at'] = at;
  const hot = at !== null && at >= 0 && at < values.length ? S(values[at]) : null;
  return { kind: 'hash', values: [...values], marks, highlight, table, hot, found: null };
}

export const numberOfUniqueFlavorsAfterSharingKCandies = problem<In, number>({
  id: 'number-of-unique-flavors-after-sharing-k-candies',
  title: 'Number of Unique Flavors After Sharing K Candies',
  source: restCredit(484, 'Number of Unique Flavors After Sharing K Candies', [
    tufPage('number-of-unique-flavors-after-sharing-k-candies', 'Number of Unique Flavors After Sharing K Candies'),
    doocs(2107, 'Number of Unique Flavors After Sharing K Candies'),
    leetcode('number-of-unique-flavors-after-sharing-k-candies', 2107, 'Number of Unique Flavors After Sharing K Candies'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0484'],
  fields: [
    { name: 'candies', label: 'Candy flavours', hint: 'Whole numbers from 1 to 9, one per candy, separated by commas. 0 to 10 of them (leave empty for no candies).' },
    { name: 'k', label: 'Candies to give away, k', hint: 'A whole number from 0 up to how many candies there are.' },
  ],
  limits: '0–10 candies, flavours 1–9; 0 ≤ k ≤ number of candies. (The original allows 100,000 candies with flavours up to 100,000; ten keeps every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['candies'], 'candies', { min: 0, max: 10, lo: 1, hi: 9 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 0, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { candies: a.input, k: k.input } };
  },
  oracle({ candies, k }) {
    let best = 0;
    for (let s = 0; s + k <= candies.length; s++) {
      const rest = [...candies.slice(0, s), ...candies.slice(s + k)].sort((x, y) => x - y);
      best = Math.max(best, rest.filter((x, t) => t === 0 || x !== rest[t - 1]).length);
    }
    return best;
  },
  format: (o) => S(o),
  pic(v, input) {
    const k = input.k;
    if (v['count'] instanceof Map) {
      const table = [...(v['count'] as Map<number, number>)].map(([key, value]) => ({ key: S(key), value: S(value) }));
      if (typeof v['i'] === 'number') return shareViz(input.candies, v['i'] - k + 1, v['i'], v['i'], table);
      if (typeof v['j'] === 'number') return shareViz(input.candies, 0, Math.min(v['j'], k - 1), v['j'], table);
      return shareViz(input.candies, 0, -1, null, table);
    }
    const table = v['kept'] instanceof Set ? [...(v['kept'] as Set<number>)].map((x) => ({ key: S(x), value: 'kept' })) : [];
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    return shareViz(input.candies, i ?? 0, i === null ? -1 : i + k - 1, j, table);
  },
  brute: {
    name: 'Try every block to give away',
    idea: 'For every possible start of the k-candy block, put every candy outside that block into a fresh set and measure the set. Keep the largest size. Clear, but each of about n blocks rebuilds a set from n candies, so the work is about n².',
    watch: ['i', 'j', 'kept', 'best'],
    listing: `function solve({ candies, k }) {
  let best = 0;
  for (let i = 0; i + k <= candies.length; i++) {
    const kept = new Set();
    for (let j = 0; j < candies.length; j++) {
      if (j < i || j >= i + k) {
        kept.add(candies[j]);
      }
    }
    best = Math.max(best, kept.size);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best count of kept flavours at 0.', 'With no candies, or when every candy is given away, the answer is 0.', 'A number that only grows.', 'Starting at -1 would need a fix-up for the empty case.', 'Keeping a running maximum.'),
      N(3, 'Picks where the given-away block starts, i.', 'The block may start anywhere it still fits k candies.', 'i + k must not pass the end, so i runs from 0 to n - k.', 'Looping i to n would make blocks that run off the end.', 'Enumerating every window of a fixed size.'),
      N(4, 'Starts an empty set of flavours kept for this block.', 'Each choice of block leaves a different set of candies.', 'A new Set, so repeated flavours count once.', 'An array with includes checks works but is slower and longer.', 'Counting distinct values from scratch.'),
      N(5, 'Visits every candy, j.', 'Each candy is either inside the block (given away) or kept.', 'j runs over every index.', 'Two loops, before and after the block, skip the test but repeat code.', 'A full pass over the input for one candidate.'),
      N(6, 'Checks whether candy j lies outside the given-away block.', 'Only candies outside the block stay with you.', 'Before the block means j < i; after it means j >= i + k.', 'Testing "inside" and using continue reads the same way.', 'Splitting items into in-window and out-of-window.'),
      N(7, 'Adds this candy\'s flavour to the kept set.', 'You still have this candy, so its flavour counts.', 'A Set ignores a flavour that is already there.', 'A count map would also work but is not needed for a one-off measure.', 'Collecting distinct values.'),
      N(10, 'Records the kept set\'s size if it is the largest so far.', 'This block leaves kept.size different flavours.', 'Math.max keeps the larger number.', 'An if (kept.size > best) best = kept.size; does the same.', 'Updating a running maximum.'),
      N(12, 'Returns the most flavours that can be kept.', 'Every possible block has been tried.', 'best holds the largest set size seen.', 'Returning the block\'s start would answer "which block" instead.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'About n - k + 1 blocks each scan all n candies into a set; the set can hold up to n flavours.' },
  },
  optimal: {
    name: 'Slide the block with a flavour count',
    idea: 'Count every flavour you own, then hand over the first k candies by lowering their counts (a flavour whose count drops to 0 is gone). The number of flavours left is the map\'s size. Slide the block one step at a time: the candy entering it is given away, the candy leaving it comes back.',
    watch: ['x', 'j', 'i', 'count', 'best'],
    listing: `function solve({ candies, k }) {
  const count = new Map();
  for (const x of candies) {
    count.set(x, (count.get(x) || 0) + 1);
  }
  for (let j = 0; j < k; j++) {
    count.set(candies[j], count.get(candies[j]) - 1);
    if (count.get(candies[j]) === 0) {
      count.delete(candies[j]);
    }
  }
  let best = count.size;
  for (let i = k; i < candies.length; i++) {
    count.set(candies[i], count.get(candies[i]) - 1);
    if (count.get(candies[i]) === 0) {
      count.delete(candies[i]);
    }
    count.set(candies[i - k], (count.get(candies[i - k]) || 0) + 1);
    best = Math.max(best, count.size);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts an empty map from flavour to how many of it you keep.', 'The number of keys is the number of different flavours kept.', 'A Map, so any flavour number can be a key.', 'An array indexed by flavour also works when flavours are small.', 'Frequency counting for a sliding window.'),
      N(3, 'Visits every candy you own at the start.', 'Before anything is shared you keep all of them.', 'for...of yields each flavour in turn.', 'A reduce call does the same on one line but reads worse.', 'Building a frequency table in one pass.'),
      N(4, 'Adds one to this flavour\'s count.', 'The count says how many candies of this flavour you hold.', 'A missing flavour reads as undefined, so || 0 starts it at zero.', 'Checking count.has(x) first works but takes two lines.', 'Incrementing a counter in a map.'),
      N(6, 'Hands over the first k candies one at a time, j.', 'The first possible block is the first k candies.', 'j runs from 0 to k - 1; with k = 0 nothing is handed over.', 'Starting with an empty block and growing it inside the main loop mixes two jobs.', 'Setting up the first window.'),
      N(7, 'Lowers the count of the candy being handed over.', 'You no longer hold this candy.', 'Reads the old count and writes it back one smaller.', 'Keeping a separate map for the block would double the bookkeeping.', 'Removing an item from a frequency table.'),
      N(8, 'Checks whether that flavour has run out.', 'A flavour with count 0 must not be counted as kept.', 'Compares the new count with 0.', 'Counting keys with a non-zero value each time would cost O(n).', 'Keeping a map\'s size equal to the number of distinct values.'),
      N(9, 'Removes the used-up flavour from the map.', 'Now count.size counts only flavours you still hold.', 'delete drops the key entirely.', 'Leaving zero entries and keeping a separate distinct counter also works.', 'Cleaning zero counts out of a frequency map.'),
      N(12, 'Records the flavours kept when the block is the first k candies.', 'This is the first candidate answer.', 'count.size is the number of flavours with a positive count.', 'Starting best at 0 would skip this first block, which can be the best one.', 'Scoring the first window.'),
      N(13, 'Slides the block one step right, so it ends at candy i.', 'Each block start must be tried; sliding reuses the previous count.', 'i is the candy that joins the block; the candy i - k leaves it.', 'Rebuilding the count for each block is the O(n²) brute force.', 'Moving a fixed-size window by one.'),
      N(14, 'Lowers the count of the candy that joins the block.', 'That candy is now given away.', 'Reads the old count and writes it back one smaller.', 'Doing the return first and the give-away second gives the same result.', 'Removing an item from a frequency table.'),
      N(15, 'Checks whether that flavour has run out.', 'A flavour with nothing left must leave the map.', 'Compares the new count with 0.', 'A separate distinct-flavours counter would replace this check.', 'Keeping a map\'s size equal to the number of distinct values.'),
      N(16, 'Removes the used-up flavour from the map.', 'count.size must only count flavours still held.', 'delete drops the key.', 'Keeping zero entries breaks the size-based answer.', 'Cleaning zero counts out of a frequency map.'),
      N(18, 'Gives back the candy that has just left the block.', 'Candy i - k is no longer shared, so you hold it again.', 'Its count grows by one; || 0 handles a flavour that was deleted.', 'Skipping the || 0 would turn a deleted flavour into NaN.', 'Adding an item to a frequency table.'),
      N(19, 'Records the flavours kept if this block is the best so far.', 'This block leaves count.size different flavours.', 'Math.max keeps the larger number.', 'An if comparison does the same.', 'Updating a running maximum.'),
      N(21, 'Returns the most flavours that can be kept.', 'Every block position has been scored.', 'best holds the largest map size seen.', 'Returning the block start would answer "which block" instead.', 'The end of a sliding-window scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every candy is counted once and joins and leaves the block at most once, each a constant-time map update; the map holds up to n flavours.' },
  },
  teaching: {
    statement: 'You have a row of candies, each with a flavour given as a number. You must give your sister exactly k candies that sit next to each other in the row, and keep the rest. Choose the block so that the candies you keep have as many different flavours as possible, and return that number.',
    inputFormat: 'candies: a list of flavour numbers (it may be empty). k: a whole number from 0 up to the number of candies.',
    outputFormat: 'One number: the most different flavours you can keep.',
    intuition: 'What you keep is everything outside one window of k candies. A count of every flavour you hold makes "how many flavours" the number of keys. Moving the window by one changes just two candies: one is given away, one comes back.',
    bruteForce: 'For every block position, collect the flavours outside it into a set: about n blocks × n candies = O(n²).',
    optimal: 'Count all flavours, remove the first k, then slide the block updating two counts per step and reading the map size: O(n) time, O(n) memory.',
    edgeCases: ['No candies → k is 0 and the answer is 0.', 'k = 0 → you keep everything; the answer is the number of different flavours.', 'k equal to the number of candies → you keep nothing: 0.', 'With 100,000 candies the O(n²) brute force is too slow.'],
    mistakes: ['Leaving flavours with a count of 0 in the map, so its size overcounts.', 'Trying only blocks that start at index 0 or end at the last candy.', 'Off-by-one when sliding: the candy leaving the block is i - k, not i - k + 1.'],
    hints: ['After giving away a block, what you keep is everything outside it. How does that set change when the block moves by one?', 'If you keep a count per flavour, how do you know how many flavours you still hold?'],
    interview: 'Restate it as "remove one window of size k, maximise distinct values outside it". Mention the empty and k = 0 cases, then the frequency map with deletes at zero.',
  },
  examples: [
    { name: 'Best block is in the middle', raw: { candies: '1, 2, 2, 3, 4, 3', k: '3' }, why: 'Giving away 2, 3, 4 leaves 1, 2, 3; giving away 2, 2, 3 leaves 1, 4, 3: both keep 3 flavours.' },
    { name: 'k = 0', raw: { candies: '2, 2, 2, 2', k: '0' }, why: 'Nothing is given away; all candies share one flavour, so the answer is 1.' },
    { name: 'Give everything', raw: { candies: '2, 4, 5', k: '3' }, why: 'All candies go to your sister, so you keep 0 flavours.' },
    { name: 'No candies', raw: { candies: '', k: '0' }, why: 'The empty input: nothing to keep, the answer is 0.' },
    { name: 'Repeated flavour comes back', raw: { candies: '1, 2, 1, 3, 1', k: '2' }, why: 'Every block of two hides the only 2 or the only 3, while flavour 1 always survives: the best is 2. Flavour 1 leaves and comes back as the block slides.' },
  ],
  generate(rand) {
    const n = randInt(rand, 0, 10);
    const hi = rand() < 0.5 ? 3 : 9;
    const candies = Array.from({ length: n }, () => randInt(rand, 1, hi));
    const k = randInt(rand, 0, n);
    return { candies: candies.join(', '), k: S(k) };
  },
});
