/**
 * A small JavaScript tokenizer: enough to find loops, function bodies and comments in a learner's
 * code without a parser dependency. It knows strings, template literals (with `${…}` nesting),
 * comments, regular-expression literals (by the usual previous-token rule), numbers, names and
 * punctuation. It does not build a syntax tree; the judge only needs token positions.
 */

export type TokenKind = 'name' | 'number' | 'string' | 'template' | 'regex' | 'punct' | 'comment';

export interface Token {
  readonly kind: TokenKind;
  readonly text: string;
  /** Offset of the first character in the source. */
  readonly start: number;
  /** Offset one past the last character. */
  readonly end: number;
}

export class LexError extends Error {
  constructor(
    message: string,
    readonly offset: number,
  ) {
    super(message);
    this.name = 'LexError';
  }
}

/** Keywords after which a `/` starts a regular expression rather than a division. */
const REGEX_AFTER_WORD = new Set(['return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await']);

const PUNCT = [
  '>>>=', '...', '===', '!==', '**=', '<<=', '>>=', '>>>', '&&=', '||=', '??=',
  '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '**', '<<', '>>',
];

function isNameStart(c: string): boolean {
  return /[A-Za-z_$]/.test(c) || c.charCodeAt(0) > 127;
}

function isNamePart(c: string): boolean {
  return /[\w$]/.test(c) || c.charCodeAt(0) > 127;
}

/** Tokenizes `src`. Throws `LexError` on an unterminated string, comment, template or regex. */
export function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let k = 0;
  /** Stack of brace depths at which an open template literal resumes. */
  const templateResume: number[] = [];
  let braceDepth = 0;

  const prevSignificant = (): Token | undefined => {
    for (let i = out.length - 1; i >= 0; i--) if (out[i]?.kind !== 'comment') return out[i];
    return undefined;
  };
  const regexAllowed = (): boolean => {
    const p = prevSignificant();
    if (p === undefined) return true;
    if (p.kind === 'number' || p.kind === 'string' || p.kind === 'template' || p.kind === 'regex') return false;
    if (p.kind === 'name') return REGEX_AFTER_WORD.has(p.text);
    return !(p.text === ')' || p.text === ']' || p.text === '}');
  };

  /** Reads a template body from `from` (just after a backtick or a closing `}`), up to `\`` or `${`. */
  const readTemplate = (from: number): number => {
    let i = from;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') {
        i += 2;
        continue;
      }
      if (c === '`') return i + 1;
      if (c === '$' && src[i + 1] === '{') {
        templateResume.push(braceDepth);
        braceDepth++;
        return i + 2;
      }
      i++;
    }
    throw new LexError('A template string (backtick) is never closed.', from);
  };

  while (k < src.length) {
    const c = src[k] ?? '';
    if (/\s/.test(c)) {
      k++;
      continue;
    }
    const start = k;
    if (c === '/' && src[k + 1] === '/') {
      while (k < src.length && src[k] !== '\n') k++;
      out.push({ kind: 'comment', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (c === '/' && src[k + 1] === '*') {
      const close = src.indexOf('*/', k + 2);
      if (close < 0) throw new LexError('A /* comment is never closed.', start);
      k = close + 2;
      out.push({ kind: 'comment', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (c === "'" || c === '"') {
      k++;
      while (k < src.length && src[k] !== c) {
        if (src[k] === '\\') k++;
        else if (src[k] === '\n') throw new LexError('A string is not closed on its line.', start);
        k++;
      }
      if (k >= src.length) throw new LexError('A string is never closed.', start);
      k++;
      out.push({ kind: 'string', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (c === '`') {
      k = readTemplate(k + 1);
      out.push({ kind: 'template', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (c === '}' && templateResume.length > 0 && templateResume[templateResume.length - 1] === braceDepth - 1) {
      templateResume.pop();
      braceDepth--;
      k = readTemplate(k + 1);
      out.push({ kind: 'template', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[k + 1] ?? ''))) {
      k++;
      while (k < src.length && /[\w.]/.test(src[k] ?? '')) {
        if ((src[k] === 'e' || src[k] === 'E') && (src[k + 1] === '+' || src[k + 1] === '-')) k++;
        k++;
      }
      out.push({ kind: 'number', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (isNameStart(c)) {
      k++;
      while (k < src.length && isNamePart(src[k] ?? '')) k++;
      out.push({ kind: 'name', text: src.slice(start, k), start, end: k });
      continue;
    }
    if (c === '/' && regexAllowed()) {
      k++;
      let inClass = false;
      while (k < src.length) {
        const d = src[k];
        if (d === '\\') {
          k += 2;
          continue;
        }
        if (d === '\n') throw new LexError('A regular expression is not closed on its line.', start);
        if (d === '[') inClass = true;
        else if (d === ']') inClass = false;
        else if (d === '/' && !inClass) break;
        k++;
      }
      if (k >= src.length) throw new LexError('A regular expression is never closed.', start);
      k++;
      while (k < src.length && /[a-z]/.test(src[k] ?? '')) k++;
      out.push({ kind: 'regex', text: src.slice(start, k), start, end: k });
      continue;
    }
    const p = PUNCT.find((x) => src.startsWith(x, k)) ?? c;
    k += p.length;
    if (p === '{') braceDepth++;
    else if (p === '}') braceDepth--;
    out.push({ kind: 'punct', text: p, start, end: k });
  }
  if (templateResume.length > 0) throw new LexError('A ${ … } inside a template string is never closed.', src.length);
  return out;
}

/** Index of the token that closes the bracket opened at `open` (`(`, `[` or `{`), or -1. */
export function matching(tokens: ReadonlyArray<Token>, open: number): number {
  const o = tokens[open]?.text;
  const close = o === '(' ? ')' : o === '[' ? ']' : o === '{' ? '}' : null;
  if (close === null) return -1;
  let depth = 0;
  for (let i = open; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === undefined || t.kind !== 'punct') continue;
    if (t.text === o) depth++;
    else if (t.text === close) {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}
