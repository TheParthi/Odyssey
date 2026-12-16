// @odyssey/engine-sql — the SQL side of the adapter boundary.
//
// The engine is PGlite 0.6.1 (Apache-2.0), a real PostgreSQL 19.0 compiled to WebAssembly.
// Owner decision D-1 settled this; ADR-0007 records it.
//
// This package contains: the engine contract's SQL instantiation, the deterministic dataset,
// the clause scanner and plan parser that feed stage reconciliation, the PGlite adapter, and
// the slot that holds at most one engine and reports honest states while there is none.
//
// What it still does not contain is a stand-in that returns rows. There is no mock result
// anywhere: when the engine is absent the product says so.

export * from './program.js';
export * from './slot.js';
export * from './decompose.js';
export * from './plan.js';
export * from './dataset.js';
export * from './library.js';
export * from './scratch.js';
export * from './pglite-engine.js';
export * from './assets.js';
export * from './protocol.js';
export * from './fetch-progress.js';
export * from './connection.js';
export * from './verify.js';
export * from './logical-trace.js';
export { walkQuery, type WalkAccess, type WalkPart, type WalkRelation, type WalkWindow } from './walk.js';
export * from './problems/model.js';
export * from './problems/datasets.js';
export * from './problems/registry.js';
