import { MUTANTS_G1 } from './g1-dp-recursion-bits.js';
import { MUTANTS_G2 } from './g2-math-string-trie.js';
import { MUTANTS_G3 } from './g3-tree-list-dsu.js';
import { MUTANTS_G4 } from './g4-array-twopointer-rangetree.js';
import { MUTANTS_G5 } from './g5-hashing-searchsort-heap.js';
import { MUTANTS_G6 } from './g6-graph-greedy-stackqueue.js';
import type { Mutant } from './types.js';

/** Every planted-bug file, by group. */
export const MUTANT_GROUPS: Readonly<Record<string, ReadonlyArray<Mutant>>> = {
  g1: MUTANTS_G1,
  g2: MUTANTS_G2,
  g3: MUTANTS_G3,
  g4: MUTANTS_G4,
  g5: MUTANTS_G5,
  g6: MUTANTS_G6,
};
