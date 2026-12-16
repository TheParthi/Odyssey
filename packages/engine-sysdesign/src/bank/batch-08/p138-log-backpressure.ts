import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface BackpressureInput {
  readonly capacity: number;
  /** Lines the shipper can send downstream per tick. */
  readonly drain: number;
  /** Lines the application produces each tick. */
  readonly produced: ReadonlyArray<number>;
  /** drop-new: discard what does not fit. block: the application waits (keeps a backlog). */
  readonly policy: 'drop-new' | 'block';
}

export interface BackpressureOutput {
  /** Buffer level after each tick’s drain. */
  readonly perTick: ReadonlyArray<number>;
  readonly maxBuffer: number;
  readonly dropped: number;
  /** Lines the blocked application still holds at the end. */
  readonly backlog: number;
}

export function solve(input: BackpressureInput, rec: Recorder): BackpressureOutput {
  const { capacity, drain, policy } = input;
  if (!Number.isInteger(capacity) || capacity < 1 || !Number.isInteger(drain) || drain < 0) throw new Error('capacity ≥ 1 and drain ≥ 0 are required');
  if (policy !== 'drop-new' && policy !== 'block') throw new Error('Unknown policy');
  let buffer = 0;
  let backlog = 0;
  let dropped = 0;
  let maxBuffer = 0;
  const perTick = input.produced.map((p, t) => {
    if (!Number.isInteger(p) || p < 0) throw new Error('Produced counts must be whole numbers ≥ 0');
    const offered = p + backlog;
    const accepted = Math.min(offered, capacity - buffer);
    if (policy === 'drop-new') { dropped += offered - accepted; backlog = 0; } else backlog = offered - accepted;
    buffer += accepted;
    maxBuffer = Math.max(maxBuffer, buffer);
    const sent = Math.min(buffer, drain);
    buffer -= sent;
    rec.step(`tick ${String(t)}: offered ${String(offered)}, accepted ${String(accepted)}, ${policy === 'drop-new' ? `dropped ${String(dropped)} so far` : `app backlog ${String(backlog)}`}, sent ${String(sent)} → buffer ${String(buffer)}`, { buffer, backlog, dropped });
    return buffer;
  });
  return { perTick, maxBuffer, dropped, backlog };
}

