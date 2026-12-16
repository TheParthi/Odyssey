/**
 * SQL's own spelling, said in plain words. Only the wording changes: names and values stay as
 * written. An expression is read from its innermost brackets outwards, so each function's own
 * sentence is finished before the function around it speaks.
 */

/** Operators, in the order they are replaced. */
const OPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\s+is\s+not\s+null\b/gi, ' is filled in'],
  [/\s+is\s+null\b/gi, ' is empty'],
  [/\s+is\s+not\s+distinct\s+from\s+/gi, ' is the same as '],
  [/\s+is\s+distinct\s+from\s+/gi, ' is not '],
  [/\s+not\s+between\s+(\S+)\s+and\s+/gi, ' is not from $1 to '],
  [/\s+between\s+(\S+)\s+and\s+/gi, ' is from $1 to '],
  [/\s+not\s+i?like\s+/gi, ' does not look like '],
  [/(?<!look)\s+i?like\s+/gi, ' looks like '],
  [/\s*!~\*?\s*/g, ' does not fit the pattern '],
  [/\s+~\*?\s*/g, ' fits the pattern '],
  [/\s*(?:<>|!=)\s*/g, ' is not '],
  [/\s*>=\s*/g, ' is at least '],
  [/\s*<=\s*/g, ' is at most '],
  [/\s*(?<![-=<])>\s*/g, ' is more than '],
  [/\s*<(?![>=])\s*/g, ' is less than '],
  [/\s*=\s*/g, ' is '],
  [/([\w.\u0001]+)\s*%\s*([\w.\u0001]+)/g, 'what is left over after dividing $1 by $2'],
  [/\s*\|\|\s*/g, ' followed by '],
  [/\s+\*\s+/g, ' times '],
  [/\s+\/\s+/g, ' divided by '],
  [/\s+\+\s+/g, ' plus '],
  [/\s+-\s+/g, ' minus '],
  [/\bAND\b/g, 'and'],
  [/\bOR\b/g, 'or'],
  [/\bNOT\b/g, 'not'],
];

type Say = (args: ReadonlyArray<string>) => string | null;
const one = (before: string, after = ''): Say => (a) => (a.length === 1 ? `${before}${a[0]!}${after}` : null);
/** Adding up a 1 for some rows is counting those rows. */
const addUp = (word: string): Say => (a) => {
  const only = /^(.+?) when (.+?)(?:, and otherwise (?:0|empty))?$/.exec(a[0] ?? '');
  if (a.length === 1 && only !== null && !/ when |, and otherwise/.test(only[2]!)) return only[1] === '1' && word === 'total' ? `the number of rows where ${only[2]!}` : `the ${word} ${only[1]!} of the rows where ${only[2]!}`;
  return a.length === 1 ? `the ${word} ${a[0]!}` : null;
};

const CALLS: Readonly<Record<string, Say>> = {
  count: ([a = '*']) => {
    const only = /^\S+ when ((?:(?! when |, and otherwise).)+)$/.exec(a);
    if (only !== null) return `the number of rows where ${only[1]!}`;
    if (a === '*' || a === '1') return 'the number of rows';
    return /^distinct /i.test(a) ? `the number of different ${a.slice(9)}` : `the number of filled-in ${a}`;
  },
  sum: addUp('total'),
  avg: addUp('average'),
  max: addUp('biggest'),
  min: addUp('smallest'),
  bool_and: one('in every row '),
  bool_or: one('in at least one row '),
  string_agg: (a) => `all the ${a[0]!.replace(/^distinct /i, 'different ')} written in one line`,
  array_agg: (a) => `the list of all ${a[0]!.replace(/^distinct /i, 'different ')}`,
  round: (a) => (a.length === 2 ? `${a[0]!}, rounded to ${a[1]!} decimal places` : `${a[0]!}, rounded to a whole number`),
  floor: one('', ', rounded down'),
  ceil: one('', ', rounded up'),
  ceiling: one('', ', rounded up'),
  abs: one('the size of ', ' without its minus sign'),
  mod: (a) => (a.length === 2 ? `what is left over after dividing ${a[0]!} by ${a[1]!}` : null),
  least: (a) => `the smallest of ${a.join(' and ')}`,
  greatest: (a) => `the biggest of ${a.join(' and ')}`,
  coalesce: (a) => (a.length === 2 ? `${a[0]!} (or ${a[1]!} if that is empty)` : `the first filled-in one of ${a.join(', ')}`),
  nullif: (a) => (a.length === 2 ? `${a[0]!} (left empty if it is ${a[1]!})` : null),
  upper: one('', ' in capital letters'),
  lower: one('', ' in small letters'),
  initcap: one('', ' with each word starting in a capital'),
  trim: one('', ' without spaces around it'),
  btrim: one('', ' without spaces around it'),
  length: one('the number of letters in '),
  char_length: one('the number of letters in '),
  reverse: one('', ' written backwards'),
  concat: (a) => a.join(' followed by '),
  left: (a) => (a.length !== 2 ? null : a[1] === '1' ? `the first letter of ${a[0]!}` : `the first ${a[1]!} letters of ${a[0]!}`),
  right: (a) => (a.length !== 2 ? null : a[1] === '1' ? `the last letter of ${a[0]!}` : `the last ${a[1]!} letters of ${a[0]!}`),
  replace: (a) => (a.length === 3 ? `${a[0]!} with ${a[1]!} changed to ${a[2]!}` : null),
  split_part: (a) => (a.length === 3 ? `piece ${a[2]!} of ${a[0]!}, cut at ${a[1]!}` : null),
  to_char: (a) => (a.length === 2 ? `${a[0]!} written as ${a[1]!}` : null),
  date_trunc: (a) => (a.length === 2 ? `the ${a[0]!.replace(/'/g, '')} ${a[1]!} falls in` : null),
  extract: ([a = '']) => {
    const m = /^(\w+) from (.+)$/i.exec(a);
    const part = m?.[1]?.toLowerCase();
    if (m === null || part === undefined) return null;
    if (part === 'epoch') return `${m[2]!} in seconds`;
    return `the ${({ dow: 'day of the week', isodow: 'day of the week', doy: 'day of the year', isoyear: 'year' } as Record<string, string>)[part] ?? part} of ${m[2]!}`;
  },
};
/** Words that stand before a bracket without being a function. */
const NOT_A_CALL = new Set(['and', 'or', 'not', 'on', 'when', 'then', 'else', 'where', 'is', 'between', 'like', 'ilike', 'by', 'distinct', 'any', 'all', 'values', 'case', 'from', 'interval']);

