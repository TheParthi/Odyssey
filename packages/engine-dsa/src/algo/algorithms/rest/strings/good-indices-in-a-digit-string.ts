import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns every index i whose own decimal number is written in s, ending exactly at position i',
  's',
  'A plain function fits: one digit string goes in and one sorted list of indices comes out.',
  'Self-describing data checks: does a record carry its own position number where it should?',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** The window being compared, and a 1 under every index already found good. */
function windowPic(v: Vars, input: In): Viz {
  const good = Array.isArray(v['good']) ? v['good'].filter((x): x is number => typeof x === 'number') : [];
  const table: (number | null)[] = Array.from({ length: input.s.length }, (_, k) => (good.includes(k) ? 1 : null));
  const t = typeof v['t'] === 'string' ? v['t'] : null;
  const from = at(v['st']) ?? at(v['start']);
  const i = at(v['i']);
  const lo = from !== null && from < input.s.length ? from : i !== null && i < input.s.length ? i : null;
  const hi = lo !== null && t !== null ? Math.min(input.s.length - 1, lo + t.length - 1) : lo;
  return { kind: 'text', text: input.s, i: lo, j: hi, table, tableLabel: '1 marks an index already found good' };
}

export const goodIndicesInADigitString = problem<In, number[]>({
  id: 'good-indices-in-a-digit-string',
  title: 'Good Indices in a Digit String',
  source: restCredit(878, 'Good Indices in a Digit String', [tufPage('good-indices-in-a-digit-string', 'Good Indices in a Digit String')]),
  family: 'string',
  catalogueIds: ['t0878'],
  fields: [{ name: 's', label: 'Digit string s', hint: `Digits 0–9 only, 1 to ${S(MAX_LEN)} of them, so indices 10 and 11 can be tested too.` }],
  limits: `1–${S(MAX_LEN)} digits. (The original allows 100,000 digits; twelve still reaches two-digit indices.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[0-9]+$/, describe: 'digits 0–9' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const out: number[] = [];
    for (let i = 0; i < s.length; i++) if (s.slice(0, i + 1).endsWith(S(i))) out.push(i);
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: windowPic,
  brute: {
    name: 'Search the whole string for each index',
    idea: 'For every index i, write i in decimal and slide that text along the whole string; whenever it matches, check whether the match ends exactly at i. It finds the answer, but it looks at every start for every index, so the work grows with the square of the length.',
    watch: ['good', 'i', 't', 'st'],
    listing: `function solve({ s }) {
  const good = [];
  for (let i = 0; i < s.length; i++) {
    const t = String(i);
    for (let st = 0; st + t.length <= s.length; st++) {
      if (s.slice(st, st + t.length) === t && st + t.length - 1 === i) {
        good.push(i);
      }
    }
  }
  return good;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, good.', 'Good indices are appended as they are found, already in increasing order.', 'An empty array that grows with push.', 'A boolean per index plus a final filter would also work.', 'Collecting the indices that pass a test.'),
      N(3, 'Visits each index i of s in order.', 'Every position is a candidate, and visiting them in order keeps the answer sorted.', 'i runs from 0 to the last index.', 'Visiting in another order would need a sort at the end.', 'Testing every position of a string.'),
      N(4, 'Writes the index i as decimal text, t.', 'The test compares digits of s with the digits of i, so i is needed as a string.', 'String(i) gives "7" for 7 and "10" for 10.', 'Peeling digits with % 10 avoids the string but needs a loop.', 'Turning a number into the text to search for.'),
      N(5, 'Slides a window of t.length characters over all of s.', 'The brute force looks for t anywhere and only then asks whether the place is right.', 'st is the window start; the bound keeps the whole window inside s.', 'Only one window can ever end at i, which is what the optimal version uses.', 'A naive substring search.'),
      N(6, 'Checks that the window spells t and ends exactly at i.', 'Finding t somewhere else does not make i good; it must end at position i.', 'The end of the window is st + t.length - 1; && stops early when the text differs.', 'Checking the position first would skip the slice for most windows.', 'Filtering search hits by where they occur.'),
      N(7, 'Records i as a good index.', 'The digits of i sit in s with the last digit at position i.', 'push adds i to the end, keeping the list sorted.', 'Breaking out of the inner loop here would save a little time; only one window can match anyway.', 'Collecting a confirmed answer.'),
      N(11, 'Returns the good indices, smallest first.', 'Every index has been tested against every window.', 'good is already in increasing order because i only grows.', 'Sorting here is unnecessary.', 'Returning a filtered list of positions.'),
    ],
    complexity: { time: 'O(n² log n)', space: 'O(n)', reason: 'For each of n indices the window slides over about n starts, and each comparison reads up to log10(n) + 1 digits; good can hold up to n indices.' },
  },
  optimal: {
    name: 'Check the one window that ends at i',
    idea: 'Only one place can make index i good: the d characters ending at i, where d is the number of digits of i. Cut out exactly that window and compare it with the digits of i. The window always fits, because a number with d digits is at least 10^(d-1), which is at least d - 1.',
    watch: ['good', 'i', 't', 'start'],
    listing: `function solve({ s }) {
  const good = [];
  for (let i = 0; i < s.length; i++) {
    const t = String(i);
    const start = i - t.length + 1;
    if (s.slice(start, i + 1) === t) {
      good.push(i);
    }
  }
  return good;
}`,
    notes: [
      header,
      N(2, 'Creates the empty answer list, good.', 'Indices are appended as they pass, so the list stays sorted.', 'An empty array that grows with push.', 'Filtering an array of all indices would do the same in one expression.', 'Collecting the indices that pass a test.'),
      N(3, 'Visits each index i of s in order.', 'Each index needs exactly one check.', 'i runs from 0 to the last index.', 'Visiting in another order would need a sort at the end.', 'Testing every position of a string.'),
      N(4, 'Writes the index i as decimal text, t.', 'The window must spell exactly these digits.', 'String(i) gives "4" for 4 and "11" for 11.', 'Comparing digit by digit with % 10 from the right avoids building the string.', 'Turning a number into the text to match.'),
      N(5, 'Finds where the window ending at i must start.', 'A d-digit number ending at i starts d - 1 positions earlier.', 'start = i - t.length + 1; it is never negative, since i has at most i + 1 digits.', 'A guard start >= 0 is harmless but can never fail here.', 'Placing a fixed-width window by its right end.'),
      N(6, 'Checks whether that window spells the digits of i.', 'This is the only window that can make i good, so one comparison decides.', 'slice(start, i + 1) includes position i itself.', 'Comparing characters in a small loop avoids the slice.', 'Testing one candidate position instead of searching.'),
      N(7, 'Records i as a good index.', 'The digits of i end exactly at position i.', 'push keeps the list in increasing order.', 'Storing a flag per index would need a second pass.', 'Collecting a confirmed answer.'),
      N(10, 'Returns the good indices, smallest first.', 'Each index was checked once with its only possible window.', 'good is already sorted because i only grows.', 'Sorting here is unnecessary.', 'Returning a filtered list of positions.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Each index compares a window of log10(i) + 1 characters, about 6 at most for 100,000 digits; good can hold up to n indices.' },
  },
  teaching: {
    statement: 'You get a string s made only of digits. Index i (counting from 0) is good when the decimal number i is written in s with its last digit at position i: for one-digit indices that means s[i] is that digit, for index 12 it means s[11] is 1 and s[12] is 2. Return all good indices in increasing order.',
    inputFormat: 's: a string of digits 0–9, at least one character long.',
    outputFormat: 'A list of the good indices in increasing order; an empty list when there are none.',
    intuition: 'The rule pins the number to a place: it must end at i. So there is no search at all. Index i has a fixed number of digits, which fixes the one window to look at. One comparison per index decides it.',
    bruteForce: 'For each index, slide its digits along the whole string and keep the index if some match ends at i: O(n² log n) time.',
    optimal: 'For each index, cut the window of its digit count ending at i and compare: O(n log n) time, and with n ≤ 100,000 the digit count is at most 6, so it is linear in practice.',
    edgeCases: ['A single digit → index 0 is good only if that digit is 0.', 'No good index → return an empty list.', 'Two-digit indices such as 10 and 11 need two digits ending at i, not just the last digit.', 'With 100,000 digits a search over the whole string per index is far too slow.'],
    mistakes: ['Checking only s[i] against the last digit of i, which accepts index 10 whenever s[10] is 0.', 'Treating the window as starting at i instead of ending at i.', 'Using 1-based positions, which shifts every answer by one.'],
    hints: ['For index 23, exactly which characters of s must you look at?', 'Can the window ending at i ever start before index 0?'],
    interview: 'Confirm that indices count from 0 and that the number must end at i. Mention the search-everywhere baseline, then the single-window check; point out the window always fits because a d-digit number is at least d - 1.',
  },
  examples: [
    { name: 'A few one-digit hits', raw: { s: '051341' }, why: 'Positions 0, 3 and 4 hold their own index; 1, 2 and 5 do not, so the answer is [0, 3, 4].' },
    { name: 'Index 10 spelled across two places', raw: { s: '312345608100' }, why: 'Many one-digit hits, and "10" sits at positions 9–10; position 11 holds "00", not "11".' },
    { name: 'Only index 11 is good', raw: { s: '770000000011' }, why: 'The last two digits spell 11; position 10 holds "01", which is not 10.' },
    { name: 'Single digit, nothing good', raw: { s: '9' }, why: 'The smallest input: index 0 would need the digit 0, so the answer is empty.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const d = Array.from({ length: n }, () => S(randInt(rand, 0, 9)));
    for (let i = 0; i < n; i++) {
      if (rand() < 0.35) {
        const t = S(i);
        for (let k = 0; k < t.length; k++) d[i - t.length + 1 + k] = t[k] ?? '0';
      }
    }
    return { s: d.join('') };
  },
});
