/**
 * The data a request and a response carry, and how it crosses the Ody boundary.
 *
 * Two directions, both of them explicit:
 *
 *  - **In** — a request body is written into the learner's program as an Ody *literal*. Not
 *    injected through a side channel, not handed over as an opaque host object: a literal the
 *    learner can read in the driver that is shown to them, because a handler that receives a
 *    value it cannot see the shape of teaches nothing.
 *  - **Out** — the handler's return value comes back as a `Snap`, the interpreter's own
 *    JSON-safe snapshot, and is read from that. Nothing is parsed out of printed output, so a
 *    handler that prints while it works does not corrupt its own response.
 */
import type { Snap } from '@odyssey/engine-prog';

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | ReadonlyArray<JsonValue>
  | { readonly [k: string]: JsonValue };

/** Ody source for a value. `None`/`True`/`False` rather than JSON's spellings. */
export function toOdyLiteral(v: JsonValue): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '0';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(toOdyLiteral).join(', ')}]`;
  const entries = Object.entries(v as Record<string, JsonValue>);
  return `{${entries.map(([k, x]) => `${JSON.stringify(k)}: ${toOdyLiteral(x)}`).join(', ')}}`;
}

/** What a `Snap` could not be turned back into data, and why. */
export class NotData extends Error {
  constructor(readonly what: string) {
    super(
      `A handler returned ${what}, which cannot be sent over HTTP. A response body has to be ` +
        'data: a number, some text, True/False, None, a list or a dictionary.',
    );
    this.name = 'NotData';
  }
}

/**
 * Read a `Snap` back as data.
 *
 * `Snap` carries both a type tag and the rendered text, so numbers come back as numbers rather
 * than as the string the learner would have seen. A function, a class or an object is not data
 * and is refused by name instead of being stringified into something that looks like a body.
 */
export function fromSnap(s: Snap): JsonValue {
  switch (s.t) {
    case 'none':
      return null;
    case 'bool':
      return s.text === 'True';
    case 'num':
      return Number(s.text);
    case 'str':
      // `Snap` renders a string JSON-quoted, which is right for an inspector row and wrong
      // for data: `"Dune"` is four characters, not six. Read it back rather than pass the
      // quotes on into a response body.
      return unquote(s.text);
    case 'list':
      return s.items.map(fromSnap);
    case 'dict': {
      const out: Record<string, JsonValue> = {};
      for (const [k, v] of s.entries) out[k] = fromSnap(v);
      return out;
    }
    case 'object':
      throw new NotData(`an object (${s.cls})`);
    case 'callable':
      throw new NotData('a function');
  }
}

function unquote(text: string): string {
  try {
    const v: unknown = JSON.parse(text);
    return typeof v === 'string' ? v : text;
  } catch {
    return text;
  }
}

/** Key order in a dictionary is not part of a JSON body, so comparison must not depend on it. */
export function canonical(v: JsonValue): string {
  if (v === null || typeof v !== 'object') return JSON.stringify(v) ?? 'null';
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  const o = v as { readonly [k: string]: JsonValue };
  const keys = Object.keys(o).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(o[k] as JsonValue)}`).join(',')}}`;
}

export const sameData = (a: JsonValue, b: JsonValue): boolean => canonical(a) === canonical(b);

/** How a body is shown in the response pane: stable key order, indented, never truncated. */
export function pretty(v: JsonValue): string {
  return JSON.stringify(v, (_k, x) => x, 2) ?? 'null';
}
