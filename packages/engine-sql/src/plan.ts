/**
 * PostgreSQL's own account of what it did, flattened.
 *
 * Everything taken from here is `real`: these are the engine's measurements, not ours. What we
 * do with them — matching a stage count against them — is what makes a stage `derived`.
 */
export interface PlanNode {
  readonly nodeType: string;
  readonly relation: string | null;
  readonly actualRows: number;
  readonly actualTotalMs: number;
  readonly rowsRemovedByFilter: number | null;
  readonly filter: string | null;
  readonly depth: number;
}

interface RawPlan {
  readonly [key: string]: unknown;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string | null => (typeof v === 'string' ? v : null);

function walk(raw: RawPlan, depth: number, out: PlanNode[]): void {
  const actualRows = num(raw['Actual Rows']);
  const nodeType = str(raw['Node Type']);
  if (nodeType !== null && actualRows !== null) {
    out.push({
      nodeType,
      relation: str(raw['Relation Name']),
      actualRows,
      actualTotalMs: num(raw['Actual Total Time']) ?? 0,
      rowsRemovedByFilter: num(raw['Rows Removed by Filter']),
      filter: str(raw['Filter']),
      depth,
    });
  }
  const children = raw['Plans'];
  if (Array.isArray(children)) {
    for (const child of children) {
      if (typeof child === 'object' && child !== null) walk(child as RawPlan, depth + 1, out);
    }
  }
}

/** `EXPLAIN (ANALYZE, FORMAT JSON)` returns `[{ Plan: {...}, "Execution Time": n }]`. */
export function parsePlan(queryPlan: unknown): {
  readonly nodes: ReadonlyArray<PlanNode>;
  readonly executionMs: number | null;
  readonly planningMs: number | null;
} {
  const root = Array.isArray(queryPlan) ? queryPlan[0] : queryPlan;
  if (typeof root !== 'object' || root === null) {
    return { nodes: [], executionMs: null, planningMs: null };
  }
  const r = root as RawPlan;
  const plan = r['Plan'];
  const nodes: PlanNode[] = [];
  if (typeof plan === 'object' && plan !== null) walk(plan as RawPlan, 0, nodes);
  return {
    nodes,
    executionMs: num(r['Execution Time']),
    planningMs: num(r['Planning Time']),
  };
}

/** A short, stable digest of the plan shape, for the reproducibility envelope (ADR-0012). */
export function planDigest(nodes: ReadonlyArray<PlanNode>): string {
  return nodes.map((n) => `${n.nodeType}:${String(n.actualRows)}`).join('|');
}

/** Learner-facing description of a node, used in the timeline and the plan view. */
export function describeNode(n: PlanNode): string {
  return n.relation === null ? n.nodeType : `${n.nodeType} on ${n.relation}`;
}
