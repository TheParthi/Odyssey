import type { Tagged } from '@odyssey/contracts';
import { derived } from './construct.js';

/**
 * S4's refusal rule, promoted from research prototype to product contract (ADR-0008 §5).
 *
 * A pipeline stage whose row count we did not measure may be SHOWN only if the engine's plan
 * contains a node whose actual row count equals the stage count. If no node matches, the stage
 * is REFUSED — the product says it cannot show the step and why.
 *
 * S4 measured this over the 25 stages of the v0.1 corpus: 22 SHOW, 3 REFUSE.
 */
export interface ReconcileInput {
  readonly stageLabel: string;
  readonly stageRows: number;
  /** Plan nodes with the engine's own actual row counts. */
  readonly planNodes: ReadonlyArray<{ readonly nodeType: string; readonly actualRows: number }>;
}

export type ReconcileOutcome =
  | { readonly decision: 'show'; readonly rows: Tagged<number> }
  | { readonly decision: 'refuse'; readonly reason: string };

export function reconcile(input: ReconcileInput): ReconcileOutcome {
  const match = input.planNodes.find((n) => n.actualRows === input.stageRows);
  if (match !== undefined) {
    return {
      decision: 'show',
      rows: derived(
        input.stageRows,
        `the ${input.stageLabel} stage of your query`,
        `${match.nodeType}: ${match.actualRows}`,
      ),
    };
  }
  return {
    decision: 'refuse',
    reason:
      `No plan node produced ${input.stageRows.toLocaleString()} rows, so the ` +
      `${input.stageLabel} stage never existed as a separate step. The engine took a different route.`,
  };
}
