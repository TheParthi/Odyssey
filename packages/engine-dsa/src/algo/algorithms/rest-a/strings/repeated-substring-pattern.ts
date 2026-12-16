import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns true when s is some shorter piece of itself written out two or more times in a row',
  's, a string of lowercase letters',
  'A plain function is enough: the string is only read and one yes/no comes back.',
  'Spotting a repeating unit in data: a tiled pattern, a looped signal, or a string built by repeating a token.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The string, with the candidate piece lit, above the string built by repeating it. */
function picture(v: Vars, input: In): Viz {
  const size = num(v['size']);
  const built = v['built'];
  const piece = size === null ? [] : Array.from({ length: Math.min(size, input.s.length) }, (_, k): number => k);
  const rows = [{ label: 's', text: input.s, hot: piece }];
  if (typeof built === 'string') {
    const differ = Array.from({ length: built.length }, (_, k): number => k).filter((k) => built[k] !== input.s[k]);
    rows.push({ label: 'built', text: built, hot: differ });
  }
  return textViz(rows, 'the piece being tried, and where its repeats differ from s');
}

/** The string with i and len marked under the prefix-function table. */
function kmpPicture(v: Vars, input: In): Viz {
  const lps = Array.isArray(v['lps']) ? v['lps'].map((x): number | null => (typeof x === 'number' ? x : null)) : [];
  const i = num(v['i']);
  return { kind: 'text', text: input.s, i: i !== null && i < input.s.length ? i : null, j: num(v['len']), table: lps, tableLabel: 'lps[i]: longest proper prefix of s[0..i] that is also a suffix of it' };
}

