import type { FieldError, Parsed } from './types.js';

/**
 * Input parsers shared by the algorithms. Each one returns a learner-readable error naming the
 * field and what was wrong, never a thrown exception.
 */

export function err(field: string, message: string): { ok: false; errors: FieldError[] } {
  return { ok: false, errors: [{ field, message }] };
}

const INT = /^-?\d+$/;

export function intList(
  raw: string | undefined,
  field: string,
  opts: { min: number; max: number; lo: number; hi: number },
): Parsed<number[]> {
  const text = (raw ?? '').trim();
  if (text === '') {
    return opts.min === 0 ? { ok: true, input: [] } : err(field, 'Enter at least one whole number, separated by commas or spaces.');
  }
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  for (const p of parts) {
    if (!INT.test(p)) return err(field, `"${p}" is not a whole number.`);
  }
  const nums = parts.map(Number);
  if (nums.length < opts.min) return err(field, `Enter at least ${String(opts.min)} number(s).`);
  if (nums.length > opts.max)
    return err(field, `${String(nums.length)} numbers is over the limit of ${String(opts.max)} — the picture would stop being readable.`);
  const bad = nums.find((n) => n < opts.lo || n > opts.hi);
  if (bad !== undefined) return err(field, `${String(bad)} is outside ${String(opts.lo)} to ${String(opts.hi)}.`);
  return { ok: true, input: nums };
}

export function intValue(raw: string | undefined, field: string, lo: number, hi: number): Parsed<number> {
  const text = (raw ?? '').trim();
  if (!INT.test(text)) return err(field, `Enter one whole number${text === '' ? '' : `; "${text}" is not one`}.`);
  const n = Number(text);
  if (n < lo || n > hi) return err(field, `${String(n)} is outside ${String(lo)} to ${String(hi)}.`);
  return { ok: true, input: n };
}

/** Lines of "a b" or "a b w". */
export function edgeList(
  raw: string | undefined,
  field: string,
  n: number,
  opts: { weighted: boolean; maxEdges: number; maxW: number },
): Parsed<Array<{ u: number; v: number; w: number }>> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length > opts.maxEdges) return err(field, `${String(lines.length)} edges is over the limit of ${String(opts.maxEdges)}.`);
  const out: Array<{ u: number; v: number; w: number }> = [];
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/);
    const want = opts.weighted ? 3 : 2;
    if (parts.length !== want || !parts.every((p) => INT.test(p))) {
      return err(field, `Line ${String(i + 1)} ("${line}") should be ${opts.weighted ? '"from to weight"' : '"from to"'}, whole numbers.`);
    }
    const [u, v, w] = parts.map(Number) as [number, number, number?];
    if (u < 0 || u >= n || v < 0 || v >= n) return err(field, `Line ${String(i + 1)}: nodes are numbered 0 to ${String(n - 1)}.`);
    const weight = opts.weighted ? (w ?? 0) : 1;
    if (weight < 0) return err(field, `Line ${String(i + 1)}: a negative weight. This algorithm is only correct without them, so it is refused rather than run.`);
    if (weight > opts.maxW) return err(field, `Line ${String(i + 1)}: weight over ${String(opts.maxW)}.`);
    out.push({ u, v, w: weight });
  }
  return { ok: true, input: out };
}

