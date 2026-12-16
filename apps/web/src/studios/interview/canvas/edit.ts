import { DEFAULT_AVAILABILITY, DEFAULT_COST, type Component, type ComponentKind, type Design, type Link } from '@odyssey/engine-sysdesign';

/**
 * Pure edits on a learner's `Design` for the "Build your own design" canvas. Each returns a new
 * design and never throws: whether the result is one the model can evaluate is the engine's
 * `validateDesign()`'s job, and the canvas shows its messages beside the field they name.
 */

/** Every kind the model knows, in the order the kind picker lists them. */
export const KINDS: ReadonlyArray<ComponentKind> = [
  'client',
  'load-balancer',
  'gateway',
  'cdn',
  'auth',
  'service',
  'cache',
  'database',
  'search',
  'object-store',
  'queue',
  'worker',
  'monitoring',
];

export const KIND_LABEL: Readonly<Record<ComponentKind, string>> = {
  client: 'Client (sends the requests)',
  'load-balancer': 'Load balancer',
  gateway: 'Gateway',
  cdn: 'CDN',
  auth: 'Auth service',
  service: 'Service',
  cache: 'Cache',
  database: 'Database',
  search: 'Search index',
  'object-store': 'Object store',
  queue: 'Queue',
  worker: 'Worker',
  monitoring: 'Monitoring',
};

/**
 * Work per request a NEW component starts with, in ms. Placeholders so a fresh box has a finite
 * capacity; the canvas says they are starting values to change, not recommendations.
 */
export const START_MS: Readonly<Record<ComponentKind, number>> = {
  client: 0,
  'load-balancer': 0.2,
  gateway: 0.5,
  cdn: 0.5,
  auth: 2,
  service: 5,
  cache: 0.5,
  database: 8,
  search: 10,
  'object-store': 20,
  queue: 1,
  worker: 50,
  monitoring: 1,
};

type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/** Keys that only one kind uses; changing the kind drops the ones the new kind would ignore. */
const ONLY: ReadonlyArray<{ key: 'hitRate' | 'readReplicas' | 'readShare' | 'maxBacklog'; kind: ComponentKind }> = [
  { key: 'hitRate', kind: 'cache' },
  { key: 'readReplicas', kind: 'database' },
  { key: 'readShare', kind: 'database' },
  { key: 'maxBacklog', kind: 'queue' },
];

/** The availability the model uses for `c`: its own, or the stated default for its kind. */
export const availabilityOf = (c: Component): number => c.availability ?? DEFAULT_AVAILABILITY[c.kind];
/** The monthly cost per instance the model uses for `c`: its own, or the default for its kind. */
export const costOf = (c: Component): number => c.costPerReplica ?? DEFAULT_COST[c.kind];

/** A short id from a kind or label, unique in `design`: "service", then "service-2", … */
export function uniqueId(design: Design, base: string): string {
  const slug =
    base
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'component';
  const taken = new Set(design.components.map((c) => c.id));
  if (!taken.has(slug)) return slug;
  for (let n = 2; ; n++) if (!taken.has(`${slug}-${String(n)}`)) return `${slug}-${String(n)}`;
}

/**
 * The empty design for a prompt: only the component that sends the requests, copied from the
 * starter's entry so its name matches the prompt, at the prompt's peak arrival rate.
 */
export function emptyDesign(starter: Design, peakRps: number): Design {
  const entry = starter.components.find((c) => c.id === starter.entry);
  const client: Component =
    entry === undefined ? { id: 'client', kind: 'client', label: 'Clients', replicas: 1, serviceMs: 0 } : { id: entry.id, kind: entry.kind, label: entry.label, replicas: entry.replicas, serviceMs: entry.serviceMs };
  return { entry: client.id, arrivalRate: peakRps, components: [client], links: [] };
}

/** The starter design, at the prompt's peak (check() runs it at the peak whatever is stored). */
export function starterDesign(starter: Design, peakRps: number): Design {
  return { ...starter, arrivalRate: peakRps };
}

/**
 * Adds a component of `kind`. When `from` names an existing component, a link from it (share 1)
 * is added too, so the new box is reached rather than orphaned.
 */
