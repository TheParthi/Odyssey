import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAXLEN = 6;

const header = solveNote(
  'returns the alphabetically smallest rearrangement of s in which every letter differs from its mirror letter, or "-1" if none exists',
  's, an even-length word of lowercase letters',
  'A plain function; s itself is never changed (strings cannot be changed in JavaScript anyway).',
  'Arranging items in pairs so that no pair holds two of the same kind, while staying as close to sorted as possible.',
);

function isAnti(t: string): boolean {
  for (let i = 0; i < t.length; i++) if (t[i] === t[t.length - 1 - i]) return false;
  return true;
}

function firstAnti(s: string): string {
  const a = s.split('').sort();
  for (;;) {
    const t = a.join('');
    if (isAnti(t)) return t;
    let i = a.length - 2;
    while (i >= 0 && (a[i] ?? '') >= (a[i + 1] ?? '')) i--;
    if (i < 0) return '-1';
    let j = a.length - 1;
    while ((a[j] ?? '') <= (a[i] ?? '')) j--;
    const tmp = a[i] ?? '';
    a[i] = a[j] ?? '';
    a[j] = tmp;
    const tail = a.splice(i + 1).reverse();
    a.push(...tail);
  }
}

function arr(v: unknown): string {
  return Array.isArray(v) ? v.map((x) => String(x)).join('') : '';
}

