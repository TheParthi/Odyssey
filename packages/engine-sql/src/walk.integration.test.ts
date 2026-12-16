/**
 * The walk of every SQL solution in the bank, on real PostgreSQL: the last part must be exactly the
 * rows the query itself returns, every part must name lines that exist, and nothing may stay behind.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGLITE_PARSERS, PGliteSqlEngine, type PGliteLike } from './pglite-engine.js';
import { caseDatasetId } from './problems/model.js';
import { SQL_PROBLEMS } from './problems/registry.js';
import type { WalkPart } from './walk.js';

let engine: PGliteSqlEngine;
beforeAll(async () => {
  const db = (await PGlite.create({ parsers: PGLITE_PARSERS })) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, { datasetId: 'staffing-v2', datasetHash: 'sha256-test', contentVersion: 'test' });
}, 120_000);
afterAll(async () => engine.dispose());

const resultOf = (p: WalkPart | undefined) => (p === undefined ? undefined : p.kind === 'trace' ? p.trace.stages.at(-1) : p.result);
const PROBLEMS = SQL_PROBLEMS.filter((p) => p.change === undefined);
const walk = (id: string, sql?: string, nth = 0) => {
  const p = PROBLEMS.find((x) => x.id === id)!;
  return engine.walk({ sql: sql ?? p.reference, datasetId: caseDatasetId(p.id, p.cases[nth]!.id) });
};

describe('every solution in the bank', () => {
  it.each(PROBLEMS.map((p) => [p.id, p] as const))('%s ends in its own answer', async (_id, p) => {
    for (const sql of [p.reference, ...p.alternatives.map((a) => a.sql)])
      for (const c of p.cases) {
        const datasetId = caseDatasetId(p.id, c.id);
        const answer = (await engine.execute({ sql, datasetId })).output.value;
        const parts = await engine.walk({ sql, datasetId });
        const last = resultOf(parts.at(-1));
        expect(last !== undefined && 'columns' in last ? last.rows : null, `${c.id}: ${sql}`).toEqual(answer.rows);
        const lines = sql.split('\n').length;
        for (const part of parts) {
          expect(part.from).toBeGreaterThanOrEqual(1);
          expect(part.to).toBeGreaterThanOrEqual(part.from);
          expect(part.to).toBeLessThanOrEqual(lines);
        }
      }
  });
});

describe('how a query is opened', () => {
  it('opens each helper table of a WITH before the query that reads it', async () => {
    const parts = await walk('top-three-wineries-by-country');
    expect(parts.map((p) => `${p.role}:${p.name}:${p.kind}`)).toEqual(['helper:totals:trace', 'helper:ranked:trace', 'helper:ranked:window', 'answer:answer:trace']);
  });

  it('reads a window function in its own order, one partition after another', async () => {
    const w = (await walk('top-three-wineries-by-country')).find((p) => p.kind === 'window');
    const first = w?.kind === 'window' ? w.windows[0] : undefined;
    expect(first?.call).toBe('row_number()');
    expect(first?.partition).toEqual(['country']);
    const places = first?.result.rows.map((r) => Number(r.at(-1))) ?? [];
    first?.group.forEach((g, i) => expect(places[i]).toBe(g === first.group[i - 1] ? places[i - 1]! + 1 : 1));
  });

  it('follows a recursive helper round by round', async () => {
    const r = (await walk('missing-subtask-runs')).find((p) => p.kind === 'rounds');
    expect(r?.kind === 'rounds' ? r.rounds.length : 0).toBeGreaterThan(1);
    expect(r?.kind === 'rounds' ? r.rounds.flatMap((x) => x.rows).length : 0).toBe(r?.kind === 'rounds' ? r.result.rows.length : -1);
  });

  it('leaves no table behind', async () => {
    await walk('org-hierarchy-budgets');
    const p = PROBLEMS.find((x) => x.id === 'org-hierarchy-budgets')!;
    const left = await engine.execute({ sql: "select count(*) as n from pg_class where relpersistence = 't' and relkind = 'r'", datasetId: caseDatasetId(p.id, p.cases[0]!.id) });
    expect(Number(left.output.value.rows[0]?.[0])).toBe(0);
  });
});
