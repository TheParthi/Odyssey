import { type PlanNode, describeNode } from '@odyssey/engine-sql';
import { ProvenanceMark } from '@odyssey/ui';
import './PlanView.css';

/**
 * PostgreSQL's own plan, indented by tree depth.
 *
 * Nothing here is computed by Odyssey. Every number is a field the engine put in its
 * `EXPLAIN (ANALYZE, FORMAT JSON)` output, which is why the whole panel carries one `real`
 * marker rather than a tag per row: the provenance of the entire thing is identical.
 */
export function PlanView({
  nodes,
  engine,
  executionMs,
  planningMs,
  why = null,
}: {
  nodes: ReadonlyArray<PlanNode>;
  engine: string;
  executionMs: number | null;
  planningMs: number | null;
  /** The specific reason there is no plan, when the engine knows one. */
  why?: string | null;
}) {
  if (nodes.length === 0 && why !== null) {
    return <p className="plan__none">{why}</p>;
  }
  if (nodes.length === 0) {
    return (
      <p className="plan__none">
        No plan came back for this statement. Odyssey asks for one on every SELECT; where the
        engine does not provide one, this panel stays empty rather than showing a plan that was
        not measured.
      </p>
    );
  }

  return (
    <div className="plan">
      <p className="plan__attribution">
        <ProvenanceMark provenance="real" />
        <span>
          <strong>From the engine:</strong> {engine} reported every number below
          {executionMs === null ? '' : `, and timed its own execution at ${executionMs.toFixed(2)} ms`}
          {planningMs === null ? '' : ` after ${planningMs.toFixed(2)} ms of planning`}.
        </span>
      </p>
      <ol className="plan__list">
        {nodes.map((n, i) => (
          <li className="plan__node" key={i} style={{ ['--depth' as string]: String(n.depth) }}>
            <p className="plan__type u-mono">{describeNode(n)}</p>
            <dl className="plan__fields">
              <div>
                <dt>Actual rows</dt>
                <dd className="u-mono">{n.actualRows.toLocaleString()}</dd>
              </div>
              {n.rowsRemovedByFilter !== null && (
                <div>
                  <dt>Removed by filter</dt>
                  <dd className="u-mono">{n.rowsRemovedByFilter.toLocaleString()}</dd>
                </div>
              )}
              <div>
                <dt>Time to finish</dt>
                <dd className="u-mono">{n.actualTotalMs.toFixed(2)} ms</dd>
              </div>
            </dl>
            {n.filter !== null && <p className="plan__filter u-mono">Filter: {n.filter}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}
