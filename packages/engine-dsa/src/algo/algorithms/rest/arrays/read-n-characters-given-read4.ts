import type { LineNote, Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, intValue, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly file: string;
  readonly n: number;
}

const MAX_FILE = 12;
const MAX_N = 16;

const header = solveNote(
  'copies at most n characters of the hidden file into buf, using only read4, and returns how many it copied together with the text',
  'file (the hidden file text, used only to build the reader) and n',
  'A plain function drives the reader; the Reader4 class stands in for the API the platform would give you.',
  'Reading a stream through a fixed-size block API: disk sectors, network packets, chunked downloads.',
);

/** Notes for the Reader4 class, which is the same in both listings; `c` is the line of `class Reader4 {`. */
function readerNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares Reader4, the stand-in for the hidden file API.', 'The real problem never shows the file; only read4 may touch it, so the file lives inside this class.', 'The class is defined when the listing loads, before solve is called.', 'A closure holding the text and a position would hide the file just as well.', 'Simulating an API whose internals the caller must not see.'),
    N(c + 1, 'Builds a reader over the file text.', 'Every read4 call must continue where the previous one stopped, so the reader needs state.', 'The constructor runs once, when solve says new Reader4(file).', 'Passing the position around by hand would leak the file to the caller.', 'Setting up an object that keeps a cursor between calls.'),
    N(c + 2, 'Stores the file text inside the reader.', 'read4 copies characters out of it; solve itself never reads this field.', 'A plain field assignment on the new object.', 'Copying the text into an array first is not needed; strings index the same way.', 'Keeping the hidden data of a simulated API.'),
    N(c + 3, 'Puts the file cursor at the first character.', 'Nothing has been read yet, so the next read4 starts at index 0.', 'pos counts characters already handed out.', 'Using a queue and shifting characters off would also work but costs more.', 'A read cursor over a stream.'),
    N(c + 5, 'Declares read4, which fills buf4 with up to four characters.', 'This is the only way the caller is allowed to get characters out of the file.', 'It writes into the array it is given and returns how many it wrote.', 'Returning a new string would be simpler, but the real API fills a buffer.', 'A block-read API: fill a caller buffer, report the count.'),
    N(c + 6, 'Starts this call\'s character count at 0.', 'The count is both the next slot of buf4 and the value returned.', 'It grows by one per character copied.', 'Comparing buf4 before and after would be clumsy and unreliable.', 'Counting how much of a fixed-size block was filled.'),
    N(c + 7, 'Keeps copying while buf4 has room and the file has characters left.', 'read4 stops at four characters, or earlier when the file runs out.', 'Both limits are tested on every pass, joined with &&.', 'A for loop to 4 with a break at end of file reads the same.', 'Filling a block until it is full or the source is empty.'),
    N(c + 8, 'Copies the character under the cursor into buf4.', 'buf4 is the block the caller gets back from this call.', 'Slot count of buf4 gets file[pos].', 'Pushing would keep stale characters from earlier calls at the front.', 'Writing into a reused buffer by index.'),
    N(c + 9, 'Moves the file cursor one character on.', 'The next copy, and the next read4 call, must not repeat this character.', 'pos grows by one and stays inside the reader.', 'Slicing the file text each call would copy the rest of the file.', 'Advancing a read cursor.'),
    N(c + 10, 'Counts the character just copied.', 'The caller needs to know how many slots of buf4 are fresh.', 'count grows by one.', 'Using pos minus a saved start would give the same number.', 'Counting items produced by one call.'),
    N(c + 12, 'Returns how many characters this call produced.', 'A count below 4 tells the caller the file has ended.', 'count is 0 to 4.', 'Returning a flag for "end of file" separately would add a second channel.', 'The end of a block-read call.'),
  ];
}

const READER = `class Reader4 {
  constructor(file) {
    this.file = file;
    this.pos = 0;
  }
  read4(buf4) {
    let count = 0;
    while (count < 4 && this.pos < this.file.length) {
      buf4[count] = this.file[this.pos];
      this.pos++;
      count++;
    }
    return count;
  }
}`;

const chars = (v: unknown): string => (Array.isArray(v) ? v.map((x) => S(x ?? '')).join('') : '');