/** The end of the bracket that opens at `at`. */
function closes(s: string, at: number): number {
  let depth = 0;
  for (let i = at; i < s.length; i++) {
    if (s[i] === '(') depth++;
    else if (s[i] === ')' && --depth === 0) return i;
  }
  return s.length - 1;
}

/** An expression in words, and whether every function in it had words of its own. */
function words(expr: string): { readonly text: string; readonly plain: boolean } {
  const kept: string[] = [];
  let plain = true;
  const keep = (text: string) => `\u0001${String(kept.push(text) - 1)}\u0001`;
  const back = (s: string): string => {
    let out = s;
    // eslint-disable-next-line no-control-regex
    while (out.includes('\u0001')) out = out.replace(/\u0001(\d+)\u0001/g, (_, n: string) => kept[Number(n)] ?? '');
    return out;
  };

  /** One stretch of text without brackets: first its CASEs, then its operators. */
  const level = (text: string): string => {
    let s = text;
    for (let m: RegExpExecArray | null; (m = /\bcase\b((?:(?!\bcase\b).)*?)\bend\b/i.exec(s)) !== null; ) {
      const [subject = '', ...arms] = m[1]!.split(/\bwhen\b/i);
      const said: string[] = [];
      let other = '';
      for (const arm of arms) {
        const [when = '', rest = ''] = arm.split(/\bthen\b/i);
        const [then = '', otherwise] = rest.split(/\belse\b/i);
        said.push(`${level(then)} when ${subject.trim() === '' ? '' : `${level(subject)} is `}${level(when)}`);
        if (otherwise !== undefined) other = `, and otherwise ${level(otherwise).replace(/^null$/i, 'empty')}`;
      }
      s = s.slice(0, m.index) + keep(`${said.join(', ')}${other}`) + s.slice(m.index + m[0].length);
    }
    for (const [from, to] of OPS) s = s.replace(from, to);
    return s.replace(/(?<![\w.\u0001-])\d{6,}(?![\w.\u0001-])/g, (n) => Number(n).toLocaleString('en-US')).replace(/ {2,}/g, ' ').trim();
  };

  let s = expr
    .replace(/'(?:[^']|'')*'/g, (q) => keep(q))
    .replace(/--[^\n]*/g, '')
    .replace(/\s+/g, ' ')
    .replace(/::\s*\w+(?:\(\s*\d+(?:\s*,\s*\d+)?\s*\))?(?:\[\])?/g, '')
    .replace(/\b(?:date|timestamp|interval)\s+(?=\u0001)/gi, '')
    .trim();

  for (let m: RegExpExecArray | null; (m = /(\bnot\s+)?(\bexists\s*)?\(\s*select\b/i.exec(s)) !== null; ) {
    const end = closes(s, s.indexOf('(', m.index));
    const said = m[2] === undefined ? `${m[1] ?? ''}${keep('the inner answer')}` : keep(m[1] === undefined ? 'the inner question finds a matching row' : 'no matching row is found by the inner question');
    s = s.slice(0, m.index) + said + s.slice(end + 1);
  }

  for (let m: RegExpExecArray | null; (m = /(?:\b([a-z_]\w*)(\s*))?\(([^()]*)\)/i.exec(s)) !== null; ) {
    const name = (m[1] ?? '').toLowerCase();
    const inside = m[3]!;
    let said: string;
    if (name === 'in') said = `in ${keep(inside.split(',').map(level).join(', '))}`;
    else if (name === 'filter') said = keep(`, counting only rows where ${level(inside.replace(/^\s*where\b/i, ''))}`);
    else if (name === '' || NOT_A_CALL.has(name)) {
      const text = level(inside);
      said = `${m[1] ?? ''}${m[2] ?? ''}${keep(/\s/.test(text) ? `(${text})` : text)}`;
    } else {
      const args = inside.replace(/\border by\b.*$/i, '').split(',').map((a) => back(level(a)).trim());
      const call = CALLS[name]?.(args) ?? null;
      if (call === null) plain = false;
      said = keep(call ?? `${m[1]!}(${args.join(', ')})`);
    }
    s = s.slice(0, m.index) + said + s.slice(m.index + m[0].length);
  }
  s = s.replace(/\s+not\s+in\s+(?=\u0001)/gi, ' is not one of ').replace(/\s+in\s+(?=\u0001)/gi, ' is one of ');
  if (/\bover\b/i.test(s)) plain = false;
  const text = back(level(s))
    .replace(/what is left over after dividing ([\w.]+) by 2 is (not )?([01])\b/g, (_, n: string, not: string | undefined, rest: string) => `${n} is ${(rest === '1') === (not === undefined) ? 'odd' : 'even'}`)
    .replace(/\s+,/g, ',').replace(/ {2,}/g, ' ').trim();
  // Brackets around the whole sentence say nothing to a reader.
  return { text: text.startsWith('(') && closes(text, 0) === text.length - 1 ? text.slice(1, -1) : text, plain };
}

