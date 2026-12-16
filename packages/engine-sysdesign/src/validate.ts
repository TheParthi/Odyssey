/**
 * S-3: is a learner's design one the model can evaluate?
 *
 * The canvas calls `validateDesign()` before `evaluate()` / `check()`. An `error` means the model
 * would give a meaningless or misleading number (a link to nothing, a loop, a zero-capacity
 * component, a share above 1), so the canvas shows the problem instead of any figure. A `warning`
 * means the numbers are still well defined but probably not what the learner meant (a component
 * nothing reaches, a hit rate on something that is not a cache, which the model ignores).
 *
 * Every problem names the field it is about and says what to change, in one sentence. Nothing
 * here judges whether the design is good: that is `check()`'s job, and only for valid designs.
 */

import type { ComponentKind, Design } from './model.js';

export type ValidationCode =
  | 'no-components'
  | 'empty-id'
  | 'duplicate-id'
  | 'unknown-kind'
  | 'bad-replicas'
  | 'bad-service-ms'
  | 'bad-hit-rate'
  | 'hit-rate-ignored'
  | 'bad-availability'
  | 'bad-cost'
  | 'bad-read-replicas'
  | 'database-only'
  | 'bad-read-share'
  | 'bad-max-backlog'
  | 'queue-only'
  | 'bad-arrival-rate'
  | 'missing-entry'
  | 'link-to-nothing'
  | 'self-link'
  | 'duplicate-link'
  | 'bad-share'
  | 'zero-share'
  | 'loop'
  | 'unreached'
  | 'hit-rate-mismatch';

export interface ValidationProblem {
  readonly code: ValidationCode;
  readonly severity: 'error' | 'warning';
  /** The component the problem is about, when there is one. */
  readonly component?: string;
  /** The index of the link in `design.links`, when it is about a link. */
  readonly link?: number;
  /** The field to change, e.g. "replicas", "links[3].share", "entry". */
  readonly field: string;
  /** What is wrong and what to do, in one sentence. */
  readonly message: string;
}

export interface Validation {
  /** True when there are no errors: evaluate() and check() can run. Warnings may remain. */
  readonly ok: boolean;
  readonly problems: ReadonlyArray<ValidationProblem>;
}

const KINDS: ReadonlySet<ComponentKind> = new Set<ComponentKind>(['client', 'gateway', 'service', 'cache', 'database', 'queue', 'load-balancer', 'cdn', 'object-store', 'search', 'auth', 'monitoring', 'worker']);

const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);
const whole = (n: unknown): n is number => finite(n) && Number.isInteger(n);

