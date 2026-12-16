import { rowKey, type Comparison, type Relation } from '@odyssey/engine-sql';
import { ResultTable } from '../ResultTable.js';

/**
 * What differs between the learner's result and the expected output, in the learner's terms:
 * columns, missing rows, extra rows, or order. It only explains a verdict `compareRelations` has
 * already reached; it never changes one.
 */

/** Every ordering of 0..n-1. Only used for a handful of columns. */
function orders(n: number): number[][] {
  if (n === 0) return [[]];
  return orders(n - 1).flatMap((o) => Array.from({ length: n }, (_, i) => [...o.slice(0, i), n - 1, ...o.slice(i)]));
}

/** True when the same values would match if the columns were written in another order. */
export function columnsSwapped(actual: Relation, expected: Relation): boolean {
  const n = expected.columns.length;
  if (n < 2 || n > 6 || actual.columns.length !== n || expected.rows.length === 0 || actual.rows.length !== expected.rows.length) return false;
  const want = expected.rows.map(rowKey).sort().join('\u0002');
  if (actual.rows.map(rowKey).sort().join('\u0002') === want) return false;
  return orders(n).some((o) => actual.rows.map((r) => rowKey(o.map((i) => r[i] ?? null))).sort().join('\u0002') === want);
}

/** The first position where two same-sized results hold different rows, or -1. */
export function firstOutOfPlace(actual: Relation, expected: Relation): number {
  const want = expected.rows.map(rowKey);
  return actual.rows.findIndex((r, i) => rowKey(r) !== want[i]);
}

const rowsWord = (n: number): string => `${String(n)} row${n === 1 ? '' : 's'}`;
const names = (r: Relation): string => r.columns.join(', ');

export function Difference({
  actual,
  expected,
  comparison,
  heading = `Expected output (${rowsWord(expected.rows.length)})`,
}: {
  actual: Relation;
  expected: Relation;
  comparison: Comparison;
  heading?: string;
}) {
  const sameShape = actual.columns.length === expected.columns.length;
  const extra = comparison.extra.map((i) => actual.rows[i] ?? []);
  const missing = comparison.missing.map((i) => expected.rows[i] ?? []);
  const misordered = sameShape && extra.length === 0 && missing.length === 0 ? firstOutOfPlace(actual, expected) : -1;
  const swapped = sameShape && columnsSwapped(actual, expected);
  return (
    <div className="sbank-diff" data-diff="">
      {!sameShape && (
        <dl className="sbank-diff__cols">
          <dt>Your columns</dt>
          <dd className="u-mono">{names(actual)}</dd>
          <dt>Expected columns</dt>
          <dd className="u-mono">{names(expected)}</dd>
        </dl>
      )}
      {swapped && (
        <p className="sbank-diff__hint">
          Your columns hold the right values in a different order. Return them as <span className="u-mono">{names(expected)}</span>.
        </p>
      )}
      {missing.length > 0 && (
        <>
          <p className="sbank-label">Missing from your result: {rowsWord(missing.length)}</p>
          <ResultTable relation={{ columns: expected.columns, rows: missing }} name="Missing rows" />
        </>
      )}
      {extra.length > 0 && (
        <>
          <p className="sbank-label">In your result but not expected: {rowsWord(extra.length)}</p>
          <ResultTable relation={{ columns: actual.columns, rows: extra }} name="Unexpected rows" />
        </>
      )}
      {misordered >= 0 && (
        <>
          <p className="sbank-diff__hint">The first row out of place is row {misordered + 1}.</p>
          <p className="sbank-label">Row {misordered + 1} in your result</p>
          <ResultTable relation={{ columns: actual.columns, rows: [actual.rows[misordered] ?? []] }} name="Your row" />
          <p className="sbank-label">Row {misordered + 1} expected</p>
          <ResultTable relation={{ columns: expected.columns, rows: [expected.rows[misordered] ?? []] }} name="Expected row" />
        </>
      )}
      <p className="sbank-label">{heading}</p>
      <ResultTable relation={expected} name="Expected output" />
    </div>
  );
}
