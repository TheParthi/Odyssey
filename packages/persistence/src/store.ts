export interface WorkspaceSnapshot {
  readonly lessonId: string;
  readonly sql: string;
  readonly savedAt: string;
}

export interface WorkspaceStore {
  read(lessonId: string): Promise<WorkspaceSnapshot | null>;
  write(snapshot: WorkspaceSnapshot): Promise<void>;
  /** Every key the store holds, for export (ADR-0009 ships export in v0.1). */
  keys(): Promise<ReadonlyArray<string>>;
  clear(): Promise<void>;
}

/** Used by tests and by the first render before any async store has answered. */
export class MemoryStore implements WorkspaceStore {
  readonly #data = new Map<string, WorkspaceSnapshot>();
  async read(lessonId: string): Promise<WorkspaceSnapshot | null> {
    return this.#data.get(lessonId) ?? null;
  }
  async write(snapshot: WorkspaceSnapshot): Promise<void> {
    this.#data.set(snapshot.lessonId, snapshot);
  }
  async keys(): Promise<ReadonlyArray<string>> {
    return [...this.#data.keys()];
  }
  async clear(): Promise<void> {
    this.#data.clear();
  }
}
