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
  ],
};
