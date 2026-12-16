import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly nums: number[];
  readonly k: number;
}

const header = solveNote(
  'returns the fewest flips of k neighbouring bits that turn every bit into 1, or -1 if that is impossible',
  'nums and k',
  'A plain function is enough; the input is copied or only read.',
  'Fixing a row of switches when each action toggles a fixed-width block.',
);

export const minimumNumberOfKConsecutiveBitFlips = problem<In, number>({
  id: 'minimum-number-of-k-consecutive-bit-flips',
  title: 'Minimum Number of K Consecutive Bit Flips',
  source: restCredit(1236, 'Minimum Number of K Consecutive Bit Flips', [
    tufPage('minimum-number-of-k-consecutive-bit-flips', 'Minimum Number of K Consecutive Bit Flips'),
    doocs(995, 'Minimum Number of K Consecutive Bit Flips'),
    leetcode('minimum-number-of-k-consecutive-bit-flips', 995, 'Minimum Number of K Consecutive Bit Flips'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1236'],
  fields: [
    { name: 'nums', label: 'Bits', hint: '0s and 1s separated by commas. 1 to 10 of them.' },
    { name: 'k', label: 'Window k', hint: 'A whole number from 1 to the number of bits: how many neighbouring bits one flip toggles.' },
  ],
  limits: '1–10 bits; 1 ≤ k ≤ number of bits. (The original allows up to 10^5 bits; ten keep every window visible.)',
  parse(raw): Parsed<In> {
    const a = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 1 });
    if (!a.ok) return a;
    const k = intValue(raw['k'], 'k', 1, a.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: a.input, k: k.input } };
  },
  oracle({ nums, k }) {
    const starts = nums.length - k + 1;
    let fewest = Infinity;
    for (let pick = 0; pick < 2 ** starts; pick++) {
      const bits = [...nums];
      let used = 0;
      for (let s = 0; s < starts; s++) {
        if ((pick >> s) & 1) {
          used++;
          for (let t = s; t < s + k; t++) bits[t] = (bits[t] ?? 0) ^ 1;
        }
      }
      if (bits.every((b) => b === 1)) fewest = Math.min(fewest, used);
    }
    return fewest === Infinity ? -1 : fewest;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const values = Array.isArray(v['a']) ? (v['a'] as number[]) : input.nums;
    const i = typeof v['i'] === 'number' && v['i'] < input.nums.length ? v['i'] : null;
    const marks: Record<string, number> = {};
    if (i !== null) marks['i'] = i;
    if (typeof v['j'] === 'number' && v['j'] < input.nums.length) marks['j'] = v['j'];
    const range: [number, number] | null = i !== null && i + input.k <= input.nums.length ? [i, i + input.k - 1] : null;
    return arrayViz(values, { marks, highlight: Object.values(marks), range });
  },
  brute: {
    name: 'Flip at the first 0, bit by bit',
    idea: 'Scan left to right. The first 0 can only be fixed by a window that starts on it (windows further left were already decided), so flip the k bits from there, one by one. If the window would run off the end, it is impossible.',
    watch: ['a', 'i', 'j', 'flips'],
    listing: `function solve({ nums, k }) {
  const a = nums.slice();
  let flips = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] === 0) {
      if (i + k > a.length) {
        return -1;
      }
      for (let j = i; j < i + k; j++) {
        a[j] = 1 - a[j];
      }
      flips++;
    }
  }
  return flips;
}`,
    notes: [
      header,
      N(2, 'Copies the bits into a, which will be flipped for real.', 'The simulation changes bits; the caller\'s array must stay untouched.', 'slice() makes a shallow copy.', 'Flipping nums itself would change the input.', 'Simulating changes on a private copy.'),
      N(3, 'Starts the flip count at 0.', 'Every window flipped adds one to the answer.', 'A plain counter.', 'Recording window starts in a list would also give the count.', 'Counting actions in a simulation.'),
      N(4, 'Moves i along the bits from left to right.', 'Bits left of i are already 1 and will never be touched again.', 'i runs over 0 … n - 1.', 'Scanning right to left works by symmetry but is less natural.', 'A greedy left-to-right sweep.'),
      N(5, 'Checks whether the bit at i is still 0.', 'A 0 here must be fixed now: only a window starting at i can still reach it.', 'Reads the current, already-flipped value a[i].', 'Comparing with the original nums[i] would ignore earlier flips.', 'Detecting the leftmost unfixed position.'),
      N(6, 'Checks whether a window starting at i would run past the end.', 'A window must hold exactly k bits inside the array.', 'The window covers i … i + k - 1, so it needs i + k ≤ n.', 'Clamping the window would flip fewer than k bits, which is not allowed.', 'Detecting an impossible greedy step.'),
      N(7, 'Gives up: the remaining 0 can never be fixed.', 'No legal window reaches this bit without starting left of it, and those are decided.', 'Returns -1 straight away.', 'Continuing the scan could not change the outcome.', 'Early exit when a greedy step has no legal move.'),
      N(9, 'Walks j over the k bits of the window.', 'Each bit in the window must be toggled.', 'j runs from i to i + k - 1.', 'Tracking flips with a counter instead is the optimal version.', 'Applying a range update cell by cell.'),
      N(10, 'Toggles the bit at j.', 'One flip turns 0 into 1 and 1 into 0.', '1 - a[j] swaps 0 and 1.', 'a[j] ^ 1 is the same with XOR.', 'Flipping a 0/1 value.'),
      N(12, 'Counts this window as one flip.', 'The answer is the number of windows flipped.', 'flips grows by one.', 'flips += 1 is the same.', 'Counting actions in a simulation.'),
      N(15, 'Returns the number of flips used.', 'Every bit was 1 by the time i passed it.', 'flips holds the count.', 'Returning the window starts would list the moves instead.', 'The end of a successful greedy sweep.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(n)', reason: 'Each of up to n flips toggles k bits; the copy of the array takes n cells.' },
  },
  optimal: {
    name: 'Count active flips with a difference array',
    idea: 'Instead of toggling k bits, remember how many flip windows currently cover i. A bit\'s real value is its start value plus that count, mod 2. Starting a flip adds 1 now and marks where it stops, so each step is O(1).',
    watch: ['n', 'ends', 'active', 'flips', 'i'],
    listing: `function solve({ nums, k }) {
  const n = nums.length;
  const ends = new Array(n + 1).fill(0);
  let active = 0;
  let flips = 0;
  for (let i = 0; i < n; i++) {
    active -= ends[i];
    if ((nums[i] + active) % 2 === 0) {
      if (i + k > n) {
        return -1;
      }
      active++;
      ends[i + k]++;
      flips++;
    }
  }
  return flips;
}`,
    notes: [
      header,
      N(2, 'Counts the bits, n.', 'The window limit and the end markers both depend on n.', 'Reads nums.length once.', 'Reading nums.length each time is the same but noisier.', 'Naming a length once.'),
      N(3, 'Creates ends: how many flip windows stop just before each index.', 'A window started at s stops covering bits at s + k.', 'n + 1 zeros, so index n is a valid marker.', 'A queue of start positions is the other common choice.', 'A difference array for range updates.'),
      N(4, 'Starts active, the number of windows covering the current bit, at 0.', 'Only its parity matters for the bit\'s real value.', 'A counter that rises at a flip and falls when one ends.', 'Storing just a 0/1 parity also works with XOR.', 'A sweep-line counter.'),
      N(5, 'Starts the flip count at 0.', 'Each window started adds one to the answer.', 'A plain counter.', 'Summing the ends array at the end would also count them.', 'Counting greedy actions.'),
      N(6, 'Moves i along the bits from left to right.', 'Bits left of i are already settled as 1.', 'i runs over 0 … n - 1.', 'Scanning from the right works by symmetry.', 'A greedy left-to-right sweep.'),
      N(7, 'Removes the windows that stopped covering i.', 'A window started at i - k no longer reaches i.', 'Subtracts the marker stored at ends[i].', 'Popping a queue of starts that are k behind does the same.', 'Closing ranges in a sweep.'),
      N(8, 'Checks whether bit i is currently 0.', 'Its real value is the start value toggled once per covering window.', '(nums[i] + active) % 2 is 0 exactly when the bit now reads 0.', 'Toggling the bits for real is the slower brute force.', 'Reading a value through pending range toggles.'),
      N(9, 'Checks whether a window starting at i would run past the end.', 'A flip needs k bits inside the array.', 'The window is i … i + k - 1, so i + k must be at most n.', 'Clamping would flip fewer than k bits, which is not allowed.', 'Detecting an impossible greedy step.'),
      N(10, 'Gives up: this 0 can never become 1.', 'Every window that reaches it would start left of i, and those are fixed.', 'Returns -1 at once.', 'Finishing the scan cannot help.', 'Early exit on an impossible step.'),
      N(12, 'Starts a new window at i, covering this and the next k - 1 bits.', 'Bit i must be flipped and only a window starting here can do it.', 'active grows by one.', 'Flipping k bits one by one is what the brute force does.', 'Opening a range in a sweep.'),
      N(13, 'Marks where the new window stops covering.', 'At index i + k the count must drop by one again.', 'Adds one at ends[i + k]; index n is allowed.', 'Pushing i into a queue and checking its age is equivalent.', 'Recording a range end in a difference array.'),
      N(14, 'Counts this window as one flip.', 'The answer is the number of windows started.', 'flips grows by one.', 'flips += 1 is the same.', 'Counting greedy actions.'),
      N(17, 'Returns the number of flips used.', 'Every bit read as 1 when the sweep passed it.', 'flips holds the count.', 'Returning the starts would list the moves instead.', 'The end of a successful sweep.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each bit is visited once with constant work; the ends array holds n + 1 counters.' },
  },
  teaching: {
    statement: 'You have a row of bits (0s and 1s) and a window size k. One move picks k neighbouring bits and toggles all of them. Find the smallest number of moves that leaves every bit equal to 1, or return -1 if no sequence of moves can do it.',
    inputFormat: 'nums: a list of 0s and 1s. k: the window size, from 1 to the length of nums.',
    outputFormat: 'One number: the fewest moves, or -1 if impossible.',
    intuition: 'Order of moves does not matter and repeating a window cancels it, so each window is used at most once. Look at the leftmost 0: windows starting left of it have been decided, so the only way to fix it is the window starting right on it. That forces every move.',
    bruteForce: 'Sweep left to right and, at each 0, toggle the k bits for real: O(n · k).',
    optimal: 'Keep a count of windows covering the current bit and a difference array of where they stop; a bit is 0 when its start value plus that count is even. O(n) time, O(n) memory.',
    edgeCases: ['A single bit: 0 with k = 1 needs one move; 1 needs none.', 'k equal to the length: either one move, none, or impossible.', 'A 0 within the last k - 1 bits that cannot be fixed gives -1.', 'All bits already 1: zero moves.'],
    mistakes: ['Reading the original bit instead of the bit after earlier flips.', 'Allowing a window that runs past the end of the array.', 'Making the ends array size n, so ends[i + k] with i + k = n is out of range.'],
    hints: ['Look at the leftmost 0. Which windows can still change it?', 'Do you need to actually toggle the bits, or only know how many windows cover each one?'],
    interview: 'Argue the forced choice at the leftmost 0 first; that proves the greedy is optimal. Then remove the k factor by tracking active flips with a difference array or a queue of start positions. Mention the O(1)-memory trick of marking starts inside the input itself.',
  },
  examples: [
    { name: 'Overlapping forced flips', raw: { nums: '0, 1, 1, 0', k: '3' }, why: 'The first window turns the 1s into 0s, which forces a second, overlapping window: 2 moves.' },
    { name: 'Impossible near the end', raw: { nums: '1, 0, 0, 1, 0, 1, 1, 0, 0', k: '3' }, why: 'Three forced windows leave a 0 in the last two bits, where no full window fits, so the answer is -1.' },
    { name: 'Single bit 0, k = 1', raw: { nums: '0', k: '1' }, why: 'The smallest case: one move fixes it.' },
    { name: 'Already all ones', raw: { nums: '1, 1, 1', k: '2' }, why: 'No 0 is ever found, so no move is made.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.6 ? 6 : 10);
    const nums = Array.from({ length: n }, (): number => (rand() < 0.5 ? 0 : 1));
    const k = randInt(rand, 1, Math.min(n, rand() < 0.7 ? 3 : n));
    return { nums: nums.join(', '), k: S(k) };
  },
});
