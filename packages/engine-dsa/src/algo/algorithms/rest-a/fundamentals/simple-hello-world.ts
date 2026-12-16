import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly text: string;
}

const ORIGINAL = 'Hello World';

const header = solveNote(
  'returns exactly what the screen shows after the program prints its one line',
  'text, the line to print ("Hello World" in the original)',
  'A plain function: one line goes out, so nothing needs a class.',
  'The very first program in any language, used to check that the tools work end to end.',
);

const PRINTABLE = /^[\x20-\x7e]+$/;

const POOL: ReadonlyArray<string> = ['Hello', 'World', 'hello', 'world', 'Hi', 'there', 'Good', 'day', 'code', 'runs', 'Odyssey'];

export const simpleHelloWorld = problem<In, string>({
  id: 'simple-hello-world',
  title: 'Simple Hello World',
  source: restCredit(1152, 'Simple Hello World', [tufPage('hello-world-1', 'Simple Hello World')]),
  family: 'string',
  catalogueIds: ['t1152'],
  fields: [{ name: 'text', label: 'Line to print', hint: 'Leave empty for the original task, which prints Hello World. Or type 1 to 40 plain characters to watch another line printed.' }],
  limits: 'Empty (the original: print Hello World) or one line of 1–40 printable characters. (The original reads no input and always prints Hello World; the optional line lets the printing be watched on other text.)',
  parse(raw): Parsed<In> {
    const t = (raw['text'] ?? '').trim();
    if (t.length === 0) return { ok: true, input: { text: ORIGINAL } };
    if (t.length > 40) return err('text', `The line has ${S(t.length)} characters; at most 40 are allowed.`);
    if (!PRINTABLE.test(t)) return err('text', 'The line holds a character that is not plain printable text (letters, digits, spaces, punctuation).');
    return { ok: true, input: { text: t } };
  },
  oracle({ text }) {
    return [...text, String.fromCharCode(10)].join('');
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const screen = typeof v['screen'] === 'string' ? v['screen'] : '';
    const done = Array.from({ length: Math.min(i ?? (screen.length > 0 ? input.text.length : 0), input.text.length) }, (_, k) => k);
    return textViz([
      { label: 'to print', text: input.text, hot: i !== null && i < input.text.length ? [i] : [], done },
      { label: 'screen', text: screen.replace(/\n$/, '') },
      { label: 'cursor row', text: screen.endsWith('\n') ? '▏' : '' },
    ]);
  },
  brute: {
    name: 'Print one character at a time',
    idea: 'Write the line to the screen one character after another, exactly as given, and finish with a line break. This is what a print call does inside; spelling it out shows that every letter, space and capital counts.',
    watch: ['screen', 'i'],
    listing: `function solve({ text }) {
  let screen = '';
  for (let i = 0; i < text.length; i++) {
    screen = screen + text[i];
  }
  screen = screen + '\\n';
  return screen;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty screen: nothing has been printed yet.', 'Every character printed is added to the end of what is already there.', 'screen is a text that grows as each character is written.', 'An array of characters joined at the end would also work.', 'Modelling console output as text that only ever grows.'),
      N(3, 'Visits the characters of the line from left to right.', 'They must appear on the screen in exactly this order.', 'i runs from 0 to the last index of text.', 'for...of over the text does the same; the index lets the picture mark the character.', 'Writing a string one character at a time.'),
      N(4, 'Writes character i at the cursor.', 'Printing puts each character right after the previous one, spaces included.', 'text[i] is appended to the end of screen.', 'putchar in C or System.out.print(c) in Java does exactly this.', 'Character-by-character output.'),
      N(6, 'Writes a line break after the last character.', 'The checker expects the line to end like any printed line.', 'The escape \\n is one character that moves the cursor to the next row.', 'println, print in Python and endl in C++ add it for you.', 'Ending a line of console output.'),
      N(7, 'Returns everything that was printed.', 'The checker compares it with the expected output, character by character.', 'screen holds the line followed by its line break.', 'Returning the line without the break would hide whether it was printed.', 'The end of any program that writes to the console.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the length of the line; each character is written once (repeated string joining can cost more in some languages).' },
  },
  optimal: {
    name: 'One print call',
    idea: 'Hand the whole line, followed by a line break, to a single print call. The screen shows the same characters as printing them one by one, with one call instead of one per character.',
    watch: ['screen'],
    listing: `function solve({ text }) {
  const screen = text + '\\n';
  return screen;
}`,
    notes: [
      header,
      N(2, 'Builds the printed line in one go: the text, then a line break.', 'That is exactly what one println (or print with \\n) shows.', 'String concatenation joins the text and the break.', 'A template string gives the same text.', 'The standard way to print a fixed message.'),
      N(3, 'Returns the printed text.', 'It is what the screen shows after the program runs.', 'screen is returned unchanged.', 'Printing it directly would show the same row.', 'The end of any program that writes to the console.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the length of the line; building the output copies each character once. For the fixed Hello World it is constant.' },
  },
  teaching: {
    statement: 'Write a program that prints the line Hello World. It reads no input. The output must match exactly: a capital H and a capital W, one space between the words, nothing before or after, and a line break at the end.',
    inputFormat: 'None in the original. Here: an optional line to print instead (leave it empty for Hello World).',
    outputFormat: 'The text the screen shows: the line followed by a line break.',
    intuition: 'A checker compares output character by character, so the only skill here is printing exactly what is asked: the same letters, the same capitals, the same spacing.',
    bruteForce: 'Print the characters one at a time and then a line break: O(L) calls for a line of length L.',
    optimal: 'One print call with the whole line (println, or print with \\n). Constant work for a fixed message.',
    edgeCases: ['The original: no input at all, Hello World is printed.', 'Two spaces inside the line must stay two spaces.', 'Lower-case hello world is a different output and would be judged wrong.'],
    mistakes: ['Writing hello world or Hello world: capital letters matter.', 'Adding quotation marks, a comma or an exclamation mark that the task did not ask for.', 'Printing extra text such as a prompt before the line.'],
    hints: ['Which function in your language prints text and ends the line?', 'Compare your output with the task letter by letter, including capitals and spaces.'],
    interview: 'Not an interview question, but it checks the habit interviews reward: reading the required output precisely and matching it exactly.',
  },
  examples: [
    { name: 'The original task', raw: { text: '' }, why: 'No input: the program prints Hello World and a line break.' },
    { name: 'Spacing kept', raw: { text: 'Hello  World' }, why: 'Two spaces in, two spaces out: printing never changes the text.' },
    { name: 'Another line', raw: { text: 'Good day, Odyssey!' }, why: 'Punctuation and capitals are printed exactly as given.' },
  ],
  generate(rand) {
    if (rand() < 0.3) return { text: '' };
    const words = randInt(rand, 1, 4);
    const line: string[] = [];
    for (let w = 0; w < words; w++) line.push(POOL[randInt(rand, 0, POOL.length - 1)] ?? 'Hi');
    return { text: line.join(' ') };
  },
});
