import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { word } from '../../../inputs.js';
import { N, S, page, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly text: string;
  readonly pattern: string;
}

const MAX_TEXT = 16;
const MAX_PATTERN = 8;
const LETTERS = /^[A-Za-z]+$/;

const header = solveNote(
  'returns the index where pattern first appears inside text (case-sensitive), or -1 if it never does',
  'text (where to search) and pattern (what to find)',
  'A plain function fits: two strings go in and one index comes out.',
  'Find-in-page, searching logs, spotting a keyword or a DNA motif in a longer sequence.',
);

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const n = input.text.length;
  const m = input.pattern.length;
  const start = typeof v['start'] === 'number' ? v['start'] : null;
  const k = typeof v['k'] === 'number' ? v['k'] : null;
  if (start !== null) {
    const shown = start + m <= n ? start : null;
    const at = shown !== null && k !== null && k < m ? [shown + k] : [];
    return textViz(
      [
        { label: 'text', text: input.text, hot: at, done: shown === null ? [] : Array.from({ length: k ?? 0 }, (_, q) => shown + q) },
        { label: 'pattern', text: shown === null ? input.pattern : ' '.repeat(shown) + input.pattern, hot: at },
      ],
      'the pattern slid under the text; matched letters are marked, the letter being compared is lit',
    );
  }
  const lps = Array.isArray(v['lps']) ? (v['lps'] as unknown[]).map(S).join('') : '';
  const i = typeof v['i'] === 'number' && v['i'] < n ? v['i'] : null;
  const j = typeof v['j'] === 'number' && v['j'] < m ? v['j'] : null;
  const kk = typeof v['k'] === 'number' && v['k'] < m ? v['k'] : null;
  const len = typeof v['len'] === 'number' && v['len'] < m ? v['len'] : null;
  const patternHot = i !== null ? (j === null ? [] : [j]) : [kk, len].filter((x): x is number => x !== null);
  return textViz(
    [
      { label: 'text', text: input.text, hot: i === null ? [] : [i] },
      { label: 'pattern', text: input.pattern, hot: patternHot },
      { label: 'lps', text: lps, hot: i === null && kk !== null ? [kk] : [] },
    ],
    'lps[k] = length of the longest proper prefix of pattern[0..k] that is also a suffix of it',
  );
}

