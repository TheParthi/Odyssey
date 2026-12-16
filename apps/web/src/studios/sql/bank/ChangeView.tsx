import type { ChangeOutcome } from '@odyssey/engine-sql';
import { Grid } from './TraceView.js';

type Cell = string | number | boolean | null;
const key = (r: ReadonlyArray<Cell>) => JSON.stringify(r[0] ?? null);
const same = (a: ReadonlyArray<Cell>, b: ReadonlyArray<Cell>) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What a data-changing statement did, drawn from the two states PostgreSQL returned: the table
 * before the statement and after it, rows matched by their first column (the key). Each row is
 * labelled in words — deleted, updated, inserted or unchanged — so the change never depends on
 * colour alone. Nothing here is computed by the page except that matching.
 */
export function ChangeView({ outcome, expectedAffected }: { outcome: ChangeOutcome; expectedAffected: number | undefined }) {
  const { before, after, affectedRows, returned } = outcome;
  const afterByKey = new Map(after.rows.map((r) => [key(r), r]));
  const beforeByKey = new Map(before.rows.map((r) => [key(r), r]));
  const beforeLabels = before.rows.map((r) => {
    const a = afterByKey.get(key(r));
    return a === undefined ? 'deleted' : same(a, r) ? 'unchanged' : 'updated';
  });
  const afterLabels = after.rows.map((r) => {
    const b = beforeByKey.get(key(r));
    return b === undefined ? 'inserted' : same(b, r) ? 'unchanged' : 'updated';
  });
  const mark = (l: string) => (l === 'deleted' ? 'removed' : l === 'unchanged' ? undefined : 'kept');
  const count = (ls: string[], l: string) => ls.filter((x) => x === l).length;
  return (
    <div className="strace" data-change="">
      <p className="strace__summary" role="status">
        PostgreSQL reports {affectedRows === null ? 'no affected-row count (the statement did not change data)' : `${String(affectedRows)} row${affectedRows === 1 ? '' : 's'} affected`}
        {expectedAffected === undefined ? '' : `; the reference statement affects ${String(expectedAffected)}`}. Comparing the two states: {count(beforeLabels, 'deleted')} deleted,{' '}
        {count(afterLabels, 'updated')} updated, {count(afterLabels, 'inserted')} inserted, {count(afterLabels, 'unchanged')} unchanged.
      </p>
      <div className="strace__tables">
        <Grid label="Before the statement (the starting rows)" columns={before.columns} rows={before.rows} lead={{ title: 'change', cells: beforeLabels }} marks={beforeLabels.map(mark)} />
        <Grid label="After the statement" columns={after.columns} rows={after.rows} lead={{ title: 'change', cells: afterLabels }} marks={afterLabels.map(mark)} />
        {returned.columns.length > 0 && <Grid label="Rows the statement returned (RETURNING)" columns={returned.columns} rows={returned.rows} />}
      </div>
      <p className="sbank-note">
        Both states were read by PostgreSQL from a private copy of this dataset, rebuilt from its seed before and after the statement. The dataset
        shown on the Problem tab was not changed.
      </p>
    </div>
  );
}
