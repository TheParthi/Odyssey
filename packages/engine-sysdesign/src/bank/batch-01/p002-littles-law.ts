import { credit } from '../credits.js';
import { approx, type BankProblem, type Recorder } from '../types.js';

/** Give exactly two of the three; the third is solved. Rates per second, times in seconds. */
export interface LittleInput {
  readonly inFlight?: number;
  readonly arrivalsPerSecond?: number;
  readonly secondsInSystem?: number;
}

export interface LittleOutput {
  readonly inFlight: number;
  readonly arrivalsPerSecond: number;
  readonly secondsInSystem: number;
  readonly solvedFor: 'inFlight' | 'arrivalsPerSecond' | 'secondsInSystem';
}

export function solve(input: LittleInput, rec: Recorder): LittleOutput {
  const { inFlight: L, arrivalsPerSecond: lambda, secondsInSystem: W } = input;
  const given = [L, lambda, W].filter((v): v is number => v !== undefined);
  if (given.length !== 2) throw new Error('Give exactly two of inFlight, arrivalsPerSecond and secondsInSystem');
  if (given.some((v) => !(v >= 0) || !Number.isFinite(v))) throw new Error('Values must be finite and not negative');
  rec.step('Little’s Law: L = λ × W (items inside = arrival rate × time each spends inside)', { L: L ?? null, lambda: lambda ?? null, W: W ?? null });
  if (L === undefined && lambda !== undefined && W !== undefined) {
    const out = { inFlight: lambda * W, arrivalsPerSecond: lambda, secondsInSystem: W, solvedFor: 'inFlight' as const };
    rec.step(`L = ${String(lambda)} × ${String(W)} = ${String(out.inFlight)}`, out);
    return out;
  }
  if (W === undefined && L !== undefined && lambda !== undefined) {
    if (lambda === 0) throw new Error('With no arrivals the time in system is undefined');
    const out = { inFlight: L, arrivalsPerSecond: lambda, secondsInSystem: L / lambda, solvedFor: 'secondsInSystem' as const };
    rec.step(`W = L ÷ λ = ${String(L)} ÷ ${String(lambda)} = ${String(out.secondsInSystem)}`, out);
    return out;
  }
  if (L !== undefined && W !== undefined) {
    if (W === 0) throw new Error('With zero time in system the arrival rate is undefined');
    const out = { inFlight: L, arrivalsPerSecond: L / W, secondsInSystem: W, solvedFor: 'arrivalsPerSecond' as const };
    rec.step(`λ = L ÷ W = ${String(L)} ÷ ${String(W)} = ${String(out.arrivalsPerSecond)}`, out);
    return out;
  }
  throw new Error('unreachable');
}

