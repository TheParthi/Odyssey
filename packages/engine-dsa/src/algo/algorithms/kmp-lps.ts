import { randInt, word } from '../inputs.js';
import type { AlgorithmDef, Approach, Viz } from '../types.js';
import { N } from './maths/kit.js';
import { leetcode, tufCredit, tufPage } from './sources.js';

interface In {
  readonly s: string;
}

const listing = `function solve({ s }) {
  const lps = new Array(s.length).fill(0);
  let len = 0;
  for (let i = 1; i < s.length; ) {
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
  return lps;
}`;

const S = String;

/** Brute force: for every end position, try each prefix length from the longest down and compare letter by letter. */
const kmpBrute: Approach<In, number[]> = {
  key: 'brute',
  name: 'Compare every prefix with every suffix',
  idea: 'For each position i, try every proper prefix length k from i down to 1 and check whether the first k letters equal the k letters ending at i. The first k that matches is the longest. Nothing learned at one position is reused at the next, and each check reads up to k letters, so the work grows with the cube of the length.',
  listing: `function solve({ s }) {
  const lps = new Array(s.length).fill(0);
  for (let i = 1; i < s.length; i++) {
    for (let k = i; k > 0; k--) {
      if (s.slice(0, k) === s.slice(i - k + 1, i + 1)) {
        lps[i] = k;
        break;
      }
    }
  }
  return lps;
}`,
  syntaxLines: [8, 9, 10, 12],
  notes: [
    N(1, 'Declares the function and takes the string.', 'The table depends only on the string, so it is the only input.', 'The string is only read, never changed.', 'The same input as the optimal version, so both can be compared on any string.', 'Before any prefix-function based search.'),
    N(2, 'Creates the table with a 0 for every position.', 'A position where no prefix matches keeps its 0 without any extra write.', 'One slot per letter; lps[0] stays 0 because one letter has no proper prefix.', 'Filling with zeros up front keeps the "nothing found" case free.', 'Building a per-position answer table.'),
    N(3, 'Visits every end position from 1 onward.', 'Each position needs its own longest border, worked out from scratch here.', 'i is the last letter of the piece s[0..i] being examined.', 'Position 0 is skipped because its answer is always 0.', 'Filling a table one position at a time.'),
    N(4, 'Tries prefix lengths from the longest proper one down to 1.', 'Going from long to short means the first match found is the longest.', 'k starts at i, the longest length that is still shorter than i + 1 letters.', 'Counting down lets the search stop at the first success.', 'Looking for the largest value that passes a test.'),
    N(5, 'Checks whether the first k letters equal the k letters ending at i.', 'That is exactly the definition of a border of length k.', 'Both slices are copied and compared letter by letter, up to k letters of work.', 'Slices keep the idea readable; the hidden letter loop is what makes this O(m³).', 'The naive test for a prefix that is also a suffix.'),
    N(6, 'Records k as the longest border for position i.', 'Lengths were tried from longest to shortest, so this is the largest that works.', 'Writes into the table at position i.', 'Writing once, at the first success, keeps the answer the largest.', 'Recording a per-position result.'),
    N(7, 'Stops trying shorter lengths.', 'A shorter match would not be the longest, so it is not needed.', 'break leaves the k loop and moves on to the next i.', 'Leaving early is what makes counting down worthwhile.', 'Ending a search on its first success.'),
    N(11, 'Returns the finished table.', 'Every position now holds the length of its longest proper border.', 'Positions with no match kept their starting 0.', 'The same output as the optimal version.', 'The end of building a prefix table.'),
  ],
  complexity: { time: 'O(m³)', space: 'O(m)', reason: 'There are m positions, up to m lengths to try at each, and each check compares up to m letters. The slices and the table take O(m) space.' },
  run({ s }, t) {
    const lps: Array<number | null> = Array.from({ length: s.length }, (_, k) => (k === 0 ? 0 : null));
    let pi: number | null = null;
    let pj: number | null = null;
    const pic = (): Viz => ({ kind: 'text', text: s, i: pi, j: pj, table: lps, tableLabel: 'lps[i]: longest proper prefix of s[0..i] that is also a suffix of it' });
    t.emit('init', 2, `A table of ${S(s.length)} zero(s); lps[0] = 0 because one letter has no proper prefix.`, pic());
    for (let i = 1; i < s.length; i++) {
      pi = i;
      pj = null;
      lps[i] = 0;
      t.emit('position', 3, `Position i = ${S(i)}: look at the first ${S(i + 1)} letters, "${s.slice(0, i + 1)}".`, pic(), [['i', i]]);
      for (let k = i; k > 0; k--) {
        pi = i - k + 1;
        pj = k - 1;
        t.emit('length', 4, `Try length k = ${S(k)}.`, pic(), [['i', i], ['k', k]]);
        const same = s.slice(0, k) === s.slice(i - k + 1, i + 1);
        t.emit('compare', 5, `Is the prefix "${s.slice(0, k)}" equal to the suffix "${s.slice(i - k + 1, i + 1)}"? ${same ? 'Yes.' : 'No, try a shorter length.'}`, pic(), [['k', k], ['same', same]]);
        if (same) {
          lps[i] = k;
          t.emit('record', 6, `Record lps[${S(i)}] = ${S(k)}.`, pic(), [['i', i], ['k', k]]);
          t.emit('stop', 7, 'Longer lengths came first, so stop: this is the longest.', pic(), [['i', i]]);
          break;
        }
      }
    }
    pi = null;
    pj = null;
    t.emit('done', 11, `The finished table: lps = [${lps.map((v) => v ?? 0).join(', ')}].`, pic());
    return lps.map((v) => v ?? 0);
  },
};

