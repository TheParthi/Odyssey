import type { LineNote, Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly bits: number[];
  readonly pattern: number[];
}

const MAX_STREAM = 16;
const MAX_PATTERN = 6;

const header = solveNote(
  'returns the first index of the bit stream where the pattern starts, reading the stream one bit at a time',
  'bits (the start of the stream, used only to build the stream object) and pattern',
  'A plain function drives the stream; the InfiniteStream class stands in for the object the platform would hand you.',
  'Spotting a marker in a live feed: a sync word in a radio signal, a header in a network byte stream.',
);

/** Notes for the InfiniteStream class, the same in both listings; `c` is the line of `class InfiniteStream {`. */
function streamNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares InfiniteStream, the stand-in for the stream object.', 'The real problem hides the bits; next() is the only way to see them, one at a time, never going back.', 'The class is defined when the listing loads, before solve runs.', 'A generator function would model an endless stream just as well.', 'Simulating an API whose data the caller cannot index.'),
    N(c + 1, 'Builds a stream over the given starting bits.', 'next() must continue where the last call stopped, so the stream keeps state.', 'The constructor runs once, when solve says new InfiniteStream(bits).', 'Passing a position around by hand would let the caller peek ahead.', 'Setting up an object that owns a read cursor.'),
    N(c + 2, 'Stores the bits inside the stream.', 'next() reads from them; solve never touches this field.', 'A plain field assignment.', 'Copying them is not needed; they are never changed.', 'Holding the hidden data of a simulated API.'),
    N(c + 3, 'Puts the read cursor at bit 0.', 'Nothing has been read yet.', 'pos counts the bits already handed out.', 'A queue with shift would also work but costs more per call.', 'A read cursor over a stream.'),
    N(c + 5, 'Declares next, which returns the following bit.', 'This is the only way to read the stream.', 'Each call returns one bit and moves the cursor on.', 'Returning blocks of bits would be a different API.', 'A one-item-at-a-time pull API.'),
    N(c + 6, 'Picks the bit under the cursor, repeating the given bits forever.', 'The stream has no end; after the given bits it starts over, so next() never runs dry.', 'pos modulo the length wraps the cursor back to 0.', 'Returning 0 after the end would model an endless stream too.', 'Turning a finite list into an endless source.'),
    N(c + 7, 'Moves the cursor one bit on.', 'The next call must return the following bit, not this one again.', 'pos grows by one.', 'Slicing the bits each call would copy them for nothing.', 'Advancing a read cursor.'),
    N(c + 8, 'Hands the bit to the caller.', 'The caller sees each bit exactly once, in order.', 'bit is always 0 or 1 here.', 'Returning an object with a done flag is what JavaScript iterators do; this stream never ends.', 'The end of a pull call.'),
  ];
}

const STREAM = `class InfiniteStream {
  constructor(bits) {
    this.bits = bits;
    this.pos = 0;
  }
  next() {
    const bit = this.bits[this.pos % this.bits.length];
    this.pos++;
    return bit;
  }
}`;

function picture(v: Vars, input: In): Viz {
  const posRaw = typeof v['stream.pos'] === 'number' ? v['stream.pos'] : v['this.pos'];
  const pos = typeof posRaw === 'number' ? posRaw : 0;
  const m = input.pattern.length;
  const shown = Math.min(pos, input.bits.length);
  const hot: number[] = [];
  for (let k = Math.max(0, shown - m); k < shown; k++) hot.push(k);
  const rows: TextRow[] = [
    { label: 'stream', text: input.bits.join(''), done: Array.from({ length: shown }, (_, k) => k), hot },
    { label: 'pattern', text: input.pattern.join('') },
  ];
  const recent = v['recent'];
  if (typeof recent === 'number') rows.push({ label: 'recent', text: recent.toString(2).padStart(m, '0').slice(-m) });
  return textViz(rows, 'bits read so far are marked; the last pattern-length bits are lit');
}

function bitString(raw: string | undefined, field: string, max: number): Parsed<number[]> {
  const w = word(raw, field, { min: 1, max, alphabet: /^[01]+$/, describe: 'the bits 0 and 1' });
  if (!w.ok) return w;
  return { ok: true, input: w.input.split('').map(Number) };
}

