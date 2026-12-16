import type { Component, ComponentKind, Design, Link } from '@odyssey/engine-sysdesign';
import { KINDS } from './edit.js';
import type { At } from './parts.js';

/**
 * Saving a learner's design per prompt, in this browser only.
 *
 * Stored text is not trusted (the learner, another tab or an older build can change it), so a
 * load rebuilds the design field by field and refuses anything that is not the shape below. A
 * number that was not a number when saved (an emptied field: JSON writes NaN as null) comes back
 * as NaN, so validation shows the same message it showed before the reload.
 */

export const storageKey = (promptId: string): string => `odyssey:sd-canvas:v1:${promptId}`;

export interface Saved {
  readonly v: 1;
  /** Where the learner started, so Reset can say what it goes back to. */
  readonly start: 'starter' | 'empty';
  readonly design: Design;
  /** Where the learner put parts on the board, by id. A part not listed stands in its own column. */
  readonly at?: Readonly<Record<string, At>>;
}

export type LoadResult =
  | { readonly kind: 'none' }
  | { readonly kind: 'ok'; readonly saved: Saved }
  | { readonly kind: 'unreadable' }
  | { readonly kind: 'unavailable' };

const KIND_SET: ReadonlySet<string> = new Set<string>(KINDS);
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const num = (x: unknown): number | null => (typeof x === 'number' ? x : x === null ? Number.NaN : null);

function readComponent(x: unknown): Component | null {
  if (!isObj(x) || typeof x.id !== 'string' || typeof x.label !== 'string' || typeof x.kind !== 'string' || !KIND_SET.has(x.kind)) return null;
  const replicas = num(x.replicas);
  const serviceMs = num(x.serviceMs);
  if (replicas === null || serviceMs === null) return null;
  const c: Record<string, unknown> = { id: x.id, kind: x.kind as ComponentKind, label: x.label, replicas, serviceMs };
  for (const k of ['hitRate', 'availability', 'costPerReplica', 'readReplicas', 'readShare', 'maxBacklog'] as const) {
    if (!(k in x) || x[k] === undefined) continue;
    const v = num(x[k]);
    if (v === null) return null;
    c[k] = v;
  }
  return c as unknown as Component;
}

function readLink(x: unknown): Link | null {
  if (!isObj(x) || typeof x.from !== 'string' || typeof x.to !== 'string') return null;
  const l: { from: string; to: string; share?: number; async?: boolean } = { from: x.from, to: x.to };
  if ('share' in x && x.share !== undefined) {
    const s = num(x.share);
    if (s === null) return null;
    l.share = s;
  }
  if (x.async === true) l.async = true;
  return l;
}

/** The places that can be read; one that cannot is left out, and its part stands where the layout puts it. */
function readPlaces(x: unknown): Record<string, At> {
  const out: [string, At][] = [];
  if (isObj(x)) for (const [id, p] of Object.entries(x)) if (isObj(p) && Number.isFinite(p.x) && Number.isFinite(p.y)) out.push([id, { x: Math.min(4000, Math.max(0, p.x as number)), y: Math.min(4000, Math.max(0, p.y as number)) }]);
  return Object.fromEntries(out);
}

/** Rebuilds a saved value, or null when it is not one this version wrote. */
export function parseSaved(text: string): Saved | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(raw) || raw.v !== 1 || (raw.start !== 'starter' && raw.start !== 'empty') || !isObj(raw.design)) return null;
  const d = raw.design;
  if (typeof d.entry !== 'string' || !Array.isArray(d.components) || !Array.isArray(d.links)) return null;
  const arrivalRate = num(d.arrivalRate);
  if (arrivalRate === null) return null;
  const components = d.components.map(readComponent);
  const links = d.links.map(readLink);
  if (components.some((c) => c === null) || links.some((l) => l === null)) return null;
  return {
    v: 1,
    start: raw.start,
    design: { entry: d.entry, arrivalRate, components: components as Component[], links: links as Link[] },
    ...(isObj(d) && isObj(raw.at) ? { at: readPlaces(raw.at) } : {}),
  };
}

export function loadSaved(promptId: string): LoadResult {
  let text: string | null;
  try {
    text = globalThis.localStorage.getItem(storageKey(promptId));
  } catch {
    return { kind: 'unavailable' };
  }
  if (text === null) return { kind: 'none' };
  const saved = parseSaved(text);
  return saved === null ? { kind: 'unreadable' } : { kind: 'ok', saved };
}

/** Saves; false when this browser refuses (storage off, full, or private mode). */
export function save(promptId: string, saved: Saved): boolean {
  try {
    globalThis.localStorage.setItem(storageKey(promptId), JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}

export function forget(promptId: string): void {
  try {
    globalThis.localStorage.removeItem(storageKey(promptId));
  } catch {
    /* nothing saved, nothing to remove */
  }
}
