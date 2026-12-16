import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 10;

const header = solveNote(
  'returns, for every prefix of s, how many times that prefix appears inside s',
  's',
  'A plain function fits: one string goes in and one list of counts comes out.',
  'Text indexing: how often does each opening piece of a pattern repeat inside it?',
);

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'number' ? x : 0)) : []);
const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** Brute force: the start j and the character being compared, with the counts so far underneath. */
function brutePic(v: Vars, input: In): Viz {
  const j = at(v['j']);
  const len = at(v['len']);
  return {
    kind: 'text',
    text: input.s,
    i: j,
    j: j !== null && len !== null && j + len < input.s.length ? j + len : null,
    table: nums(v['cnt']),
    tableLabel: 'cnt[len - 1]: how many starts matched the prefix of length len so far',
  };
}

/** Optimal: the Z-array while it is built, then the counts by length. */
function zPic(v: Vars, input: In): Viz {
  const i = at(v['i']);
  const z = nums(v['z']);
  if (Array.isArray(v['cnt'])) {
    return { kind: 'text', text: input.s, i: null, j: null, table: nums(v['cnt']), tableLabel: 'cnt[len]: starts whose match reaches length len (summed from the right)' };
  }
  const zi = i !== null ? z[i] : undefined;
  return {
    kind: 'text',
    text: input.s,
    i,
    j: i !== null && zi !== undefined && i + zi < input.s.length ? i + zi : null,
    table: z,
    tableLabel: 'z[i]: length of the longest prefix of s that starts at i',
  };
}

