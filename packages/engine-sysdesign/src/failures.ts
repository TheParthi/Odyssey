/**
 * The failure lab, on the learner's own design (System Design brief §10).
 *
 * A failure is a stated change to the design; the studio re-runs `check()` on the changed design
 * and shows which targets stop being met and why. Nothing here is a simulation of a real outage:
 * it is the same stated model, run on a design with one assumption changed, and labelled
 * `modelled` like everything else in this package.
 */

import type { Design } from './model.js';

export type Failure =
  /** One instance of the component is lost (replicas − 1). */
  | { readonly kind: 'lose-instance'; readonly component: string }
  /** The whole component is down: every request that needs it fails. */
  | { readonly kind: 'down'; readonly component: string }
  /** The cache answers nothing (outage, or a cold cache after a restart): every read falls through. */
  | { readonly kind: 'cache-cold'; readonly component: string }
  /** Every request to the component takes `factor` times as long (a slow disk, a noisy neighbour). */
  | { readonly kind: 'slow'; readonly component: string; readonly factor: number }
  /** Traffic multiplies by `factor` (a launch, a retry storm). */
  | { readonly kind: 'surge'; readonly factor: number };

export interface FailureNote {
  /** What the failure changes in the model, in words. */
  readonly change: string;
  /** Usual recoveries and their limits. Curated teaching text, not computed. */
  readonly recovery: string;
}

export function describeFailure(f: Failure): FailureNote {
  switch (f.kind) {
    case 'lose-instance':
      return { change: 'One instance of the component is removed; the rest carry its load.', recovery: 'Run N+1 instances so losing one still leaves enough capacity, and spread them across failure domains (zones). Autoscaling replaces the instance, but only after minutes, so the spare capacity has to exist already.' };
    case 'down':
      return { change: 'The component is unavailable: every request that needs it fails.', recovery: 'Replicas in separate failure domains, health checks that take it out of rotation, and a degraded mode (serve cached or partial answers) for the requests that can live without it.' };
    case 'cache-cold':
      return { change: "The cache's hit rate drops to 0, so every read goes to what is behind it.", recovery: 'Size the store behind the cache to survive at least a partial miss storm, warm the cache before taking traffic, and use request coalescing so one miss per key reaches the store instead of thousands (stampede protection).' };
    case 'slow':
      return { change: `Every request to the component takes ${String(f.factor)}× as long, so it also serves ${String(f.factor)}× fewer per second.`, recovery: 'Timeouts shorter than the caller\'s budget, a circuit breaker so callers stop waiting on it, and enough headroom that one slow instance does not push the rest past capacity.' };
    case 'surge':
      return { change: `Arrivals multiply by ${String(f.factor)}.`, recovery: 'Headroom for the expected peak, autoscaling for the slower part of the rise, and load shedding or rate limiting so the overload is refused at the edge instead of queueing everywhere.' };
  }
}

/** Returns a copy of `design` with the failure applied. Throws on an unknown component id. */
export function inject(design: Design, f: Failure): Design {
  if (f.kind === 'surge') return { ...design, arrivalRate: design.arrivalRate * f.factor };
  if (!design.components.some((c) => c.id === f.component)) throw new Error(`No component "${f.component}" in this design.`);
  return {
    ...design,
    components: design.components.map((c) => {
      if (c.id !== f.component) return c;
      switch (f.kind) {
        case 'lose-instance':
          return { ...c, replicas: Math.max(0, c.replicas - 1) };
        case 'down':
          return { ...c, availability: 0 };
        case 'cache-cold':
          return { ...c, hitRate: 0 };
        case 'slow':
          return { ...c, serviceMs: c.serviceMs * f.factor };
      }
    }),
    // A cold cache passes every request on: the miss link carries share 1.
    links: f.kind === 'cache-cold' ? design.links.map((l) => (l.from === f.component ? { ...l, share: 1 } : l)) : design.links,
  };
}