export const kmpLps: AlgorithmDef<In, number[]> = {
  id: 'kmp-lps',
  title: 'KMP prefix table (LPS array)',
  source: tufCredit(172, 'KMP Algorithm or LPS array', 490, [
    tufPage('kmp-algorithm-or-lps-array', 'KMP Algorithm or LPS array'),
    leetcode('find-the-index-of-the-first-occurrence-in-a-string', 28, 'Find the Index of the First Occurrence in a String', 'related', 'it asks for the first place a pattern occurs in a text; Odyssey builds the prefix table that such a search runs on'),
  ]),
  optimalName: 'KMP: grow the border, fall back through the table',
  approaches: [kmpBrute],
  family: 'string',
  catalogueIds: ['t0172'],
  fields: [{ name: 's', label: 'Pattern', hint: 'Lowercase letters, up to 14.' }],
  limits: '1–14 lowercase letters.',
  parse(raw) {
    const s = word(raw['s'], 's', { min: 1, max: 14, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  run({ s }, t) {
    const lps: Array<number | null> = Array.from({ length: s.length }, (_, k) => (k === 0 ? 0 : null));
    let len = 0;
    let i = 1;
    const pic = (): Viz => ({ kind: 'text', text: s, i: i < s.length ? i : null, j: len, table: lps, tableLabel: 'lps[i]: longest proper prefix of s[0..i] that is also a suffix of it' });
    const vars = () => [['i', i], ['len', len]] as const;
    t.emit('init', 2, 'lps[0] is 0: a single letter has no proper prefix that is also a suffix.', pic(), vars());
    t.emit('init', 3, 'len is the length of the prefix currently matched against the text ending at i. It starts at 0.', pic(), vars());
    t.emit('loop', 4, s.length > 1 ? 'Fill lps[1] onward. i only moves forward; len moves back only through the table.' : 'There is only one letter: nothing more to fill.', pic(), vars());
    while (i < s.length) {
      const same = s[i] === s[len];
      t.emit('compare', 5, `Compare s[${String(i)}] = "${s[i] ?? ''}" with s[${String(len)}] = "${s[len] ?? ''}", the letter after the matched prefix: ${same ? 'equal' : 'different'}.`, pic(), vars());
      if (same) {
        len++;
        t.emit('extend', 6, `The match grows: the first ${String(len)} letter(s) equal the ${String(len)} ending at i.`, pic(), vars());
        lps[i] = len;
        t.emit('record', 7, `Record lps[${String(i)}] = ${String(len)}.`, pic(), vars());
        i++;
        t.emit('advance', 8, `Move on to i = ${String(i)}.`, pic(), vars());
      } else if (len > 0) {
        const back = lps[len - 1] ?? 0;
        t.emit('fallback?', 9, `They differ, but a prefix of length ${String(len)} was matched, so a shorter one may still work.`, pic(), vars());
        const was = len;
        len = back;
        t.emit('fallback', 10, `Fall back to len = lps[${String(was - 1)}] = ${String(back)}: the longest border of the ${String(was)} letter(s) matched so far. Nothing is re-read; i stays put.`, pic(), vars());
      } else {
        lps[i] = 0;
        t.emit('zero', 12, `They differ and nothing is matched: lps[${String(i)}] = 0.`, pic(), vars());
        i++;
        t.emit('advance', 13, `Move on to i = ${String(i)}.`, pic(), vars());
      }
    }
    t.emit('done', 16, `The finished table: lps = [${lps.join(', ')}].`, pic(), vars());
    return lps.map((v) => v ?? 0);
  },
  oracle({ s }) {
    // For each end position, try every proper prefix length directly.
    return [...s].map((_, i) => {
      const w = s.slice(0, i + 1);
      for (let k = i; k > 0; k--) if (w.slice(0, k) === w.slice(w.length - k)) return k;
      return 0;
    });
  },
  format: (o) => `[${o.join(', ')}]`,
  listing,
  syntaxLines: [11, 14, 15, 17],
  notes: [
    { line: 1, what: 'Declares the function and takes the pattern.', why: 'KMP’s preprocessing depends only on the pattern, not on the text it will search.', how: '`s` is only read.', choice: 'Computing the table separately, so one table serves any number of searches.', when: 'Before searching a long text for a pattern without backtracking.' },
    { line: 2, what: 'Creates the table, all zeros.', why: 'lps[i] is the length of the longest proper prefix of s[0..i] that is also a suffix of it — how much of a match survives a mismatch.', how: 'lps[0] is always 0.', choice: 'Filling with 0 means the "nothing matches" case needs no extra write (line 12 writes it anyway for clarity).', when: 'Building any prefix-function table.' },
    { line: 3, what: 'Starts with nothing matched.', why: '`len` is the length of the prefix that currently matches the letters ending just before i.', how: 'It grows by 1 on a match and falls back through the table on a mismatch.', choice: 'One integer of state, which is the whole trick of KMP.', when: 'Tracking a partial match.' },
    { line: 4, what: 'Loops over positions 1 onward, without a fixed step.', why: 'On a fallback i must stay where it is and try again with a shorter prefix.', how: 'i is advanced inside the body, on lines 8 and 13.', choice: 'A `for` with no increment (some write `while`) so the two advancing branches are explicit.', when: 'Loops that advance only on some branches.' },
    { line: 5, what: 'Compares the next letter with the letter after the matched prefix.', why: 'If they match, the border extends by one letter.', how: '`s[len]` is the letter just after the current prefix.', choice: 'Comparing against `s[len]` reuses the pattern as its own text — it is matched against itself.', when: 'The comparison step of KMP.' },
    { line: 6, what: 'Extends the match by one.', why: 'The prefix of length len + 1 now equals the suffix ending at i.', how: 'Adds 1 to the matched length.', choice: 'Growing by exactly one per match is what bounds the total work.', when: 'Extending a partial match.' },
    { line: 7, what: 'Records the border length for position i.', why: 'It is the longest such prefix: len was already the longest for i − 1.', how: 'Writes into the table.', choice: 'Writing immediately because i will not be visited again.', when: 'Recording a result per position.' },
    { line: 8, what: 'Moves to the next position.', why: 'Position i is finished.', how: 'i increases by 1.', choice: 'Advancing only after recording.', when: 'Advancing a scan.' },
    { line: 9, what: 'On a mismatch with something matched, tries a shorter prefix.', why: 'A shorter border of the matched prefix may still extend.', how: 'Only taken when len > 0.', choice: 'Falling back instead of restarting from 0 is the difference between KMP and the naive method.', when: 'Recovering from a partial-match failure.' },
    { line: 10, what: 'Falls back to the longest border of the matched prefix.', why: 'Any shorter candidate must itself be a border of the matched prefix, and lps already knows the longest one.', how: 'Reads the table for position len − 1; i does not move.', choice: 'Reusing the table being built — every entry read here was filled earlier.', when: 'The KMP failure transition.' },
    { line: 12, what: 'Nothing matches: this position’s border is 0.', why: 'No prefix, not even one letter, ends here.', how: 'Writes 0 into lps[i].', choice: 'Explicit even though the table already holds 0, so the case reads clearly.', when: 'The base case of the fallback chain.' },
    { line: 13, what: 'Moves to the next position.', why: 'Position i is finished.', how: 'i increases by 1.', choice: 'Same as line 8, on the other path.', when: 'Advancing a scan.' },
    { line: 16, what: 'Returns the table.', why: 'A KMP search uses it to skip ahead on every mismatch.', how: 'One number per position.', choice: 'Returning the table; the search itself is the same loop run over the text.', when: 'End of KMP preprocessing.' },
  ],
  complexity: { time: 'O(m)', space: 'O(m)', reason: 'i moves forward m − 1 times; len rises by at most 1 each time i moves and every fallback lowers it, so fallbacks total at most m. One table entry per letter.' },
  teaching: {
    statement: 'For a string s, compute for every position i the length of the longest proper prefix of s[0..i] that is also a suffix of s[0..i]. This table drives the Knuth–Morris–Pratt search. (The TakeUForward entry asks for the search itself — every 0-based index where a pattern starts in a text; Odyssey keeps this problem on the table that search is built from, and the search is the same loop run over the text.)',
    inputFormat: 'A string of lowercase letters.',
    outputFormat: 'One number per position.',
    intuition: 'Match the string against itself. When the next letter fails, you do not start over: the part you had matched has its own border, recorded earlier, and you continue from there.',
    bruteForce: 'For each position, try every prefix length from the longest down and compare the prefix with the suffix letter by letter: O(m³) in the worst case.',
    optimal: 'Grow the current border on a match, fall back through the table on a mismatch. O(m).',
    edgeCases: ['One letter: the table is just [0].', 'All letters the same: 0, 1, 2, ….', 'No repeated letters: all zeros.'],
    mistakes: ['Advancing i on a fallback, which skips positions.', 'Falling back to `len - 1` instead of `lps[len - 1]`.', 'Allowing the whole string as its own prefix (it must be proper).'],
    hints: ['If the first len letters match the letters ending at i − 1, what single check extends that to i?', 'When that check fails, which shorter prefixes could still work?', 'Where have you already stored the answer to that?'],
    interview: 'Define "border", walk "abacabab", argue the O(m) bound from len’s rises and falls, and show how the same loop searches a text.',
  },
  examples: [
    { name: 'With fallbacks', raw: { s: 'abacabab' }, why: 'At indices 3 and 7 the match breaks and len falls back through the table; the answer is [0, 0, 1, 0, 1, 2, 3, 2].' },
    { name: 'All the same letter', raw: { s: 'kkkkk' }, why: 'Every comparison matches: 0, 1, 2, 3, 4.' },
    { name: 'No repeats', raw: { s: 'mnop' }, why: 'Every comparison fails with nothing matched: all zeros.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The loop never runs.' },
  ],
  generate(rand) {
    return { s: Array.from({ length: randInt(rand, 1, 14) }, () => 'ab'[randInt(rand, 0, 1)] ?? 'a').join('') };
  },
};
