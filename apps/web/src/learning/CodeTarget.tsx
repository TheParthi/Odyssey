import { Button } from '@odyssey/ui';
import './lesson.css';

/**
 * One place to write code per exercise. A code exercise has no box of its own: it is written in
 * the page's editor, which shows either the lesson's own program or one exercise's answer. This
 * bar, over the editor, says which, and gives the way back.
 */
export function CodeTargetBar({ target, scratch, onLeave }: { target: string | null; scratch: string; onLeave: () => void }) {
  return (
    <div className="lsn__target" data-exercise={target !== null || undefined}>
      <p className="lsn__target-name" aria-live="polite">
        {target === null ? scratch : `Your answer to ${target}`}
      </p>
      {target !== null && (
        <Button variant="quiet" onClick={onLeave}>
          Back to {scratch.toLowerCase()}
        </Button>
      )}
    </div>
  );
}
