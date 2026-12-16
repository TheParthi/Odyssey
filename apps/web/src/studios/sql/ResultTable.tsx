import type { SqlRelation } from '@odyssey/engine-sql';
import './ResultTable.css';

/**
 * The result grid.
 *
 * It renders at most `CAP` rows and SAYS SO when it stops, rather than silently truncating.
 * `NFR-109` wants virtualisation at 100k rows and this is not that; what it is, is honest
 * about where it stops, which a half-virtualised grid that quietly drops rows would not be.
 */
const CAP = 200;

export function ResultTable({ relation, name = 'Query results' }: { relation: SqlRelation; name?: string }) {
  if (relation.columns.length === 0) {
    return <p className="rtable__none">That statement returned no columns.</p>;
  }
  const shown = relation.rows.slice(0, CAP);
  const hidden = relation.rows.length - shown.length;

  return (
    <div className="rtable">
      <div className="rtable__scroll" tabIndex={0} role="group" aria-label={name}>
        <table className="rtable__table">
          <thead>
            <tr>
              {relation.columns.map((c, i) => (
                <th key={`${c}-${String(i)}`} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, r) => (
              <tr key={r}>
                {row.map((cell, c) => (
                  <td key={c} data-null={cell === null ? 'true' : undefined}>
                    {cell === null ? 'NULL' : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hidden > 0 && (
        <p className="rtable__cap">
          Showing the first {CAP.toLocaleString()} rows. {hidden.toLocaleString()} more came back
          and are not drawn here — the count above is the full result.
        </p>
      )}
      {relation.rows.length === 0 && (
        <p className="rtable__none">
          No rows matched. The columns above are the ones your query asked for, so the query
          itself ran.
        </p>
      )}
    </div>
  );
}
