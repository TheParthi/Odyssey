/**
 * REAL ENGINE INTEGRATION TESTS for every SQL problem (SQL brief §13).
 *
 * A real PGlite — real PostgreSQL — runs every claim a problem page makes:
 *
 * - the schema and every case seed load, and the engine counts the documented rows;
 * - the reference query returns exactly the written-down expected output on every case;
 * - every "equivalent" alternative agrees on every case, and every "differs" alternative
 *   differs on exactly the cases it names and agrees on the rest;
 * - every debugging query fails with the PostgreSQL message it quotes, or — for a silent logic
 *   bug — runs and differs on exactly the cases it names;
 * - every experiment's two runs differ, or agree, as the experiment says;
 * - the logical trace of the reference ends in the engine's own result, and its stages are
 *   consistent with each other (rows kept by WHERE are the rows grouped or projected, groups
 *   kept by HAVING are the rows returned);
 * - and the content is complete: every meaningful line explained in all six parts, an empty-
 *   result case, hints, mistakes, edge cases.
 *
 * When an expected output is wrong, the failure prints what PostgreSQL actually returned.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PGLITE_PARSERS, PGliteSqlEngine, SqlFault, type PGliteLike } from '../pglite-engine.js';
import type { LogicalTrace } from '../logical-trace.js';
import { caseDatasetId, compareRelations, labDatasetId, workDatasetId, type Relation, type SqlProblemDef } from './model.js';
import { SQL_PROBLEMS } from './registry.js';

let engine: PGliteSqlEngine;

beforeAll(async () => {
  const db = (await PGlite.create({ parsers: PGLITE_PARSERS })) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, { datasetId: 'staffing-v2', datasetHash: 'sha256-test', contentVersion: 'test' });
}, 120_000);

afterAll(async () => {
  await engine.dispose();
});

async function run(p: SqlProblemDef, caseId: string, sql: string): Promise<Relation> {
  const r = await engine.execute({ sql, datasetId: caseDatasetId(p.id, caseId) });
  return r.output.value;
}

/**
 * What a statement produces on a case: the rows a query returns, or — for a data-changing
 * problem — the state the statement leaves behind on a private copy of the case.
 */
async function outcome(p: SqlProblemDef, caseId: string, sql: string): Promise<Relation> {
  if (p.change === undefined) return run(p, caseId, sql);
  const r = await engine.checkChange({ sql, datasetId: workDatasetId(p.id, caseId), stateQuery: p.change.stateQuery });
  return r.after;
}

const SYNTAX_ONLY = /^[\s)(;,]*$/;

