import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly lines: string[];
}

const header = solveNote(
  'returns exactly what the screen shows after the given lines are printed, each on a line of its own',
  'lines, the sentences to print in order',
  'A plain function: some text goes in and the screen contents come out, so nothing needs a class.',
  'Any program that writes a report, a menu or a message of several lines to the console.',
);

const PRINTABLE = /^[\x20-\x7e]+$/;

function parseLines(raw: string | undefined, field: string): Parsed<string[]> {
  const ls = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (ls.length === 0) return err(field, 'Type 1 to 5 lines of text, one sentence per line.');
  if (ls.length > 5) return err(field, `${S(ls.length)} lines given; at most 5 are allowed.`);
  for (const [k, l] of ls.entries()) {
    if (l.length > 40) return err(field, `Line ${S(k + 1)} has ${S(l.length)} characters; at most 40 are allowed.`);
    if (!PRINTABLE.test(l)) return err(field, `Line ${S(k + 1)} holds a character that is not plain printable text (letters, digits, spaces, punctuation).`);
  }
  return { ok: true, input: ls };
}

const POOL: ReadonlyArray<string> = ['Good', 'morning', 'code', 'daily', 'learn', 'print', 'lines', 'Step', 'one', 'two', 'ready', 'go', 'test', 'it', 'well', 'Hi', 'there'];

