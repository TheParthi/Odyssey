import { err, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, Parsed } from '../../types.js';
import { credit } from '../maths/kit.js';
import { N, lower, randWord, textViz, wordList } from './kit.js';

/** Basic Strings of the A2Z sheet: positions 64–71. */

const S = String;
const q = (s: string) => JSON.stringify(s);
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const fn = (args: string, does: string) =>
  N(1, `Declares solve, which ${does}.`, `The playground and the tests call solve with ${args}.`, 'The input object is destructured so each part can be used by name.', 'A plain function keeps the idea visible; nothing else is needed.', 'Any small computation over strings.');

function twoWords(a: string, b: string, max: number, sameLength: boolean) {
  return {
    fields: [
      { name: a, label: a, hint: `Lowercase letters a–z, up to ${S(max)}.` },
      { name: b, label: b, hint: `Lowercase letters a–z, up to ${S(max)}.${sameLength ? ' Same length as the first.' : ''}` },
    ],
    limits: `Each 1–${S(max)} lowercase letters${sameLength ? ', both the same length' : ''}.`,
    parse(raw: Readonly<Record<string, string>>): Parsed<Record<string, string>> {
      const x = lower(raw[a], a, max);
      if (!x.ok) return x;
      const y = lower(raw[b], b, max);
      if (!y.ok) return y;
      if (sameLength && x.input.length !== y.input.length) return err(b, `${b} has ${S(y.input.length)} letters but ${a} has ${S(x.input.length)}; they must match.`);
      return { ok: true, input: { [a]: x.input, [b]: y.input } };
    },
  };
}

// ───────────────────────────── Reverse a string in place ─────────────────────────────

interface Chars {
  readonly s: string[];
}

