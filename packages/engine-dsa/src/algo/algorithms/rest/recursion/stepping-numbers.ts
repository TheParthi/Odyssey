import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly low: number;
  readonly high: number;
}

const MAX_V = 1000;
const MAX_SPAN = 100;

const header = solveNote(
  'lists, smallest first, every number from low to high whose neighbouring digits always differ by exactly 1',
  'low and high',
  'A plain function; the numbers are generated or tested without any class.',
  'Generating numbers with a digit pattern instead of testing every number.',
);

export const steppingNumbers = problem<In, number[]>({
  id: 'stepping-numbers',
  title: 'Stepping Numbers',
  source: restCredit(617, 'Stepping Numbers', [
    page('TakeUForward practice page: "Stepping Numbers"', 'https://takeuforward.org/practice/dsa/stepping-numbers'),
    doocs(1215, 'Stepping Numbers'),
    leetcode('stepping-numbers', 1215, 'Stepping Numbers'),
  ]),
  family: 'recursion',
  catalogueIds: ['t0617'],
  fields: [
    { name: 'low', label: 'low', hint: `A whole number from 0 to ${S(MAX_V)}, the start of the range (included).` },
    { name: 'high', label: 'high', hint: `A whole number from low to ${S(MAX_V)}, at most ${S(MAX_SPAN)} above low (included).` },
  ],
  limits: `0 ≤ low ≤ high ≤ ${S(MAX_V)} and high − low ≤ ${S(MAX_SPAN)}. (The original allows high up to 2·10⁹; the small window keeps the test-every-number version within the step budget.)`,
  parse(raw): Parsed<In> {
    const low = intValue(raw['low'], 'low', 0, MAX_V);
    if (!low.ok) return low;
    const high = intValue(raw['high'], 'high', 0, MAX_V);
    if (!high.ok) return high;
    if (high.input < low.input) return err('high', `high (${S(high.input)}) must not be below low (${S(low.input)}).`);
    if (high.input - low.input > MAX_SPAN) return err('high', `high may be at most ${S(MAX_SPAN)} above low here; it is ${S(high.input - low.input)} above.`);
    return { ok: true, input: { low: low.input, high: high.input } };
  },
  oracle({ low, high }) {
    const out: number[] = [];
    for (let v = low; v <= high; v++) {
      const s = S(v);
      let good = true;
      for (let k = 1; k < s.length; k++) if (Math.abs(s.charCodeAt(k) - s.charCodeAt(k - 1)) !== 1) good = false;
      if (good) out.push(v);
    }
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic(v) {
    if (Array.isArray(v['queue'])) {
      const q = v['queue'] as number[];
      const marks: Record<string, number> = {};
      if (typeof v['head'] === 'number' && v['head'] < q.length) marks['head'] = v['head'];
      const h = typeof v['head'] === 'number' ? v['head'] : 0;
      return arrayViz(q, { marks, highlight: Object.values(marks), settled: q.flatMap((_, k) => (k < h ? [k] : [])) });
    }
    const r = Array.isArray(v['result']) ? (v['result'] as number[]) : [];
    return arrayViz(r, { settled: r.map((_, k) => k) });
  },
  brute: {
    name: 'Test every number in the range',
    idea: 'Walk v from low to high. Peel the digits of v off from the right and compare each with the one before it; if every neighbouring pair differs by exactly 1, v is a stepping number. Cost grows with the width of the range, not with how many answers exist.',
    watch: ['v', 'x', 'last', 'ok', 'result'],
    listing: `function solve({ low, high }) {
  const result = [];
  let x = 0;
  let last = 0;
  let ok = true;
  for (let v = low; v <= high; v++) {
    x = Math.floor(v / 10);
    last = v % 10;
    ok = true;
    while (x > 0 && ok) {
      ok = Math.abs(x % 10 - last) === 1;
      last = x % 10;
      x = Math.floor(x / 10);
    }
    if (ok) {
      result.push(v);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the list of stepping numbers found, result.', 'Numbers are tested in increasing order, so result comes out sorted.', 'An empty array, pushed to when a number passes.', 'Collecting into a set and sorting later is unnecessary here.', 'Filtering a range of candidates.'),
      N(3, 'Prepares x, the digits of v not yet compared.', 'Digits are peeled off from the right one at a time.', 'x starts at 0 and is set for each v.', 'Turning v into a string would give its digits directly.', 'Peeling digits with division.'),
      N(4, 'Prepares last, the digit just looked at.', 'Each new digit is compared with the one to its right.', 'Holds a single digit, 0 to 9.', 'Keeping all digits in an array uses more memory.', 'Comparing neighbours in a stream.'),
      N(5, 'Prepares ok, whether v still looks like a stepping number.', 'One bad pair of neighbours is enough to reject v.', 'A true/false flag reset for each v.', 'A labelled continue could skip the flag, but is harder to read.', 'A pass/fail flag for a scan.'),
      N(6, 'Tries every number v from low to high.', 'Any number in the range might be a stepping number.', 'v includes both ends of the range.', 'Generating only stepping numbers is the optimal version.', 'Brute-force search over a range.'),
      N(7, 'Sets x to v without its last digit.', 'The last digit becomes the first value of last; x holds the rest.', 'Math.floor(v / 10) drops the units digit.', 'v % 10 and v / 10 together split off one digit.', 'Splitting a number into its last digit and the rest.'),
      N(8, 'Sets last to the units digit of v.', 'It is compared with the tens digit first.', 'v % 10 is the remainder after dividing by ten.', 'String(v).at(-1) gives the same digit as text.', 'Reading the last digit of a number.'),
      N(9, 'Assumes v is good until a bad pair shows up.', 'A one-digit number has no neighbours, so it is a stepping number.', 'ok is reset to true for every v.', 'Starting with false would reject every one-digit number.', 'Resetting a flag per candidate.'),
      N(10, 'Keeps comparing while digits remain and no pair has failed.', 'Stopping at the first bad pair saves work.', 'x > 0 means there is another digit to the left.', 'Comparing every pair anyway gives the same answer, more slowly.', 'An early-exit digit loop.'),
      N(11, 'Checks that the next digit differs from last by exactly 1.', 'That is the whole rule for a stepping number.', 'x % 10 is the next digit leftwards; Math.abs ignores the direction.', 'Checking both last + 1 and last - 1 says the same thing.', 'Comparing neighbouring digits.'),
      N(12, 'Moves last to the digit just compared.', 'The next comparison is between that digit and the one to its left.', 'last becomes x % 10.', 'Re-reading it later from x would need another division.', 'Sliding a window of two digits.'),
      N(13, 'Drops the digit just compared from x.', 'x then holds only the digits further left.', 'Math.floor(x / 10) removes the units digit.', 'A string index would move left instead.', 'Peeling digits with division.'),
      N(15, 'Checks whether every pair of neighbours passed.', 'Only then is v a stepping number.', 'ok is still true if no pair failed.', 'Returning from a helper function would avoid the flag.', 'Acting on the result of a scan.'),
      N(16, 'Adds v to the answers.', 'v passed every comparison.', 'push keeps the list in increasing order, since v increases.', 'Sorting at the end would be wasted work.', 'Collecting a passing candidate.'),
      N(19, 'Returns the stepping numbers found, smallest first.', 'Every number in the range was tested.', 'result was filled in increasing order.', 'Returning only a count would answer a different question.', 'The end of a range scan.'),
    ],
    complexity: { time: 'O((high − low) · log high)', space: 'O(1)', reason: 'Every number in the range is tested, and testing one looks at each of its digits; apart from the output only three numbers are stored.' },
  },
  optimal: {
    name: 'Grow stepping numbers breadth-first',
    idea: 'Every stepping number with two or more digits is a shorter stepping number with one more digit added, last digit plus or minus 1. Start a queue with 1..9 and keep extending, never past high. Breadth-first order goes length by length and, inside a length, in increasing order, so the answers come out sorted.',
    watch: ['queue', 'head', 'x', 'd', 'result'],
    listing: `function solve({ low, high }) {
  const result = [];
  if (low === 0) {
    result.push(0);
  }
  const queue = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  let head = 0;
  let x = 0;
  let d = 0;
  while (head < queue.length) {
    x = queue[head];
    head++;
    if (x >= low && x <= high) {
      result.push(x);
    }
    d = x % 10;
    if (d > 0 && x * 10 + d - 1 <= high) {
      queue.push(x * 10 + d - 1);
    }
    if (d < 9 && x * 10 + d + 1 <= high) {
      queue.push(x * 10 + d + 1);
    }
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Starts the list of answers, result.', 'Answers are found in increasing order, so no sort is needed.', 'An empty array, pushed to as numbers qualify.', 'A sorted set would also work, at extra cost.', 'Collecting results of a breadth-first search.'),
      N(3, 'Checks whether 0 is inside the range.', '0 is a stepping number but cannot be extended (no number starts with 0), so it is handled apart.', 'low is 0 exactly when 0 lies in [low, high].', 'Seeding the queue with 0 would grow numbers with a leading zero.', 'Handling a special seed outside the main loop.'),
      N(4, 'Adds 0 as the first answer.', 'It is the smallest possible number, so it belongs first.', 'push onto the empty result.', 'Adding it at the end would break the sorted order.', 'Recording a special case.'),
      N(6, 'Seeds the queue with the one-digit numbers 1 to 9.', 'Every longer stepping number grows from one of them.', 'An array used as a queue: new numbers go on the end.', 'A depth-first search from each digit also works but needs a sort at the end.', 'Seeding a breadth-first search.'),
      N(7, 'Sets head, the position of the next number to take from the queue.', 'Moving an index is cheaper than removing from the front of an array.', 'head starts at 0 and only grows.', 'queue.shift() would move every element each time.', 'An array-backed queue.'),
      N(8, 'Prepares x, the number being taken from the queue.', 'Declaring it once keeps it visible between passes.', 'Set at the top of every pass.', 'A const inside the loop works the same.', 'A reusable loop variable.'),
      N(9, 'Prepares d, the last digit of x.', 'The next digit must be d - 1 or d + 1.', 'Set from x on every pass.', 'Converting x to text would give the digit too.', 'A reusable loop variable.'),
      N(10, 'Keeps going while numbers wait in the queue.', 'When nothing is left, every stepping number up to high was generated.', 'head < queue.length means the queue is not empty.', 'A recursive generator would need its output sorted.', 'The main loop of a breadth-first search.'),
      N(11, 'Takes the next number x from the queue.', 'Numbers leave in the order they were added: shortest and smallest first.', 'Reads queue[head].', 'shift would read and remove it, but moves the whole array.', 'Dequeuing in breadth-first order.'),
      N(12, 'Moves head past the number just taken.', 'The next pass reads the following number.', 'head grows by one.', 'Forgetting this would loop on one number forever.', 'Advancing an array-backed queue.'),
      N(13, 'Checks whether x lies inside [low, high].', 'Numbers below low are still needed as stems for longer ones, but are not answers.', 'Both ends are included.', 'Skipping stems below low would lose longer answers.', 'Filtering what is reported from what is explored.'),
      N(14, 'Adds x to the answers.', 'It is a stepping number in range.', 'push keeps result in increasing order.', 'Sorting at the end would be extra work.', 'Recording a result.'),
      N(16, 'Reads the last digit of x.', 'The digit appended next must differ from it by 1.', 'x % 10 is the units digit.', 'Storing the digit in the queue alongside x would save this step.', 'Reading the last digit of a number.'),
      N(17, 'Checks that the digit d - 1 exists and x extended by it stays within high.', 'Digit d - 1 needs d > 0; numbers above high are never needed.', 'x * 10 + d - 1 appends digit d - 1.', 'Generating it and filtering later would grow the queue for nothing.', 'Pruning a breadth-first search by a bound.'),
      N(18, 'Queues x extended by the digit d - 1.', 'It is a longer stepping number to report or grow later.', 'Pushed before the d + 1 child, so the smaller child comes first.', 'Pushing d + 1 first would break the increasing order.', 'Enqueuing a child in breadth-first search.'),
      N(20, 'Checks that the digit d + 1 exists and x extended by it stays within high.', 'Digit d + 1 needs d < 9; numbers above high are never needed.', 'x * 10 + d + 1 appends digit d + 1.', 'Checking only at dequeue time would let the queue grow past high.', 'Pruning a breadth-first search by a bound.'),
      N(21, 'Queues x extended by the digit d + 1.', 'It is the larger of the two possible children of x.', 'Pushed after the d - 1 child to keep the order.', 'A sorted insert is not needed: breadth-first order is already sorted.', 'Enqueuing a child in breadth-first search.'),
      N(24, 'Returns the stepping numbers in range, smallest first.', 'Every stepping number up to high passed through the queue.', 'result was built in increasing order.', 'Returning queue would include numbers below low.', 'The end of a breadth-first generation.'),
    ],
    complexity: { time: 'O(2^d)', space: 'O(2^d)', reason: 'd is the number of digits of high. Each stepping number has at most two children, so there are at most about 9 · 2^d of them up to high; each is queued once.' },
  },
  teaching: {
    statement: 'A stepping number is a whole number in which every two neighbouring digits differ by exactly 1 (one-digit numbers, including 0, count). Given low and high, list every stepping number from low to high, both included, from smallest to largest.',
    inputFormat: 'low and high: whole numbers with low ≤ high, the ends of the range (both included).',
    outputFormat: 'A list of numbers in increasing order: every stepping number in the range, or an empty list.',
    intuition: 'Stepping numbers are rare, and each long one is a shorter one with a digit added. So generate them from the digits 1..9 by appending last digit ± 1, rather than testing every number in a huge range.',
    bruteForce: 'Test each number from low to high by comparing its neighbouring digits: O((high − low) · digits) — hopeless when the range is billions wide.',
    optimal: 'Breadth-first growth from 1..9, appending last digit − 1 then + 1, stopping above high; report those ≥ low. The order is already sorted. Work is proportional to the count of stepping numbers up to high.',
    edgeCases: ['low = 0 → 0 is a stepping number and must be listed first.', 'A range with no stepping number, like 1300 to 1310 in the original sizes → empty list.', 'In the original, high near 2·10⁹ makes x · 10 + d overflow a 32-bit int: test against high before multiplying, or use 64-bit numbers.'],
    mistakes: ['Seeding the queue with 0, which grows numbers with a leading zero.', 'Dropping stems below low instead of only not reporting them.', 'Using depth-first search and forgetting that its output is not sorted.'],
    hints: ['If 4567 is a stepping number, what can its last digit be followed by?', 'How many stepping numbers are there with 10 digits, compared with the size of the range?'],
    interview: 'Point out that testing every number is linear in the range width, then generate instead (BFS keeps order; DFS needs a sort). Mention the 0 special case and the overflow risk near 2·10⁹.',
  },
  examples: [
    { name: 'Two-digit window', raw: { low: '40', high: '70' }, why: 'Only 43, 45, 54, 56, 65 and 67 qualify; the smaller stems 1..9 are generated but not reported.' },
    { name: 'Starts at zero', raw: { low: '0', high: '12' }, why: 'The 0 special case, every single digit, then 10 and 12.' },
    { name: 'Nothing in range', raw: { low: '700', high: '760' }, why: 'No three-digit stepping number lies between 700 and 760 (the next is 765), so the answer is empty.' },
    { name: 'Three-digit window', raw: { low: '200', high: '260' }, why: 'Stems up to 25 are grown into 210, 212, 232 and 234.' },
  ],
  generate(rand) {
    const low = rand() < 0.15 ? 0 : randInt(rand, 0, MAX_V);
    const high = Math.min(MAX_V, low + randInt(rand, 0, MAX_SPAN));
    return { low: S(low), high: S(high) };
  },
});
