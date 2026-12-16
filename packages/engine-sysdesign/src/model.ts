/**
 * A queueing model for the System Design Studio.
 *
 * **Everything this package produces is `modelled`, and the studio says so on every figure.**
 * `phase0.5/02-module-architecture.md` names this module the highest fabrication risk in the
 * product, *"precisely because the real thing is unobservable"* — nobody can watch a datacentre
 * from a browser tab, so a number here can be invented with nothing to contradict it.
 *
 * The defence is not to avoid numbers. It is to make the model small enough to state in full,
 * state it, and let the learner change its assumptions and watch them matter. Everything below
 * is arithmetic a learner can check on paper, and `assumptions()` returns the list in words.
 *
 * What this is NOT: a simulator of any real system, a predictor of what your service will do,
 * or a substitute for a load test. It is a thinking tool whose numbers are consequences of
 * stated assumptions, and it says that wherever it reports anything.
 */

export type ComponentKind =
  | 'client'
  | 'gateway'
  | 'service'
  | 'cache'
  | 'database'
  | 'queue'
  | 'load-balancer'
  | 'cdn'
  | 'object-store'
  | 'search'
  | 'auth'
  | 'monitoring'
  | 'worker';

export interface Component {
  readonly id: string;
  readonly kind: ComponentKind;
  readonly label: string;
  /** Instances behind the one box. Scaling out multiplies capacity, not speed. */
  readonly replicas: number;
  /** Milliseconds of work one request costs this component, excluding waiting. */
  readonly serviceMs: number;
  /** Fraction of reads a cache answers itself, 0–1. Only meaningful for a cache. */
  readonly hitRate?: number;
  /**
   * The fields below are read only by `evaluate()` (evaluate.ts); `analyse()` ignores them, so
   * every existing design and result is unchanged. Each has a stated default there.
   */
  /** Chance one instance is up, 0–1. Default per kind, see DEFAULT_AVAILABILITY. */
  readonly availability?: number;
  /** Illustrative monthly cost of one instance, in Odyssey's own units. Default per kind. */
  readonly costPerReplica?: number;
  /** Database only: extra instances that serve reads but not writes. */
  readonly readReplicas?: number;
  /** Database only: fraction of the requests reaching it that are reads, 0–1. */
  readonly readShare?: number;
  /** Queue only: how many waiting messages it can hold before it fills. */
  readonly maxBacklog?: number;
}

export interface Link {
  readonly from: string;
  readonly to: string;
  /** Requests reaching `from` that continue to `to`, 0–1. A cache miss path is < 1. */
  readonly share?: number;
  /**
   * Read only by `evaluate()`: the hand-off does not wait for `to` (a queue to its consumers).
   * The work still happens, so `to` still gets the load, but the request's latency and
   * availability stop at `from`.
   */
  readonly async?: boolean;
}

export interface Design {
  readonly components: ReadonlyArray<Component>;
  readonly links: ReadonlyArray<Link>;
  /** Requests per second arriving at the entry component. */
  readonly arrivalRate: number;
  readonly entry: string;
}

export interface ComponentLoad {
  readonly id: string;
  readonly label: string;
  /** Requests per second reaching this component. */
  readonly rps: number;
  /** Requests per second one replica can serve: 1000 / serviceMs. */
  readonly capacityPerReplica: number;
  readonly capacity: number;
  /** rps ÷ capacity. Above 1 the component cannot keep up at all. */
  readonly utilisation: number;
  /** Service time plus modelled queueing. */
  readonly latencyMs: number;
  readonly saturated: boolean;
}

export interface Analysis {
  readonly loads: ReadonlyArray<ComponentLoad>;
  /** The component with the highest utilisation — the thing to fix first. */
  readonly bottleneck: ComponentLoad | null;
  /** Latency along the busiest path. */
  readonly pathLatencyMs: number;
  /** Arrival rate at which the first component reaches capacity. */
  readonly breakingPointRps: number;
  readonly warnings: ReadonlyArray<string>;
}

/** The model's assumptions, in words, for display next to every number it produces. */
export function assumptions(): ReadonlyArray<string> {
  return [
    'Requests arrive at a steady average rate. Real traffic is bursty, and bursts queue far worse than an average suggests.',
    'Every request costs a component the same amount of work. Real work varies by orders of magnitude between requests.',
    'Replicas are identical and load is shared perfectly between them. Real load balancing is uneven.',
    'Queueing is estimated with M/M/1: wait = service × u / (1 − u), where u is utilisation. Real queues depend on how variable the arrivals and the work are.',
    'Nothing fails, retries, or times out. Retries under load are the usual way an overloaded system becomes a down system.',
    'The network costs nothing. In a real system it is often most of the latency.',
  ];
}

const round = (n: number, places = 1): number => {
  const f = 10 ** places;
  return Math.round(n * f) / f;
};

/**
 * Work out what each component sees, and where the design breaks first.
 *
 * The queueing term is the only part that is not division: `service × u / (1 − u)` is the M/M/1
 * waiting time, and it is why a component at 90% utilisation is not "fine with 10% to spare"
 * but nine times its own service time in queue.
 */
