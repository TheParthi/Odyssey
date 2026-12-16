import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface CardinalityInput { readonly samples: ReadonlyArray<Readonly<Record<string, string>>>; readonly budget: number }

export interface CardinalityOutput { readonly before: number; readonly after: number; readonly dropped: ReadonlyArray<string> }

export function solve(input: CardinalityInput, rec: Recorder): CardinalityOutput {
  if (!Number.isInteger(input.budget) || input.budget < 1) throw new Error('Budget must be a positive integer');
  const series = (labels: ReadonlyArray<string>): number => new Set(input.samples.map((s) => labels.map((l) => `${l}=${s[l] ?? ''}`).join(','))).size;
  let kept = [...new Set(input.samples.flatMap((s) => Object.keys(s)))].sort();
  const before = series(kept);
  const dropped: string[] = [];
  let now = before;
  while (now > input.budget && kept.length > 0) {
    let best = kept[0] ?? '';
    let bestCount = Infinity;
    for (const l of kept) {
      const c = series(kept.filter((k) => k !== l));
      if (c < bestCount) { best = l; bestCount = c; }
    }
    kept = kept.filter((k) => k !== best);
    dropped.push(best);
    now = bestCount;
    rec.step(`drop "${best}" → ${String(now)} series`, { kept: [...kept] });
  }
  return { before, after: now, dropped };
}

const s = (route: string, status: string, user: string, pod: string) => ({ route, status, user, pod });
const samples = [s('/a', '200', 'u1', 'p1'), s('/a', '200', 'u2', 'p1'), s('/a', '500', 'u3', 'p2'), s('/b', '200', 'u4', 'p2'), s('/b', '200', 'u5', 'p1'), s('/b', '200', 'u1', 'p2')];

export const p140: BankProblem<CardinalityInput, CardinalityOutput> = {
  id: 'sd-140',
  source: { number: 140, title: 'Control Metric Label Cardinality', section: 'Observability', topics: ['Metrics', 'Cardinality', 'Capacity Planning', 'Greedy'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(140, 'Control Metric Label Cardinality', 'Observability'),
  statement:
    'Every distinct combination of label values is a separate time series. Given metric samples (label → value) and a series budget, greedily drop whole labels: at each step remove the label whose removal leaves the fewest series (alphabetically first on ties) until the count fits the budget. ' +
    'Return the series count before, after, and the labels dropped in order.',
  scenario: 'Someone added user_id as a label to a request counter. The metrics bill jumped tenfold overnight; the platform team needs to know which labels to strip first.',
  requirements: ['Greedy, one label at a time.', 'Deterministic ties.', 'Stop as soon as within budget.'],
  constraints: ['A missing label counts as an empty value.'],
  input: '{ samples, budget }',
  output: '{ before, after, dropped }',
  concepts: ['time-series cardinality', 'label explosion', 'greedy reduction', 'capacity planning'],
  prerequisites: ['Problem 136 (histogram buckets)'],
  intuition: 'Series multiply with every label that varies a lot. Removing the label that collapses the most combinations is the cheapest win, so take it first.',
  algorithm: ['Count distinct label combinations.', 'Try removing each remaining label.', 'Drop the best; repeat until within budget.'],
  pseudocode: ['while series(kept) > budget:', '  best = argmin_l series(kept − l)', '  kept −= best'],
  solve,
  code: [
    { src: "const series = (labels: ReadonlyArray<string>): number => new Set(input.samples.map((s) => labels.map((l) => `${l}=${s[l] ?? ''}`).join(','))).size;", what: 'Counts series.', why: 'Storage and query cost scale with distinct label sets.', how: 'Distinct joined label values.' },
    { src: 'const c = series(kept.filter((k) => k !== l));', what: 'Tries dropping one label.', why: 'Measures what each label really costs.', how: 'Recount without it.' },
    { src: 'if (c < bestCount) { best = l; bestCount = c; }', what: 'Keeps the best choice.', why: 'Strict < keeps the alphabetically first on ties.', how: 'Labels are visited in sorted order.' },
    { src: 'kept = kept.filter((k) => k !== best);', what: 'Drops the label.', why: 'Aggregates it away for every sample.', how: 'Remove from the kept set.', alternative: 'Instead of dropping, bucket a label (e.g. status → 2xx/5xx) to keep some signal.' },
  ],
  sample: { samples, budget: 3 },
  cases: [
    { name: 'user and pod go', kind: 'example', input: { samples, budget: 3 }, expected: { before: 6, after: 3, dropped: ['user', 'pod'] }, why: 'Dropping user gives 4; then pod and route both give 3, pod first alphabetically.' },
    { name: 'already within budget', kind: 'edge', input: { samples, budget: 10 }, expected: { before: 6, after: 6, dropped: [] }, why: 'Nothing to do.' },
    { name: 'budget too tight', kind: 'failure', input: { samples, budget: 1 }, expected: { before: 6, after: 1, dropped: ['user', 'pod', 'route', 'status'] }, why: 'Every dimension is lost and the metric becomes a single number — the budget, not the labels, is wrong.' },
  ],
  invalid: [{ name: 'zero budget', input: { samples, budget: 0 }, error: 'positive integer', why: 'At least one series.' }],
  failureScenarios: ['Unbounded labels (user, request id) explode cost.', 'Too tight a budget erases useful dimensions (the failure case).'],
  alternatives: [
    { name: 'Exemplars / traces for high-cardinality detail', tradeoff: 'Keeps detail out of metrics; separate system.' },
    { name: 'Logs for per-user analysis', tradeoff: 'Flexible; slower to query.' },
  ],
  complexity: { time: 'O(L² · S)', space: 'O(S)', note: 'L labels, S samples.' },
  mistakes: ['Ranking labels by their own distinct values only.', 'Dropping more than needed.', 'Ignoring missing labels.'],
  hints: ['How many series now?', 'Which label removal collapses the most?', 'Are you within budget yet?'],
  practice: ['Replace dropping with bucketing status codes.', 'Find the label set of size 2 with the most series under budget 4.'],
  assessment: [
    { competency: 'predictive', prompt: '10 routes × 5 status codes × 1000 users. Series?', options: ['50 000', '1015', '5000'], answer: 0, why: 'Combinations multiply.' },
    { competency: 'conceptual', prompt: 'Why is user id a dangerous metric label?', answer: 'It is unbounded, so each user creates new series, multiplying storage and query cost.', why: 'Cardinality.' },
  ],
};
