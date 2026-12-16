import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, page, problem, randInt, restCredit, solveNote } from '../kit.js';

interface In {
  readonly keyboard: string;
  readonly word: string;
}

const MAX_WORD = 12;
const ALPHABET = 'abcdefghijklmnopqrstuvwxyz';

const header = solveNote(
  'returns how far one finger travels to type word on a one-row keyboard, starting over the first key',
  'keyboard and word',
  'A plain function is enough: the answer is a single running total.',
  'Cost-of-movement questions: a print head, a robot arm or a cursor moving along one line.',
);

function keysPic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const keyHot: number[] = [];
  for (const name of ['pos', 'p', 'k']) {
    const x = v[name];
    if (typeof x === 'number' && x < 26) keyHot.push(x);
  }
  const at = typeof v['at'] === 'number' ? [v['at']] : [];
  const i = typeof v['i'] === 'number' && v['i'] < input.word.length ? [v['i']] : [];
  const typed = typeof v['i'] === 'number' ? Array.from({ length: Math.min(v['i'], input.word.length) }, (_, j) => j) : [];
  return textViz(
    [
      { label: 'keyboard', text: input.keyboard, hot: keyHot, done: at },
      { label: 'word', text: input.word, hot: i, done: typed },
    ],
    'keys by position (finger position shown as done)',
  );
}

