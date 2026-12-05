// RESTRICTED MODULE — ADR-0008 V2.
//
// Importing this module is a claim that the importing code spoke to a real engine and is
// repeating what it said. `scripts/lint-provenance.mjs` fails the build if any file outside
// `packages/engine-*/` imports it.
import type { Tagged } from '@odyssey/contracts';

/**
 * Assert that a value came from a real engine execution.
 * @param engine engine identity including version, e.g. `pglite@0.6.1`
 */
export function mintReal<T>(value: T, engine: string, executedAt: string): Tagged<T> {
  if (engine.length === 0) {
    throw new Error('mintReal: a real claim must name the engine that witnessed it');
  }
  return { provenance: 'real', value, engine, executedAt };
}
