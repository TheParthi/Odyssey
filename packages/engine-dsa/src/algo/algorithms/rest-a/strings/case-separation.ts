import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly s: string;
}

const MAX = 12;

const header = solveNote(
  'returns the fewest case flips that leave every capital letter before every small letter',
  's (a word of English letters)',
  'A plain function over one string; no extra structure is needed.',
  'Tidying labels so that one kind of entry comes first and the other kind after, with the fewest edits.',
);

const at = (v: unknown): number[] => (typeof v === 'number' ? [v] : []);

export const caseSeparation = problem<In, number>({
  id: 'case-separation',
  title: 'Case Separation',
  source: restCredit(1190, 'Case Separation', [tufPage('case-separation', 'Case Separation')]),
  family: 'string',
  catalogueIds: ['t1190'],
  fields: [{ name: 's', label: 'Letters s', hint: `1 to ${S(MAX)} English letters, capital or small, e.g. qWeRt.` }],
  limits: `1–${S(MAX)} letters a–z or A–Z. (The original allows 100,000 letters; twelve keep every split visible.)`,
  parse(raw): Parsed<In> {
    const s = (raw['s'] ?? '').trim();
    if (s === '') return err('s', 'Enter at least one letter.');
    if (s.length > MAX) return err('s', `${S(s.length)} letters is over the limit of ${S(MAX)}.`);
    if (!/^[A-Za-z]+$/.test(s)) return err('s', 'Only the letters a–z and A–Z are accepted (no spaces, digits or symbols).');
    return { ok: true, input: { s } };
  },
  oracle({ s }) {
    let stillCapital = 0;
    let nowSmall = 0;
    for (const ch of s) {
      const small = ch === ch.toLowerCase();
      const nextSmall = Math.min(stillCapital, nowSmall) + (small ? 0 : 1);
      stillCapital += small ? 1 : 0;
      nowSmall = nextSmall;
    }
    return Math.min(stillCapital, nowSmall);
  },
  format: (o) => S(o),
  pic(v, input) {
    const k = typeof v['k'] === 'number' ? v['k'] : null;
    const done = k === null ? [] : Array.from({ length: Math.min(k, input.s.length) }, (_, j): number => j);
    return textViz([{ label: 's', text: input.s, hot: at(v['i']), done }], k === null ? 'letters; the highlighted one is being read' : 'letters; shaded ones sit in the capital part (before the split)');
  },
  brute: {
    name: 'Try every split point',
    idea: 'The answer is decided by where the capital part ends. For each of the n + 1 possible split points, count the small letters before it and the capital letters after it; that is the cost of that split. Keep the cheapest. Each split is counted from scratch, so the work is about n².',
    watch: ['k', 'cost', 'i', 'small', 'best'],
    listing: `function solve({ s }) {
  let best = s.length;
  for (let k = 0; k <= s.length; k++) {
    let cost = 0;
    for (let i = 0; i < s.length; i++) {
      const small = s[i] >= 'a';
      if (i < k && small) {
        cost++;
      } else if (i >= k && !small) {
        cost++;
      }
    }
    best = Math.min(best, cost);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at the length of s, an answer no split can exceed.', 'Flipping every letter is the worst any split can cost, so any real split will match or beat it.', 'best is a running minimum seeded with an upper bound.', 'Infinity would also work, but s.length is a real, readable bound.', 'Keeping a running minimum over candidates.'),
      N(3, 'Chooses the split point k: letters 0..k-1 should be capital, the rest small.', 'Every valid final word has exactly one such boundary, so trying all of them covers every answer.', 'k runs from 0 (all small) to s.length (all capital), n + 1 choices.', 'Stopping at s.length - 1 would miss the all-capital answer.', 'Enumerating every boundary of a two-part split.'),
      N(4, 'Resets the flip count for this split.', 'Each split is scored on its own, from zero.', 'A fresh local counter inside the outer loop.', 'Reusing one counter across splits is the faster idea, used by the optimal version.', 'Scoring one candidate from scratch.'),
      N(5, 'Walks over every letter of s.', 'Each letter may need a flip depending on which side of k it sits.', 'i runs over every index of the string.', 'Counting with two separate loops (before k, after k) does the same work.', 'The inner pass of a per-candidate count.'),
      N(6, 'Notes whether this letter is small.', 'Which side of the split needs a flip depends on the letter\'s case.', "In ASCII every small letter is 'a' or later, every capital letter comes before 'a'.", 'Comparing with toLowerCase() also works but builds a new string per letter.', 'Classifying a character by its code range.'),
      N(7, 'Checks for a small letter inside the capital part.', 'Before the split every letter must be capital, so a small one costs a flip.', 'Both tests must hold; && stops at the first false one.', 'Testing i < k once per letter keeps the two cases apart clearly.', 'Spotting a misplaced item on the left of a boundary.'),
      N(8, 'Counts one flip for a letter on the wrong side.', 'Changing this letter\'s case is the only way to make it fit its part.', 'cost grows by one.', 'Recording which letters flip would let us print the final word too.', 'Tallying the price of a candidate.'),
      N(9, 'Checks for a capital letter inside the small part.', 'After the split every letter must be small, so a capital one costs a flip.', 'This branch runs only when the first test failed and this one holds.', 'A separate if would also work, as the two cases never overlap.', 'Spotting a misplaced item on the right of a boundary.'),
      N(10, 'Counts one flip for a capital letter in the small part.', 'This capital letter must become small to sit after the split.', 'cost grows by one, exactly as in the other branch.', 'Merging both branches into one condition is shorter but harder to read.', 'Tallying the price of a candidate.'),
      N(13, 'Keeps the cheaper of the best so far and this split.', 'The answer is the cheapest split of all.', 'Math.min returns the smaller value.', 'An if (cost < best) assignment does the same.', 'Updating a running minimum.'),
      N(15, 'Returns the fewest flips found over all splits.', 'Every split was scored, so best is the true minimum.', 'best holds the smallest cost seen.', 'Returning k as well would also say where the boundary falls.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'There are n + 1 split points and each is scored by a full pass over the n letters; only counters are stored.' },
  },
  optimal: {
    name: 'Slide the split and adjust the cost by one letter',
    idea: 'With the split at 0 the cost is the number of capital letters. Moving the split one place to the right moves one letter into the capital part: a small letter now costs one more flip, a capital letter one fewer. So each next cost is the previous one plus or minus one; keep the smallest.',
    watch: ['i', 'cost', 'best'],
    listing: `function solve({ s }) {
  let cost = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] < 'a') {
      cost++;
    }
  }
  let best = cost;
  for (let i = 0; i < s.length; i++) {
    if (s[i] >= 'a') {
      cost++;
    } else {
      cost--;
    }
    best = Math.min(best, cost);
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the cost of the split at 0 at zero.', 'With the split at 0 the whole word must be small, and the first loop counts what that costs.', 'cost will hold the flips needed for the current split.', 'Starting from the other end (all capital) works symmetrically.', 'Seeding a sliding total before it moves.'),
      N(3, 'Walks over every letter once to price the first split.', 'Every capital letter must be flipped when the whole word is the small part.', 'i runs over every index of the string.', 'A filter and length would count the same but builds an array.', 'Computing the starting value of a sliding total.'),
      N(4, 'Checks whether this letter is capital.', 'Only capital letters cost a flip when every letter should be small.', "Capital letters have codes below 'a' in ASCII.", 'A regular expression test reads well but is slower per letter.', 'Classifying a character by its code range.'),
      N(5, 'Counts this capital letter as one flip.', 'It would have to become small for the split at 0.', 'cost grows by one.', 'Counting small letters instead suits the mirror version of the scan.', 'Building the opening total.'),
      N(8, 'Makes the split at 0 the best so far.', 'It is a valid answer, and later splits must beat it.', 'best copies the current cost.', 'Seeding best with s.length also works but hides that split 0 is a candidate.', 'Seeding a running minimum with the first candidate.'),
      N(9, 'Moves the split one letter to the right each pass.', 'After pass i the split sits after letter i, so all n other splits are visited once.', 'i runs over the indices in order; letter i joins the capital part.', 'Recounting each split from scratch is the brute force this replaces.', 'A sliding boundary that changes a total by one item.'),
      N(10, 'Checks whether the letter that joins the capital part is small.', 'The letter changes sides, so its cost changes in one direction or the other.', "Small letters are 'a' or later in ASCII.", 'Keeping two counters (small on the left, capital on the right) is the same idea spelled out.', 'Updating a total from the one item that moved.'),
      N(11, 'Adds a flip: this small letter must now become capital.', 'On the left of the split every letter must be capital.', 'cost grows by one.', 'Nothing else changes, so recounting is not needed.', 'Adjusting a sliding total upward.'),
      N(13, 'Removes a flip: this capital letter no longer needs to change.', 'It used to sit in the small part and cost a flip; now it is in the capital part where it fits.', 'cost shrinks by one.', 'It cannot go below zero, since this letter was counted earlier.', 'Adjusting a sliding total downward.'),
      N(15, 'Keeps the cheaper of the best so far and this split.', 'The answer is the cheapest of all split points.', 'Math.min returns the smaller value.', 'Remembering i too would say where the best boundary falls.', 'Updating a running minimum.'),
      N(17, 'Returns the fewest flips over all split points.', 'Every split from 0 to n has been priced once.', 'best holds the smallest cost seen.', 'Returning the flipped word is a different, longer output.', 'The end of a single sliding pass.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Two passes over the n letters, each doing a constant amount of work; only two counters are stored.' },
  },
  teaching: {
    statement: 'You are given a word made of English letters, some capital and some small. One operation changes the case of a single letter. Find the fewest operations after which all the capital letters come first and all the small letters come after them (either group may be empty).',
    inputFormat: 's: one word of letters a–z and A–Z.',
    outputFormat: 'One whole number: the fewest case changes needed.',
    intuition: 'The finished word is "capitals, then smalls", so it is fully described by the point where the capitals stop. For a chosen point the cost is easy: small letters to its left plus capital letters to its right. Moving the point by one letter changes that cost by exactly one, so all points can be priced in a single sweep.',
    bruteForce: 'Try all n + 1 split points and count the flips for each from scratch: O(n²) time, O(1) memory.',
    optimal: 'Price the split at 0 (number of capitals), then slide the split right, adding one for a small letter and subtracting one for a capital letter, keeping the minimum: O(n) time, O(1) memory.',
    edgeCases: ['A word already in order, such as KMpq → 0.', 'All small or all capital → 0, because either group may be empty.', 'A single letter → 0.', 'Small letters first, capitals last (abCD) → 2: flipping either pair costs the same.'],
    mistakes: ['Forgetting the split points at the two ends (all small, all capital).', 'Counting flips as "letters out of place" against the sorted word, which is a different question.', 'Comparing letters with toUpperCase() but forgetting that the comparison must be per character, not per word.'],
    hints: ['If you knew where the capital part ends, how would you count the flips?', 'When that boundary moves right by one letter, how many letters change their status?'],
    interview: 'Ask whether an empty group is allowed (it is). State the n² split scan first, then the one-pass sliding count; mention that a two-state DP (still capital / already small) gives the same O(n) result.',
  },
  examples: [
    { name: 'Mixed word', raw: { s: 'xYzQwE' }, why: 'Several splits tie or differ by one; the sweep must find the cheapest of the seven.' },
    { name: 'Already in order', raw: { s: 'KMpq' }, why: 'Capitals already come first, so no flips are needed and the answer is 0.' },
    { name: 'Single letter', raw: { s: 'a' }, why: 'The smallest input: any one letter is already in order.' },
    { name: 'Smalls first', raw: { s: 'abCD' }, why: 'Exactly backwards: the best splits cost 2, at either end or in the middle.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const lean = rand();
    const letters = Array.from({ length: n }, (): string => {
      const ch = String.fromCharCode(97 + randInt(rand, 0, 25));
      return rand() < lean ? ch.toUpperCase() : ch;
    });
    return { s: letters.join('') };
  },
});
