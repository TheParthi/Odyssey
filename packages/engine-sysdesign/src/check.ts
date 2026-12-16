/**
 * Check a learner's design against a problem's targets.
 *
 * Every verdict here is computed by `evaluate()` from the learner's own design at the problem's
 * peak load, and every verdict carries the numbers that decided it. There is no score and no
 * opinion: a target is met, not met, or met with less than the stated headroom, and the
 * sentence that says so is built from the evidence. What this cannot check (requirements,
 * APIs, data models, trade-off arguments) is not checked here, and the studio says so.
 */

import { evaluate, type Evaluation, type EvaluateOptions } from './evaluate.js';
import type { ComponentKind, Design } from './model.js';

export interface Targets {
  /** Requests per second the design must carry (the problem's peak). */
  readonly peakRps: number;
  /** Expected end-to-end latency budget for one request, ms. */
  readonly latencyMs: number;
  /** Required chance a request succeeds, e.g. 0.999. */
  readonly availability: number;
  /** Monthly budget in Odyssey's illustrative cost units. Omit for no ceiling. */
  readonly monthlyCost?: number;
  /** Component kinds the requirements need and the design must contain, reachable from the entry. */
  readonly capabilities?: ReadonlyArray<{ readonly kind: ComponentKind; readonly why: string }>;
  /**
   * Latency budgets for single components (time per visit, waiting included), for prompts whose
   * rule is about one part of the path ("the limiter adds under 2 ms"). Each says why.
   */
  readonly componentBudgets?: ReadonlyArray<{ readonly component: string; readonly ms: number; readonly why: string }>;
  /** Utilisation above which a met capacity target is reported as at risk. Default 0.8. */
  readonly headroom?: number;
}

export type VerdictStatus = 'met' | 'at-risk' | 'not-met';

export interface Verdict {
  readonly target: 'capacity' | 'latency' | 'component-latency' | 'availability' | 'cost' | 'capability' | 'backlog' | 'reliability';
  readonly status: VerdictStatus;
  /** One sentence built from the evidence below. */
  readonly says: string;
  /** The numbers that decided the verdict. */
  readonly evidence: Readonly<Record<string, number | string>>;
  /** The component the verdict is about, when there is one (for highlighting on the canvas). */
  readonly component?: string;
}

export interface CheckResult {
  readonly verdicts: ReadonlyArray<Verdict>;
  /** The evaluation at peak load, for the canvas. */
  readonly atPeak: Evaluation;
  /** Every verdict is computed; this is always 'modelled' and the studio shows it. */
  readonly provenance: 'modelled';
}

// Trailing zeros are trimmed only after a decimal point: trimming them from a whole number turned 80 into 8.
export const pct = (x: number, places = 3): string => `${(x * 100).toFixed(places).replace(/\.0+$|(\.\d*?)0+$/, '$1')}%`;
const fmt = (n: number): string => (Number.isFinite(n) ? String(Math.round(n * 10) / 10) : 'unbounded');

/** Runs the design at the target peak and returns one verdict per target. */
/** check() options: the model's, plus a multiplier on the peak (a surge from the failure lab). */
export interface CheckOptions extends EvaluateOptions {
  /** Runs the check at `peakRps × peakScale` (default 1); verdict sentences use that load. */
  readonly peakScale?: number;
}

