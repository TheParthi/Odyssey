import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly target: string;
  readonly dictionary: string[];
}

const header = solveNote(
  'returns the shortest abbreviation of target that no dictionary word also fits, the smallest one in character order on a tie',
  'target and dictionary',
  'Plain functions are enough; the helpers below solve are only called from it.',
  'Shortening an identifier as far as possible while keeping it unambiguous among known names.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);
const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);

/** The target with its kept letters marked, the abbreviation, and the word it is matched against. */
function brutePic(v: Vars, input: In): Viz {
  const mask = num(v['mask']);
  const kept = mask === null ? [] : Array.from({ length: input.target.length }, (_, i) => i).filter((i) => ((mask >> i) & 1) === 1);
  const rows: { label: string; text: string; hot?: number[]; done?: number[] }[] = [{ label: 'target (kept letters marked)', text: input.target, done: kept }];
  const out = str(v['out']);
  if (out !== null && out !== '') rows.push({ label: 'abbreviation being built', text: out });
  const s = str(v['s']);
  if (s !== null && s !== '') rows.push({ label: 'abbreviation', text: s });
  const word = str(v['word']);
  const q = num(v['q']);
  if (word !== null && num(v['p']) !== null) rows.push({ label: 'dictionary word', text: word, hot: q !== null && q < word.length ? [q] : [] });
  const best = str(v['best']);
  if (best !== null && best !== '') rows.push({ label: 'best so far', text: best });
  return textViz(rows, 'letters, by position');
}

/** The keep-mask beside every difference mask (optimal). */
function optimalPic(v: Vars, input: In): Viz {
  const rows: { label: string; value: number }[] = [];
  const diffs = Array.isArray(v['diffs']) ? (v['diffs'] as number[]) : [];
  diffs.forEach((d, k) => rows.push({ label: `difference mask ${S(k + 1)}`, value: d }));
  const d = num(v['d']);
  if (d !== null && rows.length === diffs.length && v['mask'] === undefined) rows.push({ label: 'difference mask being built', value: d });
  const mask = num(v['mask']);
  if (mask !== null && mask < 2 ** input.target.length) rows.push({ label: `keep mask (bit i = keep letter i)${(str(v['best']) ?? '') !== '' ? `; best "${S(v['best'])}"` : ''}`, value: mask });
  if (rows.length === 0) rows.push({ label: 'no difference masks yet', value: 0 });
  return { kind: 'bits', width: input.target.length, rows, hot: rows.length - 1 };
}

/** Every abbreviation of word (no two numbers side by side), by recursion. */
function allAbbreviations(word: string): string[] {
  const out: string[] = [];
  const go = (i: number, sofar: string, lastWasNumber: boolean): void => {
    if (i === word.length) {
      out.push(sofar);
      return;
    }
    go(i + 1, sofar + (word[i] ?? ''), false);
    if (!lastWasNumber) for (let len = 1; i + len <= word.length; len++) go(i + len, sofar + S(len), true);
  };
  go(0, '', false);
  return out;
}

