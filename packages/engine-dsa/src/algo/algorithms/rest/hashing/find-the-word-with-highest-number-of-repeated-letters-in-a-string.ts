import type { Parsed, Viz } from '../../../types.js';
import { randWord, textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_WORDS = 6;
const MAX_LEN = 8;

const header = solveNote(
  'returns the word of s with the most letters that occur at least twice in it, or "-1" when no word has one',
  's',
  'A plain function fits: one sentence goes in and one word comes out.',
  'Scoring items by an inner property and keeping the first best one: the tag with the most duplicates, the line with the most repeats.',
);

/** Score of one word: how many different letters occur in it at least twice. */
const scoreOf = (w: string): number => [...new Set(w)].filter((c) => w.split(c).length > 2).length;

/** Brute force: the sentence, the word being scored with its letters a and b lit, and the best word so far. */
function scanPic(v: Vars, input: In): Viz {
  const word = typeof v['word'] === 'string' ? v['word'] : '';
  const hot: number[] = [];
  if (typeof v['a'] === 'number' && v['a'] < word.length) hot.push(v['a']);
  if (typeof v['b'] === 'number' && v['b'] < word.length) hot.push(v['b']);
  const best = typeof v['best'] === 'string' ? v['best'] : '-1';
  return textViz(
    [
      { label: 's', text: input.s },
      { label: 'word', text: word, hot },
      { label: 'best', text: best },
    ],
    'the letter being scored (a) and the letter compared with it (b) are lit',
  );
}

/** Optimal: the current word's letter counts as a table beside the counts of its letters. */
function countPic(v: Vars): Viz {
  const word = typeof v['word'] === 'string' ? v['word'] : '';
  const seen = v['seen'] instanceof Map ? (v['seen'] as Map<string, number>) : new Map<string, number>();
  const ch = typeof v['ch'] === 'string' ? v['ch'] : null;
  const pos = ch === null ? -1 : word.indexOf(ch);
  const table = [...seen].map(([key, value]) => ({ key, value: S(value) }));
  table.push({ key: 'score / best', value: `${S(v['score'] ?? 0)} / ${S(v['best'] ?? '-1')} (${S(v['bestScore'] ?? 0)})` });
  return {
    kind: 'hash',
    values: word.split('').map((c) => seen.get(c) ?? 0),
    marks: pos >= 0 ? { ch: pos } : {},
    highlight: pos >= 0 ? [pos] : [],
    table,
    hot: ch,
    found: ch === null ? null : seen.has(ch),
  };
}

export const findTheWordWithHighestNumberOfRepeatedLettersInAString = problem<In, string>({
  id: 'find-the-word-with-highest-number-of-repeated-letters-in-a-string',
  title: 'Find the Word with Highest Number of Repeated Letters in a String',
  source: restCredit(946, 'Find the Word with Highest Number of Repeated Letters in a String', [
    tufPage('find-the-word-with-highest-number-of-repeated-letters-in-a-string', 'Find the Word with Highest Number of Repeated Letters in a String'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0946'],
  fields: [{ name: 's', label: 'Sentence s', hint: `1 to ${S(MAX_WORDS)} words of lowercase letters a–z, each 1 to ${S(MAX_LEN)} letters, separated by spaces.` }],
  limits: `1–${S(MAX_WORDS)} words, each 1–${S(MAX_LEN)} lowercase letters. (The source states no limits; a few short words keep every comparison visible.)`,
  parse(raw): Parsed<In> {
    const text = (raw['s'] ?? '').trim();
    if (text === '') return err('s', 'Enter at least one word.');
    const words = text.split(/\s+/);
    if (words.length > MAX_WORDS) return err('s', `${S(words.length)} words is over the limit of ${S(MAX_WORDS)}.`);
    for (const w of words) {
      if (!/^[a-z]+$/.test(w)) return err('s', `"${w}" is not made of lowercase letters a–z only.`);
      if (w.length > MAX_LEN) return err('s', `"${w}" is longer than ${S(MAX_LEN)} letters.`);
    }
    return { ok: true, input: { s: words.join(' ') } };
  },
  oracle({ s }) {
    const words = s.split(' ');
    const scores = words.map(scoreOf);
    const top = Math.max(...scores);
    return top === 0 ? '-1' : (words[scores.indexOf(top)] ?? '-1');
  },
  format: (o) => o,
  pic: countPic,
  brute: {
    name: 'Count each letter of each word by rescanning',
    idea: 'For every word, look at each letter the first time it occurs and count its copies by walking the word again; a letter with two or more copies adds one to the word\'s score. Keep the first word with the highest score.',
    watch: ['words', 'best', 'bestScore', 'w', 'word', 'score', 'a', 'count', 'b'],
    pic: scanPic,
    listing: `function solve({ s }) {
  const words = s.split(' ');
  let best = '-1';
  let bestScore = 0;
  for (let w = 0; w < words.length; w++) {
    const word = words[w];
    let score = 0;
    for (let a = 0; a < word.length; a++) {
      if (word.indexOf(word[a]) === a) {
        let count = 0;
        for (let b = 0; b < word.length; b++) {
          if (word[b] === word[a]) {
            count++;
          }
        }
        if (count >= 2) {
          score++;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = word;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Splits the sentence into its words.', 'Each word is scored on its own, so they are needed one by one.', 'split(\' \') cuts at every single space; the input is stored with single spaces.', 'A regular expression split would also cope with runs of spaces.', 'Breaking text into tokens before scoring them.'),
      N(3, 'Starts the answer as "-1", the reply when no word has a repeated letter.', 'If no word ever scores above zero, "-1" is returned unchanged.', 'A string, so the function always returns a string.', 'Returning null would need the caller to translate it to -1.', 'A running best with a sentinel value.'),
      N(4, 'Starts the best score at 0.', 'A word must score strictly more than 0 to replace the "-1" answer.', 'A plain number, compared with each word\'s score.', 'Starting at -1 would let a word with no repeats win.', 'A running maximum with a starting floor.'),
      N(5, 'Picks the word at index w to score.', 'Every word is a candidate for the answer.', 'w runs from 0 to the last word, in sentence order.', 'Going right to left would break the first-wins tie rule.', 'The outer loop over candidates.'),
      N(6, 'Names the current word.', 'The inner loops read it many times.', 'A plain read of words[w].', 'Writing words[w] everywhere is longer and harder to read.', 'Naming the item being judged.'),
      N(7, 'Starts this word\'s score at 0.', 'Each word is scored from scratch.', 'score rises by one per letter found twice or more.', 'Storing every word\'s score in a list would allow sorting, at more memory.', 'A fresh tally per candidate.'),
      N(8, 'Picks the letter at position a of the word.', 'Each different letter may be a repeated one.', 'a runs over every index of the word.', 'Looping over the 26 letters instead would test letters that are not there.', 'The middle loop of a nested count.'),
      N(9, 'Checks that this is the first place this letter appears.', 'A letter seen three times must add one to the score, not three.', 'indexOf returns the first position of the letter; equal to a means first time.', 'A set of letters already scored does the same with extra memory.', 'Handling each distinct value once.'),
      N(10, 'Resets the copy counter for this letter.', 'Every letter needs its own count.', 'count starts at 0 and the inner loop raises it.', 'Stopping at the second copy would be faster but less plain.', 'Counting matches inside a nested loop.'),
      N(11, 'Walks over the whole word with b.', 'Copies may sit anywhere in the word.', 'b runs from 0 to the last index, including a itself.', 'Starting b at a + 1 would also work, since a is the first copy.', 'The innermost loop of an all-pairs count.'),
      N(12, 'Checks whether the letter at b is the same letter as at a.', 'Only equal letters add to the count.', 'A strict equality test of two one-letter strings.', 'Comparing char codes says the same thing.', 'Testing a candidate match.'),
      N(13, 'Adds one to the copies of this letter.', 'Another copy (or the letter itself) was found.', 'The ++ operator raises count by one.', 'A frequency table would remember the counts for later letters.', 'Tallying matches.'),
      N(16, 'Checks whether the letter occurs at least twice.', 'Only repeated letters raise the word\'s score.', 'count includes the letter itself, so 2 or more means a repeat.', 'count > 1 is the same test.', 'Deciding from a tally.'),
      N(17, 'Adds one to the word\'s score.', 'One more different letter repeats in this word.', 'The ++ operator raises score by one.', 'Adding count - 1 would measure extra copies instead, a different score.', 'Scoring a candidate.'),
      N(21, 'Checks whether this word beats the best score so far.', 'Only a strictly higher score replaces the answer, so the earlier word wins a tie.', 'A strict comparison with bestScore.', 'Using >= would let a later word win ties, breaking the rule.', 'Keeping the first best candidate.'),
      N(22, 'Records the new best score.', 'Later words must beat this score to replace the answer.', 'A plain assignment.', 'Recomputing the best word\'s score later would repeat work.', 'Updating a running maximum.'),
      N(23, 'Records this word as the answer so far.', 'It has the most repeated letters among the words seen.', 'A plain assignment of the word.', 'Storing its index would allow returning the position instead.', 'Remembering the winning candidate.'),
      N(26, 'Returns the best word, or "-1" if none had a repeat.', 'Every word has been scored.', 'best is still "-1" when every score was 0.', 'Returning the score as well is a different question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(Σ L²)', space: 'O(W)', reason: 'Each word of length L costs about L² comparisons; the split holds the W words, and only counters besides.' },
  },
  optimal: {
    name: 'One count map per word',
    idea: 'Walk each word once, counting its letters in a map. The moment a letter\'s count becomes exactly 2, the word gains one repeated letter; later copies do not add again. Keep the first word with the highest score.',
    watch: ['words', 'best', 'bestScore', 'word', 'seen', 'score', 'ch'],
    listing: `function solve({ s }) {
  const words = s.split(' ');
  let best = '-1';
  let bestScore = 0;
  for (const word of words) {
    const seen = new Map();
    let score = 0;
    for (const ch of word) {
      seen.set(ch, (seen.get(ch) ?? 0) + 1);
      if (seen.get(ch) === 2) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = word;
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Splits the sentence into its words.', 'Each word gets its own count and score.', 'split(\' \') cuts at every single space; the input is stored with single spaces.', 'Scanning the sentence letter by letter and resetting at spaces avoids the split, at more bookkeeping.', 'Breaking text into tokens before scoring them.'),
      N(3, 'Starts the answer as "-1", the reply when no word has a repeated letter.', 'If every score stays 0, "-1" is returned unchanged.', 'A string, so the result type never changes.', 'Returning null would push the -1 rule onto the caller.', 'A running best with a sentinel value.'),
      N(4, 'Starts the best score at 0.', 'Only a word with at least one repeated letter may become the answer.', 'A plain number compared with each word\'s score.', 'Starting at -1 would let a word with no repeats win.', 'A running maximum with a starting floor.'),
      N(5, 'Takes the words one at a time, in sentence order.', 'Sentence order makes the first word win a tie.', 'for…of hands over each word without an index.', 'An index loop works too; nothing here needs the position.', 'The outer loop over candidates.'),
      N(6, 'Creates an empty letter-count map for this word.', 'Counts must not leak from one word into the next.', 'A new Map per word; a 26-slot array would work as well.', 'Clearing one shared map also works, with a clear() call per word.', 'A fresh frequency table per item.'),
      N(7, 'Starts this word\'s score at 0.', 'Each word is scored from scratch.', 'score rises when a letter reaches its second copy.', 'Counting the map entries with value ≥ 2 after the loop gives the same number.', 'A fresh tally per candidate.'),
      N(8, 'Takes the letters of the word one at a time.', 'Every letter has to be counted once.', 'for…of over a string yields one letter per pass.', 'An index loop over the word is the same work.', 'A single pass over the item.'),
      N(9, 'Adds one to the count of this letter.', 'The count tells when the letter becomes a repeat.', 'get gives undefined for a new letter, ?? turns it into 0, then 1 is added and stored.', 'An if (!seen.has(ch)) branch says the same in more lines.', 'Updating a frequency table.'),
      N(10, 'Checks whether this letter has just reached its second copy.', 'Exactly 2 is the moment it becomes repeated; a third copy must not count again.', 'A lookup and an equality test, both constant time.', 'Testing >= 2 would add one for every extra copy.', 'Reacting to a threshold the first time it is crossed.'),
      N(11, 'Adds one to the word\'s score.', 'One more different letter repeats in this word.', 'The ++ operator raises score by one.', 'Adding at every copy would measure something else.', 'Scoring a candidate.'),
      N(14, 'Checks whether this word beats the best score so far.', 'A strictly higher score is needed, so the earlier word keeps a tie.', 'A strict comparison with bestScore.', 'Using >= would let a later word win ties.', 'Keeping the first best candidate.'),
      N(15, 'Records the new best score.', 'Later words must beat it to replace the answer.', 'A plain assignment.', 'Storing all scores and taking the maximum later needs more memory.', 'Updating a running maximum.'),
      N(16, 'Records this word as the answer so far.', 'It has the most repeated letters among the words seen.', 'A plain assignment of the word.', 'Storing the index would let the caller find the position too.', 'Remembering the winning candidate.'),
      N(19, 'Returns the best word, or "-1" if none had a repeat.', 'Every word has been scored once.', 'best is still "-1" when no score went above 0.', 'Returning the score as well answers a bigger question.', 'The end of a one-pass search.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Every letter of the sentence is counted once with constant-time map work; the split words take O(n) memory and each count map at most 26 entries.' },
  },
  teaching: {
    statement: 'A sentence is made of words separated by spaces. Score each word by how many different letters appear in it two or more times. Return the word with the highest score; if several share it, return the one that comes first. If no word has any repeated letter, return -1.',
    inputFormat: 's: words of lowercase letters a–z separated by single spaces.',
    outputFormat: 'The winning word as a string, or the text -1 when no word has a repeated letter.',
    intuition: 'Each word can be scored on its own with a small letter count. A letter becomes "repeated" exactly when its count goes from 1 to 2, so counting that moment gives the score in a single pass over the word.',
    bruteForce: 'For each word, count every distinct letter by rescanning the word: O(L²) per word of length L.',
    optimal: 'One pass per word with a count map, adding one to the score the moment a count reaches 2; keep the first word with a strictly higher score. O(n) time overall.',
    edgeCases: ['No word has a repeated letter → -1.', 'Two words share the top score → the earlier word wins.', 'A letter appearing three or more times still adds only one to the score.', 'A single word in the sentence.'],
    mistakes: ['Scoring by total extra copies instead of by different repeated letters (the score used here counts letters).', 'Using >= when updating the best, so a later word wins a tie.', 'Reusing one count map across words without clearing it.'],
    hints: ['When exactly does a letter turn into a "repeated" letter as you count it?', 'How do you make sure that, on a tie, the earlier word is kept?'],
    interview: 'Pin down what "number of repeated letters" means (different letters seen twice or more, here), the tie rule and the reply when nothing repeats. Then one count map per word is the whole solution.',
  },
  examples: [
    { name: 'Middle word wins', raw: { s: 'red letter apple' }, why: 'letter has two repeated letters (e, t), apple one (p), red none, so letter wins.' },
    { name: 'A letter three times', raw: { s: 'eerie kayak' }, why: 'eerie has e three times but scores only 1; kayak repeats k and a, scoring 2.' },
    { name: 'Tie keeps the first word', raw: { s: 'bass tool' }, why: 'Both words score 1; the earlier word, bass, is the answer.' },
    { name: 'Nothing repeats', raw: { s: 'cat dog' }, why: 'No word has a repeated letter, so the answer is -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const letters = rand() < 0.5 ? 'abcd' : 'abcdefghijklmnop';
    const words = Array.from({ length: n }, () => randWord(rand, randInt(rand, 1, MAX_LEN), letters));
    return { s: words.join(' ') };
  },
});
