import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly words: string[];
}

const header = solveNote(
  'returns the largest product of the lengths of two words that have no letter in common, or 0',
  'words',
  'A plain function is enough; the words are only read, never changed.',
  'Pairing items whose feature sets must not overlap, scored by their sizes.',
);

function widthOf(values: ReadonlyArray<number>): number {
  return Math.max(1, ...values.map((x) => x.toString(2).length));
}

export const maximumProductOfLengthsOfTwoDisjointWords = problem<In, number>({
  id: 'maximum-product-of-lengths-of-two-disjoint-words',
  title: 'Maximum Product of Lengths of Two Disjoint Words',
  source: restCredit(1233, 'Maximum Product of Lengths of Two Disjoint Words', [
    tufPage('maximum-product-of-lengths-of-two-disjoint-words', 'Maximum Product of Lengths of Two Disjoint Words'),
  ]),
  family: 'bits',
  catalogueIds: ['t1233'],
  fields: [{ name: 'words', label: 'Words', hint: 'Lowercase words separated by spaces or commas. 2 to 8 of them, each 1 to 8 letters.' }],
  limits: '2–8 words, each 1–8 lowercase letters. (The original allows up to 1000 words of up to 1000 letters; eight short words keep every pair on screen.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 2, max: 8, maxLen: 8 });
    if (!w.ok) return w;
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    let top = 0;
    words.forEach((a, i) => {
      const letters = new Set(a);
      words.slice(i + 1).forEach((b) => {
        const clash = [...b].some((c) => letters.has(c));
        if (!clash) top = Math.max(top, a.length * b.length);
      });
    });
    return top;
  },
  format: (o) => S(o),
  pic(v, input): Viz {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    return textViz(
      input.words.map((w, k) => ({
        label: k === i ? `i → ${S(k)}` : k === j ? `j → ${S(k)}` : S(k),
        text: w,
        hot: k === i || k === j ? [...w].map((_, c): number => c) : [],
      })),
      'words; i and j are the pair being tested',
    );
  },
  brute: {
    name: 'Compare letters of every pair',
    idea: 'For every pair of words, look up each letter of the first word inside the second. If none is found the pair is disjoint and its length product is a candidate. Each pair costs about L² letter comparisons.',
    watch: ['i', 'j', 'ch', 'shared', 'best'],
    listing: `function solve({ words }) {
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      let shared = false;
      for (const ch of words[i]) {
        if (words[j].includes(ch)) {
          shared = true;
        }
      }
      if (!shared && words[i].length * words[j].length > best) {
        best = words[i].length * words[j].length;
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Starts best at 0, the answer when no pair is disjoint.', 'The problem asks for 0 when every pair of words shares a letter.', 'Any disjoint pair has a product of at least 1, so it replaces 0.', 'A separate found flag would add code for the same effect.', 'A running maximum whose sentinel is also the "none" answer.'),
      N(3, 'Picks the first word of the pair, index i.', 'Every word may be one half of the best pair.', 'i runs over every index from 0 to the last word.', 'Sorting by length first could stop early, but adds sorting work.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the second word, index j, always after i.', 'Starting after i tests each unordered pair once and never a word with itself.', 'j runs from i + 1 to the last word.', 'Starting j at 0 would test each pair twice and pair i with itself.', 'Enumerating unordered pairs of items.'),
      N(5, 'Resets the shared flag for this pair.', 'Each pair starts innocent until a common letter is found.', 'A boolean set to false before the letter scan.', 'Counting common letters would also work but a yes/no is enough.', 'A flag that one inner scan may raise.'),
      N(6, 'Walks through each letter ch of word i.', 'A common letter, if any, must be one of word i\'s letters.', 'for...of gives the characters of the string in order.', 'Breaking out early on the first match is faster but adds a jump.', 'Checking every element of one set against another.'),
      N(7, 'Asks whether word j also contains this letter.', 'One shared letter is enough to disqualify the pair.', 'includes scans word j from left to right for ch.', 'A Set of word j\'s letters would make each lookup O(1).', 'A membership test inside a nested scan.'),
      N(8, 'Marks the pair as sharing a letter.', 'This pair can no longer count towards the answer.', 'Sets the flag to true; it never goes back to false here.', 'Returning early from a helper would need a separate function.', 'Raising a flag when a disqualifying fact is seen.'),
      N(11, 'Checks the pair is disjoint and its product beats the best.', 'Only disjoint pairs count, and only a larger product improves the answer.', 'Both parts must hold; && skips the product if the flag is raised.', 'Math.max inside a single if (!shared) does the same in two steps.', 'Filtering a candidate and comparing it in one test.'),
      N(12, 'Records this product as the new best.', 'It is the largest disjoint product seen so far.', 'Multiplies the two lengths and stores the result.', 'Storing i and j too would let the pair itself be reported.', 'Updating a running maximum.'),
      N(16, 'Returns the best product, or 0 if no pair was disjoint.', 'Every pair has been tested, so best is final.', 'best is still 0 when every pair shared a letter.', 'Returning the pair instead would answer a different question.', 'The end of an exhaustive pair search.'),
    ],
    complexity: { time: 'O(n² · L²)', space: 'O(1)', reason: 'n(n - 1)/2 pairs, and each pair checks up to L letters against up to L letters with includes.' },
  },
  optimal: {
    name: 'One bitmask per word, then AND each pair',
    idea: 'Turn each word into a 26-bit mask with bit c set when letter c appears. Two words share no letter exactly when their masks AND to 0, so each pair is tested in one machine operation after an O(total letters) setup.',
    watch: ['w', 'ch', 'mask', 'masks', 'i', 'j', 'best'],
    listing: `function solve({ words }) {
  const masks = [];
  for (const w of words) {
    let mask = 0;
    for (const ch of w) {
      mask = mask | (1 << (ch.charCodeAt(0) - 97));
    }
    masks.push(mask);
  }
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      if ((masks[i] & masks[j]) === 0) {
        best = Math.max(best, words[i].length * words[j].length);
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Creates masks, one letter-set number per word.', 'Each word\'s letters are summarised once instead of rescanned for every pair.', 'An empty array; masks[k] will belong to words[k].', 'An array of Sets would work but cannot be compared in one step.', 'Precomputing a compact signature for each item.'),
      N(3, 'Takes each word w in turn.', 'Every word needs its own mask before pairs are tested.', 'for...of walks the words in input order, so indices line up.', 'A map() call would do the same but hides the steps.', 'A preprocessing pass over all items.'),
      N(4, 'Starts the mask for this word at 0 (no letters).', 'Bits are switched on one letter at a time from an empty set.', 'The number 0 has every bit off.', 'Starting from anything else would invent letters.', 'Building a bitmask from scratch.'),
      N(5, 'Walks through each letter ch of the word.', 'Every letter must be recorded in the mask.', 'for...of gives the characters one by one.', 'Repeated letters just set the same bit again, which is harmless.', 'Folding a string into a set of letters.'),
      N(6, 'Switches on the bit for this letter.', 'Bit 0 stands for a, bit 1 for b and so on up to bit 25 for z.', 'charCodeAt(0) - 97 gives the letter\'s position; 1 << it is that bit; | sets it.', 'Adding the bit instead of OR-ing would break on a repeated letter.', 'Encoding a small alphabet as bits.'),
      N(8, 'Stores the finished mask for this word.', 'Pairs will be tested using the masks only.', 'push appends, so masks[k] matches words[k].', 'Keeping masks in a Map keyed by word would merge duplicate words.', 'Saving a precomputed signature.'),
      N(10, 'Starts best at 0, the answer when no pair is disjoint.', 'If every pair shares a letter, 0 is returned unchanged.', 'Any disjoint pair scores at least 1 and replaces it.', 'A sentinel of -1 would need converting back to 0.', 'A running maximum whose start is the "none" answer.'),
      N(11, 'Picks the first word of the pair, index i.', 'Every word may belong to the best pair.', 'i runs from 0 to the last index.', 'Sorting by length to stop early is an extra trick, not needed here.', 'The outer loop of an all-pairs search.'),
      N(12, 'Picks the second word, index j, after i.', 'Each unordered pair is tested exactly once.', 'j runs from i + 1 to the last index.', 'Starting at 0 would repeat pairs and pair a word with itself.', 'Enumerating unordered pairs.'),
      N(13, 'Tests whether the two masks share any bit.', 'A shared bit means a shared letter; AND = 0 means none at all.', '& keeps only bits set in both; the result is compared with 0.', 'The brute force compared letters one by one instead.', 'Set intersection in a single bitwise operation.'),
      N(14, 'Keeps the larger of best and this pair\'s product.', 'The pair is disjoint, so its product is a valid candidate.', 'Math.max returns the bigger of the two values.', 'An if (product > best) assignment does the same.', 'Updating a running maximum.'),
      N(18, 'Returns the largest product found, or 0.', 'All pairs were tested, so best is final.', 'best stays 0 if no pair passed the AND test.', 'Returning the indices would need them stored alongside best.', 'The end of a pair search over precomputed masks.'),
    ],
    complexity: { time: 'O(n² + total letters)', space: 'O(n)', reason: 'Building masks reads every letter once; then n(n - 1)/2 pairs cost one AND each. One number per word is stored.' },
    pic(v, input): Viz {
      const masks = Array.isArray(v['masks']) ? (v['masks'] as number[]) : [];
      const i = typeof v['i'] === 'number' ? v['i'] : -1;
      const j = typeof v['j'] === 'number' ? v['j'] : -1;
      const rows = masks.map((m, k) => ({ label: `${input.words[k] ?? ''}${k === i ? ' (i)' : k === j ? ' (j)' : ''}`, value: m }));
      if (typeof v['mask'] === 'number' && masks.length < input.words.length && i < 0) rows.push({ label: `${input.words[masks.length] ?? ''} (building)`, value: v['mask'] });
      if (rows.length === 0) return textViz(input.words.map((w, k) => ({ label: S(k), text: w })), 'words');
      const hot = j >= 0 ? j : rows.length - 1;
      return { kind: 'bits', width: widthOf(rows.map((r) => r.value)), rows, hot };
    },
  },
  teaching: {
    statement: 'You are given a list of lowercase words. Choose two different words that have no letter in common and multiply their lengths. Return the largest such product, or 0 if every pair of words shares at least one letter.',
    inputFormat: 'words: a list of lowercase words (letters a–z).',
    outputFormat: 'One number: the largest length product of two letter-disjoint words, or 0.',
    intuition: 'Only which letters a word uses matters for the "no common letter" test, not their order or count. A set of at most 26 letters fits in the bits of one number, and two sets are disjoint when their AND is 0.',
    bruteForce: 'For each pair, look up every letter of one word inside the other: O(n² · L²) time, no extra memory.',
    optimal: 'Build one 26-bit mask per word in O(total letters), then test each pair with a single AND: O(n² + total letters) time, O(n) memory.',
    edgeCases: ['Single-letter words: two different letters give a product of 1.', 'Every word shares a letter with every other: the answer is 0.', 'A word that repeats a letter still has a mask with that bit set once.', 'The same word written twice is two words, but they always share letters.'],
    mistakes: ['Returning -1 instead of 0 when no pair works.', 'Adding letter bits instead of OR-ing them, so a repeated letter corrupts the mask.', 'Pairing a word with itself.'],
    hints: ['Does the order of letters inside a word matter for the test?', 'How many different letters can a word contain, and does that fit in one integer?'],
    interview: 'Start with the pairwise letter check, then point out that each word is really a set of at most 26 letters. Encoding that set as a bitmask turns each pair test into one AND. For many words with the same mask, keeping only the longest word per mask is a further speed-up worth mentioning.',
  },
  examples: [
    { name: 'Several disjoint pairs', raw: { words: 'cab, hide, fog, hut, mix' }, why: 'hide clashes with hut and mix but not with cab or fog, so 3 × 4 = 12 beats every 3 × 3 pair.' },
    { name: 'Every pair overlaps', raw: { words: 'ape, pea, eat' }, why: 'Each pair shares a letter, so the answer is 0.' },
    { name: 'Two single letters', raw: { words: 'a, b' }, why: 'The smallest words: two different letters give 1 × 1 = 1.' },
    { name: 'Repeated letters inside a word', raw: { words: 'aabb, cc, abc' }, why: 'aabb and cc are disjoint (4 × 2 = 8) even though each repeats its letters.' },
  ],
  generate(rand) {
    const n = randInt(rand, 2, rand() < 0.6 ? 5 : 8);
    const letters = rand() < 0.5 ? 'abcdefgh' : 'abcdefghijklmnop';
    const words = Array.from({ length: n }, (): string => randWord(rand, randInt(rand, 1, rand() < 0.7 ? 4 : 8), letters));
    return { words: words.join(', ') };
  },
});