describe.each(SQL_PROBLEMS.map((p) => [p.id, p] as const))('%s', (_id, p) => {
  it('loads every case and counts the documented rows', async () => {
    for (const c of p.cases) await engine.prepare({ sql: 'select 1', datasetId: caseDatasetId(p.id, c.id) });
    const mine = engine.integrity.filter((i) => i.table.startsWith(`p_${p.id.replace(/-/g, '_')}_`));
    expect(mine.length).toBe(p.cases.length * p.tables.length);
    for (const i of mine) expect(i.agrees, i.table).toBe(true);
  });

  it('returns exactly the expected output on every case', async () => {
    for (const c of p.cases) {
      const actual = await outcome(p, c.id, p.reference);
      const expected = p.expected[c.id];
      expect(expected, `no expected output for case ${c.id}`).toBeDefined();
      if (expected === undefined) continue;
      expect({ columns: actual.columns, rows: actual.rows }, `case ${c.id} — PostgreSQL returned this`).toEqual({
        columns: [...expected.columns],
        rows: expected.rows.map((r) => [...r]),
      });
      expect(compareRelations(actual, expected, p.orderMatters).matches).toBe(true);
    }
  });

  it('for a data-changing problem: counts affected rows, never touches the case, resets after a failure', async () => {
    const change = p.change;
    if (change === undefined) return;
    for (const c of p.cases) {
      const w = workDatasetId(p.id, c.id);
      const r = await engine.checkChange({ sql: p.reference, datasetId: w, stateQuery: change.stateQuery });
      expect(r.affectedRows, `case ${c.id}`).toBe(change.affected[c.id]);
      // The read-only case the page shows still holds its seed.
      expect((await run(p, c.id, change.stateQuery)).rows).toEqual(r.before.rows);
      // A statement that fails leaves nothing behind: the next check starts from the seed.
      await expect(engine.checkChange({ sql: 'insert into no_such_table values (1)', datasetId: w, stateQuery: change.stateQuery })).rejects.toBeInstanceOf(SqlFault);
      const again = await engine.checkChange({ sql: p.reference, datasetId: w, stateQuery: change.stateQuery });
      expect(again.before.rows).toEqual(r.before.rows);
      expect(again.after.rows).toEqual(r.after.rows);
    }
  });

  it('has a case whose correct answer is empty, and one or more that is not', () => {
    const sizes = p.cases.map((c) => p.expected[c.id]?.rows.length ?? -1);
    if (p.singleRow === true) {
      // An aggregate without GROUP BY: always one row, and one case with nothing to aggregate.
      expect(sizes.every((n) => n === 1)).toBe(true);
      expect(p.cases.some((c) => p.expected[c.id]?.rows[0]?.includes(null) === true)).toBe(true);
    } else if (p.fixedRows !== undefined) {
      // One row per named category: always that many rows, even when every table is empty.
      expect(sizes.every((n) => n === p.fixedRows)).toBe(true);
      expect(p.cases.some((c) => Object.values(c.rows).every((rows) => rows.length === 0))).toBe(true);
    } else expect(sizes).toContain(0);
    expect(sizes.some((n) => n > 0)).toBe(true);
    expect(p.cases.length).toBeGreaterThanOrEqual(3);
  });

  it.each(p.alternatives.map((a) => [a.name, a] as const))('alternative: %s', async (_n, a) => {
    for (const c of p.cases) {
      const same = compareRelations(await outcome(p, c.id, a.sql), p.expected[c.id]!, p.orderMatters).matches;
      const shouldDiffer = a.verdict === 'differs' && (a.differsOn ?? []).includes(c.id);
      expect(same, `case ${c.id}`).toBe(!shouldDiffer);
    }
    if (a.verdict === 'differs') expect((a.differsOn ?? []).length).toBeGreaterThan(0);
  });

  it.each(p.debugging.map((d) => [d.name, d] as const))('debugging: %s', async (_n, d) => {
    if (d.errorPattern !== null) {
      const first = p.cases[0]!;
      let fault: unknown = null;
      try {
        await outcome(p, first.id, d.sql);
      } catch (err) {
        fault = err;
      }
      expect(fault).toBeInstanceOf(SqlFault);
      expect((fault as SqlFault).message).toMatch(new RegExp(d.errorPattern));
      return;
    }
    for (const c of p.cases) {
      const same = compareRelations(await outcome(p, c.id, d.sql), p.expected[c.id]!, p.orderMatters).matches;
      expect(same, `case ${c.id}`).toBe(!(d.differsOn ?? []).includes(c.id));
    }
  });

  it.each(p.experiments.map((e) => [e.name, e] as const))('experiment: %s', async (_n, e) => {
    const before = await run(p, e.caseId, e.before);
    let after: Relation;
    if (e.dataChange !== undefined) {
      expect(e.caseId).toBe(p.cases[0]!.id);
      const lab = labDatasetId(p.id);
      await engine.resetDataset(lab);
      for (const stmt of e.dataChange) await engine.execute({ sql: stmt, datasetId: lab });
      after = (await engine.execute({ sql: e.after, datasetId: lab })).output.value;
      await engine.resetDataset(lab);
    } else {
      after = await run(p, e.caseId, e.after);
    }
    const same =
      before.columns.length === after.columns.length && compareRelations(after, before, true).matches;
    expect(same).toBe(!e.changesResult);
  });

  it('draws a logical trace that ends in the engine’s own result, on every case', async () => {
    // A data-changing problem is drawn as the state before and after (see the change tests).
    if (p.change !== undefined) return;
    for (const c of p.cases) {
      const datasetId = caseDatasetId(p.id, c.id);
      const t: LogicalTrace = await engine.trace({ sql: p.reference, datasetId });
      if (p.traceRefused !== undefined) {
        // An honest refusal: the trace must refuse, and for the reason the definition states.
        expect(t.ok, `case ${c.id}: the trace drew this reference, so traceRefused must be removed`).toBe(false);
        if (!t.ok) expect(t.reason.startsWith(p.traceRefused), t.reason).toBe(true);
        continue;
      }
      expect(t.ok, t.ok ? '' : t.reason).toBe(true);
      if (!t.ok) continue;
      const actual = await run(p, c.id, p.reference);
      const result = t.stages.at(-1);
      expect(result?.kind).toBe('result');
      if (result?.kind !== 'result') continue;
      expect(result.rows).toEqual(actual.rows);
      // The tables the trace drew are the case's tables, row for row.
      for (const table of t.tables) expect(table.rows.length).toBe((c.rows[table.name] ?? []).length);
      // Rows WHERE kept are exactly the rows that reached grouping or projection.
      const where = t.stages.find((s) => s.kind === 'where');
      const kept = where?.kind === 'where' ? where.rows.filter((r) => r.verdict === true).length : null;
      const group = t.stages.find((s) => s.kind === 'group');
      if (group?.kind === 'group') {
        const members = group.groups.reduce((n, g) => n + g.members.length, 0);
        if (kept !== null && group.keys.length > 0) expect(members).toBe(kept);
        const survivors = group.groups.filter((g) => g.kept === true).length;
        if (!t.stages.some((s) => s.kind === 'distinct' || s.kind === 'limit')) expect(survivors).toBe(actual.rows.length);
      }
      const project = t.stages.find((s) => s.kind === 'select');
      if (project?.kind === 'select' && kept !== null) expect(project.rows.length).toBe(kept);
    }
  });

  it('explains every meaningful line of the reference, in all six parts', () => {
    const lines = p.reference.split('\n');
    const covered = new Set(p.notes.map((n) => n.line));
    lines.forEach((text, i) => {
      if (!SYNTAX_ONLY.test(text)) expect(covered.has(i + 1), `line ${String(i + 1)}: ${text}`).toBe(true);
    });
    for (const n of p.notes) {
      expect(n.line).toBeGreaterThanOrEqual(1);
      expect(n.line).toBeLessThanOrEqual(lines.length);
      for (const part of [n.what, n.why, n.how, n.alternatives, n.tradeoff, n.when]) expect(part.length, `line ${String(n.line)}: "${part}"`).toBeGreaterThan(25);
    }
  });

  it('carries complete teaching content', () => {
    const t = p.teaching;
    for (const s of [t.scenario, t.statement, t.objective, t.intuition, t.processing, t.complexity, t.practice]) expect(s.length).toBeGreaterThan(40);
    expect(t.construction.length).toBeGreaterThanOrEqual(3);
    expect(t.mistakes.length).toBeGreaterThanOrEqual(2);
    expect(t.hints.length).toBeGreaterThanOrEqual(2);
    expect(t.edgeCases.length).toBeGreaterThanOrEqual(2);
    expect(p.alternatives.length).toBeGreaterThanOrEqual(1);
    expect(p.debugging.length).toBeGreaterThanOrEqual(2);
    expect(p.experiments.length).toBeGreaterThanOrEqual(2);
    for (const c of p.cases) expect(c.why.length).toBeGreaterThan(30);
  });
});

