import { randInt } from '../../inputs.js';
import type { Tracer } from '../../tracer.js';
import type { AlgorithmDef, Approach, LineNote, Viz } from '../../types.js';
import { leetcode, tufCredit, tufPage } from '../sources.js';
import { lower, randWord, textViz } from '../basics/kit.js';
import { N } from '../maths/kit.js';

/**
 * The A2Z sheet's prefix-function problems (Odyssey sheet positions 491–492): the shortest
 * palindrome made by adding letters in front, and the longest happy prefix. Both reuse the KMP
 * prefix table (see ../kmp-lps.ts) on a cleverly chosen string.
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const rev = (s: string) => [...s].reverse().join('');
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

interface Str {
  readonly s: string;
}

const fn = (does: string) =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with an object holding the string s.',
    'The input object is destructured so the string can be used by its name.',
    'A plain function keeps the idea visible; no class or helper object is needed.',
    'Any computation that looks for a prefix with a special property.',
  );

/** Shared notes for the prefix-table loop, with the line numbers it sits at in each listing. */
function lpsLoopNotes(first: number, of: string): LineNote[] {
  const L = (k: number) => first + k;
  return [
    N(L(0), `Creates the prefix table for ${of}, all zeros.`, 'lps[i] will hold the longest proper prefix of the first i + 1 letters that is also their suffix.', 'One slot per letter; lps[0] stays 0 because one letter has no proper prefix.', 'Filling with 0 means the "nothing matches" case needs no extra write.', 'Building any prefix-function table.'),
    N(L(1), 'Starts with nothing matched.', 'len is the length of the prefix that currently matches the letters ending just before i.', 'It grows by 1 on a match and falls back through the table on a mismatch.', 'One integer of state is the whole trick of KMP.', 'Tracking a partial match of a string against itself.'),
    N(L(2), 'Loops over positions 1 onward, without a fixed step.', 'On a fallback i must stay where it is and try again with a shorter prefix.', 'i is moved forward inside the body, only on the two advancing branches.', 'A for with no increment makes the two advancing branches explicit.', 'Loops that advance only on some branches.'),
    N(L(3), 'Compares the next letter with the letter just after the matched prefix.', 'If they are equal, the border grows by one letter.', 'The letter after a matched prefix of length len sits at index len.', 'The string is matched against itself, so no second text is needed.', 'The comparison step of KMP.'),
    N(L(4), 'Extends the match by one letter.', 'The prefix of length len + 1 now equals the suffix ending at i.', 'Adds 1 to the matched length.', 'Growing by exactly one per match is what bounds the total work.', 'Extending a partial match.'),
    N(L(5), 'Records the border length for position i.', 'It is the longest one, because len was already the longest for i − 1.', 'Writes the current len into the table.', 'Writing at once, because i will not be visited again.', 'Recording a result per position.'),
    N(L(6), 'Moves on to the next position.', 'Position i is finished once its table entry is written.', 'i increases by 1.', 'Advancing only after recording keeps the table complete.', 'Advancing a scan after a match.'),
    N(L(7), 'On a mismatch with something matched, tries a shorter prefix.', 'A shorter border of the matched prefix may still extend.', 'Only taken when len is above 0.', 'Falling back instead of restarting is what makes KMP linear.', 'Recovering from a partial-match failure.'),
    N(L(8), 'Falls back to the longest border of the matched prefix.', 'Any shorter candidate must itself be a border of the matched prefix, and the table already knows the longest one.', 'Reads lps[len − 1]; i does not move.', 'Reusing entries already filled earlier in the same table.', 'The KMP failure transition.'),
    N(L(10), 'Nothing matches here, so this position keeps its 0 and the scan moves on.', 'No prefix, not even one letter, ends at i.', 'i increases by 1; the table already holds 0.', 'No write is needed because the table started as zeros.', 'The base case of the fallback chain.'),
  ];
}

