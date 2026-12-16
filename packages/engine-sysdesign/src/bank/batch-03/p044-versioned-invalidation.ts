import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export type CacheEvent =
  | { readonly type: 'set'; readonly key: string; readonly version: number; readonly value: string }
  | { readonly type: 'invalidate'; readonly key: string; readonly version: number };

export interface InvalidationOutput {
  /** Per event, in arrival order: whether it changed the cache. */
  readonly applied: ReadonlyArray<boolean>;
  /** Final state: a value, or null for a tombstone (invalidated), with the version that set it. */
  readonly cache: Readonly<Record<string, { readonly value: string | null; readonly version: number }>>;
}

export function solve(events: ReadonlyArray<CacheEvent>, rec: Recorder): InvalidationOutput {
  const cache: Record<string, { value: string | null; version: number }> = {};
  const applied = events.map((e, i) => {
    if (!Number.isInteger(e.version) || e.version < 0) throw new Error(`Event ${String(i)}: version must be a whole number ≥ 0`);
    const current = cache[e.key];
    if (current !== undefined && e.version <= current.version) {
      rec.step(`#${String(i)} ${e.type} ${e.key} v${String(e.version)} ignored: cache already at v${String(current.version)}`, { key: e.key, kept: current });
      return false;
    }
    cache[e.key] = { value: e.type === 'set' ? e.value : null, version: e.version };
    rec.step(`#${String(i)} ${e.type} ${e.key} v${String(e.version)} applied${e.type === 'invalidate' ? ' (tombstone keeps the version)' : ''}`, { key: e.key, now: cache[e.key] });
    return true;
  });
  return { applied, cache };
}

const set = (key: string, version: number, value: string): CacheEvent => ({ type: 'set', key, version, value });
const inv = (key: string, version: number): CacheEvent => ({ type: 'invalidate', key, version });

export const p044: BankProblem<ReadonlyArray<CacheEvent>, InvalidationOutput> = {
  id: 'sd-044',
  source: { number: 44, title: 'Apply Versioned Invalidation Events', section: 'Caching', topics: ['Cache Invalidation', 'Event Ordering', 'Idempotency', 'Versioning'], difficulty: 'Medium', access: 'free' },
  credit: credit(44, 'Apply Versioned Invalidation Events', 'Caching'),
  statement:
    'A cache receives set and invalidate events, each carrying the source record’s version, possibly out of order and possibly duplicated. Apply an event only if its version is newer than what the cache holds for that key; ' +
    'an invalidation leaves a tombstone (value null) that remembers its version, so an older set arriving late cannot bring stale data back. Return which events applied and the final cache.',
  scenario: 'A product price changes twice in a second. The invalidation for the second change arrives before the set for the first, and without versions the old price reappears in the cache for an hour.',
  requirements: ['Apply only strictly newer versions per key.', 'Invalidation stores a tombstone with its version.', 'Duplicates are ignored (same version is not newer).'],
  constraints: ['Versions come from the source of truth and increase per key.'],
  input: 'CacheEvent[]: set { key, version, value } | invalidate { key, version }',
  output: '{ applied: boolean[], cache: { key: { value | null, version } } }',
  concepts: ['out-of-order events', 'version checks (last-writer-wins by version)', 'tombstones', 'idempotent apply'],
  prerequisites: ['Problem 12 (TTL cache)'],
  intuition: 'Arrival order is not event order. Let the version decide, and remember deletions as versions too.',
  algorithm: ['For each event, compare its version with the cached version.', 'Older or equal: ignore.', 'Newer: store the value, or a tombstone for invalidate.'],
  pseudocode: ['cur = cache[k]', 'if cur and v <= cur.version: ignore', 'else cache[k] = (type == set ? value : null, v)'],
  solve,
  code: [
    { src: 'if (!Number.isInteger(e.version) || e.version < 0)', what: 'Validates the version.', why: 'Every decision below compares versions; a bad one would corrupt them all.', how: 'Throws with the event’s position.' },
    { src: 'const current = cache[e.key];', what: 'Reads what the cache holds for this key, tombstone included.', why: 'The decision is relative to the current version.', how: 'undefined means the key has never been seen.' },
    { src: 'if (current !== undefined && e.version <= current.version) {', what: 'The version gate.', why: 'Late or repeated events must not overwrite newer state.', how: '"≤" also makes duplicate delivery harmless (idempotent).', alternative: 'Delete the key on invalidate (no tombstone) — simpler, but a late older set then resurrects stale data.' },
    { src: "cache[e.key] = { value: e.type === 'set' ? e.value : null, version: e.version };", what: 'Applies a newer event.', why: 'Both kinds move the version forward.', how: 'null marks a tombstone that still blocks older sets.' },
  ],
  sample: [set('price:7', 1, '10.00'), inv('price:7', 3), set('price:7', 2, '12.00'), set('price:7', 4, '9.50'), inv('price:7', 3)],
  cases: [
    { name: 'late older set is ignored', kind: 'example', input: [set('p', 1, 'a'), inv('p', 3), set('p', 2, 'b')], expected: { applied: [true, true, false], cache: { p: { value: null, version: 3 } } }, why: 'The tombstone at v3 blocks v2.' },
    { name: 'duplicate delivery', kind: 'edge', input: [set('k', 5, 'x'), set('k', 5, 'x')], expected: { applied: [true, false], cache: { k: { value: 'x', version: 5 } } }, why: 'Same version is not newer.' },
    { name: 'without tombstones stale data returns', kind: 'failure', input: [inv('q', 9), set('q', 8, 'stale')], expected: { applied: [true, false], cache: { q: { value: null, version: 9 } } }, why: 'Here the tombstone prevents the resurrection a plain delete would allow.' },
    { name: 'keys are independent', kind: 'edge', input: [set('a', 2, 'x'), set('b', 1, 'y')], expected: { applied: [true, true], cache: { a: { value: 'x', version: 2 }, b: { value: 'y', version: 1 } } }, why: 'Versions compare per key.' },
  ],
  invalid: [{ name: 'negative version', input: [set('a', -1, 'x')], error: 'version', why: 'Versions start at 0.' }],
  failureScenarios: ['Tombstones accumulate; they need their own expiry, after which a very late event could still resurrect data.', 'If versions come from clocks on different machines rather than the source of truth, "newer" can be wrong.'],
  alternatives: [
    { name: 'Delete and rely on TTL', tradeoff: 'Simple; stale data may live for the TTL.' },
    { name: 'Read-through with version check against the database', tradeoff: 'Always correct; costs a database read per miss.' },
  ],
  complexity: { time: 'O(1) per event', space: 'O(keys)', note: 'Tombstones included.' },
  mistakes: ['Applying events in arrival order.', 'Deleting instead of tombstoning.', 'Using "<" so duplicates re-apply.'],
  hints: ['What decides which event is newer?', 'What should a deletion leave behind?', 'Is the same version newer?'],
  practice: ['Add a tombstone expiry and find the input that resurrects stale data after it.', 'Let set events carry only a version (value fetched later) and adapt the rules.'],
  assessment: [
    { competency: 'predictive', prompt: 'Events: invalidate v4, set v4 "x". Final value?', options: ['"x"', 'null'], answer: 1, why: 'v4 is not newer than v4.' },
    { competency: 'conceptual', prompt: 'Why keep a tombstone instead of deleting the key?', answer: 'It remembers the version of the deletion, so an older set arriving late is recognised as stale.', why: 'Tombstones.' },
  ],
};
