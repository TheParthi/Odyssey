import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { PGliteSqlEngine, SqlFault, type PGliteLike } from './pglite-engine.js';
import { fromWireError, toWireError } from './protocol.js';

/** Whose words a fault carries: only PostgreSQL's own errors may be presented as PostgreSQL's. */
describe('SqlFault.fromDatabase', () => {
  it('is true for a PostgreSQL error, also after crossing the worker, and false for Odyssey’s refusals', async () => {
    const db = (await PGlite.create()) as unknown as PGliteLike;
    const engine = new PGliteSqlEngine(db, { datasetId: 'staffing-v2', datasetHash: 'h', contentVersion: 'c' });
    const fault = async (sql: string) => (await engine.execute({ sql, datasetId: 'staffing-v2' }).then(() => null, (e: unknown) => e)) as SqlFault;

    expect((await fault('selec 1')).fromDatabase).toBe(true);
    expect((await fault('-- only a comment')).fromDatabase).toBe(false);
    expect((await fault('delete from employees')).fromDatabase).toBe(false);

    const own = await db.query('selec 1').then(() => null, (e: unknown) => e);
    expect(toWireError(own).code).toBe('42601');
    expect((fromWireError(toWireError(own)) as unknown as { code: string }).code).toBe('42601');
    await engine.dispose();
  }, 120_000);
});
