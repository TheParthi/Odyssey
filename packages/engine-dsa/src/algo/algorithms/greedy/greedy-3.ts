import { err, intList, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Viz } from '../../types.js';
import { arrayViz, gridViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The Odyssey sheet's hard greedy problems (positions 265–266). Each brute approach either
 * repeats a local fix until nothing changes or tries every choice; the optimal approach is the
 * greedy pass, and its teaching says why the local choice is always safe.
 */

const S = String;

const fnNote = (does: string, fields: string): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input object.',
    `The input object is destructured so ${fields} can be used by name.`,
    'A plain function keeps the idea visible; a class would add nothing here.',
    'Any small greedy routine over a short list of numbers.',
  );

/** Several rows of numbers, one column per index, with some columns lit. */
function rowsViz(rows: ReadonlyArray<{ readonly label: string; readonly values: ReadonlyArray<number> }>, hot: ReadonlyArray<number> = [], done: ReadonlyArray<number> = []): Viz {
  const width = Math.max(1, ...rows.map((r) => r.values.length));
  const cells = rows.map((r) => Array.from({ length: width }, (_, j) => (j < r.values.length ? S(r.values[j]) : '')));
  const tones = rows.map(() =>
    Array.from({ length: width }, (_, j) => (hot.includes(j) ? ('on' as const) : done.includes(j) ? ('done' as const) : ('plain' as const))),
  );
  return gridViz(cells, {
    tones,
    rowLabels: rows.map((r) => r.label),
    colLabels: Array.from({ length: width }, (_, j) => S(j)),
    depsLabel: 'children, by position in the row',
  });
}

// ───────────────────────────── 265 · Candy ─────────────────────────────

export interface CandyIn {
  readonly ratings: number[];
}

