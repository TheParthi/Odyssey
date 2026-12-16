import type { LineNote, Parsed, Viz } from '../../../types.js';
import { word } from '../../../inputs.js';
import { textViz, type TextRow } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly bits: number[];
  readonly pattern: number[];
}

const MAX_STREAM = 20;
const MAX_PATTERN = 8;

const header = solveNote(
  'returns the index in an endless bit stream where the pattern first starts, reading one bit at a time',
  'bits (only used to build the stand-in stream) and pattern',
  'A plain function drives the stream; the InfiniteStream class plays the object the judge would pass in.',
  'Finding a long marker in live data: a frame header in a serial line, a signature in a packet capture.',
);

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

/** Notes for the stand-in stream class; `c` is the line of `class InfiniteStream {`. */
function streamNotes(c: number): LineNote[] {
  return [
    N(c, 'Declares InfiniteStream, a stand-in for the judge\'s stream.', 'The real stream hides its bits; next() is the only door, and it never goes back.', 'The class exists as soon as the listing loads, before solve runs.', 'A generator function could model the same endless source.', 'Faking an API you can only pull from.'),
    N(c + 1, 'Creates a stream over the typed bits.', 'The stream must remember how far it has been read.', 'Runs once, when solve calls new InfiniteStream(bits).', 'Passing a cursor around by hand would let the caller peek.', 'An object that owns a read cursor.'),
    N(c + 2, 'Keeps the bits inside the stream object.', 'Only next() reads them; solve never looks at this field.', 'A plain field assignment.', 'Copying them is pointless since nothing changes them.', 'Hiding the data behind an API.'),
    N(c + 3, 'Sets the read cursor to 0.', 'No bit has been handed out yet.', 'pos counts bits already returned.', 'Removing bits from the front of an array would cost more per read.', 'A forward-only read cursor.'),
    N(c + 5, 'Declares next, which hands out one bit.', 'It is the only way the solver may read the stream.', 'Each call returns the bit at the cursor and moves on.', 'Handing out blocks of bits would be a different API.', 'A pull-one-item interface.'),
    N(c + 6, 'Picks the bit at the cursor, cycling through the typed bits forever.', 'The stream must never run out, so it starts over after the last typed bit.', 'The cursor modulo the length wraps back to 0.', 'Returning zeros after the typed bits would also be endless.', 'Making a finite list behave like an endless source.'),
    N(c + 7, 'Advances the cursor by one.', 'The next call must return the following bit.', 'pos grows by one.', 'Slicing the array on every call would copy it for nothing.', 'Moving a read cursor forward.'),
    N(c + 8, 'Returns the bit to the caller.', 'Each bit reaches the caller exactly once, in order.', 'The value is always 0 or 1.', 'JavaScript iterators return {value, done}; this stream never ends, so a bare bit is enough.', 'Finishing a pull call.'),
  ];
}

function picture(v: Vars, input: In): Viz {
  const posRaw = typeof v['stream.pos'] === 'number' ? v['stream.pos'] : v['this.pos'];
  const pos = typeof posRaw === 'number' ? posRaw : 0;
  const shown = Math.min(pos, input.bits.length);
  const rows: TextRow[] = [{ label: 'stream', text: input.bits.join(''), done: Array.from({ length: shown }, (_, k) => k), hot: shown > 0 ? [shown - 1] : [] }];
  const matched = typeof v['matched'] === 'number' ? v['matched'] : typeof v['k'] === 'number' ? v['k'] : 0;
  rows.push({ label: 'pattern', text: input.pattern.join(''), done: Array.from({ length: Math.min(matched, input.pattern.length) }, (_, k) => k) });
  const lps = v['lps'];
  if (Array.isArray(lps)) rows.push({ label: 'lps', text: lps.map((x) => (typeof x === 'number' && x < 10 ? S(x) : '+')).join('') });
  const last = v['last'];
  if (Array.isArray(last)) rows.push({ label: 'last m', text: last.map((x) => S(x)).join('') });
  return textViz(rows, 'stream bits read so far are marked; pattern bits matched so far are marked');
}