export const findPatternInInfiniteStreamI = problem<In, number>({
  id: 'find-pattern-in-infinite-stream-i',
  title: 'Find Pattern in Infinite Stream I',
  source: restCredit(642, 'Find Pattern in Infinite Stream I', [
    tufPage('find-pattern-in-infinite-stream-i', 'Find Pattern in Infinite Stream I'),
    doocs(3023, 'Find Pattern in Infinite Stream I'),
    leetcode('find-pattern-in-infinite-stream-i', 3023, 'Find Pattern in Infinite Stream I'),
  ]),
  family: 'string',
  catalogueIds: ['t0642'],
  fields: [
    { name: 'bits', label: 'Start of the stream', hint: '1 to 16 bits (0 and 1), no spaces. After these the stream repeats them forever.' },
    { name: 'pattern', label: 'Pattern', hint: '1 to 6 bits. It must appear inside the stream bits you typed.' },
  ],
  limits: 'Stream start of 1–16 bits; pattern of 1–6 bits that appears in it. (The original allows a pattern of up to 100 bits, found within the first 100,000 bits of the stream.)',
  parse(raw): Parsed<In> {
    const bits = bitString(raw['bits'], 'bits', MAX_STREAM);
    if (!bits.ok) return bits;
    const pattern = bitString(raw['pattern'], 'pattern', MAX_PATTERN);
    if (!pattern.ok) return pattern;
    if (!bits.input.join('').includes(pattern.input.join(''))) return err('pattern', 'The pattern must appear somewhere inside the stream bits, so the search is sure to end.');
    return { ok: true, input: { bits: bits.input, pattern: pattern.input } };
  },
  oracle({ bits, pattern }) {
    return bits.join('').indexOf(pattern.join(''));
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Keep every bit, compare the tail with the pattern',
    idea: 'Read bits one at a time into a growing list. Once the list holds at least m bits, compare its last m bits with the pattern, bit by bit. The first full match gives the answer. It remembers every bit and compares up to m bits per read.',
    watch: ['m', 'seen', 'start', 'k', 'stream.pos', 'this.pos', 'bit'],
    listing: `function solve({ bits, pattern }) {
  const stream = new InfiniteStream(bits);
  const m = pattern.length;
  const seen = [];
  while (true) {
    seen.push(stream.next());
    const start = seen.length - m;
    if (start < 0) {
      continue;
    }
    let k = 0;
    while (k < m && seen[start + k] === pattern[k]) {
      k++;
    }
    if (k === m) {
      return start;
    }
  }
}
${STREAM}`,
    notes: [
      header,
      N(2, 'Creates the stream object over the given bits.', 'In the real problem the platform supplies it; here this object plays that part.', 'new runs the InfiniteStream constructor.', 'Reading the bits array directly would break the one-bit-at-a-time rule.', 'Setting up a simulated API before using it.'),
      N(3, 'Stores the pattern length m.', 'A match needs at least m bits read, and m bits are compared each time.', 'pattern.length, read once.', 'Writing pattern.length everywhere works but reads longer.', 'Naming a size used in several places.'),
      N(4, 'Starts an empty list of every bit read, seen.', 'This version keeps the whole history so any window can be compared.', 'Bits are pushed in the order they arrive.', 'Keeping only the last m bits is enough; that is what the optimal version does in one number.', 'Buffering a stream in memory.'),
      N(5, 'Keeps reading forever; a return inside ends it.', 'The stream never ends, and the pattern is promised to appear, so the loop has no natural bound.', 'while (true) loops until the return on a match.', 'A bound on the number of reads would only protect against a broken promise.', 'Consuming an endless stream until a condition is met.'),
      N(6, 'Reads the next bit and adds it to seen.', 'Each new bit may complete a match ending here.', 'stream.next() returns one bit; push appends it.', 'Storing the bit in a variable first reads the same.', 'Pulling one item from a stream.'),
      N(7, 'Works out where a match ending at this bit would start, start.', 'The window to compare is the last m bits of seen.', 'start = seen.length - m.', 'Tracking the window with two indices works the same.', 'Placing a fixed-length window at the end of a buffer.'),
      N(8, 'Checks whether fewer than m bits have been read.', 'A window of m bits does not fit yet.', 'start is negative until seen holds m bits.', 'Reading m bits before the loop would avoid this test but duplicates the read code.', 'Waiting until a window is full.'),
      N(9, 'Skips to the next read.', 'There is nothing to compare yet.', 'continue jumps back to the top of the while loop.', 'Wrapping the comparison in an else block does the same.', 'Skipping the rest of a loop pass.'),
      N(11, 'Starts the compare position k at 0.', 'k counts how many leading pattern bits match the window.', 'It grows while bits agree.', 'Comparing two joined strings would hide the bit-by-bit work.', 'A cursor for comparing two sequences.'),
      N(12, 'Keeps going while bits match and the pattern is not finished.', 'The first mismatch rules this window out.', 'Both conditions are joined with &&; the bounds test comes first.', 'A for loop with a break on mismatch reads the same.', 'Comparing a window with a pattern.'),
      N(13, 'Moves to the next pattern bit.', 'This bit matched, so the next pair is compared.', 'k grows by one, to the next pair.', 'There is no shorter way to advance the cursor.', 'Advancing a compare cursor.'),
      N(15, 'Checks whether all m bits matched.', 'Only a full match is an answer.', 'k reached m only if no mismatch stopped it.', 'A matched flag set inside the loop would do the same.', 'Telling a full match from a partial one.'),
      N(16, 'Returns where the match starts.', 'Bits are read in order, so the first full match is the earliest one.', 'start is the index of the window\'s first bit.', 'Returning the end index would be off by m - 1.', 'Ending a search at the first hit.'),
      ...streamNotes(20),
    ],
    complexity: { time: 'O(n · m)', space: 'O(n)', reason: 'Up to m comparisons for each of the n bits read before the match, and every bit read is kept in the list.' },
  },
  optimal: {
    name: 'Rolling bit mask of the last m bits',
    idea: 'Read the pattern as a binary number, want. Keep the last m bits of the stream as another number, recent: shift it left by one, add the new bit, and cut it to m bits with a mask. When at least m bits have been read and recent equals want, the pattern has just ended. Each bit costs O(1) and nothing else is stored.',
    watch: ['m', 'full', 'want', 'k', 'bit', 'recent', 'index', 'stream.pos', 'this.pos'],
    listing: `function solve({ bits, pattern }) {
  const stream = new InfiniteStream(bits);
  const m = pattern.length;
  const full = 2 ** m - 1;
  let want = 0;
  for (let k = 0; k < m; k++) {
    want = want * 2 + pattern[k];
  }
  let recent = 0;
  let index = 0;
  while (true) {
    const bit = stream.next();
    recent = (recent * 2 + bit) & full;
    index++;
    if (index >= m && recent === want) {
      return index - m;
    }
  }
}
${STREAM}`,
    notes: [
      header,
      N(2, 'Creates the stream object over the given bits.', 'In the real problem the platform supplies it; here this object plays that part.', 'new runs the InfiniteStream constructor.', 'Reading the bits array directly would break the one-bit-at-a-time rule.', 'Setting up a simulated API before using it.'),
      N(3, 'Stores the pattern length m.', 'The mask, the start offset and the "enough bits yet" test all use it.', 'pattern.length, read once.', 'Writing pattern.length everywhere works but reads longer.', 'Naming a size used in several places.'),
      N(4, 'Builds full, a number whose lowest m bits are all 1.', 'ANDing with it keeps only the last m bits of recent.', '2 to the power m, minus 1: for m = 3 that is binary 111.', '(1 << m) - 1 is the same while m stays under 31; the power form reads plainer.', 'Making a bit mask of a given width.'),
      N(5, 'Starts want, the pattern read as a binary number, at 0.', 'Comparing two numbers is one step, instead of m bit comparisons.', 'The loop below adds the pattern bits one by one.', 'parseInt(pattern.join(\'\'), 2) gives the same number in one call.', 'Encoding a short bit string as an integer.'),
      N(6, 'Walks over the pattern bits, first to last.', 'The first pattern bit must end up as the highest bit of want.', 'k runs from 0 to m - 1.', 'Walking from the end would need powers of two instead of doubling.', 'Building a number digit by digit (Horner\'s rule).'),
      N(7, 'Shifts want left and adds this pattern bit.', 'Doubling makes room for one more bit at the bottom.', 'want = want * 2 + bit, the same as reading binary digits left to right.', 'A shift (<<) does the same for small m.', 'Horner\'s rule in base 2.'),
      N(9, 'Starts recent, the last m bits read, at 0.', 'It will be compared with want after every read.', 'Its value is the window of bits as a binary number.', 'Keeping the bits in an array is the brute force.', 'A rolling encoding of a sliding window.'),
      N(10, 'Starts the count of bits read, index, at 0.', 'A match is only real once m bits have been read, and the start is index - m.', 'It grows by one per read.', 'stream.pos holds the same value, but solve should not peek inside the stream.', 'Counting items consumed from a stream.'),
      N(11, 'Keeps reading forever; a return inside ends it.', 'The stream never ends, and the pattern is promised to appear.', 'while (true) loops until the return on a match.', 'A bound on reads would only guard against a broken promise.', 'Consuming an endless stream until a condition is met.'),
      N(12, 'Reads the next bit.', 'Each new bit may complete the pattern.', 'stream.next() returns 0 or 1.', 'There is no other way to see the stream.', 'Pulling one item from a stream.'),
      N(13, 'Slides the window: shift in the new bit and drop the oldest one.', 'recent must hold exactly the last m bits, so it can be compared with want.', 'Doubling and adding brings the bit in at the bottom; & full cuts off the bit that fell out at the top.', 'Subtracting the old top bit before doubling works without a mask.', 'Rolling a fixed-width window of bits.'),
      N(14, 'Counts the bit just read.', 'index tells whether m bits have arrived and where the window starts.', 'index grows by one.', 'Using the stream\'s own counter would peek inside the object.', 'Counting consumed items.'),
      N(15, 'Checks that the window is full and equals the pattern.', 'Before m reads, recent has leading zeros that were never read, so it could falsely match a pattern starting with 0.', 'Both tests joined with &&; the count test comes first.', 'Starting the compare only after reading m bits first would duplicate the read code.', 'Matching a rolling encoding against a target.'),
      N(16, 'Returns where the match starts.', 'The window covers the last m bits read, so it starts m bits back.', 'index - m is the 0-based start.', 'Returning index would be the end, one past the last bit.', 'Ending a search at the first hit.'),
      ...streamNotes(20),
    ],
    complexity: { time: 'O(n + m)', space: 'O(1)', reason: 'Building want takes m steps and each of the n bits read costs one shift, one mask and one compare; only a few numbers are kept. (For patterns longer than about 50 bits, use BigInt or two numbers, or KMP with O(m) memory.)' },
  },
  teaching: {
    statement: 'You get a stream of bits (each 0 or 1) that never ends, and a short bit pattern. You can only call next() on the stream to get the following bit; you cannot go back or look ahead. Return the index of the first bit where the pattern starts in the stream. The pattern is promised to appear.',
    inputFormat: 'bits: the start of the stream (the stream then repeats it forever). pattern: the bits to find.',
    outputFormat: 'One whole number: the 0-based index in the stream where the first occurrence of the pattern starts.',
    intuition: 'Only the last m bits ever matter. Pack them into one number: shift left, add the new bit, mask off everything above m bits. The pattern packs into a number the same way, so each check is a single comparison.',
    bruteForce: 'Store every bit read and, after each read, compare the last m bits with the pattern: O(n · m) time, O(n) memory.',
    optimal: 'Keep the last m bits as a rolling binary number and compare with the pattern\'s number after each read: O(n + m) time, O(1) memory for patterns that fit in a number.',
    edgeCases: ['A pattern of length 1 → the answer is the first index holding that bit.', 'A pattern starting with 0 → early windows with fewer than m bits must not count as matches.', 'Overlapping candidates, like pattern 0111 in 1110111 → the window must keep sliding, not jump ahead.', 'The match at index 0 → found on the m-th read.'],
    mistakes: ['Comparing before m bits are read, so a pattern like 00 matches the empty leading zeros.', 'Forgetting the mask, so recent keeps growing and never equals want again.', 'Returning the index of the last pattern bit instead of the first.'],
    hints: ['To decide about the next bit, which earlier bits do you still need?', 'How can m bits be held in one number and slid along with arithmetic?'],
    interview: 'Clarify the stream can only move forward and that the pattern is guaranteed. Start with the buffer-and-compare idea, then the rolling bit mask. For long patterns mention BigInt, a rolling hash, or KMP, which also runs in O(n + m).',
  },
  examples: [
    { name: 'Pattern in the middle', raw: { bits: '0010110', pattern: '101' }, why: 'Windows 001 and 010 fail; 101 starts at index 2.' },
    { name: 'Single bit', raw: { bits: '1', pattern: '1' }, why: 'The smallest case: the first read is already a match at index 0.' },
    { name: 'Overlap after a false start', raw: { bits: '1110111', pattern: '0111' }, why: 'The window slides one bit at a time; 0111 starts at index 3.' },
    { name: 'Leading zeros must not fool the check', raw: { bits: '0100', pattern: '00' }, why: 'After the first read the packed window is 0, the same as the pattern, but only one bit has arrived; the count test waits. Answer 2.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_STREAM);
    const bits: string[] = [];
    const ones = rand();
    for (let k = 0; k < len; k++) bits.push(rand() < ones ? '1' : '0');
    const m = randInt(rand, 1, Math.min(MAX_PATTERN, len));
    const at = randInt(rand, 0, len - m);
    return { bits: bits.join(''), pattern: bits.slice(at, at + m).join('') };
  },
});
