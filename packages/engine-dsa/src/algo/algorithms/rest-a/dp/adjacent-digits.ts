import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, err, intValue, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const header = solveNote(
  'counts the whole numbers from a to b in which no two neighbouring digits are the same',
  'a and b',
  'A plain function is enough; everything happens on numbers and their digits.',
  'Digit-counting questions over a range: "how many numbers up to X have property P".',
);

export const adjacentDigits = problem<In, number>({
  id: 'adjacent-digits',
  title: 'Adjacent Digits',
  source: restCredit(1165, 'Adjacent Digits', [page('TakeUForward practice page: "Adjacent Digits"', 'https://takeuforward.org/practice/dsa/adjacent-digits')]),
  family: 'dp',
  catalogueIds: ['t1165'],
  fields: [
    { name: 'a', label: 'From a', hint: 'A whole number from 0 to 1000000.' },
    { name: 'b', label: 'To b', hint: 'A whole number from a to 1000000, at most 80 above a.' },
  ],
  limits: '0 ≤ a ≤ b ≤ 1,000,000 and b − a ≤ 80. (The original allows values up to 10^18; the small gap keeps the one-by-one check readable.)',
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 0, 1000000);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 0, 1000000);
    if (!b.ok) return b;
    if (b.input < a.input) return err('b', `b must be at least a (${S(a.input)}).`);
    if (b.input - a.input > 80) return err('b', `b may be at most 80 above a; here it is ${S(b.input - a.input)} above.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    const upTo = (x: number): number => {
      if (x < 0) return 0;
      const ds: number[] = String(x).split('').map(Number);
      const memo = new Map<string, number>();
      const go = (pos: number, prev: number, tight: boolean, started: boolean): number => {
        if (pos === ds.length) return 1;
        const key = `${S(pos)}|${S(prev)}|${S(tight)}|${S(started)}`;
        const seen = memo.get(key);
        if (seen !== undefined) return seen;
        const top = tight ? (ds[pos] ?? 9) : 9;
        let ways = 0;
        for (let dig = 0; dig <= top; dig++) {
          if (started && dig === prev) continue;
          const nowStarted = started || dig !== 0;
          ways += go(pos + 1, nowStarted ? dig : -1, tight && dig === top, nowStarted);
        }
        memo.set(key, ways);
        return ways;
      };
      return go(0, -1, true, false);
    };
    return upTo(b) - upTo(a - 1);
  },
  format: (o) => S(o),
  pic(v) {
    if (Array.isArray(v['d'])) {
      const marks: Record<string, number> = {};
      if (typeof v['i'] === 'number' && v['i'] < (v['d'] as number[]).length) marks['i'] = v['i'];
      return arrayViz(v['d'] as number[], { marks, highlight: Object.values(marks) });
    }
    if (typeof v['s'] === 'string') {
      const digits: number[] = (v['s'] as string).split('').map(Number);
      const marks: Record<string, number> = {};
      if (typeof v['k'] === 'number' && v['k'] < digits.length) {
        marks['k'] = v['k'];
        marks['k-1'] = v['k'] - 1;
      }
      return arrayViz(digits, { marks, highlight: Object.values(marks) });
    }
    return arrayViz([]);
  },
  brute: {
    name: 'Check every number in the range',
    idea: 'Walk x from a to b, write x as text, and compare each digit with the one before it. Count the numbers with no equal neighbours. The work grows with b − a, which is hopeless for a range up to 10^18.',
    watch: ['x', 's', 'k', 'good', 'count'],
    listing: `function solve({ a, b }) {
  let count = 0;
  for (let x = a; x <= b; x++) {
    const s = String(x);
    let good = true;
    for (let k = 1; k < s.length; k++) {
      if (s[k] === s[k - 1]) {
        good = false;
        break;
      }
    }
    if (good) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good numbers at 0.', 'Nothing in the range has been checked yet.', 'A plain counter raised once per good number.', 'Collecting the good numbers would let them be printed too.', 'Counting items that pass a test.'),
      N(3, 'Walks x over every number from a to b.', 'The brute force looks at each number in the range itself.', 'x grows by one each pass, b − a + 1 passes in all.', 'Counting with a formula is the optimal approach below.', 'Testing every value of a range.'),
      N(4, 'Writes x as a string of digits, s.', 'Neighbouring digits are easiest to compare as characters.', 'String(x) gives the decimal digits, most significant first.', 'Peeling digits with % 10 works too, from the right.', 'Inspecting the digits of a number.'),
      N(5, 'Assumes x is good until a clash is found.', 'One equal neighbour pair is enough to reject it.', 'A flag set to true.', 'A helper returning early would avoid the flag.', 'Checking that no position breaks a rule.'),
      N(6, 'Walks k over each digit after the first.', 'Every digit is compared with the one to its left.', 'k runs from 1 to the last index; one-digit numbers skip the loop.', 'Comparing k with k + 1 instead shifts the bounds by one.', 'Comparing neighbours in a sequence.'),
      N(7, 'Checks whether digit k equals the digit before it.', 'That is exactly the forbidden pattern.', 'Character comparison of s[k] and s[k - 1].', 'A regular expression /(\\d)\\1/ finds the same thing in one call.', 'Detecting equal neighbours.'),
      N(8, 'Marks x as not good.', 'It has two equal neighbouring digits.', 'The flag becomes false.', 'Returning early is not possible here because the range loop continues.', 'Recording a failed check.'),
      N(9, 'Stops checking this number\'s digits.', 'One clash already decides it; the rest cannot help.', 'break leaves only the inner digit loop.', 'Letting the loop finish gives the same answer with more steps.', 'Leaving a check early once it has failed.'),
      N(12, 'Checks whether x survived the digit check.', 'Only good numbers are counted.', 'Reads the good flag set above.', 'Counting bad numbers and subtracting works the same.', 'Acting on the result of a check.'),
      N(13, 'Counts x as good.', 'No two neighbouring digits are equal.', 'count grows by one.', 'Pushing x to a list would show which numbers counted.', 'Counting items that pass a test.'),
      N(16, 'Returns how many numbers in [a, b] are good.', 'Every number in the range has been checked.', 'count holds the total.', 'Returning the list would answer a different question.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O((b − a) · D)', space: 'O(D)', reason: 'Each of the b − a + 1 numbers has its D digits compared once; only one digit string is kept at a time.' },
  },
  optimal: {
    name: 'Count up to X digit by digit, then subtract',
    idea: 'Let f(X) be how many good numbers lie in 0..X; the answer is f(b) − f(a − 1). Shorter numbers are counted by a formula (9 choices for the first digit, then 9 for each next one). Same-length numbers below X are counted by walking X\'s digits: at each position, every smaller digit that differs from the previous one opens 9^(remaining) good completions.',
    watch: ['x', 'd', 'L', 'k', 'i', 'lo', 'choices', 'prev', 'ok', 'count', 'totals'],
    listing: `function solve({ a, b }) {
  const totals = [];
  for (const x of [b, a - 1]) {
    if (x <= 0) {
      totals.push(x + 1);
      continue;
    }
    const d = String(x).split('').map(Number);
    const L = d.length;
    let count = 1;
    for (let k = 1; k < L; k++) {
      count += 9 ** k;
    }
    let prev = -1;
    let ok = true;
    for (let i = 0; i < L; i++) {
      const lo = i === 0 ? 1 : 0;
      let choices = Math.max(0, d[i] - lo);
      if (prev >= lo && prev < d[i]) {
        choices--;
      }
      count += choices * 9 ** (L - 1 - i);
      if (d[i] === prev) {
        ok = false;
        break;
      }
      prev = d[i];
    }
    if (ok) {
      count++;
    }
    totals.push(count);
  }
  return totals[0] - totals[1];
}`,
    notes: [
      header,
      N(2, 'Makes totals, which will hold f(b) and then f(a − 1).', 'A range count is the difference of two prefix counts.', 'An empty array filled by the loop below.', 'A helper function f(X) called twice reads well too; one loop keeps every step visible.', 'Turning a range question into two "up to X" questions.'),
      N(3, 'Runs the counting once for X = b and once for X = a − 1.', 'f(b) − f(a − 1) counts exactly the good numbers in [a, b].', 'A for-of over the two bounds.', 'Counting [a, b] directly needs two tight bounds at once, which is harder.', 'Prefix-difference on a counting function.'),
      N(4, 'Checks for the tiny bounds X = 0 and X = −1.', 'f(0) = 1 (just the number 0) and f(−1) = 0; the digit walk below assumes X ≥ 1.', 'x <= 0 covers both.', 'Folding 0 into the general walk double-counts it as both "zero" and "X itself".', 'Handling the bottom of a range separately.'),
      N(5, 'Records x + 1 as the count: 1 for X = 0, 0 for X = −1.', 'Those are exactly the good numbers in 0..X.', 'One push covers both cases.', 'Two separate branches would say the same thing at more length.', 'Base cases of a prefix count.'),
      N(6, 'Moves on to the next bound.', 'This bound is finished.', 'continue skips the digit walk.', 'An else around the rest of the body works the same.', 'Skipping the general case after a base case.'),
      N(8, 'Splits X into its decimal digits d, most significant first.', 'The count is built position by position from the left.', 'String, split, then Number on each character.', 'Peeling with % 10 gives them right to left.', 'Digit-by-digit counting.'),
      N(9, 'Stores the number of digits, L.', 'Numbers with fewer than L digits are all below X.', 'Length of the digit list.', 'Math.floor(log10 X) + 1 is fragile with floating point.', 'Splitting a count by length.'),
      N(10, 'Starts the count at 1, for the number 0.', '0 is good (one digit) and lies in 0..X.', 'The shorter-length counts are added next.', 'Counting 0 inside the one-digit group needs a special case.', 'Seeding a prefix count.'),
      N(11, 'Walks k over every length shorter than L.', 'Every good number with fewer digits than X is below X.', 'k runs from 1 to L − 1.', 'A closed geometric-series formula would also work.', 'Counting by length.'),
      N(12, 'Adds the good k-digit numbers: 9^k of them.', 'First digit 1–9 (9 ways), then each next digit avoids its left neighbour (9 ways).', '9 ** k in one go.', 'A DP over positions would find the same 9^k.', 'Multiplying independent choices.'),
      N(14, 'Starts the previous digit as −1, meaning "none yet".', 'The first digit has no left neighbour to avoid.', '−1 equals no real digit.', 'A separate "first" flag would do the same.', 'A sentinel for "no previous item".'),
      N(15, 'Assumes X\'s own prefix is good so far.', 'If X itself is good, it must be added once at the end.', 'A flag set to true.', 'Checking X separately afterwards costs another pass.', 'Tracking whether the tight path survives.'),
      N(16, 'Walks i over X\'s digit positions.', 'At each position the count branches below X for the first time.', 'i runs from 0 to L − 1.', 'Recursion over positions with memo is the general digit-DP form of this loop.', 'The main loop of a digit count.'),
      N(17, 'Sets the smallest allowed digit: 1 at the front, 0 elsewhere.', 'A same-length number cannot start with 0.', 'A conditional expression on i.', 'Allowing 0 first would recount shorter numbers.', 'Leading-zero handling in digit counts.'),
      N(18, 'Counts digits from lo up to d[i] − 1.', 'Placing any of them here makes the number smaller than X, whatever follows.', 'd[i] − lo of them, never negative.', 'A loop over candidate digits gives the same count more slowly.', 'Branching below the bound.'),
      N(19, 'Checks whether the previous digit is among those candidates.', 'It would sit next to an equal digit, so it is not allowed.', 'prev must be in the range lo..d[i] − 1.', 'Skipping the check counts numbers with equal neighbours.', 'Removing a forbidden option.'),
      N(20, 'Removes that one forbidden candidate.', 'Only the previous digit is banned at this position.', 'choices drops by one.', 'Subtracting a boolean would be shorter but less clear.', 'Excluding a single value from a count.'),
      N(22, 'Adds choices × 9^(digits left).', 'After branching below X, each later digit only has to avoid its left neighbour: 9 ways each.', 'L − 1 − i positions remain.', 'Recursing digit by digit finds the same product.', 'Counting the free completions.'),
      N(23, 'Checks whether X\'s own digit repeats the previous one.', 'Then every number keeping X\'s prefix further is bad, so the walk ends.', 'Compares d[i] with prev.', 'Continuing would count numbers with this clash.', 'Stopping a tight path that broke the rule.'),
      N(24, 'Marks X itself as not good.', 'It contains equal neighbouring digits.', 'The flag becomes false.', 'Breaking without a flag would leave X counted by mistake.', 'Recording that the bound fails.'),
      N(25, 'Leaves the digit walk.', 'No longer numbers share a valid prefix with X from here.', 'break ends the position loop.', 'Letting it run would add counts for an invalid prefix.', 'Ending a tight walk early.'),
      N(27, 'Remembers this digit as the previous one.', 'The next position must avoid it.', 'prev takes d[i].', 'Reading d[i − 1] directly works but needs care at i = 0.', 'Carrying state to the next position.'),
      N(29, 'Checks whether X itself survived.', 'The walk only counted numbers strictly below X.', 'Reads the ok flag from the walk.', 'Counting X inside the loop needs a special last step.', 'Including the bound itself.'),
      N(30, 'Counts X itself.', 'X has no equal neighbours.', 'count grows by one.', 'Using f(X + 1) for strictly-below semantics is another convention.', 'Inclusive upper bounds.'),
      N(32, 'Stores f(X) for this bound.', 'Both counts are needed for the difference.', 'Pushes count onto totals.', 'Two variables fb and fa would work too.', 'Collecting prefix counts.'),
      N(34, 'Returns f(b) − f(a − 1).', 'That is the number of good values in [a, b].', 'totals[0] is f(b), totals[1] is f(a − 1).', 'Counting [a, b] directly would need a lower tight bound.', 'Finishing a prefix-difference count.'),
    ],
    complexity: { time: 'O(D)', space: 'O(D)', reason: 'Each bound is walked once over its D digits (at most 19 for 10^18), with a short loop over shorter lengths; the digit list holds D numbers.' },
  },
  teaching: {
    statement: 'Given two whole numbers a ≤ b, count the numbers x with a ≤ x ≤ b whose decimal digits never repeat back to back: no two neighbouring digits are equal. Single-digit numbers, including 0, always count.',
    inputFormat: 'a and b: whole numbers with 0 ≤ a ≤ b.',
    outputFormat: 'One number: how many values in [a, b] have no two equal neighbouring digits.',
    intuition: 'Count good numbers up to X, then subtract. Once a number goes below X at some position, the rest is free except that each digit must differ from the one before it, which leaves 9 choices per position. So the whole count is a short walk over X\'s digits.',
    bruteForce: 'Check every number from a to b digit by digit: O((b − a) · D). Fine for a small range, impossible for a range of size 10^18.',
    optimal: 'Digit counting: f(X) = 1 + Σ 9^k for shorter lengths + the branches below X along its digits (+1 if X itself is good). Answer f(b) − f(a − 1). O(D) time.',
    edgeCases: ['a = 0 → f(a − 1) = f(−1) = 0, and 0 itself counts as good.', 'a = b → the answer is 1 or 0 depending on that one number.', 'A bound such as 1100 whose own prefix already repeats → the walk stops at the clash.', 'Large values: 9^18 and counts near 10^18 need 64-bit integers in typed languages.'],
    mistakes: ['Allowing 0 as the first digit of a same-length number, which recounts shorter numbers.', 'Forgetting to stop the walk when X\'s own digits repeat, which adds numbers with an equal pair.', 'Counting 0 twice (as the empty case and as X itself) when X = 0.'],
    hints: ['Can you count good numbers in [0, X] instead, and use it twice?', 'Once your number is already smaller than X at some position, how many ways are there to finish it?'],
    interview: 'This is the textbook digit-DP shape. Explain f(b) − f(a − 1), then either the memoised (pos, prev, tight, started) recursion or this closed-form walk, which works because the "free" part has 9 choices per digit. Mention 64-bit arithmetic for 10^18.',
  },
  examples: [
    { name: 'Two-digit window', raw: { a: '20', b: '35' }, why: 'Both 22 and 33 are refused; the other 14 numbers count. The digit walk branches below 35 and removes the forbidden 3 after a 3.' },
    { name: 'From zero', raw: { a: '0', b: '12' }, why: 'a = 0 uses the base case f(−1) = 0; 0 to 9 all count, 11 does not, so the answer is 12.' },
    { name: 'Bound with a repeat', raw: { a: '1095', b: '1120' }, why: 'Every four-digit number here starts 10 or 11; those starting 11 all fail, and b = 1120 itself stops the walk at its repeated 1s.' },
    { name: 'Single number', raw: { a: '7', b: '7' }, why: 'a = b and a one-digit number: the answer is 1.' },
  ],
  generate(rand) {
    const top = rand() < 0.5 ? 200 : rand() < 0.5 ? 20000 : 1000000;
    const a = randInt(rand, 0, top);
    const b = Math.min(1000000, a + randInt(rand, 0, rand() < 0.5 ? 10 : 80));
    return { a: S(a), b: S(b) };
  },
});
