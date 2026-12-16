import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly first: string;
  readonly second: string;
}

const MAX_LEN = 8;

const header = solveNote(
  'counts the matching substring pairs of first and second whose value j - x is the smallest possible',
  'first and second, two lowercase words',
  'A plain function fits: two words go in and one count comes out.',
  'Matching pieces of two texts where the position of the match matters, such as aligning two logs.',
);

const range = (from: unknown, len: unknown, size: number): number[] => {
  if (typeof from !== 'number' || from >= size) return [];
  const n = typeof len === 'number' ? len : 0;
  const out: number[] = [];
  for (let k = from; k <= from + n && k < size; k++) out.push(k);
  return out;
};

export const countPairsOfEqualSubstringsWithMinimumDifference = problem<In, number>({
  id: 'count-pairs-of-equal-substrings-with-minimum-difference',
  title: 'Count Pairs of Equal Substrings with Minimum Difference',
  source: restCredit(517, 'Count Pairs of Equal Substrings with Minimum Difference', [
    tufPage('count-pairs-of-equal-substrings-with-minimum-difference', 'Count Pairs of Equal Substrings with Minimum Difference'),
    doocs(1794, 'Count Pairs of Equal Substrings With Minimum Difference'),
    leetcode('count-pairs-of-equal-substrings-with-minimum-difference', 1794, 'Count Pairs of Equal Substrings With Minimum Difference'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0517'],
  fields: [
    { name: 'first', label: 'First word', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` },
    { name: 'second', label: 'Second word', hint: `Lowercase letters a–z only, 1 to ${S(MAX_LEN)} of them.` },
  ],
  limits: `Two words of 1–${S(MAX_LEN)} lowercase letters each. (The original allows 200,000 letters in each; eight keep every matching pair visible.)`,
  parse(raw): Parsed<In> {
    const a = lower(raw['first'], 'first', MAX_LEN);
    if (!a.ok) return a;
    const b = lower(raw['second'], 'second', MAX_LEN);
    if (!b.ok) return b;
    return { ok: true, input: { first: a.input, second: b.input } };
  },
  oracle({ first, second }) {
    const diffs: number[] = [];
    for (let i = 0; i < first.length; i++) {
      for (let j = i; j < first.length; j++) {
        for (let x = 0; x < second.length; x++) {
          for (let y = x; y < second.length; y++) {
            if (first.slice(i, j + 1) === second.slice(x, y + 1)) diffs.push(j - x);
          }
        }
      }
    }
    if (diffs.length === 0) return 0;
    const low = Math.min(...diffs);
    return diffs.filter((d) => d === low).length;
  },
  format: (o) => S(o),
  pic(v, input) {
    const firstAt = v['firstAt'] instanceof Map ? (v['firstAt'] as Map<string, number>) : null;
    const lastAt = v['lastAt'] instanceof Map ? (v['lastAt'] as Map<string, number>) : null;
    const ch = typeof v['ch'] === 'string' ? v['ch'] : null;
    const hotA = ch !== null && firstAt !== null ? [firstAt.get(ch) ?? -1] : lastAt === null ? range(v['i'], 0, input.first.length) : [];
    const hotB = ch !== null && lastAt !== null && lastAt.has(ch) ? [lastAt.get(ch) ?? -1] : lastAt !== null ? range(v['x'], 0, input.second.length) : [];
    return textViz(
      [
        { label: 'first', text: input.first, hot: hotA },
        { label: 'second', text: input.second, hot: hotB },
      ],
      'lit letters: the first-word position and the second-word position being paired',
    );
  },
  brute: {
    name: 'Grow every matching pair of substrings',
    idea: 'For every start i in first and every start x in second, extend a common length len while the letters keep matching. Each step of the extension is one pair of equal substrings, ending at j = i + len in first, so its value is j - x. Keep the smallest value and how many pairs reach it.',
    watch: ['i', 'x', 'len', 'diff', 'best', 'count'],
    pic(v, input) {
      const len = typeof v['len'] === 'number' ? v['len'] : 0;
      const hasDiff = typeof v['diff'] === 'number';
      const span = hasDiff ? len : -1;
      return textViz(
        [
          { label: 'first', text: input.first, hot: span < 0 ? range(v['i'], 0, input.first.length) : range(v['i'], span, input.first.length) },
          { label: 'second', text: input.second, hot: span < 0 ? range(v['x'], 0, input.second.length) : range(v['x'], span, input.second.length) },
        ],
        'lit letters: the two equal substrings being compared',
      );
    },
    listing: `function solve({ first, second }) {
  let best = Infinity;
  let count = 0;
  for (let i = 0; i < first.length; i++) {
    for (let x = 0; x < second.length; x++) {
      let len = 0;
      while (i + len < first.length && x + len < second.length && first[i + len] === second[x + len]) {
        const diff = i + len - x;
        if (diff < best) {
          best = diff;
          count = 1;
        } else if (diff === best) {
          count++;
        }
        len++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the smallest value seen at Infinity.', 'Any real pair\'s value j - x is smaller, so the first pair found replaces it.', 'Infinity compares larger than every number.', 'A large constant such as 1e9 works too, but Infinity cannot be too small by mistake.', 'Running minimum with a sentinel start value.'),
      N(3, 'Starts the number of pairs reaching that minimum at 0.', 'If the words share no letter, no pair exists and the answer stays 0.', 'count is reset to 1 whenever a new smaller value appears.', 'Collecting all values and counting at the end needs more memory.', 'Counting how often the current best is reached.'),
      N(4, 'Picks the start i of the substring in first.', 'Every position of first can start an equal pair.', 'i runs over every index of first.', 'Looping over end positions first is equivalent but harder to follow.', 'Outer loop of an all-pairs search over two texts.'),
      N(5, 'Picks the start x of the substring in second.', 'Every position of second can start the matching substring.', 'x runs over every index of second.', 'Swapping the two loops gives the same pairs in another order.', 'Pairing every start in one text with every start in the other.'),
      N(6, 'Starts the common length at 0, meaning one letter so far.', 'The pair is first[i..i + len] against second[x..x + len].', 'len counts the extra letters past the start.', 'Counting the length from 1 shifts every index by one.', 'Growing a common prefix of two suffixes.'),
      N(7, 'Keeps going while both words have letters left and the next letters match.', 'Equal substrings starting at i and x are exactly the prefixes of the matching run.', 'Both bounds are checked first so the letter comparison never reads past an end.', 'Comparing slices for every length would redo the earlier letters.', 'Extending a match letter by letter.'),
      N(8, 'Works out j - x for this pair, where j = i + len ends the substring in first.', 'The problem ranks pairs by j - x.', 'Plain arithmetic on the three indices.', 'Storing j separately is the same thing with one more name.', 'Scoring a candidate before judging it.'),
      N(9, 'Checks whether this pair beats the smallest value so far.', 'A strictly smaller value starts a new count.', 'One comparison with best.', 'Math.min would update best but lose the count reset.', 'Running minimum that also counts ties.'),
      N(10, 'Records the new smallest value.', 'This pair is now the best seen.', 'A plain assignment.', 'Storing the pair\'s indices too would allow listing the winners.', 'Updating a running minimum.'),
      N(11, 'Restarts the count at 1 for this new minimum.', 'Pairs counted for the old, larger value no longer matter.', 'count becomes exactly 1: this pair.', 'Setting it to 0 and adding 1 later does the same in two steps.', 'Resetting a tie counter when the best improves.'),
      N(12, 'Handles a pair that ties the current minimum.', 'Every pair with the smallest value is counted.', 'Taken only when diff is not smaller but equal to best.', 'A separate if after the first would also fire right after an update, counting the pair twice.', 'Counting ties of a running minimum.'),
      N(13, 'Counts one more pair at the minimum.', 'Another quadruple reaches the same smallest j - x.', 'count grows by one.', 'Nothing simpler records a tie.', 'Counting ties of a running best.'),
      N(15, 'Makes the common substrings one letter longer.', 'The next pair to test is one letter longer at both ends.', 'len grows by one; the while condition checks the new letters.', 'Restarting from scratch for each length would repeat comparisons.', 'Advancing a match pointer.'),
      N(19, 'Returns how many pairs reach the smallest j - x.', 'Every equal pair has been scored.', 'count is 0 when the words share no letter.', 'Returning best too would show the minimum itself.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n · m · min(n, m))', space: 'O(1)', reason: 'Every start in first is paired with every start in second, and each match can extend up to the shorter word\'s length; only a few counters are kept.' },
  },
  optimal: {
    name: 'Single letters only: first place in first, last place in second',
    idea: 'A longer equal pair is never best: its last letters alone form an equal pair with a smaller j - x. So only single letters matter, and for letter c the smallest i - x comes from the first place of c in first and the last place of c in second. Compare those values across letters and count the ties.',
    watch: ['firstAt', 'i', 'lastAt', 'x', 'best', 'count', 'ch', 'diff'],
    listing: `function solve({ first, second }) {
  const firstAt = new Map();
  for (let i = first.length - 1; i >= 0; i--) {
    firstAt.set(first[i], i);
  }
  const lastAt = new Map();
  for (let x = 0; x < second.length; x++) {
    lastAt.set(second[x], x);
  }
  let best = Infinity;
  let count = 0;
  for (const [ch, i] of firstAt) {
    if (!lastAt.has(ch)) {
      continue;
    }
    const diff = i - lastAt.get(ch);
    if (diff < best) {
      best = diff;
      count = 1;
    } else if (diff === best) {
      count++;
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map from each letter to its first position in first.', 'The smallest j for a letter is where it first appears.', 'A Map keyed by the letter, holding one index.', 'An array of 26 slots filled with -1 works equally well.', 'Remembering the first occurrence of each key.'),
      N(3, 'Walks first from right to left.', 'Going backwards, the last write for a letter is its leftmost position.', 'i runs from the last index down to 0.', 'Walking forwards with "set only if missing" gives the same map.', 'Finding first occurrences by overwriting from the end.'),
      N(4, 'Records i as the position of letter first[i].', 'A later (more leftward) write replaces any earlier one.', 'set overwrites the value for an existing key.', 'Checking has before set avoids the overwrite but needs the forward order.', 'Building a position index in one pass.'),
      N(6, 'Creates the map from each letter to its last position in second.', 'The largest x for a letter makes j - x smallest.', 'A Map keyed by the letter, holding one index.', 'A 26-slot array works equally well.', 'Remembering the last occurrence of each key.'),
      N(7, 'Walks second from left to right.', 'Going forwards, the last write for a letter is its rightmost position.', 'x runs from 0 to the last index.', 'Walking backwards with "set only if missing" gives the same map.', 'Finding last occurrences by overwriting.'),
      N(8, 'Records x as the position of letter second[x].', 'Later positions replace earlier ones, leaving the last.', 'set overwrites the value for an existing key.', 'Keeping all positions would be needed only to list every pair.', 'Building a position index in one pass.'),
      N(10, 'Starts the smallest value seen at Infinity.', 'The first letter shared by both words replaces it.', 'Infinity compares larger than every number.', 'A large constant also works but could be too small by mistake.', 'Running minimum with a sentinel.'),
      N(11, 'Starts the tie count at 0.', 'If no letter is shared, the answer stays 0.', 'count restarts at 1 whenever best improves.', 'Counting after a second pass also works.', 'Counting how often the best is reached.'),
      N(12, 'Takes each letter ch of first together with its first position i.', 'Each letter gives at most one candidate: its best single-letter pair.', 'for...of over a Map yields [key, value] pairs, destructured here.', 'Looping over all 26 letters would need checks for letters absent from first.', 'Iterating a map\'s entries.'),
      N(13, 'Checks whether ch is missing from second.', 'A letter that second lacks cannot form any equal pair.', 'has returns false when the key was never set.', 'Reading get and testing for undefined does the same.', 'Skipping keys present in only one of two maps.'),
      N(14, 'Skips to the next letter.', 'This letter contributes no pair.', 'continue jumps to the next pass of the for...of loop.', 'Wrapping the rest in an else block works but nests deeper.', 'Early exit from one loop pass.'),
      N(16, 'Works out i - x for the letter\'s best pair.', 'For a single letter, j equals i, so j - x is i minus the last position in second.', 'lastAt.get(ch) gives that last position.', 'Recomputing positions here would rescan the words.', 'Combining two indexes into one score.'),
      N(17, 'Checks whether this letter beats the smallest value so far.', 'A strictly smaller value starts a new count.', 'One comparison with best.', 'Sorting all letters\' values first would also work, at more cost.', 'Running minimum that counts ties.'),
      N(18, 'Records the new smallest value.', 'This letter now gives the best pair.', 'A plain assignment.', 'Remembering the letter too would show which letter wins.', 'Updating a running minimum.'),
      N(19, 'Restarts the count at 1.', 'Ties of the old, larger value no longer count.', 'count becomes exactly 1: this letter\'s pair.', 'Setting 0 then adding 1 is the same in two steps.', 'Resetting a tie counter.'),
      N(20, 'Handles a letter that ties the current minimum.', 'Two different letters can reach the same smallest value, and both pairs count.', 'Taken only when diff equals best.', 'A separate if would double-count right after an update.', 'Counting ties of a running minimum.'),
      N(21, 'Counts one more pair at the minimum.', 'This letter\'s single-letter pair ties the best.', 'count grows by one.', 'Nothing simpler records a tie.', 'Counting ties of a running best.'),
      N(24, 'Returns how many pairs reach the smallest j - x.', 'Each letter has exactly one best pair, so counting tied letters counts tied pairs.', 'count is 0 when no letter is shared.', 'Returning best as well would show the minimum.', 'The end of a min-and-count scan.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(C)', reason: 'Each word is scanned once and then each distinct letter is checked once; the maps hold at most C = 26 letters.' },
  },
  teaching: {
    statement: 'You get two lowercase words, first and second. Look at every way to pick a substring first[i..j] and a substring second[x..y] (positions 0-based, ends included) that are exactly the same text. Among all such equal pairs, find the smallest possible value of j - x. Return how many equal pairs reach that smallest value, or 0 if the words share no letter at all.',
    inputFormat: 'first: a word of lowercase letters a–z. second: another word of lowercase letters a–z.',
    outputFormat: 'One whole number: how many equal substring pairs have the smallest j - x (0 when there is no equal pair).',
    intuition: 'Take any equal pair longer than one letter. Its last letters, first[j] and second[y], are equal too and give the value j - y, which is smaller than j - x. So the minimum always comes from single letters. For one letter, j - x is smallest with its leftmost place in first and its rightmost place in second, and every other placement of that letter is worse. Each letter therefore gives one candidate; count the letters that reach the minimum.',
    bruteForce: 'For every pair of starts (i, x), extend the match letter by letter and score each equal pair: O(n · m · min(n, m)) time, far too slow for 200,000 letters.',
    optimal: 'Record each letter\'s first position in first and last position in second, then take the minimum of first - last over the shared letters and count the ties: O(n + m) time, O(26) memory.',
    edgeCases: ['Both words a single letter: 1 if the letters match, otherwise 0.', 'No letter in common: there is no equal pair, so the answer is 0.', 'Two different letters can tie for the smallest value, giving an answer of 2 or more.', 'Long words up to 200,000 letters rule out checking every pair.'],
    mistakes: ['Counting all equal pairs instead of only those with the smallest j - x.', 'Using the last position in first or the first position in second, which gives the largest value instead of the smallest.', 'Treating j - x as an absolute difference; it can be negative and smaller is better.'],
    hints: ['Take an equal pair longer than one letter. Is there an equal pair inside it with a smaller j - x?', 'For a single letter, which place in first and which place in second make i - x as small as possible?'],
    interview: 'Restate the quadruple carefully and confirm that j - x may be negative. Show the shrink-to-last-letter argument first, then the two position maps; the brute force is mainly useful to check the argument on small words.',
  },
  examples: [
    { name: 'Two letters tie', raw: { first: 'abab', second: 'bab' }, why: 'a: first place 0, last place 1 → -1; b: 1 and 2 → -1. Both tie at -1, so the answer is 2.' },
    { name: 'One clear winner', raw: { first: 'cab', second: 'abcc' }, why: 'c gives 0 - 3 = -3, while a and b give 1 each, so only c\'s pair counts: the answer is 1.' },
    { name: 'Nothing shared', raw: { first: 'xyz', second: 'abc' }, why: 'No letter appears in both words, so there is no equal pair and the answer is 0.' },
    { name: 'Smallest case', raw: { first: 'a', second: 'a' }, why: 'One letter each, and they match: exactly one pair, with j - x = 0.' },
  ],
  generate(rand) {
    const letters = rand() < 0.4 ? 'ab' : rand() < 0.7 ? 'abc' : 'abcdef';
    return { first: randWord(rand, randInt(rand, 1, MAX_LEN), letters), second: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