export const minimumUniqueWordAbbreviation = problem<In, string>({
  id: 'minimum-unique-word-abbreviation',
  title: 'Minimum Unique Word Abbreviation',
  source: restCredit(274, 'Minimum Unique Word Abbreviation', [
    tufPage('minimum-unique-word-abbreviation', 'Minimum Unique Word Abbreviation'),
    doocs(411, 'Minimum Unique Word Abbreviation'),
    leetcode('minimum-unique-word-abbreviation', 411, 'Minimum Unique Word Abbreviation'),
  ]),
  family: 'bits',
  catalogueIds: ['t0274'],
  fields: [
    { name: 'target', label: 'Target word', hint: 'Lowercase letters a–z, 1 to 4 of them.' },
    { name: 'dictionary', label: 'Dictionary', hint: 'Up to 3 lowercase words of 1–6 letters, separated by commas or spaces. May be empty. Must not contain the target.' },
  ],
  limits: 'target: 1–4 letters; dictionary: 0–3 words of 1–6 letters, never the target itself. (The original allows a 21-letter target and 1,000 words; four letters keep all 16 keep-masks of the brute force inside the step budget.)',
  parse(raw): Parsed<In> {
    const t = lower(raw['target'], 'target', 4);
    if (!t.ok) return t;
    const d = wordList(raw['dictionary'], 'dictionary', { min: 0, max: 3, maxLen: 6 });
    if (!d.ok) return d;
    if (d.input.includes(t.input)) return err('dictionary', `The dictionary must not contain the target "${t.input}" itself — then no abbreviation could be unique.`);
    return { ok: true, input: { target: t.input, dictionary: d.input } };
  },
  oracle({ target, dictionary }) {
    const fits = (abbr: string, word: string): boolean => new RegExp(`^${abbr.replace(/[0-9]+/g, (n) => `.{${n}}`)}$`).test(word);
    const size = (abbr: string): number => abbr.replace(/[0-9]+/g, '#').length;
    const ok = allAbbreviations(target).filter((a) => !dictionary.some((w) => fits(a, w)));
    ok.sort((x, y) => size(x) - size(y) || (x < y ? -1 : x > y ? 1 : 0));
    return ok[0] ?? '';
  },
  format: (o) => o,
  pic: brutePic,
  brute: {
    name: 'Write out every abbreviation and test it on every word',
    idea: 'Each letter of the target is either kept or folded into a number, so a 4-letter target has 2^4 = 16 abbreviations. Write each one out as text, measure it, and walk it against every dictionary word to see whether that word fits it too. Keep the shortest one no word fits; on equal length keep the smaller string.',
    watch: ['mask', 's', 'len', 'w', 'hit', 'free', 'best', 'bestLen', 'out', 'run', 'i', 'word', 'p', 'q', 'num'],
    listing: `function solve({ target, dictionary }) {
  const m = target.length;
  let best = '';
  let bestLen = m + 1;
  let mask = 0;
  let s = '';
  let len = 0;
  let w = 0;
  let hit = false;
  let free = true;
  for (mask = 0; mask < (1 << m); mask++) {
    s = abbreviate(target, mask);
    len = s.replace(/[0-9]+/g, '#').length;
    free = true;
    for (w = 0; w < dictionary.length; w++) {
      hit = matches(s, dictionary[w]);
      if (hit) {
        free = false;
      }
    }
    if (free && (len < bestLen || (len === bestLen && s < best))) {
      best = s;
      bestLen = len;
    }
  }
  return best;
}
function abbreviate(word, mask) {
  let out = '';
  let run = 0;
  let i = 0;
  for (i = 0; i < word.length; i++) {
    if (((mask >> i) & 1) === 1) {
      if (run > 0) {
        out = out + run;
      }
      out = out + word[i];
      run = 0;
    } else {
      run++;
    }
  }
  if (run > 0) {
    out = out + run;
  }
  return out;
}
function matches(abbr, word) {
  let p = 0;
  let q = 0;
  let num = 0;
  while (p < abbr.length) {
    if (abbr[p] >= '0' && abbr[p] <= '9') {
      num = num * 10 + Number(abbr[p]);
      p++;
    } else {
      q = q + num;
      num = 0;
      if (q >= word.length || word[q] !== abbr[p]) {
        return false;
      }
      p++;
      q++;
    }
  }
  return q + num === word.length;
}`,
    notes: [
      header,
      N(2, 'Stores the target length m.', 'There are 2^m ways to keep or fold the letters, and m bounds every length.', 'm = target.length.', 'Reading target.length each time works too; a name reads better in the loop bound.', 'Naming the size of a search space.'),
      N(3, 'Starts the best abbreviation as empty.', 'Nothing has been found yet; the first unique one will replace it.', "best = '' (an empty string).", 'null would also mark "none yet" but then the string compare needs a guard.', 'Running best with a placeholder.'),
      N(4, 'Starts the best length one above any real length.', 'Every abbreviation has length at most m, so the first unique one is always shorter than m + 1.', 'bestLen = m + 1.', 'Infinity works equally well as the sentinel.', 'Running minimum with a sentinel value.'),
      N(5, 'Declares the keep-mask before the loop.', 'mask is watched on every step, so it is declared once up front.', 'Bit i of mask is 1 when letter i is kept as a letter.', 'A for-header declaration would hide it from the trace between passes.', 'Subset enumeration with a bitmask.'),
      N(6, 'Declares s, the abbreviation written out as text.', 'The brute force works on the text form: it is measured, compared and matched.', "s = '' until the first mask is written out.", 'Working on the mask only is the faster idea used by the optimal approach.', 'Holding a candidate in its final form.'),
      N(7, 'Declares len, the length of the current abbreviation.', 'Shorter is better, so each candidate is measured.', 'len counts letters plus whole numbers, each number counting once.', 'Measuring s.length would count "12" as two, which is wrong.', 'Scoring candidates.'),
      N(8, 'Declares the dictionary index w.', 'w is watched, so it is declared before its loop.', 'let w = 0, reused by the dictionary loop.', 'A for-header declaration would leave the trace blank between passes.', 'Loop counters shown in a trace.'),
      N(9, 'Declares hit, whether the current word fits the abbreviation.', 'The result of matches is stored first so the if below has no side effect.', 'let hit = false; overwritten per word.', 'Calling matches inside the if would run it twice in a traced run.', 'Keeping conditions free of side effects.'),
      N(10, 'Declares free, whether no word has fitted so far.', 'An abbreviation is usable only if every dictionary word fails to fit.', 'let free = true; set back to true per mask.', 'Counting hits would also work; a flag is all that is needed.', 'All-must-fail checks.'),
      N(11, 'Tries every keep-mask from 0 to 2^m - 1.', 'Each mask is one way to keep or fold the letters, so all abbreviations are visited.', 'mask counts up; 1 << m is 2^m.', 'Generating abbreviations by recursion gives the same set in a different order.', 'Enumerating all subsets of positions.'),
      N(12, 'Writes the abbreviation for this mask as text.', 'The brute force tests the text against the words, exactly as a person would.', 'abbreviate folds each run of dropped letters into its count.', 'Testing straight from the mask is faster but less literal.', 'Turning a bitmask into the object it describes.'),
      N(13, 'Measures the abbreviation.', 'Each number counts as one, however many digits it has.', 'Every run of digits is replaced by one # and the string length is taken.', 'Counting with a loop would do the same in more lines.', 'Measuring tokens instead of characters.'),
      N(14, 'Assumes the abbreviation is unique until a word fits it.', 'free must start true for every new mask.', 'free is set back to true.', 'Nothing simpler resets the flag.', 'Resetting a per-candidate flag.'),
      N(15, 'Visits every dictionary word.', 'Any one word that fits makes this abbreviation useless.', 'w runs over every index of the dictionary.', 'Stopping at the first hit would save work; the brute force checks them all.', 'Checking a candidate against every constraint.'),
      N(16, 'Checks whether this word fits the abbreviation.', 'If it does, the abbreviation does not single out the target.', 'matches walks the abbreviation and the word side by side.', 'A regular expression built from the abbreviation would also work.', 'Pattern-against-word matching.'),
      N(17, 'Tests the stored result.', 'A fitting word rules the abbreviation out.', 'hit is a plain true/false.', 'Putting the call in the condition would run it twice in a trace.', 'Branching on a stored result.'),
      N(18, 'Marks the abbreviation as not unique.', 'At least one dictionary word fits it.', 'free becomes false for this mask.', 'A break here would skip the remaining words; the brute force does not bother.', 'Recording a failed check.'),
      N(21, 'Checks whether this unique abbreviation beats the best so far.', 'Shorter wins; on equal length the smaller string wins, so the answer is fixed.', 'free must be true, then len < bestLen, or the same length and s < best by character codes.', 'Keeping the first one found on a tie would also be fixed, but depends on the scan order.', 'Running minimum with a tie-break.'),
      N(22, 'Records this abbreviation as the best.', 'It is unique and beats everything kept so far.', 'best takes the text of s.', 'Storing the mask instead would need it written out again at the end.', 'Updating a running best.'),
      N(23, 'Records its length.', 'Later candidates are compared with this length.', 'bestLen takes the value of len.', 'Recomputing it from best each time would repeat work.', 'Keeping the score with the best item.'),
      N(26, 'Returns the best abbreviation.', 'Every mask has been tried; the all-letters mask is always unique, so best is never empty.', 'best is a plain string.', 'Returning the mask would answer in a different form.', 'The end of an exhaustive search.'),
      N(28, 'Declares the helper that writes out an abbreviation from a keep-mask.', 'Both the length and the matching need the abbreviation as text.', 'It takes the word and the mask and returns a string.', 'Building it inline in solve would bury the main loop.', 'Turning a bitmask into text.'),
      N(29, 'Starts the abbreviation empty.', 'Letters and numbers are appended left to right.', "out = '' (an empty string).", 'An array joined at the end would also work.', 'Building a string piece by piece.'),
      N(30, 'Starts the count of dropped letters at zero.', 'Consecutive dropped letters become one number.', 'run goes back to 0.', 'Recording start positions of runs would also work.', 'Run-length encoding.'),
      N(31, 'Declares the position i before the loop.', 'i is watched, so it is declared once.', 'let i = 0, reused by the for loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(32, 'Visits every letter of the word.', 'Each position is either kept or dropped.', 'i runs from 0 to the last position.', 'Nothing smaller covers every position.', 'Walking a string by position.'),
      N(33, 'Checks whether letter i is kept.', 'Kept letters appear as themselves; dropped ones join the current run.', '(mask >> i) & 1 reads bit i of the mask.', 'mask & (1 << i) tests the same bit.', 'Reading one bit of a mask.'),
      N(34, 'Checks whether dropped letters are waiting to be written.', 'A run ends when a kept letter arrives.', 'run > 0 means at least one letter was dropped.', 'Writing the number as soon as a letter is dropped would split runs.', 'Closing a run of dropped letters.'),
      N(35, 'Writes the number of dropped letters.', 'The run is closed by the kept letter that follows.', 'out + run turns the number into text.', 'String(run) makes the conversion explicit; + does it already.', 'Emitting a run length.'),
      N(37, 'Writes the kept letter.', 'Kept letters stay as they are.', 'out + word[i], appended at the end.', 'Nothing simpler appends a letter.', 'Building a string.'),
      N(38, 'Resets the run of dropped letters.', 'The kept letter separates any earlier run from a later one.', 'run goes back to 0.', 'Nothing simpler resets the counter.', 'Run-length encoding.'),
      N(40, 'Counts one more dropped letter.', 'Letter i is folded into the current number.', 'run grows by one.', 'Nothing simpler records it.', 'Run-length encoding.'),
      N(43, 'Checks for a run left open at the end.', 'Dropped letters at the end have no kept letter after them to close the run.', 'run > 0 after the loop.', 'A sentinel kept letter would avoid this check but is not a real letter.', 'Flushing the last run.'),
      N(44, 'Writes the final number.', 'The dropped letters at the end must still be counted.', 'out + run; + turns run into digits.', 'Nothing simpler appends it.', 'Flushing the last run.'),
      N(46, 'Returns the abbreviation text.', 'solve measures and matches it.', 'out is a plain string.', 'Returning the length too would save a measurement.', 'Returning a built string.'),
      N(48, 'Declares the helper that tests whether a word fits an abbreviation.', 'A dictionary word that fits makes the abbreviation ambiguous.', 'It takes the abbreviation and the word and returns true or false.', 'A regular expression would do the same less visibly.', 'Matching a pattern against a word.'),
      N(49, 'Starts the position p in the abbreviation.', 'The abbreviation is read left to right.', 'p = 0, the first abbreviation character.', 'Splitting the abbreviation into tokens first would also work.', 'Two-pointer string walks.'),
      N(50, 'Starts the position q in the word.', 'Numbers jump q forward; letters must match at q.', 'q = 0, the first letter of the word.', 'Nothing simpler tracks the word position.', 'Two-pointer string walks.'),
      N(51, 'Starts the number being read at zero.', 'A number may have several digits.', 'num = 0; each digit extends it.', 'parseInt on a slice would need the slice found first.', 'Reading a number digit by digit.'),
      N(52, 'Keeps reading while the abbreviation has characters left.', 'Every character is either a digit or a letter to check.', 'p < abbr.length.', 'A for loop would need the p++ moved into both branches anyway.', 'Walking a string with a moving index.'),
      N(53, 'Checks whether the character is a digit.', 'Digits build a number; letters must match the word.', 'Comparing with the characters 0 and 9.', 'A regular expression test would also work.', 'Classifying characters.'),
      N(54, 'Adds this digit to the number.', 'Several digits make one number: "12" is twelve.', 'num * 10 + the digit value.', 'Number(abbr[p]) turns the character into its value.', 'Parsing decimal numbers.'),
      N(55, 'Moves to the next abbreviation character.', 'The digit has been used.', 'p grows by one, to the next character.', 'Nothing simpler advances the index.', 'Walking a string.'),
      N(57, 'Skips the letters the number stands for.', 'A number means "this many letters of any kind".', 'q moves forward by num.', 'Checking those letters is unnecessary: they may be anything.', 'Skipping wildcards.'),
      N(58, 'Clears the number.', 'It has been used and the next one starts fresh.', 'num goes back to 0.', 'Nothing simpler resets it.', 'Parsing numbers between letters.'),
      N(59, 'Checks that the letter exists in the word and equals the kept letter.', 'A kept letter must appear at exactly this position.', 'q past the end, or a different letter, means no fit.', 'Checking the length first would catch some cases earlier.', 'Matching fixed characters.'),
      N(60, 'Reports that the word does not fit.', 'One wrong or missing letter is enough.', 'Returns false straight away.', 'Finishing the walk would only waste steps.', 'Early exit on a failed match.'),
      N(62, 'Moves past the matched letter in the abbreviation.', 'This letter has been checked.', 'p grows by one, to the next character.', 'Nothing simpler advances it.', 'Two-pointer string walks.'),
      N(63, 'Moves past the matched letter in the word.', 'Both strings advance together on a letter.', 'q grows by one, to the next word letter.', 'Nothing simpler advances it.', 'Two-pointer string walks.'),
      N(66, 'Checks that the whole word has been covered.', 'A word that is longer or shorter than the abbreviation describes does not fit.', 'q + num must equal the word length exactly.', 'Comparing lengths before the walk would shortcut many words.', 'Final length check of a match.'),
    ],
    complexity: { time: 'O(2^m·n·m)', space: 'O(m)', reason: 'All 2^m abbreviations are written out (O(m) each) and walked against each of the n dictionary words (O(m) each); one abbreviation of length at most m is held at a time.' },
  },
  optimal: {
    name: 'Difference masks: test each keep-mask with one AND per word',
    idea: 'Only dictionary words of the same length can fit. For each, build a difference mask with bit i set where it differs from the target. A keep-mask singles out the target exactly when it keeps at least one differing position of every such word, that is when mask & diff is non-zero for all of them. Length is counted from the mask bits, and text is only written for real contenders. With no same-length word at all, the single number m is the answer.',
    watch: ['diffs', 'w', 'i', 'd', 'mask', 'ok', 'len', 's', 'best', 'bestLen', 'out', 'run'],
    pic: optimalPic,
    listing: `function solve({ target, dictionary }) {
  const m = target.length;
  const diffs = [];
  let w = 0;
  let i = 0;
  let d = 0;
  let mask = 0;
  let ok = true;
  let len = 0;
  let s = '';
  let best = '';
  let bestLen = m + 1;
  for (w = 0; w < dictionary.length; w++) {
    if (dictionary[w].length === m) {
      d = 0;
      for (i = 0; i < m; i++) {
        if (dictionary[w][i] !== target[i]) {
          d = d | (1 << i);
        }
      }
      diffs.push(d);
    }
  }
  if (diffs.length === 0) {
    return String(m);
  }
  for (mask = 0; mask < (1 << m); mask++) {
    ok = true;
    for (w = 0; w < diffs.length; w++) {
      if ((mask & diffs[w]) === 0) {
        ok = false;
        break;
      }
    }
    if (ok) {
      len = 0;
      for (i = 0; i < m; i++) {
        if (((mask >> i) & 1) === 1 || i === 0 || ((mask >> (i - 1)) & 1) === 1) {
          len++;
        }
      }
      if (len < bestLen) {
        best = abbreviate(target, mask);
        bestLen = len;
      } else if (len === bestLen) {
        s = abbreviate(target, mask);
        if (s < best) {
          best = s;
        }
      }
    }
  }
  return best;
}
function abbreviate(word, mask) {
  let out = '';
  let run = 0;
  let i = 0;
  for (i = 0; i < word.length; i++) {
    if (((mask >> i) & 1) === 1) {
      if (run > 0) {
        out = out + run;
      }
      out = out + word[i];
      run = 0;
    } else {
      run++;
    }
  }
  if (run > 0) {
    out = out + run;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Stores the target length m.', 'Only words of length m can fit, and there are 2^m keep-masks.', 'm = target.length.', 'Reading target.length each time works too; a name reads better.', 'Naming the size of a search space.'),
      N(3, 'Starts the list of difference masks.', 'Each same-length word becomes one number that says where it differs from the target.', 'An empty array; one mask is pushed per word.', 'Keeping the words themselves would mean comparing letters again for every mask.', 'Precomputing constraints as bitmasks.'),
      N(4, 'Declares the word index w before the loops.', 'w is watched and reused by two loops.', 'let w = 0, reused by both word loops.', 'Separate names per loop would also work; one name keeps the watch list short.', 'Loop counters shown in a trace.'),
      N(5, 'Declares the position index i before the loops.', 'i is watched and reused by two loops.', 'let i = 0, reused by every position loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares d, the difference mask being built.', 'It collects the differing positions of one word.', 'let d = 0; reset per word.', 'Building a list of positions is the same information, less compact.', 'Building a bitmask bit by bit.'),
      N(7, 'Declares the keep-mask before its loop.', 'mask is watched on every step.', 'Bit i set means letter i is kept as a letter.', 'A for-header declaration hides it between passes.', 'Subset enumeration with a bitmask.'),
      N(8, 'Declares ok, whether the mask separates the target from every word.', 'A mask is usable only if it passes every word.', 'let ok = true; reset per mask.', 'Counting the words it passes would also work.', 'All-must-pass checks.'),
      N(9, 'Declares len, the abbreviation length counted from the mask.', 'Length decides the answer, and it can be read off the bits without writing any text.', 'let len = 0; recounted per usable mask.', 'Writing the text and measuring it is the slower brute-force way.', 'Scoring candidates cheaply.'),
      N(10, 'Declares s, the text of a tying candidate.', 'On a tie the two strings must be compared.', "let s = '' until a tie happens.", 'Comparing masks instead would give a different, less natural order.', 'Tie-breaking by the final form.'),
      N(11, 'Starts the best abbreviation as empty.', 'The first usable mask will replace it.', "best = '' (an empty string).", 'null would need a guard before comparing.', 'Running best with a placeholder.'),
      N(12, 'Starts the best length above any real length.', 'Every abbreviation has length at most m.', 'bestLen = m + 1.', 'Infinity works equally well.', 'Running minimum with a sentinel.'),
      N(13, 'Visits every dictionary word once.', 'Each word is turned into a mask a single time, instead of once per keep-mask.', 'w runs over the dictionary.', 'Nothing smaller covers every word.', 'Preprocessing constraints once.'),
      N(14, 'Keeps only words as long as the target.', 'An abbreviation of the target describes exactly m letters, so other lengths never fit.', 'Compares the two lengths.', 'Matching them anyway would always fail, just more slowly.', 'Pruning constraints that can never bite.'),
      N(15, 'Starts this word’s difference mask empty.', 'The previous word’s bits must not carry over.', 'd goes back to 0 (no bits set).', 'Nothing simpler resets it.', 'Per-item resets.'),
      N(16, 'Visits every position of the word.', 'Each position may differ from the target.', 'i runs from 0 to m - 1.', 'Nothing smaller covers every position.', 'Comparing strings position by position.'),
      N(17, 'Checks whether this position differs from the target.', 'Keeping a differing letter is what rules this word out.', 'Compares the two letters at position i.', 'Nothing simpler compares them.', 'Finding where two strings differ.'),
      N(18, 'Sets bit i of the difference mask.', 'Position i is one where keeping the letter tells the words apart.', 'd | (1 << i) switches bit i on.', 'd + (1 << i) works too because the bit was off.', 'Building a bitmask.'),
      N(21, 'Saves this word’s difference mask.', 'The keep-mask loop tests against it.', 'diffs.push(d) appends the finished mask.', 'A Set would drop duplicates; repeats are harmless here.', 'Collecting constraints.'),
      N(24, 'Checks whether any same-length word exists.', 'Without one, nothing can clash, so folding every letter is safe.', 'diffs is empty when no word has length m.', 'Running the mask loop anyway would find the same answer, slower.', 'Short-cutting an unconstrained case.'),
      N(25, 'Returns the target length as a single number.', 'One number has length 1, the shortest possible, and nothing fits it but words of length m.', 'String(m) turns the length into text.', 'Nothing shorter exists.', 'Early exit for a trivial case.'),
      N(27, 'Tries every keep-mask from 0 to 2^m - 1.', 'Each mask is one abbreviation; all must be considered.', 'mask counts up; 1 << m is 2^m.', 'Visiting masks by increasing length would allow an early stop, at the cost of more code.', 'Enumerating all subsets of positions.'),
      N(28, 'Assumes the mask is usable until a word defeats it.', 'ok must start true for every mask.', 'ok is set back to true.', 'Nothing simpler resets it.', 'Resetting a per-candidate flag.'),
      N(29, 'Visits every difference mask.', 'The mask must separate the target from every same-length word.', 'w runs over diffs.', 'Nothing smaller covers every word.', 'Checking all constraints.'),
      N(30, 'Checks whether the mask keeps none of this word’s differing positions.', 'Then the word agrees with every kept letter, so it fits the abbreviation too.', 'mask & diffs[w] is 0 when they share no bit — one AND replaces a whole string walk.', 'Walking the abbreviation against the word is the brute-force way.', 'Testing set intersection with AND.'),
      N(31, 'Marks the mask as not usable.', 'At least one word fits it.', 'ok becomes false for this mask.', 'Nothing simpler records it.', 'Recording a failed check.'),
      N(32, 'Stops checking the other words.', 'One clash is enough to reject the mask.', 'break leaves the inner loop.', 'Checking the rest would only waste steps.', 'Early exit from a check loop.'),
      N(35, 'Continues only with a usable mask.', 'Only masks that no word fits can be the answer.', 'ok is a plain true/false.', 'Nothing simpler tests it.', 'Filtering candidates.'),
      N(36, 'Starts the length count.', 'It is rebuilt for every usable mask.', 'len goes back to 0.', 'Nothing simpler resets it.', 'Per-candidate scoring.'),
      N(37, 'Visits every position to count tokens.', 'Each kept letter and each run of dropped letters is one unit of length.', 'i runs from 0 to m - 1.', 'A bit trick could count runs without a loop, at the cost of clarity.', 'Counting runs in a bitmask.'),
      N(38, 'Checks whether position i starts a new unit.', 'A kept letter is a unit; a dropped letter starts a unit only if it opens a run.', 'Kept, or the first position, or the previous position kept.', 'Writing the text and measuring it gives the same count, slower.', 'Counting runs from boundaries.'),
      N(39, 'Counts one more unit of length.', 'Position i is a kept letter or the start of a number.', 'len grows by one.', 'Nothing simpler records it.', 'Tallying units of length.'),
      N(42, 'Checks whether this mask is strictly shorter than the best.', 'A shorter unique abbreviation always wins.', 'A plain comparison: len < bestLen.', 'Nothing simpler compares them.', 'Running minimum.'),
      N(43, 'Writes out this abbreviation as the new best.', 'Text is only produced for a real contender.', 'abbreviate turns the mask into text.', 'Writing every mask out is what the brute force does.', 'Deferring work until it is needed.'),
      N(44, 'Records the new best length.', 'Later masks are compared with it.', 'bestLen takes the value of len.', 'Nothing simpler records it.', 'Keeping the score with the best item.'),
      N(45, 'Handles a mask that ties with the best length.', 'Ties are broken by the smaller string, so the answer is fixed.', 'Only taken when len equals bestLen.', 'Keeping the first tie found would depend on the mask order.', 'Tie-breaking between equal scores.'),
      N(46, 'Writes out the tying abbreviation.', 'The two strings must be compared as text.', 'abbreviate turns the mask into text.', 'Comparing masks would give a different order.', 'Tie-breaking by the final form.'),
      N(47, 'Checks whether the tying string comes first in character order.', 'The smaller string is the stated tie-breaker; digits come before letters.', 's < best compares character codes.', 'localeCompare would also work for these characters.', 'Deterministic tie-breaking.'),
      N(48, 'Takes the smaller tying string as the best.', 'It wins the tie.', 'best takes the text of s.', 'Nothing simpler records it.', 'Updating a running best.'),
      N(53, 'Returns the best abbreviation.', 'All masks have been considered; keeping every letter is always usable, so best is never empty.', 'best is a plain string.', 'Returning the mask would answer in a different form.', 'The end of an exhaustive search.'),
      N(55, 'Declares the helper that writes out an abbreviation from a keep-mask.', 'Only contenders are written out, but they still need text.', 'It takes the word and the mask and returns a string.', 'Inlining it in solve would hide the main loop.', 'Turning a bitmask into text.'),
      N(56, 'Starts the abbreviation empty.', 'Letters and numbers are appended left to right.', "out = '' (an empty string).", 'An array joined at the end would also work.', 'Building a string piece by piece.'),
      N(57, 'Starts the count of dropped letters at zero.', 'Consecutive dropped letters become one number.', 'run goes back to 0.', 'Recording run start positions would also work.', 'Run-length encoding.'),
      N(58, 'Declares the position i before the loop.', 'i is watched, so it is declared once.', 'let i = 0, reused by every position loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(59, 'Visits every letter of the word.', 'Each position is either kept or dropped.', 'i runs from 0 to the last position.', 'Nothing smaller covers every position.', 'Walking a string by position.'),
      N(60, 'Checks whether letter i is kept.', 'Kept letters appear as themselves; dropped ones join the run.', '(mask >> i) & 1 reads bit i.', 'mask & (1 << i) tests the same bit.', 'Reading one bit of a mask.'),
      N(61, 'Checks whether dropped letters are waiting.', 'A kept letter closes the run before it.', 'run > 0 means letters are waiting.', 'Writing numbers eagerly would split runs.', 'Closing a run of dropped letters.'),
      N(62, 'Writes the number of dropped letters.', 'The run has just been closed.', 'out + run turns the number into text.', 'String(run) makes the conversion explicit.', 'Emitting a run length.'),
      N(64, 'Writes the kept letter.', 'Kept letters stay as they are.', 'out + word[i], appended at the end.', 'Nothing simpler appends it.', 'Building a string.'),
      N(65, 'Resets the run of dropped letters.', 'The kept letter separates runs.', 'run goes back to 0.', 'Nothing simpler resets it.', 'Run-length encoding.'),
      N(67, 'Counts one more dropped letter.', 'Letter i joins the current number.', 'run grows by one.', 'Nothing simpler records it.', 'Run-length encoding.'),
      N(70, 'Checks for a run left open at the end.', 'Trailing dropped letters have no kept letter to close them.', 'run > 0 after the loop.', 'A sentinel letter would avoid the check but is not real.', 'Flushing the last run.'),
      N(71, 'Writes the final number.', 'Trailing dropped letters still count.', 'out + run; + turns run into digits.', 'Nothing simpler appends it.', 'Flushing the last run.'),
      N(73, 'Returns the abbreviation text.', 'solve stores or compares it.', 'out is a plain string.', 'Returning the length too would duplicate the bit count.', 'Returning a built string.'),
    ],
    complexity: { time: 'O(n·m + 2^m·(n + m))', space: 'O(n + m)', reason: 'Each word becomes a difference mask once (O(n·m)); each of the 2^m keep-masks is then tested with one AND per word and measured in O(m), and text is written only for contenders. The masks take O(n) memory, the text O(m).' },
  },
  teaching: {
    statement: 'Abbreviate a word by replacing some runs of letters with their counts: "dove" can become "d2e", "3e" or "4", but two numbers may never sit side by side. The length of an abbreviation counts each kept letter and each number as one. Given a target and a dictionary of other words, find the shortest abbreviation of the target that no dictionary word could also be read as. A word fits an abbreviation when it has the right total length and agrees on every kept letter. If several shortest ones exist, return the one that comes first in character-code order (digits sort before letters).',
    inputFormat: 'target: one lowercase word. dictionary: zero or more lowercase words, none equal to the target.',
    outputFormat: 'One string: the shortest unique abbreviation of the target, the smallest in character order on a tie.',
    intuition: 'Only words of the same length matter. A word stays compatible with an abbreviation unless the abbreviation keeps a letter where that word differs from the target. So write down, per word, the set of differing positions as a bitmask; a keep-mask works exactly when it touches every one of those sets.',
    bruteForce: 'Write out all 2^m abbreviations and walk each against every dictionary word: O(2^m·n·m) time.',
    optimal: 'Turn each same-length word into a difference mask, then accept a keep-mask when mask & diff is non-zero for every word — one AND per word — and count its length from the bits: O(n·m + 2^m·(n + m)).',
    edgeCases: ['An empty dictionary, or no word of the target’s length → the answer is the single number m.', 'A one-letter target: the choices are "1" and the letter itself.', 'Dictionary words of other lengths never clash and can be ignored.', 'Several shortest abbreviations → the smaller string in character order is returned.'],
    mistakes: ['Measuring an abbreviation by its character count, so "12" counts as two.', 'Allowing two numbers next to each other ("1" + "1" for two dropped letters), which is the same as "2".', 'Comparing against dictionary words of a different length.'],
    hints: ['When can a dictionary word of the same length still fit an abbreviation? Think about which positions the abbreviation keeps.', 'If each word is reduced to the set of positions where it differs from the target, what must a keep-mask do to every such set?'],
    interview: 'Clarify the length rule (a number counts as one) and that only same-length words can clash. Present the difference-mask test: a keep-mask is valid iff it intersects every difference mask. For real sizes (m up to 21), also search masks in order of increasing length and prune with the smallest difference sets.',
  },
  examples: [
    { name: 'Tie broken by character order', raw: { target: 'ab', dictionary: 'cd' }, why: 'Both letters differ, so "a1", "1b" and "ab" all work with length 2; "1b" comes first because digits sort before letters.' },
    { name: 'Empty dictionary', raw: { target: 'pond', dictionary: '' }, why: 'With no other words, the whole target folds into the single number 4.' },
    { name: 'Three letters must stay', raw: { target: 'pond', dictionary: 'pone, bond, pood' }, why: 'Each word differs from "pond" in one place, so those three letters must be kept: "p1nd" and "pond" tie at length 4.' },
    { name: 'One-letter target', raw: { target: 'k', dictionary: 'z, kk' }, why: '"z" fits the abbreviation "1", so the letter itself must be kept; "kk" has a different length and never clashes.' },
    { name: 'Two kept letters, trailing number', raw: { target: 'tide', dictionary: 'ride, tile' }, why: '"ride" differs only at the t and "tile" only at the d, so both must be kept; "t1d1" and "t1de" tie at length 4 and "t1d1" wins on character order.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const m = rand() < 0.1 ? 4 : randInt(rand, 1, rand() < 0.35 ? 3 : 2);
    const target = randWord(rand, m, letters);
    const n = randInt(rand, 0, 3);
    const words: string[] = [];
    for (let k = 0; k < n; k++) {
      const len = rand() < 0.7 ? m : randInt(rand, 1, 6);
      const w = randWord(rand, len, letters);
      if (w !== target) words.push(w);
    }
    return { target, dictionary: words.join(', ') };
  },
});
