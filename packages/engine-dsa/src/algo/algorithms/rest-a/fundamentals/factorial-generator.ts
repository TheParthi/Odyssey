import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const header = solveNote(
  'returns every value a factorial generator for n hands out, collected in order into a list',
  'n',
  'The generator is the thing being taught; solve only drives it and collects what it yields.',
  'Lazy sequences: producing values one at a time, only when the caller asks for the next one.',
);

const MAX = 18;

export const factorialGenerator = problem<In, number[]>({
  id: 'factorial-generator',
  title: 'Factorial Generator',
  source: restCredit(1044, 'Factorial Generator', [
    tufPage('factorial-generator', 'Factorial Generator'),
    doocs(2803, 'Factorial Generator'),
    leetcode('factorial-generator', 2803, 'Factorial Generator'),
  ]),
  family: 'math',
  catalogueIds: ['t1044'],
  fields: [{ name: 'n', label: 'Number n', hint: `A whole number from 0 to ${String(MAX)}.` }],
  limits: `n from 0 to ${String(MAX)}, as in the original (TakeUForward starts at 1; 0 is accepted too, since 0! = 1). 18! is still exact in a JavaScript number.`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 0, MAX);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    if (n === 0) return [1];
    return Array.from({ length: n }, (_, k) => Array.from({ length: k + 1 }, (_, j) => j + 1).reduce((a, b) => a * b, 1));
  },
  format: (o) => o.join(', '),
  pic(v) {
    const out = Array.isArray(v['out']) ? (v['out'] as number[]) : [];
    const k = typeof v['k'] === 'number' ? v['k'] : 1;
    const f = typeof v['f'] === 'number' && out.length < k ? v['f'] : null;
    const values = f === null ? out : [...out, f];
    const marks: Record<string, number> = {};
    if (f !== null) marks['f'] = values.length - 1;
    return arrayViz(values, { marks, highlight: f === null ? [] : [values.length - 1], settled: out.map((_, k) => k) });
  },
  brute: {
    name: 'Recompute each factorial from scratch',
    idea: 'The generator handles k = 1, 2, …, n; for each k it multiplies 1 × 2 × … × k afresh in an inner loop and yields the product. Correct, but it throws away the previous factorial and repeats almost all of its work.',
    watch: ['k', 'm', 'f', 'value', 'out'],
    listing: `function solve({ n }) {
  function* factorials(n) {
    if (n === 0) {
      yield 1;
    }
    for (let k = 1; k <= n; k++) {
      let f = 1;
      for (let m = 2; m <= k; m++) {
        f *= m;
      }
      yield f;
    }
  }
  const out = [];
  for (const value of factorials(n)) {
    out.push(value);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Enters the generator function factorials, on the first request for a value.', 'A generator\'s body does not run when it is called; it starts on the first next().', 'function* marks a generator; calling it returns an iterator that runs the body lazily.', 'Returning a whole array would compute every value even if the caller wanted only the first.', 'Any producer of values that should be computed on demand.'),
      N(3, 'Checks for n = 0, the case with no k from 1 to n.', 'The sequence for 0 is just 0!, which is 1, and the loop below would yield nothing.', 'A plain comparison before the main loop.', 'Starting the loop at k = 0 would also yield an extra 1 for every other n.', 'Handling the empty-range special case.'),
      N(4, 'Hands out 1 (that is 0!) and pauses; this step shows the moment the caller resumes.', 'Each yield gives one value to the caller and freezes the generator until it is asked again.', 'The engine records a line after it finishes, and a yield finishes only when next() is called again.', 'return 1 would end the generator instead of yielding a value from it.', 'Producing the single value of a degenerate sequence.'),
      N(6, 'Loops over k = 1, 2, …, n, one factorial each.', 'The generator must produce 1!, 2!, …, n! in that order.', 'k starts at 1 and stops after n.', 'Counting down would produce the values in the wrong order.', 'Driving a sequence of results from a counter.'),
      N(7, 'Starts the product f at 1.', 'Multiplying from 1 leaves the first factor unchanged.', 'This version resets f for every k, which is the waste the optimal removes.', 'Keeping f from the previous k avoids the reset; see the optimal approach.', 'Initialising a product accumulator.'),
      N(8, 'Multiplies in every factor m from 2 up to k.', 'k! is 1 × 2 × … × k; the factor 1 changes nothing.', 'For k = 1 the loop does not run and f stays 1.', 'Multiplying downwards from k gives the same product.', 'An inner loop that recomputes a quantity from scratch.'),
      N(9, 'Multiplies f by m.', 'After the loop, f holds k!.', 'f *= m is f = f * m.', 'Recursion fact(k) = k × fact(k - 1) does the same with call frames.', 'Accumulating a product.'),
      N(11, 'Hands out k! and pauses; this step shows the moment the caller resumes.', 'The caller gets one factorial per request, in increasing k.', 'The yield sends f out; the engine records the line once execution comes back.', 'Pushing to a shared list instead would not be a generator at all.', 'Producing the next value of a lazy sequence.'),
      N(14, 'Creates out, the list that collects what the generator yields.', 'The tests need the values as one list to check them.', 'An empty array filled by the loop below.', 'Array.from(factorials(n)) or [...factorials(n)] would do the same in one line.', 'Collecting a generator\'s values.'),
      N(15, 'Asks the generator for values until it is finished.', 'for...of calls next() repeatedly and stops when the generator reports done.', 'Each pass receives one yielded value, named value.', 'Calling next() by hand needs an explicit done check.', 'Consuming any iterator.'),
      N(16, 'Appends the value just received.', 'The list keeps the values in the order they were produced.', 'push adds at the end.', 'Printing each value would lose them for checking.', 'Collecting results from a loop.'),
      N(18, 'Returns all the factorials the generator produced.', 'This is the sequence 1!, 2!, …, n! (or just 1 for n = 0).', 'The finished list.', 'Returning the generator itself would leave the caller to drain it.', 'Handing back collected values.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Computing k! from scratch takes k - 1 multiplications, so all n of them take about n²/2; the generator itself keeps O(1) state and the collected list holds n numbers.' },
  },
  optimal: {
    name: 'Keep a running product',
    idea: 'k! is (k - 1)! × k, so the generator keeps the last factorial in f, multiplies it by the next k, and yields it. One multiplication per value, and the generator remembers f between requests on its own.',
    watch: ['k', 'f', 'value', 'out'],
    listing: `function solve({ n }) {
  function* factorials(n) {
    let f = 1;
    if (n === 0) {
      yield f;
    }
    for (let k = 1; k <= n; k++) {
      f *= k;
      yield f;
    }
  }
  const out = [];
  for (const value of factorials(n)) {
    out.push(value);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Enters the generator function factorials, on the first request for a value.', 'The body runs lazily: nothing is computed until a value is asked for.', 'function* makes a generator; its local variables survive between yields.', 'A closure with a counter could imitate this, but the generator says it directly.', 'Lazy sequences that carry state from one value to the next.'),
      N(3, 'Starts the running product f at 1, which is 0!.', 'Every later factorial is built from the previous one, starting here.', 'f stays alive inside the paused generator between requests.', 'Storing f outside the generator would let other code change it.', 'Seeding a running product.'),
      N(4, 'Checks for n = 0.', 'For 0 the loop yields nothing, but the sequence still has one value, 0! = 1.', 'A plain comparison before the loop.', 'Always yielding 1 first would add an extra value for every n ≥ 1.', 'Handling the empty-range case.'),
      N(5, 'Hands out f = 1 and pauses; this step shows the caller resuming.', 'This is the only value for n = 0.', 'The engine records the yield line when execution comes back to it.', 'return f would also end the sequence, but returned values are not seen by for...of.', 'Producing the single value of a degenerate sequence.'),
      N(7, 'Loops over k = 1, 2, …, n.', 'One factorial is produced per k, in increasing order.', 'k starts at 1 so that the first value is 1!.', 'A while (true) with an internal stop works but hides the bound.', 'Counting through the values of a sequence.'),
      N(8, 'Multiplies f by k, turning (k - 1)! into k!.', 'Reusing the previous factorial costs one multiplication instead of k - 1.', 'f *= k is f = f * k.', 'Recomputing from 1 each time is the brute version.', 'Incremental computation: carry the last answer forward.'),
      N(9, 'Hands out k! and pauses; this step shows the caller resuming.', 'The caller receives the next factorial; f is kept for the next request.', 'The engine records the yield line when the generator is resumed.', 'Yielding before multiplying would put each value one step behind.', 'Producing the next value of a lazy sequence.'),
      N(12, 'Creates out, the list that collects the yielded values.', 'The tests check the values as one list.', 'An empty array filled by the loop below.', '[...factorials(n)] collects in one line, without showing each step.', 'Draining a generator into an array.'),
      N(13, 'Asks the generator for values until it is done.', 'for...of keeps calling next() and stops when the generator finishes.', 'Each pass receives one factorial as value.', 'Calling next() manually needs a check of done.', 'Consuming any iterator.'),
      N(14, 'Appends the value just received.', 'The values must stay in the order they were produced.', 'push adds at the end of out.', 'Unshift would reverse the order.', 'Collecting results from a loop.'),
      N(16, 'Returns all the factorials produced.', 'The generator has finished, so out is the whole sequence.', 'The finished list.', 'Returning the generator would leave the work to the caller.', 'Handing back collected values.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'One multiplication per value for n values; the generator keeps O(1) state, and the collected list holds the n results.' },
  },
  teaching: {
    statement: 'Write a generator that, given a whole number n, produces the factorials 1!, 2!, …, n! one at a time, each only when it is asked for. For n = 0 it produces just 0!, which is 1. Here the produced values are collected into a list so they can be checked.',
    inputFormat: 'n: one whole number from 0 to 18.',
    outputFormat: 'The produced values in order, separated by commas.',
    intuition: 'Each factorial is the previous one times the next number. A generator remembers its local variables while it is paused, so it can keep the last factorial and multiply once per request.',
    bruteForce: 'For each k, multiply 1 × 2 × … × k again from the start, then yield it: about n²/2 multiplications.',
    optimal: 'Keep a running product f inside the generator; multiply by k and yield. One multiplication per value: O(n) in total, O(1) state in the generator.',
    edgeCases: ['n = 0 → a single 1, because 0! is 1 and there is no k from 1 to 0.', 'n = 1 → a single 1 (1! = 1), the smallest case TakeUForward allows.', 'n = 18 → 18! = 6,402,373,705,728,000, still exact in a JavaScript number; 19! and beyond would need BigInt.'],
    mistakes: ['Forgetting the n = 0 case, so the generator yields nothing.', 'Yielding f before multiplying, which puts every value one place behind.', 'Using return instead of yield, which ends the sequence after one value.'],
    hints: ['How does 5! relate to 4!?', 'What does a generator keep between two calls to next()?'],
    interview: 'Explain that a generator\'s body runs lazily and keeps its locals across yields. Point out the n = 0 case and the number-size limit (exact up to 18!, BigInt after that).',
  },
  examples: [
    { name: 'Five factorials', raw: { n: '5' }, why: 'The sequence 1, 2, 6, 24, 120 shows each value built from the one before.' },
    { name: 'n = 0', raw: { n: '0' }, why: 'The special case: one value, 0! = 1, and the loop never runs.' },
    { name: 'n = 1', raw: { n: '1' }, why: 'The smallest TakeUForward input: one value, 1.' },
    { name: 'Largest n', raw: { n: '18' }, why: 'The biggest factorial that is still exact in a JavaScript number.' },
  ],
  generate(rand) {
    return { n: S(randInt(rand, 0, rand() < 0.3 ? 3 : MAX)) };
  },
});
