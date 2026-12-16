import type { Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz } from '../../basics/kit.js';
import { N, S, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly s: string;
}

const MAX_LEN = 30;

const header = solveNote(
  'returns the longest word of s, the first one if several are equally long',
  's, words of letters separated by single spaces',
  'A plain function fits: one string in, one word out.',
  'Text tools: picking the longest token for layout, finding the widest label, word-game scoring.',
);

const range = (from: number, len: number): number[] => Array.from({ length: Math.max(0, len) }, (_, k) => from + k);

function wordRange(words: ReadonlyArray<string>, i: number): number[] {
  let at = 0;
  for (let k = 0; k < i; k++) at += (words[k] ?? '').length + 1;
  return range(at, (words[i] ?? '').length);
}

function draw(v: Vars, input: In): Viz {
  const words = Array.isArray(v['words']) ? v['words'].filter((x): x is string => typeof x === 'string') : null;
  if (words !== null) {
    const hot = typeof v['i'] === 'number' ? wordRange(words, v['i']) : [];
    const off = typeof v['j'] === 'number' && v['j'] < words.length ? wordRange(words, v['j']) : [];
    return textViz([{ label: 's', text: input.s, hot, off: off.filter((k) => !hot.includes(k)) }], 'lit: the word being judged; dimmed: the word it is compared with');
  }
  const best = typeof v['bestStart'] === 'number' && typeof v['bestLen'] === 'number' ? range(v['bestStart'], v['bestLen']) : [];
  const hot = typeof v['i'] === 'number' && v['i'] < input.s.length ? [v['i']] : [];
  return textViz([{ label: 's', text: input.s, hot, done: best }], 'marked: the longest word so far; lit: the character being read');
}