function bitString(raw: string | undefined, field: string, max: number): Parsed<number[]> {
  const w = word(raw, field, { min: 1, max, alphabet: /^[01]+$/, describe: 'the bits 0 and 1' });
  if (!w.ok) return w;
  return { ok: true, input: w.input.split('').map(Number) };
}

export const findPatternInInfiniteStreamII = problem<In, number>({
  id: 'find-pattern-in-infinite-stream-ii',
  title: 'Find Pattern in Infinite Stream II',
  source: restCredit(571, 'Find Pattern in Infinite Stream II', [
    tufPage('find-pattern-in-infinite-stream-ii', 'Find Pattern in Infinite Stream II'),
    doocs(3037, 'Find Pattern in Infinite Stream II'),
    leetcode('find-pattern-in-infinite-stream-ii', 3037, 'Find Pattern in Infinite Stream II'),
  ]),
  family: 'string',
  catalogueIds: ['t0571'],
  fields: [
    { name: 'bits', label: 'Start of the stream', hint: `1 to ${S(MAX_STREAM)} bits (0 and 1), no spaces. The stream repeats them forever.` },
    { name: 'pattern', label: 'Pattern', hint: `1 to ${S(MAX_PATTERN)} bits. It must appear inside the stream bits you typed.` },
  ],
  limits: `Stream start of 1–${S(MAX_STREAM)} bits; pattern of 1–${S(MAX_PATTERN)} bits that appears in it. (The original allows far longer patterns — too long to pack into one number — found within the first 100,000 bits.)`,
  parse(raw): Parsed<In> {
    const bits = bitString(raw['bits'], 'bits', MAX_STREAM);
    if (!bits.ok) return bits;
    const pattern = bitString(raw['pattern'], 'pattern', MAX_PATTERN);
    if (!pattern.ok) return pattern;
    if (!bits.input.join('').includes(pattern.input.join(''))) return err('pattern', 'The pattern must appear inside the stream bits you typed, so the search is sure to stop.');
    return { ok: true, input: { bits: bits.input, pattern: pattern.input } };
  },
  oracle({ bits, pattern }) {
    return bits.join('').indexOf(pattern.join(''));
  },
  format: (o) => S(o),
  pic: picture,
  brute: {
    name: 'Keep the last m bits, compare them all after every read',
    idea: 'Hold the last m bits read in a small list: push the new bit, drop the oldest once the list is longer than m. After each read, compare the list with the pattern bit by bit. Memory is only O(m), but each read can cost m comparisons, so the time is O(n · m) — painful when the pattern is long.',
    watch: ['m', 'last', 'index', 'k', 'stream.pos', 'this.pos', 'bit'],
    listing: `function solve({ bits, pattern }) {
  const stream = new InfiniteStream(bits);
  const m = pattern.length;
  const last = [];
  let index = 0;
  while (true) {
    last.push(stream.next());
    index++;
    if (last.length > m) {
      last.shift();
    }
    if (last.length < m) {
      continue;
    }
    let k = 0;
    while (k < m && last[k] === pattern[k]) {
      k++;
    }
    if (k === m) {
      return index - m;
    }
  }
}
${STREAM}`,
    notes: [
      header,
      N(2, 'Builds the stand-in stream over the typed bits.', 'The judge would hand this object over; here solve makes it.', 'new runs the InfiniteStream constructor below.', 'Indexing bits directly would break the read-once rule.', 'Setting up a simulated API.'),
      N(3, 'Stores the pattern length m.', 'The window size and the final offset both depend on it.', 'pattern.length, read once.', 'Repeating pattern.length works but is noisier.', 'Naming a size used several times.'),
      N(4, 'Starts last, the list of the most recent bits, empty.', 'A match ending at the newest bit can only involve the last m bits.', 'It never holds more than m bits.', 'Keeping every bit read would need O(n) memory for no gain.', 'A fixed-size sliding window over a stream.'),
      N(5, 'Starts index, the count of bits read, at 0.', 'The answer is where the match starts: index - m.', 'It grows by one per read.', 'Reading stream.pos would peek inside the stream object.', 'Counting items pulled from a stream.'),
      N(6, 'Reads forever; the return inside ends the loop.', 'The stream is endless and the pattern is promised to appear.', 'while (true) runs until a match returns.', 'A read limit would only guard a broken promise.', 'Consuming an endless source until a hit.'),
      N(7, 'Reads the next bit and appends it to last.', 'The new bit may complete the pattern.', 'stream.next() returns 0 or 1; push adds it at the end.', 'Storing it in a variable first reads the same.', 'Pulling one item into a window.'),
      N(8, 'Counts the bit just read.', 'index is needed to report the start of the match.', 'index grows by one.', 'Using last.length would stop working once the window is full.', 'Counting consumed items.'),
      N(9, 'Checks whether the window grew past m bits.', 'Only the last m bits can belong to a match ending now.', 'At most one extra bit, since one is added per read.', 'A circular buffer with a head index avoids moving bits.', 'Bounding a sliding window.'),
      N(10, 'Drops the oldest bit from the front.', 'It is now more than m bits back and can no longer matter.', 'shift removes index 0 and moves the rest down, O(m) work.', 'A ring buffer would drop it in O(1).', 'Sliding a window forward.'),
      N(12, 'Checks whether fewer than m bits have arrived yet.', 'A shorter window cannot hold the whole pattern.', 'True only for the first m - 1 reads.', 'Reading m bits before the loop would avoid this test but duplicate code.', 'Waiting for a window to fill.'),
      N(13, 'Skips to the next read.', 'There is nothing to compare yet.', 'continue jumps back to the top of the outer loop.', 'An else block around the comparison works the same.', 'Skipping the rest of a loop pass.'),
      N(15, 'Starts the compare position k at 0.', 'k counts how many leading bits of the window agree with the pattern.', 'The inner loop pushes it forward.', 'Joining both to strings and comparing hides the per-bit cost.', 'A cursor for comparing two sequences.'),
      N(16, 'Keeps comparing while bits agree and the pattern is not used up.', 'The first difference rules this window out.', 'Bounds test first, then the bit test, joined with &&.', 'A for loop with break on mismatch is the same.', 'Comparing a window to a pattern.'),
      N(17, 'Moves to the next pair of bits.', 'This pair of bits matched, so the next pair is compared.', 'k grows by one, pointing at the next pair.', 'Nothing shorter advances the cursor.', 'Advancing a compare cursor.'),
      N(19, 'Checks whether all m bits matched.', 'Only a complete match is an answer.', 'k reaches m only if no difference stopped it.', 'A boolean flag set in the loop would do the same.', 'Telling a full match from a partial one.'),
      N(20, 'Returns where the match starts.', 'Bits are read in order, so this is the earliest match.', 'The window covers the last m reads, so it starts at index - m.', 'Returning index would give the position after the match.', 'Ending a search at the first hit.'),
      ...streamNotes(24),
    ],
    complexity: { time: 'O(n · m)', space: 'O(m)', reason: 'Each of the n bits read can trigger up to m comparisons (and shift moves up to m bits); only the last m bits are kept.' },
  },
  optimal: {
    name: 'KMP: never re-read, fall back along the pattern',
    idea: 'First compute lps for the pattern: for each prefix, the length of its longest proper prefix that is also its suffix. Then read the stream once, keeping matched = how many pattern bits currently line up. On a mismatch, matched falls back to lps[matched - 1] instead of starting over, because those bits are already known to match. Each bit is handled in amortised O(1), memory is O(m), and no huge numbers are needed, so it works for patterns of any length.',
    watch: ['m', 'lps', 'len', 'k', 'matched', 'index', 'bit', 'stream.pos', 'this.pos'],
    listing: `function solve({ bits, pattern }) {
  const stream = new InfiniteStream(bits);
  const m = pattern.length;
  const lps = [0];
  let len = 0;
  for (let k = 1; k < m; k++) {
    while (len > 0 && pattern[k] !== pattern[len]) {
      len = lps[len - 1];
    }
    if (pattern[k] === pattern[len]) {
      len++;
    }
    lps.push(len);
  }
  let matched = 0;
  let index = 0;
  while (true) {
    const bit = stream.next();
    index++;
    while (matched > 0 && bit !== pattern[matched]) {
      matched = lps[matched - 1];
    }
    if (bit === pattern[matched]) {
      matched++;
    }
    if (matched === m) {
      return index - m;
    }
  }
}
${STREAM}`,
    notes: [
      header,
      N(2, 'Builds the stand-in stream over the typed bits.', 'The judge would hand this object over; here solve makes it.', 'new runs the InfiniteStream constructor below.', 'Indexing bits directly would break the read-once rule.', 'Setting up a simulated API.'),
      N(3, 'Stores the pattern length m.', 'The table size, the match test and the start offset use it.', 'pattern.length, read once.', 'Repeating pattern.length works but is noisier.', 'Naming a size used several times.'),
      N(4, 'Starts the lps table with 0 for the one-bit prefix.', 'A single bit has no proper prefix that is also a suffix.', 'lps[k] will hold the border length of pattern[0..k].', 'Filling an array of m zeros first and assigning by index works too.', 'The first entry of the KMP failure table.'),
      N(5, 'Starts len, the current border length, at 0.', 'It is the length of the longest prefix that ends at the bit before k.', 'It grows by one on a match and falls back on a mismatch.', 'Reading lps[k - 1] each time instead of a variable is the same value.', 'The running border while building the table.'),
      N(6, 'Walks the pattern from its second bit.', 'Each prefix length gets its own lps entry.', 'k runs from 1 to m - 1.', 'Computing each border by brute force costs O(m²).', 'Building the KMP failure table.'),
      N(7, 'Falls back while the next bit does not extend the current border.', 'A shorter border may still be extendable by pattern[k].', 'len > 0 is tested first so lps[len - 1] is never read at -1.', 'Restarting len at 0 would miss shorter borders and break KMP.', 'Following failure links.'),
      N(8, 'Shrinks len to the next shorter border.', 'The border of the border is the next candidate that also ends here.', 'lps[len - 1] is the border of the prefix of length len.', 'Decreasing len by one is wrong: that prefix may not be a suffix.', 'Jumping along the failure chain.'),
      N(10, 'Checks whether pattern[k] extends the border.', 'If it does, the border for this prefix is one longer.', 'pattern[len] is the bit right after the current border.', 'Skipping the test would give wrong borders after a full fallback.', 'Extending a border by one bit.'),
      N(11, 'Grows the border by one.', 'The prefix of length len + 1 now matches the suffix ending at k.', 'len grows by one.', 'There is no shorter way to record it.', 'Extending a border.'),
      N(13, 'Records the border length for the prefix ending at k.', 'The scan falls back to it after a mismatch at position k + 1.', 'push appends, so lps[k] = len.', 'Assigning lps[k] = len on a pre-sized array is the same.', 'Saving one failure-table entry.'),
      N(15, 'Starts matched, the number of pattern bits lined up, at 0.', 'It is the only state the scan needs besides the table.', 'It rises on a matching bit and falls back on a mismatch.', 'Keeping the last m bits is the brute force.', 'The KMP automaton state.'),
      N(16, 'Starts index, the count of bits read, at 0.', 'The answer is the start of the match: index - m.', 'It grows by one per read.', 'Reading stream.pos would peek inside the stream object.', 'Counting items pulled from a stream.'),
      N(17, 'Reads forever; the return inside ends the loop.', 'The stream is endless and the pattern is promised to appear.', 'while (true) runs until a match returns.', 'A read limit would only guard a broken promise.', 'Consuming an endless source until a hit.'),
      N(18, 'Reads the next bit.', 'Each bit is seen once and never again.', 'stream.next() returns 0 or 1.', 'There is no other way to see the stream.', 'Pulling one item from a stream.'),
      N(19, 'Counts the bit just read.', 'index tells where the match starts once it completes.', 'index grows by one.', 'Using the stream\'s own counter would peek inside it.', 'Counting consumed items.'),
      N(20, 'Falls back while the new bit cannot extend the current match.', 'A shorter partial match, already known to fit, may accept this bit.', 'matched > 0 is tested first so lps[matched - 1] stays in range.', 'Dropping matched to 0 would miss overlapping matches.', 'Following failure links during a search.'),
      N(21, 'Shrinks matched to the longest border of the matched part.', 'Those bits are the end of what was just read and the start of the pattern, so they still line up.', 'matched takes lps[matched - 1].', 'Re-reading old bits is impossible in a stream, so this is the only way.', 'Jumping along the failure chain.'),
      N(23, 'Checks whether the new bit is the next pattern bit.', 'If so, the partial match grows.', 'pattern[matched] is the bit the match needs next.', 'Without the test a mismatch at matched = 0 would count as a match.', 'Advancing the KMP automaton.'),
      N(24, 'Grows matched by one.', 'One more pattern bit lines up with the stream.', 'matched grows by one.', 'There is no shorter way to record it.', 'Advancing the KMP automaton.'),
      N(26, 'Checks whether the whole pattern has lined up.', 'A full match ends at the bit just read.', 'matched equals m only after m bits lined up in a row.', 'Checking inside the previous if is the same, since only it raises matched.', 'Detecting the accepting state.'),
      N(27, 'Returns where the match starts.', 'The match covers the last m bits read.', 'index - m is the 0-based start.', 'Returning index would be the position after the match.', 'Ending a search at the first hit.'),
      ...streamNotes(31),
    ],
    complexity: { time: 'O(n + m)', space: 'O(m)', reason: 'Building lps takes O(m) amortised; each of the n bits read raises matched at most once, so the fallbacks total at most n. Only the m-entry table is stored.' },
  },
  teaching: {
    statement: 'An endless stream sends bits (0 or 1) that you can only read in order with next(); you cannot go back. Given a bit pattern that may be long (far too long to pack into one machine number), return the 0-based index of the stream bit where the pattern first begins. The pattern is promised to show up.',
    inputFormat: 'bits: the start of the stream, which then repeats forever. pattern: the bits to find, guaranteed to appear inside bits.',
    outputFormat: 'One whole number: the 0-based stream index where the first copy of the pattern begins.',
    intuition: 'When a partial match breaks, the bits just read are not wasted: the matched part\'s longest prefix-that-is-also-a-suffix is still lined up. KMP precomputes that for every prefix, so the scan never needs to look back at the stream.',
    bruteForce: 'Keep the last m bits and compare them with the pattern after every read: O(n · m) time, O(m) memory.',
    optimal: 'KMP: build the lps table in O(m), then scan the stream once, falling back along lps on a mismatch: O(n + m) time, O(m) memory.',
    edgeCases: ['A one-bit pattern → the answer is the first index holding that bit; lps is just [0].', 'A pattern that overlaps itself, like 0010 → after a mismatch the scan keeps a partial match instead of restarting.', 'The match at index 0 → found on the m-th read.', 'Long patterns (the original allows many more bits) → a rolling bit mask in one number overflows; KMP or a rolling hash is needed.'],
    mistakes: ['Resetting matched to 0 on a mismatch, which misses matches that overlap a failed attempt.', 'Packing the pattern into one JavaScript number, which loses precision past 53 bits.', 'Reading lps[matched - 1] when matched is 0.'],
    hints: ['After a mismatch, which of the bits you just read could still be the start of the pattern?', 'Can you work that out from the pattern alone, before reading the stream?'],
    interview: 'Point out what changed from part I: the pattern no longer fits in a machine word. Offer KMP (exact, O(m) memory) or a rolling hash with a modulus (needs care about collisions). Explain lps on a small pattern before coding.',
  },
  examples: [
    { name: 'Self-overlapping pattern', raw: { bits: '1000100101', pattern: '0010' }, why: 'A third 0 breaks the partial match 00; KMP keeps the overlap and finds 0010 at index 2. Building lps also needs a fallback.' },
    { name: 'One bit', raw: { bits: '0', pattern: '0' }, why: 'The smallest case: the first read matches, answer 0.' },
    { name: 'Longer pattern after near misses', raw: { bits: '10101011010101110', pattern: '10101110' }, why: 'Several long partial matches fail before the real one at index 9.' },
  ],
  generate(rand) {
    const len = randInt(rand, 1, MAX_STREAM);
    const ones = rand();
    const bits: string[] = [];
    for (let k = 0; k < len; k++) bits.push(rand() < ones ? '1' : '0');
    const m = randInt(rand, 1, Math.min(MAX_PATTERN, len));
    const at = randInt(rand, 0, len - m);
    return { bits: bits.join(''), pattern: bits.slice(at, at + m).join('') };
  },
});
