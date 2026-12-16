import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';
import { xCredit } from '../x-articles.js';

interface In {
  readonly a: string;
  readonly b: string;
}

const MAX_A = 6;
const MAX_B = 8;

const header = solveNote(
  'returns the fewest copies of a that, written one after another, contain b as a substring, or -1 if no number of copies does',
  'a, the string that is repeated, and b, the string to find',
  'A plain function is enough: both strings are only read and one count comes back.',
  'Checking whether a pattern can appear in a repeating stream (a tiled texture, a looped log line) and how many repeats it takes.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** Brute force: the repeated text with the window being compared; KMP: a's letters cycled, with the scan position lit. */
function picture(v: Vars, input: In): Viz {
  const text = v['text'];
  const start = num(v['start']);
  if (typeof text === 'string') {
    const hot = start === null ? [] : Array.from({ length: input.b.length }, (_, k): number => start + k).filter((k) => k < text.length);
    return textViz([{ label: 'text', text, hot }, { label: 'b', text: input.b }], 'copies of a, with the window compared against b');
  }
  const j = num(v['j']);
  const i = num(v['i']);
  const matched = num(v['matched']) ?? 0;
  if (j !== null) {
    const shown = Array.from({ length: j + 1 }, (_, k): string => input.a[k % input.a.length] ?? '').join('');
    const hot = Array.from({ length: matched }, (_, k): number => j - matched + 1 + k).filter((k) => k >= 0);
    return textViz([{ label: 'a, a, …', text: shown, hot }, { label: 'b', text: input.b, hot: Array.from({ length: matched }, (_, k): number => k) }], 'the repeated text read so far and the matched part of b');
  }
  return textViz([{ label: 'b', text: input.b, hot: i === null ? [] : [i] }, { label: 'a', text: input.a }], 'building the prefix table of b');
}

export const repeatedStringMatch = problem<In, number>({
  id: 'repeated-string-match',
  title: 'Repeated String Match',
  source: xCredit('x068', 'Repeated String Match', [
    page('TakeUForward article: "Repeated String Match"', 'https://takeuforward.org/blogs/data-structure-and-algorithm/repeated-string-match'),
    doocs(686, 'Repeated String Match'),
    leetcode('repeated-string-match', 686, 'Repeated String Match'),
  ]),
  family: 'string',
  catalogueIds: ['x068'],
  fields: [
    { name: 'a', label: 'String a (repeated)', hint: `1 to ${S(MAX_A)} lowercase letters.` },
    { name: 'b', label: 'String b (to find)', hint: `1 to ${S(MAX_B)} lowercase letters.` },
  ],
  limits: `a has 1–${S(MAX_A)} and b has 1–${S(MAX_B)} lowercase letters. (The original allows 10,000 letters each; these sizes keep every window visible.)`,
  parse(raw): Parsed<In> {
    const a = (raw['a'] ?? '').trim();
    const b = (raw['b'] ?? '').trim();
    if (a.length === 0) return err('a', 'Enter the string to repeat, for example xy.');
    if (!/^[a-z]+$/.test(a)) return err('a', 'Use only lowercase letters a to z in a, with no spaces.');
    if (a.length > MAX_A) return err('a', `${S(a.length)} letters is over the limit of ${S(MAX_A)} for a.`);
    if (b.length === 0) return err('b', 'Enter the string to find, for example yxyx.');
    if (!/^[a-z]+$/.test(b)) return err('b', 'Use only lowercase letters a to z in b, with no spaces.');
    if (b.length > MAX_B) return err('b', `${S(b.length)} letters is over the limit of ${S(MAX_B)} for b.`);
    return { ok: true, input: { a, b } };
  },
  oracle({ a, b }) {
    let best = -1;
    for (let offset = 0; offset < a.length; offset++) {
      let fits = true;
      for (let t = 0; t < b.length; t++) if (a[(offset + t) % a.length] !== b[t]) fits = false;
      if (!fits) continue;
      const copies = Math.ceil((offset + b.length) / a.length);
      if (best === -1 || copies < best) best = copies;
    }
    return best;
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Repeat a and slide b along every copy count',
    idea: 'If b fits anywhere in a, a, a, … it starts inside the first copy, so at most ceil(|b| / |a|) + 1 copies are ever needed. Try 1 copy, 2 copies, … up to that limit, and in each repeated text compare b against every window of its length.',
    watch: ['limit', 'k', 'text', 'start'],
    listing: `function solve({ a, b }) {
  const limit = Math.ceil(b.length / a.length) + 1;
  for (let k = 1; k <= limit; k++) {
    const text = a.repeat(k);
    for (let start = 0; start + b.length <= text.length; start++) {
      if (text.slice(start, start + b.length) === b) {
        return k;
      }
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Works out the most copies that could ever be needed.', 'A match can always be shifted to start inside the first copy, and then it ends within ceil(|b| / |a|) + 1 copies.', 'Math.ceil rounds up the copies b alone spans; one more covers a start part-way into a copy.', 'Without a limit the loop would never end when b cannot fit.', 'Bounding a search before starting it.'),
      N(3, 'Tries 1 copy, then 2, and so on up to the limit.', 'Counting up means the first success is the fewest copies.', 'k is the number of copies.', 'Jumping straight to the limit finds whether b fits but not the fewest copies.', 'Searching for the smallest working value.'),
      N(4, 'Builds a written out k times.', 'b has to be found inside this text.', 'repeat joins k copies.', 'Indexing a[j % |a|] avoids building the text, as the optimal does.', 'Building the text to search.'),
      N(5, 'Slides a window the length of b across the text.', 'b could start at any position where it still fits.', 'start runs while start + |b| stays inside the text.', 'Calling text.includes(b) does this search in one call.', 'Naive substring search.'),
      N(6, 'Checks whether the window equals b.', 'An equal window means b appears with k copies.', 'slice copies the window and === compares it.', 'Comparing letter by letter can stop at the first difference.', 'Naive substring search.'),
      N(7, 'Returns k, the copies used.', 'Smaller k were all tried first, so this is the fewest.', 'Ends the search at once.', 'Keeping the minimum of all matches gives the same k with more work.', 'Early exit on the first success.'),
      N(11, 'Reports that no number of copies contains b.', 'Beyond the limit, more copies only repeat windows already tried.', 'Returns the sentinel -1.', 'Returning 0 would be confused with "b is empty".', 'Signalling "impossible" with a sentinel.'),
    ],
    complexity: { time: 'O((m / n + 2) · (n + m) · m)', space: 'O(n + m)', reason: 'Up to m / n + 2 texts are built, each up to n + 2m letters long; every start position compares a window of m letters. The longest text needs O(n + m) memory.' },
  },
  optimal: {
    name: 'KMP over the endless repetition of a',
    idea: 'Build b\'s prefix table once. Then run KMP along a, a, a, … without building it: the letter at position j is a[j mod |a|]. A match can only start in the first copy, so scanning |a| + |b| - 1 letters is enough; the first time the whole of b is matched at position j, the copies needed are floor(j / |a|) + 1.',
    watch: ['n', 'm', 'lps', 'len', 'i', 'matched', 'j', 'ch'],
    listing: `function solve({ a, b }) {
  const n = a.length;
  const m = b.length;
  const lps = new Array(m).fill(0);
  let len = 0;
  for (let i = 1; i < m; i++) {
    while (len > 0 && b[i] !== b[len]) {
      len = lps[len - 1];
    }
    if (b[i] === b[len]) {
      len++;
    }
    lps[i] = len;
  }
  let matched = 0;
  for (let j = 0; j < n + m - 1; j++) {
    const ch = a[j % n];
    while (matched > 0 && ch !== b[matched]) {
      matched = lps[matched - 1];
    }
    if (ch === b[matched]) {
      matched++;
    }
    if (matched === m) {
      return Math.floor(j / n) + 1;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the length of a.', 'Positions in the endless text wrap around every n letters.', 'A const read once.', 'Reading a.length each time is the same.', 'Naming a value used many times.'),
      N(3, 'Stores the length of b.', 'A match is complete when m letters agree.', 'A const read once.', 'Reading b.length each time is the same.', 'Naming a value used many times.'),
      N(4, 'Makes b\'s prefix table, all zeros.', 'On a mismatch the scan falls back using it instead of starting over.', 'lps[i] will be the longest proper prefix of b[0..i] that is also its suffix.', 'Without it the scan would restart and become quadratic.', 'Setting up the KMP failure table.'),
      N(5, 'Starts the current border length at 0.', 'It is extended or shortened as b is read.', 'len is the border of b[0..i - 1].', 'Recomputing each border from scratch costs O(m²).', 'The state of the KMP table builder.'),
      N(6, 'Fills the table for every position of b after the first.', 'lps[0] is always 0.', 'i runs from 1 to m - 1.', 'A while loop with i++ only on progress is the other common form.', 'The main loop of the KMP table builder.'),
      N(7, 'Falls back while the next letter does not extend the border.', 'A shorter border might still be extended by b[i].', 'Stops when len is 0 or the letters agree.', 'Dropping straight to 0 would miss shorter borders.', 'The KMP fall-back step.'),
      N(8, 'Moves to the next shorter border.', 'It is the longest border of the current border.', 'len becomes lps[len - 1].', 'Trying len - 1, len - 2, … would be quadratic.', 'The KMP fall-back step.'),
      N(10, 'Checks whether b[i] extends the border.', 'Then the border ending at i is one longer.', 'Compares b[i] with b[len].', 'Comparing whole substrings would cost O(m) each time.', 'Extending a border by one letter.'),
      N(11, 'Grows the border by one.', 'The letters matched on the line above.', 'len increases by one.', 'Writing lps[i] = len + 1 directly is the same.', 'Extending a border by one letter.'),
      N(13, 'Records the border length for position i.', 'The scan below falls back with it.', 'lps[i] becomes len.', 'Recording before the fall-back would store a wrong value.', 'Filling the KMP failure table.'),
      N(15, 'Starts with nothing of b matched.', 'The scan has not read any text yet.', 'matched counts how many leading letters of b agree with the text just read.', 'Tracking start positions instead brings back the naive search.', 'The state of a KMP scan.'),
      N(16, 'Scans positions 0 to n + m - 2 of the endless text a, a, a, ….', 'A match can be moved to start inside the first copy, so it ends by position n + m - 2.', 'j is the position in the repeated text.', 'Scanning further only repeats earlier windows.', 'Bounding a scan over an infinite periodic text.'),
      N(17, 'Reads the text letter at position j without building the text.', 'Position j of a, a, a, … is letter j mod n of a.', 'The remainder wraps j back into a.', 'a.repeat(k) would cost O(n + m) memory, which this avoids.', 'Indexing a periodic string.'),
      N(18, 'Falls back while the text letter does not continue the match.', 'A shorter matched prefix of b may still continue with ch.', 'Stops when matched is 0 or the letters agree.', 'Restarting at 0 would miss overlapping matches.', 'The KMP fall-back step during a search.'),
      N(19, 'Shortens the match to the next border.', 'The text already read still matches that shorter prefix of b.', 'matched becomes lps[matched - 1].', 'Rescanning the text from the old start position would be quadratic.', 'The KMP fall-back step during a search.'),
      N(21, 'Checks whether the text letter continues the match.', 'Then one more letter of b is matched.', 'Compares ch with b[matched].', 'Comparing a whole window each time is the brute force.', 'Extending a match by one letter.'),
      N(22, 'Matches one more letter of b.', 'The letters agreed on the line above.', 'matched increases by one.', 'Recording the match start instead would need more bookkeeping.', 'Extending a match by one letter.'),
      N(24, 'Checks whether all of b is matched.', 'Then b ends at position j, the earliest possible end.', 'Compares matched with m.', 'Continuing to look for more matches is not needed: the first end gives the fewest copies.', 'Detecting a complete match.'),
      N(25, 'Returns the copies needed to reach position j.', 'Positions 0 to j span floor(j / n) + 1 copies of a.', 'Integer division by n, plus one.', 'Math.ceil((j + 1) / n) is the same number.', 'Converting a position into a count of blocks.'),
      N(28, 'Reports that b never appears.', 'No window starting in the first copy matched, so none can anywhere.', 'Returns the sentinel -1.', 'Scanning on would just repeat the same windows.', 'Signalling "impossible" with a sentinel.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'The table takes O(m) steps and the scan reads n + m - 1 letters, each step either moving j on or shortening matched. Only b\'s table is stored; the repeated text is never built.' },
  },
  teaching: {
    statement: 'Given two strings a and b of lowercase letters, find the smallest number of copies of a that, written one after another, contain b as a contiguous substring. If no number of copies works, return -1.',
    inputFormat: 'a: the string to repeat. b: the string to find.',
    outputFormat: 'One whole number: the fewest copies, or -1.',
    intuition: 'Any match of b in a, a, a, … can be shifted by whole copies until it starts inside the first copy. So only starts 0 to |a| - 1 matter, and the text never needs to be longer than |a| + |b| - 1 letters. Searching that text left to right, the first place b ends tells how many copies are needed.',
    bruteForce: 'Try 1, 2, … up to ceil(|b| / |a|) + 1 copies; in each repeated text compare b against every window. Simple, but quadratic in the lengths.',
    optimal: 'KMP: build b\'s prefix table, then scan a[j mod |a|] for j up to |a| + |b| - 2; at the first full match the answer is floor(j / |a|) + 1. O(|a| + |b|) time and O(|b|) memory.',
    edgeCases: [
      'b already inside a: the answer is 1.',
      'a and b of one letter each: 1 if they are equal, otherwise -1.',
      'b uses a letter a does not have: -1.',
      'b starts near the end of a copy and spills into two more: the answer is one more than |b| / |a| suggests.',
    ],
    mistakes: [
      'Stopping at ceil(|b| / |a|) copies and forgetting the one extra copy a misaligned start needs.',
      'Looping with no upper limit when b can never fit.',
      'Returning the number of copies at which the scan stopped instead of the copies needed to reach the end of the match.',
    ],
    hints: [
      'If b fits somewhere in the endless repetition, where can its first letter be moved to?',
      'Once you know where b ends, how many copies of a does that position cover?',
    ],
    interview: 'State the bound first: only ceil(|b| / |a|) or one more copies ever need checking. The repeat-and-includes version is accepted in most interviews; mention KMP (or Rabin-Karp) over the virtual text for a guaranteed linear bound and no copy of the text.',
  },
  examples: [
    { name: 'Spills over three copies', raw: { a: 'xy', b: 'yxyx' }, why: 'b starts at the second letter of the first copy and ends inside the third: xyxyxy, so 3.' },
    { name: 'Already inside a', raw: { a: 'kayak', b: 'ya' }, why: 'One copy is enough: ya sits in the middle of kayak.' },
    { name: 'Cannot fit', raw: { a: 'ab', b: 'aa' }, why: 'The repeated text always alternates a and b, so two a letters never meet: -1.' },
    { name: 'Fall-backs in the table and the scan', raw: { a: 'aaab', b: 'aab' }, why: 'b\'s table falls back at its b, and the scan falls back at the third a; the match fits in one copy.' },
    { name: 'One-letter strings', raw: { a: 'z', b: 'zzz' }, why: 'The smallest a: each copy adds one z, so 3 copies.' },
  ],
  generate(rand) {
    const letters = rand() < 0.6 ? 'ab' : 'abc';
    const pick = (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    const a = Array.from({ length: randInt(rand, 1, MAX_A) }, pick).join('');
    const m = randInt(rand, 1, MAX_B);
    if (rand() < 0.6) {
      const offset = randInt(rand, 0, a.length - 1);
      const b = Array.from({ length: m }, (_, t): string => a[(offset + t) % a.length] ?? 'a').join('');
      return { a, b };
    }
    return { a, b: Array.from({ length: m }, pick).join('') };
  },
});