function picture(v: Vars, input: In): Viz {
  const posRaw = typeof v['reader.pos'] === 'number' ? v['reader.pos'] : v['this.pos'];
  const pos = typeof posRaw === 'number' ? posRaw : 0;
  const rows: TextRow[] = [{ label: 'file', text: input.file, done: Array.from({ length: pos }, (_, k) => k), hot: pos < input.file.length ? [pos] : [] }];
  const fresh = typeof v['count'] === 'number' ? v['count'] : 0;
  rows.push({ label: 'buf4', text: chars(v['buf4']), hot: Array.from({ length: fresh }, (_, k) => k) });
  if (Array.isArray(v['all'])) rows.push({ label: 'all', text: chars(v['all']) });
  rows.push({ label: 'buf', text: chars(v['buf']) });
  return textViz(rows, 'characters, by index');
}

export const readNCharactersGivenRead4 = problem<In, [number, string]>({
  id: 'read-n-characters-given-read4',
  title: 'Read N Characters Given Read4',
  source: restCredit(439, 'Read N Characters Given Read4', [
    tufPage('read-n-characters-given-read4', 'Read N Characters Given Read4'),
    doocs(157, 'Read N Characters Given Read4'),
    leetcode('read-n-characters-given-read4', 157, 'Read N Characters Given Read4'),
  ]),
  family: 'array',
  catalogueIds: ['t0439'],
  fields: [
    { name: 'file', label: 'Hidden file text', hint: '1 to 12 letters or digits. Your code cannot read it directly; only read4 can.' },
    { name: 'n', label: 'Characters wanted n', hint: 'A whole number from 1 to 16. It may be more than the file holds.' },
  ],
  limits: 'File of 1–12 letters or digits; n from 1 to 16. (The original allows a file of up to 500 characters and n up to 1000; a short file keeps every read4 call visible.)',
  parse(raw): Parsed<In> {
    const file = word(raw['file'], 'file', { min: 1, max: MAX_FILE, alphabet: /^[A-Za-z0-9]+$/, describe: 'letters and digits' });
    if (!file.ok) return file;
    const n = intValue(raw['n'], 'n', 1, MAX_N);
    if (!n.ok) return n;
    return { ok: true, input: { file: file.input, n: n.input } };
  },
  oracle({ file, n }) {
    const text = file.substring(0, n);
    return [text.length, text];
  },
  format: (o) => `read ${S(o[0])}: "${o[1]}"`,
  pic: picture,
  brute: {
    name: 'Read the whole file, then copy n',
    idea: 'Call read4 until it returns fewer than four characters, collecting everything into one big array, then copy the first n characters (or all of them, if the file is shorter) into buf. Correct, but it reads the whole file even when only a few characters are wanted.',
    watch: ['count', 'i', 'all', 'buf4', 'total', 'buf', 'reader.pos', 'this.pos'],
    listing: `function solve({ file, n }) {
  const reader = new Reader4(file);
  const all = [];
  const buf4 = [];
  let count = 4;
  while (count === 4) {
    count = reader.read4(buf4);
    for (let i = 0; i < count; i++) {
      all.push(buf4[i]);
    }
  }
  const buf = [];
  let total = 0;
  while (total < n && total < all.length) {
    buf[total] = all[total];
    total++;
  }
  return [total, buf.join('')];
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden file.', 'In the real problem the platform supplies read4; here this object plays that part.', 'new runs the Reader4 constructor with the file text.', 'Calling a global read4 function would hide where the file cursor lives.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts an empty array for the whole file, all.', 'This version first collects every character the file has.', 'Characters are pushed in the order read4 returns them.', 'Building a string with += works too, but arrays mirror the char buffer.', 'Draining a stream into memory before processing it.'),
      N(4, 'Makes the four-slot block that read4 fills, buf4.', 'read4 needs a buffer to write into on each call.', 'One array is reused for every call; old slots are overwritten.', 'Allocating a fresh array each call works but creates garbage.', 'Reusing one buffer across block reads.'),
      N(5, 'Starts count at 4 so the loop runs at least once.', 'The loop continues only while read4 returned a full block.', 'Four is the value a full block would have reported.', 'A do-while would say this directly; the listing rules forbid it.', 'Priming a loop that must run once.'),
      N(6, 'Keeps reading while the last block came back full.', 'A short block (fewer than four) means the file has ended.', 'count === 4 is tested before each pass.', 'Testing count > 0 would cost one extra empty call at the end of every file.', 'Reading blocks until a short one arrives.'),
      N(7, 'Asks read4 for the next block of up to four characters.', 'This is the only allowed way to get characters out of the file.', 'read4 fills buf4 and returns how many slots are fresh.', 'Nothing else may read the file, by the rules of the problem.', 'Pulling the next chunk from a block API.'),
      N(8, 'Walks over the fresh slots of buf4.', 'Only the first count slots belong to this block; the rest are stale.', 'i runs from 0 to count - 1.', 'Looping to 4 would copy leftovers from the previous block.', 'Consuming exactly the filled part of a buffer.'),
      N(9, 'Appends one fresh character to all.', 'all grows into a full copy of the file.', 'push adds the character at the end.', 'Writing straight into buf here is what the better version does.', 'Collecting a stream into one array.'),
      N(12, 'Starts the answer buffer buf.', 'The caller wants the characters themselves, not only how many.', 'It is filled by index below.', 'Slicing all would make the copy in one call, hiding the counting.', 'Preparing the output buffer.'),
      N(13, 'Starts the number of characters copied, total, at 0.', 'total is both the next index in buf and the final count.', 'It grows by one per character copied.', 'Using buf.length would work but hides the count being returned.', 'A write cursor that doubles as a counter.'),
      N(14, 'Keeps copying while fewer than n are copied and the file has more.', 'The answer stops at n characters or at the end of the file, whichever is first.', 'Two limits, joined with &&.', 'Math.min(n, all.length) as a loop bound says the same thing.', 'Copying a prefix of bounded length.'),
      N(15, 'Copies the next character from all into buf.', 'buf must hold the first characters of the file, in order.', 'Index total is used on both sides.', 'push would work too since total always equals buf.length.', 'Copying element by element into an output array.'),
      N(16, 'Counts the copied character.', 'total is the answer the function returns.', 'total grows by one.', 'Recomputing buf.length at the end gives the same number.', 'Counting items as they are produced.'),
      N(18, 'Returns the count and the copied text.', 'The real API returns the count and leaves the text in buf; both are shown here.', 'buf.join turns the characters into one string.', 'Returning only total would hide whether the right characters were copied.', 'Reporting both the size and the content of a read.'),
      ...readerNotes(20),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Every one of the L file characters is read and stored in all, even when n is much smaller than L.' },
  },
  optimal: {
    name: 'Copy straight from each block, stop at n',
    idea: 'Call read4 into a four-slot block. Copy only as many of its fresh characters as are still wanted, straight into buf. Stop as soon as n characters are copied, or when a block comes back with fewer than four characters, which means the file has ended.',
    watch: ['count', 'take', 'i', 'buf4', 'total', 'buf', 'reader.pos', 'this.pos'],
    listing: `function solve({ file, n }) {
  const reader = new Reader4(file);
  const buf = [];
  const buf4 = [];
  let total = 0;
  while (total < n) {
    const count = reader.read4(buf4);
    const take = Math.min(count, n - total);
    for (let i = 0; i < take; i++) {
      buf[total] = buf4[i];
      total++;
    }
    if (count < 4) {
      break;
    }
  }
  return [total, buf.join('')];
}
${READER}`,
    notes: [
      header,
      N(2, 'Creates the reader over the hidden file.', 'In the real problem the platform supplies read4; here this object plays that part.', 'new runs the Reader4 constructor with the file text.', 'Calling a global read4 function would hide where the file cursor lives.', 'Setting up a simulated API before using it.'),
      N(3, 'Starts the answer buffer buf.', 'The characters read go here, in file order.', 'It is filled by index as blocks arrive.', 'Building a string would also work, but the real API fills a char array.', 'Preparing the output buffer.'),
      N(4, 'Makes the four-slot block that read4 fills, buf4.', 'read4 needs somewhere to put each block.', 'One array is reused; each call overwrites its first slots.', 'A fresh array per call works but allocates for nothing.', 'Reusing one buffer across block reads.'),
      N(5, 'Starts the number of characters copied, total, at 0.', 'total is the next index in buf and the final answer.', 'It grows by one per character copied.', 'buf.length would track the same value less visibly.', 'A write cursor that doubles as a counter.'),
      N(6, 'Keeps reading while fewer than n characters are copied.', 'Once n characters are in buf, no further block is needed.', 'total < n is tested before each read.', 'Reading until the file ends (the brute force) wastes calls when n is small.', 'Stopping a stream read as soon as the request is met.'),
      N(7, 'Asks read4 for the next block of up to four characters.', 'This is the only allowed way to get characters out of the file.', 'read4 fills buf4 and returns how many slots are fresh.', 'Nothing else may read the file, by the rules of the problem.', 'Pulling the next chunk from a block API.'),
      N(8, 'Works out how many of the fresh characters to keep, take.', 'The last block may hold more than is still wanted, and buf must not overflow n.', 'The smaller of the block size and the characters still missing.', 'Copying the whole block and trimming afterwards could write past n.', 'Clamping a copy to the room that is left.'),
      N(9, 'Walks over the characters to keep from this block.', 'Exactly take characters go into buf from this block.', 'i runs from 0 to take - 1.', 'Looping to count would overshoot n on the last block.', 'Consuming part of a buffer.'),
      N(10, 'Copies one character from the block into buf.', 'buf must end with the first characters of the file, in order.', 'It goes into slot total of buf.', 'push works too because total always equals buf.length.', 'Copying element by element into an output array.'),
      N(11, 'Counts the copied character.', 'total is the answer and the next free slot of buf.', 'total grows by one.', 'Adding take after the loop would also work but hides the per-character step.', 'Counting items as they are produced.'),
      N(13, 'Checks whether the block came back short.', 'Fewer than four characters means the file has no more to give.', 'A single comparison with 4.', 'Calling read4 once more to see 0 would waste a call.', 'Detecting end of stream from a short read.'),
      N(14, 'Stops reading because the file is finished.', 'Another read4 call would only return 0.', 'break leaves the while loop at once.', 'Setting a done flag and testing it in the loop condition reads longer.', 'Leaving a read loop at end of stream.'),
      N(17, 'Returns the count and the copied text.', 'The real API returns the count and leaves the text in buf; both are shown here.', 'buf.join turns the characters into one string.', 'Returning only total would hide whether the right characters were copied.', 'Reporting both the size and the content of a read.'),
      ...readerNotes(19),
    ],
    complexity: { time: 'O(n)', space: 'O(1)', reason: 'At most about n / 4 + 1 calls to read4, each copying up to four characters; besides the output only the four-slot block is kept.' },
  },
  teaching: {
    statement: 'A file is hidden from you. The only way to look at it is read4(buf4), which copies the next (up to) four characters of the file into the array buf4 and returns how many it copied; it returns fewer than four once the file runs out. Using only read4, copy the first n characters of the file into buf and return how many you copied. If the file is shorter than n, copy the whole file.',
    inputFormat: 'file: the hidden file text (used only to build the read4 simulation). n: how many characters are wanted.',
    outputFormat: 'The number of characters copied, followed by the copied text in quotes.',
    intuition: 'read4 hands you blocks of four. Keep asking for blocks, but copy from each block only as many characters as you still need. A block with fewer than four characters means there is nothing more to read.',
    bruteForce: 'Read the whole file into a temporary array, then copy its first n characters: O(L) time and O(L) memory for a file of length L.',
    optimal: 'Copy straight from each block into buf, at most n - total characters per block, and stop when n is reached or a short block arrives: O(n) time, O(1) extra memory.',
    edgeCases: ['The file is shorter than n → copy all of it and return its length.', 'The file length is a multiple of four → the last call returns 0, which must also end the loop.', 'n is not a multiple of four → only part of the last block is copied.', 'n equals the file length exactly.'],
    mistakes: ['Copying the whole block every time, so buf gets more than n characters.', 'Copying all four slots of buf4 after a short read, picking up stale characters from the previous call.', 'Looping until read4 returns 0 without also stopping at n.'],
    hints: ['How many characters do you still need before you call read4 again?', 'What does it mean when read4 returns fewer than four?'],
    interview: 'Clarify that read is called once (the harder follow-up calls it many times and must keep leftover characters between calls). Walk through the clamp min(count, n - total) and the two stop conditions.',
  },
  examples: [
    { name: 'Stop in the middle of a block', raw: { file: 'abcdefghij', n: '6' }, why: 'The second block holds four characters but only two are still wanted: answer 6 "abcdef".' },
    { name: 'File shorter than n', raw: { file: 'abc', n: '5' }, why: 'The first block comes back short, so reading stops with all 3 characters.' },
    { name: 'File length a multiple of four', raw: { file: 'abcd', n: '8' }, why: 'The first block is full, the next call returns 0 characters, and that ends the reading: 4 "abcd".' },
    { name: 'One character', raw: { file: 'z', n: '1' }, why: 'The smallest case: one call, one character.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_FILE);
    const letters = 'abcdefgh0123';
    let file = '';
    for (let k = 0; k < len; k++) file += letters[randInt(rand, 0, letters.length - 1)] ?? 'a';
    return { file, n: S(randInt(rand, 1, MAX_N)) };
  },
});
