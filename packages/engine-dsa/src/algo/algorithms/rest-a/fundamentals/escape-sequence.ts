import type { Parsed } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly literal: string;
}

const header = solveNote(
  'returns what printing a string literal shows, after its escape sequences are turned into the characters they stand for',
  'literal, the text written between the quotes',
  'A plain function: one literal goes in and the printed text comes out, so nothing needs a class.',
  'Reading code such as print("a\\nb") and knowing what will appear on the screen.',
);

const PRINTABLE = /^[\x20-\x7e]+$/;

function parseLiteral(raw: string | undefined, field: string): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length === 0) return err(field, 'Type the text that sits between the quotes of a print call, such as Hi!\\nBye.');
  if (s.length > 60) return err(field, `${S(s.length)} characters given; at most 60 are allowed.`);
  if (!PRINTABLE.test(s)) return err(field, 'Only plain printable characters are allowed (letters, digits, spaces, punctuation).');
  for (let k = 0; k < s.length; k++) {
    if (s[k] === '"') return err(field, `A bare " at position ${S(k)} would end the string; write it as \\" instead.`);
    if (s[k] === '\\') {
      const nx = s[k + 1];
      if (nx === undefined || !'nt\\"'.includes(nx)) return err(field, `The backslash at position ${S(k)} must be followed by n, t, \\ or " (the escapes this problem uses).`);
      k++;
    }
  }
  return { ok: true, input: s };
}

const WORDS: ReadonlyArray<string> = ['Hi', 'there', 'Line', 'two', 'tab', 'here', 'Name:', 'Asha', 'ok', 'path', 'C:', 'done'];
const ESC: ReadonlyArray<string> = ['\\n', '\\t', '\\\\', '\\"'];