const candyBrute: Approach<CandyIn, number> = {
  key: 'brute',
  name: 'Fix broken rules until none are left',
  idea: 'Give everyone one candy, then sweep the row again and again, raising any child who out-rates a neighbour but does not have more candy. Stop after a sweep that changes nothing. It is correct because candy only ever rises to the smallest value a rule forces, but a falling row needs one sweep per child, so it costs O(n²).',
  listing: `function solve({ ratings }) {
  const n = ratings.length;
  const candy = new Array(n).fill(1);
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < n; i++) {
      if (i > 0 && ratings[i] > ratings[i - 1] && candy[i] <= candy[i - 1]) {
        candy[i] = candy[i - 1] + 1;
        changed = true;
      }
      if (i < n - 1 && ratings[i] > ratings[i + 1] && candy[i] <= candy[i + 1]) {
        candy[i] = candy[i + 1] + 1;
        changed = true;
      }
    }
  }
  return candy.reduce((a, b) => a + b, 0);
}`,
  syntaxLines: [11, 15, 16, 17, 19],
  notes: [
    fnNote('returns the fewest candies that satisfy both rules', 'ratings'),
    N(2, 'Stores how many children stand in the row.', 'The loops and the neighbour checks all need the length.', 'n is read once from ratings.length.', 'Reading ratings.length every time works the same; n is shorter.', 'Any routine that indexes a list by position.'),
    N(3, 'Gives every child one candy to start.', 'Every child must get at least one, and nobody is forced higher yet.', 'new Array(n).fill(1) builds a list of n ones.', 'Starting at zero would break the at-least-one rule.', 'Starting a relaxation from the smallest allowed values.'),
    N(4, 'Sets changed to true so the first sweep runs.', 'The loop below repeats only while the last sweep raised someone.', 'A boolean flag that the sweep resets and sets.', 'A do...while loop would avoid priming the flag; this form reads more plainly.', 'Repeat-until-stable loops.'),
    N(5, 'Repeats sweeps while the previous one changed something.', 'A raise can break a rule further along the row, so one sweep may not be enough.', 'The loop stops after the first sweep that leaves every candy alone.', 'The optimal approach needs exactly two sweeps because it picks their directions.', 'Fixed-point iteration: repeat a local fix until nothing moves.'),
    N(6, 'Marks this sweep as having changed nothing yet.', 'If it stays false to the end, every rule already holds.', 'A plain assignment at the start of each sweep.', 'Counting changes works too, but only "any or none" is needed.', 'Detecting a stable state in a repeated sweep.'),
    N(7, 'Visits every child from left to right.', 'Any child may be breaking a rule with either neighbour.', 'i runs over every index of the row.', 'Visiting only the children next to a recent raise would be faster but harder to follow.', 'A full sweep over a list.'),
    N(8, 'Checks the left rule: higher rating than the left neighbour but not more candy.', 'That pair breaks the rule, so this child must be raised.', 'i > 0 guards the first child, who has no left neighbour.', 'Comparing only ratings and always raising would overshoot.', 'Finding a broken constraint between neighbours.'),
    N(9, 'Raises the child to one more than the left neighbour.', 'That is the smallest amount that fixes this pair.', 'candy[i - 1] + 1 is the least value greater than the neighbour\'s.', 'Adding one to the child\'s own count might not be enough.', 'Repairing a constraint with the least possible increase.'),
    N(10, 'Records that this sweep changed something.', 'The raise may have broken the rule with the next child, so another sweep is needed.', 'Sets the flag the while loop reads.', 'Re-checking only the neighbour would be faster but less obvious.', 'Signalling that a fixed point has not been reached.'),
    N(12, 'Checks the right rule: higher rating than the right neighbour but not more candy.', 'That pair breaks the rule from the other side.', 'i < n - 1 guards the last child, who has no right neighbour.', 'The two rules are checked separately so each gets the smallest fix.', 'Finding a broken constraint on the other side.'),
    N(13, 'Raises the child to one more than the right neighbour.', 'That is the smallest amount that fixes this pair.', 'candy[i + 1] + 1 is the least value greater than the neighbour\'s.', 'Taking a maximum with the old value is not needed: the check proved it was too small.', 'Repairing a constraint with the least possible increase.'),
    N(14, 'Records that this sweep changed something.', 'Raising this child may break the rule with the child on its left.', 'Sets the flag the while loop reads.', 'The same flag serves both rules; one is enough.', 'Signalling that a fixed point has not been reached.'),
    N(18, 'Adds up every child\'s candy and returns the total.', 'A sweep with no changes means every rule holds with the fewest candies.', 'reduce starts at 0 and adds each count in turn.', 'A for loop adding into a total does the same thing.', 'Summing a list at the end of a computation.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each sweep is O(n), and a strictly falling row needs about n sweeps because a raise moves one place per sweep.' },
  run({ ratings }, t) {
    const n = ratings.length;
    const candy: number[] = [];
    const pic = (hot: number[] = []) => rowsViz([{ label: 'rating', values: ratings }, { label: 'candy', values: candy }], hot);
    t.emit('size', 2, `There are ${S(n)} children in the row.`, pic(), [['n', n]]);
    for (let i = 0; i < n; i++) candy.push(1);
    t.emit('fill', 3, 'Every child starts with one candy, the least anyone may get.', pic(), [['candy', [...candy]]]);
    let changed = true;
    t.emit('prime', 4, 'changed starts true so that the first sweep is sure to run.', pic(), [['changed', true]]);
    let sweep = 0;
    while (changed) {
      sweep++;
      t.emit('sweep', 5, sweep === 1 ? 'Start the first sweep over the row.' : `The last sweep raised someone, so sweep again (sweep ${S(sweep)}).`, pic(), [['sweep', sweep]]);
      changed = false;
      t.emit('reset', 6, 'Nothing has been changed in this sweep yet.', pic(), [['changed', false]]);
      for (let i = 0; i < n; i++) {
        const r = ratings[i] ?? 0;
        t.emit('visit', 7, `Child ${S(i)}: rating ${S(r)}, holding ${S(candy[i])} candy.`, pic([i]), [['i', i]]);
        const lb = i > 0 && r > (ratings[i - 1] ?? 0) && (candy[i] ?? 0) <= (candy[i - 1] ?? 0);
        t.emit(
          'left',
          8,
          i === 0 ? 'Child 0 has no left neighbour, so the left rule does not apply.' : lb ? `Rating ${S(r)} beats ${S(ratings[i - 1])} on the left, but ${S(candy[i])} candy is not more than ${S(candy[i - 1])}.` : 'The left rule already holds for this child.',
          pic(i > 0 ? [i - 1, i] : [i]),
          [['i', i]],
        );
        if (lb) {
          candy[i] = (candy[i - 1] ?? 0) + 1;
          t.emit('raise-l', 9, `Raise child ${S(i)} to ${S(candy[i])} candy, one more than the left neighbour.`, pic([i]), [['candy', [...candy]]]);
          changed = true;
          t.emit('flag-l', 10, 'Something changed, so another sweep will be needed.', pic([i]), [['changed', true]]);
        }
        const rb = i < n - 1 && r > (ratings[i + 1] ?? 0) && (candy[i] ?? 0) <= (candy[i + 1] ?? 0);
        t.emit(
          'right',
          12,
          i === n - 1 ? `Child ${S(i)} is last and has no right neighbour.` : rb ? `Rating ${S(r)} beats ${S(ratings[i + 1])} on the right, but ${S(candy[i])} candy is not more than ${S(candy[i + 1])}.` : 'The right rule already holds for this child.',
          pic(i < n - 1 ? [i, i + 1] : [i]),
          [['i', i]],
        );
        if (rb) {
          candy[i] = (candy[i + 1] ?? 0) + 1;
          t.emit('raise-r', 13, `Raise child ${S(i)} to ${S(candy[i])} candy, one more than the right neighbour.`, pic([i]), [['candy', [...candy]]]);
          changed = true;
          t.emit('flag-r', 14, 'Something changed, so another sweep will be needed.', pic([i]), [['changed', true]]);
        }
      }
    }
    t.emit('stable', 5, 'The last sweep changed nothing, so every rule holds; stop sweeping.', pic(), [['changed', false]]);
    const total = candy.reduce((a, b) => a + b, 0);
    t.emit('return', 18, `Adding every child's candy gives ${S(total)}.`, pic(), [['answer', total]]);
    return total;
  },
};

export const candy: AlgorithmDef<CandyIn, number> = {
  id: 'candy',
  title: 'Candy',
  source: credit(258, 'Candy', 265, 'candy'),
  family: 'greedy',
  catalogueIds: ['t0258'],
  fields: [{ name: 'ratings', label: 'Ratings of the children', hint: 'Whole numbers 0 to 20, commas between, in row order. 1 to 10 children.' }],
  limits: '1–10 children, each rating from 0 to 20. (The original allows tens of thousands of children; ten keeps every comparison visible.)',
  parse(raw) {
    const ratings = intList(raw['ratings'], 'ratings', { min: 1, max: 10, lo: 0, hi: 20 });
    if (!ratings.ok) return ratings;
    return { ok: true, input: { ratings: ratings.input } };
  },
  optimalName: 'Two passes: left neighbours, then right neighbours',
  approaches: [candyBrute],
  listing: `function solve({ ratings }) {
  const n = ratings.length;
  const candy = new Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    if (ratings[i] > ratings[i - 1]) candy[i] = candy[i - 1] + 1;
  }
  for (let i = n - 2; i >= 0; i--) {
    if (ratings[i] > ratings[i + 1]) candy[i] = Math.max(candy[i], candy[i + 1] + 1);
  }
  let total = 0;
  for (const c of candy) total += c;
  return total;
}`,
  syntaxLines: [6, 9, 13],
  notes: [
    fnNote('returns the fewest candies that satisfy both rules', 'ratings'),
    N(2, 'Stores how many children stand in the row.', 'Both passes and the neighbour checks need the length.', 'n is read once from ratings.length.', 'Reading ratings.length every time works the same; n is shorter.', 'Any routine that indexes a list by position.'),
    N(3, 'Gives every child one candy to start.', 'Every child must get at least one, and nobody is forced higher yet.', 'new Array(n).fill(1) builds a list of n ones.', 'Starting at zero would break the at-least-one rule.', 'Starting a greedy pass from the smallest allowed values.'),
    N(4, 'First pass: walks from the second child to the last.', 'Going left to right, each child\'s left neighbour is already final for the left rule.', 'i starts at 1 because child 0 has no left neighbour.', 'Handling both neighbours in one pass fails: the right neighbour is not settled yet.', 'Splitting a two-sided rule into two one-sided passes.'),
    N(5, 'If this child out-rates the left neighbour, gives one more than that neighbour.', 'It is the least that satisfies the left rule, given the neighbour\'s count.', 'Otherwise the child keeps 1, the least possible.', 'Adding one to the child\'s own count would not depend on the neighbour and could be too small.', 'Building up a run of increases one step at a time.'),
    N(7, 'Second pass: walks from the second-to-last child back to the first.', 'Going right to left, each child\'s right neighbour is already final.', 'i starts at n − 2 because the last child has no right neighbour.', 'A fresh second array for this pass also works; reusing one array saves memory.', 'The mirror pass of a two-pass greedy.'),
    N(8, 'If this child out-rates the right neighbour, makes sure it has more than that neighbour.', 'The left rule must not be undone, so the child keeps the larger of the two needs.', 'Math.max keeps the left-pass value when it is already big enough.', 'Overwriting with candy[i + 1] + 1 could break the left rule just satisfied.', 'Combining two lower bounds by taking their maximum.'),
    N(10, 'Starts a running total at zero.', 'The answer is the sum of every child\'s candy.', 'A plain counter that the next line grows.', 'reduce would do the same in one expression.', 'Summing the values of a list.'),
    N(11, 'Adds each child\'s candy to the total.', 'Every child\'s count is now the smallest both rules allow.', 'for...of gives each count in turn.', 'An index loop works the same; for...of reads more plainly.', 'Accumulating a total over a list.'),
    N(12, 'Returns the total number of candies.', 'Each child got the least both rules force, so no smaller total exists.', 'A plain return of the counter.', 'Nothing else needs computing at this point.', 'The end of a summing routine.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over the row and one summing pass, each O(n); the candy list holds one count per child.' },
  run({ ratings }, t) {
    const n = ratings.length;
    const candy: number[] = [];
    const pic = (hot: number[] = [], done: number[] = []) => rowsViz([{ label: 'rating', values: ratings }, { label: 'candy', values: candy }], hot, done);
    t.emit('size', 2, `There are ${S(n)} children in the row.`, pic(), [['n', n]]);
    for (let i = 0; i < n; i++) candy.push(1);
    t.emit('fill', 3, 'Every child starts with one candy, the least anyone may get.', pic(), [['candy', [...candy]]]);
    for (let i = 1; i < n; i++) {
      t.emit('left-visit', 4, `Left pass: compare child ${S(i)} with child ${S(i - 1)} on its left.`, pic([i - 1, i]), [['i', i]]);
      const up = (ratings[i] ?? 0) > (ratings[i - 1] ?? 0);
      if (up) candy[i] = (candy[i - 1] ?? 0) + 1;
      t.emit(
        'left-test',
        5,
        up ? `Rating ${S(ratings[i])} beats ${S(ratings[i - 1])}, so child ${S(i)} gets ${S(candy[i])} candy.` : `Rating ${S(ratings[i])} does not beat ${S(ratings[i - 1])}, so child ${S(i)} keeps ${S(candy[i])}.`,
        pic([i]),
        [['i', i], ['candy', [...candy]]],
      );
    }
    for (let i = n - 2; i >= 0; i--) {
      t.emit('right-visit', 7, `Right pass: compare child ${S(i)} with child ${S(i + 1)} on its right.`, pic([i, i + 1]), [['i', i]]);
      const down = (ratings[i] ?? 0) > (ratings[i + 1] ?? 0);
      const before = candy[i] ?? 0;
      if (down) candy[i] = Math.max(before, (candy[i + 1] ?? 0) + 1);
      t.emit(
        'right-test',
        8,
        !down
          ? `Rating ${S(ratings[i])} does not beat ${S(ratings[i + 1])}, so child ${S(i)} keeps ${S(candy[i])}.`
          : candy[i] === before
            ? `Rating ${S(ratings[i])} beats ${S(ratings[i + 1])}, and ${S(before)} candy is already more than ${S(candy[i + 1])}.`
            : `Rating ${S(ratings[i])} beats ${S(ratings[i + 1])}, so child ${S(i)} rises from ${S(before)} to ${S(candy[i])}.`,
        pic([i]),
        [['i', i], ['candy', [...candy]]],
      );
    }
    let total = 0;
    t.emit('total', 10, 'Both rules hold now; start adding up the candy.', pic(), [['total', 0]]);
    const added: number[] = [];
    for (let i = 0; i < n; i++) {
      total += candy[i] ?? 0;
      added.push(i);
      t.emit('add', 11, `Add child ${S(i)}'s ${S(candy[i])} candy: the total is ${S(total)}.`, pic([i], added), [['total', total]]);
    }
    t.emit('return', 12, `The fewest candies that satisfy both rules: ${S(total)}.`, pic([], added), [['answer', total]]);
    return total;
  },
  oracle: ({ ratings }) => {
    // Each child needs one more than the length of the strictly rising run that leads to it,
    // from whichever side is longer.
    const n = ratings.length;
    let total = 0;
    for (let i = 0; i < n; i++) {
      let fromLeft = 1;
      for (let j = i; j > 0 && (ratings[j - 1] ?? 0) < (ratings[j] ?? 0); j--) fromLeft++;
      let fromRight = 1;
      for (let j = i; j < n - 1 && (ratings[j + 1] ?? 0) < (ratings[j] ?? 0); j++) fromRight++;
      total += Math.max(fromLeft, fromRight);
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Children stand in a row, each with a rating. Hand out candy so that every child gets at least one, and any child with a higher rating than a direct neighbour gets more candy than that neighbour. Return the smallest total number of candies that does this.',
    inputFormat: 'A list of 1 to 10 ratings, whole numbers from 0 to 20, in the order the children stand.',
    outputFormat: 'One whole number: the fewest candies in total.',
    intuition: 'The two-sided rule splits into two one-sided rules. Looking only left, a child needs one more than the left neighbour whenever it out-rates it. Looking only right, the same from the other side. Each child needs the larger of those two amounts, and nothing more.',
    bruteForce: 'Start everyone at one and keep sweeping the row, raising any child who breaks a rule to one more than the neighbour, until a sweep changes nothing. O(n²) in the worst case.',
    optimal: 'A left-to-right pass fixes the left rule, then a right-to-left pass fixes the right rule, keeping the larger value so the left rule stays true. Sum the counts. O(n) time, O(n) memory.',
    edgeCases: ['One child: the answer is 1.', 'Equal neighbours: no rule links them, so either may have fewer candies.', 'A strictly falling row: the counts climb from right to left.'],
    mistakes: ['Giving equal ratings equal candy — the rule only covers a strictly higher rating.', 'Overwriting in the second pass instead of taking the maximum, which breaks the left rule.', 'Fixing both neighbours in one pass, before the right neighbour\'s count is known.'],
    hints: ['Forget the right neighbour for a moment: what does each child need because of the left one only?', 'Now do the same from the right. How do you combine the two needs?'],
    interview: 'State the split into a left rule and a right rule, argue that each pass gives the least value for its own rule, and that the maximum of two lower bounds is the least value meeting both.',
  },
  examples: [
    { name: 'A dip in the middle', raw: { ratings: '2, 0, 3' }, why: 'Both ends out-rate the middle child: 2 + 1 + 2 = 5 candies.' },
    { name: 'Equal neighbours', raw: { ratings: '1, 4, 4' }, why: 'The last child ties with its neighbour, so it can drop back to one candy: 1 + 2 + 1 = 4.' },
    { name: 'One child', raw: { ratings: '7' }, why: 'A single child needs just one candy.' },
    { name: 'Rise then fall', raw: { ratings: '1, 3, 5, 6, 2' }, why: 'The peak needs more than both sides; the right pass keeps its larger left-pass value. Total 11.' },
    { name: 'Falling row', raw: { ratings: '9, 7, 4, 2' }, why: 'Every child out-rates the one on its right, so the counts climb 4, 3, 2, 1. Total 10.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 3 : 20;
    const ratings = Array.from({ length: n }, () => randInt(rand, 0, hi));
    if (rand() < 0.15) ratings.sort((a, b) => b - a);
    return { ratings: ratings.join(', ') };
  },
};

// ───────────────────────────── 266 · Jump Game II ─────────────────────────────

export interface JumpIn {
  readonly nums: number[];
}

/** Whether the last index can be reached from index 0. */
function reachable(nums: ReadonlyArray<number>): boolean {
  let far = 0;
  for (let i = 0; i < nums.length && i <= far; i++) far = Math.max(far, i + (nums[i] ?? 0));
  return far >= nums.length - 1;
}

const jumpBrute: Approach<JumpIn, number> = {
  key: 'brute',
  name: 'Try every jump length from every square',
  idea: 'From the current square, try each allowed jump length, ask recursively how many more jumps the landing square needs, and keep the smallest. It explores every route, so the work grows exponentially with the length of the row.',
  listing: `function solve({ nums }) {
  const n = nums.length;
  function fewest(i) {
    if (i >= n - 1) return 0;
    let best = Infinity;
    for (let step = 1; step <= nums[i]; step++) {
      best = Math.min(best, 1 + fewest(i + step));
    }
    return best;
  }
  return fewest(0);
}`,
  syntaxLines: [8, 10, 12],
  notes: [
    fnNote('returns the fewest jumps from the first square to the last', 'nums'),
    N(2, 'Stores the length of the row.', 'The recursion needs to know where the last square is.', 'n is read once from nums.length.', 'Reading nums.length inside the helper works the same.', 'Any routine that tests for the end of a list.'),
    N(3, 'Defines fewest(i): the fewest jumps from square i to the end.', 'The answer from a square depends only on that square, so it is a natural recursive question.', 'i is the square we are standing on.', 'A loop cannot easily try every route; recursion does it directly.', 'Exhaustive search over a sequence of choices.'),
    N(4, 'Needs no more jumps once the last square is reached or passed.', 'This is the base case that ends every route.', 'i >= n - 1 also covers a jump that overshoots the end.', 'Testing i === n - 1 alone would miss overshooting jumps.', 'The success base case of a recursive search.'),
    N(5, 'Starts with no route found from this square.', 'Infinity loses every comparison, so the first real route replaces it.', 'A square holding 0 keeps Infinity: it is a dead end.', 'Using a large number like 1e9 works but Infinity says what it means.', 'Seeding a minimum before a search.'),
    N(6, 'Tries every jump length from 1 up to the value on this square.', 'Any of them might start the shortest route.', 'step runs from 1 to nums[i]; a 0 means no jumps at all.', 'Trying only the longest jump is not always best, which is why the greedy needs care.', 'Enumerating every option at one point of a search.'),
    N(7, 'Keeps the better of the best so far and one jump plus the rest from the landing square.', 'The jump just taken costs one, and the recursion counts the rest.', 'fewest(i + step) answers the same question from further along.', 'Remembering answers per square (the better approach) avoids repeating this work.', 'Combining a choice\'s cost with the best continuation.'),
    N(9, 'Returns the fewest jumps found from square i.', 'Every jump length has been tried, so this is the true minimum from here.', 'Infinity is returned when square i is a dead end.', 'Nothing else needs computing at this point.', 'Returning the result of a recursive minimum.'),
    N(11, 'Asks for the fewest jumps from the first square.', 'That is exactly the question the problem asks.', 'fewest(0) starts the whole search.', 'Nothing simpler to start the search.', 'Launching a recursive search from its starting state.'),
  ],
  complexity: { time: 'O(kⁿ)', space: 'O(n)', reason: 'Each square branches into up to k jump lengths and the same squares are solved again and again; the call stack is at most n deep.' },
  run({ nums }, t) {
    const n = nums.length;
    const pic = (i: number, best: number[] = []) => arrayViz(nums, { marks: { i: Math.min(i, n - 1) }, highlight: [Math.min(i, n - 1)], settled: best });
    t.emit('size', 2, `The row has ${S(n)} squares; the goal is square ${S(n - 1)}.`, arrayViz(nums), [['n', n]]);
    const fewest = (i: number, depth: number): number => {
      t.emit('call', 3, `Ask fewest(${S(i)}): how many jumps from square ${S(i)} to the end?`, pic(i), [['i', i], ['depth', depth]]);
      if (i >= n - 1) {
        t.emit('base', 4, i === n - 1 ? `Square ${S(i)} is the last one: no more jumps needed.` : `Square ${S(i)} is past the end, which also counts as arriving.`, pic(i), [['i', i]]);
        return 0;
      }
      t.emit('not-yet', 4, `Square ${S(i)} is not the last one, so at least one more jump is needed.`, pic(i), [['i', i]]);
      let best = Infinity;
      t.emit('seed', 5, `No route from square ${S(i)} found yet, so best = Infinity.`, pic(i), [['i', i], ['best', best]]);
      for (let step = 1; step <= (nums[i] ?? 0); step++) {
        t.emit('try', 6, `From square ${S(i)}, try a jump of ${S(step)} to square ${S(i + step)}.`, pic(i), [['i', i], ['step', step]]);
        const sub = fewest(i + step, depth + 1);
        best = Math.min(best, 1 + sub);
        t.emit('combine', 7, sub === Infinity ? `Square ${S(i + step)} is a dead end; best from ${S(i)} stays ${S(best === Infinity ? '∞' : best)}.` : `One jump plus ${S(sub)} more: best from square ${S(i)} is now ${S(best)}.`, pic(i), [['i', i], ['step', step], ['best', best]]);
      }
      t.emit('return', 9, best === Infinity ? `Square ${S(i)} holds 0 and cannot move: it is a dead end.` : `The fewest jumps from square ${S(i)} is ${S(best)}.`, pic(i), [['i', i], ['best', best]]);
      return best;
    };
    const ans = fewest(0, 0);
    t.emit('answer', 11, `The fewest jumps from the first square to the last is ${S(ans)}.`, arrayViz(nums), [['answer', ans]]);
    return ans;
  },
};

const jumpBetter: Approach<JumpIn, number> = {
  key: 'better',
  name: 'Fewest jumps to each square, left to right',
  idea: 'Record the fewest jumps needed to land on every square. Walk the squares in order and, from each one, offer one more jump to every square it can reach. Each square is solved once, so the work is about n × k instead of exponential, but it still checks every jump length.',
  listing: `function solve({ nums }) {
  const n = nums.length;
  const jumps = new Array(n).fill(Infinity);
  jumps[0] = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j <= i + nums[i] && j < n; j++) {
      jumps[j] = Math.min(jumps[j], jumps[i] + 1);
    }
  }
  return jumps[n - 1];
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fnNote('returns the fewest jumps from the first square to the last', 'nums'),
    N(2, 'Stores the length of the row.', 'The table and both loops need it.', 'n is read once from nums.length.', 'Reading nums.length every time works the same.', 'Any routine that builds a table per index.'),
    N(3, 'Marks every square as not reachable yet.', 'Infinity means no route has been found to that square so far.', 'new Array(n).fill(Infinity) builds one entry per square.', 'A large number such as 1e9 works but says less.', 'Initialising a shortest-path table.'),
    N(4, 'The first square needs zero jumps: we start there.', 'Every other count is built from this one.', 'A plain assignment to index 0.', 'Nothing simpler; the start is free.', 'Setting the source of a shortest-path table.'),
    N(5, 'Visits every square from left to right.', 'Jumps only go rightwards, so a square\'s count is final before we leave from it.', 'i runs over every index of the row.', 'Stopping at n − 1 would also be correct; the last square jumps nowhere useful.', 'Filling a table in an order where each entry is final when used.'),
    N(6, 'Visits every square j that one jump from i can reach.', 'Each of them can be reached with one more jump than i needs.', 'j runs from i + 1 up to i + nums[i], but not past the last square.', 'The greedy approach avoids looking at each landing square separately.', 'Relaxing every edge out of a node.'),
    N(7, 'Keeps the smaller of j\'s current count and i\'s count plus one.', 'A route through i is better only if it uses fewer jumps.', 'Math.min of the two; Infinity + 1 is still Infinity for unreachable i.', 'Overwriting without the minimum could replace a shorter route.', 'The relaxation step of a shortest-path table.'),
    N(10, 'Returns the fewest jumps recorded for the last square.', 'Every route into it has been offered.', 'jumps[n - 1] is finite because the problem promises the end is reachable.', 'Nothing else needs computing at this point.', 'Reading the answer from a filled table.'),
  ],
  complexity: { time: 'O(n·k)', space: 'O(n)', reason: 'Each of the n squares offers up to k jumps, where k is the largest value; the table has one entry per square.' },
  run({ nums }, t) {
    const n = nums.length;
    const jumps: number[] = [];
    const show = () => jumps.map((v) => (v === Infinity ? '∞' : v));
    const pic = (i: number | null, j: number | null) =>
      rowsViz([{ label: 'nums', values: nums }, { label: 'jumps', values: jumps.map((v) => (v === Infinity ? -1 : v)) }], [i, j].filter((x): x is number => x !== null));
    t.emit('size', 2, `The row has ${S(n)} squares; the goal is square ${S(n - 1)}.`, arrayViz(nums), [['n', n]]);
    for (let k = 0; k < n; k++) jumps.push(Infinity);
    t.emit('fill', 3, 'No square has been reached yet (shown as −1 in the picture).', pic(null, null), [['jumps', show()]]);
    jumps[0] = 0;
    t.emit('start', 4, 'We stand on square 0 for free, so jumps[0] = 0.', pic(0, null), [['jumps', show()]]);
    for (let i = 0; i < n; i++) {
      t.emit('from', 5, `Square ${S(i)} needs ${S(jumps[i] === Infinity ? '∞' : jumps[i])} jump(s) and can jump up to ${S(nums[i])}.`, pic(i, null), [['i', i]]);
      for (let j = i + 1; j <= i + (nums[i] ?? 0) && j < n; j++) {
        t.emit('to', 6, `One jump from square ${S(i)} lands on square ${S(j)}.`, pic(i, j), [['i', i], ['j', j]]);
        const before = jumps[j] ?? Infinity;
        const now = Math.min(before, (jumps[i] ?? Infinity) + 1);
        jumps[j] = now;
        t.emit('relax', 7, now < before ? `That beats the old count: jumps[${S(j)}] = ${S(now)}.` : `jumps[${S(j)}] = ${S(before)} is already as good; keep it.`, pic(i, j), [['jumps', show()]]);
      }
    }
    const ans = jumps[n - 1] ?? 0;
    t.emit('return', 10, `The last square needs ${S(ans)} jump(s).`, pic(n - 1, null), [['answer', ans]]);
    return ans;
  },
};

export const jumpGameII: AlgorithmDef<JumpIn, number> = {
  id: 'jump-game-ii',
  title: 'Jump Game II',
  source: credit(209, 'Jump Game II', 266, 'jump-game-ii'),
  family: 'greedy',
  catalogueIds: ['t0209'],
  fields: [{ name: 'nums', label: 'Longest jump from each square', hint: 'Whole numbers 0 to 5, commas between. 1 to 8 squares; the last square must be reachable.' }],
  limits: '1–8 squares, each value from 0 to 5, and the last square must be reachable from the first. (The original allows ten thousand squares; eight keeps the brute search small enough to watch.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 8, lo: 0, hi: 5 });
    if (!nums.ok) return nums;
    if (!reachable(nums.input)) return err('nums', 'The last square cannot be reached from the first; the problem promises that it can.');
    return { ok: true, input: { nums: nums.input } };
  },
  optimalName: 'Greedy levels: jump when the current reach runs out',
  approaches: [jumpBrute, jumpBetter],
  listing: `function solve({ nums }) {
  let jumps = 0, end = 0, far = 0;
  for (let i = 0; i < nums.length - 1; i++) {
    far = Math.max(far, i + nums[i]);
    if (i === end) {
      jumps++;
      end = far;
    }
  }
  return jumps;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fnNote('returns the fewest jumps from the first square to the last', 'nums'),
    N(2, 'Starts with zero jumps, the current reach end at 0, and the farthest seen at 0.', 'Squares up to end can be reached with the jumps taken so far; far is where one more jump could get.', 'Three counters, all 0, because we stand on square 0 having jumped nowhere.', 'Keeping a table per square (the better approach) is not needed; only these two edges matter.', 'Breadth-first search over ranges instead of single nodes.'),
    N(3, 'Walks every square except the last.', 'Standing on the last square needs no further jump, so it never triggers one.', 'i stops at nums.length − 2.', 'Including the last square would count one jump too many when it equals end.', 'A single left-to-right scan.'),
    N(4, 'Updates the farthest square one more jump could reach.', 'Any square inside the current range can be the launch point for the next jump.', 'i + nums[i] is how far square i reaches.', 'Remembering which square gave the best reach is not needed; only the distance is.', 'Tracking the best option seen inside a range.'),
    N(5, 'Checks whether we have reached the end of the current range.', 'Going any further needs one more jump.', 'end is the last square reachable with the jumps counted so far.', 'Jumping at every square would overcount; waiting to the edge picks the best launch point.', 'Detecting the boundary between BFS levels.'),
    N(6, 'Counts one more jump.', 'Every square past end needs at least one more jump than the ones before it.', 'jumps++ adds one.', 'Nothing simpler than a counter.', 'Moving to the next BFS level.'),
    N(7, 'Extends the current range to the farthest square seen.', 'With one more jump from the best square in the range, every square up to far is reachable.', 'end = far sets the new boundary.', 'Choosing any smaller reach could only need more jumps later.', 'Taking the widest next level in a greedy BFS.'),
    N(10, 'Returns the number of jumps counted.', 'The last square lies inside the final range, reached with exactly this many jumps.', 'For a single square the loop never runs and the answer is 0.', 'Nothing else needs computing at this point.', 'The end of a greedy count.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the squares with constant work at each; only three counters are kept.' },
  run({ nums }, t) {
    const n = nums.length;
    let jumps = 0;
    let end = 0;
    let far = 0;
    let start = 0;
    const cap = (x: number) => Math.min(x, n - 1);
    const pic = (i: number | null) =>
      arrayViz(nums, { marks: i === null ? { end: cap(end), far: cap(far) } : { i, end: cap(end), far: cap(far) }, highlight: i === null ? [] : [i], range: [start, cap(end)] });
    const vars = (i: number | null) => [['i', i ?? '—'], ['jumps', jumps], ['end', end], ['far', far]] as const;
    t.emit('init', 2, 'No jumps yet; with zero jumps only square 0 is reachable, so end = far = 0.', pic(null), vars(null));
    for (let i = 0; i < n - 1; i++) {
      t.emit('visit', 3, `Square ${S(i)} lies inside the range reachable with ${S(jumps)} jump(s).`, pic(i), vars(i));
      const before = far;
      far = Math.max(far, i + (nums[i] ?? 0));
      t.emit('far', 4, far > before ? `From square ${S(i)} one jump reaches square ${S(i + (nums[i] ?? 0))}: the farthest so far.` : `Square ${S(i)} reaches ${S(i + (nums[i] ?? 0))}, no farther than ${S(far)} already seen.`, pic(i), vars(i));
      const edge = i === end;
      t.emit('edge', 5, edge ? `Square ${S(i)} is the edge of the current range, so another jump is needed to go on.` : `Square ${S(i)} is before the edge at ${S(end)}; no jump yet.`, pic(i), vars(i));
      if (edge) {
        jumps++;
        t.emit('jump', 6, `Take jump number ${S(jumps)} from the best square in this range.`, pic(i), vars(i));
        start = end + 1;
        end = far;
        t.emit('extend', 7, `Now every square up to ${S(end)} is reachable with ${S(jumps)} jump(s).`, pic(i), vars(i));
      }
    }
    t.emit('return', 10, n === 1 ? 'There is only one square, so no jump is needed: 0.' : `The last square is reachable with ${S(jumps)} jump(s).`, pic(null), vars(null));
    return jumps;
  },
  oracle: ({ nums }) => {
    // Breadth-first search over squares: the first time the last square is seen gives the answer.
    const n = nums.length;
    const dist = new Map<number, number>([[0, 0]]);
    const queue = [0];
    for (let h = 0; h < queue.length; h++) {
      const at = queue[h] ?? 0;
      const d = dist.get(at) ?? 0;
      if (at === n - 1) return d;
      for (let s = 1; s <= (nums[at] ?? 0) && at + s < n; s++) {
        if (!dist.has(at + s)) {
          dist.set(at + s, d + 1);
          queue.push(at + s);
        }
      }
    }
    return dist.get(n - 1) ?? -1;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Each square of a row holds the longest jump you may make from it (you may also jump shorter). Starting on the first square, find the fewest jumps that land on the last square. The input always allows reaching it.',
    inputFormat: 'A list of 1 to 8 whole numbers from 0 to 5; the last square is reachable from the first.',
    outputFormat: 'One whole number: the fewest jumps needed.',
    intuition: 'Think in layers. With zero jumps you can stand only on square 0. With one jump, on every square up to the farthest that square 0 reaches. With two, on every square up to the farthest reached from anywhere in layer one. Count how many layers it takes to cover the last square.',
    bruteForce: 'From each square try every jump length and recurse, keeping the fewest. Exponential. Storing the fewest jumps to each square and relaxing forward makes it O(n·k).',
    optimal: 'Scan left to right while tracking the farthest square reachable with one more jump. When the scan reaches the edge of the current layer, count a jump and move the edge to that farthest square. O(n) time, O(1) memory.',
    edgeCases: ['A single square: no jump is needed, the answer is 0.', 'A 0 inside the row: that square cannot launch anything, but a layer can jump over it.', 'A first value big enough to reach the end: the answer is 1.'],
    mistakes: ['Looping over the last square too, which counts an extra jump when it sits exactly on the edge.', 'Always taking the longest jump from the current square, which can land on a poor square.', 'Forgetting that a shorter jump than the value is allowed.'],
    hints: ['Which squares can you reach with exactly one jump? With two?', 'You only need to know where the current layer ends and how far the next one reaches.'],
    interview: 'Present it as a breadth-first search where each level is a contiguous range, so the queue is replaced by two indices; argue that no route can reach a square in fewer layers than the scan counts.',
  },
  examples: [
    { name: 'Two jumps', raw: { nums: '2, 4, 1, 1, 1, 1' }, why: 'Jumping to square 1, not the farther square 2, reaches the end: 2 jumps. The longest first jump is not the best one.' },
    { name: 'Jump over a zero', raw: { nums: '2, 4, 0, 1, 1, 2' }, why: 'Square 2 is a dead end, but the layer jumps over it via square 1. Answer 2.' },
    { name: 'One square', raw: { nums: '0' }, why: 'Already on the last square: 0 jumps.' },
    { name: 'Single steps', raw: { nums: '1, 1, 1, 1' }, why: 'Every layer covers just one new square: 3 jumps.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 8);
    const nums = Array.from({ length: n }, () => (rand() < 0.15 ? 0 : randInt(rand, 1, 5)));
    if (!reachable(nums)) {
      for (let i = 0; i < n - 1; i++) if (nums[i] === 0) nums[i] = 1;
    }
    return { nums: nums.join(', ') };
  },
};
