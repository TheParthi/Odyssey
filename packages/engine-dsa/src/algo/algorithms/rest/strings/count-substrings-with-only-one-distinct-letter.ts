import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns how many substrings of s use one letter only',
  's',
  'A plain function fits: one string goes in and one count comes out.',
  'Run-length questions: how many uniform stretches hide inside a signal or a line of text?',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const span = (from: number, to: number, len: number): number[] => {
  const out: number[] = [];
  for (let k = Math.max(0, from); k <= Math.min(to, len - 1); k++) out.push(k);
  return out;
};

/** Brute force: the substring s[i..j - 1] just counted. */
function growPic(v: Vars, input: In): Viz {
  const i = at(v['i']);
  const j = at(v['j']);
  const hot = i !== null && i < input.s.length ? [i] : [];
  const done = i !== null && j !== null ? span(i, j - 1, input.s.length) : [];
  return textViz([{ label: 's', text: input.s, hot, done }], 'i is lit; the one-letter substring counted so far from i is marked done');
}

/** Optimal: the current run that ends at i. */
function runPic(v: Vars, input: In): Viz {
  const i = at(v['i']);
  const run = at(v['run']);
  const hot = i !== null && i < input.s.length ? [i] : [];
  const done = i !== null && run !== null && i < input.s.length ? span(i - run + 1, i - 1, input.s.length) : [];
  return textViz([{ label: 's', text: input.s, hot, done }], 'i is lit; the rest of the run ending at i is marked done');
}

