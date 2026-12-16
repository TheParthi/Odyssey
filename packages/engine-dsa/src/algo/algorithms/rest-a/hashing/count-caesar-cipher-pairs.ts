import type { Parsed } from '../../../types.js';
import { textViz, wordList } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly words: string[];
}

const MAX_WORDS = 8;
const MAX_LEN = 6;

const header = solveNote(
  'returns how many pairs of words turn into each other by shifting every letter the same number of places',
  'words (equal-length lowercase words)',
  'A plain function; the map in the faster version is the only structure needed.',
  'Spotting messages that are the same text under different rotation keys.',
);

export const countCaesarCipherPairs = problem<In, number>({
  id: 'count-caesar-cipher-pairs',
  title: 'Count Caesar Cipher Pairs',
  source: restCredit(1341, 'Count Caesar Cipher Pairs', [tufPage('count-caesar-cipher-pairs', 'Count Caesar Cipher Pairs')]),
  family: 'hashing',
  catalogueIds: ['t1341'],
  fields: [{ name: 'words', label: 'Words', hint: `1 to ${S(MAX_WORDS)} lowercase words, all the same length (1 to ${S(MAX_LEN)} letters), separated by spaces or commas.` }],
  limits: `1–${S(MAX_WORDS)} words of 1–${S(MAX_LEN)} lowercase letters, all the same length. (The original allows up to 100,000 words with at most 100,000 letters in total; eight short words keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 1, max: MAX_WORDS, maxLen: MAX_LEN });
    if (!w.ok) return w;
    const len = w.input[0]?.length ?? 0;
    const odd = w.input.find((x) => x.length !== len);
    if (odd !== undefined) return err('words', `"${odd}" has ${S(odd.length)} letters but the first word has ${S(len)}; every word must be the same length.`);
    return { ok: true, input: { words: w.input } };
  },
  oracle({ words }) {
    const shifted = (w: string, k: number): string => [...w].map((c) => String.fromCharCode(((c.charCodeAt(0) - 97 + k) % 26) + 97)).join('');
    let pairs = 0;
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j < words.length; j++) {
        const wi = words[i] ?? '';
        if (Array.from({ length: 26 }, (_, k) => k).some((k) => shifted(wi, k) === words[j])) pairs++;
      }
    }
    return pairs;
  },
  format: (o) => S(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : -1;
    const j = typeof v['j'] === 'number' ? v['j'] : -1;
    const p = typeof v['p'] === 'number' ? v['p'] : -1;
    const all = (w: string): number[] => [...w].map((_, k) => k);
    const rows = input.words.map((w, k) => ({
      label: `${S(k)}`,
      text: w,
      hot: k === i || k === j ? (p >= 0 ? [p] : all(w)) : [],
      done: k < i && j < 0 ? all(w) : [],
    }));
    if (typeof v['key'] === 'string' && v['key'] !== '') rows.push({ label: 'key', text: v['key'], hot: [], done: all(v['key']) });
    if (v['seen'] instanceof Map) {
      for (const [k, c] of v['seen'] as Map<string, number>) rows.push({ label: `${k} ×${S(c)}`, text: k, hot: [], done: [] });
    }
    return textViz(rows, 'words by letter (keys and their counts below)');
  },
  brute: {
    name: 'Compare every pair letter by letter',
    idea: 'For each pair of words, find the shift that turns the first letter of one into the first letter of the other, then check that every other letter moves by that same shift. Count the pairs that pass. n words make n(n - 1)/2 pairs, each checked in m steps.',
    watch: ['count', 'i', 'j', 'shift', 'same', 'p'],
    listing: `function solve({ words }) {
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const shift = (words[j].charCodeAt(0) - words[i].charCodeAt(0) + 26) % 26;
      let same = true;
      for (let p = 1; p < words[i].length; p++) {
        if ((words[j].charCodeAt(p) - words[i].charCodeAt(p) + 26) % 26 !== shift) {
          same = false;
        }
      }
      if (same) {
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts count, the number of matching pairs, at 0.', 'Nothing has been compared yet.', 'A plain counter raised once per matching pair.', 'Collecting the pairs themselves would cost memory the answer does not need.', 'Counting pairs that pass a test.'),
      N(3, 'Picks the first word of the pair, i.', 'Every word can be the earlier half of a pair.', 'i runs over every index.', 'Grouping first, as the faster version does, avoids pairing at all.', 'The outer loop of an all-pairs check.'),
      N(4, 'Picks the second word, j, always after i.', 'Each unordered pair is checked exactly once.', 'j starts at i + 1.', 'Starting at 0 would count every pair twice and pair a word with itself.', 'Enumerating unordered pairs.'),
      N(5, 'Works out the shift that moves word i\'s first letter onto word j\'s.', 'If the words match at all, this is the only shift that can work.', 'Letter codes subtracted, plus 26 then % 26 to wrap past z into 0 to 25.', 'Trying all 26 shifts also works but repeats the check up to 26 times.', 'Fixing a candidate from the first position.'),
      N(6, 'Assumes the pair matches until a letter disagrees.', 'The remaining letters can only rule it out.', 'A boolean flag set to true.', 'Counting disagreements instead would give the same verdict.', 'Proving a property by searching for a counterexample.'),
      N(7, 'Walks over the remaining letter positions p.', 'Every letter must move by the same shift.', 'p runs from 1 because position 0 fixed the shift.', 'Starting at 0 would just recheck the first letter.', 'Checking a rule at every position.'),
      N(8, 'Checks whether this letter moves by a different amount.', 'One letter moving differently means no single shift works.', 'The same wrapped difference as line 5, compared with shift.', 'Without + 26 the % of a negative difference stays negative in JavaScript.', 'Comparing each position against the rule.'),
      N(9, 'Marks the pair as not matching.', 'A single disagreement is enough to rule it out.', 'The flag is set to false.', 'A break here would skip the remaining letters; the flag keeps the loop simple.', 'Recording a counterexample.'),
      N(12, 'Checks whether every letter moved by the same shift.', 'Only then are the two words shifts of each other.', 'Reads the flag left by the inner loop.', 'Testing inside the inner loop would need extra bookkeeping.', 'Acting on the result of a full scan.'),
      N(13, 'Counts this matching pair.', 'Word i and word j turn into each other.', 'count goes up by one.', 'Storing the pair would only matter if the pairs were asked for.', 'Tallying successes.'),
      N(17, 'Returns the number of matching pairs.', 'Every pair has been checked.', 'count is 0 when no two words match.', 'The result can exceed 32 bits in the original; JavaScript numbers hold it exactly.', 'The end of an all-pairs count.'),
    ],
    complexity: { time: 'O(n² · m)', space: 'O(1)', reason: 'n(n - 1)/2 pairs are compared, each over m letters; only a few counters are stored.' },
  },
  optimal: {
    name: 'Normalise each word, count equal keys in a map',
    idea: 'Shift every word so that it starts with "a"; two words are shifts of each other exactly when these normalised keys are equal. Walk the words, and for each one add the number of earlier words with the same key, then record it.',
    watch: ['seen', 'count', 'i', 'w', 'd', 'key', 'c', 'before'],
    listing: `function solve({ words }) {
  const seen = new Map();
  let count = 0;
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const d = w.charCodeAt(0) - 97;
    let key = '';
    for (const c of w) {
      key += String.fromCharCode((c.charCodeAt(0) - 97 - d + 26) % 26 + 97);
    }
    const before = seen.get(key) ?? 0;
    count += before;
    seen.set(key, before + 1);
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Creates seen, a map from normalised key to how many words had it.', 'Words with the same key are all shifts of one another.', 'A Map keyed by the normalised string.', 'A plain object would work too, but a Map has no inherited keys.', 'Grouping by a canonical form.'),
      N(3, 'Starts count, the number of matching pairs, at 0.', 'Pairs are added as each word meets the earlier words of its group.', 'A plain counter.', 'Summing g(g - 1)/2 over the groups at the end gives the same total.', 'Counting pairs on the fly.'),
      N(4, 'Takes each word in turn by index i.', 'Each word is compared with the earlier ones through the map.', 'i runs over every index.', 'for...of would also work; the index helps the picture.', 'A single pass over the input.'),
      N(5, 'Reads the word at i as w.', 'Its letters will be shifted into a key.', 'words[i] read into a constant.', 'Writing words[i] everywhere reads worse.', 'Naming the current item.'),
      N(6, 'Sets d, how far w\'s first letter is from "a".', 'Shifting every letter back by d makes the word start with "a".', 'First letter code minus 97 (the code of "a").', 'Normalising to the letter differences between neighbours is another canonical form.', 'Picking a canonical shift.'),
      N(7, 'Starts key as an empty string.', 'The shifted letters are appended one by one.', 'An empty string that grows.', 'Building an array and joining once avoids repeated string copies.', 'Building a canonical key.'),
      N(8, 'Visits each letter c of w.', 'Every letter must be shifted by the same d.', 'for...of over the characters of the string.', 'An index loop reads the same letters.', 'Transforming a string letter by letter.'),
      N(9, 'Appends c shifted back by d, wrapping past "a" to "z".', 'Equal shifts of the word give equal keys.', 'Letter index minus d, plus 26, mod 26, back to a character.', 'Without the + 26 a negative remainder would give a wrong character.', 'Modular arithmetic on the alphabet.'),
      N(11, 'Looks up before, how many earlier words have this key.', 'Each of them forms a matching pair with w.', 'Map get, with ?? 0 for a key not seen yet.', 'has() then get() would look it up twice.', 'Counting pairs against earlier items.'),
      N(12, 'Adds those pairs to count.', 'w pairs with every earlier word of its group exactly once.', 'count grows by before.', 'Adding later as g choose 2 per group gives the same number.', 'Accumulating pair counts incrementally.'),
      N(13, 'Records w in its group.', 'Later words with the same key will pair with it.', 'Map set of before + 1.', 'Updating before counting would pair w with itself.', 'Updating a frequency map after using it.'),
      N(15, 'Returns the number of matching pairs.', 'Every word has met all earlier words of its group.', 'count is 0 when all keys differ.', 'In Java or C++ use a 64-bit long, since n(n - 1)/2 can pass 2^31.', 'The end of a one-pass frequency count.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n · m)', reason: 'Each word is shifted letter by letter once and looked up once in the map; the map stores at most n keys of m letters.' },
  },
  teaching: {
    statement: 'You get n lowercase words, all of the same length. Shifting a word moves every letter one place forward in the alphabet, with "z" becoming "a". Two words are similar if shifting one of them some number of times makes it equal to the other. Count the pairs of positions i < j whose words are similar.',
    inputFormat: 'words: n lowercase words of equal length.',
    outputFormat: 'One number: the count of similar pairs (it can exceed the 32-bit range in the original).',
    intuition: 'Similarity is "same shape up to a rotation of the alphabet". Rotate each word so that it starts with "a": similar words become identical. Then counting similar pairs is counting pairs of equal strings, which a frequency map does in one pass.',
    bruteForce: 'Compare every pair of words letter by letter against the shift fixed by their first letters: O(n² · m).',
    optimal: 'Normalise each word to start with "a" and count equal keys with a map: O(n · m) time and memory.',
    edgeCases: ['A single word → no pairs: 0.', 'One-letter words → every pair is similar, so the answer is n(n - 1)/2.', 'Identical words are similar (shift 0).', 'Shifts wrap around: "za" and "ab" are similar.'],
    mistakes: ['Forgetting the wrap from "z" to "a" (a negative % in JavaScript or Java).', 'Counting a word as similar to itself.', 'Summing pairs in a 32-bit int when n is large.'],
    hints: ['If two words are similar, by how much must every letter move? What fixes that amount?', 'Can each word be rewritten so that all words in one similarity group look the same?'],
    interview: 'Name the canonical form (shift to start at "a", or the list of differences between neighbouring letters), then reduce the task to counting equal keys. Mention 64-bit counting.',
  },
  examples: [
    { name: 'A group of three and an outsider', raw: { words: 'abc, bcd, xyz, acb' }, why: '"abc", "bcd" and "xyz" are rotations of one another (3 pairs); "acb" matches none.' },
    { name: 'Wrap-around pairs', raw: { words: 'zz, aa, az, ba' }, why: '"zz" and "aa" match, and so do "az" and "ba" (z → a wraps): 2 pairs.' },
    { name: 'One word', raw: { words: 'q' }, why: 'The smallest input: no pair exists, so the answer is 0.' },
    { name: 'Single letters', raw: { words: 'm, k, m' }, why: 'One-letter words are all similar: every one of the 3 pairs counts.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.3 ? 3 : MAX_WORDS);
    const m = randInt(rand, 1, rand() < 0.6 ? 3 : MAX_LEN);
    const letters = rand() < 0.5 ? 3 : 26;
    const base = Array.from({ length: m }, (): number => randInt(rand, 0, letters - 1));
    const words = Array.from({ length: n }, (): string => {
      const fresh = rand() < 0.4;
      const k = randInt(rand, 0, 25);
      return Array.from({ length: m }, (_, p): string => String.fromCharCode(97 + (((fresh ? randInt(rand, 0, letters - 1) : (base[p] ?? 0)) + k) % 26))).join('');
    });
    return { words: words.join(', ') };
  },
});
