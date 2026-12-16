import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, intValue, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../../rest/kit.js';

interface In {
  readonly n: number;
  readonly k: number;
  readonly s: string;
}

const header = solveNote(
  'returns the fewest letters of s that must be repainted so that some k letters in a row read like a piece of RGBRGB…',
  's (the colours) and k (the length of the run wanted)',
  'A plain function is enough: three fixed patterns and one string are all the data.',
  'Fixing a strip of LEDs, tiles or beads so a stretch of it follows a repeating colour cycle.',
);

/** The string, the window being scored and the pattern lined up under it; mismatches are marked. */
function picture(s: string, start: number | null, k: number, shift: number | null, cursor: number | null): Viz {
  if (start === null || shift === null || start < 0 || start + k > s.length) {
    return textViz([{ label: 's', text: s, hot: cursor === null ? [] : [cursor] }], 'colours by position');
  }
  const window = Array.from({ length: k }, (_, j): number => start + j);
  const target = Array.from({ length: s.length }, (_, p): string => (p < start || p >= start + k ? ' ' : ('RGB'[(shift + p - start) % 3] ?? ' ')));
  const wrong = window.filter((p) => s[p] !== target[p]);
  return textViz(
    [
      { label: 's', text: s, hot: cursor === null ? window : [cursor], off: wrong },
      { label: `pattern from ${'RGB'[shift] ?? 'R'}`, text: target.join(''), done: window.filter((p) => !wrong.includes(p)), off: wrong },
    ],
    'window being scored; dimmed cells would have to be repainted',
  );
}

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

