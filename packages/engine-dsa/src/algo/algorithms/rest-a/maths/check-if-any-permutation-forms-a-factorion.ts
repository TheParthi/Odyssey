import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
}

const TITLE = 'Check if Any Permutation Forms a Factorion';
const MAX_N = 9999;

const header = solveNote(
  'returns true when some valid reordering of the digits of n equals the sum of the factorials of its digits',
  'n',
  'A plain function is enough: the answer is one true or false built from local values.',
  'Digit puzzles where a property depends only on which digits appear, not on their order.',
);

/** The digits of n (or of the factorial sum, once it is known), with the used ones lit. */
function picture(v: Vars, input: In): Viz {
  if (typeof v['got'] === 'string' && typeof v['sum'] === 'number') return arrayViz(String(v['sum']).split('').map(Number), { highlight: [] });
  const digits = String(input.n).split('').map(Number);
  const used = Array.isArray(v['used']) ? (v['used'] as boolean[]) : [];
  const highlight = used.flatMap((u, k) => (u ? [k] : []));
  const marks: Record<string, number> = {};
  if (typeof v['i'] === 'number' && v['i'] < digits.length) marks['i'] = v['i'];
  return arrayViz(digits, { marks, highlight });
}

export const checkIfAnyPermutationFormsAFactorion = problem<In, boolean>({
  id: 'check-if-any-permutation-forms-a-factorion',
  title: TITLE,
  source: restCredit(1315, TITLE, [tufPage('check-if-any-permutation-forms-a-factorion', TITLE)]),
  family: 'math',
  catalogueIds: ['t1315'],
  fields: [{ name: 'n', label: 'n', hint: `A whole number from 1 to ${S(MAX_N)}.` }],
  limits: `1 ≤ n ≤ ${S(MAX_N)}. (The original allows n up to 10^9; four digits keep the try-every-ordering version short enough to step through.)`,
  parse(raw): Parsed<In> {
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { n: n.input } };
  },
  oracle({ n }) {
    const counts = (x: number): string => {
      const c: number[] = Array.from({ length: 10 }, (): number => 0);
      for (const ch of String(x)) c[Number(ch)] = (c[Number(ch)] ?? 0) + 1;
      return c.join(',');
    };
    const known = [1, 2, 145, 40585];
    return known.some((f) => counts(f) === counts(n));
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: (v, input) => picture(v, input),
  brute: {
    name: 'Build every ordering of the digits',
    idea: 'Place the digits one position at a time, never starting with 0, carrying both the number built so far and the sum of the factorials of its digits. When every digit is placed, compare the two. With d digits that is up to d! orderings.',
    watch: ['digits', 'used', 'fact', 'found', 'value', 'size', 'sum', 'i'],
    listing: `function solve({ n }) {
  const digits = String(n).split('').map(Number);
  const used = digits.map(() => false);
  const fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  let found = false;
  function build(value, size, sum) {
    if (size === digits.length) {
      if (sum === value) {
        found = true;
      }
      return;
    }
    for (let i = 0; i < digits.length; i++) {
      if (used[i] || (size === 0 && digits[i] === 0)) {
        continue;
      }
      used[i] = true;
      build(value * 10 + digits[i], size + 1, sum + fact[digits[i]]);
      used[i] = false;
    }
  }
  build(0, 0, 0);
  return found;
}`,
    notes: [
      header,
      N(2, 'Splits n into its digits, most significant first.', 'The orderings are built from these digits, each used exactly once.', 'String(n) gives the text, split separates characters, Number turns each back into a digit.', 'Repeated % 10 and / 10 would give the digits in reverse order.', 'Working on the digits of a number.'),
      N(3, 'Marks every digit position as not yet used.', 'Each position of the original number may be placed only once per ordering.', 'One false per digit, in the same order as digits.', 'Removing digits from a copied array would cost more per step.', 'Permutation search with a used-flag array.'),
      N(4, 'Stores the factorials of 0 to 9.', 'Every digit is one of these ten, so a lookup is cheaper than multiplying each time.', 'fact[d] is d!, for example fact[5] = 120.', 'Computing d! on demand repeats the same products many times.', 'Precomputing a small table of values used again and again.'),
      N(5, 'Starts with no factorion found.', 'The search only flips this to true when an ordering works.', 'A plain boolean flag.', 'Throwing or returning out of the recursion would stop sooner but is harder to follow.', 'Recording a yes or no from a recursive search.'),
      N(6, 'Places the next digit; value and sum describe the digits placed so far.', 'Each call extends one partial ordering by one position.', 'value is the number built so far, size how many digits it has, sum the total of their factorials.', 'Building strings and converting at the end works too, but adds a conversion per ordering.', 'Recursive generation of permutations.'),
      N(7, 'Checks whether every digit has been placed.', 'A full ordering is ready to be tested.', 'size equals the number of digits only at a leaf of the search.', 'Testing partial orderings would compare numbers of the wrong length.', 'The base case of a permutation search.'),
      N(8, 'Compares the factorial sum with the number itself.', 'That equality is exactly what makes a number a factorion.', 'sum was built alongside value, digit by digit.', 'Recomputing the sum from value at the leaf repeats work done on the way down.', 'Testing a finished candidate.'),
      N(9, 'Records that a factorion was found.', 'One working ordering is enough for the answer true.', 'Sets the shared flag that solve returns at the end.', 'Counting the factorions would answer how many, which was not asked.', 'Turning a search hit into a yes.'),
      N(11, 'Goes back to try a different digit at the previous position.', 'This ordering is finished, found or not.', 'A bare return ends this call; the caller continues its loop.', 'Returning a boolean would let the caller stop early, at the cost of more checks.', 'Backtracking from a leaf.'),
      N(13, 'Tries each digit position for the next place.', 'Any unused digit could come next in some ordering.', 'i walks every index of digits.', 'Looping over distinct digits would avoid repeated orderings for repeated digits.', 'The choice loop of a permutation search.'),
      N(14, 'Skips digits already placed, and a 0 in the first place.', 'Each digit is used once, and a leading zero makes an invalid ordering.', 'used[i] catches repeats; size === 0 with a 0 digit catches a leading zero.', 'Filtering leading zeros at the leaf would generate many orderings only to drop them.', 'Pruning illegal choices before recursing.'),
      N(15, 'Moves on to the next digit position.', 'This choice is not allowed here.', 'continue jumps to the next pass of the for loop.', 'Wrapping the rest of the body in an else would nest the code deeper.', 'Skipping a candidate inside a loop.'),
      N(17, 'Marks digit i as placed.', 'Deeper calls must not use the same digit again.', 'Sets the flag before recursing.', 'Passing a new array of remaining digits would copy on every call.', 'Choose step of choose, explore, unchoose.'),
      N(18, 'Recurses with digit i appended.', 'Explores every ordering that starts with the digits placed so far plus this one.', 'value * 10 + digit appends it; sum grows by that digit\'s factorial.', 'Keeping value as text would need conversion before comparing.', 'Explore step of backtracking.'),
      N(19, 'Frees digit i again.', 'Other orderings may place this digit in a later position.', 'Clears the flag after the recursive call returns.', 'Forgetting this would make every later branch see the digit as used.', 'Unchoose step of backtracking.'),
      N(22, 'Starts the search with nothing placed.', 'The empty ordering is the root of the search tree.', 'value 0, size 0 and sum 0 describe no digits.', 'Starting from each possible first digit would duplicate the loop.', 'Launching a recursive search.'),
      N(23, 'Returns whether any ordering was a factorion.', 'The search has tried every valid ordering.', 'found is true if some leaf matched.', 'Returning the matching number would need it stored at the leaf.', 'Answering after an exhaustive search.'),
    ],
    complexity: { time: 'O(d! · d)', space: 'O(d)', reason: 'Up to d! orderings of d digits are built, each over d levels; the flags and the recursion take O(d) memory.' },
  },
  optimal: {
    name: 'The factorial sum ignores order',
    idea: 'Every ordering uses the same digits, so every ordering has the same factorial sum. Compute that one sum and check whether its digits are a rearrangement of the digits of n; it never starts with 0, so it is a valid ordering.',
    watch: ['fact', 'text', 'sum', 'ch', 'want', 'got'],
    listing: `function solve({ n }) {
  const fact = [1, 1, 2, 6, 24, 120, 720, 5040, 40320, 362880];
  const text = String(n);
  let sum = 0;
  for (const ch of text) {
    sum += fact[Number(ch)];
  }
  const want = text.split('').sort().join('');
  const got = String(sum).split('').sort().join('');
  return want === got;
}`,
    notes: [
      header,
      N(2, 'Stores the factorials of 0 to 9.', 'Each digit contributes its factorial to the sum.', 'fact[d] is d!, for example fact[4] = 24.', 'Multiplying out d! for every digit repeats work.', 'Lookup tables for small fixed ranges.'),
      N(3, 'Turns n into text.', 'The digits are read as characters, and the text is sorted later.', 'String(n) gives the decimal digits.', 'Peeling digits with % 10 gives the same digits in reverse order.', 'Working on the digits of a number.'),
      N(4, 'Starts the factorial sum at zero.', 'The sum is built one digit at a time.', 'A running total.', 'A reduce call would do it in one line but hide the steps.', 'Summing a value over a collection.'),
      N(5, 'Visits each digit character of n.', 'Every digit adds its factorial, whatever its position.', 'for...of walks the characters of the text.', 'An index loop works too but the position is never needed.', 'Iterating over the characters of a string.'),
      N(6, 'Adds this digit\'s factorial to the sum.', 'The sum is the same for every ordering, so one pass covers them all.', 'Number(ch) gives the digit, fact gives its factorial.', 'Recomputing this per ordering is what the brute force does.', 'Accumulating a total.'),
      N(8, 'Sorts the digits of n into a signature.', 'Two numbers are orderings of each other exactly when their sorted digits match.', 'split, sort, join gives the digits in ascending character order.', 'A count of each digit 0 to 9 would be the O(d) signature.', 'Comparing two multisets of characters.'),
      N(9, 'Sorts the digits of the factorial sum the same way.', 'If the sum is an ordering of n, it is the factorion being asked about.', 'Same split, sort, join on the sum\'s text.', 'Generating orderings and comparing each with the sum is far slower.', 'Building a matching signature for the other side.'),
      N(10, 'Returns whether the two signatures match.', 'Matching digits mean the sum itself is a valid ordering of n that equals its own factorial sum.', 'Equal sorted strings mean the same digits with the same counts; the sum never starts with 0.', 'Checking only the length would accept different digits.', 'Deciding with an order-free signature.'),
    ],
    complexity: { time: 'O(d log d)', space: 'O(d)', reason: 'One pass over the d digits builds the sum; sorting the two short digit strings costs O(d log d) and needs O(d) memory.' },
  },
  teaching: {
    statement: 'A factorion is a number equal to the sum of the factorials of its own digits. Given a positive whole number n, decide whether its digits can be rearranged (all of them, each exactly once, not starting with 0) into a factorion. Return true or false.',
    inputFormat: 'n: a positive whole number.',
    outputFormat: 'true if some valid rearrangement of the digits is a factorion, otherwise false.',
    intuition: 'Rearranging digits never changes which digits there are, so the sum of their factorials is the same for every rearrangement. That sum is the only number any rearrangement could equal. So compute it once and ask whether it uses exactly the digits of n.',
    bruteForce: 'Generate every rearrangement without a leading zero and test each one: up to d! candidates for d digits.',
    optimal: 'Compute the factorial sum of the digits once, then compare the sorted digits of n with the sorted digits of the sum: O(d log d).',
    edgeCases: ['n = 1 → 1! = 1, so the answer is true.', 'Digits containing 0 → orderings that start with 0 are not allowed, though the 0 still counts in the sum (0! = 1).', 'Repeated digits → the same ordering appears more than once in the brute force; that is harmless.', 'A sum with a different number of digits → it can never be a rearrangement, and the signatures differ.'],
    mistakes: ['Treating 0! as 0 instead of 1.', 'Forgetting that every ordering has the same factorial sum and searching orderings for no reason.', 'Comparing the sum with n only, instead of with every rearrangement of n.'],
    hints: ['Does moving digits around change the sum of their factorials?', 'If every ordering has the same sum S, which single number could be the factorion?'],
    interview: 'Point out early that the factorial sum is order-independent; that turns a permutation search into one digit comparison. Mention that in base 10 the only factorions are 1, 2, 145 and 40585, which is a quick sanity check.',
  },
  examples: [
    { name: 'A rearrangement works', raw: { n: '514' }, why: '1! + 4! + 5! = 145, and 145 uses the digits 5, 1, 4, so the answer is true.' },
    { name: 'Smallest input', raw: { n: '1' }, why: '1! = 1, so n is already a factorion.' },
    { name: 'A zero digit', raw: { n: '301' }, why: '3! + 0! + 1! = 8, which is not a rearrangement of 3, 0, 1; orderings starting with 0 are skipped. The answer is false.' },
    { name: 'Four digits, no luck', raw: { n: '1405' }, why: 'The sum is 1 + 24 + 1 + 120 = 146, whose digits differ from 1, 4, 0, 5, so the answer is false.' },
  ],
  generate(rand) {
    if (rand() < 0.3) {
      const hits = [1, 2, 145, 154, 415, 451, 514, 541];
      return { n: S(hits[randInt(rand, 0, hits.length - 1)] ?? 1) };
    }
    const d = randInt(rand, 1, 4);
    return { n: S(randInt(rand, d === 1 ? 1 : 10 ** (d - 1), 10 ** d - 1)) };
  },
});
