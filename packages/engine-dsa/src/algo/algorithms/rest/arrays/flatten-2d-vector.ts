import type { LineNote, Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, doocs, err, gridViz, leetcode, num, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = 'next' | 'hasNext';

interface In {
  readonly vec: number[][];
  readonly ops: Op[];
}

type Tone = 'plain' | 'off' | 'on' | 'done' | 'muted';

const INT = /^-?\d+$/;
const MAX_ROWS = 4;
const MAX_ROW_LEN = 4;
const MAX_OPS = 12;

const header = solveNote(
  'builds a Vector2D over vec, runs the operations in order and returns what each one answered',
  'vec (the rows) and ops (the list of calls)',
  'The class is the thing being designed; solve is only a small driver that plays the calls against it.',
  'Testing any iterator or data-structure design: replay a script of calls and compare the answers.',
);

/** Notes for the driver lines 2–11, which are the same in both listings. */
const driver: LineNote[] = [
  N(2, 'Creates the iterator over the rows.', 'Every call in the script is made on this one object, so its position carries from call to call.', 'new runs the constructor with vec.', 'Creating a new iterator per call would restart from the first number each time.', 'Setting up the object under test before replaying calls.'),
  N(3, 'Starts an empty list of answers.', 'Each call\'s answer is collected in order, to be returned together.', 'An empty array; one entry is pushed per call.', 'Printing each answer instead would make the result hard to compare.', 'Recording the outputs of a scripted run.'),
  N(4, 'Takes the calls one by one, in order.', 'An iterator\'s answers depend on the calls made before, so order matters.', 'for…of over the ops list.', 'Indexing ops with a counter works the same way.', 'Replaying a script of operations.'),
  N(5, 'Checks whether this call is next.', 'There are only two kinds of call, so one test picks the method.', 'Compares the call\'s name with the text "next".', 'A map from name to method would scale to many methods; two do not need it.', 'Dispatching a named command to a method.'),
  N(6, 'Calls next and records the number it hands out.', 'next both returns a number and moves the iterator forward.', 'The returned value is pushed onto out.', 'Calling next without recording would lose the answer.', 'Recording a call that changes state.'),
  N(8, 'Calls hasNext and records true or false.', 'hasNext only reports; calling it twice in a row must give the same answer.', 'The returned boolean is pushed onto out.', 'Treating any non-"next" call as hasNext is safe because parse allows only these two names.', 'Recording a call that only reads state.'),
  N(11, 'Returns the answers of all the calls.', 'The caller compares them, in order, with the expected answers.', 'out holds a number for each next and a boolean for each hasNext.', 'Returning only the last answer would hide mistakes in the middle.', 'The end of a scripted run.'),
];

function parseVec(raw: string | undefined): Parsed<number[][]> {
  const text = (raw ?? '').trim();
  if (text === '') return { ok: true, input: [] };
  const rows = text.split(';').map((r) => r.trim());
  if (rows.length > MAX_ROWS) return err('vec', `${String(rows.length)} rows is over the limit of ${String(MAX_ROWS)}.`);
  const vec: number[][] = [];
  for (const r of rows) {
    const parts = r.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length > MAX_ROW_LEN) return err('vec', `A row has ${String(parts.length)} numbers; the limit is ${String(MAX_ROW_LEN)} per row.`);
    for (const p of parts) {
      if (!INT.test(p)) return err('vec', `"${p}" is not a whole number.`);
      const n = Number(p);
      if (n < -500 || n > 500) return err('vec', `${p} is outside -500 to 500.`);
    }
    vec.push(parts.map(Number));
  }
  return { ok: true, input: vec };
}

function parseOps(raw: string | undefined, total: number): Parsed<Op[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length === 0) return err('ops', 'Enter at least one call: next or hasNext, one per line.');
  if (parts.length > MAX_OPS) return err('ops', `${String(parts.length)} calls is over the limit of ${String(MAX_OPS)}.`);
  const ops: Op[] = [];
  for (const p of parts) {
    if (p !== 'next' && p !== 'hasNext') return err('ops', `"${p}" is not a call; write next or hasNext.`);
    ops.push(p);
  }
  const nexts = ops.filter((o) => o === 'next').length;
  if (nexts > total) return err('ops', `next is called ${String(nexts)} times but the rows hold only ${String(total)} numbers; next may only be called while a number is left.`);
  return { ok: true, input: ops };
}