/** A condition as the rest of a sentence: "salary is more than 3000". Quoted text is never touched. */
export const ask = (condition: string): string => words(condition).text;

/**
 * How an answer column is made, as the rest of "total is …", or null when plain words would not
 * be both short and true. `rename` gives the columns the names a reader sees.
 */
export function workedOut(expr: string, rename: (expr: string) => string = (x) => x): string | null {
  const bare = rename(expr.replace(/\s+/g, ' ').trim());
  if (/^\(\s*select\b/i.test(bare) && closes(bare, 0) === bare.length - 1) return 'the answer to a small question asked again for this row';
  if (/^(?:'(?:[^']|'')*'|-?\d+(?:\.\d+)?)$/.test(bare)) return 'the same for every row';
  const { text, plain } = words(bare);
  return plain && text.length <= 150 ? text : null;
}

/** "salary desc, name" as "salary (biggest first), then name". */
export function sortedBy(clause: string): string {
  return clause
    .split(/,(?![^()]*\))/)
    .map((k) => k.trim().replace(/\s+nulls\s+(?:first|last)$/i, ''))
    .map((k) => (/\s+desc$/i.test(k) ? `${ask(k.replace(/\s+desc$/i, ''))} (biggest first)` : ask(k.replace(/\s+asc$/i, ''))))
    .join(', then ');
}

/** What a window function does for one row, and how to read its value. */
export function called(call: string, ordered: boolean): { readonly does: string; readonly means: string } {
  const m = /^(\w+)\s*\((.*)\)$/s.exec(call.trim());
  const of = ask((m?.[2] ?? '').split(/,(?![^()]*\))/)[0]!.trim());
  const pick = (soFar: string, whole: string) => (ordered ? { does: soFar, means: 'It looks at the rows up to this one.' } : { does: whole, means: 'Every row in the group gets the same value.' });
  switch ((m?.[1] ?? '').toLowerCase()) {
    case 'row_number':
      return { does: 'its place in the line', means: 'Every row gets its own number: 1, 2, 3 and so on.' };
    case 'rank':
      return { does: 'its rank', means: 'Equal rows share a rank, and the ranks after them are skipped: 1, 1, 3.' };
    case 'dense_rank':
      return { does: 'its rank', means: 'Equal rows share a rank, and no rank is skipped: 1, 1, 2.' };
    case 'percent_rank':
    case 'cume_dist':
      return { does: 'how far down the line it stands, from 0 to 1', means: '0 is the front of the line and 1 is the end.' };
    case 'ntile':
      return { does: 'the number of its share', means: 'The line is cut into equal shares.' };
    case 'lag':
      return { does: `the ${of} of a row before it`, means: 'The first row has nobody before it.' };
    case 'lead':
      return { does: `the ${of} of a row after it`, means: 'The last row has nobody after it.' };
    case 'first_value':
      return { does: `the ${of} at the front of its line`, means: 'Every row in the line can see the one in front.' };
    case 'last_value':
      return { does: `the last ${of} it can see`, means: '' };
    case 'sum':
      return pick(`the total of ${of} so far`, `the total ${of} of its group`);
    case 'avg':
      return pick(`the average ${of} so far`, `the average ${of} of its group`);
    case 'count':
      return pick('how many rows so far', 'how many rows its group has');
    case 'max':
      return pick(`the biggest ${of} so far`, `the biggest ${of} of its group`);
    case 'min':
      return pick(`the smallest ${of} so far`, `the smallest ${of} of its group`);
    default:
      return { does: 'its own value', means: '' };
  }
}
