import type { Parsed } from '../../../types.js';
import { hashViz, textViz, wordList } from '../../basics/kit.js';
import { N, S, page, problem, randInt, restCredit, solveNote } from '../../rest/kit.js';

interface In {
  readonly words: string[];
}

const TITLE = 'Count Pairs That Can Be Rearranged Into a Palindrome';

const header = solveNote(
  'counts the pairs of positions i < j whose two words, glued together, can be reordered into a palindrome',
  'words, the list of lowercase strings',
  'A plain function is enough: the answer is one number built from the list, with no state between calls.',
  'Anagram and palindrome questions where only the parity of each letter count matters.',
);

/** The letters that appear an odd number of times in a mask, e.g. "ac", or "none". */
function oddLetters(mask: number): string {
  let s = '';
  for (let b = 0; b < 26; b++) if ((mask >> b) & 1) s += String.fromCharCode(97 + b);
  return s === '' ? 'none' : s;
}

function maskOf(w: string): number {
  let m = 0;
  for (const ch of w) m ^= 1 << (ch.charCodeAt(0) - 97);
  return m;
}

export const countPairsRearrangeablePalindrome = problem<In, number>({
  id: 'count-pairs-that-can-be-rearranged-into-a-palindrome',
  title: TITLE,
  source: restCredit(1273, TITLE, [
    page(`TakeUForward practice page: "${TITLE}"`, 'https://takeuforward.org/practice/dsa/count-pairs-that-can-be-rearranged-into-a-palindrome'),
  ]),
  family: 'bits',
  catalogueIds: ['t1273'],
  fields: [{ name: 'words', label: 'Words', hint: 'Lowercase words separated by commas or spaces. 1 to 6 words, each 1 to 5 letters.' }],
  limits: '1–6 words, each 1–5 lowercase letters. (The original allows up to 100,000 words with under 1,000,000 letters in total; six keeps every pair visible.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: 6, maxLen: 5 });
    if (!w.ok) return w;
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    let total = 0;
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const sorted = ((words[i] ?? '') + (words[j] ?? '')).split('').sort();
        let odd = 0;
        let run = 1;
        for (let k = 1; k <= sorted.length; k++) {
          if (k < sorted.length && sorted[k] === sorted[k - 1]) run++;
          else {
            if (run % 2 === 1) odd++;
            run = 1;
          }
        }
        if (odd <= 1) total++;
      }
    }
    return total;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    return textViz(
      input.words.map((w, k) => ({ label: `word ${S(k)}`, text: w, hot: k === i || k === j ? Array.from({ length: w.length }, (_, x): number => x) : [] })),
      'letters of each word',
    );
  },
  brute: {
    name: 'Count letters of every glued pair',
    idea: 'Glue every pair of words, count each letter of the result, and accept the pair when at most one letter has an odd count. Simple, but n words make about n²/2 pairs and each pair re-reads both words.',
    watch: ['i', 'j', 'freq', 'ch', 'odd', 'count'],
    listing: `function solve({ words }) {
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const freq = new Array(26).fill(0);
      for (const ch of words[i] + words[j]) {
        freq[ch.charCodeAt(0) - 97]++;
      }
      const odd = freq.filter((f) => f % 2 === 1).length;
      if (odd <= 1) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of good pairs at zero.', 'Nothing has been checked yet, so no pair has been counted.', 'A plain let, increased once per accepted pair.', 'A list of accepted pairs would also work but only the count is asked for.', 'Counting how many candidates pass a test.'),
      N(3, 'Picks the first word of the pair by its index i.', 'Every word can be the smaller-index half of some good pair.', 'i walks every index from 0 to the last word.', 'Looping over words with for...of would lose the index needed for j.', 'The outer loop of an all-pairs search.'),
      N(4, 'Picks the second word, always after i.', 'Starting after i counts each unordered pair exactly once, as i < j demands.', 'j runs from i + 1 to the last index.', 'Starting j at 0 would count each pair twice and pair a word with itself.', 'Enumerating unordered pairs of positions.'),
      N(5, 'Makes a fresh table of 26 letter counts, all zero.', 'Each pair is judged on its own letters, so the counts restart.', 'new Array(26).fill(0) gives one slot per letter a to z.', 'A Map of letter to count also works; an array is direct and small.', 'Counting letters of a short lowercase string.'),
      N(6, 'Walks every letter of the two words glued together.', 'Reordering is free, so only how many of each letter there are matters.', 'words[i] + words[j] builds the joined string; for...of yields its letters.', 'Two loops, one per word, avoid building the string; the result is the same.', 'Reading every character of a candidate string.'),
      N(7, 'Adds one to the count of this letter.', 'The table must end with how often each letter appears in the pair.', "charCodeAt(0) - 97 turns 'a' into 0 and 'z' into 25.", 'Using the letter itself as an object key works but is slower to read back.', 'Building a frequency table for letters.'),
      N(9, 'Counts how many letters appear an odd number of times.', 'A palindrome pairs letters around its centre, so at most one letter may be left over.', 'filter keeps the odd counts; length says how many there are.', 'A loop with a counter does the same without a temporary array.', 'Testing whether letters can form a palindrome.'),
      N(10, 'Checks that at most one letter is odd.', 'Zero odd letters gives an even palindrome; one gives an odd one with that letter in the middle.', 'A single comparison with 1.', 'Checking odd === 0 alone would wrongly refuse odd-length palindromes.', 'The palindrome-permutation test.'),
      N(11, 'Counts this pair as good.', 'The glued string can be rearranged into a palindrome.', 'count grows by one.', 'Pushing [i, j] to a list would show which pairs passed.', 'Tallying successes inside a search.'),
      N(15, 'Returns the number of good pairs.', 'Every pair i < j has been tested exactly once.', 'count holds the tally from the loops.', 'Returning the list of pairs answers a different question.', 'The end of an exhaustive pair count.'),
    ],
    complexity: { time: 'O(n² · L)', space: 'O(1)', reason: 'About n²/2 pairs, and each pair reads both words (L letters at most) and 26 counts; the table has a fixed 26 slots.' },
  },
  optimal: {
    name: 'Odd-letter masks in a hash map',
    idea: 'Squash each word into a 26-bit mask whose bit is on when that letter appears an odd number of times. Two words fit together exactly when their masks are equal or differ in one bit, so count earlier words with the same mask or with one bit flipped.',
    watch: ['k', 'ch', 'mask', 'b', 'count', 'seen'],
    pic(v, input) {
      const table: Array<readonly [string, string]> = v['seen'] instanceof Map ? [...(v['seen'] as Map<number, number>)].map(([m, c]): readonly [string, string] => [oddLetters(m), S(c)]) : [];
      const k = typeof v['k'] === 'number' && v['k'] < input.words.length ? v['k'] : null;
      const hot = typeof v['mask'] === 'number' ? oddLetters(v['mask']) : null;
      return hashViz(input.words.map((w): number => maskOf(w)), table, k, hot);
    },
    listing: `function solve({ words }) {
  const seen = new Map();
  let count = 0;
  for (let k = 0; k < words.length; k++) {
    let mask = 0;
    for (const ch of words[k]) {
      mask ^= 1 << (ch.charCodeAt(0) - 97);
    }
    count += seen.get(mask) ?? 0;
    for (let b = 0; b < 26; b++) {
      count += seen.get(mask ^ (1 << b)) ?? 0;
    }
    seen.set(mask, (seen.get(mask) ?? 0) + 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates the map from a parity mask to how many earlier words have it.', 'Each new word is paired with every earlier word, and the map answers "how many fit" in one lookup.', 'A Map keyed by the mask number; values are counts.', 'An array of 2^26 counters would be huge; a Map stores only masks that occur.', 'Counting pairs by looking up earlier partners.'),
      N(3, 'Starts the number of good pairs at zero.', 'No word has been paired yet.', 'A plain let that only grows.', 'A BigInt would be needed in JavaScript only beyond 2^53 pairs, far past the limits.', 'Accumulating a pair count.'),
      N(4, 'Takes the words one at a time, by index k.', 'Pairing each word only with words before it counts every pair i < j once.', 'k runs from 0 to the last word.', 'Counting all partners then halving needs care with a word pairing itself.', 'The single pass of a "count earlier partners" scan.'),
      N(5, 'Starts this word\'s parity mask at zero.', 'With no letters read, every letter has appeared an even number of times (zero).', 'Bit b of mask will be 1 when letter b is odd.', 'A 26-slot count array works but cannot be compared or looked up as one number.', 'Building a parity signature with XOR.'),
      N(6, 'Reads the letters of word k.', 'Only each letter\'s parity matters, and reading the letters gives it.', 'for...of walks the characters of the string.', 'Counting with an array first and then building the mask takes two passes.', 'Turning a string into a bit signature.'),
      N(7, 'Flips the bit of this letter in the mask.', 'Each occurrence toggles odd and even, and XOR toggles a bit.', "1 << (code - 97) is the letter's bit; ^= flips it.", 'Setting the bit with |= would lose the parity once a letter repeats.', 'Tracking parity of counts with XOR.'),
      N(9, 'Adds the earlier words that have exactly the same mask.', 'Equal masks cancel completely, so the glued pair has no odd letter.', 'seen.get(mask) is that count, or undefined, which ?? 0 turns into zero.', 'Looping over earlier words would bring back the quadratic cost.', 'Matching identical signatures in a hash map.'),
      N(10, 'Tries each of the 26 letters as the single odd one.', 'A pair may also leave exactly one letter odd, the middle of the palindrome.', 'b runs over the 26 bit positions.', 'Looping only over letters in the input saves time but needs more bookkeeping.', 'Looking up all neighbours one bit away.'),
      N(11, 'Adds the earlier words whose mask differs only in bit b.', 'XOR of the two masks is then the single bit b, so exactly one letter is odd.', 'mask ^ (1 << b) is the partner mask; ?? 0 handles a missing key.', 'Checking popcount(m1 ^ m2) <= 1 per pair is the same test pair by pair.', 'Counting near-matches at Hamming distance one.'),
      N(13, 'Records this word\'s mask for the words that come later.', 'Later words look up partners among words before them, including this one.', 'The stored count for mask grows by one.', 'Adding before the lookups would pair the word with itself.', 'Updating the frequency map after querying it.'),
      N(15, 'Returns the number of good pairs.', 'Each pair i < j was counted once, when its later word was read.', 'count holds the running total.', 'Nothing else needs combining at the end.', 'The end of a one-pass counting scan.'),
    ],
    complexity: { time: 'O(T + 26 · n)', space: 'O(n)', reason: 'Every letter of all words (T in total) is read once, then each word makes 27 map lookups; the map holds at most n distinct masks.' },
  },
  teaching: {
    statement: 'You get a list of lowercase words. Count the pairs of positions i < j for which the letters of words[i] followed by words[j] could be shuffled into a palindrome (a word that reads the same backwards). Two equal words at different positions still form their own pair.',
    inputFormat: 'words: a list of 1 or more lowercase words.',
    outputFormat: 'One whole number: how many pairs i < j work. It can be large in the original, so a 64-bit count is expected there.',
    intuition: 'A pile of letters can be laid out as a palindrome when at most one letter is left without a partner, that is, at most one letter has an odd count. Only parity matters, and the parity of a glued pair is the XOR of the two words\' parity masks. So two words fit when their masks are equal or one bit apart.',
    bruteForce: 'Glue every pair, count its letters, and accept it when at most one count is odd: O(n² · L) time.',
    optimal: 'Turn each word into a 26-bit parity mask, then for each word count earlier words with the same mask or with one of the 26 bits flipped, using a hash map of mask counts: O(T + 26n) time, O(n) memory.',
    edgeCases: ['A single word → there is no pair, so the answer is 0.', 'Identical words always fit: their masks cancel to zero.', 'Two one-letter words with different letters glue to two odd letters, which does not fit.', 'With 100,000 words the number of pairs passes 2^31, so the original needs a 64-bit count.'],
    mistakes: ['Requiring zero odd letters and forgetting the one allowed middle letter.', 'Storing the current word in the map before looking it up, which pairs a word with itself.', 'Setting bits with OR instead of flipping them with XOR, which loses parity when a letter repeats.'],
    hints: ['Does the order of letters matter at all once you may rearrange them?', 'What is the parity pattern of a glued pair, in terms of the two words\' own patterns?', 'How many masks are "one letter away" from a given mask?'],
    interview: 'State the palindrome-permutation rule first, then show that only parities matter and that they combine by XOR. Mention the quadratic baseline and that 26 neighbour lookups per word bring it to linear. Point out the 64-bit result.',
  },
  examples: [
    { name: 'Mixed pairs', raw: { words: 'abc, cb, a, bb, ca' }, why: 'Some pairs cancel to one odd letter, some to none, some leave two or more odd letters.' },
    { name: 'One word', raw: { words: 'zz' }, why: 'The smallest input: with one word there is no pair at all.' },
    { name: 'Repeated words', raw: { words: 'ab, ab, ab' }, why: 'Equal words always fit, and each pair of positions counts on its own: 3 pairs.' },
    { name: 'Nothing fits', raw: { words: 'ab, cd' }, why: 'Glued, all four letters are odd, so no rearrangement is a palindrome.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : 6);
    const letters = rand() < 0.6 ? 'abc' : 'abcdef';
    const words = Array.from({ length: n }, (): string => {
      const len = randInt(rand, 1, 4);
      let w = '';
      for (let x = 0; x < len; x++) w += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
      return w;
    });
    return { words: words.join(', ') };
  },
});