export const countSubstringsWithOnlyOneDistinctLetter = problem<In, number>({
  id: 'count-substrings-with-only-one-distinct-letter',
  title: 'Count Substrings with Only One Distinct Letter',
  source: restCredit(535, 'Count Substrings with Only One Distinct Letter', [
    tufPage('count-substrings-with-only-one-distinct-letter', 'Count Substrings with Only One Distinct Letter'),
    doocs(1180, 'Count Substrings with Only One Distinct Letter'),
    leetcode('count-substrings-with-only-one-distinct-letter', 1180, 'Count Substrings with Only One Distinct Letter'),
  ]),
  family: 'string',
  catalogueIds: ['t0535'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 1,000 letters; ten keeps every substring countable by eye.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) for (let b = a + 1; b <= s.length; b++) if (new Set(s.slice(a, b)).size === 1) total++;
    return total;
  },
  format: (o) => S(o),
  pic: runPic,
  brute: {
    name: 'Grow a substring from every start',
    idea: 'From each start i, stretch the substring to the right for as long as the next letter equals s[i], counting one substring per step. The first different letter ends every longer substring from i too, so the walk stops there. A string of one repeated letter makes this quadratic.',
    watch: ['count', 'i', 'j'],
    pic: growPic,
    listing: `function solve({ s }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    let j = i;
    while (j < s.length && s[j] === s[i]) {
      count++;
      j++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the answer count at 0.', 'Every one-letter substring found adds one.', 'A plain counter.', 'Collecting the substrings in a list would only be needed to print them.', 'Counting items that pass a test.'),
      N(3, 'Picks the start i of the substrings to count.', 'Every substring has exactly one start, so no substring is counted twice.', 'i runs over every index of s.', 'Grouping by end position instead leads to the run-length idea.', 'The outer loop of an all-substrings count.'),
      N(4, 'Starts j, the next letter to try, at i.', 'The one-letter substring s[i] itself is the first to count.', 'j is the end of the substring, not included, after it moves.', 'Starting at i + 1 and counting s[i] separately also works.', 'Opening a growing window at a start.'),
      N(5, 'Keeps going while s[j] is the same letter as s[i].', 'Once a different letter appears, no longer substring from i can be uniform.', 'The bound j < s.length stops at the end of s.', 'Testing every end with a Set of letters would not stop early.', 'Extending a window while a condition holds.'),
      N(6, 'Counts the substring s[i..j].', 'It contains only the letter s[i].', 'count++ adds one.', 'Adding the run length at the end of the walk counts the same total.', 'Counting each valid window once.'),
      N(7, 'Moves j to the next letter.', 'The next pass tries a substring one letter longer.', 'j++ moves the end one letter right.', 'A for loop with a break on a different letter is the same walk.', 'Growing a window by one.'),
      N(10, 'Returns the total number of one-letter substrings.', 'Every start has been grown as far as it can go.', 'count holds the sum over all starts.', 'Nothing else needs to be returned; the substrings themselves are not asked for.', 'Returning an accumulated count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'A start inside a run of length L walks up to L letters, so a string of one letter costs n(n + 1)/2 steps; only a counter and two indices are kept.' },
  },
  optimal: {
    name: 'Count by the run ending at each letter',
    idea: 'Group by where a substring ends instead of where it starts. If the run of equal letters ending at i is run letters long, exactly run one-letter substrings end at i. Keep run up to date in one pass (grow it when the letter repeats, reset it to 1 otherwise) and add it to the total.',
    watch: ['count', 'run', 'i'],
    listing: `function solve({ s }) {
  let count = 0;
  let run = 0;
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && s[i] === s[i - 1]) {
      run++;
    } else {
      run = 1;
    }
    count += run;
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the answer count at 0.', 'Each position adds the number of one-letter substrings ending there.', 'A plain counter.', 'Summing L(L + 1)/2 per finished run gives the same total.', 'Accumulating a total over one pass.'),
      N(3, 'Starts run, the length of the current run of equal letters, at 0.', 'run will be how many equal letters end at the current position.', 'It is set to 1 on the very first letter.', 'Starting at 1 and the loop at index 1 also works.', 'Tracking the length of the current streak.'),
      N(4, 'Visits each letter i once, left to right.', 'Every one-letter substring ends at exactly one position.', 'i runs over every index of s.', 'Walking runs with two pointers is the other O(n) way.', 'A single pass over a string.'),
      N(5, 'Checks whether s[i] repeats the previous letter.', 'A repeat extends the current run; anything else starts a new one.', 'i > 0 keeps s[i - 1] inside the string, and && checks it first.', 'Comparing with a saved previous letter avoids the index check.', 'Detecting where runs break.'),
      N(6, 'Grows the run by one.', 'The letter at i continues the streak.', 'run++ adds the letter at i to the run.', 'Recomputing the run by walking back would be quadratic.', 'Extending a streak.'),
      N(8, 'Starts a new run of length 1.', 'A different letter (or the first letter) begins a fresh streak.', 'run = 1 counts s[i] itself.', 'Setting run = 0 and incrementing after would need one more line.', 'Resetting a streak.'),
      N(10, 'Adds run substrings that end at i.', 'They are s[i] alone, the last two letters, … up to the whole run: run of them, all one letter.', 'count += run adds them all at once.', 'Adding the run total only when it ends needs extra handling for the last run.', 'Counting by end position.'),
      N(12, 'Returns the total number of one-letter substrings.', 'Every end position has added its share.', 'count is the sum of run over all positions.', 'Returning count mod some number only matters for much longer inputs.', 'Returning an accumulated count.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each letter is compared with its neighbour once and adds one number; only the count, the run length and the index are stored.' },
  },
  teaching: {
    statement: 'Given a string s of lowercase letters, count its substrings (contiguous, non-empty pieces) that are made of a single repeated letter. Substrings at different positions count separately even when their text is the same.',
    inputFormat: 's: a string of lowercase letters, at least one long.',
    outputFormat: 'One whole number: how many substrings use exactly one distinct letter.',
    intuition: 'Such substrings never cross the border between two different letters, so they live inside runs of equal letters. A run of length L holds 1 + 2 + … + L = L(L + 1)/2 of them. Adding the current run length at each position adds up exactly that.',
    bruteForce: 'From each start, grow the substring while the letter stays the same, counting each step: O(n²) time in the worst case, O(1) memory.',
    optimal: 'One pass keeping the length of the run that ends at each position, adding it to the total: O(n) time, O(1) memory.',
    edgeCases: ['A single letter → 1.', 'All letters different → n, one per letter.', 'All letters the same → n(n + 1)/2.', 'Equal letters that are not next to each other do not join: "aba" has 3, not 4.'],
    mistakes: ['Counting distinct substrings by their text instead of by position.', 'Forgetting to add the last run when summing run totals only at run ends.', 'Joining equal letters that are separated by other letters.'],
    hints: ['Can a valid substring contain a place where the letter changes?', 'How many valid substrings end at a position that is the 3rd letter of a run?'],
    interview: 'Clarify that substrings are counted by position. Give the grow-from-each-start baseline, then the run-length sum; mention the closed form L(L + 1)/2 per run and that for long inputs the total can exceed 32-bit ranges.',
  },
  examples: [
    { name: 'Runs of 2, 1 and 3', raw: { s: 'zzyzzz' }, why: 'Runs of length 2, 1 and 3 give 3 + 1 + 6 = 10; the two z runs do not join across the y.' },
    { name: 'All letters different', raw: { s: 'hjkl' }, why: 'Every run has length 1, so only the four single letters count.' },
    { name: 'One letter ten times', raw: { s: 'eeeeeeeeee' }, why: 'The worst case for the brute force: 10 × 11 / 2 = 55 substrings.' },
    { name: 'Single letter', raw: { s: 'w' }, why: 'The smallest input: the one letter is the only substring.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abcd';
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
