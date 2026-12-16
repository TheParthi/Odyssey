/**
 * The lexer for **Ody**, Odyssey's teaching language.
 *
 * `Ody` is not Python, and the product never says it is. The syntax is deliberately
 * Python-shaped because that is the least punctuation a beginner has to learn before they can
 * express an idea, but the semantics are Odyssey's own and the interpreter is the one in this
 * package. Claiming "run Python in your browser" and then running a subset is the exact class
 * of dishonesty this product exists against, so the interface names the language and its
 * version everywhere a result appears.
 */

export type TokenKind =
  | 'number'
  | 'string'
  | 'name'
  | 'keyword'
  | 'op'
  | 'newline'
  | 'indent'
  | 'dedent'
  | 'eof';

export interface Token {
  readonly kind: TokenKind;
  readonly value: string;
  /** Zero-based offset into the source. Faults point here. */
  readonly at: number;
  readonly line: number;
  readonly col: number;
}

export class SyntaxFault extends Error {
  constructor(
    message: string,
    readonly at: number,
    readonly remedy: string,
  ) {
    super(message);
    this.name = 'SyntaxFault';
  }
}

export const KEYWORDS = new Set([
  'and',
  'break',
  'class',
  'continue',
  'def',
  'elif',
  'else',
  'False',
  'for',
  'if',
  'in',
  'None',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'True',
  'try',
  'except',
  'while',
]);

// Longest first, so `==` never lexes as two `=`.
const OPERATORS = [
  '==',
  '!=',
  '<=',
  '>=',
  '//',
  '+=',
  '-=',
  '*=',
  '/=',
  '(',
  ')',
  '[',
  ']',
  '{',
  '}',
  ',',
  ':',
  '.',
  '+',
  '-',
  '*',
  '/',
  '%',
  '<',
  '>',
  '=',
];

/**
 * Turn source into tokens, including the INDENT and DEDENT tokens that make an
 * indentation-structured language parseable.
 *
 * Tabs are rejected outright rather than silently expanded. A file mixing tabs and spaces is
 * the single most confusing failure a beginner can hit in an indentation-sensitive language,
 * and "it looks right but is wrong" is precisely what Odyssey should never produce.
 */
export function tokenize(source: string): ReadonlyArray<Token> {
  const out: Token[] = [];
  const indents: number[] = [0];
  const lines = source.split('\n');
  let offset = 0;
  let parens = 0;

  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li] ?? '';
    const lineStart = offset;
    offset += raw.length + 1;

    const tabAt = raw.search(/^[ ]*\t/);
    if (tabAt !== -1) {
      throw new SyntaxFault(
        'This line is indented with a tab.',
        lineStart + raw.indexOf('\t'),
        'Ody uses spaces for indentation. Replace the tab with four spaces.',
      );
    }

    const trimmed = raw.replace(/#.*$/, '').trimEnd();
    if (trimmed.trim().length === 0) continue;

    const indent = trimmed.length - trimmed.trimStart().length;

    // Inside brackets a line break is not a statement break, so indentation is not structural.
    if (parens === 0) {
      const top = indents[indents.length - 1] ?? 0;
      if (indent > top) {
        indents.push(indent);
        out.push({ kind: 'indent', value: '', at: lineStart, line: li + 1, col: 1 });
      } else if (indent < top) {
        while ((indents[indents.length - 1] ?? 0) > indent) {
          indents.pop();
          out.push({ kind: 'dedent', value: '', at: lineStart, line: li + 1, col: 1 });
        }
        if ((indents[indents.length - 1] ?? 0) !== indent) {
          throw new SyntaxFault(
            'This line does not line up with any block above it.',
            lineStart + indent,
            'Match the indentation of the lines in the block this belongs to.',
          );
        }
      }
    }

    let i = indent;
    while (i < trimmed.length) {
      const ch = trimmed[i] ?? '';
      const at = lineStart + i;
      const col = i + 1;

      if (ch === ' ') {
        i += 1;
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        let text = '';
        for (;;) {
          if (j >= trimmed.length) {
            throw new SyntaxFault(
              'This text is missing its closing quote.',
              at,
              `Add a ${quote} at the end of the text.`,
            );
          }
          const c = trimmed[j] ?? '';
          if (c === '\\') {
            const next = trimmed[j + 1] ?? '';
            text +=
              next === 'n' ? '\n' : next === 't' ? '\t' : next === '\\' ? '\\' : next;
            j += 2;
            continue;
          }
          if (c === quote) break;
          text += c;
          j += 1;
        }
        out.push({ kind: 'string', value: text, at, line: li + 1, col });
        i = j + 1;
        continue;
      }

      if (/[0-9]/.test(ch)) {
        let j = i;
        while (j < trimmed.length && /[0-9_]/.test(trimmed[j] ?? '')) j += 1;
        if (trimmed[j] === '.' && /[0-9]/.test(trimmed[j + 1] ?? '')) {
          j += 1;
          while (j < trimmed.length && /[0-9_]/.test(trimmed[j] ?? '')) j += 1;
        }
        out.push({
          kind: 'number',
          value: trimmed.slice(i, j).replace(/_/g, ''),
          at,
          line: li + 1,
          col,
        });
        i = j;
        continue;
      }

      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < trimmed.length && /[A-Za-z0-9_]/.test(trimmed[j] ?? '')) j += 1;
        const word = trimmed.slice(i, j);
        out.push({
          kind: KEYWORDS.has(word) ? 'keyword' : 'name',
          value: word,
          at,
          line: li + 1,
          col,
        });
        i = j;
        continue;
      }

      const op = OPERATORS.find((o) => trimmed.startsWith(o, i));
      if (op === undefined) {
        throw new SyntaxFault(
          `Ody does not understand the character ${JSON.stringify(ch)}.`,
          at,
          'Remove it, or check for a typo.',
        );
      }
      if (op === '(' || op === '[' || op === '{') parens += 1;
      if (op === ')' || op === ']' || op === '}') parens = Math.max(0, parens - 1);
      out.push({ kind: 'op', value: op, at, line: li + 1, col });
      i += op.length;
    }

    if (parens === 0) {
      out.push({
        kind: 'newline',
        value: '',
        at: lineStart + trimmed.length,
        line: li + 1,
        col: trimmed.length + 1,
      });
    }
  }

  const end = source.length;
  const lastLine = lines.length;
  while (indents.length > 1) {
    indents.pop();
    out.push({ kind: 'dedent', value: '', at: end, line: lastLine, col: 1 });
  }
  out.push({ kind: 'eof', value: '', at: end, line: lastLine, col: 1 });
  return out;
}
