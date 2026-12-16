import { credit } from '../credits.js';
import { near, type BankProblem, type Recorder } from '../types.js';

/** A system drawn as nested blocks: single components, chains (series) and redundant sets (parallel). */
export type Block =
  | { readonly kind: 'component'; readonly name: string; readonly availability: number }
  | { readonly kind: 'series' | 'parallel'; readonly name: string; readonly parts: ReadonlyArray<Block> };

const MINUTES_PER_YEAR = 365 * 24 * 60;

function availabilityOf(block: Block, rec: Recorder): number {
  if (block.kind === 'component') {
    if (!(block.availability >= 0 && block.availability <= 1)) throw new Error(`${block.name}: availability must be between 0 and 1`);
    return block.availability;
  }
  if (block.parts.length === 0) throw new Error(`${block.name}: a group needs at least one part`);
  const parts = block.parts.map((p) => availabilityOf(p, rec));
  const result = block.kind === 'series'
    ? parts.reduce((up, a) => up * a, 1)
    : 1 - parts.reduce((down, a) => down * (1 - a), 1);
  rec.step(`${block.name} is a ${block.kind} group of ${String(parts.length)}: availability ${result.toFixed(6)}`, { group: block.name, kind: block.kind, parts, result });
  return result;
}

export function solve(system: Block, rec: Recorder): number {
  const availability = availabilityOf(system, rec);
  rec.step(`Whole system: ${availability.toFixed(6)}, about ${((1 - availability) * MINUTES_PER_YEAR).toFixed(1)} minutes down per year`, { availability, downtimeMinutesPerYear: (1 - availability) * MINUTES_PER_YEAR });
  return availability;
}

const c = (name: string, availability: number): Block => ({ kind: 'component', name, availability });

