import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly stdin: string;
}

const header = solveNote(
  'reads a first name and then an age from the typed text and returns the two printed lines',
  'stdin, everything typed on standard input',
  'A plain function: the typed text goes in and the printed text comes out, so nothing needs a class.',
  'Any program that reads two values of different types, a word and a number, from the keyboard.',
);

const show = (s: string): string => s.replace(/ /g, '·').replace(/\n/g, '⏎');

function parseStdin(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').replace(/\r/g, '');
  if (s.trim().length === 0) return err(field, 'Type a first name and an age, for example "Mira" on one line and 23 on the next.');
  if (s.length > 30) return err(field, `The typed text is ${S(s.length)} characters long; keep it to 30 or fewer.`);
  if (/[^A-Za-z0-9 \n]/.test(s)) return err(field, 'Use only letters, digits, spaces and line breaks.');
  const tokens = s.trim().split(/\s+/);
  if (tokens.length !== 2) return err(field, `Found ${S(tokens.length)} values; type exactly two: a name, then an age.`);
  const [name, age] = tokens as [string, string];
  if (!/^[A-Za-z]{1,12}$/.test(name)) return err(field, `The name "${name}" should be 1 to 12 English letters.`);
  if (!/^\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 100) return err(field, `The age "${age}" should be a whole number from 1 to 100.`);
  return { ok: true, input: s };
}

