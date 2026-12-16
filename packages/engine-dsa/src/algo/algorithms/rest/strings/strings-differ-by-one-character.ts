import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz, wordList } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly dict: string[];
}

const MAX_WORDS = 6;
const MAX_LEN = 5;

const header = solveNote(
  'returns true when two words of dict differ at exactly one position',
  'dict, the list of equal-length words',
  'A plain function fits: a list goes in and one yes/no answer comes out.',
  'Near-duplicate detection: product codes, IDs or DNA reads that are one typo apart.',
);

function parseDict(raw: string | undefined): Parsed<In> {
  const words = wordList(raw, 'dict', { min: 1, max: MAX_WORDS, maxLen: MAX_LEN });
  if (!words.ok) return words;
  const first = words.input[0] ?? '';
  for (const w of words.input) {
    if (w.length !== first.length) return err('dict', `Every word must have the same length: "${w}" has ${S(w.length)} letters but "${first}" has ${S(first.length)}.`);
  }
  if (new Set(words.input).size !== words.input.length) return err('dict', 'The words must all be different; remove the repeated word.');
  return { ok: true, input: { dict: words.input } };
}

/** The words stacked one per row, with the letters being compared or masked lit. */
function draw(v: Vars, input: In): Viz {
  const hashes = Array.isArray(v['hashes']) ? (v['hashes'] as unknown[]) : [];
  const j = typeof v['j'] === 'number' ? v['j'] : -1;
  const lit = new Set<number>();
  if (typeof v['a'] === 'number') lit.add(v['a']);
  if (typeof v['b'] === 'number') lit.add(v['b']);
  if (typeof v['k'] === 'number') lit.add(v['k']);
  if (typeof v['w'] === 'string') lit.add(input.dict.indexOf(v['w']));
  const rows = input.dict.map((w, r) => {
    const h = hashes[r];
    return {
      label: typeof h === 'number' ? `${S(r)}: hash ${S(h)}` : `word ${S(r)}`,
      text: w,
      hot: lit.has(r) && j >= 0 && j < w.length ? [j] : [],
    };
  });
  return textViz(rows, 'the letter at the position being compared or masked is lit');
}

