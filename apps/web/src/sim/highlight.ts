import type { SimLang } from './model.js';

/** Languages a listing can be coloured in. `text` is plain notes. */
export type CodeLang = SimLang | 'sql' | 'text';

export type TokenKind = 'keyword' | 'type' | 'number' | 'string' | 'comment' | 'function' | 'plain';

const KEYWORDS: Record<CodeLang, ReadonlyArray<string>> = {
  javascript: ['function', 'const', 'let', 'var', 'for', 'while', 'if', 'else', 'return', 'break', 'continue', 'of', 'in', 'new', 'true', 'false', 'null', 'undefined'],
  java: ['import', 'class', 'public', 'private', 'static', 'final', 'for', 'while', 'if', 'else', 'return', 'break', 'continue', 'new', 'true', 'false', 'null'],
  cpp: ['for', 'while', 'if', 'else', 'return', 'break', 'continue', 'const', 'auto', 'using', 'namespace', 'true', 'false', 'nullptr', 'include'],
  sql: ['select', 'from', 'where', 'group', 'by', 'having', 'order', 'limit', 'offset', 'distinct', 'join', 'inner', 'left', 'right', 'full', 'outer', 'cross', 'on', 'as', 'and', 'or', 'not', 'in', 'is', 'null', 'like', 'ilike', 'between', 'exists', 'case', 'when', 'then', 'else', 'end', 'asc', 'desc', 'with', 'union', 'all', 'except', 'intersect', 'true', 'false', 'over', 'partition', 'filter', 'interval', 'cast'],
  text: [],
  python: ['def', 'for', 'while', 'if', 'elif', 'else', 'return', 'break', 'continue', 'in', 'not', 'and', 'or', 'from', 'import', 'True', 'False', 'None', 'range'],
};
const TYPES = ['int', 'long', 'boolean', 'bool', 'double', 'float', 'char', 'void', 'String', 'string', 'vector', 'List', 'Any', 'Optional', 'size_t'];

/** A small tokenizer for the four languages: enough to colour a listing; it parses nothing. */
export function tokenize(line: string, lang: CodeLang): Array<{ text: string; kind: TokenKind }> {
  const comment = lang === 'python' ? '#' : lang === 'sql' ? '--' : '//';
  if (lang === 'text') return [{ text: line, kind: 'plain' }];
  const re = /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|(\s+)|(.)/g;
  const out: Array<{ text: string; kind: TokenKind }> = [];
  const cut = (() => {
    let quote: string | null = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote !== null) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") quote = ch;
      else if (line.startsWith(comment, i)) return i;
    }
    return line.length;
  })();
  const code = line.slice(0, cut);
  for (const m of code.matchAll(re)) {
    const text = m[0];
    const rest = code.slice((m.index ?? 0) + text.length);
    const kind: TokenKind =
      m[1] !== undefined ? 'string' : m[2] !== undefined ? 'number' : m[3] !== undefined ? (KEYWORDS[lang].includes(lang === 'sql' ? text.toLowerCase() : text) ? 'keyword' : lang !== 'sql' && TYPES.includes(text) ? 'type' : /^\s*\(/.test(rest) ? 'function' : 'plain') : 'plain';
    const last = out[out.length - 1];
    if (last !== undefined && last.kind === 'plain' && kind === 'plain') last.text += text;
    else out.push({ text, kind });
  }
  if (cut < line.length) out.push({ text: line.slice(cut), kind: 'comment' });
  return out;
}
