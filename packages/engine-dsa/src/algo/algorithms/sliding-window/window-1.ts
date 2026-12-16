import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote, Viz } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';
import { lower, randWord, textViz } from '../basics/kit.js';

/**
 * The Odyssey sheet's first sliding-window problems (positions 268, 269 and 271). Each brute
 * approach tries every choice or every subarray; each optimal approach keeps one window and moves
 * its edges forward only, so every element enters and leaves at most once.
 */

const S = String;
const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k);

const fnNote = (does: string, fields: string, when = 'Any small routine over a short list or string.'): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input object.',
    `The input object is destructured so ${fields} can be used by name.`,
    'A plain function keeps the idea visible; a class would add nothing here.',
    when,
  );

// ───────────────────────────── 268 · Maximum Points You Can Obtain from Cards ─────────────────────────────

export interface CardsIn {
  readonly cards: number[];
  readonly k: number;
}

/** The cards, with the ones taken from the left and from the right lit. */
const cardsPic = (cards: ReadonlyArray<number>, left: number, right: number, marks: Record<string, number> = {}): Viz =>
  arrayViz(cards, { highlight: [...range(0, left), ...range(cards.length - right, cards.length)], marks });

const cardsBrute: Approach<CardsIn, number> = {
  key: 'brute',
  name: 'Try every split and add it up from scratch',
  idea: 'The k cards are always some number taken from the left plus the rest from the right. Try every split, add that split\'s cards up from scratch, and keep the largest. Each split costs k additions, so the whole thing is O(k²).',
  listing: `function solve({ cards, k }) {
  const n = cards.length;
  let best = 0;
  for (let left = 0; left <= k; left++) {
    let sum = 0;
    for (let i = 0; i < left; i++) sum += cards[i];
    for (let i = 0; i < k - left; i++) sum += cards[n - 1 - i];
    best = Math.max(best, sum);
  }
  return best;
}`,
  syntaxLines: [9, 11],
  notes: [
    fnNote('returns the most points k cards taken from the two ends can score', 'cards and k'),
    N(2, 'Stores how many cards are in the row.', 'Cards taken from the right are counted back from the last index.', 'n is read once from cards.length.', 'Reading cards.length every time works the same; n is shorter.', 'Any routine that indexes from the end of a list.'),
    N(3, 'Starts the best score at zero.', 'Every card is worth at least 1, so any real split beats it.', 'A plain number that only grows.', 'Starting at −Infinity is safer for negative values, which this problem does not have.', 'Seeding a maximum before a search.'),
    N(4, 'Tries every number of cards to take from the left, from 0 to k.', 'Whatever the order of picks, the k cards are a left block plus a right block.', 'left runs from 0 to k inclusive; the right block gets the remaining k − left.', 'Trying every order of picks would be exponential and gives the same sets.', 'Enumerating the ways to split a fixed total between two ends.'),
    N(5, 'Starts this split\'s score at zero.', 'Each split is added up on its own, from nothing.', 'A fresh counter for every split.', 'Reusing the previous split\'s sum is the optimal approach\'s trick.', 'Recomputing a total from scratch for each candidate.'),
    N(6, 'Adds the first left cards.', 'Those are the cards taken from the left end.', 'i runs over indices 0 to left − 1.', 'A prefix-sum table would give this in one lookup.', 'Summing a block at the start of a list.'),
    N(7, 'Adds the last k − left cards.', 'Those are the cards taken from the right end.', 'n − 1 − i walks back from the last index.', 'A suffix-sum table would give this in one lookup.', 'Summing a block at the end of a list.'),
    N(8, 'Keeps the larger of the best so far and this split\'s score.', 'The answer is the best over every split.', 'Math.max returns the bigger number.', 'Storing every split\'s score would waste memory; only the best is asked.', 'Running maximum over candidates.'),
    N(10, 'Returns the best score over all splits.', 'Every possible split has been scored.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(k²)', space: 'O(1)', reason: 'There are k + 1 splits and each one adds up k cards from scratch; only a few counters are kept.' },
  run({ cards, k }, t) {
    const n = cards.length;
    t.emit('size', 2, `There are ${S(n)} cards and we must take ${S(k)}.`, cardsPic(cards, 0, 0), [['n', n], ['k', k]]);
    let best = 0;
    t.emit('best', 3, 'No split has been scored yet, so best = 0.', cardsPic(cards, 0, 0), [['best', 0]]);
    for (let left = 0; left <= k; left++) {
      const right = k - left;
      t.emit('split', 4, `Split: ${S(left)} card(s) from the left and ${S(right)} from the right.`, cardsPic(cards, left, right), [['left', left]]);
      let sum = 0;
      t.emit('zero', 5, 'Start this split\'s score at 0.', cardsPic(cards, left, right), [['sum', 0]]);
      for (let i = 0; i < left; i++) {
        sum += cards[i] ?? 0;
        t.emit('add-l', 6, `Add left card ${S(i)} worth ${S(cards[i])}: sum = ${S(sum)}.`, cardsPic(cards, left, right, { i }), [['i', i], ['sum', sum]]);
      }
      for (let i = 0; i < right; i++) {
        sum += cards[n - 1 - i] ?? 0;
        t.emit('add-r', 7, `Add right card ${S(n - 1 - i)} worth ${S(cards[n - 1 - i])}: sum = ${S(sum)}.`, cardsPic(cards, left, right, { i: n - 1 - i }), [['i', i], ['sum', sum]]);
      }
      const was = best;
      best = Math.max(best, sum);
      t.emit('max', 8, best > was ? `${S(sum)} beats ${S(was)}: best = ${S(best)}.` : `${S(sum)} does not beat ${S(best)}; best stays.`, cardsPic(cards, left, right), [['sum', sum], ['best', best]]);
    }
    t.emit('return', 10, `Every split was scored; the most points possible is ${S(best)}.`, cardsPic(cards, 0, 0), [['answer', best]]);
    return best;
  },
};

export const maxPointsCards: AlgorithmDef<CardsIn, number> = {
  id: 'max-points-cards',
  title: 'Maximum Points You Can Obtain from Cards',
  source: credit(305, 'Maximum Points You Can Obtain from Cards', 268, 'maximum-points-you-can-obtain-from-cards-'),
  family: 'two-pointer',
  catalogueIds: ['t0305'],
  fields: [
    { name: 'cards', label: 'Card points, in row order', hint: 'Whole numbers 1 to 20, commas between. 1 to 10 cards.' },
    { name: 'k', label: 'Cards to take', hint: 'From 1 up to the number of cards.' },
  ],
  limits: '1–10 cards, each worth 1 to 20 points; k from 1 to the number of cards. (The original allows a hundred thousand cards; ten keeps every swap visible.)',
  parse(raw) {
    const cards = intList(raw['cards'], 'cards', { min: 1, max: 10, lo: 1, hi: 20 });
    if (!cards.ok) return cards;
    const k = intValue(raw['k'], 'k', 1, 10);
    if (!k.ok) return k;
    if (k.input > cards.input.length) return err('k', `k = ${S(k.input)} is more than the ${S(cards.input.length)} card(s) in the row.`);
    return { ok: true, input: { cards: cards.input, k: k.input } };
  },
  optimalName: 'Slide the taken block around the end',
  approaches: [cardsBrute],
  listing: `function solve({ cards, k }) {
  const n = cards.length;
  let sum = 0;
  for (let i = 0; i < k; i++) sum += cards[i];
  let best = sum;
  for (let r = 1; r <= k; r++) {
    sum = sum - cards[k - r] + cards[n - r];
    best = Math.max(best, sum);
  }
  return best;
}`,
  syntaxLines: [9, 11],
  notes: [
    fnNote('returns the most points k cards taken from the two ends can score', 'cards and k'),
    N(2, 'Stores how many cards are in the row.', 'Cards taken from the right are counted back from the last index.', 'n is read once from cards.length.', 'Reading cards.length every time works the same; n is shorter.', 'Any routine that indexes from the end of a list.'),
    N(3, 'Starts the running score at zero.', 'It will hold the score of the split being looked at.', 'A plain counter.', 'reduce on a slice would do the same in one expression.', 'Building the first window of a sliding window.'),
    N(4, 'Adds the first k cards: the split that takes everything from the left.', 'It is the starting window; every other split is one swap away from the previous one.', 'i runs over indices 0 to k − 1.', 'Starting from all-right and moving the other way works equally well.', 'Summing the first window before sliding.'),
    N(5, 'Records that split as the best so far.', 'It is a real choice of k cards, so it is a valid answer to beat.', 'best copies sum.', 'Starting best at 0 also works here because all points are positive.', 'Seeding a maximum with the first candidate.'),
    N(6, 'Moves r cards, one at a time, from the left block to the right block.', 'After r moves the split is k − r from the left and r from the right.', 'r runs from 1 to k, so every split is visited once.', 'Recomputing each split from scratch is the brute approach.', 'Sliding a fixed-size window by one position.'),
    N(7, 'Drops the innermost left card and adds the next card from the right end.', 'Only those two cards differ between neighbouring splits.', 'cards[k − r] leaves the left block; cards[n − r] joins the right block.', 'Two separate prefix and suffix sums give the same totals with extra memory.', 'Updating a window total by what leaves and what enters.'),
    N(8, 'Keeps the larger of the best so far and this split\'s score.', 'The answer is the best over every split.', 'Math.max returns the bigger number.', 'Storing every split\'s score would waste memory; only the best is asked.', 'Running maximum over candidates.'),
    N(10, 'Returns the best score over all splits.', 'Every split has been reached by one swap from the one before.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of a sliding-window maximum.'),
  ],
  complexity: { time: 'O(k)', space: 'O(1)', reason: 'k additions build the first split and k swaps visit the rest, each in constant time; only two counters are kept.' },
  run({ cards, k }, t) {
    const n = cards.length;
    t.emit('size', 2, `There are ${S(n)} cards and we must take ${S(k)}.`, cardsPic(cards, 0, 0), [['n', n], ['k', k]]);
    let sum = 0;
    t.emit('zero', 3, 'The running score starts at 0.', cardsPic(cards, 0, 0), [['sum', 0]]);
    for (let i = 0; i < k; i++) {
      sum += cards[i] ?? 0;
      t.emit('add', 4, `Take left card ${S(i)} worth ${S(cards[i])}: sum = ${S(sum)}.`, cardsPic(cards, i + 1, 0, { i }), [['i', i], ['sum', sum]]);
    }
    let best = sum;
    t.emit('seed', 5, `All ${S(k)} card(s) from the left score ${S(sum)}; that is the best so far.`, cardsPic(cards, k, 0), [['best', best]]);
    for (let r = 1; r <= k; r++) {
      t.emit('move', 6, `Next split: ${S(k - r)} from the left and ${S(r)} from the right.`, cardsPic(cards, k - r + 1, r - 1), [['r', r]]);
      const out = cards[k - r] ?? 0;
      const inn = cards[n - r] ?? 0;
      sum = sum - out + inn;
      t.emit('swap', 7, `Give back card ${S(k - r)} (${S(out)}) and take card ${S(n - r)} (${S(inn)}): sum = ${S(sum)}.`, cardsPic(cards, k - r, r, { out: k - r, in: n - r }), [['r', r], ['sum', sum]]);
      const was = best;
      best = Math.max(best, sum);
      t.emit('max', 8, best > was ? `${S(sum)} beats ${S(was)}: best = ${S(best)}.` : `${S(sum)} does not beat ${S(best)}; best stays.`, cardsPic(cards, k - r, r), [['sum', sum], ['best', best]]);
    }
    t.emit('return', 10, `Every split was visited; the most points possible is ${S(best)}.`, cardsPic(cards, 0, 0), [['answer', best]]);
    return best;
  },
  oracle: ({ cards, k }) => {
    // The cards left behind form one unbroken middle block of n − k cards: make it as cheap as possible.
    const n = cards.length;
    const total = cards.reduce((a, b) => a + b, 0);
    const keep = n - k;
    let cheapest = Infinity;
    for (let s = 0; s + keep <= n; s++) {
      let mid = 0;
      for (let j = s; j < s + keep; j++) mid += cards[j] ?? 0;
      cheapest = Math.min(cheapest, mid);
    }
    return total - cheapest;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Cards lie in a row, each worth some points. You must take exactly k cards, one at a time, and each card you take must come from the left end or the right end of what is left. Return the most points you can collect.',
    inputFormat: 'A list of 1 to 10 card values (whole numbers 1 to 20) and a whole number k from 1 to the number of cards.',
    outputFormat: 'One whole number: the highest total score.',
    intuition: 'The order of the picks does not matter, only how many come from each end. So the k cards are always a block from the left plus a block from the right. Start with all k from the left, then move them to the right one card at a time, adjusting the total by the one card that leaves and the one that enters.',
    bruteForce: 'Try every split of k into left and right, add each split up from scratch, and keep the best. O(k²).',
    optimal: 'Sum the first k cards, then for r = 1 to k swap the innermost left card for the next right-end card, updating the total in O(1) and keeping the maximum. O(k) time, O(1) memory.',
    edgeCases: ['k equals the number of cards: every card is taken, so the answer is the whole sum.', 'One card: k must be 1 and the answer is that card.', 'All cards equal: every split scores the same.'],
    mistakes: ['Picking the larger end greedily each turn — a small card can hide large ones behind it.', 'Off-by-one in the indices of the card leaving (k − r) or entering (n − r).', 'Forgetting the split that takes all k cards from one end.'],
    hints: ['Does it matter in what order the cards were taken, or only how many came from each end?', 'Two neighbouring splits differ by exactly two cards. Which two?'],
    interview: 'Say the reframing first (left block plus right block, or equally the cheapest middle block of n − k left behind), then show the O(1) update between neighbouring splits.',
  },
  examples: [
    { name: 'Mixed split', raw: { cards: '3, 1, 2, 9, 1, 8, 7', k: '3' }, why: 'One card from the left (3) and two from the right (8 + 7) score 18, beating all three from the right (16).' },
    { name: 'Greedy trap', raw: { cards: '5, 1, 1, 20, 4', k: '2' }, why: 'Taking the bigger end first (5) loses; the best is 20 + 4 from the right. Answer 24.' },
    { name: 'Take every card', raw: { cards: '4, 6, 2', k: '3' }, why: 'k equals the number of cards, so every split takes them all: 12.' },
    { name: 'One card', raw: { cards: '11', k: '1' }, why: 'The smallest case: the single card is taken from either end.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const cards = Array.from({ length: n }, () => randInt(rand, 1, 20));
    const k = rand() < 0.1 ? n : randInt(rand, 1, n);
    return { cards: cards.join(', '), k: S(k) };
  },
};

// ───────────────────────────── 269 · Longest Substring Without Repeating Characters ─────────────────────────────

export interface NoRepeatIn {
  readonly s: string;
}

/** The string with the current window lit as done, the cell being read hot, and cells left behind muted. */
const strPic = (s: string, left: number, right: number | null, hot: number[] = []): Viz =>
  textViz([
    { label: 's', text: s, hot, done: right === null ? [] : range(left, right + 1), off: range(0, left) },
    { label: 'window', text: right === null || right < left ? '' : ' '.repeat(left) + s.slice(left, right + 1) },
  ]);

const lastText = (m: ReadonlyMap<string, number>) => (m.size === 0 ? '(empty)' : [...m].map(([c, i]) => `${c}→${S(i)}`).join(', '));

const noRepeatBrute: Approach<NoRepeatIn, number> = {
  key: 'brute',
  name: 'Grow a substring from every start',
  idea: 'From every starting letter, extend to the right while no letter repeats, using a set to spot the first repeat, and keep the longest length seen. Each start rescans letters the previous start already checked, so it costs O(n²).',
  listing: `function solve({ s }) {
  let best = 0;
  for (let i = 0; i < s.length; i++) {
    const seen = new Set();
    for (let j = i; j < s.length; j++) {
      if (seen.has(s[j])) break;
      seen.add(s[j]);
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fnNote('returns the length of the longest stretch of s with no letter repeated', 's', 'Any small routine over the letters of a string.'),
    N(2, 'Starts the best length at zero.', 'Any real stretch is at least one letter long, so it beats zero.', 'A plain number that only grows.', 'Storing the stretch itself is possible but only its length is asked.', 'Seeding a maximum before a search.'),
    N(3, 'Tries every letter as the start of a stretch.', 'The longest stretch must start somewhere, so trying every start cannot miss it.', 'i runs over every index of s.', 'The sliding window reuses work between starts instead of restarting.', 'Exhaustive search over the start of a substring.'),
    N(4, 'Creates an empty set of letters for this start.', 'It holds the letters already inside the current stretch.', 'new Set() gives constant-time has and add.', 'A 26-slot array of flags would do the same for lowercase letters.', 'Tracking which items a range already contains.'),
    N(5, 'Extends the stretch one letter at a time to the right.', 'The stretch keeps growing until a letter repeats.', 'j runs from i to the end of s.', 'Checking every end without stopping early would waste work after the first repeat.', 'Growing a range from a fixed start.'),
    N(6, 'Stops as soon as the next letter is already in the stretch.', 'Every longer stretch from this start would contain that repeat too.', 'break leaves the inner loop and moves to the next start.', 'Continuing would only find invalid stretches.', 'Cutting a search short once it can no longer succeed.'),
    N(7, 'Adds the new letter to the set.', 'It is now part of the stretch and must not appear again.', 'seen.add stores the letter.', 'Adding before the check would make every letter look repeated.', 'Recording an item as used.'),
    N(8, 'Keeps the larger of the best so far and this stretch\'s length.', 'The stretch i..j has no repeats, so it is a valid candidate.', 'j − i + 1 counts both ends.', 'Writing j − i would be one short.', 'Running maximum over valid ranges.'),
    N(11, 'Returns the longest length found.', 'Every start has been extended as far as it can go.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(σ)', reason: 'Every start may scan up to n letters; the set never holds more than σ letters (26 for lowercase).' },
  run({ s }, t) {
    let best = 0;
    t.emit('best', 2, 'No stretch has been measured yet, so best = 0.', strPic(s, 0, null), [['best', 0]]);
    for (let i = 0; i < s.length; i++) {
      t.emit('start', 3, `Start a new stretch at index ${S(i)} (letter "${s[i] ?? ''}").`, strPic(s, i, null, [i]), [['i', i]]);
      const seen = new Set<string>();
      t.emit('set', 4, 'The set of letters in this stretch starts empty.', strPic(s, i, null, [i]), [['seen', '{}']]);
      for (let j = i; j < s.length; j++) {
        const c = s[j] ?? '';
        t.emit('extend', 5, `Try to add index ${S(j)}, letter "${c}".`, strPic(s, i, j - 1, [j]), [['i', i], ['j', j]]);
        if (seen.has(c)) {
          t.emit('repeat', 6, `"${c}" is already in the stretch, so no longer stretch from ${S(i)} works.`, strPic(s, i, j - 1, [j]), [['i', i], ['j', j]]);
          break;
        }
        t.emit('fresh', 6, `"${c}" is not in the stretch yet, so it may join.`, strPic(s, i, j - 1, [j]), [['i', i], ['j', j]]);
        seen.add(c);
        t.emit('add', 7, `Add "${c}": the stretch now holds {${[...seen].join(', ')}}.`, strPic(s, i, j, [j]), [['seen', `{${[...seen].join(', ')}}`]]);
        const was = best;
        best = Math.max(best, j - i + 1);
        t.emit('max', 8, best > was ? `Stretch ${S(i)}..${S(j)} is ${S(j - i + 1)} long: the longest so far.` : `Stretch ${S(i)}..${S(j)} is ${S(j - i + 1)} long; best stays ${S(best)}.`, strPic(s, i, j), [['best', best]]);
      }
    }
    t.emit('return', 11, `Every start was tried; the longest stretch without a repeat has ${S(best)} letter(s).`, strPic(s, 0, null), [['answer', best]]);
    return best;
  },
};

export const longestSubstringNoRepeat: AlgorithmDef<NoRepeatIn, number> = {
  id: 'longest-substring-no-repeat',
  title: 'Longest Substring Without Repeating Characters',
  source: credit(16, 'Longest Substring Without Repeating Characters', 269, 'longest-substring-without-repeating-characters'),
  family: 'two-pointer',
  catalogueIds: ['t0016'],
  fields: [{ name: 's', label: 'Text', hint: 'Lowercase letters a–z only, 1 to 12 of them.' }],
  limits: '1–12 lowercase letters. (The original allows fifty thousand; twelve keeps every window move visible.)',
  parse(raw) {
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  optimalName: 'Sliding window that jumps past the last repeat',
  approaches: [noRepeatBrute],
  listing: `function solve({ s }) {
  const last = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < s.length; right++) {
    const ch = s[right];
    if (last.has(ch) && last.get(ch) >= left) {
      left = last.get(ch) + 1;
    }
    last.set(ch, right);
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  syntaxLines: [8, 11, 13],
  notes: [
    fnNote('returns the length of the longest stretch of s with no letter repeated', 's', 'Any small routine over the letters of a string.'),
    N(2, 'Creates a map from each letter to the last index where it was seen.', 'When a letter repeats, the map says exactly where the window must restart.', 'new Map() gives constant-time get and set.', 'A set with a shrinking loop also works, but moves left one letter at a time.', 'Remembering the latest position of each value.'),
    N(3, 'Starts the window at index 0 and the best length at zero.', 'The window left..right always holds letters with no repeat.', 'left is the window\'s first index; best only grows.', 'Keeping the window as a separate string would cost copying.', 'Setting up a variable-size sliding window.'),
    N(4, 'Moves the right edge one letter further on every pass.', 'Every possible end of the stretch is tried exactly once.', 'right runs over every index of s.', 'Trying every start as well is the O(n²) brute approach.', 'The outer loop of a sliding window.'),
    N(5, 'Reads the letter that is entering the window.', 'It is the one that might repeat a letter already inside.', 'ch is a copy of s[right], the newest letter.', 'Writing s[right] each time works but is longer.', 'Naming the element that enters a window.'),
    N(6, 'Checks whether that letter was seen inside the current window.', 'Only a copy inside left..right is a real repeat; older copies were already dropped.', 'The map must hold ch and its index must be at least left.', 'Skipping the >= left test lets left jump backwards and gives wrong answers.', 'Ignoring stale entries in a last-seen map.'),
    N(7, 'Moves the left edge just past the earlier copy of the letter.', 'Any window that still contains that copy would hold the letter twice.', 'last.get(ch) + 1 is the first index after the earlier copy.', 'Moving left one step at a time reaches the same place more slowly.', 'Jumping a window\'s start past a conflict.'),
    N(9, 'Records right as the latest index of this letter.', 'Future repeats must compare against this newest copy.', 'last.set overwrites any older index.', 'Keeping every index of the letter is not needed; only the newest matters.', 'Updating a last-seen map.'),
    N(10, 'Keeps the larger of the best so far and the window\'s length.', 'The window now has no repeat, so it is a valid stretch.', 'right − left + 1 counts both ends.', 'Recording the window\'s bounds as well would let us return the stretch itself.', 'Running maximum over valid windows.'),
    N(12, 'Returns the longest length found.', 'For every end, the window was the longest valid stretch ending there.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of a sliding-window maximum.'),
  ],
  complexity: { time: 'O(n)', space: 'O(σ)', reason: 'right moves n times and every step does constant work in the map; the map holds at most σ letters (26 for lowercase).' },
  run({ s }, t) {
    const last = new Map<string, number>();
    let left = 0;
    let best = 0;
    t.emit('map', 2, 'The last-seen map starts empty: no letter has been read.', strPic(s, 0, null), [['last', lastText(last)]]);
    t.emit('init', 3, 'The window starts at index 0 and best = 0.', strPic(s, 0, null), [['left', 0], ['best', 0]]);
    for (let right = 0; right < s.length; right++) {
      t.emit('extend', 4, `Grow the window to end at index ${S(right)}.`, strPic(s, left, right - 1, [right]), [['left', left], ['right', right]]);
      const ch = s[right] ?? '';
      t.emit('read', 5, `The letter entering the window is "${ch}".`, strPic(s, left, right - 1, [right]), [['ch', ch]]);
      const prev = last.get(ch);
      const clash = prev !== undefined && prev >= left;
      t.emit(
        'check',
        6,
        prev === undefined ? `"${ch}" has not been seen before, so there is no repeat.` : clash ? `"${ch}" was last seen at index ${S(prev)}, inside the window: a repeat.` : `"${ch}" was last seen at index ${S(prev)}, which is before left = ${S(left)}, so it no longer counts.`,
        strPic(s, left, right - 1, prev === undefined ? [right] : [prev, right]),
        [['left', left], ['last', lastText(last)]],
      );
      if (clash) {
        left = (prev ?? 0) + 1;
        t.emit('jump', 7, `Move left to ${S(left)}, just past the earlier "${ch}".`, strPic(s, left, right - 1, [right]), [['left', left]]);
      }
      last.set(ch, right);
      t.emit('remember', 9, `Remember "${ch}" at index ${S(right)}.`, strPic(s, left, right, [right]), [['last', lastText(last)]]);
      const was = best;
      best = Math.max(best, right - left + 1);
      t.emit('max', 10, best > was ? `Window ${S(left)}..${S(right)} is ${S(right - left + 1)} long: the longest so far.` : `Window ${S(left)}..${S(right)} is ${S(right - left + 1)} long; best stays ${S(best)}.`, strPic(s, left, right), [['best', best]]);
    }
    t.emit('return', 12, `The longest stretch without a repeated letter has ${S(best)} letter(s).`, strPic(s, 0, null), [['answer', best]]);
    return best;
  },
  oracle: ({ s }) => {
    // Check every substring directly: it has no repeat when its letters, as a set, are as many as its length.
    let best = 0;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j <= s.length; j++) {
        if (new Set(s.slice(i, j)).size === j - i) best = Math.max(best, j - i);
      }
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Given a string, find the length of its longest unbroken stretch (substring) in which no letter appears twice.',
    inputFormat: 'One string of 1 to 12 lowercase letters a–z.',
    outputFormat: 'One whole number: the length of the longest stretch with all letters different.',
    intuition: 'Keep a window that never contains a repeat. Grow it on the right; when the new letter already appears in the window, every window that still includes that earlier copy is broken, so the left edge can jump straight past it.',
    bruteForce: 'From every start, extend to the right with a set of seen letters until a letter repeats, and keep the longest. O(n²).',
    optimal: 'One pass with a map from letter to its last index. When the incoming letter\'s last index is inside the window, move left just past it. Record the window length after each step. O(n) time, O(σ) memory.',
    edgeCases: ['A single letter: the answer is 1.', 'Every letter the same: the answer is 1.', 'A repeat whose earlier copy is already left of the window (like "abba"): it must be ignored.'],
    mistakes: ['Moving left to last[ch] + 1 without checking it is inside the window, which can move left backwards.', 'Measuring the length as right − left and missing one letter.', 'Confusing substring (unbroken) with subsequence (letters may be skipped).'],
    hints: ['If the window left..right has no repeat and s[right + 1] repeats some letter inside it, where is the first start that could work?', 'What do you need to remember about each letter to answer that in one step?'],
    interview: 'State the invariant (the window never holds a repeat), show why left never needs to move back, and mention the stale-index check with an "abba"-style example.',
  },
  examples: [
    { name: 'Two long windows', raw: { s: 'cadbzabcd' }, why: 'The window jumps twice when "a" and then "b" repeat; the longest stretch has 5 letters.' },
    { name: 'Stale repeat', raw: { s: 'abba' }, why: 'The last "a" was seen at 0, already left of the window, so the window must not jump back. Answer 2.' },
    { name: 'All the same', raw: { s: 'mmmm' }, why: 'Every new letter repeats the one before: the answer is 1.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The smallest case: a single letter is a stretch of length 1.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, 12);
    const letters = rand() < 0.3 ? 'ab' : rand() < 0.5 ? 'abcd' : 'abcdefghij';
    return { s: randWord(rand, len, letters) };
  },
};

// ───────────────────────────── 271 · Fruit Into Baskets ─────────────────────────────

export interface FruitIn {
  readonly fruits: number[];
}

/** The row of trees with the window's edges marked, beside the basket counts. */
function basketPic(fruits: ReadonlyArray<number>, count: ReadonlyMap<number, number>, left: number, right: number | null, hot: number | null): Viz {
  return {
    kind: 'hash',
    values: [...fruits],
    marks: right === null ? { left } : { left, right },
    highlight: right === null ? [] : [right],
    table: [...count].map(([k, v]) => ({ key: `type ${S(k)}`, value: S(v) })),
    hot: hot === null ? null : `type ${S(hot)}`,
    found: null,
  };
}

const countText = (m: ReadonlyMap<number, number>) => (m.size === 0 ? '(empty)' : [...m].map(([k, v]) => `${S(k)}:${S(v)}`).join(', '));

const fruitBrute: Approach<FruitIn, number> = {
  key: 'brute',
  name: 'Start picking at every tree',
  idea: 'From every starting tree, walk right collecting fruit types in a set and stop as soon as a third type appears; keep the longest walk. Each start rescans trees the previous start already saw, so it costs O(n²).',
  listing: `function solve({ fruits }) {
  let best = 0;
  for (let i = 0; i < fruits.length; i++) {
    const kinds = new Set();
    for (let j = i; j < fruits.length; j++) {
      kinds.add(fruits[j]);
      if (kinds.size > 2) break;
      best = Math.max(best, j - i + 1);
    }
  }
  return best;
}`,
  syntaxLines: [9, 10, 12],
  notes: [
    fnNote('returns the most fruit two baskets can collect from one unbroken run of trees', 'fruits'),
    N(2, 'Starts the best count at zero.', 'Any real run picks at least one fruit, so it beats zero.', 'A plain number that only grows.', 'Storing the run itself is possible but only its length is asked.', 'Seeding a maximum before a search.'),
    N(3, 'Tries every tree as the place to start picking.', 'The best run starts somewhere, so trying every start cannot miss it.', 'i runs over every index of the row.', 'The sliding window reuses work between starts instead of restarting.', 'Exhaustive search over the start of a subarray.'),
    N(4, 'Creates an empty set of fruit types for this start.', 'It holds the types already in the baskets for this run.', 'new Set() gives constant-time add and size.', 'A count map would also work, but only the number of types matters here.', 'Tracking which distinct values a range contains.'),
    N(5, 'Walks right one tree at a time from the start.', 'The run keeps growing until a third type would be needed.', 'j runs from i to the end of the row.', 'Checking every end without stopping early would waste work.', 'Growing a range from a fixed start.'),
    N(6, 'Puts this tree\'s fruit type into the set.', 'A type already present changes nothing; a new one may need a third basket.', 'add ignores a type that is already there.', 'Checking has() first is not needed; add is safe either way.', 'Recording the distinct values seen.'),
    N(7, 'Stops once three different types have been seen.', 'Two baskets cannot hold three types, and a longer run would still contain all three.', 'size > 2 means a third type just arrived.', 'Continuing would only find invalid runs.', 'Cutting a search short once it can no longer succeed.'),
    N(8, 'Keeps the larger of the best so far and this run\'s length.', 'The run i..j uses at most two types, so it is valid.', 'j − i + 1 counts both ends.', 'Writing j − i would be one short.', 'Running maximum over valid ranges.'),
    N(11, 'Returns the most fruit found.', 'Every start has been walked as far as two baskets allow.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Every start may walk up to n trees; the set never holds more than three types.' },
  run({ fruits }, t) {
    let best = 0;
    const pic = (i: number, j: number | null) =>
      arrayViz(fruits, { marks: j === null ? { i } : { i, j }, highlight: j === null ? [i] : [j], range: j === null ? null : [i, j] });
    t.emit('best', 2, 'No run has been measured yet, so best = 0.', arrayViz(fruits), [['best', 0]]);
    for (let i = 0; i < fruits.length; i++) {
      t.emit('start', 3, `Start picking at tree ${S(i)}.`, pic(i, null), [['i', i]]);
      const kinds = new Set<number>();
      t.emit('set', 4, 'Both baskets are empty for this start.', pic(i, null), [['kinds', '{}']]);
      for (let j = i; j < fruits.length; j++) {
        t.emit('walk', 5, `Reach tree ${S(j)}, which grows fruit type ${S(fruits[j])}.`, pic(i, j), [['i', i], ['j', j]]);
        kinds.add(fruits[j] ?? 0);
        t.emit('add', 6, `Types in the baskets: {${[...kinds].join(', ')}}.`, pic(i, j), [['kinds', `{${[...kinds].join(', ')}}`]]);
        if (kinds.size > 2) {
          t.emit('stop', 7, `That makes ${S(kinds.size)} types, more than two baskets hold, so stop this run.`, pic(i, j), [['size', kinds.size]]);
          break;
        }
        t.emit('ok', 7, `${S(kinds.size)} type(s) still fit in two baskets.`, pic(i, j), [['size', kinds.size]]);
        const was = best;
        best = Math.max(best, j - i + 1);
        t.emit('max', 8, best > was ? `Run ${S(i)}..${S(j)} picks ${S(j - i + 1)} fruit: the most so far.` : `Run ${S(i)}..${S(j)} picks ${S(j - i + 1)} fruit; best stays ${S(best)}.`, pic(i, j), [['best', best]]);
      }
    }
    t.emit('return', 11, `Every start was tried; the most fruit is ${S(best)}.`, arrayViz(fruits), [['answer', best]]);
    return best;
  },
};

export const fruitIntoBaskets: AlgorithmDef<FruitIn, number> = {
  id: 'fruit-into-baskets',
  title: 'Fruit Into Baskets',
  source: credit(329, 'Fruit Into Baskets', 271, 'fruit-into-baskets'),
  family: 'two-pointer',
  catalogueIds: ['t0329'],
  fields: [{ name: 'fruits', label: 'Fruit type of each tree', hint: 'Whole numbers 0 to 9, commas between, in row order. 1 to 12 trees.' }],
  limits: '1–12 trees, each fruit type from 0 to 9. (The original allows a hundred thousand trees with types below the row length; twelve keeps every window move visible.)',
  parse(raw) {
    const fruits = intList(raw['fruits'], 'fruits', { min: 1, max: 12, lo: 0, hi: 9 });
    if (!fruits.ok) return fruits;
    return { ok: true, input: { fruits: fruits.input } };
  },
  optimalName: 'Sliding window with a count per fruit type',
  approaches: [fruitBrute],
  listing: `function solve({ fruits }) {
  const count = new Map();
  let left = 0, best = 0;
  for (let right = 0; right < fruits.length; right++) {
    count.set(fruits[right], (count.get(fruits[right]) ?? 0) + 1);
    while (count.size > 2) {
      const f = fruits[left];
      count.set(f, count.get(f) - 1);
      if (count.get(f) === 0) count.delete(f);
      left++;
    }
    best = Math.max(best, right - left + 1);
  }
  return best;
}`,
  syntaxLines: [11, 13, 15],
  notes: [
    fnNote('returns the most fruit two baskets can collect from one unbroken run of trees', 'fruits'),
    N(2, 'Creates a map from fruit type to how many of it the window holds.', 'When a type\'s count drops to zero it has left the baskets entirely.', 'new Map() gives constant-time get, set and delete; its size is the number of types.', 'A set alone cannot tell when the last fruit of a type leaves the window.', 'Counting values inside a moving window.'),
    N(3, 'Starts the window at tree 0 and the best count at zero.', 'The window left..right always holds at most two types.', 'left is the window\'s first index; best only grows.', 'Copying the window into a list would cost time on every move.', 'Setting up a variable-size sliding window.'),
    N(4, 'Moves the right edge one tree further on every pass.', 'Every possible end of the run is tried exactly once.', 'right runs over every index of the row.', 'Trying every start as well is the O(n²) brute approach.', 'The outer loop of a sliding window.'),
    N(5, 'Adds this tree\'s fruit to its type\'s count.', 'The fruit is now in a basket.', '?? 0 treats a type not yet in the map as a count of zero.', 'Checking has() first and branching does the same in more lines.', 'Incrementing a count in a frequency map.'),
    N(6, 'Shrinks the window while it holds more than two types.', 'Two baskets cannot hold three types, so the window is invalid.', 'count.size is the number of types with a non-zero count.', 'Some write this as an if that slides the window instead of shrinking it; the answer is the same but harder to read.', 'Restoring a window invariant that one removal may not restore.'),
    N(7, 'Reads the fruit type at the left edge.', 'That fruit is about to leave the window.', 'f is fruits[left], the oldest tree in the window.', 'Indexing fruits[left] three times works but is noisier.', 'Naming the element that leaves a window.'),
    N(8, 'Takes one fruit of that type out of its count.', 'The tree is no longer inside the window.', 'count.get(f) − 1 lowers the count by one.', 'Mirrors line 5: whatever enters adds one, whatever leaves subtracts one.', 'Decrementing a count in a frequency map.'),
    N(9, 'Removes the type from the map when its count reaches zero.', 'Only types still in the window should count towards the two baskets.', 'delete makes count.size drop by one.', 'Leaving zero counts in the map would make size wrong.', 'Keeping a map\'s size equal to the number of distinct values present.'),
    N(10, 'Moves the left edge one tree to the right.', 'That is how the window gets smaller.', 'The tree at the old left is now outside.', 'Jumping left straight to the right place needs extra bookkeeping.', 'The shrink step of a two-pointer scan.'),
    N(12, 'Keeps the larger of the best so far and the window\'s length.', 'The window now holds at most two types, so it is a valid run.', 'right − left + 1 counts both ends.', 'Recording the window\'s bounds as well would let us return the run itself.', 'Running maximum over valid windows.'),
    N(14, 'Returns the most fruit found.', 'For every end, the window was the longest valid run ending there.', 'A plain return of the running maximum.', 'Nothing else needs computing at this point.', 'The end of a sliding-window maximum.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'left and right each move forward at most n times; the map holds at most three types at any moment.' },
  run({ fruits }, t) {
    const count = new Map<number, number>();
    let left = 0;
    let best = 0;
    t.emit('map', 2, 'The basket counts start empty.', basketPic(fruits, count, 0, null, null), [['count', countText(count)]]);
    t.emit('init', 3, 'The window starts at tree 0 and best = 0.', basketPic(fruits, count, 0, null, null), [['left', 0], ['best', 0]]);
    for (let right = 0; right < fruits.length; right++) {
      const fr = fruits[right] ?? 0;
      t.emit('extend', 4, `Grow the window to end at tree ${S(right)}.`, basketPic(fruits, count, left, right, null), [['left', left], ['right', right]]);
      count.set(fr, (count.get(fr) ?? 0) + 1);
      t.emit('add', 5, `Pick type ${S(fr)}: the window now holds ${S(count.get(fr))} of it.`, basketPic(fruits, count, left, right, fr), [['count', countText(count)]]);
      while (count.size > 2) {
        t.emit('too-many', 6, `${S(count.size)} types are in the window, more than two baskets hold: shrink from the left.`, basketPic(fruits, count, left, right, null), [['types', count.size]]);
        const f = fruits[left] ?? 0;
        t.emit('read', 7, `Tree ${S(left)} at the left edge grows type ${S(f)}.`, basketPic(fruits, count, left, right, f), [['f', f]]);
        count.set(f, (count.get(f) ?? 0) - 1);
        t.emit('sub', 8, `Put back one type ${S(f)}: ${S(count.get(f))} left in the window.`, basketPic(fruits, count, left, right, f), [['count', countText(count)]]);
        const gone = count.get(f) === 0;
        if (gone) count.delete(f);
        t.emit('drop', 9, gone ? `No type ${S(f)} is left, so it leaves the baskets entirely.` : `Some type ${S(f)} is still in the window, so it stays in its basket.`, basketPic(fruits, count, left, right, null), [['count', countText(count)]]);
        left++;
        t.emit('shrink', 10, `The window now starts at tree ${S(left)}.`, basketPic(fruits, count, left, right, null), [['left', left]]);
      }
      const was = best;
      best = Math.max(best, right - left + 1);
      t.emit('max', 12, best > was ? `Window ${S(left)}..${S(right)} picks ${S(right - left + 1)} fruit: the most so far.` : `Window ${S(left)}..${S(right)} picks ${S(right - left + 1)} fruit; best stays ${S(best)}.`, basketPic(fruits, count, left, right, null), [['best', best]]);
    }
    t.emit('return', 14, `The most fruit two baskets can hold is ${S(best)}.`, basketPic(fruits, count, left, null, null), [['answer', best]]);
    return best;
  },
  oracle: ({ fruits }) => {
    // Check every run directly: it is valid when it holds at most two distinct types.
    let best = 0;
    for (let i = 0; i < fruits.length; i++) {
      for (let j = i + 1; j <= fruits.length; j++) {
        if (new Set(fruits.slice(i, j)).size <= 2) best = Math.max(best, j - i);
      }
    }
    return best;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Trees stand in a row and each grows one type of fruit, given by a number. You have two baskets, and each basket may hold only one type (but any amount of it). Start at any tree and pick one fruit from every tree as you walk right, stopping when a fruit fits neither basket. Return the most fruit you can pick.',
    inputFormat: 'A list of 1 to 12 fruit types, whole numbers from 0 to 9, in row order.',
    outputFormat: 'One whole number: the most fruit that can be picked.',
    intuition: 'Picking from a start until you must stop is choosing an unbroken run of trees, and the baskets allow at most two types in it. So the question is: the longest run with at most two distinct values.',
    bruteForce: 'From every start, walk right with a set of types and stop when a third type appears; keep the longest walk. O(n²).',
    optimal: 'Slide a window with a count per type. Grow it on the right; while it holds more than two types, shrink it from the left, deleting a type when its count reaches zero. Record the longest window. O(n) time, O(1) memory.',
    edgeCases: ['One tree: the answer is 1.', 'Only one or two types in the whole row: every tree can be picked.', 'Types alternating among three values: the window keeps shrinking to two trees.'],
    mistakes: ['Forgetting to delete a type when its count drops to zero, so the window looks like it still holds three types.', 'Shrinking with if instead of while, which can leave three types inside.', 'Treating it as "the two most common types" — the trees picked must be next to each other.'],
    hints: ['Rephrase: what kind of stretch of the row can two baskets cover?', 'Keep a count per type in the window. When must the left edge move, and when can it stop?'],
    interview: 'Reframe it as the longest subarray with at most two distinct values, state the window invariant, and mention that the same code handles "at most k distinct" by changing one number.',
  },
  examples: [
    { name: 'Third type arrives', raw: { fruits: '3, 3, 5, 3, 7, 7, 5, 7' }, why: 'Type 7 forces type 3 out of the baskets; then type 5 returns. The best run is 7, 7, 5, 7 or 3, 3, 5, 3: 4 fruit.' },
    { name: 'Two types only', raw: { fruits: '1, 2, 1, 1, 2' }, why: 'Every tree fits in two baskets, so all 5 fruit are picked.' },
    { name: 'One tree', raw: { fruits: '6' }, why: 'The smallest case: one fruit.' },
    { name: 'Three alternating', raw: { fruits: '0, 1, 2, 0, 1, 2' }, why: 'Every third tree brings a new type, so no run longer than 2 is possible.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 12);
    const types = rand() < 0.3 ? 2 : rand() < 0.6 ? 3 : 9;
    return { fruits: Array.from({ length: n }, () => randInt(rand, 0, types)).join(', ') };
  },
};
