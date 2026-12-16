import { word } from '../../../inputs.js';
import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 6;

const header = solveNote(
  'returns the smallest-in-dictionary-order arrangement of 1..n+1 whose neighbours rise at each I and fall at each D of s',
  's, the pattern of I and D letters',
  'A plain function is enough: the pattern is only read and one list comes back.',
  'Building an order that must follow a given up/down shape, such as ranks that rise and fall as described.',
);

const marks = (v: Readonly<Record<string, unknown>>, len: number, names: ReadonlyArray<string>): Record<string, number> => {
  const m: Record<string, number> = {};
  for (const k of names) {
    const x = v[k];
    if (typeof x === 'number' && x >= 0 && x < len) m[k] = x;
  }
  return m;
};

export const findPermutation = problem<In, number[]>({
  id: 'find-permutation',
  title: 'Find Permutation',
  source: restCredit(482, 'Find Permutation', [
    tufPage('find-permutation', 'Find Permutation'),
    doocs(484, 'Find Permutation'),
    leetcode('find-permutation', 484, 'Find Permutation'),
  ]),
  family: 'greedy',
  catalogueIds: ['t0482'],
  fields: [{ name: 's', label: 'Pattern s', hint: `Letters I (rise) and D (fall) only, 1 to ${S(MAX_LEN)} of them, e.g. IDDI.` }],
  limits: `A pattern of 1–${S(MAX_LEN)} letters, each I or D. (The original allows 100,000 letters; six keep the backtracking search readable and inside the step budget.)`,
  parse(raw): Parsed<In> {
    const w = word((raw['s'] ?? '').toUpperCase(), 's', { min: 1, max: MAX_LEN, alphabet: /^[ID]+$/, describe: 'the letters I and D' });
    if (!w.ok) return w;
    return { ok: true, input: { s: w.input } };
  },
  oracle({ s }) {
    const out: number[] = [];
    const pending: number[] = [];
    for (let k = 0; k <= s.length; k++) {
      pending.push(k + 1);
      if (k === s.length || s[k] === 'I') {
        while (pending.length > 0) out.push(pending.pop() ?? 0);
      }
    }
    return out;
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    const perm = Array.isArray(v['perm']) ? (v['perm'] as number[]) : [];
    const m = marks(v, perm.length, ['i', 'j', 'lo', 'hi']);
    const range: [number, number] | null = typeof v['lo'] === 'number' && typeof v['hi'] === 'number' && v['lo'] < v['hi'] && v['hi'] < perm.length ? [v['lo'], v['hi']] : null;
    const settled = typeof v['i'] === 'number' ? Array.from({ length: Math.min(v['i'], perm.length) }, (_, k) => k) : [];
    void input;
    return arrayViz(perm, { marks: m, highlight: Object.values(m), range, settled });
  },
  brute: {
    name: 'Backtrack through values in increasing order',
    idea: 'Fill the positions left to right, always trying the smallest unused value first and skipping any value that breaks the letter between it and its left neighbour. Because values are tried smallest first, the first complete arrangement found is the smallest in dictionary order; dead ends undo their last choice and try the next value.',
    watch: ['pos', 'v', 'ok', 'perm', 'used'],
    listing: `function solve({ s }) {
  const n = s.length + 1;
  const perm = [];
  const used = new Array(n + 1).fill(false);
  function place(pos) {
    if (pos === n) return true;
    for (let v = 1; v <= n; v++) {
      if (used[v]) continue;
      if (pos > 0 && s[pos - 1] === 'I' && perm[pos - 1] > v) continue;
      if (pos > 0 && s[pos - 1] === 'D' && perm[pos - 1] < v) continue;
      used[v] = true;
      perm.push(v);
      const ok = place(pos + 1);
      if (ok) return true;
      perm.pop();
      used[v] = false;
    }
    return false;
  }
  place(0);
  return perm;
}`,
    notes: [
      header,
      N(2, 'Works out n, how many numbers the arrangement holds.', 'Each letter sits between two neighbours, so a pattern of m letters needs m + 1 numbers.', 'The pattern length plus one.', 'Passing n separately would let it disagree with the pattern.', 'Any time a gap pattern describes the items around it.'),
      N(3, 'Starts the arrangement being built, perm, empty.', 'Values are appended one position at a time and removed again on a dead end.', 'An empty array used as a stack of choices.', 'A fixed-size array with a fill counter works too but hides the undo.', 'The current path of a backtracking search.'),
      N(4, 'Makes used, one flag per value 1..n, all false.', 'A value may appear only once, so the search must know which are taken.', 'An array of n + 1 flags; slot 0 is never used so value v sits at index v.', 'A Set of used values works too; flags are cheaper and easy to draw.', 'Tracking what a permutation search has already placed.'),
      N(5, 'Declares place, which fills position pos and everything after it.', 'Each call makes one choice and hands the rest of the positions to a deeper call.', 'It returns true once a full arrangement is built, false when pos has no valid value.', 'An explicit stack of choices avoids recursion but is harder to read.', 'The recursive step of any backtracking search.'),
      N(6, 'Stops with success when every position is filled.', 'All n positions hold a value and each one passed its letter check, so the arrangement is valid.', 'pos equal to n means positions 0..n-1 are done; true travels back up the calls.', 'Checking the whole pattern here instead would let invalid prefixes grow, wasting work.', 'The base case of a backtracking search.'),
      N(7, 'Tries the values for this position from smallest to largest, v.', 'Trying small values first is what makes the first complete answer the smallest in dictionary order.', 'v runs 1, 2, ... n.', 'Trying values in any other order would find a valid arrangement but not the smallest one.', 'Searching choices in the order the answer is ranked.'),
      N(8, 'Skips v if it is already placed earlier.', 'Each number must appear exactly once.', 'The used flag for v answers it in one look.', 'Searching perm for v would cost a pass over the prefix each time.', 'Keeping a permutation free of repeats.'),
      N(9, 'Skips v if the letter before it is I but v is smaller than its left neighbour.', 'An I between two positions means the right one must be larger.', 'Only applies from position 1 on; compares v with perm[pos - 1].', 'Waiting to check until the end would build many doomed arrangements.', 'Pruning a branch as soon as it breaks a rule.'),
      N(10, 'Skips v if the letter before it is D but v is larger than its left neighbour.', 'A D between two positions means the right one must be smaller.', 'The mirror of the I check, with the comparison turned round.', 'One combined condition is shorter but harder to read.', 'Pruning a branch as soon as it breaks a rule.'),
      N(11, 'Marks v as used.', 'Deeper positions must not pick v again.', 'Sets the flag at index v.', 'Copying the flags for each call avoids the undo but costs memory.', 'Making a choice in a backtracking search.'),
      N(12, 'Puts v at position pos.', 'The arrangement grows by one value.', 'push appends to the end of perm, which is position pos.', 'Writing perm[pos] = v works the same with a fixed-size array.', 'Making a choice in a backtracking search.'),
      N(13, 'Asks the deeper call to fill the remaining positions, ok.', 'v is only right if the rest of the pattern can still be satisfied after it.', 'The answer comes back as true or false.', 'Storing it in ok keeps the next condition free of side effects.', 'Exploring one branch of the search.'),
      N(14, 'Returns success straight away if the rest worked.', 'The first complete arrangement found is the smallest, so the search stops here.', 'true is passed up through every waiting call.', 'Carrying on would only find larger arrangements.', 'Stopping a search at its first solution.'),
      N(15, 'Takes v back off the end of perm.', 'No valid arrangement continues from v here, so position pos needs another value.', 'pop removes the last value pushed.', 'Leaving it would corrupt the next try at this position.', 'Undoing a choice in backtracking.'),
      N(16, 'Marks v as free again.', 'Another position may use v in a different branch.', 'Sets the flag at index v back to false.', 'Forgetting this makes later branches wrongly skip v.', 'Undoing a choice in backtracking.'),
      N(18, 'Reports that no value fits at this position.', 'Every candidate either broke a letter or led to a dead end deeper down.', 'false makes the caller undo its own last choice.', 'Throwing would work but is clumsier than a plain false.', 'Backing up one level in a backtracking search.'),
      N(20, 'Starts the search at position 0.', 'The whole arrangement is built by this one call and the calls it makes.', 'Its result is always true, because an answer always exists.', 'Checking the result would be needed if some patterns had no answer.', 'Launching a recursive search.'),
      N(21, 'Returns the arrangement left in perm.', 'The search stopped with the smallest valid arrangement in place.', 'perm holds n values.', 'Returning a copy is safer if perm were reused.', 'Reading the answer off a finished search.'),
    ],
    complexity: { time: 'O(n!) worst case', space: 'O(n)', reason: 'In the worst case the search can try many partial arrangements before the first full one; pruning helps but gives no polynomial bound. The path, the flags and the call stack hold O(n) items.' },
  },
  optimal: {
    name: 'Start sorted, reverse each run of D',
    idea: 'Begin with 1, 2, ..., n, the smallest arrangement of all, which already satisfies every I. A run of consecutive D letters covering positions i..j needs those values to fall; reversing exactly that stretch makes them fall while keeping the smallest numbers as far left as possible.',
    watch: ['perm', 'v', 'i', 'j', 'lo', 'hi'],
    listing: `function solve({ s }) {
  const n = s.length + 1;
  const perm = [];
  for (let v = 1; v <= n; v++) {
    perm.push(v);
  }
  let i = 0;
  let j = 0;
  let lo = 0;
  let hi = 0;
  while (i < s.length) {
    if (s[i] === 'I') {
      i++;
      continue;
    }
    j = i;
    while (j < s.length && s[j] === 'D') {
      j++;
    }
    lo = i;
    hi = j;
    while (lo < hi) {
      [perm[lo], perm[hi]] = [perm[hi], perm[lo]];
      lo++;
      hi--;
    }
    i = j;
  }
  return perm;
}`,
    notes: [
      header,
      N(2, 'Works out n, how many numbers the arrangement holds.', 'A pattern of m letters describes the gaps between m + 1 numbers.', 'The pattern length plus one.', 'Passing n separately would let it disagree with the pattern.', 'Any time a gap pattern describes the items around it.'),
      N(3, 'Starts perm as an empty list.', 'It is filled with 1..n next and then rearranged in place.', 'An empty array literal, filled next.', 'Array.from({ length: n }, ...) builds it in one line but hides the steps.', 'Preparing the starting arrangement.'),
      N(4, 'Counts v from 1 up to n.', 'Every number 1..n must appear once, in rising order to start with.', 'A plain counting loop.', 'Any order other than rising would not be the smallest start.', 'Building the identity arrangement.'),
      N(5, 'Appends v to perm.', 'After the loop perm is 1, 2, ..., n, the smallest arrangement there is.', 'push adds to the end.', 'Writing perm[v - 1] = v into a sized array does the same.', 'Filling a list in order.'),
      N(7, 'Puts i, the reading position in s, at the first letter.', 'The pattern is read once from left to right.', 'i starts at 0, the first letter.', 'A for loop cannot jump over a whole run as neatly as a while loop.', 'Scanning a string for runs.'),
      N(8, 'Declares j, which will mark the end of a run of D letters.', 'Declaring it before the loop keeps it visible in every step.', 'Starts at 0 and is set properly for each run.', 'Declaring it inside the loop would hide it between runs.', 'Run boundaries in a scan.'),
      N(9, 'Declares lo, the left end of the stretch being reversed.', 'Reversing in place needs two pointers that meet in the middle.', 'Starts at 0 and is set for each run.', 'Using slice + reverse + splice builds new arrays each time.', 'In-place reversal with two pointers.'),
      N(10, 'Declares hi, the right end of the stretch being reversed.', 'It moves left while lo moves right.', 'Starts at 0 and is set for each run.', 'Same reason as lo: keep the swap in place.', 'In-place reversal with two pointers.'),
      N(11, 'Keeps reading while letters remain.', 'Every run of D must be found and handled once.', 'i moves forward by one for an I and jumps past a whole run of D.', 'A for loop plus an inner skip is easy to get off by one.', 'The main scan over the pattern.'),
      N(12, 'Checks whether the letter at i is I.', 'An I is already satisfied by the rising start, so nothing needs to move.', 'Compares one character.', 'Handling I and D in one branch would complicate the run logic.', 'Skipping what needs no work.'),
      N(13, 'Steps past the I.', 'The next letter may start a run of D.', 'i grows by one, past the I.', 'Nothing else needs to happen for an I.', 'Advancing a scan.'),
      N(14, 'Goes back to the top of the loop.', 'The rest of the loop body is for runs of D only.', 'continue skips straight to the while condition.', 'An else block around the rest does the same with more nesting.', 'Skipping the remainder of a loop pass.'),
      N(16, 'Starts j at the first D of this run.', 'j will walk to the end of the run.', 'Copies i into j.', 'Walking i itself would lose where the run began.', 'Marking the start of a run.'),
      N(17, 'Moves j forward while the letters are still D.', 'The whole run must be reversed together, not one letter at a time.', 'Stops at the first I or at the end of the pattern.', 'Reversing letter by letter would leave the run not fully falling.', 'Finding the extent of a run.'),
      N(18, 'Steps j past one more D.', 'After the loop, j is the index just past the run.', 'j grows by one, past this D.', 'Nothing else is needed while counting the run.', 'Extending a run boundary.'),
      N(20, 'Sets lo to the run\'s first position.', 'Letters i..j-1 sit between numbers at positions i..j, so the stretch is perm[i..j].', 'lo takes the value of i.', 'Reversing i..j-1 would leave the last D unsatisfied.', 'Setting up an in-place reverse.'),
      N(21, 'Sets hi to j, the last number the run touches.', 'A run of k letters D spans k + 1 numbers.', 'hi takes the value of j.', 'Off-by-one here is the classic bug in this problem.', 'Setting up an in-place reverse.'),
      N(22, 'Keeps swapping while the two ends have not met.', 'Swapping the ends and moving inward reverses the stretch.', 'Stops when lo reaches or passes hi.', 'perm.splice with a reversed slice also works but allocates.', 'Reversing a stretch of an array in place.'),
      N(23, 'Swaps the values at lo and hi.', 'The outer pair of the stretch trades places.', 'Array destructuring swaps without a temporary variable.', 'A temporary variable takes three lines for the same swap.', 'The swap step of an in-place reverse.'),
      N(24, 'Moves lo one step right.', 'The outer pair is done.', 'lo grows by one.', 'Moving only one pointer would swap values twice.', 'Closing in from both ends.'),
      N(25, 'Moves hi one step left.', 'The outer pair is done.', 'hi shrinks by one.', 'Same as for lo, from the other side.', 'Closing in from both ends.'),
      N(27, 'Jumps i to the end of the run.', 'The run is handled; the letter at j (if any) is an I.', 'i = j skips the whole run at once.', 'Stepping i one by one would reverse the same run again.', 'Skipping a processed run.'),
      N(29, 'Returns the finished arrangement.', 'Every I still rises and every run of D now falls, with the smallest numbers kept to the left.', 'perm holds 1..n in the answer order.', 'Building a new array was not needed; the reverse was done in place.', 'Reading off the result.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each letter is read once, and each number is swapped at most once inside the one run that covers it. The answer array holds n + 1 numbers; nothing else grows.' },
  },
  teaching: {
    statement: 'A pattern s is made of the letters I and D. Arrange the numbers 1 to n, where n is one more than the length of s, so that between positions k and k + 1 the numbers go up when s[k] is I and go down when s[k] is D. Many arrangements may fit; return the one that is smallest when compared position by position from the left.',
    inputFormat: 's: a string of the letters I and D, at least one letter long.',
    outputFormat: 'A list of n numbers (each of 1..n once) that follows the pattern and is the smallest such list.',
    intuition: '1, 2, ..., n is the smallest arrangement and already rises everywhere. A run of D letters forces a falling stretch; the cheapest way to make a stretch fall is to reverse it, which spends the larger value of the stretch at its start and keeps everything outside the stretch untouched.',
    bruteForce: 'Backtrack: fill positions left to right, try values from smallest to largest, skip any that breaks the letter before it, and undo on dead ends. The first full arrangement found is the answer, but the search can explode on long inputs.',
    optimal: 'Start from 1..n and reverse each maximal run of D (letters i..j-1 reverse numbers at positions i..j). One pass, O(n) time.',
    edgeCases: ['A single letter: I gives [1, 2] and D gives [2, 1].', 'All I: the answer is 1..n unchanged.', 'All D: the whole list reverses to n..1.', 'Long inputs (up to 100,000 letters) rule out any search; only the linear pass is fast enough.'],
    mistakes: ['Reversing positions i..j-1 instead of i..j: a run of k letters D covers k + 1 numbers.', 'Building the arrangement with n = s.length instead of s.length + 1.', 'Returning any valid arrangement rather than the smallest one.'],
    hints: ['What is the smallest arrangement of 1..n, and which letters does it already satisfy?', 'For a run of three D letters, which four positions must fall, and what is the smallest way to make them fall?'],
    interview: 'State that the length is m + 1 and the answer must be the smallest. Mention the backtracking baseline, then the observation that each D run is a reversal of the sorted list; the stack version (push numbers, pop all at each I and at the end) is the same idea and worth naming.',
  },
  examples: [
    { name: 'Two runs of D', raw: { s: 'DDIIDI' }, why: 'Two separate falling runs, each reversed on its own, with rising stretches between them; the search backs up here too.' },
    { name: 'Dead ends in the search', raw: { s: 'IDD' }, why: 'The search first tries 1, 2 and runs out of smaller values for the D letters, so it must undo choices.' },
    { name: 'All rising', raw: { s: 'II' }, why: 'Every letter is I, so 1..n is the answer with no reversal at all.' },
    { name: 'Single D', raw: { s: 'D' }, why: 'The smallest input: one letter, two numbers, one swap.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    return { s: Array.from({ length: n }, () => (rand() < 0.5 ? 'I' : 'D')).join('') };
  },
});
