import { PatternScene } from './PatternScene.js';
import type { StructStep } from './structure.js';
import type { View, ViewFrame } from './view.js';

/** The page at one moment of a pattern-printing run: what is printed, and where the code is. */
export interface PatternFrame {
  /** Every row as text; null while the code has not written it. */
  readonly rows: ReadonlyArray<string | null>;
  /** The row this step works on, or -1. */
  readonly row: number;
  /** Characters this step put on the page: row, first column, one past the last column. */
  readonly fresh: ReadonlyArray<{ readonly row: number; readonly from: number; readonly to: number }>;
  /** The row's loop counter, as the code names it. */
  readonly rowLabel: string | null;
  /** The counter of the loop inside the row, and the column it writes next. */
  readonly pen: { readonly label: string; readonly col: number } | null;
}

export interface PatternRun {
  readonly frames: ReadonlyArray<PatternFrame>;
  readonly views: ReadonlyArray<ViewFrame>;
  /** The finished picture the problem asks for: its empty places are drawn faintly. */
  readonly expected: ReadonlyArray<string>;
  readonly cols: number;
  readonly count: number;
}

/** A shown value that is a list of texts: `["**", null, …2 more]`. Anything else is null. */
function texts(shown: string | undefined): Array<string | null> | null {
  if (shown === undefined || !shown.startsWith('[')) return null;
  try {
    const list = JSON.parse(shown.replace(/, …\d+ more\]$/, ']')) as unknown;
    if (!Array.isArray(list) || !list.every((x) => x === null || typeof x === 'string')) return null;
    return list as Array<string | null>;
  } catch {
    return null;
  }
}

function text(shown: string | undefined): string | null {
  if (shown === undefined || !shown.startsWith('"')) return null;
  try {
    return JSON.parse(shown) as string;
  } catch {
    return null;
  }
}

/** The texts a variable can stand for in a row: itself, or a list's items side by side or spaced. */
function ways(shown: string): string[] {
  const list = texts(shown);
  if (list !== null) return list.every((x) => x !== null) ? [list.join(''), list.join(' ')] : [];
  const t = text(shown);
  return t === null ? [] : [t];
}

const trimmed = (s: string) => s.replace(/\s+$/, '');
const same = (a: ReadonlyArray<string | null>, b: ReadonlyArray<string>) => a.length === b.length && a.every((x, i) => x !== null && trimmed(x) === trimmed(b[i]!));

/** The answer arrives as printed lines, or as a list. */
function answerRows(answer: string | null): string[] | null {
  if (answer === null) return null;
  const list = texts(answer);
  return list !== null && list.every((x) => x !== null) ? (list as string[]) : answer.replace(/\n$/, '').split('\n');
}

