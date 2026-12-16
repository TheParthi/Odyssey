import type { Design } from '@odyssey/engine-sysdesign';

/**
 * A deterministic layered layout for the canvas diagram, top to bottom from the entry.
 *
 * Layer = the longest chain of links from the entry (so every link points downwards in an acyclic
 * design). Within a layer, components are ordered by the average position of the components that
 * link to them (two sweeps), ties kept in the design's own order. Components nothing reaches go in
 * a last layer of their own. A loop cannot be evaluated by the model, but it can still be drawn:
 * the depth is capped at the number of components, so the layering always finishes.
 */
export interface Layers {
  /** Component ids, one array per layer, top first. The last is the unreached layer when `unreached` is non-empty. */
  readonly layers: ReadonlyArray<ReadonlyArray<string>>;
  readonly unreached: ReadonlyArray<string>;
}

export function layerDesign(design: Design): Layers {
  const ids = design.components.map((c) => c.id);
  const known = new Set(ids);
  const links = design.links.filter((l) => known.has(l.from) && known.has(l.to) && l.from !== l.to);
  const out = new Map<string, string[]>();
  for (const l of links) out.set(l.from, [...(out.get(l.from) ?? []), l.to]);

  const reached = new Set<string>();
  if (known.has(design.entry)) {
    const stack = [design.entry];
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (reached.has(id)) continue;
      reached.add(id);
      stack.push(...(out.get(id) ?? []));
    }
  }

  const depth = new Map<string, number>();
  if (known.has(design.entry)) depth.set(design.entry, 0);
  const cap = Math.max(0, ids.length - 1);
  for (let round = 0; round < ids.length; round++) {
    let changed = false;
    for (const l of links) {
      const d = depth.get(l.from);
      if (d === undefined || !reached.has(l.to) || l.to === design.entry) continue;
      const next = Math.min(cap, d + 1);
      if ((depth.get(l.to) ?? -1) < next) {
        depth.set(l.to, next);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const count = depth.size === 0 ? 0 : Math.max(...depth.values()) + 1;
  const layers: string[][] = Array.from({ length: count }, () => []);
  for (const id of ids) {
    const d = depth.get(id);
    if (d !== undefined) layers[d]?.push(id);
  }

  // Two sweeps of barycentre ordering: each component sits under the average position of its callers.
  const order = new Map<string, number>(ids.map((id, i) => [id, i]));
  for (let sweep = 0; sweep < 2; sweep++) {
    const pos = new Map<string, number>();
    layers.forEach((layer, li) => {
      if (li > 0) {
        const score = (id: string): number => {
          const parents = links.filter((l) => l.to === id && pos.has(l.from)).map((l) => pos.get(l.from) as number);
          return parents.length === 0 ? Number.POSITIVE_INFINITY : parents.reduce((s, p) => s + p, 0) / parents.length;
        };
        layer.sort((a, b) => {
          const d = score(a) - score(b);
          return Number.isNaN(d) || d === 0 ? (order.get(a) ?? 0) - (order.get(b) ?? 0) : d;
        });
      }
      layer.forEach((id, i) => pos.set(id, (i + 0.5) / layer.length));
    });
  }

  const unreached = ids.filter((id) => !depth.has(id));
  return { layers: unreached.length > 0 ? [...layers, unreached] : layers, unreached };
}
