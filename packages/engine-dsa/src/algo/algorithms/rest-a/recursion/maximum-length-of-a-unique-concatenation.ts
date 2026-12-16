import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly arr: string[];
}

const header = solveNote(
  'returns the longest length of a concatenation of some of the strings, kept in order, with no letter repeated',
  'arr',
  'A plain function is enough; the strings are only read.',
  'Choosing a subset of items whose resources must not collide, maximising the total size.',
);

export const maximumLengthOfAUniqueConcatenation = problem<In, number>({
  id: 'maximum-length-of-a-unique-concatenation',
  title: 'Maximum Length of a Unique Concatenation',
  source: restCredit(1237, 'Maximum Length of a Unique Concatenation', [
    tufPage('maximum-length-of-a-unique-concatenation', 'Maximum Length of a Unique Concatenation'),
  ]),
  family: 'recursion',
  catalogueIds: ['t1237'],
  fields: [{ name: 'arr', label: 'Strings', hint: 'Lowercase strings separated by spaces or commas. 1 to 6 of them, each 1 to 6 letters.' }],
  limits: '1–6 strings, each 1–6 lowercase letters. (The original allows up to 16 strings of up to 26 letters; six keep every subset of the brute force on screen.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['arr'], 'arr', { min: 1, max: 6, maxLen: 6 });
    if (!w.ok) return w;
    return { ok: true, input: { arr: w.input } };
  },
  oracle({ arr }) {
    let pool: string[] = [''];
    for (const word of arr) {
      const grown: string[] = [];
      for (const base of pool) {
        const joined = base + word;
        if (new Set(joined).size === joined.length) grown.push(joined);
      }
      pool = pool.concat(grown);
    }
    return Math.max(...pool.map((s) => s.length));
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const s = typeof v['s'] === 'string' ? v['s'] : '';
    const rows = input.arr.map((w, k) => ({
      label: (mask >> k) & 1 ? `${S(k)} taken` : S(k),
      text: w,
      hot: (mask >> k) & 1 ? [...w].map((_, c): number => c) : [],
    }));
    rows.push({ label: 'joined', text: s, hot: [] });
    return textViz(rows, 'strings; taken ones form the joined string');
  },
  brute: {
    name: 'Try every subset of strings',
    idea: 'Each subset of the strings, kept in order, is one candidate. Encode the subset as a bitmask, glue the chosen strings together and keep the longest result whose letters are all different. There are 2^n subsets.',
    watch: ['mask', 'i', 's', 'best'],
    listing: `function solve({ arr }) {
  let best = 0;
  for (let mask = 0; mask < (1 << arr.length); mask++) {
    let s = '';
    for (let i = 0; i < arr.length; i++) {
      if ((mask >> i) & 1) {
        s += arr[i];
      }
    }
    if (new Set(s).size === s.length && s.length > best) {
      best = s.length;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the length of the empty choice.', 'Taking no strings is always allowed and has length 0.', 'Any valid non-empty choice is longer and replaces it.', 'Starting at -1 would need a special case for "nothing fits".', 'A running maximum with a safe start.'),
      N(3, 'Tries each subset of the strings, encoded as mask.', 'Bit i of mask says whether string i is taken; 2^n masks cover every subset.', 'mask counts from 0 to 2^n - 1.', 'Recursion over take / skip enumerates the same subsets.', 'Enumerating all subsets with a bitmask.'),
      N(4, 'Starts the joined string for this subset as empty.', 'Each subset is glued together from scratch.', 'An empty string.', 'Reusing the previous subset\'s string would mix two candidates.', 'Building one candidate in an exhaustive search.'),
      N(5, 'Walks over the strings in their original order.', 'The concatenation must keep the given order.', 'i runs over 0 … n - 1.', 'Order does not change uniqueness, but keeping it matches the statement.', 'Reading the members of a bitmask subset.'),
      N(6, 'Checks whether string i is in this subset.', 'Only chosen strings are glued on.', 'Shifts mask right by i and keeps the lowest bit.', 'mask & (1 << i) tests the same bit.', 'Testing membership in a bitmask.'),
      N(7, 'Appends string i to the joined string.', 'The candidate is the chosen strings glued together.', 'String += concatenates.', 'Collecting pieces in an array and joining once is the same.', 'Assembling a candidate.'),
      N(10, 'Checks that no letter repeats and the length beats the best.', 'A repeated letter disqualifies the candidate; only a longer one improves the answer.', 'A Set of the letters is as long as s exactly when all letters differ.', 'Counting letters in a 26-slot array is the faster check.', 'Validating a candidate and comparing it in one test.'),
      N(11, 'Records the new best length.', 'This subset is valid and longer than any before.', 'A plain assignment of s.length.', 'Storing s too would let the string itself be shown.', 'Updating a running maximum.'),
      N(14, 'Returns the longest valid length.', 'Every subset has been tried.', 'best holds the maximum.', 'Returning the string answers a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(2^n · L)', space: 'O(L)', reason: 'There are 2^n subsets; gluing and checking each costs up to the total length L of all strings.' },
  },
  optimal: {
    name: 'Bitmask backtracking: take or skip each usable string',
    idea: 'Turn each string into a 26-bit letter mask, dropping strings that repeat a letter themselves. Then recurse over the strings, choosing skip or take; take is allowed only when the string\'s mask does not overlap the letters used so far. Clashing branches are cut early.',
    watch: ['w', 'm', 'ok', 'ch', 'bit', 'masks', 'lens', 'i', 'used', 'len', 'best'],
    listing: `function solve({ arr }) {
  const masks = [];
  const lens = [];
  for (const w of arr) {
    let m = 0;
    let ok = true;
    for (const ch of w) {
      const bit = 1 << (ch.charCodeAt(0) - 97);
      if ((m & bit) !== 0) {
        ok = false;
      }
      m = m | bit;
    }
    if (ok) {
      masks.push(m);
      lens.push(w.length);
    }
  }
  function dfs(i, used, len) {
    if (i === masks.length) {
      return len;
    }
    let best = dfs(i + 1, used, len);
    if ((used & masks[i]) === 0) {
      best = Math.max(best, dfs(i + 1, used | masks[i], len + lens[i]));
    }
    return best;
  }
  return dfs(0, 0, 0);
}`,
    notes: [
      header,
      N(2, 'Creates masks, the letter set of each usable string.', 'Overlap tests become one AND instead of a letter-by-letter check.', 'An empty array filled in the loop below.', 'Sets of letters work too but are slower to compare.', 'Precomputing a compact signature per item.'),
      N(3, 'Creates lens, the length of each usable string.', 'The recursion adds lengths without counting bits.', 'lens[k] belongs to masks[k].', 'Counting the bits of a mask would give the same number.', 'Storing a value beside its signature.'),
      N(4, 'Takes each string w in turn.', 'Every string needs its letter set checked and stored.', 'for...of keeps the original order.', 'A map() would hide the steps.', 'A preprocessing pass.'),
      N(5, 'Starts the letter mask for w at 0.', 'Letters are switched on one by one.', '0 has every bit off.', 'Starting elsewhere would invent letters.', 'Building a bitmask from scratch.'),
      N(6, 'Assumes w has no repeated letter until shown otherwise.', 'A string that repeats a letter can never be part of a valid answer.', 'A flag set to true before the scan.', 'Comparing Set size with length is the other common check.', 'A validity flag that one scan may clear.'),
      N(7, 'Walks over each letter ch of w.', 'Every letter must be recorded and checked.', 'for...of gives the characters.', 'Stopping at the first repeat would need a break.', 'Folding a string into a letter set.'),
      N(8, 'Computes the bit for this letter.', 'Bit 0 is a, bit 1 is b, up to bit 25 for z.', 'charCodeAt(0) - 97 is the letter\'s position; 1 << it is the bit.', 'A lookup table of 26 bits gives the same values.', 'Encoding a small alphabet as bits.'),
      N(9, 'Checks whether this letter was already seen in w.', 'A repeat inside one string makes it unusable.', 'AND with the mask so far is non-zero when the bit is set.', 'An includes() check on the earlier letters is slower.', 'Detecting a duplicate with a bitmask.'),
      N(10, 'Marks w as unusable.', 'It repeats a letter, so taking it always breaks the rule.', 'Clears the flag; it is never set back.', 'Returning early from a helper would need another function.', 'Clearing a validity flag.'),
      N(12, 'Switches on this letter\'s bit.', 'The mask must contain every letter of w.', 'OR sets the bit; a repeat leaves it as it was.', 'Adding the bit would corrupt the mask on a repeat.', 'Building a set of letters as bits.'),
      N(14, 'Checks whether w is usable.', 'Only strings with all-different letters are worth keeping.', 'Reads the flag set by the scan.', 'Keeping all strings and checking later would repeat the work.', 'Filtering items before a search.'),
      N(15, 'Stores the letter mask of w.', 'The recursion compares masks only.', 'push keeps masks and lens aligned.', 'A Map keyed by string would merge duplicate strings.', 'Saving a precomputed signature.'),
      N(16, 'Stores the length of w.', 'Taking w adds this many letters to the answer.', 'push to lens at the same index as the mask.', 'Counting bits later would give the same length.', 'Saving a value beside its signature.'),
      N(19, 'Defines dfs: the best length from string i onward, given letters used.', 'Each call decides one string: skip it or take it.', 'i is the next usable string, used is a letter mask, len the length so far.', 'An iterative stack would do the same with more bookkeeping.', 'Take-or-skip backtracking over items.'),
      N(20, 'Checks whether every usable string has been decided.', 'With no strings left, the current length is final.', 'i reaches masks.length.', 'Checking before each call instead would duplicate the test.', 'The base case of a take-or-skip recursion.'),
      N(21, 'Returns the length built along this path.', 'This complete choice is one candidate answer.', 'Returns len unchanged.', 'Updating a shared best here instead is the other common style.', 'Returning a leaf value up the recursion.'),
      N(23, 'Tries skipping string i.', 'Skipping is always allowed and may leave room for better strings.', 'Recurses to i + 1 with the same used and len.', 'Trying take first gives the same result.', 'The skip branch of backtracking.'),
      N(24, 'Checks whether string i shares no letter with those used.', 'Taking it is only allowed when no letter would repeat.', 'AND of the masks is 0 exactly when they share no letter.', 'Concatenating and re-checking the string would cost far more.', 'Pruning a branch that would break the rule.'),
      N(25, 'Tries taking string i and keeps the better of both choices.', 'Taking may give a longer total.', 'Recurses with the letters added and the length increased.', 'Memoising on (i, used) is possible but rarely needed at this size.', 'The take branch of backtracking.'),
      N(27, 'Returns the better of skip and take for this call.', 'The caller needs the best length reachable from here.', 'best holds the larger result.', 'Returning both would push the choice to the caller.', 'Combining branch results in a recursion.'),
      N(29, 'Starts the search at the first string with no letters used.', 'The answer is the best from the very beginning.', 'dfs(0, 0, 0) and returns its value.', 'Starting from the last string works by symmetry.', 'Kicking off a recursive search.'),
    ],
    complexity: { time: 'O(2^n)', space: 'O(n)', reason: 'In the worst case every string can be taken or skipped, giving 2^n leaves; pruning cuts clashing branches. The recursion depth is n.' },
  },
  teaching: {
    statement: 'You have a list of lowercase strings. Pick any of them (keeping their order) and join them into one string. The joined string must not contain any letter twice. Return the greatest length such a joined string can have; picking nothing gives 0.',
    inputFormat: 'arr: a list of lowercase strings.',
    outputFormat: 'One number: the longest possible joined length with all letters different.',
    intuition: 'Only which letters each string uses matters. A string that repeats a letter on its own is useless. The rest become 26-bit masks, and two choices clash when their masks AND to something non-zero, so a take-or-skip search can prune clashes at once.',
    bruteForce: 'Try all 2^n subsets, join them and test the letters with a Set: O(2^n · L).',
    optimal: 'Precompute letter masks, drop self-repeating strings, then backtrack take / skip with an AND test for clashes: O(2^n) in the worst case, usually far less, with O(n) recursion depth.',
    edgeCases: ['A single string with all-different letters: its own length.', 'A single string that repeats a letter: the answer is 0.', 'Single-letter strings: each distinct letter adds 1.', 'Every string clashes with every other: the longest single usable string wins.'],
    mistakes: ['Forgetting that a string can repeat a letter by itself, so its mask hides the repeat.', 'Adding letter bits instead of OR-ing them.', 'Thinking a greedy pick of the longest strings first is always best.'],
    hints: ['Does a string like "aa" ever help?', 'How can you tell in one step whether two strings share a letter?'],
    interview: 'State that this is a subset search with a compatibility rule, start from the 2^n brute force, then encode letters as bitmasks so each compatibility test is one AND, and prune clashing branches. Mention that with at most 26 letters the useful depth is small in practice.',
  },
  examples: [
    { name: 'A string with a repeat is dropped', raw: { arr: 'ab, cdc, ce, fgh' }, why: 'cdc repeats c, so it is never usable; the best mix of the others has to be found.' },
    { name: 'Single string', raw: { arr: 'dog' }, why: 'The smallest list: taking the one string gives 3.' },
    { name: 'Single letters', raw: { arr: 'a, b, a' }, why: 'Single-letter strings; the two a strings clash, so the answer is 2.' },
    { name: 'Nothing usable', raw: { arr: 'aa' }, why: 'The only string repeats a letter, so the answer is 0.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.6 ? 4 : 6);
    const letters = rand() < 0.5 ? 'abcdefgh' : 'abcdefghijklmnopqrst';
    const arr = Array.from({ length: n }, (): string => randWord(rand, randInt(rand, 1, rand() < 0.7 ? 3 : 6), letters));
    return { arr: arr.join(', ') };
  },
});
