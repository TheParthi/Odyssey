import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly a: number;
  readonly b: number;
}

const MAX_SPAN = 100;
const TITLE = 'Count Numbers with Unique Digits II';
const SLUG = 'count-numbers-with-unique-digits-ii';

const header = solveNote(
  'returns how many whole numbers from a to b (both included) have no digit repeated',
  'a and b, the two ends of the range',
  'A plain function is enough: two numbers go in and one count comes out.',
  'Counting questions over a range of numbers where each number is judged by its digits.',
);

const at = (v: Vars, k: string): number => (typeof v[k] === 'number' ? v[k] : -1);

function flags(v: unknown): number[] {
  return Array.isArray(v) ? v.map((x) => (x === true ? 1 : 0)) : [];
}

function draw(v: Vars, input: In): Viz {
  if (Array.isArray(v['seen'])) {
    const d = at(v, 'digit');
    return arrayViz(flags(v['seen']), { marks: d >= 0 ? { digit: d } : {}, highlight: d >= 0 ? [d] : [] });
  }
  if (Array.isArray(v['used'])) {
    const marks: Record<string, number> = {};
    const d = at(v, 'd');
    const top = at(v, 'top');
    if (d >= 0 && d < 10) marks['d'] = d;
    if (top >= 0) marks['top'] = top;
    return arrayViz(flags(v['used']), { marks, highlight: Object.values(marks) });
  }
  const x = at(v, 'x');
  const digits = String(x >= 0 ? x : input.b).split('').map(Number);
  const k = at(v, 'k');
  const shorter = k >= 1 && k < digits.length ? digits.slice(0, k).map((_, j) => j) : [];
  return arrayViz(digits, { marks: {}, highlight: shorter });
}

