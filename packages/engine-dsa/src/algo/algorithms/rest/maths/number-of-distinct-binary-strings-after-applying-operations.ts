import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { N, S, doocs, intValue, leetcode, page, problem, randInt, restCredit, solveNote, err } from '../kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const header = solveNote(
  'returns how many different binary strings can be reached by flipping windows of length k, modulo 1,000,000,007',
  's and k',
  'A plain function is enough: the work is one search or one counting loop.',
  'Counting the states a system of toggle switches can reach.',
);

function windowMarks(text: string, i: unknown, k: number): number[] {
  if (typeof i !== 'number' || i + k > text.length) return [];
  return Array.from({ length: k }, (_, d) => i + d);
}

export const numberOfDistinctBinaryStringsAfterApplyingOperations = problem<In, number>({
  id: 'number-of-distinct-binary-strings-after-applying-operations',
  title: 'Number of Distinct Binary Strings After Applying Operations',
  source: restCredit(593, 'Number of Distinct Binary Strings After Applying Operations', [
    page('TakeUForward practice page: "Number of Distinct Binary Strings After Applying Operations"', 'https://takeuforward.org/practice/dsa/number-of-distinct-binary-strings-after-applying-operations'),
    doocs(2450, 'Number of Distinct Binary Strings After Applying Operations'),
    leetcode('number-of-distinct-binary-strings-after-applying-operations', 2450, 'Number of Distinct Binary Strings After Applying Operations'),
  ]),
  family: 'math',
  catalogueIds: ['t0593'],
  fields: [
    { name: 's', label: 'Binary string s', hint: 'Only the characters 0 and 1, 1 to 6 of them.' },
    { name: 'k', label: 'Window length k', hint: 'A whole number from 1 up to the length of s.' },
  ],
  limits: 's has 1–6 characters (0 or 1); 1 ≤ k ≤ length of s. (The original allows up to 100,000 characters; six keeps the brute-force search under 64 strings. The answer is taken modulo 1,000,000,007 as the original states.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 6, alphabet: /^[01]+$/, describe: 'the characters 0 and 1' });
    if (!s.ok) return s;
    const kText = (raw['k'] ?? '').trim();
    if (kText === '') return err('k', 'Enter the window length k, a whole number.');
    const k = intValue(raw['k'], 'k', 1, 6);
    if (!k.ok) return k;
    if (k.input > s.input.length) return err('k', `k = ${S(k.input)} is longer than s (${S(s.input.length)} characters).`);
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    const starts = s.length - k + 1;
    const found = new Set<string>();
    for (let mask = 0; mask < 2 ** starts; mask++) {
      const bits = s.split('').map(Number);
      for (let w = 0; w < starts; w++) {
        if ((mask >> w) & 1) for (let d = w; d < w + k; d++) bits[d] = 1 - (bits[d] ?? 0);
      }
      found.add(bits.join(''));
    }
    return found.size % 1000000007;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (typeof v['cur'] === 'string' && v['cur'] !== '') {
      const rows = [{ label: 'cur', text: v['cur'], hot: windowMarks(v['cur'], v['i'], input.k) }];
      if (typeof v['next'] === 'string' && v['next'] !== '') rows.push({ label: 'next', text: v['next'], hot: windowMarks(v['next'], v['i'], input.k) });
      return textViz(rows, 'the string being expanded and the flip just tried');
    }
    const w = typeof v['w'] === 'number' ? v['w'] : -1;
    return textViz([{ label: 's', text: input.s, hot: windowMarks(input.s, w, input.k), done: w > 0 ? Array.from({ length: w }, (_, d) => d) : [] }], 'window starts counted so far');
  },
  brute: {
    name: 'Explore every reachable string',
    idea: 'Treat every string as a node and every window flip as an edge. A breadth-first search from s visits each reachable string once; the size of the visited set is the answer. It is honest but the number of strings can double with each extra window.',
    watch: ['head', 'cur', 'i', 'next', 'seen'],
    listing: `function solve({ s, k }) {
  const seen = new Set([s]);
  const queue = [s];
  let head = 0;
  let cur = '';
  let next = '';
  while (head < queue.length) {
    cur = queue[head];
    head += 1;
    for (let i = 0; i + k <= cur.length; i++) {
      next = cur.slice(0, i) + [...cur.slice(i, i + k)].map((c) => (c === '0' ? '1' : '0')).join('') + cur.slice(i + k);
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen.size % 1000000007;
}`,
    notes: [
      header,
      N(2, 'Starts the set of reached strings with s itself.', 'Doing no operation at all is allowed, so s always counts.', 'A Set ignores repeats, so each string is stored once.', 'An array would need a linear search to spot repeats.', 'Every graph search keeps a visited set.'),
      N(3, 'Puts s in the queue of strings still to expand.', 'Each reached string must have all its flips tried once.', 'An array used first-in first-out through the head index.', 'Array shift() would also work but re-indexes the array each time.', 'Breadth-first search over a state space.'),
      N(4, 'Points head at the first string still waiting.', 'Moving an index is cheaper than removing from the front.', 'head counts how many strings have been expanded.', 'A real queue class would hide this index.', 'A light queue made from an array and a pointer.'),
      N(5, 'Declares cur, the string being expanded.', 'Declaring it before the loop keeps it visible in every step.', 'It starts empty and is set at the top of each pass.', 'A const inside the loop would hide it between passes.', 'Loop variables watched by a debugger or a trace.'),
      N(6, 'Declares next, the string one flip away.', 'It holds each neighbour while it is checked against seen.', 'It starts empty and is rebuilt for every window.', 'Building it inside the if would repeat the work.', 'Holding a candidate before judging it.'),
      N(7, 'Keeps going while some reached string is unexpanded.', 'When head catches up with the queue, nothing new can be reached.', 'Compares head with the queue length each pass.', 'A recursive search would use the call stack instead.', 'The main loop of breadth-first search.'),
      N(8, 'Takes the next string from the queue.', 'Its neighbours have not been generated yet.', 'Reads queue[head] without removing it.', 'Taking from the end would make it depth-first; the count is the same.', 'Dequeuing in a pointer-based queue.'),
      N(9, 'Moves head past the string just taken.', 'So the same string is never expanded twice.', 'head grows by one.', 'Forgetting this line loops forever on the same string.', 'Advancing a queue pointer.'),
      N(10, 'Tries every window start i that fits inside the string.', 'Each window of length k is one allowed operation.', 'i runs while the window i..i+k-1 stays inside the string.', 'Writing i < cur.length would run windows off the end.', 'Enumerating all moves from a state.'),
      N(11, 'Builds next by flipping the k characters starting at i.', 'This is the string one operation away from cur.', 'Keeps the left part, flips each character of the window, keeps the right part.', 'Working on an array of digits would avoid re-joining text.', 'Generating a neighbour state.'),
      N(12, 'Checks whether next is a string not seen before.', 'Only new strings add to the count and need expanding.', 'Set.has answers in about constant time.', 'Skipping this test would revisit strings forever.', 'The visited check of graph search.'),
      N(13, 'Records next as reached.', 'It is a new distinct string, so the count grows.', 'Set.add stores it.', 'Marking when dequeued instead would let duplicates into the queue.', 'Marking a state visited when it is discovered.'),
      N(14, 'Queues next so its own flips are tried later.', 'Strings reachable from next are reachable from s too.', 'push adds to the back of the queue.', 'Not queuing it would miss strings two or more flips away.', 'Growing the frontier of a breadth-first search.'),
      N(18, 'Returns how many strings were reached, modulo 1,000,000,007.', 'The search has expanded every reachable string, so the set is complete.', 'seen.size counts them; the modulus matches the stated output rule.', 'The count is small here, so the modulus never changes it; it is kept to honour the rule.', 'Reporting the size of a reachable state space.'),
    ],
    complexity: { time: 'O(2^(n - k + 1) · n²)', space: 'O(2^(n - k + 1) · n)', reason: 'There are 2^(n - k + 1) reachable strings; each has n - k + 1 flips, each building a new string of length n. All strings are stored in the set and the queue.' },
  },
  optimal: {
    name: 'Count the windows, then double',
    idea: 'Flipping the same window twice undoes it, and the order of flips does not matter, so a reachable string is decided by which windows were flipped an odd number of times. Different choices give different strings, so the answer is 2 raised to the number of windows, n - k + 1, taken modulo 1,000,000,007.',
    watch: ['windows', 'w', 'count'],
    listing: `function solve({ s, k }) {
  const MOD = 1000000007;
  const windows = s.length - k + 1;
  let count = 1;
  for (let w = 0; w < windows; w++) {
    count = (count * 2) % MOD;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Names the modulus 1,000,000,007.', 'The stated output is the count modulo this prime, since the true count can be astronomically large.', 'A named constant is used on every doubling.', 'Writing the literal inline invites a typo of one zero.', 'Any counting problem whose answer overflows.'),
      N(3, 'Counts the window starts: n - k + 1.', 'Each window is one independent on/off switch for the final string.', 'Starts run from 0 to n - k inclusive.', 'Using n instead would count windows that run off the end.', 'Counting the positions a fixed-width window can take.'),
      N(4, 'Starts the count at 1: no window flipped.', 'The empty choice of windows gives s itself.', 'Each window will double this count.', 'Starting at 0 would make every doubling stay 0.', 'Building a power of two by repeated doubling.'),
      N(5, 'Visits each window once.', 'Every window can be flipped or not, doubling the number of choices.', 'w runs from 0 to windows - 1.', 'Fast exponentiation would need only log(windows) squarings.', 'Computing a power with a plain loop.'),
      N(6, 'Doubles the count, keeping it below the modulus.', 'Taking the remainder every step keeps the number small and exact.', 'count * 2 is at most about 2 billion, well inside exact double range.', 'Computing 2 ** windows first would lose precision for big windows.', 'Modular arithmetic inside a loop.'),
      N(8, 'Returns the count of distinct strings, modulo 1,000,000,007.', 'Every subset of windows has been accounted for.', 'count already holds 2^(n - k + 1) mod 1,000,000,007.', 'Returning 2 ** windows without the modulus breaks for long strings.', 'Ending a counting argument.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One doubling per window start, at most n of them, each a constant-time multiply and remainder; only a few numbers are stored.' },
  },
  teaching: {
    statement: 'You have a string s of 0s and 1s and a number k. One move picks any k consecutive characters and flips each of them (0 becomes 1, 1 becomes 0). You may make any number of moves, including none. How many different strings can you end up with? Give the answer modulo 1,000,000,007.',
    inputFormat: 's: a string of the characters 0 and 1. k: a whole number from 1 up to the length of s.',
    outputFormat: 'One whole number: the count of distinct reachable strings, modulo 1,000,000,007.',
    intuition: 'Flips commute and two flips of the same window cancel, so only the set of windows flipped an odd number of times matters. The leftmost flipped window is the first place the string changes, so two different sets can never give the same string. With n - k + 1 windows there are 2^(n - k + 1) sets.',
    bruteForce: 'Breadth-first search from s, trying every window flip from every reached string and storing each new string in a set; the set size is the answer. Exponential in the number of windows.',
    optimal: 'Compute 2^(n - k + 1) modulo 1,000,000,007 by doubling once per window: O(n) time and O(1) memory, and the contents of s do not matter at all.',
    edgeCases: ['k equal to the length of s: one window, so exactly 2 strings (s and its complement).', 'A single character with k = 1: the strings "0" and "1", answer 2.', 'k = 1: every character is its own switch, so all 2^n strings are reachable.', 'The answer never depends on which characters s holds, only on its length and k.'],
    mistakes: ['Forgetting that doing nothing counts, giving 2^(n - k + 1) - 1.', 'Counting n windows instead of n - k + 1.', 'Computing the power in floating point and taking the modulus at the end, which loses exactness for long strings.'],
    hints: ['Does the order of two flips change the result? What do two flips of the same window do?', 'If two different sets of windows are flipped, look at the leftmost window in one set but not the other: can the strings agree there?'],
    interview: 'Start from the state-space search to show the pattern on tiny cases (counts 2, 4, 8 ...), then prove the independence argument and give 2^(n - k + 1) mod p. Mention fast modular exponentiation as an O(log n) refinement.',
  },
  examples: [
    { name: 'Three windows', raw: { s: '0110', k: '2' }, why: 'Four characters and windows of 2 give three switches, so 2^3 = 8 strings; the search meets many strings twice.' },
    { name: 'Single character', raw: { s: '1', k: '1' }, why: 'The smallest input: one window, so the string and its flip, 2 in all.' },
    { name: 'Whole-string window', raw: { s: '10101', k: '5' }, why: 'k equals the length, so only s and its complement are reachable.' },
    { name: 'Every character a switch', raw: { s: '000000', k: '1' }, why: 'With k = 1 all 64 strings of length 6 appear: the largest search allowed here.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const k = randInt(rand, 1, n);
    let s = '';
    for (let i = 0; i < n; i++) s += rand() < 0.5 ? '0' : '1';
    return { s, k: S(k) };
  },
});