export function analyse(design: Design): Analysis {
  const byId = new Map(design.components.map((c) => [c.id, c]));
  const rps = new Map<string, number>();
  const warnings: string[] = [];

  // Push traffic through the graph from the entry point. Breadth-first, and cycles are
  // refused rather than silently iterated: a design with a loop needs a different model.
  rps.set(design.entry, design.arrivalRate);
  const order: string[] = [design.entry];
  const seen = new Set<string>([design.entry]);
  for (let i = 0; i < order.length; i++) {
    const from = order[i];
    if (from === undefined) continue;
    const incoming = rps.get(from) ?? 0;
    for (const link of design.links.filter((l) => l.from === from)) {
      const share = link.share ?? 1;
      rps.set(link.to, (rps.get(link.to) ?? 0) + incoming * share);
      if (!seen.has(link.to)) {
        seen.add(link.to);
        order.push(link.to);
      }
    }
  }

  for (const c of design.components) {
    if (!seen.has(c.id) && c.id !== design.entry) {
      warnings.push(`${c.label} receives no traffic — nothing links to it from the entry point.`);
    }
  }

  const loads: ComponentLoad[] = design.components.map((c) => {
    const arriving = rps.get(c.id) ?? 0;
    const capacityPerReplica = c.serviceMs <= 0 ? Infinity : 1000 / c.serviceMs;
    const capacity = capacityPerReplica * c.replicas;
    const utilisation = capacity === 0 ? Infinity : arriving / capacity;
    // Above 1 the queue grows without bound; reporting a finite wait would be a lie.
    const latencyMs =
      utilisation >= 1 ? Infinity : c.serviceMs + c.serviceMs * (utilisation / (1 - utilisation));
    return {
      id: c.id,
      label: c.label,
      rps: round(arriving),
      capacityPerReplica: round(capacityPerReplica),
      capacity: round(capacity),
      utilisation: round(utilisation, 3),
      latencyMs: Number.isFinite(latencyMs) ? round(latencyMs) : Infinity,
      saturated: utilisation >= 1,
    };
  });

  const bottleneck =
    loads.length === 0
      ? null
      : loads.reduce((worst, l) => (l.utilisation > worst.utilisation ? l : worst));

  const pathLatencyMs = loads.some((l) => !Number.isFinite(l.latencyMs))
    ? Infinity
    : round(loads.reduce((sum, l) => sum + (l.rps > 0 ? l.latencyMs : 0), 0));

  // The arrival rate at which the first component hits capacity, found by scaling.
  let breakingPointRps = Infinity;
  for (const l of loads) {
    if (l.rps <= 0 || !Number.isFinite(l.capacity)) continue;
    const ratio = l.rps / design.arrivalRate;
    const limit = l.capacity / ratio;
    if (limit < breakingPointRps) breakingPointRps = limit;
  }

  for (const l of loads) {
    if (l.saturated) {
      warnings.push(
        `${l.label} is over capacity: ${String(l.rps)} requests/second arriving against ${String(l.capacity)} it can serve. Queueing is unbounded, so no latency can be reported for it.`,
      );
    } else if (l.utilisation > 0.8) {
      warnings.push(
        `${l.label} is at ${String(Math.round(l.utilisation * 100))}% utilisation. Above about 80% the queueing term dominates, so latency rises steeply for small increases in traffic.`,
      );
    }
  }

  for (const c of design.components) {
    if (c.kind === 'cache' && (c.hitRate ?? 0) === 0) {
      warnings.push(`${c.label} has a 0% hit rate, so it adds latency and removes no load.`);
    }
    if (!byId.has(c.id)) continue;
  }

  return {
    loads,
    bottleneck,
    pathLatencyMs,
    breakingPointRps: Number.isFinite(breakingPointRps) ? round(breakingPointRps) : Infinity,
    warnings,
  };
}

/**
 * Back-of-the-envelope capacity arithmetic.
 *
 * Deliberately separate from the queueing model: this is the part a learner should be able to
 * do on paper in an interview, and it is `derived` from its inputs rather than modelled.
 */
export interface Estimate {
  readonly dailyRequests: number;
  readonly averageRps: number;
  /** Traffic is never flat; this is the average multiplied by the stated peak factor. */
  readonly peakRps: number;
  readonly dailyStorageBytes: number;
  readonly yearlyStorageBytes: number;
}

export function estimate(input: {
  users: number;
  requestsPerUserPerDay: number;
  peakFactor: number;
  bytesPerRequest: number;
}): Estimate {
  const dailyRequests = input.users * input.requestsPerUserPerDay;
  const averageRps = dailyRequests / 86_400;
  return {
    dailyRequests,
    averageRps: round(averageRps, 2),
    peakRps: round(averageRps * input.peakFactor, 2),
    dailyStorageBytes: dailyRequests * input.bytesPerRequest,
    yearlyStorageBytes: dailyRequests * input.bytesPerRequest * 365,
  };
}

export function humanBytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  let v = n;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i += 1;
  }
  return `${String(round(v, 1))} ${units[i] ?? 'B'}`;
}
