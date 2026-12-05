import { describe, expect, it } from 'vitest';
import { describeNode, parsePlan, planDigest } from './plan.js';

// This fixture is the VERBATIM shape PostgreSQL 19.0 returned for
// `explain (analyze, format json) select * from t where v > 1900` during the D-1 smoke test.
const REAL_PLAN = [
  {
    Plan: {
      'Node Type': 'Aggregate',
      'Actual Rows': 1,
      'Actual Total Time': 0.31,
      Plans: [
        {
          'Node Type': 'Seq Scan',
          'Relation Name': 't',
          'Actual Rows': 50,
          'Actual Total Time': 0.174,
          'Rows Removed by Filter': 950,
          Filter: '(v > 1900)',
        },
      ],
    },
    'Planning Time': 0.12,
    'Execution Time': 0.41,
  },
];

describe('parsePlan', () => {
  it('flattens the tree with depth and keeps the engine’s own numbers', () => {
    const { nodes, executionMs, planningMs } = parsePlan(REAL_PLAN);
    expect(nodes.map((n) => [n.nodeType, n.actualRows, n.depth])).toEqual([
      ['Aggregate', 1, 0],
      ['Seq Scan', 50, 1],
    ]);
    expect(nodes[1]?.rowsRemovedByFilter).toBe(950);
    expect(nodes[1]?.filter).toBe('(v > 1900)');
    expect(executionMs).toBe(0.41);
    expect(planningMs).toBe(0.12);
  });

  it('returns nothing rather than guessing when the shape is unrecognised', () => {
    expect(parsePlan(null).nodes).toEqual([]);
    expect(parsePlan('not a plan').nodes).toEqual([]);
    expect(parsePlan([{}]).nodes).toEqual([]);
  });

  it('skips a node with no Actual Rows instead of defaulting it to zero', () => {
    const { nodes } = parsePlan([{ Plan: { 'Node Type': 'Result' } }]);
    expect(nodes).toEqual([]);
  });
});

describe('planDigest / describeNode', () => {
  it('digests node types with their actual rows', () => {
    expect(planDigest(parsePlan(REAL_PLAN).nodes)).toBe('Aggregate:1|Seq Scan:50');
  });
  it('names the relation when there is one', () => {
    const [agg, scan] = parsePlan(REAL_PLAN).nodes;
    expect(describeNode(agg!)).toBe('Aggregate');
    expect(describeNode(scan!)).toBe('Seq Scan on t');
  });
});
