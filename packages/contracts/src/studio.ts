import type { Tagged } from './provenance.js';

/**
 * A studio is a domain with its own interaction model (ADR-0006). The platform owns this
 * vocabulary and nothing else about a studio: layout, pedagogy and workflow belong to the
 * studio itself.
 */
export interface StudioDescriptor {
  readonly id: string;
  readonly title: string;
  /** One sentence, learner-facing, plain language. */
  readonly summary: string;
  readonly status: 'available' | 'planned';
}

/** Schema shown in the reference column. Curated or engine-reported, never guessed. */
export interface ColumnDescriptor {
  readonly name: string;
  readonly type: string;
  readonly nullable: boolean;
}
export interface TableDescriptor {
  readonly name: string;
  readonly columns: ReadonlyArray<ColumnDescriptor>;
  /** Row count. Tagged, because a curated dataset's documented count and the engine's
   *  live count are different claims and S22/A1 measured them disagreeing. */
  readonly rowCount: Tagged<number>;
}
export interface DatasetDescriptor {
  readonly id: string;
  readonly title: string;
  readonly tables: ReadonlyArray<TableDescriptor>;
  /** Content hash, part of the reproducibility envelope (ADR-0012). */
  readonly contentHash: string;
}

/** The reproducibility envelope (ADR-0012). Recorded with every run that produced output. */
export interface Envelope {
  readonly engineTag: string;
  readonly engineVersion: string;
  readonly serverVersion: string | null;
  readonly datasetId: string;
  readonly datasetHash: string;
  readonly contentVersion: string;
  readonly executedAt: string;
  readonly planDigest: string | null;
  readonly refusalCount: number;
}
