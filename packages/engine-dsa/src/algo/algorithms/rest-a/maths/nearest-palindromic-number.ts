import type { Parsed } from '../../../types.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, err, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly n: string;
}

const header = solveNote(
  'returns the palindrome closest to n (not n itself), the smaller one on a tie',
  'n, the number written as a string of digits',
  'A plain function is enough; the fast version only builds five candidate numbers.',
  'Rounding a number to the nearest member of a sparse, structured set.',
);

const MAX_LEN = 5;

export const nearestPalindromicNumber = problem<In, string>({
  id: 'nearest-palindromic-number',
  title: 'Nearest Palindromic Number',
  source: restCredit(1363, 'Nearest Palindromic Number', [
    page('TakeUForward practice page: "Nearest Palindromic Number"', 'https://takeuforward.org/practice/dsa/nearest-palindromic-number'),
  ]),
  family: 'math',
  catalogueIds: ['t1363'],
  fields: [{ name: 'n', label: 'Number n', hint: `A positive whole number with 1 to ${S(MAX_LEN)} digits and no leading zero.` }],
  limits: `n has 1 to ${S(MAX_LEN)} digits (1 to 99999). (The original allows up to 18 digits; the slow version steps outward one number at a time, which is only watchable for short numbers.)`,
  parse(raw): Parsed<In> {
    const text = (raw['n'] ?? '').trim();
    if (text === '') return err('n', 'Enter a positive whole number.');
    if (!/^\d+$/.test(text)) return err('n', `"${text}" must contain only the digits 0 to 9.`);
    if (text.length > MAX_LEN) return err('n', `At most ${S(MAX_LEN)} digits here; "${text}" has ${S(text.length)}.`);
    if (text.startsWith('0')) return err('n', 'n must be at least 1 and have no leading zero.');
    return { ok: true, input: { n: text } };
  },
  oracle({ n }) {
    const value = Number(n);
    const pals: number[] = [];
    for (let root = 0; root < 1000; root++) {
      const r = S(root);
      const back = [...r].reverse().join('');
      pals.push(Number(r + back), Number(r + back.slice(1)));
    }
    const best = pals
      .filter((p) => p !== value)
      .sort((a, b) => Math.abs(a - value) - Math.abs(b - value) || a - b)[0];
    return S(best ?? 0);
  },
  format: (o) => o,
  pic(v, input) {
    const rows: TextRow[] = [{ label: 'n', text: input.n }];
    for (const name of ['s', 'left', 'mirror']) {
      const x = v[name];
      if (typeof x === 'string' && x !== '') rows.push({ label: name, text: x, hot: [...x].map((_, k) => k) });
    }
    const best = v['best'];
    if (typeof best === 'number' && best >= 0) rows.push({ label: 'best', text: S(best), done: [...S(best)].map((_, k) => k) });
    return textViz(rows, 'digits, by position');
  },
  brute: {
    name: 'Step outward one number at a time',
    idea: 'Try value - 1, value + 1, value - 2, value + 2, … and stop at the first palindrome. Trying the lower number first settles ties in favour of the smaller one. The distance to the nearest palindrome grows like 10^(digits/2), so this is far too slow for 18 digits.',
    watch: ['value', 'dist', 's'],
    listing: `function solve({ n }) {
  const value = Number(n);
  let dist = 1;
  let s = '';
  while (true) {
    s = String(value - dist);
    if (value - dist >= 0 && s === s.split('').reverse().join('')) {
      return s;
    }
    s = String(value + dist);
    if (s === s.split('').reverse().join('')) {
      return s;
    }
    dist++;
  }
}`,
    notes: [
      header,
      N(2, 'Turns the digit string into a number, value.', 'Stepping outward needs arithmetic on the number.', 'Number(n) is exact here because n has at most 5 digits.', 'At 18 digits this loses precision; BigInt would be needed.', 'Parsing a numeric string.'),
      N(3, 'Starts the distance from n at 1.', 'n itself never counts, even when it is a palindrome.', 'A let increased once per round.', 'Starting at 0 would return n when it is already a palindrome.', 'Searching outward from a point.'),
      N(4, 'Prepares s, the candidate written as text.', 'Palindromes are a property of the digits, so the test works on text.', 'A let reused for both sides.', 'Reversing the number arithmetically works too but is longer.', 'Number ↔ string for digit checks.'),
      N(5, 'Keeps stepping outward until a palindrome is found.', 'Some palindrome is always close: every single digit is one, and 0 is reachable below.', 'An endless loop left only through the returns.', 'A bound like dist <= value would also be safe but adds nothing.', 'Search that is sure to finish.'),
      N(6, 'Writes the lower candidate, value - dist, as text.', 'Lower candidates are tried first so a tie picks the smaller number.', 'String(value - dist).', 'Trying the upper side first would break ties the wrong way.', 'Tie-breaking by order of tests.'),
      N(7, 'Checks that the lower candidate is not negative and reads the same backwards.', 'A palindrome equals its own reversal.', 'Splits into characters, reverses, joins and compares.', 'Comparing digit pairs from both ends saves building a string.', 'Palindrome test on a string.'),
      N(8, 'Returns the lower palindrome.', 'Nothing closer exists: every smaller distance was already tried on both sides.', 'Returns the text s.', 'Returning a number would need converting back for the output.', 'First hit of an outward search.'),
      N(10, 'Writes the upper candidate, value + dist, as text.', 'Same distance on the other side.', 'String(value + dist).', 'Checking both sides before returning is longer and needs a tie rule.', 'Two-sided search.'),
      N(11, 'Checks whether the upper candidate reads the same backwards.', 'It is the nearest palindrome if the lower side at this distance was not one.', 'The same reversal test.', 'A helper function would avoid repeating the expression.', 'Palindrome test on a string.'),
      N(12, 'Returns the upper palindrome.', 'It is strictly closer than any palindrome not yet tried.', 'Returns the text s.', 'Nothing else needs checking at this point.', 'First hit of an outward search.'),
      N(14, 'Moves one step further out.', 'Neither side at this distance was a palindrome.', 'dist grows by one.', 'Jumping by larger steps could skip the answer.', 'Expanding a search radius.'),
    ],
    complexity: { time: 'O(10^(L/2) · L)', space: 'O(L)', reason: 'For an L-digit number the nearest palindrome can be about 10^(L/2) away, and each candidate costs O(L) to test; only one candidate string is kept.' },
  },
  optimal: {
    name: 'Build the few candidates from the left half',
    idea: 'The nearest palindrome almost always shares n\'s left half: mirror the left half, or the left half plus or minus 1. When the length changes, the answer is 99…9 (one digit shorter) or 10…01 (one digit longer). Compare these five numbers and keep the closest, smaller on a tie, never n itself.',
    watch: ['len', 'value', 'half', 'cands', 'left', 'mirror', 'delta', 'best', 'x'],
    listing: `function solve({ n }) {
  const len = n.length;
  const value = Number(n);
  const half = Number(n.slice(0, Math.ceil(len / 2)));
  const cands = [String(10 ** len + 1), String(10 ** (len - 1) - 1)];
  let left = '';
  let mirror = '';
  for (let delta = -1; delta <= 1; delta++) {
    left = String(half + delta);
    mirror = left + left.slice(0, Math.floor(len / 2)).split('').reverse().join('');
    cands.push(mirror);
  }
  let best = -1;
  let x = 0;
  for (const c of cands) {
    x = Number(c);
    if (x !== value && (best === -1 || Math.abs(x - value) < Math.abs(best - value) || (Math.abs(x - value) === Math.abs(best - value) && x < best))) {
      best = x;
    }
  }
  return String(best);
}`,
    notes: [
      header,
      N(2, 'Stores len, the number of digits.', 'Mirroring and the length-change candidates both depend on it.', 'n.length on the digit string.', 'Math.log10 on the number is less safe near powers of ten.', 'Working with digit counts.'),
      N(3, 'Turns the digits into a number, value.', 'Distances between candidates and n are numeric.', 'Number(n), exact for short inputs.', 'At 18 digits BigInt is needed to stay exact.', 'Parsing a numeric string.'),
      N(4, 'Takes the left half of n (the middle digit included) as a number.', 'The left half fixes a palindrome of the same length; changing it by 1 moves to the neighbouring palindromes.', 'slice(0, ceil(len / 2)) then Number.', 'Keeping it as text would make the ±1 step awkward.', 'Splitting a number into halves.'),
      N(5, 'Starts the candidate list with 10…01 and 99…9.', 'When the answer changes length, it is one of these: e.g. 99 → 101, 1000 → 999.', '10 ** len + 1 and 10 ** (len - 1) - 1, written as text.', 'Special-casing 9…9 and 10…0 inputs by hand is easy to get wrong.', 'Boundary candidates at a length change.'),
      N(6, 'Prepares left, the half being mirrored.', 'It changes for each of the three deltas.', 'A let reused in the loop.', 'Declaring it inside the loop would hide it from the picture.', 'Loop working variable.'),
      N(7, 'Prepares mirror, the palindrome built from left.', 'Each delta produces one candidate.', 'A let reused in the loop.', 'Pushing the expression directly works but shows less.', 'Loop working variable.'),
      N(8, 'Tries the left half minus 1, unchanged, and plus 1.', 'The nearest same-length palindrome is the mirror of one of these three halves.', 'delta runs from -1 to 1.', 'Trying more deltas only adds farther candidates.', 'Small fixed set of neighbours.'),
      N(9, 'Writes the adjusted half as text.', 'Mirroring works on digits.', 'String(half + delta).', 'Building digits by hand is longer.', 'Number to string for digit work.'),
      N(10, 'Appends the reversed first floor(len / 2) digits of left.', 'For an odd length the middle digit is not repeated; for an even length the whole half is mirrored.', 'slice, split, reverse, join, then concatenation.', 'Mirroring the whole half for odd lengths doubles the middle digit, giving the wrong length.', 'Building a palindrome from its left half.'),
      N(11, 'Adds this palindrome to the candidates.', 'All five candidates are compared at the end.', 'push onto cands.', 'Comparing straight away works too but mixes two jobs.', 'Collecting candidates.'),
      N(13, 'Starts best at -1, meaning "no candidate yet".', 'Every real candidate is 0 or more, so -1 cannot be confused with one.', 'A let replaced by the first valid candidate.', 'Infinity would make the distance math messier.', 'Running best with a sentinel.'),
      N(14, 'Prepares x, the candidate being compared.', 'It is reused in the comparison loop.', 'A let set from each candidate.', 'Number(c) written three times would be harder to read.', 'Loop working variable.'),
      N(15, 'Goes through every candidate.', 'The answer is the best of these five numbers.', 'for…of over cands.', 'Sorting the candidates by distance also works.', 'Choosing the best of a small set.'),
      N(16, 'Turns the candidate into a number.', 'Distances need arithmetic.', 'Number(c) parses the digits.', 'Comparing strings would compare digits, not sizes.', 'String to number.'),
      N(17, 'Checks whether x beats best: not n itself, and closer, or equally close but smaller.', 'n is excluded, and the statement settles ties with the smaller palindrome.', 'One condition with the exclusion, the distance test and the tie test.', 'Two passes (first the distance, then the tie) are clearer but longer.', 'Choosing a minimum with a tie rule.'),
      N(18, 'Keeps x as the best so far.', 'It is the closest valid candidate seen.', 'best takes the value of x.', 'Storing the distance too would save recomputing it.', 'Updating a running best.'),
      N(21, 'Returns the best candidate as text.', 'The answer is asked for as a string.', 'String(best) writes it as digits.', 'Returning the number would need formatting by the caller.', 'Formatting the answer.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Five candidates of about L digits are built and compared; each takes O(L) work and memory.' },
  },
  teaching: {
    statement: 'You are given a positive whole number n as a string of digits. Return, as a string, the palindrome (a number that reads the same forwards and backwards) whose distance |p - n| is smallest. n itself never counts, even when it is a palindrome. If two palindromes are equally close, return the smaller.',
    inputFormat: 'n: a string of digits with no leading zero.',
    outputFormat: 'The nearest palindrome, as a string.',
    intuition: 'A palindrome is fixed by its left half. Changing the left half by 1 moves to the neighbouring palindromes of the same length, and the only other way to be close is to change length: 99…9 just below a power of ten, 10…01 just above.',
    bruteForce: 'Step outward n - 1, n + 1, n - 2, … and stop at the first palindrome; the distance can be about 10^(L/2).',
    optimal: 'Build five candidates (mirrored left half -1, 0, +1, and the two length-change numbers) and pick the closest: O(L).',
    edgeCases: ['A single digit: the answer is n - 1 (for n = 1 that is 0).', 'n already a palindrome: it is excluded, so the answer is a neighbour.', 'Powers of ten: 1000 → 999.', 'All nines: 99 → 101.', 'Ties: the smaller palindrome wins.'],
    mistakes: ['Returning n when it is already a palindrome.', 'Forgetting the length-change candidates (99…9 and 10…01).', 'Mirroring the middle digit twice for odd lengths.', 'Breaking ties toward the larger number.', 'Using floating-point numbers for 18-digit inputs.'],
    hints: ['How many digits of a palindrome are you free to choose?', 'If you keep n\'s left half, which palindrome do you get? What if the half goes up or down by 1?', 'When can the nearest palindrome have a different number of digits?'],
    interview: 'Clarify that n is excluded and how ties break. Explain the candidate set and why it is complete, and mention BigInt (or 64-bit integers) for 18-digit inputs.',
  },
  examples: [
    { name: 'Mirror the left half', raw: { n: '12345' }, why: 'The left half 123 mirrored gives 12321, only 24 away.' },
    { name: 'Already a palindrome', raw: { n: '808' }, why: 'n itself is excluded; 818 is 10 away while 797 is 11 away, so the larger neighbour wins here.' },
    { name: 'Power of ten', raw: { n: '1000' }, why: '999 (one digit shorter) and 1001 are both 1 away; the smaller wins.' },
    { name: 'All nines', raw: { n: '99' }, why: 'The answer 101 has one digit more.' },
    { name: 'Smallest input', raw: { n: '1' }, why: 'One digit: 0 and 2 are both 1 away, so the answer is 0.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const kind = rand();
    if (kind < 0.15) return { n: S(10 ** (len - 1)) };
    if (kind < 0.25) return { n: '9'.repeat(len) };
    const digits = Array.from({ length: len }, (_, k): string => S(randInt(rand, k === 0 ? 1 : 0, 9)));
    if (kind < 0.4) {
      for (let k = 0; k < Math.floor(len / 2); k++) digits[len - 1 - k] = digits[k] ?? '1';
    }
    return { n: digits.join('') };
  },
});
