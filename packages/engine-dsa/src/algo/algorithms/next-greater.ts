import { intList, randInt } from '../inputs.js';
import { arrayViz } from '../viz.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N, credit } from './maths/kit.js';

interface In {
  readonly nums: number[];
}

const listing = `function solve({ nums }) {
  const ans = new Array(nums.length).fill(-1);
  const stack = [];
  for (let i = nums.length - 1; i >= 0; i--) {
    while (stack.length > 0 && stack[stack.length - 1] <= nums[i]) {
      stack.pop();
    }
    if (stack.length > 0) ans[i] = stack[stack.length - 1];
    stack.push(nums[i]);
  }
  return ans;
}`;

const S = String;

const brute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Scan to the right from every position',
  idea: 'For each position, walk right one value at a time until something strictly greater turns up, or the list ends. Easy to trust, but a falling list makes every walk run to the end: about n²/2 comparisons.',
  listing: `function solve({ nums }) {
  const ans = [];
  for (let i = 0; i < nums.length; i++) {
    let found = -1;
    for (let j = i + 1; j < nums.length; j++) {
      if (nums[j] > nums[i]) {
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
    N(1, 'Declares solve, which finds the next greater value for every position.', 'The playground and the tests call solve with the parsed list of numbers.', 'The input object is destructured so nums can be used by name; nums is only read.', 'A plain function with two loops keeps the definition of the answer visible.', 'Any first-version answer that follows the problem statement word for word.'),
    N(2, 'Creates ans, an empty list that collects one answer per position.', 'Positions are answered left to right, so pushing keeps them in order.', 'An empty array literal that grows by one with each push.', 'Pre-filling with -1, as the stack version does, works equally well here.', 'Building a per-element result in input order.'),
    N(3, 'Picks each position i in turn, from left to right.', 'Every position needs its own answer, and each is found independently.', 'i runs from 0 up to the last index of nums.', 'The order does not matter for correctness here; left to right is the natural one.', 'An outer loop that asks one question per element.'),
    N(4, 'Sets found to -1 before the search for position i starts.', 'If the inner walk finds nothing greater, -1 is exactly the required answer.', 'A local variable that the inner loop overwrites on success.', 'A flag plus a value would also work, but -1 already says "not found".', 'Searches whose failure has a fixed answer value.'),
    N(5, 'Walks j over every position to the right of i.', 'Only values after i can be its next greater element.', 'j starts at i + 1 and stops at the end of the list.', 'This rescan is the repeated work the stack approach avoids.', 'A nested scan over the rest of the list, the usual O(n²) brute force.'),
    N(6, 'Tests whether nums[j] is strictly greater than nums[i].', 'The first such value is the answer; equal values do not count.', 'A strict > comparison, so a tie keeps the search going.', 'Using >= would wrongly report an equal value as greater.', 'The comparison that defines a "next greater" question.'),
    N(7, 'Records nums[j] as the answer for position i.', 'It is the nearest value to the right that is greater than nums[i].', 'found is overwritten with the value (not its index).', 'Store j instead when the question asks for a position or a distance.', 'Saving the first match of a linear search.'),
    N(8, 'Stops the inner walk as soon as the first greater value is found.', 'Only the nearest greater value is wanted; anything later is not the answer.', 'break leaves the inner for loop and goes straight to the push below.', 'Without break, found would end up as the last greater value instead.', 'Any search that wants the first match, not the last.'),
    N(11, 'Appends the answer for position i to ans.', 'Position i is now decided, whether a value was found or not.', 'push adds found, which is either the value or -1, at index i of ans.', 'Writing ans[i] = found into a pre-sized array is the same thing.', 'Collecting one result per outer-loop pass.'),
    N(13, 'Returns the list of answers.', 'Every position has been decided by its own scan to the right.', 'ans has the same length as nums and the same order.', 'Returning a new list leaves the caller\'s input untouched.', 'The end of a per-element search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'For each of the n positions the inner loop may walk to the end of the list, so a falling list costs about n²/2 comparisons. Only the answer list is extra memory.' },
  run({ nums }, t) {
    const ans: number[] = [];
    const done = () => ans.map((_, k) => k);
    t.emit('start', 2, 'ans starts empty; one answer will be added per position, left to right.', arrayViz(nums), [['ans', []]]);
    for (let i = 0; i < nums.length; i++) {
      const x = nums[i] ?? 0;
      t.emit('visit', 3, `i = ${S(i)}: look for the first value right of index ${S(i)} that beats ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i]]);
      let found = -1;
      t.emit('init', 4, `found = -1 until the walk to the right finds something greater than ${S(x)}.`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['found', found]]);
      for (let j = i + 1; j < nums.length; j++) {
        const y = nums[j] ?? 0;
        t.emit('step', 5, `j = ${S(j)}: check the value ${S(y)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], range: [i + 1, j], settled: done() }), [['i', i], ['j', j]]);
        const hit = y > x;
        t.emit('compare', 6, hit ? `${S(y)} > ${S(x)}: this is the first greater value to the right.` : `${S(y)} is not greater than ${S(x)}, so keep walking right.`, arrayViz(nums, { marks: { i, j }, highlight: [i, j], range: [i + 1, j], settled: done() }), [['i', i], ['j', j]]);
        if (hit) {
          found = y;
          t.emit('found', 7, `found = ${S(y)}, the answer for index ${S(i)}.`, arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          t.emit('break', 8, 'Stop the walk: anything further right is farther away and cannot be the answer.', arrayViz(nums, { marks: { i, j }, highlight: [j], settled: done() }), [['i', i], ['found', found]]);
          break;
        }
      }
      ans.push(found);
      t.emit('push', 11, found === -1 ? `Nothing right of index ${S(i)} is greater than ${S(x)}, so its answer is -1.` : `Index ${S(i)} gets ${S(found)}. ans = [${ans.join(', ')}].`, arrayViz(nums, { marks: { i }, highlight: [i], settled: done() }), [['i', i], ['ans', [...ans]]]);
    }
    t.emit('done', 13, `Every position has been scanned: [${ans.join(', ')}].`, arrayViz(nums, { settled: done() }), [['ans', [...ans]]]);
    return ans;
  },
};

export const nextGreater: AlgorithmDef<In, number[]> = {
  id: 'next-greater',
  title: 'Next Greater Element',
  source: credit(102, 'Next Greater Element', 294, 'next-greater-element'),
  family: 'stack-queue',
  catalogueIds: ['t0102'],
  optimalName: 'Monotonic stack, right to left',
  approaches: [brute],
  fields: [{ name: 'nums', label: 'Numbers', hint: 'Whole numbers, commas between. Up to 12.' }],
  limits: '1–12 numbers, each from -99 to 99.',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: -99, hi: 99 });
    if (!nums.ok) return nums;
    return { ok: true, input: { nums: nums.input } };
  },
  run({ nums }, t) {
    const ans = nums.map(() => -1);
    const decided = nums.map(() => false);
    const stack: number[] = [];
    const pic = (at: number | null): Viz => ({
      kind: 'stack',
      tokens: nums.map(String),
      at,
      stack: stack.map(String),
      output: ans.map((a, k) => (decided[k] === true ? String(a) : '')),
    });
    const top = () => stack[stack.length - 1];
    t.emit('start', 2, 'Every answer starts as -1, meaning "nothing greater to the right" until something is found.', pic(null));
    t.emit('start', 3, 'The stack will hold candidates — values to the right that could still be someone’s next greater element — largest at the bottom.', pic(null));
    for (let i = nums.length - 1; i >= 0; i--) {
      const x = nums[i] ?? 0;
      t.emit('visit', 4, `i = ${String(i)}: find the first value right of index ${String(i)} that is greater than ${String(x)}. Everything right of it has been seen.`, pic(i), [['i', i], ['nums[i]', x]]);
      while (stack.length > 0 && (top() ?? 0) <= x) {
        t.emit('compare', 5, `The top of the stack, ${String(top())}, is not greater than ${String(x)}. It is also further right than ${String(x)}, so no one left of here will ever pick it over ${String(x)}.`, pic(i), [['i', i], ['top', top()]]);
        stack.pop();
        t.emit('pop', 6, 'Pop it: it can never be anyone’s answer from now on.', pic(i), [['i', i]]);
      }
      if (stack.length > 0) {
        ans[i] = top() ?? -1;
        decided[i] = true;
        t.emit('answer', 8, `The top, ${String(top())}, is greater than ${String(x)} and is the nearest such value to the right. ans[${String(i)}] = ${String(ans[i])}.`, pic(i), [['i', i], ['ans[i]', ans[i]]]);
      } else {
        decided[i] = true;
        t.emit('none', 8, `The stack is empty: nothing right of index ${String(i)} is greater than ${String(x)}. ans[${String(i)}] stays -1.`, pic(i), [['i', i], ['ans[i]', -1]]);
      }
      stack.push(x);
      t.emit('push', 9, `Push ${String(x)}: it is now the nearest candidate for every value to its left.`, pic(i), [['i', i]]);
    }
    t.emit('done', 11, `Every position has its answer: [${ans.join(', ')}].`, pic(null));
    return ans;
  },
  oracle({ nums }) {
    return nums.map((x, i) => {
      for (let j = i + 1; j < nums.length; j++) if ((nums[j] ?? 0) > x) return nums[j] ?? -1;
      return -1;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [7, 10, 12],
  notes: [
    { line: 1, what: 'Declares the function and takes the list of numbers.', why: 'The playground passes one object; destructuring names the one field.', how: '`nums` is read, never changed.', choice: 'Leaving the input untouched and building a separate answer array, so the caller’s data is not modified.', when: 'Any function whose answer has one slot per input element.' },
    { line: 2, what: 'Creates the answer array, every slot -1.', why: '-1 is the answer for any value with nothing greater to its right, so it is the right default.', how: 'One slot per input position, filled in as positions are decided.', choice: 'Filling with the "not found" value up front means the loop only writes when it finds something.', when: 'Results where "nothing found" is common and has a fixed value.' },
    { line: 3, what: 'Creates an empty stack of candidate values.', why: 'It holds, in order, exactly the values to the right that could still be someone’s next greater element.', how: 'A JavaScript array used only through `push`, `pop` and its last element.', choice: 'A stack rather than rescanning to the right for each value (O(n²)): values that are blocked by a larger, nearer value are thrown away for good.', when: 'Any "nearest greater / smaller to the left or right" question — stock spans, histogram areas, temperatures.' },
    { line: 4, what: 'Visits positions from right to left.', why: 'The answer for a position depends only on what is to its right, so the right side must be processed first.', how: '`i` starts at the last index and goes down to 0.', choice: 'Right to left with values on the stack; the left-to-right version keeps unanswered indices on the stack instead and fills an answer when a larger value arrives — same cost, different bookkeeping.', when: 'When each answer depends on the elements after it.' },
    { line: 5, what: 'Throws away candidates that are not greater than the current value.', why: 'A candidate that is ≤ this value and further right is hidden by it forever: anyone to the left would hit this value first.', how: 'Pops repeatedly. The stack stays strictly decreasing from bottom to top.', choice: '`<=` rather than `<`: an equal value is not greater, so it is no one’s answer either. Using `<` would report equal values as "greater".', when: 'Maintaining a monotonic stack.' },
    { line: 6, what: 'Removes the top candidate.', why: 'It has just been shown useless for every position still to come.', how: 'Each value is pushed once and popped at most once, so all pops together cost O(n).', choice: 'Popping here is what makes the total linear — the "amortised" argument.', when: 'Every monotonic stack has this line.' },
    { line: 8, what: 'If any candidate is left, the top is the answer for this position.', why: 'It is greater than the current value (everything ≤ was popped) and nearest (closer values were popped or are on top).', how: 'Reads the top without removing it — it may answer earlier positions too.', choice: 'Peeking rather than popping, because the same value can be the answer for several positions.', when: 'Reading the result off a monotonic stack.' },
    { line: 9, what: 'Pushes the current value as a candidate.', why: 'For positions further left it is the nearest value of all.', how: 'It goes on top, which keeps the stack decreasing.', choice: 'Pushing the value; push the index instead when the problem wants positions or distances.', when: 'The last step of each monotonic-stack iteration.' },
    { line: 11, what: 'Returns the filled answer array.', why: 'Every position was decided once, on its own pass.', how: 'Positions with nothing greater still hold -1.', choice: 'Returning a new array and leaving `nums` unchanged.', when: 'End of any per-element answer pass.' },
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each value is pushed once and popped at most once, so the inner while loop does O(n) work in total across all passes. The stack and answer hold at most n values.' },
  teaching: {
    statement: 'For each number in a list, find the first number to its right that is strictly greater than it. If there is none, the answer for that position is -1.',
    inputFormat: 'A list of whole numbers.',
    outputFormat: 'A list of the same length: the next greater value for each position, or -1.',
    intuition: 'Standing at a position and looking right, a value is only visible if nothing nearer is at least as tall. A stack can keep exactly the visible values.',
    bruteForce: 'For each position, scan to the right until a greater value appears: O(n²) in the worst case (a decreasing list).',
    optimal: 'Scan from right to left with a stack of candidates. Pop every candidate that is not greater than the current value; whatever is on top then is the answer; push the current value. O(n) time.',
    edgeCases: ['The last position is always -1.', 'Equal values are not greater: `[3, 3]` gives `[-1, -1]`.', 'A strictly decreasing list gives all -1s.'],
    mistakes: ['Popping with `<` instead of `<=`, which reports an equal value as greater.', 'Scanning left to right while pushing values, which answers the wrong question (previous greater).', 'Popping the answer off the stack, so it cannot answer earlier positions.'],
    hints: ['Which side of a position decides its answer?', 'If a value to the right is smaller than the current one, will any position further left ever choose it?', 'Keep only the values that could still be an answer. What order are they in?'],
    interview: 'Start from the O(n²) scan, then argue which values can never be an answer again and why each is pushed and popped once.',
  },
  examples: [
    { name: 'Mixed', raw: { nums: '6, 8, 3, 21' }, why: '3 finds 21; 8 has to look past 3 to find 21.' },
    { name: 'Blocked by a larger value', raw: { nums: '15, 9, 4, 11' }, why: '4 and 9 both answer 11; 15 has nothing greater.' },
    { name: 'Equal values', raw: { nums: '3, 3, 1' }, why: 'Equal is not greater, so the first 3 gets -1.' },
    { name: 'Increasing', raw: { nums: '1, 2, 3' }, why: 'Every value’s right-hand neighbour is its answer, so nothing is ever popped.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    return { nums: Array.from({ length: n }, () => randInt(rand, -10, 10)).join(', ') };
  },
};