export function addComponent(design: Design, input: { kind: ComponentKind; label: string; from?: string }): { design: Design; id: string } {
  const label = input.label.trim() === '' ? KIND_LABEL[input.kind].replace(/ \(.*\)$/, '') : input.label.trim();
  const id = uniqueId(design, input.label.trim() === '' ? input.kind : label);
  const c: Mutable<Component> = { id, kind: input.kind, label, replicas: 1, serviceMs: START_MS[input.kind] };
  if (input.kind === 'cache') c.hitRate = 0.9;
  if (input.kind === 'database') {
    c.readReplicas = 0;
    c.readShare = 0.5;
  }
  if (input.kind === 'queue') c.maxBacklog = 1_000_000;
  const linked = input.from !== undefined && design.components.some((x) => x.id === input.from);
  return {
    id,
    design: {
      ...design,
      components: [...design.components, c],
      links: linked && input.from !== undefined ? [...design.links, { from: input.from, to: id }] : design.links,
    },
  };
}

/** Removes a component and every link to or from it. Removing the entry leaves no entry, which validation reports. */
export function removeComponent(design: Design, id: string): Design {
  return {
    ...design,
    entry: design.entry === id ? '' : design.entry,
    components: design.components.filter((c) => c.id !== id),
    links: design.links.filter((l) => l.from !== id && l.to !== id),
  };
}

export type ComponentPatch = Partial<Omit<Mutable<Component>, 'kind'>>;

/**
 * Changes fields of one component. A new `id` is carried into every link and the entry, so a
 * rename never breaks the design. A field set to `undefined` is removed (back to its default).
 */
export function updateComponent(design: Design, id: string, patch: ComponentPatch): Design {
  const newId = patch.id;
  const components = design.components.map((c) => {
    if (c.id !== id) return c;
    const next: Record<string, unknown> = { ...c };
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete next[k];
      else next[k] = v;
    }
    return next as unknown as Component;
  });
  if (newId === undefined || newId === id) return { ...design, components };
  return {
    ...design,
    components,
    entry: design.entry === id ? newId : design.entry,
    links: design.links.map((l) => ({ ...l, from: l.from === id ? newId : l.from, to: l.to === id ? newId : l.to })),
  };
}

/** Changes a component's kind, dropping the settings only another kind uses and giving the new kind's own a starting value. */
export function changeKind(design: Design, id: string, kind: ComponentKind): Design {
  return {
    ...design,
    components: design.components.map((c) => {
      if (c.id !== id) return c;
      const next: Record<string, unknown> = { ...c, kind };
      for (const o of ONLY) if (o.kind !== kind) delete next[o.key];
      if (kind === 'cache' && next.hitRate === undefined) next.hitRate = 0.9;
      if (kind === 'queue' && next.maxBacklog === undefined) next.maxBacklog = 1_000_000;
      return next as unknown as Component;
    }),
    // An async hand-off is only offered from a queue; a component that stops being one stops handing off.
    links: kind === 'queue' ? design.links : design.links.map((l) => (l.from === id && l.async === true ? withoutAsync(l) : l)),
  };
}

function withoutAsync(l: Link): Link {
  return l.share === undefined ? { from: l.from, to: l.to } : { from: l.from, to: l.to, share: l.share };
}

export function addLink(design: Design, link: { from: string; to: string; share: number; async: boolean }): Design {
  const l: Mutable<Link> = { from: link.from, to: link.to };
  if (link.share !== 1) l.share = link.share;
  if (link.async) l.async = true;
  return { ...design, links: [...design.links, l] };
}

export function removeLink(design: Design, index: number): Design {
  return { ...design, links: design.links.filter((_, i) => i !== index) };
}

export function updateLink(design: Design, index: number, patch: { share?: number; async?: boolean }): Design {
  return {
    ...design,
    links: design.links.map((l, i) => {
      if (i !== index) return l;
      const next: Mutable<Link> = { from: l.from, to: l.to };
      const share = 'share' in patch ? patch.share : l.share;
      const isAsync = 'async' in patch ? patch.async : l.async;
      if (share !== undefined) next.share = share;
      if (isAsync === true) next.async = true;
      return next;
    }),
  };
}

export function setEntry(design: Design, id: string): Design {
  return { ...design, entry: id };
}

export const labelOf = (design: Design, id: string): string => design.components.find((c) => c.id === id)?.label ?? id;