export const singleRowKeyboard = problem<In, number>({
  id: 'single-row-keyboard',
  title: 'Single-Row Keyboard',
  source: restCredit(669, 'Single-Row Keyboard', [
    page('TakeUForward practice page: "Single-Row Keyboard"', 'https://takeuforward.org/practice/dsa/single-row-keyboard'),
    doocs(1165, 'Single-Row Keyboard'),
    leetcode('single-row-keyboard', 1165, 'Single-Row Keyboard'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0669'],
  fields: [
    { name: 'keyboard', label: 'Keyboard layout', hint: 'All 26 lowercase letters, each exactly once, in the order the keys sit on the row.' },
    { name: 'word', label: 'Word to type', hint: 'Lowercase letters a–z, 1 to 12 of them.' },
  ],
  limits: 'keyboard: the 26 lowercase letters in some order; word: 1–12 lowercase letters. (The original allows words up to 10,000 letters.)',
  parse(raw): Parsed<In> {
    const kb = (raw['keyboard'] ?? '').trim();
    if (kb.length === 0) return err('keyboard', 'Enter the keyboard layout: all 26 lowercase letters in some order.');
    if (!/^[a-z]+$/.test(kb)) return err('keyboard', 'The keyboard may contain only lowercase letters a–z, with no spaces.');
    if (kb.length !== 26) return err('keyboard', `The keyboard has ${S(kb.length)} keys; it needs exactly 26.`);
    const missing = [...ALPHABET].find((c) => !kb.includes(c));
    if (missing !== undefined) return err('keyboard', `The letter "${missing}" is missing, so some other letter appears twice.`);
    const w = (raw['word'] ?? '').trim();
    if (w.length === 0) return err('word', 'Enter a word of lowercase letters to type.');
    if (!/^[a-z]+$/.test(w)) return err('word', 'The word may contain only lowercase letters a–z.');
    if (w.length > MAX_WORD) return err('word', `${S(w.length)} letters is over the limit of ${S(MAX_WORD)}.`);
    return { ok: true, input: { keyboard: kb, word: w } };
  },
  oracle({ keyboard, word }) {
    const spots = [0, ...[...word].map((c) => keyboard.indexOf(c))];
    return spots.slice(1).reduce((sum, s, k) => sum + Math.abs(s - (spots[k] ?? 0)), 0);
  },
  format: (o) => S(o),
  pic: keysPic,
  brute: {
    name: 'Search the row for every letter',
    idea: 'For each letter of the word, walk along the keyboard from the left until that letter is found. Add the distance from the current finger position to it, then move the finger there. Each letter may cost a walk of 26 keys.',
    watch: ['at', 'total', 'i', 'pos'],
    listing: `function solve({ keyboard, word }) {
  let at = 0;
  let total = 0;
  for (let i = 0; i < word.length; i++) {
    let pos = 0;
    while (keyboard[pos] !== word[i]) {
      pos++;
    }
    total += Math.abs(pos - at);
    at = pos;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Puts the finger over key 0, the start of the row.', 'The problem says typing starts with the finger on the first key.', 'at holds the index of the key under the finger.', 'Starting at the first letter of the word would skip the first move.', 'Tracking a current position for a movement cost.'),
      N(3, 'Starts the travelled distance at 0.', 'Nothing has been typed yet.', 'total grows by each move\'s length.', 'Collecting the moves in an array and summing later uses more memory.', 'Keeping a running sum of costs.'),
      N(4, 'Takes the letters of the word one by one with i.', 'The letters must be typed in order; each is one move.', 'i runs from 0 to the last letter.', 'for…of over the word works too; the index helps the picture.', 'Processing a sequence in order.'),
      N(5, 'Starts the search for this letter at key 0.', 'Without an index, the only way to find a key is to look along the row.', 'pos is reset for every letter.', 'Searching outward from the finger would usually be shorter but is harder to get right.', 'The start of a linear search.'),
      N(6, 'Keeps going while the key at pos is not the letter wanted.', 'The search stops at the key that types word[i].', 'Compares one keyboard character with the word\'s letter.', 'keyboard.indexOf(word[i]) does the same walk inside the library.', 'A linear search that is sure to succeed.'),
      N(7, 'Moves the search one key to the right.', 'This key was not the letter wanted.', 'pos grows by one.', 'Every letter is on the keyboard, so pos never runs past 25.', 'Advancing a search pointer.'),
      N(9, 'Adds the distance from the finger to the found key.', 'Moving between keys costs the number of positions between them.', 'Math.abs makes a move to the left count as a positive distance.', 'Without abs, moves to the left would cancel moves to the right.', 'Summing distances along a line.'),
      N(10, 'Moves the finger to the key just typed.', 'The next move starts from here.', 'at takes the value of pos.', 'Forgetting this would measure every move from key 0.', 'Updating the current position.'),
      N(12, 'Returns the total distance travelled.', 'Every letter has been typed.', 'total holds the sum of all moves.', 'Returning the list of moves would answer a different question.', 'The end of a running sum.'),
    ],
    complexity: { time: 'O(26 · n)', space: 'O(1)', reason: 'Each of the n letters may walk all 26 keys to find its position; only a few counters are kept.' },
  },
  optimal: {
    name: 'Index every key once, then add the moves',
    idea: 'Build a table from each letter to its key position in one pass over the keyboard. Then each letter of the word costs a single lookup, and the answer is the sum of the jumps between consecutive positions.',
    watch: ['where', 'k', 'at', 'total', 'i', 'p'],
    listing: `function solve({ keyboard, word }) {
  const where = new Map();
  for (let k = 0; k < keyboard.length; k++) {
    where.set(keyboard[k], k);
  }
  let at = 0;
  let total = 0;
  for (let i = 0; i < word.length; i++) {
    const p = where.get(word[i]);
    total += Math.abs(p - at);
    at = p;
  }
  return total;
}`,
    notes: [
      header,
      N(2, 'Creates an empty map, where, from letter to key position.', 'Looking a letter up in a map is quicker than walking the row.', 'new Map() starts empty; letters become keys.', 'An array of 26 slots indexed by charCodeAt(0) - 97 works the same and is a little faster.', 'Building a reverse index of a sequence.'),
      N(3, 'Walks every key of the keyboard with k.', 'Each letter\'s position must be recorded once.', 'k runs from 0 to 25.', 'Indexing only the letters the word uses would need a search anyway.', 'One pass that builds a lookup table.'),
      N(4, 'Records that the letter keyboard[k] sits at position k.', 'This is the fact each later lookup needs.', 'Map.set stores the pair, replacing nothing since letters are unique.', 'An object literal keyed by letter would also work.', 'Filling a reverse index.'),
      N(6, 'Puts the finger over key 0.', 'Typing starts with the finger on the first key.', 'at holds the index of the key under the finger.', 'Starting at the first letter\'s key would skip the first move.', 'Tracking a current position for a movement cost.'),
      N(7, 'Starts the travelled distance at 0.', 'Nothing has been typed yet.', 'total grows by each move\'s length.', 'Summing an array of moves at the end uses more memory.', 'Keeping a running sum of costs.'),
      N(8, 'Takes the letters of the word one by one with i.', 'The letters must be typed in order; each is one move.', 'i runs from 0 to the last letter.', 'for…of over the word works too; the index helps the picture.', 'Processing a sequence in order.'),
      N(9, 'Looks up p, the key position of this letter.', 'The map answers in one step what the brute force searched for.', 'Map.get returns the stored index.', 'keyboard.indexOf would walk the row again.', 'Replacing a search with a lookup.'),
      N(10, 'Adds the distance from the finger to that key.', 'A move costs the number of positions between the keys.', 'Math.abs makes leftward moves count as positive distance.', 'Without abs, left and right moves would cancel out.', 'Summing distances along a line.'),
      N(11, 'Moves the finger to the key just typed.', 'The next move starts from here.', 'at takes the value of p.', 'Forgetting this would measure every move from key 0.', 'Updating the current position.'),
      N(13, 'Returns the total distance travelled.', 'Every letter has been typed.', 'total holds the sum of all moves.', 'Returning the moves themselves would answer a different question.', 'The end of a running sum.'),
    ],
    complexity: { time: 'O(n)', space: 'O(C)', reason: 'One pass over the C = 26 keys builds the map, then each of the n letters costs one lookup; the map holds C entries.' },
  },
  teaching: {
    statement: 'A keyboard has all 26 lowercase letters on a single row, in a given order. A finger starts over the first key (position 0). To type a letter, the finger moves to that letter\'s key, and the move costs the number of positions between the old and new key. Return the total cost of typing the given word.',
    inputFormat: 'keyboard: a string holding each lowercase letter exactly once. word: a string of lowercase letters to type.',
    outputFormat: 'One whole number: the total distance the finger travels while typing the word.',
    intuition: 'The cost only depends on where each letter sits on the row. Once you know every letter\'s position, the answer is the sum of the gaps between one position and the next, starting from 0.',
    bruteForce: 'For each letter, walk the keyboard from the left to find its key, then add the distance: O(26 · n) time, O(1) memory.',
    optimal: 'Map every letter to its position in one pass, then add |position - finger| for each letter of the word: O(n) time and O(C) memory for C = 26 letters.',
    edgeCases: ['The finger starts at position 0, so the first letter\'s cost is its own position.', 'Typing the same letter twice in a row costs 0 for the second press.', 'An alphabetical keyboard makes the positions equal to the letters\' alphabet places.', 'A one-letter word costs exactly that letter\'s position.'],
    mistakes: ['Forgetting the absolute value, so moves to the left subtract.', 'Starting the finger at the first letter of the word instead of key 0.', 'Not updating the finger position after each letter.'],
    hints: ['What single fact about each letter does the cost depend on?', 'Can you find every letter\'s position once, before typing anything?'],
    interview: 'State that the finger starts at index 0 and that cost is the absolute difference of positions. A 26-slot array is the natural index; mention it is O(1) space in practice because the alphabet size is fixed.',
  },
  examples: [
    { name: 'Shuffled keyboard', raw: { keyboard: 'qwertyuiopasdfghjklzxcvbnm', word: 'pizza' }, why: 'Moves go both left and right along the row, so the absolute value matters: 9 + 2 + 12 + 0 + 9 = 32.' },
    { name: 'Alphabetical keyboard', raw: { keyboard: 'abcdefghijklmnopqrstuvwxyz', word: 'zebra' }, why: 'Positions equal alphabet places: 25 + 21 + 3 + 16 + 17 = 82.' },
    { name: 'One letter on the first key', raw: { keyboard: 'mnbvcxzlkjhgfdsapoiuytrewq', word: 'm' }, why: 'The smallest input: the letter is under the finger already, so the cost is 0.' },
    { name: 'Repeated letters', raw: { keyboard: 'zyxwvutsrqponmlkjihgfedcba', word: 'ooppoo' }, why: 'Pressing the same key again costs nothing; only the switches between o and p add distance.' },
  ],
  generate(rand) {
    const keys = [...ALPHABET];
    if (rand() < 0.8) {
      for (let k = keys.length - 1; k > 0; k--) {
        const j = randInt(rand, 0, k);
        const t = keys[k] ?? 'a';
        keys[k] = keys[j] ?? 'a';
        keys[j] = t;
      }
    }
    const n = randInt(rand, 1, MAX_WORD);
    const pool = rand() < 0.5 ? 'abcde' : ALPHABET;
    let word = '';
    for (let k = 0; k < n; k++) word += pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
    return { keyboard: keys.join(''), word };
  },
});