export const makeStringAntiPalindrome = problem<In, string>({
  id: 'make-string-anti-palindrome',
  title: 'Make String Anti-palindrome',
  source: restCredit(556, 'Make String Anti-palindrome', [
    tufPage('make-string-anti-palindrome', 'Make String Anti-palindrome'),
    doocs(3088, 'Make String Anti-palindrome'),
    leetcode('make-string-anti-palindrome', 3088, 'Make String Anti-palindrome'),
  ]),
  family: 'string',
  catalogueIds: ['t0556'],
  fields: [{ name: 's', label: 'Word s', hint: 'Lowercase letters a–z, an even number of them: 2, 4 or 6.' }],
  limits: 'Even length from 2 to 6, lowercase letters only. (The original allows up to 10^5 letters; six keeps the brute-force search inside the step budget.)',
  parse(raw): Parsed<In> {
    const w = lower(raw['s'], 's', MAXLEN);
    if (!w.ok) return w;
    if (w.input.length % 2 !== 0) return err('s', `s must have an even length; "${w.input}" has ${String(w.input.length)} letters.`);
    return { ok: true, input: { s: w.input } };
  },
  oracle: ({ s }) => firstAnti(s),
  format: (o) => o,
  pic(v, input) {
    const n = input.s.length;
    if (Array.isArray(v['cs'])) {
      const cs = arr(v['cs']);
      const hot: number[] = [];
      if (typeof v['i'] === 'number' && v['i'] < n) hot.push(v['i']);
      if (typeof v['j'] === 'number' && v['j'] < n) hot.push(v['j'], n - 1 - v['j']);
      return textViz([
        { label: 's', text: input.s },
        { label: 'sorted', text: cs, hot },
      ]);
    }
    const out = arr(v['out']);
    const pos = typeof v['pos'] === 'number' ? v['pos'] : null;
    return textViz([
      { label: 's', text: input.s },
      { label: 'built', text: out, done: out.split('').map((_, k) => k), hot: pos !== null && pos >= n / 2 && n - 1 - pos < out.length ? [n - 1 - pos] : [] },
    ]);
  },
  brute: {
    name: 'Build letter by letter, smallest first, with backtracking',
    idea: 'Fill the positions left to right, always trying the smallest unused letter first. In the right half a letter may not equal its mirror letter. The first complete word found this way is the smallest valid one; if the search runs dry, the answer is "-1".',
    watch: ['pos', 'out', 'left', 't', 'done'],
    listing: `function solve({ s }) {
  const letters = [...new Set(s)].sort();
  const left = letters.map((c) => s.split(c).length - 1);
  const out = [];
  const found = fill(0, s.length, letters, left, out);
  if (found) {
    return out.join('');
  }
  return '-1';
}
function fill(pos, n, letters, left, out) {
  if (pos === n) return true;
  let done = false;
  for (let t = 0; t < letters.length; t++) {
    if (left[t] === 0) continue;
    if (pos >= n / 2 && letters[t] === out[n - 1 - pos]) continue;
    left[t]--;
    out.push(letters[t]);
    done = fill(pos + 1, n, letters, left, out);
    if (done) return true;
    out.pop();
    left[t]++;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Lists the different letters of s in alphabetical order.', 'Trying letters in this order makes the first finished word the smallest one.', 'A Set drops repeats; sort puts single letters in a–z order.', 'Looping over all 26 letters would add many useless tries.', 'Searching candidates in lexicographic order.'),
      N(3, 'Counts how many copies of each letter are left to place.', 'The word must use exactly the letters of s, no more, no fewer.', 'Splitting s on a letter gives one more piece than the letter has copies.', 'A counting loop or a map would give the same counts.', 'Turning a word into a multiset of letters.'),
      N(4, 'Starts the word being built, out, empty.', 'Letters are added at the end and removed when a choice fails.', 'An array used as a stack of chosen letters.', 'Building strings with + would create a new string each time.', 'The partial answer of a backtracking search.'),
      N(5, 'Runs the search from position 0.', 'fill reports whether a full valid word was built into out.', 'The result is stored first, so the next check does not run the search twice.', 'Calling fill inside the if would also work outside a trace.', 'Starting a recursive search.'),
      N(6, 'Checks whether the search found a word.', 'If it did, out holds the smallest anti-palindrome.', 'found is true or false.', 'Checking out.length === s.length says the same.', 'Reading the result of a search.'),
      N(7, 'Returns the built word as a string.', 'out is an array of letters; the answer is text.', 'join with an empty separator glues the letters.', 'A loop with + does the same, more slowly.', 'Turning a letter array into a string.'),
      N(9, 'Returns "-1": no arrangement works.', 'The search tried every arrangement in order and none passed.', 'The text "-1", as the original problem asks.', 'Returning an empty string would be ambiguous.', 'The "impossible" answer of a search.'),
      N(11, 'Enters fill for position pos.', 'Each call chooses the letter at one position.', 'n, letters, left and out are shared by all calls.', 'An explicit stack would avoid recursion with more bookkeeping.', 'One level of a backtracking search.'),
      N(12, 'Succeeds when every position is filled.', 'All the mirror checks passed on the way, so out is valid.', 'pos === n means n letters were placed.', 'Re-checking the whole word here is not needed.', 'The base case of a backtracking search.'),
      N(13, 'Starts done, the result of the deeper call, as false.', 'It holds whether the rest of the word could be completed.', 'A plain boolean.', 'Testing the call inside if would run it twice while tracing.', 'Storing a recursive result before testing it.'),
      N(14, 'Tries each letter t for this position, smallest first.', 'The first letter that leads to a full word gives the smallest answer.', 't runs over the distinct letters in a–z order.', 'Trying all 26 letters with zero counts is slower.', 'The choice loop of a backtracking search.'),
      N(15, 'Skips a letter with no copies left.', 'The word may only use the letters of s.', 'continue moves to the next letter.', 'Removing used-up letters from the list is more work to undo.', 'Respecting a multiset of items.'),
      N(16, 'Skips a letter equal to its mirror letter in the right half.', 'Position pos mirrors position n - 1 - pos, which is already filled.', 'Only from the middle on is the mirror known.', 'Checking the whole word at the end would waste far more tries.', 'Pruning a search as early as possible.'),
      N(17, 'Uses up one copy of letter t.', 'It is now placed and cannot be used again.', 'The count goes down by one.', 'Copying the counts per call would avoid the undo but costs memory.', 'Making a choice in backtracking.'),
      N(18, 'Places letter t at position pos.', 'The word grows by one letter.', 'push adds it at the end.', 'Writing into a fixed-size array by index works too.', 'Making a choice in backtracking.'),
      N(19, 'Tries to complete the rest of the word.', 'This letter is only right if the rest can be filled too.', 'A recursive call for the next position.', 'An iterative stack would do the same.', 'Going one level deeper.'),
      N(20, 'Stops at the first complete word.', 'Letters were tried smallest first, so this word is the smallest valid one.', 'Returns true up through every level.', 'Collecting all words and taking the smallest is far slower.', 'Stopping a search at its first success.'),
      N(21, 'Removes letter t again.', 'It led nowhere, so the next letter is tried in its place.', 'pop removes the last letter.', 'Overwriting the position would also work with an index.', 'Undoing a choice in backtracking.'),
      N(22, 'Gives the copy of letter t back.', 'Undoing the count keeps the counts right for other tries.', 'The count goes up by one.', 'Forgetting the undo would lose letters.', 'Undoing a choice in backtracking.'),
      N(24, 'Reports that no letter works at this position.', 'The caller must change an earlier choice.', 'Returns false to the caller one level up.', 'Throwing an exception would be an odd signal.', 'The dead end of a backtracking search.'),
    ],
    complexity: { time: 'O(n! · n)', space: 'O(n)', reason: 'In the worst case the search walks through every arrangement of the letters; the recursion depth and the word take O(n).' },
  },
  optimal: {
    name: 'Sort, then repair the middle',
    idea: 'The sorted word is the smallest arrangement. Its outer pairs pair small letters with big ones, so a clash can only sit at the middle, where the right half starts with the same letter that ends the left half. Swap those right-half letters with the first bigger letters after them; if the bigger letters run out, no answer exists.',
    watch: ['cs', 'n', 'm', 'i', 'j'],
    listing: `function solve({ s }) {
  const cs = s.split('').sort();
  const n = cs.length;
  const m = n / 2;
  let i = m;
  let j = m;
  if (cs[m] === cs[m - 1]) {
    while (i < n && cs[i] === cs[i - 1]) {
      i++;
    }
    while (j < n && cs[j] === cs[n - 1 - j]) {
      if (i >= n) {
        return '-1';
      }
      [cs[i], cs[j]] = [cs[j], cs[i]];
      i++;
      j++;
    }
  }
  return cs.join('');
}`,
    notes: [
      header,
      N(2, 'Sorts the letters of s into cs.', 'The sorted word is the smallest arrangement there is; the answer stays as close to it as it can.', 'split makes an array of letters; the default sort orders single letters a–z.', 'Counting sort over 26 letters gives O(n) instead of O(n log n).', 'Starting a "smallest arrangement" problem from the sorted order.'),
      N(3, 'Stores the length n.', 'It is used for the mirror index n - 1 - j and the loop limits.', 'cs.length, always even.', 'Reading s.length everywhere works the same.', 'Naming a value used several times.'),
      N(4, 'Finds m, the first index of the right half.', 'In sorted order only the pair around the middle can hold equal letters first.', 'n / 2 is a whole number because n is even.', 'Math.floor is not needed for an even n.', 'Splitting a word into mirrored halves.'),
      N(5, 'Starts i at the middle.', 'i will search for the first letter that differs from the clashing one.', 'It starts at m and moves right.', 'Searching with indexOf for a bigger letter needs the same scan.', 'A second pointer that hunts for replacements.'),
      N(6, 'Starts j at the middle.', 'j walks the right-half positions that clash with their mirror.', 'It starts at m and moves right.', 'One pointer cannot do both jobs, since they move at different speeds.', 'A pointer over positions that need fixing.'),
      N(7, 'Checks whether the two middle letters are equal.', 'If they differ, every pair in the sorted word differs and the sorted word is the answer.', 'cs[m - 1] and cs[m] mirror each other.', 'Checking every pair would find the same thing in more steps.', 'Spotting the only place a sorted word can fail.'),
      N(8, 'Moves i past every copy of the clashing letter.', 'The replacement must be a different, bigger letter.', 'i stops at the first letter that differs from the one before it, or at n.', 'A while with a separate variable for the clashing letter reads the same.', 'Skipping a block of equal values.'),
      N(9, 'Steps i one place right.', 'This letter is still a copy of the clashing one.', 'i grows by one, to the next letter.', 'Jumping by the letter count would need the counts first.', 'Advancing a scanning pointer.'),
      N(11, 'Keeps fixing while position j equals its mirror letter.', 'Each such position needs a different letter.', 'The mirror of j is n - 1 - j; the loop ends at the first pair that already differs.', 'Fixing every right-half position would make the word bigger than needed.', 'Repairing only what is broken.'),
      N(12, 'Checks whether bigger letters have run out.', 'Without a replacement, one letter fills more than half the word and no answer exists.', 'i >= n means no unused bigger letter is left.', 'Counting the commonest letter first and comparing with n / 2 gives the same verdict.', 'Detecting the impossible case.'),
      N(13, 'Returns "-1": no anti-palindrome exists.', 'Some letter appears more than n / 2 times, so two copies must face each other.', 'The text "-1", as the original asks.', 'Returning an empty string would be ambiguous.', 'Reporting impossibility.'),
      N(15, 'Swaps the clashing letter at j with the bigger letter at i.', 'Taking the smallest bigger letter keeps the word as small as possible.', 'A destructuring assignment swaps two cells.', 'A temporary variable does the same in three lines.', 'Repairing a position with the least change.'),
      N(16, 'Moves i to the next replacement letter.', 'The letter at i has just been used for j.', 'i grows by one; it moves over the right half in sorted order.', 'Searching again from m would reuse letters already swapped in.', 'Advancing the supply pointer.'),
      N(17, 'Moves j to the next position to check.', 'Position j now holds a letter different from its mirror.', 'j grows by one, to the next right-half spot.', 'Going back to recheck j is not needed.', 'Advancing the repair pointer.'),
      N(20, 'Returns the repaired word as a string.', 'Every pair now holds two different letters and the word stays as small as possible.', 'join glues the letters together.', 'Building a string with + in a loop is slower.', 'Turning a letter array into a string.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the letters dominates; i and j each move right at most n / 2 times. The letter array takes O(n) memory.' },
  },
  teaching: {
    statement: 'A word of even length is an anti-palindrome when every letter differs from the letter in the mirrored position (first vs last, second vs second-to-last, and so on). You may rearrange the letters of s in any way. Return the alphabetically smallest arrangement that is an anti-palindrome, or the text "-1" if there is none.',
    inputFormat: 's: lowercase letters a–z, with an even length.',
    outputFormat: 'The smallest anti-palindrome made from the letters of s, or the text "-1" when no arrangement works.',
    intuition: 'Start from the sorted word, the smallest arrangement. Its pairs match small letters with large ones, so a clash can only happen where the two halves meet: the letter that ends the left half also starts the right half. Fix those right-half spots one by one with the next bigger letters, which changes the word as little as possible.',
    bruteForce: 'Fill positions left to right, smallest letter first, rejecting a letter that equals its mirror; backtrack on a dead end. The first full word found is the answer. Exponential in the worst case.',
    optimal: 'Sort; if the two middle letters differ, done. Otherwise skip i past the copies of that letter and swap each clashing right-half position j with cs[i], moving both pointers. If i runs off the end, return "-1". O(n log n).',
    edgeCases: ['Length 2 with two equal letters ("zz"): impossible, "-1".', 'A letter used more than n / 2 times: always "-1".', 'A letter used exactly n / 2 times: possible, e.g. one half all that letter.', 'Already sorted and valid: the sorted word itself.'],
    mistakes: ['Returning -1 as a number or an empty string instead of the text "-1".', 'Swapping with the largest letter instead of the smallest bigger one, which gives a valid but not the smallest word.', 'Checking only the middle pair and forgetting that later pairs may clash after the first one is fixed.'],
    hints: ['In the sorted word, which pair is the only one that can hold two equal letters?', 'When must the answer be "-1"? Think about the most common letter.'],
    interview: 'Clarify that any rearrangement is allowed and that the impossible answer is the text "-1". Note the feasibility rule (no letter more than n / 2 times), then the sort-and-repair; mention counting sort for O(n).',
  },
  examples: [
    { name: 'Middle clash repaired', raw: { s: 'cbacab' }, why: 'Sorted it is aabbcc, whose middle pair is b/b; swapping in the next bigger letter gives aabcbc.' },
    { name: 'Already fine', raw: { s: 'dcba' }, why: 'Sorted, abcd already pairs a with d and b with c, so the sorted word is the answer.' },
    { name: 'Impossible', raw: { s: 'qqpqqq' }, why: 'q appears five times in six letters, so two q\'s must face each other: "-1".' },
    { name: 'Two equal letters', raw: { s: 'zz' }, why: 'The smallest length: the only pair holds equal letters, so "-1".' },
    { name: 'Two repairs in a row', raw: { s: 'qrqprq' }, why: 'Sorted pqqqrr clashes at the middle twice: the first swap gives pqqrqr, which still pairs q with q, so a second swap gives pqqrrq.' },
  ],
  generate(rand) {
    const half = randInt(rand, 1, MAXLEN / 2);
    return { s: randWord(rand, half * 2, rand() < 0.5 ? 'ab' : 'abcd') };
  },
});
