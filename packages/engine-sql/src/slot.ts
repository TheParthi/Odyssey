import type { EngineUnavailable } from '@odyssey/contracts';
import type { SqlEngine } from './program.js';

/**
 * A loader is a function that fetches and starts an engine, reporting real byte progress.
 * ADR-0010 requires the engine to be absent from the entry chunk, so a loader is always
 * asynchronous and always cancellable.
 */
export type EngineLoader = (
  onProgress: (bytesLoaded: number, bytesTotal: number | null) => void,
  signal: AbortSignal,
) => Promise<SqlEngine>;

export type SlotState =
  | { readonly kind: 'absent'; readonly reason: EngineUnavailable }
  | { readonly kind: 'ready'; readonly engine: SqlEngine };

/**
 * Holds at most one engine. The application reads `state` and renders accordingly; it never
 * assumes an engine exists.
 */
export class EngineSlot {
  #state: SlotState = { kind: 'absent', reason: { kind: 'not-requested' } };
  #controller: AbortController | null = null;
  readonly #loader: EngineLoader | null;
  readonly #listeners = new Set<(s: SlotState) => void>();

  constructor(loader: EngineLoader | null = null) {
    this.#loader = loader;
  }

  get state(): SlotState {
    return this.#state;
  }

  subscribe(fn: (s: SlotState) => void): () => void {
    this.#listeners.add(fn);
    return () => this.#listeners.delete(fn);
  }

  #set(next: SlotState): void {
    this.#state = next;
    for (const fn of this.#listeners) fn(next);
  }

  /**
   * Ask for the engine. With no loader registered this resolves to an `absent` state whose
   * detail says so truthfully — it does not pretend to load and it does not fabricate rows.
   */
  async request(): Promise<SlotState> {
    if (this.#state.kind === 'ready') return this.#state;
    if (this.#loader === null) {
      this.#set({
        kind: 'absent',
        reason: {
          kind: 'failed',
          detail:
            'This build has no engine loader registered, so there is nothing to start. ' +
            'Nothing here will invent results in the meantime.',
        },
      });
      return this.#state;
    }
    this.#controller = new AbortController();
    this.#set({ kind: 'absent', reason: { kind: 'loading', bytesLoaded: 0, bytesTotal: null } });
    try {
      const engine = await this.#loader(
        (bytesLoaded, bytesTotal) =>
          this.#set({ kind: 'absent', reason: { kind: 'loading', bytesLoaded, bytesTotal } }),
        this.#controller.signal,
      );
      this.#set({ kind: 'ready', engine });
    } catch (err) {
      this.#set({
        kind: 'absent',
        reason: this.#controller.signal.aborted
          ? { kind: 'cancelled' }
          : { kind: 'failed', detail: err instanceof Error ? err.message : String(err) },
      });
    }
    return this.#state;
  }

  cancel(): void {
    this.#controller?.abort();
  }

  /** Forget a ready engine that was stopped, so the next request starts a fresh one. */
  reset(): void {
    if (this.#state.kind === 'ready') this.#set({ kind: 'absent', reason: { kind: 'not-requested' } });
  }
}
