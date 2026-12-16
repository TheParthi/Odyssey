import type { Component, ComponentKind, Design } from '@odyssey/engine-sysdesign';
import type { PropKind } from '../../../sim/props.js';
import { addComponent, addLink, updateComponent, updateLink, type ComponentPatch } from './edit.js';

/** Each part the studio offers: the real thing it is drawn as, its name, and what it is for in one line. */
export interface Part {
  readonly prop: PropKind;
  readonly name: string;
  readonly job: string;
}
export const PART: Readonly<Record<ComponentKind, Part>> = {
  client: { prop: 'asking', name: 'Users', job: 'The people or devices that send the requests.' },
  'load-balancer': { prop: 'balancer', name: 'Load balancer', job: 'Shares the requests out between your servers.' },
  gateway: { prop: 'gateway', name: 'Gateway', job: 'The front door. It checks each request and passes it on.' },
  service: { prop: 'server', name: 'App server', job: 'Runs the app’s own work.' },
  database: { prop: 'database', name: 'Database', job: 'Keeps the saved data safe.' },
  cache: { prop: 'cache', name: 'Cache', job: 'Remembers answers that are asked for often, so the part behind it can rest.' },
  queue: { prop: 'queue', name: 'Queue', job: 'Holds jobs in line, so a sudden rush knocks nothing over.' },
  worker: { prop: 'worker', name: 'Worker', job: 'Takes jobs from a queue and does them in the background.' },
  cdn: { prop: 'globe', name: 'CDN', job: 'Keeps copies of files close to the users.' },
  'object-store': { prop: 'disk', name: 'File storage', job: 'Keeps big files, such as photos and video.' },
  search: { prop: 'search', name: 'Search index', job: 'Finds text quickly.' },
  auth: { prop: 'lock', name: 'Login check', job: 'Checks who the user is.' },
  monitoring: { prop: 'screen', name: 'Monitoring', job: 'Watches the system and raises an alarm.' },
};
/** What can be put on the board, most used first. Users are there from the start. */
export const PALETTE: ReadonlyArray<ComponentKind> = ['load-balancer', 'gateway', 'service', 'database', 'cache', 'queue', 'worker', 'cdn', 'object-store', 'search', 'auth', 'monitoring'];

const STANDS_IN: Readonly<Partial<Record<ComponentKind, ComponentKind>>> = { worker: 'service', service: 'worker', gateway: 'load-balancer', 'load-balancer': 'gateway' };

export interface At {
  readonly x: number;
  readonly y: number;
}

/**
 * Puts a part of `kind` on the board, linked from `from` when one is given. How long this
 * problem's work takes is a fact of the problem, not a choice, so the new part takes its times,
 * hit rate and unit cost from the part of the same kind in the prompt's own design; how many
 * copies to run, and what joins what, is left to the learner.
 */
export function putPart(design: Design, starter: Design, kind: ComponentKind, from: string | null): { design: Design; id: string } {
  const taken = new Set(design.components.map((c) => c.id));
  const same = design.components.filter((c) => c.kind === kind).length;
  const r = addComponent(design, { kind, label: same === 0 ? PART[kind].name : `${PART[kind].name} ${String(same + 1)}` });
  const ofKind = (k: ComponentKind | undefined) => starter.components.find((c) => c.kind === k && !taken.has(c.id)) ?? starter.components.find((c) => c.kind === k);
  // An app server and a worker can do the same work, and a gateway can stand where a load balancer does.
  const like = ofKind(kind) ?? ofKind(STANDS_IN[kind]);
  let d = r.design;
  let id = r.id;
  if (like !== undefined) {
    const facts: { -readonly [K in keyof ComponentPatch]: ComponentPatch[K] } = { serviceMs: like.serviceMs };
    for (const k of ['hitRate', 'readShare', 'availability', 'costPerReplica', 'maxBacklog'] as const) if (like.kind === kind && like[k] !== undefined) facts[k] = like[k];
    // A target can name one part by its id, so the first part of that kind answers to it.
    if (like.kind === kind && !taken.has(like.id) && !d.components.some((c) => c.id === like.id)) facts.id = id = like.id;
    d = updateComponent(d, r.id, facts);
  }
  return { id, design: from === null ? d : join(d, starter, from, id) };
}

/** Joins two parts. A cache passes on only what it could not answer, and a queue hands over without waiting. */
export function join(design: Design, starter: Design, from: string, to: string): Design {
  if (from === to || design.links.some((l) => l.from === from && l.to === to)) return design;
  const known = starter.links.find((l) => l.from === from && l.to === to);
  const a = design.components.find((c) => c.id === from);
  const share = known !== undefined ? (known.share ?? 1) : a?.kind === 'cache' && a.hitRate !== undefined ? Number((1 - a.hitRate).toFixed(4)) : 1;
  return addLink(design, { from, to, share, async: a?.kind === 'queue' || known?.async === true });
}

/** A cache that answers more passes on less: its links follow its hit rate. */
export function setHitRate(design: Design, id: string, hitRate: number): Design {
  let d = updateComponent(design, id, { hitRate });
  design.links.forEach((l, i) => {
    if (l.from === id) d = updateLink(d, i, { share: Number((1 - hitRate).toFixed(4)) });
  });
  return d;
}

/** True when a link from `from` to `to` would close a loop, which the model cannot work out. */
export function closesLoop(design: Design, from: string, to: string): boolean {
  const seen = new Set<string>();
  const queue = [to];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (id === from) return true;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const l of design.links) if (l.from === id) queue.push(l.to);
  }
  return false;
}

export const nameOf = (c: Component): string => (c.label.trim() === '' ? PART[c.kind].name : c.label);
