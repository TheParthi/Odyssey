import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface PollInput {
  /** Event sequence numbers in the log, strictly increasing (gaps allowed: some were compacted). */
  readonly log: ReadonlyArray<number>;
  readonly polls: ReadonlyArray<{ readonly cursor: number; readonly limit: number }>;
}

export type PollOutput = ReadonlyArray<{ readonly events: ReadonlyArray<number>; readonly nextCursor: number; readonly wouldWait: boolean }>;

/** Index of the first sequence number greater than `cursor`. */
export function firstAfter(log: ReadonlyArray<number>, cursor: number): number {
  let lo = 0;
  let hi = log.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((log[mid] ?? Infinity) <= cursor) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function solve(input: PollInput, rec: Recorder): PollOutput {
  for (let i = 1; i < input.log.length; i++) if ((input.log[i] ?? 0) <= (input.log[i - 1] ?? 0)) throw new Error('log must be strictly increasing');
  return input.polls.map(({ cursor, limit }) => {
    if (!Number.isInteger(limit) || limit < 1) throw new Error('limit must be a whole number ≥ 1');
    const from = firstAfter(input.log, cursor);
    const events = input.log.slice(from, from + limit);
    const nextCursor = events.at(-1) ?? cursor;
    const wouldWait = events.length === 0;
    rec.step(`poll after ${String(cursor)} (limit ${String(limit)}): binary search → index ${String(from)}; ${wouldWait ? 'nothing new — hold the request open' : `return ${events.join(', ')}`}; next cursor ${String(nextCursor)}`, { cursor, from, events, nextCursor });
    return { events, nextCursor, wouldWait };
  });
}

const log = [3, 4, 7, 8, 9, 12];

export const p038: BankProblem<PollInput, PollOutput> = {
  id: 'sd-038',
  source: { number: 38, title: 'Resume Long Polling with a Cursor', section: 'Communication Patterns', topics: ['Long Polling', 'Event Cursors', 'Binary Search'], difficulty: 'Medium', access: 'free' },
  credit: credit(38, 'Resume Long Polling with a Cursor', 'Communication Patterns'),
  statement:
    'Clients follow an event log by long polling: each poll sends the last sequence number seen (the cursor) and a limit. Return the events with sequence numbers greater than the cursor, at most limit of them, and the new cursor (the last returned, or the old one if none). ' +
    'If there is nothing new, say the server would hold the request open. Find the starting point with binary search; the log may have gaps.',
  scenario: 'A chat client loses its connection for a minute. On reconnect it must get exactly the messages it missed — no duplicates, none skipped — even though some old events were compacted away.',
  requirements: ['Strictly greater than the cursor.', 'A cursor between two sequence numbers still works.', 'Cursor unchanged when nothing is returned.'],
  constraints: ['The log is sorted; it is not modified during the polls here.'],
  input: '{ log: number[], polls: [{ cursor, limit }] }',
  output: '[{ events, nextCursor, wouldWait }]',
  concepts: ['long polling', 'resumable cursors', 'binary search', 'at-most/at-least-once delivery to clients'],
  prerequisites: ['Binary search'],
  intuition: 'The cursor is a bookmark: "I have read up to here". Binary search finds the page after the bookmark even if the exact number is gone.',
  algorithm: ['Validate the log is increasing.', 'Binary-search the first number > cursor.', 'Take up to limit events.', 'Advance the cursor to the last one taken.'],
  pseudocode: ['i = first index with log[i] > cursor', 'events = log[i : i + limit]', 'next = events ? last(events) : cursor'],
  solve,
  code: [
    { src: 'if ((log[mid] ?? Infinity) <= cursor) lo = mid + 1;', what: 'Binary search for "first greater than".', why: 'O(log n) per poll on a long log, and correct when the cursor itself was compacted away.', how: 'Moves right past anything already seen.', alternative: 'A linear scan is O(n) per poll; a map from seq to index fails when the cursor is not in the log.' },
    { src: 'const events = input.log.slice(from, from + limit);', what: 'One page of new events.', why: 'Bounded responses keep latency and memory predictable.', how: 'slice clamps at the end of the log.' },
    { src: 'const nextCursor = events.at(-1) ?? cursor;', what: 'The new bookmark.', why: 'The client sends it next time to continue exactly where it stopped.', how: 'Unchanged when nothing was returned.' },
    { src: 'const wouldWait = events.length === 0;', what: 'Whether to hold the request open.', why: 'That is what makes it long polling rather than busy polling.', how: 'A real server would wait until an event arrives or a timeout passes.' },
  ],
  sample: { log, polls: [{ cursor: 0, limit: 2 }, { cursor: 4, limit: 10 }, { cursor: 12, limit: 5 }] },
  cases: [
    { name: 'paging through the log', kind: 'example', input: { log, polls: [{ cursor: 0, limit: 2 }, { cursor: 4, limit: 3 }, { cursor: 9, limit: 3 }] }, expected: [{ events: [3, 4], nextCursor: 4, wouldWait: false }, { events: [7, 8, 9], nextCursor: 9, wouldWait: false }, { events: [12], nextCursor: 12, wouldWait: false }], why: 'Every event exactly once.' },
    { name: 'cursor on a compacted gap', kind: 'edge', input: { log, polls: [{ cursor: 10, limit: 5 }] }, expected: [{ events: [12], nextCursor: 12, wouldWait: false }], why: '10 is not in the log; the search still finds 12.' },
    { name: 'caught up', kind: 'edge', input: { log, polls: [{ cursor: 12, limit: 5 }] }, expected: [{ events: [], nextCursor: 12, wouldWait: true }], why: 'Hold the request open.' },
    { name: 'client lost its cursor', kind: 'failure', input: { log, polls: [{ cursor: 0, limit: 100 }] }, expected: [{ events: [3, 4, 7, 8, 9, 12], nextCursor: 12, wouldWait: false }], why: 'Resetting to 0 replays everything — duplicates the client must tolerate.' },
  ],
  invalid: [{ name: 'unsorted log', input: { log: [3, 2], polls: [] }, error: 'strictly increasing', why: 'Binary search needs order.' }],
  failureScenarios: ['If events older than a client’s cursor are compacted beyond retention, a slow client silently misses some; the server should report "cursor too old".', 'Advancing the cursor before the client has processed the events loses them on a crash.'],
  alternatives: [
    { name: 'WebSockets / server-sent events', tradeoff: 'Push without repeated requests; long-lived connections to manage.' },
    { name: 'Short polling', tradeoff: 'Simplest; wastes requests and adds up to one interval of delay.' },
  ],
  complexity: { time: 'O(log n + limit) per poll', space: 'O(limit)', note: '' },
  mistakes: ['Using ≥ cursor (repeats the last event).', 'Assuming the cursor value is present in the log.', 'Moving the cursor when nothing was returned.'],
  hints: ['What does the cursor promise the client has seen?', 'Find the first number bigger than it.', 'What is the new bookmark?'],
  practice: ['Add a "too old" response when the cursor is below the oldest retained event minus one.', 'Return at most limit events but also a "more available" flag.'],
  assessment: [
    { competency: 'predictive', prompt: 'Log 2, 5, 9. Poll cursor 5, limit 1. Result?', options: ['[5]', '[9]', '[]', '[5, 9]'], answer: 1, why: 'Strictly after 5.' },
    { competency: 'conceptual', prompt: 'Why binary search instead of looking up the cursor’s index?', answer: 'The cursor’s event may have been compacted, and the log can be long; searching for "first greater than" works either way in O(log n).', why: 'Robust resume.' },
  ],
};
