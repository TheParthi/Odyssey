import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly line: string;
}

const TITLE = 'Read and Print a Complete Line';
const MAX = 16;
const POOL = 'aB 7!?  xZ.';

const header = solveNote(
  'reads one whole line from the input stream and returns it, unchanged, followed by a newline',
  'line, the text typed on the single input line (spaces included)',
  'The stream is modelled as the line plus the newline the Enter key adds; the returned text is what gets printed.',
  'Reading names, addresses or sentences where spaces are part of the value.',
);

const show = (t: string): string => t.replace(/\n/g, '⏎').replace(/ /g, '␣');

export const readAndPrintACompleteLine = problem<In, string>({
  id: 'read-and-print-a-complete-line',
  title: TITLE,
  source: restCredit(1456, TITLE, [tufPage('read-and-print-a-complete-line', TITLE)]),
  family: 'string',
  catalogueIds: ['t1456'],
  fields: [{ name: 'line', label: 'Input line', hint: `0 to ${S(MAX)} printable characters; leading, trailing and repeated spaces are kept.` }],
  limits: `0–${S(MAX)} printable ASCII characters (codes 32–126), spaces included. (The original allows up to 100,000; ${S(MAX)} keeps every step readable.)`,
  parse(raw): Parsed<In> {
    const line = raw['line'] ?? '';
    if (line.length > MAX) return err('line', `${S(line.length)} characters is over the limit of ${S(MAX)}.`);
    if (!/^[\x20-\x7E]*$/.test(line)) return err('line', 'Only printable ASCII characters (letters, digits, symbols and spaces) on one line are accepted.');
    return { ok: true, input: { line } };
  },
  oracle({ line }) {
    return [line, ''].join('\n');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const stream = typeof v['stream'] === 'string' ? v['stream'] : `${input.line}\n`;
    const i = typeof v['i'] === 'number' ? v['i'] : typeof v['end'] === 'number' ? v['end'] : -1;
    const out = typeof v['out'] === 'string' ? v['out'] : typeof v['got'] === 'string' ? v['got'] : '';
    const done = Array.from({ length: Math.max(0, Math.min(out.length, stream.length)) }, (_, k): number => k);
    return textViz([
      { label: 'stream', text: show(stream), hot: i >= 0 && i < stream.length ? [i] : [], done },
      { label: 'read so far', text: show(out) },
    ], 'input stream (␣ space, ⏎ newline) and the text read from it');
  },
  brute: {
    name: 'Read one character at a time until the newline',
    idea: 'Treat the input as a stream that ends the line with a newline. Take characters one by one, appending each to the result, and stop at the newline. Spaces are ordinary characters here, so they are all kept. Finally print the result with its own newline.',
    watch: ['stream', 'out', 'i'],
    listing: `function solve({ line }) {
  const stream = line + '\\n';
  let out = '';
  let i = 0;
  while (stream[i] !== '\\n') {
    out += stream[i];
    i++;
  }
  return out + '\\n';
}`,
    notes: [
      header,
      N(2, 'Builds the input stream: the typed line and its newline.', 'Pressing Enter puts a newline after the text; reading must stop there.', 'Concatenates line with a single newline character.', 'A real program reads from standard input instead of building the stream.', 'Modelling console input as a string to step through.'),
      N(3, 'Starts with nothing read.', 'Characters will be appended one at a time.', 'An empty string that grows by one character per pass.', 'Collecting characters in an array and joining at the end also works.', 'Accumulating a result while scanning input.'),
      N(4, 'Points at the first character of the stream.', 'Reading starts at the very beginning, before any space.', 'i is the position of the next character to read.', 'Skipping leading spaces here would change the line, which is not allowed.', 'A read cursor, like getchar keeping its place.'),
      N(5, 'Keeps reading while the current character is not the newline.', 'The newline marks the end of the line and is not part of it.', 'Compares stream[i] with the newline character before each pass.', 'Stopping at a space instead is what word-by-word reading does, and it loses text.', 'Reading up to a delimiter.'),
      N(6, 'Appends the current character to the result.', 'Every character, space or symbol, belongs to the line.', 'out grows by stream[i].', 'Dropping spaces or changing case would break the exact echo.', 'Copying input to output unchanged.'),
      N(7, 'Moves to the next character.', 'Without moving, the loop would read the same character forever.', 'Increments i by one.', 'Forgetting this line causes an endless loop.', 'Advancing a cursor in a scan.'),
      N(9, 'Returns the line read, followed by a newline, as the printed output.', 'Printing a line ends it with a newline, just like the input did.', 'Concatenates out with one newline character.', 'Leaving out the newline prints the same text but not a finished line.', 'Echoing a line back to standard output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Each of the n characters is read and appended once; the copy holds n characters.' },
  },
  optimal: {
    name: 'Read the whole line in one call',
    idea: 'Use the library way to read a full line: find where the newline is and take everything before it in one step, as getline does in C++. Spaces stay because nothing splits on them. Then print it with a newline.',
    watch: ['stream', 'end', 'got'],
    listing: `function solve({ line }) {
  const stream = line + '\\n';
  const end = stream.indexOf('\\n');
  const got = stream.slice(0, end);
  return got + '\\n';
}`,
    notes: [
      header,
      N(2, 'Builds the input stream: the typed line and its newline.', 'The newline is where the line reading call will stop.', 'Concatenates line with a single newline character.', 'In C++ the stream would be std::cin rather than a built string.', 'Modelling console input as a string.'),
      N(3, 'Finds the position of the newline that ends the line.', 'Everything before it, and nothing after it, is the line.', 'indexOf scans for the first newline and returns its position.', 'Searching for a space instead would stop at the first word.', 'Locating a delimiter, as getline does internally.'),
      N(4, 'Takes every character before the newline as the line.', 'This is the complete line, spaces and all, in one step.', 'slice(0, end) copies the characters 0 to end - 1.', 'Reading with cin >> word would stop at the first space and lose the rest.', 'Reading a full line with getline or input().'),
      N(5, 'Returns the line with a newline, as the printed output.', 'Printing it exactly is the whole task.', 'Concatenates got with one newline character.', 'Trimming got first would drop spaces the task says to keep.', 'Echoing input to output.'),
    ],
    complexity: { time: 'O(n)', space: 'O(n)', reason: 'Finding the newline and copying the line each touch the n characters once.' },
  },
  teaching: {
    statement: 'Read one line of text from the input and print it back exactly as it was typed, then end the output line. Spaces at the start, at the end and in the middle are part of the line and must be kept; the line may also be empty.',
    inputFormat: 'line: one line of 0 or more printable characters, spaces allowed.',
    outputFormat: 'The same line followed by a newline (shown here as a quoted string with \\n).',
    intuition: 'The newline is the only thing that ends a line. Reading word by word stops at spaces, so the whole line must be read up to the newline instead.',
    bruteForce: 'Read character by character until the newline, appending each: O(n).',
    optimal: 'Read the full line in one library call (getline in C++, input() in Python) and print it: O(n).',
    edgeCases: ['An empty line: print just the newline.', 'Leading and trailing spaces: they are kept, not trimmed.', 'Several spaces in a row: they are not collapsed into one.'],
    mistakes: ['Using cin >> s, which reads only up to the first space.', 'Trimming or collapsing spaces before printing.', 'Mixing cin >> n and getline so that getline reads an empty leftover line.'],
    hints: ['What character tells you that the line has ended?', 'Which input call stops at spaces, and which one does not?'],
    interview: 'A basics question about input. Mention the difference between word and line reading, and the leftover-newline trap when mixing them in C++.',
  },
  examples: [
    { name: 'Two words', raw: { line: 'Good  morning' }, why: 'Two spaces in the middle must both survive.' },
    { name: 'Padded', raw: { line: '  x7! ' }, why: 'Leading and trailing spaces are part of the line.' },
    { name: 'Empty line', raw: { line: '' }, why: 'The newline comes first, so nothing is read and only a newline is printed.' },
  ],
  generate(rand) {
    const n = rand() < 0.15 ? 0 : randInt(rand, 1, MAX);
    let s = '';
    for (let k = 0; k < n; k++) s += POOL[randInt(rand, 0, POOL.length - 1)] ?? ' ';
    return { line: s };
  },
});
