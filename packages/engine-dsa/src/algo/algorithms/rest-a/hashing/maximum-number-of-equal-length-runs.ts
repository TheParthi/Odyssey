import type { Parsed, Viz } from '../../../types.js';
import { hashViz, lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;

const header = solveNote(
  'returns the largest number of runs (blocks of one repeated letter) that all share the same length',
  's, the lowercase string',
  'A plain function is enough; the only state is a few counters and one map.',
  'Run-length summaries: compression, signal bursts, streaks in a log of events.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** The string with the current position lit; the run being measured shaded as done. */
function textPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const i = num(v['i']);
  const j = num(v['j']);
  const hot: number[] = [];
  if (j !== null && j < input.s.length) hot.push(j);
  else if (i !== null && i < input.s.length) hot.push(i);
  const done: number[] = [];
  if (i !== null && j !== null) for (let k = i; k < j && k < input.s.length; k++) done.push(k);
  const lens = Array.isArray(v['lens']) ? (v['lens'] as unknown[]).map(S).join(', ') : '';
  return textViz([{ label: 's', text: input.s, hot, done }], lens === '' ? 'characters, by index' : `run lengths so far: ${lens}`);
}

/** The letters as numbers (a = 1) beside the map from run length to how many runs have it. */
function mapPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const count = v['count'] instanceof Map ? (v['count'] as Map<number, number>) : new Map<number, number>();
  const run = num(v['run']);
  return hashViz(
    [...input.s].map((ch) => ch.charCodeAt(0) - 96),
    count,
    num(v['i']),
    run === null || run === 0 ? null : S(run),
    run === null || run === 0 ? null : count.has(run),
  );
}

