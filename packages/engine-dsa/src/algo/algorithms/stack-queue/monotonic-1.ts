import { err, intList, intValue, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * Monotonic stack, part 1 (Odyssey Sheet positions 295–300; 294, Next Greater Element, is the
 * upgraded legacy problem in `../next-greater.ts`). Each brute approach rescans the list or tries
 * every subarray; each optimal approach keeps a stack whose values stay in sorted order from bottom
 * to top, so every element is pushed once and popped at most once.
 */

const S = String;

const fn = (does: string, fields: string, when = 'Any small routine over a short list of numbers.'): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input object.',
    `The input object is destructured so ${fields} can be used by name.`,
    'A plain function keeps the idea visible; a class would add nothing here.',
    when,
  );

/** The stack picture: the input as tokens, the stack bottom first, one output slot per token. */
function stackPic(tokens: ReadonlyArray<string>, at: number | null, stack: ReadonlyArray<number | string>, output: ReadonlyArray<string>): Viz {
  return { kind: 'stack', tokens: [...tokens], at, stack: stack.map(S), output: [...output] };
}

const shown = (ans: ReadonlyArray<number>, decided: ReadonlyArray<boolean>) => ans.map((a, k) => (decided[k] === true ? S(a) : ''));

interface Nums {
  readonly nums: number[];
}

// ───────────────────────────── 295 · Next Greater Element - 2 (circular) ─────────────────────────────

