import { completeFromList, type Completion } from '@codemirror/autocomplete';
import { LanguageSupport, StreamLanguage, indentUnit, type StreamParser } from '@codemirror/language';
import { BUILTINS, KEYWORDS } from '@odyssey/engine-prog';

/**
 * Editor support for Ody, the studio's teaching language (Python-shaped: `#` comments, quoted
 * strings, indentation blocks). The keyword and built-in lists are the interpreter's own exports,
 * so the editor can never colour or complete a word the interpreter does not know.
 * No dependency: StreamLanguage ships with @codemirror/language, which is already installed.
 */
const BUILTIN_SET: ReadonlySet<string> = new Set(BUILTINS);

const parser: StreamParser<{ inString: string | null }> = {
  name: 'ody',
  startState: () => ({ inString: null }),
  token(stream, state) {
    if (state.inString !== null) {
      while (!stream.eol()) {
        const ch = stream.next();
        if (ch === '\\') stream.next();
        else if (ch === state.inString) {
          state.inString = null;
          break;
        }
      }
      return 'string';
    }
    if (stream.eatSpace()) return null;
    if (stream.match('#')) {
      stream.skipToEnd();
      return 'comment';
    }
    const ch = stream.peek();
    if (ch === '"' || ch === "'") {
      stream.next();
      state.inString = ch;
      // Read to the closing quote on this line (strings do not span lines in Ody).
      while (!stream.eol()) {
        const c = stream.next();
        if (c === '\\') stream.next();
        else if (c === ch) {
          state.inString = null;
          break;
        }
      }
      return 'string';
    }
    if (stream.match(/^\d+(\.\d+)?/)) return 'number';
    const word = stream.match(/^[A-Za-z_][A-Za-z0-9_]*/) as RegExpMatchArray | null;
    if (word !== null) {
      const w = word[0];
      if (KEYWORDS.has(w)) return w === 'True' || w === 'False' || w === 'None' ? 'atom' : 'keyword';
      if (BUILTIN_SET.has(w)) return 'builtin';
      return 'variableName';
    }
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: '#' } },
};

export const odyLanguage = StreamLanguage.define(parser);

const OPTIONS: ReadonlyArray<Completion> = [
  ...[...KEYWORDS].map((k) => ({ label: k, type: 'keyword' })),
  ...BUILTINS.map((b) => ({ label: b, type: 'function' })),
];

/** Ody highlighting, keyword and built-in completion, and 4-space indentation. */
export function odySupport(): LanguageSupport {
  return new LanguageSupport(odyLanguage, [odyLanguage.data.of({ autocomplete: completeFromList([...OPTIONS]) }), indentUnit.of('    ')]);
}
