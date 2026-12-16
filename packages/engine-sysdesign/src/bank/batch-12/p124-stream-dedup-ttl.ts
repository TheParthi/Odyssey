import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface DedupInput { readonly ttl: number; readonly events: ReadonlyArray<{ readonly id: string; readonly t: number }> }

export interface DedupOutput { readonly results: ReadonlyArray<'new' | 'dup'>; readonly maxState: number }

export function solve(input: DedupInput, rec: Recorder): DedupOutput {
  if (!(input.ttl > 0)) throw new Error('ttl must be positive');
  const seen = new Map<string, number>();
  let maxState = 0;
  let lastT = -Infinity;
  const results = input.events.map(({ id, t }) => {
    if (t < lastT) throw new Error('Events must be in time order');
    lastT = t;
    for (const [k, exp] of seen) if (exp <= t) seen.delete(k);
    const dup = seen.has(id);
    if (!dup) seen.set(id, t + input.ttl);
    maxState = Math.max(maxState, seen.size);
    rec.step(`t=${String(t)} ${id}: ${dup ? 'duplicate' : 'new'}; state ${String(seen.size)}`, { size: seen.size });
    return dup ? 'dup' as const : 'new' as const;
  });
  return { results, maxState };
}

export const p124: BankProblem<DedupInput, DedupOutput> = {
  id: 'sd-124',
  source: { number: 124, title: 'Deduplicate Stream Events with TTL', section: 'Big Data Processing', topics: ['Stream Processing', 'Deduplication', 'State'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(124, 'Deduplicate Stream Events with TTL', 'Big Data Processing'),
  statement:
    'A stream job drops duplicate event ids but can only remember ids for ttl time units. An id first seen at t is remembered until t + ttl (exclusive); duplicates do not extend that. Before each event, forget ids whose time is up. Return "new" or "dup" per event and the largest number of ids held at once.',
  scenario: 'A payment provider retries webhooks for a few minutes. The consumer deduplicates by id, but keeping every id forever would eventually exhaust memory.',
  requirements: ['Expiry from first sighting.', 'State size tracked.', 'Time order.'],
  constraints: ['Duplicates later than ttl are treated as new.'],
  input: '{ ttl, events: [{ id, t }] }',
  output: '{ results, maxState }',
  concepts: ['stateful deduplication', 'state TTL', 'memory vs correctness trade-off'],
  prerequisites: ['Problem 102'],
  intuition: 'Keep a guest list that crosses names off after a while. Repeats within the window are caught; very late repeats slip through, and that is the price of bounded memory.',
  algorithm: ['Evict expired ids.', 'Seen → dup; else remember until t + ttl.', 'Track peak state.'],
  pseudocode: ['evict ids with expiry <= t', 'if id in seen: dup else seen[id] = t + ttl'],
  solve,
  code: [
    { src: 'for (const [k, exp] of seen) if (exp <= t) seen.delete(k);', what: 'State expiry.', why: 'Bounded memory.', how: 'Drop ids whose time is up.' },
    { src: 'const dup = seen.has(id);', what: 'Duplicate check.', why: 'Seen within ttl means a retry, not a new event.', how: 'Membership.' },
    { src: 'if (!dup) seen.set(id, t + input.ttl);', what: 'Remembers new ids.', why: 'Expiry counts from the first sighting.', how: 'Duplicates do not refresh it.' },
    { src: 'maxState = Math.max(maxState, seen.size);', what: 'Peak state.', why: 'Capacity planning for the state store.', how: 'Running maximum.', alternative: 'A Bloom filter per time bucket trades exactness for far less memory.' },
  ],
  sample: { ttl: 10, events: [{ id: 'a', t: 0 }, { id: 'b', t: 1 }, { id: 'a', t: 5 }, { id: 'a', t: 10 }, { id: 'c', t: 11 }, { id: 'b', t: 12 }] },
  cases: [
    { name: 'within and past the ttl', kind: 'example', input: { ttl: 10, events: [{ id: 'a', t: 0 }, { id: 'b', t: 1 }, { id: 'a', t: 5 }, { id: 'a', t: 10 }, { id: 'c', t: 11 }, { id: 'b', t: 12 }] }, expected: { results: ['new', 'new', 'dup', 'new', 'new', 'new'], maxState: 3 }, why: 'a expired exactly at 10; b at 11.' },
    { name: 'no events', kind: 'edge', input: { ttl: 5, events: [] }, expected: { results: [], maxState: 0 }, why: 'Nothing held.' },
    { name: 'retry slower than the ttl', kind: 'failure', input: { ttl: 10, events: [{ id: 'p', t: 0 }, { id: 'p', t: 15 }] }, expected: { results: ['new', 'new'], maxState: 1 }, why: 'The retry is counted twice; ttl must exceed the longest redelivery delay.' },
  ],
  invalid: [{ name: 'time goes backwards', input: { ttl: 5, events: [{ id: 'a', t: 3 }, { id: 'b', t: 1 }] }, error: 'time order', why: 'Expiry needs ordered time.' }],
  failureScenarios: ['Retries later than ttl become duplicates (the failure case).', 'Huge ttl means huge state.'],
  alternatives: [
    { name: 'Idempotent sink (upsert by id)', tradeoff: 'No dedup state in the stream; needs a keyed store.' },
    { name: 'Bloom filters', tradeoff: 'Tiny memory; false positives drop real events.' },
  ],
  complexity: { time: 'O(state) per event here', space: 'O(ids within ttl)', note: 'A time-ordered queue makes eviction amortised O(1).' },
  mistakes: ['Refreshing expiry on duplicates.', 'Evicting at exp < t (off by one).', 'Unbounded state.'],
  hints: ['Which ids are still remembered at t?', 'Is this id among them?', 'Until when is it remembered?'],
  practice: ['Rewrite eviction with a queue.', 'Make duplicates refresh the ttl and compare results.'],
  assessment: [
    { competency: 'predictive', prompt: 'ttl 3: x@0, x@3. Second?', options: ['new', 'dup'], answer: 0, why: 'Expired at 3.' },
    { competency: 'conceptual', prompt: 'How should the ttl be chosen?', answer: 'Longer than the longest time a duplicate can arrive after the original, within the memory budget.', why: 'Retry windows.' },
  ],
};