const circularBrute: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Walk once around the circle from every position',
  idea: 'For each position, step right one place at a time, wrapping from the end back to the start, until a strictly greater value appears or the walk comes back to where it began. Simple, but every walk can take n − 1 steps: O(n²).',
  listing: `function solve({ nums }) {
  const n = nums.length;
  const ans = [];
  for (let i = 0; i < n; i++) {
    let found = -1;
    for (let k = 1; k < n; k++) {
      const j = (i + k) % n;
      if (nums[j] > nums[i]) {
        found = nums[j];
        break;
      }
    }
    ans.push(found);
  }
  return ans;
}`,
  syntaxLines: [11, 12, 14, 16],
  notes: [
    fn('finds the next greater value for every position of a circular list', 'nums'),
    N(2, 'Stores the length of the list in n.', 'The wrap-around index and both loop bounds are written in terms of n.', 'nums.length is read once; the list never changes size.', 'Writing nums.length everywhere works too but makes the modulo line longer.', 'Any loop that wraps indices around a fixed-size list.'),
    N(3, 'Creates ans, an empty list that will hold one answer per position.', 'Positions are answered in order from left to right, so pushing keeps them aligned.', 'An empty array literal that grows by one with each push.', 'Pre-filling with -1 is equally good; pushing suits the one-at-a-time brute force.', 'Building a per-element result in input order.'),
    N(4, 'Picks each starting position i in turn.', 'Every position needs its own answer, found by its own walk.', 'i runs from 0 to n − 1.', 'The answers are independent, so the order of i does not matter here.', 'An outer loop asking one question per element.'),
    N(5, 'Sets found to -1 before the walk from i begins.', 'If the whole circle holds nothing greater, -1 is the required answer.', 'A local variable that the inner loop overwrites on success.', 'A separate boolean flag would work but -1 already means "none".', 'Searches whose failure has a fixed answer value.'),
    N(6, 'Counts k = 1, 2, … n − 1 steps away from position i.', 'Going around the circle visits each other position exactly once before returning to i.', 'k stops at n − 1, so position i itself is never compared with itself.', 'Looping k up to n would compare nums[i] with itself, which is harmless but pointless.', 'Visiting the rest of a circular buffer from a given start.'),
    N(7, 'Turns the step count k into a real index j, wrapping past the end.', 'Positions after the last index continue from index 0 in a circular list.', 'The remainder (i + k) % n is always between 0 and n − 1.', 'Copying the list twice end to end avoids the modulo but doubles the memory.', 'Ring buffers, round-robin turns, circular queues.'),
    N(8, 'Tests whether the value at j is strictly greater than nums[i].', 'The first such value on the walk is the answer; an equal value is not greater.', 'A strict > comparison, so a tie keeps the walk going.', 'Using >= would report an equal value, which is wrong for this problem.', 'The comparison that defines a "next greater" question.'),
    N(9, 'Records nums[j] as the answer for position i.', 'It is the nearest greater value going clockwise from i.', 'found is overwritten with the value itself, not its index.', 'Store j instead when the question asks for a position or a distance.', 'Saving the first match of a linear search.'),
    N(10, 'Stops the walk at the first greater value.', 'Later values on the circle are farther away, so they are not the answer.', 'break leaves the inner loop and goes straight to the push.', 'Without break, found would end as the last greater value on the walk.', 'Any search that wants the first match, not the last.'),
    N(13, 'Appends the answer for position i to ans.', 'Position i is decided, whether the walk found a value or not.', 'push adds found, either a value from nums or -1.', 'Writing ans[i] = found into a pre-sized array does the same.', 'Collecting one result per outer-loop pass.'),
    N(15, 'Returns the list of answers.', 'Every position has had its own walk around the circle.', 'ans has the same length and order as nums.', 'A new list leaves the caller\'s input untouched.', 'The end of a per-element search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n walks may take n − 1 steps before it finds a greater value or comes back round, so the worst case is about n² comparisons. Only the answer list is extra.' },
  run({ nums }, t) {
    const n = nums.length;
    const ans: number[] = [];
    const done = () => ans.map((_, k) => k);
    t.emit('start', 2, `n = ${S(n)}: the list is read as a circle, so index ${S(n - 1)} is followed by index 0.`, arrayViz(nums), [['n', n]]);
    t.emit('start', 3, 'ans starts empty; one answer is added per position, in order.', arrayViz(nums), [['ans', []]]);
    for (let i = 0; i < n; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${S(i)}: walk clockwise from index ${S(i)} looking for something greater than ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i]]);
      let found = -1;
      t.emit('init', 5, `found = -1 until the walk meets a value greater than ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['found', found]]);
      for (let k = 1; k < n; k++) {
        t.emit('step', 6, `k = ${S(k)}: look ${S(k)} place${k === 1 ? '' : 's'} clockwise from index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['k', k]]);
        const j = (i + k) % n;
        const y = nums[j] ?? 0;
        t.emit('wrap', 7, i + k >= n ? `(${S(i)} + ${S(k)}) % ${S(n)} = ${S(j)}: the walk has wrapped past the end to index ${S(j)}.` : `j = ${S(i)} + ${S(k)} = ${S(j)}, still before the end of the list.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['k', k], ['j', j]]);
        const hit = y > x;
        t.emit('compare', 8, hit ? `${S(y)} > ${S(x)}: the first greater value clockwise from index ${S(i)}.` : `${S(y)} is not greater than ${S(x)}; keep walking.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], settled: done() }), [['i', i], ['j', j]]);
        if (hit) {
          found = y;
          t.emit('found', 9, `found = ${S(y)}, the answer for index ${S(i)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          t.emit('break', 10, 'Stop the walk: every later value on the circle is farther away.', arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          break;
        }
      }
      ans.push(found);
      t.emit('push', 13, found === -1 ? `The whole circle holds nothing greater than ${S(x)}, so index ${S(i)} gets -1.` : `Index ${S(i)} gets ${S(found)}. ans = [${ans.join(', ')}].`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['ans', [...ans]]]);
    }
    t.emit('done', 15, `Every position has walked the circle: [${ans.join(', ')}].`, arrayViz(nums, { settled: done() }), [['ans', [...ans]]]);
    return ans;
  },
};

export const nextGreaterCircular: AlgorithmDef<Nums, number[]> = {
  id: 'next-greater-circular',
  title: 'Next Greater Element in a circular list',
  source: credit(300, 'Next Greater Element - 2', 295, 'next-greater-element---2'),
  family: 'stack-queue',
  catalogueIds: ['t0300'],
  optimalName: 'Monotonic stack over two laps',
  approaches: [circularBrute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from 0 to 99, commas between. Up to 10. The last one is followed by the first.' }],
  limits: '1–10 numbers, each from 0 to 99 (the original allows up to 100,000 numbers up to 10⁹).',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  listing: `function solve({ nums }) {
  const n = nums.length;
  const ans = new Array(n).fill(-1);
  const stack = [];
  for (let i = 2 * n - 1; i >= 0; i--) {
    const x = nums[i % n];
    while (stack.length > 0 && stack[stack.length - 1] <= x) {
      stack.pop();
    }
    if (i < n && stack.length > 0) {
      ans[i] = stack[stack.length - 1];
    }
    stack.push(x);
  }
  return ans;
}`,
  syntaxLines: [9, 12, 14, 16],
  notes: [
    fn('finds the next greater value for every position of a circular list', 'nums', 'Nearest-greater questions on ring buffers and repeating schedules.'),
    N(2, 'Stores the length of the list in n.', 'The loop runs over two copies of the list, so its bounds are written with n.', 'nums.length is read once; the list never changes size.', 'Writing nums.length in each place works too but is noisier.', 'Any loop that wraps indices around a fixed-size list.'),
    N(3, 'Creates the answer list with every slot set to -1.', '-1 is the answer for a value with nothing greater anywhere on the circle (the maximum).', 'new Array(n).fill(-1) makes n slots that are written only when an answer is found.', 'Filling with the "none" value up front means the loop writes only on success.', 'Results where "not found" has a fixed value.'),
    N(4, 'Creates an empty stack of candidate values.', 'It keeps, bottom to top, exactly the values ahead that could still be someone\'s next greater value.', 'A JavaScript array used only through push, pop and its last element.', 'A stack instead of rescanning the circle for every position, which costs O(n²).', 'Any nearest-greater or nearest-smaller question.'),
    N(5, 'Visits 2n positions from right to left: a second copy of the list, then the real one.', 'In a circle, the values after the last index are the first ones again; the extra lap puts them on the stack first.', 'i starts at 2n − 1 and goes down to 0; indices n and above stand for the copy.', 'Physically copying the list end to end would work but costs another n slots.', 'Turning a circular problem into a straight one by unrolling it twice.'),
    N(6, 'Reads the value at i, wrapping indices of the second copy back into the list.', 'Index n + 2 of the doubled list is index 2 of the real one.', 'i % n maps 0…2n − 1 onto 0…n − 1.', 'The modulo keeps one copy of the data instead of two.', 'Ring buffers and any circular indexing.'),
    N(7, 'Pops every candidate that is not greater than x.', 'Such a value is farther along than x and no bigger, so anyone before x meets x first: it can never be an answer again.', 'The loop stops at an empty stack or a value greater than x. The stack stays strictly decreasing from bottom to top.', '<= rather than <: an equal value is not greater, so it must go too.', 'Maintaining a monotonic stack.'),
    N(8, 'Removes the top candidate.', 'It has just been shown useless for every position still to come.', 'Each value is pushed twice at most (once per lap) and popped at most that often, so all pops cost O(n).', 'This line is what keeps the whole pass linear: the amortised argument.', 'Every monotonic stack has this pop.'),
    N(10, 'Only in the real lap (i < n), checks whether any candidate is left.', 'The first lap (i ≥ n) only loads the stack with what lies after the end; its answers would be duplicates.', 'Two conditions joined with &&; the stack test is skipped in the first lap.', 'Writing answers in both laps also works, since the real lap overwrites them, but it hides the idea.', 'Warm-up passes that prepare state without producing output.'),
    N(11, 'Writes the top of the stack as the answer for position i.', 'It is greater than x (everything else was popped) and the nearest such value clockwise.', 'Peeks at the last element without removing it.', 'Peeking rather than popping, because the same value can answer several positions.', 'Reading the result off a monotonic stack.'),
    N(13, 'Pushes x as a candidate for the positions before it.', 'For anything just before i, x is the nearest value of all.', 'push puts it on top; it is smaller than the value below, so the order holds.', 'Pushing the value; push the index when positions or distances are wanted.', 'The last step of each monotonic-stack iteration.'),
    N(15, 'Returns the answers.', 'Every real position was decided in the second lap.', 'Slots never written still hold -1: those are the maximum values.', 'A new list leaves the caller\'s input untouched.', 'End of any per-element answer pass.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The loop runs 2n times and every value is pushed at most twice and popped at most twice, so the inner while loop adds O(n) work in total. The stack and the answer hold at most 2n and n values.' },
  run({ nums }, t) {
    const n = nums.length;
    const ans = nums.map(() => -1);
    const decided = nums.map(() => false);
    const stack: number[] = [];
    const tokens = nums.map(S);
    const pic = (at: number | null) => stackPic(tokens, at, stack, shown(ans, decided));
    const top = () => stack[stack.length - 1] ?? 0;
    t.emit('start', 2, `n = ${S(n)}; the loop will run over ${S(2 * n)} positions, two laps of the circle.`, pic(null), [['n', n]]);
    t.emit('start', 3, 'Every answer starts as -1 and is overwritten only when a greater value is found.', pic(null));
    t.emit('start', 4, 'The stack holds candidates bottom to top, always strictly decreasing.', pic(null), [['stack', []]]);
    for (let i = 2 * n - 1; i >= 0; i--) {
      const lap = i >= n ? 'first (warm-up) lap' : 'real lap';
      t.emit('visit', 5, `i = ${S(i)}, ${lap}.`, pic(i % n), [['i', i]]);
      const x = nums[i % n] ?? 0;
      t.emit('read', 6, `x = nums[${S(i)} % ${S(n)}] = nums[${S(i % n)}] = ${S(x)}.`, pic(i % n), [['i', i], ['x', x]]);
      while (stack.length > 0 && top() <= x) {
        t.emit('compare', 7, `Top ${S(top())} is not greater than ${S(x)}, and ${S(x)} is nearer to everything on its left, so ${S(top())} is hidden for good.`, pic(i % n), [['i', i], ['x', x], ['top', top()]]);
        stack.pop();
        t.emit('pop', 8, `Popped. Stack is now [${stack.join(', ')}].`, pic(i % n), [['i', i], ['stack', [...stack]]]);
      }
      const answer = i < n && stack.length > 0;
      t.emit('check', 10, i >= n ? `i = ${S(i)} is in the warm-up lap: no answer is written, the stack is only being loaded.` : stack.length > 0 ? `Real lap and the stack is not empty: its top answers index ${S(i)}.` : `The stack is empty: nothing on the circle is greater than ${S(x)}, so index ${S(i)} keeps -1.`, pic(i % n), [['i', i], ['x', x]]);
      if (i < n) decided[i] = true;
      if (answer) {
        ans[i] = top();
        t.emit('answer', 11, `ans[${S(i)}] = ${S(ans[i])}, the nearest greater value clockwise from ${S(x)}.`, pic(i % n), [['i', i], ['ans[i]', ans[i]]]);
      }
      stack.push(x);
      t.emit('push', 13, `Push ${S(x)}: it is now the nearest candidate for the positions before it. Stack [${stack.join(', ')}].`, pic(i % n), [['i', i], ['stack', [...stack]]]);
    }
    t.emit('done', 15, `Both laps are done: [${ans.join(', ')}].`, pic(null), [['ans', [...ans]]]);
    return ans;
  },
  oracle({ nums }) {
    return nums.map((x, i) => {
      const around = [...nums.slice(i + 1), ...nums.slice(0, i)];
      const hit = around.find((y) => y > x);
      return hit === undefined ? -1 : hit;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  teaching: {
    statement: 'The list is a circle: after the last number comes the first one again. For each number, find the first number met going forward around the circle that is strictly greater than it. If there is none, its answer is -1.',
    inputFormat: 'A non-empty list of whole numbers, read as a circle.',
    outputFormat: 'A list of the same length: each position\'s next greater value around the circle, or -1.',
    intuition: 'A circle is just the list followed by itself. Running the ordinary next-greater stack over two copies, right to left, lets the values at the start of the list act as "to the right" of the values at the end.',
    bruteForce: 'From every position, walk forward with a wrapping index for up to n − 1 steps until something greater appears: O(n²).',
    optimal: 'Loop i from 2n − 1 down to 0 reading nums[i % n]. Pop every candidate not greater than the current value; in the real lap the top (if any) is the answer; push the value. O(n) time, O(n) space.',
    edgeCases: ['A single number has nothing else on the circle: its answer is -1.', 'Every copy of the largest value gets -1, because nothing on the circle is greater.', 'Values near the end of the list usually find their answer by wrapping back to the start.'],
    mistakes: ['Running only one lap, which leaves the end of the list without the wrapped-around candidates.', 'Popping with < instead of <=, which reports an equal value as greater.', 'Writing answers during the warm-up lap with an index of n or more, which goes out of bounds.'],
    hints: ['How would you look "past the end" if the list were written out twice?', 'Which positions of the doubled list need answers, and which only need to feed the stack?', 'The stack logic is the same as the straight version; only the loop bounds change.'],
    interview: 'Say the circle trick first (two laps with i % n), then reuse the straight monotonic-stack argument: each value is pushed and popped a constant number of times.',
  },
  examples: [
    { name: 'Wraps around', raw: { nums: '5, 9, 2, 7' }, why: '7 is last, so it finds 9 only by wrapping to the start; 9 is the maximum and gets -1.' },
    { name: 'Falling list', raw: { nums: '8, 6, 4, 2' }, why: 'Everything after 8 finds 8 by wrapping; with no wrap they would all be -1.' },
    { name: 'Repeated maximum', raw: { nums: '6, 1, 6' }, why: 'Both 6s get -1: an equal value is not greater.' },
    { name: 'Single number', raw: { nums: '42' }, why: 'Nothing else is on the circle, so the answer is -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.3 ? 4 : 30;
    return { nums: Array.from({ length: n }, () => randInt(rand, 0, hi)).join(', ') };
  },
};

// ───────────────────────────── 296 · Asteroid Collision ─────────────────────────────

interface Rocks {
  readonly asteroids: number[];
}

const asteroidBrute: Approach<Rocks, number[]> = {
  key: 'brute',
  name: 'Resolve one crash at a time and rescan',
  idea: 'Copy the row, find the first place where a right-mover sits just before a left-mover, settle that one crash, and start scanning again from the front. Repeat until a full scan finds no crash. Each crash can cost a whole rescan: O(n²).',
  listing: `function solve({ asteroids }) {
  const row = [...asteroids];
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < row.length; i++) {
      if (row[i] > 0 && row[i + 1] < 0) {
        const diff = row[i] + row[i + 1];
        if (diff > 0) row.splice(i + 1, 1);
        else if (diff < 0) row.splice(i, 1);
        else row.splice(i, 2);
        changed = true;
        break;
      }
    }
  }
  return row;
}`,
  syntaxLines: [14, 15, 16, 18],
  notes: [
    fn('works out which asteroids are left after every crash', 'asteroids'),
    N(2, 'Copies the asteroids into row, which will shrink as asteroids explode.', 'Removing items from the caller\'s own list would change their data.', 'The spread [...asteroids] makes a new array with the same values.', 'Marking dead asteroids instead of removing them avoids the copy but complicates "adjacent".', 'Simulations that destroy items as they go.'),
    N(3, 'Sets changed to true so the first round always runs.', 'The loop keeps going only while the last round settled a crash.', 'A boolean that each round resets and sets again on a crash.', 'A do…while loop would avoid the forced true but reads less plainly.', 'Repeat-until-stable loops.'),
    N(4, 'Starts another round whenever the previous one settled a crash.', 'One crash can create a new one: the survivor now touches a different neighbour.', 'The test is checked before every round; a calm round ends the loop.', 'Looping a fixed n times would also finish, but wastes rounds once the row is calm.', 'Fixed-point iteration: repeat until nothing changes.'),
    N(5, 'Assumes this round will find nothing to settle.', 'If no crash is found, the loop must stop after this round.', 'changed goes back to false; only a crash sets it to true again.', 'Counting crashes per round works too, but only "any or none" matters.', 'Resetting a flag at the start of each pass.'),
    N(6, 'Walks along every neighbouring pair (i, i + 1) of the current row.', 'Two asteroids can only meet if they are next to each other.', 'i stops when i + 1 would run past the end of the row.', 'The stack approach avoids rescanning from the front after every crash.', 'Scanning adjacent pairs of a list.'),
    N(7, 'Checks for a crash: a right-mover immediately followed by a left-mover.', 'Only that pattern meets; left-then-right or same-direction pairs fly apart or side by side.', 'Positive means moving right and negative means moving left.', 'Checking sizes here too would mix two questions; direction decides if they meet.', 'Detecting the one pattern that triggers an event.'),
    N(8, 'Adds the two values to compare their sizes in one number.', 'With opposite signs, the sum is positive when the right-mover is bigger and negative when the left-mover is.', 'row[i] is positive and row[i + 1] is negative, so the sum is the size difference.', 'Comparing Math.abs values says the same thing in two steps.', 'Comparing magnitudes of opposite-signed numbers.'),
    N(9, 'If the right-mover is bigger, removes the left-mover.', 'The smaller asteroid explodes; the larger one carries on.', 'splice(i + 1, 1) deletes one item at index i + 1.', 'Building a new array without that item works but costs a copy.', 'Removing one element from the middle of a list.'),
    N(10, 'If the left-mover is bigger, removes the right-mover.', 'This time the right-mover is the smaller one and explodes.', 'splice(i, 1) deletes the item at index i; the left-mover slides into its place.', 'The same deletion could be written with filter, at a higher cost.', 'Removing one element from the middle of a list.'),
    N(11, 'If they are the same size, removes both.', 'Equal sizes destroy each other completely.', 'splice(i, 2) deletes two items starting at index i.', 'Two separate splices would need care with the shifting index.', 'Removing a run of neighbouring elements.'),
    N(12, 'Records that this round settled a crash.', 'The row changed, so new neighbours may now collide: another round is needed.', 'changed becomes true, which keeps the while loop going.', 'Rescanning only near the crash is the optimisation the stack performs.', 'Flagging that a fixed point has not been reached yet.'),
    N(13, 'Leaves the scan right after one crash.', 'The row has just shrunk, so the remaining indices no longer line up; the next round rescans.', 'break leaves the for loop and returns control to the while test.', 'Carrying on with adjusted indices is possible but easy to get wrong.', 'Restarting a scan after modifying the list being scanned.'),
    N(17, 'Returns the asteroids that are left, in their original order.', 'A full round found no crash, so nothing will ever change again.', 'row may be empty if everything exploded.', 'Returning the copy leaves the caller\'s list as it was.', 'The end of a repeat-until-stable simulation.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'There can be up to n crashes, and after each one the scan starts again from the front, which can cost n steps; splice also shifts the items after it. The copy of the row is the extra memory.' },
  run({ asteroids }, t) {
    const row = [...asteroids];
    t.emit('copy', 2, `row = [${row.join(', ')}]: a copy that will shrink as asteroids explode.`, arrayViz(row), [['row', [...row]]]);
    let changed = true;
    t.emit('init', 3, 'changed = true so that the first round runs.', arrayViz(row), [['changed', changed]]);
    let round = 0;
    while (changed) {
      round++;
      t.emit('round', 4, `Round ${S(round)}: the last round ${round === 1 ? 'has not happened yet' : 'settled a crash'}, so scan the row again.`, arrayViz(row), [['round', round], ['row', [...row]]]);
      changed = false;
      t.emit('reset', 5, 'changed = false: unless a crash turns up, this is the last round.', arrayViz(row), [['changed', changed]]);
      for (let i = 0; i + 1 < row.length; i++) {
        const a = row[i] ?? 0;
        const b = row[i + 1] ?? 0;
        t.emit('pair', 6, `i = ${S(i)}: look at the neighbours ${S(a)} and ${S(b)}.`, arrayViz(row, { marks: { i }, highlight: [i, i + 1] }), [['i', i]]);
        const crash = a > 0 && b < 0;
        t.emit('test', 7, crash ? `${S(a)} moves right and ${S(b)} moves left: they crash.` : `${S(a)} and ${S(b)} do not head towards each other, so they never meet.`, arrayViz(row, { marks: { i }, highlight: [i, i + 1] }), [['i', i]]);
        if (crash) {
          const diff = a + b;
          t.emit('size', 8, `diff = ${S(a)} + (${S(b)}) = ${S(diff)}.`, arrayViz(row, { marks: { i }, highlight: [i, i + 1] }), [['i', i], ['diff', diff]]);
          if (diff > 0) {
            row.splice(i + 1, 1);
            t.emit('left-dies', 9, `The right-mover ${S(a)} is bigger: ${S(b)} explodes. row = [${row.join(', ')}].`, arrayViz(row, { marks: { i }, highlight: [i] }), [['row', [...row]]]);
          } else if (diff < 0) {
            row.splice(i, 1);
            t.emit('right-dies', 10, `The left-mover ${S(b)} is bigger: ${S(a)} explodes. row = [${row.join(', ')}].`, arrayViz(row, { marks: { i }, highlight: [i] }), [['row', [...row]]]);
          } else {
            row.splice(i, 2);
            t.emit('both-die', 11, `${S(a)} and ${S(b)} are the same size: both explode. row = [${row.join(', ')}].`, arrayViz(row), [['row', [...row]]]);
          }
          changed = true;
          t.emit('changed', 12, 'changed = true: the row is different now, so another round is needed.', arrayViz(row), [['changed', changed]]);
          t.emit('break', 13, 'Stop this scan: the indices shifted, so the next round starts from the front.', arrayViz(row), [['row', [...row]]]);
          break;
        }
      }
    }
    t.emit('done', 17, row.length === 0 ? 'A full round found no crash and nothing is left: every asteroid exploded.' : `A full round found no crash. Left: [${row.join(', ')}].`, arrayViz(row, { settled: row.map((_, k) => k) }), [['row', [...row]]]);
    return row;
  },
};

export const asteroidCollision: AlgorithmDef<Rocks, number[]> = {
  id: 'asteroid-collision',
  title: 'Asteroid Collision',
  source: credit(85, 'Asteroid Collision', 296, 'asteroid-collision'),
  family: 'stack-queue',
  catalogueIds: ['t0085'],
  optimalName: 'Stack of survivors',
  approaches: [asteroidBrute],
  fields: [{ name: 'asteroids', label: 'Asteroids', hint: 'Non-zero whole numbers, commas between. Size is the absolute value; + moves right, - moves left. 2 to 10.' }],
  limits: '2–10 asteroids, each from -99 to 99 and never 0 (the original allows up to 10,000, sizes up to 1000).',
  parse(raw) {
    const list = intList(raw['asteroids'], 'asteroids', { min: 2, max: 10, lo: -99, hi: 99 });
    if (!list.ok) return list;
    if (list.input.includes(0)) return err('asteroids', '0 is not an asteroid: every value needs a size and a direction (+ right, - left).');
    return { ok: true, input: { asteroids: list.input } };
  },
  listing: `function solve({ asteroids }) {
  const stack = [];
  for (const a of asteroids) {
    let alive = true;
    while (alive && a < 0 && stack.length > 0 && stack[stack.length - 1] > 0) {
      const top = stack[stack.length - 1];
      if (top < -a) {
        stack.pop();
      } else if (top === -a) {
        stack.pop();
        alive = false;
      } else {
        alive = false;
      }
    }
    if (alive) stack.push(a);
  }
  return stack;
}`,
  syntaxLines: [12, 14, 15, 17, 19],
  notes: [
    fn('works out which asteroids are left after every crash', 'asteroids', 'Simulations where each new item can cancel recent ones: undo stacks, bracket matching.'),
    N(2, 'Creates the stack of asteroids that are safe so far.', 'It always holds a calm row: no right-mover sits directly before a left-mover inside it.', 'A plain array used through push, pop and its last element; bottom is the leftmost survivor.', 'A stack because a new left-mover only ever hits the most recent right-movers, newest first.', 'Any left-to-right scan where new items cancel the latest old ones.'),
    N(3, 'Takes the asteroids one at a time, from left to right.', 'Each new asteroid only has to be checked against the survivors to its left.', 'for…of reads each value in order; the input is never changed.', 'An index loop would also work; the index is not needed here.', 'A single pass that settles each item as it arrives.'),
    N(4, 'Assumes the new asteroid survives until a crash says otherwise.', 'A right-mover, or a left-mover with no right-movers ahead of it, survives untouched.', 'A boolean that a lost or equal crash sets to false.', 'Returning early from a helper would also work, but a flag keeps one loop.', 'Tracking whether the current item survives a series of checks.'),
    N(5, 'Keeps crashing while the new asteroid is alive, moves left, and the top survivor moves right.', 'Only a right-mover directly before it can be hit; left-movers on the stack fly away with it.', 'Four conditions joined with &&; any one failing ends the crashes for this asteroid.', 'Checking a > 0 first would skip the loop for right-movers, which is what a < 0 does here.', 'A monotonic-style while loop: pop while the top conflicts with the newcomer.'),
    N(6, 'Reads the size of the right-mover on top of the stack.', 'The crash is decided by comparing it with the size of the newcomer.', 'Peeks at the last element; top is positive here.', 'A named variable makes the three comparisons below easier to read.', 'Peeking at a stack before deciding whether to pop.'),
    N(7, 'Checks whether the top survivor is smaller than the newcomer.', 'Then the top explodes and the newcomer keeps going into the next survivor.', '-a is the newcomer\'s size, since a is negative.', 'Math.abs(a) says the same; -a avoids a call because the sign is known.', 'Comparing sizes in a collision.'),
    N(8, 'Pops the smaller right-mover off the stack.', 'It has exploded, and the newcomer must now face the survivor below it.', 'pop removes the top; the while test runs again.', 'This pop is the only way a survivor ever leaves the stack, so all pops cost O(n) in total.', 'Every pop-while loop has this line.'),
    N(9, 'Checks whether the top survivor is exactly the newcomer\'s size.', 'Equal sizes destroy each other.', 'Strict equality between top and -a.', 'Folding this into the case above would wrongly keep the newcomer alive.', 'The tie case that many collision rules have.'),
    N(10, 'Pops the equal right-mover.', 'It explodes together with the newcomer.', 'pop removes the top survivor.', 'Popping before marking the newcomer dead keeps the two effects in reading order.', 'Removing a cancelled item from a stack.'),
    N(11, 'Marks the newcomer as destroyed as well.', 'It met an equal asteroid, so neither survives.', 'alive = false also ends the while loop.', 'A break would work here too; the flag is needed anyway for the push below.', 'Ending a loop because the current item is gone.'),
    N(13, 'Marks the newcomer as destroyed by a bigger right-mover.', 'The top survivor is larger, so it stays and the newcomer explodes.', 'alive = false ends the while loop and skips the push.', 'Nothing is popped: the winner stays where it is.', 'The case where the incoming item loses.'),
    N(16, 'If the newcomer survived, pushes it onto the stack.', 'It is now part of the calm row and may be hit by later left-movers if it moves right.', 'push adds it on top, after every survivor to its left.', 'A survivor that moves left can never be hit again, but keeping it on the stack keeps the output order.', 'The last step of each stack iteration.'),
    N(18, 'Returns the survivors, left to right.', 'The stack holds exactly the asteroids that never exploded, in their original order.', 'Bottom of the stack is the leftmost survivor, so it reads in order.', 'Returning the stack as it is: no reversing needed.', 'The end of a stack-based simulation.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every asteroid is pushed at most once and popped at most once, so the inner while loop does O(n) work across the whole pass. The stack holds at most n survivors.' },
  run({ asteroids }, t) {
    const tokens = asteroids.map(S);
    const fate = asteroids.map(() => '');
    const stack: number[] = [];
    const ids: number[] = [];
    const pic = (at: number | null) => stackPic(tokens, at, stack, fate);
    t.emit('start', 2, 'The stack holds the survivors so far; it starts empty.', pic(null), [['stack', []]]);
    asteroids.forEach((a, k) => {
      t.emit('visit', 3, `Next asteroid: ${S(a)}, moving ${a > 0 ? 'right' : 'left'} with size ${S(Math.abs(a))}.`, pic(k), [['a', a]]);
      let alive = true;
      t.emit('init', 4, `${S(a)} counts as alive until it loses a crash.`, pic(k), [['a', a], ['alive', alive]]);
      for (;;) {
        const go = alive && a < 0 && stack.length > 0 && (stack[stack.length - 1] ?? 0) > 0;
        t.emit('test', 5, go ? `${S(a)} moves left and the top survivor ${S(stack[stack.length - 1])} moves right: they crash.` : !alive ? `${S(a)} has exploded, so its crashes are over.` : a > 0 ? `${S(a)} moves right; nothing on its left can reach it.` : stack.length === 0 ? `No survivors to the left: ${S(a)} flies away safely.` : `The top survivor ${S(stack[stack.length - 1])} also moves left, so they never meet.`, pic(k), [['a', a], ['alive', alive]]);
        if (!go) break;
        const top = stack[stack.length - 1] ?? 0;
        t.emit('peek', 6, `top = ${S(top)}; compare it with the size of ${S(a)}, which is ${S(-a)}.`, pic(k), [['a', a], ['top', top]]);
        const smaller = top < -a;
        t.emit('compare', 7, smaller ? `${S(top)} < ${S(-a)}: the survivor on top is smaller.` : `${S(top)} is not smaller than ${S(-a)}.`, pic(k), [['a', a], ['top', top]]);
        if (smaller) {
          stack.pop();
          fate[ids.pop() ?? 0] = 'destroyed';
          t.emit('pop', 8, `${S(top)} explodes; ${S(a)} keeps going. Stack [${stack.join(', ')}].`, pic(k), [['stack', [...stack]]]);
          continue;
        }
        const equal = top === -a;
        t.emit('compare', 9, equal ? `${S(top)} equals ${S(-a)}: same size.` : `${S(top)} is bigger than ${S(-a)}.`, pic(k), [['a', a], ['top', top]]);
        if (equal) {
          stack.pop();
          fate[ids.pop() ?? 0] = 'destroyed';
          t.emit('pop', 10, `${S(top)} explodes. Stack [${stack.join(', ')}].`, pic(k), [['stack', [...stack]]]);
          alive = false;
          fate[k] = 'destroyed';
          t.emit('dead', 11, `${S(a)} explodes too: equal sizes destroy each other.`, pic(k), [['alive', alive]]);
        } else {
          alive = false;
          fate[k] = 'destroyed';
          t.emit('dead', 13, `${S(a)} explodes against the bigger ${S(top)}, which stays.`, pic(k), [['alive', alive]]);
        }
      }
      if (alive) {
        stack.push(a);
        ids.push(k);
      }
      t.emit(alive ? 'push' : 'skip', 16, alive ? `${S(a)} survives and joins the stack: [${stack.join(', ')}].` : `${S(a)} did not survive, so nothing is pushed.`, pic(k), [['stack', [...stack]]]);
    });
    for (const id of ids) fate[id] = 'survives';
    t.emit('done', 18, stack.length === 0 ? 'Every asteroid exploded: the answer is an empty list.' : `Survivors, left to right: [${stack.join(', ')}].`, pic(null), [['stack', [...stack]]]);
    return stack;
  },
  oracle({ asteroids }) {
    // Settle the right-most crash each time: a different order, same final row.
    const r = [...asteroids];
    for (;;) {
      let k = -1;
      for (let i = r.length - 2; i >= 0 && k < 0; i--) if ((r[i] ?? 0) > 0 && (r[i + 1] ?? 0) < 0) k = i;
      if (k < 0) return r;
      const s = (r[k] ?? 0) + (r[k + 1] ?? 0);
      if (s > 0) r.splice(k + 1, 1);
      else if (s < 0) r.splice(k, 1);
      else r.splice(k, 2);
    }
  },
  format: (o) => `[${o.join(', ')}]`,
  teaching: {
    statement: 'A row of asteroids all fly at the same speed. Each value\'s sign is its direction (positive moves right, negative moves left) and its absolute value is its size. When two meet, the smaller one explodes; equal sizes both explode. Return the asteroids left once no more crashes can happen, in their original order.',
    inputFormat: 'A list of non-zero whole numbers, left to right.',
    outputFormat: 'The surviving asteroids, left to right (possibly an empty list).',
    intuition: 'Only a right-mover followed later by a left-mover can meet. Read left to right and keep the survivors on a stack: a new left-mover crashes into the most recent right-movers first, exactly the top of the stack.',
    bruteForce: 'Find the first right-then-left neighbour pair, settle it, and rescan from the start; repeat until a scan is calm: O(n²).',
    optimal: 'Scan once with a stack of survivors. A right-mover is pushed. A left-mover pops smaller right-movers off the top, dies on an equal one (popping it too) or a bigger one, and is pushed if it outlives them all. O(n) time.',
    edgeCases: ['Left-movers at the front and right-movers at the back never meet: nothing changes.', 'Two equal asteroids meeting both disappear; everything can explode, leaving an empty list.', 'One large left-mover can sweep away several smaller right-movers in a row.'],
    mistakes: ['Treating a left-mover followed by a right-mover as a crash: they move apart.', 'Stopping after the first crash a left-mover wins, instead of letting it hit the next survivor.', 'Forgetting the equal case, which must remove both asteroids.'],
    hints: ['Which pairs of directions can actually meet?', 'When a new left-mover arrives, which earlier asteroid does it hit first?', 'What does the stack look like when no more crashes are possible?'],
    interview: 'State the invariant: the stack is always a calm row (left-movers, then right-movers). Then show each asteroid is pushed and popped at most once.',
  },
  examples: [
    { name: 'One sweeps two', raw: { asteroids: '3, 4, -6' }, why: '-6 is bigger than both right-movers, so it pops 4, then 3, and survives alone.' },
    { name: 'Equal sizes', raw: { asteroids: '7, -7, 2' }, why: '7 and -7 destroy each other; 2 comes later and survives.' },
    { name: 'Right-mover holds', raw: { asteroids: '8, -3, -5' }, why: '8 beats -3 and then -5, so only 8 is left.' },
    { name: 'Mixed', raw: { asteroids: '2, -9, 9, -2' }, why: '-9 wipes out 2 and flies away left; later 9 beats -2.' },
    { name: 'Moving apart', raw: { asteroids: '-4, 6' }, why: 'Left-mover first and right-mover second: they never meet.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const big = rand() < 0.5 ? 6 : 40;
    return {
      asteroids: Array.from({ length: n }, () => {
        const size = randInt(rand, 1, big);
        return rand() < 0.5 ? size : -size;
      }).join(', '),
    };
  },
};

// ───────────────────────────── 297 · Sum of Subarray Minimums ─────────────────────────────

interface Arr {
  readonly arr: number[];
}

const MOD = 1e9 + 7;
const allSubarrays = (a: ReadonlyArray<number>) => {
  const out: number[][] = [];
  for (let i = 0; i < a.length; i++) for (let j = i; j < a.length; j++) out.push(a.slice(i, j + 1));
  return out;
};

const minSumBrute: Approach<Arr, number> = {
  key: 'brute',
  name: 'Every subarray, with a running minimum',
  idea: 'Fix a start i, then stretch the end j to the right one step at a time, keeping the smallest value seen so far; that is the minimum of arr[i..j], so add it. All n(n + 1)/2 subarrays are visited: O(n²).',
  listing: `function solve({ arr }) {
  const MOD = 1e9 + 7;
  let total = 0;
  for (let i = 0; i < arr.length; i++) {
    let low = arr[i];
    for (let j = i; j < arr.length; j++) {
      low = Math.min(low, arr[j]);
      total = (total + low) % MOD;
    }
  }
  return total;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('adds up the minimum of every contiguous subarray', 'arr'),
    N(2, 'Names the modulus 1,000,000,007 that the answer is reported under.', 'On long inputs the true total is far too big, so the problem asks for it modulo this prime.', '1e9 + 7 is the number 1000000007 written in exponent form.', 'A named constant instead of repeating the literal, so a typo cannot slip in.', 'Counting problems whose answers grow beyond 64-bit integers.'),
    N(3, 'Starts the running total at 0.', 'Each subarray\'s minimum is added to it once.', 'A number that only ever grows, kept below MOD.', 'Collecting the minimums in a list first would waste memory.', 'Any accumulate-over-all-cases loop.'),
    N(4, 'Picks every start index i of a subarray.', 'Each subarray is fixed by where it starts and where it ends.', 'i runs from 0 to the last index.', 'Looping over lengths first works too but makes the running minimum awkward.', 'Enumerating all subarrays: outer loop for the start.'),
    N(5, 'Starts the running minimum at arr[i].', 'The shortest subarray from i is just [arr[i]], whose minimum is arr[i].', 'low is reset for every new start.', 'Recomputing the minimum of each slice from scratch would cost another loop: O(n³).', 'Running minimums and maximums over a growing window.'),
    N(6, 'Extends the end j of the subarray one place at a time.', 'Each step gives a new subarray arr[i..j], one element longer.', 'j runs from i to the end of the list.', 'This nested loop is why the brute force is O(n²).', 'Enumerating all subarrays: inner loop for the end.'),
    N(7, 'Updates low to the minimum of arr[i..j].', 'The new element arr[j] either lowers the minimum or leaves it unchanged.', 'Math.min of the old minimum and the new element.', 'An if statement comparing the two does the same thing.', 'Keeping a running extreme while a window grows.'),
    N(8, 'Adds the minimum of this subarray to the total, under the modulus.', 'Every subarray contributes its own minimum exactly once.', 'Taking % MOD after every addition keeps the number small.', 'Reducing only at the end could overflow on large inputs in fixed-size integers.', 'Modular accumulation.'),
    N(11, 'Returns the total of all the minimums.', 'Every subarray has been visited once.', 'The value is already reduced modulo MOD.', 'Returning a number, as the problem asks.', 'The end of an accumulate-over-all-subarrays loop.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit all n(n + 1)/2 subarrays, each in constant time thanks to the running minimum. Only a few numbers are stored.' },
  run({ arr }, t) {
    let total = 0;
    t.emit('start', 2, 'MOD = 1,000,000,007: the answer is reported modulo this prime.', arrayViz(arr), [['MOD', MOD]]);
    t.emit('start', 3, 'total = 0; every subarray will add its minimum.', arrayViz(arr), [['total', total]]);
    for (let i = 0; i < arr.length; i++) {
      t.emit('start-at', 4, `i = ${S(i)}: subarrays that start at index ${S(i)}.`, arrayViz(arr, { marks: { i }, highlight: [i] }), [['i', i], ['total', total]]);
      let low = arr[i] ?? 0;
      t.emit('low', 5, `low = arr[${S(i)}] = ${S(low)}.`, arrayViz(arr, { marks: { i }, highlight: [i] }), [['i', i], ['low', low]]);
      for (let j = i; j < arr.length; j++) {
        t.emit('end-at', 6, `j = ${S(j)}: the subarray from index ${S(i)} to index ${S(j)}.`, arrayViz(arr, { marks: { i, j }, range: [i, j] }), [['i', i], ['j', j]]);
        low = Math.min(low, arr[j] ?? 0);
        t.emit('min', 7, `low = min(…, ${S(arr[j])}) = ${S(low)}, the smallest value in this subarray.`, arrayViz(arr, { marks: { i, j }, range: [i, j], highlight: [j] }), [['j', j], ['low', low]]);
        total = (total + low) % MOD;
        t.emit('add', 8, `total += ${S(low)} → ${S(total)}.`, arrayViz(arr, { marks: { i, j }, range: [i, j] }), [['low', low], ['total', total]]);
      }
    }
    t.emit('done', 11, `All subarrays are counted: the sum of their minimums is ${S(total)}.`, arrayViz(arr), [['total', total]]);
    return total;
  },
};

