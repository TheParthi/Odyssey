import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly haystack: string;
  readonly needle: string;
}

const header = solveNote(
  'returns the index where needle first appears inside haystack, or -1 when it never does',
  'haystack and needle',
  'A plain function is enough; the answer is a single index.',
  'Text search: finding a keyword in a document, a tag in a log line, a pattern in a gene.',
);

const MAX_HAY = 20;
const MAX_NEEDLE = 8;

const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);
const n = (v: unknown): number | null => (typeof v === 'number' ? v : null);

/** Haystack and needle, with the current window lined up under the haystack. */
function scanPic(input: In, start: number | null, j: number | null, at: number | null): Viz {
  const pad = start === null ? '' : ' '.repeat(Math.max(0, start));
  const matched = start === null || j === null ? [] : range(start, start + j);
  return textViz(
    [
      { label: 'haystack', text: input.haystack, hot: at === null ? [] : [at], done: matched },
      { label: 'needle', text: pad + input.needle, hot: at === null ? [] : [at], done: matched },
    ],
    'characters, by index in haystack',
  );
}

export const implementStrstr = problem<In, number>({
  id: 'implement-strstr',
  title: 'Implement strStr()',
  source: restCredit(1072, 'Implement strStr()', [tufPage('implement-strstr', 'Implement strStr()')]),
  family: 'string',
  catalogueIds: ['t1072'],
  fields: [
    { name: 'haystack', label: 'Text (haystack)', hint: `1 to ${String(MAX_HAY)} lowercase letters a–z.` },
    { name: 'needle', label: 'Pattern (needle)', hint: `1 to ${String(MAX_NEEDLE)} lowercase letters a–z.` },
  ],
  limits: `haystack 1–${String(MAX_HAY)} letters, needle 1–${String(MAX_NEEDLE)} letters, lowercase a–z only. (The original allows up to 10,000 letters each; small strings keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const h = word(raw['haystack'], 'haystack', { min: 1, max: MAX_HAY, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!h.ok) return h;
    const nd = word(raw['needle'], 'needle', { min: 1, max: MAX_NEEDLE, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!nd.ok) return nd;
    return { ok: true, input: { haystack: h.input, needle: nd.input } };
  },
  oracle({ haystack, needle }) {
    for (let s = 0; s + needle.length <= haystack.length; s++) if (haystack.substring(s, s + needle.length) === needle) return s;
    return -1;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = n(v['i']);
    const j = n(v['j']);
    return scanPic(input, i, j, i !== null && j !== null && i + j < input.haystack.length ? i + j : null);
  },
  brute: {
    name: 'Try every starting position',
    idea: 'Line the needle up under every position of the haystack in turn and compare letter by letter until a mismatch or a full match. Each failed attempt can cost up to m comparisons, so the total is about n × m.',
    watch: ['n', 'm', 'i', 'j'],
    listing: `function solve({ haystack, needle }) {
  const n = haystack.length;
  const m = needle.length;
  for (let i = 0; i + m <= n; i++) {
    let j = 0;
    while (j < m && haystack[i + j] === needle[j]) {
      j++;
    }
    if (j === m) {
      return i;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the haystack length as n.', 'The loop bound needs it on every pass, so it gets a short name.', 'Reads the length property of the string once.', 'Writing haystack.length in the loop works too, just longer.', 'Naming sizes before nested loops.'),
      N(3, 'Stores the needle length as m.', 'A match is complete exactly when m letters agree in a row.', 'Reads the length property of the needle once.', 'Comparing j with needle.length each time works equally well.', 'Naming the pattern length for a search.'),
      N(4, 'Tries every start i where the whole needle still fits.', 'A start later than n - m would run past the end of the haystack.', 'i + m <= n keeps the last tried window inside the text.', 'Looping to n and checking bounds inside also works but wastes passes.', 'Sliding a fixed-length window over a text.'),
      N(5, 'Resets j, the count of letters matched at this start.', 'Every new start begins with nothing matched yet.', 'j is both a count and the needle index to compare next.', 'Remembering earlier matches is the idea of the optimal approach, not this one.', 'Restarting a comparison from scratch.'),
      N(6, 'Keeps comparing while letters agree and the needle is not used up.', 'The first mismatch means this start cannot be the answer.', 'haystack[i + j] is lined up under needle[j]; j < m is checked first.', 'Using substring and === hides the same letter-by-letter work.', 'Comparing two sequences until they differ.'),
      N(7, 'Counts one more matching letter.', 'The next pass compares the following pair of letters.', 'j grows by one, moving along both strings at once.', 'Moving a separate haystack pointer gives the same result with one more variable.', 'Advancing through a match.'),
      N(9, 'Checks whether all m letters matched.', 'The while loop also stops on a mismatch, so its exit alone says nothing.', 'j reached m only if no mismatch happened.', 'A boolean flag set inside the loop is the longer alternative.', 'Telling a full match from an early stop.'),
      N(10, 'Returns i, the first start that matched.', 'Starts are tried left to right, so the first match is the earliest.', 'The function ends here; later starts are never tried.', 'Collecting all matches would keep looping instead.', 'Returning the first hit of a search.'),
      N(13, 'Returns -1: no start matched.', 'Every possible window was compared and none was equal to the needle.', 'Also reached at once when the needle is longer than the haystack.', 'Throwing an error would force callers to catch a normal outcome.', 'The "not found" result of a search.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'Up to n - m + 1 starts, each comparing up to m letters; only two counters are stored.' },
  },
  optimal: {
    name: 'KMP: never re-read the haystack',
    idea: 'First build lps: for every prefix of the needle, the length of its longest proper prefix that is also its suffix. Then scan the haystack once; on a mismatch, slide the needle so that the part already matched that can still be useful stays matched, instead of starting over.',
    watch: ['m', 'lps', 'len', 'i', 'j'],
    pic(v, input, line) {
      const i = n(v['i']);
      if (line <= 13) {
        return { kind: 'text', text: input.needle, i: line === 2 || line === 3 || line === 4 ? null : i, j: n(v['len']), table: Array.isArray(v['lps']) ? (v['lps'] as number[]) : [], tableLabel: 'lps (longest prefix that is also a suffix)' };
      }
      const j = n(v['j']) ?? 0;
      return scanPic(input, i === null ? null : i - j, j, i !== null && i < input.haystack.length ? i : null);
    },
    listing: `function solve({ haystack, needle }) {
  const m = needle.length;
  const lps = new Array(m).fill(0);
  let len = 0;
  for (let i = 1; i < m; i++) {
    while (len > 0 && needle[i] !== needle[len]) {
      len = lps[len - 1];
    }
    if (needle[i] === needle[len]) {
      len++;
    }
    lps[i] = len;
  }
  let j = 0;
  for (let i = 0; i < haystack.length; i++) {
    while (j > 0 && haystack[i] !== needle[j]) {
      j = lps[j - 1];
    }
    if (haystack[i] === needle[j]) {
      j++;
    }
    if (j === m) {
      return i - m + 1;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the needle length as m.', 'Both phases compare against it: building lps and spotting a full match.', 'Reads the length property once.', 'needle.length everywhere would work, only longer to read.', 'Naming the pattern length.'),
      N(3, 'Creates lps, one zero per needle letter.', 'lps[i] will say how much of the needle is still matched after a mismatch past position i.', 'new Array(m).fill(0) makes m zeros; lps[0] stays 0 by definition.', 'A Z-array is another way to precompute the same kind of overlap.', 'The failure table of KMP.'),
      N(4, 'Starts len at 0: no prefix matched yet.', 'len is the length of the prefix that currently also ends at position i.', 'It only grows by one per letter, and shrinks by jumping back through lps.', 'Recomputing each lps value from scratch would cost O(m²).', 'The running border length while building lps.'),
      N(5, 'Visits every needle position i from 1 on.', 'Each position gets its lps value; position 0 is always 0.', 'i runs to the last letter of the needle.', 'Starting at 0 would match the letter with itself and give a wrong value.', 'Filling a prefix table left to right.'),
      N(6, 'Falls back while the next letter does not extend the current prefix.', 'A longer border failed, so try the next shorter border that is still valid.', 'len > 0 stops the fallback at the empty prefix.', 'Dropping straight to 0 would miss shorter overlaps and give wrong lps values.', 'The fallback chain of KMP.'),
      N(7, 'Jumps len back to the next shorter border.', 'lps[len - 1] is the longest border of the prefix just matched, already computed.', 'One table read replaces re-comparing those letters.', 'Decreasing len by one at a time is slower and incorrect for some patterns.', 'Following the failure links.'),
      N(9, 'Checks whether needle[i] extends the current prefix.', 'If it does, the border ending here is one letter longer.', 'Compares the letter at i with the letter right after the prefix.', 'Folding this into the while loop makes the listing harder to follow.', 'Extending a match by one letter.'),
      N(10, 'Grows len by one.', 'The prefix of length len + 1 now also ends at position i.', 'A simple increment.', 'Nothing else is needed; the table entry is written next.', 'Extending the current border.'),
      N(12, 'Writes lps[i], the border length at position i.', 'The search phase reads it after mismatches.', 'Stores the current len, which may be 0.', 'Storing it before the if would record the wrong length.', 'Recording a prefix-table entry.'),
      N(14, 'Starts j at 0: no needle letters matched in the haystack yet.', 'j is how many needle letters currently line up with the haystack ending at i.', 'It plays the same role as len did, but against the haystack.', 'Keeping a start index instead would need to move back on mismatch.', 'Opening the KMP search phase.'),
      N(15, 'Reads every haystack letter once, left to right.', 'KMP never moves back in the haystack, which is where the speed comes from.', 'i runs over every haystack index.', 'The brute force re-reads letters after each failed start.', 'A single pass over a text.'),
      N(16, 'Slides the needle while its next letter does not match haystack[i].', 'The matched part may still overlap a shorter prefix that could continue.', 'j > 0 stops at an empty match.', 'Resetting j to 0 would miss matches that overlap the failed one.', 'Mismatch handling in KMP.'),
      N(17, 'Jumps j back using the lps table.', 'lps[j - 1] letters of the needle are still known to match the haystack.', 'One table read; no haystack letter is re-read.', 'Moving the start forward by one and re-comparing is the brute force.', 'Following a failure link during the search.'),
      N(19, 'Checks whether haystack[i] matches the next needle letter.', 'A match extends the current partial match.', 'Compares the letter at i with needle[j].', 'Comparing before the fallback would mis-handle mismatches.', 'Extending a partial match.'),
      N(20, 'Counts one more matched letter.', 'The partial match now ends at i and is one letter longer.', 'A simple increment of j.', 'Nothing more is needed until j reaches m.', 'Growing a match.'),
      N(22, 'Checks whether the whole needle is matched.', 'A full match ending at i means the needle starts at i - m + 1.', 'j can only reach m by matching every letter.', 'Checking after the loop would only find matches at the very end.', 'Detecting a completed pattern.'),
      N(23, 'Returns the start of the first match.', 'The haystack is scanned left to right, so this is the earliest match.', 'The match ends at i and has m letters, so it starts at i - m + 1.', 'Returning i would give the end position instead of the start.', 'Reporting the first occurrence.'),
      N(26, 'Returns -1: the needle never fully matched.', 'The whole haystack was read without j reaching m.', 'Also the answer when the needle is longer than the haystack.', 'An exception would make a normal outcome look like an error.', 'The "not found" result.'),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Building lps takes O(m) because len falls back at most as often as it grew; the scan reads each of the n letters once with the same argument. lps holds m numbers.' },
  },
  teaching: {
    statement: 'Given a text called haystack and a shorter pattern called needle, both made of lowercase letters, return the index in haystack where the needle first appears as a block of consecutive letters. If it never appears, return -1.',
    inputFormat: 'haystack: a string of lowercase letters. needle: a string of lowercase letters, at least one letter long.',
    outputFormat: 'One integer: the 0-based start of the first occurrence, or -1.',
    intuition: 'Lining the needle up at every start works but repeats work: after matching several letters and then failing, the brute force forgets what it saw. If the matched part ends with a copy of the needle\'s own beginning, the search can continue from there. The lps table records that overlap for every prefix of the needle.',
    bruteForce: 'Try every start and compare letter by letter: O(n·m) time, O(1) memory.',
    optimal: 'Knuth–Morris–Pratt: build the lps table in O(m), then scan the haystack once, falling back through lps on mismatch: O(n + m) time, O(m) memory.',
    edgeCases: ['The needle is longer than the haystack → -1 without any comparison.', 'The needle equals the haystack → 0.', 'The needle appears several times → only the first start counts.', 'Overlapping partial matches such as "aab" in "aaab" → the fallback must not skip the real match.'],
    mistakes: ['Looping i up to n instead of n - m and reading past the end.', 'Resetting the match to 0 on every mismatch in KMP, which misses overlapping matches.', 'Returning the end index (i) instead of the start (i - m + 1).'],
    hints: ['After matching some letters and then failing, which earlier start positions could still work?', 'For each prefix of the needle, how long is the longest part that is both its beginning and its end?'],
    interview: 'Mention the brute force first and its O(n·m) worst case (for example many "a"s ending in "b"). Then KMP for a guaranteed O(n + m); Rabin–Karp with a rolling hash is another accepted answer if you discuss collisions.',
  },
  examples: [
    { name: 'Overlap forces a fallback', raw: { haystack: 'aaab', needle: 'aab' }, why: 'The first try fails on the third letter; KMP keeps "a" matched and finds the needle at 1.' },
    { name: 'Found in the middle', raw: { haystack: 'raindrop', needle: 'drop' }, why: 'A plain match starting at index 4.' },
    { name: 'Not present', raw: { haystack: 'pepper', needle: 'pea' }, why: 'Partial matches of "pe" happen, but "pea" never appears: -1.' },
    { name: 'Needle longer than haystack', raw: { haystack: 'cat', needle: 'cats' }, why: 'No window fits, so the answer is -1 straight away.' },
    { name: 'Repeating pattern', raw: { haystack: 'abababc', needle: 'ababc' }, why: 'The lps table [0, 0, 1, 2, 0] lets the scan reuse "ab" after a mismatch; the match starts at 2.' },
    { name: 'Single letters', raw: { haystack: 'z', needle: 'z' }, why: 'The smallest input: the needle is the whole haystack, at index 0.' },
  ],
  generate(rand) {
    const letters = rand() < 0.6 ? 'ab' : 'abc';
    const len = randInt(rand, 1, 16);
    let haystack = '';
    for (let k = 0; k < len; k++) haystack += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    let needle = '';
    if (rand() < 0.5 && haystack.length > 0) {
      const from = randInt(rand, 0, haystack.length - 1);
      needle = haystack.slice(from, from + randInt(rand, 1, MAX_NEEDLE));
    } else {
      const m = randInt(rand, 1, 5);
      for (let k = 0; k < m; k++) needle += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    }
    return { haystack, needle };
  },
});
