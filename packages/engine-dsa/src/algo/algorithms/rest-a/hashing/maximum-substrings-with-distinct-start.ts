import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz, type TextRow } from '../../basics/kit.js';
import { N, S, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the most pieces s can be cut into so that no two pieces begin with the same letter',
  's',
  'A plain function is enough; the answer is a single count.',
  'Splitting a sequence into labelled groups where each label may open only one group.',
);

/** The plainest independent check: try every way to start the next piece, remembering used first letters. */
function most(s: string, from: number, used: ReadonlySet<string>): number {
  const c = s[from] ?? '';
  if (used.has(c)) return -1;
  const next = new Set(used);
  next.add(c);
  let best = 1;
  for (let q = from + 1; q < s.length; q++) {
    const rest = most(s, q, next);
    if (rest > 0) best = Math.max(best, 1 + rest);
  }
  return best;
}

export const maximumSubstringsWithDistinctStart = problem<In, number>({
  id: 'maximum-substrings-with-distinct-start',
  title: 'Maximum Substrings With Distinct Start',
  source: restCredit(1299, 'Maximum Substrings With Distinct Start', [
    page('TakeUForward practice page: "Maximum Substrings With Distinct Start"', 'https://takeuforward.org/practice/dsa/maximum-substrings-with-distinct-start'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1299'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z, 1 to 6 of them.' }],
  limits: '1–6 lowercase letters. (The original allows up to 100,000; six keeps every way of cutting the text, 2^(n-1) of them, traceable.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', 6);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    return most(s, 0, new Set<string>());
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
    const rows: TextRow[] = [{ label: 's', text: input.s, hot: i === null ? [] : [i] }];
    const m = v['mask'];
    if (typeof m === 'number') {
      rows.push({ label: 'piece starts', text: [...input.s].map((c, k): string => (k === 0 || ((m >> (k - 1)) & 1) === 1 ? c : '.')).join('') });
    }
    const st = v['starts'] ?? v['seen'];
    if (st instanceof Set) rows.push({ label: 'first letters', text: [...st].map(String).join('') });
    return textViz(rows);
  },
  brute: {
    name: 'Try every set of cuts',
    idea: 'Between each pair of neighbouring letters there is a cut or not, so a bitmask of n - 1 bits describes one way to split. For each mask, collect the first letters of the pieces; if none repeats, the piece count is a candidate.',
    watch: ['n', 'best', 'mask', 'seen', 'pieces', 'ok', 'i'],
    listing: `function solve({ s }) {
  const n = s.length;
  let best = 0;
  for (let mask = 0; mask < (1 << (n - 1)); mask++) {
    const seen = new Set([s[0]]);
    let pieces = 1;
    let ok = true;
    for (let i = 1; i < n; i++) {
      if (((mask >> (i - 1)) & 1) === 0) continue;
      if (seen.has(s[i])) {
        ok = false;
        break;
      }
      seen.add(s[i]);
      pieces++;
    }
    if (ok && pieces > best) best = pieces;
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the length of the text in n.', 'The number of gaps, n - 1, decides how many masks exist.', 'Reads s.length once into a constant.', 'Writing s.length everywhere works too but is longer to read.', 'Any loop bounded by the size of the input.'),
      N(3, 'Starts the best piece count at 0.', 'Every mask will be compared against it; the whole text as one piece always beats 0.', 'A plain number assignment before the search.', 'Starting at 1 is also safe because one piece is always valid.', 'Keeping a running maximum over many candidates.'),
      N(4, 'Walks through every mask from 0 to 2^(n-1) - 1.', 'Each mask is one way to cut: bit g set means a cut just before letter g + 1.', '1 << (n - 1) is two to the power n - 1, the number of cut patterns.', 'Recursion over gaps enumerates the same patterns with a call per gap.', 'Exhaustive search over subsets of a small set.'),
      N(5, 'Starts the set of used first letters with the first letter.', 'The first piece always begins at index 0, so its letter is used from the start.', 'new Set([s[0]]) builds a set holding one letter.', 'A 26-slot boolean array would work the same and avoid hashing.', 'Tracking which labels have already been taken.'),
      N(6, 'Counts the first piece before any cut is read.', 'Even with no cuts the whole text is one piece.', 'pieces begins at 1 and grows by one per cut.', 'Counting set bits at the end gives the same number.', 'Counting groups as cuts plus one.'),
      N(7, 'Assumes this mask is valid until a repeat shows up.', 'A single repeated first letter rules the whole mask out.', 'A boolean flag that the loop may clear.', 'Returning early from a helper function would replace the flag.', 'Validating a candidate with a flag.'),
      N(8, 'Visits every letter after the first.', 'A piece can only start at a letter that has a cut just before it.', 'i runs from 1 to n - 1; gap i - 1 sits just before letter i.', 'Looping over the set bits only would skip letters without cuts faster.', 'Scanning positions of a candidate split.'),
      N(9, 'Skips letter i when there is no cut just before it.', 'Without a cut, letter i continues the current piece and starts nothing.', 'Shifts the mask right by i - 1 and reads the lowest bit.', 'Testing mask & (1 << (i - 1)) is the same check written the other way.', 'Reading one bit of a subset mask.'),
      N(10, 'Checks whether this new piece starts with a letter already used.', 'Two pieces with the same first letter break the rule.', 'seen.has looks the letter up in the set.', 'Scanning earlier starts by hand would cost a loop per check.', 'Detecting a duplicate label in a set.'),
      N(11, 'Marks this mask as invalid.', 'One repeat is enough to reject every piece count from this mask.', 'Sets the flag to false; the check after the loop reads it.', 'Setting pieces to 0 instead would mix two meanings in one number.', 'Failing a candidate as soon as one rule breaks.'),
      N(12, 'Stops reading this mask early.', 'Once invalid, the remaining letters cannot rescue it.', 'break leaves the inner loop at once.', 'Continuing would only waste steps; the answer stays the same.', 'Short-circuiting a failed validation.'),
      N(14, 'Records the new piece\'s first letter as used.', 'Later pieces must not start with this letter.', 'Set.add stores it; adding a letter twice would change nothing.', 'An array of flags indexed by letter code also works.', 'Claiming a label for a group.'),
      N(15, 'Counts the new piece.', 'Every cut opens one more piece.', 'The ++ operator adds one.', 'Reading seen.size at the end gives the same count.', 'Tallying groups during a scan.'),
      N(17, 'Keeps the piece count if the mask was valid and beats the best.', 'Only valid splits count, and only a larger count improves the answer.', 'Both parts must hold; && stops at the first false one.', 'Math.max inside an if (ok) does the same in two steps.', 'Updating a running maximum with a filter.'),
      N(19, 'Returns the most pieces any valid split made.', 'Every way of cutting the text has been tried.', 'best holds at least 1, from the mask with no cuts.', 'Returning the split itself would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · n)', space: 'O(n)', reason: 'There are 2^(n-1) masks and each is read letter by letter; the set holds at most n letters.' },
  },
  optimal: {
    name: 'Count the different letters',
    idea: 'Each piece needs its own first letter, so the answer is at most the number of different letters. Cutting just before the first appearance of every letter reaches that bound: those pieces start with different letters by construction.',
    watch: ['starts', 'i'],
    listing: `function solve({ s }) {
  const starts = new Set();
  for (let i = 0; i < s.length; i++) {
    if (!starts.has(s[i])) {
      starts.add(s[i]);
    }
  }
  return starts.size;
}`,
    notes: [
      header,
      N(2, 'Creates an empty set of letters that open a piece.', 'Each different letter will open exactly one piece in the best split.', 'new Set() holds each letter at most once.', 'A 26-slot array of booleans is the same idea with letter codes as indices.', 'Collecting distinct values with a hash set.'),
      N(3, 'Walks the text from left to right.', 'The first time a letter appears is where its piece should begin.', 'i runs from 0 to the last index.', 'Iterating with for...of gives letters without their positions.', 'A single pass that looks for first occurrences.'),
      N(4, 'Checks whether letter s[i] has not opened a piece yet.', 'Only the first appearance of a letter gets a cut before it; later copies stay inside pieces.', 'starts.has looks the letter up; the ! turns found into skip.', 'Adding unconditionally gives the same set, but the check shows where cuts happen.', 'Spotting the first occurrence of each value.'),
      N(5, 'Cuts before letter i: it opens a new piece.', 'Its letter has not started any piece, so a cut here is allowed and adds one piece.', 'Set.add stores the letter; the set size grows by one.', 'Recording the index too would let the split itself be printed.', 'Greedily opening a group at the first chance.'),
      N(8, 'Returns how many letters opened a piece.', 'That count is both reachable and the most possible, since starts must differ.', 'The size property of the set.', 'Counting with a separate number variable gives the same result.', 'Answering with the size of a distinct set.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the text with constant-time set lookups; the set never holds more than 26 letters.' },
  },
  teaching: {
    statement: 'Cut a string of lowercase letters into consecutive non-empty pieces that together cover it in order. No two pieces may start with the same letter. What is the largest number of pieces you can make?',
    inputFormat: 's: a string of lowercase letters a–z.',
    outputFormat: 'One number: the most pieces possible.',
    intuition: 'Every piece uses up one first letter, and letters cannot be reused, so there can never be more pieces than different letters. And there is a split that uses each letter once: cut just before the first time each letter shows up.',
    bruteForce: 'Each of the n - 1 gaps is cut or not. Try all 2^(n-1) patterns, reject those where two pieces start with the same letter, and keep the largest piece count: O(2^n · n).',
    optimal: 'Count the different letters in one pass with a set: O(n) time, at most 26 stored letters.',
    edgeCases: ['A single letter → one piece.', 'All letters the same → only the whole string works, so 1.', 'All letters different → cut everywhere: the answer is n.', 'Long texts (up to 100,000 letters): the exponential search is hopeless, the count is instant.'],
    mistakes: ['Counting how many times the letter changes between neighbours instead of counting different letters.', 'Forgetting that the first piece always starts at index 0 and so always uses s[0].', 'Trying to place cuts before repeated letters, which would start two pieces with the same letter.'],
    hints: ['Can two pieces share a first letter? So how many pieces can there be at most?', 'Where would you cut to make each different letter start exactly one piece?'],
    interview: 'State the upper bound (number of distinct letters) and then show a split that reaches it; that pair of arguments is the whole proof. Mention the exponential brute force only as the baseline.',
  },
  examples: [
    { name: 'Repeats inside', raw: { s: 'banana' }, why: 'Only b, a and n can start pieces; cutting as b | a | nana reaches 3.' },
    { name: 'Single letter', raw: { s: 'q' }, why: 'The smallest input: one piece, and no gaps to cut.' },
    { name: 'All different', raw: { s: 'cdefg' }, why: 'Every gap can be cut, so each letter is its own piece: 5.' },
    { name: 'One letter only', raw: { s: 'kkk' }, why: 'Any cut starts a second piece with k, so the whole string must stay together: 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    return { s: randWord(rand, n, rand() < 0.5 ? 'abc' : 'abcdefg') };
  },
});
