import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly source: string;
  readonly target: string;
}

const MAX_SOURCE = 8;
const MAX_TARGET = 10;

const header = solveNote(
  'returns the fewest subsequences of source that join up to spell target, or -1 if target cannot be spelled',
  'source and target',
  'A plain function is enough; both strings are only read and one count comes back.',
  'Spelling a word by reading through a fixed sequence again and again, picking letters in order.',
);

const num = (v: unknown): number => (typeof v === 'number' ? v : -1);
const upTo = (from: number, to: number): number[] => (to > from ? Array.from({ length: to - from }, (_, k) => from + k) : []);

export const shortestWayToFormString = problem<In, number>({
  id: 'shortest-way-to-form-string',
  title: 'Shortest Way to Form String',
  source: restCredit(477, 'Shortest Way to Form String', [
    page('TakeUForward practice page: "Shortest Way to Form String"', 'https://takeuforward.org/practice/dsa/shortest-way-to-form-string'),
    doocs(1055, 'Shortest Way to Form String'),
    leetcode('shortest-way-to-form-string', 1055, 'Shortest Way to Form String'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0477'],
  fields: [
    { name: 'source', label: 'Source', hint: `Lowercase letters a–z, 1 to ${S(MAX_SOURCE)} of them.` },
    { name: 'target', label: 'Target', hint: `Lowercase letters a–z, 1 to ${S(MAX_TARGET)} of them.` },
  ],
  limits: `source 1–${S(MAX_SOURCE)} letters, target 1–${S(MAX_TARGET)} letters, lowercase a–z. (The original allows 1,000 letters each.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['source'], 'source', MAX_SOURCE);
    if (!s.ok) return s;
    const t = lower(raw['target'], 'target', MAX_TARGET);
    if (!t.ok) return t;
    return { ok: true, input: { source: s.input, target: t.input } };
  },
  oracle({ source, target }) {
    let count = 1;
    let pos = -1;
    for (const ch of target) {
      const next = source.indexOf(ch, pos + 1);
      if (next !== -1) {
        pos = next;
        continue;
      }
      const first = source.indexOf(ch);
      if (first === -1) return -1;
      count += 1;
      pos = first;
    }
    return count;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = num(v['i']);
    const j = num(v['j']);
    const start = num(v['start']);
    return textViz([
      { label: 'source', text: input.source, hot: i >= 0 && i < input.source.length ? [i] : [] },
      { label: 'target', text: input.target, hot: j >= 0 && j < input.target.length ? [j] : [], done: upTo(0, j), off: start >= 0 ? upTo(0, start) : [] },
    ]);
  },
  brute: {
    name: 'Try every split of the target (dynamic programming)',
    idea: 'dp[j] is the fewest pieces that spell the first j letters of target. For every earlier cut i, check by a scan of source whether target[i..j) is a subsequence of source; if so, dp[i] + 1 is a candidate for dp[j]. This tries every way to cut target into pieces, so it does not rely on any greedy argument.',
    watch: ['j', 'i', 'p', 'q', 'dp'],
    pic(v, input) {
      const i = num(v['i']);
      const j = num(v['j']);
      const p = num(v['p']);
      const q = num(v['q']);
      return textViz([
        { label: 'source', text: input.source, hot: q >= 0 && q < input.source.length ? [q] : [] },
        { label: 'target', text: input.target, hot: p >= 0 && p < input.target.length && p < j ? [p] : [], done: i >= 0 && p >= 0 ? upTo(i, p) : [], off: j >= 0 ? upTo(j, input.target.length) : [] },
      ], 'source letters scanned (top); the piece target[i..j) being checked (bottom)');
    },
    listing: `function solve({ source, target }) {
  const n = target.length;
  const dp = new Array(n + 1).fill(n + 1);
  let i = 0;
  let j = 0;
  let p = 0;
  let q = 0;
  dp[0] = 0;
  for (j = 1; j <= n; j++) {
    for (i = 0; i < j; i++) {
      if (dp[i] > n) {
        continue;
      }
      p = i;
      for (q = 0; q < source.length && p < j; q++) {
        if (source[q] === target[p]) {
          p++;
        }
      }
      if (p === j && dp[i] + 1 < dp[j]) {
        dp[j] = dp[i] + 1;
      }
    }
  }
  return dp[n] > n ? -1 : dp[n];
}`,
    notes: [
      header,
      N(2, 'Stores the target length, n.', 'dp has one entry per prefix length 0 to n.', 'Reads target.length once.', 'Using target.length everywhere is equivalent.', 'Sizing a dynamic-programming table.'),
      N(3, 'Creates dp, filled with n + 1 meaning "not possible yet".', 'No answer can exceed n pieces (one letter each), so n + 1 safely marks an unreachable prefix.', 'new Array(n + 1).fill(n + 1).', 'Infinity also works but prints as null in some views.', 'A minimum table with a sentinel.'),
      N(4, 'Declares the cut position i before the loops.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; the for header sets it again.', 'A let in the header would be hidden before the loop.', 'Watched loop counters.'),
      N(5, 'Declares the prefix length j before the loops.', 'dp[j] is being filled when j is set.', 'Starts at 0; the for header starts it at 1.', 'Same reasoning as i.', 'Watched loop counters.'),
      N(6, 'Declares p, how far into the piece the scan has matched.', 'The piece fits when p reaches j.', 'Reset to i for each piece.', 'A helper isSubsequence(a, b) would hide the scan.', 'Two-pointer subsequence test.'),
      N(7, 'Declares q, the position in source.', 'Source is read left to right once per piece.', 'Starts at 0 for each piece.', 'Same reasoning as p.', 'Two-pointer subsequence test.'),
      N(8, 'Sets dp[0] to 0.', 'The empty prefix needs no pieces.', 'Plain assignment.', 'Starting j at 0 with a special case is the same.', 'The base case of a prefix DP.'),
      N(9, 'Fills dp for each prefix length j from 1 to n.', 'Each prefix\'s answer uses only shorter prefixes, already filled.', 'j runs upward from 1 to n.', 'A recursion with memo from the end works the same.', 'Bottom-up dynamic programming.'),
      N(10, 'Tries every place i where the last piece could start.', 'The last piece is target[i..j); everything before it is dp[i].', 'i runs from 0 to j - 1.', 'Only trying the farthest-reaching piece is the greedy shortcut.', 'Trying every last step.'),
      N(11, 'Checks whether the prefix before the cut is unreachable.', 'If the first i letters cannot be spelled, no piece after them helps.', 'dp[i] above n means unreachable.', 'Running the scan anyway gives the same result with wasted work.', 'Pruning impossible states.'),
      N(12, 'Skips this cut position.', 'It cannot lead to an answer.', 'continue moves to the next i.', 'Wrapping the rest in an else is equivalent.', 'Pruning impossible states.'),
      N(14, 'Starts matching the piece at its first letter.', 'The piece is target[i..j).', 'p begins at i, the piece start.', 'Copying the piece into a new string costs extra memory.', 'Two-pointer subsequence test.'),
      N(15, 'Reads source left to right until the piece is matched.', 'A subsequence must keep source\'s order, so one forward pass decides it.', 'q walks source; p < j stops once the piece is done.', 'Searching each letter with indexOf from the last position is equivalent.', 'Two-pointer subsequence test.'),
      N(16, 'Checks whether this source letter is the next letter the piece needs.', 'Taking the earliest match leaves the most source for later letters.', 'Compares source[q] with target[p].', 'Skipping a matching letter can never help.', 'Greedy subsequence matching.'),
      N(17, 'Moves on to the next letter of the piece.', 'This letter is matched.', 'p grows by one, to the next letter.', 'Recording the matched positions would show the chosen letters.', 'Two-pointer subsequence test.'),
      N(20, 'Checks that the whole piece matched and improves dp[j].', 'Only a real subsequence can be a piece, and only fewer pieces are better.', 'p equal to j, and dp[i] + 1 below the current dp[j].', 'Math.min inside an if (p === j) is the same.', 'Relaxing a DP state.'),
      N(21, 'Records dp[i] + 1 as the fewest pieces for the first j letters.', 'Spell the first i letters, then add this one piece.', 'Plain assignment.', 'Storing the cut i too would let us rebuild the pieces.', 'Relaxing a DP state.'),
      N(25, 'Returns dp[n], or -1 if target cannot be spelled.', 'dp[n] covers the whole target; n + 1 means impossible.', 'A conditional expression picks -1 or the count.', 'Checking every letter of target against source first finds -1 earlier.', 'Reading a DP answer with a sentinel.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(n)', reason: 'There are about n²/2 pieces target[i..j), and each check reads up to m letters of source. The dp table has n + 1 entries.' },
  },
  optimal: {
    name: 'Greedy passes over the source',
    idea: 'Read source from left to right, matching as many target letters as possible in order; that whole pass is one piece. Start a new pass where the last one stopped. If a pass matches nothing, the next target letter is missing from source and the answer is -1.',
    watch: ['pieces', 'start', 'i', 'j'],
    listing: `function solve({ source, target }) {
  const m = source.length;
  const n = target.length;
  let pieces = 0;
  let j = 0;
  let i = 0;
  let start = 0;
  while (j < n) {
    start = j;
    for (i = 0; i < m && j < n; i++) {
      if (source[i] === target[j]) {
        j++;
      }
    }
    if (j === start) {
      return -1;
    }
    pieces++;
  }
  return pieces;
}`,
    notes: [
      header,
      N(2, 'Stores the source length, m.', 'Each pass reads at most m letters of source.', 'Reads source.length once.', 'Using source.length everywhere is equivalent.', 'Sizing the inner scan.'),
      N(3, 'Stores the target length, n.', 'The work is done when all n letters are matched.', 'Reads target.length once.', 'Using target.length everywhere is equivalent.', 'Sizing the outer loop.'),
      N(4, 'Starts the piece count at 0.', 'Each pass over source adds one piece.', 'A plain counter.', 'Counting passes inside the loop header is less readable.', 'Counting greedy rounds.'),
      N(5, 'Starts j, the next target letter to spell, at 0.', 'It only moves forward, so every letter is matched once.', 'Index into target.', 'Slicing target after each pass would copy strings.', 'A pointer into the string being built.'),
      N(6, 'Declares i, the position in source, before the loops.', 'Declared once, it shows in the panel from the start.', 'Starts at 0; each pass resets it.', 'A let in the for header would be hidden between passes.', 'Watched loop counters.'),
      N(7, 'Declares start, where the current pass began in target.', 'Comparing it with j afterwards tells whether the pass made progress.', 'Set at the start of every pass.', 'Counting matches in the pass would work too.', 'Detecting a stuck loop.'),
      N(8, 'Keeps making passes while target letters remain.', 'Every pass spells at least one more letter or proves it impossible.', 'Condition j < n.', 'A for loop over pieces has no natural bound.', 'Repeat until done.'),
      N(9, 'Remembers where this pass starts in target.', 'Needed to detect a pass that matched nothing.', 'start becomes j.', 'Checking source for each letter in advance would find -1 earlier.', 'Detecting a stuck loop.'),
      N(10, 'Reads source from left to right for this pass.', 'One left-to-right read of source is exactly one subsequence.', 'i walks source; j < n stops once target is finished.', 'Jumping with a next-occurrence table skips non-matching letters in O(1).', 'Greedy subsequence matching.'),
      N(11, 'Checks whether this source letter is the next target letter.', 'Matching as early as possible leaves the rest of source for later letters.', 'Compares source[i] with target[j].', 'Skipping a matching letter can only shorten the piece.', 'Greedy subsequence matching.'),
      N(12, 'Spells that target letter and moves on.', 'This piece now covers one more letter.', 'j grows by one, to the next letter.', 'Recording the matched positions would show each piece.', 'Advancing the target pointer.'),
      N(15, 'Checks whether the pass matched nothing at all.', 'A full read of source that cannot match target[j] means that letter is not in source.', 'j still equals start.', 'Without this check the loop would never end.', 'Detecting an impossible input.'),
      N(16, 'Returns -1: target cannot be formed.', 'No number of pieces can supply a missing letter.', 'Leaves the function.', 'Throwing an error would not match the problem.', 'Reporting impossibility.'),
      N(18, 'Counts this pass as one piece.', 'The letters matched in this pass form one subsequence of source.', 'pieces grows by one.', 'Counting at the start of the pass needs a correction for -1.', 'Counting greedy rounds.'),
      N(20, 'Returns the number of pieces.', 'Every pass took the longest possible piece, so no split uses fewer.', 'pieces counts the passes.', 'Returning the pieces themselves is a different question.', 'The end of a greedy loop.'),
    ],
    complexity: { time: 'O(m · n)', space: 'O(1)', reason: 'Each pass reads up to m letters of source and matches at least one target letter, so there are at most n passes. Only a few indices are stored.' },
  },
  teaching: {
    statement: 'You have a source string and a target string of lowercase letters. A piece is any subsequence of source: some of its letters, kept in their original order. Pieces may be used as many times as you like. Return the fewest pieces that, written one after another, spell target exactly, or -1 if that is impossible.',
    inputFormat: 'source: lowercase letters. target: lowercase letters.',
    outputFormat: 'One whole number: the fewest pieces needed, or -1 if some letter of target never appears in source.',
    intuition: 'Make every piece as long as possible. Walking source once from left to right and grabbing target letters whenever they match gives the longest piece starting at the current letter; any shorter first piece can only push more letters into later pieces.',
    bruteForce: 'Dynamic programming over cuts: dp[j] = min over i of dp[i] + 1 where target[i..j) is a subsequence of source, checked by a scan: O(n² · m).',
    optimal: 'Greedy passes: each pass over source matches as many target letters as it can; count the passes, and return -1 if a pass matches nothing: O(m · n).',
    edgeCases: ['Source and target are one letter each: 1 if they are equal, -1 otherwise.', 'A target letter that source never contains: -1.', 'Target equal to source, or a subsequence of it: 1.', 'Source of one repeated letter: one piece per target letter.'],
    mistakes: ['Looping forever when a target letter is missing from source.', 'Counting a final pass that matched nothing as a piece.', 'Resetting the target pointer between passes instead of continuing.', 'Requiring each piece to be a substring (contiguous) rather than a subsequence.'],
    hints: ['If one piece can be made longer, can that ever make the total worse?', 'How do you find the longest piece that starts at a given target letter?', 'What happens to a pass when the next target letter is not in source at all?'],
    interview: 'Give the greedy with an exchange argument (a longer first piece never hurts), handle the missing-letter case, and quote O(m · n). As a follow-up, a next-occurrence table (for each source position and letter, the next index of that letter) makes each step O(1), giving O(26m + n).',
  },
  examples: [
    { name: 'Two passes needed', raw: { source: 'cab', target: 'cbcab' }, why: 'The first pass spells "cb" (skipping a), the second spells "cab": 2 pieces.' },
    { name: 'A letter is missing', raw: { source: 'dog', target: 'goad' }, why: 'source has no "a", so target cannot be spelled: -1.' },
    { name: 'Reversed order', raw: { source: 'abcd', target: 'dcba' }, why: 'Each letter comes before the next one in source, so every piece holds one letter: 4.' },
    { name: 'One letter each', raw: { source: 'z', target: 'z' }, why: 'The smallest input: the whole target is one piece.' },
  ],
  generate(rand) {
    const source = randWord(rand, randInt(rand, 1, MAX_SOURCE), 'abcd');
    const target = randWord(rand, randInt(rand, 1, MAX_TARGET), rand() < 0.25 ? 'abcde' : 'abcd');
    return { source, target };
  },
});
