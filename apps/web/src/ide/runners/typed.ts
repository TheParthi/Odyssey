import type { RunOutcome } from './types.js';

/**
 * A program typed into while it runs, as in a terminal.
 *
 * A program here runs start to finish in one call, so it cannot sit and wait for the next line.
 * Instead, when it asks for a line nobody has typed yet, the run ends there and says so
 * (`waiting`). When the next line is typed, the program already compiled is run again on all the
 * lines so far: it repeats itself exactly (the clock and random numbers are played back, see
 * `tape`), so what was printed before stays as it was and only the new part is added.
 */

/** Starts the input of such a run; then every line typed so far; then ENDED when typing is over. */
export const TYPED = '\u0001';
const ENDED = '\u0004';
/** Printed to both streams where the program asked for a line that is not there yet. */
export const WAITING = '\u0001WAITING\u0001';

export const typedInput = (text: string, over: boolean): string => `${TYPED}${text}${over ? ENDED : ''}`;

/** Splits such an input; null for an ordinary one, which simply ends where its text ends. */
export function readTyped(input: string | null): { readonly text: string; readonly over: boolean } | null {
  if (input === null || !input.startsWith(TYPED)) return null;
  const over = input.endsWith(ENDED);
  return { text: input.slice(1, over ? -1 : undefined), over };
}

/** Cuts the outcome of a run where it stopped to wait. Anything after that point is not the program's. */
export function settleTyped(r: RunOutcome): RunOutcome {
  const at = r.stdout.indexOf(WAITING);
  if (at < 0) return r;
  const err = r.stderr.indexOf(WAITING);
  return { ...r, stdout: r.stdout.slice(0, at), stderr: err < 0 ? '' : r.stderr.slice(0, err), exitCode: null, fault: null, waiting: true };
}

/** A repeated run must see the times and random numbers it saw before. At most this many are kept. */
const KEPT = 200_000;
export type TapeReels = Readonly<Record<string, ReadonlyArray<unknown>>>;
const reel = () => ({ at: 0, kept: [] as unknown[] });

/**
 * Records what the clock and the random source give a program, and plays it back on a repeat.
 * Installed once, when a worker starts; outside `during` everything passes straight through.
 */
export function createTape(scope: typeof globalThis = globalThis) {
  let on = false;
  // One reel for each source, so a time is never handed out where a random number was asked for.
  const reels = { now: reel(), tick: reel(), random: reel(), bytes: reel() };
  const through = <T>(r: ReturnType<typeof reel>, real: () => T): T => {
    if (!on) return real();
    if (r.at < r.kept.length) return r.kept[r.at++] as T;
    const v = real();
    if (r.kept.length < KEPT) {
      r.kept.push(v);
      r.at++;
    }
    return v;
  };
  const RealDate = scope.Date;
  const realNow = RealDate.now.bind(RealDate);
  const realTick = scope.performance.now.bind(scope.performance);
  const realRandom = scope.Math.random;
  const realBytes = scope.crypto?.getRandomValues.bind(scope.crypto);
  const now = () => through(reels.now, realNow);
  scope.Date = new Proxy(RealDate, {
    construct: (t, args, n) => Reflect.construct(t, args.length === 0 ? [now()] : args, n) as object,
    get: (t, k) => (k === 'now' ? now : Reflect.get(t, k)),
  });
  scope.performance.now = () => through(reels.tick, realTick);
  scope.Math.random = () => through(reels.random, realRandom);
  if (realBytes !== undefined) {
    scope.crypto.getRandomValues = (<T extends ArrayBufferView>(into: T): T => {
      const view = new Uint8Array(into.buffer as ArrayBuffer, into.byteOffset, into.byteLength);
      view.set(through(reels.bytes, () => realBytes(new Uint8Array(view.length)).slice()).subarray(0, view.length));
      return into;
    }) as typeof scope.crypto.getRandomValues;
  }
  return {
    /** The reels, for a worker that is started afresh for every run; `during(true, …)` plays them. */
    save: (): TapeReels => Object.fromEntries(Object.entries(reels).map(([k, r]) => [k, r.kept])),
    load: (from: TapeReels) => {
      for (const [k, r] of Object.entries(reels)) r.kept = [...(from[k] ?? [])];
    },
    /** Runs `body` on the tape: from its start when `again`, else on a new one. */
    async during<T>(again: boolean, body: () => T | Promise<T>): Promise<T> {
      for (const r of Object.values(reels)) {
        if (!again) r.kept = [];
        r.at = 0;
      }
      on = true;
      try {
        return await body();
      } finally {
        on = false;
      }
    },
  };
}
