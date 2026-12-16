/**
 * The learner's own design, evaluated against a problem's targets.
 *
 * `analyse()` (model.ts) answers "what load does each box see, and where does it break". This
 * file builds on the same stated M/M/1 model and adds what an interviewer actually asks next:
 * how long a request takes end to end, how often it succeeds, what the design costs, what
 * happens to a queue whose consumers fall behind, and which box takes everything down with it.
 *
 * Provenance, the same rule as model.ts: every number here is `modelled` (a consequence of the
 * assumptions in `evaluationAssumptions()`) and never a prediction of a real system. The
 * defaults per component kind are Odyssey's own illustrative values, not any provider's figures;
 * the learner can change every one of them.
 */

import type { Component, ComponentKind, Design, Link } from './model.js';

/** Stated default chance that one instance is up. Illustrative, editable per component. */
export const DEFAULT_AVAILABILITY: Readonly<Record<ComponentKind, number>> = {
  client: 1,
  gateway: 0.999,
  'load-balancer': 0.9995,
  service: 0.999,
  cache: 0.999,
  database: 0.999,
  queue: 0.9995,
  worker: 0.999,
  cdn: 0.9999,
  'object-store': 0.9999,
  search: 0.999,
  auth: 0.999,
  monitoring: 0.999,
};

/** Stated default monthly cost of one instance, in Odyssey's own illustrative units. */
export const DEFAULT_COST: Readonly<Record<ComponentKind, number>> = {
  client: 0,
  gateway: 60,
  'load-balancer': 25,
  service: 70,
  cache: 120,
  database: 400,
  queue: 90,
  worker: 70,
  cdn: 50,
  'object-store': 30,
  search: 300,
  auth: 70,
  monitoring: 40,
};

export interface EvaluateOptions {
  /** Milliseconds every synchronous hop adds. Default 0, which matches analyse(). */
  readonly hopMs?: number;
}

export interface ComponentEval {
  readonly id: string;
  readonly label: string;
  readonly kind: ComponentKind;
  /** Requests per second reaching this component. */
  readonly rps: number;
  /** Instances counted for capacity and availability (database: primary + read replicas). */
  readonly instances: number;
  readonly capacity: number;
  /** Busiest instance group's utilisation (database: the larger of primary and read replicas). */
  readonly utilisation: number;
  /** Service time plus modelled queueing, for one request here. Infinity when saturated. */
  readonly latencyMs: number;
  readonly saturated: boolean;
  /** Chance the component (all its instances together) can serve a request. */
  readonly availability: number;
  /** Chance a request entering the design passes through this component, 0–1. */
  readonly reach: number;
  readonly monthlyCost: number;
}

export interface Backlog {
  readonly queue: string;
  readonly consumer: string;
  /** Messages per second arriving for this consumer. */
  readonly inRate: number;
  /** Messages per second the consumer can take. */
  readonly outRate: number;
  /** inRate − outRate when positive, else 0. */
  readonly growthPerSecond: number;
  /** Seconds until the queue's stated maxBacklog is full; Infinity when it never fills. */
  readonly secondsToFull: number;
}

export interface Evaluation {
  readonly components: ReadonlyArray<ComponentEval>;
  readonly bottleneck: ComponentEval | null;
  /** Expected end-to-end latency of one request (synchronous part only). Infinity if any reached component is saturated. */
  readonly latencyMs: number;
  /** Chance one request succeeds end to end (synchronous part only). */
  readonly availability: number;
  readonly monthlyCost: number;
  /** Arrival rate at which the first component reaches capacity. */
  readonly breakingPointRps: number;
  readonly backlogs: ReadonlyArray<Backlog>;
  /** Components every request passes through that have a single instance. */
  readonly singlePointsOfFailure: ReadonlyArray<string>;
  /** Components nothing links to from the entry. */
  readonly unreachable: ReadonlyArray<string>;
  readonly warnings: ReadonlyArray<string>;
}

/** The assumptions behind evaluate(), in words, for display beside every figure. */
export function evaluationAssumptions(): ReadonlyArray<string> {
  return [
    'Everything in the queueing model (model.ts) still holds: steady arrivals, equal work per request, perfect load sharing, M/M/1 waiting time.',
    'A link\'s share is the chance a request takes it. Calls to different downstream components happen one after another, so their latencies add.',
    'Instances fail independently. A group of r instances, each up with chance a, is up with chance 1 − (1 − a)^r.',
    'A request succeeds only if every component on the path it takes is up. Retries, timeouts and partial answers are not modelled.',
    'Database writes go to the primary instances only; reads are shared by the primary and read replicas. Replication lag is not modelled: a read replica may return stale data, and the design must allow that.',
    'An asynchronous hand-off (a queue to its consumers) ends the request: the consumers still do the work, but the request does not wait for them or fail with them.',
    'Costs are Odyssey\'s own illustrative units per instance per month, not any provider\'s prices. Data transfer, storage volume and licences are not counted.',
  ];
}

