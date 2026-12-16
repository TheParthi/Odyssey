import { randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed, Viz } from '../../types.js';
import { hashViz, lower, randWord, textViz } from '../basics/kit.js';
import { N, credit } from '../maths/kit.js';

/**
 * The A2Z sheet's substring problems (Odyssey sheet positions 165–167): counting substrings whose
 * letters could be rearranged into a palindrome, the longest palindromic substring, and the sum
 * of beauty of all substrings.
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const fn = (args: string, does: string) =>
  N(
    1,
    `Declares solve, which ${does}.`,
    `The playground and the tests call solve with ${args}.`,
    'The input object is destructured so the string can be used by its name.',
    'A plain function keeps the idea visible; no class or helper object is needed.',
    'Any small computation over the substrings of one string.',
  );

interface Str {
  readonly s: string;
}

// ───────────────────────────── Count substrings with at most one odd letter ─────────────────────────────

const LETTERS = 'abcdefghij';
const oddLetters = (mask: number) => [...LETTERS].filter((_, b) => (mask & (1 << b)) !== 0).join('');
const desc = (mask: number) => `${S(mask)} (odd: ${oddLetters(mask) || 'none'})`;

const oddBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Every substring, with a running parity mask',
  idea: 'Fix each start, extend the end one letter at a time, and keep a 10-bit mask whose bit is on when that letter has appeared an odd number of times. A substring qualifies when at most one bit is on. It looks at all n(n + 1) / 2 substrings, which is too slow for long strings.',
  listing: `function solve({ s }) {
  let count = 0;
  for (let i = 0; i < s.length; i++) {
    let mask = 0;
    for (let j = i; j < s.length; j++) {
      mask ^= 1 << (s.charCodeAt(j) - 97);
      if ((mask & (mask - 1)) === 0) {
        count++;
      }
    }
  }
  return count;
}`,
  syntaxLines: [9, 10, 11, 13],
  notes: [
    fn('the string of letters a–j', 'counts the substrings in which at most one letter appears an odd number of times'),
    N(2, 'Starts the count of qualifying substrings at zero.', 'Nothing has been checked yet, so nothing has been counted.', 'A let, because it grows inside the loops.', 'A list of the substrings themselves would cost memory for nothing; only the number is asked for.', 'Counting how many items pass a test.'),
    N(3, 'Chooses where the substring starts, from the first letter to the last.', 'Every substring has exactly one start, so trying all starts reaches all of them.', 'A counting loop over i from 0 to s.length − 1.', 'The optimal approach never fixes a start; it pairs prefixes through a map instead.', 'Enumerating every substring of a string.'),
    N(4, 'Resets the parity mask for the new start.', 'The substring starting at i is empty so far, so every letter count is even.', 'mask = 0 means all ten bits are off: no letter is odd.', 'Ten separate counters would work, but only odd or even matters, and one bit holds that.', 'Tracking odd/even counts of a small alphabet.'),
    N(5, 'Extends the substring to end at j, one letter further each pass.', 'Each pass gives the next longer substring from the same start.', 'A counting loop over j from i to the last index.', 'Re-counting the letters of each substring from scratch would add another loop: O(n³).', 'Growing a window from a fixed left end.'),
    N(6, 'Flips the bit of the letter at j.', 'One more copy of that letter turns its count from even to odd or from odd to even.', 'XOR with 1 << (code − 97) toggles exactly that letter\'s bit; "a" is bit 0, "j" is bit 9.', 'An array of counts plus a % 2 test does the same with more work per check.', 'Parity tracking with bit masks.'),
    N(7, 'Tests whether at most one bit is on.', 'A substring qualifies when at most one letter has an odd count.', 'mask & (mask − 1) clears the lowest set bit; the result is 0 only when mask had zero or one bit on.', 'Counting the set bits in a loop works but takes up to ten steps.', 'Checking "is this a power of two or zero" in one step.'),
    N(8, 'Counts this substring.', 'It passed the test, so it is one of the substrings asked for.', 'count++ adds one in place.', 'Nothing simpler fits here; the substring itself is not needed.', 'Counting matches during an enumeration.'),
    N(12, 'Returns the number of qualifying substrings.', 'Every start and every end has been tried.', 'A plain return of the running count.', 'Nothing else is left to compute once the loops end.', 'The end of an exhaustive count.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Two nested loops visit all n(n + 1) / 2 substrings, each in constant time thanks to the running mask; only a few numbers are stored.' },
  run({ s }, t) {
    const pic = (i: number, j: number, mask: number): Viz =>
      textViz([
        { label: 's', text: s, hot: j >= i ? range(i, j + 1) : [], done: range(0, i) },
        { label: 'odd letters', text: oddLetters(mask) },
      ]);
    let count = 0;
    t.emit('init', 2, 'count = 0: no substring has been counted yet.', pic(0, -1, 0), [['count', 0]]);
    for (let i = 0; ; i++) {
      t.emit('start', 3, i < s.length ? `i = ${S(i)}: substrings that start at ${q(s[i] ?? '')}.` : `i = ${S(i)}: every start has been tried.`, pic(i, -1, 0), [['i', i], ['count', count]]);
      if (i >= s.length) break;
      let mask = 0;
      t.emit('reset', 4, 'mask = 0: the empty substring has no odd letters.', pic(i, -1, 0), [['mask', 0]]);
      for (let j = i; ; j++) {
        t.emit('end', 5, j < s.length ? `j = ${S(j)}: the substring ${q(s.slice(i, j + 1))}.` : `j = ${S(j)}: no more ends for start ${S(i)}.`, pic(i, Math.min(j, s.length - 1), mask), [['j', j]]);
        if (j >= s.length) break;
        mask ^= 1 << ((s.charCodeAt(j) || 97) - 97);
        t.emit('flip', 6, `Flip the bit for ${q(s[j] ?? '')}: mask = ${desc(mask)}.`, pic(i, j, mask), [['mask', mask]]);
        const ok = (mask & (mask - 1)) === 0;
        t.emit('test', 7, ok ? `${q(s.slice(i, j + 1))} has at most one odd letter: it counts.` : `${q(s.slice(i, j + 1))} has odd letters ${q(oddLetters(mask))}: more than one, so it does not count.`, pic(i, j, mask), [['mask', mask]]);
        if (ok) {
          count++;
          t.emit('count', 8, `count goes up to ${S(count)}.`, pic(i, j, mask), [['count', count]]);
        }
      }
    }
    t.emit('return', 12, `Every substring has been checked: ${S(count)} qualify.`, pic(s.length, -1, 0), [['answer', count]]);
    return count;
  },
};

export const countOneOddSubstrings: AlgorithmDef<Str, number> = {
  id: 'count-substrings-one-odd-letter',
  title: 'Count substrings with at most one odd letter count',
  source: credit(1383, 'Count Number of Substrings', 165, 'count-number-of-substring'),
  family: 'string',
  catalogueIds: ['t1383'],
  fields: [{ name: 's', label: 'Text', hint: 'Lowercase letters a to j only, up to 12.' }],
  limits: '1–12 letters, each from a to j. (The original allows 100,000 letters; twelve keeps every step visible.)',
  parse(raw): Parsed<Str> {
    const w = word(raw['s'], 's', { min: 1, max: 12, alphabet: /^[a-j]+$/, describe: 'lowercase letters a to j' });
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Prefix parity masks in a hash map',
  approaches: [oddBrute],
  listing: `function solve({ s }) {
  const seen = new Map([[0, 1]]);
  let mask = 0;
  let count = 0;
  for (const ch of s) {
    mask ^= 1 << (ch.charCodeAt(0) - 97);
    count += seen.get(mask) ?? 0;
    for (let b = 0; b < 10; b++) {
      count += seen.get(mask ^ (1 << b)) ?? 0;
    }
    seen.set(mask, (seen.get(mask) ?? 0) + 1);
  }
  return count;
}`,
  syntaxLines: [10, 12, 14],
  notes: [
    fn('the string of letters a–j', 'counts the substrings in which at most one letter appears an odd number of times'),
    N(2, 'Creates the map from prefix mask to how many prefixes had it, holding the empty prefix.', 'The empty prefix (mask 0) lets substrings that start at index 0 be counted like any other.', 'new Map([[0, 1]]) starts with key 0 seen once.', 'An array of 1,024 counters (one per possible mask) works too, since there are only ten letters.', 'Prefix-sum counting with a map of earlier prefixes.'),
    N(3, 'Starts the running prefix mask at zero.', 'Before any letter is read, every count is even.', 'Bit b of mask is on when letter b has been seen an odd number of times so far.', 'Ten counters would work, but only odd or even matters, and one bit holds that.', 'Parity tracking with bit masks.'),
    N(4, 'Starts the answer at zero.', 'No substring has been counted yet.', 'A let, because it grows for every letter read.', 'Nothing to precompute; the count builds up as prefixes are paired.', 'Counting pairs as they are discovered.'),
    N(5, 'Reads the letters one at a time, left to right.', 'Each letter ends a new prefix, and every substring ending here is the gap between this prefix and an earlier one.', 'for…of walks the characters of the string in order.', 'An index loop works the same; the index itself is not needed here.', 'One pass over a sequence with prefix bookkeeping.'),
    N(6, 'Flips the bit of the letter just read.', 'The prefix now holds one more copy of that letter, so its parity changes.', 'XOR with 1 << (code − 97) toggles exactly that letter\'s bit.', 'Keeping counts and taking % 2 later does the same with more work.', 'Parity tracking with bit masks.'),
    N(7, 'Adds the earlier prefixes with exactly the same mask.', 'If two prefixes have equal masks, the letters between them all appear an even number of times.', 'seen.get(mask) ?? 0 reads the count, or 0 when this mask is new.', 'Comparing with every earlier prefix one by one is the O(n²) brute force.', 'Counting subarrays whose XOR or sum hits a target.'),
    N(8, 'Tries each of the ten letters as the one allowed odd letter.', 'A substring with exactly one odd letter is the gap between two prefixes whose masks differ in one bit.', 'A counting loop over b from 0 to 9, one per letter a to j.', 'With 26 letters this loop would run 26 times; the alphabet size sets its cost.', 'Counting near-matches that differ in one position.'),
    N(9, 'Adds the earlier prefixes whose mask differs from this one only in bit b.', 'Between such a prefix and this one, only letter b has an odd count.', 'mask ^ (1 << b) flips bit b; the map says how many prefixes had that mask.', 'Checking every earlier prefix for a one-bit difference would be quadratic again.', 'Lookups for "one edit away" keys.'),
    N(11, 'Records the current prefix mask in the map.', 'Later letters will pair with this prefix as their left end.', 'The count for this mask goes up by one; a new mask starts at one.', 'Recording before the lookups would pair the prefix with itself and count an empty substring.', 'Keeping a frequency map of what has been seen so far.'),
    N(13, 'Returns the number of qualifying substrings.', 'Every end position has been paired with every matching earlier prefix.', 'A plain return of the running count.', 'Nothing else is left to compute after the single pass.', 'The end of a one-pass count.'),
  ],
  complexity: { time: 'O(10 · n)', space: 'O(min(n, 1024))', reason: 'One pass over n letters with eleven map lookups each; the map holds at most one entry per distinct mask, and ten letters allow only 1,024 masks.' },
  run({ s }, t) {
    const seen = new Map<number, number>([[0, 1]]);
    const masks = [0];
    const pic = (hot: number | null, found: boolean | null): Viz =>
      hashViz(
        masks,
        [...seen].map(([k, v]) => [S(k), S(v)] as const),
        masks.length - 1,
        hot === null ? null : S(hot),
        found,
      );
    t.emit('map', 2, 'seen = {0: 1}: the empty prefix, with every count even, has been seen once.', pic(0, true), [['seen', 'Map(1)']]);
    let mask = 0;
    t.emit('mask', 3, 'mask = 0: before reading anything, no letter has an odd count.', pic(null, null), [['mask', 0]]);
    let count = 0;
    t.emit('count', 4, 'count = 0: no substring has been counted yet.', pic(null, null), [['count', 0]]);
    for (let idx = 0; idx < s.length; idx++) {
      const ch = s[idx] ?? 'a';
      t.emit('read', 5, `Read s[${S(idx)}] = ${q(ch)}: now count the substrings that end here.`, pic(null, null), [['ch', ch]]);
      mask ^= 1 << (ch.charCodeAt(0) - 97);
      masks.push(mask);
      t.emit('flip', 6, `Flip the bit for ${q(ch)}: the prefix mask is ${desc(mask)}.`, pic(mask, null), [['mask', mask]]);
      const same = seen.get(mask) ?? 0;
      count += same;
      t.emit(
        'same',
        7,
        same > 0
          ? `${S(same)} earlier prefix(es) had mask ${S(mask)}: each leaves a substring with every count even. count = ${S(count)}.`
          : `No earlier prefix had mask ${S(mask)}, so no all-even substring ends here. count = ${S(count)}.`,
        pic(mask, same > 0),
        [['count', count]],
      );
      for (let b = 0; ; b++) {
        t.emit('letter', 8, b < 10 ? `b = ${S(b)}: let ${q(LETTERS[b] ?? '')} be the one odd letter.` : 'b = 10: all ten letters have been tried.', pic(null, null), [['b', b]]);
        if (b >= 10) break;
        const want = mask ^ (1 << b);
        const c = seen.get(want) ?? 0;
        count += c;
        t.emit(
          'one-odd',
          9,
          c > 0
            ? `${S(c)} earlier prefix(es) had mask ${S(want)}: the gap has only ${q(LETTERS[b] ?? '')} odd. count = ${S(count)}.`
            : `No earlier prefix had mask ${S(want)}: nothing added for ${q(LETTERS[b] ?? '')}.`,
          pic(want, c > 0),
          [['count', count]],
        );
      }
      seen.set(mask, (seen.get(mask) ?? 0) + 1);
      t.emit('store', 11, `Record mask ${S(mask)}: seen ${S(seen.get(mask) ?? 0)} time(s) so far.`, pic(mask, true), [['seen', `Map(${S(seen.size)})`]]);
    }
    t.emit('return', 13, `Every letter has been read: ${S(count)} substrings qualify.`, pic(null, null), [['answer', count]]);
    return count;
  },
  oracle({ s }) {
    // Count each substring's letters directly and look at how many counts are odd.
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j <= s.length; j++) {
        const counts = new Map<string, number>();
        for (const c of s.slice(i, j)) counts.set(c, (counts.get(c) ?? 0) + 1);
        const odd = [...counts.values()].filter((v) => v % 2 === 1).length;
        if (odd <= 1) total += 1;
      }
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string made of the letters a to j, count its non-empty substrings in which at most one letter appears an odd number of times. Substrings at different positions are counted separately, even if their text is the same.',
    inputFormat: 'One string of 1 to 12 lowercase letters, each from a to j.',
    outputFormat: 'One whole number: how many substrings qualify.',
    intuition: 'Only odd or even matters for each letter, so a 10-bit mask describes a prefix. The substring between two prefixes has the XOR of their masks, so it qualifies when the two masks are equal or differ in exactly one bit.',
    bruteForce: 'Fix every start, extend the end one letter at a time with a running mask, and test "at most one bit on" each time: O(n²).',
    optimal: 'Walk the string once, keep a map from prefix mask to how often it was seen, and for each new prefix add the counts of the same mask and of the ten masks one bit away: O(10 · n).',
    edgeCases: ['One letter: the only substring qualifies, so the answer is 1.', 'All letters different: only the single letters qualify, so the answer is n.', 'One letter repeated: every substring qualifies, n(n + 1) / 2 of them.'],
    mistakes: ['Forgetting to seed the map with the empty prefix (mask 0), which misses every substring that starts at index 0.', 'Storing the current mask before the lookups, which pairs a prefix with itself and counts empty substrings.', 'Using a 32-bit count when n is 100,000: the answer can reach about 5 × 10⁹.'],
    hints: ['Does the exact count of each letter matter, or only whether it is odd?', 'If you know the parity of every letter in two prefixes, what do you know about the letters between them?', 'How many masks are one flip away from a given mask?'],
    interview: 'Say that "at most one odd count" means the letters can be rearranged into a palindrome, then reduce it to prefix XOR pairs. Mention the 1,024-slot array as a faster map, and that the count needs 64 bits.',
  },
  examples: [
    { name: 'Short mixed word', raw: { s: 'aba' }, why: 'Four substrings qualify: the three single letters and "aba"; "ab" and "ba" have two odd letters.' },
    { name: 'Pairs of letters', raw: { s: 'aabb' }, why: 'Nine of the ten substrings qualify; only "ab" has both letters odd.' },
    { name: 'One letter', raw: { s: 'j' }, why: 'The smallest input: one substring, and it qualifies.' },
    { name: 'All different', raw: { s: 'abcdefghij' }, why: 'Every letter of the alphabet once: only the ten single letters qualify.' },
  ],
  generate(rand) {
    const letters = rand() < 0.7 ? 'abc' : LETTERS;
    return { s: randWord(rand, randInt(rand, 1, 12), letters) };
  },
};

// ───────────────────────────── Longest palindromic substring ─────────────────────────────

const palBrute: Approach<Str, string> = {
  key: 'brute',
  name: 'Check every substring',
  idea: 'Cut out every substring, and when it is longer than the best so far, check whether it reads the same reversed. There are about n² / 2 substrings and each check costs up to n, so it is O(n³).',
  listing: `function solve({ s }) {
  let best = '';
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const sub = s.slice(i, j + 1);
      if (sub.length > best.length && sub === [...sub].reverse().join('')) {
        best = sub;
      }
    }
  }
  return best;
}`,
  syntaxLines: [8, 9, 10, 12],
  notes: [
    fn('the string', 'returns the longest substring that reads the same forwards and backwards'),
    N(2, 'Starts with no answer: the empty string.', 'Any single letter is longer, so the first substring checked replaces it.', 'A let, because a longer palindrome replaces it later.', 'Starting with s[0] works too, since every single letter is a palindrome.', 'Seeding a running best.'),
    N(3, 'Chooses where the substring starts, left to right.', 'Every substring has one start; trying them in order makes the leftmost of equal-length answers win.', 'A counting loop over i.', 'The optimal approach loops over centres instead of starts.', 'Enumerating substrings.'),
    N(4, 'Chooses where the substring ends, at or after the start.', 'Together with i, this reaches every substring.', 'A counting loop over j from i to the last index.', 'Looping j from the end backwards could stop early, but the plain order is easier to follow.', 'Enumerating substrings.'),
    N(5, 'Cuts out the substring from i to j.', 'It is the candidate to test.', 's.slice(i, j + 1): the end index is exclusive, hence the + 1.', 'Comparing characters in place avoids the copy, at the cost of a second loop.', 'Taking a substring by its two ends.'),
    N(6, 'Checks that it is longer than the best and is a palindrome.', 'Only a longer palindrome can improve the answer; a tie keeps the earlier one.', 'The length test comes first, so the costly reverse runs only for longer candidates.', 'Checking the palindrome first would do the expensive work for candidates that cannot win.', 'Short-circuit tests that put the cheap check first.'),
    N(7, 'Keeps the candidate as the new best.', 'It is a palindrome longer than any found before.', 'A plain assignment of the substring.', 'Storing only i and the length would avoid holding a copy; the text is clearer here.', 'Updating a running best.'),
    N(11, 'Returns the longest palindrome found.', 'Every substring has been considered.', 'A plain return of the running best.', 'Nothing else is left once every substring has been tried.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'About n² / 2 substrings, each copied and reversed in up to n steps; one copy of up to n characters exists at a time.' },
  run({ s }, t) {
    let best = '';
    let bestAt = -1;
    const pic = (i: number, j: number): Viz =>
      textViz([
        { label: 's', text: s, hot: j >= i ? range(i, j + 1) : [], done: bestAt < 0 ? [] : range(bestAt, bestAt + best.length) },
        { label: 'best', text: best },
      ]);
    t.emit('init', 2, 'best = "": no palindrome found yet.', pic(0, -1), [['best', '']]);
    for (let i = 0; ; i++) {
      t.emit('start', 3, i < s.length ? `i = ${S(i)}: substrings starting at ${q(s[i] ?? '')}.` : `i = ${S(i)}: every start has been tried.`, pic(i, -1), [['i', i]]);
      if (i >= s.length) break;
      for (let j = i; ; j++) {
        t.emit('end', 4, j < s.length ? `j = ${S(j)}: the substring from ${S(i)} to ${S(j)}.` : `j = ${S(j)}: no more ends for start ${S(i)}.`, pic(i, -1), [['j', j]]);
        if (j >= s.length) break;
        const sub = s.slice(i, j + 1);
        t.emit('cut', 5, `sub = ${q(sub)}, ${S(sub.length)} character(s).`, pic(i, j), [['sub', sub]]);
        const longer = sub.length > best.length;
        const pal = longer && sub === [...sub].reverse().join('');
        t.emit(
          'test',
          6,
          !longer
            ? `${q(sub)} is not longer than ${q(best)}, so the palindrome test is skipped.`
            : pal
              ? `${q(sub)} is longer than ${q(best)} and reads the same reversed.`
              : `${q(sub)} is longer, but reversed it is ${q([...sub].reverse().join(''))}: not a palindrome.`,
          pic(i, j),
          [['sub', sub], ['best', best]],
        );
        if (pal) {
          best = sub;
          bestAt = i;
          t.emit('keep', 7, `best = ${q(best)}.`, pic(i, j), [['best', best]]);
        }
      }
    }
    t.emit('return', 11, `The longest palindrome is ${q(best)}.`, pic(0, -1), [['answer', best]]);
    return best;
  },
};

export const longestPalindromicSubstring: AlgorithmDef<Str, string> = {
  id: 'longest-palindromic-substring',
  title: 'Longest palindromic substring',
  source: credit(30, 'Longest Palindromic Substring', 166, 'longest-palindromic-substring'),
  family: 'string',
  catalogueIds: ['t0030'],
  fields: [{ name: 's', label: 'Text', hint: 'Letters (a–z, A–Z) and digits, up to 12. Upper and lower case count as different.' }],
  limits: '1–12 letters or digits. (The original allows 1,000; twelve keeps every expansion visible.) When several longest palindromes tie, the leftmost is returned.',
  parse(raw): Parsed<Str> {
    const w = word(raw['s'], 's', { min: 1, max: 12, alphabet: /^[a-zA-Z0-9]+$/, describe: 'letters a–z, A–Z and digits 0–9' });
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Expand around every centre',
  approaches: [palBrute],
  listing: `function solve({ s }) {
  let start = 0;
  let len = 1;
  for (let c = 0; c < 2 * s.length - 1; c++) {
    let lo = Math.floor(c / 2);
    let hi = lo + (c % 2);
    while (lo >= 0 && hi < s.length && s[lo] === s[hi]) {
      lo--;
      hi++;
    }
    if (hi - lo - 1 > len) {
      start = lo + 1;
      len = hi - lo - 1;
    }
  }
  return s.slice(start, start + len);
}`,
  syntaxLines: [10, 14, 15, 17],
  notes: [
    fn('the string', 'returns the longest substring that reads the same forwards and backwards'),
    N(2, 'Remembers where the best palindrome starts, first at index 0.', 'A single letter is always a palindrome, so s[0] is a valid answer before any search.', 'Only the start and length are kept, not a copy of the text.', 'Keeping the substring itself works but copies text on every improvement.', 'Tracking a best window by its ends.'),
    N(3, 'Remembers the best length, first 1.', 'Any palindrome found later must be longer than 1 to matter.', 'A let, updated when a longer palindrome appears.', 'Starting at 0 also works but needs the first centre to set it.', 'Seeding a running maximum.'),
    N(4, 'Visits every possible centre: each letter, and each gap between two letters.', 'Odd-length palindromes centre on a letter; even-length ones centre on a gap. There are 2n − 1 centres.', 'Even c means the letter at c / 2; odd c means the gap after letter (c − 1) / 2.', 'Two separate loops, one for odd and one for even, do the same with more code.', 'Problems where both odd and even lengths are possible.'),
    N(5, 'Puts the left end on the centre.', 'Expansion starts from the middle and moves outwards.', 'Math.floor(c / 2) is the letter at or just before the centre.', 'Inserting separator characters between letters (as Manacher does) removes the odd/even split.', 'Centre-out searches.'),
    N(6, 'Puts the right end on the centre too, or one letter to the right for a gap.', 'For an odd centre both ends start on the same letter; for a gap they start on its two neighbours.', 'c % 2 is 0 or 1, so hi is lo or lo + 1.', 'Writing an if for the two cases is longer but says the same.', 'Handling odd and even windows together.'),
    N(7, 'Keeps expanding while both ends are inside the string and their letters match.', 'Each match makes the palindrome around this centre two letters longer.', 'The bounds checks come first so s[lo] and s[hi] are only read inside the string.', 'Checking every substring around the centre separately is what the brute force does.', 'Growing a symmetric window.'),
    N(8, 'Moves the left end one letter outwards.', 'The pair just matched is part of the palindrome.', 'lo-- moves one step left.', 'There is no shorter way to step outwards to the left.', 'Two pointers moving apart.'),
    N(9, 'Moves the right end one letter outwards.', 'It pairs with the new left end for the next check.', 'hi++ moves one step right.', 'There is no shorter way to step outwards to the right.', 'Two pointers moving apart.'),
    N(11, 'Checks whether the palindrome at this centre beats the best.', 'The loop stopped one step past the palindrome on each side, so its length is hi − lo − 1.', 'A strict > keeps the earlier palindrome when lengths tie, so the leftmost wins.', 'Using >= would return the rightmost of equal-length palindromes instead.', 'Updating a running best with a tie rule.'),
    N(12, 'Stores where the new best starts.', 'lo stopped one letter before the palindrome, so it starts at lo + 1.', 'A plain assignment of lo + 1.', 'Storing lo and fixing it at the end is easy to get wrong.', 'Recovering a window from pointers that overshot.'),
    N(13, 'Stores the new best length.', 'The answer is cut out with start and length at the end.', 'hi − lo − 1 counts the letters strictly between lo and hi.', 'Storing the end index instead works equally well.', 'Recording the size of a best window.'),
    N(16, 'Cuts out and returns the best palindrome.', 'Every centre has been expanded as far as it goes.', 's.slice(start, start + len) copies exactly the best window.', 'Copying only once, at the end, is cheaper than copying on every improvement.', 'Returning a substring found by indices.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: '2n − 1 centres, each expanding at most n / 2 steps; only four indices are kept besides the answer.' },
  run({ s }, t) {
    let start = 0;
    let len = 1;
    const pic = (lo: number, hi: number): Viz =>
      textViz([
        { label: 's', text: s, hot: [lo, hi].filter((k) => k >= 0 && k < s.length), done: range(start, start + len) },
        { label: 'best', text: s.slice(start, start + len) },
      ]);
    t.emit('start', 2, 'start = 0: the first letter is a palindrome on its own.', pic(-1, -1), [['start', 0]]);
    t.emit('len', 3, 'len = 1: the best length so far.', pic(-1, -1), [['len', 1]]);
    for (let c = 0; ; c++) {
      const more = c < 2 * s.length - 1;
      t.emit(
        'centre',
        4,
        more ? (c % 2 === 0 ? `c = ${S(c)}: centre on the letter at ${S(c / 2)}.` : `c = ${S(c)}: centre on the gap between ${S((c - 1) / 2)} and ${S((c + 1) / 2)}.`) : `c = ${S(c)}: every centre has been tried.`,
        pic(-1, -1),
        [['c', c]],
      );
      if (!more) break;
      let lo = Math.floor(c / 2);
      t.emit('lo', 5, `lo = ${S(lo)}: the left end starts on the centre.`, pic(lo, -1), [['lo', lo]]);
      let hi = lo + (c % 2);
      t.emit('hi', 6, c % 2 === 0 ? `hi = ${S(hi)}: same letter as lo.` : `hi = ${S(hi)}: the letter after the gap.`, pic(lo, hi), [['hi', hi]]);
      for (;;) {
        const inside = lo >= 0 && hi < s.length;
        const match = inside && s[lo] === s[hi];
        t.emit(
          'expand?',
          7,
          !inside ? `lo = ${S(lo)}, hi = ${S(hi)}: an end has left the string, stop.` : match ? `s[${S(lo)}] = s[${S(hi)}] = ${q(s[lo] ?? '')}: they match, expand.` : `s[${S(lo)}] = ${q(s[lo] ?? '')} ≠ s[${S(hi)}] = ${q(s[hi] ?? '')}: stop.`,
          pic(lo, hi),
          [['lo', lo], ['hi', hi]],
        );
        if (!match) break;
        lo--;
        t.emit('lo--', 8, `lo moves out to ${S(lo)}.`, pic(lo, hi), [['lo', lo]]);
        hi++;
        t.emit('hi++', 9, `hi moves out to ${S(hi)}.`, pic(lo, hi), [['hi', hi]]);
      }
      const found = hi - lo - 1;
      t.emit(
        'compare',
        11,
        found > len ? `The palindrome ${q(s.slice(lo + 1, hi))} has length ${S(found)} > ${S(len)}: a new best.` : `This centre gives length ${S(found)}, not more than ${S(len)}: keep the best.`,
        pic(lo, hi),
        [['length', found], ['len', len]],
      );
      if (found > len) {
        start = lo + 1;
        t.emit('start', 12, `start = ${S(start)}: the new best begins here.`, pic(lo, hi), [['start', start]]);
        len = found;
        t.emit('len', 13, `len = ${S(len)}: the best is now ${q(s.slice(start, start + len))}.`, pic(lo, hi), [['len', len]]);
      }
    }
    const ans = s.slice(start, start + len);
    t.emit('return', 16, `The longest palindrome is ${q(ans)}.`, pic(-1, -1), [['answer', ans]]);
    return ans;
  },
  oracle({ s }) {
    // Longest length first, leftmost start first: the first palindrome met is the answer.
    for (let size = s.length; size >= 1; size--) {
      for (let a = 0; a + size <= s.length; a++) {
        let ok = true;
        for (let k = 0; k < size / 2; k++) if (s[a + k] !== s[a + size - 1 - k]) ok = false;
        if (ok) return s.slice(a, a + size);
      }
    }
    return '';
  },
  format: (o) => o,
  teaching: {
    statement: 'Given a string of letters and digits, return its longest substring that reads the same from left to right as from right to left. Upper and lower case letters count as different. If several longest palindromes tie, Odyssey returns the one that starts furthest left.',
    inputFormat: 'One string of 1 to 12 letters or digits.',
    outputFormat: 'The longest palindromic substring itself.',
    intuition: 'Every palindrome has a middle: a letter for odd lengths, a gap for even lengths. Start at each middle and grow outwards while the two ends match; the largest growth wins.',
    bruteForce: 'Cut out every substring and test whether it equals its reverse, keeping the longest: O(n³).',
    optimal: 'Expand around each of the 2n − 1 centres while the ends match: O(n²) time and O(1) extra memory.',
    edgeCases: ['One character: it is its own longest palindrome.', 'No two neighbours match: every palindrome is a single letter, and the first letter is returned.', 'Even-length palindromes such as "bb" exist only around a gap, so gap centres must be tried.'],
    mistakes: ['Only expanding around letters, which misses every even-length palindrome.', 'Taking hi − lo + 1 as the length after the loop, when both ends have already stepped one past the palindrome.', 'Using >= when comparing lengths, which silently changes which of two tied answers is returned.'],
    hints: ['Where is the middle of "abba"? Where is the middle of "aba"?', 'If you stand in the middle of a palindrome and step outwards, what must be true of the two letters you reach?', 'How many middles does a string of length n have?'],
    interview: 'Start with the O(n³) check, move to centre expansion, and mention that Manacher\'s algorithm reaches O(n) and that a DP table also gives O(n²) but needs O(n²) memory.',
  },
  examples: [
    { name: 'Two tied answers', raw: { s: 'cacak' }, why: '"cac" and "aca" both have length 3; the leftmost, "cac", is returned.' },
    { name: 'Even length', raw: { s: 'xyyz' }, why: 'The answer "yy" is centred on a gap, not on a letter.' },
    { name: 'One letter', raw: { s: 'x' }, why: 'The smallest input: the letter itself.' },
    { name: 'No pair matches', raw: { s: 'Ab12' }, why: 'Case and digits count as different characters, so only single letters are palindromes.' },
  ],
  generate(rand) {
    const letters = rand() < 0.75 ? 'ab' : 'abA1';
    return { s: randWord(rand, randInt(rand, 1, 12), letters) };
  },
};

// ───────────────────────────── Sum of beauty of all substrings ─────────────────────────────

/** The letters present and their counts, as two rows of a text picture. */
function freqRows(freq: ReadonlyArray<number>) {
  const present = range(0, 26).filter((k) => (freq[k] ?? 0) > 0);
  return [
    { label: 'letters', text: present.map((k) => String.fromCharCode(97 + k)).join('') },
    { label: 'counts', text: present.map((k) => S(freq[k] ?? 0)).join('') },
  ];
}
const beautyOf = (freq: ReadonlyArray<number>) => {
  const used = freq.filter((f) => f > 0);
  return { max: Math.max(...used), min: Math.min(...used) };
};

const beautyBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Count each substring from scratch',
  idea: 'For every substring, build a fresh table of letter counts by reading all of its letters, then add the largest count minus the smallest. The counting repeats work the previous substring already did, so it is O(n³).',
  listing: `function solve({ s }) {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const freq = new Array(26).fill(0);
      for (let k = i; k <= j; k++) {
        freq[s.charCodeAt(k) - 97]++;
      }
      const used = freq.filter((f) => f > 0);
      total += Math.max(...used) - Math.min(...used);
    }
  }
  return total;
}`,
  syntaxLines: [8, 11, 12, 14],
  notes: [
    fn('the lowercase string', 'adds up the beauty of every substring'),
    N(2, 'Starts the running total of beauties at zero.', 'No substring has been measured yet.', 'A let, because every substring adds to it.', 'A list of beauties would only be summed at the end; adding as we go needs no memory.', 'Summing a value over many items.'),
    N(3, 'Chooses where the substring starts.', 'Every substring has exactly one start, so all of them are reached.', 'A counting loop over i.', 'The optimal approach keeps this loop and removes the innermost one.', 'Enumerating substrings.'),
    N(4, 'Chooses where the substring ends.', 'Together with i, this reaches every substring once.', 'A counting loop over j from i to the last index.', 'There is no way to skip substrings: each one adds its own beauty.', 'Enumerating substrings.'),
    N(5, 'Makes a fresh table of 26 letter counts, all zero.', 'This approach measures each substring on its own, from nothing.', 'new Array(26).fill(0): slot 0 for "a" up to slot 25 for "z".', 'Reusing the previous substring\'s table is the optimal approach\'s whole improvement.', 'Counting letters of a small alphabet.'),
    N(6, 'Walks the letters of the substring from i to j.', 'Each one must be counted.', 'A counting loop over k, with <= because j is included.', 'This loop is the repeated work; the optimal approach adds one letter instead.', 'Counting inside a window.'),
    N(7, 'Adds one to the count of the letter at k.', 'After the loop the table holds the substring\'s counts.', 'charCodeAt(k) − 97 maps "a" to 0 and "z" to 25.', 'A Map keyed by the letter works but is slower than a fixed array.', 'Frequency tables for letters.'),
    N(9, 'Keeps only the counts of letters that appear.', 'Beauty ignores letters that are absent; their 0 must not be taken as the smallest count.', 'filter keeps counts above zero.', 'Tracking the minimum while skipping zeros in a loop avoids the new array.', 'Ignoring empty buckets in a frequency table.'),
    N(10, 'Adds this substring\'s beauty: largest count minus smallest count.', 'That difference is the beauty the task defines.', 'Math.max and Math.min over the spread list of present counts.', 'One loop could find both at once; the two calls are easier to read.', 'Spread of a distribution.'),
    N(13, 'Returns the total beauty.', 'Every substring has been measured and added.', 'A plain return of the running total.', 'Nothing is left to compute once both loops end.', 'The end of an exhaustive sum.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n² / 2 substrings, each counted letter by letter in up to n steps; the table always has 26 slots.' },
  run({ s }, t) {
    let total = 0;
    let freq: number[] = new Array<number>(26).fill(0);
    const pic = (i: number, j: number, hot: number[]): Viz =>
      textViz([{ label: 's', text: s, hot, done: j >= i ? range(i, j + 1).filter((k) => !hot.includes(k)) : [] }, ...freqRows(freq)]);
    t.emit('init', 2, 'total = 0: no substring measured yet.', pic(0, -1, []), [['total', 0]]);
    for (let i = 0; ; i++) {
      t.emit('start', 3, i < s.length ? `i = ${S(i)}: substrings starting at ${q(s[i] ?? '')}.` : `i = ${S(i)}: every start has been tried.`, pic(0, -1, []), [['i', i]]);
      if (i >= s.length) break;
      for (let j = i; ; j++) {
        t.emit('end', 4, j < s.length ? `j = ${S(j)}: measure ${q(s.slice(i, j + 1))}.` : `j = ${S(j)}: no more ends for start ${S(i)}.`, pic(0, -1, []), [['j', j]]);
        if (j >= s.length) break;
        freq = new Array<number>(26).fill(0);
        t.emit('fresh', 5, 'A fresh table: every letter count is 0.', pic(i, j, []), [['freq', 'all 0']]);
        for (let k = i; ; k++) {
          t.emit('k', 6, k <= j ? `k = ${S(k)}: count ${q(s[k] ?? '')}.` : `k = ${S(k)} is past j = ${S(j)}: counting is done.`, pic(i, j, k <= j ? [k] : []), [['k', k]]);
          if (k > j) break;
          const slot = (s.charCodeAt(k) || 97) - 97;
          freq[slot] = (freq[slot] ?? 0) + 1;
          t.emit('inc', 7, `${q(s[k] ?? '')} has now been seen ${S(freq[slot] ?? 0)} time(s).`, pic(i, j, [k]), [['count', freq[slot] ?? 0]]);
        }
        const { max, min } = beautyOf(freq);
        t.emit('used', 9, `Present counts: ${freq.filter((f) => f > 0).join(', ')}.`, pic(i, j, []), [['used', freq.filter((f) => f > 0)]]);
        total += max - min;
        t.emit('add', 10, `Beauty of ${q(s.slice(i, j + 1))} = ${S(max)} − ${S(min)} = ${S(max - min)}; total = ${S(total)}.`, pic(i, j, []), [['total', total]]);
      }
    }
    t.emit('return', 13, `The sum of all beauties is ${S(total)}.`, pic(0, -1, []), [['answer', total]]);
    return total;
  },
};

