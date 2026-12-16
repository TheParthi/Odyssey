// The System Design problem bank: implementation problems with a reference solution that runs,
// a recorded trace, cases, and the brief's 19 teaching parts. See types.ts for the shape.

import { BATCH_01, SOURCE_TEXT_01 } from './batch-01/index.js';
import { BATCH_02, SOURCE_TEXT_02 } from './batch-02/index.js';
import { BATCH_03, SOURCE_TEXT_03 } from './batch-03/index.js';
import { BATCH_04, SOURCE_TEXT_04 } from './batch-04/index.js';
import { BATCH_05, SOURCE_TEXT_05 } from './batch-05/index.js';
import { BATCH_06, SOURCE_TEXT_06 } from './batch-06/index.js';
import { BATCH_07, SOURCE_TEXT_07 } from './batch-07/index.js';
import { BATCH_08, SOURCE_TEXT_08 } from './batch-08/index.js';
import { BATCH_09, SOURCE_TEXT_09 } from './batch-09/index.js';
import { BATCH_10, SOURCE_TEXT_10 } from './batch-10/index.js';
import { BATCH_11, SOURCE_TEXT_11 } from './batch-11/index.js';
import { BATCH_12, SOURCE_TEXT_12 } from './batch-12/index.js';
import { BATCH_13, SOURCE_TEXT_13 } from './batch-13/index.js';
import type { BankProblem } from './types.js';

export const BANK: ReadonlyArray<BankProblem<never, never>> = [...BATCH_01, ...BATCH_02, ...BATCH_03, ...BATCH_04, ...BATCH_05, ...BATCH_06, ...BATCH_07, ...BATCH_08, ...BATCH_09, ...BATCH_10, ...BATCH_11, ...BATCH_12, ...BATCH_13];

/** Problem id → the text of the file its reference solution lives in. */
export const SOURCE_TEXT: Readonly<Record<string, string>> = { ...SOURCE_TEXT_01, ...SOURCE_TEXT_02, ...SOURCE_TEXT_03, ...SOURCE_TEXT_04, ...SOURCE_TEXT_05, ...SOURCE_TEXT_06, ...SOURCE_TEXT_07, ...SOURCE_TEXT_08, ...SOURCE_TEXT_09, ...SOURCE_TEXT_10, ...SOURCE_TEXT_11, ...SOURCE_TEXT_12, ...SOURCE_TEXT_13 };

export { credit, LIST_PAGES, PRACTICE_LIST, SAME_TITLE } from './credits.js';
export * from './types.js';
export { judgeSolve, sameJson, sameShape, sdContract, type SdCaseResult, type SdCaseStatus, type SdLearnerContract, type SdReport, type SdRunner, type SdRunResult } from './learner.js';