export const sumSubarrayMinimums: AlgorithmDef<Arr, number> = {
  id: 'sum-subarray-minimums',
  title: 'Sum of Subarray Minimums',
  source: credit(331, 'Sum of Subarray Minimums', 297, 'sum-of-subarray-minimums'),
  family: 'stack-queue',
  catalogueIds: ['t0331'],
  optimalName: 'Each value\'s share, from two monotonic stacks',
  approaches: [minSumBrute],
  fields: [{ name: 'arr', label: 'Numbers', hint: 'Whole numbers from 1 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from 1 to 99 (the original allows up to 100,000 numbers up to 10⁶; the answer is taken modulo 1,000,000,007).',
  parse(raw) {
    const arr = intList(raw['arr'], 'arr', { min: 1, max: 10, lo: 1, hi: 99 });
    return arr.ok ? { ok: true, input: { arr: arr.input } } : arr;
  },
  listing: `function solve({ arr }) {
  const MOD = 1e9 + 7;
  const n = arr.length;
  const left = new Array(n);
  const right = new Array(n);
  let stack = [];
  for (let i = 0; i < n; i++) {
    while (stack.length > 0 && arr[stack[stack.length - 1]] > arr[i]) stack.pop();
    left[i] = stack.length > 0 ? i - stack[stack.length - 1] : i + 1;
    stack.push(i);
  }
  stack = [];
  for (let i = n - 1; i >= 0; i--) {
    while (stack.length > 0 && arr[stack[stack.length - 1]] >= arr[i]) stack.pop();
    right[i] = stack.length > 0 ? stack[stack.length - 1] - i : n - i;
    stack.push(i);
  }
  let total = 0;
  for (let i = 0; i < n; i++) {
    total = (total + arr[i] * left[i] * right[i]) % MOD;
  }
  return total;
}`,
  syntaxLines: [11, 17, 21, 23],
  notes: [
    fn('adds up the minimum of every contiguous subarray', 'arr', 'Counting how many ranges each element is the extreme of: histogram areas, stock spans.'),
    N(2, 'Names the modulus 1,000,000,007 that the answer is reported under.', 'On long inputs the true total is far too big, so it is asked for modulo this prime.', '1e9 + 7 is 1000000007 written in exponent form.', 'A named constant instead of repeating the literal.', 'Counting problems with huge answers.'),
    N(3, 'Stores the length of the list in n.', 'Both stack passes and the final sum loop are bounded by it.', 'arr.length is read once; the list never changes.', 'Repeating arr.length works too but is noisier.', 'Loops over a fixed-size list.'),
    N(4, 'Creates left: for each i, how many start positions make arr[i] the minimum.', 'A subarray whose minimum is arr[i] must start after the previous value that is ≤ arr[i].', 'An array of n slots, filled by the first stack pass.', 'Storing the distance, not the index, makes the final product direct.', 'Contribution counting: how many ranges an element dominates.'),
    N(5, 'Creates right: for each i, how many end positions keep arr[i] the minimum.', 'The subarray must end before the next value strictly smaller than arr[i].', 'An array of n slots, filled by the second stack pass.', 'Again a distance, so left[i] × right[i] counts the subarrays directly.', 'Contribution counting, right-hand side.'),
    N(6, 'Creates an empty stack of indices for the first pass.', 'Its values, read through the indices, rise from bottom to top, so the top is the nearest smaller-or-equal value to the left.', 'Indices are stored, not values, because distances are needed.', 'let rather than const, because the stack is reset for the second pass.', 'Nearest smaller element to the left.'),
    N(7, 'Walks left to right to find each value\'s previous smaller-or-equal value.', 'Everything to the left of i is already on the stack or was popped for good.', 'i runs from 0 to n − 1.', 'Rescanning leftward for each i would cost O(n²).', 'Previous-smaller passes run left to right.'),
    N(8, 'Pops every index whose value is strictly greater than arr[i].', 'Those values are bigger and farther left than arr[i], so no later position will stop at them.', 'Each pop removes one index; the loop ends at an empty stack or a value ≤ arr[i].', '> here and >= in the second pass: one side counts ties and the other does not, so a subarray with two equal minimums is counted once.', 'Maintaining an increasing stack.'),
    N(9, 'Sets left[i] to the distance to the previous smaller-or-equal value, or i + 1 if there is none.', 'The subarray can start at any of the positions after that value, up to and including i.', 'The top of the stack is that previous value\'s index; with an empty stack every start from 0 works.', 'A conditional expression keeps the two cases on one line.', 'Turning a nearest-smaller index into a count of choices.'),
    N(10, 'Pushes index i onto the stack.', 'For the positions to its right, arr[i] is now the nearest candidate.', 'push puts i on top; its value is ≥ the value below, so the order holds.', 'Pushing the index, because the next lines need distances.', 'The last step of each monotonic-stack iteration.'),
    N(12, 'Empties the stack for the second pass.', 'The second pass looks the other way and must start with no candidates.', 'A fresh empty array replaces the old one.', 'Reusing one variable keeps the two passes visibly alike.', 'Running two mirrored monotonic passes.'),
    N(13, 'Walks right to left to find each value\'s next strictly smaller value.', 'Everything to the right of i has already been seen.', 'i runs from n − 1 down to 0.', 'The mirror image of the first pass.', 'Next-smaller passes run right to left.'),
    N(14, 'Pops every index whose value is greater than or equal to arr[i].', 'They cannot be the next strictly smaller value for i or anyone further left.', 'The loop ends at an empty stack or a value < arr[i].', '>= here is the other half of the tie rule: equal values to the right do not stop the subarray.', 'Maintaining an increasing stack, ties popped.'),
    N(15, 'Sets right[i] to the distance to the next strictly smaller value, or n − i if there is none.', 'The subarray can end anywhere from i up to just before that value.', 'The top of the stack is that index; with an empty stack every end up to n − 1 works.', 'A conditional expression keeps the two cases on one line.', 'Turning a nearest-smaller index into a count of choices.'),
    N(16, 'Pushes index i onto the stack.', 'For the positions to its left, arr[i] is now the nearest candidate.', 'push keeps the values increasing from bottom to top.', 'Indices again, because distances are needed.', 'The last step of each monotonic-stack iteration.'),
    N(18, 'Starts the total at 0.', 'Each value will add its whole share in one go.', 'A number kept below MOD.', 'Summing as the passes run would mix concerns; a separate loop reads clearly.', 'Accumulating contributions.'),
    N(19, 'Visits every position once more.', 'Each position is the minimum of exactly left[i] × right[i] subarrays.', 'i runs from 0 to n − 1.', 'Could be folded into the second pass; kept apart for clarity.', 'Summing per-element contributions.'),
    N(20, 'Adds arr[i] times the number of subarrays where it is the minimum.', 'Every subarray is counted once, under the position of its leftmost minimum.', 'left[i] starts times right[i] ends, times the value, reduced modulo MOD.', 'In fixed-size integers, the product needs a 64-bit type before the modulo.', 'The contribution technique: sum of value × how often it is chosen.'),
    N(22, 'Returns the total.', 'All shares have been added.', 'Already reduced modulo MOD.', 'A number, as the problem asks.', 'End of a contribution sum.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each pass pushes every index once and pops it at most once, so both while loops together cost O(n); the final loop is O(n). The stack, left and right hold n numbers each.' },
  run({ arr }, t) {
    const n = arr.length;
    const tokens = arr.map(S);
    const left: number[] = [];
    const right: number[] = [];
    const out = arr.map(() => '');
    let stack: number[] = [];
    const pic = (at: number | null) => stackPic(tokens, at, stack.map((k) => `${S(arr[k])}@${S(k)}`), out);
    t.emit('start', 2, 'MOD = 1,000,000,007: the answer is reported modulo this prime.', pic(null), [['MOD', MOD]]);
    t.emit('start', 3, `n = ${S(n)} numbers in the list.`, pic(null), [['n', n]]);
    t.emit('start', 4, 'left[i] will count the start positions for which arr[i] is the minimum.', pic(null));
    t.emit('start', 5, 'right[i] will count the end positions for which arr[i] stays the minimum.', pic(null));
    t.emit('start', 6, 'The stack holds indices whose values rise from bottom to top.', pic(null), [['stack', []]]);
    for (let i = 0; i < n; i++) {
      const x = arr[i] ?? 0;
      t.emit('visit', 7, `Pass 1, i = ${S(i)}: how far left can a subarray reach with ${S(x)} as its minimum?`, pic(i), [['i', i]]);
      while (stack.length > 0 && (arr[stack[stack.length - 1] ?? 0] ?? 0) > x) {
        const k = stack.pop() ?? 0;
        t.emit('pop', 8, `${S(arr[k])} at index ${S(k)} is greater than ${S(x)}: pop it, it can never stop anyone to the right.`, pic(i), [['i', i], ['popped', k]]);
      }
      t.emit('stop', 8, stack.length > 0 ? `Top ${S(arr[stack[stack.length - 1] ?? 0])} at index ${S(stack[stack.length - 1])} is ≤ ${S(x)}: stop popping.` : 'The stack is empty: nothing to the left is ≤ this value.', pic(i), [['i', i]]);
      const l = stack.length > 0 ? i - (stack[stack.length - 1] ?? 0) : i + 1;
      left[i] = l;
      out[i] = `L${S(l)}`;
      t.emit('left', 9, `left[${S(i)}] = ${S(l)}: a subarray with minimum ${S(x)} can start at any of ${S(l)} position${l === 1 ? '' : 's'}.`, pic(i), [['i', i], ['left[i]', l]]);
      stack.push(i);
      t.emit('push', 10, `Push index ${S(i)} (value ${S(x)}).`, pic(i), [['stack', [...stack]]]);
    }
    stack = [];
    t.emit('reset', 12, 'Empty the stack for the second pass, right to left.', pic(null), [['stack', []]]);
    for (let i = n - 1; i >= 0; i--) {
      const x = arr[i] ?? 0;
      t.emit('visit', 13, `Pass 2, i = ${S(i)}: how far right can a subarray reach with ${S(x)} still its minimum?`, pic(i), [['i', i]]);
      while (stack.length > 0 && (arr[stack[stack.length - 1] ?? 0] ?? 0) >= x) {
        const k = stack.pop() ?? 0;
        t.emit('pop', 14, `${S(arr[k])} at index ${S(k)} is ≥ ${S(x)}: pop it, it is not strictly smaller.`, pic(i), [['i', i], ['popped', k]]);
      }
      t.emit('stop', 14, stack.length > 0 ? `Top ${S(arr[stack[stack.length - 1] ?? 0])} at index ${S(stack[stack.length - 1])} is < ${S(x)}: stop popping.` : 'The stack is empty: nothing to the right is smaller than this value.', pic(i), [['i', i]]);
      const r = stack.length > 0 ? (stack[stack.length - 1] ?? 0) - i : n - i;
      right[i] = r;
      out[i] = `L${S(left[i])} R${S(r)}`;
      t.emit('right', 15, `right[${S(i)}] = ${S(r)}: the subarray can end at any of ${S(r)} position${r === 1 ? '' : 's'}.`, pic(i), [['i', i], ['right[i]', r]]);
      stack.push(i);
      t.emit('push', 16, `Push index ${S(i)} (value ${S(x)}).`, pic(i), [['stack', [...stack]]]);
    }
    let total = 0;
    t.emit('start', 18, 'total = 0; now add each value times the number of subarrays it is the minimum of.', pic(null), [['total', total]]);
    for (let i = 0; i < n; i++) {
      t.emit('visit', 19, `i = ${S(i)}: ${S(arr[i])} is the minimum of ${S(left[i])} × ${S(right[i])} subarrays.`, pic(i), [['i', i]]);
      const share = (arr[i] ?? 0) * (left[i] ?? 0) * (right[i] ?? 0);
      total = (total + share) % MOD;
      out[i] = `+${S(share)}`;
      t.emit('add', 20, `total += ${S(arr[i])} × ${S(left[i])} × ${S(right[i])} = ${S(share)} → ${S(total)}.`, pic(i), [['i', i], ['total', total]]);
    }
    t.emit('done', 22, `The sum of all subarray minimums is ${S(total)}.`, pic(null), [['total', total]]);
    return total;
  },
  oracle({ arr }) {
    return allSubarrays(arr).reduce((sum, sub) => (sum + Math.min(...sub)) % MOD, 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of positive whole numbers, take every contiguous subarray, find its smallest value, and add those smallest values together. Report the total modulo 1,000,000,007.',
    inputFormat: 'A non-empty list of positive whole numbers.',
    outputFormat: 'One number: the sum of the minimums of all subarrays, modulo 1,000,000,007.',
    intuition: 'Turn the question around: instead of asking each subarray for its minimum, ask each value how many subarrays it is the minimum of. That count is (choices of start) × (choices of end), and the limits of those choices are its nearest smaller values on each side.',
    bruteForce: 'Enumerate every start and stretch the end with a running minimum, adding it each time: O(n²).',
    optimal: 'One increasing stack, left to right, gives each value\'s distance to the previous value ≤ it; another, right to left, gives the distance to the next value < it. Add value × left × right for every position. O(n) time.',
    edgeCases: ['A single number is the only subarray: the answer is that number.', 'Equal values: one side must count ties and the other must not, or a subarray with two equal minimums is counted twice.', 'A sorted list: each value is the minimum of everything that starts at it (increasing) or ends at it (decreasing).'],
    mistakes: ['Using strict comparisons on both sides, which counts subarrays with repeated minimums twice.', 'Using ≤ on both sides, which counts them zero times.', 'Forgetting the modulus, or multiplying three large numbers in 32-bit integers before reducing.'],
    hints: ['For a fixed value, which subarrays have it as their minimum?', 'Where must such a subarray stop on the left, and on the right?', 'What happens when the same value appears twice inside one subarray?'],
    interview: 'Lead with the contribution idea, then the two nearest-smaller passes, and state the tie rule explicitly before writing the comparisons.',
  },
  examples: [
    { name: 'Small mix', raw: { arr: '4, 1, 3' }, why: 'The 1 in the middle is the minimum of four of the six subarrays.' },
    { name: 'Five values', raw: { arr: '1, 6, 2, 7, 3' }, why: 'Pops happen in both passes; 1 is the minimum of every subarray that contains it.' },
    { name: 'All equal', raw: { arr: '2, 2, 2' }, why: 'Ties: each of the six subarrays must be counted exactly once, giving 12.' },
    { name: 'Single number', raw: { arr: '5' }, why: 'One subarray, so the answer is the value itself.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.35 ? 3 : 99;
    return { arr: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
};

// ───────────────────────────── 298 · Sum of Subarray Ranges ─────────────────────────────

const rangeBrute: Approach<Nums, number> = {
  key: 'brute',
  name: 'Every subarray, with running minimum and maximum',
  idea: 'Fix a start i, stretch the end j one step at a time, and keep both the smallest and the largest value seen so far; their difference is the range of arr[i..j]. All n(n + 1)/2 subarrays are visited: O(n²).',
  listing: `function solve({ nums }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let low = nums[i];
    let high = nums[i];
    for (let j = i; j < nums.length; j++) {
      low = Math.min(low, nums[j]);
      high = Math.max(high, nums[j]);
      total += high - low;
    }
  }
  return total;
}`,
  syntaxLines: [10, 11, 13],
  notes: [
    fn('adds up the range (largest minus smallest) of every contiguous subarray', 'nums'),
    N(2, 'Starts the running total at 0.', 'Each subarray adds its own range to it once.', 'A plain number; with large inputs it needs a 64-bit type.', 'Collecting every range in a list first would waste memory.', 'Any accumulate-over-all-cases loop.'),
    N(3, 'Picks every start index i of a subarray.', 'Each subarray is fixed by its start and its end.', 'i runs from 0 to the last index.', 'Looping over lengths first would make the running extremes awkward.', 'Enumerating all subarrays: outer loop for the start.'),
    N(4, 'Starts the running minimum at nums[i].', 'The one-element subarray [nums[i]] has nums[i] as its minimum.', 'low is reset for every new start.', 'Recomputing the minimum of every slice would add a third loop: O(n³).', 'Running extremes over a growing window.'),
    N(5, 'Starts the running maximum at nums[i] as well.', 'The one-element subarray has the same value as its maximum, so its range is 0.', 'high is reset for every new start.', 'Tracking both extremes in one pass halves the work of two separate scans.', 'Running extremes over a growing window.'),
    N(6, 'Extends the end j of the subarray one place at a time.', 'Each step makes a new subarray nums[i..j], one element longer.', 'j runs from i to the end of the list.', 'This nested loop is why the brute force is O(n²).', 'Enumerating all subarrays: inner loop for the end.'),
    N(7, 'Updates low to the minimum of nums[i..j].', 'The new element either lowers the minimum or leaves it alone.', 'Math.min of the old minimum and nums[j].', 'An if statement does the same; Math.min reads in one line.', 'Keeping a running minimum.'),
    N(8, 'Updates high to the maximum of nums[i..j].', 'The new element either raises the maximum or leaves it alone.', 'Math.max of the old maximum and nums[j].', 'An if statement does the same; Math.max reads in one line.', 'Keeping a running maximum.'),
    N(9, 'Adds this subarray\'s range to the total.', 'The range is largest minus smallest, and every subarray counts once.', 'high − low is never negative.', 'Summing maxima and minima separately is the idea the optimal version builds on.', 'Accumulating a per-subarray measure.'),
    N(12, 'Returns the total of all ranges.', 'Every subarray has been visited exactly once.', 'The result can be large on long inputs, hence a 64-bit "long" in typed languages.', 'A number, as the problem asks.', 'The end of an accumulate-over-all-subarrays loop.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit all n(n + 1)/2 subarrays, each in constant time thanks to the running minimum and maximum. Only a few numbers are stored.' },
  run({ nums }, t) {
    let total = 0;
    t.emit('start', 2, 'total = 0; every subarray will add its largest minus its smallest value.', arrayViz(nums), [['total', total]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start-at', 3, `i = ${S(i)}: subarrays that start at index ${S(i)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['total', total]]);
      let low = nums[i] ?? 0;
      t.emit('low', 4, `low = nums[${S(i)}] = ${S(low)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['low', low]]);
      let high = nums[i] ?? 0;
      t.emit('high', 5, `high = nums[${S(i)}] = ${S(high)}.`, arrayViz(nums, { marks: { i }, highlight: [i] }), [['i', i], ['high', high]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end-at', 6, `j = ${S(j)}: the subarray from index ${S(i)} to index ${S(j)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j] }), [['i', i], ['j', j]]);
        low = Math.min(low, nums[j] ?? 0);
        t.emit('min', 7, `low = ${S(low)}, the smallest value in this subarray.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j] }), [['low', low]]);
        high = Math.max(high, nums[j] ?? 0);
        t.emit('max', 8, `high = ${S(high)}, the largest value in this subarray.`, arrayViz(nums, { marks: { i, j }, range: [i, j], highlight: [j] }), [['high', high]]);
        total += high - low;
        t.emit('add', 9, `total += ${S(high)} − (${S(low)}) = ${S(high - low)} → ${S(total)}.`, arrayViz(nums, { marks: { i, j }, range: [i, j] }), [['total', total]]);
      }
    }
    t.emit('done', 12, `All subarrays are counted: the sum of their ranges is ${S(total)}.`, arrayViz(nums), [['total', total]]);
    return total;
  },
};

export const sumSubarrayRanges: AlgorithmDef<Nums, number> = {
  id: 'sum-subarray-ranges',
  title: 'Sum of Subarray Ranges',
  source: credit(359, 'Sum of Subarray Ranges', 298, 'sum-of-subarray-ranges'),
  family: 'stack-queue',
  catalogueIds: ['t0359'],
  optimalName: 'Sum of maxima minus sum of minima, by monotonic stacks',
  approaches: [rangeBrute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99 (the original allows up to 10⁶ numbers of size up to 10⁹, so the answer needs a 64-bit integer).',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  listing: `function solve({ nums }) {
  const n = nums.length;
  const sumOf = (beats) => {
    const left = new Array(n);
    const stack = [];
    for (let i = 0; i < n; i++) {
      while (stack.length > 0 && beats(nums[i], nums[stack[stack.length - 1]])) stack.pop();
      left[i] = stack.length > 0 ? i - stack[stack.length - 1] : i + 1;
      stack.push(i);
    }
    stack.length = 0;
    let sum = 0;
    for (let i = n - 1; i >= 0; i--) {
      while (stack.length > 0 && !beats(nums[stack[stack.length - 1]], nums[i])) stack.pop();
      const right = stack.length > 0 ? stack[stack.length - 1] - i : n - i;
      sum += nums[i] * left[i] * right;
      stack.push(i);
    }
    return sum;
  };
  return sumOf((a, b) => a > b) - sumOf((a, b) => a < b);
}`,
  syntaxLines: [10, 18, 20, 22],
  notes: [
    fn('adds up the range (largest minus smallest) of every contiguous subarray', 'nums', 'Splitting a sum of differences into two sums that are each easy to count.'),
    N(2, 'Stores the length of the list in n.', 'Both stack passes inside the helper are bounded by it.', 'nums.length is read once; the list never changes.', 'Repeating nums.length works too but is noisier.', 'Loops over a fixed-size list.'),
    N(3, 'Defines sumOf, which adds every subarray\'s "winner" under a comparison called beats.', 'The sum of maxima and the sum of minima are the same computation with the comparison flipped.', 'beats(a, b) says whether a wins over b: a > b for maxima, a < b for minima.', 'One helper used twice instead of two near-identical copies of the code.', 'Passing a comparison in, like the compare function given to sort.'),
    N(4, 'Creates left: for each i, how many start positions make nums[i] the winner.', 'A subarray won by nums[i] must start after the previous value that is at least as strong.', 'An array of n slots, filled by the first pass.', 'Distances, not indices, so the final product is direct.', 'Contribution counting: how many ranges an element dominates.'),
    N(5, 'Creates an empty stack of indices.', 'Read through the indices, its values get weaker from bottom to top, so the top is the nearest stronger-or-equal value.', 'Indices are stored, because distances are needed.', 'const is fine: the stack is emptied with length = 0, not replaced.', 'Nearest greater or smaller element searches.'),
    N(6, 'Walks left to right to find each value\'s previous stronger-or-equal value.', 'Everything left of i is either on the stack or was popped for good.', 'i runs from 0 to n − 1.', 'Rescanning leftwards for every i would cost O(n²).', 'Previous-greater and previous-smaller passes.'),
    N(7, 'Pops every index that nums[i] strictly beats.', 'Those values are weaker and farther left, so no later position will ever stop at them.', 'The loop ends at an empty stack or a value at least as strong as nums[i].', 'Strict here and non-strict in the second pass, so a subarray with two equal winners is counted once.', 'Maintaining a monotonic stack with a pluggable comparison.'),
    N(8, 'Sets left[i] to the distance to the previous stronger-or-equal value, or i + 1 if none.', 'The subarray can start at any position after that value, up to i itself.', 'The top of the stack holds that value\'s index; an empty stack means every start from 0 works.', 'A conditional expression keeps both cases on one line.', 'Turning a nearest-index into a count of choices.'),
    N(9, 'Pushes index i onto the stack.', 'For positions to its right, nums[i] is now the nearest candidate.', 'push puts i on top, which keeps the stack monotonic.', 'Pushing the index, because distances are needed.', 'The last step of each monotonic-stack iteration.'),
    N(11, 'Empties the stack for the second pass.', 'The right-to-left pass must start with no candidates.', 'Setting length to 0 clears the array in place.', 'stack = [] would need let; clearing in place keeps const.', 'Reusing one buffer for two passes.'),
    N(12, 'Starts the sum of winners at 0.', 'Each position will add its whole share in one go during the second pass.', 'A plain number; can be negative when the values are negative.', 'A separate final loop would also work; folding it in saves a pass.', 'Accumulating contributions.'),
    N(13, 'Walks right to left to find each value\'s next strictly stronger value.', 'Everything right of i has already been seen.', 'i runs from n − 1 down to 0.', 'The mirror image of the first pass.', 'Next-greater and next-smaller passes.'),
    N(14, 'Pops every index that is not strictly stronger than nums[i].', 'Equal or weaker values to the right do not stop a subarray won by nums[i].', '!beats(top, nums[i]) is true for weaker and for equal values.', 'This is the other half of the tie rule: ties stop on the left but not on the right.', 'Maintaining a monotonic stack, ties popped.'),
    N(15, 'Computes right: how many end positions keep nums[i] the winner.', 'The subarray may end anywhere from i up to just before the next stronger value.', 'Distance to the top index, or n − i with an empty stack.', 'A local const; it is used once, straight away.', 'Turning a nearest-index into a count of choices.'),
    N(16, 'Adds nums[i] times the number of subarrays it wins.', 'It is the winner of exactly left[i] × right subarrays.', 'Value times start choices times end choices.', 'In typed languages this product needs a 64-bit integer.', 'The contribution technique.'),
    N(17, 'Pushes index i onto the stack.', 'For positions to its left, nums[i] is now the nearest candidate.', 'push keeps the stack monotonic.', 'Indices again, because distances are needed.', 'The last step of each monotonic-stack iteration.'),
    N(19, 'Returns the sum of winners for this comparison.', 'Every subarray has had its winner counted once.', 'It is the sum of maxima or the sum of minima, depending on beats.', 'Returning a number lets the caller subtract the two results.', 'The end of a contribution sum.'),
    N(21, 'Returns the sum of all maxima minus the sum of all minima.', 'Each range is max − min, so the sum of ranges splits into two sums.', 'sumOf runs twice: once with a > b, once with a < b.', 'Computing the four nearest-index arrays separately is the same work, written out longhand.', 'Linearity: a sum of differences is a difference of sums.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'sumOf runs twice; each run does two passes in which every index is pushed once and popped at most once, so all the while loops together cost O(n). The stack and left hold n numbers.' },
  run({ nums }, t) {
    const n = nums.length;
    const tokens = nums.map(S);
    t.emit('start', 2, `n = ${S(n)} numbers in the list.`, stackPic(tokens, null, [], tokens.map(() => '')), [['n', n]]);
    t.emit('start', 3, 'sumOf(beats) adds up the winner of every subarray; it will be called for maxima and for minima.', stackPic(tokens, null, [], tokens.map(() => '')));
    const sumOf = (kind: 'max' | 'min') => {
      const beats = (a: number, b: number) => (kind === 'max' ? a > b : a < b);
      const adj = kind === 'max' ? 'larger' : 'smaller';
      const left: number[] = [];
      const stack: number[] = [];
      const out = tokens.map(() => '');
      const pic = (at: number | null) => stackPic(tokens, at, stack.map((k) => `${S(nums[k])}@${S(k)}`), out);
      t.emit('call', 21, `Call sumOf for the ${kind === 'max' ? 'maxima (beats is a > b)' : 'minima (beats is a < b)'}.`, pic(null), [['kind', kind]]);
      t.emit('start', 4, `left[i] will count the starts for which nums[i] is the ${kind}imum.`, pic(null));
      t.emit('start', 5, 'The stack starts empty; it holds indices.', pic(null), [['stack', []]]);
      for (let i = 0; i < n; i++) {
        const x = nums[i] ?? 0;
        t.emit('visit', 6, `Left pass, i = ${S(i)}: how far left can a subarray reach with ${S(x)} as its ${kind}imum?`, pic(i), [['i', i]]);
        while (stack.length > 0 && beats(x, nums[stack[stack.length - 1] ?? 0] ?? 0)) {
          const k = stack.pop() ?? 0;
          t.emit('pop', 7, `${S(x)} is strictly ${adj} than ${S(nums[k])} at index ${S(k)}: pop it.`, pic(i), [['i', i], ['popped', k]]);
        }
        t.emit('stop', 7, stack.length > 0 ? `${S(nums[stack[stack.length - 1] ?? 0])} at index ${S(stack[stack.length - 1])} is at least as ${adj === 'larger' ? 'large' : 'small'}: stop popping.` : 'The stack is empty: nothing to the left blocks this value.', pic(i), [['i', i]]);
        const l = stack.length > 0 ? i - (stack[stack.length - 1] ?? 0) : i + 1;
        left[i] = l;
        out[i] = `L${S(l)}`;
        t.emit('left', 8, `left[${S(i)}] = ${S(l)} possible start${l === 1 ? '' : 's'}.`, pic(i), [['i', i], ['left[i]', l]]);
        stack.push(i);
        t.emit('push', 9, `Push index ${S(i)} (value ${S(x)}).`, pic(i), [['stack', [...stack]]]);
      }
      stack.length = 0;
      t.emit('reset', 11, 'Empty the stack for the right-to-left pass.', pic(null), [['stack', []]]);
      let sum = 0;
      t.emit('start', 12, `sum = 0; the ${kind}ima will be added here.`, pic(null), [['sum', sum]]);
      for (let i = n - 1; i >= 0; i--) {
        const x = nums[i] ?? 0;
        t.emit('visit', 13, `Right pass, i = ${S(i)}: how far right does ${S(x)} stay the ${kind}imum?`, pic(i), [['i', i]]);
        while (stack.length > 0 && !beats(nums[stack[stack.length - 1] ?? 0] ?? 0, x)) {
          const k = stack.pop() ?? 0;
          t.emit('pop', 14, `${S(nums[k])} at index ${S(k)} is not strictly ${adj} than ${S(x)}: pop it.`, pic(i), [['i', i], ['popped', k]]);
        }
        t.emit('stop', 14, stack.length > 0 ? `${S(nums[stack[stack.length - 1] ?? 0])} at index ${S(stack[stack.length - 1])} is strictly ${adj}: stop popping.` : 'The stack is empty: nothing to the right is stronger.', pic(i), [['i', i]]);
        const right = stack.length > 0 ? (stack[stack.length - 1] ?? 0) - i : n - i;
        t.emit('right', 15, `right = ${S(right)} possible end${right === 1 ? '' : 's'}.`, pic(i), [['i', i], ['right', right]]);
        const share = x * (left[i] ?? 0) * right;
        sum += share;
        out[i] = `${share >= 0 ? '+' : ''}${S(share)}`;
        t.emit('add', 16, `${S(x)} is the ${kind}imum of ${S(left[i])} × ${S(right)} subarrays: sum += ${S(share)} → ${S(sum)}.`, pic(i), [['i', i], ['sum', sum]]);
        stack.push(i);
        t.emit('push', 17, `Push index ${S(i)} (value ${S(x)}).`, pic(i), [['stack', [...stack]]]);
      }
      t.emit('return', 19, `The sum of all subarray ${kind}ima is ${S(sum)}.`, pic(null), [['sum', sum]]);
      return sum;
    };
    const big = sumOf('max');
    const small = sumOf('min');
    const total = big - small;
    t.emit('done', 21, `Sum of ranges = ${S(big)} − (${S(small)}) = ${S(total)}.`, stackPic(tokens, null, [], tokens.map(() => '')), [['total', total]]);
    return total;
  },
  oracle({ nums }) {
    return allSubarrays(nums).reduce((sum, sub) => sum + Math.max(...sub) - Math.min(...sub), 0);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'The range of a list of numbers is its largest value minus its smallest. Given a list of whole numbers, add up the ranges of all its contiguous subarrays.',
    inputFormat: 'A non-empty list of whole numbers (negatives allowed).',
    outputFormat: 'One number: the total of all subarray ranges.',
    intuition: 'A sum of (max − min) over all subarrays is the sum of all maxima minus the sum of all minima. Each of those is the "Sum of Subarray Minimums" idea: count how many subarrays each value wins.',
    bruteForce: 'Enumerate every start, stretch the end with a running minimum and maximum, and add their difference: O(n²).',
    optimal: 'For maxima and then for minima, find each value\'s previous stronger-or-equal and next strictly stronger neighbour with monotonic stacks, and add value × starts × ends. Subtract the two sums. O(n) time.',
    edgeCases: ['A single number has range 0, so the answer is 0.', 'All values equal: every range is 0, but only a correct tie rule makes the two sums cancel exactly.', 'Negative values: shares can be negative, which is fine because only the difference matters.'],
    mistakes: ['Strict comparisons on both sides, which double-counts subarrays with repeated extremes.', 'Mixing up which comparison builds the maxima and which the minima, giving a negative answer.', 'Using a 32-bit integer for the total on large inputs.'],
    hints: ['Can a sum of differences be split into two sums?', 'You already know how to add up the minimum of every subarray; what changes for the maximum?', 'How do you make sure a subarray with two equal maxima is counted once?'],
    interview: 'Write the identity sum(max − min) = sum(max) − sum(min) first, then reuse one contribution routine with the comparison as a parameter.',
  },
  examples: [
    { name: 'Three values', raw: { nums: '3, 1, 4' }, why: 'Small enough to list all six subarrays by hand and check the total of 8.' },
    { name: 'Negatives and a tie', raw: { nums: '-2, 5, -2' }, why: 'The two -2s tie for the minimum of the whole list; it must be counted once.' },
    { name: 'Repeated maximum', raw: { nums: '2, 9, 4, 9, 1' }, why: 'Two 9s: the left one takes every subarray containing both.' },
    { name: 'Single number', raw: { nums: '7' }, why: 'One subarray with range 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.35 ? 3 : 40;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
};

// ───────────────────────────── 299 · Remove K Digits ─────────────────────────────

interface Digits {
  readonly num: string;
  readonly k: number;
}

const digitsOf = (s: string) => [...s].map(Number);
const upTo = (n: number) => Array.from({ length: n }, (_, x) => x);

const removeBrute: Approach<Digits, string> = {
  key: 'brute',
  name: 'Try every choice of digits to keep',
  idea: 'Each way of removing k digits is a choice of which n − k digits to keep, in order. Run through every subset of positions as a bit mask, keep the ones of the right size, and remember the smallest result. There are 2ⁿ masks: exponential.',
  listing: `function solve({ num, k }) {
  const n = num.length;
  let best = null;
  for (let mask = 0; mask < (1 << n); mask++) {
    const kept = [...num].filter((_, i) => mask & (1 << i)).join('');
    if (kept.length !== n - k) continue;
    if (best === null || kept < best) best = kept;
  }
  const trimmed = (best ?? '').replace(/^0+/, '');
  return trimmed === '' ? '0' : trimmed;
}`,
  syntaxLines: [8, 11],
  notes: [
    fn('removes k digits so that the number left is as small as possible', 'num and k', 'Small search problems where every subset can be listed.'),
    N(2, 'Stores the number of digits in n.', 'The masks and the size check are both written in terms of n.', 'num is a string, so its length is the digit count.', 'Converting num to a number would lose leading zeros and overflow on long inputs.', 'Working with a long number as a string of digits.'),
    N(3, 'Starts best as null: no valid choice has been seen yet.', 'The first choice of the right size must be accepted whatever it is.', 'null is replaced by the first kept string of length n − k.', 'Starting from a string of 9s would also work but needs the right length.', 'Tracking the best candidate of a search.'),
    N(4, 'Runs through every bit mask from 0 to 2ⁿ − 1.', 'Each mask is one subset of positions: bit i set means digit i is kept.', '1 << n is 2ⁿ; mask counts up through every pattern of n bits.', 'Recursion that keeps or drops each digit visits the same subsets.', 'Enumerating all subsets of a small set.'),
    N(5, 'Builds kept: the digits whose bits are set, in their original order.', 'Removing digits never reorders the ones that stay.', 'filter keeps index i when mask & (1 << i) is non-zero; join glues the digits back into a string.', 'A loop that appends digits does the same, at more length.', 'Turning a bit mask into the subset it stands for.'),
    N(6, 'Skips masks that keep the wrong number of digits.', 'Exactly k digits must be removed, so exactly n − k must stay.', 'continue jumps straight to the next mask.', 'Generating only masks with n − k bits set avoids the waste but is harder to write.', 'Filtering an enumeration by a size constraint.'),
    N(7, 'Keeps kept if it is the smallest so far.', 'Strings of the same length compare like the numbers they spell, digit by digit.', 'The < operator compares strings character by character.', 'Comparing as numbers would break on inputs longer than 15 digits.', 'Choosing a minimum among same-length digit strings.'),
    N(9, 'Strips leading zeros from the best choice.', 'A number like 0056 is written 56.', 'The pattern /^0+/ matches every zero at the very start.', 'parseInt would also drop them but fails on very long strings.', 'Normalising a number written as a string.'),
    N(10, 'Returns the trimmed digits, or "0" if nothing is left.', 'Removing every digit, or every digit but zeros, leaves the number zero.', 'An empty string means no digits remain, so "0" is returned instead.', 'Returning an empty string would not be a valid number.', 'Edge handling for numbers kept as strings.'),
  ],
  complexity: { time: 'O(2ⁿ · n)', space: 'O(n)', reason: 'There are 2ⁿ masks, and each one builds a string of up to n digits. Only the current and the best string are kept.' },
  run({ num, k }, t) {
    const n = num.length;
    const ds = digitsOf(num);
    t.emit('start', 2, `n = ${S(n)} digits; ${S(n - k)} of them must stay.`, arrayViz(ds), [['n', n], ['k', k]]);
    let best: string | null = null;
    t.emit('start', 3, 'best = null until a choice with the right number of digits turns up.', arrayViz(ds), [['best', best]]);
    for (let mask = 0; mask < 1 << n; mask++) {
      const keep = upTo(n).filter((i) => (mask & (1 << i)) !== 0);
      t.emit('mask', 4, `mask = ${S(mask)} (bits ${mask.toString(2).padStart(n, '0')}, read right to left for digits 0, 1, 2…).`, arrayViz(ds, { highlight: keep }), [['mask', mask]]);
      const kept = keep.map((i) => num[i] ?? '').join('');
      t.emit('kept', 5, kept === '' ? 'No bits are set: this mask keeps no digits at all.' : `This mask keeps the digits "${kept}".`, arrayViz(ds, { highlight: keep }), [['mask', mask], ['kept', kept]]);
      const fits = kept.length === n - k;
      t.emit('size', 6, fits ? `"${kept}" has ${S(n - k)} digit${n - k === 1 ? '' : 's'}: a valid way to remove ${S(k)}.` : `${S(kept.length)} digit${kept.length === 1 ? '' : 's'} kept, not ${S(n - k)}: skip this mask.`, arrayViz(ds, { highlight: keep }), [['mask', mask]]);
      if (!fits) continue;
      const better = best === null || kept < best;
      const old: string | null = best;
      if (better) best = kept;
      t.emit('compare', 7, better ? (old === null ? `The first valid choice: best = "${kept}".` : `"${kept}" < "${old}": best = "${kept}".`) : `"${kept}" is not smaller than "${S(old)}"; best stays.`, arrayViz(ds, { highlight: keep }), [['kept', kept], ['best', best]]);
    }
    const trimmed = (best ?? '').replace(/^0+/, '');
    t.emit('trim', 9, trimmed === (best ?? '') ? `best = "${best ?? ''}" has no leading zeros to strip.` : `Strip the leading zeros: "${best ?? ''}" becomes "${trimmed}".`, arrayViz(ds), [['best', best], ['trimmed', trimmed]]);
    const result = trimmed === '' ? '0' : trimmed;
    t.emit('return', 10, trimmed === '' ? 'Nothing is left, which is the number 0: return "0".' : `The smallest number left is "${result}".`, arrayViz(ds), [['result', result]]);
    return result;
  },
};

export const removeKDigits: AlgorithmDef<Digits, string> = {
  id: 'remove-k-digits',
  title: 'Remove K Digits',
  source: credit(281, 'Remove K Digits', 299, 'remove-k-digits'),
  family: 'stack-queue',
  catalogueIds: ['t0281'],
  optimalName: 'Greedy with an increasing stack of digits',
  approaches: [removeBrute],
  fields: [
    { name: 'num', label: 'Number', hint: 'Digits only, 1 to 9 of them, no leading zero (except "0" itself).' },
    { name: 'k', label: 'k', hint: 'How many digits to remove: from 1 up to the number of digits.' },
  ],
  limits: '1–9 digits and 1 ≤ k ≤ number of digits (the original allows up to 10,000 digits).',
  parse(raw) {
    const num = word(raw['num'], 'num', { min: 1, max: 9, alphabet: /^\d+$/, describe: 'the digits 0–9' });
    if (!num.ok) return num;
    if (num.input.length > 1 && num.input.startsWith('0')) return err('num', 'The number may not start with 0 (only "0" itself may).');
    const k = intValue(raw['k'], 'k', 1, 9);
    if (!k.ok) return k;
    if (k.input > num.input.length) return err('k', `k = ${S(k.input)} is more than the ${S(num.input.length)} digit(s) in the number.`);
    return { ok: true, input: { num: num.input, k: k.input } };
  },
  listing: `function solve({ num, k }) {
  const stack = [];
  for (const d of num) {
    while (k > 0 && stack.length > 0 && stack[stack.length - 1] > d) {
      stack.pop();
      k--;
    }
    stack.push(d);
  }
  while (k > 0) {
    stack.pop();
    k--;
  }
  const trimmed = stack.join('').replace(/^0+/, '');
  return trimmed === '' ? '0' : trimmed;
}`,
  syntaxLines: [7, 9, 13, 16],
  notes: [
    fn('removes k digits so that the number left is as small as possible', 'num and k', 'Smallest or largest subsequence questions: lexicographically smallest strings, removing duplicate letters.'),
    N(2, 'Creates the stack of digits kept so far.', 'It stays non-decreasing from bottom to top: a bigger digit right before a smaller one is always worth removing.', 'An array of one-character strings, used through push, pop and its last element.', 'A stack because the digit to remove is always the most recent one that is too big.', 'Greedy left-to-right choices that may undo the latest decisions.'),
    N(3, 'Reads the digits one at a time, from left to right.', 'Digits further left matter more, so they are settled first.', 'for…of over a string gives each character in order.', 'An index loop also works; the index is not needed.', 'A single greedy pass over a string.'),
    N(4, 'Pops while removals are left and the top digit is bigger than d.', 'Swapping that bigger digit for d makes an earlier position smaller, which beats anything later.', 'Three conditions joined with &&; digits compare correctly as one-character strings.', 'Strict >: removing an equal digit gains nothing and wastes a removal.', 'Maintaining a non-decreasing stack.'),
    N(5, 'Removes the bigger digit from the top of the stack.', 'Dropping it lets the smaller digit d move one place to the left.', 'pop takes the most recent kept digit.', 'Every digit is pushed once and popped at most once, so the loop is O(n) in total.', 'Every monotonic stack has this pop.'),
    N(6, 'Uses up one of the k removals.', 'Exactly k digits may be removed, no more.', 'k counts down; the while loop stops when it reaches 0.', 'Counting down the parameter avoids a second counter variable.', 'Spending a limited budget of operations.'),
    N(8, 'Keeps d for now by pushing it.', 'Later, smaller digits may still remove it, but until then it is part of the answer.', 'push puts d on top; the stack is still non-decreasing.', 'Every digit is pushed; only the pops decide what disappears.', 'The last step of each monotonic-stack iteration.'),
    N(10, 'If removals are left after the scan, keeps removing.', 'The stack is non-decreasing now, so the largest digits are at the end.', 'Loops until k reaches 0.', 'Slicing off the last k digits does the same in one line.', 'Finishing a greedy budget at the cheapest place.'),
    N(11, 'Removes the last digit on the stack.', 'In a non-decreasing number, dropping the last digit makes it smallest.', 'pop takes the top, which is the rightmost kept digit.', 'stack.length -= k would cut them all at once.', 'Trimming the tail of a sorted run.'),
    N(12, 'Uses up one more removal.', 'The loop must stop once exactly k digits are gone.', 'k counts down to 0.', 'Same counting as in the main loop.', 'Spending a limited budget of operations.'),
    N(14, 'Joins the kept digits and strips leading zeros.', 'Removing a front digit can expose zeros, and 0056 is written 56.', 'join builds the string; the pattern /^0+/ removes zeros at the very start.', 'Skipping zeros while pushing onto an empty stack does the same, at a cost in clarity.', 'Normalising a number written as a string.'),
    N(15, 'Returns the result, or "0" if no digits are left.', 'Removing every digit, or everything but zeros, leaves the number zero.', 'An empty string becomes "0".', 'Returning an empty string would not be a valid number.', 'Edge handling for numbers kept as strings.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each digit is pushed once and popped at most once, either in the main loop or in the final clean-up, so all loops together do O(n) work. The stack holds at most n digits.' },
  run({ num, k: k0 }, t) {
    let k = k0;
    const tokens = [...num];
    const fate = tokens.map(() => '');
    const stack: string[] = [];
    const ids: number[] = [];
    const pic = (at: number | null) => stackPic(tokens, at, stack, fate);
    t.emit('start', 2, `The stack of kept digits starts empty; ${S(k)} digit${k === 1 ? '' : 's'} may be removed.`, pic(null), [['k', k], ['stack', []]]);
    tokens.forEach((d, i) => {
      t.emit('visit', 3, `Next digit: ${d}.`, pic(i), [['d', d], ['k', k]]);
      for (;;) {
        const top = stack[stack.length - 1];
        const go = k > 0 && top !== undefined && top > d;
        t.emit('test', 4, go ? `${S(top)} is bigger than ${d} and removals are left: dropping ${S(top)} makes the number smaller.` : k === 0 ? 'No removals are left, so nothing more can be dropped.' : top === undefined ? 'The stack is empty: nothing before this digit to drop.' : `${top} is not bigger than ${d}; keep it.`, pic(i), [['d', d], ['k', k]]);
        if (!go) break;
        stack.pop();
        fate[ids.pop() ?? 0] = 'removed';
        t.emit('pop', 5, `Remove ${S(top)}. Stack: "${stack.join('')}".`, pic(i), [['stack', stack.join('')]]);
        k--;
        t.emit('count', 6, `k = ${S(k)} removal${k === 1 ? '' : 's'} left.`, pic(i), [['k', k]]);
      }
      stack.push(d);
      ids.push(i);
      t.emit('push', 8, `Keep ${d} for now. Stack: "${stack.join('')}".`, pic(i), [['stack', stack.join('')]]);
    });
    for (;;) {
      t.emit('tail', 10, k > 0 ? `${S(k)} removal${k === 1 ? '' : 's'} still left after the scan: take them from the end.` : 'No removals left after the scan.', pic(null), [['k', k]]);
      if (k <= 0) break;
      const d = stack.pop();
      fate[ids.pop() ?? 0] = 'removed';
      t.emit('pop', 11, `Drop the last kept digit ${S(d)}, the largest of a rising run. Stack: "${stack.join('')}".`, pic(null), [['stack', stack.join('')]]);
      k--;
      t.emit('count', 12, `k = ${S(k)} removal${k === 1 ? '' : 's'} left.`, pic(null), [['k', k]]);
    }
    for (const id of ids) fate[id] = 'kept';
    const joined = stack.join('');
    const trimmed = joined.replace(/^0+/, '');
    t.emit('trim', 14, trimmed === joined ? `"${joined}" has no leading zeros to strip.` : `Strip leading zeros: "${joined}" becomes "${trimmed}".`, pic(null), [['trimmed', trimmed]]);
    const result = trimmed === '' ? '0' : trimmed;
    t.emit('return', 15, trimmed === '' ? 'No digits are left, which is the number 0: return "0".' : `The smallest number left is "${result}".`, pic(null), [['result', result]]);
    return result;
  },
  oracle({ num, k }) {
    // Every way to keep n − k digits, by recursion; compare as numbers.
    let best = Infinity;
    const pick = (from: number, chosen: string) => {
      if (chosen.length === num.length - k) {
        best = Math.min(best, chosen === '' ? 0 : Number(chosen));
        return;
      }
      for (let i = from; i < num.length; i++) pick(i + 1, chosen + (num[i] ?? ''));
    };
    pick(0, '');
    return S(best);
  },
  format: (o) => `"${o}"`,
  teaching: {
    statement: 'A non-negative whole number is given as a string of digits, along with a count k. Remove exactly k digits, keeping the others in order, so that the number left is as small as possible. Return it as a string without leading zeros, or "0" if nothing is left.',
    inputFormat: 'A string of digits with no leading zero, and a whole number k from 1 to its length.',
    outputFormat: 'The smallest possible remaining number, as a string with no leading zeros ("0" if empty).',
    intuition: 'The leftmost digits matter most. Whenever a digit is bigger than the one right after it, removing it makes an earlier position smaller, which is always worth more than anything later. A stack lets each new digit knock out the too-big digits before it.',
    bruteForce: 'Try every subset of positions to keep (2ⁿ bit masks), keep those of size n − k, and take the smallest: exponential.',
    optimal: 'Scan left to right with a stack. While removals remain and the top digit is bigger than the current one, pop it. Push the current digit. Remove any leftover count from the end, strip leading zeros, and return "0" if empty. O(n) time.',
    edgeCases: ['k equal to the number of digits leaves nothing: the answer is "0".', 'Removing the first digit can expose zeros: they must be stripped from the front.', 'A non-decreasing number like 1359 never pops in the scan, so the removals come off the end.'],
    mistakes: ['Forgetting the leftover removals when the digits only rise, which returns too many digits.', 'Returning an empty string instead of "0".', 'Stripping zeros before all k removals are done, which changes which digits count as removed.'],
    hints: ['Which single digit would you remove if k were 1?', 'What does it mean for a digit to be bigger than the next one?', 'If the digits never go down, where should the removals come from?'],
    interview: 'Argue the k = 1 case first (remove the first digit that is bigger than its successor), then show the stack applies that rule k times in one pass.',
  },
  examples: [
    { name: 'Drop the peaks', raw: { num: '5317', k: '2' }, why: '3 knocks out 5, then 1 knocks out 3, leaving 17.' },
    { name: 'Zeros come to the front', raw: { num: '40056', k: '1' }, why: 'Removing 4 leaves 0056, which is written 56.' },
    { name: 'Already rising', raw: { num: '1359', k: '2' }, why: 'Nothing pops during the scan; the two largest digits come off the end.' },
    { name: 'Remove everything', raw: { num: '70', k: '2' }, why: 'No digits are left, so the answer is "0".' },
  ],
  generate(rand) {
    if (rand() < 0.08) return { num: '0', k: '1' };
    const n = randInt(rand, 1, 9);
    let s = S(randInt(rand, 1, 9));
    while (s.length < n) s += rand() < 0.3 ? '0' : S(randInt(rand, 0, 9));
    return { num: s, k: S(randInt(rand, 1, n)) };
  },
};

// ───────────────────────────── 300 · Next Smaller Element ─────────────────────────────

const smallerBrute: Approach<Nums, number[]> = {
  key: 'brute',
  name: 'Scan to the right from every position',
  idea: 'For each position, walk right one value at a time until something strictly smaller turns up, or the list ends. Easy to trust, but a rising list makes every walk run to the end: about n²/2 comparisons.',
  listing: `function solve({ nums }) {
  const ans = [];
  for (let i = 0; i < nums.length; i++) {
    let found = -1;
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] < nums[i]) {
        found = nums[j];
        break;
      }
    }
    ans.push(found);
  }
  return ans;
}`,
  syntaxLines: [9, 10, 12, 14],
  notes: [
    fn('finds the next smaller value for every position', 'nums'),
    N(2, 'Creates ans, an empty list that collects one answer per position.', 'Positions are answered left to right, so pushing keeps them in order.', 'An empty array literal that grows by one with each push.', 'Pre-filling with -1, as the stack version does, works equally well here.', 'Building a per-element result in input order.'),
    N(3, 'Picks each position i in turn, from left to right.', 'Every position needs its own answer, found by its own scan.', 'i runs from 0 up to the last index of nums.', 'The answers are independent, so the order of i does not matter here.', 'An outer loop that asks one question per element.'),
    N(4, 'Sets found to -1 before the search for position i starts.', 'If nothing smaller lies to the right, -1 is the required answer.', 'A local variable that the inner loop overwrites on success.', 'A separate boolean flag would work but -1 already says "none".', 'Searches whose failure has a fixed answer value.'),
    N(5, 'Walks j over every position to the right of i.', 'Only values after i can be its next smaller element.', 'j starts at i + 1 and stops at the end of the list.', 'This rescan is the repeated work the stack approach avoids.', 'A nested scan over the rest of the list, the usual O(n²) brute force.'),
    N(6, 'Tests whether nums[j] is strictly smaller than nums[i].', 'The first such value is the answer; an equal value does not count.', 'A strict < comparison, so a tie keeps the search going.', 'Using <= would wrongly report an equal value as smaller.', 'The comparison that defines a "next smaller" question.'),
    N(7, 'Records nums[j] as the answer for position i.', 'It is the nearest value to the right that is smaller than nums[i].', 'found is overwritten with the value (not its index).', 'Store j instead when the question asks for a position or a distance.', 'Saving the first match of a linear search.'),
    N(8, 'Stops the inner walk at the first smaller value.', 'Only the nearest smaller value is wanted; anything later is farther away.', 'break leaves the inner loop and goes straight to the push below.', 'Without break, found would end up as the last smaller value instead.', 'Any search that wants the first match, not the last.'),
    N(11, 'Appends the answer for position i to ans.', 'Position i is now decided, whether a value was found or not.', 'push adds found, which is either a value from nums or -1.', 'Writing ans[i] = found into a pre-sized array is the same thing.', 'Collecting one result per outer-loop pass.'),
    N(13, 'Returns the list of answers.', 'Every position has been decided by its own scan to the right.', 'ans has the same length and order as nums.', 'Returning a new list leaves the caller\'s input untouched.', 'The end of a per-element search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n positions the inner loop may walk to the end of the list, so a rising list costs about n²/2 comparisons. Only the answer list is extra memory.' },
  run({ nums }, t) {
    const ans: number[] = [];
    const done = () => ans.map((_, k) => k);
    t.emit('start', 2, 'ans starts empty; one answer will be added per position, left to right.', arrayViz(nums), [['ans', []]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 3, `i = ${S(i)}: look for the first value right of index ${S(i)} that is below ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i]]);
      let found = -1;
      t.emit('init', 4, `found = -1 until the walk to the right finds something smaller than ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['found', found]]);
      for (let j = i + 1; j < nums.length; j++) {
        const y = nums[j] ?? 0;
        t.emit('step', 5, `j = ${S(j)}: check the value ${S(y)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], range: [i + 1, j], settled: done() }), [['i', i], ['j', j]]);
        const hit = y < x;
        t.emit('compare', 6, hit ? `${S(y)} < ${S(x)}: this is the first smaller value to the right.` : `${S(y)} is not smaller than ${S(x)}, so keep walking right.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], range: [i + 1, j], settled: done() }), [['i', i], ['j', j]]);
        if (hit) {
          found = y;
          t.emit('found', 7, `found = ${S(y)}, the answer for index ${S(i)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          t.emit('break', 8, 'Stop the walk: anything further right is farther away and cannot be the answer.', arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          break;
        }
      }
      ans.push(found);
      t.emit('push', 11, found === -1 && !nums.slice(i + 1).some((v) => v < x) ? `Nothing right of index ${S(i)} is smaller than ${S(x)}, so its answer is -1.` : `Index ${S(i)} gets ${S(found)}. ans = [${ans.join(', ')}].`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['ans', [...ans]]]);
    }
    t.emit('done', 13, `Every position has been scanned: [${ans.join(', ')}].`, arrayViz(nums, { settled: done() }), [['ans', [...ans]]]);
    return ans;
  },
};

