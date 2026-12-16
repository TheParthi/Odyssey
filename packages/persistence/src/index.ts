// @odyssey/persistence — ADR-0009.
//
// S7 measured browser eviction removing IndexedDB and localStorage TOGETHER, and measured
// navigator.storage.estimate() under-reporting by roughly 400x. Two consequences are built in
// here: the product distinguishes "you have never been here" from "your work was here and is
// gone", and no decision anywhere depends on estimate().
export * from './store.js';
export * from './loss.js';
export * from './export.js';
export * from './local.js';