export const repeatedSubstringPattern = problem<In, boolean>({
  id: 'repeated-substring-pattern',
  title: 'Repeated Substring Pattern',
  source: xCredit('x067', 'Repeated Substring Pattern', [
    page('TakeUForward article: "Repeated Substring Pattern"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/repeated-substring-pattern'),
    doocs(459, 'Repeated Substring Pattern'),
    leetcode('repeated-substring-pattern', 459, 'Repeated Substring Pattern'),
  ]),
  family: 'string',
  catalogueIds: ['x067'],
  fields: [{ name: 's', label: 'String s', hint: `1 to ${S(MAX_LEN)} lowercase letters, no spaces.` }],
  limits: `s has 1–${S(MAX_LEN)} lowercase letters. (The original allows 10,000; twelve keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s.length === 0) return err('s', 'Enter a string of lowercase letters, for example xyzxyz.');
    if (!/^[a-z]+$/.test(s)) return err('s', 'Use only lowercase letters a to z, with no spaces.');
    if (s.length > MAX_LEN) return err('s', `${S(s.length)} letters is over the limit of ${S(MAX_LEN)}.`);
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    return (s + s).slice(1, -1).includes(s);
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: picture,
  brute: {
    name: 'Try every piece length that divides n',
    idea: 'If s is a piece repeated k times, the piece is a prefix of s and its length divides n. So for each length from 1 to n - 1 that divides n, repeat the prefix of that length n / length times and compare the result with s.',
    watch: ['n', 'size', 'piece', 'built'],
    listing: `function solve({ s }) {
  const n = s.length;
  for (let size = 1; size < n; size++) {
    if (n % size !== 0) {
      continue;
    }
    const piece = s.slice(0, size);
    const built = piece.repeat(n / size);
    if (built === s) {
      return true;
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s.', 'Every candidate piece length is compared with it.', 'A const read once.', 'Reading s.length each time is the same, just longer to write.', 'Naming a value used many times.'),
      N(3, 'Tries every piece length from 1 up to n - 1.', 'The piece must be shorter than s, since it repeats at least twice.', 'size counts up; the whole string itself is excluded.', 'Only lengths up to n / 2 can repeat twice, so stopping there also works.', 'Trying every candidate size.'),
      N(4, 'Checks whether size fails to divide n.', 'Whole copies of a piece can only fill n letters if size divides n.', 'n % size is the remainder.', 'Trying non-divisors would build strings of the wrong length.', 'Pruning impossible candidates.'),
      N(5, 'Skips this length.', 'No whole number of copies has length n.', 'continue jumps to the next size.', 'Wrapping the rest in an else does the same.', 'Skipping in a search loop.'),
      N(7, 'Takes the first size letters as the candidate piece.', 'If s repeats a piece, that piece must start s.', 'slice copies letters 0 to size - 1.', 'Any other window would need its own check that it starts the string.', 'Candidate prefix of a string.'),
      N(8, 'Builds the string made of n / size copies of the piece.', 'If it equals s, s is that piece repeated.', 'repeat joins the copies; the result has n letters.', 'Comparing s[k] with s[k - size] needs no new string: the same test with O(1) memory.', 'Building a candidate and comparing it whole.'),
      N(9, 'Compares the built string with s.', 'Equal strings prove the repetition.', 'String equality checks letter by letter.', 'Comparing only up to the first difference is what === already does.', 'Verifying a candidate.'),
      N(10, 'Reports that s is a repeated piece.', 'One working piece length is enough.', 'Returns true at once.', 'Collecting all working lengths would answer a different question.', 'Early exit on success.'),
      N(13, 'Reports that no piece works.', 'Every possible piece length has been tried.', 'Returns false after the loop ends.', 'A flag set inside the loop would end the same way.', 'Reporting failure after an exhaustive search.'),
    ],
    complexity: { time: 'O(n · d(n))', space: 'O(n)', reason: 'Only the d(n) divisors of n are fully tried, and each builds and compares a string of n letters. The built string takes n letters of memory.' },
  },
  optimal: {
    name: 'Prefix function (KMP): the shortest period',
    idea: 'Compute lps, the prefix function: lps[i] is the longest proper prefix of s[0..i] that is also its suffix. The border lps[n - 1] tells the shortest period of s, n - border. s is a repeated piece exactly when there is a border and that period divides n.',
    watch: ['n', 'lps', 'len', 'i', 'border', 'period'],
    pic: kmpPicture,
    listing: `function solve({ s }) {
  const n = s.length;
  const lps = new Array(n).fill(0);
  let len = 0;
  let i = 1;
  while (i < n) {
    if (s[i] === s[len]) {
      len++;
      lps[i] = len;
      i++;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      lps[i] = 0;
      i++;
    }
  }
  const border = lps[n - 1];
  const period = n - border;
  return border > 0 && n % period === 0;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s.', 'The final test divides n by the period.', 'A const read once.', 'Reading s.length each time is the same.', 'Naming a value used many times.'),
      N(3, 'Makes the prefix-function table, all zeros.', 'lps[i] will hold the longest border of s[0..i].', 'One slot per letter; lps[0] stays 0 because a single letter has no proper border.', 'A Z-array answers the same question with different bookkeeping.', 'Setting up the KMP failure table.'),
      N(4, 'Starts the current border length at 0.', 'len is the length of the border being extended.', 'It grows on a match and falls back on a mismatch.', 'Recomputing each border from scratch would be quadratic.', 'The state of the KMP table builder.'),
      N(5, 'Starts at the second letter.', 'The first letter\'s border is already known to be 0.', 'i is the letter whose lps value is being found.', 'Starting at 0 would compare a letter with itself and give a wrong border.', 'The state of the KMP table builder.'),
      N(6, 'Keeps going until every letter has its lps value.', 'The last value, lps[n - 1], is what the answer needs.', 'Compares i with n.', 'A for loop with an inner while for fall-backs is the other common form.', 'The main loop of the KMP table builder.'),
      N(7, 'Checks whether the next letter extends the current border.', 'If s[i] equals the letter right after the border, the border grows by one.', 'Compares s[i] with s[len].', 'Comparing whole substrings would cost O(n) each time.', 'Extending a border by one letter.'),
      N(8, 'Grows the border by one letter.', 'The match on line 7 makes it one longer.', 'len increases by one.', 'Setting lps[i] = len + 1 first and then len++ is the same.', 'Extending a border by one letter.'),
      N(9, 'Records the border length for position i.', 'Later fall-backs and the final answer read it.', 'lps[i] becomes len.', 'Storing it later would lose it on the next fall-back.', 'Filling the KMP failure table.'),
      N(10, 'Moves on to the next letter.', 'Position i is finished.', 'i increases by one.', 'Moving i on a mismatch too would skip a needed fall-back.', 'Advancing the scan.'),
      N(11, 'On a mismatch with a non-empty border, tries a shorter border.', 'The next candidate is the longest border of the current border.', 'Taken only when len > 0.', 'Restarting len at 0 would miss shorter borders and give wrong values.', 'The KMP fall-back step.'),
      N(12, 'Falls back to the border of the current border.', 'It is the longest shorter prefix that still ends at i - 1.', 'len becomes lps[len - 1]; i stays put and is tried again.', 'Trying len - 1, len - 2, … one by one would be quadratic.', 'The KMP fall-back step.'),
      N(14, 'Records that position i has no border.', 'With len at 0 and no match, nothing ends here.', 'lps[i] stays 0, written out for clarity.', 'Leaving it out works because the table starts at 0.', 'Filling the KMP failure table.'),
      N(15, 'Moves on to the next letter.', 'Position i is finished with border 0.', 'i increases by one.', 'Not advancing here would loop forever.', 'Advancing the scan.'),
      N(18, 'Reads the longest border of the whole string.', 'A border of length b means s shifted by n - b lines up with itself.', 'Reads the last slot, lps[n - 1].', 'Searching s inside s + s finds the same shift another way.', 'Using the last prefix-function value.'),
      N(19, 'Works out the shortest period of s.', 'Shifting s by n - border letters leaves it matching itself.', 'n minus the border.', 'Testing every period would be the brute force again.', 'Period from border.'),
      N(20, 'Returns whether a real border exists and the period divides n.', 'Then s is exactly n / period copies of its first period letters.', 'border > 0 rules out the whole string as its own period; the remainder test checks whole copies.', 'Without the divisibility test, abcab (period 3) would wrongly pass.', 'Turning a period into a yes/no answer.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each step of the loop either moves i forward or shortens len, and len can only shrink as much as it has grown, so there are at most 2n steps. The lps table holds n numbers.' },
  },
  teaching: {
    statement: 'Given a string s of lowercase letters, decide whether s can be made by taking some shorter piece of it and writing that piece out two or more times one after another. Return true or false.',
    inputFormat: 's: one string of lowercase letters.',
    outputFormat: 'The word true or the word false.',
    intuition: 'A repeating string matches itself when shifted by the piece length. The prefix function measures exactly that: its last value is the longest overlap of s with a shifted copy of itself, so n minus it is the smallest shift. If that shift divides n, s is made of whole copies.',
    bruteForce: 'For each length that divides n (and is less than n), repeat the prefix of that length and compare with s: O(n · d(n)) time.',
    optimal: 'Build the KMP prefix function, take the period n - lps[n - 1], and check border > 0 and n % period === 0: O(n) time and O(n) space.',
    edgeCases: [
      'One letter: there is no shorter piece, so false.',
      'All letters the same (aaaa): true, the piece is a single letter.',
      'A border that does not divide the length (abcab): false.',
      'A repeat that is not the shortest (xyxyxyxy is xyxy twice and also xy four times): still true.',
    ],
    mistakes: [
      'Counting the whole string as a piece repeated once; it must repeat at least twice.',
      'Checking only that a border exists, without checking that the period divides n.',
      'Trying piece lengths that do not divide n and comparing strings of the wrong length.',
    ],
    hints: [
      'If s is a piece repeated, where in s must the piece start?',
      'How is the smallest period of a string related to its longest border?',
    ],
    interview: 'Give the divisor brute force first. Then either the doubled-string trick (look for s inside s + s with the first and last letters removed) or the prefix function with the period test; the prefix-function version is linear with a proof, while includes depends on the library\'s search.',
  },
  examples: [
    { name: 'Three-letter piece twice', raw: { s: 'xyzxyz' }, why: 'xyz written twice; lengths 1 and 2 fail before 3 works.' },
    { name: 'Border that does not divide n', raw: { s: 'abcab' }, why: 'ab is both a prefix and a suffix, but the period 3 does not divide 5: false.' },
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest input: no shorter piece exists, so false.' },
    { name: 'Fall-back inside the table', raw: { s: 'aabaab' }, why: 'Building lps needs a fall-back at the b; the period 3 divides 6, so aab twice: true.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const pick = (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    if (rand() < 0.5) {
      const size = randInt(rand, 1, 4);
      const copies = randInt(rand, 2, Math.max(2, Math.floor(MAX_LEN / size)));
      const piece = Array.from({ length: size }, pick).join('');
      let s = piece.repeat(copies);
      if (rand() < 0.3) s = s.slice(0, Math.max(1, s.length - 1));
      return { s };
    }
    const n = randInt(rand, 1, MAX_LEN);
    return { s: Array.from({ length: n }, pick).join('') };
  },
});
