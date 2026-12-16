// The LLD problem bank: worked object-oriented designs whose reference classes really run.
// See types.ts for the shape and bank.conformance.test.ts for the rules every problem meets.

import { LLD_BATCH_01, LLD_SOURCE_TEXT_01 } from './batch-01/index.js';
import { LLD_BATCH_02, LLD_SOURCE_TEXT_02 } from './batch-02/index.js';
import { LLD_BATCH_03, LLD_SOURCE_TEXT_03 } from './batch-03/index.js';
import { LLD_BATCH_04, LLD_SOURCE_TEXT_04 } from './batch-04/index.js';
import { LLD_BATCH_05, LLD_SOURCE_TEXT_05 } from './batch-05/index.js';
import { LLD_BATCH_06, LLD_SOURCE_TEXT_06 } from './batch-06/index.js';
import type { LldProblem } from './types.js';

export const LLD_BANK: ReadonlyArray<LldProblem<never, never>> = [...LLD_BATCH_01, ...LLD_BATCH_02, ...LLD_BATCH_03, ...LLD_BATCH_04, ...LLD_BATCH_05, ...LLD_BATCH_06];

/** Problem id → the text of the file its reference classes live in. */
export const LLD_SOURCE_TEXT: Readonly<Record<string, string>> = { ...LLD_SOURCE_TEXT_01, ...LLD_SOURCE_TEXT_02, ...LLD_SOURCE_TEXT_03, ...LLD_SOURCE_TEXT_04, ...LLD_SOURCE_TEXT_05, ...LLD_SOURCE_TEXT_06 };

export * from './types.js';
