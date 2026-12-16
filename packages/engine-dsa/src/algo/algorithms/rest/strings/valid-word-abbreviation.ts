import type { Parsed, Viz } from '../../../types.js';
import { word as textField } from '../../../inputs.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly word: string;
  readonly abbr: string;
}

const MAX_WORD = 12;
const MAX_ABBR = 10;

const header = solveNote(
  'returns true when abbr is a correct abbreviation of word',
  'word and abbr',
  'A plain function fits: two strings go in and one yes/no answer comes out.',
  'Checking short forms: does "k2b3d" really stand for "keyboard"?',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const inside = (k: number | null, len: number): number[] => (k !== null && k >= 0 && k < len ? [k] : []);

/** Brute force: the abbreviation being read and the pattern it expands to, under the word. */
function expandPic(v: Vars, input: In): Viz {
  const pattern = typeof v['pattern'] === 'string' ? v['pattern'] : '';
  const k = at(v['k']);
  return textViz(
    [
      { label: 'word', text: input.word, hot: pattern.length === input.word.length ? inside(k, input.word.length) : [] },
      { label: 'abbr', text: input.abbr, hot: pattern.length === input.word.length ? [] : inside(k, input.abbr.length) },
      { label: 'pattern', text: pattern, hot: pattern.length === input.word.length ? inside(k, pattern.length) : [] },
    ],
    'the character being read or compared is lit; ? stands for any letter',
  );
}

/** Optimal: i in the word, j in the abbreviation. */
function pointerPic(v: Vars, input: In): Viz {
  const i = at(v['i']);
  const j = at(v['j']);
  return textViz(
    [
      { label: 'word (i)', text: input.word, hot: inside(i, input.word.length), done: Array.from({ length: Math.min(i ?? 0, input.word.length) }, (_, k) => k) },
      { label: 'abbr (j)', text: input.abbr, hot: inside(j, input.abbr.length), done: Array.from({ length: Math.min(j ?? 0, input.abbr.length) }, (_, k) => k) },
    ],
    'i and j are lit; characters already consumed are marked done',
  );
}

export const validWordAbbreviation = problem<In, boolean>({
  id: 'valid-word-abbreviation',
  title: 'Valid Word Abbreviation',
  source: restCredit(376, 'Valid Word Abbreviation', [
    tufPage('valid-word-abbreviation', 'Valid Word Abbreviation'),
    doocs(408, 'Valid Word Abbreviation'),
    leetcode('valid-word-abbreviation', 408, 'Valid Word Abbreviation'),
  ]),
  family: 'two-pointer',
  catalogueIds: ['t0376'],
  fields: [
    { name: 'word', label: 'Word', hint: `Lowercase letters a–z, 1 to ${S(MAX_WORD)} of them.` },
    { name: 'abbr', label: 'Abbreviation', hint: `Lowercase letters and digits, 1 to ${S(MAX_ABBR)} characters, e.g. k2b3d.` },
  ],
  limits: `word 1–${S(MAX_WORD)} lowercase letters; abbr 1–${S(MAX_ABBR)} letters or digits. (The original allows a 20-letter word; twelve keeps both strings readable side by side.)`,
  parse(raw): Parsed<In> {
    const w = lower(raw['word'], 'word', MAX_WORD);
    if (!w.ok) return w;
    const a = textField(raw['abbr'], 'abbr', { min: 1, max: MAX_ABBR, alphabet: /^[a-z0-9]+$/, describe: 'lowercase letters a–z and digits 0–9' });
    if (!a.ok) return a;
    return { ok: true, input: { word: w.input, abbr: a.input } };
  },
  oracle({ word, abbr }) {
    const parts = abbr.match(/[a-z]|[0-9]+/g) ?? [];
    let pos = 0;
    for (const p of parts) {
      if (/^[0-9]/.test(p)) {
        if (p.startsWith('0')) return false;
        pos += parseInt(p, 10);
        if (pos > word.length) return false;
      } else {
        if (word.charAt(pos) !== p) return false;
        pos += 1;
      }
    }
    return pos === word.length;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: pointerPic,
  brute: {
    name: 'Expand the abbreviation, then compare',
    idea: 'Rewrite the abbreviation as a full-length pattern: each letter stays, each number becomes that many "?" wildcards. Then the pattern must have the word\'s length and agree with it wherever it holds a letter. Simple to trust, but it builds a whole extra string.',
    watch: ['pattern', 'num', 'k', 'c'],
    pic: expandPic,
    listing: `function solve({ word, abbr }) {
  let pattern = '';
  let num = 0;
  for (let k = 0; k < abbr.length; k++) {
    const c = abbr[k];
    if (c >= '0' && c <= '9') {
      if (num === 0 && c === '0') {
        return false;
      }
      num = num * 10 + Number(c);
    } else {
      pattern += '?'.repeat(num);
      num = 0;
      pattern += c;
    }
    if (pattern.length + num > word.length) {
      return false;
    }
  }
  pattern += '?'.repeat(num);
  if (pattern.length !== word.length) {
    return false;
  }
  for (let k = 0; k < word.length; k++) {
    if (pattern[k] !== '?' && pattern[k] !== word[k]) {
      return false;
    }
  }
  return true;
}`,
    notes: [
      header,
      N(2, 'Starts the expanded pattern as an empty string.', 'The pattern will spell the word with "?" wherever the abbreviation skipped letters.', 'It grows one piece at a time as abbr is read.', 'An array of characters joined at the end works the same.', 'Building an expanded form before comparing.'),
      N(3, 'Starts num, the number being read, at 0.', 'A count like 12 arrives one digit at a time and must be assembled.', 'num is 0 whenever no digits are pending.', 'Collecting the digits as text and parsing later also works.', 'Reading a multi-digit number from a string.'),
      N(4, 'Reads abbr one character at a time, k.', 'Letters and digits are handled differently, so each needs a look.', 'k runs over every index of abbr.', 'A regular expression could split abbr into letters and numbers in one go.', 'Scanning a string left to right.'),
      N(5, 'Takes the current character, c.', 'Naming it keeps the tests below short.', 'abbr[k] is a one-character string.', 'charAt(k) gives the same value.', 'Reading the next token character.'),
      N(6, 'Checks whether c is a digit.', 'Digits build a count of skipped letters; letters must match the word.', 'Comparing one-character strings works because digits are consecutive codes.', 'A regular expression test /[0-9]/ says the same more slowly.', 'Telling digits from letters.'),
      N(7, 'Checks for a leading zero: a 0 starting a new number.', 'Counts may not start with 0, and a lone 0 (skip nothing) is not allowed.', 'num === 0 means this digit would be the first of a number.', 'Checking the finished number\'s text for a leading "0" also works.', 'Rejecting malformed numbers.'),
      N(8, 'Returns false: the abbreviation has a leading zero.', 'No valid abbreviation writes a count as 0 or 05.', 'The function stops at once.', 'Continuing would build a pattern that might wrongly match.', 'Failing fast on bad input format.'),
      N(10, 'Appends the digit c to the number num.', 'Each new digit shifts the earlier ones one place left.', 'num * 10 + Number(c) turns "1", "2" into 12.', 'parseInt on the collected text gives the same.', 'Assembling a number digit by digit.'),
      N(12, 'Adds num wildcards for the skipped letters.', 'The number just finished stands for that many unknown letters.', '"?".repeat(0) is empty, so this is harmless when no number was pending.', 'Writing the wildcards as each digit arrives would get multi-digit counts wrong.', 'Expanding a run-length count.'),
      N(13, 'Clears num after using it.', 'The count is spent; a later number must start fresh.', 'num goes back to 0.', 'Forgetting this would expand the same count twice.', 'Resetting an accumulator after use.'),
      N(14, 'Appends the letter c itself.', 'A letter in abbr must appear at this exact place in the word.', 'String concatenation onto pattern.', 'Recording only the positions of letters would avoid building the string.', 'Copying a literal into an expanded form.'),
      N(16, 'Checks whether the pattern is already longer than the word.', 'A huge count like 99999 would build a giant string for nothing.', 'pattern.length + num is how long the pattern will be with the pending count.', 'Without the check the answer is still false, but memory can blow up.', 'Bounding work before it gets expensive.'),
      N(17, 'Returns false: the abbreviation covers more letters than the word has.', 'The pattern can only get longer from here.', 'The function stops at once.', 'Waiting until the end gives the same answer with more work.', 'Failing fast on an impossible length.'),
      N(20, 'Adds wildcards for a number at the very end of abbr.', 'A trailing count is never followed by a letter, so it was not expanded yet.', '"?".repeat(num) is empty when abbr ended with a letter.', 'Forgetting this line is a classic bug for abbreviations like "s8".', 'Flushing a pending accumulator after a scan.'),
      N(21, 'Checks whether the pattern length differs from the word length.', 'Every letter of the word must be covered exactly once.', 'A strict inequality on the two lengths.', 'Letting the compare loop run would read past the end of the shorter string.', 'Checking sizes before comparing position by position.'),
      N(22, 'Returns false: the abbreviation covers too few letters.', 'Some letters of the word are left unexplained.', 'The function stops at once.', 'Checking the longer case here too is harmless; it was already rejected.', 'Failing on a size mismatch.'),
      N(24, 'Walks the word and the pattern side by side, k.', 'Letters in the pattern must equal the letters of the word at the same place.', 'k runs over every index of the word.', 'A regular expression built from the pattern would also test it.', 'Comparing two strings position by position.'),
      N(25, 'Checks for a pattern letter that differs from the word.', 'A "?" matches anything, but a real letter must be equal.', 'Both conditions must hold for a mismatch.', 'Replacing ? with the word\'s letter and comparing whole strings also works.', 'Wildcard matching of equal-length strings.'),
      N(26, 'Returns false: a kept letter is wrong.', 'The abbreviation claims a letter the word does not have there.', 'The function stops at the first mismatch.', 'Counting mismatches would do needless work.', 'Failing at the first counterexample.'),
      N(29, 'Returns true: lengths agree and every kept letter matches.', 'All checks passed, so abbr stands for word.', 'Reached only after the compare loop found no mismatch.', 'Returning a flag set in the loop says the same with more code.', 'Confirming after a full check.'),
    ],
    complexity: { time: 'O(m + n)', space: 'O(n)', reason: 'abbr is read once and the pattern, never longer than the word thanks to the guard, is compared once; the pattern itself takes O(n) memory.' },
  },
  optimal: {
    name: 'Two pointers, skipping by the numbers',
    idea: 'Keep i in the word and j in the abbreviation. A letter at j must equal the letter at i, and both move on. A number at j is read in full and moves i forward by that much without looking. The abbreviation is valid when both pointers finish at their ends together.',
    watch: ['i', 'j', 'num'],
    listing: `function solve({ word, abbr }) {
  let i = 0;
  let j = 0;
  while (i < word.length && j < abbr.length) {
    if (abbr[j] >= '0' && abbr[j] <= '9') {
      if (abbr[j] === '0') {
        return false;
      }
      let num = 0;
      while (j < abbr.length && abbr[j] >= '0' && abbr[j] <= '9') {
        num = num * 10 + Number(abbr[j]);
        j++;
      }
      i += num;
    } else {
      if (word[i] !== abbr[j]) {
        return false;
      }
      i++;
      j++;
    }
  }
  return i === word.length && j === abbr.length;
}`,
    notes: [
      header,
      N(2, 'Starts i, the position in the word, at 0.', 'i marks the next letter of the word that still needs explaining.', 'It moves by one on a letter and by a whole count on a number.', 'Building the expanded pattern instead is the brute force.', 'The first pointer of a two-string walk.'),
      N(3, 'Starts j, the position in the abbreviation, at 0.', 'j marks the next character of abbr to read.', 'It moves by one per character read.', 'A tokenizer that splits abbr first would need extra memory.', 'The second pointer of a two-string walk.'),
      N(4, 'Continues while both strings have something left.', 'When one side runs out, the final check decides.', 'Both bounds must hold; i may jump past the end on a large count.', 'Looping only on j would read word past its end.', 'The main loop of a two-pointer comparison.'),
      N(5, 'Checks whether abbr has a digit at j.', 'A digit starts a count of skipped letters; anything else is a letter to match.', 'One-character string comparison against "0" and "9".', 'A regular expression test reads the same more slowly.', 'Telling digits from letters.'),
      N(6, 'Checks whether the count starts with 0.', 'Counts like 0 or 07 are not allowed.', 'Only the first digit of a number is tested here, since the inner loop reads the rest.', 'Testing num === 0 after reading would miss "07".', 'Rejecting malformed numbers.'),
      N(7, 'Returns false: a count starts with 0.', 'No valid abbreviation writes counts that way.', 'The function stops at once.', 'Carrying on could accept a bad abbreviation.', 'Failing fast on bad format.'),
      N(9, 'Starts the count num at 0.', 'The digits that follow are assembled into one number.', 'num is local to this branch: each count starts fresh.', 'parseInt on a slice would also read it.', 'Reading a multi-digit number.'),
      N(10, 'Keeps reading while the next character is a digit.', 'A count can have several digits, like 12.', 'The bound j < abbr.length stops at the end of abbr.', 'A regular expression with lastIndex can read the whole number in one step.', 'Scanning a run of digits.'),
      N(11, 'Appends the digit at j to num.', 'Earlier digits move one place left.', 'num * 10 + Number(abbr[j]).', 'Collecting the text and parsing it once also works.', 'Assembling a number digit by digit.'),
      N(12, 'Moves j past the digit just read.', 'The next pass looks at the following character.', 'j++ inside the inner loop.', 'Forgetting it would loop forever.', 'Advancing a scan pointer.'),
      N(14, 'Skips num letters of the word.', 'The count says those letters are left out, whatever they are.', 'i += num may push i beyond the word, which the final check catches.', 'Walking i one letter at a time would look at letters that never matter.', 'Jumping a pointer by a known distance.'),
      N(16, 'Checks whether the letters at i and j differ.', 'A letter in abbr must be exactly the word\'s letter at that place.', 'word[i] is undefined past the end, which also counts as different.', 'Comparing char codes works the same way.', 'Matching literal characters.'),
      N(17, 'Returns false: a kept letter does not match.', 'The abbreviation claims a letter the word does not have.', 'The function stops at once.', 'Recording the failure and continuing wastes work.', 'Failing at the first mismatch.'),
      N(19, 'Moves i past the matched letter.', 'That letter of the word is explained.', 'i++ moves to the next letter of the word.', 'Advancing both in one statement would need a comma expression.', 'Advancing after a match.'),
      N(20, 'Moves j past the matched letter.', 'That character of abbr has been used.', 'j++ moves to the next character of abbr.', 'Same as above, kept on its own line for one step each.', 'Advancing after a match.'),
      N(23, 'Returns true only if both pointers end exactly at their ends.', 'i past the end means a count was too large; j short means abbr has leftovers; i short means letters were never covered.', 'Both equalities must hold.', 'Checking only j would accept counts that overshoot the word.', 'The final check of a two-pointer walk.'),
    ],
    complexity: { time: 'O(m + n)', space: 'O(1)', reason: 'j reads each character of abbr once and i only moves forward through the word; only two pointers and a number are stored.' },
  },
  teaching: {
    statement: 'A word can be shortened by replacing some non-empty runs of its letters with the number of letters in each run, as long as two replaced runs are not next to each other. Given word and abbr, decide whether abbr is a valid shortening of word. Numbers may not have leading zeros, so 0 and 05 are never valid counts.',
    inputFormat: 'word: lowercase letters. abbr: lowercase letters and digits.',
    outputFormat: 'true if abbr is a valid abbreviation of word, otherwise false.',
    intuition: 'Read abbr left to right while keeping a finger on the word. A letter must equal the letter under the finger. A number just moves the finger forward by that many places. At the end the finger must sit exactly at the end of the word.',
    bruteForce: 'Expand abbr into a full-length pattern with "?" for skipped letters and compare it with the word: O(m + n) time, O(n) extra memory.',
    optimal: 'Walk word and abbr with two pointers, jumping the word pointer by each count: O(m + n) time, O(1) memory.',
    edgeCases: ['A single-letter word abbreviated as "1" → true.', 'A count with a leading zero, or a count of 0 → false.', 'A count larger than the remaining letters → false.', 'abbr that ends with a number → the count must reach exactly the end of the word.', 'abbr equal to the word with no numbers → true.'],
    mistakes: ['Accepting "0" or "07" as counts.', 'Forgetting to check that the word pointer ends exactly at the end (overshoot or leftover letters).', 'Reading only one digit of a multi-digit count like 12.'],
    hints: ['What should happen to your position in the word when you read the number 3?', 'When the walk ends, where exactly must both positions be?'],
    interview: 'Ask about leading zeros and whether a count can be 0. Mention the expand-and-compare baseline, then the two-pointer walk with O(1) memory; note that a huge count must not cause a huge allocation.',
  },
  examples: [
    { name: 'Letters and counts mixed', raw: { word: 'keyboard', abbr: 'k2b3d' }, why: 'k, skip "ey", b, skip "oar", d: every letter is covered exactly once, so true.' },
    { name: 'Leading zero', raw: { word: 'keyboard', abbr: 'k02board' }, why: 'The count 02 starts with 0, which is never allowed: false.' },
    { name: 'Count runs past the end', raw: { word: 'sunflower', abbr: 's9' }, why: 'After s only 8 letters remain, so skipping 9 overshoots: false.' },
    { name: 'Wrong kept letter', raw: { word: 'sunflower', abbr: 'sun5x' }, why: 'The count lines up, but the last letter is r, not x: false.' },
    { name: 'Too short', raw: { word: 'keyboard', abbr: 'key' }, why: 'abbr runs out with five letters of the word unexplained: false.' },
    { name: 'Smallest true case', raw: { word: 'q', abbr: '1' }, why: 'A one-letter word with its only letter replaced by the count 1.' },
  ],
  generate(rand) {
    const w = randWord(rand, randInt(rand, 1, MAX_WORD), 'abc');
    let abbr = '';
    let k = 0;
    let lastWasNum = false;
    while (k < w.length) {
      if (!lastWasNum && rand() < 0.45) {
        const len = randInt(rand, 1, w.length - k);
        abbr += S(len);
        k += len;
        lastWasNum = true;
      } else {
        abbr += w[k] ?? 'a';
        k += 1;
        lastWasNum = false;
      }
    }
    const r = rand();
    if (r < 0.15) abbr = `0${abbr}`;
    else if (r < 0.3) abbr += S(randInt(rand, 1, 3));
    else if (r < 0.45) abbr = abbr.replace(/[a-z]/, 'd');
    else if (r < 0.55) abbr = abbr.replace(/[0-9]+/, (m) => S(Number(m) + 1));
    abbr = abbr.slice(0, MAX_ABBR);
    return { word: w, abbr: abbr.length === 0 ? '1' : abbr };
  },
});
