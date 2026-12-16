import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
  readonly count: number;
}

const MAX_LEN = 8;
const MAX_COUNT = 5;

const header = solveNote(
  'returns how many substrings of s have every letter in them appearing exactly count times',
  's and count',
  'A plain function fits: a word and a number go in, one count comes out.',
  'Finding evenly mixed stretches in a sequence, such as shifts where every worker appears the same number of times.',
);

const range = (from: number, to: number): number[] => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, k) => from + k));

function picture(v: Vars, input: In): Viz {
  const j = v['j'];
  let hot: number[] = [];
  if (typeof j === 'number' && j < input.s.length) {
    if (typeof v['len'] === 'number') hot = range(Math.max(0, j - v['len'] + 1), j);
    else if (typeof v['i'] === 'number') hot = range(v['i'], j);
  }
  const k = v['k'];
  return textViz([{ label: 's', text: input.s, hot, done: typeof k === 'number' && typeof v['i'] === 'number' ? range(v['i'], k - 1) : [] }], 'the substring (or window) being judged is lit');
}

export const numberOfEqualCountSubstrings = problem<In, number>({
  id: 'number-of-equal-count-substrings',
  title: 'Number of Equal Count Substrings',
  source: restCredit(671, 'Number of Equal Count Substrings', [
    tufPage('number-of-equal-count-substrings', 'Number of Equal Count Substrings'),
    doocs(2067, 'Number of Equal Count Substrings'),
    leetcode('number-of-equal-count-substrings', 2067, 'Number of Equal Count Substrings'),
  ]),
  family: 'string',
  catalogueIds: ['t0671'],
  fields: [
    { name: 's', label: 'Word s', hint: '1 to 8 lowercase letters a-z.' },
    { name: 'count', label: 'Count', hint: 'A whole number from 1 to 5: how many times each letter must appear.' },
  ],
  limits: 's has 1–8 lowercase letters; count from 1 to 5. (The original allows s and count up to 30,000.)',
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    const count = intValue(raw['count'], 'count', 1, MAX_COUNT);
    if (!count.ok) return count;
    return { ok: true, input: { s: s.input, count: count.input } };
  },
  oracle({ s, count }) {
    let total = 0;
    for (let a = 0; a < s.length; a++) {
      for (let b = a; b < s.length; b++) {
        const sub = s.substring(a, b + 1);
        const letters = [...new Set(sub)];
        if (letters.every((ch) => sub.split(ch).length - 1 === count)) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Count every substring from scratch',
    idea: 'For every start i and end j, count the letters of s[i..j] into a fresh map, then check that every count equals count. Simple and clearly right, but each substring is recounted from nothing, so the work grows with the cube of the length.',
    watch: ['i', 'j', 'k', 'freq', 'c', 'ok', 'answer'],
    listing: `function solve({ s, count }) {
  let answer = 0;
  for (let i = 0; i < s.length; i++) {
    for (let j = i; j < s.length; j++) {
      const freq = new Map();
      for (let k = i; k <= j; k++) {
        freq.set(s[k], (freq.get(s[k]) ?? 0) + 1);
      }
      let ok = true;
      for (const c of freq.values()) {
        if (c !== count) {
          ok = false;
        }
      }
      if (ok) {
        answer++;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the number of good substrings, answer, at 0.', 'Nothing has been checked yet.', 'It grows by one per good substring.', 'Collecting the substrings and counting at the end works but stores more.', 'A running count.'),
      N(3, 'Picks the start index i.', 'Every position can begin a good substring.', 'i runs over every index of s.', 'Fixing the end first works the same way.', 'The outer loop of an all-substrings search.'),
      N(4, 'Picks the end index j, at or after i.', 'With i fixed, each end gives one substring s[i..j].', 'j runs from i to the last index; the end is inclusive.', 'An exclusive end would shift every bound by one.', 'Enumerating every substring by its two ends.'),
      N(5, 'Makes an empty letter-count map, freq.', 'This version recounts each substring from nothing.', 'Keys are letters, values are how many times they appear.', 'A 26-slot array works the same for lowercase letters.', 'Frequency counting.'),
      N(6, 'Walks over the letters of s[i..j].', 'Every letter of the substring must be counted.', 'k runs from i to j inclusive.', 'Updating counts as j grows avoids this loop; that is a better version.', 'Building a frequency table.'),
      N(7, 'Adds one to the count of the letter at k.', 'The counts decide whether the substring is good.', 'freq.get(...) ?? 0 treats a missing letter as 0 before adding 1.', 'Checking has() first and setting 1 takes two lines.', 'Counting with a Map.'),
      N(9, 'Assumes the substring is good, ok = true.', 'One letter with the wrong count is enough to reject it.', 'The loop below can only switch ok to false.', 'Array.every over the values does the same in one expression.', 'Checking that all items pass a test.'),
      N(10, 'Walks over the letter counts of this substring.', 'Every letter that appears must appear exactly count times.', 'freq.values() gives each count once, one per distinct letter.', 'Walking all 26 letters would also test absent ones, which must be skipped.', 'Visiting each bucket of a frequency table.'),
      N(11, 'Checks whether this letter\'s count is wrong.', 'Any count other than count disqualifies the substring.', 'A strict inequality with count.', 'Breaking out on the first failure saves a few steps.', 'Testing one item against a rule.'),
      N(12, 'Marks the substring as not good.', 'At least one letter breaks the rule.', 'ok becomes false and stays false.', 'Returning early is not possible here; other substrings still need checking.', 'Recording a failed check.'),
      N(15, 'Checks whether every letter passed.', 'Only a good substring is counted.', 'ok is still true only if no count was wrong.', 'Folding this into the loop above would count too early.', 'Acting on the result of an all-items check.'),
      N(16, 'Counts this substring.', 'Every letter in s[i..j] appears exactly count times.', 'answer grows by one.', 'Storing the pair (i, j) would also let you list them.', 'Counting a hit in a search.'),
      N(20, 'Returns the number of good substrings.', 'Every substring has been checked.', 'answer is the total.', 'Returning the list of substrings is a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(1)', reason: 'n²/2 substrings, each recounted letter by letter in O(n); the map never holds more than 26 letters.' },
  },
  optimal: {
    name: 'One fixed-length window per number of distinct letters',
    idea: 'A good substring with u different letters has length exactly u × count. So for each u from 1 to 26, slide a window of that fixed length across s, keeping letter counts and exact, the number of letters whose count is exactly count. The window is good when exact equals u. Each u costs one pass, so the total is 26 passes at most.',
    watch: ['u', 'len', 'j', 'a', 'i', 'b', 'freq', 'exact', 'answer'],
    listing: `function solve({ s, count }) {
  let answer = 0;
  for (let u = 1; u <= 26; u++) {
    const len = u * count;
    if (len > s.length) {
      break;
    }
    const freq = new Array(26).fill(0);
    let exact = 0;
    for (let j = 0; j < s.length; j++) {
      const a = s.charCodeAt(j) - 97;
      freq[a]++;
      if (freq[a] === count) {
        exact++;
      } else if (freq[a] === count + 1) {
        exact--;
      }
      const i = j - len;
      if (i >= 0) {
        const b = s.charCodeAt(i) - 97;
        freq[b]--;
        if (freq[b] === count) {
          exact++;
        } else if (freq[b] === count - 1) {
          exact--;
        }
      }
      if (exact === u) {
        answer++;
      }
    }
  }
  return answer;
}`,
    notes: [
      header,
      N(2, 'Starts the number of good substrings, answer, at 0.', 'Each window pass adds the good windows it finds.', 'It grows by one per good window.', 'Summing per-u totals at the end gives the same number.', 'A running count.'),
      N(3, 'Tries each possible number u of different letters, 1 to 26.', 'A good substring with u letters must be exactly u × count long, so u fixes the window length.', 'u runs from 1 to 26, the size of the alphabet.', 'Trying every length instead would need a check that is not O(1).', 'Enumerating a small hidden parameter to make a window fixed-size.'),
      N(4, 'Works out the window length len = u × count.', 'u letters each appearing count times fill exactly that many characters.', 'A plain multiplication.', 'Computing it inside the loop would repeat the multiplication each time.', 'Deriving a window size from the target shape.'),
      N(5, 'Checks whether the window is longer than s.', 'No substring that long exists, and larger u only makes it longer.', 'A single comparison with s.length.', 'Using continue would keep trying u values that can never fit.', 'Stopping early when a bound is passed.'),
      N(6, 'Stops trying more values of u.', 'Every later u gives an even longer window.', 'break leaves the u loop.', 'Bounding the loop by s.length / count says the same up front.', 'Leaving a loop once no further case can succeed.'),
      N(8, 'Resets the 26 letter counters, freq, for this window length.', 'Each u is a new sliding pass that starts empty.', 'Slot 0 is a, slot 25 is z.', 'A Map works the same; fixed slots are simpler for 26 letters.', 'Fresh counts per pass.'),
      N(9, 'Resets exact, the number of letters whose count equals count.', 'The window is good when exact reaches u.', 'It is updated each time a count crosses count.', 'Rescanning all 26 counters each step would cost 26 times more.', 'Tracking how many buckets meet a target.'),
      N(10, 'Moves the right end of the window to j.', 'Each step adds one letter on the right and (once full) drops one on the left.', 'j runs over every index of s.', 'Two explicit pointers would read the same.', 'The main loop of a fixed-size sliding window.'),
      N(11, 'Turns the new letter into an index a from 0 to 25.', 'freq is indexed by letter number.', 'charCodeAt minus 97, the code of a.', 'A Map keyed by the letter itself avoids the arithmetic.', 'Mapping a letter to an array slot.'),
      N(12, 'Counts the new letter.', 'The window now holds one more of it.', 'freq[a] grows by one.', 'There is nothing simpler.', 'Adding to a sliding window.'),
      N(13, 'Checks whether this letter just reached count.', 'It now meets the target, so exact goes up.', 'The count was count - 1 before the increment.', 'Recounting all letters would also find it, at 26 times the cost.', 'Watching a counter cross a threshold upward.'),
      N(14, 'Adds one to exact.', 'One more letter has exactly count copies.', 'exact grows by one.', 'There is no simpler update.', 'Updating a threshold counter.'),
      N(15, 'Otherwise checks whether the letter just went past count.', 'It used to meet the target and now has one too many.', 'The count was exactly count before the increment.', 'Testing > count would fire again for every extra copy and undercount.', 'Watching a counter leave a target value.'),
      N(16, 'Takes one off exact.', 'This letter no longer has exactly count copies.', 'exact shrinks by one.', 'There is no simpler update.', 'Updating a threshold counter.'),
      N(18, 'Finds i, the index that just fell out of the window.', 'The window must stay exactly len long, ending at j.', 'i = j - len; it is negative until the window is full.', 'Keeping a separate left pointer gives the same index.', 'Locating the element leaving a fixed window.'),
      N(19, 'Checks whether a letter actually leaves.', 'Before the window is full nothing drops out.', 'i is at least 0 once j has reached len.', 'Filling the first window in its own loop avoids this test but duplicates code.', 'Guarding the left side of a fixed window.'),
      N(20, 'Turns the leaving letter into an index b.', 'Its counter must be lowered.', 'charCodeAt(i) minus 97.', 'A Map keyed by the letter avoids the arithmetic.', 'Mapping a letter to an array slot.'),
      N(21, 'Removes the leaving letter from the counts.', 'It is no longer inside the window.', 'freq[b] shrinks by one.', 'There is nothing simpler.', 'Removing from a sliding window.'),
      N(22, 'Checks whether the leaving letter came down to exactly count.', 'It had one too many and now meets the target again.', 'The count was count + 1 before the decrement.', 'Recounting everything would find it at 26 times the cost.', 'Watching a counter cross a threshold downward.'),
      N(23, 'Adds one to exact.', 'This letter is back to exactly count copies.', 'exact grows by one.', 'There is no simpler update.', 'Updating a threshold counter.'),
      N(24, 'Otherwise checks whether it just dropped below count.', 'It used to meet the target and now has one too few.', 'The count was exactly count before the decrement.', 'Testing < count would fire again for every further drop.', 'Watching a counter leave a target value.'),
      N(25, 'Takes one off exact.', 'This letter no longer has exactly count copies.', 'exact shrinks by one.', 'There is no simpler update.', 'Updating a threshold counter.'),
      N(28, 'Checks whether all u letters in the window meet the target.', 'u letters with count copies each fill all len places, so no other letter can be inside: the window is good.', 'One comparison of exact with u.', 'Checking every counter would cost 26 steps.', 'An O(1) test from a maintained counter.'),
      N(29, 'Counts this window.', 'It is a good substring with exactly u different letters.', 'answer grows by one.', 'Different u values give different lengths, so nothing is counted twice.', 'Counting a hit in a scan.'),
      N(33, 'Returns the number of good substrings.', 'Every possible u, and every window of its length, has been checked.', 'answer is the total.', 'Returning per-u totals would show where they came from.', 'The end of a counting scan.'),
    ],
    complexity: { time: 'O(26 · n)', space: 'O(26)', reason: 'At most 26 values of u, each one pass over s with O(1) work per step; only 26 counters are kept.' },
  },
  teaching: {
    statement: 'You are given a lowercase word s and a number count. A substring is good when every letter that appears in it appears exactly count times. Return how many good substrings s has; substrings at different positions are counted separately, even if their texts are the same.',
    inputFormat: 's: a lowercase word. count: a positive whole number.',
    outputFormat: 'One whole number: how many substrings (by position) are good.',
    intuition: 'If a good substring has u different letters, its length must be exactly u × count. There are only 26 possible values of u, so try each one with a fixed-length sliding window and keep a counter of how many letters sit exactly at count.',
    bruteForce: 'Check every substring by counting its letters from scratch: O(n³) time.',
    optimal: 'For each u from 1 to 26, slide a window of length u × count and track exact (letters with exactly count copies); a window with exact = u is good: O(26 · n) time, O(26) memory.',
    edgeCases: ['A single letter with count = 1 → that letter alone is good: 1.', 'count larger than s.length → no substring can be good: 0.', 'count = 1 → a substring is good exactly when its letters are all different.', 'The same text at two positions is counted twice.'],
    mistakes: ['Updating exact with >= or <= tests, so it changes again for every extra copy.', 'Forgetting that letters outside the target must not be in the window (the length u × count rules them out).', 'Counting distinct texts instead of positions.'],
    hints: ['If a good substring has 3 different letters and count is 2, how long is it?', 'How many different values can the number of distinct letters take?'],
    interview: 'Confirm that substrings are counted by position. Show the O(n²) grow-from-each-start version first, then the observation that fixes the length and gives 26 fixed-size sliding windows.',
  },
  examples: [
    { name: 'Letters leave and rejoin the target', raw: { s: 'abca', count: '1' }, why: 'With count 1 a good substring has all letters different; counts go 1 → 2 → 1 as the window slides, which moves exact both ways.' },
    { name: 'A single letter', raw: { s: 'q', count: '1' }, why: 'The smallest input: the only substring is good, answer 1.' },
    { name: 'Count too large', raw: { s: 'xyz', count: '4' }, why: 'Even one letter would need 4 copies, longer than s: answer 0 and the u loop stops at once.' },
    { name: 'Pairs of letters', raw: { s: 'aabbcab', count: '2' }, why: 'Windows of length 2, 4 and 6 (one, two or three letters twice each) are tried; aa, bb and aabb are good: 3.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    const letters = rand() < 0.5 ? 'ab' : 'abcd';
    return { s: randWord(rand, len, letters), count: S(randInt(rand, 1, rand() < 0.7 ? 2 : MAX_COUNT)) };
  },
});