export const findTheLargestWordInAString = problem<In, string>({
  id: 'find-the-largest-word-in-a-string',
  title: 'Find the Largest Word in a String',
  source: restCredit(944, 'Find the Largest Word in a String', [tufPage('find-the-largest-word-in-a-string', 'Find the Largest Word in a String')]),
  family: 'string',
  catalogueIds: ['t0944'],
  fields: [{ name: 's', label: 'Sentence s', hint: `Words of letters separated by single spaces, 1 to ${S(MAX_LEN)} characters, no space at either end.` }],
  limits: `1–${S(MAX_LEN)} characters. (The original allows up to 100,000; thirty keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const s = word(raw['s'], 's', { min: 1, max: MAX_LEN, alphabet: /^[A-Za-z]+( [A-Za-z]+)*$/, describe: 'letters, with single spaces between words' });
    return s.ok ? { ok: true, input: { s: s.input } } : s;
  },
  oracle({ s }) {
    return s.split(' ').reduce((a, b) => (b.length > a.length ? b : a));
  },
  format: (o) => o,
  pic: draw,
  brute: {
    name: 'Judge every word against every other word',
    idea: 'Split the sentence into words. A word is the answer if no word is longer and no earlier word is just as long. Test each word against all the others until one passes. With w words that is about w² comparisons, which grows badly on long text.',
    watch: ['words', 'i', 'wins', 'j'],
    listing: `function solve({ s }) {
  const words = s.split(' ');
  for (let i = 0; i < words.length; i++) {
    let wins = true;
    for (let j = 0; j < words.length; j++) {
      if (words[j].length > words[i].length || (j < i && words[j].length === words[i].length)) {
        wins = false;
      }
    }
    if (wins) {
      return words[i];
    }
  }
}`,
    notes: [
      header,
      N(2, 'Splits the sentence into its words.', 'Words are what get compared; spaces only separate them.', 'Words are separated by exactly one space, so split(" ") leaves no empty pieces.', 'Splitting on /\\s+/ would also cope with repeated spaces.', 'Turning text into a list of tokens.'),
      N(3, 'Picks a candidate word, i, from first to last.', 'The first candidate that beats everyone is the answer, so earlier words are judged first.', 'i runs over every word index.', 'Judging from the last word would find the last of a tie instead.', 'The outer loop of an all-pairs check.'),
      N(4, 'Assumes this candidate wins until a rival beats it.', 'A single rival is enough to rule it out.', 'A flag set to true and cleared on any loss.', 'A labelled continue would skip the flag but reads harder.', 'Proving "for all" by searching for a counter-example.'),
      N(5, 'Picks a rival word, j.', 'The candidate must be checked against every other word.', 'j runs over every word index, the candidate included (it never beats itself).', 'Starting j at 0 and skipping j === i changes nothing here.', 'The inner loop of an all-pairs check.'),
      N(6, 'Checks whether the rival is longer, or just as long and earlier.', 'Either one means the candidate is not the first longest word.', 'Two tests joined with ||; the tie only counts for a rival before the candidate.', 'Comparing only lengths would return the last of a tie in some orders.', 'Ranking with a tie-break rule.'),
      N(7, 'Marks the candidate as beaten.', 'A rival is longer or ties earlier, so this candidate cannot be the answer.', 'The flag becomes false and stays false.', 'Breaking out of the loop here would save the remaining comparisons.', 'Recording a counter-example.'),
      N(10, 'Checks whether the candidate survived every rival.', 'Only an unbeaten word is the answer.', 'wins is still true only if no rival beat it.', 'Counting losses and testing for zero works the same.', 'Acting on a "for all" proof.'),
      N(11, 'Returns the winning word.', 'No word is longer and no earlier word is as long, so it is the first longest word.', 'Some word always wins: the first word of the greatest length.', 'Returning its index would be a different output.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(w² + n)', space: 'O(n)', reason: 'Each of the w words is compared with all w words; the split reads the n characters once and stores every word.' },
  },
  optimal: {
    name: 'One scan, remember where the longest word starts',
    idea: 'Read the characters once. A space (or the end of the text) closes the current word; its length is the distance from where it started. Keep the start and length of the longest word seen, replacing it only on a strictly longer word, so the first of a tie stays. Slice it out at the end.',
    watch: ['bestStart', 'bestLen', 'start', 'i', 'len'],
    listing: `function solve({ s }) {
  let bestStart = 0;
  let bestLen = 0;
  let start = 0;
  for (let i = 0; i <= s.length; i++) {
    if (i === s.length || s[i] === ' ') {
      const len = i - start;
      if (len > bestLen) {
        bestStart = start;
        bestLen = len;
      }
      start = i + 1;
    }
  }
  return s.slice(bestStart, bestStart + bestLen);
}`,
    notes: [
      header,
      N(2, 'Starts the best word\'s start index at 0.', 'Only where the best word starts and how long it is need remembering, not the word itself.', 'It changes only when a longer word closes.', 'Storing the best word as a string copies it each time it changes.', 'Remembering a best answer by position.'),
      N(3, 'Starts the best length at 0.', 'Any real word has at least one letter, so the first word replaces it.', 'It grows only on a strictly longer word.', 'Starting at -1 works too; 0 is enough because words are not empty.', 'A running maximum with a sentinel.'),
      N(4, 'Marks where the current word starts, start.', 'A word\'s length is where it ends minus where it started.', 'The first word starts at index 0.', 'Counting letters in a separate counter gives the same length.', 'Tracking the start of the current token.'),
      N(5, 'Reads every index, plus one past the end.', 'The last word has no space after it; the extra step lets the end of the text close it.', 'i runs from 0 to s.length inclusive.', 'Checking the last word after the loop works but repeats the closing code.', 'A sentinel position to flush the last token.'),
      N(6, 'Checks whether a word ends here, at a space or the end of the text.', 'Only at a word\'s end is its full length known.', 'i === s.length is tested first, so s[i] is never read past the end.', 'Appending a space to s would make the end look like any other space.', 'Detecting token boundaries.'),
      N(7, 'Works out the length of the word that just ended.', 'It is compared with the best length so far.', 'len = i - start, the number of letters between start and this space.', 'A running letter counter reset at each space gives the same number.', 'Measuring a token from its two ends.'),
      N(8, 'Checks whether this word is strictly longer than the best.', 'Strictly longer keeps the first word of a tie, as the problem asks.', 'A single comparison of lengths.', 'Using >= would return the last of a tie.', 'Keeping the first maximum.'),
      N(9, 'Records where the new longest word starts.', 'It may be the answer, so its start is needed for the final slice.', 'bestStart takes the current word\'s start.', 'Storing s.slice here instead would copy text on every improvement.', 'Updating a best answer by position.'),
      N(10, 'Records the new best length.', 'Later words must be longer than this to replace it.', 'bestLen takes len.', 'There is no shorter way to keep it.', 'Updating a running maximum.'),
      N(12, 'Moves start past the space, to the next word\'s first letter.', 'The next word begins right after this space.', 'start = i + 1; after the last word it points past the end and is never used.', 'Setting start only when a letter is read would need an extra flag.', 'Resetting the start of the next token.'),
      N(15, 'Cuts the longest word out of the text and returns it.', 'Only now is the winner known, so the text is copied once.', 'slice takes bestLen characters from bestStart.', 'substring(bestStart, bestStart + bestLen) is the same here.', 'Turning a remembered position back into text.'),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'Each of the n characters is read once; only four numbers are kept until the final slice (the returned word itself takes O(word length)).' },
  },
  teaching: {
    statement: 'A sentence is made of words of letters, separated by single spaces, with no space at either end. Return its longest word. If several words share the greatest length, return the one that comes first.',
    inputFormat: 's: one line of letters and single spaces, at least one character, no leading or trailing space.',
    outputFormat: 'One word from s: the longest word, the earliest one if lengths tie.',
    intuition: 'A word\'s length is known the moment it ends, at a space or at the end of the text. Keep the best length so far and replace it only when a strictly longer word ends; the first word of a tie is then kept for free.',
    bruteForce: 'Split into words and test each word against every other word: O(w²) comparisons plus O(n) for the split, and every word is stored.',
    optimal: 'One scan that closes a word at each space and at the end, remembering only the best start and length: O(n) time, O(1) extra memory.',
    edgeCases: ['A single character → that letter is the whole answer.', 'A single word → it is returned as is.', 'Several longest words of the same length → the first one wins.', 'The longest word is the last word → it must be closed at the end of the text, not only at spaces.', 'Up to 100,000 characters in the original → a quadratic method is too slow there.'],
    mistakes: ['Forgetting the last word, which has no space after it.', 'Using >= so a later word of equal length replaces the first one.', 'Reading s[i] at i === s.length before checking the end.'],
    hints: ['At which moments do you know a word\'s full length?', 'If two words are equally long, which update rule keeps the first?'],
    interview: 'Confirm the tie rule and how words are separated. split plus a loop is fine to say aloud; the single scan shows you can handle boundaries, especially the last word with no space after it.',
  },
  examples: [
    { name: 'Longest word in the middle', raw: { s: 'my turtle swims fast' }, why: 'turtle (6 letters) beats swims (5) and the shorter words around it.' },
    { name: 'Tie goes to the first', raw: { s: 'blue gold rain' }, why: 'All three words have four letters; the first, blue, is returned.' },
    { name: 'Single letter', raw: { s: 'Q' }, why: 'The smallest input: one word of one letter.' },
    { name: 'Longest word comes last', raw: { s: 'go to Kathmandu' }, why: 'The best word has no space after it, so only the end of the text closes it.' },
  ],
  generate(rand) {
    const letters = 'abcdefgKLMNxyz';
    const words: string[] = [];
    let len = -1;
    const target = randInt(rand, 1, MAX_LEN);
    while (len < target) {
      const w = Array.from({ length: randInt(rand, 1, 7) }, () => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('');
      if (len + 1 + w.length > MAX_LEN) break;
      words.push(w);
      len += 1 + w.length;
    }
    if (words.length === 0) words.push('a');
    return { s: words.join(' ') };
  },
});
