import { describe, expect, it } from 'vitest';
import { ALGORITHMS, LESSONS, type AlgorithmDef } from '@odyssey/engine-dsa/algo';
// `?raw` rather than a JSON import, so the test typechecks with the browser's types.
import sheetRaw from './sources/odyssey-sheet.json?raw';

/**
 * Completeness of the Odyssey Sheet (the frozen A2Z baseline, 495 items: 453 problems and 42
 * learning items). For every position it checks that something is built:
 *
 * - a problem position needs a registered AlgorithmDef carrying one of the position's catalogue
 *   ids that meets the bar: credited, an optimal plus at least one slower approach (so no legacy
 *   item is left un-upgraded), complexity, an oracle and a generator, at least three examples,
 *   and teaching with hints, mistakes and edge cases;
 * - a learning position needs a Lesson carrying one of its catalogue ids.
 *
 * While the sheet is being built the count may only grow (`BUILT_AT_LEAST`). When the sheet is
 * finished, `SHEET_COMPLETE` becomes true and the test then requires 0 missing. Neither number
 * may ever be lowered or switched back.
 */

const SHEET_COMPLETE = true;
const BUILT_AT_LEAST = 495;

interface Item {
  readonly position: number;
  readonly title: string;
  readonly kind: 'problem' | 'learning';
  readonly catalogueIds: ReadonlyArray<string>;
}
const sheet = JSON.parse(sheetRaw) as { items: ReadonlyArray<Item> };
const ITEMS = sheet.items;

const defs = ALGORITHMS as unknown as ReadonlyArray<AlgorithmDef<unknown, unknown>>;

function problemGap(item: Item): string | null {
  const matches = defs.filter((d) => d.catalogueIds.some((c) => item.catalogueIds.includes(c)));
  if (matches.length === 0) return 'not built';
  const why: string[] = [];
  for (const d of matches) {
    const gaps: string[] = [];
    if (!d.source) gaps.push('no credit');
    if (!d.approaches || d.approaches.length === 0) gaps.push('no brute approach (legacy)');
    if (typeof d.oracle !== 'function') gaps.push('no oracle');
    if (typeof d.generate !== 'function') gaps.push('no generator');
    if (d.examples.length < 3) gaps.push('fewer than 3 examples');
    if (d.teaching.hints.length === 0) gaps.push('no hints');
    if (d.teaching.mistakes.length === 0) gaps.push('no mistakes');
    if (d.teaching.edgeCases.length === 0) gaps.push('no edge cases');
    if (!d.complexity.time || !d.complexity.space) gaps.push('no complexity');
    for (const a of d.approaches ?? []) if (!a.complexity.time || !a.complexity.space) gaps.push(`${a.key} has no complexity`);
    if (gaps.length === 0) return null;
    why.push(`${d.id}: ${gaps.join(', ')}`);
  }
  return why.join('; ');
}

function learningGap(item: Item): string | null {
  return LESSONS.some((l) => l.catalogueIds.some((c) => item.catalogueIds.includes(c))) ? null : 'no lesson';
}

const gaps = ITEMS.map((item) => ({ item, gap: item.kind === 'problem' ? problemGap(item) : learningGap(item) }));
const missing = gaps.filter((g) => g.gap !== null);
const built = ITEMS.length - missing.length;

/** Missing positions as ranges, e.g. "1–12, 35, 40–43", for the test title. */
function ranges(ns: ReadonlyArray<number>): string {
  const out: string[] = [];
  for (let k = 0; k < ns.length; ) {
    let e = k;
    while (e + 1 < ns.length && ns[e + 1] === (ns[e] ?? 0) + 1) e++;
    out.push(k === e ? String(ns[k]) : `${String(ns[k])}–${String(ns[e])}`);
    k = e + 1;
  }
  return out.join(', ') || 'none';
}

describe('Odyssey Sheet completeness', () => {
  it('reads the frozen sheet: 495 items, 453 problems, 42 learning items', () => {
    expect(ITEMS.length).toBe(495);
    expect(ITEMS.filter((i) => i.kind === 'problem').length).toBe(453);
    expect(ITEMS.filter((i) => i.kind === 'learning').length).toBe(42);
  });

  it(`built ${String(built)} / ${String(ITEMS.length)} (missing ${String(missing.length)})`, () => {
    expect(built, 'the built count may only grow; raise BUILT_AT_LEAST as positions are built').toBeGreaterThanOrEqual(BUILT_AT_LEAST);
  });

  it(`missing positions: ${ranges(missing.map((g) => g.item.position))}`, () => {
    const report = missing.map((g) => `${String(g.item.position)} ${g.item.title}: ${g.gap ?? ''}`);
    if (SHEET_COMPLETE) expect(report, 'the sheet is marked complete, so nothing may be missing').toEqual([]);
    else expect(Array.isArray(report)).toBe(true);
  });
});