export const countPrefixAppearances = problem<In, number[]>({
  id: 'count-prefix-appearances',
  title: 'Count Prefix Appearances',
  source: restCredit(855, 'Count Prefix Appearances', [tufPage('count-prefix-appearances', 'Count Prefix Appearances')]),
  family: 'string',
  catalogueIds: ['t0855'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z, 1 to ${S(MAX_LEN)} of them.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows 100,000 characters; ten keeps every comparison on screen.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const out: number[] = [];
    for (let len = 1; len <= s.length; len++) {
      const p = s.slice(0, len);
      let c = 0;
      for (let st = 0; st + len <= s.length; st++) if (s.slice(st, st + len) === p) c++;
      out.push(c);
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic: zPic,
  brute: {
    name: 'Match the prefix at every start',
    idea: 'Try every start position j and walk forward while s keeps agreeing with its own beginning. Each extra matched character means the prefix of that length occurs at j, so its count goes up by one. A long run of one letter makes this quadratic.',
    watch: ['n', 'cnt', 'j', 'len'],
    pic: brutePic,
    listing: `function solve({ s }) {
  const n = s.length;
  const cnt = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    let len = 0;
    while (j + len < n && s[j + len] === s[len]) {
      cnt[len] += 1;
      len++;
    }
  }
  return cnt;
}`,
    notes: [
      header,
      N(2, 'Stores the length of s in n.', 'There is one prefix, and one answer slot, per length from 1 to n.', 'A plain read of s.length.', 'Reading s.length in every loop works but crowds the conditions.', 'Naming a size before building per-position answers.'),
      N(3, 'Creates cnt, one zero per prefix length.', 'cnt[len - 1] will count the starts where the prefix of length len appears.', 'new Array(n).fill(0) gives n separate zero counters.', 'A map keyed by the prefix text would work but copies substrings.', 'Setting up counters for a list of answers.'),
      N(4, 'Picks the start position j to test.', 'A prefix can appear starting anywhere, including at 0 where it always appears.', 'j runs over every index of s.', 'Skipping j = 0 and adding 1 to every count at the end also works.', 'The outer loop of a match-everywhere search.'),
      N(5, 'Resets the matched length len to 0.', 'Each start begins with nothing matched yet.', 'len doubles as the index into the prefix and the offset from j.', 'Using a second index k = j + len would need two variables kept in step.', 'Starting a fresh comparison at a new position.'),
      N(6, 'Keeps going while s at j + len equals s at len.', 'While the text keeps agreeing with the beginning of s, ever longer prefixes occur at j.', 'The bound j + len < n stops at the end of s before reading past it.', 'Comparing slices for every length would redo the shorter matches each time.', 'Extending a match one character at a time.'),
      N(7, 'Adds one to the count for the prefix of length len + 1.', 'The first len + 1 characters of s were just found starting at j.', 'Index len holds the count of the prefix whose last character is s[len].', 'cnt[len]++ says the same thing.', 'Counting an occurrence as soon as it is confirmed.'),
      N(8, 'Grows the matched length by one.', 'The next pass tests whether a still longer prefix occurs at j.', 'len++ moves both the prefix index and the text offset.', 'A for loop with a break on mismatch is the same walk.', 'Advancing a two-sided comparison.'),
      N(11, 'Returns the list of counts, shortest prefix first.', 'Every start has been extended as far as it matches, so every occurrence is counted.', 'cnt has exactly n entries, one per prefix length.', 'Building a new list here is not needed; cnt is already the answer.', 'Returning a filled counter list.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each start can match up to n characters (think "aaaa…"), so the total work is up to n(n + 1)/2 comparisons; cnt holds n numbers.' },
  },
  optimal: {
    name: 'Z-array, then counts from the right',
    idea: 'Build the Z-array: z[i] is how long the prefix of s that starts at i runs. The rightmost match box [l, r) lets each new z[i] start from a copy of an older value instead of from zero. A start with z[i] = k holds every prefix of length 1..k, so count each z value once and sum the counts from long to short.',
    watch: ['n', 'z', 'l', 'r', 'i', 'cnt', 'k', 'len'],
    listing: `function solve({ s }) {
  const n = s.length;
  const z = new Array(n).fill(0);
  z[0] = n;
  let l = 0;
  let r = 0;
  for (let i = 1; i < n; i++) {
    if (i < r) {
      z[i] = Math.min(r - i, z[i - l]);
    }
    while (i + z[i] < n && s[z[i]] === s[i + z[i]]) {
      z[i]++;
    }
    if (i + z[i] > r) {
      l = i;
      r = i + z[i];
    }
  }
  const cnt = new Array(n + 1).fill(0);
  for (let k = 0; k < n; k++) {
    cnt[z[k]]++;
  }
  for (let len = n - 1; len >= 1; len--) {
    cnt[len] += cnt[len + 1];
  }
  return cnt.slice(1);
}`,
    notes: [
      header,
      N(2, 'Stores the length of s in n.', 'The Z-array and the counts are both sized from it.', 'A plain read of s.length.', 'Reading s.length everywhere works but makes the conditions longer.', 'Naming a size before building arrays.'),
      N(3, 'Creates the Z-array z, all zeros.', 'z[i] will hold how many characters starting at i agree with the start of s.', 'new Array(n).fill(0) makes one slot per position.', 'Computing each match from scratch needs no array but is the quadratic brute force.', 'Setting up the Z-function of a string.'),
      N(4, 'Sets z[0] to n: s matches itself completely.', 'The whole string is a prefix of itself starting at 0, so every prefix appears there.', 'A direct assignment; the main loop starts at 1.', 'Some versions leave z[0] = 0 and add 1 to each count later.', 'The base value of the Z-array.'),
      N(5, 'Starts l, the left end of the match box, at 0.', 'The box [l, r) is the rightmost stretch known to copy the start of s.', 'Before any match there is no box, so it is empty.', 'Keeping a list of all boxes is unnecessary: only the rightmost one helps.', 'The window of the Z-algorithm.'),
      N(6, 'Starts r, the end of the box (not included), at 0.', 'Positions below r are already known to mirror positions near the start of s.', 'r = 0 means nothing is covered yet.', 'An inclusive r works too but changes every comparison by one.', 'The window of the Z-algorithm.'),
      N(7, 'Visits each start position i from 1 on.', 'Every start may carry a copy of the prefix; position 0 is already done.', 'i grows by one each pass.', 'Walking from the right would lose the box, which only grows rightwards.', 'The main loop of the Z-algorithm.'),
      N(8, 'Checks whether i lies inside the current box.', 'Inside the box, s from i copies s from i - l, whose z value is already known.', 'i < r because r is not included in the box.', 'Without this reuse, every match would start from zero.', 'Reusing earlier work in the Z-algorithm.'),
      N(9, 'Starts z[i] from the mirrored value, capped by the box end.', 'Up to r the text is known to match, but beyond r nothing is known yet.', 'Math.min(r - i, z[i - l]) takes the safe part of the old answer.', 'Taking z[i - l] uncapped would claim matches past r that were never checked.', 'Copying a known answer from the mirror position.'),
      N(11, 'Extends the match while the next characters still agree.', 'The copied value is only a lower bound; the match may run further.', 'Compares s[z[i]] in the prefix with s[i + z[i]] in the text, staying inside s.', 'Comparing slices would redo characters already known to match.', 'Extending a match character by character.'),
      N(12, 'Grows z[i] by one matched character.', 'One more character of the prefix has been found at i.', 'z[i]++ also moves both compared positions on.', 'Keeping a separate counter and storing it afterwards does the same.', 'Advancing a match length.'),
      N(14, 'Checks whether the match at i reaches past r.', 'A box that ends further right lets more later positions reuse work.', 'i + z[i] is where the match at i stops.', 'Updating the box every time would sometimes shrink it.', 'Keeping the rightmost window in the Z-algorithm.'),
      N(15, 'Moves the box start to i.', 'The new rightmost match begins at i.', 'l is used to find mirror positions as i - l.', 'Not updating l would mirror from the wrong place.', 'Moving the window of the Z-algorithm.'),
      N(16, 'Moves the box end to where the match at i stops.', 'Everything before the new r is now known to copy the start of s.', 'r = i + z[i], one past the last matched character.', 'An inclusive end would be i + z[i] - 1.', 'Moving the window of the Z-algorithm.'),
      N(19, 'Creates cnt with one slot per possible z value, 0 to n.', 'cnt[k] first counts the starts whose match is exactly k long.', 'n + 1 slots, because z values range from 0 to n.', 'Sorting the z values and binary searching would also count them, more slowly.', 'Setting up a counting array over lengths.'),
      N(20, 'Walks over every z value, by position k.', 'Each start position contributes exactly one match length.', 'k runs over every index of z.', 'A for...of loop over z reads the same values.', 'Bucketing values by size.'),
      N(21, 'Counts one start whose match is exactly z[k] long.', 'A match of length k at a start means prefixes of length 1..k all occur there.', 'cnt[z[k]]++ files the start under its match length.', 'Adding one to every length 1..z[k] directly would be quadratic again.', 'Counting sort style bucketing.'),
      N(23, 'Walks the lengths from n - 1 down to 1.', 'A prefix of length len occurs at every start whose match is len or longer.', 'Going downward lets each slot add the already-finished slot to its right.', 'Going upward would need the totals of longer lengths first, which are not ready.', 'Turning exact counts into "at least" counts.'),
      N(24, 'Adds the count of all longer matches to this length.', 'After this line cnt[len] counts starts whose match is at least len long.', 'cnt[len + 1] already holds the total for len + 1 and longer.', 'Summing the whole tail each time would be quadratic.', 'A suffix sum over a counting array.'),
      N(26, 'Returns the counts for lengths 1 to n.', 'Slot 0 counts starts that match nothing, which is not a prefix answer.', 'slice(1) drops slot 0 and keeps n numbers.', 'Building the list in a loop would do the same in more lines.', 'Returning a list indexed from 1 as one indexed from 0.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'The box end r only moves right, so the while loop extends at most n times in total; the counting and suffix sums are single passes over n + 1 slots.' },
  },
  teaching: {
    statement: 'Given a string s of length n, return a list of n numbers. The number at index i says how many times the prefix s[0..i] (the first i + 1 characters) occurs as a substring of s. Occurrences may overlap, and the occurrence at the very start always counts.',
    inputFormat: 's: a string of lowercase letters, at least one character long.',
    outputFormat: 'A list of n whole numbers; entry i is the number of occurrences of the prefix of length i + 1.',
    intuition: 'If s agrees with its own beginning for k characters starting at position j, then the prefixes of length 1, 2, … k all occur at j. So the whole answer comes from one number per start: how far the match runs. That number per start is exactly the Z-array.',
    bruteForce: 'For each start, walk forward while s matches its own beginning, counting one occurrence per matched character: O(n²) time in the worst case, O(n) memory.',
    optimal: 'Build the Z-array in O(n) using the rightmost match box, count how many starts have each z value, then sum those counts from the longest length down: O(n) time and memory.',
    edgeCases: ['A single character → the answer is [1].', 'All letters the same → counts fall by one per length: n, n - 1, …, 1.', 'No letter repeats → every prefix occurs once.', 'The whole string always counts once for the longest prefix, so the last entry is always 1.', 'With 100,000 characters a quadratic walk on "aaaa…" is far too slow.'],
    mistakes: ['Forgetting that the occurrence at index 0 counts.', 'Counting only non-overlapping occurrences ("aa" occurs 3 times in "aaaa", not 2).', 'Using z[i - l] without capping it at r - i, which claims matches past the checked region.'],
    hints: ['If the text at position j matches the start of s for 4 characters, which prefixes occur at j?', 'So you only need one number per position. Which classic array stores exactly that?'],
    interview: 'Clarify that overlapping occurrences count and that the prefix itself counts at index 0. Give the O(n²) match-at-every-start baseline, then the Z-function with a suffix sum; the KMP prefix function with a count propagated along failure links is an equally good O(n) answer.',
  },
  examples: [
    { name: 'A repeating block', raw: { s: 'abcabcab' }, why: 'The block "abc" repeats, so short prefixes occur three times and longer ones twice; the box is reused at i = 4 and i = 6.' },
    { name: 'One letter only', raw: { s: 'mmmmm' }, why: 'Every start matches to the end, so the counts are 5, 4, 3, 2, 1, and overlapping matches count.' },
    { name: 'No repeats', raw: { s: 'pqrs' }, why: 'No letter occurs twice, so each prefix occurs only at the start: all ones.' },
    { name: 'Single character', raw: { s: 'z' }, why: 'The smallest input: the one prefix occurs once.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    return { s: randWord(rand, randInt(rand, 1, MAX_LEN), letters) };
  },
});
