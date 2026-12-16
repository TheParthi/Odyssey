import { err, intList, intValue, randInt, word } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Parsed, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, randWord, textViz } from '../basics/kit.js';
import { credit } from '../maths/kit.js';

/**
 * Sliding window and two pointers, part 2 (Odyssey Sheet positions 272–279): the longest and
 * shortest window problems on strings, then the counting problems, where "exactly k" is counted
 * as "at most k" minus "at most k − 1".
 */

const S = String;
const q = (s: string) => JSON.stringify(s);
const span = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);
const showMap = (m: ReadonlyMap<string | number, number>) => (m.size === 0 ? '{}' : `{ ${[...m].map(([key, v]) => `${S(key)}: ${S(v)}`).join(', ')} }`);
const showObj = (o: Readonly<Record<string, number>>) => {
  const e = Object.entries(o);
  return e.length === 0 ? '{}' : `{ ${e.map(([key, v]) => `${key}: ${S(v)}`).join(', ')} }`;
};

const fn = (args: string, does: string): LineNote =>
  N(1, `Declares solve, which ${does}.`, `The playground and the tests call solve with ${args}.`, 'The input object is destructured so each field can be used by name.', 'A plain function keeps the idea visible; nothing else is needed here.', 'Any small computation over a string or an array.');

/** The string with a window [left, right] drawn as finished cells and the cell being read hot. */
function winText(s: string, left: number, right: number, cur: number | null, extra: ReadonlyArray<{ label: string; text: string }> = []): Viz {
  return textViz([{ label: 's', text: s, hot: cur === null ? [] : [cur], done: span(left, right + 1), off: span(0, Math.min(left, s.length)) }, ...extra.map((r) => ({ label: r.label, text: r.text }))], 'window over s, by index');
}

function letters(raw: string | undefined, field: string, max: number, alphabet: RegExp, describe: string): Parsed<string> {
  return word(raw, field, { min: 1, max, alphabet, describe });
}

// ───────────────────────────── 272 Longest substring with at most k distinct ─────────────────────────────

interface SK {
  readonly s: string;
  readonly k: number;
}

const lkBrute: Approach<SK, number> = {
  key: 'brute',
  name: 'Grow from every start',
  idea: 'For every start, add letters one at a time to a set and stop as soon as the set holds more than k letters. Every start is tried, so a long string is read about n² / 2 times.',
  listing: `function solve({ s, k }) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      seen.add(s[j]);
      if (seen.size > k) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('the string and k', 'returns the length of the longest piece of s with at most k different letters'),
    N(2, 'Starts the best length found at 0.', 'No substring has been checked yet, and 0 is the floor.', 'A plain number that only ever grows.', 'Storing the substring itself is unnecessary; only its length is asked for.', 'Any search for a maximum.'),
    N(3, 'Tries every index i as the start of the substring.', 'The longest valid substring starts somewhere; every start is a candidate.', 'i runs from 0 to the last index.', 'The sliding window avoids restarting at every i (the optimal approach).', 'Brute force over all substrings.'),
    N(4, 'Makes an empty set of the letters inside the current substring.', 'Each start begins a fresh substring, so nothing carries over.', 'A Set keeps each letter once, so its size is the distinct count.', 'A 26-slot array of counts would work too; a Set is shorter to write.', 'Counting distinct values seen so far.'),
    N(5, 'Extends the substring one letter at a time to the right.', 'Every end j ≥ i gives a different substring with the same start.', 'j runs from i to the end of the string.', 'Rebuilding the set for every (i, j) pair would add another factor of n.', 'Growing a range from a fixed start.'),
    N(6, 'Adds the new letter to the set.', 'The substring s[i..j] now includes s[j].', 'Adding a letter that is already present changes nothing.', 'Nothing simpler: the set does the duplicate check.', 'Tracking which values a range contains.'),
    N(7, 'Stops this start once more than k letters are inside.', 'Any longer substring from the same start still holds those letters, so it is invalid too.', 'break leaves the inner loop and moves to the next start.', 'Without the break the loop would still be right, only slower.', 'Pruning a scan once it can never become valid again.'),
    N(8, 'Records the substring length if it is the longest so far.', 'This substring has at most k letters, so it is a valid answer.', 'Its length is j − i + 1 because both ends are included.', 'Math.max keeps one number instead of a list of candidates.', 'Keeping the best over all valid candidates.'),
    N(11, 'Returns the longest valid length.', 'Every start and every end before the first break has been checked.', 'A single number; at least 1 because k ≥ 1.', 'Returning the length, as the problem asks, not the substring.', 'The end of a maximising search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(k)', reason: 'Up to n starts, each reading up to n letters; the set never holds more than k + 1 letters.' },
  run({ s, k }, t) {
    let best = 0;
    t.emit('best', 2, 'best = 0: no substring checked yet.', winText(s, 0, -1, null), [['best', 0]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Start a substring at index ${S(i)}.`, winText(s, i, i - 1, i), [['i', i]]);
      const seen = new Set<string>();
      t.emit('set', 4, 'seen starts empty for this start.', winText(s, i, i - 1, null, [{ label: 'seen', text: '' }]), [['seen', '{}']]);
      for (let j = i; j < s.length; j++) {
        t.emit('end', 5, `Extend to index ${S(j)}, the letter ${q(s[j] ?? '')}.`, winText(s, i, j, j, [{ label: 'seen', text: [...seen].join('') }]), [['j', j]]);
        seen.add(s[j] ?? '');
        t.emit('add', 6, `seen now holds ${S(seen.size)} letter(s): ${[...seen].join(', ')}.`, winText(s, i, j, j, [{ label: 'seen', text: [...seen].join('') }]), [['seen', [...seen].join(', ')]]);
        const over = seen.size > k;
        t.emit('check', 7, over ? `${S(seen.size)} letters is more than k = ${S(k)}: stop this start.` : `${S(seen.size)} letter(s) is within k = ${S(k)}: still valid.`, winText(s, i, j, j, [{ label: 'seen', text: [...seen].join('') }]), [['size', seen.size]]);
        if (over) break;
        const len = j - i + 1;
        const grew = len > best;
        best = Math.max(best, len);
        t.emit('best', 8, grew ? `Length ${S(len)} is the longest so far: best = ${S(best)}.` : `Length ${S(len)} does not beat best = ${S(best)}.`, winText(s, i, j, null), [['best', best]]);
      }
    }
    t.emit('return', 11, `Every start was tried. The answer is ${S(best)}.`, winText(s, 0, -1, null), [['answer', best]]);
    return best;
  },
};

