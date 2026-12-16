/**
 * What Odyssey is actually running, counted rather than assumed.
 *
 * This exists because of a defect it would have caught. `useEngine` built a fresh `EngineSlot`
 * on every mount, so a learner who opened SQL Studio, went to the dashboard and came back
 * started a **second** PGlite engine — around 500 MB of resident memory each — and the first
 * was never shut down. Nothing in the product said so, and nothing could: no part of it knew
 * how many engines existed.
 *
 * So the counts are kept here, surfaced on the dashboard, and read by an end-to-end test that
 * navigates between studios repeatedly and fails if more than one engine is ever started. A
 * number on a screen that a test can read is worth more than a comment promising the leak is
 * fixed.
 *
 * Nothing here is sent anywhere. These are counters in memory, reset by a reload, and the
 * dashboard says that where it shows them.
 */

export interface Diagnostics {
  /** Workers created this session, by name, and how many of those are still running. */
  readonly workers: ReadonlyArray<{ readonly name: string; readonly started: number; readonly live: number }>;
  /** Engines started this session. More than one PGlite engine at a time is a defect. */
  readonly enginesStarted: number;
  /** The engine currently held by the shared slot, or null. */
  readonly engineTag: string | null;
}

const workers = new Map<string, { started: number; live: number }>();
let enginesStarted = 0;
let engineTag: string | null = null;
const listeners = new Set<(d: Diagnostics) => void>();

function snapshot(): Diagnostics {
  return {
    workers: [...workers.entries()]
      .map(([name, v]) => ({ name, started: v.started, live: v.live }))
      .sort((a, b) => a.name.localeCompare(b.name)),
    enginesStarted,
    engineTag,
  };
}

let current: Diagnostics = snapshot();

function publish(): void {
  current = snapshot();
  for (const fn of listeners) fn(current);
}

export function diagnostics(): Diagnostics {
  return current;
}

export function subscribeDiagnostics(fn: (d: Diagnostics) => void): () => void {
  listeners.add(fn);
  fn(current);
  return () => listeners.delete(fn);
}

export function noteWorkerStarted(name: string): void {
  const v = workers.get(name) ?? { started: 0, live: 0 };
  workers.set(name, { started: v.started + 1, live: v.live + 1 });
  publish();
}

export function noteWorkerStopped(name: string): void {
  const v = workers.get(name);
  if (v === undefined) return;
  // Never below zero: a double `terminate()` is harmless and must not make the count lie.
  workers.set(name, { started: v.started, live: Math.max(0, v.live - 1) });
  publish();
}

export function noteEngineStarted(tag: string): void {
  enginesStarted += 1;
  engineTag = tag;
  publish();
}

export function noteEngineStopped(): void {
  engineTag = null;
  publish();
}

/** Tests only. Nothing in the application calls this. */
export function resetDiagnostics(): void {
  workers.clear();
  enginesStarted = 0;
  engineTag = null;
  publish();
}
