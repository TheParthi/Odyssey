/**
 * Execution history, for reproducibility.
 *
 * Kept in memory for the session and capped. It records what was run and what came back,
 * including failures — a learner retracing how they got somewhere needs the wrong turns more
 * than the right ones. The envelope fields travel with each entry (ADR-0012) so an entry can
 * be matched to the engine and content that produced it.
 */
export interface HistoryEntry {
  readonly id: string;
  readonly sql: string;
  readonly at: string;
  readonly outcome: 'ok' | 'fault';
  readonly rowCount: number | null;
  readonly queryMs: number | null;
  readonly refusalCount: number | null;
  readonly message: string | null;
  readonly engineTag: string | null;
  readonly planDigest: string | null;
}

const CAP = 25;

export function remember(
  history: ReadonlyArray<HistoryEntry>,
  entry: HistoryEntry,
): ReadonlyArray<HistoryEntry> {
  return [entry, ...history].slice(0, CAP);
}