export const longestSubstringKDistinct: AlgorithmDef<SK, number> = {
  id: 'longest-substring-k-distinct',
  title: 'Longest Substring With At Most K Distinct Characters',
  source: credit(313, 'Longest Substring With At Most K Distinct Characters', 272, 'longest-substring-with-at-most-k-distinct-characters'),
  family: 'two-pointer',
  catalogueIds: ['t0313'],
  fields: [
    { name: 's', label: 'String', hint: 'Lowercase letters a–z, 1 to 12 of them.' },
    { name: 'k', label: 'k', hint: 'How many different letters the substring may hold (1 to 26).' },
  ],
  limits: 's: 1–12 lowercase letters; k: 1–26. (The original allows a string of 100,000; twelve keeps every window visible.)',
  parse(raw) {
    const s = letters(raw['s'], 's', 12, /^[a-z]+$/, 'lowercase letters a–z');
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 1, 26);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
  optimalName: 'Sliding window with letter counts',
  approaches: [lkBrute],
  listing: `function solve({ s, k }) {
  const count = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    count.set(s[right], (count.get(s[right]) || 0) + 1);
    while (count.size > k) {
      const c = s[left];
      count.set(c, count.get(c) - 1);
      if (count.get(c) === 0) count.delete(c);
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  syntaxLines: [11, 13, 15],
  notes: [
    fn('the string and k', 'returns the length of the longest piece of s with at most k different letters'),
    N(2, 'Makes a map from each letter in the window to how many times it appears.', 'The number of keys in the map is the number of distinct letters inside the window.', 'A Map grows and shrinks as letters enter and leave the window.', 'A plain object works too, but Map.size gives the distinct count directly.', 'Sliding windows that track counts of values.'),
    N(3, 'Starts the window empty at the left end and the best length at 0.', 'The window [left, right] is built up from nothing.', 'left marks the first index inside the window.', 'Nothing simpler: two numbers describe the whole state besides the map.', 'Any two-pointer scan.'),
    N(4, 'Moves the right edge forward one letter per pass.', 'Every possible end of the substring is tried exactly once.', 'right runs from 0 to the last index; left never moves back.', 'Restarting from every start (the brute force) repeats work the window keeps.', 'Longest-window problems where a bad window only gets worse when grown.'),
    N(5, 'Counts the letter that just entered the window.', 'The window now includes s[right].', 'Reads the old count (0 if absent) and stores one more.', 'Updating the count by the one letter that entered keeps each step O(1).', 'The "add" half of a running window total.'),
    N(6, 'Shrinks from the left while too many different letters are inside.', 'A window with more than k letters is not a valid answer.', 'Each pass removes one letter; it stops as soon as the map has at most k keys.', 'A while, not an if: one removal may leave the distinct count unchanged.', 'Restoring a window rule that one step may not restore.'),
    N(7, 'Names the letter about to leave on the left.', 'Its count is the one that changes.', 'c is just s[left], read once for the next two lines.', 'Writing s[left] three times works but reads worse.', 'Naming a value used several times.'),
    N(8, 'Lowers that letter\'s count by one.', 'One copy of it is no longer inside the window.', 'Sets the count to the old count minus one.', 'Mirrors line 5 exactly: what leaves subtracts what entering added.', 'The "remove" half of a running window total.'),
    N(9, 'Deletes the letter from the map when its count reaches 0.', 'A letter with no copies left is no longer one of the distinct letters.', 'Map.delete removes the key, so count.size drops by one.', 'Keeping zero entries would make count.size wrong.', 'Counting distinct values in a moving range.'),
    N(10, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost letter.', 'The cell at the old left is now outside the window.', 'Moving one step at a time keeps the counts exact.', 'Any two-pointer shrink step.'),
    N(12, 'Records the window length if it is the longest so far.', 'After the shrink, the window has at most k letters, so it is valid.', 'Its length is right − left + 1 because both ends are included.', 'Math.max keeps one number; storing every window would waste memory.', 'Keeping the best over all valid windows.'),
    N(14, 'Returns the longest valid window length.', 'For every right end, the window was as long as the rule allows.', 'A single number; at least 1 because k ≥ 1.', 'The length is asked for, not the substring.', 'The end of a maximising scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(k)', reason: 'left and right each move forward at most n times; the map holds at most k + 1 letters.' },
  run({ s, k }, t) {
    const count = new Map<string, number>();
    let left = 0;
    let best = 0;
    t.emit('map', 2, 'count starts as an empty map: no letters in the window yet.', winText(s, 0, -1, null), [['count', '{}']]);
    t.emit('init', 3, 'left = 0 and best = 0: the window is empty.', winText(s, 0, -1, null), [['left', 0], ['best', 0]]);
    for (let right = 0; right < s.length; right++) {
      const c = s[right] ?? '';
      t.emit('extend', 4, `right = ${S(right)}: the window grows to take ${q(c)}.`, winText(s, left, right, right), [['right', right]]);
      count.set(c, (count.get(c) ?? 0) + 1);
      t.emit('add', 5, `${q(c)} now appears ${S(count.get(c))} time(s); ${S(count.size)} distinct letter(s) inside.`, winText(s, left, right, right), [['count', showMap(count)]]);
      for (;;) {
        const over = count.size > k;
        t.emit('check', 6, over ? `${S(count.size)} distinct letters is more than k = ${S(k)}: shrink from the left.` : `${S(count.size)} distinct letter(s) is within k = ${S(k)}: the window is valid.`, winText(s, left, right, null), [['distinct', count.size]]);
        if (!over) break;
        const d = s[left] ?? '';
        t.emit('take', 7, `The letter leaving on the left is ${q(d)} at index ${S(left)}.`, winText(s, left, right, left), [['c', d]]);
        count.set(d, (count.get(d) ?? 0) - 1);
        t.emit('dec', 8, `${q(d)} now appears ${S(count.get(d))} time(s) in the window.`, winText(s, left, right, left), [['count', showMap(count)]]);
        const gone = count.get(d) === 0;
        if (gone) count.delete(d);
        t.emit('drop', 9, gone ? `${q(d)} has no copies left, so it leaves the map.` : `${q(d)} still has copies inside, so it stays in the map.`, winText(s, left, right, left), [['count', showMap(count)]]);
        left++;
        t.emit('shrink', 10, `left moves to ${S(left)}.`, winText(s, left, right, null), [['left', left]]);
      }
      const len = right - left + 1;
      const grew = len > best;
      best = Math.max(best, len);
      t.emit('best', 12, grew ? `Window ${S(left)}..${S(right)} has length ${S(len)}, the longest so far.` : `Window length ${S(len)} does not beat best = ${S(best)}.`, winText(s, left, right, null), [['best', best]]);
    }
    t.emit('return', 14, `Every right end was tried. The answer is ${S(best)}.`, winText(s, 0, -1, null), [['answer', best]]);
    return best;
  },
  oracle({ s, k }) {
    let best = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        if (new Set(s.slice(a, b).split('')).size <= k && b - a > best) best = b - a;
      }
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string of lowercase letters and a number k, find the length of the longest contiguous piece of the string that uses at most k different letters.',
    inputFormat: 'A string s of 1 to 12 lowercase letters, and a whole number k from 1 to 26.',
    outputFormat: 'One whole number: the length of the longest valid substring.',
    intuition: 'If a window already holds more than k letters, making it longer cannot fix that. So grow the window on the right and shrink it on the left only when it breaks the rule.',
    bruteForce: 'From every start, grow the substring with a set of its letters until the set exceeds k; keep the longest. O(n²) time.',
    optimal: 'One sliding window with a map of letter counts. Add the letter on the right; while the map has more than k keys, remove letters from the left. Record the window length. O(n) time, O(k) memory.',
    edgeCases: ['k at least the number of different letters in s: the whole string is the answer.', 'k = 1: the answer is the longest run of a single repeated letter.', 'A single letter: the answer is 1.'],
    mistakes: ['Forgetting to delete a letter from the map when its count reaches 0, so the distinct count never drops.', 'Shrinking with if instead of while, which can leave too many letters in the window.', 'Measuring the window as right − left and missing one letter.'],
    hints: ['If a window has too many different letters, can making it longer ever help?', 'Keep a count of each letter in the window. When exactly does the left edge have to move?'],
    interview: 'State the window rule (at most k keys in the map), explain why the left edge never moves back, and argue O(n) from each edge moving at most n times.',
  },
  examples: [
    { name: 'Shrink needed', raw: { s: 'abaccc', k: '2' }, why: 'The window must drop the leading "ab" before "accc" can grow. Answer 4.' },
    { name: 'One letter only', raw: { s: 'pqrs', k: '1' }, why: 'With k = 1 every new letter forces a full shrink. Answer 1.' },
    { name: 'k larger than needed', raw: { s: 'zz', k: '3' }, why: 'The window never has to shrink: the whole string, 2.' },
    { name: 'Single letter', raw: { s: 'a', k: '1' }, why: 'The smallest case. Answer 1.' },
  ],
  generate(rand) {
    const s = randWord(rand, randInt(rand, 1, 12), rand() < 0.5 ? 'abc' : 'abcde');
    return { s, k: S(randInt(rand, 1, 4)) };
  },
};

// ───────────────────────────── 273 Longest repeating character replacement ─────────────────────────────

const crFields = {
  fields: [
    { name: 's', label: 'String', hint: 'Uppercase letters A–Z, 1 to 12 of them.' },
    { name: 'k', label: 'Changes allowed', hint: 'How many letters may be replaced (0 up to the length of s).' },
  ],
  limits: 's: 1–12 uppercase letters; k: 0 up to the length of s. (The original allows 100,000 letters; twelve keeps every window visible.)',
  parse(raw: Readonly<Record<string, string>>): Parsed<SK> {
    const s = letters(raw['s'], 's', 12, /^[A-Z]+$/, 'uppercase letters A–Z');
    if (!s.ok) return s;
    const k = intValue(raw['k'], 'k', 0, s.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { s: s.input, k: k.input } };
  },
};

const crBrute: Approach<SK, number> = {
  key: 'brute',
  name: 'Grow from every start',
  idea: 'For every start, extend the substring letter by letter, keeping counts and the most frequent letter. The letters that are not the most frequent are the ones to replace; stop once there are more than k of them. Every start is tried: about n² / 2 steps.',
  listing: `function solve({ s, k }) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const count = {};
    let top = 0;
    for (let j = i; j < s.length; j++) {
      count[s[j]] = (count[s[j]] || 0) + 1;
      top = Math.max(top, count[s[j]]);
      if (j - i + 1 - top > k) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  syntaxLines: [11, 12, 14],
  notes: [
    fn('the string and the number of changes k', 'returns the longest run of one letter possible after at most k replacements'),
    N(2, 'Starts the best length found at 0.', 'No substring has been checked yet.', 'A plain number that only grows.', 'Only the length is asked for, so no substring is stored.', 'Any search for a maximum.'),
    N(3, 'Tries every index i as the start of the substring.', 'The best run starts somewhere; every start is a candidate.', 'i runs from 0 to the last index.', 'The sliding window avoids restarting at every i (the optimal approach).', 'Brute force over all substrings.'),
    N(4, 'Makes an empty table of letter counts for this start.', 'Each start begins a fresh substring.', 'A plain object keyed by letter.', 'A 26-slot array would work just as well for uppercase letters.', 'Counting letters in a range.'),
    N(5, 'Starts the highest letter count at 0.', 'The most frequent letter is the one we keep; the rest get replaced.', 'top is the largest value in count so far.', 'Scanning the whole table for the maximum each time costs 26 extra steps.', 'Tracking a running maximum.'),
    N(6, 'Extends the substring one letter at a time to the right.', 'Every end j gives another substring with the same start.', 'j runs from i to the end.', 'Recounting each substring from scratch would add another factor of n.', 'Growing a range from a fixed start.'),
    N(7, 'Counts the new letter.', 'The substring now includes s[j].', 'Reads the old count (0 if absent) and stores one more.', 'Nothing simpler: one addition per letter.', 'Building a frequency table incrementally.'),
    N(8, 'Updates the highest count if the new letter beat it.', 'Only the letter that just grew can become the new maximum.', 'Math.max of the old top and the new letter\'s count.', 'Comparing with one count is enough; the others did not change.', 'Running maximum over changing counts.'),
    N(9, 'Stops once more than k letters would need replacing.', 'Length minus top is the number of replacements needed, and it can only grow as j grows.', 'break leaves the inner loop and moves to the next start.', 'Without the break the loop is still right, only slower.', 'Pruning a scan that can never become valid again.'),
    N(10, 'Records the length if it is the longest so far.', 'This substring needs at most k changes, so it can be made one letter.', 'Its length is j − i + 1 because both ends are included.', 'Math.max keeps one number.', 'Keeping the best over all valid candidates.'),
    N(13, 'Returns the longest length found.', 'Every start and every valid end were checked.', 'A single number, at least 1 for a non-empty string.', 'The length is asked for, not the substring.', 'The end of a maximising search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Up to n starts, each reading up to n letters; the count table has at most 26 keys.' },
  run({ s, k }, t) {
    let best = 0;
    t.emit('best', 2, 'best = 0: nothing checked yet.', winText(s, 0, -1, null), [['best', 0]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Start a substring at index ${S(i)}.`, winText(s, i, i - 1, i), [['i', i]]);
      const count: Record<string, number> = {};
      t.emit('count', 4, 'The count table starts empty for this start.', winText(s, i, i - 1, null), [['count', '{}']]);
      let top = 0;
      t.emit('top', 5, 'top = 0: no letter counted yet.', winText(s, i, i - 1, null), [['top', 0]]);
      for (let j = i; j < s.length; j++) {
        const c = s[j] ?? '';
        t.emit('end', 6, `Extend to index ${S(j)}, the letter ${q(c)}.`, winText(s, i, j, j), [['j', j]]);
        count[c] = (count[c] ?? 0) + 1;
        t.emit('add', 7, `${q(c)} now appears ${S(count[c])} time(s).`, winText(s, i, j, j), [['count', showObj(count)]]);
        top = Math.max(top, count[c] ?? 0);
        t.emit('top', 8, `The most frequent letter appears ${S(top)} time(s).`, winText(s, i, j, j), [['top', top]]);
        const need = j - i + 1 - top;
        t.emit('check', 9, need > k ? `${S(need)} letters would need replacing, more than k = ${S(k)}: stop this start.` : `${S(need)} replacement(s) needed, within k = ${S(k)}.`, winText(s, i, j, null), [['changes', need]]);
        if (need > k) break;
        const len = j - i + 1;
        const grew = len > best;
        best = Math.max(best, len);
        t.emit('best', 10, grew ? `Length ${S(len)} is the longest so far.` : `Length ${S(len)} does not beat best = ${S(best)}.`, winText(s, i, j, null), [['best', best]]);
      }
    }
    t.emit('return', 13, `Every start was tried. The answer is ${S(best)}.`, winText(s, 0, -1, null), [['answer', best]]);
    return best;
  },
};

export const charReplacement: AlgorithmDef<SK, number> = {
  id: 'char-replacement',
  title: 'Longest Repeating Character Replacement',
  source: credit(106, 'Longest Repeating Character Replacement', 273, 'longest-repeating-character-replacement'),
  family: 'two-pointer',
  catalogueIds: ['t0106'],
  ...crFields,
  optimalName: 'Sliding window with the top count',
  approaches: [crBrute],
  listing: `function solve({ s, k }) {
  const count = {};
  let left = 0, top = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    count[s[right]] = (count[s[right]] || 0) + 1;
    top = Math.max(top, count[s[right]]);
    while (right - left + 1 - top > k) {
      count[s[left]]--;
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  syntaxLines: [10, 12, 14],
  notes: [
    fn('the string and the number of changes k', 'returns the longest run of one letter possible after at most k replacements'),
    N(2, 'Makes a table of how often each letter appears in the window.', 'The most frequent letter decides how many changes the window needs.', 'A plain object keyed by letter, updated as letters enter and leave.', 'A 26-slot array works equally well for uppercase letters.', 'Sliding windows over letters.'),
    N(3, 'Starts an empty window, the top count and the best length at 0.', 'Nothing has been read yet.', 'left is the first index inside the window; top is the highest count seen.', 'Nothing simpler: three numbers plus the table describe the state.', 'Any two-pointer scan.'),
    N(4, 'Moves the right edge forward one letter per pass.', 'Every possible end is tried exactly once.', 'right runs to the last index; left only moves forward too.', 'Restarting from every start (the brute force) repeats work.', 'Longest-window problems.'),
    N(5, 'Counts the letter that just entered.', 'The window now includes s[right].', 'Reads the old count (0 if absent) and stores one more.', 'Updating only the entering letter keeps each step O(1).', 'The "add" half of a running window total.'),
    N(6, 'Raises top if the entering letter is now the most frequent.', 'Window length minus top is the number of letters to replace.', 'top is never lowered when letters leave; see the shrink below for why that is safe.', 'Recomputing the true maximum on every shrink costs up to 26 steps and gives the same answer.', 'Longest-window problems where only a larger maximum can improve the answer.'),
    N(7, 'Shrinks while the window needs more than k changes.', 'Such a window cannot be turned into one letter.', 'Length minus top is the change count. With top never lowered, this removes at most one letter per step, so the window never shrinks below its best size.', 'A stale top can only make the window look better than it is, but a window is only recorded as a new best when top really grew, so the answer stays right.', 'Keeping a window at least as long as the best found.'),
    N(8, 'Lowers the count of the letter leaving on the left.', 'That copy is no longer inside the window.', 'Subtracts one from its entry in the table.', 'Mirrors line 5: what leaves subtracts what entering added.', 'The "remove" half of a running window total.'),
    N(9, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost letter.', 'The cell at the old left is now outside.', 'One step at a time keeps the counts exact.', 'Any two-pointer shrink step.'),
    N(11, 'Records the window length if it is the longest so far.', 'The window now needs at most k changes by the top count.', 'Its length is right − left + 1 because both ends are included.', 'Math.max keeps one number.', 'Keeping the best over all valid windows.'),
    N(13, 'Returns the longest length found.', 'Every right end was tried with the longest window the rule allowed.', 'A single number, at least 1.', 'The length is asked for, not the substring.', 'The end of a maximising scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each edge moves forward at most n times; the table holds at most 26 letters.' },
  run({ s, k }, t) {
    const count: Record<string, number> = {};
    let left = 0;
    let top = 0;
    let best = 0;
    t.emit('table', 2, 'The count table starts empty: no letters in the window.', winText(s, 0, -1, null), [['count', '{}']]);
    t.emit('init', 3, 'left = 0, top = 0, best = 0: the window is empty.', winText(s, 0, -1, null), [['left', 0], ['top', 0], ['best', 0]]);
    for (let right = 0; right < s.length; right++) {
      const c = s[right] ?? '';
      t.emit('extend', 4, `right = ${S(right)}: the window grows to take ${q(c)}.`, winText(s, left, right, right), [['right', right]]);
      count[c] = (count[c] ?? 0) + 1;
      t.emit('add', 5, `${q(c)} now appears ${S(count[c])} time(s) in the window.`, winText(s, left, right, right), [['count', showObj(count)]]);
      top = Math.max(top, count[c] ?? 0);
      t.emit('top', 6, `top = ${S(top)}: the highest letter count seen in a window so far.`, winText(s, left, right, right), [['top', top]]);
      for (;;) {
        const need = right - left + 1 - top;
        t.emit('check', 7, need > k ? `Length ${S(right - left + 1)} minus top ${S(top)} is ${S(need)}, more than k = ${S(k)}: shrink.` : `Length ${S(right - left + 1)} minus top ${S(top)} is ${S(need)}, within k = ${S(k)}.`, winText(s, left, right, null), [['changes', need]]);
        if (need <= k) break;
        const d = s[left] ?? '';
        count[d] = (count[d] ?? 0) - 1;
        t.emit('dec', 8, `${q(d)} leaves on the left; it now appears ${S(count[d])} time(s).`, winText(s, left, right, left), [['count', showObj(count)]]);
        left++;
        t.emit('shrink', 9, `left moves to ${S(left)}.`, winText(s, left, right, null), [['left', left]]);
      }
      const len = right - left + 1;
      const grew = len > best;
      best = Math.max(best, len);
      t.emit('best', 11, grew ? `Window ${S(left)}..${S(right)} has length ${S(len)}, the longest so far.` : `Window length ${S(len)} does not beat best = ${S(best)}.`, winText(s, left, right, null), [['best', best]]);
    }
    t.emit('return', 13, `Every right end was tried. The answer is ${S(best)}.`, winText(s, 0, -1, null), [['answer', best]]);
    return best;
  },
  oracle({ s, k }) {
    let best = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const piece = s.slice(a, b);
        for (const ch of new Set(piece.split(''))) {
          const other = piece.split('').filter((x) => x !== ch).length;
          if (other <= k && b - a > best) best = b - a;
        }
      }
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string of uppercase letters and a number k, you may replace at most k letters with any other uppercase letter. Find the length of the longest stretch that can be made of one repeated letter.',
    inputFormat: 'A string s of 1 to 12 uppercase letters, and a whole number k from 0 up to the length of s.',
    outputFormat: 'One whole number: the longest possible run of one letter.',
    intuition: 'In any window, keep the most frequent letter and replace the rest. A window works when its length minus its top count is at most k.',
    bruteForce: 'From every start, grow the substring with a count table and its top count; stop once length − top exceeds k. O(n²) time.',
    optimal: 'One sliding window with a count table and a top count that is never lowered. Grow on the right; while length − top > k, drop the leftmost letter. Record the length. O(n) time, O(1) memory.',
    edgeCases: ['k = 0: the answer is the longest run already in the string.', 'k equal to the length of s: the whole string.', 'A single letter: the answer is 1.'],
    mistakes: ['Counting the distinct letters instead of length minus the top count.', 'Thinking top must be recomputed after every shrink; a stale top never produces a wrong best.', 'Forgetting to lower the count of the letter that leaves.'],
    hints: ['Which letter in a window should you keep, and which ones replace?', 'How many replacements does a window of length L with top count m need?'],
    interview: 'Explain the change count (length − top), then justify why top can stay stale: the answer only grows when a window with a genuinely higher top appears.',
  },
  examples: [
    { name: 'Two changes', raw: { s: 'ABBACCA', k: '2' }, why: 'Keeping the Bs of "ABBA" (or the Cs of "ACCA") and replacing the two As gives 4; every stretch of 5 needs three changes. Answer 4.' },
    { name: 'No changes', raw: { s: 'AABBBA', k: '0' }, why: 'With k = 0 the answer is the longest run already present: 3.' },
    { name: 'Change everything', raw: { s: 'ABC', k: '3' }, why: 'k reaches the length, so the whole string works: 3.' },
    { name: 'Single letter', raw: { s: 'Q', k: '0' }, why: 'The smallest case. Answer 1.' },
  ],
  generate(rand) {
    const s = randWord(rand, randInt(rand, 1, 12), rand() < 0.5 ? 'AB' : 'ABCD');
    return { s, k: S(randInt(rand, 0, Math.min(3, s.length))) };
  },
};

// ───────────────────────────── 274 Minimum window substring ─────────────────────────────

interface ST {
  readonly s: string;
  readonly t: string;
}

const fmtStr = (o: string) => q(o);

const mwBrute: Approach<ST, string> = {
  key: 'brute',
  name: 'Shortest cover from every start',
  idea: 'From every start, read to the right until every letter of t (with its repeats) has been covered; that is the shortest cover beginning there. Keep the shortest over all starts. Every start rereads the string: O(n²).',
  listing: `function solve({ s, t }) {
  let best = '';
  for (let i = 0; i < s.length; i++) {
    const need = {};
    for (const c of t) need[c] = (need[c] || 0) + 1;
    let missing = t.length;
    for (let j = i; j < s.length; j++) {
      if (need[s[j]] > 0) missing--;
      need[s[j]] = (need[s[j]] || 0) - 1;
      if (missing === 0) {
        if (best === '' || j - i + 1 < best.length) best = s.slice(i, j + 1);
        break;
      }
    }
  }
  return best;
}`,
  syntaxLines: [13, 14, 15, 17],
  notes: [
    fn('the strings s and t', 'returns the shortest piece of s that contains every letter of t, repeats included'),
    N(2, 'Starts with no window found.', 'An empty string is also the answer when no window exists.', 'best holds the shortest cover found so far.', 'Storing a start and a length avoids copying, but the copy is tiny here.', 'Searches that may find nothing.'),
    N(3, 'Tries every index i as the start of the window.', 'The shortest window starts somewhere; every start is a candidate.', 'i runs from 0 to the last index of s.', 'The sliding window avoids restarting at every i (the optimal approach).', 'Brute force over all substrings.'),
    N(4, 'Makes a fresh table of letters still needed.', 'Each start begins with nothing covered.', 'A plain object keyed by letter.', 'Copying a table built once would save the rebuild; building it is clearer.', 'Need-tables for cover problems.'),
    N(5, 'Fills the table with how many of each letter t asks for.', 'Repeated letters in t must be covered as many times.', 'Each letter of t adds one to its entry.', 'Nothing simpler: one pass over t.', 'Counting the letters of a pattern.'),
    N(6, 'Sets the number of letters still missing to the length of t.', 'The window covers t exactly when this reaches 0.', 'One number replaces checking every entry of the table.', 'Checking the whole table each step costs up to 52 extra steps.', 'Turning "all counts satisfied" into one counter.'),
    N(7, 'Extends the window one letter at a time to the right.', 'The first j where everything is covered gives the shortest window from i.', 'j runs from i to the end of s.', 'Nothing simpler for a fixed start.', 'Growing a range from a fixed start.'),
    N(8, 'Counts the letter as useful if t still needed it.', 'Only a letter still owed reduces what is missing.', 'A positive entry means some of that letter is still owed.', 'Letters t never asks for have no entry and never count.', 'Cover problems with repeats.'),
    N(9, 'Lowers the letter\'s entry by one.', 'One more copy of it is inside the window.', 'Entries can go below 0; that only means extra copies are present.', 'Keeping negatives lets the same table work for any letter.', 'Need-tables where surplus is allowed.'),
    N(10, 'Checks whether every needed letter is now covered.', 'This is the first, and so the shortest, cover starting at i.', 'missing reaching 0 means the window holds all of t.', 'Nothing simpler: the counter was built for this check.', 'Stopping a scan at the first success.'),
    N(11, 'Keeps this window if it is shorter than the best so far.', 'A strictly shorter window replaces the best; an equal one does not, so the leftmost wins ties.', 'slice copies s[i..j] out as the new best.', 'Using < rather than ≤ is what keeps the leftmost of equal windows.', 'Keeping the minimum over candidates.'),
    N(12, 'Stops reading from this start.', 'Any longer window from the same start is longer than this one.', 'break leaves the inner loop and moves to the next start.', 'Without the break the answer stays right, only slower.', 'Pruning once a scan has its answer.'),
    N(16, 'Returns the shortest window, or the empty string if none.', 'Every start was checked for its shortest cover.', 'best is still empty when no start ever covered t.', 'Returning the text, as the problem asks.', 'The end of a minimising search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(m)', reason: 'Up to n starts, each reading up to n letters and rebuilding a table of t\'s m letters.' },
  run({ s, t: pat }, t) {
    let best = '';
    const rows = (need: Record<string, number>) => [{ label: 't', text: pat }, { label: 'need', text: Object.entries(need).filter(([, v]) => v > 0).map(([c, v]) => c.repeat(v)).join('') }];
    t.emit('best', 2, 'best = "": no window found yet.', winText(s, 0, -1, null, [{ label: 't', text: pat }]), [['best', '""']]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Try windows starting at index ${S(i)}.`, winText(s, i, i - 1, i, [{ label: 't', text: pat }]), [['i', i]]);
      const need: Record<string, number> = {};
      t.emit('need', 4, 'need starts as an empty table for this start.', winText(s, i, i - 1, null, [{ label: 't', text: pat }]), [['need', '{}']]);
      for (const c of pat) need[c] = (need[c] ?? 0) + 1;
      t.emit('fill', 5, `need now lists what t asks for: ${showObj(need)}.`, winText(s, i, i - 1, null, rows(need)), [['need', showObj(need)]]);
      let missing = pat.length;
      t.emit('missing', 6, `missing = ${S(missing)}: all of t is still owed.`, winText(s, i, i - 1, null, rows(need)), [['missing', missing]]);
      for (let j = i; j < s.length; j++) {
        const c = s[j] ?? '';
        t.emit('end', 7, `Extend to index ${S(j)}, the letter ${q(c)}.`, winText(s, i, j, j, rows(need)), [['j', j]]);
        const useful = (need[c] ?? 0) > 0;
        if (useful) missing--;
        t.emit('use', 8, useful ? `t still needed ${q(c)}: missing drops to ${S(missing)}.` : `${q(c)} is not owed any more (or never was): missing stays ${S(missing)}.`, winText(s, i, j, j, rows(need)), [['missing', missing]]);
        need[c] = (need[c] ?? 0) - 1;
        t.emit('dec', 9, `need[${q(c)}] becomes ${S(need[c])}.`, winText(s, i, j, j, rows(need)), [['need', showObj(need)]]);
        const done = missing === 0;
        t.emit('covered', 10, done ? `Everything is covered: ${q(s.slice(i, j + 1))} is the shortest window from ${S(i)}.` : `${S(missing)} letter(s) still missing; keep reading.`, winText(s, i, j, null, rows(need)), [['missing', missing]]);
        if (done) {
          const shorter = best === '' || j - i + 1 < best.length;
          if (shorter) best = s.slice(i, j + 1);
          t.emit('keep', 11, shorter ? `${q(best)} is the shortest so far.` : `Length ${S(j - i + 1)} does not beat ${q(best)}.`, winText(s, i, j, null, rows(need)), [['best', q(best)]]);
          t.emit('stop', 12, 'Longer windows from this start cannot be shorter: stop.', winText(s, i, j, null, rows(need)), [['i', i]]);
          break;
        }
      }
    }
    t.emit('return', 16, best === '' ? 'No window covers t: return the empty string.' : `The shortest window is ${q(best)}.`, winText(s, 0, -1, null, [{ label: 'best', text: best }]), [['answer', q(best)]]);
    return best;
  },
};

export const minWindowSubstring: AlgorithmDef<ST, string> = {
  id: 'min-window-substring',
  title: 'Minimum Window Substring',
  source: credit(67, 'Minimum Window Substring', 274, 'minimum-window-substring-'),
  family: 'two-pointer',
  catalogueIds: ['t0067'],
  fields: [
    { name: 's', label: 'String s', hint: 'Letters a–z or A–Z (case matters), 1 to 12 of them.' },
    { name: 't', label: 'String t', hint: 'The letters the window must contain, repeats included. 1 to 6 letters.' },
  ],
  limits: 's: 1–12 letters; t: 1–6 letters; upper and lower case are different letters. (The original allows 100,000 letters each.)',
  parse(raw) {
    const s = letters(raw['s'], 's', 12, /^[a-zA-Z]+$/, 'letters a–z and A–Z');
    if (!s.ok) return s;
    const tt = letters(raw['t'], 't', 6, /^[a-zA-Z]+$/, 'letters a–z and A–Z');
    if (!tt.ok) return tt;
    return { ok: true, input: { s: s.input, t: tt.input } };
  },
  optimalName: 'Grow to cover, shrink to minimise',
  approaches: [mwBrute],
  listing: `function solve({ s, t }) {
  const need = {};
  for (const c of t) need[c] = (need[c] || 0) + 1;
  let missing = t.length, left = 0, start = 0, len = Infinity;
  for (let right = 0; right < s.length; right++) {
    if (need[s[right]] > 0) missing--;
    need[s[right]] = (need[s[right]] || 0) - 1;
    while (missing === 0) {
      if (right - left + 1 < len) {
        start = left;
        len = right - left + 1;
      }
      need[s[left]]++;
      if (need[s[left]] > 0) missing++;
      left++;
    }
  }
  return len === Infinity ? '' : s.slice(start, start + len);
}`,
  syntaxLines: [12, 16, 17, 19],
  notes: [
    fn('the strings s and t', 'returns the shortest piece of s that contains every letter of t, repeats included'),
    N(2, 'Makes the table of letters the window still owes.', 'A window is valid when nothing is owed.', 'A plain object keyed by letter; entries may go negative for surplus copies.', 'Two tables (needed and have) also work, at twice the bookkeeping.', 'Cover problems with repeats.'),
    N(3, 'Fills the table with how many of each letter t asks for.', 'Repeated letters in t must be covered as many times.', 'Each letter of t adds one to its entry.', 'Nothing simpler: one pass over t.', 'Counting the letters of a pattern.'),
    N(4, 'Sets up the counter of missing letters, the window, and the best window so far.', 'missing is the length of t until letters arrive; len Infinity means "none found".', 'start and len describe the best window without copying it.', 'Copying the best substring on every improvement costs extra work.', 'Minimum-window scans.'),
    N(5, 'Moves the right edge forward one letter per pass.', 'Every end is tried once; the left edge only moves forward too.', 'right runs from 0 to the last index.', 'Restarting from every start (the brute force) rereads the string.', 'Shortest-window problems.'),
    N(6, 'Counts the entering letter as useful if it was still owed.', 'Only an owed letter reduces what is missing.', 'A positive entry means some of that letter is still owed.', 'Letters t never asks for have no entry and never count.', 'Cover problems with repeats.'),
    N(7, 'Lowers the entering letter\'s entry by one.', 'One more copy of it is in the window.', 'Entries below 0 mean surplus copies the window could lose.', 'Keeping negatives lets one table serve every letter.', 'Need-tables where surplus is allowed.'),
    N(8, 'Shrinks while the window still covers all of t.', 'A covering window might stay covering with fewer letters on the left.', 'Each pass first records the window, then drops its leftmost letter.', 'A while: several surplus letters may leave in a row.', 'Minimising a window once it is valid.'),
    N(9, 'Checks whether this covering window is the shortest so far.', 'Each covering window is a candidate answer.', 'Its length is right − left + 1.', 'Strict < keeps the earliest of equal-length windows.', 'Keeping a minimum.'),
    N(10, 'Remembers where the best window starts.', 'The answer is cut out once, at the end.', 'start takes the current left.', 'Storing indices instead of text avoids copying.', 'Recording the position of a best.'),
    N(11, 'Remembers the best window\'s length.', 'Later windows must beat this length.', 'len takes right − left + 1.', 'Nothing simpler: start and len fully describe it.', 'Recording the size of a best.'),
    N(13, 'Gives back the leftmost letter\'s copy to the table.', 'That letter is about to leave the window.', 'Adds one to its entry, undoing line 7 for it.', 'Mirrors line 7: what leaves undoes what entering did.', 'The "remove" half of a running window.'),
    N(14, 'Counts the letter as missing again if it is now owed.', 'If the window had no surplus copy of it, losing it breaks the cover.', 'An entry above 0 means t needs one more of that letter.', 'Surplus letters (entry still ≤ 0) leave without cost.', 'Detecting when a window stops being valid.'),
    N(15, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost letter.', 'The cell at the old left is now outside.', 'One step at a time keeps the table exact.', 'Any two-pointer shrink step.'),
    N(18, 'Returns the shortest window, or the empty string if none.', 'len still Infinity means no window ever covered t.', 'slice cuts the answer out of s once.', 'Returning text, as the problem asks.', 'The end of a minimising scan.'),
  ],
  complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Each edge moves forward at most n times and t is read once; the table holds at most 52 letters.' },
  run({ s, t: pat }, t) {
    const need: Record<string, number> = {};
    let missing = pat.length;
    let left = 0;
    let start = 0;
    let len = Infinity;
    const owe = () => Object.entries(need).filter(([, v]) => v > 0).map(([c, v]) => c.repeat(v)).join('');
    const bestText = () => (len === Infinity ? '' : s.slice(start, start + len));
    const pic = (l: number, r: number, cur: number | null) => winText(s, l, r, cur, [{ label: 't', text: pat }, { label: 'owed', text: owe() }, { label: 'best', text: bestText() }]);
    t.emit('need', 2, 'need starts as an empty table.', pic(0, -1, null), [['need', '{}']]);
    for (const c of pat) need[c] = (need[c] ?? 0) + 1;
    t.emit('fill', 3, `need lists what t asks for: ${showObj(need)}.`, pic(0, -1, null), [['need', showObj(need)]]);
    t.emit('init', 4, `missing = ${S(missing)}, left = 0, and no best window yet.`, pic(0, -1, null), [['missing', missing], ['left', 0], ['len', 'Infinity']]);
    for (let right = 0; right < s.length; right++) {
      const c = s[right] ?? '';
      t.emit('extend', 5, `right = ${S(right)}: the window takes ${q(c)}.`, pic(left, right, right), [['right', right]]);
      const useful = (need[c] ?? 0) > 0;
      if (useful) missing--;
      t.emit('use', 6, useful ? `t still needed ${q(c)}: missing drops to ${S(missing)}.` : `${q(c)} is not owed: missing stays ${S(missing)}.`, pic(left, right, right), [['missing', missing]]);
      need[c] = (need[c] ?? 0) - 1;
      t.emit('dec', 7, `need[${q(c)}] becomes ${S(need[c])}.`, pic(left, right, right), [['need', showObj(need)]]);
      for (;;) {
        t.emit('covers', 8, missing === 0 ? `The window ${q(s.slice(left, right + 1))} covers all of t: try to shrink it.` : `${S(missing)} letter(s) still missing: grow on the right.`, pic(left, right, null), [['missing', missing]]);
        if (missing !== 0) break;
        const w = right - left + 1;
        const shorter = w < len;
        t.emit('cmp', 9, shorter ? `Length ${S(w)} beats the best so far.` : `Length ${S(w)} does not beat the best length ${S(len)}.`, pic(left, right, null), [['len', len === Infinity ? 'Infinity' : len]]);
        if (shorter) {
          start = left;
          t.emit('start', 10, `The best window now starts at index ${S(start)}.`, pic(left, right, null), [['start', start]]);
          len = w;
          t.emit('len', 11, `len = ${S(len)}: the best is now ${q(bestText())}.`, pic(left, right, null), [['len', len]]);
        }
        const d = s[left] ?? '';
        need[d] = (need[d] ?? 0) + 1;
        t.emit('give', 13, `${q(d)} is leaving: need[${q(d)}] goes up to ${S(need[d])}.`, pic(left, right, left), [['need', showObj(need)]]);
        const owed = (need[d] ?? 0) > 0;
        if (owed) missing++;
        t.emit('owe', 14, owed ? `t needs that ${q(d)}: missing rises to ${S(missing)}.` : `It was a spare copy: missing stays ${S(missing)}.`, pic(left, right, left), [['missing', missing]]);
        left++;
        t.emit('shrink', 15, `left moves to ${S(left)}.`, pic(left, right, null), [['left', left]]);
      }
    }
    const ans = bestText();
    t.emit('return', 18, ans === '' ? 'No window covered t: return the empty string.' : `The shortest window is ${q(ans)}.`, pic(start, len === Infinity ? -1 : start + len - 1, null), [['answer', q(ans)]]);
    return ans;
  },
  oracle({ s, t }) {
    const covers = (w: string) => {
      const pool = w.split('');
      for (const c of t) {
        const at = pool.indexOf(c);
        if (at < 0) return false;
        pool.splice(at, 1);
      }
      return true;
    };
    for (let L = 1; L <= s.length; L++) {
      for (let a = 0; a + L <= s.length; a++) if (covers(s.slice(a, a + L))) return s.slice(a, a + L);
    }
    return '';
  },
  format: fmtStr,
  teaching: {
    statement: 'Given two strings s and t, find the shortest contiguous piece of s that contains every letter of t, counting repeats (if t has two Bs, the piece needs two Bs). Return the empty string if there is none; if several shortest pieces tie, return the one that starts first.',
    inputFormat: 'Two strings of letters: s with 1 to 12 letters, t with 1 to 6. Upper and lower case are different letters.',
    outputFormat: 'The shortest covering piece of s, in quotes, or "" when no piece covers t.',
    intuition: 'Grow the window until it covers t, then shrink it from the left as long as it still covers. Every right end then gets its shortest covering window.',
    bruteForce: 'From every start, read right until everything in t is covered; that window is the shortest from that start. Keep the shortest overall: O(n²).',
    optimal: 'One table of owed letters and a missing counter. Grow on the right; whenever nothing is missing, record the window and drop letters from the left until something is missing again. O(n + m) time.',
    edgeCases: ['No window exists (a letter of t is absent or too rare): return "".', 't has repeated letters: the window must hold as many copies.', 'The whole of s is the only window.', 'Case matters: "a" does not cover "A".'],
    mistakes: ['Ignoring repeats in t, so "AA" is thought covered by one A.', 'Decreasing missing for letters that were already fully covered.', 'Recording the window after shrinking instead of before, which records a window that no longer covers t.'],
    hints: ['Can you tell in O(1) whether a window covers t, if you keep a counter of missing letters?', 'Once a window covers t, which edge should move, and for how long?'],
    interview: 'Describe the owed table with negative surplus, the single missing counter, and the grow-then-shrink loop; mention ties (strict < keeps the earliest) and the empty-string case.',
  },
  examples: [
    { name: 'Window in the middle', raw: { s: 'xaybzcab', t: 'abc' }, why: 'The window must grow to the first c and then shrink; the shortest cover is "cab" at the end.' },
    { name: 'Repeated letters', raw: { s: 'baab', t: 'aa' }, why: 't needs two As, so the answer is "aa", not "a".' },
    { name: 'No window', raw: { s: 'abc', t: 'abd' }, why: 'There is no d in s, so the answer is the empty string.' },
    { name: 'Case matters', raw: { s: 'aA', t: 'A' }, why: 'Only the capital A counts: the answer is "A".' },
  ],
  generate(rand) {
    const pool = rand() < 0.7 ? 'abc' : 'abcAB';
    return { s: randWord(rand, randInt(rand, 1, 12), pool), t: randWord(rand, randInt(rand, 1, 4), pool) };
  },
};

// ───────────────────────────── 275 Minimum window subsequence ─────────────────────────────

interface S12 {
  readonly s1: string;
  readonly s2: string;
}

function subText(s1: string, s2: string, win: [number, number] | null, cur: number | null, p: number | null, best: string): Viz {
  return textViz(
    [
      { label: 's1', text: s1, hot: cur === null ? [] : [cur], done: win === null ? [] : span(win[0], win[1] + 1) },
      { label: 's2', text: s2, hot: p === null || p < 0 || p >= s2.length ? [] : [p] },
      { label: 'best', text: best },
    ],
    's1 window and the letter of s2 being matched',
  );
}

const msBrute: Approach<S12, string> = {
  key: 'brute',
  name: 'Check every window',
  idea: 'For every start and every end, walk the window and check whether s2 appears in it in order. The first end that works is the shortest from that start. Every window is rechecked from scratch: O(n² · n).',
  listing: `function solve({ s1, s2 }) {
  let best = '';
  for (let i = 0; i < s1.length; i++) {
    for (let j = i; j < s1.length; j++) {
      let p = 0;
      for (let x = i; x <= j && p < s2.length; x++) {
        if (s1[x] === s2[p]) p++;
      }
      if (p === s2.length) {
        if (best === '' || j - i + 1 < best.length) best = s1.slice(i, j + 1);
        break;
      }
    }
  }
  return best;
}`,
  syntaxLines: [8, 12, 13, 14, 16],
  notes: [
    fn('the strings s1 and s2', 'returns the shortest piece of s1 that contains s2 as a subsequence'),
    N(2, 'Starts with no window found.', 'The empty string is also the answer when no window exists.', 'best holds the shortest window found so far.', 'Storing a start and a length would avoid copies; the copy is tiny here.', 'Searches that may find nothing.'),
    N(3, 'Tries every index i as the start of the window.', 'The shortest window starts somewhere; every start is a candidate.', 'i runs from 0 to the last index of s1.', 'Only starts holding s2[0] can be shortest; the optimal approach uses that.', 'Brute force over all substrings.'),
    N(4, 'Tries every end j from the start onward.', 'The first end that works is the shortest window from i.', 'j runs from i to the end of s1.', 'Remembering progress between ends would save the rescan below.', 'Brute force over all substrings.'),
    N(5, 'Starts matching s2 from its first letter.', 'Each window is checked on its own.', 'p is the index of the next letter of s2 to find.', 'Nothing simpler: one pointer into s2.', 'Subsequence checks.'),
    N(6, 'Walks the window while letters of s2 are still unmatched.', 'Letters of s2 must appear in order, but gaps are allowed.', 'x runs over the window; the loop also stops once all of s2 is matched.', 'Greedy matching (take the first possible letter) is always safe for subsequences.', 'Two-pointer subsequence checks.'),
    N(7, 'Moves to the next letter of s2 when the window letter matches.', 'Matching as early as possible leaves the most room for the rest.', 'p++ only on a match; other letters are skipped.', 'Nothing simpler: one comparison per letter.', 'Greedy subsequence matching.'),
    N(9, 'Checks whether all of s2 was found in order.', 'Then s1[i..j] is a valid window.', 'p equal to the length of s2 means every letter was matched.', 'Nothing simpler: the pointer already says how far matching got.', 'Finishing a subsequence check.'),
    N(10, 'Keeps the window if it is shorter than the best so far.', 'Strict < means an equal window found later never replaces it, so the leftmost wins ties.', 'slice copies s1[i..j] out as the new best.', 'Using ≤ would return the rightmost tie instead.', 'Keeping a minimum with a tie rule.'),
    N(11, 'Stops trying longer ends for this start.', 'Any longer window from the same start is longer than this one.', 'break leaves the j loop and moves to the next start.', 'Without the break the answer stays right, only slower.', 'Pruning once a scan has its answer.'),
    N(15, 'Returns the shortest window, or the empty string if none.', 'Every start and end were checked.', 'best stays empty if s2 never appeared in order.', 'Returning the text, as the problem asks.', 'The end of a minimising search.'),
  ],
  complexity: { time: 'O(n³)', space: 'O(1)', reason: 'About n² / 2 windows, each rechecked with a walk of up to n letters; only pointers are kept.' },
  run({ s1, s2 }, t) {
    let best = '';
    t.emit('best', 2, 'best = "": no window found yet.', subText(s1, s2, null, null, null, best), [['best', '""']]);
    for (let i = 0; i < s1.length; i++) {
      t.emit('start', 3, `Try windows starting at index ${S(i)}.`, subText(s1, s2, null, i, null, best), [['i', i]]);
      for (let j = i; j < s1.length; j++) {
        t.emit('end', 4, `Check the window ${q(s1.slice(i, j + 1))} (indices ${S(i)}..${S(j)}).`, subText(s1, s2, [i, j], j, null, best), [['j', j]]);
        let p = 0;
        t.emit('p', 5, 'p = 0: look for the first letter of s2.', subText(s1, s2, [i, j], null, 0, best), [['p', 0]]);
        for (let x = i; ; x++) {
          const go = x <= j && p < s2.length;
          t.emit('walk', 6, go ? `Read s1[${S(x)}] = ${q(s1[x] ?? '')}, looking for ${q(s2[p] ?? '')}.` : p === s2.length ? 'All of s2 has been matched: stop walking.' : 'The window is used up: stop walking.', subText(s1, s2, [i, j], go ? x : null, p, best), [['x', x], ['p', p]]);
          if (!go) break;
          const hit = s1[x] === s2[p];
          if (hit) p++;
          t.emit('match', 7, hit ? `It matches: p moves to ${S(p)}.` : `${q(s1[x] ?? '')} is not ${q(s2[p] ?? '')}: skip it.`, subText(s1, s2, [i, j], x, p, best), [['p', p]]);
        }
        const ok = p === s2.length;
        t.emit('check', 9, ok ? `${q(s1.slice(i, j + 1))} contains s2 in order.` : `Only ${S(p)} of ${S(s2.length)} letter(s) of s2 found: not valid yet.`, subText(s1, s2, [i, j], null, null, best), [['p', p]]);
        if (ok) {
          const shorter = best === '' || j - i + 1 < best.length;
          if (shorter) best = s1.slice(i, j + 1);
          t.emit('keep', 10, shorter ? `${q(best)} is the shortest so far.` : `Length ${S(j - i + 1)} does not beat ${q(best)}.`, subText(s1, s2, [i, j], null, null, best), [['best', q(best)]]);
          t.emit('stop', 11, 'Longer windows from this start cannot be shorter: stop.', subText(s1, s2, [i, j], null, null, best), [['i', i]]);
          break;
        }
      }
    }
    t.emit('return', 15, best === '' ? 's2 never appears in order: return the empty string.' : `The shortest window is ${q(best)}.`, subText(s1, s2, null, null, null, best), [['answer', q(best)]]);
    return best;
  },
};

export const minWindowSubsequence: AlgorithmDef<S12, string> = {
  id: 'min-window-subsequence',
  title: 'Minimum Window Subsequence',
  source: credit(411, 'Minimum Window Subsequence', 275, 'minimum-window-subsequence'),
  family: 'two-pointer',
  catalogueIds: ['t0411'],
  fields: [
    { name: 's1', label: 'String s1', hint: 'Lowercase letters a–z, 1 to 12 of them.' },
    { name: 's2', label: 'String s2', hint: 'The letters to find in order, 1 to 4 lowercase letters.' },
  ],
  limits: 's1: 1–12 lowercase letters; s2: 1–4. (The original allows 20,000 and 100.)',
  parse(raw) {
    const a = letters(raw['s1'], 's1', 12, /^[a-z]+$/, 'lowercase letters a–z');
    if (!a.ok) return a;
    const b = letters(raw['s2'], 's2', 4, /^[a-z]+$/, 'lowercase letters a–z');
    if (!b.ok) return b;
    return { ok: true, input: { s1: a.input, s2: b.input } };
  },
  optimalName: 'Match forward, then tighten backward',
  approaches: [msBrute],
  listing: `function solve({ s1, s2 }) {
  let best = '', i = 0;
  while (i < s1.length) {
    let p = 0;
    while (i < s1.length && p < s2.length) {
      if (s1[i] === s2[p]) p++;
      i++;
    }
    if (p < s2.length) break;
    const end = i - 1;
    let start = end;
    p = s2.length - 1;
    while (p >= 0) {
      if (s1[start] === s2[p]) p--;
      start--;
    }
    start++;
    if (best === '' || end - start + 1 < best.length) best = s1.slice(start, end + 1);
    i = start + 1;
  }
  return best;
}`,
  syntaxLines: [8, 16, 20, 22],
  notes: [
    fn('the strings s1 and s2', 'returns the shortest piece of s1 that contains s2 as a subsequence'),
    N(2, 'Starts with no window found and the scan at index 0.', 'i is where the next forward search begins.', 'best stays empty until a window is found.', 'Nothing simpler: one string and one index.', 'Scans that may find nothing.'),
    N(3, 'Keeps searching while s1 has letters left.', 'Each pass finds one candidate window.', 'The loop also ends early through the break on line 9.', 'A for loop would hide that i jumps back on line 19.', 'Repeated two-pointer passes.'),
    N(4, 'Starts matching s2 from its first letter.', 'Each forward pass looks for a fresh copy of s2 in order.', 'p is the next letter of s2 to find.', 'Nothing simpler: one pointer into s2.', 'Subsequence matching.'),
    N(5, 'Walks forward until all of s2 is matched or s1 runs out.', 'The first place s2 completes gives the earliest possible end.', 'Both conditions are checked before each letter.', 'Greedy forward matching finds the earliest end in one pass.', 'Two-pointer subsequence matching.'),
    N(6, 'Advances in s2 when the letters match.', 'Taking each letter as early as possible finishes s2 soonest.', 'p++ only on a match; other letters are skipped.', 'Nothing simpler: one comparison per letter.', 'Greedy subsequence matching.'),
    N(7, 'Moves to the next letter of s1.', 'Every letter is looked at once in this pass.', 'i ends one past the letter that completed s2.', 'Nothing simpler: the pointer always moves.', 'Any forward scan.'),
    N(9, 'Stops when s1 ran out before s2 was finished.', 'No later start can succeed either: the forward search already used the rest of s1.', 'break leaves the outer loop and goes to the return.', 'Continuing would only repeat a failing search.', 'Ending a search once nothing more can be found.'),
    N(10, 'Notes where the window ends.', 'The letter that completed s2 is at i − 1.', 'end is fixed for this window; only the start is tightened.', 'Nothing simpler: one subtraction.', 'Recording one edge before moving the other.'),
    N(11, 'Starts the backward walk at the end.', 'Walking back finds the latest start that still holds s2.', 'start moves left from end.', 'Using the first match from the forward pass gives a window that may be too long.', 'Tightening a window from the far side.'),
    N(12, 'Points p at the last letter of s2.', 'Going backwards, s2 is matched from its end.', 'p counts down to −1.', 'Nothing simpler: the mirror of line 4.', 'Backward subsequence matching.'),
    N(13, 'Walks back until every letter of s2 is matched again.', 'The last letter matched is the latest possible start.', 'Stops as soon as p drops below 0.', 'Greedy backward matching gives the shortest window ending at end.', 'Shrinking a window to its tightest start.'),
    N(14, 'Moves to the previous letter of s2 when the letters match.', 'Matching as late as possible keeps the window short.', 'p-- only on a match.', 'Nothing simpler: one comparison per letter.', 'Greedy backward matching.'),
    N(15, 'Moves start one letter to the left.', 'Every letter between start and end is looked at once.', 'After the loop start sits one before the real start.', 'Nothing simpler: the pointer always moves.', 'Any backward scan.'),
    N(17, 'Steps start forward onto the letter that matched s2[0].', 'The loop went one step too far.', 'start + 1 undoes the last decrement.', 'Testing before decrementing would avoid this, at the cost of a messier loop.', 'Fixing up a pointer after a loop.'),
    N(18, 'Keeps the window if it is shorter than the best so far.', 'Windows are found from left to right, so strict < keeps the leftmost of equal lengths.', 'slice copies s1[start..end] out as the new best.', 'Using ≤ would return the rightmost tie.', 'Keeping a minimum with a tie rule.'),
    N(19, 'Restarts the forward search just after this window\'s start.', 'A shorter window could start anywhere after start; none can start earlier with a smaller end.', 'i jumps back to start + 1, so letters may be read again.', 'Restarting at end + 1 would miss overlapping windows.', 'Repeated two-pointer passes with restarts.'),
    N(21, 'Returns the shortest window, or the empty string if none.', 'Every candidate window was tightened and compared.', 'best is empty when the first forward search already failed.', 'Returning text, as the problem asks.', 'The end of a minimising search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'At most n restarts, each a forward and a backward walk of at most n letters; on typical input the walks are much shorter. Only pointers are kept.' },
  run({ s1, s2 }, t) {
    let best = '';
    let i = 0;
    t.emit('init', 2, 'best = "" and the forward search starts at i = 0.', subText(s1, s2, null, 0, null, best), [['best', '""'], ['i', 0]]);
    for (;;) {
      const more = i < s1.length;
      t.emit('loop', 3, more ? `i = ${S(i)}: s1 has letters left, search for s2.` : `i = ${S(i)} is past the end of s1: stop.`, subText(s1, s2, null, more ? i : null, null, best), [['i', i]]);
      if (!more) break;
      let p = 0;
      const from = i;
      t.emit('p', 4, 'p = 0: look for the first letter of s2.', subText(s1, s2, null, i, 0, best), [['p', 0]]);
      for (;;) {
        const go = i < s1.length && p < s2.length;
        t.emit('fwd', 5, go ? `Read s1[${S(i)}] = ${q(s1[i] ?? '')}, looking for ${q(s2[p] ?? '')}.` : p === s2.length ? 'All of s2 has been matched going forward.' : 's1 ran out before s2 was finished.', subText(s1, s2, [from, i - 1], go ? i : null, p, best), [['i', i], ['p', p]]);
        if (!go) break;
        const hit = s1[i] === s2[p];
        if (hit) p++;
        t.emit('match', 6, hit ? `It matches: p moves to ${S(p)}.` : `${q(s1[i] ?? '')} is not ${q(s2[p] ?? '')}: skip it.`, subText(s1, s2, [from, i], i, p, best), [['p', p]]);
        i++;
        t.emit('next', 7, `i moves on to ${S(i)}.`, subText(s1, s2, [from, i - 1], null, p, best), [['i', i]]);
      }
      const fail = p < s2.length;
      t.emit('fail?', 9, fail ? 'No further copy of s2 in order: stop searching.' : 's2 was completed: tighten this window from the end.', subText(s1, s2, null, null, null, best), [['p', p]]);
      if (fail) break;
      const end = i - 1;
      t.emit('end', 10, `The window ends at index ${S(end)}.`, subText(s1, s2, [end, end], end, null, best), [['end', end]]);
      let start = end;
      t.emit('start', 11, `Walk back from start = ${S(start)}.`, subText(s1, s2, [start, end], start, null, best), [['start', start]]);
      p = s2.length - 1;
      t.emit('p', 12, `p = ${S(p)}: match s2 from its last letter.`, subText(s1, s2, [start, end], start, p, best), [['p', p]]);
      for (;;) {
        t.emit('back', 13, p >= 0 ? `Still need ${q(s2.slice(0, p + 1))} going backwards.` : 'Every letter of s2 is matched backwards.', subText(s1, s2, [Math.max(start, 0), end], p >= 0 ? start : null, p, best), [['p', p]]);
        if (p < 0) break;
        const hit = s1[start] === s2[p];
        if (hit) p--;
        t.emit('bmatch', 14, hit ? `s1[${S(start)}] matches: p moves back to ${S(p)}.` : `s1[${S(start)}] = ${q(s1[start] ?? '')} is not needed here: skip it.`, subText(s1, s2, [start, end], start, p, best), [['p', p]]);
        start--;
        t.emit('prev', 15, `start moves back to ${S(start)}.`, subText(s1, s2, [Math.max(start, 0), end], null, p, best), [['start', start]]);
      }
      start++;
      t.emit('fix', 17, `start = ${S(start)}: the tight window is ${q(s1.slice(start, end + 1))}.`, subText(s1, s2, [start, end], null, null, best), [['start', start]]);
      const shorter = best === '' || end - start + 1 < best.length;
      if (shorter) best = s1.slice(start, end + 1);
      t.emit('keep', 18, shorter ? `${q(best)} is the shortest so far.` : `Length ${S(end - start + 1)} does not beat ${q(best)}.`, subText(s1, s2, [start, end], null, null, best), [['best', q(best)]]);
      i = start + 1;
      t.emit('restart', 19, `Search again from i = ${S(i)}, just after this window's start.`, subText(s1, s2, null, i < s1.length ? i : null, null, best), [['i', i]]);
    }
    t.emit('return', 21, best === '' ? 's2 never appears in order: return the empty string.' : `The shortest window is ${q(best)}.`, subText(s1, s2, null, null, null, best), [['answer', q(best)]]);
    return best;
  },
  oracle({ s1, s2 }) {
    const inOrder = (w: string) => {
      let at = 0;
      for (const c of s2) {
        const k = w.indexOf(c, at);
        if (k < 0) return false;
        at = k + 1;
      }
      return true;
    };
    for (let L = s2.length; L <= s1.length; L++) {
      for (let a = 0; a + L <= s1.length; a++) if (inOrder(s1.slice(a, a + L))) return s1.slice(a, a + L);
    }
    return '';
  },
  format: fmtStr,
  teaching: {
    statement: 'Given strings s1 and s2, find the shortest contiguous piece of s1 in which the letters of s2 appear in the same order (other letters may sit between them). Return the empty string if there is none; if several shortest pieces tie, return the one that starts first.',
    inputFormat: 'Two strings of lowercase letters: s1 with 1 to 12 letters, s2 with 1 to 4.',
    outputFormat: 'The shortest such piece of s1, in quotes, or "" when s2 never appears in order.',
    intuition: 'Walking forward greedily finds the earliest place a copy of s2 can end. Walking back from that end greedily finds the latest place it can start. That tight window is the best one with that end.',
    bruteForce: 'Check every window s1[i..j] with a subsequence walk, taking the first j that works for each i: O(n³).',
    optimal: 'Repeat: match s2 forward from i to find an end, match it backward from that end to find the tightest start, keep the window if shorter, then restart just after that start. O(n²) at worst and far less on typical input, with only pointers in memory.',
    edgeCases: ['s2 never appears in order: return "".', 'Two windows of the same shortest length: return the one that starts first.', 's2 has one letter: the answer is that letter if it appears in s1.', 's1 equals s2: the whole string.'],
    mistakes: ['Treating it like Minimum Window Substring: the order of s2 matters here.', 'Restarting the forward search at end + 1, which misses windows that overlap.', 'Using ≤ when comparing lengths, which returns the later of two equal windows.'],
    hints: ['Where does the first copy of s2, matched greedily from i, end?', 'From that end, how far back do you really need to go to still hold s2 in order?'],
    interview: 'Explain the forward pass (earliest end), the backward pass (latest start for that end), and the restart at start + 1; mention the DP alternative over (index in s1, index in s2).',
  },
  examples: [
    { name: 'Tie goes left', raw: { s1: 'raxbqayb', s2: 'ab' }, why: '"axb" and "ayb" are both 3 long; the earlier one wins.' },
    { name: 'Tightened by the backward walk', raw: { s1: 'aabab', s2: 'ab' }, why: 'The forward pass finds "aab"; walking back tightens it to "ab".' },
    { name: 'Not in order', raw: { s1: 'cba', s2: 'abc' }, why: 'All letters exist but not in order: the answer is "".' },
    { name: 'One letter', raw: { s1: 'z', s2: 'z' }, why: 'The smallest case: the whole string.' },
  ],
  generate(rand) {
    const pool = rand() < 0.5 ? 'abc' : 'abcd';
    return { s1: randWord(rand, randInt(rand, 1, 12), pool), s2: randWord(rand, randInt(rand, 1, 3), pool) };
  },
};

// ───────────────────────────── 276 Substrings containing all three characters ─────────────────────────────

interface Str {
  readonly s: string;
}

const abcBrute: Approach<Str, number> = {
  key: 'brute',
  name: 'Check every substring',
  idea: 'For every start, grow the substring one letter at a time and mark which of a, b and c it holds; count it whenever all three are marked. Every one of the n(n + 1) / 2 substrings is looked at.',
  listing: `function solve({ s }) {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = { a: 0, b: 0, c: 0 };
    for (let j = i; j < s.length; j++) {
      seen[s[j]] = 1;
      if (seen.a + seen.b + seen.c === 3) total++;
    }
  }
  return total;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fn('the string', 'counts the substrings that contain at least one a, one b and one c'),
    N(2, 'Starts the count of good substrings at 0.', 'Nothing has been counted yet.', 'A plain number that grows by one per good substring.', 'Nothing simpler for a count.', 'Counting problems.'),
    N(3, 'Tries every index i as the start of a substring.', 'Every substring has exactly one start.', 'i runs from 0 to the last index.', 'The optimal approach counts all substrings ending at a point in one step instead.', 'Brute force over all substrings.'),
    N(4, 'Makes fresh marks for a, b and c.', 'Each start begins a new substring with nothing seen.', 'Each mark is 0 or 1, so their sum is how many of the three letters are present.', 'A Set of letters would work too; three numbers are simpler here.', 'Tracking presence of a small fixed set of values.'),
    N(5, 'Extends the substring one letter at a time.', 'Every end j gives another substring from the same start.', 'j runs from i to the end.', 'Stopping early and adding n − j at once is a faster middle step.', 'Growing a range from a fixed start.'),
    N(6, 'Marks the new letter as present.', 'The substring s[i..j] now includes s[j].', 'Setting the mark to 1 again changes nothing.', 'Counting copies is unnecessary: only presence matters.', 'Presence flags for a small alphabet.'),
    N(7, 'Counts the substring if all three letters are present.', 'That is exactly the condition the problem asks about.', 'The three marks add up to 3 only when a, b and c are all seen.', 'Once true it stays true for longer substrings, which the optimal approach exploits.', 'Counting the ranges that meet a condition.'),
    N(10, 'Returns the number of good substrings.', 'Every substring was looked at once.', 'A single number; 0 when a letter is missing from s.', 'Nothing else to compute.', 'The end of a counting search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 substrings, each extended by one constant-time step; only three marks are kept.' },
  run({ s }, t) {
    let total = 0;
    t.emit('total', 2, 'total = 0: nothing counted yet.', winText(s, 0, -1, null), [['total', 0]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Substrings starting at index ${S(i)}.`, winText(s, i, i - 1, i), [['i', i]]);
      const seen: Record<string, number> = { a: 0, b: 0, c: 0 };
      t.emit('seen', 4, 'No letter seen yet for this start.', winText(s, i, i - 1, null), [['seen', showObj(seen)]]);
      for (let j = i; j < s.length; j++) {
        t.emit('end', 5, `Extend to index ${S(j)}: the substring ${q(s.slice(i, j + 1))}.`, winText(s, i, j, j), [['j', j]]);
        seen[s[j] ?? 'a'] = 1;
        t.emit('mark', 6, `Mark ${q(s[j] ?? '')} as present.`, winText(s, i, j, j), [['seen', showObj(seen)]]);
        const all = (seen['a'] ?? 0) + (seen['b'] ?? 0) + (seen['c'] ?? 0) === 3;
        if (all) total++;
        t.emit('count', 7, all ? `All three letters are present: total = ${S(total)}.` : `Not all of a, b and c yet: total stays ${S(total)}.`, winText(s, i, j, null), [['total', total]]);
      }
    }
    t.emit('return', 10, `Every substring was checked. The answer is ${S(total)}.`, winText(s, 0, -1, null), [['answer', total]]);
    return total;
  },
};

export const substringsAllThree: AlgorithmDef<Str, number> = {
  id: 'substrings-all-three',
  title: 'Number of Substrings Containing All Three Characters',
  source: credit(388, 'Number of Substrings Containing All Three Characters', 276, 'number-of-substrings-containing-all-three-characters'),
  family: 'two-pointer',
  catalogueIds: ['t0388'],
  fields: [{ name: 's', label: 'String', hint: 'Only the letters a, b and c, 1 to 12 of them.' }],
  limits: '1–12 letters, each a, b or c. (The original allows 50,000; twelve keeps every substring countable by eye.)',
  parse(raw) {
    const s = letters(raw['s'], 's', 12, /^[abc]+$/, 'the letters a, b and c');
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  optimalName: 'Last positions: count by right end',
  approaches: [abcBrute],
  listing: `function solve({ s }) {
  const last = { a: -1, b: -1, c: -1 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    last[s[i]] = i;
    total += Math.min(last.a, last.b, last.c) + 1;
  }
  return total;
}`,
  syntaxLines: [7, 9],
  notes: [
    fn('the string', 'counts the substrings that contain at least one a, one b and one c'),
    N(2, 'Records the latest index of each letter, −1 for not seen yet.', 'The latest positions decide which starts give a good substring ending here.', 'A small object with one entry per letter.', 'An array of three slots indexed by letter code works the same.', 'Counting ranges by their right end.'),
    N(3, 'Starts the count at 0.', 'Nothing has been counted yet.', 'A plain number that grows each pass.', 'Nothing simpler for a count.', 'Counting problems.'),
    N(4, 'Treats each index i as the right end of substrings.', 'Every substring has exactly one right end, so counting per end counts each once.', 'i runs from 0 to the last index.', 'The brute force looked at each substring separately instead.', 'Counting subarrays by their right end.'),
    N(5, 'Updates the latest position of the letter at i.', 'The window ending at i now has that letter at i itself.', 'Overwrites the old index with i.', 'Nothing simpler: only the latest copy matters.', 'Tracking the last occurrence of values.'),
    N(6, 'Adds the number of starts that give a good substring ending at i.', 'A start works if it is at or before the earliest of the three latest positions; there are min + 1 such starts.', 'If a letter is still −1 the minimum is −1 and nothing is added.', 'The shrinking-window version moves a left pointer to the same place; this reads it straight from the three positions.', 'Counting "at least" windows: every start left of the tightest one also works.'),
    N(8, 'Returns the total count.', 'Each right end added exactly its own good substrings.', 'A single number; 0 when a letter never appears.', 'Nothing else to compute.', 'The end of a counting scan.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the string with constant work per letter; only three positions are kept.' },
  run({ s }, t) {
    const last: Record<string, number> = { a: -1, b: -1, c: -1 };
    let total = 0;
    t.emit('last', 2, 'No letter seen yet: every latest position is −1.', winText(s, 0, -1, null), [['last', showObj(last)]]);
    t.emit('total', 3, 'total = 0: nothing counted yet.', winText(s, 0, -1, null), [['total', 0]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('end', 4, `Count the good substrings that end at index ${S(i)}.`, winText(s, 0, -1, i), [['i', i]]);
      last[s[i] ?? 'a'] = i;
      t.emit('seen', 5, `The latest ${q(s[i] ?? '')} is now at index ${S(i)}.`, winText(s, 0, -1, i), [['last', showObj(last)]]);
      const m = Math.min(last['a'] ?? -1, last['b'] ?? -1, last['c'] ?? -1);
      total += m + 1;
      t.emit('add', 6, m < 0 ? `A letter has not appeared yet: no good substring ends here; total stays ${S(total)}.` : `Starts 0..${S(m)} all work: add ${S(m + 1)}, total = ${S(total)}.`, winText(s, 0, m, i), [['min', m], ['total', total]]);
    }
    t.emit('return', 8, `Every right end was counted. The answer is ${S(total)}.`, winText(s, 0, -1, null), [['answer', total]]);
    return total;
  },
  oracle({ s }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a + 1; b <= s.length; b++) {
        const w = s.slice(a, b);
        if (w.includes('a') && w.includes('b') && w.includes('c')) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string made only of the letters a, b and c, count how many of its substrings contain at least one a, at least one b and at least one c.',
    inputFormat: 'A string of 1 to 12 letters, each a, b or c.',
    outputFormat: 'One whole number: the number of such substrings.',
    intuition: 'If a substring has all three letters, stretching it further left keeps them. So for each right end, the good starts are every index up to the earliest of the three latest positions.',
    bruteForce: 'Check every substring, growing from each start with three presence marks: O(n²).',
    optimal: 'Keep the latest index of a, b and c. At each right end i, add min(latest a, latest b, latest c) + 1, which is the number of starts that give a good substring. O(n) time, O(1) memory.',
    edgeCases: ['A letter never appears: the answer is 0.', 'Exactly "abc": only one substring, the whole string.', 'A single letter: the answer is 0.'],
    mistakes: ['Counting only the shortest good substring at each end instead of every start before it.', 'Forgetting the + 1: starts 0 to m are m + 1 of them.', 'Starting the positions at 0 instead of −1, which counts substrings before a letter appears.'],
    hints: ['If s[l..r] contains a, b and c, what about s[l − 1..r]?', 'For a fixed right end, which starts work? Can you find the last good start in O(1)?'],
    interview: 'Explain the counting-by-right-end idea, then show that the furthest good start is the minimum of the three latest positions; mention the equivalent shrinking-window version.',
  },
  examples: [
    { name: 'Mixed', raw: { s: 'bcaacb' }, why: 'Right ends 2, 3 and 4 each add one start (the b at 0 is the oldest needed letter); the final b adds four: 1 + 1 + 1 + 4 = 7.' },
    { name: 'A letter missing', raw: { s: 'aabba' }, why: 'There is no c, so no substring qualifies: 0.' },
    { name: 'Late completion', raw: { s: 'ccbba' }, why: 'Only substrings ending at the final a qualify, and they must reach back to the last c at index 1: starts 0..1, so 2.' },
    { name: 'Single letter', raw: { s: 'c' }, why: 'The smallest case: 0.' },
  ],
  generate(rand) {
    return { s: randWord(rand, randInt(rand, 1, 12), rand() < 0.2 ? 'ab' : 'abc') };
  },
};

// ───────────────────────────── 277 Binary subarrays with sum ─────────────────────────────

/** An array with the window [left, right] drawn as a range and the cell being read highlighted. */
function winArr(nums: ReadonlyArray<number>, left: number, right: number, cur: number | null = null): Viz {
  const marks: Record<string, number> = {};
  if (right >= 0 && right < nums.length) marks['right'] = right;
  if (left < nums.length) marks['left'] = left;
  return arrayViz(nums, { marks, highlight: cur === null ? [] : [cur], range: left <= right ? [left, right] : null });
}

interface NG {
  readonly nums: number[];
  readonly goal: number;
}

const atMostNote = (what: string): LineNote =>
  N(2, `Defines atMost(g), which counts the subarrays whose ${what} is at most g.`, '"At most" counts can be done with one sliding window; "exactly" counts cannot, because a window that is too big and one that is too small look alike.', 'An arrow function that closes over nums, so it can be called twice with different limits.', 'A prefix-sum map counts "exactly" directly in O(n) time but O(n) memory; this way uses O(1).', 'Counting subarrays with exactly k of something: exactly(k) = atMost(k) − atMost(k − 1).');

const bsBrute: Approach<NG, number> = {
  key: 'brute',
  name: 'Sum every subarray',
  idea: 'For every start, extend the subarray one cell at a time with a running sum and count it whenever the sum equals the goal. All n(n + 1) / 2 subarrays are visited.',
  listing: `function solve({ nums, goal }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let sum = 0;
    for (let j = i; j < nums.length; j++) {
      sum += nums[j];
      if (sum === goal) total++;
    }
  }
  return total;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fn('the bits and the goal', 'counts the subarrays whose sum equals the goal'),
    N(2, 'Starts the count of matching subarrays at 0.', 'Nothing has been counted yet.', 'A plain number that grows by one per match.', 'Nothing simpler for a count.', 'Counting problems.'),
    N(3, 'Tries every index i as the start of a subarray.', 'Every subarray has exactly one start.', 'i runs from 0 to the last index.', 'The optimal approach counts all subarrays ending at a point in one step.', 'Brute force over all subarrays.'),
    N(4, 'Starts a running sum for this start.', 'Each start begins an empty subarray.', 'sum holds the total of nums[i..j].', 'Recomputing each sum from scratch would cost another factor of n.', 'Running totals over growing ranges.'),
    N(5, 'Extends the subarray one cell at a time.', 'Every end j gives another subarray from the same start.', 'j runs from i to the end.', 'Stopping once the sum passes the goal is a valid shortcut, since bits never decrease it.', 'Growing a range from a fixed start.'),
    N(6, 'Adds the new cell to the running sum.', 'The subarray now includes nums[j].', 'One addition: the sum of nums[i..j] from the sum of nums[i..j − 1].', 'Nothing simpler.', 'Running totals over a range.'),
    N(7, 'Counts the subarray if its sum equals the goal.', 'That is exactly the condition the problem asks about.', 'A strict equality test.', 'Nothing simpler.', 'Counting the ranges that meet a condition.'),
    N(10, 'Returns the number of matching subarrays.', 'Every subarray was visited once.', 'A single number, possibly 0.', 'Nothing else to compute.', 'The end of a counting search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 subarrays, each extended by one addition; only a sum and a count are kept.' },
  run({ nums, goal }, t) {
    let total = 0;
    t.emit('total', 2, 'total = 0: nothing counted yet.', winArr(nums, 0, -1), [['total', 0]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `Subarrays starting at index ${S(i)}.`, winArr(nums, i, i - 1, i), [['i', i]]);
      let sum = 0;
      t.emit('sum', 4, 'sum = 0 for this start.', winArr(nums, i, i - 1), [['sum', 0]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end', 5, `Extend to index ${S(j)}.`, winArr(nums, i, j, j), [['j', j]]);
        sum += nums[j] ?? 0;
        t.emit('add', 6, `sum of ${S(i)}..${S(j)} is ${S(sum)}.`, winArr(nums, i, j, j), [['sum', sum]]);
        const hit = sum === goal;
        if (hit) total++;
        t.emit('count', 7, hit ? `The sum equals the goal ${S(goal)}: total = ${S(total)}.` : `${S(sum)} is not the goal ${S(goal)}: total stays ${S(total)}.`, winArr(nums, i, j), [['total', total]]);
      }
    }
    t.emit('return', 10, `Every subarray was checked. The answer is ${S(total)}.`, winArr(nums, 0, -1), [['answer', total]]);
    return total;
  },
};

export const binarySubarraysSum: AlgorithmDef<NG, number> = {
  id: 'binary-subarrays-sum',
  title: 'Binary Subarrays With Sum',
  source: credit(393, 'Binary Subarrays With Sum', 277, 'binary-subarrays-with-sum'),
  family: 'two-pointer',
  catalogueIds: ['t0393'],
  fields: [
    { name: 'nums', label: 'Bits', hint: '0s and 1s, separated by commas. 1 to 12 of them.' },
    { name: 'goal', label: 'Goal', hint: 'The sum to count, from 0 up to the number of bits.' },
  ],
  limits: '1–12 values, each 0 or 1; goal from 0 up to the number of values. (The original allows 30,000 values.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 0, hi: 1 });
    if (!nums.ok) return nums;
    const goal = intValue(raw['goal'], 'goal', 0, nums.input.length);
    if (!goal.ok) return goal;
    return { ok: true, input: { nums: nums.input, goal: goal.input } };
  },
  optimalName: 'At most goal minus at most goal − 1',
  approaches: [bsBrute],
  listing: `function solve({ nums, goal }) {
  const atMost = (g) => {
    if (g < 0) return 0;
    let left = 0, sum = 0, count = 0;
    for (let right = 0; right < nums.length; right++) {
      sum += nums[right];
      while (sum > g) {
        sum -= nums[left];
        left++;
      }
      count += right - left + 1;
    }
    return count;
  };
  return atMost(goal) - atMost(goal - 1);
}`,
  syntaxLines: [10, 12, 14, 16],
  notes: [
    fn('the bits and the goal', 'counts the subarrays whose sum equals the goal'),
    atMostNote('sum'),
    N(3, 'Returns 0 for a negative limit.', 'No subarray of 0s and 1s has a negative sum; this happens for atMost(goal − 1) when goal is 0.', 'An early return before any window work.', 'Without it the window would shrink past right and count negative lengths.', 'Guarding the "k − 1" call when k can be 0.'),
    N(4, 'Starts an empty window, its sum and the count at 0.', 'The window [left, right] is built from nothing for this limit.', 'left is the first index inside; sum is the window total.', 'Nothing simpler: three numbers describe the state.', 'Any two-pointer scan.'),
    N(5, 'Moves the right edge forward one cell per pass.', 'Each subarray is counted at its right end, exactly once.', 'right runs to the last index; left only moves forward.', 'Restarting from every start (the brute force) repeats work.', 'Counting subarrays with a window.'),
    N(6, 'Adds the entering cell to the window sum.', 'The window now includes nums[right].', 'One addition per step.', 'Nothing simpler.', 'The "add" half of a running window total.'),
    N(7, 'Shrinks while the window sum is above the limit.', 'A window over the limit is not counted; values are 0 or 1, so shrinking can only lower the sum.', 'Each pass removes one cell from the left.', 'A while, not an if: leading 0s leave without lowering the sum.', 'Restoring a window rule after growing.'),
    N(8, 'Takes the leaving cell out of the sum.', 'It is no longer inside the window.', 'One subtraction, mirroring line 6.', 'Nothing simpler.', 'The "remove" half of a running window total.'),
    N(9, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost cell.', 'The cell at the old left is now outside.', 'Nothing simpler.', 'Any two-pointer shrink step.'),
    N(11, 'Counts every valid subarray that ends at right.', 'If [left, right] is within the limit, so is every shorter window ending at right: right − left + 1 of them.', 'Adds the window length, which is that number of starts.', 'Counting only the full window would miss the shorter ones.', 'Counting "at most" subarrays by their right end.'),
    N(13, 'Returns how many subarrays have sum at most g.', 'Every right end added all of its valid starts.', 'A single number.', 'Nothing else to compute.', 'The end of a counting window.'),
    N(15, 'Subtracts the two "at most" counts to get the exact count.', 'Subarrays with sum at most goal, minus those with sum at most goal − 1, leaves exactly those with sum goal.', 'Two calls of the same helper with limits goal and goal − 1.', 'A prefix-sum map gives the same answer in one pass with O(n) memory.', 'Any "exactly k" count where "at most k" is easy.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two window passes, each moving both edges forward at most n times; only counters are kept.' },
  run({ nums, goal }, t) {
    const atMost = (g: number): number => {
      const neg = g < 0;
      t.emit('guard', 3, neg ? `g = ${S(g)} is negative: no subarray qualifies, return 0.` : `g = ${S(g)} is not negative: count with a window.`, winArr(nums, 0, -1), [['g', g]]);
      if (neg) return 0;
      let left = 0;
      let sum = 0;
      let count = 0;
      t.emit('init', 4, 'left = 0, sum = 0, count = 0: the window is empty.', winArr(nums, 0, -1), [['left', 0], ['sum', 0], ['count', 0]]);
      for (let right = 0; right < nums.length; right++) {
        t.emit('extend', 5, `right = ${S(right)}: the window grows to index ${S(right)}.`, winArr(nums, left, right, right), [['right', right]]);
        sum += nums[right] ?? 0;
        t.emit('add', 6, `Add ${S(nums[right])}: the window sum is ${S(sum)}.`, winArr(nums, left, right, right), [['sum', sum]]);
        for (;;) {
          const over = sum > g;
          t.emit('check', 7, over ? `Sum ${S(sum)} is above ${S(g)}: shrink from the left.` : `Sum ${S(sum)} is within ${S(g)}.`, winArr(nums, left, right), [['sum', sum]]);
          if (!over) break;
          sum -= nums[left] ?? 0;
          t.emit('sub', 8, `Remove ${S(nums[left])} at index ${S(left)}: the sum is ${S(sum)}.`, winArr(nums, left, right, left), [['sum', sum]]);
          left++;
          t.emit('shrink', 9, `left moves to ${S(left)}.`, winArr(nums, left, right), [['left', left]]);
        }
        count += right - left + 1;
        t.emit('count', 11, `${S(right - left + 1)} subarray(s) end at ${S(right)} with sum at most ${S(g)}: count = ${S(count)}.`, winArr(nums, left, right), [['count', count]]);
      }
      t.emit('ret', 13, `atMost(${S(g)}) = ${S(count)}.`, winArr(nums, 0, -1), [['count', count]]);
      return count;
    };
    t.emit('define', 2, 'atMost(g) counts subarrays with sum at most g.', winArr(nums, 0, -1), [['goal', goal]]);
    t.emit('call', 15, `First count the subarrays with sum at most ${S(goal)}.`, winArr(nums, 0, -1), [['g', goal]]);
    const a = atMost(goal);
    t.emit('call', 15, `atMost(${S(goal)}) = ${S(a)}. Now count those with sum at most ${S(goal - 1)}.`, winArr(nums, 0, -1), [['g', goal - 1]]);
    const b = atMost(goal - 1);
    const ans = a - b;
    t.emit('return', 15, `${S(a)} − ${S(b)} = ${S(ans)} subarrays have sum exactly ${S(goal)}.`, winArr(nums, 0, -1), [['answer', ans]]);
    return ans;
  },
  oracle({ nums, goal }) {
    const seen = new Map<number, number>([[0, 1]]);
    let pre = 0;
    let total = 0;
    for (const x of nums) {
      pre += x;
      total += seen.get(pre - goal) ?? 0;
      seen.set(pre, (seen.get(pre) ?? 0) + 1);
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a row of 0s and 1s and a goal, count the non-empty contiguous subarrays whose values add up to exactly the goal.',
    inputFormat: 'A list of 1 to 12 values, each 0 or 1, and a whole number goal from 0 up to the length of the list.',
    outputFormat: 'One whole number: how many subarrays sum to the goal.',
    intuition: 'A window cannot count "exactly" directly: zeros at its edges can be in or out. But it can count "sum at most g", and exactly goal is at most goal minus at most goal − 1.',
    bruteForce: 'Start at every index and extend with a running sum, counting each subarray whose sum equals the goal: O(n²).',
    optimal: 'atMost(g): slide a window, shrink while its sum exceeds g, and add the window length at every right end (every shorter window ending there also qualifies). Return atMost(goal) − atMost(goal − 1). O(n) time, O(1) memory.',
    edgeCases: ['goal = 0: count runs of zeros; atMost(−1) must return 0.', 'goal larger than the number of 1s: the answer is 0.', 'A single value: the answer is 1 if it equals the goal, else 0.'],
    mistakes: ['Trying to count "exactly goal" with one window, which misses subarrays that differ only by edge zeros.', 'Adding 1 per right end instead of the window length.', 'Letting atMost(−1) run the window, which shrinks past the right edge.'],
    hints: ['Is it easier to count subarrays with sum at most g than exactly g?', 'If [left, right] has sum at most g, how many subarrays ending at right do too?'],
    interview: 'State the identity exactly(k) = atMost(k) − atMost(k − 1), show why atMost works with a window (non-negative values), and mention the prefix-sum hash map alternative.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '0, 1, 1, 0, 1', goal: '2' }, why: 'Zeros at the edges stretch the same pair of 1s into more subarrays: 5 in all.' },
    { name: 'Goal zero', raw: { nums: '0, 0, 1, 0', goal: '0' }, why: 'Only runs of zeros count: 3 from the first run and 1 from the last, so 4. atMost(−1) returns 0.' },
    { name: 'Goal too large', raw: { nums: '1, 0, 1', goal: '3' }, why: 'There are only two 1s, so nothing sums to 3: 0.' },
    { name: 'Single one', raw: { nums: '1', goal: '1' }, why: 'The smallest case: 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const nums = Array.from({ length: n }, () => (rand() < 0.5 ? 1 : 0));
    return { nums: nums.join(', '), goal: S(randInt(rand, 0, Math.min(n, 4))) };
  },
};

// ───────────────────────────── 278 Count number of nice subarrays ─────────────────────────────

interface NK {
  readonly nums: number[];
  readonly k: number;
}

const kList = (maxV: number) => ({
  parse(raw: Readonly<Record<string, string>>): Parsed<NK> {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 12, lo: 1, hi: maxV });
    if (!nums.ok) return nums;
    const k = intValue(raw['k'], 'k', 1, nums.input.length);
    if (!k.ok) return k;
    return { ok: true, input: { nums: nums.input, k: k.input } };
  },
});

const niceBrute: Approach<NK, number> = {
  key: 'brute',
  name: 'Count odds in every subarray',
  idea: 'For every start, extend the subarray one number at a time with a running count of odd numbers, and count it whenever that count is exactly k. All n(n + 1) / 2 subarrays are visited.',
  listing: `function solve({ nums, k }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    let odd = 0;
    for (let j = i; j < nums.length; j++) {
      odd += nums[j] % 2;
      if (odd === k) total++;
    }
  }
  return total;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fn('the numbers and k', 'counts the subarrays that hold exactly k odd numbers'),
    N(2, 'Starts the count of nice subarrays at 0.', 'Nothing has been counted yet.', 'A plain number that grows by one per nice subarray.', 'Nothing simpler for a count.', 'Counting problems.'),
    N(3, 'Tries every index i as the start of a subarray.', 'Every subarray has exactly one start.', 'i runs from 0 to the last index.', 'The optimal approach counts all subarrays ending at a point in one step.', 'Brute force over all subarrays.'),
    N(4, 'Starts the odd count for this start at 0.', 'Each start begins an empty subarray.', 'odd holds how many odd numbers nums[i..j] contains.', 'Recounting every subarray from scratch would cost another factor of n.', 'Running counts over growing ranges.'),
    N(5, 'Extends the subarray one number at a time.', 'Every end j gives another subarray from the same start.', 'j runs from i to the end.', 'Stopping once odd passes k is a valid shortcut.', 'Growing a range from a fixed start.'),
    N(6, 'Adds 1 if the new number is odd.', 'Only odd numbers matter; the values themselves do not.', 'x % 2 is 1 for odd and 0 for even positive numbers.', 'An if statement does the same; the remainder is shorter.', 'Turning a test into a 0/1 value to add up.'),
    N(7, 'Counts the subarray if it holds exactly k odd numbers.', 'That is what makes a subarray nice.', 'A strict equality test.', 'Nothing simpler.', 'Counting the ranges that meet a condition.'),
    N(10, 'Returns the number of nice subarrays.', 'Every subarray was visited once.', 'A single number, possibly 0.', 'Nothing else to compute.', 'The end of a counting search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'About n² / 2 subarrays, each extended by one step; only two counters are kept.' },
  run({ nums, k }, t) {
    let total = 0;
    t.emit('total', 2, 'total = 0: nothing counted yet.', winArr(nums, 0, -1), [['total', 0]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `Subarrays starting at index ${S(i)}.`, winArr(nums, i, i - 1, i), [['i', i]]);
      let odd = 0;
      t.emit('odd', 4, 'odd = 0 for this start.', winArr(nums, i, i - 1), [['odd', 0]]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end', 5, `Extend to index ${S(j)}, the number ${S(nums[j])}.`, winArr(nums, i, j, j), [['j', j]]);
        const isOdd = (nums[j] ?? 0) % 2;
        odd += isOdd;
        t.emit('add', 6, isOdd ? `${S(nums[j])} is odd: odd = ${S(odd)}.` : `${S(nums[j])} is even: odd stays ${S(odd)}.`, winArr(nums, i, j, j), [['odd', odd]]);
        const hit = odd === k;
        if (hit) total++;
        t.emit('count', 7, hit ? `Exactly ${S(k)} odd number(s): nice, total = ${S(total)}.` : `${S(odd)} odd number(s), not ${S(k)}: total stays ${S(total)}.`, winArr(nums, i, j), [['total', total]]);
      }
    }
    t.emit('return', 10, `Every subarray was checked. The answer is ${S(total)}.`, winArr(nums, 0, -1), [['answer', total]]);
    return total;
  },
};

export const niceSubarrays: AlgorithmDef<NK, number> = {
  id: 'nice-subarrays',
  title: 'Count number of Nice subarrays',
  source: credit(342, 'Count number of Nice subarrays', 278, 'count-number-of-nice-subarrays'),
  family: 'two-pointer',
  catalogueIds: ['t0342'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 to 20, commas between. 1 to 12 of them.' },
    { name: 'k', label: 'k', hint: 'How many odd numbers a nice subarray holds (1 up to the count of numbers).' },
  ],
  limits: '1–12 numbers, each from 1 to 20; k from 1 up to the number of values. (The original allows 50,000 numbers up to 100,000.)',
  ...kList(20),
  optimalName: 'At most k odd minus at most k − 1 odd',
  approaches: [niceBrute],
  listing: `function solve({ nums, k }) {
  const atMost = (g) => {
    let left = 0, odd = 0, count = 0;
    for (let right = 0; right < nums.length; right++) {
      odd += nums[right] % 2;
      while (odd > g) {
        odd -= nums[left] % 2;
        left++;
      }
      count += right - left + 1;
    }
    return count;
  };
  return atMost(k) - atMost(k - 1);
}`,
  syntaxLines: [9, 11, 13, 15],
  notes: [
    fn('the numbers and k', 'counts the subarrays that hold exactly k odd numbers'),
    atMostNote('number of odd values'),
    N(3, 'Starts an empty window, its odd count and the total at 0.', 'The window [left, right] is built from nothing for this limit.', 'left is the first index inside; odd counts the odd numbers inside.', 'Nothing simpler: three numbers describe the state.', 'Any two-pointer scan.'),
    N(4, 'Moves the right edge forward one number per pass.', 'Each subarray is counted at its right end, exactly once.', 'right runs to the last index; left only moves forward.', 'Restarting from every start (the brute force) repeats work.', 'Counting subarrays with a window.'),
    N(5, 'Adds 1 to the odd count if the entering number is odd.', 'Only odd numbers matter, so the array is really a row of 0s and 1s.', 'x % 2 is 1 for odd and 0 for even positive numbers.', 'Converting the array to bits first is the same idea with an extra copy.', 'The "add" half of a running window count.'),
    N(6, 'Shrinks while the window holds more than g odd numbers.', 'Such a window is not counted for this limit.', 'Each pass removes one number from the left.', 'A while, not an if: even numbers leave without lowering the count.', 'Restoring a window rule after growing.'),
    N(7, 'Takes the leaving number out of the odd count.', 'It is no longer inside the window.', 'Subtracts 1 if it was odd, 0 if it was even.', 'Mirrors line 5 exactly.', 'The "remove" half of a running window count.'),
    N(8, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost number.', 'The cell at the old left is now outside.', 'Nothing simpler.', 'Any two-pointer shrink step.'),
    N(10, 'Counts every valid subarray that ends at right.', 'Every shorter window ending at right has no more odd numbers, so it qualifies too: right − left + 1 of them.', 'Adds the window length, which is that number of starts.', 'Counting only the full window would miss the shorter ones.', 'Counting "at most" subarrays by their right end.'),
    N(12, 'Returns how many subarrays hold at most g odd numbers.', 'Every right end added all of its valid starts.', 'A single number.', 'Nothing else to compute.', 'The end of a counting window.'),
    N(14, 'Subtracts the two "at most" counts to get the exact count.', 'At most k odd, minus at most k − 1 odd, leaves exactly k odd.', 'Two calls of the same helper; k ≥ 1, so k − 1 is never negative.', 'A prefix-count map gives the same answer in one pass with O(n) memory.', 'Any "exactly k" count where "at most k" is easy.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two window passes, each moving both edges forward at most n times; only counters are kept.' },
  run({ nums, k }, t) {
    const atMost = (g: number): number => {
      let left = 0;
      let odd = 0;
      let count = 0;
      t.emit('init', 3, `Count windows with at most ${S(g)} odd number(s); the window starts empty.`, winArr(nums, 0, -1), [['g', g], ['left', 0], ['odd', 0], ['count', 0]]);
      for (let right = 0; right < nums.length; right++) {
        t.emit('extend', 4, `right = ${S(right)}: the window takes ${S(nums[right])}.`, winArr(nums, left, right, right), [['right', right]]);
        const inOdd = (nums[right] ?? 0) % 2;
        odd += inOdd;
        t.emit('add', 5, inOdd ? `${S(nums[right])} is odd: odd = ${S(odd)}.` : `${S(nums[right])} is even: odd stays ${S(odd)}.`, winArr(nums, left, right, right), [['odd', odd]]);
        for (;;) {
          const over = odd > g;
          t.emit('check', 6, over ? `${S(odd)} odd numbers is above ${S(g)}: shrink from the left.` : `${S(odd)} odd number(s) is within ${S(g)}.`, winArr(nums, left, right), [['odd', odd]]);
          if (!over) break;
          const outOdd = (nums[left] ?? 0) % 2;
          odd -= outOdd;
          t.emit('sub', 7, outOdd ? `${S(nums[left])} leaves and was odd: odd = ${S(odd)}.` : `${S(nums[left])} leaves and was even: odd stays ${S(odd)}.`, winArr(nums, left, right, left), [['odd', odd]]);
          left++;
          t.emit('shrink', 8, `left moves to ${S(left)}.`, winArr(nums, left, right), [['left', left]]);
        }
        count += right - left + 1;
        t.emit('count', 10, `${S(right - left + 1)} subarray(s) end at ${S(right)} with at most ${S(g)} odd: count = ${S(count)}.`, winArr(nums, left, right), [['count', count]]);
      }
      t.emit('ret', 12, `atMost(${S(g)}) = ${S(count)}.`, winArr(nums, 0, -1), [['count', count]]);
      return count;
    };
    t.emit('define', 2, 'atMost(g) counts subarrays with at most g odd numbers.', winArr(nums, 0, -1), [['k', k]]);
    t.emit('call', 14, `First count the subarrays with at most ${S(k)} odd number(s).`, winArr(nums, 0, -1), [['g', k]]);
    const a = atMost(k);
    t.emit('call', 14, `atMost(${S(k)}) = ${S(a)}. Now count those with at most ${S(k - 1)}.`, winArr(nums, 0, -1), [['g', k - 1]]);
    const b = atMost(k - 1);
    const ans = a - b;
    t.emit('return', 14, `${S(a)} − ${S(b)} = ${S(ans)} subarrays hold exactly ${S(k)} odd number(s).`, winArr(nums, 0, -1), [['answer', ans]]);
    return ans;
  },
  oracle({ nums, k }) {
    let total = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b <= nums.length; b++) {
        if (nums.slice(a, b).filter((x) => x % 2 === 1).length === k) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of positive whole numbers and a number k, a subarray is nice if it contains exactly k odd numbers. Count the nice subarrays.',
    inputFormat: 'A list of 1 to 12 whole numbers from 1 to 20, and a whole number k from 1 up to the length of the list.',
    outputFormat: 'One whole number: how many nice subarrays there are.',
    intuition: 'Replace every number by 1 if odd and 0 if even: this is Binary Subarrays With Sum with goal k. Exactly k = at most k minus at most k − 1.',
    bruteForce: 'Start at every index and extend with a running odd count, counting each subarray with exactly k odd numbers: O(n²).',
    optimal: 'atMost(g): slide a window, shrink while it holds more than g odd numbers, and add the window length at each right end. Return atMost(k) − atMost(k − 1). O(n) time, O(1) memory.',
    edgeCases: ['Fewer than k odd numbers in the whole list: the answer is 0.', 'All numbers odd: only subarrays of length exactly k count.', 'Even numbers around the odd ones multiply the count: each can be in or out at the edges.'],
    mistakes: ['Using one window for "exactly k", which misses subarrays that differ by edge even numbers.', 'Adding 1 per right end instead of the window length.', 'Shrinking with if instead of while, which leaves too many odd numbers inside when even numbers sit at the left edge.'],
    hints: ['Does the value of an even number ever matter?', 'Can you count subarrays with at most k odd numbers with one window?'],
    interview: 'Reduce to bits (odd → 1), reuse the at-most identity from Binary Subarrays With Sum, and mention the prefix-count alternative.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '2, 1, 1, 4, 1', k: '2' }, why: 'Five subarrays hold exactly two odd numbers, such as [2, 1, 1, 4] and [1, 4, 1].' },
    { name: 'Evens around', raw: { nums: '2, 4, 3, 6, 8', k: '1' }, why: 'The 3 can take any of 3 starts and 3 ends: 9 subarrays.' },
    { name: 'Not enough odds', raw: { nums: '2, 5, 4', k: '2' }, why: 'Only one odd number exists: 0.' },
    { name: 'Single odd', raw: { nums: '7', k: '1' }, why: 'The smallest case: 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, 20));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, Math.min(n, 4))) };
  },
};

// ───────────────────────────── 279 Subarrays with k different integers ─────────────────────────────

/** The array with the window's cells highlighted beside the map of counts inside it. */
function winMap(nums: ReadonlyArray<number>, left: number, right: number, table: ReadonlyMap<number, number>, hot: number | null): Viz {
  const marks: Record<string, number> = {};
  if (right >= 0 && right < nums.length) marks['right'] = right;
  if (left < nums.length && left <= right) marks['left'] = left;
  return {
    kind: 'hash',
    values: [...nums],
    marks,
    highlight: span(left, right + 1),
    table: [...table].map(([key, v]) => ({ key: S(key), value: S(v) })),
    hot: hot === null ? null : S(hot),
    found: null,
  };
}

const kdBrute: Approach<NK, number> = {
  key: 'brute',
  name: 'Grow from every start with a set',
  idea: 'For every start, extend the subarray with a set of its values; count it when the set has exactly k values and stop once it has more. Every start is tried: O(n²).',
  listing: `function solve({ nums, k }) {
  let total = 0;
  for (let i = 0; i < nums.length; i++) {
    const seen = new Set();
    for (let j = i; j < nums.length; j++) {
      seen.add(nums[j]);
      if (seen.size > k) break;
      if (seen.size === k) total++;
    }
  }
  return total;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fn('the numbers and k', 'counts the subarrays with exactly k different values'),
    N(2, 'Starts the count of good subarrays at 0.', 'Nothing has been counted yet.', 'A plain number that grows by one per good subarray.', 'Nothing simpler for a count.', 'Counting problems.'),
    N(3, 'Tries every index i as the start of a subarray.', 'Every subarray has exactly one start.', 'i runs from 0 to the last index.', 'The optimal approach counts all subarrays ending at a point in one step.', 'Brute force over all subarrays.'),
    N(4, 'Makes an empty set of the values in the current subarray.', 'Each start begins a fresh subarray.', 'A Set keeps each value once, so its size is the number of different values.', 'A count array of size n + 1 works too, since values are at most n.', 'Counting distinct values in a range.'),
    N(5, 'Extends the subarray one number at a time.', 'Every end j gives another subarray from the same start.', 'j runs from i to the end.', 'Rebuilding the set for every (i, j) pair would add another factor of n.', 'Growing a range from a fixed start.'),
    N(6, 'Adds the new number to the set.', 'The subarray now includes nums[j].', 'Adding a value already present changes nothing.', 'Nothing simpler: the set does the duplicate check.', 'Tracking which values a range contains.'),
    N(7, 'Stops this start once more than k different values are inside.', 'Longer subarrays from the same start keep those values, so none can have exactly k.', 'break leaves the inner loop.', 'Without the break the count is still right, only slower.', 'Pruning a scan once it can never become valid again.'),
    N(8, 'Counts the subarray if it has exactly k different values.', 'That is the condition the problem asks about.', 'A strict equality on the set size.', 'Nothing simpler.', 'Counting the ranges that meet a condition.'),
    N(11, 'Returns the number of good subarrays.', 'Every subarray before each break was visited.', 'A single number, possibly 0.', 'Nothing else to compute.', 'The end of a counting search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n starts, each reading up to n numbers; the set holds at most k + 1 values.' },
  run({ nums, k }, t) {
    let total = 0;
    const pic = (i: number, j: number, seen: ReadonlySet<number>, hot: number | null) => winMap(nums, i, j, new Map([...seen].map((v) => [v, 1] as const)), hot);
    t.emit('total', 2, 'total = 0: nothing counted yet.', pic(0, -1, new Set(), null), [['total', 0]]);
    for (let i = 0; i < nums.length; i++) {
      t.emit('start', 3, `Subarrays starting at index ${S(i)}.`, pic(i, i - 1, new Set(), null), [['i', i]]);
      const seen = new Set<number>();
      t.emit('set', 4, 'seen starts empty for this start.', pic(i, i - 1, seen, null), [['seen', '{}']]);
      for (let j = i; j < nums.length; j++) {
        t.emit('end', 5, `Extend to index ${S(j)}, the number ${S(nums[j])}.`, pic(i, j, seen, null), [['j', j]]);
        seen.add(nums[j] ?? 0);
        t.emit('add', 6, `seen holds ${S(seen.size)} different value(s).`, pic(i, j, seen, nums[j] ?? 0), [['seen', [...seen].join(', ')]]);
        const over = seen.size > k;
        t.emit('over', 7, over ? `${S(seen.size)} values is more than k = ${S(k)}: stop this start.` : `${S(seen.size)} value(s) is not more than k = ${S(k)}.`, pic(i, j, seen, null), [['size', seen.size]]);
        if (over) break;
        const hit = seen.size === k;
        if (hit) total++;
        t.emit('count', 8, hit ? `Exactly ${S(k)} different values: total = ${S(total)}.` : `Only ${S(seen.size)} different value(s): total stays ${S(total)}.`, pic(i, j, seen, null), [['total', total]]);
      }
    }
    t.emit('return', 11, `Every start was tried. The answer is ${S(total)}.`, pic(0, -1, new Set(), null), [['answer', total]]);
    return total;
  },
};

export const subarraysKDistinct: AlgorithmDef<NK, number> = {
  id: 'subarrays-k-distinct',
  title: 'Subarrays with K Different Integers',
  source: credit(292, 'Subarrays with K Different Integers', 279, 'subarrays-with-k-different-integers'),
  family: 'two-pointer',
  catalogueIds: ['t0292'],
  fields: [
    { name: 'nums', label: 'Numbers', hint: 'Whole numbers from 1 up to how many numbers there are, commas between. 1 to 12 of them.' },
    { name: 'k', label: 'k', hint: 'How many different values a counted subarray holds (1 up to the count of numbers).' },
  ],
  limits: '1–12 numbers, each from 1 up to the number of values; k from 1 up to the number of values. (The original allows 20,000.)',
  parse(raw) {
    const p = kList(12).parse(raw);
    if (!p.ok) return p;
    const n = p.input.nums.length;
    const bad = p.input.nums.find((x) => x > n);
    if (bad !== undefined) return err('nums', `${S(bad)} is larger than the number of values (${S(n)}).`);
    return p;
  },
  optimalName: 'At most k minus at most k − 1, with a count map',
  approaches: [kdBrute],
  listing: `function solve({ nums, k }) {
  const atMost = (g) => {
    const count = new Map();
    let left = 0, total = 0;
    for (let right = 0; right < nums.length; right++) {
      count.set(nums[right], (count.get(nums[right]) || 0) + 1);
      while (count.size > g) {
        count.set(nums[left], count.get(nums[left]) - 1);
        if (count.get(nums[left]) === 0) count.delete(nums[left]);
        left++;
      }
      total += right - left + 1;
    }
    return total;
  };
  return atMost(k) - atMost(k - 1);
}`,
  syntaxLines: [11, 13, 15, 17],
  notes: [
    fn('the numbers and k', 'counts the subarrays with exactly k different values'),
    atMostNote('number of different values'),
    N(3, 'Makes a map from each value in the window to how many times it appears.', 'The number of keys is the number of different values inside.', 'A Map grows and shrinks as numbers enter and leave.', 'A count array of size n + 1 works too, with a separate distinct counter.', 'Sliding windows that count distinct values.'),
    N(4, 'Starts an empty window and the count at 0.', 'The window [left, right] is built from nothing for this limit.', 'left is the first index inside the window.', 'Nothing simpler: two numbers plus the map describe the state.', 'Any two-pointer scan.'),
    N(5, 'Moves the right edge forward one number per pass.', 'Each subarray is counted at its right end, exactly once.', 'right runs to the last index; left only moves forward.', 'Restarting from every start (the brute force) repeats work.', 'Counting subarrays with a window.'),
    N(6, 'Counts the number that just entered.', 'The window now includes nums[right].', 'Reads the old count (0 if absent) and stores one more.', 'Updating by the one entering number keeps each step O(1).', 'The "add" half of a running window map.'),
    N(7, 'Shrinks while more than g different values are inside.', 'Such a window is not counted for this limit.', 'Each pass removes one number from the left.', 'A while, not an if: a repeated value may leave without lowering the distinct count.', 'Restoring a window rule after growing.'),
    N(8, 'Lowers the count of the number leaving on the left.', 'One copy of it is no longer inside.', 'Sets its count to the old count minus one.', 'Mirrors line 6 exactly.', 'The "remove" half of a running window map.'),
    N(9, 'Deletes the value from the map when its count reaches 0.', 'A value with no copies inside is no longer one of the different values.', 'Map.delete removes the key, so count.size drops by one.', 'Keeping zero entries would make count.size wrong.', 'Counting distinct values in a moving range.'),
    N(10, 'Moves the left edge one step to the right.', 'That is how the window loses its leftmost number.', 'The cell at the old left is now outside.', 'Nothing simpler.', 'Any two-pointer shrink step.'),
    N(12, 'Counts every valid subarray that ends at right.', 'Every shorter window ending at right has no more different values, so it qualifies too: right − left + 1 of them.', 'Adds the window length, which is that number of starts.', 'Counting only the full window would miss the shorter ones.', 'Counting "at most" subarrays by their right end.'),
    N(14, 'Returns how many subarrays have at most g different values.', 'Every right end added all of its valid starts.', 'A single number; 0 when g is 0.', 'Nothing else to compute.', 'The end of a counting window.'),
    N(16, 'Subtracts the two "at most" counts to get the exact count.', 'At most k different, minus at most k − 1 different, leaves exactly k.', 'Two calls of the same helper; atMost(0) is 0 because every window is emptied.', 'Tracking two left edges in one pass gives the same answer with more bookkeeping.', 'Any "exactly k" count where "at most k" is easy.'),
  ],
  complexity: { time: 'O(n)', space: 'O(n)', reason: 'Two window passes, each moving both edges forward at most n times; each map holds at most g + 1 values.' },
  run({ nums, k }, t) {
    const atMost = (g: number): number => {
      const count = new Map<number, number>();
      t.emit('map', 3, `Count windows with at most ${S(g)} different value(s); the map starts empty.`, winMap(nums, 0, -1, count, null), [['g', g], ['count', '{}']]);
      let left = 0;
      let total = 0;
      t.emit('init', 4, 'left = 0 and total = 0: the window is empty.', winMap(nums, 0, -1, count, null), [['left', 0], ['total', 0]]);
      for (let right = 0; right < nums.length; right++) {
        const x = nums[right] ?? 0;
        t.emit('extend', 5, `right = ${S(right)}: the window takes ${S(x)}.`, winMap(nums, left, right, count, null), [['right', right]]);
        count.set(x, (count.get(x) ?? 0) + 1);
        t.emit('add', 6, `${S(x)} now appears ${S(count.get(x))} time(s); ${S(count.size)} different value(s) inside.`, winMap(nums, left, right, count, x), [['count', showMap(count)]]);
        for (;;) {
          const over = count.size > g;
          t.emit('check', 7, over ? `${S(count.size)} different values is above ${S(g)}: shrink from the left.` : `${S(count.size)} different value(s) is within ${S(g)}.`, winMap(nums, left, right, count, null), [['distinct', count.size]]);
          if (!over) break;
          const d = nums[left] ?? 0;
          count.set(d, (count.get(d) ?? 0) - 1);
          t.emit('dec', 8, `${S(d)} leaves on the left; it now appears ${S(count.get(d))} time(s).`, winMap(nums, left, right, count, d), [['count', showMap(count)]]);
          const gone = count.get(d) === 0;
          if (gone) count.delete(d);
          t.emit('drop', 9, gone ? `${S(d)} has no copies left, so it leaves the map.` : `${S(d)} still has copies inside, so it stays.`, winMap(nums, left, right, count, gone ? null : d), [['count', showMap(count)]]);
          left++;
          t.emit('shrink', 10, `left moves to ${S(left)}.`, winMap(nums, left, right, count, null), [['left', left]]);
        }
        total += right - left + 1;
        t.emit('count', 12, `${S(right - left + 1)} subarray(s) end at ${S(right)} with at most ${S(g)} different: total = ${S(total)}.`, winMap(nums, left, right, count, null), [['total', total]]);
      }
      t.emit('ret', 14, `atMost(${S(g)}) = ${S(total)}.`, winMap(nums, 0, -1, count, null), [['total', total]]);
      return total;
    };
    const none = new Map<number, number>();
    t.emit('define', 2, 'atMost(g) counts subarrays with at most g different values.', winMap(nums, 0, -1, none, null), [['k', k]]);
    t.emit('call', 16, `First count the subarrays with at most ${S(k)} different value(s).`, winMap(nums, 0, -1, none, null), [['g', k]]);
    const a = atMost(k);
    t.emit('call', 16, `atMost(${S(k)}) = ${S(a)}. Now count those with at most ${S(k - 1)}.`, winMap(nums, 0, -1, none, null), [['g', k - 1]]);
    const b = atMost(k - 1);
    const ans = a - b;
    t.emit('return', 16, `${S(a)} − ${S(b)} = ${S(ans)} subarrays have exactly ${S(k)} different value(s).`, winMap(nums, 0, -1, none, null), [['answer', ans]]);
    return ans;
  },
  oracle({ nums, k }) {
    let total = 0;
    for (let a = 0; a < nums.length; a++) {
      for (let b = a + 1; b <= nums.length; b++) {
        if (new Set(nums.slice(a, b)).size === k) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a list of positive whole numbers and a number k, count the contiguous subarrays that contain exactly k different values.',
    inputFormat: 'A list of 1 to 12 whole numbers, each from 1 up to the length of the list, and a whole number k from 1 up to the length of the list.',
    outputFormat: 'One whole number: how many subarrays have exactly k different values.',
    intuition: 'A window can count "at most g different values": once it is valid, every shorter window with the same right end is valid too. Exactly k is then at most k minus at most k − 1.',
    bruteForce: 'From every start, extend with a set of values, counting subarrays whose set has exactly k values and stopping once it has more: O(n²).',
    optimal: 'atMost(g): slide a window with a count map, shrink while the map has more than g keys, and add the window length at each right end. Return atMost(k) − atMost(k − 1). O(n) time, O(n) memory.',
    edgeCases: ['k larger than the number of different values in the list: the answer is 0.', 'All values equal and k = 1: every subarray counts, n(n + 1) / 2.', 'A single number with k = 1: the answer is 1.'],
    mistakes: ['Trying to count "exactly k" with one window, which misses subarrays that differ by repeated values at the left edge.', 'Forgetting to delete a value from the map when its count reaches 0.', 'Adding 1 per right end instead of the window length.'],
    hints: ['Is "at most k different" easier to count with a window than "exactly k"?', 'If a window ending at right has at most k values, what about the shorter windows ending at right?'],
    interview: 'Give the identity exactly(k) = atMost(k) − atMost(k − 1), explain the window-length count per right end, and mention the one-pass variant with two left pointers.',
  },
  examples: [
    { name: 'Typical', raw: { nums: '3, 1, 3, 1, 2', k: '2' }, why: 'Seven subarrays have exactly two different values, such as [3, 1, 3, 1] and [1, 2].' },
    { name: 'All equal', raw: { nums: '2, 2, 2', k: '1' }, why: 'Every one of the 6 subarrays has one value.' },
    { name: 'k too large', raw: { nums: '1, 1, 2', k: '3' }, why: 'Only two different values exist: 0.' },
    { name: 'Single number', raw: { nums: '1', k: '1' }, why: 'The smallest case: 1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const top = Math.min(n, rand() < 0.5 ? 3 : n);
    const nums = Array.from({ length: n }, () => randInt(rand, 1, top));
    return { nums: nums.join(', '), k: S(randInt(rand, 1, Math.min(n, 4))) };
  },
};
