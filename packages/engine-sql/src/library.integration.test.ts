/**
 * REAL ENGINE INTEGRATION TESTS for the auxiliary dataset.
 *
 * Same discipline as `pglite-engine.integration.test.ts`: a real PGlite instance, real
 * PostgreSQL, real seeding. The claims under test are the ones that would be easy to get
 * wrong and impossible to notice — that the auxiliary dataset seeds the row counts it
 * documents, that it does not disturb the primary dataset, that an unqualified table name
 * does not leak across the two, and that a result carries the id of the dataset it really
 * came from rather than the engine's primary one.
 */
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  BOOK_ROWS,
  EMPLOYEE_ROWS,
  LIBRARY_DATASET_ID,
  LIBRARY_SEED_VERSION,
  LOAN_ROWS,
  MEMBER_ROWS,
  OUTSTANDING_LOANS,
  PGliteSqlEngine,
  SqlFault,
  type PGliteLike,
} from './index.js';

const MAIN = (sql: string) => ({ sql, datasetId: 'staffing-v2' });
const LIB = (sql: string) => ({ sql, datasetId: LIBRARY_DATASET_ID });

let engine: PGliteSqlEngine;

beforeAll(async () => {
  const db = (await PGlite.create()) as unknown as PGliteLike;
  engine = new PGliteSqlEngine(db, {
    datasetId: 'staffing-v2',
    datasetHash: 'sha256-test',
    contentVersion: 'test',
  });
  await engine.prepare(MAIN('select 1'));
  await engine.prepare(LIB('select 1'));
}, 120_000);

afterAll(async () => {
  if (!engine.disposed) await engine.dispose();
});

describe('seeding the library dataset beside the primary one', () => {
  it('counts the rows it documents, and reports the primary dataset too', () => {
    expect(engine.integrity).toEqual([
      expect.objectContaining({ table: 'employees', agrees: true }),
      expect.objectContaining({ table: 'departments', agrees: true }),
      expect.objectContaining({ table: 'budgets', agrees: true }),
      { table: 'library.books', documented: BOOK_ROWS, counted: BOOK_ROWS, agrees: true },
      { table: 'library.members', documented: MEMBER_ROWS, counted: MEMBER_ROWS, agrees: true },
      { table: 'library.loans', documented: LOAN_ROWS, counted: LOAN_ROWS, agrees: true },
    ]);
  });

  it('leaves the primary dataset exactly as it was', async () => {
    const r = await engine.execute(MAIN('select count(*) as n from employees'));
    expect(r.output.value.rows[0]?.[0]).toBe(EMPLOYEE_ROWS);
  });

  it('holds the documented number of outstanding loans, so an answer key can mean something', async () => {
    const r = await engine.execute(
      LIB('select count(*) as n from loans where returned_on is null'),
    );
    expect(r.output.value.rows[0]?.[0]).toBe(OUTSTANDING_LOANS);
  });

  it('resolves an unqualified name to the dataset that was asked for', async () => {
    const r = await engine.execute(LIB('select count(*) as n from books'));
    expect(r.output.value.rows[0]?.[0]).toBe(BOOK_ROWS);
  });

  it('does not leave the library schema on the search path afterwards', async () => {
    await engine.execute(LIB('select 1'));
    await expect(engine.execute(MAIN('select count(*) from books'))).rejects.toBeInstanceOf(
      SqlFault,
    );
  });

  it('stamps the envelope with the dataset the query really ran against', async () => {
    const r = await engine.execute(LIB('select id from books order by id limit 1'));
    expect(r.envelope.datasetId).toBe(LIBRARY_DATASET_ID);
    expect(r.envelope.datasetHash).toBe(`${LIBRARY_DATASET_ID}+${LIBRARY_SEED_VERSION}`);
  });

  it('still refuses a write, on the auxiliary dataset as on the primary', async () => {
    await expect(engine.execute(LIB("insert into books values (0,'x','y',2000,1)"))).rejects.toThrow(
      /read statements only/,
    );
  });

  it('still measures stages and produces a real plan on the auxiliary dataset', async () => {
    const r = await engine.execute(
      LIB('select member_id, count(*) as n from loans group by member_id order by n desc limit 5'),
    );
    expect(r.planNodes.length).toBeGreaterThan(0);
    expect(r.output.provenance).toBe('real');
    expect(r.output.value.rows).toHaveLength(5);
  });
});
