import type { Parsed } from '../../../types.js';
import { lower, randWord, textViz } from '../../basics/kit.js';
import { N, S, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 12;
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns the letter that occurs most often in s, choosing the alphabetically first one on a tie',
  's',
  'A plain function fits: one string goes in and one letter comes out.',
  'Frequency questions over a small alphabet: the commonest grade, the busiest hour, the most used key.',
);

export const maximumOccurringCharacterInAString = problem<In, string>({
  id: 'maximum-occurring-character-in-a-string',
  title: 'Maximum Occurring Character in a String',
  source: restCredit(782, 'Maximum Occurring Character in a String', [tufPage('maximum-occurring-character-in-a-string', 'Maximum Occurring Character in a String')]),
  family: 'hashing',
  catalogueIds: ['t0782'],
  fields: [{ name: 's', label: 'Text', hint: `1 to ${S(MAX_LEN)} lowercase letters a–z, no spaces.` }],
  limits: `1–${S(MAX_LEN)} lowercase letters. (The original allows up to 10⁵ letters; twelve keeps every comparison of the brute force visible.)`,
  parse(raw): Parsed<In> {
    const s = lower(raw['s'], 's', MAX_LEN);
    if (!s.ok) return s;
    return { ok: true, input: { s: s.input } };
  },
  oracle({ s }) {
    const letters = [...new Set(s.split(''))].sort();
    const count = (c: string): number => s.split(c).length - 1;
    return letters.reduce((best, c) => (count(c) > count(best) ? c : best), letters[0] ?? 'a');
  },
  format: (o) => o,
  pic(v, input) {
    if (Array.isArray(v['counts'])) {
      const counts = v['counts'] as number[];
      const hotCol = typeof v['c'] === 'number' ? v['c'] : typeof v['i'] === 'number' && v['i'] < input.s.length ? input.s.charCodeAt(v['i']) - 97 : -1;
      const bestCol = typeof v['bestIdx'] === 'number' ? v['bestIdx'] : -1;
      const tone = (k: number): 'on' | 'done' | 'plain' => (k === hotCol ? 'on' : k === bestCol ? 'done' : 'plain');
      return gridViz([LETTERS.split(''), counts.map(S)], {
        tones: [LETTERS.split('').map((_, k) => tone(k)), counts.map((_, k) => tone(k))],
        rowLabels: ['letter', 'count'],
        colLabels: LETTERS.split('').map((_, k) => S(k)),
        depsLabel: 'lit: the letter being counted or compared; shaded: the best letter so far',
      });
    }
    const i = typeof v['i'] === 'number' && v['i'] < input.s.length ? v['i'] : null;
    const j = typeof v['j'] === 'number' && v['j'] < input.s.length ? v['j'] : null;
    return textViz([{ label: 's', text: input.s, hot: i === null ? [] : [i], done: j === null ? [] : [j] }], 'lit: the letter being counted (i); shaded: the letter it is compared with (j)');
  },
  brute: {
    name: 'Count each letter by rescanning',
    idea: 'For every position, count how many times its letter occurs by walking the whole string, and keep the letter with the highest count, preferring the alphabetically smaller letter on a tie. Each position costs a full pass.',
    watch: ['i', 'j', 'count', 'best', 'bestCount'],
    listing: `function solve({ s }) {
  let best = s[0];
  let bestCount = 0;
  for (let i = 0; i < s.length; i++) {
    let count = 0;
    for (let j = 0; j < s.length; j++) {
      if (s[j] === s[i]) {
        count++;
      }
    }
    if (count > bestCount || (count === bestCount && s[i] < best)) {
      best = s[i];
      bestCount = count;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts the best letter at the first letter.', 'Any letter of s is a valid starting guess; the loop corrects it.', 's[0] exists because s has at least one letter.', 'Starting with an empty string would need an extra check in the comparison.', 'Initialising a running best from the data.'),
      N(3, 'Starts the best count at zero.', 'The first counted letter has at least one copy, so it always beats zero.', 'A plain number variable.', 'Starting at -1 works the same.', 'A running maximum with a sentinel.'),
      N(4, 'Picks the letter at position i to count.', 'Every letter in s is a candidate for the answer.', 'i runs over every index; repeated letters are counted again.', 'Counting each distinct letter once would skip repeats but needs a record of what was done.', 'The outer loop of a compare-with-everyone search.'),
      N(5, 'Resets the counter for the letter at i.', 'Each candidate needs its own count.', 'count starts at 0 and the inner loop raises it.', 'A shared table of counts would avoid recounting.', 'Counting inside a nested loop.'),
      N(6, 'Walks over the whole string with j.', 'Copies of the letter can be anywhere.', 'j runs from 0 to the last index.', 'split(letter).length - 1 counts too, but hides the scan.', 'The inner loop of an all-pairs comparison.'),
      N(7, 'Checks whether the letter at j matches the one at i.', 'Only matching letters add to the count.', 'A strict comparison of two one-letter strings.', 'Comparing char codes would do the same with numbers.', 'Testing a candidate match.'),
      N(8, 'Adds one to the count.', 'Another copy of the letter was found.', 'The ++ operator raises count by one.', 'Stopping early is impossible: the full count is needed.', 'Tallying matches.'),
      N(11, 'Checks whether this letter beats the best so far.', 'A higher count wins; an equal count wins only for an earlier letter in the alphabet.', 'Two conditions joined by ||; the tie case compares letters with <.', 'Without the tie test the answer would depend on which letter came first in s.', 'Keeping a best answer with a tie-break rule.'),
      N(12, 'Records this letter as the best.', 'It has the highest count seen so far, or ties with an earlier letter.', 'A plain assignment.', 'Storing its index instead would also work.', 'Updating a running best.'),
      N(13, 'Records the best letter\'s count.', 'Later letters must be compared with this count.', 'A plain assignment.', 'Recounting the best letter each time would cost another pass.', 'Updating a running best.'),
      N(16, 'Returns the most frequent letter.', 'Every position has been counted.', 'best holds the winner after the tie rule.', 'Returning the count as well would answer "how often".', 'The end of an exhaustive scan.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(1)', reason: 'Each of the n positions starts a full pass over the string; only a few variables are kept.' },
  },
  optimal: {
    name: 'Count into 26 slots, then scan a to z',
    idea: 'Count each letter once in an array of 26 slots indexed by letter. Then scan the slots from a to z and keep the first slot with the largest count; scanning in alphabet order with a strict comparison settles ties in favour of the earlier letter.',
    watch: ['i', 'counts', 'c', 'bestIdx'],
    listing: `function solve({ s }) {
  const counts = new Array(26).fill(0);
  for (let i = 0; i < s.length; i++) {
    counts[s.charCodeAt(i) - 97]++;
  }
  let bestIdx = 0;
  for (let c = 1; c < 26; c++) {
    if (counts[c] > counts[bestIdx]) {
      bestIdx = c;
    }
  }
  return String.fromCharCode(97 + bestIdx);
}`,
    notes: [
      header,
      N(2, 'Creates 26 counters, one per letter, all zero.', 'The alphabet is fixed and tiny, so an array is the cheapest possible table.', 'Slot 0 is a, slot 25 is z; fill(0) sets every slot.', 'A Map from letter to count works too, but needs a sorted key scan for the tie rule.', 'Counting over a small, known alphabet.'),
      N(3, 'Walks over every letter of s once.', 'Each letter adds to exactly one counter.', 'i runs from 0 to the last index.', 'for...of over the string would also visit each letter.', 'The counting pass.'),
      N(4, 'Adds one to the slot of this letter.', 'After the pass, counts[k] is how often letter k occurs.', 'charCodeAt gives the letter\'s code; subtracting 97 (the code of a) gives 0 to 25.', 'A lookup string with indexOf would also map letters to slots, more slowly.', 'Building a frequency array.'),
      N(6, 'Starts the best slot at a.', 'a is the earliest letter, so it wins every tie it is part of.', 'bestIdx holds a slot number, not a count.', 'Starting at -1 would need an extra check before reading counts[bestIdx].', 'Initialising an argmax search.'),
      N(7, 'Scans the slots from b to z.', 'Every letter must be compared with the best so far.', 'c runs from 1 to 25, always 25 steps whatever the string length.', 'Scanning from z down with >= would also favour the earlier letter.', 'A fixed-size scan for the largest entry.'),
      N(8, 'Checks whether this letter occurs strictly more often.', 'A strict > keeps the earlier letter on a tie, which is what the problem asks.', 'One comparison of two counters.', 'Using >= would make the later letter win ties.', 'Argmax with a first-wins tie rule.'),
      N(9, 'Makes this letter the best so far.', 'Its count is the highest seen.', 'A plain assignment of the slot number.', 'Keeping the count in its own variable would save one array read.', 'Updating an argmax.'),
      N(12, 'Turns the best slot back into a letter and returns it.', 'The answer is a letter, not a slot number.', 'fromCharCode(97 + k) gives the k-th letter of the alphabet.', 'Indexing into an "abc…z" string does the same.', 'Converting an index back to a symbol.'),
    ],
    complexity: { time: 'O(n + 26)', space: 'O(1)', reason: 'One pass over the n letters, then a fixed scan of 26 slots; the table size does not grow with the input.' },
  },
  teaching: {
    statement: 'You are given a word made of lowercase letters. Find the letter that appears in it the most times. If several letters share the highest count, return the one that comes first in the alphabet.',
    inputFormat: 's: a string of 1 or more lowercase letters a–z.',
    outputFormat: 'A single lowercase letter: the most frequent one, alphabetically first on a tie.',
    intuition: 'Only 26 letters exist, so a 26-slot counter table is enough. Once the counts are known, scanning the table in alphabet order gives the tie-break for free.',
    bruteForce: 'For each position count its letter by rescanning the string, keeping the best with the tie rule: O(n²) time, O(1) memory.',
    optimal: 'Count every letter once into 26 slots, then scan a to z for the first largest count: O(n + 26) time, O(1) memory.',
    edgeCases: ['A one-letter string → that letter.', 'All letters different → every count is 1, so the alphabetically first letter wins.', 'A tie between letters far apart in the string is decided by the alphabet, not by position.'],
    mistakes: ['Returning the letter that reaches the top count first in the string instead of the alphabetically first one.', 'Using >= in the slot scan, which lets a later letter win a tie.', 'Forgetting to subtract the code of a, indexing slots 97 to 122.'],
    hints: ['How many different letters can the string contain at most?', 'If you scan the letters in alphabet order, which comparison keeps the earlier one on a tie?'],
    interview: 'Ask about the tie rule and the alphabet (lowercase only?). Give the rescan, then the 26-slot count. For a larger alphabet such as Unicode, switch to a hash map and handle ties by comparing keys.',
  },
  examples: [
    { name: 'Tie decided by the alphabet', raw: { s: 'zebrazone' }, why: 'z and e each occur twice; e comes first in the alphabet, so e wins although z appears first in the word.' },
    { name: 'One letter', raw: { s: 'q' }, why: 'The smallest case: the only letter is the answer.' },
    { name: 'Clear winner', raw: { s: 'cocoon' }, why: 'o occurs three times, more than any other letter.' },
    { name: 'All letters different', raw: { s: 'jump' }, why: 'Every count is 1, so the alphabetically first letter, j, is returned.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_LEN);
    const letters = rand() < 0.5 ? 'abcd' : rand() < 0.5 ? 'xyzab' : LETTERS;
    return { s: randWord(rand, n, letters) };
  },
});
