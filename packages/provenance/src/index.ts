// @odyssey/provenance — the runtime half of ADR-0008.
//
// `mintReal` is NOT exported here. It lives in ./mint and the import lint (V2) allows that
// module to be imported only from `packages/engine-*`. Everything else in the application can
// construct `derived`, `modelled` and `curated` values but cannot assert "the engine did this".

export { derived, modelled, curated, label, isReal, unwrapLabelled } from './construct.js';
export type { LabelledValue } from './construct.js';
export { reconcile } from './reconcile.js';
export type { ReconcileInput, ReconcileOutcome } from './reconcile.js';
