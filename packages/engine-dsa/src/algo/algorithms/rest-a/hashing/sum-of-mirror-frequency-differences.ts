import type { Parsed } from '../../../types.js';
import { word } from '../../../inputs.js';
import { hashViz, randWord, textViz } from '../../basics/kit.js';
import { N, S, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'adds up, over every mirror pair of characters, how far apart the two counts are',
  's',
  'A plain function is enough; the work is counting, with no state to keep between calls.',
  'Comparing a text against its own reflection: symmetry checks, balance scores for paired symbols.',
);

const ALPHA = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

export const sumOfMirrorFrequencyDifferences = problem<In, number>({
  id: 'sum-of-mirror-frequency-differences',
  title: 'Sum of Mirror Frequency Differences',
  source: restCredit(1319, 'Sum of Mirror Frequency Differences', [
    page('TakeUForward practice page: "Sum of Mirror Frequency Differences"', 'https://takeuforward.org/practice/dsa/sum-of-mirror-frequency-differences'),
  ]),
  family: 'hashing',
  catalogueIds: ['t1319'],
  fields: [{ name: 's', label: 'Text s', hint: 'Lowercase letters a–z and digits 0–9 only, 1 to 12 characters, e.g. hello42.' }],
  limits: '1–12 characters, lowercase letters and digits. (The original allows up to 500,000 characters; twelve keeps every count visible.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 12, alphabet: /^[a-z0-9]+$/, describe: 'lowercase letters a–z and digits 0–9' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const count = (ch: string): number => s.split(ch).length - 1;
    let sum = 0;
    for (let k = 0; k < 13; k++) sum += Math.abs(count(ALPHA.charAt(k)) - count(ALPHA.charAt(25 - k)));
    for (let k = 0; k < 5; k++) sum += Math.abs(count(DIGITS.charAt(k)) - count(DIGITS.charAt(9 - k)));
    return sum;
  },
  format: (o) => S(o),
  pic(v, input) {
    if (v['freq'] instanceof Map) {
      const hot = typeof v['c'] === 'string' ? v['c'] : typeof v['ch'] === 'string' ? v['ch'] : null;
      return hashViz([], v['freq'] as Map<string, number>, null, hot);
    }
    const hot: number[] = [];
    const done: number[] = [];
    for (let k = 0; k < input.s.length; k++) {
      if (input.s[k] === v['c'] || input.s[k] === v['m']) done.push(k);
    }
    if (typeof v['i'] === 'number' && v['i'] < input.s.length) hot.push(v['i']);
    return textViz([{ label: 's', text: input.s, hot, done }], 'characters of s; green = the current pair, lit = being read');
  },
  brute: {
    name: 'Count each pair by rescanning',
    idea: 'There are only 18 mirror pairs (13 letter pairs, 5 digit pairs). For each pair, walk the whole string counting both characters, then add the gap between the two counts.',
    watch: ['p', 'c', 'code', 'm', 'fc', 'fm', 'i', 'total'],
    listing: `function solve({ s }) {
  const halves = 'abcdefghijklm01234';
  let total = 0;
  for (let p = 0; p < halves.length; p++) {
    const c = halves[p];
    const code = c.charCodeAt(0);
    const m = code >= 97 ? String.fromCharCode(219 - code) : String.fromCharCode(105 - code);
    let fc = 0;
    let fm = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === c) fc++;
      if (s[i] === m) fm++;
    }
    total += Math.abs(fc - fm);
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Lists one member of every mirror pair: a to m and 0 to 4.', 'Each pair must be counted exactly once, so only its first half is listed.', 'The other half of each is worked out from the character code on line 7.', 'Listing all 36 characters would count every pair twice.', 'Iterating over unordered pairs by naming one side.'),
      N(3, 'Starts the running total at zero.', 'Nothing has been added yet; every pair adds a non-negative gap.', 'A plain number that grows by one gap per pair.', 'Collecting gaps in an array first would only cost memory.', 'Any sum built up over a loop.'),
      N(4, 'Steps p over the 18 listed characters.', 'Each listed character stands for one mirror pair.', 'p runs from 0 to 17 over the halves string.', 'A for...of loop over the string would also work; p is shown for tracing.', 'Visiting a fixed, small set of cases.'),
      N(5, 'Takes the pair\'s first character, c.', 'The pair is named by its first half.', 'Indexing the halves string at p.', 'Calling halves.charAt(p) gives the same character.', 'Reading the current item of a loop.'),
      N(6, 'Reads the character code of c.', 'The mirror is found by arithmetic on codes.', 'charCodeAt(0) gives 97 for a, 48 for 0.', 'A lookup table of mirrors would avoid the arithmetic.', 'Turning a character into a number to compute with.'),
      N(7, 'Works out the mirror m of c.', 'Letters mirror around the alphabet (a with z), digits around 0–9 (0 with 9).', 'For letters 97 + 122 = 219, so the mirror code is 219 - code; for digits 48 + 57 = 105.', 'Using indexOf in a reversed alphabet string is slower but easier to read.', 'Reflecting a position inside a range: lo + hi - x.'),
      N(8, 'Starts the count of c at zero.', 'A fresh pair needs fresh counts.', 'fc grows by one for each c met in the scan.', 'A shared frequency table is what the optimal version builds instead.', 'Resetting a counter at the start of each case.'),
      N(9, 'Starts the count of m at zero.', 'The mirror is counted in the same scan as c.', 'fm grows by one for each m met in the scan.', 'Two separate scans would read the string twice per pair.', 'Resetting a counter at the start of each case.'),
      N(10, 'Walks the whole string with index i.', 'Every character might be c or m, so all of them are read.', 'i runs from 0 to s.length - 1, for every one of the 18 pairs.', 'This rescan per pair is the slow part the optimal version removes.', 'A linear scan inside a loop over cases.'),
      N(11, 'Counts this character if it is c.', 'fc must end as the number of times c appears.', 'One comparison, then fc++ when it matches.', 'A ternary fc += s[i] === c ? 1 : 0 does the same.', 'Counting matches during a scan.'),
      N(12, 'Counts this character if it is the mirror m.', 'fm must end as the number of times m appears.', 'One comparison, then fm++ when it matches.', 'An else if would also work since c and m differ.', 'Counting matches during a scan.'),
      N(14, 'Adds the gap between the two counts.', 'The answer sums |freq(c) - freq(m)| over all pairs.', 'Math.abs makes the gap non-negative whichever count is bigger.', 'A pair absent from s adds 0, so it needs no special case.', 'Accumulating an absolute difference.'),
      N(16, 'Returns the total over all 18 pairs.', 'Every pair has been measured once.', 'total holds the finished sum.', 'Returning the per-pair gaps would answer a different question.', 'The end of a loop that sums cases.'),
    ],
    complexity: { time: 'O(18 · n)', space: 'O(1)', reason: 'Each of the 18 mirror pairs rescans all n characters; only a few counters are stored.' },
  },
  optimal: {
    name: 'One frequency table, then pair lookups',
    idea: 'Count every character once into a map. Then visit each character that appeared, find its mirror\'s count in the map, and add the gap, taking care to count a pair only once.',
    watch: ['freq', 'ch', 'total', 'c', 'fc', 'code', 'm', 'fm'],
    listing: `function solve({ s }) {
  const freq = new Map();
  for (const ch of s) {
    freq.set(ch, (freq.get(ch) ?? 0) + 1);
  }
  let total = 0;
  for (const [c, fc] of freq) {
    const code = c.charCodeAt(0);
    const m = code >= 97 ? String.fromCharCode(219 - code) : String.fromCharCode(105 - code);
    const fm = freq.get(m) ?? 0;
    if (c < m || fm === 0) {
      total += Math.abs(fc - fm);
    }
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates an empty frequency map, freq.', 'Counting once up front replaces the 18 rescans of the brute force.', 'Keys are characters, values are how often they appear.', 'An array of 36 slots indexed by character works the same and is faster.', 'The first step of almost every counting problem.'),
      N(3, 'Walks the string one character at a time.', 'Every character must be counted exactly once.', 'for...of over a string yields its characters in order.', 'An index loop works too; there is no need for the position here.', 'Building a frequency table in one pass.'),
      N(4, 'Adds one to the count of this character.', 'After the loop, freq holds every character\'s total.', 'get returns undefined for a new key, so ?? 0 starts it at zero.', 'A plain object would also do, with the same ?? trick.', 'The standard map-increment line.'),
      N(6, 'Starts the total at zero.', 'Gaps are added to it pair by pair.', 'A plain number accumulator.', 'Summing with reduce over the map entries would hide the steps.', 'Any running sum.'),
      N(7, 'Visits each character c that appears, with its count fc.', 'A pair where neither side appears adds 0, so only present characters matter.', 'Iterating a Map yields [key, value] pairs in insertion order.', 'Looping over all 36 characters is also fine; the map skips absent ones.', 'Walking the entries of a frequency table.'),
      N(8, 'Reads the character code of c.', 'The mirror is computed from the code.', 'charCodeAt(0) gives 97 for a, 48 for 0.', 'A precomputed mirror table avoids recomputing per entry.', 'Character arithmetic.'),
      N(9, 'Works out the mirror m of c.', 'The gap compares c with its reflection.', 'Letters: 219 - code (a with z); digits: 105 - code (0 with 9).', 'indexOf in a reversed alphabet is clearer but slower.', 'Reflecting a value inside a range: lo + hi - x.'),
      N(10, 'Looks up how often the mirror appears, fm.', 'The gap needs both counts.', 'freq.get(m) is undefined when m never appeared, so ?? 0 makes it 0.', 'freq.has(m) first, then get, is two lookups instead of one.', 'Reading a count that may be missing.'),
      N(11, 'Decides whether this entry is the one that counts the pair.', 'When both c and m appear, the pair would be seen twice; it is counted from the smaller one.', 'If m never appears (fm = 0) it is never visited, so c must count the pair now.', 'A set of pairs already done would also prevent double counting.', 'Counting unordered pairs from an ordered walk.'),
      N(12, 'Adds the gap for this pair.', 'The answer sums |freq(c) - freq(m)|.', 'Math.abs keeps the gap non-negative.', 'Adding fc - fm only works if c is always the bigger count, which it is not.', 'Accumulating an absolute difference.'),
      N(15, 'Returns the total.', 'Every pair with at least one present side has been added once.', 'Pairs with neither side present would add 0 anyway.', 'Returning early is impossible: every pair must be seen.', 'The end of a pass over a frequency table.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass counts the n characters; the second loop visits at most 36 distinct characters, so the map never exceeds 36 entries.' },
  },
  teaching: {
    statement: 'Each lowercase letter has a mirror at the same distance from the other end of the alphabet (a with z, b with y, and so on), and each digit has a mirror at the same distance from the other end of 0–9 (0 with 9, 1 with 8, and so on). Given a string s of lowercase letters and digits, take every mirror pair once, find how many times each of its two characters appears in s, and add up the absolute differences of those two counts. Return the sum.',
    inputFormat: 's: a string of lowercase letters a–z and digits 0–9.',
    outputFormat: 'One whole number: the sum of |count(c) - count(mirror of c)| over every mirror pair.',
    intuition: 'The answer only depends on how many times each character appears, so count everything once. A pair then costs one lookup each side. The only trap is visiting a pair from both of its characters.',
    bruteForce: 'For each of the 18 mirror pairs, scan the whole string counting both characters and add the gap: O(18 · n) time, O(1) memory.',
    optimal: 'Build a frequency map in one pass, then walk its entries, adding |fc - fm| once per pair: O(n) time, O(1) memory since there are at most 36 keys.',
    edgeCases: ['A single character: its mirror is absent, so the answer is 1.', 'A string where every character\'s mirror appears equally often (like mnmn) gives 0.', 'Long strings (the original allows 500,000 characters) rule out anything quadratic.', 'Digits and letters never mirror each other: 0 pairs with 9, never with a letter.'],
    mistakes: ['Counting each pair twice, once from each side, which doubles the answer.', 'Using the wrong mirror formula for digits (the letter formula 219 - code gives nonsense for digits).', 'Forgetting pairs where only one side appears: their gap is the full count, not zero.'],
    hints: ['Does the order of the characters matter, or only how many times each appears?', 'How many mirror pairs are there in total, counting letters and digits?', 'If both c and its mirror appear, how do you make sure the pair is added only once?'],
    interview: 'Ask whether the mirror of a digit is defined (it is: 0 with 9). Mention the fixed alphabet of 36 characters, so a 36-slot array is as good as a map and the extra memory is O(1).',
  },
  examples: [
    { name: 'One character', raw: { s: 'q' }, why: 'The smallest input: q appears once and its mirror j never does, so the answer is 1.' },
    { name: 'Balanced pair', raw: { s: 'mnmn' }, why: 'm and n mirror each other and appear twice each, so the gap is 0; the pair is reached from both sides but counted once.' },
    { name: 'Letters and digits', raw: { s: 'hello42' }, why: 'l appears twice and o once (gap 1); h, e, 4 and 2 have absent mirrors (gap 1 each): 5 in all.' },
    { name: 'Both kinds unbalanced', raw: { s: 'zz00a9' }, why: 'z twice against a once (1), 0 twice against 9 once (1): the answer is 2.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 10);
    const pool = rand() < 0.5 ? 'abyz0918mn' : 'abcdefghijklmnopqrstuvwxyz0123456789';
    return { s: randWord(rand, len, pool) };
  },
});
