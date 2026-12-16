/**
 * Which instance held which, observed after the learner's code ran: the "observed at run time"
 * edges of an LLD class diagram.
 *
 * This is a walk over real objects, so it can only report what this run produced. A reference
 * that is set on a path the scenarios never took is not seen, and the diagram says that edges
 * come from the scenarios that were run.
 */
export interface ObservedEdge {
  readonly from: string;
  readonly to: string;
  /** The field the reference was found in. */
  readonly field: string;
  /** True when it was found inside an array, Map or Set held by that field: one-to-many. */
  readonly many: boolean;
}

export const OBSERVE_LIMIT = 5_000;

const classOf = (v: unknown, known: ReadonlySet<string>): string | null => {
  if (v === null || typeof v !== 'object') return null;
  const name = (Object.getPrototypeOf(v) as { constructor?: { name?: string } } | null)?.constructor?.name;
  return name !== undefined && known.has(name) ? name : null;
};

/**
 * Walk from `roots` and collect every field-to-instance edge between classes named in `known`.
 * At most `OBSERVE_LIMIT` objects are visited; `complete` says whether the walk finished.
 */
export function observeGraph(roots: ReadonlyArray<unknown>, known: ReadonlySet<string>): { edges: ReadonlyArray<ObservedEdge>; complete: boolean } {
  const seen = new Set<object>();
  const edges = new Map<string, ObservedEdge>();
  const queue: unknown[] = [...roots];
  let visited = 0;
  const add = (e: ObservedEdge): void => {
    const key = `${e.from}|${e.field}|${e.to}`;
    const had = edges.get(key);
    if (had === undefined || (!had.many && e.many)) edges.set(key, e);
  };
  const inside = (v: unknown): unknown[] => {
    if (Array.isArray(v)) return v;
    if (v instanceof Map) return [...v.values(), ...v.keys()];
    if (v instanceof Set) return [...v.values()];
    return [];
  };
  while (queue.length > 0) {
    const obj = queue.shift();
    if (obj === null || typeof obj !== 'object' || seen.has(obj)) continue;
    if (visited++ >= OBSERVE_LIMIT) return { edges: [...edges.values()], complete: false };
    seen.add(obj);
    const owner = classOf(obj, known);
    const fields: Array<[string, unknown]> = Array.isArray(obj) || obj instanceof Map || obj instanceof Set ? inside(obj).map((v) => ['', v]) : Object.entries(obj);
    for (const [field, value] of fields) {
      const direct = classOf(value, known);
      if (owner !== null && direct !== null) add({ from: owner, to: direct, field, many: false });
      for (const item of inside(value)) {
        const c = classOf(item, known);
        if (owner !== null && c !== null) add({ from: owner, to: c, field, many: true });
        queue.push(item);
      }
      queue.push(value);
    }
  }
  return { edges: [...edges.values()], complete: true };
}
