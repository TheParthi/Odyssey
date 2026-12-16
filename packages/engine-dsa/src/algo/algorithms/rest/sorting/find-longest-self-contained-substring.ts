import { word } from '../../../inputs.js';
import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns the length of the longest proper substring whose letters appear nowhere else in s, or -1',
  's',
  'A plain function fits: one string in, one length out.',
  'Splitting text or logs into chunks that share no symbols with the rest, as in partitioning tasks by the resources they touch.',
);

function draw(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = typeof v['i'] === 'number' ? v['i'] : null;
  const j = typeof v['j'] === 'number' ? v['j'] : null;
  const k = typeof v['k'] === 'number' ? v['k'] : null;
  const hot: number[] = [];
  const done: number[] = [];
  if (i !== null && j !== null && j >= i) {
    for (let p = i; p <= j && p < input.s.length; p++) done.push(p);
  }
  if (k !== null && k < input.s.length) hot.push(k);
  else if (j !== null && j < input.s.length) hot.push(j);
  else if (i !== null && i < input.s.length) hot.push(i);
  return textViz([{ label: 's', text: input.s, hot, done }], 'the candidate substring is shaded');
}

export const findLongestSelfContainedSubstring = problem<In, number>({
  id: 'find-longest-self-contained-substring',
  title: 'Find Longest Self-Contained Substring',
  source: restCredit(532, 'Find Longest Self-Contained Substring', [
    tufPage('find-longest-self-contained-substring', 'Find Longest Self-Contained Substring'),
    doocs(3104, 'Find Longest Self-Contained Substring'),
    leetcode('find-longest-self-contained-substring', 3104, 'Find Longest Self-Contained Substring'),
  ]),
  family: 'string',
  catalogueIds: ['t0532'],
  fields: [{ name: 's', label: 'String s', hint: '2 to 10 lowercase letters a–z.' }],
  limits: '2–10 lowercase letters. (The original allows up to 50,000 letters.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 2, max: 10, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    let best = -1;
    for (let a = 0; a < s.length; a++) {
      for (let z = a + 1; z <= s.length; z++) {
        if (z - a === s.length) continue;
        const inside = new Set(s.slice(a, z));
        const outside = s.slice(0, a) + s.slice(z);
        if (![...outside].some((c) => inside.has(c))) best = Math.max(best, z - a);
      }
    }
    return best;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Check every substring letter by letter',
    idea: 'Note where each letter first and last appears. Then try every substring s[i..j] shorter than s, and check each of its letters: the letter\'s first and last appearance must both lie inside [i, j]. About n² substrings, each checked in up to n steps.',
    watch: ['i', 'j', 'k', 'ok', 'best', 'first', 'last'],
    listing: `function solve({ s }) {
  const first = {};
  const last = {};
  let best = -1;
  let i = 0;
  let j = 0;
  let k = 0;
  let ok = true;
  for (i = 0; i < s.length; i++) {
    if (first[s[i]] === undefined) {
      first[s[i]] = i;
    }
    last[s[i]] = i;
  }
  for (i = 0; i < s.length; i++) {
    for (j = i; j < s.length; j++) {
      ok = j - i + 1 < s.length;
      for (k = i; k <= j && ok; k++) {
        if (first[s[k]] < i || last[s[k]] > j) {
          ok = false;
        }
      }
      if (ok && j - i + 1 > best) {
        best = j - i + 1;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates first, the first index of every letter.', 'A letter can only be inside the substring if its first appearance is inside too.', 'A plain object keyed by letter.', 'An array of 26 numbers indexed by char code works the same.', 'Recording first occurrences.'),
      N(3, 'Creates last, the last index of every letter.', 'Likewise its last appearance must be inside the substring.', 'A plain object keyed by letter.', 'Scanning s again for each check would cost far more.', 'Recording last occurrences.'),
      N(4, 'Starts best at -1, the answer when nothing qualifies.', 'The problem asks for -1 when no proper substring is self-contained.', 'Any real length is at least 1, so the first valid one replaces it.', 'Starting at 0 would wrongly report 0 for "none".', 'A running maximum with a "none" sentinel.'),
      N(5, 'Declares i, the start of the substring.', 'Declared up front so the panel shows it throughout.', 'The loops below set it.', 'A let in the for header would hide it before the loop.', 'Setting up loop counters.'),
      N(6, 'Declares j, the end of the substring.', 'The middle loop moves it.', 'Set by the middle loop.', 'Same reason as i.', 'Setting up loop counters.'),
      N(7, 'Declares k, the letter being checked.', 'The inner loop moves it across s[i..j].', 'Set by the inner loop.', 'Same reason as i.', 'Setting up loop counters.'),
      N(8, 'Declares ok, whether the current substring still qualifies.', 'The verdict is built letter by letter.', 'Reset for every substring.', 'A helper function returning a boolean would hide the steps.', 'A flag gathered over a loop.'),
      N(9, 'Walks s once to record first and last indices.', 'Both tables are needed before any substring can be judged.', 'i runs over every index.', 'Two separate passes (one from each end) would work too.', 'Building lookup tables before a search.'),
      N(10, 'Checks whether this letter has not been seen before.', 'Only the earliest index should be kept as first.', 'undefined means the key is missing.', 'Using the in operator reads the same.', 'Recording only the first sighting.'),
      N(11, 'Records the first index of this letter.', 'This is the earliest place it appears.', 'first[letter] = i.', 'Overwriting every time would keep the last index instead.', 'Storing a first occurrence.'),
      N(13, 'Records the latest index of this letter.', 'Each later sighting overwrites it, so it ends as the last index.', 'last[letter] = i, every time.', 'Guarding it would keep the first index instead.', 'Storing a last occurrence.'),
      N(15, 'Tries every start i.', 'Every substring has one start.', 'i runs over every index.', 'Only first-occurrence starts can work; the faster version uses that.', 'The outer loop of an all-substrings search.'),
      N(16, 'Tries every end j from i onward.', 'Each (i, j) is one substring s[i..j].', 'j runs from i to the last index.', 'Starting j at i + 1 would skip one-letter substrings.', 'The middle loop of an all-substrings search.'),
      N(17, 'Starts the verdict: the substring must be shorter than s.', 'The whole string is never allowed, so it fails straight away.', 'ok is true only when the length j - i + 1 is less than n.', 'Checking this after the letter loop would waste the letter checks.', 'Applying a cheap rule before an expensive one.'),
      N(18, 'Checks each letter of s[i..j] while the verdict holds.', 'One letter that also lives outside is enough to fail.', 'The loop stops early once ok becomes false.', 'Checking every letter regardless would give the same answer more slowly.', 'Validating every element of a window.'),
      N(19, 'Checks whether this letter also appears outside [i, j].', 'If its first is before i or its last is after j, a copy lives outside.', 'Two comparisons against the tables.', 'Searching the rest of s with indexOf would cost O(n) per letter.', 'Testing containment with first/last indices.'),
      N(20, 'Marks the substring as not self-contained.', 'A shared letter breaks the rule.', 'The inner loop then stops.', 'A break would do the same.', 'Recording a failed check.'),
      N(23, 'Checks whether the substring qualifies and beats the best.', 'Only valid substrings count, and only a longer one improves the answer.', 'Both conditions must hold.', 'Math.max inside an if (ok) is the same in two steps.', 'Filtering and keeping the best in one test.'),
      N(24, 'Records the new longest length.', 'It is the longest self-contained substring so far.', 'best becomes j - i + 1.', 'Storing i and j too would let the substring itself be printed.', 'Updating a running maximum.'),
      N(28, 'Returns the longest length, or -1.', 'Every proper substring has been judged.', 'best is still -1 when none qualified.', 'Returning the substring would be a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(Σ)', reason: 'About n²/2 substrings, each checked letter by letter in up to n steps. The two tables hold one entry per distinct letter (Σ = 26).' },
  },
  optimal: {
    name: 'Start only at first occurrences, extend to the furthest last',
    idea: 'A self-contained substring must start where its first letter first appears, so there are at most 26 useful starts. From each, extend right keeping mx, the furthest last occurrence of any letter taken in; stop if a letter appeared before the start. Whenever the end reaches mx, the substring is closed: record it if it is not all of s.',
    watch: ['i', 'j', 'mx', 'best', 'first', 'last'],
    listing: `function solve({ s }) {
  const first = {};
  const last = {};
  let best = -1;
  let i = 0;
  let j = 0;
  let mx = 0;
  for (i = 0; i < s.length; i++) {
    if (first[s[i]] === undefined) {
      first[s[i]] = i;
    }
    last[s[i]] = i;
  }
  for (i = 0; i < s.length; i++) {
    if (first[s[i]] !== i) {
      continue;
    }
    mx = last[s[i]];
    for (j = i; j < s.length; j++) {
      if (first[s[j]] < i) {
        break;
      }
      mx = Math.max(mx, last[s[j]]);
      if (mx === j && j - i + 1 < s.length) {
        best = Math.max(best, j - i + 1);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates first, the first index of every letter.', 'Starts are only useful at first occurrences, and letters seen before the start rule a substring out.', 'A plain object keyed by letter.', 'An array of 26 numbers indexed by char code is the same.', 'Recording first occurrences.'),
      N(3, 'Creates last, the last index of every letter.', 'A substring that takes a letter in must reach that letter\'s last appearance.', 'A plain object keyed by letter.', 'Re-scanning s for each letter would cost O(n) each time.', 'Recording last occurrences.'),
      N(4, 'Starts best at -1, the answer when nothing qualifies.', 'The problem asks for -1 when there is no proper self-contained substring.', 'Any found length is at least 1 and replaces it.', 'Starting at 0 would report 0 instead of -1.', 'A running maximum with a "none" sentinel.'),
      N(5, 'Declares i, the start being tried.', 'Declared up front so the panel shows it throughout.', 'The loops below set it.', 'A let in the for header would hide it before the loop.', 'Setting up loop counters.'),
      N(6, 'Declares j, the end being extended.', 'The inner loop moves it.', 'Set by the inner loop.', 'Same reason as i.', 'Setting up loop counters.'),
      N(7, 'Declares mx, the furthest index the substring is forced to reach.', 'Every letter taken in drags the end out to its last occurrence.', 'Reset at every new start.', 'Recomputing it from scratch for each j would cost a pass each time.', 'Tracking a forced frontier, as in partition-labels problems.'),
      N(8, 'Walks s once to record first and last indices.', 'Both tables are needed before any start is tried.', 'i runs over every index.', 'Two passes, one from each end, also work.', 'Building lookup tables before a search.'),
      N(9, 'Checks whether this letter is new.', 'Only the earliest index is kept as first.', 'undefined means the key is missing.', 'The in operator would read the same.', 'Recording only the first sighting.'),
      N(10, 'Records the first index of this letter.', 'This is where the letter first appears.', 'first[letter] = i.', 'Overwriting every time would keep the last index instead.', 'Storing a first occurrence.'),
      N(12, 'Records the latest index of this letter.', 'Later sightings overwrite it, so it ends as the last index.', 'last[letter] = i, every time.', 'Guarding it would keep the first index.', 'Storing a last occurrence.'),
      N(14, 'Tries each position as a possible start.', 'Only some of them can work; the check below skips the rest at once.', 'i runs over every index.', 'Looping over the 26 letters\' first indices directly is the same set of starts.', 'The outer loop of a start enumeration.'),
      N(15, 'Checks whether s[i] appeared earlier.', 'If it did, that earlier copy is outside any substring starting at i, so no start at i can work.', 'first[s[i]] !== i means an earlier copy exists.', 'Without this skip the method is still correct but tries up to n starts instead of 26.', 'Pruning starts that cannot succeed.'),
      N(16, 'Skips this start.', 'It cannot begin a self-contained substring.', 'continue moves to the next i.', 'Wrapping the rest in an else block reads the same but nests deeper.', 'Early skip in a loop.'),
      N(18, 'Sets mx to the last index of the starting letter.', 'That letter must be fully inside, so the substring reaches at least its last copy.', 'mx = last[s[i]].', 'Starting mx at i would be fixed on the first pass anyway, one step later.', 'Initialising a forced frontier.'),
      N(19, 'Extends the end j to the right.', 'Each j is one candidate end for the substring starting at i.', 'j runs from i to the last index.', 'Jumping j straight to mx is possible but skips the per-letter checks.', 'Growing a window from a fixed start.'),
      N(20, 'Checks whether s[j] appeared before the start.', 'Its earlier copy is outside, and extending further never brings it in.', 'first[s[j]] < i.', 'Continuing instead of breaking would record wrong substrings later.', 'A dead-end test that ends the extension.'),
      N(21, 'Stops extending from this start.', 'No longer substring from i can be self-contained.', 'break leaves the inner loop.', 'A flag would do the same with more lines.', 'Abandoning a hopeless window.'),
      N(23, 'Pushes mx out to the last index of s[j] if that is further.', 'Taking s[j] in means its last copy must be inside too.', 'Math.max keeps the furthest.', 'Assigning last[s[j]] directly would forget an earlier, further letter.', 'Updating a forced frontier.'),
      N(24, 'Checks whether the substring is closed and shorter than s.', 'When j reaches mx every letter inside has its last copy inside; the whole string is not allowed.', 'mx === j and a length below n.', 'Recording only at the first closing point would miss longer valid substrings from the same start.', 'Detecting a closed window.'),
      N(25, 'Keeps the longer of best and this substring\'s length.', 'This substring is self-contained.', 'Math.max with j - i + 1.', 'An if (len > best) best = len reads the same.', 'Updating a running maximum.'),
      N(29, 'Returns the longest length, or -1.', 'Every useful start has been extended as far as it can go.', 'best is still -1 when nothing qualified.', 'Returning the substring itself would need i and j saved.', 'The end of a start enumeration.'),
    ],
    complexity: { time: 'O(n · Σ)', space: 'O(Σ)', reason: 'Only first occurrences start an extension, at most Σ = 26 of them, and each extension scans at most n letters. The tables hold one entry per distinct letter.' },
  },
  teaching: {
    statement: 'Given a string s of lowercase letters, a substring t is self-contained when t is not the whole of s and no letter of t appears anywhere in s outside t. Return the length of the longest self-contained substring, or -1 if there is none.',
    inputFormat: 's: a string of 2 to 10 lowercase letters.',
    outputFormat: 'One whole number: the longest length, or -1 when no proper substring is self-contained.',
    intuition: 'If t contains a letter, it must contain every copy of that letter. So t must start at the first copy of its first letter (only 26 such places), and once a letter is taken in, t must stretch to that letter\'s last copy. Extending from each start while tracking that stretch finds every closed substring.',
    bruteForce: 'Precompute first and last indices, then check every proper substring letter by letter: O(n³) time.',
    optimal: 'Try only first-occurrence starts; extend j keeping mx = furthest last occurrence; break when a letter started before i; record when mx equals j and the substring is not the whole string. O(n · 26) time, O(26) memory.',
    edgeCases: ['A string of one repeated letter ("zz") → -1: any part leaves a copy outside, and the whole is not allowed.', 'Interleaved letters such as "abab" → -1.', 'When the whole string is the only closed piece from a start, it must be skipped.', 'Several valid substrings from the same start: keep extending, a longer one may close later.'],
    mistakes: ['Allowing t to be the whole string.', 'Starting at every index instead of only first occurrences, which is correct but slower.', 'Stopping at the first closing point from a start, missing longer ones.', 'Forgetting to break when a letter\'s first copy is before the start.'],
    hints: ['If t includes some letter, which copies of it must t include?', 'Where can a self-contained substring possibly start?', 'While extending, what single index says how far t is forced to reach?'],
    interview: 'Clarify that t must differ from s. Explain the first/last occurrence tables, the at-most-26 starts, and the forced frontier mx (the same idea as partition-labels). Give O(26 · n) time and O(26) memory; mention the O(n³) check as the baseline.',
  },
  examples: [
    { name: 'Nested valid pieces', raw: { s: 'cabbadd' }, why: 'Many substrings qualify ("bb", "abba", "cabba", "dd"); the longest proper one is "abbadd" with length 6, while the whole string is refused.' },
    { name: 'Interleaved letters', raw: { s: 'abab' }, why: 'Every piece leaves a copy of a or b outside, so the answer is -1; the start at b stops when it meets an a.' },
    { name: 'Smallest string', raw: { s: 'zz' }, why: 'Two letters, the same: "z" leaves a copy outside and "zz" is the whole string, so -1.' },
    { name: 'One block and one letter', raw: { s: 'aab' }, why: '"aa" and "b" both qualify; the longer, "aa", gives 2.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, 10);
    const letters = 'abcdefghij'.slice(0, randInt(rand, 1, 5));
    return { s: Array.from({ length: n }, () => letters[randInt(rand, 0, letters.length - 1)]).join('') };
  },
});