export const countNumbersWithUniqueDigitsII = problem<In, number>({
  id: SLUG,
  title: TITLE,
  source: restCredit(587, TITLE, [tufPage(SLUG, TITLE), doocs(3032, 'Count Numbers With Unique Digits II'), leetcode(SLUG, 3032, 'Count Numbers With Unique Digits II')]),
  family: 'dp',
  catalogueIds: ['t0587'],
  fields: [
    { name: 'a', label: 'a (from)', hint: 'A whole number from 1 to 1000: the first number of the range.' },
    { name: 'b', label: 'b (to)', hint: `A whole number from a to 1000, at most ${S(MAX_SPAN - 1)} more than a: the last number of the range.` },
  ],
  limits: `1 ≤ a ≤ b ≤ 1000, with at most ${S(MAX_SPAN)} numbers in the range. (The original allows any range up to 1000; a span of ${S(MAX_SPAN)} keeps the one-by-one check under the step budget.)`,
  parse(raw): Parsed<In> {
    const a = intValue(raw['a'], 'a', 1, 1000);
    if (!a.ok) return a;
    const b = intValue(raw['b'], 'b', 1, 1000);
    if (!b.ok) return b;
    if (b.input < a.input) return err('b', `b (${S(b.input)}) must not be smaller than a (${S(a.input)}).`);
    if (b.input - a.input >= MAX_SPAN) return err('b', `The range holds ${S(b.input - a.input + 1)} numbers; keep it to at most ${S(MAX_SPAN)}.`);
    return { ok: true, input: { a: a.input, b: b.input } };
  },
  oracle({ a, b }) {
    let c = 0;
    for (let x = a; x <= b; x++) if (!/(\d).*\1/.test(String(x))) c++;
    return c;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Check every number',
    idea: 'Go through every number from a to b. Peel its digits off the right end one at a time, ticking each in a ten-slot table; a digit that is already ticked means the number repeats a digit.',
    watch: ['x', 'rest', 'digit', 'seen', 'ok', 'count'],
    listing: `function solve({ a, b }) {
  let count = 0;
  let x = a;
  let rest = 0;
  let digit = 0;
  let seen = [];
  let ok = true;
  for (x = a; x <= b; x++) {
    seen = new Array(10).fill(false);
    ok = true;
    rest = x;
    while (rest > 0 && ok) {
      digit = rest % 10;
      if (seen[digit]) {
        ok = false;
      }
      seen[digit] = true;
      rest = Math.floor(rest / 10);
    }
    if (ok) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the count of good numbers at 0.', 'No number has been checked yet.', 'A plain counter that only grows.', 'Collecting the good numbers in a list would also give the count, using more memory.', 'Counting the members of a range that pass a test.'),
      N(3, 'Declares x, the number being checked.', 'Declaring it before the loop lets every step show it.', 'let, reused by the for loop.', 'A let in the for header would hide it between passes.', 'Loop counters that the trace has to watch.'),
      N(4, 'Declares rest, the digits of x not yet looked at.', 'Digits are peeled off rest from the right.', 'A number that shrinks by a factor of ten per digit.', 'Converting x to text and walking its characters works too.', 'Peeling digits with % and division.'),
      N(5, 'Declares digit, the digit just peeled off.', 'The table is looked up and updated with it.', 'A number from 0 to 9.', 'Reading characters would give text digits instead.', 'Peeling digits with % and division.'),
      N(6, 'Declares seen, the table of digits met in the current number.', 'A repeat is a digit whose slot is already ticked.', 'Starts empty; each number gets a fresh table below.', 'A Set of digits does the same job.', 'A presence table for a small fixed alphabet.'),
      N(7, 'Declares ok, whether the current number is still repeat-free.', 'The digit walk stops as soon as a repeat appears.', 'A boolean flag set per number.', 'Breaking out of the loop would skip the step showing why.', 'A flag that ends a scan early.'),
      N(8, 'Visits every number from a to b.', 'Each number in the range must be judged.', 'x runs from a up to b, both included.', 'Counting by formula (the optimal approach) skips this one-by-one walk.', 'The outer loop of a brute-force count.'),
      N(9, 'Clears the digit table for this number.', 'Digits from the previous number must not count against this one.', 'A fresh array of ten false values.', 'Clearing ten slots by hand is the same work.', 'Resetting per-item state.'),
      N(10, 'Assumes the number is good until a repeat shows up.', 'A number is good unless some digit appears twice.', 'Sets the flag to true.', 'Counting repeats instead of flagging needs one more comparison.', 'Optimistic flag, cleared on the first failure.'),
      N(11, 'Copies x into rest so its digits can be peeled.', 'x itself must stay unchanged for the loop.', 'A plain assignment.', 'Peeling x directly would break the for loop.', 'Working on a copy of a loop variable.'),
      N(12, 'Keeps peeling while digits remain and no repeat was found.', 'Once a repeat is seen the answer for this number is settled.', 'rest > 0 means digits remain; ok stops the walk early.', 'Walking all digits regardless gives the same answer with more steps.', 'A scan with an early stop.'),
      N(13, 'Takes the last digit of rest.', 'Each digit is checked against the ones already met.', 'rest % 10 is the remainder after dividing by ten.', 'String(x)[k] reads digits from the left instead.', 'Extracting digits from a number.'),
      N(14, 'Checks whether this digit was already met in this number.', 'A second appearance means the number repeats a digit.', 'Looks up the digit\'s slot in the table.', 'Comparing every pair of digits costs more for long numbers.', 'Duplicate detection with a presence table.'),
      N(15, 'Marks the number as bad.', 'A repeated digit disqualifies it.', 'Clears the flag, which also ends the walk.', 'Returning early is not possible here: other numbers still need checking.', 'Recording a failed test.'),
      N(17, 'Ticks this digit as met.', 'Later digits of the same number are compared against it.', 'Sets the digit\'s slot to true.', 'A bitmask (seen | 1 << digit) would store the same in one number.', 'Updating a presence table.'),
      N(18, 'Drops the last digit from rest.', 'The next pass looks at the next digit to the left.', 'Divides by ten and rounds down.', 'Math.trunc gives the same for positive numbers.', 'Peeling digits with % and division.'),
      N(20, 'Checks whether the number got through without a repeat.', 'Only repeat-free numbers are counted.', 'Reads the ok flag left by the walk.', 'Adding Number(ok) to count would skip the branch.', 'Counting items that passed a test.'),
      N(21, 'Counts this number.', 'It has no repeated digit.', 'count grows by one.', 'Pushing x to a list would let the numbers be shown too.', 'Counting items that passed a test.'),
      N(24, 'Returns how many numbers had no repeated digit.', 'Every number in the range has been judged.', 'Returns the counter.', 'Returning the list of numbers would answer a different question.', 'The end of a brute-force count.'),
    ],
    complexity: { time: 'O((b - a + 1)·D)', space: 'O(1)', reason: 'Each of the b - a + 1 numbers is walked digit by digit, D digits at most; the digit table has a fixed ten slots.' },
  },
  optimal: {
    name: 'Count up to a bound, digit by digit',
    idea: 'Let upTo(x) count the repeat-free numbers from 1 to x; the answer is upTo(b) - upTo(a - 1). Numbers shorter than x are counted by a product formula. For numbers as long as x, walk x\'s digits from the left: at each position, every smaller unused digit opens a block of numbers whose remaining places can be filled in perm(free digits, places left) ways.',
    watch: ['x', 'k', 'i', 'top', 'd', 'used', 'total', 'p', 't', 'high', 'low'],
    listing: `function solve({ a, b }) {
  let high = 0;
  let low = 0;
  function perm(n, r) {
    let p = 1;
    let t = 0;
    for (t = 0; t < r; t++) {
      p *= n - t;
    }
    return p;
  }
  function upTo(x) {
    const s = String(x);
    const len = s.length;
    let total = 0;
    let k = 1;
    let i = 0;
    let d = 0;
    let top = 0;
    for (k = 1; k < len; k++) {
      total += 9 * perm(9, k - 1);
    }
    const used = new Array(10).fill(false);
    for (i = 0; i < len; i++) {
      top = Number(s[i]);
      for (d = i === 0 ? 1 : 0; d < top; d++) {
        if (!used[d]) {
          total += perm(9 - i, len - i - 1);
        }
      }
      if (used[top]) {
        return total;
      }
      used[top] = true;
    }
    return total + 1;
  }
  high = upTo(b);
  low = a > 1 ? upTo(a - 1) : 0;
  return high - low;
}`,
    notes: [
      header,
      N(2, 'Declares high, the count of repeat-free numbers from 1 to b.', 'Declaring it up front keeps it readable while upTo runs.', 'let, starting at 0 until the call below fills it.', 'A const at the call site works too but cannot be shown during the call.', 'Naming results before computing them.'),
      N(3, 'Declares low, the count of repeat-free numbers below a.', 'It is subtracted from high at the end.', 'let, starting at 0, which is already right when a is 1.', 'Same choice as high.', 'Naming results before computing them.'),
      N(4, 'Defines perm(n, r): ways to fill r places in order from n different digits, no digit twice.', 'Once a prefix is fixed, the rest of a repeat-free number is an ordered pick of distinct unused digits.', 'n · (n - 1) · … for r factors.', 'A precomputed factorial table works too; r is at most 3 here.', 'Counting arrangements without repetition.'),
      N(5, 'Starts the product at 1.', 'Filling zero places can be done in exactly one way.', 'The empty product is 1.', 'Starting at 0 would make every product 0.', 'Accumulating a product.'),
      N(6, 'Declares t, the factor being multiplied in.', 'Declaring it before the loop lets the trace show it.', 'let, reused by the loop.', 'A let in the for header hides it from the picture.', 'Loop counters that the trace has to watch.'),
      N(7, 'Multiplies r factors, one per place to fill.', 'Each place has one fewer digit left to choose from than the one before.', 't runs from 0 to r - 1.', 'A recursive version would read the same but costs calls.', 'A falling product.'),
      N(8, 'Multiplies in the choices for the next place.', 'n - t digits are still free for this place.', 'p is multiplied by n - t.', 'Nothing simpler computes a falling product.', 'A falling product.'),
      N(10, 'Returns the number of ordered picks.', 'The caller adds this many numbers at once.', 'Returns the finished product p.', 'Returning the picks themselves would defeat the counting.', 'Returning a computed count.'),
      N(12, 'Defines upTo(x): how many numbers from 1 to x have no repeated digit.', 'A range count is the difference of two prefix counts.', 'Counts shorter numbers by formula, then numbers as long as x digit by digit.', 'A digit DP over (position, used digits, tight) is the general form of the same idea.', 'Counting below a bound: the heart of digit DP.'),
      N(13, 'Writes x as text to read its digits from the left.', 'The count goes position by position starting at the most significant digit.', 'String(x) gives the decimal digits.', 'Peeling with % gives digits from the right, the wrong end.', 'Reading a bound\'s digits for digit counting.'),
      N(14, 'Stores the number of digits of x.', 'Numbers with fewer digits are all below x; the rest are counted per position.', 'The length of the text.', 'Math.floor(Math.log10(x)) + 1 is the same but less clear.', 'Splitting a count by number length.'),
      N(15, 'Starts the running total at 0.', 'Blocks of numbers are added to it as they are found.', 'A plain number set to 0 before any block.', 'Separate totals per length would only be summed at the end.', 'Accumulating a count.'),
      N(16, 'Declares k, the length of the shorter numbers being counted.', 'Declaring it before the loop lets the trace show it.', 'let, reused by the loop.', 'A let in the for header hides it from the picture.', 'Loop counters that the trace has to watch.'),
      N(17, 'Declares i, the digit position of x being matched.', 'Declaring it before the loop lets the trace show it.', 'let, reused by the loop.', 'Same choice as k.', 'Loop counters that the trace has to watch.'),
      N(18, 'Declares d, a candidate digit smaller than x\'s digit.', 'Each such digit opens a whole block of smaller numbers.', 'let, reused by the inner loop.', 'Same choice as k.', 'Loop counters that the trace has to watch.'),
      N(19, 'Declares top, x\'s own digit at position i.', 'Digits below it give smaller numbers; the digit itself continues the walk.', 'let, set at each position.', 'Reading s[i] each time is the same, only noisier.', 'Naming the bound\'s current digit.'),
      N(20, 'Goes through every length shorter than x.', 'Every repeat-free number with fewer digits than x is below x.', 'k runs from 1 to len - 1.', 'Adding these via the digit walk would need leading-zero handling.', 'Counting full blocks of shorter numbers.'),
      N(21, 'Adds the repeat-free numbers with exactly k digits.', 'The first digit has 9 choices (not 0); the other k - 1 places pick from the 9 digits left.', '9 · perm(9, k - 1).', 'Brute-counting each length repeats work the formula already did.', 'Closed-form counts of distinct-digit numbers.'),
      N(23, 'Creates the table of digits already used by x\'s prefix.', 'A candidate digit that the prefix already holds would repeat.', 'Ten false slots.', 'A bitmask is the compact version used in digit DP.', 'Tracking used digits during digit counting.'),
      N(24, 'Walks x\'s digits from the left.', 'At each position, numbers that match x so far and then go lower are all below x.', 'i runs from 0 to len - 1.', 'Walking right to left would not keep the "matches so far" property.', 'The tight walk of digit DP.'),
      N(25, 'Reads x\'s digit at position i.', 'Candidates for this place are the digits below it.', 'Number turns the character into a digit.', 'Subtracting the code of "0" works too.', 'Reading the bound\'s current digit.'),
      N(26, 'Tries each smaller digit for this place.', 'Each one gives a block of numbers below x.', 'Starts at 1 in the first place (no leading zero), at 0 elsewhere.', 'Starting at 0 everywhere would count numbers with a leading zero as full-length ones.', 'Enumerating branches below the bound.'),
      N(27, 'Checks that this digit is not already in the prefix.', 'Using it again would repeat a digit.', 'Looks up the used table.', 'Skipping the check would count numbers with repeats.', 'Pruning branches that break the rule.'),
      N(28, 'Adds every way to fill the places after this one.', 'With i + 1 digits fixed, 9 - i digits are free for the len - i - 1 places left.', 'perm(9 - i, len - i - 1).', 'Recursing into each block would list the numbers one by one.', 'Counting a whole block in one step.'),
      N(31, 'Checks whether x\'s own digit repeats its prefix.', 'Then no number continuing this prefix is repeat-free, including x itself.', 'Looks up the used table.', 'Continuing would count numbers that already repeat a digit.', 'Stopping the tight walk when the bound breaks the rule.'),
      N(32, 'Returns the blocks counted so far.', 'Nothing more that is repeat-free and below or equal to x remains.', 'Returns total without the +1 for x.', 'Breaking and then adding a flag at the end does the same.', 'Early exit from the tight walk.'),
      N(34, 'Marks x\'s digit as used and moves on to the next place.', 'The prefix now matches x one digit further.', 'Sets the slot to true.', 'Forgetting it lets later places reuse the digit.', 'Extending the tight prefix.'),
      N(36, 'Adds x itself and returns the count.', 'The walk reached the end without a repeat, so x is repeat-free too.', 'Adds one to total for x itself.', 'Leaving out the +1 would count only numbers strictly below x.', 'Including the bound in a prefix count.'),
      N(38, 'Counts repeat-free numbers from 1 to b.', 'This is the larger prefix count.', 'Calls upTo(b) and stores the result.', 'Counting a to b directly would need two bounds in one walk.', 'Range count = prefix(b) - prefix(a - 1).'),
      N(39, 'Counts repeat-free numbers from 1 to a - 1, or 0 when a is 1.', 'Those are below the range and must be taken away.', 'A conditional skips the call when nothing lies below a.', 'upTo(0) would count 0 itself as a number, which is wrong here.', 'Range count = prefix(b) - prefix(a - 1).'),
      N(40, 'Returns the count inside the range.', 'The difference of the two prefix counts is exactly a to b.', 'Subtracts low from high.', 'Nothing simpler combines the two counts.', 'Turning prefix counts into a range count.'),
    ],
    complexity: { time: 'O(D·10·D)', space: 'O(1)', reason: 'For each of the D digit positions of the bound, up to ten candidate digits each cost a product of at most D factors; the used table has ten slots.' },
  },
  teaching: {
    statement: 'Given two whole numbers a and b with a not larger than b, count the numbers from a to b, both ends included, in which no digit appears more than once. For example 405 counts, but 343 does not.',
    inputFormat: 'a: a whole number from 1 to 1000. b: a whole number from a to 1000.',
    outputFormat: 'One whole number: how many numbers in the range have all their digits different.',
    intuition: 'Checking each number is easy for a small range. To count without listing, count repeat-free numbers up to a bound: shorter numbers by a product formula, then same-length numbers by walking the bound\'s digits and counting, for each smaller unused digit, how many ways the remaining places can be filled.',
    bruteForce: 'Check every number in the range, ticking digits in a ten-slot table: O((b - a + 1) · D).',
    optimal: 'upTo(b) - upTo(a - 1), where upTo walks the bound\'s digits and adds perm(free digits, places left) for each smaller unused digit: O(D²·10), independent of the range size.',
    edgeCases: ['a = b → the answer is 1 or 0 depending on that single number.', 'A range where every number repeats a digit (like 990 to 1000) → 0.', 'a = 1 → nothing lies below the range, so no prefix count is subtracted.', 'One-digit numbers never repeat a digit.'],
    mistakes: ['Subtracting upTo(a) instead of upTo(a - 1), which drops a itself.', 'Letting the first digit be 0 in the same-length walk, which double-counts shorter numbers.', 'Forgetting to stop when the bound itself repeats a digit, and so counting numbers that repeat it.'],
    hints: ['Can you count the repeat-free numbers with exactly 3 digits without listing them?', 'If you could count repeat-free numbers from 1 to x, how would you get the count from a to b?'],
    interview: 'For the stated limits the brute force is fine and should be said first. The follow-up is "what if b is up to 10^18?": then the prefix-count idea, written as a digit DP over (position, used-digit mask, tight), is expected.',
  },
  examples: [
    { name: 'From 1 to 30', raw: { a: '1', b: '30' }, why: 'Only 11 and 22 repeat a digit, so the answer is 28; nothing is subtracted because a = 1.' },
    { name: 'Across a power of ten', raw: { a: '95', b: '125' }, why: 'The range crosses from two digits to three: 95–98, 102–109 and 120, 123–125 make 16.' },
    { name: 'No number qualifies', raw: { a: '990', b: '1000' }, why: 'Every number repeats a 9 or a 0, so the answer is 0; the bound 1000 itself stops the digit walk early.' },
    { name: 'A single number', raw: { a: '7', b: '7' }, why: 'a = b: one one-digit number, which cannot repeat a digit, so 1.' },
  ],
  generate(rand) {
    const a = rand() < 0.2 ? randInt(rand, 1, 20) : randInt(rand, 1, 1000);
    const b = a + randInt(rand, 0, Math.min(MAX_SPAN - 1, 1000 - a));
    return { a: S(a), b: S(b) };
  },
});