export const nextSmaller: AlgorithmDef<Nums, number[]> = {
  id: 'next-smaller',
  title: 'Next Smaller Element',
  source: credit(194, 'Next Smaller Element', 300, 'next-smaller-element'),
  family: 'stack-queue',
  catalogueIds: ['t0194'],
  optimalName: 'Monotonic stack, right to left',
  approaches: [smallerBrute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers from -99 to 99, commas between. Up to 10.' }],
  limits: '1–10 numbers, each from -99 to 99 (the original allows up to 100,000 numbers of size up to 10⁹).',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: -99, hi: 99 });
    return nums.ok ? { ok: true, input: { nums: nums.input } } : nums;
  },
  listing: `function solve({ nums }) {
  const ans = new Array(nums.length).fill(-1);
  const stack = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    while (stack.length > 0 && stack[stack.length - 1] >= nums[i]) {
      stack.pop();
    }
    if (stack.length > 0) ans[i] = stack[stack.length - 1];
    stack.push(nums[i]);
  }
  return ans;
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    fn('finds the next smaller value for every position', 'nums', 'Nearest-smaller questions: histogram areas, stock spans, subarray minimum counts.'),
    N(2, 'Creates the answer list with every slot set to -1.', '-1 is the answer for any value with nothing smaller to its right, so it is the right default.', 'new Array(n).fill(-1) makes one slot per position.', 'Filling with the "none" value up front means the loop writes only on success.', 'Results where "not found" is common and has a fixed value.'),
    N(3, 'Creates an empty stack of candidate values.', 'It holds, in order, exactly the values to the right that could still be someone\'s next smaller element.', 'A JavaScript array used only through push, pop and its last element.', 'A stack rather than rescanning to the right for each value, which costs O(n²).', 'Any nearest greater or nearest smaller question.'),
    N(4, 'Visits positions from right to left.', 'Each answer depends only on what lies to the right, so the right side is processed first.', 'i starts at the last index and goes down to 0.', 'A left-to-right version keeps unanswered indices instead and fills them when a smaller value arrives.', 'When each answer depends on the elements after it.'),
    N(5, 'Pops every candidate that is greater than or equal to the current value.', 'Such a value is farther right and no smaller, so anyone to the left meets nums[i] first: it can never be an answer again.', 'The loop stops at an empty stack or a value strictly below nums[i]. The stack stays strictly increasing from bottom to top.', '>= rather than >: an equal value is not smaller, so it is useless too.', 'Maintaining a monotonic stack.'),
    N(6, 'Removes the top candidate.', 'It has just been shown useless for every position still to come.', 'Each value is pushed once and popped at most once, so all pops together cost O(n).', 'This pop is what makes the pass linear: the amortised argument.', 'Every monotonic stack has this line.'),
    N(8, 'If a candidate is left, the top is the answer for this position.', 'It is smaller than nums[i] (everything else was popped) and the nearest such value.', 'Reads the top without removing it, because it may answer earlier positions too.', 'Peeking rather than popping, as one value can answer several positions.', 'Reading the result off a monotonic stack.'),
    N(9, 'Pushes the current value as a candidate.', 'For positions further left it is the nearest value of all.', 'It goes on top; it is bigger than the value below, so the stack stays increasing.', 'Pushing the value; push the index when positions or distances are wanted.', 'The last step of each monotonic-stack iteration.'),
    N(11, 'Returns the filled answer list.', 'Every position was decided once, on its own pass.', 'Positions with nothing smaller still hold -1.', 'Returning a new list and leaving nums unchanged.', 'End of any per-element answer pass.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each value is pushed once and popped at most once, so the inner while loop does O(n) work across all passes. The stack and the answer hold at most n values.' },
  run({ nums }, t) {
    const ans = nums.map(() => -1);
    const decided = nums.map(() => false);
    const stack: number[] = [];
    const tokens = nums.map(S);
    const pic = (at: number | null) => stackPic(tokens, at, stack, shown(ans, decided));
    const top = () => stack[stack.length - 1] ?? 0;
    t.emit('start', 2, 'Every answer starts as -1, meaning "nothing smaller to the right" until something is found.', pic(null));
    t.emit('start', 3, 'The stack will hold candidates, smallest at the bottom, rising to the top.', pic(null), [['stack', []]]);
    for (let i = nums.length - 1; i >= 0; i--) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${S(i)}: find the first value right of index ${S(i)} that is smaller than ${S(x)}.`, pic(i), [['i', i], ['nums[i]', x]]);
      while (stack.length > 0 && top() >= x) {
        t.emit('compare', 5, `Top ${S(top())} is not smaller than ${S(x)}, and ${S(x)} is nearer to everything on its left: ${S(top())} is hidden for good.`, pic(i), [['i', i], ['top', top()]]);
        stack.pop();
        t.emit('pop', 6, `Popped. Stack is now [${stack.join(', ')}].`, pic(i), [['i', i], ['stack', [...stack]]]);
      }
      decided[i] = true;
      if (stack.length > 0) {
        ans[i] = top();
        t.emit('answer', 8, `Top ${S(top())} is smaller than ${S(x)} and the nearest such value: ans[${S(i)}] = ${S(ans[i])}.`, pic(i), [['i', i], ['ans[i]', ans[i]]]);
      } else {
        t.emit('none', 8, `The stack is empty: nothing right of index ${S(i)} is smaller than ${S(x)}. ans[${S(i)}] stays -1.`, pic(i), [['i', i], ['ans[i]', -1]]);
      }
      stack.push(x);
      t.emit('push', 9, `Push ${S(x)}: it is now the nearest candidate for every value to its left.`, pic(i), [['i', i], ['stack', [...stack]]]);
    }
    t.emit('done', 11, `Every position has its answer: [${ans.join(', ')}].`, pic(null), [['ans', [...ans]]]);
    return ans;
  },
  oracle({ nums }) {
    return nums.map((x, i) => {
      const hit = nums.slice(i + 1).find((y) => y < x);
      return hit === undefined ? -1 : hit;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  teaching: {
    statement: 'For each number in a list, find the first number to its right that is strictly smaller than it. If there is none, the answer for that position is -1.',
    inputFormat: 'A non-empty list of whole numbers (negatives allowed).',
    outputFormat: 'A list of the same length: the next smaller value for each position, or -1.',
    intuition: 'This is Next Greater Element with the comparison flipped. Looking right from a position, a value only matters if nothing nearer is at most as big, and a stack can keep exactly those values.',
    bruteForce: 'For each position, scan to the right until a smaller value appears: O(n²) in the worst case (a rising list).',
    optimal: 'Scan right to left with a stack of candidates. Pop every candidate that is greater than or equal to the current value; whatever is on top is the answer; push the current value. O(n) time.',
    edgeCases: ['The last position is always -1.', 'Equal values are not smaller: in 6, 6, 2 the first 6 answers 2, not 6.', 'A rising list gives all -1s; and with negatives allowed, a real answer of -1 looks the same as "none".'],
    mistakes: ['Popping with > instead of >=, which reports an equal value as smaller.', 'Reusing the next-greater code without flipping both the pop test and the meaning of the stack order.', 'Popping the answer off the stack, so it cannot answer earlier positions.'],
    hints: ['Which side of a position decides its answer?', 'If a value to the right is bigger than the current one, will anyone further left ever choose it?', 'What order are the values on the stack in, bottom to top?'],
    interview: 'Mention it is the mirror of next greater, state the invariant (stack strictly increasing bottom to top), and give the push-once, pop-once argument.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '7, 3, 9, 5, 4' }, why: '9 finds 5 straight away; 7 finds 3; 3 and 4 have nothing smaller after them.' },
    { name: 'Equal values', raw: { nums: '6, 6, 2' }, why: 'Equal is not smaller, so the first 6 looks past the second one to 2.' },
    { name: 'Negatives', raw: { nums: '-3, 4, -8' }, why: 'Both -3 and 4 answer -8; negatives compare like any other number.' },
    { name: 'Rising', raw: { nums: '1, 2, 3' }, why: 'Nothing is smaller to the right of anything, so every answer is -1 and every walk runs to the end.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.3 ? 3 : 40;
    return { nums: Array.from({ length: n }, () => randInt(rand, -hi, hi)).join(', ') };
  },
};
