import { Button } from '@odyssey/ui';
import { useState } from 'react';
import { ExecutionSpine, type SpineStage } from './ExecutionSpine.js';

/**
 * Steps through the stages the engine recorded for one query, one at a time. Every stage is
 * the engine's own (`spineOf(execution)`); a stage the engine did not take is shown as not
 * shown, never filled in. Nothing is interpolated between stages.
 */
export function SpinePlayer({ stages, caption }: { stages: ReadonlyArray<SpineStage>; caption: string }) {
  const [at, setAt] = useState(0);
  const last = Math.max(0, stages.length - 1);
  const stage = stages[at];
  if (stages.length === 0) return <p className="u-measure">The engine recorded no stages for this query.</p>;
  return (
    <div className="spinep">
      <ExecutionSpine stages={stages} caption={caption} current={at} />
      <div className="spinep__controls" role="group" aria-label="Stage controls">
        <Button variant="quiet" onClick={() => setAt(0)} disabled={at === 0}>
          First stage
        </Button>
        <Button variant="quiet" onClick={() => setAt((n) => Math.max(0, n - 1))} disabled={at === 0}>
          Previous stage
        </Button>
        <Button variant="primary" onClick={() => setAt((n) => Math.min(last, n + 1))} disabled={at >= last}>
          Next stage
        </Button>
        <p className="spinep__count" aria-live="polite">
          Stage {at + 1} of {stages.length}: {stage?.label}
        </p>
      </div>
    </div>
  );
}