export const multiLineOutput = problem<In, string>({
  id: 'multi-line-output',
  title: 'Multi Line Output',
  source: restCredit(1154, 'Multi Line Output', [tufPage('hello-world-2', 'Multi Line Output')]),
  family: 'string',
  catalogueIds: ['t1154'],
  fields: [{ name: 'lines', label: 'Lines to print', hint: '1 to 5 lines, one sentence per line, each at most 40 plain characters. Blank lines are skipped.', multiline: true }],
  limits: '1–5 lines of 1–40 printable characters. (The original prints two fixed sentences and reads no input; here you choose the sentences so the printing can be watched on any text.)',
  parse(raw): Parsed<In> {
    const l = parseLines(raw['lines'], 'lines');
    if (!l.ok) return l;
    return { ok: true, input: { lines: l.input } };
  },
  oracle({ lines }) {
    return lines.map((l) => `${l}\n`).join('');
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const screen = typeof v['screen'] === 'string' ? v['screen'] : '';
    const shown = screen.split('\n');
    return textViz([
      ...input.lines.map((l, k) => ({ label: `line ${S(k + 1)}`, text: l, hot: i === k ? Array.from({ length: l.length }, (_, j) => j) : [], done: i !== null && k < i ? Array.from({ length: l.length }, (_, j) => j) : [] })),
      ...shown.map((t, k) => ({ label: k === shown.length - 1 ? 'cursor row' : `screen ${S(k + 1)}`, text: t })),
    ]);
  },
  brute: {
    name: 'One print call per line',
    idea: 'Print the lines one by one: write the sentence, then write a line break so the next sentence starts on a fresh row. One output call (or two) per line, like calling println once for every sentence.',
    watch: ['i', 'screen'],
    listing: `function solve({ lines }) {
  let screen = '';
  for (let i = 0; i < lines.length; i++) {
    screen = screen + lines[i];
    screen = screen + '\\n';
  }
  return screen;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty screen: nothing has been printed yet.', 'Every print adds to the end of what is already on the screen.', 'screen is a text that grows as each piece is written.', 'A list of rows would also work; one text shows the line breaks exactly as printed.', 'Modelling console output as text that only ever grows.'),
      N(3, 'Visits the lines in the order they must appear.', 'The screen shows the sentences top to bottom in the order they are printed.', 'i runs from the first line (0) to the last one.', 'for...of over lines would do the same; the index lets the picture mark the current line.', 'Printing a list of items, one per row.'),
      N(4, 'Writes the current sentence at the cursor.', 'Printing puts the characters right after whatever was printed before.', 'The text of lines[i] is appended to the end of screen.', 'print(lines[i]) in most languages does exactly this and nothing more.', 'Any print call that does not end the line by itself.'),
      N(5, 'Writes a line break so the next sentence starts on a new row.', 'Without it the next sentence would continue on the same row, glued to this one.', 'The escape sequence \\n is one character that moves the cursor to the start of the next row.', 'println, print(...) in Python and endl in C++ add this break for you.', 'Ending every line of console output.'),
      N(7, 'Returns everything that was printed.', 'The checker compares this text with the expected screen, character by character.', 'screen holds every sentence, each followed by its line break.', 'Returning the list of lines would hide whether the breaks were really printed.', 'The end of any program that writes its answer to the console.'),
    ],
    complexity: { time: 'O(T)', space: 'O(T)', reason: 'T is the total number of characters printed; each is written once (repeated string joining can cost more in some languages).' },
  },
  optimal: {
    name: 'One print call with line breaks inside',
    idea: 'Build the whole output once, with a line break written as the escape \\n between the sentences and after the last one, and hand it to a single print call. One call means one trip to the console instead of one per line.',
    watch: ['screen'],
    listing: `function solve({ lines }) {
  const screen = lines.join('\\n') + '\\n';
  return screen;
}`,
    notes: [
      header,
      N(2, 'Builds the whole printed text in one go.', 'The lines must appear one per row; a line break between them and one at the end gives exactly that.', 'join puts \\n between neighbouring lines; one more \\n ends the last line.', 'Printing each line separately gives the same screen with more calls.', 'Writing a block of output at once, as a buffered writer does.'),
      N(3, 'Returns the printed text.', 'It is what one print call would show on the screen.', 'screen is returned unchanged.', 'Printing it directly would show the same rows.', 'The end of any program that writes its answer to the console.'),
    ],
    complexity: { time: 'O(T)', space: 'O(T)', reason: 'T is the total number of characters; join copies each one once into the result text.' },
  },
  teaching: {
    statement: 'Print some sentences so that each one appears on a line of its own, in the order given. The output must match exactly: same letters, same spaces, same punctuation, and a line break after every sentence.',
    inputFormat: 'lines: one to five sentences, each typed on its own line.',
    outputFormat: 'The text the screen shows: every sentence followed by a line break.',
    intuition: 'Printing writes characters where the cursor is. A sentence alone leaves the cursor at the end of its row, so a line break (the escape \\n, or println) is what moves the next sentence down to a new row.',
    bruteForce: 'Call print once per sentence and once more for each line break (or println once per sentence). O(T) characters written in total.',
    optimal: 'Join the sentences with \\n, add one more \\n, and print the result with a single call. Still O(T), but only one output call.',
    edgeCases: ['A single sentence: it still needs its line break at the end.', 'Sentences with several spaces inside keep every space exactly.', 'Punctuation such as "!" or "." is part of the sentence and must be printed.'],
    mistakes: ['Using print instead of println, so all sentences end up on one row.', 'Adding extra spaces or quotation marks around the sentences.', 'Changing capital letters or punctuation; the checker compares characters exactly.'],
    hints: ['What does your language print after a sentence when you use println instead of print?', 'Which single character moves the cursor to the next row?'],
    interview: 'A warm-up: show that you know the difference between print and println, and that "\\n" is one character. Mention that one big print is faster than many small ones when the output is long.',
  },
  examples: [
    { name: 'Two sentences', raw: { lines: 'Good morning!\nTime to write some code.' }, why: 'The original task: two sentences, each on its own row.' },
    { name: 'A single line', raw: { lines: 'Just one line here.' }, why: 'Even one sentence ends with a line break.' },
    { name: 'Five short lines', raw: { lines: 'Step 1: read\nStep 2: think\nStep 3: code\nStep 4: test\nStep 5: ship' }, why: 'The most lines allowed: every one needs its own break.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const out: string[] = [];
    for (let k = 0; k < n; k++) {
      const words = randInt(rand, 1, 5);
      const line: string[] = [];
      for (let w = 0; w < words; w++) line.push(POOL[randInt(rand, 0, POOL.length - 1)] ?? 'go');
      out.push(line.join(' ') + (rand() < 0.5 ? '.' : '!'));
    }
    return { lines: out.join('\n') };
  },
});