export const sumOfBeauty: AlgorithmDef<Str, number> = {
  id: 'sum-of-beauty',
  title: 'Sum of beauty of all substrings',
  source: credit(396, 'Sum of Beauty of All Substrings', 167, 'sum-of-beauty-of-all-substrings'),
  family: 'string',
  catalogueIds: ['t0396'],
  fields: [{ name: 's', label: 'Text', hint: 'Lowercase letters a–z, up to 9.' }],
  limits: '1–9 lowercase letters. (The original allows 500; nine keeps every count a single digit in the picture.)',
  parse(raw): Parsed<Str> {
    const w = lower(raw['s'], 's', 9);
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Grow each substring with one running table',
  approaches: [beautyBrute],
  listing: `function solve({ s }) {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const freq = new Array(26).fill(0);
    for (let j = i; j < s.length; j++) {
      freq[s.charCodeAt(j) - 97]++;
      const used = freq.filter((f) => f > 0);
      total += Math.max(...used) - Math.min(...used);
    }
  }
  return total;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('the lowercase string', 'adds up the beauty of every substring'),
    N(2, 'Starts the running total of beauties at zero.', 'No substring has been measured yet.', 'A let, because every substring adds to it.', 'Collecting beauties in a list first would only cost memory.', 'Summing a value over many items.'),
    N(3, 'Chooses where the substrings start.', 'All substrings with this start share their counting work.', 'A counting loop over i.', 'Fixing the end and growing leftwards works just as well.', 'Enumerating substrings by their left end.'),
    N(4, 'Makes one table of 26 letter counts for this start, all zero.', 'It will grow with the substring, so it is made once per start, not once per substring.', 'new Array(26).fill(0): slot 0 for "a" up to slot 25 for "z".', 'A fresh table per substring is the brute force\'s extra loop.', 'Reusing a frequency table across a growing window.'),
    N(5, 'Extends the substring to end at j, one letter further each pass.', 'Each pass is the previous substring plus one letter.', 'A counting loop over j from i to the last index.', 'There is no way to skip substrings: each one adds its own beauty.', 'Growing a window from a fixed left end.'),
    N(6, 'Counts only the new letter at j.', 'The table already holds the counts for i to j − 1; one more letter updates it.', 'charCodeAt(j) − 97 maps "a" to 0 and "z" to 25.', 'Recounting the whole substring gives the same table at n times the cost.', 'Incremental updates of a running summary.'),
    N(7, 'Keeps only the counts of letters that appear.', 'Absent letters have count 0, which must not be taken as the smallest count.', 'filter keeps counts above zero: at most 26 checks.', 'A single loop could find the minimum non-zero count without a new array.', 'Ignoring empty buckets in a frequency table.'),
    N(8, 'Adds this substring\'s beauty: largest count minus smallest count.', 'That difference is the beauty the task defines.', 'Math.max and Math.min over the spread list of present counts.', 'One loop could find both at once; the two calls read more clearly.', 'Spread of a distribution.'),
    N(11, 'Returns the total beauty.', 'Every substring has been measured once and added.', 'A plain return of the running total.', 'Nothing is left to compute once both loops end.', 'The end of a sum over substrings.'),
  ],
  complexity: { time: 'O(26 · n²)', space: 'O(26)', reason: 'n² / 2 substrings, each updated with one letter and then scanned over the 26 counts; one 26-slot table per start.' },
  run({ s }, t) {
    let total = 0;
    let freq: number[] = new Array<number>(26).fill(0);
    const pic = (i: number, j: number, hot: number[]): Viz =>
      textViz([{ label: 's', text: s, hot, done: j >= i ? range(i, j + 1).filter((k) => !hot.includes(k)) : [] }, ...freqRows(freq)]);
    t.emit('init', 2, 'total = 0: no substring measured yet.', pic(0, -1, []), [['total', 0]]);
    for (let i = 0; ; i++) {
      t.emit('start', 3, i < s.length ? `i = ${S(i)}: substrings starting at ${q(s[i] ?? '')}.` : `i = ${S(i)}: every start has been tried.`, pic(0, -1, []), [['i', i]]);
      if (i >= s.length) break;
      freq = new Array<number>(26).fill(0);
      t.emit('fresh', 4, `A fresh table for start ${S(i)}: every count is 0.`, pic(0, -1, []), [['freq', 'all 0']]);
      for (let j = i; ; j++) {
        t.emit('end', 5, j < s.length ? `j = ${S(j)}: the substring grows to ${q(s.slice(i, j + 1))}.` : `j = ${S(j)}: no more ends for start ${S(i)}.`, pic(i, j - 1, []), [['j', j]]);
        if (j >= s.length) break;
        const slot = (s.charCodeAt(j) || 97) - 97;
        freq[slot] = (freq[slot] ?? 0) + 1;
        t.emit('inc', 6, `Count the new letter ${q(s[j] ?? '')}: seen ${S(freq[slot] ?? 0)} time(s) from ${S(i)}.`, pic(i, j, [j]), [['count', freq[slot] ?? 0]]);
        const { max, min } = beautyOf(freq);
        t.emit('used', 7, `Present counts: ${freq.filter((f) => f > 0).join(', ')}.`, pic(i, j, []), [['used', freq.filter((f) => f > 0)]]);
        total += max - min;
        t.emit('add', 8, `Beauty of ${q(s.slice(i, j + 1))} = ${S(max)} − ${S(min)} = ${S(max - min)}; total = ${S(total)}.`, pic(i, j, []), [['total', total]]);
      }
    }
    t.emit('return', 11, `The sum of all beauties is ${S(total)}.`, pic(0, -1, []), [['answer', total]]);
    return total;
  },
  oracle({ s }) {
    // Each substring measured with its own Map of letter counts.
    let sum = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const m = new Map<string, number>();
        for (const c of s.slice(a, b)) m.set(c, (m.get(c) ?? 0) + 1);
        const vals = [...m.values()];
        sum += vals.reduce((x, y) => Math.max(x, y), 0) - vals.reduce((x, y) => Math.min(x, y), Infinity);
      }
    }
    return sum;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'The beauty of a string is how many times its most frequent letter appears minus how many times its least frequent letter appears, counting only letters that do appear. Given a lowercase string, add up the beauty of every one of its substrings.',
    inputFormat: 'One string of 1 to 9 lowercase letters.',
    outputFormat: 'One whole number: the sum of the beauties of all substrings.',
    intuition: 'There is no shortcut around visiting every substring, but substrings with the same start differ by one letter at a time, so one running table of counts can serve all of them.',
    bruteForce: 'For every substring, count its letters from scratch and add max − min: O(n³).',
    optimal: 'For every start, grow the end one letter at a time, updating one 26-slot table and reading max and min from it: O(26 · n²).',
    edgeCases: ['One letter: its only substring has beauty 1 − 1 = 0.', 'All letters different: every count is 1, so every beauty is 0.', 'One letter repeated: only one letter is present in each substring, so the total is 0.'],
    mistakes: ['Taking the minimum over all 26 slots, so absent letters make the minimum 0.', 'Making the count table once for the whole string instead of once per start, so counts leak between starts.', 'Recounting each substring from scratch when it only grew by one letter.'],
    hints: ['How does the count table change when the substring grows by one letter on the right?', 'Which letters should be ignored when looking for the smallest count?'],
    interview: 'Point out that the output depends on all O(n²) substrings, so O(n²) times the alphabet is the natural target, and show how reusing the table removes a factor of n.',
  },
  examples: [
    { name: 'Mixed letters', raw: { s: 'aabcb' }, why: 'A few substrings have uneven counts; their beauties add to 5.' },
    { name: 'Longer word', raw: { s: 'aabcbaa' }, why: 'More substrings with repeated letters; the total is 17.' },
    { name: 'One letter', raw: { s: 'z' }, why: 'The smallest input: one substring with beauty 0.' },
    { name: 'All different', raw: { s: 'abc' }, why: 'Every letter count is 1, so every beauty is 0.' },
  ],
  generate(rand) {
    const letters = rand() < 0.7 ? 'abc' : 'abcdefxyz';
    return { s: randWord(rand, randInt(rand, 1, 9), letters) };
  },
};

/** Odyssey sheet positions 165–167, in sheet order. */
export const STRINGS_MEDIUM_2 = [countOneOddSubstrings, longestPalindromicSubstring, sumOfBeauty] as const;