const revBrute: Approach<Chars, string[]> = {
  key: 'brute',
  name: 'Copy it backwards, then copy it back',
  idea: 'Read the characters from the end into a new list, then write that list back over the original. Correct, but it needs a second list as long as the input, and the task asks for constant extra memory.',
  listing: `function solve({ s }) {
  const out = [];
  for (let i = s.length - 1; i >= 0; i--) {
    out.push(s[i]);
  }
  for (let i = 0; i < s.length; i++) {
    s[i] = out[i];
  }
  return s;
}`,
  syntaxLines: [5, 8, 10],
  notes: [
    fn('the list of characters', 'reverses a list of characters in place'),
    N(2, 'Starts an empty helper list.', 'The reversed characters are collected here first.', 'An array literal.', 'Swapping in place needs no helper (the optimal approach).', 'Building a reversed copy.'),
    N(3, 'Walks the characters from the last to the first.', 'Reading backwards produces the reversed order.', 'i starts at the last index and counts down to 0.', 'Nothing simpler.', 'Reverse traversal.'),
    N(4, 'Appends the character at i to the helper list.', 'The helper ends up holding the reverse.', 'out.push(s[i]) appends at the end.', 'Nothing simpler.', 'Building a list.'),
    N(6, 'Walks the original positions from the front.', 'The input itself must end up reversed.', 'A counting loop over the indices.', 'Returning out instead would not change the input in place.', 'Copying one list over another.'),
    N(7, 'Overwrites position i with the reversed character.', 'Copies the reversed order back into the input.', 'A plain assignment into the list.', 'Nothing simpler.', 'Copying data back.'),
    N(9, 'Returns the same list, now reversed.', 'The tests read the changed list.', 'A plain return of the input list.', 'Returning nothing (as the original does) works when the caller keeps the list.', 'In-place updates that also return the result.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two passes over n characters, and a helper list of n characters.' },
  run({ s: input }, t) {
    const s = [...input];
    const out: string[] = [];
    const pic = (hot: number[] = []) => textViz([{ label: 's', text: s.join(''), hot }, { label: 'out', text: out.join('') }]);
    t.emit('out', 2, 'out is empty.', pic(), [['out', []]]);
    for (let i = s.length - 1; i >= 0; i--) {
      t.emit('back', 3, `i = ${S(i)}: read from the end.`, pic([i]), [['i', i]]);
      out.push(s[i] ?? '');
      t.emit('push', 4, `Append ${q(s[i] ?? '')}: out is ${q(out.join(''))}.`, pic([i]), [['out', [...out]]]);
    }
    for (let i = 0; i < s.length; i++) {
      t.emit('front', 6, `i = ${S(i)}: write position ${S(i)} back.`, pic([i]), [['i', i]]);
      s[i] = out[i] ?? '';
      t.emit('copy', 7, `s[${S(i)}] = ${q(s[i] ?? '')}.`, pic([i]), [['s', [...s]]]);
    }
    t.emit('return', 9, `s is now ${q(s.join(''))}.`, pic(), [['answer', [...s]]]);
    return s;
  },
};

export const reverseString: AlgorithmDef<Chars, string[]> = {
  id: 'reverse-string',
  title: 'Reverse a string in place',
  source: credit(357, 'Reverse a String II', 64, 'reverse-a-string-ii'),
  family: 'string',
  catalogueIds: ['t0357'],
  fields: [{ name: 's', label: 'Characters', hint: 'Letters a–z or A–Z, up to 16, typed as one word.' }],
  limits: '1–16 letters (a–z, A–Z).',
  parse(raw) {
    const w = word(raw['s'], 's', { min: 1, max: 16, alphabet: /^[a-zA-Z]+$/, describe: 'letters a–z and A–Z' });
    return w.ok ? { ok: true, input: { s: w.input.split('') } } : w;
  },
  optimalName: 'Two pointers swapping inward',
  approaches: [revBrute],
  listing: `function solve({ s }) {
  let i = 0;
  let j = s.length - 1;
  while (i < j) {
    [s[i], s[j]] = [s[j], s[i]];
    i++;
    j--;
  }
  return s;
}`,
  syntaxLines: [8, 10],
  notes: [
    fn('the list of characters', 'reverses a list of characters in place'),
    N(2, 'Puts the left pointer on the first character.', 'Reversing swaps the outermost pair first, then works inward.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer patterns.'),
    N(3, 'Puts the right pointer on the last character.', 'It pairs with the left pointer.', 'A let that moves left.', 'Nothing simpler.', 'Two-pointer patterns.'),
    N(4, 'Keeps going while the pointers have not met.', 'When they meet or cross, every pair has been swapped; a middle character stays put.', 'A while loop on i < j.', 'A for loop over the first half does the same.', 'Two pointers closing in.'),
    N(5, 'Swaps the two characters.', 'Each belongs where the other is.', 'Destructuring assignment swaps without a temporary.', 'A temporary variable takes three lines.', 'Swapping two entries.'),
    N(6, 'Moves the left pointer inward.', 'Its character is final.', 'i++ moves one step right.', 'Nothing simpler.', 'Two pointers closing in.'),
    N(7, 'Moves the right pointer inward.', 'Its character is final too.', 'j-- moves one step left.', 'Nothing simpler.', 'Two pointers closing in.'),
    N(9, 'Returns the same list, now reversed.', 'The tests read the changed list.', 'A plain return of the input list.', 'Returning nothing works when the caller keeps the list.', 'In-place updates.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'n / 2 swaps and two pointers; nothing else is stored.' },
  run({ s: input }, t) {
    const s = [...input];
    const pic = (i: number, j: number, hot: number[] = []) => textViz([{ label: 's', text: s.join(''), hot, done: s.map((_, k) => k).filter((k) => k < i || k > j) }]);
    let i = 0;
    t.emit('i', 2, 'i = 0, the first character.', pic(0, s.length - 1, [0]), [['i', 0]]);
    let j = s.length - 1;
    t.emit('j', 3, `j = ${S(j)}, the last character.`, pic(0, j, [0, j]), [['j', j]]);
    for (;;) {
      t.emit('check', 4, i < j ? `i = ${S(i)} < j = ${S(j)}: swap this pair.` : 'The pointers have met: every pair is swapped.', pic(i, j, i < j ? [i, j] : []), [['i', i], ['j', j]]);
      if (i >= j) break;
      const a = s[i] ?? '';
      s[i] = s[j] ?? '';
      s[j] = a;
      t.emit('swap', 5, `Swap ${q(s[j] ?? '')} and ${q(s[i] ?? '')}.`, pic(i, j, [i, j]), [['s', [...s]]]);
      i++;
      t.emit('i++', 6, `i moves to ${S(i)}.`, pic(i, j), [['i', i]]);
      j--;
      t.emit('j--', 7, `j moves to ${S(j)}.`, pic(i, j), [['j', j]]);
    }
    t.emit('return', 9, `s is now ${q(s.join(''))}.`, pic(s.length, -1), [['answer', [...s]]]);
    return s;
  },
  oracle: ({ s }) => [...s].reverse(),
  format: (o) => o.join(''),
  teaching: {
    statement: 'Given a list of characters, reverse it in place: change the list itself, using only a constant amount of extra memory.',
    inputFormat: 'A word of 1 to 16 letters, treated as a list of characters.',
    outputFormat: 'The same list, reversed (shown joined as one word).',
    intuition: 'The first and last characters trade places, then the second and second-to-last, and so on, until the two ends meet in the middle.',
    bruteForce: 'Copy the characters backwards into a new list and copy them back: O(n) extra memory.',
    optimal: 'Two pointers from both ends, swapping and moving inward: O(1) extra memory.',
    edgeCases: ['One character: nothing to swap.', 'Even length: the pointers cross; odd length: they meet on the middle character.'],
    mistakes: ['Looping i over the whole list and swapping each pair twice, which undoes the reversal.', 'Building a new reversed string when the task asks to change the list in place.'],
    hints: ['Which two characters must trade places first?', 'When can you stop?'],
    interview: 'State the constant-memory requirement and why two pointers meet it.',
  },
  examples: [
    { name: 'Odd length', raw: { s: 'hello' }, why: 'The middle "l" stays put.' },
    { name: 'Even length', raw: { s: 'abcd' }, why: 'The pointers cross after two swaps.' },
    { name: 'One letter', raw: { s: 'Z' }, why: 'Nothing to swap.' },
  ],
  generate: (rand) => ({ s: randWord(rand, randInt(rand, 1, 16), 'abcXYZ') }),
};

// ───────────────────────────── Palindrome check ─────────────────────────────

interface Str {
  readonly s: string;
}

const palBrute: Approach<Str, boolean> = {
  key: 'brute',
  name: 'Build the reversed copy and compare',
  idea: 'Build the string read backwards, character by character, and compare it with the original. Easy, but the copy takes as much memory as the input.',
  listing: `function solve({ s }) {
  let back = '';
  for (let i = s.length - 1; i >= 0; i--) {
    back += s[i];
  }
  return back === s;
}`,
  syntaxLines: [5, 7],
  notes: [
    fn('the string', 'says whether the string reads the same forwards and backwards'),
    N(2, 'Starts the reversed copy as an empty string.', 'Characters are added to it from the end of s.', 'A let, because it grows in the loop.', 'Comparing from both ends needs no copy (the optimal approach).', 'Building a reversed copy.'),
    N(3, 'Walks s from its last character to its first.', 'Reading backwards produces the reverse.', 'i counts down from the last index.', 'Nothing simpler.', 'Reverse traversal.'),
    N(4, 'Adds the character at i to the copy.', 'After the loop, back is s reversed.', 'back += s[i] appends one character.', 'Repeated += can be slow in some languages; a list and join avoids it.', 'Building a string.'),
    N(6, 'Answers whether the copy equals the original.', 'A palindrome is its own reverse.', 'Strict string comparison, case-sensitive.', 'Nothing simpler.', 'Palindrome checks.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'n characters are copied and then compared; the copy needs n characters of memory.' },
  run({ s }, t) {
    let back = '';
    const pic = (hot: number[] = []) => textViz([{ label: 's', text: s, hot }, { label: 'back', text: back }]);
    t.emit('init', 2, 'back is empty.', pic(), [['back', '']]);
    for (let i = s.length - 1; i >= 0; i--) {
      t.emit('i', 3, `i = ${S(i)}: read ${q(s[i] ?? '')}.`, pic([i]), [['i', i]]);
      back += s[i] ?? '';
      t.emit('add', 4, `back is ${q(back)}.`, pic([i]), [['back', back]]);
    }
    const ok = back === s;
    t.emit('return', 6, ok ? `${q(back)} equals ${q(s)}: a palindrome.` : `${q(back)} differs from ${q(s)}: not a palindrome.`, pic(), [['answer', ok]]);
    return ok;
  },
};

export const palindromeCheck: AlgorithmDef<Str, boolean> = {
  id: 'palindrome-check',
  title: 'Is the string a palindrome?',
  source: credit(895, 'Palindrome Check', 65, 'palindrome-check'),
  family: 'string',
  catalogueIds: ['t0895'],
  fields: [{ name: 's', label: 'Text', hint: 'Letters a–z or A–Z, up to 16. Upper and lower case count as different.' }],
  limits: '1–16 letters (a–z, A–Z).',
  parse(raw) {
    const w = word(raw['s'], 's', { min: 1, max: 16, alphabet: /^[a-zA-Z]+$/, describe: 'letters a–z and A–Z' });
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Compare from both ends',
  approaches: [palBrute],
  listing: `function solve({ s }) {
  let i = 0;
  let j = s.length - 1;
  while (i < j) {
    if (s[i] !== s[j]) {
      return false;
    }
    i++;
    j--;
  }
  return true;
}`,
  syntaxLines: [7, 10, 12],
  notes: [
    fn('the string', 'says whether the string reads the same forwards and backwards'),
    N(2, 'Puts the left pointer on the first character.', 'A palindrome\'s first and last characters match, then the next pair inward, and so on.', 'A let that moves right.', 'Nothing simpler.', 'Two-pointer patterns.'),
    N(3, 'Puts the right pointer on the last character.', 'It pairs with the left pointer.', 'A let that moves left.', 'Nothing simpler.', 'Two-pointer patterns.'),
    N(4, 'Keeps comparing while the pointers have not met.', 'A middle character matches itself and needs no check.', 'A while loop on i < j.', 'A for loop over the first half is the same.', 'Two pointers closing in.'),
    N(5, 'Checks whether the pair differs.', 'One mismatched pair proves it is not a palindrome.', 'Strict comparison; "A" and "a" count as different.', 'Lower-casing both first would make the check case-insensitive.', 'Mirror comparisons.'),
    N(6, 'Answers false at the first mismatch.', 'Nothing later can repair it.', 'An early return ends the function here.', 'Comparing every pair anyway does needless work.', 'Searching for a counterexample.'),
    N(8, 'Moves the left pointer inward.', 'This pair matched.', 'i++ moves one step right.', 'Nothing simpler.', 'Two pointers closing in.'),
    N(9, 'Moves the right pointer inward.', 'This pair matched.', 'j-- moves one step left.', 'Nothing simpler.', 'Two pointers closing in.'),
    N(11, 'Answers true after the loop.', 'Every mirrored pair matched.', 'A plain return after the loop.', 'Nothing else to compute.', 'The end of a counterexample search.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most n / 2 comparisons and two pointers.' },
  run({ s }, t) {
    const pic = (i: number, j: number, hot: number[] = []) => textViz([{ label: 's', text: s, hot, done: range(0, s.length).filter((k) => k < i || k > j) }]);
    let i = 0;
    t.emit('i', 2, 'i = 0, the first character.', pic(0, s.length - 1, [0]), [['i', 0]]);
    let j = s.length - 1;
    t.emit('j', 3, `j = ${S(j)}, the last character.`, pic(0, j, [0, j]), [['j', j]]);
    for (;;) {
      t.emit('check', 4, i < j ? `i = ${S(i)} < j = ${S(j)}: compare this pair.` : 'The pointers have met: every pair matched.', pic(i, j, i < j ? [i, j] : []), [['i', i], ['j', j]]);
      if (i >= j) break;
      const diff = s[i] !== s[j];
      t.emit('compare', 5, diff ? `${q(s[i] ?? '')} ≠ ${q(s[j] ?? '')}: a mismatch.` : `${q(s[i] ?? '')} = ${q(s[j] ?? '')}: this pair matches.`, pic(i, j, [i, j]), [['i', i], ['j', j]]);
      if (diff) {
        t.emit('return', 6, 'Return false: a mirrored pair differs.', pic(i, j, [i, j]), [['answer', false]]);
        return false;
      }
      i++;
      t.emit('i++', 8, `i moves to ${S(i)}.`, pic(i, j), [['i', i]]);
      j--;
      t.emit('j--', 9, `j moves to ${S(j)}.`, pic(i, j), [['j', j]]);
    }
    t.emit('return', 11, 'Return true: a palindrome.', pic(s.length, -1), [['answer', true]]);
    return true;
  },
  oracle: ({ s }) => [...s].every((c, k) => c === s[s.length - 1 - k]),
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string of letters, decide whether it reads the same from left to right as from right to left. Upper and lower case letters count as different.',
    inputFormat: 'One word of 1 to 16 letters.',
    outputFormat: 'true if it is a palindrome, otherwise false.',
    intuition: 'Compare the outermost pair, then move both ends inward. One mismatch is enough to say no.',
    bruteForce: 'Build the reversed string and compare: O(n) extra memory.',
    optimal: 'Two pointers from both ends: O(1) extra memory and an early exit.',
    edgeCases: ['One letter: always a palindrome.', 'Case matters: "Aa" is not a palindrome.'],
    mistakes: ['Comparing s[i] with s[n − i] (off by one) instead of s[n − 1 − i].', 'Lower-casing when the task treats cases as different.'],
    hints: ['Which characters must match if s is a palindrome?', 'When can you stop early?'],
    interview: 'Ask about case and non-letter characters before coding.',
  },
  examples: [
    { name: 'Palindrome', raw: { s: 'hannah' }, why: 'Every mirrored pair matches.' },
    { name: 'Not a palindrome', raw: { s: 'aabbaaa' }, why: 'A mismatch shows up partway in.' },
    { name: 'One letter', raw: { s: 'x' }, why: 'No pairs to compare.' },
    { name: 'Case matters', raw: { s: 'Aa' }, why: '"A" and "a" differ.' },
  ],
  generate(rand) {
    const half = randWord(rand, randInt(rand, 0, 7), 'abA');
    if (rand() < 0.5) return { s: half + (rand() < 0.5 ? 'b' : '') + [...half].reverse().join('') || 'a' };
    return { s: randWord(rand, randInt(rand, 1, 16), 'abA') };
  },
};

// ───────────────────────────── Largest odd number in a string ─────────────────────────────

const oddBrute: Approach<Str, string> = {
  key: 'brute',
  name: 'Try every substring',
  idea: 'Look at every substring that does not start with 0 and ends in an odd digit, and keep the largest: longer wins, and between equal lengths the bigger digits win. Correct, but there are about n² / 2 substrings.',
  listing: `function solve({ s }) {
  let best = '';
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const sub = s.slice(i, j + 1);
      if (sub[0] === '0' || Number(sub[sub.length - 1]) % 2 === 0) {
        continue;
      }
      if (sub.length > best.length || (sub.length === best.length && sub > best)) {
        best = sub;
      }
    }
  }
  return best;
}`,
  syntaxLines: [8, 11, 12, 13, 15],
  notes: [
    fn('the digit string', 'returns the largest odd number that is a substring of s'),
    N(2, 'Starts with no answer: the empty string.', 'If no substring qualifies, the empty string is the answer.', 'A let updated in the loop.', 'Nothing simpler.', 'Seeding a running best.'),
    N(3, 'Chooses where the substring starts.', 'Every start position is tried.', 'A counting loop over i.', 'Only start 0 (after skipping zeros) can win (the optimal approach).', 'Enumerating substrings.'),
    N(4, 'Chooses where it ends.', 'Every end at or after the start is tried.', 'A counting loop over j from i.', 'Only the last odd digit can be the best end.', 'Enumerating substrings.'),
    N(5, 'Cuts out the substring from i to j.', 'It is the candidate number.', 's.slice(i, j + 1); the end index is exclusive, hence + 1.', 'Nothing simpler.', 'Taking a substring.'),
    N(6, 'Rejects a leading 0 or an even last digit.', 'A number is odd exactly when its last digit is odd; a leading 0 is not allowed.', 'Two tests joined by ||.', 'Nothing simpler.', 'Filtering candidates.'),
    N(7, 'Skips to the next candidate.', 'This one does not qualify.', 'continue jumps to the next j.', 'An if around the rest works too.', 'Skipping candidates.'),
    N(9, 'Checks whether the candidate beats the best so far.', 'Without leading zeros, a longer number is larger; equal lengths compare digit by digit.', 'Length first, then string comparison, which orders equal-length digit strings correctly.', 'Number() would lose precision past 15 digits.', 'Comparing big numbers stored as strings.'),
    N(10, 'Keeps the candidate as the new best.', 'It is larger than anything before.', 'A plain assignment of the string.', 'Nothing simpler.', 'Updating a running best.'),
    N(14, 'Returns the largest odd substring, or the empty string.', 'Every substring has been tried.', 'A plain return of the running best.', 'Nothing else to compute.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(n)', reason: 'About n² / 2 substrings, each up to n characters to cut and compare.' },
  run({ s }, t) {
    let best = '';
    const pic = (i: number, j: number) => textViz([{ label: 's', text: s, hot: range(i, j + 1) }, { label: 'best', text: best }]);
    t.emit('init', 2, 'best = "" until a candidate qualifies.', pic(-1, -2), [['best', '']]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Substrings starting at index ${S(i)}.`, pic(i, i), [['i', i]]);
      for (let j = i; j < s.length; j++) {
        t.emit('end', 4, `End at index ${S(j)}.`, pic(i, j), [['i', i], ['j', j]]);
        const sub = s.slice(i, j + 1);
        t.emit('slice', 5, `Candidate ${q(sub)}.`, pic(i, j), [['sub', sub]]);
        const bad = sub[0] === '0' || Number(sub[sub.length - 1]) % 2 === 0;
        t.emit('test', 6, bad ? (sub[0] === '0' ? `${q(sub)} starts with 0: not allowed.` : `${q(sub)} ends in an even digit.`) : `${q(sub)} is odd and has no leading 0.`, pic(i, j), [['sub', sub]]);
        if (bad) {
          t.emit('skip', 7, `Skip ${q(sub)}: it does not qualify.`, pic(i, j), [['sub', sub]]);
          continue;
        }
        const wins = sub.length > best.length || (sub.length === best.length && sub > best);
        t.emit('compare', 9, wins ? `${q(sub)} beats ${best === '' ? 'nothing yet' : q(best)}.` : `${q(sub)} does not beat ${q(best)}.`, pic(i, j), [['sub', sub], ['best', best]]);
        if (wins) {
          best = sub;
          t.emit('set', 10, `best = ${q(best)}.`, pic(i, j), [['best', best]]);
        }
      }
    }
    t.emit('return', 14, best === '' ? 'Return "": no odd digit anywhere.' : `Return ${q(best)}.`, pic(-1, -2), [['answer', best]]);
    return best;
  },
};

export const largestOddInString: AlgorithmDef<Str, string> = {
  id: 'largest-odd-in-string',
  title: 'Largest odd number inside a digit string',
  source: credit(341, 'Largest Odd Number in a String', 66, 'largest-odd-number-in-a-string'),
  family: 'string',
  catalogueIds: ['t0341'],
  fields: [{ name: 's', label: 'Digits', hint: 'Digits 0–9, up to 16, typed as one string.' }],
  limits: '1–16 digits.',
  parse(raw) {
    const w = word(raw['s'], 's', { min: 1, max: 16, alphabet: /^[0-9]+$/, describe: 'digits 0–9' });
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Trim from both ends',
  approaches: [oddBrute],
  listing: `function solve({ s }) {
  let end = s.length - 1;
  while (end >= 0 && Number(s[end]) % 2 === 0) {
    end--;
  }
  let start = 0;
  while (start <= end && s[start] === '0') {
    start++;
  }
  return s.slice(start, end + 1);
}`,
  syntaxLines: [5, 9, 11],
  notes: [
    fn('the digit string', 'returns the largest odd number that is a substring of s'),
    N(2, 'Puts end on the last digit.', 'The best answer ends at the last odd digit: any later end would be even, any earlier one shorter.', 'A let that moves left.', 'Trying every end is the brute force.', 'Scanning from the back.'),
    N(3, 'Keeps moving left while the digit at end is even.', 'An odd number must end in an odd digit.', 'end >= 0 guards against running off the front.', 'Nothing simpler.', 'Trimming from the back.'),
    N(4, 'Steps end one place left.', 'That digit was even.', 'end-- moves one step left.', 'Nothing simpler.', 'Trimming from the back.'),
    N(6, 'Puts start on the first digit.', 'The longest substring starts as early as possible.', 'A let that moves right.', 'Nothing simpler.', 'Scanning from the front.'),
    N(7, 'Skips leading zeros.', 'A substring may not start with 0, and skipping a 0 does not lose any value.', 'start <= end keeps it inside the answer; s[end] is odd, so it is never 0.', 'Nothing simpler.', 'Trimming leading zeros.'),
    N(8, 'Steps start one place right.', 'That digit was a leading 0.', 'start++ moves one step right.', 'Nothing simpler.', 'Trimming from the front.'),
    N(10, 'Returns the digits from start to end.', 'That is the longest valid substring ending in an odd digit; if there is no odd digit, it is empty.', 's.slice(start, end + 1); with end = -1 this is "".', 'Nothing else to compute.', 'Returning a trimmed substring.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each pointer moves across the string at most once; the answer is cut once at the end.' },
  run({ s }, t) {
    let end = s.length - 1;
    const pic = (start: number, e: number, hot: number[]) => textViz([{ label: 's', text: s, hot, done: range(start, e + 1), off: range(0, s.length).filter((k) => k < start || k > e) }]);
    t.emit('end', 2, `end = ${S(end)}, the last digit.`, pic(0, end, [end]), [['end', end]]);
    for (;;) {
      const even = end >= 0 && Number(s[end]) % 2 === 0;
      t.emit('even?', 3, end < 0 ? 'end ran past the front: there is no odd digit.' : even ? `${q(s[end] ?? '')} is even: it cannot end an odd number.` : `${q(s[end] ?? '')} is odd: the answer ends here.`, pic(0, end, end >= 0 ? [end] : []), [['end', end]]);
      if (!even) break;
      end--;
      t.emit('end--', 4, `end moves to ${S(end)}.`, pic(0, end, end >= 0 ? [end] : []), [['end', end]]);
    }
    let start = 0;
    t.emit('start', 6, 'start = 0, the first digit.', pic(0, end, [0]), [['start', 0]]);
    for (;;) {
      const zero = start <= end && s[start] === '0';
      t.emit('zero?', 7, start > end ? 'start has passed end: nothing to keep.' : zero ? `${q(s[start] ?? '')} is a leading 0: skip it.` : `${q(s[start] ?? '')} is not 0: the answer starts here.`, pic(start, end, start <= end ? [start] : []), [['start', start]]);
      if (!zero) break;
      start++;
      t.emit('start++', 8, `start moves to ${S(start)}.`, pic(start, end, []), [['start', start]]);
    }
    const out = s.slice(start, end + 1);
    t.emit('return', 10, out === '' ? 'Return "": there is no odd digit.' : `Return the answer ${q(out)}.`, pic(start, end, []), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => {
    let best = '';
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '0') continue;
      for (let j = s.length; j > i; j--) {
        if ('13579'.includes(s[j - 1] ?? '')) {
          const c = s.slice(i, j);
          if (c.length > best.length) best = c;
          break;
        }
      }
    }
    return best;
  },
  format: (o) => q(o),
  teaching: {
    statement: 'Given a string of digits, find the largest odd number that appears in it as a contiguous substring, and return it as a string. A substring may not start with 0. If there is no odd digit, return the empty string.',
    inputFormat: 'One string of 1 to 16 digits.',
    outputFormat: 'The largest odd substring, in quotes ("" if none).',
    intuition: 'Longer numbers are bigger, so take as much as possible: end at the last odd digit and start at the first non-zero digit.',
    bruteForce: 'Try every substring: O(n³).',
    optimal: 'Move end left past even digits, move start right past zeros, return the slice: O(n).',
    edgeCases: ['No odd digit at all: "".', 'Leading zeros: "0214638" gives "21463", not "021463".', 'The whole string may already be odd.'],
    mistakes: ['Converting to a Number, which loses digits past 15 and drops zeros differently.', 'Returning only the last odd digit instead of everything up to it.'],
    hints: ['What decides whether a number is odd?', 'Between two valid numbers without leading zeros, which is larger?'],
    interview: 'Explain why the answer is always a prefix (after zeros) ending at the last odd digit.',
  },
  examples: [
    { name: 'Already odd', raw: { s: '5347' }, why: 'The whole string is the answer.' },
    { name: 'Leading zero', raw: { s: '0214638' }, why: 'The 0 is dropped and the trailing 8 is cut.' },
    { name: 'No odd digit', raw: { s: '2468' }, why: 'Answer "".' },
  ],
  generate: (rand) => ({ s: randWord(rand, randInt(rand, 1, 16), rand() < 0.3 ? '02468' : '0123456789') }),
};

// ───────────────────────────── Longest common prefix ─────────────────────────────

interface Words {
  readonly words: string[];
}

const lcpBrute: Approach<Words, string> = {
  key: 'brute',
  name: 'Sort, then compare the first and last words',
  idea: 'After sorting, the first and last words are the most different; whatever prefix they share, every word between them shares too. Sorting costs n log n comparisons of up to m letters each.',
  listing: `function solve({ words }) {
  const sorted = [...words].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  let k = 0;
  while (k < first.length && first[k] === last[k]) {
    k++;
  }
  return first.slice(0, k);
}`,
  syntaxLines: [8, 10],
  notes: [
    fn('the list of words', 'returns the longest prefix shared by every word'),
    N(2, 'Sorts a copy of the words alphabetically.', 'In sorted order, the words that differ most end up at the two ends.', 'Spreading copies the list; sort() orders strings alphabetically.', 'Scanning letter by letter without sorting is faster (the optimal approach).', 'Grouping similar strings together.'),
    N(3, 'Takes the alphabetically first word.', 'It is one end of the sorted range.', 'Index 0 of the sorted copy.', 'Nothing simpler.', 'Reading the ends of a sorted list.'),
    N(4, 'Takes the alphabetically last word.', 'It is the other end; a prefix shared by both ends is shared by all.', 'The last index of the sorted copy.', 'Nothing simpler.', 'Reading the ends of a sorted list.'),
    N(5, 'Starts the shared length at 0.', 'Nothing has been compared yet.', 'A let that grows in the loop.', 'Nothing simpler.', 'Measuring a common prefix.'),
    N(6, 'Keeps going while both words have the same letter at k.', 'The common prefix ends at the first difference or the end of the shorter word.', 'k < first.length guards the end; last[k] is undefined past its end, which stops the loop.', 'Nothing simpler.', 'Comparing two strings from the front.'),
    N(7, 'Extends the shared prefix by one letter.', 'Letter k matched.', 'k++ adds one to the length.', 'Nothing simpler.', 'Measuring a common prefix.'),
    N(9, 'Returns the first k letters.', 'They are shared by the first and last words, so by all words.', 'first.slice(0, k).', 'Nothing else to compute.', 'Returning a prefix.'),
  ],
  complexity: { time: 'O(n·m·log n)', space: 'O(n)', reason: 'Sorting n words takes n log n comparisons of up to m letters; the sorted copy holds n references.' },
  run({ words }, t) {
    const sorted = [...words].sort();
    t.emit('sort', 2, `Sorted: ${sorted.join(', ')}.`, textViz(sorted.map((w, i) => ({ label: S(i), text: w }))), [['sorted', sorted]]);
    const first = sorted[0] ?? '';
    t.emit('first', 3, `first = ${q(first)}.`, textViz([{ label: 'first', text: first }]), [['first', first]]);
    const last = sorted[sorted.length - 1] ?? '';
    t.emit('last', 4, `last = ${q(last)}.`, textViz([{ label: 'first', text: first }, { label: 'last', text: last }]), [['last', last]]);
    let k = 0;
    const pic = (hot: number[]) => textViz([{ label: 'first', text: first, done: range(0, k), hot }, { label: 'last', text: last, done: range(0, k), hot }]);
    t.emit('k', 5, 'k = 0: no letters compared yet.', pic([]), [['k', 0]]);
    for (;;) {
      const same = k < first.length && first[k] === last[k];
      t.emit('compare', 6, k >= first.length ? `${q(first)} has no letter ${S(k)}: stop.` : same ? `Letter ${S(k)}: both have ${q(first[k] ?? '')}.` : `Letter ${S(k)}: ${q(first[k] ?? '')} vs ${q(last[k] ?? '(end)')}: stop.`, pic(k < Math.max(first.length, last.length) ? [k] : []), [['k', k]]);
      if (!same) break;
      k++;
      t.emit('k++', 7, `The shared prefix is ${S(k)} letter(s) long.`, pic([]), [['k', k]]);
    }
    const out = first.slice(0, k);
    t.emit('return', 9, `Return the answer ${q(out)}.`, pic([]), [['answer', out]]);
    return out;
  },
};

export const longestCommonPrefix: AlgorithmDef<Words, string> = {
  id: 'longest-common-prefix',
  title: 'Longest common prefix of a list of words',
  source: credit(79, 'Longest Common Prefix', 67, 'longest-common-prefix'),
  family: 'string',
  catalogueIds: ['t0079'],
  fields: [{ name: 'words', label: 'Words', hint: 'Lowercase words, spaces or commas between. Up to 8 words of up to 12 letters.' }],
  limits: '1–8 words, each 1–12 lowercase letters.',
  parse(raw) {
    const w = wordList(raw['words'], 'words', { min: 1, max: 8, maxLen: 12 });
    return w.ok ? { ok: true, input: { words: w.input } } : w;
  },
  optimalName: 'Compare column by column',
  approaches: [lcpBrute],
  listing: `function solve({ words }) {
  const first = words[0];
  for (let k = 0; k < first.length; k++) {
    for (const w of words) {
      if (k >= w.length || w[k] !== first[k]) {
        return first.slice(0, k);
      }
    }
  }
  return first;
}`,
  syntaxLines: [7, 8, 9, 11],
  notes: [
    fn('the list of words', 'returns the longest prefix shared by every word'),
    N(2, 'Uses the first word as the reference.', 'The common prefix is a prefix of every word, including the first.', 'Index 0 of the list.', 'Using the shortest word bounds the loop tighter.', 'Picking a reference item.'),
    N(3, 'Walks the letter positions of the reference word.', 'The prefix grows one column at a time.', 'A counting loop over k.', 'Sorting first is the brute force.', 'Column-by-column scans.'),
    N(4, 'Checks every word at this position.', 'The letter must match in all of them.', 'for…of over the words.', 'Nothing simpler.', 'Checking a property across a list.'),
    N(5, 'Stops if this word is too short or has a different letter here.', 'Either way the common prefix cannot include column k.', 'k >= w.length covers a shorter word; the second test covers a different letter.', 'Nothing simpler.', 'Finding the first mismatch.'),
    N(6, 'Returns the first k letters.', 'Columns 0 to k − 1 matched in every word.', 'first.slice(0, k); with k = 0 it is "".', 'Nothing else to compute.', 'Early return of a prefix.'),
    N(10, 'Returns the whole reference word.', 'Every one of its letters matched in every word.', 'A plain return after the loops.', 'Nothing else to compute.', 'The end of a full scan.'),
  ],
  complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'At most m columns, each checked in n words; the answer is cut once.' },
  run({ words }, t) {
    const first = words[0] ?? '';
    const pic = (k: number, row: number | null) => textViz(words.map((w, i) => ({ label: S(i), text: w, done: range(0, Math.min(k, w.length)), hot: i === row && k < w.length ? [k] : [] })));
    t.emit('first', 2, `Reference word: ${q(first)}.`, pic(0, 0), [['first', first]]);
    for (let k = 0; k < first.length; k++) {
      t.emit('column', 3, `Column ${S(k)}: does every word have ${q(first[k] ?? '')} here?`, pic(k, null), [['k', k]]);
      for (let r = 0; r < words.length; r++) {
        const w = words[r] ?? '';
        t.emit('word', 4, `Check word ${S(r)}, ${q(w)}.`, pic(k, r), [['k', k], ['w', w]]);
        const stop = k >= w.length || w[k] !== first[k];
        t.emit('test', 5, k >= w.length ? `${q(w)} has no letter at ${S(k)}: stop.` : stop ? `${q(w[k] ?? '')} ≠ ${q(first[k] ?? '')}: stop.` : `${q(w[k] ?? '')} matches.`, pic(k, r), [['k', k]]);
        if (stop) {
          const out = first.slice(0, k);
          t.emit('return', 6, `Return the answer ${q(out)}.`, pic(k, r), [['answer', out]]);
          return out;
        }
      }
    }
    t.emit('return', 10, `Every letter of ${q(first)} is shared: return it.`, pic(first.length, null), [['answer', first]]);
    return first;
  },
  oracle: ({ words }) => {
    let p = words[0] ?? '';
    for (const w of words) while (!w.startsWith(p)) p = p.slice(0, -1);
    return p;
  },
  format: (o) => q(o),
  teaching: {
    statement: 'Given a list of lowercase words, return the longest string that every word starts with. If they share no first letter, return the empty string.',
    inputFormat: 'A list of 1 to 8 lowercase words, each 1 to 12 letters.',
    outputFormat: 'The longest common prefix, in quotes ("" if none).',
    intuition: 'Line the words up and read down the columns from the left; the prefix ends at the first column where some word differs or runs out.',
    bruteForce: 'Sort, then compare only the first and last words: O(n·m·log n).',
    optimal: 'Column by column against the first word: O(n·m).',
    edgeCases: ['One word: the whole word is the answer.', 'A word that is a prefix of the others: it is the answer.', 'Different first letters: "".'],
    mistakes: ['Reading past the end of a shorter word.', 'Comparing only neighbouring words and missing a mismatch elsewhere.'],
    hints: ['Which word limits how long the prefix can be?', 'What two ways can a column fail?'],
    interview: 'Mention the sorting trick and the trie approach for many queries over the same word set.',
  },
  examples: [
    { name: 'Typical', raw: { words: 'flower flow flight' }, why: 'Shared prefix "fl".' },
    { name: 'Nothing shared', raw: { words: 'dog racecar car' }, why: 'Answer "".' },
    { name: 'One is a prefix', raw: { words: 'flow flower flowing' }, why: 'The whole first word is shared.' },
    { name: 'One word', raw: { words: 'alone' }, why: 'The word itself.' },
  ],
  generate(rand) {
    const stem = randWord(rand, randInt(rand, 0, 4), 'ab');
    const n = randInt(rand, 1, 6);
    return { words: Array.from({ length: n }, () => (stem + randWord(rand, randInt(rand, stem.length === 0 ? 1 : 0, 4), 'ab')).slice(0, 12)).join(' ') };
  },
};

// ───────────────────────────── Isomorphic strings ─────────────────────────────

interface ST {
  readonly s: string;
  readonly t: string;
}

const isoBrute: Approach<ST, boolean> = {
  key: 'brute',
  name: 'Compare every pair of positions',
  idea: 'Two strings are isomorphic exactly when, for every pair of positions, "same letter in s" matches "same letter in t". Check all n² / 2 pairs.',
  listing: `function solve({ s, t }) {
  for (let i = 0; i < s.length; i++) {
    for (let j = i + 1; j < s.length; j++) {
      if ((s[i] === s[j]) !== (t[i] === t[j])) {
        return false;
      }
    }
  }
  return true;
}`,
  syntaxLines: [6, 7, 8, 10],
  notes: [
    fn('the two strings', 'decides whether s can be turned into t by a one-to-one letter replacement'),
    N(2, 'Picks the first position of a pair.', 'Every pair of positions is checked.', 'A counting loop over i.', 'Maps check each position once (the optimal approach).', 'Enumerating pairs.'),
    N(3, 'Picks the second position, after i.', 'Each unordered pair is checked once.', 'j starts at i + 1.', 'Nothing simpler.', 'Enumerating pairs.'),
    N(4, 'Checks that equal letters in s line up with equal letters in t, and different with different.', 'A one-to-one replacement keeps exactly that pattern.', 'Two equality tests, compared with !== (they must agree).', 'Nothing simpler.', 'Comparing the "shape" of two sequences.'),
    N(5, 'Answers false at the first pair whose pattern differs.', 'No replacement can fix it.', 'An early return ends the function here.', 'Nothing simpler.', 'Searching for a counterexample.'),
    N(9, 'Answers true after the loop.', 'Every pair has the same pattern in both strings.', 'A plain return after the loops.', 'Nothing else to compute.', 'The end of a counterexample search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 pairs, each checked in constant time.' },
  run({ s, t: u }, tr) {
    const pic = (hot: number[]) => textViz([{ label: 's', text: s, hot }, { label: 't', text: u, hot }]);
    for (let i = 0; i < s.length; i++) {
      tr.emit('i', 2, `First position of the pair: ${S(i)}.`, pic([i]), [['i', i]]);
      for (let j = i + 1; j < s.length; j++) {
        tr.emit('j', 3, `Pair (${S(i)}, ${S(j)}).`, pic([i, j]), [['i', i], ['j', j]]);
        const a = s[i] === s[j];
        const b = u[i] === u[j];
        tr.emit('test', 4, a === b ? `s: ${a ? 'same' : 'different'}; t: ${b ? 'same' : 'different'}. The patterns agree.` : `s says ${a ? 'same' : 'different'} but t says ${b ? 'same' : 'different'}.`, pic([i, j]), [['i', i], ['j', j]]);
        if (a !== b) {
          tr.emit('return', 5, 'Return false: the letter patterns differ.', pic([i, j]), [['answer', false]]);
          return false;
        }
      }
    }
    tr.emit('return', 9, 'Return true: every pair has the same pattern.', pic([]), [['answer', true]]);
    return true;
  },
};

export const isomorphicStrings: AlgorithmDef<ST, boolean> = {
  id: 'isomorphic-strings',
  title: 'Are two strings isomorphic?',
  source: credit(252, 'Isomorphic Strings', 68, 'isomorphic-string'),
  family: 'hashing',
  catalogueIds: ['t0252'],
  ...(twoWords('s', 't', 14, true) as unknown as Pick<AlgorithmDef<ST, boolean>, 'fields' | 'limits' | 'parse'>),
  optimalName: 'Two maps, one per direction',
  approaches: [isoBrute],
  listing: `function solve({ s, t }) {
  const sToT = new Map();
  const tToS = new Map();
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    const b = t[i];
    if ((sToT.has(a) && sToT.get(a) !== b) || (tToS.has(b) && tToS.get(b) !== a)) {
      return false;
    }
    sToT.set(a, b);
    tToS.set(b, a);
  }
  return true;
}`,
  syntaxLines: [9, 12, 14],
  notes: [
    fn('the two strings', 'decides whether s can be turned into t by a one-to-one letter replacement'),
    N(2, 'Creates the map from each letter of s to its partner in t.', 'Each letter of s must always turn into the same letter.', 'new Map(), filled as pairs are seen.', 'An array of 26 entries works for lowercase letters.', 'Recording a mapping as it is discovered.'),
    N(3, 'Creates the reverse map, from t back to s.', 'Two different letters of s must not turn into the same letter of t.', 'A second Map, filled alongside the first.', 'Checking all values of the first map would be slower.', 'Enforcing a one-to-one mapping.'),
    N(4, 'Walks both strings position by position.', 'Each position pairs one letter of s with one of t.', 'A counting loop over i.', 'Nothing simpler.', 'Parallel scans of two sequences.'),
    N(5, 'Reads the letter of s at i.', 'It is one side of the pair.', 'Indexing the string.', 'Nothing simpler.', 'Reading aligned pairs of letters.'),
    N(6, 'Reads the letter of t at i.', 'It is the other side of the pair.', 'Indexing the string.', 'Nothing simpler.', 'Reading aligned pairs of letters.'),
    N(7, 'Checks whether this pair breaks an earlier pairing in either direction.', 'a already paired with another letter, or b already claimed by another letter, both make it impossible.', 'has then get on each map, joined by ||.', 'Nothing simpler.', 'Validating a one-to-one mapping.'),
    N(8, 'Answers false on a broken pairing.', 'No replacement can satisfy both pairings.', 'An early return ends the function here.', 'Nothing simpler.', 'Searching for a counterexample.'),
    N(10, 'Records the pairing a → b.', 'Later occurrences of a must turn into b.', 'Map set; setting the same pair again changes nothing.', 'Nothing simpler.', 'Recording a mapping.'),
    N(11, 'Records the pairing b ← a.', 'Later occurrences of b must come from a.', 'Map set on the reverse map.', 'Nothing simpler.', 'Recording a mapping.'),
    N(13, 'Answers true after the loop.', 'Every pair was consistent in both directions.', 'A plain return after the loop.', 'Nothing else to compute.', 'The end of a validation scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass; each map holds at most 26 letters, a constant.' },
  run({ s, t: u }, tr) {
    const sToT = new Map<string, string>();
    const tToS = new Map<string, string>();
    const pic = (hot: number[]) => textViz([{ label: 's', text: s, hot }, { label: 't', text: u, hot }, { label: 's→t', text: [...sToT].map(([a, b]) => a + b).join(' ') }]);
    tr.emit('sToT', 2, 'sToT is empty.', pic([]), [['sToT', '{}']]);
    tr.emit('tToS', 3, 'tToS is empty.', pic([]), [['tToS', '{}']]);
    for (let i = 0; i < s.length; i++) {
      tr.emit('i', 4, `Position ${S(i)}.`, pic([i]), [['i', i]]);
      const a = s[i] ?? '';
      tr.emit('a', 5, `The letter of s: ${q(a)}.`, pic([i]), [['a', a]]);
      const b = u[i] ?? '';
      tr.emit('b', 6, `The letter of t: ${q(b)}.`, pic([i]), [['b', b]]);
      const clash1 = sToT.has(a) && sToT.get(a) !== b;
      const clash2 = tToS.has(b) && tToS.get(b) !== a;
      tr.emit('test', 7, clash1 ? `${q(a)} already turns into ${q(sToT.get(a) ?? '')}, not ${q(b)}.` : clash2 ? `${q(b)} already comes from ${q(tToS.get(b) ?? '')}, not ${q(a)}.` : `${q(a)} → ${q(b)} fits everything so far.`, pic([i]), [['a', a], ['b', b]]);
      if (clash1 || clash2) {
        tr.emit('return', 8, 'Return false: the pairing is not one-to-one.', pic([i]), [['answer', false]]);
        return false;
      }
      sToT.set(a, b);
      tr.emit('set1', 10, `Record ${q(a)} → ${q(b)}.`, pic([i]), [['sToT', JSON.stringify(Object.fromEntries(sToT))]]);
      tToS.set(b, a);
      tr.emit('set2', 11, `Record ${q(b)} ← ${q(a)}.`, pic([i]), [['tToS', JSON.stringify(Object.fromEntries(tToS))]]);
    }
    tr.emit('return', 13, 'Return true: one-to-one all the way.', pic([]), [['answer', true]]);
    return true;
  },
  oracle: ({ s, t }) => {
    const shape = (w: string) => [...w].map((c) => w.indexOf(c)).join(',');
    return shape(s) === shape(t);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Two strings of the same length are isomorphic if the letters of the first can be replaced, consistently and one-to-one, to produce the second: every copy of a letter turns into the same letter, and no two different letters turn into the same one. Decide whether s and t are isomorphic.',
    inputFormat: 'Two lowercase words s and t of the same length, up to 14 letters.',
    outputFormat: 'true if they are isomorphic, otherwise false.',
    intuition: 'Record each pairing as you go, in both directions. A pairing that contradicts an earlier one, either way round, ends the search.',
    bruteForce: 'Compare the equal/different pattern of every pair of positions: O(n²).',
    optimal: 'Two maps (s → t and t → s) filled in one pass: O(n).',
    edgeCases: ['"ab" and "aa": a one-way map alone says yes, but b and a both turn into "a", so the answer is no.', 'Identical strings are always isomorphic.'],
    mistakes: ['Checking only the s → t direction.', 'Comparing letter counts instead of positions ("ab"/"ba" is fine, but counts miss order problems like "aab"/"aba").'],
    hints: ['What must stay true every time a letter of s appears again?', 'Can two different letters of s turn into the same letter of t?'],
    interview: 'Mention the "first-occurrence index" signature (the oracle here): two strings are isomorphic when those signatures match.',
  },
  examples: [
    { name: 'Isomorphic', raw: { s: 'egg', t: 'add' }, why: 'e → a, g → d.' },
    { name: 'Two into one', raw: { s: 'ab', t: 'aa' }, why: 'a and b would both turn into "a": false.' },
    { name: 'Longer', raw: { s: 'paper', t: 'title' }, why: 'p → t, a → i, e → l, r → e.' },
    { name: 'One into two', raw: { s: 'foo', t: 'bar' }, why: 'o would turn into both a and r: false.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const s = randWord(rand, n, 'abc');
    if (rand() < 0.5) {
      const map: Record<string, string> = { a: 'x', b: 'y', c: 'z' };
      return { s, t: [...s].map((c) => map[c] ?? 'x').join('') };
    }
    return { s, t: randWord(rand, n, 'xyz') };
  },
};

// ───────────────────────────── Rotate string ─────────────────────────────

interface SG {
  readonly s: string;
  readonly goal: string;
}

const rotBrute: Approach<SG, boolean> = {
  key: 'brute',
  name: 'Try every rotation',
  idea: 'Build each of the n rotations of s (move the first k letters to the end) and compare it with goal. n rotations of n letters each: O(n²).',
  listing: `function solve({ s, goal }) {
  if (s.length !== goal.length) {
    return false;
  }
  for (let k = 0; k < s.length; k++) {
    const rotated = s.slice(k) + s.slice(0, k);
    if (rotated === goal) {
      return true;
    }
  }
  return false;
}`,
  syntaxLines: [4, 9, 10, 12],
  notes: [
    fn('the string and the goal', 'decides whether some rotation of s equals goal'),
    N(2, 'Checks that the two strings have the same length.', 'Rotating never changes the length.', 'A strict comparison of lengths.', 'Nothing simpler.', 'Cheap rejections first.'),
    N(3, 'Answers false for different lengths.', 'No rotation can match.', 'An early return ends the function here.', 'Nothing simpler.', 'Cheap rejections first.'),
    N(5, 'Tries each rotation amount k.', 'There are exactly s.length different rotations.', 'A counting loop over k.', 'Searching goal inside s + s covers all rotations at once (the optimal approach).', 'Trying every shift.'),
    N(6, 'Builds the rotation: letters from k onward, then the first k letters.', 'That is what one rotation by k looks like.', 'Two slices joined with +.', 'Nothing simpler.', 'Rotating a string.'),
    N(7, 'Compares the rotation with goal.', 'A match answers the question.', 'Strict string comparison.', 'Nothing simpler.', 'Checking candidates.'),
    N(8, 'Answers true at the first match.', 'One matching rotation is enough.', 'An early return ends the function here.', 'Nothing simpler.', 'Stopping at a found answer.'),
    N(11, 'Answers false after the loop.', 'No rotation matched.', 'A plain return after the loop.', 'Nothing else to compute.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n rotations, each built and compared in O(n).' },
  run({ s, goal }, t) {
    const pic = (rot: string, hot: number[] = []) => textViz([{ label: 's', text: s, hot }, { label: 'rotation', text: rot }, { label: 'goal', text: goal }]);
    t.emit('len', 2, s.length === goal.length ? `Both have ${S(s.length)} letters.` : `Lengths differ: ${S(s.length)} vs ${S(goal.length)}.`, pic(''), [['n', s.length]]);
    if (s.length !== goal.length) {
      t.emit('return', 3, 'Return false: lengths differ.', pic(''), [['answer', false]]);
      return false;
    }
    for (let k = 0; k < s.length; k++) {
      t.emit('k', 5, `Rotate by k = ${S(k)}.`, pic('', range(0, k)), [['k', k]]);
      const rotated = s.slice(k) + s.slice(0, k);
      t.emit('rotate', 6, `Rotation: ${q(rotated)}.`, pic(rotated, range(0, k)), [['rotated', rotated]]);
      t.emit('compare', 7, rotated === goal ? `${q(rotated)} equals goal.` : `${q(rotated)} is not goal.`, pic(rotated), [['rotated', rotated]]);
      if (rotated === goal) {
        t.emit('return', 8, `Return true: rotating by ${S(k)} gives goal.`, pic(rotated), [['answer', true]]);
        return true;
      }
    }
    t.emit('return', 11, 'Return false: no rotation matches.', pic(''), [['answer', false]]);
    return false;
  },
};

export const rotateString: AlgorithmDef<SG, boolean> = {
  id: 'rotate-string',
  title: 'Is one string a rotation of another?',
  source: credit(324, 'Rotate String', 69, 'rotate-string'),
  family: 'string',
  catalogueIds: ['t0324'],
  ...(twoWords('s', 'goal', 12, false) as unknown as Pick<AlgorithmDef<SG, boolean>, 'fields' | 'limits' | 'parse'>),
  optimalName: 'Look for goal inside s + s',
  approaches: [rotBrute],
  listing: `function solve({ s, goal }) {
  return s.length === goal.length && (s + s).includes(goal);
}`,
  syntaxLines: [3],
  notes: [
    fn('the string and the goal', 'decides whether some rotation of s equals goal'),
    N(2, 'Answers whether goal has the same length and appears inside s written twice.', 's + s contains every rotation of s as a substring of length n, and nothing else of that length.', 'A length check, then includes on the doubled string.', 'Building each rotation separately is the brute force.', 'Rotation and cyclic-shift questions.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 's + s has 2n letters; a linear-time matcher (KMP, as in the kmp-lps problem) searches it in O(n). JavaScript\'s includes is not guaranteed linear, but is fast in practice.' },
  run({ s, goal }, t) {
    const same = s.length === goal.length;
    const doubled = s + s;
    const at = same ? doubled.indexOf(goal) : -1;
    t.emit('len', 2, same ? `Same length (${S(s.length)}). Write s twice: ${q(doubled)}.` : `Lengths differ (${S(s.length)} vs ${S(goal.length)}): false at once.`, textViz([{ label: 's + s', text: doubled }, { label: 'goal', text: goal }]), [['s + s', doubled]]);
    if (!same) return false;
    t.emit('search', 2, at >= 0 ? `goal appears in s + s at index ${S(at)}: rotating s by ${S(at)} gives goal.` : 'goal does not appear in s + s: no rotation matches.', textViz([{ label: 's + s', text: doubled, hot: at >= 0 ? range(at, at + goal.length) : [] }, { label: 'goal', text: ' '.repeat(Math.max(0, at)) + goal }]), [['answer', at >= 0]]);
    return at >= 0;
  },
  oracle: ({ s, goal }) => {
    if (s.length !== goal.length) return false;
    let r = s;
    for (let k = 0; k < s.length; k++) {
      if (r === goal) return true;
      r = r.slice(1) + r[0];
    }
    return false;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'A rotation moves some letters from the front of a string to its back, keeping their order. Given s and goal, decide whether some rotation of s (including no rotation) equals goal.',
    inputFormat: 'Two lowercase words s and goal, each up to 12 letters.',
    outputFormat: 'true if goal is a rotation of s, otherwise false.',
    intuition: 'Write s twice: every rotation of s appears inside it as a window of length n. So goal is a rotation exactly when it has length n and appears in s + s.',
    bruteForce: 'Build all n rotations and compare each: O(n²).',
    optimal: 'Length check plus a substring search in s + s: O(n) with a linear-time matcher.',
    edgeCases: ['Different lengths: false, even if goal appears inside s + s.', 's equal to goal: true with no rotation.'],
    mistakes: ['Forgetting the length check ("ab" inside "abab" would wrongly match goal "a").', 'Only trying rotations in one direction is fine, but stopping before k = n − 1 misses some.'],
    hints: ['What do you see if you write "abcde" twice in a row?', 'Which windows of that doubled string are rotations?'],
    interview: 'The doubling trick is classic; mention KMP for a guaranteed linear search.',
  },
  examples: [
    { name: 'A rotation', raw: { s: 'abcde', goal: 'cdeab' }, why: 'Rotate by 2.' },
    { name: 'Not a rotation', raw: { s: 'abcde', goal: 'abced' }, why: 'Same letters, wrong order.' },
    { name: 'Different lengths', raw: { s: 'ab', goal: 'a' }, why: 'Rejected by the length check.' },
  ],
  generate(rand) {
    const s = randWord(rand, randInt(rand, 1, 8), 'ab');
    const k = randInt(rand, 0, s.length - 1);
    if (rand() < 0.5) return { s, goal: s.slice(k) + s.slice(0, k) };
    return { s, goal: randWord(rand, rand() < 0.8 ? s.length : randInt(rand, 1, 8), 'ab') };
  },
};

// ───────────────────────────── Valid anagram ─────────────────────────────

const anaBrute: Approach<ST, boolean> = {
  key: 'brute',
  name: 'Sort both and compare',
  idea: 'Anagrams contain the same letters the same number of times, so sorting both strings gives the same result. Sorting costs n log n.',
  listing: `function solve({ s, t }) {
  const a = s.split('').sort().join('');
  const b = t.split('').sort().join('');
  return a === b;
}`,
  syntaxLines: [5],
  notes: [
    fn('the two strings', 'decides whether t uses exactly the letters of s'),
    N(2, 'Sorts the letters of s.', 'Sorting puts equal letters together in a fixed order.', 'split into letters, sort, join back.', 'Counting letters avoids the sort (the optimal approach).', 'Canonical forms: two things are equal if their sorted forms are.'),
    N(3, 'Sorts the letters of t the same way.', 'Both must be in the same canonical form to compare.', 'The same three steps.', 'Nothing simpler.', 'Canonical forms.'),
    N(4, 'Answers whether the sorted forms are equal.', 'Equal sorted letters means the same letters, the same number of times.', 'Strict string comparison.', 'Nothing simpler.', 'Comparing canonical forms.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Two sorts of n letters, each into a new list.' },
  run({ s, t: u }, tr) {
    const a = s.split('').sort().join('');
    tr.emit('a', 2, `s sorted: ${q(a)}.`, textViz([{ label: 's', text: s }, { label: 'sorted s', text: a }]), [['a', a]]);
    const b = u.split('').sort().join('');
    tr.emit('b', 3, `t sorted: ${q(b)}.`, textViz([{ label: 'sorted s', text: a }, { label: 'sorted t', text: b }]), [['b', b]]);
    const ok = a === b;
    tr.emit('return', 4, ok ? 'The sorted forms match: anagrams.' : 'The sorted forms differ: not anagrams.', textViz([{ label: 'sorted s', text: a }, { label: 'sorted t', text: b }]), [['answer', ok]]);
    return ok;
  },
};

export const validAnagram: AlgorithmDef<ST, boolean> = {
  id: 'valid-anagram',
  title: 'Are two strings anagrams?',
  source: credit(52, 'Valid Anagram', 70, 'valid-anagram'),
  family: 'hashing',
  catalogueIds: ['t0052'],
  ...(twoWords('s', 't', 14, false) as unknown as Pick<AlgorithmDef<ST, boolean>, 'fields' | 'limits' | 'parse'>),
  optimalName: 'Count letters up and down',
  approaches: [anaBrute],
  listing: `function solve({ s, t }) {
  if (s.length !== t.length) {
    return false;
  }
  const count = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    count[s.charCodeAt(i) - 97]++;
    count[t.charCodeAt(i) - 97]--;
  }
  return count.every((c) => c === 0);
}`,
  syntaxLines: [4, 9, 11],
  notes: [
    fn('the two strings', 'decides whether t uses exactly the letters of s'),
    N(2, 'Checks that the lengths match.', 'Anagrams have the same number of letters.', 'A strict comparison of lengths.', 'The counting would catch it too, but this is cheaper.', 'Cheap rejections first.'),
    N(3, 'Answers false for different lengths.', 'They cannot be anagrams.', 'An early return ends the function here.', 'Nothing simpler.', 'Cheap rejections first.'),
    N(5, 'Makes 26 counters, one per letter, all 0.', 'Each letter of s adds one and each letter of t takes one away.', 'An array indexed 0 for a to 25 for z.', 'A Map works for any alphabet, a little slower.', 'Counting over a small fixed alphabet.'),
    N(6, 'Walks both strings together.', 'They have the same length, so one loop covers both.', 'A counting loop over i.', 'Two separate loops work the same.', 'Parallel scans of two sequences.'),
    N(7, 'Adds one for the letter of s at i.', 's supplies letters.', 'charCodeAt(i) − 97 turns a into 0 and z into 25.', 'Nothing simpler.', 'Counting letters.'),
    N(8, 'Takes one away for the letter of t at i.', 't uses letters up.', 'The same index trick, then −−.', 'Nothing simpler.', 'Counting letters.'),
    N(10, 'Answers whether every counter is back at 0.', 'Zero everywhere means each letter was supplied and used equally often.', 'every stops at the first non-zero counter.', 'Nothing simpler.', 'Checking a balance.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over n letters and 26 counters, a constant.' },
  run({ s, t: u }, tr) {
    const count = new Array<number>(26).fill(0);
    const table = () => count.flatMap((c, k) => (c !== 0 ? [[String.fromCharCode(97 + k), S(c)] as const] : []));
    const pic = (hot: number[]) => ({ kind: 'hash' as const, values: count, caption: 'Counters, one per letter a to z', marks: {}, highlight: hot, table: table().map(([key, value]) => ({ key, value })), hot: null, found: null });
    tr.emit('len', 2, s.length === u.length ? `Both have ${S(s.length)} letters.` : `Lengths differ: ${S(s.length)} vs ${S(u.length)}.`, textViz([{ label: 's', text: s }, { label: 't', text: u }]), [['n', s.length]]);
    if (s.length !== u.length) {
      tr.emit('return', 3, 'Return false: lengths differ.', textViz([{ label: 's', text: s }, { label: 't', text: u }]), [['answer', false]]);
      return false;
    }
    tr.emit('count', 5, '26 counters, all 0.', pic([]), [['count', 'all 0']]);
    for (let i = 0; i < s.length; i++) {
      tr.emit('i', 6, `Position ${S(i)}: s has ${q(s[i] ?? '')}, t has ${q(u[i] ?? '')}.`, pic([]), [['i', i]]);
      const a = s.charCodeAt(i) - 97;
      count[a] = (count[a] ?? 0) + 1;
      tr.emit('up', 7, `${q(s[i] ?? '')} supplied: its counter is ${S(count[a])}.`, pic([a]), [['i', i]]);
      const b = u.charCodeAt(i) - 97;
      count[b] = (count[b] ?? 0) - 1;
      tr.emit('down', 8, `${q(u[i] ?? '')} used: its counter is ${S(count[b])}.`, pic([b]), [['i', i]]);
    }
    const ok = count.every((c) => c === 0);
    tr.emit('return', 10, ok ? 'Every counter is 0: anagrams.' : 'Some counter is not 0: not anagrams.', pic(count.flatMap((c, k) => (c !== 0 ? [k] : []))), [['answer', ok]]);
    return ok;
  },
  oracle: ({ s, t }) => {
    if (s.length !== t.length) return false;
    let rest = t;
    for (const c of s) {
      const k = rest.indexOf(c);
      if (k < 0) return false;
      rest = rest.slice(0, k) + rest.slice(k + 1);
    }
    return true;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given two lowercase strings s and t, decide whether t is an anagram of s: the same letters, each used the same number of times, in any order.',
    inputFormat: 'Two lowercase words s and t, each up to 14 letters.',
    outputFormat: 'true if t is an anagram of s, otherwise false.',
    intuition: 'Only how many of each letter matters. Count up for s, count down for t, and check every count returns to zero.',
    bruteForce: 'Sort both strings and compare: O(n log n).',
    optimal: '26 counters, up for s and down for t: O(n) time, O(1) memory.',
    edgeCases: ['Different lengths: false immediately.', 'Same letters, different counts ("aab" vs "abb"): false.'],
    mistakes: ['Checking only that every letter of t appears in s, ignoring counts.', 'Using a fixed 26-letter array for input that can contain other characters.'],
    hints: ['What stays the same when you rearrange letters?', 'Could one array of counters serve both strings?'],
    interview: 'Ask about the alphabet; for Unicode use a Map instead of 26 counters.',
  },
  examples: [
    { name: 'Anagram', raw: { s: 'anagram', t: 'nagaram' }, why: 'Same letters, same counts.' },
    { name: 'Not an anagram', raw: { s: 'rat', t: 'car' }, why: 'Different letters.' },
    { name: 'Different lengths', raw: { s: 'ab', t: 'abc' }, why: 'Rejected at once.' },
    { name: 'Different counts', raw: { s: 'aab', t: 'abb' }, why: 'Same letters but different counts.' },
  ],
  generate(rand) {
    const s = randWord(rand, randInt(rand, 1, 10), 'abc');
    if (rand() < 0.5) return { s, t: [...s].sort(() => rand() - 0.5).join('') };
    return { s, t: randWord(rand, rand() < 0.8 ? s.length : randInt(rand, 1, 10), 'abc') };
  },
};

// ───────────────────────────── Sort characters by frequency ─────────────────────────────

const freqBrute: Approach<Str, string[]> = {
  key: 'brute',
  name: 'Count each letter, then sort the pairs',
  idea: 'Count every distinct letter, collect (letter, count) pairs, and sort them by count, highest first, with alphabetical order breaking ties. The sort costs k log k for k distinct letters, plus a scan of s per letter to count it.',
  listing: `function solve({ s }) {
  const pairs = [];
  for (const ch of new Set(s)) {
    const count = s.split(ch).length - 1;
    pairs.push([ch, count]);
  }
  pairs.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
  return pairs.map((p) => p[0]);
}`,
  syntaxLines: [6, 9],
  notes: [
    fn('the string', 'lists its distinct letters from most to least frequent (alphabetical on ties)'),
    N(2, 'Starts an empty list of (letter, count) pairs.', 'Each distinct letter gets one pair.', 'An array literal.', 'A Map of counts works the same.', 'Collecting results to sort.'),
    N(3, 'Visits each distinct letter once.', 'Each letter needs exactly one count.', 'new Set(s) keeps one copy of each letter in first-seen order.', 'Counting in a single pass avoids rescanning s (the optimal approach).', 'Iterating distinct values.'),
    N(4, 'Counts how often this letter appears.', 'The sort order depends on the counts.', 'Splitting s on the letter makes count + 1 pieces.', 'A loop with a counter does the same scan.', 'Counting occurrences.'),
    N(5, 'Records the pair.', 'It is sorted later.', 'pairs.push([ch, count]) appends at the end.', 'Nothing simpler.', 'Collecting results.'),
    N(7, 'Sorts by count, highest first, then alphabetically.', 'That is the required order.', 'y[1] − x[1] orders by count; when that is 0, || falls back to the letters.', 'Bucketing by count avoids the comparison sort.', 'Sorting with a tie-break.'),
    N(8, 'Keeps just the letters, in sorted order.', 'The answer lists letters only.', 'map takes the first part of each pair.', 'Nothing simpler.', 'Projecting sorted records.'),
  ],
  complexity: { time: 'O(n·k + k log k)', space: 'O(k)', reason: 'Each of the k distinct letters rescans the n letters, then k pairs are sorted.' },
  run({ s }, t) {
    const pairs: Array<[string, number]> = [];
    const table = () => pairs.map(([c, n]) => [c, S(n)] as const);
    const pic = () => ({ kind: 'hash' as const, values: [...s].map((c) => c.charCodeAt(0) - 96), caption: 'The letters of s as numbers (a = 1)', marks: {}, highlight: [], table: table().map(([key, value]) => ({ key, value })), hot: null, found: null });
    t.emit('pairs', 2, 'pairs is empty.', pic(), [['pairs', []]]);
    for (const ch of new Set(s)) {
      t.emit('letter', 3, `Distinct letter ${q(ch)}.`, pic(), [['ch', ch]]);
      const count = s.split(ch).length - 1;
      t.emit('count', 4, `${q(ch)} appears ${S(count)} time(s).`, pic(), [['count', count]]);
      pairs.push([ch, count]);
      t.emit('push', 5, `Record (${q(ch)}, ${S(count)}).`, pic(), [['pairs', pairs.length]]);
    }
    pairs.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : 1));
    t.emit('sort', 7, `Sorted: ${pairs.map(([c, n]) => `${c}:${S(n)}`).join(', ')}.`, pic(), [['pairs', pairs.length]]);
    const out = pairs.map((p) => p[0]);
    t.emit('return', 8, `Return the letters ${out.join(' ')}.`, pic(), [['answer', out]]);
    return out;
  },
};

export const sortCharsByFrequency: AlgorithmDef<Str, string[]> = {
  id: 'sort-chars-by-frequency',
  title: 'Sort characters by frequency',
  source: credit(303, 'Sort Characters by Frequency', 71, 'sort-characters-by-frequency'),
  family: 'hashing',
  catalogueIds: ['t0303'],
  fields: [{ name: 's', label: 'Text', hint: 'Lowercase letters a–z, up to 16.' }],
  limits: '1–16 lowercase letters.',
  parse(raw) {
    const w = lower(raw['s'], 's', 16);
    return w.ok ? { ok: true, input: { s: w.input } } : w;
  },
  optimalName: 'Count into 26 slots, read out by count',
  approaches: [freqBrute],
  listing: `function solve({ s }) {
  const count = new Array(26).fill(0);
  for (const ch of s) {
    count[ch.charCodeAt(0) - 97]++;
  }
  const out = [];
  for (let f = s.length; f >= 1; f--) {
    for (let c = 0; c < 26; c++) {
      if (count[c] === f) {
        out.push(String.fromCharCode(97 + c));
      }
    }
  }
  return out;
}`,
  syntaxLines: [5, 11, 12, 13, 15],
  notes: [
    fn('the string', 'lists its distinct letters from most to least frequent (alphabetical on ties)'),
    N(2, 'Makes 26 counters, one per letter.', 'Each letter\'s count decides its place in the answer.', 'An array indexed 0 for a to 25 for z.', 'A Map works for any alphabet.', 'Counting over a small fixed alphabet.'),
    N(3, 'Visits every letter of s.', 'Every occurrence is counted.', 'for…of over the string.', 'Nothing simpler.', 'Scanning a string.'),
    N(4, 'Adds one to that letter\'s counter.', 'After the loop every counter is exact.', 'charCodeAt(0) − 97 turns a into 0 and z into 25.', 'Nothing simpler.', 'Counting letters.'),
    N(6, 'Starts the answer list.', 'Letters are appended in the required order.', 'An array literal.', 'Nothing simpler.', 'Collecting results in order.'),
    N(7, 'Tries every possible count, from the largest down.', 'Higher counts come first; no letter can appear more than s.length times.', 'f counts down from s.length to 1.', 'Sorting (letter, count) pairs is the brute force.', 'Bucket-style ordering by a small key.'),
    N(8, 'Scans the 26 letters in alphabetical order.', 'Within one count, alphabetical order breaks ties for free.', 'c from 0 (a) to 25 (z).', 'Keeping a list of letters per count avoids rescanning 26 slots.', 'Reading buckets in order.'),
    N(9, 'Checks whether this letter has exactly the count f.', 'It belongs in the answer at this point.', 'A strict comparison with f.', 'Nothing simpler.', 'Bucket membership.'),
    N(10, 'Adds the letter to the answer.', 'Its count is f, the highest count not yet emitted.', 'String.fromCharCode(97 + c) turns the index back into a letter.', 'Nothing simpler.', 'Collecting results in order.'),
    N(14, 'Returns the letters in order.', 'Every count from high to low has been read out.', 'A plain return of the list.', 'Nothing else to compute.', 'The end of an ordered read-out.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One counting pass, then 26 slots checked for each of up to n counts; with the alphabet fixed at 26 this is linear in n, and the counters are a constant 26.' },
  run({ s }, t) {
    const count = new Array<number>(26).fill(0);
    const table = () => count.flatMap((c, k) => (c > 0 ? [[String.fromCharCode(97 + k), S(c)] as const] : []));
    const pic = (hot: number[] = []) => ({ kind: 'hash' as const, values: count, caption: 'Counters, one per letter a to z', marks: {}, highlight: hot, table: table().map(([key, value]) => ({ key, value })), hot: null, found: null });
    t.emit('count', 2, '26 counters, all 0.', pic(), [['count', 'all 0']]);
    for (const ch of s) {
      t.emit('letter', 3, `Next letter: ${q(ch)}.`, pic(), [['ch', ch]]);
      const k = ch.charCodeAt(0) - 97;
      count[k] = (count[k] ?? 0) + 1;
      t.emit('inc', 4, `${q(ch)} counted: ${S(count[k])}.`, pic([k]), [['ch', ch]]);
    }
    const out: string[] = [];
    t.emit('out', 6, 'The answer list starts empty.', pic(), [['out', []]]);
    for (let f = s.length; f >= 1; f--) {
      t.emit('f', 7, `Which letters appear exactly ${S(f)} time(s)?`, pic(), [['f', f]]);
      const hits = count.flatMap((c, k) => (c === f ? [k] : []));
      t.emit('scan', 8, `Scan a to z for count ${S(f)}.`, pic(hits), [['f', f]]);
      t.emit('test', 9, hits.length > 0 ? `Letters found: ${hits.map((k) => String.fromCharCode(97 + k)).join(', ')}.` : `No letter appears exactly ${S(f)} time(s).`, pic(hits), [['f', f]]);
      for (const k of hits) {
        out.push(String.fromCharCode(97 + k));
        t.emit('push', 10, `Add ${q(String.fromCharCode(97 + k))}: ${out.join(' ')}.`, pic([k]), [['out', [...out]]]);
      }
    }
    t.emit('return', 14, `Return the letters ${out.join(' ')}.`, pic(), [['answer', out]]);
    return out;
  },
  oracle: ({ s }) => {
    const letters = [...new Set(s)].sort();
    const n = (c: string) => [...s].filter((x) => x === c).length;
    const out: string[] = [];
    while (letters.length > 0) {
      let best = 0;
      for (let k = 1; k < letters.length; k++) if (n(letters[k] ?? '') > n(letters[best] ?? '')) best = k;
      out.push(...letters.splice(best, 1));
    }
    return out;
  },
  format: (o) => o.join(' '),
  teaching: {
    statement: 'Given a lowercase string, list each distinct letter once, ordered from the most frequent to the least frequent. Letters with the same frequency are listed alphabetically.',
    inputFormat: 'One lowercase word of 1 to 16 letters.',
    outputFormat: 'The distinct letters, most frequent first, separated by spaces.',
    intuition: 'Count the letters, then read them out by count from high to low; scanning a to z within each count handles ties automatically.',
    bruteForce: 'Count each distinct letter by rescanning, then sort (letter, count) pairs.',
    optimal: '26 counters, then for each count from n down to 1, emit the letters with that count in a–z order.',
    edgeCases: ['All letters equal: the answer is that one letter.', 'All letters different: alphabetical order.'],
    mistakes: ['Breaking ties by first appearance instead of alphabetically.', 'Repeating a letter once per occurrence when the answer wants each letter once.'],
    hints: ['What is the largest count any letter can have?', 'How can alphabetical order come out without a sort?'],
    interview: 'Mention bucket sort by frequency: counts are bounded by n, so no comparison sort is needed.',
  },
  examples: [
    { name: 'Typical', raw: { s: 'tree' }, why: 'e twice; r and t once, alphabetical.' },
    { name: 'Clear order', raw: { s: 'raaaajj' }, why: 'a 4, j 2, r 1.' },
    { name: 'One letter', raw: { s: 'zzz' }, why: 'A single distinct letter.' },
  ],
  generate: (rand) => ({ s: randWord(rand, randInt(rand, 1, 16), 'abcde') }),
};
