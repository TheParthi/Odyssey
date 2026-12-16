import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface RateInput { readonly samples: ReadonlyArray<readonly [number, number]> }

export interface RateOutput { readonly increase: number; readonly rate: number; readonly resets: number }

export function solve(input: RateInput, rec: Recorder): RateOutput {
  let increase = 0;
  let resets = 0;
  input.samples.forEach(([t, v], i) => {
    const prev = input.samples[i - 1];
    if (prev === undefined) return;
    if (t <= prev[0]) throw new Error('Sample times must increase');
    if (v < prev[1]) { resets++; increase += v; rec.step(`t=${String(t)}: ${String(prev[1])} → ${String(v)} is a reset; count ${String(v)}`, { increase }); }
    else { increase += v - prev[1]; rec.step(`t=${String(t)}: +${String(v - prev[1])}`, { increase }); }
  });
  const first = input.samples[0];
  const last = input.samples[input.samples.length - 1];
  const span = first !== undefined && last !== undefined ? last[0] - first[0] : 0;
  const rate = span === 0 ? 0 : Math.round((increase / span) * 1000) / 1000;
  return { increase, rate, resets };
}

export const p141: BankProblem<RateInput, RateOutput> = {
  id: 'sd-141',
  source: { number: 141, title: 'Calculate Counter Rates Across Resets', section: 'Observability', topics: ['Prometheus', 'Metrics', 'Counters', 'Observability'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(141, 'Calculate Counter Rates Across Resets', 'Observability'),
  statement:
    'A counter only goes up, except when its process restarts and it starts again from 0. Given scraped samples [time, value], compute the total increase: add each positive difference; when the value drops, treat it as a reset and add the new value (the count since restart). ' +
    'Return the increase, the per-second rate over first-to-last sample time (rounded to 3 decimals, 0 if under two samples), and the number of resets. No extrapolation.',
  scenario: 'A dashboard shows negative requests per second every time a pod restarts. Reset handling fixes the graph.',
  requirements: ['Reset detection.', 'No negative increases.', 'Times must increase.'],
  constraints: ['Counts between the last pre-reset scrape and the crash are unknowable.'],
  input: '{ samples: [t, value][] }',
  output: '{ increase, rate, resets }',
  concepts: ['monotonic counters', 'counter resets', 'rate() semantics', 'scrape intervals'],
  prerequisites: ['Problem 136 (histogram buckets)'],
  intuition: 'A counter going down can only mean it restarted from zero, so everything it shows after the drop is new.',
  algorithm: ['For each consecutive pair: drop → reset, add new value; else add difference.', 'Divide by the time span.'],
  pseudocode: ['inc += v < prev ? v : v − prev', 'rate = inc / (t_last − t_first)'],
  solve,
  code: [
    { src: "if (t <= prev[0]) throw new Error('Sample times must increase');", what: 'Time order.', why: 'A rate needs positive time spans.', how: 'Strictly increasing.' },
    { src: 'if (v < prev[1]) { resets++; increase += v;', what: 'Reset handling.', why: 'The process restarted at 0; the new value is all new work.', how: 'Add the value itself.' },
    { src: 'else { increase += v - prev[1];', what: 'Normal growth.', why: 'Counters only add.', how: 'Difference between scrapes.' },
    { src: 'const rate = span === 0 ? 0 : Math.round((increase / span) * 1000) / 1000;', what: 'Per-second rate.', why: 'Comparable across scrape intervals.', how: 'Increase over time span.', alternative: 'Prometheus additionally extrapolates to the window edges, so its numbers differ slightly.' },
  ],
  sample: { samples: [[0, 100], [10, 150], [20, 30], [30, 80]] },
  cases: [
    { name: 'one restart', kind: 'example', input: { samples: [[0, 100], [10, 150], [20, 30], [30, 80]] }, expected: { increase: 130, rate: 4.333, resets: 1 }, why: '50 + 30 + 50.' },
    { name: 'single sample', kind: 'edge', input: { samples: [[5, 42]] }, expected: { increase: 0, rate: 0, resets: 0 }, why: 'No interval.' },
    { name: 'crash loop', kind: 'failure', input: { samples: [[0, 10], [5, 2], [10, 1], [15, 6]] }, expected: { increase: 8, rate: 0.533, resets: 2 }, why: 'Work done between the last scrape and each crash is lost, so frequent restarts under-count.' },
  ],
  invalid: [{ name: 'repeated time', input: { samples: [[0, 1], [0, 2]] }, error: 'must increase', why: 'Zero-length interval.' }],
  failureScenarios: ['Crash loops under-count (the failure case).', 'Naive last − first gives negative rates.'],
  alternatives: [
    { name: 'Push gauges of per-interval deltas', tradeoff: 'No resets; lost pushes lose data.' },
    { name: 'Persist counters across restarts', tradeoff: 'No resets; more state in the app.' },
  ],
  complexity: { time: 'O(samples)', space: 'O(1)', note: '' },
  mistakes: ['Subtracting across a reset (negative).', 'Adding the full post-reset value twice.', 'Dividing by sample count instead of time.'],
  hints: ['Did the value go down?', 'What does a drop mean for a counter?', 'Over what time span?'],
  practice: ['Add Prometheus-style extrapolation.', 'Compute irate (last two samples only).'],
  assessment: [
    { competency: 'predictive', prompt: 'Samples 40 → 5. Increase counted?', options: ['5', '−35', '0'], answer: 0, why: 'Reset: count since restart.' },
    { competency: 'conceptual', prompt: 'Why can a counter’s rate be computed reliably despite restarts?', answer: 'Counters only increase, so any decrease is unambiguously a reset and the new value is fresh growth.', why: 'Monotonicity.' },
  ],
};
