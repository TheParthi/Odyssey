import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly text: string;
}

const ORIGINAL = 'Welcome to TUF';

const header = solveNote(
  'calls a greet function that prints a message and returns nothing, then returns what the screen shows',
  'text, the message greet prints ("Welcome to TUF" in the original)',
  'A function with no return value: its whole effect is the printing it does.',
  'Helpers that only report, log or display something, where the caller needs no answer back.',
);

const PRINTABLE = /^[\x20-\x7e]+$/;

const POOL: ReadonlyArray<string> = ['Welcome', 'to', 'the', 'club', 'Hello', 'friend', 'Good', 'morning', 'Odyssey', 'team'];

export const greetingWithoutReturn = problem<In, string>({
  id: 'greeting-without-return',
  title: 'Greeting without return',
  source: restCredit(1212, 'Greeting without return', [tufPage('functions-1', 'Greeting without return')]),
  family: 'string',
  catalogueIds: ['t1212'],
  fields: [{ name: 'text', label: 'Message', hint: 'Leave empty for the original task, where greet prints Welcome to TUF. Or type 1 to 40 plain characters to watch greet print something else.' }],
  limits: 'Empty (the original: greet prints Welcome to TUF) or one message of 1–40 printable characters. (The original reads no input; the optional message only lets the printing be watched on other text.)',
  parse(raw): Parsed<In> {
    const t = (raw['text'] ?? '').trim();
    if (t.length === 0) return { ok: true, input: { text: ORIGINAL } };
    if (t.length > 40) return err('text', `The message has ${S(t.length)} characters; at most 40 are allowed.`);
    if (!PRINTABLE.test(t)) return err('text', 'The message holds a character that is not plain printable text (letters, digits, spaces, punctuation).');
    return { ok: true, input: { text: t } };
  },
  oracle({ text }) {
    return [...text, String.fromCharCode(10)].join('');
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const screen = typeof v['screen'] === 'string' ? v['screen'] : '';
    const printed = screen.replace(/\n$/, '').length;
    const done = Array.from({ length: Math.min(printed, input.text.length) }, (_, k) => k);
    return textViz([
      { label: 'message', text: input.text, hot: i !== null && i < input.text.length ? [i] : [], done },
      { label: 'screen', text: screen.replace(/\n$/, '') },
      { label: 'cursor row', text: screen.endsWith('\n') ? '▏' : '' },
    ]);
  },
  brute: {
    name: 'greet prints character by character',
    idea: 'Define greet with no parameters and no return statement. Inside, it writes the message to the screen one character at a time and then a line break. The caller just calls greet(); nothing comes back, and nothing needs to.',
    watch: ['screen', 'i'],
    listing: `function solve({ text }) {
  let screen = '';
  function greet() {
    for (let i = 0; i < text.length; i++) {
      screen = screen + text[i];
    }
    screen = screen + '\\n';
  }
  greet();
  return screen;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty screen.', 'Whatever greet prints is added to the end of it.', 'screen stands for the console: text that only grows.', 'Writing to a real console would show the same characters.', 'Modelling printed output so it can be checked.'),
      N(3, 'Defines greet: no parameters, no return value.', 'The task is to write a function whose only job is to print.', 'Declaring it does nothing yet; its body runs only when it is called.', 'In C++ or Java it would be declared void greet().', 'A procedure: a function used for its effect, not its result.'),
      N(4, 'Walks through the message from left to right.', 'Its characters must appear in exactly this order.', 'i runs from 0 to the last index of text.', 'for...of over the text does the same without an index.', 'Writing a string one character at a time.'),
      N(5, 'Prints character i at the cursor.', 'Printing places each character right after the previous one.', 'text[i] is appended to the end of screen.', 'putchar in C or System.out.print(c) in Java does exactly this.', 'Character-by-character output.'),
      N(7, 'Prints a line break after the message.', 'A printed line ends with one, and the checker expects it.', 'The escape \\n is one character that moves the cursor down.', 'println or endl adds it automatically.', 'Ending a line of console output.'),
      N(9, 'Calls greet and ignores its result.', 'greet returns nothing, so there is nothing to keep.', 'The call runs greet\'s body once; the printing is its effect.', 'Writing const r = greet(); would only store undefined.', 'Calling a void function as a statement.'),
      N(10, 'Returns everything that was printed.', 'The checker compares it with the expected output.', 'screen now holds the message and its line break.', 'A console program would simply end here.', 'Handing back the program\'s visible output.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the length of the message; each character is printed once. For the fixed message it is constant.' },
  },
  optimal: {
    name: 'greet makes one print call',
    idea: 'greet still takes nothing and returns nothing, but prints the whole message and the line break in one call. The screen shows exactly the same text with one print instead of one per character.',
    watch: ['screen'],
    listing: `function solve({ text }) {
  let screen = '';
  function greet() {
    screen = screen + text + '\\n';
  }
  greet();
  return screen;
}`,
    notes: [
      header,
      N(2, 'Starts with an empty screen.', 'Whatever greet prints is added to the end of it.', 'screen stands for the console: text that only grows.', 'Writing to a real console would show the same characters.', 'Modelling printed output so it can be checked.'),
      N(3, 'Defines greet: no parameters, no return value.', 'The task is to write a function whose only job is to print.', 'Declaring it does nothing yet; its body runs only when it is called.', 'In C++ or Java it would be declared void greet().', 'A procedure: a function used for its effect, not its result.'),
      N(4, 'Prints the whole message and a line break at once.', 'One print call shows the same text as many single characters.', 'The message and \\n are appended to the screen together.', 'cout << "..." << endl or println does this in one line.', 'Printing a fixed message.'),
      N(6, 'Calls greet and ignores its result.', 'greet returns nothing, so there is nothing to keep.', 'The call runs greet\'s body once; the printing is its effect.', 'Writing const r = greet(); would only store undefined.', 'Calling a void function as a statement.'),
      N(7, 'Returns everything that was printed.', 'The checker compares it with the expected output.', 'screen now holds the message and its line break.', 'A console program would simply end here.', 'Handing back the program\'s visible output.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'L is the length of the message; it is copied to the screen once. For the fixed message it is constant.' },
  },
  teaching: {
    statement: 'Write a function named greet that takes no arguments and returns nothing. When it is called it prints the line Welcome to TUF. The program calls greet once, so the output is exactly that line.',
    inputFormat: 'None in the original. Here: an optional message for greet to print instead (leave it empty for the original).',
    outputFormat: 'The text the screen shows: the message followed by a line break.',
    intuition: 'Not every function answers a question. A function with a void (empty) return type exists for what it does, here printing, and the caller simply calls it as a statement.',
    bruteForce: 'greet prints the message one character at a time, then a line break: O(L) print calls.',
    optimal: 'greet makes a single print call with the whole line. Constant work for the fixed message.',
    edgeCases: ['The original: no input, the message is Welcome to TUF.', 'Capitals and spaces must match exactly, so Welcome to tuf is wrong.', 'greet called once prints the message once; calling it twice would print it twice.'],
    mistakes: ['Returning the message from greet instead of printing it, so nothing appears.', 'Giving greet a parameter or a return type the task did not ask for.', 'Printing the message in main as well as in greet, so it appears twice.'],
    hints: ['What return type does a function have when it gives nothing back?', 'Where does the printing happen: inside greet or where it is called?'],
    interview: 'Not an interview question, but it fixes the difference between a function\'s effect (printing) and its result (a returned value), which matters as soon as functions are combined.',
  },
  examples: [
    { name: 'The original task', raw: { text: '' }, why: 'No input: greet prints Welcome to TUF and a line break.' },
    { name: 'Another message', raw: { text: 'Hello, friend!' }, why: 'greet prints whatever it was written to print, punctuation included.' },
    { name: 'Spacing kept', raw: { text: 'Good  morning' }, why: 'Two spaces in the message stay two spaces on the screen.' },
  ],
  generate(rand) {
    if (rand() < 0.3) return { text: '' };
    const words = randInt(rand, 1, 4);
    const line: string[] = [];
    for (let w = 0; w < words; w++) line.push(POOL[randInt(rand, 0, POOL.length - 1)] ?? 'Hi');
    return { text: line.join(' ') };
  },
});
