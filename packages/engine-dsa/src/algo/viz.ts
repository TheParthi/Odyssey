import type { Viz } from './types.js';

/** Builders, so each algorithm states only what differs from an empty picture. */

export function arrayViz(
  values: ReadonlyArray<number>,
  more: Partial<Omit<Extract<Viz, { kind: 'array' }>, 'kind' | 'values'>> = {},
): Viz {
  return {
    kind: 'array',
    values: [...values],
    marks: more.marks ?? {},
    highlight: more.highlight ?? [],
    range: more.range ?? null,
    best: more.best ?? null,
    settled: more.settled ?? [],
  };
}

export function gridViz(
  cells: ReadonlyArray<ReadonlyArray<string>>,
  more: Partial<Omit<Extract<Viz, { kind: 'grid' }>, 'kind' | 'cells'>> = {},
): Viz {
  return {
    kind: 'grid',
    rowLabels: more.rowLabels ?? cells.map((_, i) => String(i)),
    colLabels: more.colLabels ?? (cells[0] ?? []).map((_, j) => String(j)),
    cells: cells.map((r) => [...r]),
    tones: more.tones ?? cells.map((r) => r.map(() => 'plain' as const)),
    current: more.current ?? null,
    deps: more.deps ?? [],
    depsLabel: more.depsLabel ?? 'read to compute it',
  };
}
