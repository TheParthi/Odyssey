/** One script step in plain words: the operation, then its fields as "name value". */
export function opsOf(input: unknown): Array<{ verb: string; args: string }> {
  const list = Array.isArray(input) ? input : [input];
  return list.map((o) => {
    if (typeof o !== 'object' || o === null) return { verb: String(o), args: '' };
    const { op, ...rest } = o as Record<string, unknown>;
    return { verb: String(op ?? 'step'), args: Object.entries(rest).map(([k, v]) => `${k} ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(', ') };
  });
}

/** The expected output line for step i, when the expected output is one line per step. */
export function outAt(expected: unknown, i: number): string | null {
  if (!Array.isArray(expected)) return null;
  const v: unknown = expected[i];
  return v === undefined ? null : typeof v === 'string' ? v : JSON.stringify(v);
}