export const findThePositionOfASubstringWithinAString = problem<In, number>({
  id: 'find-the-position-of-a-substring-within-a-string',
  title: 'Find the Position of a Substring within a String',
  source: restCredit(287, 'Find the Position of a Substring within a String', [
    tufPage('find-the-position-of-a-substring-within-a-string', 'Find the Position of a Substring within a String'),
    page(
      'TakeUForward article: "Find the index of the first occurrence in a string"',
      'https://takeuforward.org/blogs/data-structure-and-algorithm/find-the-index-of-first-occurrence-in-a-string',
    ),
  ]),
  family: 'string',
  catalogueIds: ['t0287'],
  fields: [
    { name: 'text', label: 'Text', hint: `Letters A–Z and a–z only, 1 to ${S(MAX_TEXT)} of them. Case matters.` },
    { name: 'pattern', label: 'Pattern', hint: `Letters A–Z and a–z only, 1 to ${S(MAX_PATTERN)} of them.` },
  ],
  limits: `text 1–${S(MAX_TEXT)} letters, pattern 1–${S(MAX_PATTERN)} letters, upper or lower case. (The original allows 100,000 letters each, where the O(N·M) scan becomes too slow.)`,
  parse(raw): Parsed<In> {
    const t = word(raw['text'], 'text', { min: 1, max: MAX_TEXT, alphabet: LETTERS, describe: 'letters A–Z and a–z' });
    if (!t.ok) return t;
    const p = word(raw['pattern'], 'pattern', { min: 1, max: MAX_PATTERN, alphabet: LETTERS, describe: 'letters A–Z and a–z' });
    if (!p.ok) return p;
    return { ok: true, input: { text: t.input, pattern: p.input } };
  },
  oracle({ text, pattern }) {
    return text.indexOf(pattern);
  },
  format: (o) => S(o),
  pic,
  brute: {
    name: 'Slide the pattern and compare letter by letter',
    idea: 'Try every starting position in the text where the pattern could fit. At each one, compare the pattern letter by letter and stop at the first mismatch. The first start where every letter matches is the answer. Up to (N - M + 1) · M comparisons.',
    watch: ['n', 'm', 'start', 'k'],
    listing: `function solve({ text, pattern }) {
  const n = text.length;
  const m = pattern.length;
  for (let start = 0; start + m <= n; start++) {
    let k = 0;
    while (k < m && text[start + k] === pattern[k]) {
      k++;
    }
    if (k === m) {
      return start;
    }
  }
  return -1;
}`,
    notes: [
      header,
      N(2, 'Stores the text length n.', 'It bounds the starting positions.', 'text.length read once and named.', 'Reading text.length in the loop condition works the same.', 'Naming sizes used in bounds.'),
      N(3, 'Stores the pattern length m.', 'A full match means m letters agreed.', 'pattern.length read once and named.', 'Reading pattern.length each time works the same.', 'Naming sizes used in bounds.'),
      N(4, 'Tries each start where the whole pattern still fits.', 'Starting closer than m letters from the end can never match; scanning in order finds the first match first.', 'start runs while start + m <= n; if the pattern is longer than the text, the loop never runs.', 'Running start up to n - 1 would read past the end of the text.', 'The outer loop of naive string matching.'),
      N(5, 'Starts counting matched letters at this start.', 'k is how far the pattern agrees with the text from start.', 'A fresh counter for every start.', 'Comparing text.slice(start, start + m) === pattern does the same in one line, hiding the work.', 'Measuring the length of a match.'),
      N(6, 'Keeps going while letters match.', 'One mismatch is enough to reject this start.', 'k < m is checked first so pattern[k] is never read past its end.', 'A for loop with a break on mismatch is the same.', 'Extending a match letter by letter.'),
      N(7, 'Counts one more matched letter.', 'The pattern agrees with the text one letter further.', 'k grows by one each matched letter.', 'Nothing simpler: the counter must grow.', 'Extending a match.'),
      N(9, 'Checks whether every letter of the pattern matched.', 'k reaches m only when no mismatch stopped the loop.', 'Compares the counter with the pattern length.', 'A boolean flag set inside the loop would do the same.', 'Telling a full match from a partial one.'),
      N(10, 'Returns this start: the first place the pattern occurs.', 'Starts are tried left to right, so this is the earliest one.', 'Stops the search at once.', 'Collecting all matches would need a list instead.', 'Early exit on the first success.'),
      N(13, 'Returns -1: the pattern occurs nowhere.', 'Every possible start was rejected.', 'Reached only after the loop ends without returning.', 'Returning null would also signal "not found"; -1 is the usual contract.', 'The "not found" end of a search.'),
    ],
    complexity: { time: 'O(N · M)', space: 'O(1)', reason: 'Up to N - M + 1 starts, each comparing up to M letters; only a few counters are stored.' },
  },
  optimal: {
    name: 'KMP: never move backwards in the text',
    idea: 'First build lps: for each prefix of the pattern, the length of its longest proper prefix that is also its suffix. Then scan the text once with j = letters of the pattern matched so far. On a mismatch, fall back to j = lps[j - 1], the longest shorter match that is still valid, instead of restarting, so the text index never moves back. O(N + M) in all.',
    watch: ['m', 'lps', 'len', 'k', 'j', 'i'],
    listing: `function solve({ text, pattern }) {
  const m = pattern.length;
  const lps = new Array(m).fill(0);
  let len = 0;
  for (let k = 1; k < m; k++) {
    while (len > 0 && pattern[k] !== pattern[len]) {
      len = lps[len - 1];
    }
    if (pattern[k] === pattern[len]) {
      len++;
    }
    lps[k] = len;
  }
  let j = 0;
  for (let i = 0; i < text.length; i++) {
    while (j > 0 && text[i] !== pattern[j]) {
      j = lps[j - 1];
    }
    if (text[i] === pattern[j]) {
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
      N(2, 'Stores the pattern length m.', 'A full match means j reaches m.', 'pattern.length read once and named.', 'Reading pattern.length each time works the same.', 'Naming a size used in bounds.'),
      N(3, 'Creates lps, one entry per pattern letter, all 0.', 'lps[k] says how much of a match survives a mismatch after pattern[0..k] matched.', 'new Array(m).fill(0); lps[0] is always 0 (a proper prefix of one letter is empty).', 'Recomputing the fallback on every mismatch would bring back the slow scan.', 'Preprocessing the pattern once, searching many times.'),
      N(4, 'Starts len, the length of the current border, at 0.', 'len is the longest prefix of the pattern that ends at the letter before k.', 'A counter that grows on a match and falls back on a mismatch.', 'Recomputing borders from scratch for each k would cost O(M²).', 'The running state of the prefix-function build.'),
      N(5, 'Walks the pattern from its second letter.', 'Each position gets its lps value from the one before it.', 'k runs from 1 to m - 1; lps[0] stays 0.', 'Starting at 0 would match the letter with itself and give a wrong lps.', 'Building a table left to right.'),
      N(6, 'Falls back while the next letter does not extend the current border.', 'A shorter border might still be extendable by pattern[k].', 'Stops when len is 0 or the letters match.', 'Restarting len at 0 would miss shorter borders and give wrong values.', 'The fallback chain of the prefix function.'),
      N(7, 'Shrinks len to the next shorter border.', 'lps[len - 1] is the longest border of the border, the next candidate.', 'len becomes lps[len - 1].', 'Trying every shorter length one by one is correct but slow.', 'Following failure links.'),
      N(9, 'Checks whether pattern[k] extends the current border.', 'If it does, the border ending at k is one letter longer.', 'Compares pattern[k] with pattern[len].', 'Nothing simpler decides it.', 'Extending a prefix match.'),
      N(10, 'Lengthens the border by one.', 'The prefix of length len + 1 now ends at k.', 'len grows by one.', 'Nothing simpler: the counter must grow.', 'Extending a prefix match.'),
      N(12, 'Records lps[k], the border length at k.', 'The search phase reads it when a mismatch happens after pattern[0..k] matched.', 'Stores the current len.', 'Storing len - 1 is a different convention; this one keeps lengths.', 'Filling a table entry.'),
      N(14, 'Starts j, the number of pattern letters matched so far, at 0.', 'The text scan begins with nothing matched.', 'A counter between 0 and m.', 'Tracking a start position instead would need moving back in the text.', 'The running state of the KMP scan.'),
      N(15, 'Reads the text once, left to right.', 'KMP never moves back in the text; that is where its speed comes from.', 'i runs over every index of text.', 'Restarting at start + 1 after a mismatch is the slow version.', 'A single pass over the input.'),
      N(16, 'Falls back while text[i] cannot extend the current match.', 'A shorter match that is also a prefix of the pattern might still be extendable.', 'Stops when j is 0 or the letters match.', 'Setting j to 0 at once would miss overlapping matches.', 'Following failure links during a search.'),
      N(17, 'Shrinks the match to the next shorter valid one.', 'lps[j - 1] letters at the end of the current match are also the pattern\'s first letters.', 'j becomes lps[j - 1].', 'Re-comparing those letters again would waste work.', 'Following failure links.'),
      N(19, 'Checks whether text[i] continues the match.', 'If it does, one more pattern letter is matched.', 'Compares text[i] with pattern[j].', 'Nothing simpler decides it.', 'Extending a match.'),
      N(20, 'Counts one more matched letter.', 'The match now covers j + 1 letters of the pattern.', 'j grows by one on a match.', 'Nothing simpler: the counter must grow.', 'Extending a match.'),
      N(22, 'Checks whether the whole pattern has been matched.', 'j reaching m means pattern ends at index i of the text.', 'Compares j with m.', 'Checking before the extension would be one letter late.', 'Detecting a complete match.'),
      N(23, 'Returns where the match starts: i - m + 1.', 'The match ends at i and is m letters long; it is the first because the scan goes left to right.', 'Simple index arithmetic.', 'To find every match, set j = lps[j - 1] and keep going.', 'Reporting the start of a found window.'),
      N(26, 'Returns -1: the pattern never appeared.', 'The whole text was read without j reaching m.', 'Reached only after the loop ends.', 'Returning null would also mean "not found"; -1 is the contract.', 'The "not found" end of a search.'),
    ],
    complexity: { time: 'O(N + M)', space: 'O(M)', reason: 'Building lps takes O(M) and the scan O(N): j rises at most once per letter and every fall-back undoes an earlier rise. lps holds M numbers.' },
  },
  teaching: {
    statement: 'Given a text and a pattern, both made of English letters, return the index in the text where the pattern first appears as a contiguous block. Upper and lower case are different letters. If the pattern does not appear, return -1.',
    inputFormat: 'text: the string to search in. pattern: the string to look for. Both contain only the letters A–Z and a–z.',
    outputFormat: 'One whole number: the first index where pattern starts inside text (counting from 0), or -1 if it never does.',
    intuition: 'The plain way slides the pattern one step at a time and compares from scratch. After a partial match, though, you already know the text letters you just read: they are the pattern\'s own first letters. Precomputing how much of the pattern overlaps with itself (the lps table) tells you how far you can keep the match instead of starting over.',
    bruteForce: 'Try every start and compare letter by letter until a mismatch: O(N · M) time, O(1) memory.',
    optimal: 'KMP: build the lps table in O(M), then scan the text once, falling back through lps on a mismatch: O(N + M) time, O(M) memory.',
    edgeCases: [
      'A pattern longer than the text: no start fits, so -1.',
      'One-letter text and pattern: 0 if equal, otherwise -1.',
      'Case matters: "Nan" does not occur in "banana".',
      'Matches that overlap a failed attempt, like AAAB inside AAAAB, need the fallback rather than a restart.',
      'At the full limit of 100,000 letters, the O(N · M) scan is too slow on repetitive input.',
    ],
    mistakes: [
      'Letting the start run to n - 1, reading past the end of the text.',
      'Resetting the match to 0 on every mismatch in KMP, which misses overlapping matches.',
      'Comparing case-insensitively when the problem says case matters.',
      'Building lps starting from k = 0, which makes every entry wrong.',
    ],
    hints: [
      'After matching 5 letters and then failing, what do you already know about the last 5 text letters?',
      'How long is the longest prefix of the pattern that is also a suffix of the part you matched?',
      'Can you precompute that for every prefix of the pattern before looking at the text?',
    ],
    interview: 'Start with the O(N · M) sliding comparison, then explain why it is slow on input like AAAA…AB. Present KMP (or the Z-function, or Rabin–Karp with a rolling hash) for O(N + M). Be ready to build the lps table by hand for a small pattern. The repo also has a separate problem on the lps table alone (kmp-lps).',
  },
  examples: [
    { name: 'Match near the end', raw: { text: 'StarDustStars', pattern: 'Stars' }, why: '"Star" also appears at index 0 but is not followed by "s"; the full pattern starts at 8.' },
    { name: 'Overlapping attempt needs a fallback', raw: { text: 'AAAAB', pattern: 'AAAB' }, why: 'The first attempt fails at the B; KMP keeps "AA" matched instead of restarting, and the match starts at 1.' },
    { name: 'Case matters', raw: { text: 'banana', pattern: 'Nan' }, why: '"nan" is in the text but "Nan" with a capital N is not, so -1.' },
    { name: 'Pattern longer than text', raw: { text: 'ab', pattern: 'abc' }, why: 'No start position can hold three letters, so -1 at once.' },
    { name: 'Single letters', raw: { text: 'Q', pattern: 'Q' }, why: 'The smallest input; the pattern is the whole text, at index 0.' },
  ],
  generate(rand) {
    const alphabet = rand() < 0.5 ? 'ab' : 'abAB';
    const pick = (len: number): string => {
      let s = '';
      for (let q = 0; q < len; q++) s += alphabet.charAt(randInt(rand, 0, alphabet.length - 1));
      return s;
    };
    const text = pick(randInt(rand, 1, MAX_TEXT));
    if (rand() < 0.5 && text.length > 0) {
      const from = randInt(rand, 0, text.length - 1);
      const to = Math.min(text.length, from + randInt(rand, 1, MAX_PATTERN));
      return { text, pattern: text.slice(from, to) };
    }
    return { text, pattern: pick(randInt(rand, 1, MAX_PATTERN)) };
  },
});
