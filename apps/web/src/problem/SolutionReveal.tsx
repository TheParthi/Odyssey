import { Button } from '@odyssey/ui';
import { useState, type ReactNode } from 'react';
import { useTimedLock } from '../practice/timedLock.js';

/**
 * The solution stays closed until the learner has attempted the problem (ran or submitted their
 * own code). Before that it can still be opened, deliberately, with one explicit button: never
 * by accident, never impossible. Once opened it stays open for this visit.
 */
export function SolutionReveal({
  attempted,
  children,
  onReveal,
  gate,
}: {
  attempted: boolean;
  /** The gate's words, per studio (SD runs the reference, so "run your code" would be wrong). */
  gate?: { heading: string; body: string; button?: string };
  children: () => ReactNode;
  /** Told when the learner opens it before attempting (a studio may record it). */
  onReveal?: () => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const { locked } = useTimedLock();
  // A timed attempt hides the solution entirely, including the way to reveal it.
  if (locked)
    return (
      <div className="preveal">
        <h3 className="preveal__h">The solution is hidden during a timed attempt</h3>
        <p className="preveal__p u-measure">It opens again when the timed attempt ends.</p>
      </div>
    );
  if (attempted || revealed) return <>{children()}</>;
  return (
    <div className="preveal">
      <h3 className="preveal__h">{gate?.heading ?? 'Try it before you read the solution'}</h3>
      <p className="preveal__p u-measure">
        {gate?.body ?? 'The solution opens on its own once you have run or submitted your code. Working it out first is what makes the explanation stick.'}
      </p>
      <div className="preveal__actions">
        <Button
          variant="secondary"
          onClick={() => {
            setRevealed(true);
            onReveal?.();
          }}
        >
          {gate?.button ?? 'Show the solution now'}
        </Button>
      </div>
    </div>
  );
}