/** Traces the prefix-table loop of `t`, emitting at lines first..first+10 of a listing. */
function traceLps(t: Tracer, text: string, first: number, label: string, extra: () => ReadonlyArray<readonly [string, unknown]> = () => []): number[] {
  const lps: Array<number | null> = Array.from({ length: text.length }, (_, k) => (k === 0 ? 0 : null));
  let len = 0;
  let i = 1;
  const pic = (): Viz => ({ kind: 'text', text, i: i < text.length ? i : null, j: len, table: lps, tableLabel: label });
  const vars = (): Array<readonly [string, unknown]> => [['i', i], ['len', len], ...extra()];
  t.emit('init', first, `A prefix table of ${S(text.length)} slot(s); lps[0] = 0 because one letter has no proper prefix.`, pic(), vars());
  t.emit('init', first + 1, 'len = 0: no prefix is matched yet.', pic(), vars());
  t.emit('loop', first + 2, text.length > 1 ? 'Fill lps[1] onward. i only moves forward; len moves back only through the table.' : 'There is only one letter, so there is nothing more to fill.', pic(), vars());
  while (i < text.length) {
    const same = text[i] === text[len];
    t.emit('compare', first + 3, `Compare "${text[i] ?? ''}" at i = ${S(i)} with "${text[len] ?? ''}" at ${S(len)}, the letter after the matched prefix: ${same ? 'equal' : 'different'}.`, pic(), vars());
    if (same) {
      len++;
      t.emit('extend', first + 4, `The match grows to ${S(len)} letter(s).`, pic(), vars());
      lps[i] = len;
      t.emit('record', first + 5, `Record lps[${S(i)}] = ${S(len)}.`, pic(), vars());
      i++;
      t.emit('advance', first + 6, `Move on to i = ${S(i)}.`, pic(), vars());
    } else if (len > 0) {
      t.emit('fallback?', first + 7, `They differ, but ${S(len)} letter(s) were matched, so a shorter prefix may still work.`, pic(), vars());
      const was = len;
      len = lps[len - 1] ?? 0;
      t.emit('fallback', first + 8, `Fall back to len = lps[${S(was - 1)}] = ${S(len)}; i stays at ${S(i)}.`, pic(), vars());
    } else {
      lps[i] = 0;
      i++;
      t.emit('zero', first + 10, `Nothing matched: lps[${S(i - 1)}] stays 0. Move on to i = ${S(i)}.`, pic(), vars());
    }
  }
  return lps.map((v) => v ?? 0);
}

// ───────────────────────────── 491. Shortest palindrome by adding letters in front ─────────────────────────────

