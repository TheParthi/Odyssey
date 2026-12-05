// @odyssey/contracts — the platform vocabulary. Types only; zero runtime dependencies.
//
// Promoted from research prototype `s18/contracts.ts`, which was conformance-tested 18/18
// against a deliberately alien stack-machine engine that has neither rows nor a query plan.
// That result is why these shapes are specified BEFORE the SQL engine is chosen: a SQL engine
// is one implementation of an already-validated contract, not a change to its shape.
//
// Governed by ADR-0004 (vocabulary), ADR-0006 (architecture), ADR-0008 (provenance).

export type { Provenance, Tagged } from './provenance.js';
export * from './engine.js';
export * from './studio.js';
export * from './curriculum.js';
