import { premiumCredit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TcpInput {
  /** Sequence number of the first byte the receiver expects. */
  readonly isn: number;
  /** Segments in arrival order: first byte's sequence number and the bytes (as characters). */
  readonly segments: ReadonlyArray<{ readonly seq: number; readonly data: string }>;
}

export interface TcpOutput {
  readonly delivered: string;
  readonly nextExpected: number;
  /** Byte ranges [start, end) received but not yet deliverable, merged and sorted. */
  readonly buffered: ReadonlyArray<readonly [number, number]>;
}

export function solve(input: TcpInput, rec: Recorder): TcpOutput {
  for (const s of input.segments) if (s.data.length === 0 || !Number.isInteger(s.seq)) throw new Error('Segments need a whole sequence number and non-empty data');
  const sorted = [...input.segments].sort((a, b) => a.seq - b.seq);
  let cursor = input.isn;
  let delivered = '';
  let progress = true;
  while (progress) {
    progress = false;
    for (const s of sorted) {
      const end = s.seq + s.data.length;
      if (s.seq <= cursor && end > cursor) {
        const fresh = s.data.slice(cursor - s.seq);
        delivered += fresh;
        rec.step(`Segment @${String(s.seq)} covers ${String(cursor)}: deliver "${fresh}" → next ${String(end)}`, { cursor: end, delivered });
        cursor = end;
        progress = true;
      }
    }
  }
  const later = sorted.filter((s) => s.seq > cursor).map((s) => [s.seq, s.seq + s.data.length] as [number, number]);
  const buffered: Array<[number, number]> = [];
  for (const [a, b] of later) {
    const last = buffered[buffered.length - 1];
    if (last !== undefined && a <= last[1]) last[1] = Math.max(last[1], b);
    else buffered.push([a, b]);
  }
  rec.step(`Waiting for byte ${String(cursor)}; holding [${buffered.map(([a, b]) => `${String(a)}–${String(b)}`).join(', ')}]`, { buffered });
  return { delivered, nextExpected: cursor, buffered };
}

export const p016: BankProblem<TcpInput, TcpOutput> = {
  id: 'sd-016',
  source: { number: 16, title: 'Reassemble TCP Segments', section: 'Caching', topics: ['TCP', 'Networking', 'Sorting', 'Intervals'], difficulty: 'Medium', access: 'premium' },
  credit: premiumCredit(16, 'Reassemble TCP Segments', 'Caching'),
  statement:
    'A receiver expects bytes starting at sequence number isn. Segments arrive out of order, duplicated or overlapping. Deliver to the application every byte that is contiguous from isn (each byte once), and report the next expected sequence number and the merged byte ranges held back because something before them is missing.',
  scenario: 'A video chunk arrives as five segments over two network paths; the third arrives last. The application must still receive the bytes in order, exactly once.',
  requirements: ['In-order, exactly-once delivery.', 'Overlaps deliver only new bytes.', 'Old duplicates are ignored.'],
  constraints: ['Unbounded receive buffer; no acknowledgements modelled.'],
  input: '{ isn, segments: [{ seq, data }] }',
  output: '{ delivered, nextExpected, buffered: [start, end)[] }',
  concepts: ['sequence numbers', 'out-of-order delivery', 'head-of-line blocking', 'interval merging'],
  prerequisites: ['Sorting', 'Merging intervals'],
  intuition: 'Keep a cursor at the first missing byte. Any segment covering the cursor moves it forward; everything beyond a gap waits.',
  algorithm: ['Sort by seq.', 'Repeatedly deliver from any segment covering the cursor.', 'Merge the ranges beyond the cursor.'],
  pseudocode: ['while some s covers cursor: deliver s[cursor-seq:]; cursor = s.end', 'buffered = merge([s.seq, s.end) for s beyond cursor)'],
  solve,
  code: [
    { src: 'if (s.seq <= cursor && end > cursor) {', what: 'Segment covers the next needed byte.', why: 'Only then can delivery continue in order.', how: 'Starts at or before the cursor and extends past it.' },
    { src: 'const fresh = s.data.slice(cursor - s.seq);', what: 'Skips bytes already delivered.', why: 'Overlaps and retransmissions must not duplicate data.', how: 'Slices from the cursor offset.' },
    { src: 'const later = sorted.filter((s) => s.seq > cursor)', what: 'Segments beyond a gap.', why: 'They are held until the gap is filled.', how: 'Start after the cursor.' },
    { src: 'if (last !== undefined && a <= last[1]) last[1] = Math.max(last[1], b);', what: 'Merges held ranges.', why: 'Reports compactly what is buffered (like SACK blocks).', how: 'Overlapping or touching ranges join.', alternative: 'Real stacks keep an out-of-order queue and acknowledge held ranges with selective ACKs.' },
  ],
  sample: { isn: 100, segments: [{ seq: 106, data: 'world' }, { seq: 100, data: 'hello ' }, { seq: 100, data: 'hello ' }, { seq: 115, data: 'xyz' }] },
  cases: [
    { name: 'out of order with a duplicate', kind: 'example', input: { isn: 100, segments: [{ seq: 106, data: 'world' }, { seq: 100, data: 'hello ' }, { seq: 100, data: 'hello ' }, { seq: 115, data: 'xyz' }] }, expected: { delivered: 'hello world', nextExpected: 111, buffered: [[115, 118]] }, why: 'Bytes 111–114 are missing, so xyz waits.' },
    { name: 'overlapping segments', kind: 'edge', input: { isn: 100, segments: [{ seq: 100, data: 'abc' }, { seq: 102, data: 'cde' }] }, expected: { delivered: 'abcde', nextExpected: 105, buffered: [] }, why: 'The overlap byte c is delivered once.' },
    { name: 'first segment lost', kind: 'failure', input: { isn: 100, segments: [{ seq: 105, data: 'x' }, { seq: 106, data: 'yz' }] }, expected: { delivered: '', nextExpected: 100, buffered: [[105, 108]] }, why: 'Head-of-line blocking: received data cannot be used until the gap is retransmitted.' },
  ],
  invalid: [{ name: 'empty segment', input: { isn: 0, segments: [{ seq: 0, data: '' }] }, error: 'non-empty data', why: 'Carries nothing.' }],
  failureScenarios: ['One lost packet stalls all later data (the failure case) — why HTTP/3 moved to QUIC with per-stream ordering.', 'Unbounded buffers let a sender exhaust receiver memory.'],
  alternatives: [
    { name: 'Per-stream ordering (QUIC)', tradeoff: 'A loss blocks one stream only; more complex.' },
    { name: 'Unordered datagrams (UDP)', tradeoff: 'No blocking; the application must cope with gaps.' },
  ],
  complexity: { time: 'O(n log n + n²) worst case', space: 'O(n)', note: 'A heap or interval tree makes delivery O(n log n).' },
  mistakes: ['Delivering duplicates.', 'Delivering beyond a gap.', 'Forgetting partial overlaps.'],
  hints: ['Which byte is needed next?', 'Which segment contains it?', 'What waits behind a gap?'],
  practice: ['Add a receive window: drop data beyond isn + 10.', 'Report SACK blocks after each arrival.'],
  assessment: [
    { competency: 'predictive', prompt: 'isn 0; segments [0,"ab"], [3,"d"]. Next expected?', options: ['2', '4', '3'], answer: 0, why: 'Byte 2 is missing.' },
    { competency: 'conceptual', prompt: 'What is head-of-line blocking?', answer: 'Data that has arrived cannot be delivered because an earlier piece is missing, so one loss delays everything after it.', why: 'Ordered delivery cost.' },
  ],
};
