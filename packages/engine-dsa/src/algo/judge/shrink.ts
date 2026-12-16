import type { AlgorithmDef } from '../types.js';

type Raw = Readonly<Record<string, string>>;

const NUMBER = /^-?\d+(\.\d+)?$/;

/** Splits a field into alternating [token, separator, token, …]; separators are commas, semicolons, spaces. */
function pieces(v: string): string[] {
  return v.split(/(\s*[,;]\s*|\s+)/);
}

/** Every smaller version of one field's text, biggest cut first. */
function fieldCandidates(v: string): string[] {
  const out: string[] = [];
  const lines = v.split('\n');
  if (lines.length > 1) {
    const half = Math.floor(lines.length / 2);
    if (lines.length >= 4) out.push(lines.slice(0, half).join('\n'), lines.slice(half).join('\n'));
    for (let i = 0; i < lines.length; i++) out.push([...lines.slice(0, i), ...lines.slice(i + 1)].join('\n'));
  }
  const p = pieces(v);
  const tokens = p.filter((_, i) => i % 2 === 0);
  if (tokens.length > 1) {
    const rebuild = (keep: (i: number) => boolean): string => {
      const kept: string[] = [];
      p.forEach((x, i) => {
        if (i % 2 === 0 && keep(i / 2)) kept.push(x);
      });
      const sep = p[1] ?? ', ';
      return kept.join(sep.includes('\n') ? '\n' : sep);
    };
    if (tokens.length >= 4) {
      const half = Math.floor(tokens.length / 2);
      out.push(rebuild((i) => i < half), rebuild((i) => i >= half));
    }
    for (let i = 0; i < tokens.length; i++) out.push(rebuild((j) => j !== i));
  }
  // Smaller numbers, one token at a time.
  p.forEach((x, i) => {
    if (i % 2 !== 0 || !NUMBER.test(x.trim())) return;
    const n = Number(x);
    const smaller = new Set<number>([0, 1, Math.trunc(n / 2), Math.abs(n), n > 0 ? n - 1 : n + 1].filter((m) => Math.abs(m) < Math.abs(n) || (m >= 0 && n < 0)));
    for (const m of smaller) out.push(p.map((y, j) => (j === i ? String(m) : y)).join(''));
  });
  // A single word: drop one character.
  if (tokens.length === 1 && !NUMBER.test(v.trim()) && v.trim().length > 1) {
    const w = v.trim();
    if (w.length >= 4) out.push(w.slice(0, Math.floor(w.length / 2)), w.slice(Math.floor(w.length / 2)));
    for (let i = 0; i < w.length && i < 24; i++) out.push(w.slice(0, i) + w.slice(i + 1));
  }
  return [...new Set(out)].filter((c) => c !== v);
}

/** Every one-step-smaller input, biggest cut first, across all fields. */
export function shrinkCandidates(raw: Raw): Raw[] {
  const out: Raw[] = [];
  for (const [k, v] of Object.entries(raw)) for (const c of fieldCandidates(v)) out.push({ ...raw, [k]: c });
  return out;
}

/** Size of an input as text, used to prefer the smallest failing input. */
export function rawSize(raw: Raw): number {
  return Object.values(raw).reduce((a, v) => a + v.length, 0);
}

export interface ShrinkResult {
  readonly raw: Raw;
  /** How many candidate inputs were tried. */
  readonly tries: number;
}

/**
 * Greedy shrinking: keep taking the first smaller input that the problem still accepts and that
 * still fails, until none does or `maxTries` candidates have been tried. Only inputs the problem's
 * own `parse` accepts are ever kept, so the result is always a valid input within the limits.
 */
export function shrink(def: AlgorithmDef<unknown, unknown>, start: Raw, fails: (raw: Raw) => boolean, maxTries = 400): ShrinkResult {
  let cur = start;
  let tries = 0;
  let improved = true;
  while (improved && tries < maxTries) {
    improved = false;
    for (const c of shrinkCandidates(cur)) {
      if (tries >= maxTries) break;
      if (rawSize(c) > rawSize(cur)) continue;
      if (!def.parse(c).ok) continue;
      tries++;
      if (fails(c)) {
        cur = c;
        improved = true;
        break;
      }
    }
  }
  return { raw: cur, tries };
}
