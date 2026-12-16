import type { LineNote, Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, gridViz, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

type Answer = string | boolean;

interface In {
  readonly compressed: string;
  readonly ops: string[];
}

const MAX_TEXT = 12;
const MAX_COUNT = 12;
const MAX_OPS = 10;
const LETTERS = 'abXYk';

const header = solveNote(
  'builds one StringIterator over the compressed text, makes each next / hasNext call in order and returns the answers',
  'compressed, the encoded text, and ops, the list of calls',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where an object hands out a long sequence one item at a time without storing all of it.',
);

function parseInput(raw: Readonly<Record<string, string>>): Parsed<In> {
  const text = (raw['compressed'] ?? '').trim();
  if (text.length === 0) return err('compressed', 'Enter the compressed text, such as x2Y1k3: each letter followed by how many times it repeats.');
  if (text.length > MAX_TEXT) return err('compressed', `${S(text.length)} characters is over the limit of ${S(MAX_TEXT)}.`);
  if (!/^([A-Za-z][1-9][0-9]*)+$/.test(text)) return err('compressed', 'compressed must be letters, each followed by a count from 1 up with no leading zero (for example a3B12).');
  for (const m of text.matchAll(/[A-Za-z]([0-9]+)/g)) {
    if (Number(m[1]) > MAX_COUNT) return err('compressed', `A count of ${m[1] ?? ''} is over the limit of ${S(MAX_COUNT)}.`);
  }
  const ops = (raw['ops'] ?? '').split(/[\s,;]+/).filter((p) => p.length > 0);
  if (ops.length === 0) return err('ops', 'Enter at least one call: next or hasNext, separated by commas or spaces.');
  if (ops.length > MAX_OPS) return err('ops', `${S(ops.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  for (const op of ops) {
    if (op !== 'next' && op !== 'hasNext') return err('ops', `"${op}" is not a call; use next or hasNext.`);
  }
  return { ok: true, input: { compressed: text, ops } };
}

/** The fields of the iterator, read from inside the class (this.x) or from solve (it.x). */
function field(v: Vars, name: string): unknown {
  const own = v[`this.${name}`];
  if (own !== undefined) return own;
  const it = v['it'];
  return it !== null && typeof it === 'object' ? (it as Record<string, unknown>)[name] : undefined;
}

/** While the text is being read: the compressed text with the cell under i lit. */
function readingPic(v: Vars, input: In): Viz {
  const i = typeof v['i'] === 'number' && v['i'] < input.compressed.length ? [v['i']] : [];
  return textViz([{ label: 'compressed', text: input.compressed, hot: i }], 'the character the reader is on is lit');
}

/** Brute force: the fully expanded text with the next character to hand out lit. */
function expandedPic(v: Vars, input: In): Viz {
  const chars = field(v, 'chars');
  const pos = field(v, 'pos');
  if (typeof v['i'] === 'number' || !Array.isArray(chars)) return readingPic(v, input);
  const text = (chars as string[]).join('');
  const p = typeof pos === 'number' ? pos : 0;
  const done = Array.from({ length: Math.min(p, text.length) }, (_, k) => k);
  return textViz(
    [
      { label: 'compressed', text: input.compressed },
      { label: 'expanded', text, hot: p < text.length ? [p] : [], done },
    ],
    'the next character to hand out is lit; handed-out ones are settled',
  );
}

/** Optimal: one column per group (letter and copies left), the current group lit. */
function groupsPic(v: Vars, input: In): Viz {
  const letters = field(v, 'letters');
  const counts = field(v, 'counts');
  const g = field(v, 'g');
  if (typeof v['i'] === 'number' || !Array.isArray(letters) || !Array.isArray(counts)) return readingPic(v, input);
  const gi = typeof g === 'number' ? g : 0;
  const ls = (letters as string[]).map(S);
  const cs = (counts as number[]).map(S);
  const tone = (k: number): 'on' | 'done' | 'plain' => (k === gi ? 'on' : k < gi ? 'done' : 'plain');
  return gridViz([ls, cs], {
    rowLabels: ['letter', 'copies left'],
    colLabels: ls.map((_, k) => `group ${S(k)}`),
    tones: [ls.map((_, k) => tone(k)), cs.map((_, k) => tone(k))],
    current: gi < ls.length ? [1, gi] : null,
    depsLabel: 'the group handing out the next character is lit; used-up groups are settled',
  });
}

const DRIVER_NOTES = [
  header,
  N(2, 'Creates the iterator object it from the compressed text.', 'Every call must reach the same object, which remembers how far it has got.', 'new runs the constructor once, which reads the text.', 'A plain function with outside variables would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
  N(3, 'Starts the empty list out for the answers.', 'The judge checks one answer per call.', 'Each pass of the loop pushes one answer.', 'Printing the answers one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
  N(4, 'Takes the next call name, op.', 'Calls must be made in the order given, since each next changes the state.', 'for…of walks the list of call names.', 'An index loop works the same way but reads worse.', 'Replaying a script of method calls.'),
  N(5, 'Checks whether this call is next.', 'The two calls do different things and return different kinds of answers.', 'Compares the call name with the text next.', 'A lookup table from name to method would scale to more calls.', 'Dispatching on an operation name.'),
  N(6, 'Calls next and saves the character it returns.', 'next hands out one character, or a space when nothing is left.', 'The returned character is pushed onto out.', 'Calling next without saving the result would lose the answer.', 'Running one method call per operation.'),
  N(8, 'Calls hasNext and saves the true/false it returns.', 'hasNext only asks whether characters remain; it changes nothing.', 'The returned boolean is pushed onto out.', 'Answering from outside the object would break its encapsulation.', 'Running one method call per operation.'),
  N(11, 'Returns the answers, one per call.', 'All calls have been made in order.', 'out holds a character or a boolean for each call.', 'Returning only the characters would drop the hasNext answers.', 'The end of a replayed sequence of calls.'),
];

const readNotes = (start: number): LineNote[] => [
  N(start, 'Starts the reading index i at 0.', 'The text is read once from left to right.', 'i always points at the next character not yet read.', 'A regular expression could split the text in one call but hides the parsing.', 'Hand-written parsing of a simple format.'),
  N(start + 1, 'Keeps reading while characters remain.', 'Each pass reads one letter and its count.', 'The condition compares i with the text length.', 'A for loop would hide that i moves by different amounts per pass.', 'The outer loop of a tokenizer.'),
  N(start + 2, 'Reads the letter at i into ch.', 'Every group starts with exactly one letter.', 'A plain index read.', 'Checking that it is a letter is not needed: the input format guarantees it.', 'Reading the head of a token.'),
  N(start + 3, 'Moves i past the letter.', 'The count digits start right after it.', 'i grows by one, to the next index.', 'Reading text[i++] in the line above would do both at once but hide the move.', 'Advancing a reader.'),
  N(start + 4, 'Starts the count for this letter at 0.', 'The count is built digit by digit, so it starts empty.', 'count belongs to this pass only.', 'parseInt on a slice would also work once the digits are found.', 'Accumulating a number from digits.'),
  N(start + 5, 'Keeps reading while the character at i is a digit.', 'A count can have several digits, like 12.', 'The text is checked first so text[i] is never read past the end.', 'A regular expression test per character works too but is heavier.', 'Reading a multi-digit number.'),
  N(start + 6, 'Adds the digit to the count.', 'Each new digit shifts the earlier ones one place left.', 'count * 10 plus the digit\'s value, from Number(text[i]).', 'Number of the whole digit run at once needs the run\'s end first.', 'Building a number from its decimal digits.'),
  N(start + 7, 'Moves i past the digit.', 'The next character may be another digit or the next letter.', 'i grows by one, to the next index.', 'Forgetting this would loop forever on the same digit.', 'Advancing a reader.'),
];

const DRIVER = `function solve({ compressed, ops }) {
  const it = new StringIterator(compressed);
  const out = [];
  for (const op of ops) {
    if (op === 'next') {
      out.push(it.next());
    } else {
      out.push(it.hasNext());
    }
  }
  return out;
}`;

export const designCompressedStringIterator = problem<In, Answer[]>({
  id: 'design-compressed-string-iterator',
  title: 'Design Compressed String Iterator',
  source: restCredit(550, 'Design Compressed String Iterator', [
    tufPage('design-compressed-string-iterator', 'Design Compressed String Iterator'),
    doocs(604, 'Design Compressed String Iterator'),
    leetcode('design-compressed-string-iterator', 604, 'Design Compressed String Iterator'),
  ]),
  family: 'string',
  catalogueIds: ['t0550'],
  fields: [
    { name: 'compressed', label: 'Compressed text', hint: `Letters, each followed by its repeat count (1 to ${S(MAX_COUNT)}), for example x2Y1k3. Up to ${S(MAX_TEXT)} characters.` },
    { name: 'ops', label: 'Calls', hint: `next or hasNext, separated by commas or spaces. 1 to ${S(MAX_OPS)} calls.` },
  ],
  limits: `Compressed text of 2–${S(MAX_TEXT)} characters with counts 1–${S(MAX_COUNT)}; 1–${S(MAX_OPS)} calls. (The original allows 1000 characters, counts up to 10⁹ and 100 calls.)`,
  parse: parseInput,
  oracle({ compressed, ops }) {
    const expanded = [...compressed.matchAll(/([A-Za-z])([0-9]+)/g)].map((m) => (m[1] ?? '').repeat(Number(m[2]))).join('');
    let at = 0;
    return ops.map((op): Answer => {
      if (op === 'hasNext') return at < expanded.length;
      const c = expanded[at];
      if (c === undefined) return ' ';
      at++;
      return c;
    });
  },
  format: (o) => o.map((x) => (typeof x === 'boolean' ? S(x) : `'${x}'`)).join(', '),
  pic: groupsPic,
  brute: {
    name: 'Expand the whole text up front',
    idea: 'Write every repeated letter out into one long array when the iterator is built, then hand the array out one cell at a time with a position pointer. Each call is O(1), but the array is as long as the decoded text, which can be billions of characters.',
    watch: ['op', 'out', 'it', 'i', 'ch', 'count', 'r', 'this.chars', 'this.pos'],
    pic: expandedPic,
    listing: `${DRIVER}
class StringIterator {
  constructor(text) {
    this.chars = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      i++;
      let count = 0;
      while (i < text.length && text[i] >= '0' && text[i] <= '9') {
        count = count * 10 + Number(text[i]);
        i++;
      }
      for (let r = 0; r < count; r++) {
        this.chars.push(ch);
      }
    }
    this.pos = 0;
  }
  next() {
    if (this.pos >= this.chars.length) {
      return ' ';
    }
    const ch = this.chars[this.pos];
    this.pos++;
    return ch;
  }
  hasNext() {
    return this.pos < this.chars.length;
  }
}`,
    notes: [
      ...DRIVER_NOTES,
      N(13, 'Declares the StringIterator class.', 'The problem asks for an object that remembers its place between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A generator function would also hand out characters lazily in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs once when the iterator is created, with the compressed text.', 'All the reading happens here, before any call.', 'text is the compressed string, such as x2Y1k3.', 'Reading the text lazily inside next is the other design (the optimal one keeps groups instead).', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.chars as an empty array for the expanded text.', 'Every repeated letter will be written out here.', 'One array cell per decoded character.', 'A string built with += would work too but grows by copying.', 'Materialising a sequence in full.'),
      ...readNotes(16),
      N(25, 'Repeats count times, once per copy of the letter.', 'The expanded text must contain the letter as many times as its count says.', 'r counts from 0 up to count - 1.', 'ch.repeat(count) builds the copies in one call.', 'Expanding a run-length group.'),
      N(26, 'Writes one copy of the letter into this.chars.', 'The array must hold the decoded text in order.', 'push appends at the end.', 'This is the line that costs memory for huge counts.', 'Writing out a decoded character.'),
      N(29, 'Starts this.pos at 0, the next cell to hand out.', 'Nothing has been handed out yet.', 'pos moves right by one per next call.', 'Removing cells from the front with shift would cost O(n) per call.', 'A read cursor over a buffer.'),
      N(31, 'Defines next(), which hands out the next character.', 'This is the call that moves the iterator forward.', 'It returns one character, or a space when the text is used up.', 'Throwing an error when empty is common elsewhere, but this problem wants a space.', 'The advancing method of an iterator.'),
      N(32, 'Checks whether every character has been handed out.', 'With nothing left, next must return a space instead of a letter.', 'pos at or past the array length means no cell is left.', 'Calling this.hasNext() here would add a nested call to the trace.', 'Guarding an iterator against running past its end.'),
      N(33, 'Returns a space: nothing is left.', 'The problem defines a space as the answer for an exhausted iterator.', 'The state is not changed.', 'Returning null would be clearer in real code but breaks the agreed answer.', 'The empty answer of an iterator.'),
      N(35, 'Reads the character at pos into ch.', 'This is the character to hand out now.', 'A plain index read of the expanded array.', 'Reading after moving pos would skip a character.', 'Reading at a cursor.'),
      N(36, 'Moves pos to the next cell.', 'The next call must hand out the following character.', 'pos grows by one.', 'Forgetting this would hand out the same character forever.', 'Advancing a read cursor.'),
      N(37, 'Returns the character ch.', 'The caller receives one decoded character per next call.', 'ch was read before pos moved.', 'Returning this.chars[this.pos - 1] says the same less plainly.', 'The answer of an iterator step.'),
      N(39, 'Defines hasNext(), which asks whether characters remain.', 'Callers check it before calling next.', 'It returns a boolean and changes nothing.', 'Peeking at the next character would answer a slightly different question.', 'The query method of an iterator.'),
      N(40, 'Returns whether pos is still inside the expanded text.', 'Any cell left means another character can be handed out.', 'Compares pos with the array length.', 'Keeping a separate "remaining" counter would also work.', 'Answering "is there more?" from a cursor.'),
    ],
    complexity: { time: 'O(L) to build, O(1) per call', space: 'O(L)', reason: 'L is the length of the decoded text, the sum of all counts; the constructor writes every decoded character, and the array keeps them all.' },
  },
  optimal: {
    name: 'Keep the groups and count each one down',
    idea: 'Read the text once into a list of groups: each letter with how many copies are left. next hands out the current group\'s letter and lowers its count; when the count reaches 0, it moves to the next group. Memory grows with the compressed text, not with the decoded one.',
    watch: ['op', 'out', 'it', 'i', 'ch', 'count', 'this.letters', 'this.counts', 'this.g'],
    listing: `${DRIVER}
class StringIterator {
  constructor(text) {
    this.letters = [];
    this.counts = [];
    let i = 0;
    while (i < text.length) {
      const ch = text[i];
      i++;
      let count = 0;
      while (i < text.length && text[i] >= '0' && text[i] <= '9') {
        count = count * 10 + Number(text[i]);
        i++;
      }
      this.letters.push(ch);
      this.counts.push(count);
    }
    this.g = 0;
  }
  next() {
    if (this.g >= this.letters.length) {
      return ' ';
    }
    const ch = this.letters[this.g];
    this.counts[this.g]--;
    if (this.counts[this.g] === 0) {
      this.g++;
    }
    return ch;
  }
  hasNext() {
    return this.g < this.letters.length;
  }
}`,
    notes: [
      ...DRIVER_NOTES,
      N(13, 'Declares the StringIterator class.', 'The problem asks for an object that remembers its place between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A generator function would also hand out characters lazily in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(14, 'Runs once when the iterator is created, with the compressed text.', 'The text is read into groups here, before any call.', 'text is the compressed string, such as x2Y1k3.', 'Re-reading the text inside next would also work but repeats the digit parsing.', 'Setting up an object\'s state once.'),
      N(15, 'Starts this.letters, the letter of each group.', 'One entry per group is enough; the copies are never written out.', 'letters[k] is the letter of group k.', 'An array of [letter, count] pairs would hold the same data in one list.', 'Storing a run-length encoding as parallel arrays.'),
      N(16, 'Starts this.counts, the copies left in each group.', 'next counts these down instead of storing every copy.', 'counts[k] belongs to letters[k].', 'Storing the original counts plus a separate "used" number also works.', 'Storing a run-length encoding as parallel arrays.'),
      ...readNotes(17),
      N(26, 'Stores the group\'s letter.', 'Each pass of the outer loop has read one full group.', 'push appends it after the earlier groups.', 'Writing count copies here is the brute force this version avoids.', 'Recording a parsed token.'),
      N(27, 'Stores the group\'s count.', 'The count says how many times next may hand out this letter.', 'push keeps counts aligned with letters.', 'A count of 0 cannot occur: the input format starts counts at 1.', 'Recording a parsed token.'),
      N(29, 'Starts this.g at 0, the group handing out characters.', 'Nothing has been handed out yet, so the first group is current.', 'g moves right when a group runs out.', 'Removing finished groups from the front with shift costs more.', 'A cursor over a list of groups.'),
      N(31, 'Defines next(), which hands out the next character.', 'This is the call that moves the iterator forward.', 'It returns one character, or a space when the text is used up.', 'Throwing an error when empty is common elsewhere, but this problem wants a space.', 'The advancing method of an iterator.'),
      N(32, 'Checks whether every group is used up.', 'With nothing left, next must return a space.', 'g past the last group means no characters remain, since used-up groups are skipped at once.', 'Calling this.hasNext() here would add a nested call to the trace.', 'Guarding an iterator against running past its end.'),
      N(33, 'Returns a space: nothing is left.', 'The problem defines a space as the answer for an exhausted iterator.', 'The state is not changed.', 'Returning null would be clearer in real code but breaks the agreed answer.', 'The empty answer of an iterator.'),
      N(35, 'Reads the current group\'s letter into ch.', 'This is the character to hand out now.', 'letters[g] is the group in use.', 'Reading after moving g could hand out the wrong letter.', 'Reading at a cursor.'),
      N(36, 'Uses up one copy of the current group.', 'One fewer copy of this letter is left to hand out.', 'The group\'s count drops by one.', 'Keeping a separate "used" counter and comparing would also work.', 'Consuming one unit of a run.'),
      N(37, 'Checks whether the current group has run out.', 'A group with no copies left must not be used again.', 'Compares its count with 0.', 'Skipping empty groups lazily in the next call also works but makes hasNext harder.', 'Moving on when a run is exhausted.'),
      N(38, 'Moves g to the next group.', 'The next call must start handing out the following letter.', 'g grows by one, to the next group.', 'Moving here keeps the rule "g always points at a group with copies left".', 'Advancing a cursor over groups.'),
      N(40, 'Returns the character ch.', 'The caller receives one decoded character per next call.', 'ch was read before the count dropped.', 'Returning letters[g] after the move would be wrong when the group just ran out.', 'The answer of an iterator step.'),
      N(42, 'Defines hasNext(), which asks whether characters remain.', 'Callers check it before calling next.', 'It returns a boolean and changes nothing.', 'Peeking at the next character would answer a slightly different question.', 'The query method of an iterator.'),
      N(43, 'Returns whether some group still has copies.', 'Used-up groups are always skipped at once, so g inside the list means a copy is left.', 'Compares g with the number of groups.', 'Summing the remaining counts would be correct but O(groups) per call.', 'Answering "is there more?" from a cursor.'),
    ],
    complexity: { time: 'O(n) to build, O(1) per call', space: 'O(n)', reason: 'n is the length of the compressed text: the constructor reads it once and stores at most one letter and one count per group; each call does a few array reads and writes.' },
  },
  teaching: {
    statement: 'Design an iterator over a compressed text, where each letter is followed by how many times it repeats (so b3Q2 stands for bbbQQ). next() returns the next character of the decoded text, or a single space when nothing is left. hasNext() says whether any character remains. Here the input is the compressed text plus a list of calls, and the output is the list of answers.',
    inputFormat: 'compressed: letters each followed by a count. ops: the calls, next or hasNext, in order.',
    outputFormat: 'One answer per call, separated by commas: a quoted character for next, true or false for hasNext.',
    intuition: 'The decoded text can be far longer than the compressed one (a count can be a billion), so never write it out. Keep each group as a letter and a number of copies left, and count the current group down; that is all next and hasNext need.',
    bruteForce: 'Decode the whole text into an array when the iterator is built, then walk it with a pointer: O(1) per call, but O(L) time and memory for a decoded length L.',
    optimal: 'Store the groups (letter, copies left) and a group pointer: O(n) to build from the n-character text, O(1) per call, O(n) memory.',
    edgeCases: ['One group such as z1: the first next returns z and the iterator is then empty.', 'Counts with two digits, such as a10, must be read as ten, not one then zero.', 'Calling next after the end returns a space every time, and hasNext keeps answering false.', 'The same letter can appear in two separate groups, as in a2b1a3.'],
    mistakes: ['Reading only one digit of each count, so a12 becomes a1 followed by a stray 2.', 'Expanding the whole text, which runs out of memory for huge counts.', 'Moving to the next group lazily but forgetting to skip it in hasNext, so hasNext says true when nothing is left.'],
    hints: ['Could a count be so large that writing the letters out is impossible?', 'What two numbers about the current group does next need to know?'],
    interview: 'Ask about the largest count and what next should return when empty. Show the expand-everything version first and why it fails for large counts, then the groups-with-counters design. A lazy variant that parses the next group only when needed uses O(1) extra memory.',
  },
  examples: [
    { name: 'Three groups, run past the end', raw: { compressed: 'x2Y1k3', ops: 'next, next, hasNext, next, next, next, next, hasNext, next' }, why: 'Moves through every group, then asks for more than there is: the last next returns a space.' },
    { name: 'A two-digit count', raw: { compressed: 'a10', ops: 'next, next, next, hasNext' }, why: 'The count 10 has two digits, so the digit loop runs twice; after three calls copies are still left.' },
    { name: 'A single copy', raw: { compressed: 'z1', ops: 'hasNext, next, hasNext, next' }, why: 'The smallest text: one letter once, then the iterator is empty.' },
    { name: 'The same letter in two groups', raw: { compressed: 'a2b1a3', ops: 'next, next, next, next, hasNext' }, why: 'Groups are kept separate even when their letters repeat.' },
  ],
  generate(rand) {
    const groups = randInt(rand, 1, 3);
    let text = '';
    for (let k = 0; k < groups; k++) {
      const count = rand() < 0.25 ? randInt(rand, 10, MAX_COUNT) : randInt(rand, 1, 4);
      text += (LETTERS[randInt(rand, 0, LETTERS.length - 1)] ?? 'a') + S(count);
    }
    const n = randInt(rand, 1, MAX_OPS);
    const ops = Array.from({ length: n }, () => (rand() < 0.7 ? 'next' : 'hasNext'));
    return { compressed: text, ops: ops.join(', ') };
  },
});
