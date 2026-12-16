import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly line: string;
}

const header = solveNote(
  'reads one whole number from the typed text, skipping spaces around it, and returns the line that printing it shows',
  'line, the raw text typed on standard input',
  'A plain function: one value comes in and one printed line goes out, so no class or state is needed.',
  'The first exercise of every language: read one integer from the keyboard and print it.',
);

function parseLine(raw: string | undefined, field: string): Parsed<string> {
  const s = raw ?? '';
  const t = s.trim();
  if (t.length === 0) return err(field, 'Type one whole number from -100 to 100, for example 42 or -7.');
  if (/[^\x20-\x7e]/.test(s)) return err(field, 'Keep the input on one line: only spaces may surround the number.');
  if (s.length > 12) return err(field, `The typed text is ${S(s.length)} characters long; keep it to 12 or fewer.`);
  if (!/^[+-]?\d{1,3}$/.test(t)) return err(field, `"${t}" is not a whole number: use an optional + or - sign, then up to three digits.`);
  const v = Number(t);
  if (v < -100 || v > 100) return err(field, `${t} is outside -100 to 100.`);
  return { ok: true, input: s };
}

export const singleInputI = problem<In, string>({
  id: 'single-input-i',
  title: 'Single Input I',
  source: restCredit(1158, 'Single Input I', [tufPage('input-1', 'Single Input I')]),
  family: 'string',
  catalogueIds: ['t1158'],
  fields: [{ name: 'line', label: 'Typed input', hint: 'One whole number from -100 to 100, spaces around it allowed, such as "  -7 " or "+12".' }],
  limits: 'One whole number from -100 to 100 (the original range), with an optional + or - sign, up to three digits and spaces around it; at most 12 characters typed.',
  parse(raw): Parsed<In> {
    const l = parseLine(raw['line'], 'line');
    if (!l.ok) return l;
    return { ok: true, input: { line: l.input } };
  },
  oracle({ line }) {
    const n = Math.trunc(Number(line.trim()));
    return `${(n === 0 ? 0 : n).toFixed(0)}`;
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const done = i === null ? [] : Array.from({ length: Math.min(i, input.line.length) }, (_, k) => k);
    return textViz([
      { label: 'typed', text: input.line.replace(/ /g, '·'), hot: i === null || i >= input.line.length ? [] : [i], done },
      { label: 'value', text: typeof v['value'] === 'number' ? S(v['value']) : '' },
      { label: 'printed', text: typeof v['printed'] === 'string' ? v['printed'] : '' },
    ]);
  },
  brute: {
    name: 'Scan the characters like a scanner does',
    idea: 'Walk the typed characters by hand: skip the spaces in front, note a + or - sign, grow the value as value × 10 + digit until a non-digit appears, apply the sign, and write the number back as text.',
    watch: ['i', 'sign', 'value', 'printed'],
    listing: `function solve({ line }) {
  let i = 0;
  while (i < line.length && line[i] === ' ') {
    i++;
  }
  let sign = 1;
  if (line[i] === '-' || line[i] === '+') {
    sign = line[i] === '-' ? -1 : 1;
    i++;
  }
  let value = 0;
  while (i < line.length && line[i] >= '0' && line[i] <= '9') {
    value = value * 10 + (line.charCodeAt(i) - 48);
    i++;
  }
  value = sign * value + 0;
  const printed = String(value);
  return printed;
}`,
    notes: [
      header,
      N(2, 'Puts the reading position i at the first typed character.', 'The text is read from left to right, one character at a time.', 'i is an index into the typed line, starting at 0.', 'A for...of loop would hide the position the scanner has reached.', 'Any hand-written reader that scans text character by character.'),
      N(3, 'Keeps going while the current character is a space.', 'A scanner ignores the blanks in front of a number before it starts reading.', 'Checks the bound first so line[i] is never read past the end.', 'trimStart() would do it in one call but hides the skipping.', 'Skipping whitespace before a token, as every input reader does.'),
      N(4, 'Moves past one leading space.', 'The space carries no value and must not be read as a digit.', 'i grows by one each time a space is seen.', 'Nothing simpler moves the reading position forward.', 'Advancing a scan over characters that are ignored.'),
      N(6, 'Assumes the number is positive until a sign says otherwise.', 'The sign is only known after looking at the first non-space character.', 'sign is +1 or -1 and multiplies the value at the end.', 'A boolean flag works the same; a factor avoids an extra branch later.', 'Reading signed numbers from text by hand.'),
      N(7, 'Checks whether the next character is a sign.', 'A + or - is not a digit; it only decides the sign of the result.', 'Compares the current character with "-" and with "+".', 'Accepting only "-" would reject "+12", which readers in most languages accept.', 'Handling an optional sign in front of the digits.'),
      N(8, 'Records -1 for a minus sign and +1 for a plus sign.', 'The digits are read as a size and the sign is applied once at the end.', 'A conditional expression picks the factor from the character seen.', 'Two separate if statements would say the same thing at more length.', 'Separating the sign of a number from its size.'),
      N(9, 'Moves the reading position past the sign.', 'The digit loop must start at the first real digit.', 'i grows by one, skipping the sign character.', 'Slicing the text would copy it; moving i copies nothing.', 'Skipping a prefix that has already been handled.'),
      N(11, 'Starts the value at 0, before any digit is read.', 'Each digit is appended on the right of what has been read so far.', 'A running number that begins empty.', 'Starting from the first digit would need a special case for it.', 'Building a number from its digits, left to right.'),
      N(12, 'Keeps reading while the current character is a digit.', 'The number ends at the first non-digit, here a trailing space or the end of the text.', 'Character comparison against "0" and "9" works because digits are consecutive codes.', 'A regular expression per character would cost more and say less.', 'Reading a token until its last character, like nextInt does.'),
      N(13, 'Appends this digit to the value.', 'Multiplying by 10 shifts the digits already read one place left, making room for the new one.', 'charCodeAt(i) - 48 turns the character "0" to "9" into the number 0 to 9.', 'Number(line[i]) also converts a digit, at a small cost per call.', 'Turning text into a number by hand, as a scanner does internally.'),
      N(14, 'Moves to the next character.', 'Without it the loop would read the same digit forever.', 'i grows by one, pointing at the next typed character.', 'Nothing simpler moves a scan forward by one place.', 'Advancing a reading position inside a token.'),
      N(16, 'Applies the sign to the size that was read.', 'The digits gave the size only; the sign makes it the real number.', 'Multiplying by sign, then adding 0, turns -0 into plain 0.', 'value = -value inside an if would also work but leaves -0 for "-0".', 'Finishing a signed number that was read as a size.'),
      N(17, 'Turns the number back into the text printing shows.', 'Printing a number shows its usual form: no spaces, no + sign, no leading zeros.', 'String(value) writes the number in plain decimal.', 'Printing each digit by hand would need the divide-by-10 idea in reverse.', 'Any time a number has to be shown to a person.'),
      N(18, 'Returns the printed line.', 'This is exactly what the program would show on the screen.', 'printed is the text form of the value read.', 'Returning the number itself would hide how printing writes it.', 'The end of every read-then-print program.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'Each of the d typed characters is looked at once; only the position, the sign and the value are kept.' },
  },
  optimal: {
    name: 'Let the language read and print it',
    idea: 'Every language has a reader that skips blanks and turns the next number into an integer (a Scanner, input(), parseInt). Read with it, print with the built-in printer, and nothing is left to get wrong.',
    watch: ['value', 'printed'],
    listing: `function solve({ line }) {
  const value = parseInt(line, 10) + 0;
  const printed = String(value);
  return printed;
}`,
    notes: [
      header,
      N(2, 'Reads the typed text as a whole number.', 'The task is to read the value and show it; the built-in reader already does that correctly.', 'parseInt skips leading spaces, reads the sign and digits, and stops at the trailing space; + 0 turns -0 into 0.', 'Number(line) would work too here; parseInt mirrors nextInt in stopping at the token end.', 'Reading one integer from input, like a scanner\'s nextInt.'),
      N(3, 'Turns the number into the text that printing shows.', 'Printing writes the number in its usual form, so "+07" comes out as 7.', 'String(value) writes it in plain decimal.', 'A template string or toString gives the same result.', 'Showing a number to a person on the screen.'),
      N(4, 'Returns the printed line.', 'It is exactly what would appear on the screen.', 'printed is returned unchanged.', 'Printing directly would give the same visible result.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'The built-in reader looks at each of the d typed characters once; a single number is stored.' },
  },
  teaching: {
    statement: 'The keyboard gives your program a single whole number N between -100 and 100, possibly with spaces around it and an optional sign. Read N and print it on a line of its own, written the usual way.',
    inputFormat: 'line: the raw typed text, holding one whole number with optional spaces before and after it.',
    outputFormat: 'The number as printing shows it: no spaces, no plus sign, no leading zeros.',
    intuition: 'Reading turns characters into a number; printing turns the number back into characters. The round trip keeps the value but writes it in its standard form, so blanks, a + sign and leading zeros disappear.',
    bruteForce: 'Scan by hand: skip spaces, note the sign, build the value digit by digit as value × 10 + digit, then print. O(d) for d typed characters.',
    optimal: 'Use the language\'s reader and printer (Scanner.nextInt / input() / parseInt, then print). Same O(d), nothing to get wrong.',
    edgeCases: ['The lowest value, -100: the minus sign must survive the round trip.', 'Zero, including the typed form -0, prints as 0.', 'Spaces before and after the number are skipped by the reader.', 'A + sign or leading zeros such as +007 print as 7.'],
    mistakes: ['Printing extra words such as "N is" — the checker compares the output exactly.', 'Echoing the typed text unchanged, which keeps spaces and leading zeros the number does not have.', 'Forgetting the newline after the number when the checker expects one.'],
    hints: ['Which built-in call in your language reads one integer from the keyboard?', 'What does printing the number 7 show, however it was typed?'],
    interview: 'A warm-up: show you know your language\'s input and output calls, and point out that output is compared exactly, so nothing extra may be printed.',
  },
  examples: [
    { name: 'Spaces and a minus sign', raw: { line: '  -42 ' }, why: 'The leading blanks are skipped, the sign is read, the trailing blank ends the number: -42.' },
    { name: 'Plus sign and leading zeros', raw: { line: '+007' }, why: 'The + sign and the zeros carry no information once read: 7 is printed.' },
    { name: 'Lowest value', raw: { line: '-100' }, why: 'The bottom of the range keeps its minus sign: -100.' },
    { name: 'Minus zero', raw: { line: '-0' }, why: 'Minus zero is just zero, so 0 is printed.' },
  ],
  generate(rand) {
    const v = randInt(rand, -100, 100);
    const sign = v < 0 ? '-' : rand() < 0.15 ? '+' : '';
    const pad = rand() < 0.15 && Math.abs(v) < 10 ? '0' : '';
    const before = ' '.repeat(rand() < 0.3 ? randInt(rand, 1, 3) : 0);
    const after = ' '.repeat(rand() < 0.3 ? randInt(rand, 1, 3) : 0);
    return { line: `${before}${sign}${pad}${S(Math.abs(v))}${after}` };
  },
});