export const p002: BankProblem<LittleInput, LittleOutput> = {
  id: 'sd-002',
  source: { number: 2, title: "Solve Little's Law", section: 'Core Concepts', topics: ['Latency', 'Throughput', 'Queueing'], difficulty: 'Easy', access: 'free' },
  credit: credit(2, "Solve Little's Law", 'Core Concepts'),
  statement:
    'Little’s Law links three averages of any stable system: L (items inside), λ (arrivals per second) and W (seconds each item spends inside): L = λ × W. ' +
    'Given exactly two, return all three, saying which one was solved.',
  scenario:
    'An API handles 400 requests per second and each takes 250 ms end to end. How many requests are in progress at once — and so how many worker threads or connections does the service need at minimum?',
  requirements: ['Solve for whichever value is missing.', 'Refuse inputs that give one or three values, negative or infinite values, and divisions by zero.'],
  constraints: ['Averages over a period in which the system is stable (arrivals ≈ departures).', 'Units must agree: per second with seconds.'],
  input: '{ inFlight?, arrivalsPerSecond?, secondsInSystem? } — exactly two present.',
  output: '{ inFlight, arrivalsPerSecond, secondsInSystem, solvedFor }.',
  concepts: ['Little’s Law', 'concurrency vs throughput vs latency', 'stability (arrival rate below capacity)'],
  prerequisites: ['Unit conversion (ms to s)'],
  intuition: 'If 400 people enter a shop per second and each stays a quarter of a second, about 100 are inside at any instant. Any two of the numbers fix the third.',
  algorithm: ['Check exactly two values are given and valid.', 'If L is missing, multiply λ by W.', 'If W is missing, divide L by λ.', 'If λ is missing, divide L by W.'],
  pseudocode: ['if L missing: L = λ * W', 'elif W missing: W = L / λ', 'else: λ = L / W', 'return (L, λ, W)'],
  solve,
  code: [
    { src: 'const given = [L, lambda, W].filter((v): v is number => v !== undefined);', what: 'Collects the values the learner supplied.', why: 'The law has one equation, so exactly one unknown can be solved.', how: 'Counts the defined values; anything but two is refused next.' },
    { src: '!(v >= 0) || !Number.isFinite(v)', what: 'Rejects negative, NaN and infinite values.', why: 'Counts, rates and times cannot be negative; Infinity would hide an overloaded system.', how: 'The negated "≥ 0" test also catches NaN.' },
    { src: 'inFlight: lambda * W', what: 'Solves for L = λ × W.', why: 'This is the capacity-planning direction: from traffic and latency to concurrency.', how: 'Multiplies the two averages; the unit is "items".' },
    { src: "if (lambda === 0) throw new Error('With no arrivals the time in system is undefined');", what: 'Guards the division W = L ÷ λ.', why: 'With no arrivals there is no average stay to speak of.', how: 'Throws rather than returning Infinity.', alternative: 'Return null for undefined results — safer for a UI, but easier to ignore.' },
    { src: 'secondsInSystem: L / lambda', what: 'Solves for W = L ÷ λ.', why: 'Lets you infer latency from a queue length you can observe and a rate you can count.', how: 'Divides; the unit is seconds when λ is per second.' },
    { src: 'arrivalsPerSecond: L / W', what: 'Solves for λ = L ÷ W.', why: 'Gives the throughput a fixed pool (e.g. 50 connections) can sustain at a given latency.', how: 'Divides concurrency by time per item.' },
  ],
  sample: { arrivalsPerSecond: 400, secondsInSystem: 0.25 },
  cases: [
    { name: 'concurrency from traffic and latency', kind: 'example', input: { arrivalsPerSecond: 400, secondsInSystem: 0.25 }, expected: { inFlight: 100, arrivalsPerSecond: 400, secondsInSystem: 0.25, solvedFor: 'inFlight' }, why: 'The sizing question in the scenario.' },
    { name: 'throughput of a fixed pool', kind: 'example', input: { inFlight: 50, secondsInSystem: 0.2 }, expected: { inFlight: 50, arrivalsPerSecond: 250, secondsInSystem: 0.2, solvedFor: 'arrivalsPerSecond' }, why: '50 connections at 200 ms each cap the system at 250 rps.' },
    { name: 'latency from a queue length', kind: 'example', input: { inFlight: 30, arrivalsPerSecond: 60 }, expected: { inFlight: 30, arrivalsPerSecond: 60, secondsInSystem: 0.5, solvedFor: 'secondsInSystem' }, why: 'Observed queue of 30 at 60/s means half a second inside.' },
    { name: 'an idle system', kind: 'edge', input: { arrivalsPerSecond: 0, secondsInSystem: 3 }, expected: { inFlight: 0, arrivalsPerSecond: 0, secondsInSystem: 3, solvedFor: 'inFlight' }, why: 'Zero traffic, zero in flight.' },
    { name: 'latency spike under the same load', kind: 'failure', input: { arrivalsPerSecond: 400, secondsInSystem: 2 }, expected: { inFlight: 800, arrivalsPerSecond: 400, secondsInSystem: 2, solvedFor: 'inFlight' }, why: 'A slow dependency multiplies concurrency eightfold — the way thread pools run dry.' },
  ],
  invalid: [
    { name: 'three values', input: { inFlight: 1, arrivalsPerSecond: 1, secondsInSystem: 1 }, error: 'exactly two', why: 'Nothing to solve, and possibly inconsistent.' },
    { name: 'negative latency', input: { arrivalsPerSecond: 10, secondsInSystem: -1 }, error: 'not negative', why: 'Physically impossible.' },
    { name: 'no arrivals, solve for time', input: { inFlight: 5, arrivalsPerSecond: 0 }, error: 'undefined', why: 'Division by zero.' },
  ],
  failureScenarios: [
    'Overload: if arrivals exceed capacity the system is not stable, the queue grows without limit, and the averages never settle — the law then describes nothing.',
    'A latency spike in a dependency raises W, which raises L at the same traffic; a fixed pool then fills and requests start waiting or failing.',
  ],
  alternatives: [
    { name: 'Queueing formulas (M/M/1 and others)', tradeoff: 'Predict W from utilisation, but only under assumptions about arrival and service distributions. Little’s Law needs none.' },
    { name: 'Load testing', tradeoff: 'Measures the real numbers, at the cost of building and running a test.' },
  ],
  complexity: { time: 'O(1)', space: 'O(1)', note: 'One multiplication or division.' },
  mistakes: ['Mixing milliseconds with per-second rates.', 'Applying it to an overloaded system that is not in steady state.', 'Using peak arrivals with average latency (or the reverse).'],
  hints: ['Write down which of L, λ, W you have.', 'All three are linked by one multiplication.', 'Convert every time into seconds before multiplying.'],
  practice: ['A database allows 20 connections and queries take 40 ms. What is the most queries per second it can serve?', 'Measure L and λ for a queue you can watch (a coffee shop line) and estimate W.'],
  assessment: [
    { competency: 'predictive', prompt: '1,000 rps at 50 ms each. Average in flight?', options: ['20', '50', '200', '50,000'], answer: 1, why: '1000 × 0.05 = 50.' },
    { competency: 'applicative', prompt: 'A pool of 100 threads, 250 ms per request. Max sustainable rps?', options: ['25', '250', '400', '25,000'], answer: 2, why: '100 ÷ 0.25 = 400.' },
    { competency: 'diagnostic', prompt: 'Traffic is flat, yet in-flight requests doubled. What does Little’s Law say changed?', answer: 'The average time in system (latency) doubled, since L = λW with λ unchanged.', why: 'Uses the law to locate a cause.' },
  ],
  equal: approx(1e-9),
};
