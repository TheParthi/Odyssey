import type { Parsed, Viz } from '../../../types.js';
import { randWord, wordList } from '../../basics/kit.js';
import { N, S, doocs, gridViz, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly sentence: string[];
  readonly rows: number;
  readonly cols: number;
}

const MAX_WORDS = 5;
const MAX_WORD = 6;
const MAX_ROWS = 10;
const MAX_COLS = 16;

const header = solveNote(
  'returns how many complete copies of the sentence fit on a screen of rows × cols characters',
  'sentence, rows and cols',
  'A plain function is enough: a word list and two sizes in, one count out.',
  'Text layout: word wrapping on a fixed-width screen, repeated many times.',
);

function draw(v: Vars, input: In): Viz {
  const w = typeof v['w'] === 'number' ? v['w'] : -1;
  const at = typeof v['i'] === 'number' ? v['i'] : -1;
  const cells: string[][] = [input.sentence.map((x) => x)];
  const rowLabels = ['word'];
  if (Array.isArray(v['next']) && Array.isArray(v['times'])) {
    cells.push((v['next'] as number[]).map((x) => S(x)));
    cells.push((v['times'] as number[]).map((x) => S(x)));
    rowLabels.push('next row starts at', 'sentences finished');
  }
  const tones = cells.map((row, r) => row.map((_, c) => (r === 0 && c === w ? ('on' as const) : r > 0 && c === at ? ('done' as const) : ('plain' as const))));
  return gridViz(cells, {
    rowLabels,
    colLabels: input.sentence.map((_, c) => S(c)),
    tones,
    current: w >= 0 && w < input.sentence.length ? [0, w] : null,
    depsLabel: `the word being placed; each row holds ${S(input.cols)} characters`,
  });
}

