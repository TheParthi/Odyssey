import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

interface In {
  readonly file: string;
}

const TITLE = 'Read a Score File (Odyssey original)';
const MAX_LINES = 20;
const MAX_CHARS = 400;

const source: SourceCredit = {
  credit: '"Read a Score File" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (File Handling)" row (t1060), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (File Handling)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-file-handling', relation: 'related' }],
  opened: false,
};

type Kind = 'ignored' | 'record' | 'skipped';

/** How one raw line of the file is treated (the oracle's own rules). */
function kindOf(raw: string): { kind: Kind; score: number } {
  const line = raw.trim();
  if (line === '' || line.startsWith('#')) return { kind: 'ignored', score: 0 };
  const m = /^([^,]*),([^,]*)$/.exec(line);
  if (m === null) return { kind: 'skipped', score: 0 };
  const name = (m[1] ?? '').trim();
  const score = (m[2] ?? '').trim();
  if (name.length === 0 || !/^\d+$/.test(score) || Number(score) > 100) return { kind: 'skipped', score: 0 };
  return { kind: 'record', score: Number(score) };
}

const header = solveNote(
  'reads a text file of "name,score" lines and returns how many records were read, how many lines were skipped as malformed, and the total of the scores',
  'file, the whole text of the file (lines separated by newline characters)',
  'The file arrives as one string, the way a program sees it after opening it; the work is reading it line by line.',
  'Importing CSV exports, log files and configuration files, where some lines are comments, blank or broken.',
);

/** One row per line of the file: its text and how it was treated, for the lines already read. */
function picture(v: Vars, input: In): Viz {
  const lines = input.file.split('\n');
  let at = lines.length;
  if (typeof v['k'] === 'number') at = v['k'];
  else if (typeof v['pos'] === 'number') at = input.file.slice(0, v['pos']).split('\n').length - 1;
  const rows = lines.map((l, j) => [l.replace(/ /g, '␣'), j < at ? kindOf(l).kind : '']);
  return gridViz(rows, {
    rowLabels: lines.map((_, j) => `line ${S(j + 1)}`),
    colLabels: ['text (␣ is a space)', 'treated as'],
    tones: rows.map((r, j) => [j === at ? 'on' : 'plain', r[1] === 'record' ? 'done' : r[1] === 'skipped' ? 'off' : 'muted']),
    current: at < rows.length ? [at, 0] : null,
    depsLabel: `records ${typeof v['records'] === 'number' ? S(v['records']) : '0'}, total ${typeof v['total'] === 'number' ? S(v['total']) : '0'}`,
  });
}