/** Counters of the `for` loops, outermost first, in any of the four languages. */
function counters(source: string): string[] {
  const names = [...source.matchAll(/\bfor\s*\(\s*(?:let|var|int|long|size_t|auto)?\s*(\w+)\s*=|\bfor\s+(\w+)\s+in\s+range\b/g)].map((m) => m[1] ?? m[2]!);
  return [...new Set(names)];
}

const plural = (n: number, one: string) => `${String(n)} ${one}${n === 1 ? '' : 's'}`;

/** A row in words: "2 spaces, then 3 stars". */
export function rowInWords(row: string): string {
  const parts = [...trimmed(row).matchAll(/ +|\*+|[^ *]+/g)].map(([run]) => (run.startsWith(' ') ? plural(run.length, 'space') : run.startsWith('*') ? plural(run.length, 'star') : run));
  if (parts.length === 0) return row === '' ? 'nothing' : `only ${plural(row.length, 'space')}`;
  // Characters set apart by single spaces read as the row itself.
  if (parts.length > 5) {
    const lead = /^ */.exec(row)![0].length;
    const body = trimmed(row).slice(lead);
    const stars = body.replace(/[^*]/g, '').length;
    const said = /^[* ]+$/.test(body) ? `${plural(stars, 'star')} with gaps between them` : body;
    return lead > 0 ? `${plural(lead, 'space')}, then ${said}` : said;
  }
  return parts.join(', then ');
}

const glyphWord = (c: string) => (c === ' ' ? 'a space' : c === '*' ? 'a star' : c);

/**
 * Reads a pattern-printing run as the page it prints. Null when the code keeps no list of rows
 * and returned none, so that the general picture is used instead.
 */
export function derivePattern(source: string, steps: ReadonlyArray<StructStep>, expected: ReadonlyArray<string>, answer: string | null): PatternRun | null {
  if (steps.length === 0) return null;
  const maps = steps.map((s) => new Map(s.vars));
  const returned = answerRows(answer);

  // The rows are the list that ends as the answer; in a run without one, the first list of texts.
  const names = [...new Set(steps.flatMap((s) => s.vars.map(([n]) => n)))].filter((n) => maps.some((m) => texts(m.get(n)) !== null));
  const lastOf = (n: string) => texts([...maps].reverse().find((m) => texts(m.get(n)) !== null)?.get(n));
  const rowsName = (returned === null ? undefined : names.find((n) => same(lastOf(n) ?? [], returned))) ?? names[0];
  if (rowsName === undefined && returned === null) return null;
  if (returned !== null && returned.length === 1 && returned[0]!.startsWith('nothing (')) return null;

  const before = maps.map((m) => (rowsName === undefined ? null : texts(m.get(rowsName))) ?? []);
  // A variable shows the state before its line, so a line's effect is read from the next step.
  const after = steps.map((_, i) => (i + 1 < steps.length ? (before[i + 1]!.length === 0 && before[i]!.length > 0 ? before[i]! : before[i + 1]!) : (returned ?? before[i]!)));
  const final = after[after.length - 1]!;
  const [outer, ...inner] = counters(source);
  /** Variables that grow while a row is being worked on: the row itself, under construction. */
  const growing = new Set<string>();
  let old0 = new Map<string, string>();
  for (let i = 0; i + 1 < maps.length; i++) {
    if (before[i + 1]!.filter((x) => x !== null).length !== before[i]!.filter((x) => x !== null).length) {
      old0 = maps[i + 1]!;
      continue;
    }
    for (const [name, shown] of maps[i + 1]!) {
      const was = maps[i]!.get(name);
      if (name === rowsName || was === undefined || was === shown || old0.get(name) === was) continue;
      const [a, b] = [ways(was)[0], ways(shown)[0]];
      if (a !== undefined && b !== undefined && b.length > a.length && b.startsWith(a)) growing.add(name);
    }
  }
  const isInt = (s: string | undefined) => s !== undefined && /^-?\d+$/.test(s);

  const frames: PatternFrame[] = [];
  const views: ViewFrame[] = [];
  /** The text each variable had when the current row began: an old value is not part of the new row. */
  let stale = new Map<string, string>();
  let partialWas = '';
  let shownBefore: ReadonlyArray<string | null> = [];

  steps.forEach((step, i) => {
    const last = i === steps.length - 1;
    const now = after[i]!;
    const full = now.flatMap((x, r) => (x !== null && (shownBefore[r] ?? null) === null ? [r] : []));
    const done = now.filter((x) => x !== null).length;
    const nextRow = now.findIndex((x) => x === null);
    const open = nextRow === -1 ? now.length : nextRow;

    let partial = '';
    if (full.length > 0) {
      stale = maps[i + 1] ?? new Map();
    } else if (!last) {
      const target = final[open] ?? null;
      const held = [...maps[i + 1]!].filter(([name, shown]) => name !== rowsName && stale.get(name) !== shown);
      const fits = (s: string) => (target === null ? s.length <= 40 : target.startsWith(s) || trimmed(s) === trimmed(target));
      const longest = (list: ReadonlyArray<string>) => list.filter(fits).reduce((x, y) => (y.length > x.length ? y : x), '');
      const building = held.filter(([name]) => growing.has(name));
      if (building.length > 0) {
        // The row is being built in one variable, a character (or a few) at a time.
        partial = longest(building.flatMap(([, shown]) => ways(shown)));
      } else {
        // The row is made of parts, each in its own variable, that are joined when it is printed.
        let joined = '';
        for (const [, shown] of held) joined += longest(ways(shown).filter((w) => fits(joined + w)));
        partial = fits(joined) ? joined : longest(held.flatMap(([, shown]) => ways(shown)));
      }
    }

    const rows: Array<string | null> = now.map((x) => x);
    while (rows.length < expected.length) rows.push(null);
    const fresh: Array<{ row: number; from: number; to: number }> = [];
    for (const r of full) {
      const from = r === open - full.length || full.length === 1 ? Math.min(partialWas.length, now[r]!.length) : 0;
      fresh.push({ row: r, from: partialWas !== '' && now[r]!.startsWith(trimmed(partialWas)) ? from : 0, to: now[r]!.length });
    }
    if (full.length === 0 && partial !== '') {
      rows[open] = partial;
      if (partial.length > partialWas.length) fresh.push({ row: open, from: partialWas.length, to: partial.length });
    }

    const row = full.length > 0 ? full[full.length - 1]! : open < Math.max(expected.length, final.length) ? open : -1;
    const vars = maps[i]!;
    const outerValue = outer === undefined ? undefined : vars.get(outer);
    const finished = last && returned !== null;
    const rowLabel = !finished && row >= 0 && isInt(outerValue) ? `${outer!} = ${outerValue!}` : null;
    const live = inner.filter((n) => isInt(vars.get(n))).pop();
    const penned = full.length === 0 && live !== undefined && row >= 0;
    const pen = penned ? { label: `${live} = ${vars.get(live)!}`, col: fresh[0]?.from ?? partial.length } : null;

    const total = String(Math.max(expected.length, final.length));
    let word = 'Getting ready';
    let what = done === 0 ? 'Nothing is printed yet.' : `${plural(done, 'row')} printed so far.`;
    let why = row >= 0 && rowLabel !== null ? `The code is working on row ${String(row + 1)} of ${total}.` : '';
    if (finished && final.every((x) => x === null || trimmed(x) === '')) {
      word = 'Nothing printed';
      what = 'The code returned no rows.';
      why = 'The dots show where the pattern should be.';
    } else if (finished) {
      word = 'Finished';
      what = `The picture is finished: ${plural(final.length, 'row')}.`;
      why = full.length > 1 ? 'This line builds every row at once.' : '';
    } else if (full.length > 1) {
      word = 'Printing';
      what = `${plural(full.length, 'row')} printed at once.`;
      why = '';
    } else if (full.length === 1) {
      word = 'Row printed';
      what = `Row ${String(row + 1)} is printed: ${rowInWords(now[row]!)}.`;
      why = done < Math.max(expected.length, final.length) ? 'The next row goes under it.' : 'That was the last row.';
    } else if (fresh.length > 0) {
      const put = partial.slice(partialWas.length);
      const solid = put.length > 1 ? put.trim() : put;
      word = 'Printing';
      what = put.length === 1 || solid.length === 1 ? `Row ${String(row + 1)}, place ${String(partial.lastIndexOf(solid === '' ? ' ' : solid) + 1)}: ${glyphWord(solid === '' ? ' ' : solid)}.` : `Row ${String(row + 1)} gets ${put.trim() === '' ? plural(put.length, 'space') : rowInWords(put)}.`;
      why = pen === null ? '' : `Here ${pen.label}.`;
    } else if (row === -1) {
      what = 'Every row is printed.';
      why = '';
    }

    const old = i === 0 ? null : maps[i - 1]!;
    frames.push({ rows, row: finished ? -1 : row, fresh: finished && full.length <= 1 ? [] : fresh, rowLabel, pen });
    views.push({
      line: step.line,
      vars: step.vars.map(([name, shown]) => ({ name, text: shown, changed: old !== null && old.get(name) !== shown })),
      word,
      stats: [['Rows', `${String(done)} of ${total}`]],
      pointers: [outer, ...inner].filter((n): n is string => n !== undefined),
      mark: full.length > 0 ? 'pass' : null,
      caption: { what, why, next: '' },
      summary: rows.some((x) => x !== null) ? `On the page: ${rows.flatMap((x, r) => (x === null ? [] : [`row ${String(r + 1)}, ${rowInWords(x)}`])).join('; ')}.` : 'The page is empty.',
    });
    shownBefore = now;
    partialWas = full.length > 0 ? '' : partial;
  });

  const all = [...expected, ...frames.flatMap((f) => f.rows.filter((x): x is string => x !== null))];
  return { frames, views, expected, cols: Math.max(1, ...all.map((r) => trimmed(r).length)), count: Math.max(1, ...frames.map((f) => f.rows.length)) };
}

/** The view of a pattern-printing run: the page with the pattern appearing on it. */
export function patternView(source: string, steps: ReadonlyArray<StructStep>, expected: ReadonlyArray<string>, answer: string | null): View | null {
  const run = derivePattern(source, steps, expected, answer);
  if (run === null) return null;
  return {
    frames: run.views,
    legend: [['compare', 'Printing now'], ['look', 'Printed']],
    scene: (canvas) => {
      const s = new PatternScene(canvas, run);
      return { show: (at, ms) => s.setFrame(run.frames[at]!, ms), refreshTheme: () => s.refreshTheme(), destroy: () => s.destroy() };
    },
  };
}
