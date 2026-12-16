import type { Parsed, Viz } from '../../../types.js';
import { N, S, gridViz, page, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly d: number;
}

const header = solveNote(
  'adds up the first 50 positive whole numbers whose last digit is d and returns the total',
  'the digit d',
  'A plain function is enough: one digit goes in and one total comes out.',
  'Loops that run until a count of matches is reached rather than over a fixed range.',
);

/** The variables as labelled boxes; an empty box has not been set yet. */
function boxes(v: Vars, names: ReadonlyArray<string>, input: In): Viz {
  const value = (n: string): unknown => (n === 'd' ? input.d : v[n]);
  const cells = names.map((n) => [typeof value(n) === 'number' ? S(value(n)) : '']);
  return gridViz(cells, {
    rowLabels: [...names],
    colLabels: ['value'],
    tones: names.map((n) => [n === 'd' ? ('plain' as const) : typeof v[n] === 'number' ? ('on' as const) : ('muted' as const)]),
    depsLabel: 'each box is one variable; an empty box has not been set yet',
  });
}

export const whileLoop = problem<In, number>({
  id: 'while-loop',
  title: 'While Loop',
  source: restCredit(1223, 'While Loop', [tufPage('while-loop', 'While Loop'), page('GeeksforGeeks Practice: "While loop"', 'https://www.geeksforgeeks.org/problems/while-loop/1', 'related')]),
  family: 'math',
  catalogueIds: ['t1223'],
  fields: [{ name: 'd', label: 'Digit d', hint: 'One digit, 0 to 9.' }],
  limits: '0 <= d <= 9, the same as the original.',
  parse(raw): Parsed<In> {
    const d = intValue(raw['d'], 'd', 0, 9);
    if (!d.ok) return d;
    return { ok: true, input: { d: d.input } };
  },
  oracle({ d }) {
    const picked: number[] = [];
    for (let k = 1; picked.length < 50; k++) if (String(k).endsWith(String(d))) picked.push(k);
    return picked.reduce((a, b) => a + b, 0);
  },
  format: (o) => S(o),
  pic(v, input) {
    return boxes(v, ['d', 'n', 'found', 'sum', 'first', 'last'], input);
  },
  brute: {
    name: 'Test every number in turn',
    idea: 'Walk n = 1, 2, 3, … with a loop that stops on the match count, not on n. Whenever n ends in d (n % 10 equals d), add it to the total and count it. Stop once 50 numbers have been found. Nine of every ten numbers are tested for nothing.',
    watch: ['found', 'sum', 'n'],
    listing: `function solve({ d }) {
  let found = 0;
  let sum = 0;
  for (let n = 1; found < 50; n++) {
    if (n % 10 === d) {
      found++;
      sum += n;
    }
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Starts found, the count of matches, at 0.', 'The loop must stop after exactly 50 matches.', 'A plain counter, raised once per match.', 'Collecting matches in an array and checking its length costs memory.', 'Counting matches in an open-ended loop.'),
      N(3, 'Starts the running total, sum, at 0.', 'Nothing has been added yet.', 'let, because each match is added to it.', 'Summing a list afterwards needs the list kept.', 'Setting up an accumulator before a loop.'),
      N(4, 'Tries n = 1, 2, 3, … while fewer than 50 matches are found.', 'How many numbers must be tested is not known in advance; only the match count stops the loop.', 'The stop test reads found, not n, so this for loop behaves like a while loop with n++ at the end.', 'A while loop with a separate n++ line does the same in one more step per pass.', 'Loops that stop on a count of results.'),
      N(5, 'Checks whether the last digit of n is d.', 'Only numbers ending in d belong in the sum.', 'n % 10 is the remainder after dividing by 10: the last digit.', 'Comparing the last character of String(n) also works but builds strings.', 'Reading the last digit of a number.'),
      N(6, 'Counts this match in found.', 'The loop stops when 50 matches are counted.', 'found++ raises the match count by one.', 'Counting before the test would count every number.', 'Tallying matches.'),
      N(7, 'Adds the matching number n to sum.', 'The answer is the total of the matches.', 'sum += n is short for sum = sum + n.', 'Storing matches and summing later wastes memory.', 'Accumulating inside a loop.'),
      N(10, 'Returns the total, sum.', 'All 50 matches have been added.', 'The function hands the number back to its caller.', 'Printing inside the function would make it harder to test.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(10·K)', space: 'O(1)', reason: 'About ten numbers are tested for each of the K = 50 matches, using three number variables.' },
  },
  better: {
    name: 'Jump straight from match to match',
    idea: 'Numbers ending in d are 10 apart. Start at the first one (d itself, or 10 when d is 0 because 0 is not positive) and add 10 each pass. The while loop now runs exactly 50 times, once per match.',
    watch: ['n', 'found', 'sum'],
    listing: `function solve({ d }) {
  let n = d === 0 ? 10 : d;
  let found = 0;
  let sum = 0;
  while (found < 50) {
    sum += n;
    found++;
    n += 10;
  }
  return sum;
}`,
    notes: [
      header,
      N(2, 'Sets n to the first positive number ending in d.', 'For d = 1 to 9 that is d itself; 0 is not positive, so for d = 0 it is 10.', 'The conditional expression picks 10 only when d is 0.', 'Starting at d for every digit is the classic bug: it adds 0 as a match.', 'Handling a special first value.'),
      N(3, 'Starts found, the count of matches, at 0.', 'The loop must stop after exactly 50 matches.', 'A plain counter, raised once per pass.', 'A for loop counting to 50 would replace this counter.', 'Counting passes of a while loop.'),
      N(4, 'Starts the running total, sum, at 0.', 'Nothing has been added yet.', 'let, because each match is added to it.', 'Summing a list afterwards needs the list kept.', 'Setting up an accumulator before a loop.'),
      N(5, 'Repeats while fewer than 50 matches are added.', 'Every pass now handles exactly one match.', 'The condition is checked before every pass.', 'for (let k = 0; k < 50; k++) says the same thing.', 'Loops that stop on a count of results.'),
      N(6, 'Adds the current match n to sum.', 'Every n visited here ends in d.', 'sum += n is short for sum = sum + n.', 'Testing n % 10 first is unnecessary: the jumps keep the last digit fixed.', 'Accumulating inside a loop.'),
      N(7, 'Counts this match in found.', 'The loop stops when 50 have been added.', 'found++ raises the pass count by one.', 'Counting down from 50 to 0 works the same.', 'Tallying passes.'),
      N(8, 'Jumps n to the next number with the same last digit.', 'Adding 10 never changes the last digit.', 'n += 10 is short for n = n + 10.', 'Adding 1 and testing is the brute force.', 'Stepping through an arithmetic sequence.'),
      N(10, 'Returns the total, sum.', 'All 50 matches have been added.', 'The function hands the number back to its caller.', 'Printing inside the function would make it harder to test.', 'Returning a computed result.'),
    ],
    complexity: { time: 'O(K)', space: 'O(1)', reason: 'Exactly K = 50 passes, one per match, with three number variables.' },
  },
  optimal: {
    name: 'Arithmetic-sequence formula',
    idea: 'The 50 matches form an evenly spaced sequence: first, first + 10, …, first + 490. Its sum is (first + last) × 50 / 2, so no loop is needed at all.',
    watch: ['first', 'last'],
    listing: `function solve({ d }) {
  const first = d === 0 ? 10 : d;
  const last = first + 10 * 49;
  return (first + last) * 50 / 2;
}`,
    notes: [
      header,
      N(2, 'Finds the first positive number ending in d, first.', 'For d = 0 it is 10, because 0 is not positive; otherwise it is d.', 'The conditional expression picks 10 only when d is 0.', 'Using d for every digit adds 0 instead of 10 + … and shifts the answer by 500.', 'Handling a special first value.'),
      N(3, 'Finds the 50th match, last.', 'The sequence climbs by 10, and the 50th term is 49 steps after the first.', '10 × 49 = 490 is added to first.', 'Writing 10 × 50 is the off-by-one error: that is the 51st term.', 'The n-th term of an arithmetic sequence.'),
      N(4, 'Returns (first + last) × 50 / 2.', 'Pairing the first and last, second and second last, … gives 25 pairs of equal sum.', 'The product is even, so the division by 2 is exact.', 'The same as 50 × first + 12250, written so the idea is visible.', 'Sums of arithmetic sequences.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'Two arithmetic steps and a return, whatever d is.' },
  },
  teaching: {
    statement: 'You are given one digit d from 0 to 9. Find the first 50 positive whole numbers whose last digit is d, and return their sum. Zero is not positive, so for d = 0 the numbers start at 10.',
    inputFormat: 'd: one digit, 0 to 9.',
    outputFormat: 'One whole number: the sum of the 50 numbers.',
    intuition: 'This is the exercise for a while loop: you do not know how many numbers to test, only how many matches you need, so you keep looping until the count is reached. Then notice the matches are 10 apart.',
    bruteForce: 'Test n = 1, 2, 3, … with n % 10 === d until 50 matches are added: about 500 passes.',
    optimal: 'Start at the first match and add 10 each time (50 passes), or use the arithmetic-sequence formula (first + last) × 50 / 2 with last = first + 490: O(1).',
    edgeCases: ['d = 0: the first match is 10, not 0.', 'd = 9: the largest answer, the numbers 9 to 499.', 'd = 1: the numbers 1, 11, …, 491.'],
    mistakes: ['Counting 0 as a match for d = 0.', 'Using last = first + 500, which is the 51st match.', 'Forgetting to increase n inside the while loop, so it never ends.'],
    hints: ['How do you read the last digit of a number with arithmetic?', 'Once you have one match, where is the next one?'],
    interview: 'A warm-up: write the while loop with a clear stop condition, then point out the jump by 10 and the closed formula, and call out d = 0 explicitly.',
  },
  examples: [
    { name: 'Digit 0', raw: { d: '0' }, why: 'The edge case: 0 is not positive, so the numbers are 10, 20, …, 500 and the sum is 12750.' },
    { name: 'Digit 3', raw: { d: '3' }, why: '3, 13, …, 493 add up to 12400.' },
    { name: 'Digit 9', raw: { d: '9' }, why: 'The largest digit: 9, 19, …, 499 add up to 12700.' },
  ],
  generate(rand) {
    return { d: S(rand() < 0.15 ? 0 : randInt(rand, 0, 9)) };
  },
});