const round = (n: number, places = 1): number => {
  if (!Number.isFinite(n)) return n;
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

const groupUp = (a: number, r: number): number => (r <= 0 ? 0 : 1 - (1 - a) ** r);

/**
 * Evaluate a design. Pure arithmetic over the stated model; no randomness.
 *
 * Cycles are refused (a warning, and the cyclic part receives no traffic), exactly as analyse() does.
 */
export function evaluate(design: Design, options: EvaluateOptions = {}): Evaluation {
  const hopMs = options.hopMs ?? 0;
  const byId = new Map(design.components.map((c) => [c.id, c]));
  const out = new Map<string, Link[]>();
  for (const l of design.links) out.set(l.from, [...(out.get(l.from) ?? []), l]);
  const warnings: string[] = [];

  // Traffic (rps) and reach (chance a request passes through), pushed breadth-first in a
  // topological order so a component's total is known before it is passed on.
  const indeg = new Map<string, number>(design.components.map((c) => [c.id, 0]));
  for (const l of design.links) if (byId.has(l.to)) indeg.set(l.to, (indeg.get(l.to) ?? 0) + 1);
  const reachable = new Set<string>();
  const stack = [design.entry];
  while (stack.length > 0) {
    const id = stack.pop() as string;
    if (reachable.has(id)) continue;
    reachable.add(id);
    for (const l of out.get(id) ?? []) stack.push(l.to);
  }
  // Only links inside the reachable part count towards in-degree for the ordering.
  const inReach = new Map<string, number>([...reachable].map((id) => [id, 0]));
  for (const l of design.links) if (reachable.has(l.from) && reachable.has(l.to)) inReach.set(l.to, (inReach.get(l.to) ?? 0) + 1);
  const order: string[] = [];
  const ready = [...reachable].filter((id) => (inReach.get(id) ?? 0) === 0);
  while (ready.length > 0) {
    const id = ready.shift() as string;
    order.push(id);
    for (const l of out.get(id) ?? []) {
      if (!reachable.has(l.to)) continue;
      const left = (inReach.get(l.to) ?? 0) - 1;
      inReach.set(l.to, left);
      if (left === 0) ready.push(l.to);
    }
  }
  if (order.length < reachable.size) warnings.push('The design has a loop (a component that eventually sends traffic back to itself). The model cannot evaluate loops; the components in it are treated as receiving no traffic.');

  const rps = new Map<string, number>([[design.entry, design.arrivalRate]]);
  const reach = new Map<string, number>([[design.entry, 1]]);
  const syncReach = new Map<string, number>([[design.entry, 1]]);
  for (const id of order) {
    const r = rps.get(id) ?? 0;
    const p = reach.get(id) ?? 0;
    const ps = syncReach.get(id) ?? 0;
    for (const l of out.get(id) ?? []) {
      if (!order.includes(l.to)) continue;
      const share = l.share ?? 1;
      rps.set(l.to, (rps.get(l.to) ?? 0) + r * share);
      reach.set(l.to, Math.min(1, (reach.get(l.to) ?? 0) + p * share));
      if (l.async !== true) syncReach.set(l.to, Math.min(1, (syncReach.get(l.to) ?? 0) + ps * share));
    }
  }

  const evals = new Map<string, ComponentEval>();
  const rawUtil = new Map<string, number>();
  for (const c of design.components) {
    const arriving = rps.get(c.id) ?? 0;
    const a = c.availability ?? DEFAULT_AVAILABILITY[c.kind];
    const cost = c.costPerReplica ?? DEFAULT_COST[c.kind];
    const perInstance = c.serviceMs <= 0 ? Infinity : 1000 / c.serviceMs;
    const readReplicas = c.kind === 'database' ? Math.max(0, c.readReplicas ?? 0) : 0;
    const readShare = c.kind === 'database' ? Math.min(1, Math.max(0, c.readShare ?? 0)) : 0;
    let utilisation: number;
    let latencyMs: number;
    let availability: number;
    let capacity: number;
    const mm1 = (u: number): number => (u >= 1 ? Infinity : c.serviceMs + c.serviceMs * (u / (1 - u)));
    if (readReplicas > 0) {
      // Writes on the primary group; reads spread over primary and read replicas together.
      const writes = arriving * (1 - readShare);
      const reads = arriving * readShare;
      const total = c.replicas + readReplicas;
      const primaryLoad = writes + (reads * c.replicas) / total;
      const replicaLoad = (reads * readReplicas) / total;
      const uP = c.replicas === 0 ? Infinity : primaryLoad / (perInstance * c.replicas);
      const uR = replicaLoad / (perInstance * readReplicas);
      utilisation = Math.max(uP, uR);
      const latP = mm1(uP);
      const latR = mm1(uR);
      const readLat = (latP * c.replicas + latR * readReplicas) / total;
      latencyMs = (1 - readShare) * latP + readShare * readLat;
      availability = (1 - readShare) * groupUp(a, c.replicas) + readShare * groupUp(a, total);
      capacity = perInstance * total;
    } else {
      capacity = perInstance * c.replicas;
      utilisation = capacity === 0 ? Infinity : arriving / capacity;
      latencyMs = mm1(utilisation);
      availability = c.kind === 'client' ? 1 : groupUp(a, c.replicas);
    }
    if (arriving === 0) {
      utilisation = 0;
      latencyMs = c.serviceMs;
    }
    rawUtil.set(c.id, utilisation);
    evals.set(c.id, {
      id: c.id,
      label: c.label,
      kind: c.kind,
      rps: round(arriving),
      instances: c.replicas + readReplicas,
      capacity: round(capacity),
      utilisation: round(utilisation, 3),
      latencyMs: Number.isFinite(latencyMs) ? round(latencyMs) : Infinity,
      saturated: utilisation >= 1,
      availability,
      reach: round(reach.get(c.id) ?? 0, 4),
      monthlyCost: (c.replicas + readReplicas) * cost,
    });
  }

  // Expected latency and availability of the synchronous part, computed bottom-up:
  // L(x) = latency(x) + Σ share·(hop + L(child)),  A(x) = avail(x) · Π ((1 − share) + share·A(child)).
  const L = new Map<string, number>();
  const A = new Map<string, number>();
  for (const id of [...order].reverse()) {
    const e = evals.get(id);
    if (e === undefined) continue;
    let lat = e.rps > 0 ? e.latencyMs : 0;
    let av = e.availability;
    for (const l of out.get(id) ?? []) {
      if (l.async === true || !order.includes(l.to)) continue;
      const share = l.share ?? 1;
      lat += share * (hopMs + (L.get(l.to) ?? 0));
      av *= 1 - share + share * (A.get(l.to) ?? 1);
    }
    L.set(id, lat);
    A.set(id, av);
  }

  const backlogs: Backlog[] = [];
  for (const l of design.links) {
    if (l.async !== true) continue;
    const q = byId.get(l.from);
    const consumer = evals.get(l.to);
    if (q === undefined || consumer === undefined) continue;
    const inRate = (rps.get(l.from) ?? 0) * (l.share ?? 1);
    const outRate = consumer.capacity;
    const growth = Math.max(0, inRate - outRate);
    const max = q.maxBacklog ?? Infinity;
    backlogs.push({
      queue: q.id,
      consumer: l.to,
      inRate: round(inRate),
      outRate: round(outRate),
      growthPerSecond: round(growth),
      secondsToFull: growth === 0 ? Infinity : round(max / growth),
    });
    if (growth > 0) warnings.push(`${consumer.label} takes ${String(round(outRate))} messages/second but ${String(round(inRate))} arrive, so ${q.label} grows by ${String(round(growth))} messages every second${Number.isFinite(max) ? ` and is full after about ${String(round(max / growth))} seconds` : ' without limit'}.`);
  }

  const list = design.components.map((c) => evals.get(c.id)).filter((e): e is ComponentEval => e !== undefined);
  const reached = list.filter((e) => e.rps > 0);
  const bottleneck = reached.length === 0 ? null : reached.reduce((w, e) => (e.utilisation > w.utilisation ? e : w));
  let breakingPointRps = Infinity;
  // Every component's load grows in proportion to the arrival rate, so component e reaches
  // utilisation 1 at arrivalRate / utilisation(e).
  for (const e of reached) {
    const u = rawUtil.get(e.id) ?? 0;
    if (!Number.isFinite(e.capacity) || design.arrivalRate <= 0 || u <= 0) continue;
    const atBreak = design.arrivalRate / u;
    if (atBreak < breakingPointRps) breakingPointRps = atBreak;
  }
  const spof = list
    .filter((e) => e.kind !== 'client' && (syncReach.get(e.id) ?? 0) >= 0.9999 && e.instances === 1)
    .map((e) => e.id);
  const unreachable = design.components.filter((c) => !reachable.has(c.id)).map((c) => c.id);
  for (const id of unreachable) warnings.push(`${byId.get(id)?.label ?? id} receives no traffic: nothing links to it from the entry point.`);
  for (const e of reached) {
    if (e.saturated) warnings.push(`${e.label} is over capacity: ${String(e.rps)} requests/second against ${String(e.capacity)} it can serve.`);
    else if (e.utilisation > 0.8) warnings.push(`${e.label} is at ${String(Math.round(e.utilisation * 100))}% utilisation; above about 80% waiting time rises steeply.`);
  }
  for (const id of spof) warnings.push(`${byId.get(id)?.label ?? id} is a single point of failure: every request passes through it and it has one instance.`);

  const anySaturatedOnPath = list.some((e) => e.saturated && (syncReach.get(e.id) ?? 0) > 0);
  return {
    components: list,
    bottleneck,
    latencyMs: anySaturatedOnPath ? Infinity : round(L.get(design.entry) ?? 0),
    availability: A.get(design.entry) ?? 0,
    monthlyCost: list.reduce((s, e) => s + e.monthlyCost, 0),
    breakingPointRps: Number.isFinite(breakingPointRps) ? round(breakingPointRps) : Infinity,
    backlogs,
    singlePointsOfFailure: spof,
    unreachable,
    warnings,
  };
}
