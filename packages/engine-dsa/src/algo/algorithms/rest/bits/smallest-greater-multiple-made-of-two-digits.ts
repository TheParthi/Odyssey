import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, nums, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly k: number;
  readonly digit1: number;
  readonly digit2: number;
}

const CAP = 99999;

const header = solveNote(
  'returns the smallest multiple of k above k written only with digit1 and digit2, or -1 if none fits under the cap',
  'k, digit1 and digit2',
  'A plain function with an array used as a queue; no class is needed.',
  'Searching numbers built from a restricted set of digits, smallest first.',
);

export const smallestGreaterMultipleMadeOfTwoDigits = problem<In, number>({
  id: 'smallest-greater-multiple-made-of-two-digits',
  title: 'Smallest Greater Multiple Made of Two Digits',
  source: restCredit(670, 'Smallest Greater Multiple Made of Two Digits', [
    tufPage('smallest-greater-multiple-made-of-two-digits', 'Smallest Greater Multiple Made of Two Digits'),
    doocs(1999, 'Smallest Greater Multiple Made of Two Digits'),
    leetcode('smallest-greater-multiple-made-of-two-digits', 1999, 'Smallest Greater Multiple Made of Two Digits'),
  ]),
  family: 'bits',
  catalogueIds: ['t0670'],
  fields: [
    { name: 'k', label: 'k', hint: 'A whole number from 1 to 1000.' },
    { name: 'digit1', label: 'digit1', hint: 'One digit, 0 to 9.' },
    { name: 'digit2', label: 'digit2', hint: 'One digit, 0 to 9 (may equal digit1).' },
  ],
  limits: 'k from 1 to 1000; each digit 0 to 9. The answer must be at most 99,999 here, otherwise -1. (The original allows any answer that fits a signed 32-bit integer, up to 2,147,483,647; the five-digit cap keeps the list-every-number method short enough to watch.)',
  parse(raw): Parsed<In> {
    const k = intValue(raw['k'], 'k', 1, 1000);
    if (!k.ok) return k;
    const a = intValue(raw['digit1'], 'digit1', 0, 9);
    if (!a.ok) return a;
    const b = intValue(raw['digit2'], 'digit2', 0, 9);
    if (!b.ok) return b;
    return { ok: true, input: { k: k.input, digit1: a.input, digit2: b.input } };
  },
  oracle({ k, digit1, digit2 }) {
    const chars = [...new Set([S(digit1), S(digit2)])];
    const words: string[] = [];
    const grow = (w: string): void => {
      if (w.length > 0 && w[0] !== '0') words.push(w);
      if (w.length < 5) for (const c of chars) grow(w + c);
    };
    grow('');
    const ok = words.map(Number).filter((v) => v > k && v % k === 0 && v <= CAP);
    return ok.length === 0 ? -1 : Math.min(...ok);
  },
  format: (o) => S(o),
  pic(v) {
    const queue = nums(v['queue']);
    const head = typeof v['head'] === 'number' ? v['head'] : 0;
    const marks: Record<string, number> = {};
    if (head > 0 && head <= queue.length) marks['x'] = head - 1;
    if (head < queue.length) marks['head'] = head;
    return arrayViz(queue, { marks, highlight: head > 0 ? [head - 1] : [], settled: Array.from({ length: Math.max(0, head - 1) }, (_, t) => t) });
  },
  brute: {
    name: 'List every allowed number, smallest first',
    idea: 'Build the numbers made of the two digits in increasing order with a queue: 1-digit ones first, then each number followed by each digit. Check every number as it comes out; the first that is above k and divisible by k is the answer. Up to 2 + 4 + … + 32 = 62 numbers are listed.',
    watch: ['head', 'x', 'y', 'queue'],
    listing: `function solve({ k, digit1, digit2 }) {
  const ds = digit1 === digit2 ? [digit1] : [Math.min(digit1, digit2), Math.max(digit1, digit2)];
  const queue = [];
  let head = 0;
  let x = 0;
  let y = 0;
  for (const d of ds) {
    if (d > 0) queue.push(d);
  }
  while (head < queue.length) {
    x = queue[head];
    head++;
    if (x > k && x % k === 0) return x;
    for (const d of ds) {
      y = x * 10 + d;
      if (y <= 99999) queue.push(y);
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Lists the allowed digits once each, smallest first.', 'Appending digits in increasing order keeps the queue in increasing numeric order.', 'A ternary drops the repeat when both digits are equal.', 'A Set would also remove the repeat, but then needs sorting.', 'Preparing the alphabet of a digit enumeration.'),
      N(3, 'Creates the queue of numbers still to check.', 'Numbers come out in the order they went in, which is increasing order here.', 'A plain array; head marks the front instead of shift().', 'shift() would re-index the whole array on every removal.', 'Breadth-first listing of numbers by length.'),
      N(4, 'Puts the queue front at index 0.', 'head moves forward as numbers are taken out.', 'An index into the array instead of removing elements.', 'A linked queue would avoid the growing array but adds code.', 'A cheap array-backed queue.'),
      N(5, 'Declares x, the number being checked.', 'Declared before the loop so the trace can show it on every step.', 'It is overwritten by each number taken from the queue.', 'A const inside the loop would hide it between passes.', 'Loop variables visible in a trace.'),
      N(6, 'Declares y, a longer number built from x.', 'Each x makes one longer number per allowed digit.', 'It is overwritten for each digit appended.', 'A const inside the inner loop would hide it from the trace.', 'Building children in a breadth-first search.'),
      N(7, 'Goes through the allowed digits to seed the queue.', 'The shortest numbers are the single digits.', 'for … of visits the one or two digits in increasing order.', 'Hard-coding both pushes would repeat a digit when they are equal.', 'Seeding a breadth-first search.'),
      N(8, 'Queues the digit if it is not 0.', 'A number cannot start with 0, and 0 itself is never above k.', 'd > 0 filters the leading zero.', 'Allowing 0 would create numbers like 05, which are not new.', 'Excluding leading zeros.'),
      N(10, 'Keeps checking while numbers remain in the queue.', 'Every allowed number up to five digits is listed and checked in order.', 'head < queue.length means there is an unchecked number.', 'Recursion by length would also work but loses the simple increasing order.', 'The main loop of a breadth-first search.'),
      N(11, 'Takes the smallest unchecked number.', 'The queue is in increasing order, so the front is the smallest left.', 'Read at index head.', 'Sorting a collected list afterwards would do the same with more work.', 'Taking the front of a queue.'),
      N(12, 'Moves the front past it.', 'The next pass must take the next number.', 'head grows by one.', 'shift() would do the same but costs a re-index.', 'Advancing an array-backed queue.'),
      N(13, 'Returns x if it is above k and a multiple of k.', 'Numbers arrive in increasing order, so the first one that passes is the smallest.', 'x % k === 0 tests divisibility; x > k excludes k itself.', 'Forgetting x > k would wrongly return k when k is made of the digits.', 'Stopping at the first hit of an ordered search.'),
      N(14, 'Tries appending each allowed digit to x.', 'Every longer allowed number is some shorter one with a digit added.', 'Digits go in increasing order.', 'Prepending digits would break the increasing order.', 'Expanding a node in breadth-first search.'),
      N(15, 'Builds y by writing digit d after x.', 'Multiplying by 10 shifts x left one decimal place.', 'x * 10 + d, with no strings involved.', 'String concatenation then Number() does the same more slowly.', 'Appending a decimal digit.'),
      N(16, 'Queues y if it stays within five digits.', 'The search space is capped at 99,999 so it always ends.', 'Larger numbers are simply not queued.', 'The original cap is 2^31 - 1, over twenty thousand times larger.', 'Bounding a search that could run forever.'),
      N(19, 'Returns -1: no allowed number under the cap works.', 'The queue ran empty without a hit.', 'This covers digits that can never form a multiple and answers beyond the cap.', 'Throwing an error would not match the expected -1.', 'Reporting "impossible" from an exhausted search.'),
    ],
    complexity: { time: 'O(2^L)', space: 'O(2^L)', reason: 'With L the most digits allowed (5 here, 10 under the original 32-bit cap), up to 2 + 4 + … + 2^L numbers are listed and stored in the queue.' },
  },
  optimal: {
    name: 'Same order, but skip repeated remainders',
    idea: 'Two numbers above k with the same remainder modulo k grow the same way: appending the same digits keeps their remainders equal, and the smaller one stays smaller. So once a number above k with some remainder is queued, any later (larger) number with that remainder can be dropped. At most k remainders survive, so the search no longer doubles with every digit.',
    watch: ['head', 'x', 'y', 'queue', 'seen'],
    listing: `function solve({ k, digit1, digit2 }) {
  const ds = digit1 === digit2 ? [digit1] : [Math.min(digit1, digit2), Math.max(digit1, digit2)];
  const queue = [];
  const seen = new Set();
  let head = 0;
  let x = 0;
  let y = 0;
  for (const d of ds) {
    if (d > 0) queue.push(d);
  }
  while (head < queue.length) {
    x = queue[head];
    head++;
    if (x > k && x % k === 0) return x;
    for (const d of ds) {
      y = x * 10 + d;
      if (y > 99999) break;
      if (y > k && seen.has(y % k)) continue;
      if (y > k) seen.add(y % k);
      queue.push(y);
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Lists the allowed digits once each, smallest first.', 'Increasing digits keep the queue in increasing numeric order.', 'A ternary drops the repeat when both digits are equal.', 'A Set would also remove the repeat, but then needs sorting.', 'Preparing the alphabet of a digit enumeration.'),
      N(3, 'Creates the queue of numbers still to check.', 'Numbers leave the queue in increasing order, so the first hit is the smallest.', 'A plain array with a head index.', 'shift() would re-index the array on every removal.', 'Breadth-first listing of numbers.'),
      N(4, 'Creates the set of remainders already claimed.', 'A remainder seen on a smaller number above k makes any larger number with it useless.', 'A Set of remainders modulo k, at most k of them.', 'A boolean array of size k works the same and is faster for large k.', 'Visited states in a breadth-first search over remainders.'),
      N(5, 'Puts the queue front at index 0.', 'head moves forward as numbers are taken out.', 'An index instead of removing elements.', 'A linked queue avoids the growing array but adds code.', 'A cheap array-backed queue.'),
      N(6, 'Declares x, the number being checked.', 'Declared before the loop so the trace can show it on every step.', 'Overwritten by each number taken from the queue.', 'A const inside the loop would hide it between passes.', 'Loop variables visible in a trace.'),
      N(7, 'Declares y, a longer number built from x.', 'Each x makes at most one longer number per allowed digit.', 'Overwritten for each digit appended.', 'A const inside the inner loop would hide it from the trace.', 'Building children in a breadth-first search.'),
      N(8, 'Goes through the allowed digits to seed the queue.', 'The shortest numbers are the single digits.', 'for … of visits the digits in increasing order.', 'Hard-coding both pushes would repeat a digit when they are equal.', 'Seeding a breadth-first search.'),
      N(9, 'Queues the digit if it is not 0.', 'A number cannot start with 0.', 'd > 0 filters the leading zero.', 'Allowing 0 would create numbers like 05, which are not new.', 'Excluding leading zeros.'),
      N(11, 'Keeps checking while numbers remain in the queue.', 'Every number that could still be the answer gets checked in increasing order.', 'head < queue.length means an unchecked number remains.', 'Recursion would lose the simple smallest-first order.', 'The main loop of a breadth-first search.'),
      N(12, 'Takes the smallest unchecked number.', 'The queue is in increasing order, so the front is the smallest left.', 'Read at index head.', 'Sorting afterwards would do the same with more work.', 'Taking the front of a queue.'),
      N(13, 'Moves the front past it.', 'The next pass must take the next number.', 'head grows by one.', 'shift() would do the same but costs a re-index.', 'Advancing an array-backed queue.'),
      N(14, 'Returns x if it is above k and a multiple of k.', 'Numbers arrive in increasing order, so the first one that passes is the smallest.', 'x % k === 0 tests divisibility; x > k excludes k itself.', 'Dropping x > k would wrongly return k when k is made of the digits.', 'Stopping at the first hit of an ordered search.'),
      N(15, 'Tries appending each allowed digit to x.', 'Every longer allowed number is a shorter one with a digit added.', 'Digits go in increasing order.', 'Prepending digits would break the increasing order.', 'Expanding a node in breadth-first search.'),
      N(16, 'Builds y by writing digit d after x.', 'Multiplying by 10 shifts x left one decimal place.', 'x * 10 + d, with no strings involved.', 'String concatenation then Number() is slower.', 'Appending a decimal digit.'),
      N(17, 'Stops appending once y passes the cap.', 'A larger digit would only make y larger, so the rest of the digits are skipped too.', 'break leaves the inner loop.', 'continue would test the larger digit for nothing.', 'Bounding a search that could run forever.'),
      N(18, 'Skips y if a smaller number above k already has its remainder.', 'That smaller number, extended the same way, always gives a smaller number with the same remainder, so y can never be the answer first.', 'y % k is the remainder; the set says whether it is taken.', 'Pruning numbers not above k would be wrong: k itself may be the only number with remainder 0 so far.', 'Pruning dominated states by remainder.'),
      N(19, 'Claims this remainder for y.', 'Later numbers with the same remainder are larger and now dominated.', 'Only numbers above k claim, so they really are candidates.', 'Claiming for numbers below k could hide the true answer, as in k = 4 with digits 0 and 4.', 'Marking a state visited when it is queued.'),
      N(20, 'Queues y at the back of the queue.', 'It may be the answer or lead to it.', 'push adds it at the back, keeping increasing order.', 'Checking y here instead of when it leaves the queue also works but repeats the test code.', 'Adding a child in breadth-first search.'),
      N(23, 'Returns -1: no allowed number under the cap works.', 'The queue ran empty without a hit.', 'Covers impossible digit pairs and answers beyond the cap.', 'Throwing an error would not match the expected -1.', 'Reporting "impossible" from an exhausted search.'),
    ],
    complexity: { time: 'O(k)', space: 'O(k)', reason: 'Each remainder modulo k is claimed by at most one queued number above k, plus the few numbers not above k; each queued number tries at most two digits.' },
  },
  teaching: {
    statement: 'Given k and two digits, find the smallest number that is strictly greater than k, is a multiple of k, and is written using only those digits (one or both of them). If there is none within the size cap, return -1.',
    inputFormat: 'k: a whole number from 1 to 1000. digit1, digit2: digits from 0 to 9 (they may be equal).',
    outputFormat: 'One whole number: the smallest such multiple, or -1 when none exists up to 99,999 (2,147,483,647 in the original).',
    intuition: 'The numbers you may write form a tree: each number has one child per allowed digit appended. Walking it level by level, smallest digit first, visits them in increasing order, so the first multiple of k above k is the answer. Only the remainder modulo k matters for the future, so a later number repeating a remainder can be dropped.',
    bruteForce: 'List every allowed number up to the cap in increasing order and test each one: O(2^L) for L digits.',
    optimal: 'The same breadth-first walk, keeping only the first number above k for each remainder modulo k: O(k) numbers at most.',
    edgeCases: ['Both digits 0 → nothing can be written, so -1.', 'k itself is made of the digits → it does not count; the answer must be strictly greater.', 'k = 1 → the smallest allowed number above 1.', 'No multiple exists at all, such as k = 10 with digits 1 and 3 (nothing ends in 0) → -1.', 'A multiple exists but is too long (k = 999 with only the digit 1) → -1.'],
    mistakes: ['Returning k when k itself uses the allowed digits.', 'Allowing a leading 0, which creates duplicates such as 05.', 'Searching multiples of k one by one with no stopping rule, which never ends on impossible inputs.', 'Pruning by remainder before the numbers exceed k.'],
    hints: ['How can you list the allowed numbers in increasing order without sorting?', 'If two allowed numbers above k leave the same remainder modulo k, which one is worth extending?'],
    interview: 'State that the answer must be strictly greater than k and bounded (the 32-bit limit in the original). Start with the breadth-first listing; then add the remainder pruning to show you can bound the work by k.',
  },
  examples: [
    { name: 'Digits 0 and 1, k = 7', raw: { k: '7', digit1: '0', digit2: '1' }, why: 'Several short numbers fail first; 1001 = 7 × 143 is the answer.' },
    { name: 'One digit only', raw: { k: '3', digit1: '4', digit2: '4' }, why: 'Equal digits: the candidates are 4, 44, 444, and 444 = 3 × 148.' },
    { name: 'Nothing ends in 0', raw: { k: '10', digit1: '1', digit2: '3' }, why: 'No multiple of 10 can be written; remainder pruning ends the search early.' },
    { name: 'Too long for the cap', raw: { k: '999', digit1: '1', digit2: '1' }, why: 'Only 1, 11, …, 11111 can be written and none is a multiple of 999, so -1.' },
    { name: 'Both digits zero', raw: { k: '1', digit1: '0', digit2: '0' }, why: 'No number can be written at all: -1 at once.' },
  ],
  generate(rand) {
    const r = rand();
    const k = r < 0.3 ? randInt(rand, 1, 12) : r < 0.5 ? 10 * randInt(rand, 1, 100) : randInt(rand, 1, 1000);
    return { k: S(k), digit1: S(randInt(rand, 0, 9)), digit2: S(rand() < 0.15 ? 0 : randInt(rand, 0, 9)) };
  },
});
