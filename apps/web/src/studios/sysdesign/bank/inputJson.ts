/**
 * JSON for the input editor, extended with the bare words `Infinity`, `-Infinity` and `NaN`.
 *
 * Plain JSON turns `Infinity` into `null`, and some problems' inputs need it (a histogram's last
 * bucket is `le: Infinity`, for one). So the editor shows those three numbers as bare words and
 * reads them back; everything else is ordinary JSON. Words inside strings are left alone.
 */

const MARK = '\u0000num:';
const SPECIAL: Readonly<Record<string, number>> = { Infinity: Infinity, '-Infinity': -Infinity, NaN: NaN };

export function encodeInput(value: unknown): string {
  const text = JSON.stringify(
    value,
    (_k, v: unknown) => (typeof v === 'number' && !Number.isFinite(v) ? `${MARK}${String(v)}` : v),
    2,
  );
  // JSON.stringify writes the marker's NUL as the six characters \u0000.
  return text.replace(/"\\u0000num:(-?Infinity|NaN)"/g, '$1');
}

export function decodeInput(text: string): unknown {
  let out = '';
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] ?? '';
    if (inString) {
      out += ch;
      if (ch === '\\') {
        out += text[i + 1] ?? '';
        i++;
      } else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }
    const word = ['-Infinity', 'Infinity', 'NaN'].find((w) => text.startsWith(w, i));
    if (word !== undefined) {
      out += JSON.stringify(`${MARK}${word}`);
      i += word.length - 1;
      continue;
    }
    out += ch;
  }
  return JSON.parse(out, (_k, v: unknown) => (typeof v === 'string' && v.startsWith(MARK) ? SPECIAL[v.slice(MARK.length)] : v));
}
