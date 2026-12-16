import { registryConformance, shard } from './conformance.suites.js';
import { ALGORITHMS } from './registry.js';

/** Part 2 of 6 of the registry rules; see `algo.conformance.test.ts` and `conformance.suites.ts`. */
registryConformance(shard(ALGORITHMS, 1, 6));