/** A grid of 0/1 rows, one row per line. */
export function bitGrid(raw: string | undefined, field: string, maxR: number, maxC: number): Parsed<number[][]> {
  const lines = (raw ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err(field, 'Enter at least one row of 0s and 1s.');
  if (lines.length > maxR) return err(field, `${String(lines.length)} rows is over the limit of ${String(maxR)}.`);
  const rows = lines.map((l) => l.replace(/[\s,]+/g, ''));
  const width = rows[0]?.length ?? 0;
  for (const [i, r] of rows.entries()) {
    if (!/^[01]+$/.test(r)) return err(field, `Row ${String(i + 1)} may only contain 0 and 1.`);
    if (r.length !== width) return err(field, `Row ${String(i + 1)} has ${String(r.length)} cells; row 1 has ${String(width)}. Every row must be the same width.`);
  }
  if (width > maxC) return err(field, `${String(width)} columns is over the limit of ${String(maxC)}.`);
  return { ok: true, input: rows.map((r) => [...r].map(Number)) };
}

export function word(raw: string | undefined, field: string, opts: { min: number; max: number; alphabet: RegExp; describe: string }): Parsed<string> {
  const s = (raw ?? '').trim();
  if (s.length < opts.min) return err(field, opts.min === 1 ? 'Enter some text.' : `Enter at least ${String(opts.min)} characters.`);
  if (s.length > opts.max) return err(field, `${String(s.length)} characters is over the limit of ${String(opts.max)}.`);
  if (!opts.alphabet.test(s)) return err(field, `Only ${opts.describe} are accepted.`);
  return { ok: true, input: s };
}

/** A deterministic PRNG for the property tests: mulberry32. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rand: () => number, lo: number, hi: number): number {
  return lo + Math.floor(rand() * (hi - lo + 1));
}

/** A binary-tree node as the listings see it. */
export interface TreeNode {
  val: number;
  left: TreeNode | null;
  right: TreeNode | null;
}

/**
 * A binary tree written level by level, `null` for a missing child: `5, -3, 12, null, null, 8, 1`.
 * The first value is the root; each node then takes the next two values as its children.
 */
export function levelTree(raw: string | undefined, field: string, opts: { maxNodes: number; lo: number; hi: number }): Parsed<TreeNode | null> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, 'Enter the tree level by level, e.g. "5, -3, 12, null, null, 8, 1". Write null for an empty tree.');
  const parts = text.split(/[\s,]+/).filter((p) => p.length > 0);
  for (const p of parts) {
    if (p !== 'null' && !INT.test(p)) return err(field, `"${p}" is neither a whole number nor null.`);
  }
  const count = parts.filter((p) => p !== 'null').length;
  if (count > opts.maxNodes) return err(field, `${String(count)} nodes is over the limit of ${String(opts.maxNodes)}.`);
  const value = (p: string | undefined): TreeNode | null | 'bad' => {
    if (p === undefined || p === 'null') return null;
    const n = Number(p);
    if (n < opts.lo || n > opts.hi) return 'bad';
    return { val: n, left: null, right: null };
  };
  const root = value(parts[0]);
  if (root === 'bad') return err(field, `${parts[0] ?? ''} is outside ${String(opts.lo)} to ${String(opts.hi)}.`);
  if (root === null) {
    if (parts.length > 1) return err(field, 'The root is null, so nothing may follow it.');
    return { ok: true, input: null };
  }
  const queue: TreeNode[] = [root];
  let k = 1;
  while (k < parts.length) {
    const parent = queue.shift();
    if (parent === undefined) return err(field, `Value ${String(k + 1)} ("${parts[k] ?? ''}") has no parent: every node before it is already full or null.`);
    for (const side of ['left', 'right'] as const) {
      if (k >= parts.length) break;
      const child = value(parts[k]);
      if (child === 'bad') return err(field, `${parts[k] ?? ''} is outside ${String(opts.lo)} to ${String(opts.hi)}.`);
      parent[side] = child;
      if (child !== null) queue.push(child);
      k += 1;
    }
  }
  return { ok: true, input: root };
}

/** The inverse of `levelTree`, trailing nulls dropped. Used by generators. */
export function writeLevelTree(root: TreeNode | null): string {
  if (root === null) return 'null';
  const out: string[] = [];
  const queue: Array<TreeNode | null> = [root];
  while (queue.length > 0) {
    const n = queue.shift() ?? null;
    if (n === null) {
      out.push('null');
      continue;
    }
    out.push(String(n.val));
    queue.push(n.left, n.right);
  }
  while (out[out.length - 1] === 'null') out.pop();
  return out.join(', ');
}
