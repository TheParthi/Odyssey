import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz, type TextRow } from '../../basics/kit.js';
import { N, S, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
  readonly k: number;
}

const header = solveNote(
  'returns the alphabetically smallest string that can be reached by repeatedly moving one of the first k letters to the back',
  's (the starting letters) and k (how many front positions may be picked)',
  'A plain function is enough; the work is a search or a short case split.',
  'Rotation and rearrangement puzzles where a small set of moves decides what is reachable.',
);

const range = (n: number): number[] => Array.from({ length: n }, (_, i): number => i);

export const lexicographicallySmallestQueueString = problem<In, string>({
  id: 'lexicographically-smallest-queue-string',
  title: 'Lexicographically Smallest Queue String',
  source: restCredit(1347, 'Lexicographically Smallest Queue String', [tufPage('lexicographically-smallest-queue-string', 'Lexicographically Smallest Queue String')]),
  family: 'string',
  catalogueIds: ['t1347'],
  fields: [
    { name: 's', label: 'String s', hint: 'Lowercase letters a–z, 1 to 5 of them.' },
    { name: 'k', label: 'k', hint: 'A whole number from 1 to the length of s.' },
  ],
  limits: 's has 1–5 lowercase letters; 1 ≤ k ≤ length of s. (The original allows 1,000 letters; five keeps the search over every reachable string small enough to watch.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 5);
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, s.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  oracle({ s, k }) {
    if (k > 1) {
      const counts = new Array<number>(26).fill(0);
      for (const ch of s) counts[ch.charCodeAt(0) - 97] = (counts[ch.charCodeAt(0) - 97] ?? 0) + 1;
      return counts.map((c, x) => String.fromCharCode(97 + x).repeat(c)).join('');
    }
    const n = s.length;
    const d = s + s;
    let i = 0;
    let j = 1;
    let l = 0;
    while (i < n && j < n && l < n) {
      const a = d.charAt(i + l);
      const b = d.charAt(j + l);
      if (a === b) {
        l++;
        continue;
      }
      if (a > b) i += l + 1;
      else j += l + 1;
      if (i === j) j++;
      l = 0;
    }
    const start = Math.min(i, j);
    return d.slice(start, start + n);
  },
  format: (o) => o,
  pic(v, input) {
    const rows: TextRow[] = [{ label: 's', text: input.s, hot: range(input.k) }];
    if (typeof v['cur'] === 'string') rows.push({ label: 'cur', text: v['cur'], hot: typeof v['j'] === 'number' ? [v['j']] : [] });
    if (typeof v['next'] === 'string') rows.push({ label: 'next', text: v['next'], done: [input.s.length - 1] });
    if (typeof v['turned'] === 'string') rows.push({ label: 'turned', text: v['turned'] });
    if (typeof v['best'] === 'string') rows.push({ label: 'best', text: v['best'], done: range(v['best'].length) });
    return textViz(rows, 'the first k positions of s are the ones that may move');
  },
  brute: {
    name: 'Search every reachable string',
    idea: 'Treat each string as a place and each move (take one of the first k letters to the back) as a road. A breadth-first search visits every string that can ever be reached, and the smallest one seen is the answer. No insight needed, but the number of reachable strings can be as large as n!.',
    watch: ['seen', 'queue', 'best', 'i', 'cur', 'j', 'next'],
    listing: `function solve({ s, k }) {
  const seen = new Set([s]);
  const queue = [s];
  let best = s;
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i];
    if (cur < best) {
      best = cur;
    }
    for (let j = 0; j < k; j++) {
      const next = cur.slice(0, j) + cur.slice(j + 1) + cur[j];
      if (seen.has(next)) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates seen, the set of strings already found.', 'Moves can lead back to an old string; without this the search would loop forever.', 'A Set gives constant-time membership tests; it starts with s itself.', 'An array with includes would work but costs a full scan per test.', 'Graph search over states that can repeat.'),
      N(3, 'Creates the queue of strings waiting to be expanded.', 'Breadth-first search expands strings in the order they were found.', 'An array plus a moving index i acts as the queue, so nothing is shifted.', 'A stack (depth-first) would visit the same set in a different order.', 'Breadth-first search with an array as the queue.'),
      N(4, 'Starts best at s, the string with no moves made.', 'Zero moves are allowed, so s itself is a candidate.', 'Every later string is compared with best.', 'Starting from "zzzzz" would also work but needs a length assumption.', 'A running minimum seeded with a real candidate.'),
      N(5, 'Walks through the queue in order, including strings added during the walk.', 'Each found string must be expanded once to find what it leads to.', 'queue.length is re-read every pass, so new strings are picked up.', 'Shifting from the front of the array would cost O(n) each time.', 'Processing a growing work list.'),
      N(6, 'Takes the next string to expand, cur.', 'cur is the state whose moves are tried now.', 'queue[i] reads it without removing anything.', 'Popping from the front would also work but is slower in JavaScript.', 'The dequeue step of a breadth-first search.'),
      N(7, 'Checks whether cur comes before the best so far.', 'The answer is the alphabetically smallest reachable string.', 'JavaScript compares strings letter by letter with <.', 'localeCompare also works but is slower and locale-dependent.', 'Keeping a running minimum over visited states.'),
      N(8, 'Records cur as the new best.', 'It beats every string seen before it.', 'A plain assignment.', 'Collecting all strings and sorting at the end needs more memory.', 'Updating a running minimum.'),
      N(10, 'Tries each allowed move: picking position j among the first k.', 'Every one of these moves gives a possibly new string.', 'j runs from 0 to k - 1.', 'Trying positions beyond k would allow moves the rules forbid.', 'Generating the neighbours of a state.'),
      N(11, 'Builds next: cur with its j-th letter moved to the back.', 'This is exactly one move of the game.', 'The part before j, then the part after j, then the letter at j.', 'Splitting into an array and splicing does the same with more steps.', 'Producing a neighbour state as a new string.'),
      N(12, 'Skips next if it was already found.', 'A string that is already queued or expanded needs no second visit.', 'seen.has answers in constant time.', 'Checking queue.includes would be a linear scan.', 'Avoiding repeated work in graph search.'),
      N(13, 'Marks next as found.', 'Marking on discovery stops it being queued twice.', 'seen.add stores the string.', 'Marking only when expanded would let duplicates enter the queue.', 'The visited-set update of breadth-first search.'),
      N(14, 'Queues next to be expanded later.', 'Its own moves may lead to still smaller strings.', 'push appends it to the end of the array.', 'Expanding it right away (recursion) is depth-first search, which also works.', 'The enqueue step of breadth-first search.'),
      N(17, 'Returns the smallest string seen.', 'Every reachable string has been visited and compared.', 'best holds the minimum after the queue is exhausted.', 'Returning the whole seen set would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n! · k · n)', space: 'O(n! · n)', reason: 'For k ≥ 2 every arrangement of the letters is reachable, up to n! strings; each is expanded with k moves that build strings of length n, and all are stored.' },
  },
  optimal: {
    name: 'Two cases: rotate for k = 1, sort for k ≥ 2',
    idea: 'With k = 1 the only move takes the first letter to the back, so the reachable strings are exactly the rotations of s: try each one. With k ≥ 2 you can swap any two neighbouring letters (park one at the back, rotate round), so every arrangement is reachable and the sorted string is the answer.',
    watch: ['best', 'i', 'turned'],
    listing: `function solve({ s, k }) {
  if (k >= 2) {
    return s.split('').sort().join('');
  }
  let best = s;
  for (let i = 1; i < s.length; i++) {
    const turned = s.slice(i) + s.slice(0, i);
    if (turned < best) {
      best = turned;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Checks whether at least two front positions may be picked.', 'With two choices any two neighbouring letters can be swapped, so every order is reachable.', 'A single comparison of k with 2 splits the problem into its two cases.', 'Running the k = 1 loop for every k would give wrong answers for k ≥ 2.', 'Case analysis that turns a search into a formula.'),
      N(3, 'Returns the letters of s in sorted order.', 'If every arrangement is reachable, the smallest is simply the sorted one.', 'split makes an array of letters, sort orders them, join glues them back.', 'Counting each letter and writing them out is O(n) instead of O(n log n).', 'Rearrangement problems where all permutations are allowed.'),
      N(5, 'Starts best at s, the rotation by zero.', 'Making no move is allowed, so s is a candidate.', 'The loop below tries the other n - 1 rotations.', 'Starting at i = 0 in the loop would compare s with itself once more.', 'A running minimum seeded with the first candidate.'),
      N(6, 'Tries every rotation start i from 1 to n - 1.', 'With k = 1 the reachable strings are exactly the rotations of s.', 'i is how many letters have been moved from the front to the back.', 'Booth\'s algorithm finds the least rotation in O(n), at the cost of a trickier loop.', 'Enumerating all rotations of a string.'),
      N(7, 'Builds turned: s rotated left by i places.', 'This is the string after moving the first letter to the back i times.', 'The tail from i, followed by the first i letters.', 'Taking a slice of length n out of s + s gives the same rotation.', 'Producing a rotation with two slices.'),
      N(8, 'Checks whether this rotation comes before the best so far.', 'The answer is the alphabetically smallest rotation.', 'String comparison with < goes letter by letter.', 'Collecting all rotations and sorting them costs more memory.', 'Keeping a running minimum.'),
      N(9, 'Records turned as the new best.', 'It is smaller than every rotation tried before it.', 'A plain assignment.', 'Storing only the start index i would avoid building strings until the end.', 'Updating a running minimum.'),
      N(12, 'Returns the smallest rotation.', 'All n rotations have been compared.', 'best holds the minimum.', 'Returning i instead would describe the move count, not the string.', 'The end of a scan over candidates.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For k = 1 there are n rotations, each built and compared in O(n); for k ≥ 2 sorting costs O(n log n). One rotation string is kept at a time.' },
  },
  teaching: {
    statement: 'You hold a string s of lowercase letters and a number k. In one move you pick any one of the first k letters and move it to the very end. You may make as many moves as you like, or none. Find the alphabetically smallest string you can end up with.',
    inputFormat: 's: lowercase letters. k: a whole number from 1 to the length of s.',
    outputFormat: 'The smallest reachable string.',
    intuition: 'Ask what the moves can reach. With k = 1, the string only rotates, so the answer is the smallest rotation. With k ≥ 2 you can hold one letter aside by sending the other to the back, which lets you swap neighbours; neighbour swaps can sort anything, so the answer is the letters in sorted order.',
    bruteForce: 'Breadth-first search over every reachable string, keeping the smallest: up to n! strings, each with k moves of O(n) work.',
    optimal: 'Case split. k = 1: try all n rotations, O(n²). k ≥ 2: sort the letters, O(n log n).',
    edgeCases: ['A single letter: no move changes it, so s itself is returned.', 'k = 1 with all letters equal: every rotation is the same string.', 'k equal to the length of s: still just the sorted string.', 'Repeated letters: several moves lead to the same string, so a search must remember what it has seen.'],
    mistakes: ['Sorting when k = 1: rotations cannot reorder letters freely.', 'Thinking k ≥ 2 only helps a little and searching anyway, which explodes for long strings.', 'Rotating the wrong way, or comparing rotations as numbers instead of letter by letter.'],
    hints: ['With k = 1, which strings can you reach at all?', 'With k = 2, can you swap two letters that sit next to each other?'],
    interview: 'Start by describing the reachable set for k = 1 and for k = 2; prove the k ≥ 2 case with the neighbour-swap argument. Mention that the least rotation can be found in O(n) (Booth or the two-pointer "minimum representation" method) if n is large.',
  },
  examples: [
    { name: 'k = 1: rotations only', raw: { s: 'cabca', k: '1' }, why: 'Only the front letter can move, so the answer is the smallest of the five rotations.' },
    { name: 'k = 2: full sort', raw: { s: 'dbca', k: '2' }, why: 'Two front choices make every order reachable, so the letters come out sorted.' },
    { name: 'One letter', raw: { s: 'q', k: '1' }, why: 'The smallest input: the only move gives back the same string.' },
    { name: 'k = 1, repeated letters', raw: { s: 'baba', k: '1' }, why: 'Two rotations are equal, so the search meets strings it has already seen.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const s = randWord(rand, n, rand() < 0.6 || n === 5 ? 'abcd' : 'abcdefg');
    const k = rand() < 0.4 ? 1 : randInt(rand, 1, n);
    return { s, k: S(k) };
  },
});
