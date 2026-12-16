import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface SidecarInput {
  readonly lines: number;
  readonly batch: number;
  /** Outcome of each send attempt; missing entries are "ok". */
  readonly outcomes: ReadonlyArray<'ok' | 'fail' | 'lost-ack'>;
}

export interface SidecarOutput { readonly log: ReadonlyArray<string>; readonly delivered: number; readonly duplicates: number; readonly checkpoint: number }

export function solve(input: SidecarInput, rec: Recorder): SidecarOutput {
  if (!Number.isInteger(input.batch) || input.batch < 1) throw new Error('Batch size must be a positive integer');
  let checkpoint = 0;
  let delivered = 0;
  let duplicates = 0;
  const seen = new Set<number>();
  const log: string[] = [];
  for (let attempt = 0; checkpoint < input.lines; attempt++) {
    const from = checkpoint + 1;
    const to = Math.min(input.lines, checkpoint + input.batch);
    const outcome = input.outcomes[attempt] ?? 'ok';
    if (outcome !== 'fail') {
      for (let i = from; i <= to; i++) { delivered++; if (seen.has(i)) duplicates++; seen.add(i); }
    }
    if (outcome === 'ok') checkpoint = to;
    log.push(`${String(from)}-${String(to)} ${outcome}`);
    rec.step(`send lines ${String(from)}–${String(to)}: ${outcome}; checkpoint ${String(checkpoint)}`, { checkpoint, delivered });
  }
  return { log, delivered, duplicates, checkpoint };
}

export const p116: BankProblem<SidecarInput, SidecarOutput> = {
  id: 'sd-116',
  source: { number: 116, title: 'Checkpoint Sidecar Log Delivery', section: 'Microservices', topics: ['Sidecar Pattern', 'Microservices', 'Batching', 'At-Least-Once Delivery'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(116, 'Checkpoint Sidecar Log Delivery', 'Microservices'),
  statement:
    'A logging sidecar ships lines 1..lines from a file in batches of up to `batch` lines, always starting after its checkpoint. Each attempt: "ok" (delivered and acknowledged → checkpoint moves to the batch end), "fail" (not delivered), or "lost-ack" (delivered but the ack never came back → checkpoint stays). ' +
    'Run until every line is acknowledged. Return the attempt log ("from-to outcome"), total line deliveries at the collector, how many were duplicates, and the final checkpoint.',
  scenario: 'Every pod runs a log-shipping sidecar. When the collector hiccups, lines must not be lost — even if that means some arrive twice.',
  requirements: ['Checkpoint only after an ack.', 'Retry from the checkpoint.', 'Count duplicates.'],
  constraints: ['The file does not grow during the run.'],
  input: '{ lines, batch, outcomes }',
  output: '{ log, delivered, duplicates, checkpoint }',
  concepts: ['sidecar pattern', 'at-least-once delivery', 'checkpointing', 'idempotent collectors'],
  prerequisites: ['Problem 98 (outbox checkpoint)'],
  intuition: 'Only move the bookmark when the collector confirms receipt. If the confirmation is lost, you resend — better twice than never.',
  algorithm: ['Batch from checkpoint + 1.', 'Count deliveries unless failed.', 'Advance checkpoint only on ok.'],
  pseudocode: ['while cp < lines: send(cp+1 .. cp+batch)', '  if outcome != fail: collector receives', '  if ok: cp = end'],
  solve,
  code: [
    { src: 'const from = checkpoint + 1;', what: 'Resume point.', why: 'Everything up to the checkpoint is known to be acknowledged.', how: 'Next line after it.' },
    { src: "if (outcome !== 'fail') {", what: 'Delivery happened.', why: 'A lost ack still means the collector has the lines.', how: 'Only fail delivers nothing.' },
    { src: 'for (let i = from; i <= to; i++) { delivered++; if (seen.has(i)) duplicates++; seen.add(i); }', what: 'Counts duplicates.', why: 'At-least-once delivery shows up as repeats at the collector.', how: 'Lines seen before.' },
    { src: "if (outcome === 'ok') checkpoint = to;", what: 'Checkpoint after ack.', why: 'Moving it earlier could lose lines on a crash (at-most-once).', how: 'Only on ok.', alternative: 'Collectors deduplicate by (file, offset) to turn at-least-once into effectively-once.' },
  ],
  sample: { lines: 7, batch: 3, outcomes: ['ok', 'fail', 'lost-ack', 'ok', 'ok'] },
  cases: [
    { name: 'failure and lost ack', kind: 'example', input: { lines: 7, batch: 3, outcomes: ['ok', 'fail', 'lost-ack', 'ok', 'ok'] }, expected: { log: ['1-3 ok', '4-6 fail', '4-6 lost-ack', '4-6 ok', '7-7 ok'], delivered: 10, duplicates: 3, checkpoint: 7 }, why: 'Lines 4–6 arrived twice.' },
    { name: 'empty file', kind: 'edge', input: { lines: 0, batch: 3, outcomes: [] }, expected: { log: [], delivered: 0, duplicates: 0, checkpoint: 0 }, why: 'Nothing to send.' },
    { name: 'repeated lost acks', kind: 'failure', input: { lines: 2, batch: 2, outcomes: ['lost-ack', 'lost-ack', 'ok'] }, expected: { log: ['1-2 lost-ack', '1-2 lost-ack', '1-2 ok'], delivered: 6, duplicates: 4, checkpoint: 2 }, why: 'Without deduplication at the collector, dashboards triple-count these lines.' },
  ],
  invalid: [{ name: 'zero batch', input: { lines: 3, batch: 0, outcomes: [] }, error: 'positive integer', why: 'Would never progress.' }],
  failureScenarios: ['Lost acks create duplicates (the failure case).', 'Log rotation before the checkpoint loses lines.'],
  alternatives: [
    { name: 'Checkpoint before sending (at-most-once)', tradeoff: 'No duplicates; loses lines on failure.' },
    { name: 'Library logging straight to the collector', tradeoff: 'No sidecar; couples apps to the collector.' },
  ],
  complexity: { time: 'O(attempts × batch)', space: 'O(lines)', note: 'The seen-set exists only to count duplicates.' },
  mistakes: ['Advancing the checkpoint on lost-ack.', 'Restarting from 1.', 'Treating fail as delivered.'],
  hints: ['Where does each batch start?', 'Did the collector get the lines?', 'Did the sidecar learn that?'],
  practice: ['Add a crash that loses an un-persisted checkpoint.', 'Make batches size-limited in bytes.'],
  assessment: [
    { competency: 'predictive', prompt: 'lines 4, batch 4, outcomes [lost-ack]. Delivered?', options: ['8', '4', '0'], answer: 0, why: 'Sent twice.' },
    { competency: 'conceptual', prompt: 'Why accept duplicates instead of risking loss?', answer: 'Duplicates can be removed downstream by offset, but lost log lines cannot be recovered.', why: 'At-least-once.' },
  ],
};
