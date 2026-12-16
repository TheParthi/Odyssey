import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const header = solveNote(
  'returns true when the digit string can be cut into same-digit pieces, all of length 3 except exactly one of length 2',
  's, the digit string',
  'A plain function fits: one string in, one yes/no out, nothing kept between calls.',
  'Checking that a run-length style code is made of fixed-size blocks with one allowed exception.',
);

/** Indices from a to b - 1 that lie inside a text of length n. */
function span(a: number, b: number, n: number): number[] {
  const out: number[] = [];
  for (let k = Math.max(0, a); k < Math.min(b, n); k++) out.push(k);
  return out;
}

function draw(v: Vars, input: In): Viz {
  const rows: { label: string; text: string; hot: number[] }[] = [];
  const n = input.s.length;
  if (typeof v['p'] === 'number') {
    rows.push({ label: 's (pair at p)', text: input.s, hot: span(v['p'], v['p'] + 2, n) });
    if (typeof v['rest'] === 'string') {
      const q = typeof v['q'] === 'number' ? v['q'] : -1;
      rows.push({ label: 'rest', text: v['rest'], hot: q >= 0 ? span(q, q + 3, v['rest'].length) : [] });
    }
  } else if (typeof v['i'] === 'number') {
    const i = v['i'];
    const j = typeof v['j'] === 'number' ? v['j'] : i;
    rows.push({ label: 's (current run)', text: input.s, hot: span(i, Math.max(j, i + 1), n) });
  } else {
    rows.push({ label: 's', text: input.s, hot: [] });
  }
  return textViz(rows, 'the digits being examined are lit');
}