/** The rows as a grid: numbers already handed out are done, the one under the cursor is on. */
function vecGrid(vec: ReadonlyArray<ReadonlyArray<number>>, row: number, col: number): Viz {
  if (vec.length === 0) return arrayViz([]);
  const width = Math.max(1, ...vec.map((r) => r.length));
  const cells = vec.map((r) => Array.from({ length: width }, (_, c) => (c < r.length ? S(r[c]) : '')));
  const tones = vec.map((r, i) =>
    Array.from({ length: width }, (_, c): Tone => (c >= r.length ? 'muted' : i < row || (i === row && c < col) ? 'done' : i === row && c === col ? 'on' : 'plain')),
  );
  const current = row >= 0 && row < vec.length && col >= 0 && col < (vec[row]?.length ?? 0) ? ([row, col] as const) : null;
  return gridViz(cells, { tones, current, rowLabels: vec.map((_, i) => `row ${String(i)}`), depsLabel: 'numbers already handed out' });
}

export const flatten2dVector = problem<In, Array<number | boolean>>({
  id: 'flatten-2d-vector',
  title: 'Flatten 2D Vector',
  source: restCredit(398, 'Flatten 2D Vector', [tufPage('flatten-2d-vector', 'Flatten 2D Vector'), doocs(251, 'Flatten 2D Vector'), leetcode('flatten-2d-vector', 251, 'Flatten 2D Vector')]),
  family: 'array',
  catalogueIds: ['t0398'],
  fields: [
    { name: 'vec', label: 'Rows', hint: 'Rows separated by ";", numbers in a row by commas, e.g. "1, 2; ; 3". An empty row is nothing between two ";". Up to 4 rows of up to 4 numbers from -500 to 500; leave empty for no rows.' },
    { name: 'ops', label: 'Calls', hint: 'One call per line: next or hasNext. 1 to 12 calls; next only while a number is left.', multiline: true },
  ],
  limits: 'Up to 4 rows of up to 4 numbers each, -500 to 500; 1–12 calls. (The original allows 200 rows of 500 numbers and 100,000 calls; small sizes keep every call visible.)',
  parse(raw): Parsed<In> {
    const vec = parseVec(raw['vec']);
    if (!vec.ok) return vec;
    const ops = parseOps(raw['ops'], vec.input.reduce((s, r) => s + r.length, 0));
    if (!ops.ok) return ops;
    return { ok: true, input: { vec: vec.input, ops: ops.input } };
  },
  oracle({ vec, ops }) {
    const flat = vec.flat();
    let at = 0;
    return ops.map((o) => (o === 'next' ? (flat[at++] ?? 0) : at < flat.length));
  },
  format: (o) => o.map((x) => S(x)).join(', '),
  pic: (v, input) => vecGrid(input.vec, num(v['this.row']), num(v['this.col'])),
  brute: {
    name: 'Copy every number into one list up front',
    idea: 'The constructor walks all rows once and copies every number into a single flat list. After that, next reads the list at a position and moves it on, and hasNext compares the position with the list length. Simple, but it copies everything, even numbers that are never asked for.',
    watch: ['op', 'out', 'this.items', 'this.pos', 'x'],
    pic(v, input) {
      const items = v['this.items'];
      if (!Array.isArray(items)) return vecGrid(input.vec, -1, -1);
      const pos = num(v['this.pos'], 0);
      return arrayViz(items as number[], { marks: pos < items.length ? { pos } : {}, settled: Array.from({ length: Math.min(pos, items.length) }, (_, k) => k) });
    },
    listing: `function solve({ vec, ops }) {
  const it = new Vector2D(vec);
  const out = [];
  for (const op of ops) {
    if (op === 'next') {
      out.push(it.next());
    } else {
      out.push(it.hasNext());
    }
  }
  return out;
}
class Vector2D {
  constructor(vec) {
    this.items = [];
    for (const row of vec) {
      for (const x of row) {
        this.items.push(x);
      }
    }
    this.pos = 0;
  }
  next() {
    const x = this.items[this.pos];
    this.pos++;
    return x;
  }
  hasNext() {
    return this.pos < this.items.length;
  }
}`,
    notes: [
      header,
      ...driver,
      N(13, 'Declares the Vector2D class.', 'The problem asks for an object whose answers depend on earlier calls, which is what a class with fields is for.', 'The class is defined when the listing loads, before solve runs.', 'A closure returning two functions would hold the same state.', 'Designing an iterator: state plus next and hasNext.'),
      N(14, 'Starts the constructor, which receives the rows.', 'All the copying happens once here, before any call.', 'It runs when solve says new Vector2D(vec).', 'Doing no work here and walking lazily is the optimal version.', 'Eager set-up in a constructor.'),
      N(15, 'Starts an empty flat list of numbers.', 'The rows will be laid end to end in it.', 'this.items is a field, so next and hasNext can read it later.', 'vec.flat() does the same copy in one call but hides the walk.', 'Preparing a buffer that holds everything.'),
      N(16, 'Visits the rows in order.', 'Numbers must come out row by row.', 'for…of over vec; an empty row simply adds nothing.', 'Index loops work the same way.', 'Flattening nested lists, outer level.'),
      N(17, 'Visits the numbers of this row in order.', 'Inside a row, numbers come out left to right.', 'for…of over the row.', 'Spreading the row into push would copy it in one call.', 'Flattening nested lists, inner level.'),
      N(18, 'Appends this number to the flat list.', 'Its place in the list is its place in the output order.', 'push adds it at the end.', 'Building a new array with concat each time would copy repeatedly.', 'Collecting items into one buffer.'),
      N(21, 'Sets the read position to the start of the list.', 'Nothing has been handed out yet.', 'this.pos is the index of the next number to hand out.', 'Removing items from the front with shift would cost O(n) per call.', 'A cursor over a buffer.'),
      N(23, 'Starts next, which hands out one number.', 'The caller guarantees a number is left when next is called.', 'Reads at the cursor, then moves it.', 'Combining read and move as items[pos++] is shorter but harder to follow.', 'The "take one" method of an iterator.'),
      N(24, 'Reads the number at the cursor.', 'That is the next number in row order.', 'A plain index into the flat list.', 'No skipping is needed: empty rows left no trace in the list.', 'Reading the current item of a buffer.'),
      N(25, 'Moves the cursor one step on.', 'The same number must not be handed out twice.', 'pos grows by one.', 'Moving before reading would skip the first number.', 'Advancing a cursor after use.'),
      N(26, 'Returns the number that was read.', 'That is the answer of this next call.', 'x was saved before the cursor moved.', 'Returning this.items[this.pos] now would give the following number.', 'Handing out an item from an iterator.'),
      N(28, 'Starts hasNext, which asks whether a number is left.', 'It must answer without changing anything.', 'Compares the cursor with the list length.', 'Keeping a separate "remaining" counter would need updating in next.', 'The "is there more" method of an iterator.'),
      N(29, 'Returns whether the cursor is still inside the list.', 'A cursor equal to the length means every number has been handed out.', 'A strict < comparison.', 'Using <= would claim a number that does not exist.', 'Testing a cursor against the end of a buffer.'),
    ],
    complexity: { time: 'O(T) set-up, O(1) per call', space: 'O(T)', reason: 'The constructor copies all T numbers (and visits all R rows) before the first call; afterwards each call is one index read, but the copy costs O(T) extra memory.' },
  },
  optimal: {
    name: 'Two cursors (row, column) that skip empty rows lazily',
    idea: 'Keep only a row index and a column index into the original rows. Before answering either call, move past rows that are finished or empty. Then hasNext is "is the row index still inside vec", and next reads the cell under the cursor and moves the column on. No copy is ever made.',
    watch: ['op', 'out', 'this.row', 'this.col', 'x'],
    listing: `function solve({ vec, ops }) {
  const it = new Vector2D(vec);
  const out = [];
  for (const op of ops) {
    if (op === 'next') {
      out.push(it.next());
    } else {
      out.push(it.hasNext());
    }
  }
  return out;
}
class Vector2D {
  constructor(vec) {
    this.vec = vec;
    this.row = 0;
    this.col = 0;
  }
  skipEmpty() {
    while (this.row < this.vec.length && this.col === this.vec[this.row].length) {
      this.row++;
      this.col = 0;
    }
  }
  next() {
    this.skipEmpty();
    const x = this.vec[this.row][this.col];
    this.col++;
    return x;
  }
  hasNext() {
    this.skipEmpty();
    return this.row < this.vec.length;
  }
}`,
    notes: [
      header,
      ...driver,
      N(13, 'Declares the Vector2D class.', 'The answers depend on earlier calls, so the iterator needs fields that persist between calls.', 'The class is defined when the listing loads, before solve runs.', 'A closure over row and col would hold the same state.', 'Designing an iterator: state plus next and hasNext.'),
      N(14, 'Starts the constructor, which receives the rows.', 'It only remembers where it is; no number is copied.', 'Runs when solve says new Vector2D(vec).', 'Copying everything here is the brute-force version.', 'Lazy set-up in a constructor.'),
      N(15, 'Keeps a reference to the original rows.', 'Numbers are read from vec on demand instead of being copied.', 'A field pointing at the same array, O(1) to store.', 'Copying the rows would protect against outside changes, which this problem does not need.', 'Wrapping a data source rather than duplicating it.'),
      N(16, 'Puts the row cursor on the first row.', 'Numbers come out row by row, starting at row 0.', 'this.row is an index into vec.', 'One flat counter cannot work without knowing every row\'s length in advance.', 'The outer cursor of a nested walk.'),
      N(17, 'Puts the column cursor on the first number of the row.', 'Within a row, numbers come out from left to right.', 'this.col is an index into vec[row].', 'Storing an iterator object per row is the same idea in other languages.', 'The inner cursor of a nested walk.'),
      N(19, 'Starts skipEmpty, which moves the cursor onto a real number.', 'Both next and hasNext need the cursor on a number (or past the end) before they answer.', 'A helper method so the skipping is written once.', 'Skipping in next only would make hasNext wrong after an empty row.', 'Normalising an iterator\'s position before using it.'),
      N(20, 'Keeps moving while the row exists but is used up.', 'A row whose column cursor has reached its length (an empty row at once) has nothing left to give.', 'Stops at a row with numbers left, or when row passes the last row.', 'An if instead of while would fail on two empty rows in a row.', 'Skipping exhausted inner lists in a nested iterator.'),
      N(21, 'Moves the row cursor to the next row.', 'The current row has nothing left.', 'row grows by one.', 'Removing the finished row from vec would change the caller\'s data.', 'Advancing the outer cursor.'),
      N(22, 'Puts the column cursor back to the start.', 'The new row is read from its first number.', 'col is reset to 0 for the new row.', 'Forgetting this would start the new row part-way through.', 'Resetting the inner cursor for a new outer item.'),
      N(25, 'Starts next, which hands out one number.', 'The caller only calls it while a number is left.', 'Skips used-up rows, reads, then moves the column.', 'Calling hasNext from inside next would work as well.', 'The "take one" method of an iterator.'),
      N(26, 'Makes sure the cursor is on a real number.', 'The previous call may have finished a row, and empty rows may follow.', 'Calls the helper above.', 'Skipping at the end of next instead also works, but then the constructor must skip too.', 'Normalising before reading.'),
      N(27, 'Reads the number under the cursor.', 'That is the next number in row order.', 'Two index reads: the row, then the column.', 'No copy is needed; the original rows are read directly.', 'Reading through two cursors.'),
      N(28, 'Moves the column cursor one step on.', 'The same number must not be handed out twice.', 'col grows by one; if it reaches the row length, the next skip moves on.', 'Moving to the next row here would duplicate skipEmpty\'s job.', 'Advancing the inner cursor after use.'),
      N(29, 'Returns the number that was read.', 'It is this call\'s answer.', 'x was saved before the cursor moved.', 'Reading after moving would return the following number.', 'Handing out an item from an iterator.'),
      N(31, 'Starts hasNext, which asks whether a number is left.', 'It must answer correctly even if the rest of the rows are empty.', 'Skips used-up rows, then checks the row cursor.', 'Counting the remaining numbers up front would be a copy in disguise.', 'The "is there more" method of an iterator.'),
      N(32, 'Moves the cursor past finished and empty rows.', 'Only then does "row is inside vec" mean "a number is waiting".', 'Calls the helper; calling it again later changes nothing.', 'Without it, an empty last row would make hasNext say true wrongly.', 'Normalising before answering a question.'),
      N(33, 'Returns whether the row cursor is still inside vec.', 'After skipping, any row it points at has a number left.', 'A strict < comparison with the number of rows.', 'Comparing col with the row length too is unnecessary after the skip.', 'Testing an iterator for exhaustion.'),
    ],
    complexity: { time: 'O(1) amortised per call', space: 'O(1)', reason: 'Each row is skipped at most once over the whole run, so all calls together cost O(T + R + calls); only two indices are stored besides a reference to the rows.' },
  },
  teaching: {
    statement: 'Design an iterator over a list of rows of whole numbers (rows may be empty). The constructor receives the rows. next() hands out the next number, reading rows top to bottom and each row left to right. hasNext() says whether any number is still left. next is only called while a number is left. Here you are given the rows and a script of calls, and you return the answer of each call in order.',
    inputFormat: 'vec: rows separated by ";", numbers in a row separated by commas. ops: the calls, one per line, each next or hasNext.',
    outputFormat: 'The answers in call order, separated by commas: a number for next, true or false for hasNext.',
    intuition: 'You do not need a flat copy. Two cursors, a row and a column, say exactly where you are. The only trap is rows that are empty or finished: move past them before you answer anything.',
    bruteForce: 'Copy every number into one flat list in the constructor, then use a single cursor: O(T) memory and O(T) set-up.',
    optimal: 'Keep a row cursor and a column cursor into the original rows, and skip finished or empty rows lazily before next and hasNext: O(1) amortised per call and O(1) extra memory.',
    edgeCases: ['No rows at all → hasNext is false straight away.', 'Empty rows, including several in a row or at the very end, must be skipped.', 'Negative numbers are ordinary numbers.', 'hasNext called twice in a row must give the same answer and not move the cursor past a number.'],
    mistakes: ['Skipping empty rows with an if instead of a while, which fails on two empty rows in a row.', 'Skipping only in next, so hasNext says true when only empty rows remain.', 'Letting hasNext move the column cursor, which loses a number.'],
    hints: ['What two numbers tell you exactly where you are in the rows?', 'Before answering hasNext, what has to be true about the row the cursor points at?'],
    interview: 'Ask whether the rows may be empty and whether next is guaranteed to have a number. Start with the flatten-into-a-list version, then point out its O(T) memory, and move to two cursors with a lazy skip. A common follow-up is doing it with only language iterators (Java\'s Iterator<List<Integer>>), which is the same idea.',
  },
  examples: [
    { name: 'Empty row in the middle', raw: { vec: '1, 2; ; 3', ops: 'next\nhasNext\nnext\nnext\nhasNext' }, why: 'Moving from 2 to 3 has to skip the empty row; at the end hasNext must say false.' },
    { name: 'No rows', raw: { vec: '', ops: 'hasNext' }, why: 'With no rows at all, the only possible call is hasNext, and it answers false.' },
    { name: 'Empty rows first, repeated hasNext', raw: { vec: '; -4; ; 5, 6', ops: 'hasNext\nhasNext\nnext\nnext\nnext\nhasNext' }, why: 'A leading empty row, a negative number, and two hasNext calls that must not move the cursor.' },
    { name: 'Only empty rows', raw: { vec: ' ; ; ', ops: 'hasNext' }, why: 'Three rows but no numbers: the skip must run off the end before hasNext answers false.' },
  ],
  generate(rand) {
    const rows = randInt(rand, 0, MAX_ROWS);
    const span = rand() < 0.5 ? 9 : 500;
    const vec = Array.from({ length: rows }, () => Array.from({ length: randInt(rand, 0, rand() < 0.3 ? 1 : MAX_ROW_LEN) }, () => randInt(rand, -span, span)));
    let left = vec.reduce((s, r) => s + r.length, 0);
    const ops: string[] = [];
    const calls = randInt(rand, 1, MAX_OPS);
    for (let k = 0; k < calls; k++) {
      if (left > 0 && rand() < 0.6) {
        ops.push('next');
        left--;
      } else ops.push('hasNext');
    }
    return { vec: vec.map((r) => r.join(', ')).join('; '), ops: ops.join('\n') };
  },
});