export const maximumNumberOfEqualLengthRuns = problem<In, number>({
  id: 'maximum-number-of-equal-length-runs',
  title: 'Maximum Number of Equal Length Runs',
  source: restCredit(1095, 'Maximum Number of Equal Length Runs', [tufPage('maximum-number-of-equal-length-runs', 'Maximum Number of Equal Length Runs')]),
  family: 'hashing',
  catalogueIds: ['t1095'],
  fields: [{ name: 's', label: 'String s', hint: `Lowercase letters a–z only, 1 to ${String(MAX_LEN)} of them.` }],
  limits: `1–${String(MAX_LEN)} lowercase letters. (The original allows 100,000 letters; twelve keep every run visible.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const sizes = (s.match(/(.)\1*/g) ?? []).map((r) => r.length).sort((x, y) => x - y);
    let best = 0;
    let streak = 0;
    sizes.forEach((x, k) => {
      streak = k > 0 && sizes[k - 1] === x ? streak + 1 : 1;
      best = Math.max(best, streak);
    });
    return best;
  },
  format: (o) => S(o),
  pic: textPic,
  brute: {
    name: 'List the run lengths, then count each one against all',
    idea: 'Walk the string once to write down the length of every run. Then, for each run, count how many runs in the list have exactly its length, and keep the largest count. The counting part compares every run with every run.',
    watch: ['lens', 'i', 'j', 'a', 'b', 'same', 'best'],
    listing: `function solve({ s }) {
  const lens = [];
  let i = 0;
  while (i < s.length) {
    let j = i;
    while (j < s.length && s[j] === s[i]) {
      j++;
    }
    lens.push(j - i);
    i = j;
  }
  let best = 0;
  for (let a = 0; a < lens.length; a++) {
    let same = 0;
    for (let b = 0; b < lens.length; b++) {
      if (lens[b] === lens[a]) {
        same++;
      }
    }
    best = Math.max(best, same);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates lens, the list of run lengths in order.', 'The counting phase needs every run length written down first.', 'An empty array that gets one entry per run.', 'Storing the letter too would help print runs, but only lengths matter here.', 'Splitting a sequence into blocks before analysing them.'),
      N(3, 'Puts i at the start of the first run.', 'i always marks where the next unmeasured run begins.', 'Index 0, the first letter of the string.', 'A for loop with a manual skip would hide the jump from i to j.', 'Scanning blocks of equal values one block at a time.'),
      N(4, 'Keeps measuring runs while letters remain.', 'Every letter belongs to exactly one run, so the scan ends at the string end.', 'Each pass measures one whole run and moves i past it.', 'Checking s[i] !== undefined works too but is less direct.', 'The outer loop of a run-length scan.'),
      N(5, 'Starts j at the first letter of this run.', 'j will walk forward until the letter changes.', 'A copy of i; i stays fixed so the length is j - i.', 'Counting with a separate length variable is equivalent.', 'Two indices marking the edges of a block.'),
      N(6, 'Extends j while the letter matches the run\'s letter.', 'A run is maximal: it continues until a different letter or the end.', 'The bounds check comes first so s[j] is never read past the end.', 'Comparing with s[j - 1] instead of s[i] gives the same result.', 'Growing a window over equal values.'),
      N(7, 'Moves j one letter further into the run.', 'This letter matched, so the run is at least one longer.', 'j grows by one position.', 'Nothing else changes while the run grows.', 'Advancing the right edge of a block.'),
      N(9, 'Records the length of the run just measured.', 'The second phase compares these lengths.', 'j stopped at the first letter after the run, so j - i is its size.', 'Using j - i + 1 would be off by one, since j is already past the run.', 'Turning a block into its size.'),
      N(10, 'Jumps i to the first letter of the next run.', 'Letters inside the measured run must not start new runs.', 'i takes the value of j.', 'Moving i by one would split one run into many smaller ones.', 'Skipping a finished block in one step.'),
      N(12, 'Starts best at 0.', 'Any non-empty string has at least one run, so best will grow to 1 or more.', 'A running maximum begins at the smallest possible value.', 'Starting at 1 is also safe because s is never empty.', 'Keeping the best count seen so far.'),
      N(13, 'Picks run a as the length to match.', 'The answer is the size of the biggest group of equal lengths, so each run\'s length is tried.', 'a runs over every index of lens.', 'Trying each distinct length once would skip repeated work.', 'The outer loop of an all-pairs comparison.'),
      N(14, 'Resets the count of runs sharing run a\'s length.', 'Each candidate length is counted from zero.', 'A fresh counter per pass of the outer loop.', 'A map would count all lengths at once; that is the faster approach.', 'Counting matches for one candidate.'),
      N(15, 'Walks over every run b to compare with run a.', 'Every run might share run a\'s length, including run a itself.', 'b runs over all of lens.', 'Starting b at 0 counts run a itself, which is correct here.', 'The inner loop of an all-pairs comparison.'),
      N(16, 'Checks whether run b has the same length as run a.', 'Only runs of exactly that length can be chosen together.', 'A strict equality between two numbers.', 'Comparing letters would answer a different question.', 'Filtering items that match a key.'),
      N(17, 'Counts run b as one more run of this length.', 'It can join the chosen set for this length.', 'same grows by one.', 'Collecting the indices would allow listing the chosen runs.', 'Tallying matches.'),
      N(20, 'Keeps the larger of best and this length\'s count.', 'The answer is the biggest group among all lengths.', 'Math.max returns the bigger number.', 'An if comparison does the same in two lines.', 'Updating a running maximum.'),
      N(22, 'Returns the largest number of same-length runs.', 'Every run length has been counted against all runs.', 'best holds the biggest count found.', 'Returning the length itself would answer a different question.', 'The end of an exhaustive count.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Measuring runs is one pass, but there can be n runs and each is compared with all n, so the counting costs n² comparisons; lens holds up to n lengths.' },
  },
  optimal: {
    name: 'One pass with a map from run length to count',
    idea: 'Walk the string once. A run ends where the next letter differs (or the string ends); at that point add one to the count stored for its length in a map, and keep the largest count seen. No second pass is needed.',
    watch: ['i', 'run', 'c', 'count', 'best'],
    pic: mapPic,
    listing: `function solve({ s }) {
  const count = new Map();
  let best = 0;
  let run = 0;
  for (let i = 0; i < s.length; i++) {
    run++;
    if (i === s.length - 1 || s[i + 1] !== s[i]) {
      const c = (count.get(run) ?? 0) + 1;
      count.set(run, c);
      best = Math.max(best, c);
      run = 0;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates count, a map from run length to how many runs have it.', 'The answer is the largest value in this map.', 'A Map keyed by the length, holding a running tally.', 'An array indexed by length would also work, sized n + 1.', 'Frequency counting with a hash map.'),
      N(3, 'Starts best at 0.', 'It is raised each time a length\'s count grows.', 'A running maximum begins at the smallest value.', 'Taking the max of the map at the end works but needs one more pass.', 'Keeping the answer up to date while counting.'),
      N(4, 'Starts run at 0, the length of the run being read.', 'Each letter extends the current run until the run closes.', 'A counter reset to 0 whenever a run ends.', 'Storing the run\'s start index and subtracting is the same thing.', 'Measuring streaks in a single pass.'),
      N(5, 'Visits every letter once, left to right.', 'Every letter belongs to exactly one run.', 'i runs from 0 to the last index.', 'A while loop with two indices also works; one index is simpler here.', 'A single linear scan.'),
      N(6, 'Adds this letter to the current run.', 'The run continues at least up to this letter.', 'run grows by one.', 'Nothing has to be compared before counting the letter.', 'Growing a streak.'),
      N(7, 'Checks whether the run ends at this letter.', 'A run closes at the last letter or where the next letter is different.', 'The end check comes first so s[i + 1] is only read inside the string.', 'Comparing with the previous letter instead means closing runs one step late.', 'Detecting a block boundary.'),
      N(8, 'Works out the new count for this run\'s length.', 'One more run now has this length.', 'The old count, or 0 if this length is new, plus one.', 'count.has followed by get is a longer way to say the same thing.', 'Reading a tally with a default of zero.'),
      N(9, 'Stores the new count for this length.', 'Later runs of the same length build on it.', 'Map.set replaces the old value for that key.', 'A plain object keyed by the number would work too.', 'Writing back a tally.'),
      N(10, 'Keeps the larger of best and this count.', 'This length\'s group might now be the biggest.', 'Math.max returns the bigger number.', 'Only the length that changed can beat best, so checking it alone is enough.', 'Updating a running maximum.'),
      N(11, 'Resets run to 0 for the next run.', 'The next letter starts a brand-new run.', 'A plain assignment.', 'Forgetting this would merge neighbouring runs.', 'Closing a streak.'),
      N(14, 'Returns the largest number of same-length runs.', 'Every run has been counted once.', 'best holds the biggest value the map ever reached.', 'Scanning the map now would give the same number.', 'The end of a counting pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each letter is visited once and each map update is constant time on average; the map holds at most one entry per distinct run length, under n.' },
  },
  teaching: {
    statement: 'A string of lowercase letters breaks into runs: maximal blocks of one repeated letter, such as "kk" or "t". You may pick any of these runs, but every run you pick must have the same length, and a run cannot be cut shorter. Return the most runs you can pick.',
    inputFormat: 's: a non-empty string of lowercase letters a–z.',
    outputFormat: 'One whole number: the largest count of runs that share a length.',
    intuition: 'Only lengths matter. Summarise the string as its list of run lengths; the answer is how often the most common length appears. So it is a frequency count over run lengths.',
    bruteForce: 'Write down every run length, then for each one count how many runs share it: O(n²) comparisons in the worst case (a string with no repeats has n runs).',
    optimal: 'In one pass, close each run where the letter changes and add one to a map entry for its length, keeping the largest count: O(n) time.',
    edgeCases: ['A single letter → one run of length 1, answer 1.', 'All letters equal → one run, answer 1.', 'No letter repeats → every run has length 1, so the answer is the string length.', 'Runs of the same letter separated by others are still different runs.'],
    mistakes: ['Counting letters instead of runs (a repeated letter is one run, not several).', 'Cutting a long run into shorter pieces; runs are maximal and cannot be split.', 'Forgetting to close the final run at the end of the string.'],
    hints: ['Replace each run by its length. What question is left about that list?', 'How do you find the most frequent value in a list in one pass?'],
    interview: 'Confirm that runs cannot be split and that the selected runs need not be next to each other. Then it reduces to "most frequent run length": one pass, one hash map, O(n).',
  },
  examples: [
    { name: 'Two lengths tie for most', raw: { s: 'ppqqqrrs' }, why: 'Runs pp, qqq, rr, s have lengths 2, 3, 2, 1; length 2 appears twice, so 2 runs can be picked.' },
    { name: 'Many single-letter runs', raw: { s: 'mississippi' }, why: 'The letter i forms four separate runs of length 1, and m is another, beating the three runs of length 2.' },
    { name: 'Smallest input', raw: { s: 'z' }, why: 'One letter is one run, so the answer is 1.' },
    { name: 'One long run', raw: { s: 'hhhhhh' }, why: 'All six letters form a single run; it cannot be split, so the answer is 1.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_LEN);
    return { s: randWord(rand, len, rand() < 0.5 ? 'ab' : 'abc') };
  },
});
