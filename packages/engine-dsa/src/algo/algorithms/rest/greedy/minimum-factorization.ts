import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly num: number;
}

const MAX_NUM = 90;

const header = solveNote(
  'returns the smallest positive whole number whose digits multiply to num, or 0 if there is none or it does not fit in a signed 32-bit integer',
  'num, the product the digits must make',
  'A plain function is enough: one number in, one number out.',
  'Rebuilding a number from a product of its digits, a classic exercise in greedy factor splitting.',
);

const digitsOf = (v: unknown): number[] => {
  if (typeof v === 'string') return [...v].map(Number);
  if (typeof v === 'number' && v > 0) return [...String(v)].map(Number);
  return [];
};

export const minimumFactorization = problem<In, number>({
  id: 'minimum-factorization',
  title: 'Minimum Factorization',
  source: restCredit(487, 'Minimum Factorization', [
    tufPage('minimum-factorization', 'Minimum Factorization'),
    doocs(625, 'Minimum Factorization'),
    leetcode('minimum-factorization', 625, 'Minimum Factorization'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0487'],
  fields: [{ name: 'num', label: 'Product num', hint: `A whole number from 1 to ${S(MAX_NUM)}.` }],
  limits: `num from 1 to ${S(MAX_NUM)}. (The original allows num up to 2^31 - 1; ninety keeps the every-split search inside the step budget. The 32-bit check stays in both listings.)`,
  parse(raw): Parsed<In> {
    const v = intValue(raw['num'], 'num', 1, MAX_NUM);
    if (!v.ok) return v;
    return { ok: true, input: { num: v.input } };
  },
  oracle({ num }) {
    for (let x = 1; x < 10_000; x++) {
      let p = 1;
      for (const ch of String(x)) p *= Number(ch);
      if (p === num) return x;
    }
    return 0;
  },
  format: (o) => S(o),
  pic(v) {
    const shown = v['x'] !== undefined && v['x'] !== 0 ? v['x'] : v['best'] !== undefined && v['best'] !== null ? v['best'] : v['ans'];
    const digits = digitsOf(shown);
    const marks: Record<string, number> = {};
    if (typeof v['d'] === 'number') marks[`d = ${S(v['d'])}`] = 0;
    return arrayViz(digits, { marks: digits.length > 0 ? marks : {}, highlight: [] });
  },
  brute: {
    name: 'Try every way to split num into digits',
    idea: 'Peel off any digit 2..9 that divides what is left, and solve the rest the same way; every order of every split is tried. Among all the digit strings that multiply to num, keep the shortest, and among equal lengths the smallest. Correct but the number of splits grows fast.',
    watch: ['rest', 'd', 'tail', 'cand', 'best', 's', 'x'],
    listing: `function solve({ num }) {
  if (num < 10) return num;
  function smallest(rest) {
    if (rest === 1) return '';
    let best = null;
    let tail = null;
    let cand = '';
    for (let d = 2; d <= 9; d++) {
      if (rest % d !== 0) continue;
      tail = smallest(rest / d);
      if (tail === null) continue;
      cand = String(d) + tail;
      if (best === null || cand.length < best.length || (cand.length === best.length && cand < best)) best = cand;
    }
    return best;
  }
  const s = smallest(num);
  if (s === null) return 0;
  const x = Number(s);
  return x > 2147483647 ? 0 : x;
}`,
    notes: [
      header,
      N(2, 'Returns num itself when it is a single digit.', 'A one-digit number is its own digit product, and no positive number smaller than it has that product.', 'Covers 1 to 9; 1 gives 1.', 'Letting the search handle 1 would return an empty string, which is not a number.', 'Handling the trivial range before a search.'),
      N(3, 'Declares smallest, which finds the best digit string for a remaining product, rest.', 'The same question repeats on smaller products after each digit is peeled off.', 'Returns a string of digits, or null if rest cannot be made from digits.', 'Working with numbers instead of strings makes length comparison awkward.', 'The recursive step of an exhaustive split search.'),
      N(4, 'Returns an empty string when nothing is left to make.', 'A product of 1 needs no more digits.', 'The empty string joins cleanly onto the digit chosen by the caller.', 'Returning "1" would add a useless digit 1 to every answer.', 'The base case of the split search.'),
      N(5, 'Starts best, the best string found for rest, as null.', 'null means no split of rest has worked yet.', 'Any real string replaces it.', 'Infinity would work for numbers but not for strings.', 'A running minimum with a "none yet" marker.'),
      N(6, 'Declares tail, the best string for what remains after one digit.', 'Declaring it before the loop keeps it visible in every step.', 'Set by the recursive call on each pass.', 'A const inside the loop would hide it outside each pass.', 'Holding a sub-answer.'),
      N(7, 'Declares cand, the candidate string for this choice of digit.', 'Each digit choice produces one candidate to compare.', 'Set as d followed by tail.', 'Comparing without storing it would repeat the join.', 'Holding a candidate before judging it.'),
      N(8, 'Tries every digit d from 2 to 9 as the first digit.', 'Any of them could start the best string; the search checks them all.', 'Digits 0 and 1 are left out: 0 kills the product and 1 only makes the number longer.', 'Trying 9 first would find good answers sooner but still has to try all.', 'Branching over choices in an exhaustive search.'),
      N(9, 'Skips d if it does not divide rest.', 'A digit that does not divide the product cannot be part of it.', 'The remainder test rest % d.', 'Allowing it would lead to fractions.', 'Pruning impossible branches.'),
      N(10, 'Finds the best string for rest / d, tail.', 'After using d, the other digits must multiply to rest / d.', 'A recursive call on the smaller product.', 'Remembering answers per product (memo) would avoid repeats; the brute force does not.', 'Solving the smaller copy of the problem.'),
      N(11, 'Skips d if the remainder cannot be built from digits.', 'For example a remaining 11 has no digit split, so this branch is dead.', 'tail is null exactly in that case.', 'Joining null into a string would give "dnull".', 'Discarding a failed branch.'),
      N(12, 'Builds the candidate string cand: d followed by tail.', 'This is the best string that starts with digit d.', 'String concatenation.', 'Numbers would need d * 10^len(tail) + tail.', 'Combining a choice with its sub-answer.'),
      N(13, 'Keeps cand if it is the first or smaller than best.', 'Fewer digits always means a smaller number; with equal length, the text order is the number order.', 'Length first, then a string comparison of equal-length digit strings.', 'Comparing as numbers is fine here but fails past 2^53 on long strings.', 'Updating a running minimum.'),
      N(15, 'Returns the best string for rest, or null.', 'Every first digit has been tried.', 'null when no digit split rest.', 'Throwing for "no answer" would need try/catch in every caller.', 'Finishing one level of the search.'),
      N(17, 'Runs the search for the whole of num, s.', 'This is the smallest digit string with product num, if one exists.', 'A single call to smallest.', 'Nothing else needed to start it.', 'Launching a recursive search.'),
      N(18, 'Returns 0 when no digit split exists.', 'num has a prime factor above 7, so no digits multiply to it.', 's is null in that case.', 'Returning -1 is a common slip; the problem asks for 0.', 'Reporting "no answer".'),
      N(19, 'Turns the digit string into a number, x.', 'The answer is a number, not text.', 'Number parses the digits.', 'parseInt does the same.', 'Converting the final result.'),
      N(20, 'Returns x, or 0 if it does not fit in a signed 32-bit integer.', 'The problem asks for 0 when the answer is larger than 2147483647.', 'One comparison against 2^31 - 1.', 'Forgetting this passes small tests but fails large products.', 'Enforcing an output range.'),
    ],
    complexity: { time: 'O(8^p), p = number of prime factors of num', space: 'O(log num)', reason: 'Every ordering of every digit split is explored, and the number of splits grows exponentially with the count of prime factors: each call tries at most 8 digits (2 to 9) and a path is at most p digits long, so 8^p bounds it. The recursion is at most log2(num) calls deep, each holding a short string.' },
  },
  optimal: {
    name: 'Divide by the largest digits first',
    idea: 'Fewer digits make a smaller number, and big digits soak up more of the product each, so divide num by 9 as often as possible, then 8, and so on down to 2. Write the digits found from the right end leftward, so the largest sit last and the digits read in rising order. Anything left over above 1 means a prime factor above 7: no answer.',
    watch: ['d', 'rest', 'ans', 'place'],
    listing: `function solve({ num }) {
  if (num < 10) return num;
  let rest = num;
  let ans = 0;
  let place = 1;
  for (let d = 9; d >= 2; d--) {
    while (rest % d === 0) {
      rest = rest / d;
      ans = ans + d * place;
      place = place * 10;
    }
  }
  if (rest !== 1) return 0;
  return ans > 2147483647 ? 0 : ans;
}`,
    notes: [
      header,
      N(2, 'Returns num itself when it is a single digit.', 'A one-digit number is its own digit product and nothing smaller has that product.', 'Covers 1 to 9; 1 gives 1.', 'Without it, num = 1 would fall through and return 0.', 'Handling the trivial range up front.'),
      N(3, 'Copies num into rest, the product still to be made.', 'rest shrinks as digits are taken out of it.', 'A working copy; num itself is left alone.', 'Changing num directly works but hides the original.', 'Reducing a quantity step by step.'),
      N(4, 'Starts the answer ans at 0.', 'Digits are added to it one place value at a time.', 'Numeric building avoids string parsing at the end.', 'A digit list joined at the end is just as good.', 'Building a number from digits.'),
      N(5, 'Starts place at 1, the units position.', 'The first digit found is the largest, which belongs at the right end.', 'place is multiplied by 10 after each digit.', 'Building left to right would need the digits reversed later.', 'Writing digits from the least significant end.'),
      N(6, 'Tries digits from 9 down to 2, d.', 'A larger digit uses up more of the product in one go, so it leaves fewer digits overall.', 'Counts down so 9 comes first.', 'Going upward from 2 would split 8 into 2·2·2, three digits instead of one.', 'Greedy choice: biggest piece first.'),
      N(7, 'Keeps dividing while d still divides rest.', 'A digit can be used many times, for example 81 = 9 · 9.', 'The remainder test runs before every division.', 'An if would only take d once and miss repeats.', 'Taking a factor out completely.'),
      N(8, 'Divides rest by d.', 'd is now one of the digits, so the rest must make rest / d.', 'Exact division, since the remainder was 0.', 'Math.floor is not needed for an exact quotient.', 'Removing a factor.'),
      N(9, 'Writes d into ans at the current place.', 'Each new digit is smaller or equal to the ones already placed, and goes to their left.', 'Adds d times place.', 'String prepend does the same and avoids the multiply.', 'Placing a digit by place value.'),
      N(10, 'Moves place one position to the left.', 'The next digit belongs in the next higher position.', 'Multiplies place by 10.', 'Counting digits and using 10 ** k is the same thing.', 'Advancing a place value.'),
      N(13, 'Returns 0 if something other than digits is left.', 'A leftover above 1 holds a prime factor larger than 7, which no digit can supply.', 'rest is 1 exactly when every factor was absorbed.', 'Returning ans here would give a wrong number with a missing factor.', 'Detecting an impossible input.'),
      N(14, 'Returns ans, or 0 if it does not fit in a signed 32-bit integer.', 'The problem asks for 0 when the answer is larger than 2147483647.', 'One comparison against 2^31 - 1.', 'In languages with 32-bit ints, the check must happen before the overflow, using a 64-bit variable.', 'Enforcing an output range.'),
    ],
    complexity: { time: 'O(log num)', space: 'O(1)', reason: 'Each division at least halves rest, so there are at most log2(num) divisions, plus eight digit checks. Only a few numbers are kept.' },
  },
  teaching: {
    statement: 'Given a positive whole number num, find the smallest positive whole number whose digits, multiplied together, equal num. If no such number exists, or the smallest one is larger than 2147483647 (it does not fit in a signed 32-bit integer), return 0.',
    inputFormat: 'num: a whole number from 1 to 2^31 - 1.',
    outputFormat: 'One whole number: the smallest number with digit product num, or 0 if there is none or it is too large.',
    intuition: 'A smaller number has fewer digits, and for equal length its digits read in rising order. Big digits cover more of the product each, so splitting with 9 first, then 8, down to 2, gives the fewest digits; laying them out from smallest to largest gives the smallest number.',
    bruteForce: 'Try every way to peel digits 2..9 off num (every order of every split), recursively, and keep the shortest and then smallest digit string. Correct, but the number of splits explodes with the number of prime factors.',
    optimal: 'Divide by 9, 8, ..., 2 as many times as each goes in, writing the digits from right to left. A leftover above 1 means no answer; finally check the 32-bit limit. O(log num) time, O(1) space.',
    edgeCases: ['num = 1 → 1, since 1 is its own digit product.', 'num from 2 to 9 → num itself.', 'num with a prime factor above 7 (for example 11 or 26) → 0.', 'Near the 32-bit limit the answer can have ten or more digits: build it in a 64-bit value before comparing with 2147483647.'],
    mistakes: ['Dividing by small digits first, which turns 8 into 2 · 2 · 2 and makes the answer longer.', 'Returning 0 for num = 1.', 'Building the answer in a 32-bit int so it overflows before the limit check.'],
    hints: ['Would you rather have one digit 8 or three digits 2, 2, 2?', 'Once you know which digits to use, in what order should you write them?'],
    interview: 'Clarify the num = 1 case and the 32-bit rule. Explain why fewest digits wins, then the greedy 9-to-2 division; point out that the answer must be built in a wider type in Java or C++ before the limit check.',
  },
  examples: [
    { name: 'Repeated large digit', raw: { num: '72' }, why: '72 = 9 · 8: greedy takes 9 then 8, giving 89; the search also finds 3 · 3 · 8, 2 · 4 · 9 and more, all longer.' },
    { name: 'No digit split', raw: { num: '26' }, why: '26 = 2 · 13 and 13 is not a digit, so the answer is 0.' },
    { name: 'Single digit', raw: { num: '7' }, why: 'num below 10 is its own answer.' },
    { name: 'Smallest input', raw: { num: '1' }, why: 'num = 1 returns 1, not 0.' },
    { name: 'Several digits', raw: { num: '90' }, why: '90 = 9 · 5 · 2 and the digits read in rising order: 259.' },
  ],
  generate(rand) {
    const r = rand();
    if (r < 0.15) return { num: S(randInt(rand, 1, 9)) };
    if (r < 0.6) {
      let v = 1;
      const steps = randInt(rand, 1, 4);
      for (let k = 0; k < steps; k++) {
        const f = [2, 3, 5, 7][randInt(rand, 0, 3)] ?? 2;
        if (v * f <= MAX_NUM) v *= f;
      }
      return { num: S(v) };
    }
    return { num: S(randInt(rand, 1, MAX_NUM)) };
  },
});
