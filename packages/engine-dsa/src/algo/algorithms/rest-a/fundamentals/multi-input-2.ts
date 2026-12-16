import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly stdin: string;
}

const header = solveNote(
  'reads a full name (which may hold spaces) from the first line and an age from the second, and returns the two printed lines',
  'stdin, the two typed lines joined by a line break',
  'A plain function: the typed text goes in and the printed text comes out, so nothing needs a class.',
  'Any form that asks for a value with spaces in it, such as a full name or an address, followed by a number.',
);

const show = (s: string): string => s.replace(/ /g, '·').replace(/\n/g, '⏎');

function parseStdin(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').replace(/\r/g, '').replace(/\n+$/, '');
  if (s.trim().length === 0) return err(field, 'Type a full name on the first line and an age on the second, for example "Ana Maria Ruiz" then 40.');
  const lines = s.split('\n');
  if (lines.length !== 2) return err(field, `Found ${S(lines.length)} lines; type exactly two: the full name, then the age.`);
  const [name, age] = lines as [string, string];
  if (!/^[A-Za-z]+( +[A-Za-z]+)*$/.test(name)) return err(field, `The name line "${name}" should be English letters and spaces, starting and ending with a letter.`);
  if (name.length > 20) return err(field, `The name has ${S(name.length)} characters; keep it to 20 or fewer.`);
  if (!/^\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 100) return err(field, `The age line "${age}" should be a whole number from 1 to 100, with nothing else on it.`);
  return { ok: true, input: s };
}

