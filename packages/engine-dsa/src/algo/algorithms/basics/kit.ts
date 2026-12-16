import { err, word } from '../../inputs.js';
import type { Parsed, Viz } from '../../types.js';
import { gridViz } from '../../viz.js';

/** Helpers for the A2Z sheet's basic arrays, hashing and strings (positions 57–71). */

export { N, fnNote } from '../maths/kit.js';

export interface TextRow {
  readonly label: string;
  readonly text: string;
  /** Indices being looked at now. */
  readonly hot?: ReadonlyArray<number>;
  /** Indices already finished. */
  readonly done?: ReadonlyArray<number>;
  /** Indices ruled out. */
  readonly off?: ReadonlyArray<number>;
}

/** One or more strings drawn as rows of character cells. */
export function textViz(rows: ReadonlyArray<TextRow>, label = 'characters, by index'): Viz {
  const width = Math.max(1, ...rows.map((r) => r.text.length));
  const cells = rows.map((r) => Array.from({ length: width }, (_, j) => r.text[j] ?? ''));
  const tones = rows.map((r) =>
    Array.from({ length: width }, (_, j) =>
      j >= r.text.length ? ('plain' as const) : r.hot?.includes(j) ? ('on' as const) : r.off?.includes(j) ? ('muted' as const) : r.done?.includes(j) ? ('done' as const) : ('plain' as const),
    ),
  );
  return gridViz(cells, {
    tones,
    rowLabels: rows.map((r) => r.label),
    colLabels: Array.from({ length: width }, (_, j) => String(j)),
    depsLabel: label,
  });
}

/** A frequency map beside the array it was built from. */
export function hashViz(values: ReadonlyArray<number>, table: ReadonlyMap<number | string, number> | ReadonlyArray<readonly [string, string]>, i: number | null, hot: string | null, found: boolean | null = null): Viz {
  const rows = Array.isArray(table)
    ? (table as ReadonlyArray<readonly [string, string]>).map(([key, value]) => ({ key, value }))
    : [...(table as ReadonlyMap<number | string, number>)].map(([k, v]) => ({ key: String(k), value: String(v) }));
  return {
    kind: 'hash',
    values: [...values],
    marks: i === null ? {} : { i },
    highlight: i === null ? [] : [i],
    table: rows,
    hot,
    found,
  };
}

/** Several lowercase words separated by spaces or commas. */
export function wordList(raw: string | undefined, field: string, opts: { min: number; max: number; maxLen: number }): Parsed<string[]> {
  const parts = (raw ?? '').split(/[\s,]+/).filter((p) => p.length > 0);
  if (parts.length < opts.min) return err(field, `Enter at least ${String(opts.min)} word(s), separated by spaces or commas.`);
  if (parts.length > opts.max) return err(field, `${String(parts.length)} words is over the limit of ${String(opts.max)}.`);
  for (const p of parts) {
    if (!/^[a-z]+$/.test(p)) return err(field, `"${p}" is not made of lowercase letters a–z only.`);
    if (p.length > opts.maxLen) return err(field, `"${p}" is longer than ${String(opts.maxLen)} letters.`);
  }
  return { ok: true, input: parts };
}

export const lower = (raw: string | undefined, field: string, max: number): Parsed<string> =>
  word(raw, field, { min: 1, max, alphabet: /^[a-z]+$/, describe: 'lowercase letters a–z' });

export function randWord(rand: () => number, len: number, letters = 'abcde'): string {
  let s = '';
  for (let i = 0; i < len; i++) s += letters[Math.floor(rand() * letters.length)] ?? 'a';
  return s;
}