export const parseScoreFile = problem<In, string>({
  id: 'parse-score-file',
  title: TITLE,
  source,
  family: 'string',
  catalogueIds: ['t1060'],
  fields: [{ name: 'file', label: 'File contents', hint: `Up to ${S(MAX_LINES)} lines (${S(MAX_CHARS)} characters) such as "ann,90". Blank lines and lines starting with # are ignored.`, multiline: true }],
  limits: `A file of at most ${S(MAX_LINES)} lines and ${S(MAX_CHARS)} characters, printable ASCII only; the empty file is allowed. A score is a whole number from 0 to 100. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const file = (raw['file'] ?? '').replace(/\r\n?/g, '\n');
    if (file.length > MAX_CHARS) return err('file', `${S(file.length)} characters is over the limit of ${S(MAX_CHARS)}.`);
    const lines = file.split('\n');
    if (lines.length > MAX_LINES) return err('file', `${S(lines.length)} lines is over the limit of ${S(MAX_LINES)}.`);
    if (!lines.every((l) => /^[\x20-\x7E]*$/.test(l))) return err('file', 'Only printable ASCII characters (letters, digits, symbols and spaces) are accepted; tabs are not.');
    return { ok: true, input: { file } };
  },
  oracle({ file }) {
    let records = 0;
    let skipped = 0;
    let total = 0;
    for (const l of file.split('\n')) {
      const k = kindOf(l);
      if (k.kind === 'record') {
        records += 1;
        total += k.score;
      } else if (k.kind === 'skipped') skipped += 1;
    }
    return `records ${S(records)}, skipped ${S(skipped)}, total ${S(total)}`;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'Reopen the file and count down to line k, for every k',
    idea: 'Write a helper readLine(k) that, like reopening a file and reading from the top, splits the whole text into lines and returns line k. Call it for k = 0, 1, 2 … and handle each line. Each line is right, but every call reads the entire file again, so a file of L lines and C characters costs about L × C character reads.',
    watch: ['k', 'line', 'records', 'skipped', 'total'],
    listing: `function solve({ file }) {
  function readLine(k) {
    return file.split('\\n')[k];
  }
  const count = file.split('\\n').length;
  let records = 0;
  let skipped = 0;
  let total = 0;
  for (let k = 0; k < count; k++) {
    const line = readLine(k).trim();
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const parts = line.split(',');
    const name = parts[0].trim();
    const score = parts.length === 2 ? parts[1].trim() : '';
    if (name === '' || !/^\\d+$/.test(score) || Number(score) > 100) {
      skipped++;
      continue;
    }
    records++;
    total += Number(score);
  }
  return 'records ' + records + ', skipped ' + skipped + ', total ' + total;
}`,
    notes: [
      header,
      N(2, 'Enters readLine(k), which returns line k of the file, counting from 0.', 'It behaves like opening the file afresh and reading down to line k.', 'k is the line number asked for.', 'Keeping a cursor between calls, as the optimal version does, avoids starting over.', 'Random access to lines of a text file.'),
      N(3, 'Splits the whole file into lines and returns the one at index k.', 'Lines end at newline characters, so splitting on them gives the lines.', 'The full split runs on every call: this is the hidden repeated cost.', 'Splitting once outside the loop and reusing the array would fix it.', 'Re-reading data instead of keeping your place.'),
      N(5, 'Counts the lines in the file.', 'The loop needs to know when the file ends.', 'A file with n newline characters has n + 1 lines; the empty file has one empty line.', 'Reading until readLine returns undefined is the same end test.', 'Finding the end of the input.'),
      N(6, 'Starts the record count at 0.', 'No valid line has been read yet.', 'records grows by one per accepted line.', 'Keeping a list of the records is needed only to print them.', 'A counter for accepted input.'),
      N(7, 'Starts the skipped count at 0.', 'Malformed lines must be counted, not just dropped.', 'skipped grows by one per rejected line.', 'Stopping at the first bad line is the strict alternative; this reader is forgiving.', 'A counter for rejected input.'),
      N(8, 'Starts the score total at 0.', 'Scores of accepted lines are added here.', 'A whole number; at most 20 × 100 here.', 'Computing the total at the end from a list is the same.', 'A running total.'),
      N(9, 'Visits every line number k from the first to the last.', 'Each line is read and handled once.', 'k runs from 0 to count - 1.', 'A while loop around a reading cursor is the usual file-reading shape.', 'Line-by-line processing.'),
      N(10, 'Reads line k and trims spaces at both ends.', 'Spaces around a line should not decide whether it is valid.', 'readLine re-splits the whole file; trim removes leading and trailing spaces.', 'Not trimming would make "  ann,90" a different case from "ann,90".', 'Normalising a raw input line.'),
      N(11, 'Checks for a blank line or a comment line starting with #.', 'Those lines carry no record and are not errors either.', 'Both tests run on the trimmed line.', 'Counting them as skipped would blame the file for harmless lines.', 'Ignoring comments and blank lines.'),
      N(12, 'Moves on to the next line.', 'Nothing in this line needs counting.', 'continue jumps to the next pass.', 'Wrapping the rest of the body in an else works the same.', 'Early exit from one loop pass.'),
      N(14, 'Splits the line at commas into its fields.', 'A record is exactly two fields: a name and a score.', '"ann,90" gives ["ann", "90"]; a line with no comma gives one field.', 'A full CSV reader would also handle quoted commas; this file format has none.', 'Splitting a delimited line into fields.'),
      N(15, 'Takes the first field, trimmed, as the name.', 'The name must not be empty.', 'parts[0] always exists because split returns at least one piece.', 'Allowing an empty name would accept lines such as ",90".', 'Reading a field by position.'),
      N(16, 'Takes the second field, trimmed, as the score text, but only if there are exactly two fields.', 'One field or three fields are both malformed; an empty score text will fail the next check.', 'A conditional expression gives "" for the wrong field count.', 'Checking parts.length separately in the next if would say the same thing.', 'Guarding against a wrong field count.'),
      N(17, 'Checks whether the line is malformed: empty name, a score that is not digits, or a score above 100.', 'Only well-formed lines may change the totals.', '/^\\d+$/ accepts digits only, so "-5", "9.5" and "abc" all fail; Number then checks the range.', 'Number(score) alone would accept "" (as 0) and " 1e2", which is why the digit test comes first.', 'Validating a parsed field.'),
      N(18, 'Counts the line as skipped.', 'A broken line is reported, not silently lost.', 'skipped increases by one.', 'Collecting the line numbers would let a report point at them.', 'Recording rejected input.'),
      N(19, 'Moves on to the next line.', 'A malformed line contributes nothing else.', 'continue jumps to the next pass.', 'Throwing an error here would make the reader strict.', 'Early exit from one loop pass.'),
      N(21, 'Counts the line as a record.', 'It passed every check.', 'records increases by one.', 'Storing { name, score } would be needed to print a table.', 'Counting accepted input.'),
      N(22, 'Adds the score to the total.', 'The total covers accepted records only.', 'Number turns the digit text into a number.', 'parseInt(score, 10) gives the same value for digit-only text.', 'Accumulating a field across records.'),
      N(24, 'Returns the summary line.', 'It reports what was read, what was rejected and the total.', 'The + operator joins the counts into one string.', 'A template literal would read the same.', 'Producing a summary of a file import.'),
    ],
    complexity: { time: 'O(L · C)', space: 'O(C)', reason: 'L lines, and readLine splits the whole C-character file for each of them; each split builds a copy of the file\'s lines.' },
  },
  optimal: {
    name: 'Read sequentially with a cursor, one line at a time',
    idea: 'Keep a cursor pos at the start of the next unread line. Find the next newline from pos, take the text up to it as the current line, and move pos just past the newline. Handle the line and repeat until pos runs past the end. Every character is read once, and only the current line is held at a time: this is how buffered readers walk a file.',
    watch: ['pos', 'line', 'records', 'skipped', 'total'],
    listing: `function solve({ file }) {
  let records = 0;
  let skipped = 0;
  let total = 0;
  let pos = 0;
  while (pos <= file.length) {
    const stop = file.indexOf('\\n', pos);
    const end = stop === -1 ? file.length : stop;
    const line = file.slice(pos, end).trim();
    pos = end + 1;
    if (line === '' || line.startsWith('#')) {
      continue;
    }
    const parts = line.split(',');
    const name = parts[0].trim();
    const score = parts.length === 2 ? parts[1].trim() : '';
    if (name === '' || !/^\\d+$/.test(score) || Number(score) > 100) {
      skipped++;
      continue;
    }
    records++;
    total += Number(score);
  }
  return 'records ' + records + ', skipped ' + skipped + ', total ' + total;
}`,
    notes: [
      header,
      N(2, 'Starts the record count at 0.', 'No valid line has been read yet.', 'records grows by one per accepted line.', 'Keeping a list of the records is needed only to print them.', 'A counter for accepted input.'),
      N(3, 'Starts the skipped count at 0.', 'Malformed lines must be counted, not just dropped.', 'skipped grows by one per rejected line.', 'Stopping at the first bad line is the strict alternative.', 'A counter for rejected input.'),
      N(4, 'Starts the score total at 0.', 'Scores of accepted lines are added here.', 'A whole number; at most 20 × 100 here.', 'Computing the total at the end from a list is the same.', 'A running total.'),
      N(5, 'Puts the read cursor at the start of the file.', 'pos always marks the first character of the next unread line.', 'pos is an index into the file text.', 'A real program gets this behaviour from a buffered reader\'s readLine.', 'A file position, like a file pointer.'),
      N(6, 'Keeps reading while the cursor has not run past the end.', 'Using <= lets the last line (even an empty one after a final newline) be read.', 'After the last line pos becomes file.length + 1 and the loop ends.', 'pos < file.length would miss an empty last line, which is harmless here but wrong for counting lines.', 'Reading until end of file.'),
      N(7, 'Finds the next newline at or after the cursor.', 'The current line ends there.', 'indexOf returns -1 when there is no newline left.', 'Scanning character by character finds the same place.', 'Locating a line delimiter.'),
      N(8, 'Sets end to the newline position, or to the end of the file for the last line.', 'The last line of a file often has no newline after it.', 'A conditional expression handles the -1 case.', 'Appending a newline to the text first would remove this special case.', 'Handling a missing final delimiter.'),
      N(9, 'Takes the text between the cursor and end, trimmed, as the current line.', 'This is one line of the file, read once.', 'slice copies only this line, not the whole file.', 'Not trimming would make "  ann,90" a different case from "ann,90".', 'Reading one record from a stream.'),
      N(10, 'Moves the cursor just past the newline.', 'The next pass must start on the next line.', 'end + 1 skips the newline character itself.', 'Forgetting this line would read the same line forever.', 'Advancing a file position.'),
      N(11, 'Checks for a blank line or a comment line starting with #.', 'Those lines carry no record and are not errors either.', 'Both tests run on the trimmed line.', 'Counting them as skipped would blame the file for harmless lines.', 'Ignoring comments and blank lines.'),
      N(12, 'Moves on to the next line.', 'Nothing in this line needs counting.', 'continue jumps to the next pass; pos has already moved.', 'Updating pos at the bottom of the loop would make continue skip it, a classic bug.', 'Early exit from one loop pass.'),
      N(14, 'Splits the line at commas into its fields.', 'A record is exactly two fields: a name and a score.', '"ann,90" gives ["ann", "90"]; a line with no comma gives one field.', 'A full CSV reader would also handle quoted commas; this format has none.', 'Splitting a delimited line into fields.'),
      N(15, 'Takes the first field, trimmed, as the name.', 'The name must not be empty.', 'parts[0] always exists because split returns at least one piece.', 'Allowing an empty name would accept lines such as ",90".', 'Reading a field by position.'),
      N(16, 'Takes the second field, trimmed, as the score text, but only if there are exactly two fields.', 'One field or three fields are both malformed.', 'A conditional expression gives "" for the wrong field count, which fails the next check.', 'Checking parts.length in the next if says the same thing.', 'Guarding against a wrong field count.'),
      N(17, 'Checks whether the line is malformed: empty name, a score that is not digits, or a score above 100.', 'Only well-formed lines may change the totals.', '/^\\d+$/ accepts digits only; Number then checks the range.', 'Number(score) alone would accept "" as 0, which is why the digit test comes first.', 'Validating a parsed field.'),
      N(18, 'Counts the line as skipped.', 'A broken line is reported, not silently lost.', 'skipped increases by one.', 'Collecting the line numbers would let a report point at them.', 'Recording rejected input.'),
      N(19, 'Moves on to the next line.', 'A malformed line contributes nothing else.', 'continue jumps to the next pass.', 'Throwing an error here would make the reader strict.', 'Early exit from one loop pass.'),
      N(21, 'Counts the line as a record.', 'It passed every check.', 'records increases by one.', 'Storing { name, score } would be needed to print a table.', 'Counting accepted input.'),
      N(22, 'Adds the score to the total.', 'The total covers accepted records only.', 'Number turns the digit text into a number.', 'parseInt(score, 10) gives the same value for digit-only text.', 'Accumulating a field across records.'),
      N(24, 'Returns the summary line.', 'It reports what was read, what was rejected and the total.', 'The + operator joins the counts into one string.', 'A template literal would read the same.', 'Producing a summary of a file import.'),
    ],
    complexity: { time: 'O(C)', space: 'O(w)', reason: 'Each of the C characters is passed over once by indexOf and slice; only the current line (at most w characters) is held at a time.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (File Handling)" row, which has no public statement; it is not TakeUForward\'s problem. You are given the full text of a file. Each line should be a record "name,score". Read the file line by line, trimming spaces at both ends of each line. Ignore blank lines and lines starting with #. A record is valid when it has exactly one comma, a non-empty name (after trimming) and a score (after trimming) made only of digits with a value from 0 to 100; any other line is skipped. Return "records R, skipped S, total T", where T is the sum of the valid scores.',
    inputFormat: 'file: the file\'s text, up to 20 lines and 400 printable characters; it may be empty and may end with a newline.',
    outputFormat: 'One line: "records R, skipped S, total T".',
    intuition: 'A file is one long string with newline characters marking where lines end. Keep your place with a cursor, cut out one line at a time, and decide for each line: ignore it, reject it, or count it.',
    bruteForce: 'A readLine(k) helper that re-splits the whole file for every line: correct, but O(L · C) work for L lines and C characters.',
    optimal: 'One cursor and indexOf("\\n") per line, slicing each line once: O(C) time, holding only the current line.',
    edgeCases: ['The empty file: one empty line, ignored, so "records 0, skipped 0, total 0".', 'A final newline creates an empty last line, which is ignored, not skipped.', 'Spaces around fields such as " bo , 75 " are trimmed, so the line is valid.', 'Score 100 is valid, 101 is skipped, and so are "-5", "9.5" and an empty score.', 'Two commas, as in "eve,1,2", make the line malformed.'],
    mistakes: ['Counting comment or blank lines as skipped.', 'Using Number(score) alone, which turns "" into 0 and accepts it.', 'Forgetting the last line because it has no newline after it.', 'Moving the cursor after a continue, so the loop never advances.'],
    hints: ['Where does each line end, and what about the last one?', 'Which three outcomes can a line have?', 'What does Number("") return, and why does that matter here?'],
    interview: 'Talk about streaming versus loading a whole file, buffered readers (BufferedReader.readLine in Java, getline in C++, iterating a file object in Python), closing files (try-with-resources, with), CRLF line endings, and being forgiving versus strict with malformed records.',
  },
  examples: [
    { name: 'A mixed file', raw: { file: '# class scores\nann,90\n\n bo , 75 \ncy,abc\ndee,101\neve,1,2\nfay,0\n' }, why: 'Three records (90 + 75 + 0 = 165); "abc", 101 and the extra comma are skipped; the comment, the blank line and the final empty line are ignored.' },
    { name: 'Empty file', raw: { file: '' }, why: 'One empty line, ignored: records 0, skipped 0, total 0.' },
    { name: 'No final newline', raw: { file: 'zed,100\n,40\nkay;50' }, why: 'The last line has no newline and is still read; an empty name and a semicolon instead of a comma are both skipped.' },
  ],
  generate(rand) {
    const names = ['ann', 'bo', 'cy', 'dee', 'eve', 'fay'];
    const pick = (): string => names[randInt(rand, 0, names.length - 1)] ?? 'ann';
    const n = randInt(rand, 0, rand() < 0.8 ? 6 : MAX_LINES - 1);
    const lines = Array.from({ length: n }, (): string => {
      const r = rand();
      if (r < 0.45) return `${pick()},${S(randInt(rand, 0, 100))}`;
      if (r < 0.55) return ` ${pick()} , ${S(randInt(rand, 0, 100))} `;
      if (r < 0.62) return '';
      if (r < 0.68) return '# note';
      if (r < 0.74) return `${pick()},${S(randInt(rand, 101, 999))}`;
      if (r < 0.8) return `${pick()};${S(randInt(rand, 0, 100))}`;
      if (r < 0.86) return `,${S(randInt(rand, 0, 100))}`;
      if (r < 0.92) return `${pick()},${S(randInt(rand, 0, 9))},${S(randInt(rand, 0, 9))}`;
      return `${pick()},-${S(randInt(rand, 1, 9))}`;
    });
    return { file: lines.join('\n') + (rand() < 0.3 ? '\n' : '') };
  },
});