/** Checks a design before it is evaluated. Errors block evaluation; warnings are shown beside it. */
export function validateDesign(design: Design): Validation {
  const problems: ValidationProblem[] = [];
  const error = (p: Omit<ValidationProblem, 'severity'>): void => void problems.push({ ...p, severity: 'error' });
  const warn = (p: Omit<ValidationProblem, 'severity'>): void => void problems.push({ ...p, severity: 'warning' });

  if (design.components.length === 0) error({ code: 'no-components', field: 'components', message: 'The design has no components yet: add at least the one that receives the requests.' });

  const ids = new Set<string>();
  for (const c of design.components) {
    const name = c.label !== '' ? c.label : c.id;
    if (c.id.trim() === '') error({ code: 'empty-id', field: 'id', message: `A component (${c.label || 'unnamed'}) has no id: give it a short unique name.` });
    else if (ids.has(c.id)) error({ code: 'duplicate-id', component: c.id, field: 'id', message: `Two components are called "${c.id}": links could not tell them apart, so rename one.` });
    ids.add(c.id);
    if (!KINDS.has(c.kind)) error({ code: 'unknown-kind', component: c.id, field: 'kind', message: `${name} has kind "${String(c.kind)}", which the model does not know: pick one of ${[...KINDS].join(', ')}.` });
    if (!whole(c.replicas) || c.replicas < 1) error({ code: 'bad-replicas', component: c.id, field: 'replicas', message: `${name} has ${String(c.replicas)} replicas: it needs a whole number of at least 1, or it can serve nothing.` });
    // A client is the source of the requests, not a server: 0 ms (no capacity limit) is how the model draws it.
    if (!finite(c.serviceMs) || c.serviceMs < 0 || (c.serviceMs === 0 && c.kind !== 'client')) error({ code: 'bad-service-ms', component: c.id, field: 'serviceMs', message: `${name} takes ${String(c.serviceMs)} ms per request: give a positive time (a fraction of a millisecond is fine); only a client, which sends the requests, may take 0.` });
    if (c.hitRate !== undefined) {
      if (!finite(c.hitRate) || c.hitRate < 0 || c.hitRate > 1) error({ code: 'bad-hit-rate', component: c.id, field: 'hitRate', message: `${name} has hit rate ${String(c.hitRate)}: it is a fraction between 0 and 1 (0.9 means 9 reads in 10 are answered by the cache).` });
      else if (c.kind !== 'cache') warn({ code: 'hit-rate-ignored', component: c.id, field: 'hitRate', message: `${name} is a ${c.kind}, so the model ignores its hit rate: only a cache answers reads itself. Model the miss path with a link share instead.` });
    }
    if (c.availability !== undefined && (!finite(c.availability) || c.availability <= 0 || c.availability > 1))
      error({ code: 'bad-availability', component: c.id, field: 'availability', message: `${name} has availability ${String(c.availability)}: it is the chance one instance is up, above 0 and at most 1 (0.999 is "three nines").` });
    if (c.costPerReplica !== undefined && (!finite(c.costPerReplica) || c.costPerReplica < 0)) error({ code: 'bad-cost', component: c.id, field: 'costPerReplica', message: `${name} costs ${String(c.costPerReplica)} per replica: a cost cannot be negative.` });
    if (c.readReplicas !== undefined) {
      if (c.kind !== 'database') warn({ code: 'database-only', component: c.id, field: 'readReplicas', message: `${name} is a ${c.kind}, so the model ignores read replicas: they apply to databases only. Use replicas to scale it.` });
      else if (!whole(c.readReplicas) || c.readReplicas < 0) error({ code: 'bad-read-replicas', component: c.id, field: 'readReplicas', message: `${name} has ${String(c.readReplicas)} read replicas: use a whole number, 0 or more.` });
    }
    if (c.readShare !== undefined) {
      if (c.kind !== 'database') warn({ code: 'database-only', component: c.id, field: 'readShare', message: `${name} is a ${c.kind}, so the model ignores its read share: it applies to databases only.` });
      else if (!finite(c.readShare) || c.readShare < 0 || c.readShare > 1) error({ code: 'bad-read-share', component: c.id, field: 'readShare', message: `${name} has read share ${String(c.readShare)}: it is the fraction of requests that are reads, between 0 and 1.` });
    }
    if (c.maxBacklog !== undefined) {
      if (c.kind !== 'queue') warn({ code: 'queue-only', component: c.id, field: 'maxBacklog', message: `${name} is a ${c.kind}, so the model ignores its backlog limit: it applies to queues only.` });
      else if (!whole(c.maxBacklog) || c.maxBacklog < 1) error({ code: 'bad-max-backlog', component: c.id, field: 'maxBacklog', message: `${name} can hold ${String(c.maxBacklog)} messages: use a whole number of at least 1.` });
    }
  }

  if (!finite(design.arrivalRate) || design.arrivalRate <= 0) error({ code: 'bad-arrival-rate', field: 'arrivalRate', message: `The arrival rate is ${String(design.arrivalRate)} requests per second: use a positive number (the prompt's peak, from your capacity estimate).` });
  if (!ids.has(design.entry)) error({ code: 'missing-entry', field: 'entry', message: design.entry === '' ? 'No component is marked as the entry: choose the one that receives the requests.' : `The entry is "${design.entry}", but no component has that id: choose the one that receives the requests.` });

  const seenLinks = new Set<string>();
  design.links.forEach((l, i) => {
    const at = `links[${String(i)}]`;
    const bad = [l.from, l.to].filter((x) => !ids.has(x));
    if (bad.length > 0) {
      error({ code: 'link-to-nothing', link: i, field: at, message: `The link ${l.from} → ${l.to} names ${bad.map((x) => `"${x}"`).join(' and ')}, which ${bad.length === 1 ? 'is' : 'are'} not a component: fix the name or remove the link.` });
      return;
    }
    if (l.from === l.to) error({ code: 'self-link', link: i, component: l.from, field: at, message: `${l.from} links to itself: the model cannot evaluate a request that returns to where it is. Remove the link (retries are not modelled).` });
    const key = `${l.from}→${l.to}`;
    if (seenLinks.has(key)) error({ code: 'duplicate-link', link: i, field: at, message: `There are two links ${l.from} → ${l.to}: traffic would be counted twice. Keep one, with the combined share.` });
    seenLinks.add(key);
    if (l.share !== undefined) {
      if (!finite(l.share) || l.share < 0 || l.share > 1)
        error({ code: 'bad-share', link: i, field: `${at}.share`, message: `The link ${l.from} → ${l.to} has share ${String(l.share)}: it is the fraction of requests reaching ${l.from} that continue to ${l.to}, between 0 and 1.` });
      else if (l.share === 0) warn({ code: 'zero-share', link: i, field: `${at}.share`, message: `The link ${l.from} → ${l.to} has share 0, so no traffic uses it: remove it, or give the fraction that really continues.` });
    }
  });

  // Loops (through any link, synchronous or not): the model pushes traffic forward once and
  // cannot evaluate a request that comes back. Self-links are reported above.
  const out = new Map<string, string[]>();
  for (const l of design.links) if (ids.has(l.from) && ids.has(l.to) && l.from !== l.to) out.set(l.from, [...(out.get(l.from) ?? []), l.to]);
  const state = new Map<string, 1 | 2>();
  const reported = new Set<string>();
  const visit = (id: string, path: string[]): void => {
    state.set(id, 1);
    for (const to of out.get(id) ?? []) {
      if (state.get(to) === 1) {
        const loop = [...path.slice(path.indexOf(to)), to];
        const key = [...new Set(loop)].sort().join('|');
        if (!reported.has(key)) {
          reported.add(key);
          error({ code: 'loop', component: to, field: 'links', message: `Traffic goes round in a loop: ${loop.join(' → ')}. The model cannot evaluate a loop; remove the link that sends requests back.` });
        }
      } else if (state.get(to) === undefined) visit(to, [...path, to]);
    }
    state.set(id, 2);
  };
  for (const id of ids) if (state.get(id) === undefined) visit(id, [id]);

  // A cache's hit rate is not applied by the model: its outgoing (miss-path) link share is. Say so
  // when the two disagree, so the learner knows which number the figures use.
  for (const c of design.components) {
    if (c.kind !== 'cache' || c.hitRate === undefined || !finite(c.hitRate)) continue;
    design.links.forEach((l, i) => {
      if (l.from !== c.id || l.async === true) return;
      const share = l.share ?? 1;
      if (finite(share) && Math.abs(share - (1 - c.hitRate!)) > 0.005)
        warn({ code: 'hit-rate-mismatch', component: c.id, link: i, field: `links[${String(i)}].share`, message: `${c.label || c.id} has hit rate ${String(c.hitRate)}, so ${String(Math.round((1 - c.hitRate!) * 1000) / 1000)} of reads should miss, but the link ${l.from} → ${l.to} carries ${String(share)}. The model uses the link share: set it to 1 − hit rate.` });
    });
  }

  // Components nothing reaches from the entry: still costed, but they receive no traffic.
  if (ids.has(design.entry)) {
    const reach = new Set<string>();
    const stack = [design.entry];
    while (stack.length > 0) {
      const id = stack.pop() as string;
      if (reach.has(id)) continue;
      reach.add(id);
      stack.push(...(out.get(id) ?? []));
    }
    for (const c of design.components)
      if (ids.has(c.id) && !reach.has(c.id))
        warn({ code: 'unreached', component: c.id, field: 'links', message: `Nothing reaches ${c.label || c.id} from the entry, so it gets no traffic in the model (it is still costed): link it from the component that calls it, or remove it.` });
  }

  return { ok: !problems.some((p) => p.severity === 'error'), problems };
}
