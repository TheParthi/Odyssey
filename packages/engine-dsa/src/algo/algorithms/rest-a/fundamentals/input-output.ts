import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly line: string;
}

const header = solveNote(
  'reads one whole number from the typed line and returns exactly what printing that number shows',
  'line, the text the user typed',
  'A plain function: one value comes in and one printed line goes out, so nothing needs a class.',
  'The very first program in any language: read a value, then echo it back.',
);

function parseLine(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err(field, 'Type one whole number from -1000 to 1000.');
  if (!/^-?\d{1,4}$/.test(s)) return err(field, `"${s}" is not a whole number of at most four digits (an optional minus sign first).`);
  const v = Number(s);
  if (v < -1000 || v > 1000) return err(field, `${s} is outside -1000 to 1000.`);
  return { ok: true, input: s };
}

export const inputOutput = problem<In, string>({
  id: 'input-output',
  title: 'Input Output',
  source: restCredit(1028, 'Input Output', [tufPage('input-output', 'Input Output')]),
  family: 'string',
  catalogueIds: ['t1028'],
  fields: [{ name: 'line', label: 'Typed input', hint: 'One whole number from -1000 to 1000, such as 42, -7 or 007.' }],
  limits: 'One whole number from -1000 to 1000, at most four digits after an optional minus sign. (Same range as the original; leading zeros are accepted so the reading step has something to do.)',
  parse(raw): Parsed<In> {
    const l = parseLine(raw['line'], 'line');
    if (!l.ok) return l;
    return { ok: true, input: { line: l.input } };
  },
  oracle({ line }) {
    return S(Number(line) | 0);
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const done = i === null ? [] : Array.from({ length: Math.min(i, input.line.length) }, (_, k) => k);
    return textViz([
      { label: 'typed', text: input.line, hot: i === null || i >= input.line.length ? [] : [i], done },
      { label: 'value', text: typeof v['value'] === 'number' ? S(v['value']) : '' },
      { label: 'printed', text: typeof v['printed'] === 'string' ? v['printed'] : '' },
    ]);
  },
  brute: {
    name: 'Read the digits by hand',
    idea: 'Walk the typed characters one at a time: note a leading minus sign, then grow the value as value × 10 + digit for every digit, apply the sign, and turn the number back into text to print it.',
    watch: ['neg', 'i', 'value', 'printed'],
    listing: `function solve({ line }) {
  let neg = false;
  let i = 0;
  if (line[0] === '-') {
    neg = true;
    i = 1;
  }
  let value = 0;
  while (i < line.length) {
    value = value * 10 + (line.charCodeAt(i) - 48);
    i++;
  }
  if (neg) {
    value = -value;
  }
  const printed = String(value);
  return printed;
}`,
    notes: [
      header,
      N(2, 'Starts by assuming the number is not negative.', 'The sign is only known after looking at the first character.', 'A boolean flag that the next check may flip to true.', 'Keeping a sign of +1 or -1 and multiplying at the end works the same.', 'Reading signed numbers from text by hand.'),
      N(3, 'Puts the reading position i at the first character.', 'The digits are read from left to right, starting here.', 'i is an index into the typed text.', 'Looping with for...of would hide the position being read.', 'Any scan of text character by character.'),
      N(4, 'Checks whether the first character is a minus sign.', 'A minus sign is not a digit; it only changes the sign of the result.', 'Compares the first character with the text "-".', 'A plus sign is not accepted by this input, so it needs no case.', 'Handling an optional sign before the digits.'),
      N(5, 'Remembers that the number is negative.', 'The digits are read as a positive amount and the sign is applied at the end.', 'The flag neg becomes true.', 'Subtracting each digit instead would also work, but is harder to follow.', 'Separating the sign from the size of a number.'),
      N(6, 'Moves the reading position past the minus sign.', 'The digit loop must start at the first real digit.', 'i becomes 1, skipping index 0.', 'Slicing the text would copy it; moving i copies nothing.', 'Skipping a prefix that has already been handled.'),
      N(8, 'Starts the value at 0, before any digit is read.', 'Each digit read is appended on the right of what has been read so far.', 'A running number that begins empty.', 'Starting from the first digit would need a special case for it.', 'Building a number from its digits, left to right.'),
      N(9, 'Keeps reading while characters are left.', 'Every remaining character is a digit and belongs to the number.', 'i runs from the first digit up to the end of the text.', 'A for loop over i would do the same; while matches the "read until done" idea.', 'Reading input until it runs out.'),
      N(10, 'Appends this digit to the value.', 'Multiplying by 10 shifts the digits already read one place left, making room for the new one.', 'charCodeAt(i) - 48 turns the character "0"–"9" into the number 0–9.', 'Number(line[i]) also converts a digit, at a small cost per call.', 'Turning text into a number by hand, as a scanner does.'),
      N(11, 'Moves to the next character.', 'Without it the loop would read the same digit forever.', 'i grows by one, pointing at the next typed character.', 'Nothing simpler moves a scan forward.', 'Advancing a reading position.'),
      N(13, 'Checks whether a minus sign was seen.', 'The value read so far is the size of the number only.', 'Tests the flag set at the start.', 'Multiplying by a stored sign would avoid the branch.', 'Applying a sign after reading the digits.'),
      N(14, 'Makes the value negative.', 'The typed number had a minus sign in front.', 'Negation flips the sign of value.', 'value = 0 - value is the same thing.', 'Finishing a signed number that was read as a size.'),
      N(16, 'Turns the number back into text, as printing would.', 'Printing a number shows its usual form: no leading zeros and no "-0".', 'String(value) writes the number in plain decimal.', 'Printing each digit by hand would need the same divide-by-10 idea in reverse.', 'Any time a number has to be shown to a person.'),
      N(17, 'Returns the printed text.', 'This is exactly what the program would show on the screen.', 'printed is the text form of the value read.', 'Returning the number itself would hide that printing drops leading zeros.', 'The end of every read-then-print program.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'Each of the d typed characters is read once; only the flag, the position and the value are stored.' },
  },
  optimal: {
    name: 'Let the language read and print it',
    idea: 'Every language ships a reader that turns typed text into a number (a scanner, input(), parseInt) and a printer that turns it back. Read with the built-in, print with the built-in, and nothing else is needed.',
    watch: ['value', 'printed'],
    listing: `function solve({ line }) {
  const value = parseInt(line, 10);
  const printed = String(value);
  return printed;
}`,
    notes: [
      header,
      N(2, 'Reads the typed text as a whole number.', 'The task is only to read the value and show it; the built-in reader already does that correctly.', 'parseInt with base 10 handles the minus sign and ignores leading zeros.', 'Number(line) would work too; giving base 10 avoids surprises with other prefixes.', 'Reading one integer from input, like a scanner\'s nextInt.'),
      N(3, 'Turns the number into the text that printing shows.', 'Printing writes the number in its usual form, so "007" comes out as 7 and "-0" as 0.', 'String(value) writes it in plain decimal.', 'Template text or toString give the same result.', 'Showing a number to a person.'),
      N(4, 'Returns the printed text.', 'It is what would appear on the screen.', 'printed is returned unchanged.', 'Printing directly would give the same visible result.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(d)', space: 'O(1)', reason: 'The built-in reader looks at each of the d typed characters once; a single number is stored.' },
  },
  teaching: {
    statement: 'A user types one whole number between -1000 and 1000. Read it and print the same number back.',
    inputFormat: 'line: the text typed by the user, one whole number with an optional minus sign.',
    outputFormat: 'The printed number, written the usual way (no leading zeros).',
    intuition: 'Reading turns the typed characters into a number; printing turns the number back into characters. The round trip gives the same number, written in its standard form.',
    bruteForce: 'Read the characters by hand: note the minus sign, build the value digit by digit as value × 10 + digit, then print it. O(d) for d typed characters.',
    optimal: 'Use the built-in reader and printer: parseInt (or a scanner) then print. Same O(d), but nothing to get wrong.',
    edgeCases: ['A negative number such as -1000: the minus sign must survive the round trip.', 'Zero prints as 0.', 'Leading zeros such as 007 are read as 7, so 7 is printed.', '-0 is the number zero and prints as 0.'],
    mistakes: ['Printing extra text such as "The number is" — the checker compares the output exactly.', 'Reading the input as text and echoing it unchanged, which keeps leading zeros the number does not have.', 'Forgetting the minus sign when reading by hand.'],
    hints: ['Which built-in in your language reads one integer?', 'What does printing the number 7 show, however it was typed?'],
    interview: 'This is a warm-up: show you know your language\'s input and output calls, and mention that the output must match exactly, with no extra spaces or words.',
  },
  examples: [
    { name: 'A plain positive number', raw: { line: '42' }, why: 'Read 42, print 42.' },
    { name: 'Most negative value', raw: { line: '-1000' }, why: 'The minus sign is read first and put back at the end: -1000.' },
    { name: 'Leading zeros vanish', raw: { line: '007' }, why: 'The number is 7, so printing shows 7, not 007.' },
    { name: 'Zero', raw: { line: '0' }, why: 'The smallest digit count: one digit, printed as 0.' },
  ],
  generate(rand) {
    const v = rand() < 0.5 ? randInt(rand, -20, 20) : randInt(rand, -1000, 1000);
    const pad = rand() < 0.2 && Math.abs(v) < 100 ? '0' : '';
    return { line: v < 0 ? `-${pad}${S(-v)}` : `${pad}${S(v)}` };
  },
});
