import type { LldChange } from '../../../change.js';
import { CHANGES_B1 } from './changes-b1.js';
import { CHANGES_B2 } from './changes-b2.js';
import { CHANGES_B3 } from './changes-b3.js';
import { CHANGES_B4 } from './changes-b4.js';
import { CHANGES_B5 } from './changes-b5.js';
import { CHANGES_B6 } from './changes-b6.js';

/** Problem id → its runnable requirement change (L-6). */
export const LLD_CHANGES: Readonly<Record<string, LldChange>> = { ...CHANGES_B1, ...CHANGES_B2, ...CHANGES_B3, ...CHANGES_B4, ...CHANGES_B5, ...CHANGES_B6 };