export function check(design: Design, targetsIn: Targets, options: CheckOptions = {}): CheckResult {
  const scale = options.peakScale !== undefined && Number.isFinite(options.peakScale) && options.peakScale > 0 ? options.peakScale : 1;
  const targets: Targets = scale === 1 ? targetsIn : { ...targetsIn, peakRps: targetsIn.peakRps * scale };
  const atPeak = evaluate({ ...design, arrivalRate: targets.peakRps }, options);
  const headroom = targets.headroom ?? 0.8;
  const verdicts: Verdict[] = [];
  const b = atPeak.bottleneck;

  // Capacity: nothing saturated at peak; at risk above the headroom line.
  if (b === null) {
    verdicts.push({ target: 'capacity', status: 'not-met', says: 'No component receives traffic from the entry point, so the design cannot serve any request.', evidence: { peakRps: targets.peakRps } });
  } else {
    const status: VerdictStatus = b.saturated ? 'not-met' : b.utilisation > headroom ? 'at-risk' : 'met';
    const says =
      status === 'not-met'
        ? `At ${fmt(targets.peakRps)} requests/second, ${b.label} receives ${fmt(b.rps)} but can serve ${fmt(b.capacity)}; the design breaks at about ${fmt(atPeak.breakingPointRps)} requests/second.`
        : status === 'at-risk'
          ? `At peak, ${b.label} runs at ${pct(b.utilisation, 0)} utilisation, above the ${pct(headroom, 0)} line where waiting time climbs steeply; the design breaks at about ${fmt(atPeak.breakingPointRps)} requests/second.`
          : `At peak the busiest component, ${b.label}, runs at ${pct(b.utilisation, 0)}; the design breaks at about ${fmt(atPeak.breakingPointRps)} requests/second, ${fmt(atPeak.breakingPointRps / targets.peakRps)}× the peak.`;
    verdicts.push({ target: 'capacity', status, says, component: b.id, evidence: { peakRps: targets.peakRps, bottleneck: b.label, utilisation: b.utilisation, capacity: b.capacity, breakingPointRps: atPeak.breakingPointRps } });
  }

  // Latency: expected end-to-end time of the synchronous part.
  {
    const ok = atPeak.latencyMs <= targets.latencyMs;
    const slowest = atPeak.components.filter((e) => e.rps > 0).reduce<null | (typeof atPeak.components)[number]>((w, e) => (w === null || e.latencyMs * e.reach > w.latencyMs * w.reach ? e : w), null);
    const says = !Number.isFinite(atPeak.latencyMs)
      ? 'A component on the request path is over capacity, so its queue grows without limit and no finite latency exists.'
      : ok
        ? `Expected request latency at peak is ${fmt(atPeak.latencyMs)} ms, within the ${fmt(targets.latencyMs)} ms budget.`
        : `Expected request latency at peak is ${fmt(atPeak.latencyMs)} ms, over the ${fmt(targets.latencyMs)} ms budget${slowest === null ? '' : `; the largest share comes from ${slowest.label} (${fmt(slowest.latencyMs)} ms each time it is reached)`}.`;
    verdicts.push({ target: 'latency', status: ok ? 'met' : 'not-met', says, ...(slowest === null ? {} : { component: slowest.id }), evidence: { latencyMs: atPeak.latencyMs, budgetMs: targets.latencyMs } });
  }

  for (const budget of targets.componentBudgets ?? []) {
    const e = atPeak.components.find((x) => x.id === budget.component);
    if (e === undefined || e.rps === 0) {
      verdicts.push({ target: 'component-latency', status: 'not-met', component: budget.component, says: `The budget is for ${budget.component}, and the design has no such component receiving traffic.`, evidence: { budgetMs: budget.ms } });
      continue;
    }
    const ok = e.latencyMs <= budget.ms;
    verdicts.push({
      target: 'component-latency',
      status: ok ? 'met' : 'not-met',
      component: e.id,
      says: !Number.isFinite(e.latencyMs)
        ? `${e.label} is over capacity at peak, so its queue grows without limit and it has no finite latency (budget ${fmt(budget.ms)} ms).`
        : `${e.label} takes ${fmt(e.latencyMs)} ms per request at peak, waiting included, ${ok ? 'within' : 'over'} its ${fmt(budget.ms)} ms budget.`,
      evidence: { latencyMs: e.latencyMs, budgetMs: budget.ms },
    });
  }

  // Availability, with the weakest reached component named.
  {
    const ok = atPeak.availability >= targets.availability;
    const weakest = atPeak.components.filter((e) => e.kind !== 'client' && e.reach > 0).reduce<null | (typeof atPeak.components)[number]>((w, e) => (w === null || e.availability < w.availability ? e : w), null);
    const downtime = (1 - atPeak.availability) * 30 * 24 * 60;
    const says = ok
      ? `Modelled success rate is ${pct(atPeak.availability)}, meeting the ${pct(targets.availability)} target (equivalent to about ${fmt(downtime)} minutes of total outage per 30 days).`
      : `Modelled success rate is ${pct(atPeak.availability)}, below the ${pct(targets.availability)} target${weakest === null ? '' : `; the weakest link is ${weakest.label} at ${pct(weakest.availability)} with ${String(weakest.instances)} instance${weakest.instances === 1 ? '' : 's'}`}.`;
    verdicts.push({ target: 'availability', status: ok ? 'met' : 'not-met', says, ...(weakest === null ? {} : { component: weakest.id }), evidence: { availability: atPeak.availability, target: targets.availability } });
  }

  for (const id of atPeak.singlePointsOfFailure) {
    const e = atPeak.components.find((x) => x.id === id);
    if (e === undefined) continue;
    verdicts.push({ target: 'reliability', status: 'at-risk', component: id, says: `${e.label} is a single point of failure: every request passes through it and it has one instance, so losing it stops the whole design.`, evidence: { instances: e.instances, reach: e.reach } });
  }

  if (targets.monthlyCost !== undefined) {
    const ok = atPeak.monthlyCost <= targets.monthlyCost;
    const priciest = atPeak.components.reduce<null | (typeof atPeak.components)[number]>((w, e) => (w === null || e.monthlyCost > w.monthlyCost ? e : w), null);
    verdicts.push({
      target: 'cost',
      status: ok ? 'met' : 'not-met',
      ...(priciest === null ? {} : { component: priciest.id }),
      says: `The design costs ${fmt(atPeak.monthlyCost)} illustrative units a month against a budget of ${fmt(targets.monthlyCost)}${priciest === null ? '' : `; the largest item is ${priciest.label} at ${fmt(priciest.monthlyCost)}`}.`,
      evidence: { monthlyCost: atPeak.monthlyCost, budget: targets.monthlyCost },
    });
  }

  for (const need of targets.capabilities ?? []) {
    const have = atPeak.components.find((e) => e.kind === need.kind && e.rps > 0);
    verdicts.push({
      target: 'capability',
      status: have === undefined ? 'not-met' : 'met',
      ...(have === undefined ? {} : { component: have.id }),
      says: have === undefined ? `The requirements need a ${need.kind} (${need.why}), and the design has none that receives traffic.` : `${have.label} provides the ${need.kind} the requirements need (${need.why}).`,
      evidence: { kind: need.kind },
    });
  }

  for (const q of atPeak.backlogs) {
    if (q.growthPerSecond <= 0) continue;
    verdicts.push({
      target: 'backlog',
      status: 'not-met',
      component: q.consumer,
      says: `At peak ${fmt(q.inRate)} messages/second reach the consumers but they take ${fmt(q.outRate)}; the queue grows by ${fmt(q.growthPerSecond)} a second${Number.isFinite(q.secondsToFull) ? ` and fills in about ${fmt(q.secondsToFull)} seconds` : ''}.`,
      evidence: { inRate: q.inRate, outRate: q.outRate, growthPerSecond: q.growthPerSecond, secondsToFull: q.secondsToFull },
    });
  }

  return { verdicts, atPeak, provenance: 'modelled' };
}