export const stringsDifferByOneCharacter = problem<In, boolean>({
  id: 'strings-differ-by-one-character',
  title: 'Strings Differ by One Character',
  source: restCredit(522, 'Strings Differ by One Character', [
    tufPage('strings-differ-by-one-character', 'Strings Differ by One Character'),
    doocs(1554, 'Strings Differ by One Character'),
    leetcode('strings-differ-by-one-character', 1554, 'Strings Differ by One Character'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0522'],
  fields: [{ name: 'dict', label: 'Words', hint: `1 to ${S(MAX_WORDS)} different words of lowercase letters, all the same length (1 to ${S(MAX_LEN)} letters), separated by spaces or commas.` }],
  limits: `1–${S(MAX_WORDS)} different words, all of the same length from 1 to ${S(MAX_LEN)} lowercase letters. (The original allows up to 10⁵ characters in total.)`,
  parse: (raw) => parseDict(raw['dict']),
  oracle({ dict }) {
    const all = new Set(dict);
    for (const w of dict) {
      for (let p = 0; p < w.length; p++) {
        for (let c = 0; c < 26; c++) {
          const ch = String.fromCharCode(97 + c);
          if (ch !== w[p] && all.has(w.slice(0, p) + ch + w.slice(p + 1))) return true;
        }
      }
    }
    return false;
  },
  format: (o) => (o ? 'true' : 'false'),
  pic: draw,
  brute: {
    name: 'Compare every pair letter by letter',
    idea: 'Take every pair of words, count the positions where they differ, and stop with true when a pair differs in exactly one place. Easy to trust, but n words make about n²/2 pairs, each costing m letter comparisons.',
    watch: ['a', 'b', 'j', 'diff'],
    listing: `function solve({ dict }) {
  for (let a = 0; a < dict.length; a++) {
    for (let b = a + 1; b < dict.length; b++) {
      let diff = 0;
      for (let j = 0; j < dict[a].length; j++) {
        if (dict[a][j] !== dict[b][j]) {
          diff++;
        }
      }
      if (diff === 1) {
        return true;
      }
    }
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Picks the first word of the pair, a.', 'Every word may be one half of the matching pair.', 'a runs over every index of dict.', 'Sorting the words first does not help here: near words need not sort next to each other.', 'The outer loop of an all-pairs search.'),
      N(3, 'Picks the second word, b, always after a.', 'Starting after a visits each unordered pair once and never pairs a word with itself.', 'b runs from a + 1 to the last index.', 'Starting b at 0 would check each pair twice.', 'Enumerating unordered pairs.'),
      N(4, 'Starts the difference count diff at 0.', 'Each pair needs its own count of differing positions.', 'diff is declared inside the pair loop, so it resets for every pair.', 'Stopping at the second difference would save time on long words.', 'Counting mismatches for one candidate.'),
      N(5, 'Walks every position j of the two words.', 'All words have the same length, so the positions line up.', 'j runs from 0 to the last position.', 'Comparing the words as whole strings only tells equal or not equal.', 'Comparing two equal-length strings position by position.'),
      N(6, 'Checks whether the two words differ at position j.', 'Each differing position is one change needed to turn a into b.', 'A strict inequality between two one-letter strings.', 'Comparing char codes says the same with more noise.', 'Spotting one mismatch.'),
      N(7, 'Counts one more differing position.', 'The pair qualifies only if this count ends at exactly 1.', 'diff grows by one.', 'Collecting the positions would allow printing them, at extra cost.', 'Tallying mismatches.'),
      N(10, 'Checks whether the pair differs in exactly one place.', 'That is precisely the pair the problem asks about; 0 cannot happen because the words are different.', 'Compares diff with 1.', 'Checking diff <= 1 would also work since duplicates are ruled out, but says less.', 'Judging a candidate after measuring it.'),
      N(11, 'Returns true: a qualifying pair exists.', 'One pair is enough to answer yes.', 'Ends both loops at once.', 'Collecting all such pairs would answer a different question.', 'Stopping a search at the first witness.'),
      N(15, 'Returns false: no pair differs in exactly one place.', 'Every pair has been checked.', 'Reached only after both loops finish.', 'Returning a count would answer a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n²·m)', space: 'O(1)', reason: 'About n²/2 pairs are compared, each over m letters; only a few counters are stored.' },
  },
  optimal: {
    name: 'Hash every word, then mask one position at a time',
    idea: 'Turn each word into a number in base 27, letters worth 1 to 26. For one position j, subtracting that letter\'s share from a word\'s number gives the number of the word with a blank at j. Two different words that give the same blanked number differ only at j, so one set per position finds them in O(n·m).',
    watch: ['m', 'w', 'h', 'hashes', 'pow', 'j', 'k', 'masked', 'seen'],
    listing: `function solve({ dict }) {
  const m = dict[0].length;
  const hashes = [];
  for (const w of dict) {
    let h = 0;
    for (let j = 0; j < m; j++) {
      h = h * 27 + (w.charCodeAt(j) - 96);
    }
    hashes.push(h);
  }
  let pow = 1;
  for (let j = m - 1; j >= 0; j--) {
    const seen = new Set();
    for (let k = 0; k < dict.length; k++) {
      const masked = hashes[k] - (dict[k].charCodeAt(j) - 96) * pow;
      if (seen.has(masked)) {
        return true;
      }
      seen.add(masked);
    }
    pow *= 27;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Stores the shared word length in m.', 'Every word has the same length, so the first word\'s length serves for all.', 'dict always holds at least one word, so dict[0] exists.', 'Reading each word\'s own length would give the same number every time.', 'Naming a size used by several loops.'),
      N(3, 'Starts the list hashes, one number per word.', 'Each word will be stored as a single number that is cheap to adjust.', 'hashes[k] will belong to dict[k].', 'Storing the words themselves would force building new strings for every blank.', 'Precomputing a fingerprint per item.'),
      N(4, 'Takes each word w in turn.', 'Every word needs its number before any position is masked.', 'for…of visits the words in order, so hashes lines up with dict.', 'An index loop works the same way.', 'A preprocessing pass over a list.'),
      N(5, 'Starts this word\'s number h at 0.', 'The number is built one letter at a time, from the left.', 'h is declared inside the loop, so it restarts for every word.', 'Starting from 1 would add the same offset to every word and change nothing.', 'Initialising a polynomial hash.'),
      N(6, 'Walks every position j of the word.', 'Each letter becomes one digit of the base-27 number.', 'j runs from 0 to m - 1, left to right.', 'Right to left would also work if the powers were matched the same way.', 'Reading a word as digits of a number.'),
      N(7, 'Shifts h one digit left and adds this letter\'s value.', 'Letters are worth 1 to 26, so every digit is below 27 and distinct words give distinct numbers.', 'charCodeAt(j) - 96 maps a to 1 and z to 26.', 'Using 0 for a would make a blank look like the letter a.', 'Horner\'s rule for building a base-b number.'),
      N(9, 'Saves the finished number in hashes.', 'Later passes reuse it for every position without re-reading the word.', 'push keeps the same order as dict.', 'Recomputing it per position would cost m times more.', 'Storing a precomputed fingerprint.'),
      N(11, 'Starts pow at 1, the place value of the last position.', 'The last letter is the lowest digit of the number.', 'pow is multiplied by 27 each time j moves one position left.', 'Math.pow(27, m - 1 - j) recomputes the same value each time.', 'Tracking place values while walking digits.'),
      N(12, 'Picks the position j to blank, from the last to the first.', 'If two words differ in exactly one place, it is one of these positions.', 'j counts down so that pow grows in step with it.', 'Counting up would need pow to start at 27^(m - 1) and shrink.', 'Trying each position as the one allowed difference.'),
      N(13, 'Starts an empty set seen for this position.', 'Only words blanked at the same position may be compared with each other.', 'A new Set per position keeps the positions apart.', 'One shared set of (position, number) pairs would also work.', 'Grouping items by a derived key.'),
      N(14, 'Takes each word index k.', 'Every word is blanked at position j and looked up.', 'k runs over all n words.', 'for…of would lose the index needed for hashes[k].', 'One lookup per item per key.'),
      N(15, 'Removes the letter at j from word k\'s number, giving masked.', 'The result is the number of the word with a blank (digit 0) at position j.', 'The letter\'s value times its place value pow is subtracted.', 'Building the string with a * at j is clearer but costs O(m) per word.', 'Updating a hash in O(1) instead of rebuilding it.'),
      N(16, 'Checks whether another word gave the same blanked number.', 'Same number means the two words agree everywhere except perhaps at j; being different, they differ exactly there.', 'Set lookup is O(1) on average.', 'Comparing with every earlier word would bring back the quadratic cost.', 'Detecting a duplicate key with a set.'),
      N(17, 'Returns true: two words differ only at position j.', 'One such pair is enough.', 'Ends the function inside both loops.', 'Collecting every pair would answer a different question.', 'Stopping a search at the first witness.'),
      N(19, 'Adds this blanked number to seen.', 'Later words at the same position must be able to find it.', 'Set.add stores the number once.', 'Adding before the check would make every word match itself.', 'Remembering keys already met.'),
      N(21, 'Multiplies pow by 27 for the next position to the left.', 'One position left is one digit higher in the number.', 'pow becomes 27 times larger.', 'Recomputing the power from scratch works but is slower.', 'Moving to the next place value.'),
      N(23, 'Returns false: no position produced a repeated blanked number.', 'Every position has been tried as the single difference, with no match.', 'Reached only after all positions are done.', 'Returning early is impossible: a match may be at any position.', 'The end of an exhaustive keyed search.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(n)', reason: 'Building the numbers reads each of the n·m letters once; then each of the m positions does n O(1) set operations, and a set holds at most n numbers.' },
  },
  teaching: {
    statement: 'You are given a list of different words, all of the same length and made of lowercase letters. Decide whether some two of them differ at exactly one position, so that changing one letter of one word gives the other.',
    inputFormat: 'dict: the words, separated by spaces or commas.',
    outputFormat: 'true if some pair of words differs at exactly one position, otherwise false.',
    intuition: 'If two words differ only at position j, then blanking position j in both makes them identical. So for each position, blank it in every word and look for a repeat with a set. Storing each word as a base-27 number makes blanking a single subtraction instead of building a new string.',
    bruteForce: 'Compare every pair letter by letter: O(n²·m) time, O(1) memory.',
    optimal: 'For each of the m positions, put each word\'s blanked hash in a set and look for a repeat: O(n·m) time after O(n·m) hashing, O(n) memory. Without hashing, blanked strings give O(n·m²).',
    edgeCases: ['A single word has no partner: false.', 'Words of one letter: any two different words differ at exactly one position, so true as soon as there are two.', 'Two words that differ in two places do not count.', 'The matching difference can be at the first, a middle or the last position.'],
    mistakes: ['Giving the letter a the value 0, so a blank and an a look the same and false matches appear.', 'Using one set for all positions, so blanks at different places are wrongly matched.', 'Taking real hashes modulo a prime without double-checking a match, which can report a collision as a pair.'],
    hints: ['If two words differ only at position j, what happens when you hide position j in both?', 'Can a word\'s number be adjusted for a hidden letter without rebuilding it?'],
    interview: 'Start with all pairs, then the blank-one-position-per-set idea at O(n·m²). Then show that a polynomial hash makes each blank O(1). For long words the hash needs a modulus, so mention collisions and either a second hash or a direct check of matching pairs.',
  },
  examples: [
    { name: 'Match in the middle', raw: { dict: 'pin, pan, top' }, why: 'pin and pan differ only in the middle letter, found after the last position fails to match.' },
    { name: 'No close pair', raw: { dict: 'dog, cat, owl' }, why: 'Every pair differs in two or three places, so every position is tried and the answer is false.' },
    { name: 'A single word', raw: { dict: 'q' }, why: 'The smallest input: one word of one letter has no partner, so false.' },
    { name: 'Two places apart is not enough', raw: { dict: 'bake, cave, bike' }, why: 'bake and cave differ twice; bake and bike differ once, at position 1.' },
  ],
  generate(rand) {
    const m = randInt(rand, 1, 4);
    const n = randInt(rand, 1, MAX_WORDS);
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const words = new Set<string>();
    for (let tries = 0; tries < 40 && words.size < n; tries++) words.add(randWord(rand, m, letters));
    return { dict: [...words].join(', ') };
  },
});