export const p001: BankProblem<Block, number> = {
  id: 'sd-001',
  source: { number: 1, title: 'Calculate System Availability', section: 'Core Concepts', topics: ['Availability', 'Reliability', 'Probability'], difficulty: 'Easy', access: 'free' },
  credit: credit(1, 'Calculate System Availability', 'Core Concepts'),
  statement:
    'A system is described as nested blocks. A component has its own availability (the fraction of time it is up, 0–1). ' +
    'A series group works only when every part works; a parallel group works when at least one part works. ' +
    'Compute the availability of the whole system, assuming parts fail independently.',
  scenario:
    'A checkout path runs through a load balancer, two redundant app servers, and one database. Before promising "four nines" to a client, ' +
    'the team wants to know what the architecture can deliver on paper, and which block drags it down.',
  requirements: [
    'Accept any nesting of series and parallel groups.',
    'Return the availability as a number between 0 and 1.',
    'Reject an availability outside 0–1 and an empty group, naming the block.',
  ],
  constraints: ['At most a few hundred blocks.', 'Failures are independent — the single assumption the whole answer rests on.'],
  input: 'A Block tree: { kind: "component", name, availability } or { kind: "series" | "parallel", name, parts: Block[] }.',
  output: 'The system availability, a number in [0, 1]. The trace also reports expected downtime per year.',
  concepts: ['availability as a probability', 'series vs parallel composition', 'independence of failures', '"nines" and downtime budgets'],
  prerequisites: ['Multiplying probabilities', 'Recursion over a tree'],
  intuition:
    'In a chain every link must hold, so the chances multiply and the chain is weaker than its weakest link. ' +
    'In a redundant set it fails only if every copy fails, so multiply the chances of being down and subtract from 1.',
  algorithm: [
    'If the block is a component, check its availability is in range and return it.',
    'Otherwise compute every part first (depth-first).',
    'Series: multiply the part availabilities.',
    'Parallel: multiply the part unavailabilities (1 − a), then subtract from 1.',
    'Report the root value and convert 1 − availability into minutes per year.',
  ],
  pseudocode: [
    'function avail(block):',
    '  if block is component: return block.availability',
    '  values = [avail(p) for p in block.parts]',
    '  if series: return product(values)',
    '  else: return 1 - product(1 - v for v in values)',
  ],
  solve,
  code: [
    { src: "if (block.kind === 'component') {", what: 'Stops the recursion at a leaf.', why: 'A component is the only block whose availability is given rather than computed.', how: 'Returns its value directly, after the range check below.' },
    { src: 'if (!(block.availability >= 0 && block.availability <= 1))', what: 'Rejects values outside 0–1.', why: 'An availability of 99 (meant as 99%) would silently produce nonsense.', how: 'Written as a negated "inside" test so NaN also fails.', alternative: 'Accept percentages and divide by 100 — friendlier, but ambiguous for values like 1.' },
    { src: 'if (block.parts.length === 0)', what: 'Rejects empty groups.', why: 'An empty series would be "always up" and an empty parallel "always down" — both are input mistakes, not designs.', how: 'Throws with the group name so the learner can find it.' },
    { src: 'const parts = block.parts.map((p) => availabilityOf(p, rec));', what: 'Computes every child first.', why: 'A group’s value depends only on its children’s values.', how: 'Depth-first recursion; the trace therefore lists inner groups before outer ones.' },
    { src: 'parts.reduce((up, a) => up * a, 1)', what: 'Series: multiplies availabilities.', why: 'All parts must be up at once; with independence that is the product.', how: 'Starts from 1 (the identity for multiplication).' },
    { src: '1 - parts.reduce((down, a) => down * (1 - a), 1)', what: 'Parallel: one minus the chance that all are down.', why: 'The group fails only when every copy fails at the same time.', how: 'Multiplies the unavailabilities, then complements.', alternative: 'k-of-n groups (e.g. 2 of 3 must be up) need a binomial sum instead; this model has only 1-of-n.' },
    { src: '(1 - availability) * MINUTES_PER_YEAR', what: 'Turns the fraction into minutes of downtime per year.', why: 'People reason about "52 minutes a year" far better than 0.9999.', how: 'Uses a 365-day year; leap years change the figure by under 0.3%.' },
  ],
  sample: { kind: 'series', name: 'checkout', parts: [c('load balancer', 0.9999), { kind: 'parallel', name: 'app tier', parts: [c('app-1', 0.99), c('app-2', 0.99)] }, c('database', 0.999)] },
  cases: [
    { name: 'three in a chain', kind: 'example', input: { kind: 'series', name: 's', parts: [c('a', 0.99), c('b', 0.99), c('c', 0.99)] }, expected: 0.970299, why: 'The basic series product; shows a chain is weaker than any link.' },
    { name: 'two redundant copies', kind: 'example', input: { kind: 'parallel', name: 'p', parts: [c('a', 0.9), c('b', 0.9)] }, expected: 0.99, why: 'Two 90% copies give 99%: redundancy multiplies the downtime away.' },
    { name: 'nested checkout path', kind: 'example', input: { kind: 'series', name: 'checkout', parts: [c('lb', 0.9999), { kind: 'parallel', name: 'app', parts: [c('a1', 0.99), c('a2', 0.99)] }, c('db', 0.999)] }, expected: 0.9999 * 0.9999 * 0.999, why: 'Mixes both rules; the database, not the app tier, now limits the system.' },
    { name: 'a single component', kind: 'edge', input: c('only', 0.95), expected: 0.95, why: 'A bare leaf is a valid system.' },
    { name: 'a dead part in a chain', kind: 'failure', input: { kind: 'series', name: 's', parts: [c('a', 1), c('dead', 0)] }, expected: 0, why: 'Any permanently failed link takes the chain down.' },
    { name: 'a dead copy beside a live one', kind: 'failure', input: { kind: 'parallel', name: 'p', parts: [c('dead', 0), c('ok', 0.98)] }, expected: 0.98, why: 'Redundancy with one copy gone is just the remaining copy.' },
  ],
  invalid: [
    { name: 'percent instead of fraction', input: c('db', 99.9), error: 'between 0 and 1', why: 'The commonest input mistake.' },
    { name: 'empty group', input: { kind: 'parallel', name: 'empty', parts: [] }, error: 'at least one part', why: 'An empty group has no meaningful availability.' },
  ],
  failureScenarios: [
    'Correlated failure: two "redundant" servers on the same power feed fail together, so the parallel formula is far too optimistic.',
    'Failover is not free: switching between copies takes time, which the formula ignores.',
    'A hidden shared dependency (DNS, a config service) sits in series with everything and is missing from the diagram.',
  ],
  alternatives: [
    { name: 'Monte Carlo simulation', tradeoff: 'Handles correlated failures and repair times, but gives an estimate with noise instead of an exact figure.' },
    { name: 'Markov (state) model', tradeoff: 'Models failure and repair rates over time; far more accurate for failover, far harder to explain.' },
    { name: 'Measured uptime', tradeoff: 'The real figure, but only after the system has run for a long time — useless at design time.' },
  ],
  complexity: { time: 'O(n) for n blocks', space: 'O(depth) for the recursion', note: 'Each block is visited once.' },
  mistakes: [
    'Adding availabilities instead of multiplying them.',
    'Using the series rule for redundant copies.',
    'Forgetting that 99.9% is 0.999, not 99.9.',
    'Assuming redundancy helps when the copies share a failure cause.',
  ],
  hints: [
    'Ask of each group: does it need ALL parts, or ANY part, to work?',
    'For "all", multiply the chances of being up.',
    'For "any", it fails only if all fail — multiply the chances of being down.',
    'Recurse: compute the inner groups first, then use their values as parts.',
  ],
  practice: [
    'Extend the model with a "k of n" group (at least k parts must be up) and work out 2-of-3 at 0.99 each by hand.',
    'Find the cheapest single change that lifts the sample system above 0.9995.',
  ],
  assessment: [
    { competency: 'conceptual', prompt: 'Why is a chain of components less available than any one of them?', answer: 'Every link must be up at once, and multiplying numbers below 1 makes the result smaller than each.', why: 'Tests the series rule in words.' },
    { competency: 'predictive', prompt: 'Two copies at 0.95 each in parallel. Availability?', options: ['0.9025', '0.95', '0.9975', '1.9'], answer: 2, why: '1 − 0.05 × 0.05 = 0.9975.' },
    { competency: 'diagnostic', prompt: 'Two parallel servers share one power supply. Why does the computed availability overstate reality?', answer: 'Their failures are correlated, breaking the independence assumption; the power supply is really in series with both.', why: 'Finds the hidden assumption.' },
  ],
  equal: near(1e-9),
};
