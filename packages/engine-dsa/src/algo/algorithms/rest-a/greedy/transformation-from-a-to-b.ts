import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intValue, page, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const MAX_B = 2000;

const header = solveNote(
  'returns the chain of numbers from a to b using only "double it" and "write a 1 after it", or an empty list if b cannot be reached',
  'a (the start) and b (the target)',
  'A plain function; the numbers are small enough to hold in arrays and a Map.',
  'Checking whether a target value can be produced by a fixed set of growth steps, and showing the steps.',
);

const nums = (x: unknown): number[] => (Array.isArray(x) ? x.filter((y): y is number => typeof y === 'number') : []);

export const transformationFromAToB = problem<In, number[]>({
  id: 'transformation-from-a-to-b',
  title: 'Transformation: from A to B',
  source: restCredit(1192, 'Transformation: from A to B', [
    tufPage('transformation-from-a-to-b', 'Transformation: from A to B'),
    page('Codeforces 727A (a similar task)', 'https://codeforces.com/problemset/problem/727/A', 'related'),
  ]),
  family: 'greedy',
  catalogueIds: ['t1192'],
  fields: [
    { name: 'a', label: 'Start a', hint: `A whole number from 1 to ${S(MAX_B - 1)}.` },
    { name: 'b', label: 'Target b', hint: `A whole number from 2 to ${S(MAX_B)}, larger than a.` },
  ],
  limits: `1 ≤ a < b ≤ ${S(MAX_B)}. (The original allows b up to 10^9; a small b keeps the forward search short enough to watch.)`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, MAX_B - 1);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 2, MAX_B);
    if (!b.ok) return b;
    if (b.input <= a.input) return err('b', `b must be larger than a (${S(a.input)}); both operations only make numbers bigger.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const go = (x: number): number[] | null => {
      if (x === b) return [b];
      if (x > b) return null;
      const viaDouble = go(x * 2);
      if (viaDouble !== null) return [x, ...viaDouble];
      const viaOne = go(x * 10 + 1);
      return viaOne === null ? null : [x, ...viaOne];
    };
    return go(a) ?? [];
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v) {
    if (Array.isArray(v['queue'])) {
      const q = nums(v['queue']);
      const head = typeof v['head'] === 'number' ? v['head'] : 0;
      const marks: Record<string, number> = {};
      if (head < q.length) marks['head'] = head;
      return arrayViz(q, { marks, highlight: Object.values(marks), settled: Array.from({ length: Math.min(head, q.length) }, (_, k): number => k) });
    }
    const path = nums(v['path']);
    return arrayViz(path, { highlight: path.length === 0 ? [] : [path.length - 1] });
  },
  brute: {
    name: 'Search forward from a (breadth-first)',
    idea: 'From a, try both operations on every number reached, never going above b, and remember which number each one came from. If b is reached, follow those links back to a. It explores every reachable number up to b, without using the fact that each number has at most one possible parent.',
    watch: ['queue', 'head', 'x', 'y', 'from', 'path'],
    listing: `function solve({ a, b }) {
  const from = new Map();
  from.set(a, 0);
  const queue = [a];
  let head = 0;
  while (head < queue.length) {
    const x = queue[head];
    head++;
    if (x === b) {
      break;
    }
    for (const y of [x * 2, x * 10 + 1]) {
      if (y <= b && !from.has(y)) {
        from.set(y, x);
        queue.push(y);
      }
    }
  }
  if (!from.has(b)) {
    return [];
  }
  const path = [b];
  while (path[0] !== a) {
    path.unshift(from.get(path[0]));
  }
  return path;
}`,
    notes: [
      header,
      N(2, 'Makes a Map from each reached number to the number it was made from.', 'The chain is rebuilt from these links at the end.', 'A Map keyed by number; it also tells which numbers were already reached.', 'A plain array indexed by value would also work for values up to b.', 'Recording parents during a graph search.'),
      N(3, 'Marks a as reached, with 0 as a "no parent" placeholder.', 'The start must not be added again, and the walk back stops at a.', 'from.set stores a with the value 0, which no real number equals.', 'A separate Set of seen numbers plus a parent Map would also work.', 'Seeding a search with its source.'),
      N(4, 'Starts the queue with a alone.', 'Breadth-first search handles numbers in the order they were reached.', 'An ordinary array used as a queue.', 'A stack (depth-first) would find b too, just in a different order.', 'Starting a breadth-first search.'),
      N(5, 'Points head at the front of the queue.', 'Reading from an index avoids the cost of shift() on an array.', 'head counts how many numbers have been handled.', 'queue.shift() is simpler but moves every element each time.', 'An index-based queue.'),
      N(6, 'Keeps going while some reached number has not been handled.', 'When the queue runs dry, every number reachable without passing b has been seen.', 'head < queue.length means items are waiting.', 'Stopping as soon as b is pushed would save a few steps.', 'The main loop of a breadth-first search.'),
      N(7, 'Takes the next number x from the front of the queue.', 'Numbers are handled in the order they were reached.', 'Reads queue[head].', 'Popping from the end would turn this into a depth-first search.', 'Dequeuing in a breadth-first search.'),
      N(8, 'Moves head past x.', 'x is now handled and must not be read again.', 'head grows by one.', 'shift() would remove x instead.', 'Advancing an index-based queue.'),
      N(9, 'Checks whether x is the target b.', 'Once b is reached there is nothing left to discover.', 'A single equality test.', 'Without it the search still finishes, just with extra work.', 'An early exit in a search.'),
      N(10, 'Stops the search at b.', 'Its parent link is already stored, so the chain can be rebuilt.', 'break leaves the while loop.', 'A flag tested in the loop condition does the same.', 'Ending a search once the goal is found.'),
      N(12, 'Tries both moves from x: double it, or write a 1 after it.', 'These are the only two operations allowed.', 'A two-element array of the results, read in order.', 'Two separate if blocks repeat the same code.', 'Expanding a node\'s neighbours in a search.'),
      N(13, 'Keeps y only if it does not pass b and is new.', 'Both moves only make numbers larger, so anything above b can never come back down.', 'y <= b, and the Map has no entry for y yet.', 'Allowing repeats would make the queue grow without bound.', 'Pruning a search with a bound and a visited set.'),
      N(14, 'Records x as the number y was made from.', 'The walk back from b uses these links.', 'from.set(y, x) links the new number to x.', 'Storing the whole chain per number would copy arrays at each step.', 'Storing a parent pointer.'),
      N(15, 'Adds y to the back of the queue.', 'It is handled after everything reached before it.', 'queue.push(y) appends y at the back.', 'Handling it immediately would be depth-first.', 'Enqueuing in a breadth-first search.'),
      N(19, 'Checks whether b was ever reached.', 'If it was not, no chain exists.', 'from.has(b) is false when b never got a parent link.', 'Checking x === b after the loop fails when the queue ended on another number.', 'Detecting an unreachable goal.'),
      N(20, 'Returns an empty list for an unreachable b.', 'The problem asks for an empty answer when there is no chain.', 'An empty array literal.', 'Returning null would need a different output format.', 'Reporting failure of a search.'),
      N(22, 'Starts the chain at b.', 'The chain is built backwards, from the target to the start.', 'A one-element array.', 'Building it forwards needs the links in the other direction.', 'Rebuilding a path from parent pointers.'),
      N(23, 'Keeps stepping back while the front of the chain is not a.', 'Every link leads one step closer to a.', 'path[0] is the earliest number found so far.', 'Pushing and reversing at the end is cheaper for long chains.', 'Walking parent pointers to the source.'),
      N(24, 'Puts the parent of the front number at the front.', 'This extends the chain one step back toward a.', 'from.get(path[0]) read from the Map, then unshift.', 'push followed by one reverse() avoids moving the array each time.', 'Rebuilding a path from parent pointers.'),
      N(26, 'Returns the chain from a to b.', 'It starts at a and every step is one allowed operation.', 'path is already in forward order.', 'Returning only its length is a different question.', 'Returning a reconstructed path.'),
    ],
    complexity: { time: 'O(b)', space: 'O(b)', reason: 'Each number up to b is queued at most once and handled with two tries; the Map and queue hold at most b numbers.' },
  },
  optimal: {
    name: 'Walk backward from b: each number has at most one parent',
    idea: 'Read the operations in reverse. An even number can only come from halving (writing a 1 makes odd numbers). An odd number can only come from removing a final 1, and only if its last digit is 1. So from b there is never a choice: undo one step at a time until reaching a, or fail.',
    watch: ['x', 'path'],
    listing: `function solve({ a, b }) {
  const path = [b];
  let x = b;
  while (x > a) {
    if (x % 2 === 0) {
      x = x / 2;
    } else if (x % 10 === 1) {
      x = (x - 1) / 10;
    } else {
      return [];
    }
    path.push(x);
  }
  if (x !== a) {
    return [];
  }
  return path.reverse();
}`,
    notes: [
      header,
      N(2, 'Starts the chain with the target b.', 'The chain is collected from b backwards and turned around at the end.', 'A one-element array.', 'unshift at each step would keep it in order but costs more.', 'Collecting a path while walking backwards.'),
      N(3, 'Starts the current number x at b.', 'x is undone one operation at a time.', 'A plain copy of b.', 'Changing b itself would lose the target value.', 'A cursor for a backward walk.'),
      N(4, 'Keeps undoing while x is still above a.', 'Undoing only makes x smaller, so once x is at or below a the walk is over.', 'x > a compares the current number with the start.', 'Looping until x reaches 0 would walk past a needlessly.', 'The loop of a deterministic backward walk.'),
      N(5, 'Checks whether x is even.', 'Writing a 1 always gives an odd number, so an even x must have been doubled.', 'x % 2 === 0 tests the last bit.', 'Checking the last digit first would not change the result: the cases never overlap.', 'Identifying the only operation that could have produced a number.'),
      N(6, 'Halves x to undo a doubling.', 'This is the only number that doubles to x.', 'x / 2 is exact because x is even.', 'x >> 1 does the same for small numbers.', 'Undoing one step of a forward process.'),
      N(7, 'Checks whether x is odd and ends in the digit 1.', 'Only then could x have been made by writing a 1 after a smaller number.', 'x % 10 === 1 reads the last decimal digit.', 'Converting to a string and checking the last character is slower.', 'Identifying the only operation that could have produced a number.'),
      N(8, 'Removes the final 1 from x.', 'This is the only number that becomes x after writing a 1.', '(x - 1) / 10 is exact because x ends in 1.', 'Math.floor(x / 10) gives the same value here.', 'Undoing one step of a forward process.'),
      N(10, 'Returns an empty list: x is odd but does not end in 1.', 'No allowed operation produces such a number, so b is unreachable.', 'An empty array literal.', 'Breaking and testing afterwards would also work, with an extra check.', 'Failing fast in a backward walk.'),
      N(12, 'Adds the new x to the chain.', 'It is the number one step before the previous one.', 'push keeps the chain in backward order.', 'unshift would keep forward order at a higher cost.', 'Collecting a path while walking backwards.'),
      N(14, 'Checks whether the walk stopped exactly at a.', 'The walk can jump below a (for example by halving), which means a is not on the only possible chain.', 'x !== a after the loop.', 'Checking inside the loop would need the same comparison each pass.', 'Verifying the end of a backward walk.'),
      N(15, 'Returns an empty list: the only chain into b misses a.', 'Every number has at most one parent, so there is no other chain to try.', 'An empty array literal.', 'Searching forward instead (the brute force) would just confirm it.', 'Reporting an unreachable start.'),
      N(17, 'Returns the chain turned into forward order.', 'The answer must start at a and end at b.', 'reverse() flips the backward list in place.', 'Building the chain with unshift would avoid this step.', 'Finishing a path collected backwards.'),
    ],
    complexity: { time: 'O(log b)', space: 'O(log b)', reason: 'Every undo at least halves x, so there are at most about log2(b) steps, and the chain stores one number per step.' },
  },
  teaching: {
    statement: 'You start with a positive number a and want to reach a larger number b. Two moves are allowed: multiply the current number by 2, or write the digit 1 at its end (x becomes 10x + 1). Return the numbers you pass through, from a to b, or an empty list if b cannot be reached.',
    inputFormat: 'a: the starting number. b: the target number, larger than a.',
    outputFormat: 'A list of numbers starting with a and ending with b, each made from the one before by one move; or [] when impossible.',
    intuition: 'Going forward there are two choices at every step, but going backward there are none. An even number cannot end in 1, so it must have been doubled; an odd number must end in 1 to have been made at all. Undo moves from b until you hit a, drop below it, or get stuck.',
    bruteForce: 'Breadth-first search forward from a over every number up to b, remembering parents, then walk back from b: O(b) time and memory.',
    optimal: 'Walk backward from b, halving even numbers and stripping a final 1 from odd ones, until reaching a or failing: O(log b) time.',
    edgeCases: ['b reached in one move, such as a = 4, b = 41.', 'An odd b not ending in 1 (for example 35) → [] immediately.', 'The backward walk jumps past a: a = 5, b = 8 halves to 4 → [].', 'A long chain that mixes both moves.'],
    mistakes: ['Searching forward with no bound, so the queue never empties.', 'Undoing "write a 1" on an odd number that does not end in 1.', 'Forgetting to check that the backward walk lands exactly on a.'],
    hints: ['Which of the two moves can produce an even number?', 'Given b, how many numbers could have been just before it?'],
    interview: 'Point out that the forward graph branches but the backward one does not, so the path is unique when it exists. Mention the forward search as the baseline, then the O(log b) backward walk.',
  },
  examples: [
    { name: 'Mixed chain', raw: { a: '3', b: '124' }, why: 'Undoing gives 124 → 62 → 31 → 3, so the chain is 3, 31, 62, 124 and uses both moves.' },
    { name: 'Stuck on an odd number', raw: { a: '7', b: '30' }, why: '30 halves to 15, which is odd but does not end in 1, so nothing could have made it: [].' },
    { name: 'Jumps past a', raw: { a: '5', b: '8' }, why: '8 halves to 4, which is below 5, so the only chain into 8 misses 5: [].' },
    { name: 'One move', raw: { a: '4', b: '41' }, why: 'The smallest real chain: writing a 1 after 4 gives 41 directly.' },
  ],
  generate(rand) {
    const a = randInt(rand, 1, rand() < 0.5 ? 20 : 300);
    if (rand() < 0.6) {
      let x = a;
      const steps = randInt(rand, 1, 6);
      for (let k = 0; k < steps; k++) {
        const y = rand() < 0.6 ? x * 2 : x * 10 + 1;
        if (y > MAX_B) break;
        x = y;
      }
      if (x > a) return { a: S(a), b: S(x) };
    }
    const b = randInt(rand, a + 1, Math.min(MAX_B, a + randInt(rand, 1, 400)));
    return { a: S(a), b: S(b) };
  },
});