export const p138: BankProblem<BackpressureInput, BackpressureOutput> = {
  id: 'sd-138',
  source: { number: 138, title: 'Simulate Log Pipeline Backpressure', section: 'Observability', topics: ['Logging', 'Backpressure', 'Buffers', 'Simulation'], difficulty: 'Medium', access: 'free' },
  credit: credit(138, 'Simulate Log Pipeline Backpressure', 'Observability'),
  statement:
    'A log shipper has a bounded buffer and sends at most `drain` lines per tick. Each tick: the application offers its new lines (plus any backlog), the buffer accepts what fits, then the shipper sends. Under drop-new, lines that do not fit are lost; under block, the application keeps them as a backlog and offers them again next tick. ' +
    'Return the buffer after each tick, the peak buffer, lines dropped and the final application backlog.',
  scenario: 'During an incident the application logs 10× more, exactly when logs matter most. The pipeline must either lose logs or slow the application — there is no third option with a bounded buffer.',
  requirements: ['Accept before drain within a tick.', 'Peak measured after accepting.', 'Validate inputs.'],
  constraints: ['Discrete ticks; the downstream rate is constant.'],
  input: '{ capacity, drain, produced[], policy }',
  output: '{ perTick[], maxBuffer, dropped, backlog }',
  concepts: ['backpressure', 'bounded buffers', 'load shedding vs blocking', 'burst absorption'],
  prerequisites: ['Queues'],
  intuition: 'A buffer only absorbs a burst that is shorter than its size allows. Beyond that, something must give: data, or the producer’s speed.',
  algorithm: ['offered = produced + backlog.', 'accepted = min(offered, free space).', 'Drop or keep the rest; then send min(buffer, drain).'],
  pseudocode: ['for p in produced:', '  offer = p + backlog; acc = min(offer, cap - buf)', '  drop-new: dropped += offer - acc | block: backlog = offer - acc', '  buf += acc; buf -= min(buf, drain)'],
  solve,
  code: [
    { src: 'const accepted = Math.min(offered, capacity - buffer);', what: 'How much the buffer accepts.', why: 'The buffer is bounded so memory cannot explode.', how: 'Free space caps acceptance.' },
    { src: "if (policy === 'drop-new') { dropped += offered - accepted; backlog = 0; } else backlog = offered - accepted;", what: 'The overflow policy.', why: 'Losing logs vs slowing the application is a business choice.', how: 'Drop counts or backlog.', alternative: 'Spilling to local disk adds a much larger second buffer before either loss or blocking.' },
    { src: 'maxBuffer = Math.max(maxBuffer, buffer);', what: 'Peak usage.', why: 'Sizes the buffer for real bursts.', how: 'After accepting, before sending.' },
    { src: 'const sent = Math.min(buffer, drain);', what: 'The downstream send.', why: 'The sustainable rate decides whether the buffer ever empties.', how: 'At most drain per tick.' },
  ],
  sample: { capacity: 10, drain: 4, produced: [8, 8, 8, 0, 0], policy: 'block' },
  cases: [
    { name: 'blocking absorbs the burst', kind: 'example', input: { capacity: 10, drain: 4, produced: [8, 8, 8, 0, 0], policy: 'block' }, expected: { perTick: [4, 6, 6, 6, 4], maxBuffer: 10, dropped: 0, backlog: 0 }, why: 'Nothing lost, but the application waited during ticks 1–3.' },
    { name: 'dropping loses logs', kind: 'failure', input: { capacity: 10, drain: 4, produced: [8, 8, 8, 0, 0], policy: 'drop-new' }, expected: { perTick: [4, 6, 6, 2, 0], maxBuffer: 10, dropped: 6, backlog: 0 }, why: 'Six lines from the busiest moment are gone.' },
    { name: 'drain keeps up', kind: 'edge', input: { capacity: 5, drain: 10, produced: [3, 3], policy: 'drop-new' }, expected: { perTick: [0, 0], maxBuffer: 3, dropped: 0, backlog: 0 }, why: 'No pressure.' },
  ],
  invalid: [{ name: 'zero capacity', input: { capacity: 0, drain: 1, produced: [], policy: 'block' }, error: 'capacity ≥ 1', why: 'Nothing can pass.' }],
  failureScenarios: ['Drop-new loses exactly the incident’s logs (the failure case).', 'Block makes a logging outage slow down or hang the application itself.'],
  alternatives: [
    { name: 'Drop-oldest', tradeoff: 'Keeps the newest lines; loses the start of the incident.' },
    { name: 'Sampling under pressure', tradeoff: 'Keeps a representative fraction; loses individual lines.' },
  ],
  complexity: { time: 'O(ticks)', space: 'O(ticks)', note: '' },
  mistakes: ['Unbounded buffers (memory exhaustion instead of a choice).', 'Draining before accepting (understates the peak).', 'Forgetting the backlog under block.'],
  hints: ['How much space is free?', 'What happens to the rest?', 'How much leaves this tick?'],
  practice: ['Add a disk spill buffer of 20 lines and replay.', 'Find the smallest capacity with zero drops for the sample.'],
  assessment: [
    { competency: 'predictive', prompt: 'Buffer 9 of 10, offered 5, drop-new. Dropped this tick?', options: ['4', '5', '0'], answer: 0, why: 'Only 1 fits.' },
    { competency: 'conceptual', prompt: 'Why is backpressure unavoidable with bounded buffers?', answer: 'If input exceeds output for long enough, a bounded buffer fills and either data must be dropped or the producer slowed.', why: 'Conservation.' },
  ],
};
