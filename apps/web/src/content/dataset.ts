import type { DatasetDescriptor } from '@odyssey/contracts';
import { curated } from '@odyssey/provenance';

/**
 * The v0.1 dataset as DOCUMENTED. Every row count here is `curated` — it is what the manifest
 * says, not what an engine counted. S22/A1 found two research fixtures whose documented and
 * measured counts differed (22,740 vs 22,685), which is exactly why this distinction is in
 * the type system rather than in a comment.
 */
export const DATASET: DatasetDescriptor = {
  id: 'staffing-v2',
  title: 'Staffing',
  contentHash: 'sha256-pending-build-step',
  tables: [
    {
      name: 'employees',
      rowCount: curated(22685, 'staffing-v2 manifest', null),
      columns: [
        { name: 'id', type: 'integer', nullable: false },
        { name: 'name', type: 'text', nullable: false },
        { name: 'salary', type: 'integer', nullable: false },
        { name: 'dept_id', type: 'integer', nullable: true },
        { name: 'hired_on', type: 'date', nullable: false },
      ],
    },
    {
      name: 'departments',
      rowCount: curated(4537, 'staffing-v2 manifest', null),
      columns: [
        { name: 'id', type: 'integer', nullable: false },
        { name: 'name', type: 'text', nullable: false },
        { name: 'site', type: 'text', nullable: true },
      ],
    },
    {
      // Added in seed.5 for `sql-07-join-fix`. Three rows per department, one per quarter:
      // the 3:1 grain is what lets a forgotten `and b.period = '...'` be seen rather than
      // described. The learner needs `period` visible in the explorer to diagnose the bug,
      // which is why the column list is the schema the engine actually holds.
      name: 'budgets',
      rowCount: curated(13611, 'staffing-v2 manifest', null),
      columns: [
        { name: 'id', type: 'integer', nullable: false },
        { name: 'dept_id', type: 'integer', nullable: false },
        { name: 'period', type: 'text', nullable: false },
        { name: 'amount', type: 'integer', nullable: false },
      ],
    },
  ],
};

/**
 * The writable workspace the "Changing data" lessons run against, as DOCUMENTED.
 *
 * The count is `curated` like every other manifest figure — and for this table it is also
 * only true until the learner's first statement, which is the point of the table. The schema
 * explorer says so beside it rather than letting a seed-time count stand in for the present.
 * The engine side, and why writes are confined to this schema, is
 * `packages/engine-sql/src/scratch.ts`.
 */
export const SCRATCH_DATASET: DatasetDescriptor = {
  id: 'scratch-v1',
  title: 'Workspace',
  contentHash: 'scratch-v1.seed.1',
  tables: [
    {
      name: 'signups',
      rowCount: curated(8, 'scratch-v1 manifest — before any statement of yours', null),
      columns: [
        { name: 'id', type: 'integer', nullable: false },
        { name: 'name', type: 'text', nullable: false },
        { name: 'cohort', type: 'text', nullable: false },
        { name: 'joined_on', type: 'date', nullable: false },
        { name: 'mentor', type: 'text', nullable: true },
      ],
    },
  ],
};