export const colouredSubstring = problem<In, number>({
  id: 'coloured-substring',
  title: 'Coloured Substring',
  source: restCredit(1201, 'Coloured Substring', [tufPage('coloured-substring', 'Coloured Substring')]),
  family: 'string',
  catalogueIds: ['t1201'],
  fields: [
    { name: 's', label: 'Colours s', hint: '1 to 10 letters, each R, G or B, with no spaces.' },
    { name: 'k', label: 'Run length k', hint: 'A whole number from 1 up to the length of s.' },
  ],
  limits: 's has 1–10 letters from R, G, B; 1 ≤ k ≤ length of s. (The original allows 2 · 10^5 letters; ten keeps every window visible.) n is the length of s.',
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim().toUpperCase();
    if (s.length === 0) return err('s', 'Enter the colours, for example RGGBR.');
    if (!/^[RGB]+$/.test(s)) return err('s', 'Use only the letters R, G and B, with no spaces.');
    if (s.length > 10) return err('s', `${S(s.length)} letters is over the limit of 10.`);
    const k = intValue(raw['k'], 'k', 1, s.length);
    if (!k.ok) return k;
    return { ok: true, input: { n: s.length, k: k.input, s } };
  },
  oracle({ s, k }) {
    let answer = k;
    for (const first of ['R', 'G', 'B']) {
      const cycle = first === 'R' ? 'RGB' : first === 'G' ? 'GBR' : 'BRG';
      const prefix: number[] = [0];
      [...s].forEach((ch, p) => prefix.push((prefix[p] ?? 0) + (ch === cycle[p % 3] ? 0 : 1)));
      for (let end = k; end <= s.length; end++) answer = Math.min(answer, (prefix[end] ?? 0) - (prefix[end - k] ?? 0));
    }
    return answer;
  },
  format: (o) => S(o),
  pic(v: Vars, input) {
    return picture(input.s, null, input.k, null, num(v['i']));
  },
  brute: {
    name: 'Score every window against every pattern',
    idea: 'For each starting position and each of the three ways RGB can begin (R, G or B), count the letters in the next k that differ from the pattern. The smallest count anywhere is the answer. It recounts k letters for every window, about 3 · n · k checks.',
    watch: ['i', 'shift', 'changes', 'j', 'best'],
    pic: (v, input) => picture(input.s, num(v['i']), input.k, num(v['shift']), num(v['i']) !== null && num(v['j']) !== null ? (num(v['i']) ?? 0) + (num(v['j']) ?? 0) : null),
    listing: `function solve({ s, k }) {
  const pattern = 'RGB';
  let best = k;
  for (let i = 0; i + k <= s.length; i++) {
    for (let shift = 0; shift < 3; shift++) {
      let changes = 0;
      for (let j = 0; j < k; j++) {
        if (s[i + j] !== pattern[(shift + j) % 3]) {
          changes++;
        }
      }
      best = Math.min(best, changes);
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the repeating cycle R, G, B as a string.', 'Every run of the infinite RGBRGB… string is this cycle started at one of its three letters.', 'pattern[x % 3] gives the letter at any position x of the cycle.', 'Writing out RGBRGB… to length n also works but wastes memory.', 'Comparing text with a periodic pattern.'),
      N(3, 'Starts best at k, the worst possible score.', 'Repainting all k letters of any window always works, so the answer is never above k.', 'Each window\'s count replaces best only when it is smaller.', 'Starting at Infinity also works but k is a true upper bound with meaning.', 'A running minimum with a known ceiling.'),
      N(4, 'Picks where the window starts, i.', 'The k letters can sit anywhere in s, so every start is a candidate.', 'i stops once i + k would run past the end of s.', 'Looping over every i and checking the end inside would waste passes.', 'Enumerating fixed-length windows.'),
      N(5, 'Picks which letter the pattern starts with, shift.', 'A run of RGBRGB… can begin with R, G or B; all three must be tried.', 'shift 0, 1, 2 means the window\'s first letter should be R, G, B.', 'Listing the three strings RGB, GBR, BRG by hand is the same idea spelled out.', 'Trying every alignment of a periodic pattern.'),
      N(6, 'Resets the repaint count for this window and pattern.', 'Each window and alignment is scored from scratch.', 'changes counts the letters that disagree with the pattern.', 'Keeping one count across windows is what the sliding version does.', 'Counting mismatches for one candidate.'),
      N(7, 'Walks across the k letters of the window, j.', 'Every letter in the window must match the pattern after repainting.', 'j goes from 0 to k - 1; s[i + j] is the letter at that place.', 'Comparing whole substrings at once would hide the per-letter count.', 'The inner loop of a brute-force window scan.'),
      N(8, 'Checks whether this letter differs from the pattern letter.', 'Only differing letters need repainting; matching ones are free.', 'The pattern letter for window position j is pattern[(shift + j) % 3].', 'Comparing with s[i + j] === … and counting the matches works with k minus it.', 'Scoring a mismatch.'),
      N(9, 'Counts one more letter to repaint.', 'This letter is the wrong colour for the chosen pattern.', 'changes grows by one.', 'Collecting the positions would also show which letters to change.', 'Tallying mismatches.'),
      N(12, 'Keeps the smaller of best and this window\'s count.', 'The answer is the cheapest window over all starts and alignments.', 'Math.min returns the smaller value.', 'An if (changes < best) best = changes does the same.', 'Updating a running minimum.'),
      N(15, 'Returns the fewest repaints found.', 'Every window and every alignment has been scored.', 'best is at most k and at least 0.', 'Returning the window\'s position as well would need it stored with best.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n · k)', space: 'O(1)', reason: 'About n - k + 1 windows, 3 alignments each, and k letters checked per pair; only counters are stored.' },
  },
  optimal: {
    name: 'Slide a window of mismatches',
    idea: 'Fix one of the three alignments and line the whole of s up against the endless pattern. Walk right, adding 1 when the new letter is wrong and taking 1 away when a wrong letter drops off the left. Each window costs O(1) instead of O(k).',
    watch: ['shift', 'wrong', 'i', 'best'],
    pic: (v, input) => {
      const i = num(v['i']);
      const shift = num(v['shift']);
      const start = i === null ? null : i - input.k + 1;
      return picture(input.s, start, input.k, shift === null || start === null ? null : (shift + start) % 3, i);
    },
    listing: `function solve({ s, k }) {
  const pattern = 'RGB';
  let best = k;
  for (let shift = 0; shift < 3; shift++) {
    let wrong = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== pattern[(i + shift) % 3]) {
        wrong++;
      }
      if (i >= k && s[i - k] !== pattern[(i - k + shift) % 3]) {
        wrong--;
      }
      if (i >= k - 1) {
        best = Math.min(best, wrong);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Stores the repeating cycle R, G, B as a string.', 'Position p of s must match pattern[(p + shift) % 3] under one fixed alignment.', 'The % 3 wraps any position back into the cycle.', 'Three precomputed target strings would take O(n) memory each.', 'Comparing text with a periodic pattern.'),
      N(3, 'Starts best at k, the worst possible score.', 'Repainting a whole window always succeeds, so no answer exceeds k.', 'Each full window\'s count may lower it.', 'Infinity would also work as the starting value.', 'A running minimum with a known ceiling.'),
      N(4, 'Fixes how s lines up with the endless pattern, shift.', 'With the alignment fixed, every window is a slice of the same comparison, so counts can be reused.', 'shift 0, 1, 2 says which pattern letter sits over position 0.', 'Mixing alignments inside one pass would break the reuse.', 'Splitting a problem into a few fixed phases.'),
      N(5, 'Empties the window count for this alignment.', 'A new alignment means new mismatch flags for every position.', 'wrong holds the mismatches among the letters currently in the window.', 'A prefix-sum array per alignment is another way to get window counts.', 'Starting a fresh sliding window.'),
      N(6, 'Moves the right edge of the window onto position i.', 'Each letter of s enters the window exactly once.', 'i walks from 0 to the last letter.', 'Starting the loop at k - 1 would need a separate fill loop first.', 'The main loop of a sliding window.'),
      N(7, 'Checks whether the entering letter is the wrong colour.', 'A wrong letter inside the window costs one repaint.', 'Compared with pattern[(i + shift) % 3], the letter this alignment wants at i.', 'Storing a 0/1 mismatch array first separates the two ideas but uses O(n) memory.', 'Scoring the element that joins a window.'),
      N(8, 'Adds the entering wrong letter to the count.', 'The window now holds one more letter to repaint.', 'wrong grows by one.', 'Nothing simpler: the count must change when a mismatch arrives.', 'Updating a sliding total on entry.'),
      N(10, 'Checks whether a wrong letter just dropped off the left.', 'The window holds exactly k letters; position i - k is no longer inside it.', 'i >= k guards the index; the second test asks if that old letter was a mismatch.', 'Recounting the window from scratch is what the brute force does.', 'Scoring the element that leaves a window.'),
      N(11, 'Takes the departed wrong letter out of the count.', 'Letters outside the window are not part of this run.', 'wrong shrinks by one.', 'Skipping this would make wrong count every mismatch so far.', 'Updating a sliding total on exit.'),
      N(13, 'Checks that the window is full, k letters long.', 'Shorter windows at the start are not valid runs.', 'Positions i - k + 1 to i are inside once i reaches k - 1.', 'Filling the first window in a separate loop removes this test from the main loop.', 'Waiting for a sliding window to fill.'),
      N(14, 'Keeps the smaller of best and this window\'s count.', 'Every full window under every alignment is a candidate run.', 'Math.min returns the smaller value.', 'An if with an assignment does the same.', 'Updating a running minimum.'),
      N(18, 'Returns the fewest repaints over all windows and alignments.', 'Each of the three passes visited every full window once.', 'best is between 0 and k.', 'Returning early on 0 would save time, but the worst case is unchanged.', 'The end of a sliding-window search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Three passes over s, each letter entering and leaving the window once; only counters are kept.' },
  },
  teaching: {
    statement: 'A strip of n tiles is coloured red (R), green (G) or blue (B), given as the string s. You want somewhere in the strip a run of exactly k neighbouring tiles that reads like part of the endless sequence RGBRGBRGB…. Repainting a tile costs 1. Return the least total cost.',
    inputFormat: 'n: the number of tiles (the length of s). k: the length of the run wanted, 1 ≤ k ≤ n. s: a string of R, G and B.',
    outputFormat: 'One whole number: the fewest tiles that must be repainted.',
    intuition: 'Any run of the endless sequence is RGB… started at R, G or B. So there are only three possible patterns. For one pattern, each tile is either right or wrong, and the cost of a window is the number of wrong tiles in it. Sliding the window updates that count in O(1).',
    bruteForce: 'For each start and each of the three patterns, compare all k tiles: O(n · k) time, O(1) memory.',
    optimal: 'For each of the three alignments, slide a window of length k across s, adding the entering tile\'s mismatch and removing the leaving one\'s: O(n) time, O(1) memory.',
    edgeCases: ['k = 1: a single tile is always a piece of the sequence, so the answer is 0.', 'k = n: the whole strip must become one run, so only the three alignments of the full string are compared.', 's already contains a matching run: the answer is 0.', 'Every tile the same colour: a window of k needs about two thirds of it repainted.'],
    mistakes: ['Trying only the pattern that starts with R, forgetting GBR… and BRG….', 'Aligning the pattern to the window start in the brute force but to position 0 in the sliding version, then mixing the two.', 'Removing the leaving tile before the window is full, which subtracts letters that never entered.'],
    hints: ['How many different length-k runs does RGBRGB… have?', 'When the window moves right by one, which two tiles change its count?'],
    interview: 'Point out that there are only three target patterns, then move from the O(n · k) recount to a sliding window (or prefix sums of mismatches). Mention that the sum of n over test cases is bounded, so O(n) per case is fine.',
  },
  examples: [
    { name: 'All one colour', raw: { s: 'GGGGGG', k: '4' }, why: 'No window matches; the best alignments need 2 or 3 of the 4 tiles changed.' },
    { name: 'A run already present', raw: { s: 'BBGBRGR', k: '4' }, why: 'GBRG sits inside s already, so nothing needs repainting: 0.' },
    { name: 'Whole strip, k = n', raw: { s: 'RBGRB', k: '5' }, why: 'Only one window exists, so the three alignments of the full string are compared.' },
    { name: 'Single tile', raw: { s: 'B', k: '1' }, why: 'The smallest input: one tile always fits some pattern.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? randInt(rand, 1, 3) : randInt(rand, 1, 10);
    const s = Array.from({ length: n }, (): string => 'RGB'[randInt(rand, 0, 2)] ?? 'R').join('');
    return { s, k: S(randInt(rand, 1, n)) };
  },
});