describe('the registry', () => {
  it('gives every problem a unique id and every case a unique id within it', () => {
    expect(new Set(SQL_PROBLEMS.map((p) => p.id)).size).toBe(SQL_PROBLEMS.length);
    for (const p of SQL_PROBLEMS) expect(new Set(p.cases.map((c) => c.id)).size).toBe(p.cases.length);
  });

  it('keeps the lab writable and every case read-only', async () => {
    const p = SQL_PROBLEMS[0]!;
    const t = p.tables[0]!;
    await expect(engine.execute({ sql: `delete from ${t.name}`, datasetId: caseDatasetId(p.id, p.cases[0]!.id) })).rejects.toThrow(/read statements only/);
    const lab = labDatasetId(p.id);
    await engine.resetDataset(lab);
    const r = await engine.execute({ sql: `delete from ${t.name}`, datasetId: lab });
    expect(r.metrics.affectedRows).toBe((p.cases[0]!.rows[t.name] ?? []).length);
    expect(r.envelope.datasetHash).toMatch(/modified-since-seed$/);
    await engine.resetDataset(lab);
    const back = await engine.execute({ sql: `select count(*)::int as n from ${t.name}`, datasetId: lab });
    expect(back.output.value.rows[0]?.[0]).toBe((p.cases[0]!.rows[t.name] ?? []).length);
    expect(back.envelope.datasetHash).not.toMatch(/modified/);
  });

  it('refuses a lab statement that names another schema', async () => {
    const p = SQL_PROBLEMS[0]!;
    await expect(engine.execute({ sql: 'select * from public.employees', datasetId: labDatasetId(p.id) })).rejects.toThrow(/names a schema/);
  });

  it('checks a data-changing statement only on a working copy, and refuses other schemas there', async () => {
    const p = SQL_PROBLEMS.find((x) => x.change !== undefined)!;
    const stateQuery = p.change!.stateQuery;
    await expect(engine.checkChange({ sql: 'delete from x', datasetId: caseDatasetId(p.id, p.cases[0]!.id), stateQuery })).rejects.toThrow(/not a data-changing problem/);
    await expect(engine.checkChange({ sql: 'delete from public.employees', datasetId: workDatasetId(p.id, p.cases[0]!.id), stateQuery })).rejects.toThrow(/names a schema/);
  });

  it('keeps two working copies apart', async () => {
    const p = SQL_PROBLEMS.find((x) => x.change !== undefined && x.cases.length >= 2)!;
    const [a, b] = p.cases;
    const table = p.tables[0]!.name;
    const r = await engine.checkChange({ sql: `delete from ${table}`, datasetId: workDatasetId(p.id, a!.id), stateQuery: p.change!.stateQuery });
    expect(r.after.rows).toHaveLength(0);
    const other = await engine.checkChange({ sql: 'select 1', datasetId: workDatasetId(p.id, b!.id), stateQuery: p.change!.stateQuery });
    expect(other.after.rows).toEqual(other.before.rows);
  });

  it('cannot see the lesson tables from a problem', async () => {
    const p = SQL_PROBLEMS[0]!;
    await expect(engine.execute({ sql: 'select count(*) from budgets', datasetId: caseDatasetId(p.id, p.cases[0]!.id) })).rejects.toThrow(/does not exist/);
  });
});
