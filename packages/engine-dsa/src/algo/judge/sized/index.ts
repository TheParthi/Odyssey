import type { SizedInput } from './types.js';
import { SIZED_S1 } from './s1-search-sort.js';
import { SIZED_S2 } from './s2-dp.js';
import { SIZED_S3 } from './s3-graph.js';
import { SIZED_S4 } from './s4-two-pointer-array.js';

export { DEFAULT_SIZES, type SizedInput } from './types.js';

export const SIZED_GROUPS: Readonly<Record<string, ReadonlyArray<SizedInput>>> = { s1: SIZED_S1, s2: SIZED_S2, s3: SIZED_S3, s4: SIZED_S4 };

/** Sized inputs by problem id. */
export const SIZED_INPUTS: ReadonlyMap<string, SizedInput> = new Map(Object.values(SIZED_GROUPS).flat().map((s) => [s.id, s]));