export const multipleInputs = problem<In, string>({
  id: 'multiple-inputs',
  title: 'Multiple Inputs',
  source: restCredit(1159, 'Multiple Inputs', [tufPage('input-2', 'Multiple Inputs')]),
  family: 'string',
  catalogueIds: ['t1159'],
  fields: [{ name: 'stdin', label: 'Typed input', hint: 'A first name (letters only), then an age from 1 to 100, separated by spaces or a line break.', multiline: true }],
  limits: 'A first name of 1–12 English letters and an age from 1 to 100 (the original age range), separated by any spaces or line breaks; at most 30 characters typed.',
  parse(raw): Parsed<In> {
    const s = parseStdin(raw['stdin'], 'stdin');
    if (!s.ok) return s;
    return { ok: true, input: { stdin: s.input } };
  },
  oracle({ stdin }) {
    const m = /^\s*(\S+)\s+(\S+)\s*$/.exec(stdin);
    if (m === null) return '';
    return [m[1] ?? '', Number(m[2] ?? '0').toFixed(0)].join('\n');
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const tokens = Array.isArray(v['tokens']) ? (v['tokens'] as unknown[]).map(S) : [];
    return textViz([
      { label: 'typed', text: show(input.stdin), hot: i === null || i >= input.stdin.length ? [] : [i], done: i === null ? [] : Array.from({ length: Math.min(i, input.stdin.length) }, (_, k) => k) },
      { label: 'tokens', text: tokens.join('|') },
      { label: 'current', text: typeof v['current'] === 'string' ? v['current'] : '' },
      { label: 'name', text: typeof v['name'] === 'string' ? v['name'] : '' },
      { label: 'age', text: typeof v['age'] === 'number' ? S(v['age']) : '' },
      { label: 'printed', text: typeof v['printed'] === 'string' ? show(v['printed']) : '' },
    ]);
  },
  brute: {
    name: 'Split the text into tokens by hand',
    idea: 'Walk the typed characters once, gluing non-blank characters into the current token and closing it at every space or line break. The first token is the name; turn the second into a number digit by digit, then print both on separate lines.',
    watch: ['tokens', 'current', 'i', 'ch', 'name', 'age', 'd', 'printed'],
    listing: `function solve({ stdin }) {
  const tokens = [];
  let current = '';
  for (let i = 0; i < stdin.length; i++) {
    const ch = stdin[i];
    if (ch === ' ' || ch === '\\n') {
      if (current !== '') {
        tokens.push(current);
        current = '';
      }
    } else {
      current = current + ch;
    }
  }
  if (current !== '') {
    tokens.push(current);
  }
  const name = tokens[0];
  let age = 0;
  for (const d of tokens[1]) {
    age = age * 10 + (d.charCodeAt(0) - 48);
  }
  const printed = name + '\\n' + age;
  return printed;
}`,
    notes: [
      header,
      N(2, 'Starts an empty list of tokens, the words found in the text.', 'A scanner hands out the input one blank-separated word at a time.', 'A plain array that grows with push as each word closes.', 'Reading exactly two words without a list would need two copies of the loop.', 'Splitting input into tokens, the first job of any input reader.'),
      N(3, 'Starts the word being built, current, empty.', 'Characters are glued onto it until a blank ends the word.', 'An empty string that grows one character at a time.', 'Remembering the start index and slicing later works too.', 'Collecting the characters of one token.'),
      N(4, 'Visits every typed character in order.', 'Each character either belongs to a word or separates two words.', 'i runs from 0 to the last index of the text.', 'for...of would also visit each character but hide the position shown in the picture.', 'A left-to-right scan over text.'),
      N(5, 'Takes the character at position i.', 'Naming it keeps the following checks short and readable.', 'stdin[i] is a one-character string.', 'charCodeAt would give a number instead; the character reads more clearly here.', 'Looking at one character of a scan.'),
      N(6, 'Checks whether the character is a blank: a space or a line break.', 'Blanks separate the values; how many there are does not matter.', 'Compares with the space and the newline characters.', 'A regular expression like /\\s/ would also accept tabs.', 'Telling separators apart from token characters.'),
      N(7, 'Checks whether a word is waiting to be closed.', 'Several blanks in a row must not produce empty words.', 'current is non-empty only after a letter or digit was seen.', 'Filtering empty words out afterwards also works but stores them first.', 'Skipping runs of whitespace between tokens.'),
      N(8, 'Adds the finished word to the token list.', 'The blank just seen marks the end of that word.', 'push appends current at the end of tokens.', 'Handling the name and the age right here would mix reading with using.', 'Closing a token at a separator.'),
      N(9, 'Empties current for the next word.', 'The next word must start fresh, not continue the old one.', 'current goes back to the empty string.', 'Nothing simpler resets the builder.', 'Starting a new token after a separator.'),
      N(12, 'Glues this character onto the current word.', 'It is not a blank, so it belongs to the word being read.', 'String concatenation adds ch on the right.', 'Collecting characters in an array and joining once is faster for long words.', 'Building a token character by character.'),
      N(15, 'Checks whether a word is still open at the end of the text.', 'The last value is often not followed by a blank at all.', 'current is non-empty when the text ended inside a word.', 'Appending a blank to the text first would let the loop close it.', 'Flushing the last token when input runs out.'),
      N(16, 'Adds the last word to the token list.', 'Without this the age would be lost when nothing follows it.', 'push appends current at the end of tokens.', 'Forgetting this line is the classic bug of hand-written splitters.', 'Flushing the last token when input runs out.'),
      N(18, 'Takes the first token as the name.', 'The name is typed first, so it is the first word read.', 'tokens[0] is a string of letters.', 'A scanner\'s next() call returns exactly this word.', 'Reading a word value from input.'),
      N(19, 'Starts the age at 0, before any digit is read.', 'The age is built from the digits of the second token.', 'A running number that begins empty.', 'Starting from the first digit would need a special case.', 'Building a number from its digits, left to right.'),
      N(20, 'Visits each digit of the second token in order.', 'The age arrives as text and must become a number.', 'for...of over a string gives one character at a time.', 'An index loop would do the same with more bookkeeping.', 'Turning a token into an integer by hand.'),
      N(21, 'Appends this digit to the age.', 'Multiplying by 10 shifts the digits already read one place left.', 'charCodeAt(0) - 48 turns "0" to "9" into 0 to 9.', 'Number(d) also converts a digit, at a small cost per call.', 'Reading an integer the way nextInt does internally.'),
      N(23, 'Writes the two output lines: the name, a line break, the age.', 'Each value must be printed on its own line.', 'The number is turned into text by the + with a string, which drops leading zeros.', 'Two separate print calls would show the same thing on screen.', 'Printing several values on separate lines.'),
      N(24, 'Returns the printed text.', 'This is exactly what the program would show on the screen.', 'printed holds both lines joined by a newline.', 'Returning the two values separately would hide the line layout.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Each of the L typed characters is visited once; the tokens hold at most those L characters.' },
  },
  optimal: {
    name: 'Let the reader split the words',
    idea: 'A scanner already splits input on any run of blanks: trim the text, split it on whitespace, take the first word as the name and parse the second as an integer. Print them on two lines.',
    watch: ['tokens', 'name', 'age', 'printed'],
    listing: `function solve({ stdin }) {
  const tokens = stdin.trim().split(/\\s+/);
  const name = tokens[0];
  const age = parseInt(tokens[1], 10);
  const printed = name + '\\n' + age;
  return printed;
}`,
    notes: [
      header,
      N(2, 'Cuts the typed text into words at every run of blanks.', 'The name and the age may be separated by spaces or line breaks; only the order matters.', 'trim drops outer blanks, then split on /\\s+/ treats any run of blanks as one gap.', 'Splitting on a single space would make empty words when blanks repeat.', 'Reading whitespace-separated values, like a scanner\'s next().'),
      N(3, 'Takes the first word as the name.', 'The name is typed before the age.', 'tokens[0] is a string of letters.', 'Destructuring both words at once would work just as well.', 'Reading a word value from input.'),
      N(4, 'Turns the second word into the age as a number.', 'The age is an integer, not text; reading it as one drops leading zeros.', 'parseInt with base 10 reads the digits.', 'Number(tokens[1]) gives the same here.', 'Reading an integer value, like nextInt.'),
      N(5, 'Writes the two output lines: the name, a line break, the age.', 'Each value must be printed on its own line.', 'Adding a number to a string writes it in plain decimal.', 'Two separate print calls show the same thing on screen.', 'Printing several values on separate lines.'),
      N(6, 'Returns the printed text.', 'It is exactly what would appear on the screen.', 'printed holds both lines joined by a newline.', 'Printing directly would give the same visible result.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Trimming and splitting look at each of the L typed characters once; the words hold at most L characters.' },
  },
  teaching: {
    statement: 'A person types their first name and then their age, separated by spaces or a line break. Read both values and print the name on one line and the age on the next.',
    inputFormat: 'stdin: the typed text, a first name of English letters, then a whole number age from 1 to 100.',
    outputFormat: 'Two lines: the name exactly as typed, then the age as a plain number. (Shown here in quotes with \\n for the line break.)',
    intuition: 'Input readers work in tokens: blank-separated words. Read one word as text and the next as an integer; the number and kind of blanks between them never matters.',
    bruteForce: 'Split the text into words by hand with one scan, then convert the second word into a number digit by digit. O(L) for L typed characters.',
    optimal: 'Let the language do it: a scanner\'s next() and nextInt() (or input().split()) give the two values directly. Same O(L), less to get wrong.',
    edgeCases: ['Name and age on the same line, separated by a space.', 'Extra blank lines or several spaces between the values.', 'An age typed with a leading zero, such as 07, prints as 7.', 'The youngest and oldest ages, 1 and 100.'],
    mistakes: ['Reading both values as numbers, or both as text, so the age keeps its leading zeros.', 'Printing both values on one line when two lines are expected.', 'In a hand-written splitter, forgetting the last word when no blank follows it.'],
    hints: ['Which reader call gives you the next word, and which gives you the next integer?', 'Does it matter whether a space or a line break separates the two values?'],
    interview: 'A warm-up on input handling: mention that token readers skip any whitespace, that the age should be read as an integer, and that the output is compared exactly, line by line.',
  },
  examples: [
    { name: 'Two lines', raw: { stdin: 'Arjun\n31' }, why: 'The name is the first word, the age the second; no blank follows the age, so the last word is flushed at the end.' },
    { name: 'Same line, extra blanks', raw: { stdin: '  Lea   007 \n' }, why: 'Runs of blanks count as one gap, and the age 007 is the number 7.' },
    { name: 'Oldest age, mixed case', raw: { stdin: 'mcKay\n100' }, why: 'Capital and small letters in the name are kept as typed; 100 is the top of the age range.' },
  ],
  generate(rand) {
    const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const len = randInt(rand, 1, 8);
    const name = Array.from({ length: len }, (): string => letters[randInt(rand, 0, letters.length - 1)] ?? 'a').join('');
    const age = randInt(rand, 1, 100);
    const ageText = rand() < 0.15 && age < 10 ? `0${S(age)}` : S(age);
    const gaps = ['\n', ' ', '  ', '\n\n', ' \n'];
    const gap = gaps[randInt(rand, 0, gaps.length - 1)] ?? ' ';
    const lead = rand() < 0.2 ? ' ' : '';
    const tail = rand() < 0.3 ? '\n' : '';
    return { stdin: `${lead}${name}${gap}${ageText}${tail}` };
  },
});
