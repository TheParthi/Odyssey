import { ALL_BATCHES } from './batches.js';
import { batchConformance, shard } from './conformance.suites.js';
import type { AlgorithmDef } from './types.js';

/** Part 5 of 6 of the batch rules; see `batch.conformance.test.ts` and `conformance.suites.ts`. */
batchConformance(shard(ALL_BATCHES as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>, 4, 6));
