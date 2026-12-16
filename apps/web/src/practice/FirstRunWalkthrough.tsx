import { Button } from '@odyssey/ui';
import { accept, isRecord, readLocal, reject, writeLocal, type Decoder } from '@odyssey/persistence';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import type { Studio } from './model/attempts.js';
import './practice.css';

/**
 * A short, skippable first-run walkthrough per studio (UI standard §13).
 *
 * A modal: focus moves in on open, Tab and Shift+Tab stay inside, Escape closes, and focus
 * returns to whatever had it before. Closing by any route — Skip, Escape, Done — is remembered,
 * so it is shown once; `show()` brings it back on request.
 */

export const WALKTHROUGH_KEY = 'odyssey:walkthroughs:v1';

interface Seen {
  readonly dismissed: ReadonlyArray<string>;
}

const decodeSeen: Decoder<Seen> = (raw) => {
  if (!isRecord(raw)) return reject('Walkthrough state is not an object.');
  const d = raw['dismissed'];
  if (!Array.isArray(d) || !d.every((x) => typeof x === 'string') || d.length > 100) return reject('Walkthrough state has no readable list.');
  return accept({ dismissed: d as string[] });
};

function readSeen(): Seen {
  const r = readLocal(WALKTHROUGH_KEY, decodeSeen);
  return r.kind === 'ok' ? r.value : { dismissed: [] };
}

/**
 * Walkthrough `id`'s state. It is OFFERED, not forced: on a first visit `offered` is true and
 * the page shows an inline "Take the tour" prompt; the modal opens only when the learner asks.
 * A modal that takes over the screen on arrival hides the very page it is about to explain.
 *
 * Closing the tour by any route, or declining the offer, is remembered. If the stored state is
 * unreadable the offer shows again — one extra prompt is cheaper than hiding guidance.
 */
export function useWalkthrough(id: string) {
  const [offered, setOffered] = useState(() => !readSeen().dismissed.includes(id));
  const [open, setOpen] = useState(false);
  const dismiss = useCallback(() => {
    setOpen(false);
    setOffered(false);
    const seen = readSeen();
    if (!seen.dismissed.includes(id)) writeLocal(WALKTHROUGH_KEY, { dismissed: [...seen.dismissed, id] });
  }, [id]);
  const show = useCallback(() => setOpen(true), []);
  return { offered, open, dismiss, show };
}

export interface WalkthroughStep {
  readonly title: string;
  readonly body: string;
}

export interface FirstRunWalkthroughProps {
  readonly studio: Studio;
  /** Names the dialog, e.g. "How DSA practice works". */
  readonly title: string;
  readonly steps: ReadonlyArray<WalkthroughStep>;
  readonly open: boolean;
  /** Called on Skip, Escape and Done. Wire to `useWalkthrough().dismiss`. */
  readonly onDismiss: () => void;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function FirstRunWalkthrough({ studio, title, steps, open, onDismiss }: FirstRunWalkthroughProps) {
  const [index, setIndex] = useState(0);
  const panel = useRef<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const bodyId = useId();

  // Remember where focus was, move it in, and give it back on close.
  useLayoutEffect(() => {
    if (!open) return;
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIndex(0);
    return () => {
      const back = returnTo.current;
      if (back !== null && back.isConnected) back.focus();
    };
  }, [open]);

  // Each step change puts focus on the step's heading, so a screen reader reads the new step.
  useEffect(() => {
    if (open) heading.current?.focus();
  }, [open, index]);

  if (!open || steps.length === 0) return null;
  const step = steps[Math.min(index, steps.length - 1)];
  if (step === undefined) return null;
  const last = index >= steps.length - 1;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onDismiss();
      return;
    }
    if (e.key !== 'Tab' || panel.current === null) return;
    const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    const first = items[0];
    const end = items[items.length - 1];
    if (first === undefined || end === undefined) return;
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === heading.current)) {
      e.preventDefault();
      end.focus();
    } else if (!e.shiftKey && active === end) {
      e.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="wt-scrim" data-studio={studio} onKeyDown={onKeyDown}>
      <div ref={panel} className="wt" role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId}>
        <div className="wt-head">
          <p className="wt-kicker" id={titleId}>
            {title}
          </p>
          <p className="wt-count">
            Step {index + 1} of {steps.length}
          </p>
        </div>
        <ol className="wt-dots" aria-hidden="true">
          {steps.map((s, i) => (
            <li key={s.title} data-state={i < index ? 'done' : i === index ? 'current' : 'next'} />
          ))}
        </ol>
        <h2 ref={heading} tabIndex={-1} className="wt-title">
          {step.title}
        </h2>
        <p id={bodyId} className="wt-body">
          {step.body}
        </p>
        <div className="wt-actions">
          <Button variant="quiet" onClick={onDismiss}>
            Skip
          </Button>
          <span className="wt-actions__nav">
            {index > 0 && <Button onClick={() => setIndex((i) => i - 1)}>Back</Button>}
            {last ? (
              <Button variant="primary" onClick={onDismiss}>
                Done
              </Button>
            ) : (
              <Button variant="primary" onClick={() => setIndex((i) => i + 1)}>
                Next
              </Button>
            )}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