export const multiInput2 = problem<In, string>({
  id: 'multi-input-2',
  title: 'Multi Input 2',
  source: restCredit(1160, 'Multi Input 2', [tufPage('input-3', 'Multi Input 2')]),
  family: 'string',
  catalogueIds: ['t1160'],
  fields: [{ name: 'stdin', label: 'Typed input', hint: 'Line 1: a full name, letters and spaces (up to 20 characters). Line 2: an age from 1 to 100.', multiline: true }],
  limits: 'A full name of English letters and spaces (at most 20 characters, starting and ending with a letter) and an age from 1 to 100 (the original age range). Trailing line breaks are ignored.',
  parse(raw): Parsed<In> {
    const s = parseStdin(raw['stdin'], 'stdin');
    if (!s.ok) return s;
    return { ok: true, input: { stdin: s.input } };
  },
  oracle({ stdin }) {
    const cut = stdin.indexOf('\n');
    return `${stdin.slice(0, cut)}\n${Number(stdin.slice(cut + 1)).toFixed(0)}`;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const lines = Array.isArray(v['lines']) ? (v['lines'] as unknown[]).map(S) : [];
    return textViz([
      { label: 'typed', text: show(input.stdin), hot: i === null || i >= input.stdin.length ? [] : [i], done: i === null ? [] : Array.from({ length: Math.min(i, input.stdin.length) }, (_, k) => k) },
      { label: 'lines', text: lines.map(show).join(' | ') },
      { label: 'name', text: typeof v['name'] === 'string' ? show(v['name']) : '' },
      { label: 'age', text: typeof v['age'] === 'number' ? S(v['age']) : '' },
      { label: 'printed', text: typeof v['printed'] === 'string' ? show(v['printed']) : '' },
    ]);
  },
  brute: {
    name: 'Read the first line character by character',
    idea: 'Copy characters into the name until the line break, spaces included, because the whole first line is the name. Step over the line break, then build the age digit by digit from the rest, and print the two values on two lines.',
    watch: ['name', 'i', 'age', 'printed'],
    listing: `function solve({ stdin }) {
  let name = '';
  let i = 0;
  while (stdin[i] !== '\\n') {
    name = name + stdin[i];
    i++;
  }
  i++;
  let age = 0;
  while (i < stdin.length) {
    age = age * 10 + (stdin.charCodeAt(i) - 48);
    i++;
  }
  const printed = name + '\\n' + age;
  return printed;
}`,
    notes: [
      header,
      N(2, 'Starts the name empty.', 'The name is collected one character at a time from the first line.', 'An empty string that grows as characters are copied.', 'Remembering where the line ends and slicing once would copy less.', 'Reading a whole line by hand, as a line reader does.'),
      N(3, 'Puts the reading position i at the first typed character.', 'The text is read from the start, left to right.', 'i is an index into the typed text.', 'A for...of loop would hide where the first line ends.', 'Any hand-written scan over text.'),
      N(4, 'Keeps copying until the line break is reached.', 'The full name ends only at the end of its line; spaces inside it are part of it.', 'Compares the current character with the newline character; the input always has one.', 'Stopping at a space instead would read only the first word of the name.', 'Reading up to the end of a line, like nextLine or input().'),
      N(5, 'Copies this character, space or letter, onto the name.', 'Everything before the line break belongs to the name.', 'String concatenation adds the character on the right.', 'Collecting characters in an array and joining once is faster for long lines.', 'Building a line character by character.'),
      N(6, 'Moves to the next character of the first line.', 'Without it the loop would copy the same character forever.', 'i grows by one each time.', 'Nothing simpler moves the reading position forward.', 'Advancing a reading position.'),
      N(8, 'Steps over the line break itself.', 'The line break separates the two values and belongs to neither.', 'i grows by one, landing on the first digit of the age.', 'Leaving it would make the age reader see a non-digit first.', 'Consuming the end-of-line marker, the step nextInt skips and nextLine does not.'),
      N(9, 'Starts the age at 0, before any digit is read.', 'Each digit of the second line is appended to it.', 'A running number that begins empty.', 'Starting from the first digit would need a special case.', 'Building a number from its digits, left to right.'),
      N(10, 'Keeps reading while characters are left.', 'The rest of the text is the age line, made only of digits.', 'i runs from the first digit to the end of the text.', 'A for loop over i would do the same; while matches "read until done".', 'Reading the last token of the input.'),
      N(11, 'Appends this digit to the age.', 'Multiplying by 10 shifts the digits already read one place left.', 'charCodeAt(i) - 48 turns "0" to "9" into 0 to 9.', 'Number(stdin[i]) also converts a digit, at a small cost per call.', 'Turning text into an integer by hand.'),
      N(12, 'Moves to the next digit.', 'Without it the loop would read the same digit forever.', 'i grows by one each time.', 'Nothing simpler moves the reading position forward.', 'Advancing a reading position inside a number.'),
      N(14, 'Writes the two output lines: the name, a line break, the age.', 'Each value must be printed on its own line, the name exactly as typed.', 'Adding the number to a string writes it in plain decimal, dropping leading zeros.', 'Two separate print calls would show the same thing on screen.', 'Printing several values on separate lines.'),
      N(15, 'Returns the printed text.', 'This is exactly what the program would show on the screen.', 'printed holds both lines joined by a newline.', 'Returning the two values separately would hide the line layout.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(L²)', space: 'O(L)', reason: 'Each of the L characters is visited once, but growing the name by concatenation can copy it each time, so up to L² work in the worst case.' },
  },
  optimal: {
    name: 'Read whole lines',
    idea: 'Split the typed text at line breaks: the first line, spaces and all, is the name, and the second line is parsed as the age. A line reader (nextLine, input(), getline) does exactly this.',
    watch: ['lines', 'name', 'age', 'printed'],
    listing: `function solve({ stdin }) {
  const lines = stdin.split('\\n');
  const name = lines[0];
  const age = parseInt(lines[1], 10);
  const printed = name + '\\n' + age;
  return printed;
}`,
    notes: [
      header,
      N(2, 'Cuts the typed text into its lines.', 'The name may hold spaces, so it must be read as a whole line, not as words.', 'split at the newline character gives one string per line.', 'Splitting on all blanks would break the full name into pieces.', 'Reading line-based input, like nextLine or input().'),
      N(3, 'Takes the first line as the full name.', 'The whole first line, spaces included, is the name.', 'lines[0] is the text before the first line break.', 'Joining the words of a token split would lose repeated spaces.', 'Reading a value that may contain spaces.'),
      N(4, 'Turns the second line into the age as a number.', 'The age is an integer; reading it as one drops leading zeros.', 'parseInt with base 10 reads the digits of the line.', 'Number(lines[1]) gives the same here.', 'Reading an integer that sits on its own line.'),
      N(5, 'Writes the two output lines: the name, a line break, the age.', 'Each value must be printed on its own line.', 'Adding the number to a string writes it in plain decimal.', 'Two separate print calls show the same thing on screen.', 'Printing several values on separate lines.'),
      N(6, 'Returns the printed text.', 'It is exactly what would appear on the screen.', 'printed holds both lines joined by a newline.', 'Printing directly would give the same visible result.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Splitting looks at each of the L typed characters once; the two lines together hold at most L characters.' },
  },
  teaching: {
    statement: 'A person types their full name on one line (it may contain spaces, such as a first and last name) and their age on the next line. Read both and print the name on one line and the age on the next.',
    inputFormat: 'stdin: two lines. Line 1: the full name, English letters and spaces. Line 2: a whole number age from 1 to 100.',
    outputFormat: 'Two lines: the full name exactly as typed, then the age as a plain number. (Shown here in quotes with \\n for the line break.)',
    intuition: 'A word reader stops at the first space, so it would read only "Ana" from "Ana Maria". The name has to be read as a whole line; only the age can be read as a single token.',
    bruteForce: 'Copy characters into the name until the line break, step over it, then build the age digit by digit. O(L) visits, though repeated string growth can cost up to O(L²).',
    optimal: 'Read lines: the first line is the name, the second is parsed as an integer. O(L).',
    edgeCases: ['A one-word name: reading by line still works.', 'Several spaces between the parts of the name are kept as typed.', 'An age with a leading zero, such as 08, prints as 8.', 'The youngest and oldest ages, 1 and 100.'],
    mistakes: ['Reading the name with a word reader (next(), cin >>) and getting only the first word.', 'Reading the age first with nextInt and then calling nextLine, which returns the empty rest of the age line.', 'Trimming or collapsing the spaces inside the name, so the output no longer matches.'],
    hints: ['What does a word reader return when the typed text is "Ana Maria"?', 'Which call in your language reads up to the end of the line?'],
    interview: 'Explain the difference between token reads and line reads, and the classic nextInt-then-nextLine trap in Java (the leftover line break). Output must match exactly, spaces included.',
  },
  examples: [
    { name: 'Three-part name', raw: { stdin: 'Ana Maria Ruiz\n40' }, why: 'The whole first line, with both spaces, is the name; a word reader would stop after "Ana".' },
    { name: 'Double space kept, leading zero dropped', raw: { stdin: 'Li  Wei\n08\n' }, why: 'The two spaces stay as typed; the age 08 is the number 8. The trailing line break is ignored.' },
    { name: 'One word, oldest age', raw: { stdin: 'Zed\n100' }, why: 'A name without spaces still reads as a whole line; 100 is the top of the age range.' },
  ],
  generate(rand) {
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const words = randInt(rand, 1, 3);
    const parts = Array.from({ length: words }, (): string => Array.from({ length: randInt(rand, 1, 4) }, (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join(''));
    const name = parts.join(rand() < 0.2 ? '  ' : ' ');
    const age = randInt(rand, 1, 100);
    const ageText = rand() < 0.15 && age < 10 ? `0${S(age)}` : S(age);
    return { stdin: `${name}\n${ageText}${rand() < 0.3 ? '\n' : ''}` };
  },
});
