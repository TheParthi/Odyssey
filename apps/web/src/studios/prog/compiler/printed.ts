/** A value as a JavaScript console prints it: text as itself, a list or object written out. */
export function printed(v: unknown, deep = 0, seen: ReadonlyArray<unknown> = []): string {
  if (typeof v === 'string') return deep === 0 ? v : `'${v}'`;
  if (typeof v === 'bigint') return `${String(v)}n`;
  if (typeof v === 'function') return `[Function: ${v.name || 'anonymous'}]`;
  if (typeof v !== 'object' || v === null) return Object.is(v, -0) ? '-0' : String(v);
  if (seen.includes(v)) return '[Circular]';
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  if (v instanceof Date || v instanceof RegExp) return v instanceof Date ? v.toISOString() : String(v);
  const path = [...seen, v];
  const name = (v.constructor as { name?: string } | undefined)?.name ?? '';
  if (deep > 3) return Array.isArray(v) ? '[Array]' : `[${name || 'Object'}]`;
  const go = (x: unknown) => printed(x, deep + 1, path);
  const list = (items: string[], open: string, close: string, pad = ' ') => (items.length === 0 ? `${open}${close}` : `${open}${pad}${items.slice(0, 100).join(', ')}${items.length > 100 ? `, … ${String(items.length - 100)} more` : ''}${pad}${close}`);
  if (Array.isArray(v)) return list(v.map(go), '[', ']');
  if (v instanceof Map) return `Map(${String(v.size)}) ${list([...v].map(([k, x]) => `${go(k)} => ${go(x)}`), '{', '}')}`;
  if (v instanceof Set) return `Set(${String(v.size)}) ${list([...v].map(go), '{', '}')}`;
  return `${name === 'Object' || name === '' ? '' : `${name} `}${list(Object.entries(v).map(([k, x]) => `${/^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`}: ${go(x)}`), '{', '}')}`;
}
