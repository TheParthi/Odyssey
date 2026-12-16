import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: number[];
  readonly steps: number[];
  readonly startIndex: number;
}

const header = solveNote(
  'returns the values a circular-array generator hands out: the start value, then one value after each jump in steps',
  'arr, steps and startIndex',
  'The generator holds the position between requests; solve only feeds it the jumps and collects the values.',
  'Iterators that take input on every step: game loops, carousels, ring buffers.',
);

const MAX_ARR = 10;
const MAX_STEPS = 8;
const MAX_JUMP = 20;

export const generateCircularArrayValues = problem<In, number[]>({
  id: 'generate-circular-array-values',
  title: 'Generate Circular Array values',
  source: restCredit(1046, 'Generate Circular Array values', [
    tufPage('generate-circular-array-values', 'Generate Circular Array values'),
    doocs(2757, 'Generate Circular Array Values'),
    leetcode('generate-circular-array-values', 2757, 'Generate Circular Array Values'),
  ]),
  family: 'array',
  catalogueIds: ['t1046'],
  fields: [
    { name: 'arr', label: 'Array arr', hint: `Whole numbers from -10000 to 10000, separated by commas. 1 to ${String(MAX_ARR)} of them.` },
    { name: 'steps', label: 'Jumps', hint: `Whole numbers from -${String(MAX_JUMP)} to ${String(MAX_JUMP)}, separated by commas. 1 to ${String(MAX_STEPS)} of them. Positive moves right, negative moves left.` },
    { name: 'startIndex', label: 'Start index', hint: 'A position in arr, from 0 to its length minus 1.' },
  ],
  limits: `arr: 1–${String(MAX_ARR)} numbers from -10000 to 10000; steps: 1–${String(MAX_STEPS)} jumps from -${String(MAX_JUMP)} to ${String(MAX_JUMP)}; startIndex inside arr. (The original allows 10,000 numbers, 100 jumps and jumps up to ±10,000; these limits keep the cell-by-cell walk short.)`,
  parse(raw): Parsed<In> {
    const arr = intList(raw['arr'], 'arr', { min: 1, max: MAX_ARR, lo: -10000, hi: 10000 });
    if (!arr.ok) return arr;
    const steps = intList(raw['steps'], 'steps', { min: 1, max: MAX_STEPS, lo: -MAX_JUMP, hi: MAX_JUMP });
    if (!steps.ok) return steps;
    if ((raw['startIndex'] ?? '').trim() === '') return err('startIndex', 'Enter the start index, a position in arr.');
    const start = intValue(raw['startIndex'], 'startIndex', 0, arr.input.length - 1);
    if (!start.ok) return start;
    return { ok: true, input: { arr: arr.input, steps: steps.input, startIndex: start.input } };
  },
  oracle({ arr, steps, startIndex }) {
    const n = arr.length;
    const positions = [startIndex];
    let total = startIndex;
    for (const d of steps) {
      total += d;
      positions.push(((total % n) + n) % n);
    }
    return positions.map((p) => arr[p] ?? 0);
  },
  format: (o) => o.join(', '),
  pic(v, input) {
    const marks: Record<string, number> = {};
    if (typeof v['i'] === 'number') marks['i'] = v['i'];
    return arrayViz(input.arr, { marks, highlight: Object.values(marks) });
  },
  brute: {
    name: 'Walk one cell at a time',
    idea: 'The generator keeps a position i. For a jump of d it moves |d| single cells to the right (or left when d is negative), wrapping from the last cell to the first and back. Easy to follow, but a jump of 10,000 means 10,000 moves.',
    watch: ['i', 'jump', 's', 'step', 'out'],
    listing: `function solve({ arr, steps, startIndex }) {
  function* circular(arr, start) {
    let i = start;
    while (true) {
      const jump = yield arr[i];
      for (let s = 0; s < Math.abs(jump); s++) {
        if (jump > 0) {
          i = i + 1 === arr.length ? 0 : i + 1;
        } else {
          i = i === 0 ? arr.length - 1 : i - 1;
        }
      }
    }
  }
  const gen = circular(arr, startIndex);
  const out = [gen.next().value];
  for (const step of steps) {
    out.push(gen.next(step).value);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Enters the generator circular, on the first request for a value.', 'A generator\'s body only starts when next() is first called.', 'function* returns an iterator; arr and start are kept for the whole run.', 'A class with a position field and a move method would do the same with more code.', 'Iterators that keep a position between calls.'),
      N(3, 'Sets the position i to the start index.', 'The first value handed out is the one at startIndex.', 'i lives inside the paused generator between requests.', 'Keeping i outside would let any code move it.', 'Initialising an iterator\'s cursor.'),
      N(4, 'Loops forever, one pass per value handed out.', 'The caller decides how many values to take; the generator never runs out.', 'The loop pauses at every yield, so "forever" costs nothing while nobody asks.', 'A bounded loop would need to know steps.length, which the generator is not told.', 'Infinite generators driven by the caller.'),
      N(5, 'Hands out arr[i], pauses, and on resuming receives the next jump; this step shows the resume.', 'The value passed to next(step) becomes the result of the yield expression.', 'yield both sends a value out and receives one back.', 'Passing the jump through a shared variable would hide the conversation.', 'Two-way generators: send a value, get the next command.'),
      N(6, 'Repeats a single-cell move |jump| times.', 'A jump of d cells is d moves of one cell each.', 'Math.abs gives the number of moves; the sign picks the direction below.', 'Doing the move with arithmetic in one step is the optimal approach.', 'Simulating a large move by unit steps.'),
      N(7, 'Checks the direction of the jump.', 'Positive jumps move right, negative jumps move left.', 'The sign of jump never changes during these moves.', 'Testing the sign once outside the loop would save checks.', 'Choosing a direction per move.'),
      N(8, 'Moves one cell right, wrapping from the last cell to cell 0.', 'The array is a circle, so there is no cell after the last one.', 'If i + 1 reaches the length, the position becomes 0.', 'i = (i + 1) % arr.length does the same with a remainder.', 'Stepping forward in a ring buffer.'),
      N(10, 'Moves one cell left, wrapping from cell 0 to the last cell.', 'Going left from the first cell comes round to the end of the circle.', 'If i is 0 the position becomes length - 1, otherwise i - 1.', '(i - 1 + arr.length) % arr.length is the arithmetic form.', 'Stepping backward in a ring buffer.'),
      N(15, 'Creates the generator for arr, starting at startIndex.', 'Calling a generator function does not run it; it only prepares it.', 'gen is the iterator; nothing has been computed yet.', 'Running the logic directly in solve would lose the lazy, step-by-step shape.', 'Creating an iterator before consuming it.'),
      N(16, 'Takes the first value with next() and starts out with it.', 'The first request carries no jump; it just gets arr[startIndex].', 'next() runs the body up to the first yield; .value is what was yielded.', 'Sending a jump with the first next() would be ignored by the generator.', 'Priming a two-way generator.'),
      N(17, 'Goes through the jumps in order.', 'Each jump produces exactly one more value.', 'step is the current jump.', 'An index loop over steps would do the same.', 'Feeding commands to an iterator.'),
      N(18, 'Sends the jump with next(step) and appends the value it produces.', 'The generator moves by step and hands out the value there.', 'next(step) resumes the paused yield with step as its result.', 'Calling next() without the jump would make the jump undefined.', 'Driving a two-way generator.'),
      N(20, 'Returns every value handed out.', 'There is one value for the start plus one per jump.', 'out has steps.length + 1 values.', 'Returning gen would leave the caller to drive it.', 'Collecting an iterator\'s output.'),
    ],
    complexity: { time: 'O(Σ|step|)', space: 'O(m)', reason: 'Every jump of d cells takes |d| single moves, so the work is the total size of all jumps; the generator keeps O(1) state and the output holds m + 1 values for m jumps.' },
  },
  optimal: {
    name: 'Jump with modular arithmetic',
    idea: 'Move straight to the new position: (i + jump) mod length. JavaScript\'s % keeps the sign of the left side, so add the length and take % again to fold negative results back into 0 … length - 1. One step per jump, whatever its size.',
    watch: ['i', 'jump', 'step', 'out'],
    listing: `function solve({ arr, steps, startIndex }) {
  function* circular(arr, start) {
    let i = start;
    while (true) {
      const jump = yield arr[i];
      i = (((i + jump) % arr.length) + arr.length) % arr.length;
    }
  }
  const gen = circular(arr, startIndex);
  const out = [gen.next().value];
  for (const step of steps) {
    out.push(gen.next(step).value);
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Enters the generator circular, on the first request for a value.', 'The body is lazy: it runs only as far as the caller asks.', 'function* returns an iterator; its locals survive between yields.', 'A closure returning a next function would imitate this by hand.', 'Iterators that keep a position between calls.'),
      N(3, 'Sets the position i to the start index.', 'The first value handed out is arr[startIndex].', 'i is kept inside the paused generator.', 'Storing i outside would let other code change it.', 'Initialising an iterator\'s cursor.'),
      N(4, 'Loops forever, one pass per value handed out.', 'The generator serves as many values as the caller asks for.', 'Each pass pauses at the yield, so the loop never spins on its own.', 'A for loop bounded by steps.length would tie the generator to one caller.', 'Infinite generators driven by the caller.'),
      N(5, 'Hands out arr[i], pauses, and on resuming receives the next jump; this step shows the resume.', 'Whatever the caller passes to next(step) arrives here as jump.', 'yield sends a value out and evaluates to the value sent back in.', 'Reading the jump from a shared variable would hide the hand-over.', 'Two-way generators.'),
      N(6, 'Moves i by jump in one step, wrapping in either direction.', 'Positions repeat every arr.length cells, so only the remainder matters.', 'The first % may be negative in JavaScript; adding the length and taking % again gives 0 … length - 1.', 'A loop of single moves gives the same position in |jump| steps.', 'Index arithmetic on any circular structure.'),
      N(9, 'Creates the generator for arr, starting at startIndex.', 'Calling the generator function only prepares the iterator.', 'gen is not run yet; nothing has been yielded.', 'Running the logic inline would lose the lazy, request-by-request shape.', 'Creating an iterator before consuming it.'),
      N(10, 'Takes the first value with next() and starts out with it.', 'The first request has no jump; it returns arr[startIndex].', 'next() runs up to the first yield; .value is the yielded number.', 'A jump sent with this first next() would be lost.', 'Priming a two-way generator.'),
      N(11, 'Goes through the jumps in order.', 'Each jump yields one more value.', 'step holds the current jump.', 'An index loop over steps is the same.', 'Feeding commands to an iterator.'),
      N(12, 'Sends the jump and appends the value at the new position.', 'The generator resumes, moves, and yields the next value.', 'next(step) resumes the paused yield with step as its result.', 'next() with no argument would make jump undefined and the position NaN.', 'Driving a two-way generator.'),
      N(14, 'Returns every value handed out.', 'One value for the start plus one per jump.', 'out has steps.length + 1 values.', 'Returning gen would leave the caller to drive it.', 'Collecting an iterator\'s output.'),
    ],
    complexity: { time: 'O(m)', space: 'O(m)', reason: 'Each of the m jumps is one constant-time remainder calculation; the generator keeps O(1) state and the output holds m + 1 values.' },
  },
  teaching: {
    statement: 'Treat an array as a circle and write a generator over it. The first request returns the value at startIndex. Every later request carries a jump: a positive jump moves that many places to the right, a negative one to the left, wrapping around the ends as often as needed, and the request returns the value where it lands. Return the start value followed by the value after each jump in steps.',
    inputFormat: 'arr: whole numbers. steps: whole-number jumps (negative = left). startIndex: a position in arr.',
    outputFormat: 'steps.length + 1 values, separated by commas.',
    intuition: 'On a circle of n cells, moving n places brings you back where you started, so only the jump modulo n matters. The generator just has to remember where it is between requests.',
    bruteForce: 'Move one cell at a time, |jump| times per request, wrapping at the ends: O(total size of all jumps).',
    optimal: 'Compute the new position directly as ((i + jump) % n + n) % n: O(1) per request, O(m) in total.',
    edgeCases: ['arr has one value → every request returns it, whatever the jump.', 'Only one jump → the output has two values.', 'Negative jumps and negative values: jumps move left; the values themselves are just data.', 'A jump of 0 → the same value again.', 'A jump bigger than the array wraps around more than once.'],
    mistakes: ['Using i % n alone for negative jumps: in JavaScript -1 % 4 is -1, not 3.', 'Ignoring the value sent to next(), or sending the jump on the very first next() (it is lost).', 'Returning only one value per jump and forgetting the start value.'],
    hints: ['Where do you land after moving n places on a circle of n cells?', 'What does -1 % 4 give in JavaScript, and how can you make it non-negative?'],
    interview: 'Explain the two-way generator: yield sends a value out and next(x) sends x back in. Then show the double-modulo trick for negative jumps and note that the first next() carries no jump.',
  },
  examples: [
    { name: 'Right, left and around', raw: { arr: '7, 3, 9, 4', steps: '1, 2, -1, 5', startIndex: '0' }, why: 'Positive and negative jumps, and a jump of 5 on four cells that wraps past the end: 7, 3, 4, 9, 4.' },
    { name: 'Left past the start', raw: { arr: '10, 20, 30', steps: '-1, -4', startIndex: '0' }, why: 'Going left from cell 0 wraps to the last cell, and -4 wraps more than once: 10, 30, 20.' },
    { name: 'One cell, negative value', raw: { arr: '-5', steps: '3, -2', startIndex: '0' }, why: 'The smallest array: every jump lands on the same cell.' },
    { name: 'A jump of zero', raw: { arr: '1, 2, 3', steps: '0', startIndex: '2' }, why: 'Only one jump, and it does not move: the value repeats.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_ARR);
    const m = randInt(rand, 1, MAX_STEPS);
    const arr = Array.from({ length: n }, () => randInt(rand, -10000, 10000));
    const reach = rand() < 0.5 ? 5 : MAX_JUMP;
    const steps = Array.from({ length: m }, () => randInt(rand, -reach, reach));
    return { arr: arr.join(', '), steps: steps.join(', '), startIndex: S(randInt(rand, 0, n - 1)) };
  },
});