export const checkIfStringIsDecomposableIntoValueEqualSubstrings = problem<In, boolean>({
  id: 'check-if-string-is-decomposable-into-value-equal-substrings',
  title: 'Check if String Is Decomposable Into Value-Equal Substrings',
  source: restCredit(725, 'Check if String Is Decomposable Into Value-Equal Substrings', [
    tufPage('check-if-string-is-decomposable-into-value-equal-substrings', 'Check if String Is Decomposable Into Value-Equal Substrings'),
    doocs(1933, 'Check if String Is Decomposable Into Value-Equal Substrings'),
    leetcode('check-if-string-is-decomposable-into-value-equal-substrings', 1933, 'Check if String Is Decomposable Into Value-Equal Substrings'),
  ]),
  family: 'string',
  catalogueIds: ['t0725'],
  fields: [{ name: 's', label: 'Digits s', hint: 'Digits 0–9 only, no spaces. 1 to 24 of them.' }],
  limits: '1–24 digits. (The original allows up to 1000 digits; 24 keeps every piece readable.)',
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: 24, alphabet: /^[0-9]+$/, describe: 'digits 0–9' });
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const runs = s.match(/(\d)\1*/g) ?? [];
    const rems = runs.map((r) => r.length % 3);
    return !rems.includes(1) && rems.filter((r) => r === 2).length === 1;
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Try every place for the one pair',
    idea: 'Exactly one piece has length 2 and every piece before it has length 3, so the pair can only start at 0, 3, 6, … For each such start whose two digits match, cut the pair out and check that what is left splits into same-digit blocks of 3. Up to n/3 starts, each checked in O(n): O(n²) overall.',
    watch: ['p', 'rest', 'ok', 'q'],
    listing: `function solve({ s }) {
  for (let p = 0; p + 1 < s.length; p += 3) {
    if (s[p] !== s[p + 1]) continue;
    const rest = s.slice(0, p) + s.slice(p + 2);
    if (rest.length % 3 !== 0) continue;
    let ok = true;
    for (let q = 0; q < rest.length; q += 3) {
      if (rest[q] !== rest[q + 1] || rest[q] !== rest[q + 2]) {
        ok = false;
        break;
      }
    }
    if (ok) return true;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Tries each possible start p of the length-2 piece, stepping by 3.', 'Every piece before the pair has length 3, so the pair must start at a multiple of 3.', 'p starts at 0 and jumps by 3 while a second digit p + 1 still exists.', 'Stepping by 1 would also work but tries starts that can never be right.', 'Enumerating candidate positions for a single special element.'),
      N(3, 'Skips this start when its two digits differ.', 'A piece must be made of one repeated digit, so "47" cannot be the pair.', 'Compares s[p] with s[p + 1]; continue moves to the next start.', 'Checking this inside the block test below would cost a full slice first.', 'Rejecting a candidate cheaply before the expensive check.'),
      N(4, 'Builds rest: s with the chosen pair cut out.', 'With the pair gone, everything left must split into blocks of 3.', 'slice(0, p) keeps the part before, slice(p + 2) the part after; + joins them.', 'Checking the two parts separately avoids the copy but needs two loops.', 'Removing one candidate and testing the remainder.'),
      N(5, 'Skips when rest cannot be cut into blocks of 3 at all.', 'If its length is not a multiple of 3 no split into length-3 pieces exists.', 'rest.length % 3 is 0 only for lengths 0, 3, 6, …', 'This length is n - 2 for every p, so it could be tested once before the loop.', 'A quick size test before a detailed scan.'),
      N(6, 'Assumes rest is fine until a bad block is found.', 'The block loop only needs to report a failure.', 'ok starts true and is set to false on the first mixed block.', 'A helper function returning true or false would read the same.', 'The "innocent until proven guilty" flag pattern.'),
      N(7, 'Walks rest in blocks of 3, starting at q.', 'Each block of 3 must be a single repeated digit.', 'q takes 0, 3, 6, … up to the end of rest.', 'A regular expression like /^((\\d)\\2\\2)*$/ tests the same in one call.', 'Reading a string in fixed-size chunks.'),
      N(8, 'Checks whether the block starting at q mixes digits.', 'A block is valid only if its 3 digits are equal.', 'Compares the first digit with the second and with the third.', 'Comparing neighbours (q with q + 1, q + 1 with q + 2) is equivalent.', 'Testing that a small window is uniform.'),
      N(9, 'Marks this choice of p as failed.', 'One mixed block is enough to rule this start out.', 'ok becomes false so the test after the loop skips the return.', 'Returning straight away is not possible: other starts may still work.', 'Recording a failure inside an inner loop.'),
      N(10, 'Stops checking the remaining blocks.', 'The verdict for this p is already known to be "no".', 'break leaves the block loop only; the outer loop goes on.', 'Letting the loop finish gives the same answer with wasted work.', 'Leaving a search early once the answer is decided.'),
      N(13, 'Returns true when every block of rest was uniform.', 'A valid pair plus valid blocks of 3 is a full decomposition.', 'The condition reads the flag set by the block loop.', 'Collecting all valid p would answer "how many ways" instead.', 'Stopping at the first witness of a yes answer.'),
      N(15, 'Returns false: no start of the pair worked.', 'Every possible place for the length-2 piece was tried and failed.', 'Reached also when s is a single digit and the loop never runs.', 'Throwing an error instead would turn a normal no into a crash.', 'The fall-through answer of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Up to n/3 starts are tried; each builds rest and checks it in O(n). The copy rest takes O(n) memory.' },
  },
  optimal: {
    name: 'Measure each run of equal digits',
    idea: 'A piece can never cross from one digit to another, so each maximal run of equal digits is cut on its own. A run of length L splits into 3s alone when L % 3 is 0, into 3s plus one 2 when L % 3 is 2, and not at all when L % 3 is 1. So the answer is yes exactly when no run leaves 1 and exactly one run leaves 2. One pass, O(n).',
    watch: ['twos', 'i', 'j', 'len'],
    listing: `function solve({ s }) {
  let twos = 0;
  let i = 0;
  while (i < s.length) {
    let j = i;
    while (j < s.length && s[j] === s[i]) {
      j++;
    }
    const len = j - i;
    if (len % 3 === 1) return false;
    if (len % 3 === 2) {
      twos++;
    }
    if (twos > 1) return false;
    i = j;
  }
  return twos === 1;
}`,
    notes: [
      header,
      N(2, 'Counts the runs that need a length-2 piece, twos.', 'Exactly one length-2 piece is allowed in the whole string.', 'Starts at 0 and grows by one for each run whose length leaves remainder 2.', 'A boolean "used" flag works too but cannot see a second pair as easily.', 'Counting how often a rare exception is used.'),
      N(3, 'Puts i at the start of the first run.', 'Runs are read left to right, each starting where the last one ended.', 'Index 0 is where the first run begins.', 'A for loop over every index would have to notice run boundaries itself.', 'Opening a scan over runs of equal values.'),
      N(4, 'Keeps going while runs remain.', 'Every run must be measured before saying yes.', 'i jumps to the end of each run, so the loop runs once per run.', 'A regular expression that matches runs does the same split in one call.', 'The outer loop of a run-length scan.'),
      N(5, 'Starts j at the first digit of the run.', 'j will walk forward to just past the run.', 'j begins equal to i, so the inner loop counts s[i] itself.', 'Starting j at i + 1 saves one comparison but needs care at the end.', 'Setting the second pointer of a run scan.'),
      N(6, 'Moves j on while it still sees the run\'s digit.', 'The run ends at the first different digit or at the end of s.', 'Checks j < s.length first so s[j] is never read past the end.', 'Comparing s[j] with s[j - 1] finds the same end.', 'Extending a window over equal values.'),
      N(7, 'Steps j past one more equal digit.', 'That digit belongs to the current run.', 'j grows by one; the loop test decides whether to continue.', 'Counting with a separate len variable would duplicate j - i.', 'Advancing the front pointer of a run.'),
      N(9, 'Measures the run: len = j - i.', 'Only the run\'s length decides how it can be cut.', 'j stopped one past the run, so j - i is exactly its size.', 'Counting len inside the inner loop gives the same number.', 'Turning two pointers into a length.'),
      N(10, 'Answers false when the run leaves remainder 1.', 'Lengths 1, 4, 7, … cannot be made of 3s with at most one 2.', '4 = 3 + 1 and 1 itself are impossible; using two 2s is not allowed.', 'Collecting all remainders first and judging later costs O(n) memory.', 'Failing fast as soon as one part is impossible.'),
      N(11, 'Checks whether the run needs the length-2 piece.', 'Lengths 2, 5, 8, … split into 3s plus exactly one 2.', 'Remainder 2 means one pair is needed for this run.', 'Remainder 0 needs nothing, so it has no branch.', 'Classifying a size by its remainder.'),
      N(12, 'Counts one more pair used.', 'This run must contain the one length-2 piece.', 'twos goes up by one.', 'Returning false at once when twos was already 1 is the same as the next test.', 'Counting uses of a limited allowance.'),
      N(14, 'Answers false when a second pair is needed.', 'Only one length-2 piece is allowed in total.', 'twos above 1 means two runs each needed a pair.', 'Checking only at the very end also works but reads more of s.', 'Stopping as soon as an allowance is exceeded.'),
      N(15, 'Moves i to the start of the next run.', 'j is the first digit after the run just measured.', 'i takes the value of j; the outer loop then tests it.', 'i++ would re-read digits of the same run.', 'Jumping a pointer over a finished block.'),
      N(17, 'Returns whether exactly one pair was used.', 'No run left remainder 1, so the only open question is the single pair.', 'twos is 0 or 1 here; 0 means every piece had length 3, which is not allowed.', 'Returning twos <= 1 would wrongly accept strings with no pair.', 'Checking an "exactly one" rule at the end of a scan.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'i and j only move forward, so each digit is read a constant number of times; only a few counters are kept.' },
  },
  teaching: {
    statement: 'You get a string of digits. Cut it into consecutive pieces so that each piece is one digit repeated, exactly one piece has length 2, and every other piece has length 3. Return true if such a cut exists, otherwise false.',
    inputFormat: 's: a string of 1 or more digits 0–9, with nothing else in it.',
    outputFormat: 'true if the string can be cut that way, false if it cannot.',
    intuition: 'A piece holds a single digit, so a cut must happen wherever the digit changes. Each run of equal digits is therefore split on its own, and only its length matters: remainder 0 is fine, remainder 2 uses the one pair, remainder 1 is hopeless.',
    bruteForce: 'Try every place the length-2 piece could start (0, 3, 6, …), remove it, and check the rest splits into same-digit blocks of 3: O(n²) time.',
    optimal: 'Measure every run of equal digits; fail on any remainder 1, count remainders of 2, and accept when that count is exactly 1: O(n) time, O(1) memory.',
    edgeCases: ['A single digit → no length-2 piece fits: false.', 'Exactly two equal digits → one pair and nothing else: true.', 'All pieces of length 3 (for example 000111) → false, because one pair is required.', 'A run of length 4 → false, even though 4 = 2 + 2, since only one pair is allowed.'],
    mistakes: ['Accepting a string with no length-2 piece at all.', 'Splitting a run of 4 into two pairs.', 'Letting a piece contain two different digits, such as treating 112 as a block of 3.'],
    hints: ['Can a valid piece ever contain two different digits?', 'For a run of equal digits, which lengths can be written as 3 + 3 + … with at most one 2?'],
    interview: 'State the run observation first: cuts must fall at digit changes. Then the remainder rule gives an O(n), O(1) scan. Mention that the problem says exactly one pair, not at most one.',
  },
  examples: [
    { name: 'Pair at the end', raw: { s: '55566677' }, why: 'Runs 555, 666 and 77: the brute force must reject the first two starts before finding the pair at index 6.' },
    { name: 'Run of four', raw: { s: '1111' }, why: 'A run of length 4 leaves remainder 1; the brute force also meets a remainder whose length is not a multiple of 3.' },
    { name: 'Single digit', raw: { s: '8' }, why: 'The smallest input: no room for a length-2 piece, so the answer is false.' },
    { name: 'Two pairs needed', raw: { s: '2233344' }, why: 'Runs 22 and 44 both need a pair, but only one is allowed.' },
    { name: 'Digits change at once', raw: { s: '90009' }, why: 'The candidate pairs at 0 and 3 mix two digits, so the brute force skips them without cutting.' },
  ],
  generate(rand) {
    if (rand() < 0.1) return { s: S(randInt(rand, 0, 9)) };
    const runs = randInt(rand, 1, 6);
    let s = '';
    for (let r = 0; r < runs; r++) s += S(randInt(rand, 0, 9)).repeat(rand() < 0.6 ? randInt(rand, 2, 3) : randInt(rand, 1, 4));
    return { s };
  },
});
