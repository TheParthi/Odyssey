import type { Targets, Verdict } from '@odyssey/engine-sysdesign';

/**
 * Words for the engine's verdicts. Nothing here decides anything: the status, the sentence and
 * the numbers all come from `check()`. This only names the target and lays the computed number
 * beside the target it was compared with, taken from the verdict's own `evidence`.
 */

export const TARGET_NAME: Readonly<Record<Verdict['target'], string>> = {
  capacity: 'Capacity at peak',
  latency: 'Request latency',
  'component-latency': 'Component latency budget',
  availability: 'Availability',
  cost: 'Monthly cost',
  capability: 'Required capability',
  backlog: 'Queue backlog',
  reliability: 'Single point of failure',
};

const NUM = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });
export const fmt = (n: number): string => (Number.isFinite(n) ? NUM.format(n) : 'unbounded');
export const ms = (n: number): string => (Number.isFinite(n) ? `${NUM.format(n)} ms` : 'unbounded');
export const pct = (x: number, places = 1): string => (Number.isFinite(x) ? `${(x * 100).toFixed(places).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')}%` : 'no limit');
/** Availability needs more places: 99.9% and 99.99% differ by ten times the downtime. */
export const nines = (x: number): string => pct(x, 3);

const n = (v: number | string | undefined): number => (typeof v === 'number' ? v : Number.NaN);

/** "Your design: … · Target: …" for one verdict, from its evidence. */
export function versus(v: Verdict, targets: Targets): { yours: string; target: string } {
  const e = v.evidence;
  switch (v.target) {
    case 'capacity':
      return e.utilisation === undefined
        ? { yours: 'no component receives traffic', target: `carry ${fmt(targets.peakRps)} req/s` }
        : {
            yours: `busiest component at ${pct(n(e.utilisation))}; breaks at about ${fmt(n(e.breakingPointRps))} req/s`,
            target: `carry ${fmt(n(e.peakRps))} req/s with the busiest component at or below ${pct(targets.headroom ?? 0.8)}`,
          };
    case 'latency':
    case 'component-latency':
      return { yours: e.latencyMs === undefined ? 'no such component' : ms(n(e.latencyMs)), target: `at most ${ms(n(e.budgetMs))}` };
    case 'availability':
      return { yours: nines(n(e.availability)), target: `at least ${nines(n(e.target))}` };
    case 'cost':
      return { yours: `${fmt(n(e.monthlyCost))} units a month`, target: `at most ${fmt(n(e.budget))} units a month` };
    case 'capability':
      return { yours: v.status === 'met' ? `has a ${String(e.kind)} receiving traffic` : `no ${String(e.kind)} receiving traffic`, target: `a ${String(e.kind)}` };
    case 'backlog':
      return { yours: `${fmt(n(e.outRate))} messages/s taken`, target: `keep up with ${fmt(n(e.inRate))} messages/s arriving` };
    case 'reliability':
      return { yours: `${fmt(n(e.instances))} instance on ${pct(n(e.reach))} of requests`, target: 'more than one instance on the path every request takes' };
  }
}

/** A verdict's identity across two checks (before and after a failure), for the failure lab's comparison. */
export function verdictKey(v: Verdict): string {
  switch (v.target) {
    case 'capacity':
    case 'latency':
    case 'availability':
    case 'cost':
      return v.target;
    case 'capability':
      return `capability:${String(v.evidence.kind)}`;
    default:
      return `${v.target}:${v.component ?? ''}`;
  }
}

export function summarise(verdicts: ReadonlyArray<Verdict>): { met: number; atRisk: number; notMet: number } {
  return {
    met: verdicts.filter((v) => v.status === 'met').length,
    atRisk: verdicts.filter((v) => v.status === 'at-risk').length,
    notMet: verdicts.filter((v) => v.status === 'not-met').length,
  };
}

/** Evidence keys in words, for the evidence list under each verdict. */
export const EVIDENCE_LABEL: Readonly<Record<string, string>> = {
  peakRps: 'Peak (req/s)',
  bottleneck: 'Busiest component',
  utilisation: 'Its utilisation',
  capacity: 'Its capacity (req/s)',
  breakingPointRps: 'Breaks at (req/s)',
  latencyMs: 'Latency (ms)',
  budgetMs: 'Budget (ms)',
  availability: 'Success rate',
  target: 'Target',
  monthlyCost: 'Monthly cost (units)',
  budget: 'Budget (units)',
  kind: 'Kind',
  inRate: 'Arriving (messages/s)',
  outRate: 'Taken (messages/s)',
  growthPerSecond: 'Growth (messages/s)',
  secondsToFull: 'Seconds until full',
  instances: 'Instances',
  reach: 'Share of requests through it',
};

export function evidenceValue(key: string, value: number | string): string {
  if (typeof value === 'string') return value;
  if (key === 'availability' || key === 'target') return nines(value);
  if (key === 'utilisation' || key === 'reach') return pct(value);
  return fmt(value);
}