export const escapeSequence = problem<In, string>({
  id: 'escape-sequence',
  title: 'Escape Sequence',
  source: restCredit(1155, 'Escape Sequence', [tufPage('hello-world-3', 'Escape Sequence')]),
  family: 'string',
  catalogueIds: ['t1155'],
  fields: [{ name: 'literal', label: 'Text inside the quotes', hint: 'What you would type between the quotes of print("..."), at most 60 characters. Escapes allowed: \\n (new line), \\t (tab), \\\\ (backslash), \\" (quote).' }],
  limits: '1–60 printable characters; the escapes \\n, \\t, \\\\ and \\" only. (The original prints two fixed sentences with one \\n between them and reads no input; here you choose the literal so every escape can be watched.)',
  parse(raw): Parsed<In> {
    const l = parseLiteral(raw['literal'], 'literal');
    if (!l.ok) return l;
    return { ok: true, input: { literal: l.input } };
  },
  oracle({ literal }) {
    return literal.replace(/\\([nt\\"])/g, (_m, ch: string) => (ch === 'n' ? '\n' : ch === 't' ? '\t' : ch));
  },
  format: (o) => o,
  pic(v, input) {
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const printed = typeof v['printed'] === 'string' ? v['printed'] : '';
    const rows = printed.split('\n');
    const lit = input.literal;
    const hot = i === null || i >= lit.length ? [] : lit[i] === '\\' ? [i, i + 1] : [i];
    return textViz([
      { label: 'literal', text: lit, hot, done: i === null ? [] : Array.from({ length: Math.min(i, lit.length) }, (_, k) => k) },
      ...rows.map((t, k) => ({ label: `screen ${S(k + 1)}`, text: t.replace(/\t/g, '→') })),
    ]);
  },
  brute: {
    name: 'Decode the escapes by hand',
    idea: 'Walk the literal from left to right. An ordinary character is printed as it is. A backslash is not printed: it joins with the next character to stand for one special character (n is a line break, t a tab, and \\ or " stand for themselves).',
    watch: ['i', 'c', 'printed'],
    listing: `function solve({ literal }) {
  let printed = '';
  let i = 0;
  while (i < literal.length) {
    const c = literal[i];
    if (c !== '\\\\') {
      printed = printed + c;
      i = i + 1;
    } else if (literal[i + 1] === 'n') {
      printed = printed + '\\n';
      i = i + 2;
    } else if (literal[i + 1] === 't') {
      printed = printed + '\\t';
      i = i + 2;
    } else {
      printed = printed + literal[i + 1];
      i = i + 2;
    }
  }
  return printed;
}`,
    notes: [
      header,
      N(2, 'Starts with nothing printed yet.', 'The decoded characters are added one by one as the literal is read.', 'printed is a text that grows at its end.', 'Collecting the characters in a list and joining at the end also works.', 'Building an output text while scanning an input text.'),
      N(3, 'Puts the reading position i at the first character of the literal.', 'The literal is read left to right, and an escape uses two characters at once.', 'i is an index that moves by 1 for a plain character and by 2 for an escape.', 'A for loop with i++ would need an extra i++ inside for escapes; a while loop keeps both moves visible.', 'Any scanner whose steps are not all the same size.'),
      N(4, 'Keeps going while characters of the literal are left.', 'Every character of the literal is either printed or part of an escape.', 'Compares i with the literal\'s length before each step.', 'for...of cannot look one character ahead, which escapes need.', 'Reading text until it runs out.'),
      N(5, 'Reads the character at position i.', 'Its kind decides what happens: print it, or start an escape.', 'c holds one character of the literal.', 'Comparing literal[i] each time works too; a name makes the checks shorter.', 'The first step of every character-by-character scanner.'),
      N(6, 'Checks whether this is an ordinary character (not a backslash).', 'Only a backslash starts an escape; everything else is printed as it is.', 'Compares c with the one backslash character, written \\\\ in code.', 'Checking for the backslash first and printing in the else branch is the same test turned round.', 'Separating plain text from escape codes.'),
      N(7, 'Prints the ordinary character unchanged.', 'Plain characters in a literal mean themselves.', 'c is appended to the end of printed.', 'Copying a whole run of plain characters at once is faster but harder to watch.', 'Copying text through a decoder.'),
      N(8, 'Moves past the one character just printed.', 'The next character of the literal is next to be read.', 'i grows by one, to the next character.', 'Nothing simpler moves a scan forward.', 'Advancing a reading position.'),
      N(9, 'Checks for the escape \\n, a line break.', 'A backslash followed by n stands for one invisible character: the line break.', 'Looks at the character after the backslash.', 'A lookup table from letter to character would replace this chain of checks.', 'Decoding the most common escape of all.'),
      N(10, 'Prints a line break.', 'The rest of the output continues on the next row of the screen.', 'Appends the single line-break character, which code writes as \\n.', 'Printing with println would also end the row, but only at the end of a call.', 'Splitting printed output over several rows.'),
      N(11, 'Skips both characters of the escape.', 'The backslash and the n together were one printed character.', 'i grows by two, past the whole escape.', 'Two separate i++ steps would do the same.', 'Moving past a two-character code.'),
      N(12, 'Checks for the escape \\t, a tab.', 'A backslash followed by t stands for one tab character.', 'Looks at the character after the backslash.', 'Further escapes (\\r, \\u...) would be more branches of the same kind.', 'Lining up printed columns with tabs.'),
      N(13, 'Prints a tab character.', 'A tab jumps the cursor to the next tab stop, which lines up columns.', 'Appends the single tab character, written \\t in code.', 'Printing a few spaces looks similar but is a different character.', 'Formatting simple tables on a console.'),
      N(14, 'Skips both characters of the escape.', 'The backslash and the t together were one printed character.', 'i grows by two, past the whole escape.', 'Two separate i++ steps would do the same.', 'Moving past a two-character code.'),
      N(16, 'Prints the character after the backslash as itself.', 'The input only allows \\\\ and \\" here, and both stand for the character after the backslash.', 'literal[i + 1] is a backslash or a quote, appended to printed.', 'Separate branches for \\\\ and \\" would print the same characters.', 'Writing quotes and backslashes inside a quoted string.'),
      N(17, 'Skips both characters of the escape.', 'The backslash and the character after it were one printed character.', 'i grows by two, past the whole escape.', 'Two separate i++ steps would do the same.', 'Moving past a two-character code.'),
      N(20, 'Returns the decoded text, which is what the screen shows.', 'Every character of the literal has been read and decoded.', 'printed holds the real characters, line breaks and tabs included.', 'Printing it would show the same rows.', 'The end of any decoder.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'Each of the L characters of the literal is read once; the printed text is at most L characters long.' },
  },
  optimal: {
    name: 'Let the language decode the literal',
    idea: 'Compilers already turn escapes into real characters when they read a string literal. JSON uses the same escapes, so putting the literal between quotes and reading it with JSON.parse gives exactly what print would show.',
    watch: ['printed'],
    listing: `function solve({ literal }) {
  const printed = JSON.parse('"' + literal + '"');
  return printed;
}`,
    notes: [
      header,
      N(2, 'Reads the literal the way a compiler reads a quoted string.', 'Decoding escapes is exactly what reading a string literal does; the built-in reader is already correct.', 'The literal is wrapped in quotes and JSON.parse turns \\n, \\t, \\\\ and \\" into the characters they stand for.', 'The hand-written decoder gives the same text with more code to get wrong.', 'Turning stored or typed escape codes back into real characters.'),
      N(3, 'Returns the decoded text.', 'It is what print would show for this literal.', 'printed is returned unchanged.', 'Printing it would show the same rows.', 'The end of a read-then-print program.'),
    ],
    complexity: { time: 'O(L)', space: 'O(L)', reason: 'The built-in reader looks at each of the L characters once and builds a text of at most L characters.' },
  },
  teaching: {
    statement: 'Inside a quoted string, some characters cannot be typed directly: a line break, a tab, the quote mark itself, the backslash. They are written as escape sequences, a backslash followed by a letter. Given the text written between the quotes of a print call, return what the screen shows. In the original task this is used to print two sentences on two lines with a single print call.',
    inputFormat: 'literal: the characters between the quotes, using only the escapes \\n, \\t, \\\\ and \\".',
    outputFormat: 'The printed text, with every escape replaced by the character it stands for.',
    intuition: 'A backslash is a signal, not a character to print: it says "the next character means something special". \\n is one line break, \\t one tab, and \\\\ and \\" give a plain backslash and quote.',
    bruteForce: 'Scan the literal; copy plain characters, and when a backslash appears, look at the next character, print what the pair stands for and skip both. O(L).',
    optimal: 'Let the language decode it: a string literal is decoded when it is read, which JSON.parse does on a quoted copy. Same O(L), no hand-written cases.',
    edgeCases: ['No escapes at all: the text prints unchanged on one row.', 'Two escapes in a row, such as \\n\\n, print an empty row between the sentences.', 'A literal ending in \\n leaves the cursor on a fresh, empty row.', 'A bare " cannot appear: it would end the string, so it must be written \\".'],
    mistakes: ['Printing the backslash and the letter instead of the character they stand for.', 'Writing a single backslash where a real backslash should be printed; it needs \\\\.', 'Using two print calls when the task asks for one call with an escape.'],
    hints: ['How many characters does \\n print?', 'If a backslash starts every escape, how do you print a backslash itself?'],
    interview: 'Explain that the escape is decoded when the program is compiled, not when it runs, and that "\\n" is one character long. Mention \\\\ and \\" as the escapes needed to print a backslash or a quote.',
  },
  examples: [
    { name: 'Two lines with one print', raw: { literal: 'Good morning!\\nTime to code.' }, why: 'The original task: one \\n splits the sentence into two rows.' },
    { name: 'Tabs line up columns', raw: { literal: 'Name:\\tAsha\\nAge:\\t21' }, why: 'Two tabs and a line break: a tiny two-row table.' },
    { name: 'Quotes and a backslash', raw: { literal: 'She said \\"hi\\".\\nPath: C:\\\\temp' }, why: '\\" prints a quote and \\\\ prints one backslash.' },
    { name: 'No escapes', raw: { literal: 'Plain text only.' }, why: 'Nothing to decode: the literal prints exactly as typed.' },
  ],
  generate(rand) {
    const parts = randInt(rand, 1, 6);
    let s = '';
    for (let k = 0; k < parts; k++) {
      if (rand() < 0.45) s += ESC[randInt(rand, 0, ESC.length - 1)] ?? '\\n';
      else s += (WORDS[randInt(rand, 0, WORDS.length - 1)] ?? 'ok') + (rand() < 0.3 ? ' ' : '');
    }
    const t = s.trim();
    return { literal: t.length === 0 || t.endsWith('\\') ? 'ok' : t };
  },
});
