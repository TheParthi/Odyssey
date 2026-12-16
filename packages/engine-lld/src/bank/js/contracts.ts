import type { LldContract } from '../../contract.js';
import { CONTRACTS_B1 } from './contracts-b1.js';
import { CONTRACTS_B2 } from './contracts-b2.js';
import { CONTRACTS_B3 } from './contracts-b3.js';
import { CONTRACTS_B4 } from './contracts-b4.js';
import { CONTRACTS_B5 } from './contracts-b5.js';
import { CONTRACTS_B6 } from './contracts-b6.js';

/** Problem id → what the learner's program must provide (L-1). */
export const LLD_CONTRACTS: Readonly<Record<string, LldContract>> = { ...CONTRACTS_B1, ...CONTRACTS_B2, ...CONTRACTS_B3, ...CONTRACTS_B4, ...CONTRACTS_B5, ...CONTRACTS_B6 };