const shortPalBrute: Approach<Str, string> = {
  key: 'brute',
  name: 'Try each prefix, longest first, for a palindrome',
  idea: 'The letters that must be added are the reverse of whatever follows the longest palindromic prefix. Try prefixes from the whole string down, checking each with two pointers; the first palindrome wins. Each check costs up to n letter comparisons, so the worst case is about n² / 2.',
  listing: `function solve({ s }) {
  for (let end = s.length; end > 1; end--) {
    let lo = 0;
    let hi = end - 1;
    while (lo < hi && s[lo] === s[hi]) {
      lo++;
      hi--;
    }
    if (lo >= hi) {
      const add = [...s.slice(end)].reverse().join('');
      return add + s;
    }
  }
  return [...s.slice(1)].reverse().join('') + s;
}`,
  syntaxLines: [8, 12, 13, 15],
  notes: [
    fn('returns the shortest palindrome made by adding letters in front of s'),
    N(2, 'Tries each prefix length, from the whole string down to 2 letters.', 'The longer the palindromic prefix, the fewer letters must be added, so the first one found is best.', 'end is one past the last letter of the prefix s[0..end − 1].', 'A one-letter prefix is always a palindrome, so it is handled after the loop.', 'Searching for the largest value that passes a test.'),
    N(3, 'Puts the left pointer on the first letter of the prefix.', 'A palindrome reads the same from both ends, so the two ends are compared first.', 'lo starts at index 0.', 'Two pointers avoid building a reversed copy of every prefix.', 'Checking a palindrome in place.'),
    N(4, 'Puts the right pointer on the last letter of the prefix.', 'Its partner for comparison is the first letter.', 'hi starts at end − 1.', 'Same two-pointer setup for every prefix.', 'Checking a palindrome in place.'),
    N(5, 'Moves inward while the two letters agree.', 'A pair that disagrees proves the prefix is not a palindrome.', 'Stops when the pointers meet or cross, or at the first mismatch.', 'Combining both conditions in one loop keeps the check short.', 'The inner loop of a two-pointer palindrome test.'),
    N(6, 'Steps the left pointer one letter right.', 'The outer pair matched, so the next pair inward is checked.', 'lo grows by exactly 1.', 'Both pointers move together so they stay mirror images.', 'Walking two pointers towards each other.'),
    N(7, 'Steps the right pointer one letter left.', 'It mirrors the left pointer around the middle of the prefix.', 'hi shrinks by exactly 1.', 'Moving both keeps lo + hi fixed at end − 1.', 'Walking two pointers towards each other.'),
    N(9, 'Checks whether the pointers met without a mismatch.', 'Only then is the whole prefix a palindrome.', 'lo >= hi means every mirrored pair was equal.', 'Testing the pointers avoids a separate flag.', 'Reading the result of a two-pointer test.'),
    N(10, 'Builds the letters to add: everything after the prefix, reversed.', 'Placing them in front mirrors the tail, and the palindromic prefix sits in the middle.', 'Slices from end to the finish, reverses and joins.', 'Spreading into an array handles the reverse simply.', 'Completing a palindrome around a known centre.'),
    N(11, 'Returns the added letters followed by s.', 'This is the shortest such palindrome, because the prefix was the longest.', 'Plain string concatenation.', 'Returning at once ends both loops.', 'Ending a search on its first success.'),
    N(14, 'No prefix longer than one letter is a palindrome: add all but the first letter, reversed.', 'A single letter is always a palindrome, so this is the fallback.', 'Reverses s from index 1 and puts it in front of s.', 'Handled outside the loop so the loop never tests one-letter prefixes.', 'The case where nothing better was found.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n prefixes are tried and each two-pointer check reads up to n / 2 pairs. The answer string takes O(n) space.' },
  run({ s }, t) {
    let end = s.length;
    let lo: number | null = null;
    let hi: number | null = null;
    const pic = (): Viz =>
      textViz(
        [{ label: 's', text: s, hot: lo !== null && hi !== null ? [lo, hi] : [], off: range(end, s.length) }],
        'grey: letters after the prefix being tested; highlighted: the pair being compared',
      );
    for (; end > 1; end--) {
      lo = null;
      hi = null;
      t.emit('prefix', 2, `Test the prefix "${s.slice(0, end)}" (${S(end)} letters).`, pic(), [['end', end]]);
      let l = 0;
      lo = l;
      t.emit('lo', 3, 'lo = 0, the first letter of the prefix.', pic(), [['lo', l]]);
      let h = end - 1;
      hi = h;
      t.emit('hi', 4, `hi = ${S(h)}, the last letter of the prefix.`, pic(), [['hi', h]]);
      for (;;) {
        const go = l < h && s[l] === s[h];
        t.emit(
          'while',
          5,
          l >= h ? 'The pointers have met: every pair matched.' : go ? `s[${S(l)}] = "${s[l] ?? ''}" equals s[${S(h)}] = "${s[h] ?? ''}": move inward.` : `s[${S(l)}] = "${s[l] ?? ''}" differs from s[${S(h)}] = "${s[h] ?? ''}": stop.`,
          pic(),
          [['lo', l], ['hi', h]],
        );
        if (!go) break;
        l++;
        lo = l;
        t.emit('lo++', 6, `lo moves to ${S(l)}.`, pic(), [['lo', l]]);
        h--;
        hi = h;
        t.emit('hi--', 7, `hi moves to ${S(h)}.`, pic(), [['hi', h]]);
      }
      t.emit('check', 9, l >= h ? `"${s.slice(0, end)}" is a palindrome.` : `"${s.slice(0, end)}" is not a palindrome; try a shorter prefix.`, pic(), [['lo', l], ['hi', h]]);
      if (l >= h) {
        const add = rev(s.slice(end));
        t.emit('add', 10, `Reverse the ${S(s.length - end)} letter(s) after it: add = ${q(add)}.`, pic(), [['add', add]]);
        t.emit('return', 11, `Return ${q(add + s)}.`, pic(), [['answer', add + s]]);
        return add + s;
      }
    }
    lo = null;
    hi = null;
    end = 1;
    const out = rev(s.slice(1)) + s;
    t.emit('fallback', 14, `Only the first letter is a palindromic prefix: put the rest reversed in front, giving ${q(out)}.`, pic(), [['answer', out]]);
    return out;
  },
};

export const shortestPalindrome: AlgorithmDef<Str, string> = {
  id: 'shortest-palindrome',
  title: 'Shortest palindrome by adding letters in front',
  source: tufCredit(336, 'Shortest Palindrome', 491, [tufPage('shortest-palindrome', 'Shortest Palindrome'), leetcode('shortest-palindrome', 214, 'Shortest Palindrome')]),
  family: 'string',
  catalogueIds: ['t0336'],
  fields: [{ name: 's', label: 'String', hint: 'Lowercase letters, 1 to 12.' }],
  limits: '1–12 lowercase letters. (The original allows up to 10,000; Odyssey stops at 12 so the joined string and its table fit in the picture.)',
  parse(raw) {
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  optimalName: 'KMP prefix table on s + "#" + reverse(s)',
  approaches: [shortPalBrute],
  listing: `function solve({ s }) {
  const t = s + '#' + [...s].reverse().join('');
  const lps = new Array(t.length).fill(0);
  let len = 0;
  for (let i = 1; i < t.length; ) {
    if (t[i] === t[len]) {
      len++;
      lps[i] = len;
      i++;
    } else if (len > 0) {
      len = lps[len - 1];
    } else {
      i++;
    }
  }
  const keep = lps[t.length - 1];
  const add = [...s.slice(keep)].reverse().join('');
  return add + s;
}`,
  syntaxLines: [12, 14, 15, 19],
  notes: [
    fn('returns the shortest palindrome made by adding letters in front of s'),
    N(2, 'Joins s, a separator and s reversed into one string t.', 'A prefix of s that is also a suffix of reverse(s) is exactly a palindromic prefix of s.', 'The "#" never occurs in s, so no match can run across the middle.', 'One prefix table on t answers the question in linear time.', 'Turning a palindrome question into a border question.'),
    ...lpsLoopNotes(3, 't'),
    N(16, 'Reads the border length at the last position of t.', 'It is the length of the longest prefix of s that equals a suffix of reverse(s), so the longest palindromic prefix.', 'The last table entry; it can never exceed s.length because of the "#".', 'Only this one entry is needed from the whole table.', 'Reading the answer out of a prefix table.'),
    N(17, 'Builds the letters to add: everything after that prefix, reversed.', 'Mirroring the tail in front makes the whole string read the same both ways.', 'Slices from keep to the end, reverses and joins.', 'Spreading into an array handles the reverse simply.', 'Completing a palindrome around a known centre.'),
    N(18, 'Returns the added letters followed by s.', 'The palindromic prefix was the longest, so as few letters as possible were added.', 'Plain string concatenation.', 'The same output as the brute force.', 'The end of the KMP method.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'The joined string has 2n + 1 letters and the prefix-table loop is linear in its length. The joined string and its table take O(n) space.' },
  run({ s }, t) {
    const r = rev(s);
    const text = `${s}#${r}`;
    t.emit('join', 2, `t = ${q(s)} + "#" + ${q(r)} = ${q(text)}.`, { kind: 'text', text, i: null, j: null, table: Array.from({ length: text.length }, () => null), tableLabel: 'lps[i]: longest proper prefix of t[0..i] that is also a suffix of it' });
    const lps = traceLps(t, text, 3, 'lps[i]: longest proper prefix of t[0..i] that is also a suffix of it');
    const keep = lps[text.length - 1] ?? 0;
    const done = (): Viz => ({ kind: 'text', text, i: null, j: keep, table: lps, tableLabel: 'lps[i]: longest proper prefix of t[0..i] that is also a suffix of it' });
    t.emit('keep', 16, `keep = lps[${S(text.length - 1)}] = ${S(keep)}: the longest palindromic prefix of s is ${q(s.slice(0, keep))}.`, done(), [['keep', keep]]);
    const add = rev(s.slice(keep));
    t.emit('add', 17, add === '' ? 'Nothing follows that prefix: s is already a palindrome, so add = "".' : `Reverse the letters after it: add = ${q(add)}.`, done(), [['add', add]]);
    t.emit('return', 18, `Return ${q(add + s)}.`, done(), [['answer', add + s]]);
    return add + s;
  },
  oracle({ s }) {
    // Put the last k letters, reversed, in front for k = 0, 1, 2, … and stop at the first palindrome.
    for (let k = 0; k <= s.length; k++) {
      const cand = rev(s.slice(s.length - k)) + s;
      if (cand === rev(cand)) return cand;
    }
    return rev(s) + s;
  },
  format: (o) => q(o),
  teaching: {
    statement: 'Given a string s, add as few letters as possible to the front of s so that the result is a palindrome, and return that palindrome.',
    inputFormat: 'A string s of lowercase letters (at least one letter).',
    outputFormat: 'The shortest palindrome that ends with s, as a string.',
    intuition: 'Whatever you add in front must mirror the end of s. The part of s you do not need to mirror is its longest prefix that is already a palindrome, so the whole problem is: find the longest palindromic prefix.',
    bruteForce: 'Check prefixes from the longest down with two pointers and stop at the first palindrome: O(n²).',
    optimal: 'A prefix of s that is a palindrome equals a suffix of reverse(s). Build s + "#" + reverse(s), compute its KMP prefix table, and read the last entry: that is the length of the longest palindromic prefix. O(n).',
    edgeCases: ['s is a single letter: it is already a palindrome.', 's is already a palindrome: nothing is added.', 'No palindromic prefix longer than one letter: all but the first letter is added, reversed.'],
    mistakes: ['Forgetting the separator, so a border can run past the middle and become longer than s.', 'Adding the reversed prefix instead of the reversed tail after it.', 'Searching for the longest palindrome anywhere in s rather than one that starts at index 0.'],
    hints: ['Which part of s can stay unmatched in the middle of the final palindrome?', 'How would you check "this prefix of s is a palindrome" using reverse(s)?', 'Which tool finds the longest prefix of one string that is also a suffix of another?'],
    interview: 'State the reduction to the longest palindromic prefix, give the O(n²) two-pointer check, then the s + "#" + reverse(s) prefix-table trick and why the separator matters. Mention rolling hashes as another linear-time route.',
  },
  examples: [
    { name: 'Long palindromic prefix', raw: { s: 'racecarxy' }, why: '"racecar" is the longest palindromic prefix, so only "yx" is added: "yxracecarxy".' },
    { name: 'Only one letter works', raw: { s: 'pqr' }, why: 'No prefix longer than "p" is a palindrome, so "rq" is added: "rqpqr". The brute force ends after its loop.' },
    { name: 'Fallback in the table', raw: { s: 'abab' }, why: '"aba" is the longest palindromic prefix, so "b" is added: "babab". The table falls back once while matching across the "#".' },
    { name: 'Already a palindrome', raw: { s: 'noon' }, why: 'The whole string is a palindrome, so nothing is added.' },
    { name: 'One letter', raw: { s: 'w' }, why: 'A single letter is a palindrome on its own.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const r = rand();
    if (r < 0.2) {
      const half = randWord(rand, Math.ceil(n / 2), 'abc');
      return { s: (half + rev(half.slice(0, Math.floor(n / 2)))).slice(0, 12) };
    }
    return { s: randWord(rand, n, r < 0.6 ? 'ab' : 'abc') };
  },
};

// ───────────────────────────── 492. Longest happy prefix ─────────────────────────────

const happyLabel = 'lps[i]: longest proper prefix of s[0..i] that is also a suffix of it';

const happyBrute: Approach<Str, string> = {
  key: 'brute',
  name: 'Try every length, longest first',
  idea: 'Try each proper prefix length from n − 1 down to 1 and compare the prefix with the suffix of the same length. The first match is the answer. Each comparison reads up to n letters, so the worst case is about n² / 2.',
  listing: `function solve({ s }) {
  for (let len = s.length - 1; len > 0; len--) {
    if (s.slice(0, len) === s.slice(s.length - len)) {
      return s.slice(0, len);
    }
  }
  return '';
}`,
  syntaxLines: [5, 6, 8],
  notes: [
    fn('returns the longest proper prefix of s that is also a suffix of s'),
    N(2, 'Tries each proper prefix length, longest first.', 'The first length that works is then the longest, so the search can stop there.', 'len runs from s.length − 1 down to 1; the whole string is not allowed.', 'Counting down lets the function return at the first success.', 'Looking for the largest value that passes a test.'),
    N(3, 'Compares the first len letters with the last len letters.', 'That is exactly what "prefix that is also a suffix" means.', 'Both slices are copied and compared letter by letter.', 'Slices keep the idea readable; the hidden letter loop is what makes this quadratic.', 'The naive border test.'),
    N(4, 'Returns that prefix.', 'Longer lengths were tried first and failed, so this one is the longest.', 'Slices the first len letters of s.', 'Returning at once ends the search.', 'Ending a search on its first success.'),
    N(7, 'Returns the empty string when no length worked.', 'No proper prefix of s is also its suffix, which the task answers with "".', 'Reached for one-letter strings too, where the loop never runs.', 'An empty string rather than null keeps the return type a string.', 'The "not found" case of a search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n − 1 lengths are tried and each comparison reads up to n letters. The two slices take O(n) space.' },
  run({ s }, t) {
    let len = 0;
    const pic = (): Viz =>
      textViz(
        [
          { label: 'prefix', text: s, hot: range(0, len), off: range(len, s.length) },
          { label: 'suffix', text: s, hot: range(s.length - len, s.length), off: range(0, s.length - len) },
        ],
        'highlighted: the prefix and the suffix being compared',
      );
    for (len = s.length - 1; len > 0; len--) {
      t.emit('length', 2, `Try length ${S(len)}.`, pic(), [['len', len]]);
      const same = s.slice(0, len) === s.slice(s.length - len);
      t.emit('compare', 3, `Is the prefix ${q(s.slice(0, len))} equal to the suffix ${q(s.slice(s.length - len))}? ${same ? 'Yes.' : 'No, try a shorter length.'}`, pic(), [['len', len], ['same', same]]);
      if (same) {
        t.emit('return', 4, `Return ${q(s.slice(0, len))}, the longest happy prefix.`, pic(), [['answer', s.slice(0, len)]]);
        return s.slice(0, len);
      }
    }
    len = 0;
    t.emit('none', 7, s.length === 1 ? 'A single letter has no proper prefix: return "".' : 'No length worked: there is no happy prefix, so return "".', pic(), [['answer', '']]);
    return '';
  },
};

export const longestHappyPrefix: AlgorithmDef<Str, string> = {
  id: 'longest-happy-prefix',
  title: 'Longest happy prefix',
  source: tufCredit(432, 'Longest happy prefix', 492, [tufPage('longest-happy-prefix', 'Longest happy prefix'), leetcode('longest-happy-prefix', 1392, 'Longest Happy Prefix')]),
  family: 'string',
  catalogueIds: ['t0432'],
  fields: [{ name: 's', label: 'String', hint: 'Lowercase letters, 1 to 14.' }],
  limits: '1–14 lowercase letters. (The original allows up to 10,000; Odyssey stops at 14 so the string and its table fit in the picture.)',
  parse(raw) {
    const s = lower(raw['s'], 's', 14);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  optimalName: 'KMP prefix table, last entry',
  approaches: [happyBrute],
  listing: `function solve({ s }) {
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
      i++;
    }
  }
  return s.slice(0, lps[s.length - 1]);
}`,
  syntaxLines: [11, 13, 14, 16],
  notes: [
    fn('returns the longest proper prefix of s that is also a suffix of s'),
    ...lpsLoopNotes(2, 's'),
    N(15, 'Returns the prefix whose length is the last table entry.', 'lps at the last position is the longest proper prefix of the whole string that is also its suffix.', 'Slices that many letters from the start; a 0 gives the empty string.', 'Only the last entry is needed, but it depends on all the earlier ones.', 'Reading a border of the whole string from its prefix table.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'i moves forward n − 1 times and every fallback undoes an earlier rise of len, so the loop does at most about 2n steps. One table entry per letter.' },
  run({ s }, t) {
    const lps = traceLps(t, s, 2, happyLabel);
    const k = lps[s.length - 1] ?? 0;
    const ans = s.slice(0, k);
    t.emit('return', 15, k === 0 ? 'The last entry is 0: no proper prefix is also a suffix, so return "".' : `The last entry is ${S(k)}: return ${q(ans)}.`, { kind: 'text', text: s, i: null, j: k, table: lps, tableLabel: happyLabel }, [['answer', ans]]);
    return ans;
  },
  oracle({ s }) {
    // Keep every length whose prefix and suffix agree, then take the largest.
    let best = '';
    for (let k = 1; k < s.length; k++) if (s.startsWith(s.slice(s.length - k))) best = s.slice(0, k);
    return best;
  },
  format: (o) => q(o),
  teaching: {
    statement: 'A happy prefix of a string s is a non-empty prefix that is also a suffix of s, but is not the whole string. Return the longest happy prefix of s, or an empty string if there is none.',
    inputFormat: 'A string s of lowercase letters (at least one letter).',
    outputFormat: 'The longest happy prefix, as a string; "" when there is none.',
    intuition: 'This is exactly the last entry of the KMP prefix table: the longest proper prefix of the whole string that is also its suffix. Build the table and read the final number.',
    bruteForce: 'Try every length from n − 1 down and compare the prefix with the suffix directly: O(n²).',
    optimal: 'Build the KMP prefix table in one linear pass and return the first lps[n − 1] letters. O(n).',
    edgeCases: ['A single letter: no proper prefix exists, so the answer is "".', 'All letters the same: the answer is all but one letter.', 'No repeated border at all: the answer is "".'],
    mistakes: ['Allowing the whole string as its own prefix, which is not proper.', 'Returning the length instead of the prefix itself.', 'Taking the maximum of the whole table instead of its last entry.'],
    hints: ['Which entry of the KMP prefix table talks about the whole string?', 'If you only had brute force, in which order should you try lengths so you can stop early?', 'What should a one-letter string return?'],
    interview: 'Recognise the task as the last prefix-function value, build the table in O(n) and explain the fallback. Mention a rolling hash comparing prefix and suffix hashes as an alternative with a small collision risk.',
  },
  examples: [
    { name: 'Overlapping border', raw: { s: 'xyzxyzx' }, why: 'The prefix "xyzx" ends the string too, overlapping itself; the table climbs 1, 2, 3, 4.' },
    { name: 'Fallback in the table', raw: { s: 'abacab' }, why: 'At the "c" the match breaks and the table falls back; the answer is "ab".' },
    { name: 'All the same letter', raw: { s: 'cccc' }, why: 'Every proper prefix is also a suffix, so the longest is "ccc".' },
    { name: 'No happy prefix', raw: { s: 'mnop' }, why: 'No prefix is also a suffix: the answer is "".' },
    { name: 'One letter', raw: { s: 'q' }, why: 'A single letter has no proper prefix: the answer is "".' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 14);
    if (rand() < 0.3) {
      const unit = randWord(rand, randInt(rand, 1, 4), 'abc');
      return { s: unit.repeat(Math.ceil(n / unit.length)).slice(0, n) };
    }
    return { s: randWord(rand, n, 'ab') };
  },
};