export const sentenceScreenFitting = problem<In, number>({
  id: 'sentence-screen-fitting',
  title: 'Sentence Screen Fitting',
  source: restCredit(673, 'Sentence Screen Fitting', [
    page('TakeUForward practice page: "Sentence Screen Fitting"', 'https://takeuforward.org/practice/dsa/sentence-screen-fitting'),
    doocs(418, 'Sentence Screen Fitting'),
    leetcode('sentence-screen-fitting', 418, 'Sentence Screen Fitting'),
  ]),
  family: 'dp',
  catalogueIds: ['t0673'],
  fields: [
    { name: 'sentence', label: 'Sentence words', hint: `1 to ${S(MAX_WORDS)} words of lowercase letters (each 1 to ${S(MAX_WORD)} letters), separated by spaces or commas.` },
    { name: 'rows', label: 'Rows', hint: `A whole number from 1 to ${S(MAX_ROWS)}: the screen height.` },
    { name: 'cols', label: 'Columns', hint: `A whole number from 1 to ${S(MAX_COLS)}: the screen width in characters.` },
  ],
  limits: `1–${S(MAX_WORDS)} words of 1–${S(MAX_WORD)} letters; rows 1–${S(MAX_ROWS)}; cols 1–${S(MAX_COLS)}. (The original allows 100 words of up to 10 letters and screens up to 20,000 × 20,000; these keep each placed word visible.)`,
  parse(raw): Parsed<In> {
    const s = wordList(raw['sentence'], 'sentence', { min: 1, max: MAX_WORDS, maxLen: MAX_WORD });
    if (!s.ok) return s;
    const r = intValue(raw['rows'], 'rows', 1, MAX_ROWS);
    if (!r.ok) return r;
    const c = intValue(raw['cols'], 'cols', 1, MAX_COLS);
    if (!c.ok) return c;
    return { ok: true, input: { sentence: s.input, rows: r.input, cols: c.input } };
  },
  oracle({ sentence, rows, cols }) {
    const text = sentence.join(' ') + ' ';
    const L = text.length;
    let pos = 0;
    for (let r = 0; r < rows; r++) {
      pos += cols;
      if (text[pos % L] === ' ') pos++;
      else while (pos > 0 && text[(pos - 1) % L] !== ' ') pos--;
    }
    return Math.floor(pos / L);
  },
  format: (o) => S(o),
  pic: draw,
  brute: {
    name: 'Type the words row by row',
    idea: 'Fill the screen as a person would: on each row, keep placing the next word while it still fits (counting one space after each word), and wrap to the next row when it does not. Every time the last word is placed, one more copy of the sentence is done. The work grows with rows × words per row.',
    watch: ['r', 'used', 'w', 'count'],
    listing: `function solve({ sentence, rows, cols }) {
  let count = 0;
  let w = 0;
  let r, used;
  for (r = 0; r < rows; r++) {
    used = 0;
    while (used + sentence[w].length <= cols) {
      used += sentence[w].length + 1;
      w++;
      if (w === sentence.length) {
        w = 0;
        count++;
      }
    }
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Starts the number of finished sentences at 0.', 'A copy counts only once its last word is on the screen.', 'A counter that starts at zero.', 'Counting placed words and dividing at the end gives the same number.', 'Counting completed cycles.'),
      N(3, 'Points w at the first word of the sentence.', 'Words are always placed in sentence order, wrapping back to the start.', 'w is an index into sentence.', 'Keeping the word itself instead of its index loses the wrap-around.', 'A cursor that cycles through a list.'),
      N(4, 'Declares the row counter and the row\'s used width.', 'Declaring them once keeps the variables panel steady.', 'let with no starting values; the loops set them.', 'Declaring them in the loops is more usual but costs the tracer more.', 'Loop variables declared before the loop.'),
      N(5, 'Goes through the screen one row at a time.', 'A word never spans two rows, so rows are filled separately.', 'r runs from 0 to rows - 1.', 'Simulating character by character is even slower.', 'Simulating a layout line by line.'),
      N(6, 'Starts the new row empty.', 'Each row has the full width available.', 'used counts characters taken, including one space after each word.', 'Counting the space before each word needs a special case for the first word.', 'Resetting per-line state.'),
      N(7, 'Keeps placing while the next word fits in what is left of the row.', 'A word that does not fit wraps to the next row.', 'used + length of word w must be at most cols; the trailing space may hang off the edge.', 'Checking used + length + 1 would wrongly reject a word that ends exactly at the edge.', 'Greedy filling of a line.'),
      N(8, 'Places word w and the space after it.', 'The next word on this row starts after that space.', 'used grows by the word length plus 1.', 'Leaving out the space would glue words together.', 'Advancing a cursor across a line.'),
      N(9, 'Moves on to the next word of the sentence.', 'The words keep their order.', 'w grows by one, to the next index.', 'Using w % n later instead of wrapping now also works.', 'Advancing a cyclic cursor.'),
      N(10, 'Checks whether that was the last word of the sentence.', 'Then a whole copy is on screen and the next word is the first again.', 'Compares w with the number of words.', 'Using the remainder w % n === 0 does the same check.', 'Detecting the end of a cycle.'),
      N(11, 'Wraps back to the first word.', 'The next copy of the sentence starts here.', 'w is set back to index 0.', 'w = w % sentence.length gives 0 as well.', 'Restarting a cyclic cursor.'),
      N(12, 'Counts one more complete sentence.', 'All its words are now on the screen.', 'count grows by 1.', 'Counting words placed and dividing by n at the end is equivalent.', 'Counting completed cycles.'),
      N(16, 'Returns the number of complete sentences.', 'Every row has been filled.', 'count; a sentence cut off at the bottom is not counted.', 'Rounding up would count a partial copy.', 'The end of a simulation.'),
    ],
    complexity: { time: 'O(rows · cols)', space: 'O(1)', reason: 'Each row may place up to about cols / 2 words, and every row is simulated word by word; only a few counters are kept.' },
  },
  optimal: {
    name: 'One row per starting word, then jump row to row',
    idea: 'What happens on a row depends only on which word starts it. So for each of the n words, simulate one row once: where the next row starts (next[i]) and how many sentences end on that row (times[i]). Then walk the rows with two table lookups each.',
    watch: ['i', 'w', 'used', 'done', 'next', 'times', 'r', 'count'],
    listing: `function solve({ sentence, rows, cols }) {
  const n = sentence.length;
  const next = new Array(n).fill(0);
  const times = new Array(n).fill(0);
  let i, w, used, done, r;
  for (i = 0; i < n; i++) {
    w = i;
    used = 0;
    done = 0;
    while (used + sentence[w].length <= cols) {
      used += sentence[w].length + 1;
      w++;
      if (w === n) {
        w = 0;
        done++;
      }
    }
    next[i] = w;
    times[i] = done;
  }
  let count = 0;
  w = 0;
  for (r = 0; r < rows; r++) {
    count += times[w];
    w = next[w];
  }
  return count;
}`,
    notes: [
      header,
      N(2, 'Stores the number of words in n.', 'The table has one entry per possible starting word.', 'sentence.length, read once.', 'Writing sentence.length everywhere is longer.', 'Naming the size of a lookup table.'),
      N(3, 'Makes next: for each starting word, the word that starts the following row.', 'Knowing it turns a whole row into one jump.', 'An array of n zeros, filled below.', 'A Map from word index works too; an array is enough.', 'Precomputing a transition table.'),
      N(4, 'Makes times: for each starting word, how many sentences finish on that row.', 'A wide row can finish the sentence more than once.', 'An array of n zeros, filled below.', 'Recounting per row is what the plain simulation does.', 'Precomputing a per-state gain.'),
      N(5, 'Declares every loop variable once.', 'Many names are watched, so declaring them up front keeps tracing cheap.', 'let with no starting values; the loops set them.', 'Declaring them inside each loop is more usual.', 'Loop variables declared before their loops.'),
      N(6, 'Tries each word as the first word of a row.', 'Every row of the real screen starts with one of these n words.', 'i runs from 0 to n - 1.', 'Filling the table lazily, only for starts that occur, saves work on short screens.', 'Building a table over all states.'),
      N(7, 'Starts placing at word i.', 'This row is assumed to begin with word i.', 'Sets the cursor w to i.', 'A separate cursor keeps i untouched for the table write.', 'Starting a one-row simulation.'),
      N(8, 'Starts the row empty.', 'The full width is available.', 'used counts letters plus one space per word.', 'Counting spaces before words needs a first-word special case.', 'Resetting per-line state.'),
      N(9, 'Starts this row\'s finished-sentence count at 0.', 'It becomes times[i].', 'A counter that starts at zero.', 'Writing times[i]++ directly in the loop also works.', 'Counting cycles within one line.'),
      N(10, 'Keeps placing while word w fits in the rest of the row.', 'A word that does not fit starts the next row.', 'used + length of word w must be at most cols.', 'Adding 1 for a space here would reject a word that ends exactly at the edge.', 'Greedy filling of a line.'),
      N(11, 'Places word w and one space after it.', 'The next word starts after that space.', 'used grows by the word length plus 1.', 'Without the space words would touch.', 'Advancing across a line.'),
      N(12, 'Moves to the next word.', 'Words keep their order.', 'w grows by one, to the next index.', 'A modulo later instead of a wrap now is equivalent.', 'Advancing a cyclic cursor.'),
      N(13, 'Checks whether the sentence just ended.', 'Then one copy finished on this row.', 'Compares w with n.', 'w % n === 0 is the same test here.', 'Detecting the end of a cycle.'),
      N(14, 'Wraps to the first word.', 'The next copy starts here.', 'w is set back to index 0.', 'w %= n does the same.', 'Restarting a cyclic cursor.'),
      N(15, 'Counts one finished sentence on this row.', 'It goes into times[i].', 'done grows by 1.', 'Counting placed words and dividing later is equivalent.', 'Counting completed cycles.'),
      N(18, 'Records where the next row starts after a row that began with word i.', 'This is the jump used on every real row.', 'Writes w into next[i].', 'Storing the used width would not help the next row.', 'Filling a transition table.'),
      N(19, 'Records how many sentences end on such a row.', 'It is added to the answer each time such a row occurs.', 'times[i] = done.', 'Storing cumulative counts would need more bookkeeping.', 'Filling a gain table.'),
      N(21, 'Starts the answer at 0.', 'Sentences are added row by row.', 'A counter that starts at zero.', 'Summing a list of per-row counts later is equivalent.', 'Accumulating along a walk.'),
      N(22, 'The first row starts with the first word.', 'The screen starts at the top-left with word 0.', 'Sets the cursor w to index 0.', 'Starting elsewhere answers a different question.', 'Starting a walk through a transition table.'),
      N(23, 'Goes down the screen one row at a time.', 'Each row is now a constant-time table jump.', 'r runs from 0 to rows - 1.', 'Detecting the cycle in next and jumping many rows at once is faster for huge screens.', 'Walking a precomputed transition table.'),
      N(24, 'Adds the sentences that finish on this row.', 'They are known from the row\'s starting word.', 'count += times[w].', 'Re-simulating the row gives the same number slowly.', 'Using a precomputed gain.'),
      N(25, 'Jumps to the word that starts the next row.', 'That is all the next row depends on.', 'Reads next[w] and moves w there.', 'Advancing word by word is the plain simulation.', 'Following a transition table.'),
      N(27, 'Returns the number of complete sentences.', 'Every row has been accounted for.', 'count; partial copies at the bottom are not counted.', 'Rounding up would count a partial copy.', 'Reading off an accumulated total.'),
    ],
    complexity: { time: 'O(n · cols + rows)', space: 'O(n)', reason: 'Building the table simulates one row (at most about cols / 2 words) for each of the n starting words; then each row is two lookups. The two tables have n entries each.' },
  },
  teaching: {
    statement: 'A screen has rows lines, each cols characters wide. You type a sentence (a list of words) on it again and again, in order, from the top-left. A word cannot be split across two lines, and words on the same line are separated by exactly one space. If the next word does not fit on the current line it goes to the start of the next line. Count how many complete copies of the sentence end up on the screen.',
    inputFormat: 'sentence: the words, lowercase letters only. rows: the number of lines. cols: the number of characters per line.',
    outputFormat: 'One whole number: how many times the whole sentence fits on the screen.',
    intuition: 'A row\'s contents depend only on the word it starts with. There are just n possible starting words, so work each one out once and reuse it for every row that starts with it.',
    bruteForce: 'Simulate the typing word by word, row by row: O(rows · cols) time.',
    optimal: 'For each starting word, simulate one row to get the next row\'s first word and the sentences finished; then walk the rows with table lookups: O(n · cols + rows) time, O(n) memory.',
    edgeCases: ['A single one-letter word: each row holds (cols + 1) / 2 copies, rounded down.', 'A word longer than cols: nothing ever fits, the answer is 0.', 'A word that ends exactly at the right edge still fits; its space is not needed.', 'One row only.'],
    mistakes: ['Requiring room for a space after the last word of a row.', 'Counting a sentence that is only partly on the screen.', 'Looping forever when a word is longer than the row (the row loop must still move on).'],
    hints: ['If two rows start with the same word, what can you say about what they contain?', 'How many different ways can a row start?'],
    interview: 'Start with the simulation, then observe a row is determined by its first word and memoise per starting word. Mention the concatenated-string pointer trick (join with spaces, jump cols at a time, back up to a space) as another O(rows · word length) solution.',
  },
  examples: [
    { name: 'Three words on a narrow screen', raw: { sentence: 'sun is up', rows: '5', cols: '7' }, why: 'Rows start with different words, so the table is used for several starts: 3 copies fit.' },
    { name: 'A single short word', raw: { sentence: 'a', rows: '2', cols: '5' }, why: 'Edge case: one one-letter word, three per row, each a whole sentence: 6.' },
    { name: 'A word that never fits', raw: { sentence: 'hi, banana', rows: '3', cols: '4' }, why: '"banana" is wider than the screen, so no sentence is ever finished: 0.' },
    { name: 'Exact fit at the edge', raw: { sentence: 'go, fast', rows: '4', cols: '7' }, why: '"go fast" is exactly 7 wide, so each row holds one whole sentence with no spare space: 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_WORDS);
    const words = Array.from({ length: n }, () => randWord(rand, randInt(rand, 1, MAX_WORD)));
    return { sentence: words.join(' '), rows: S(randInt(rand, 1, MAX_ROWS)), cols: S(randInt(rand, 1, MAX_COLS)) };
  },
});
