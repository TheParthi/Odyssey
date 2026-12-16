import { Button } from '@odyssey/ui';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import './SimStage.css';

/**
 * The full-window simulation: the code on the left, the picture on the right (owner, 2026-12-13).
 *
 * A native modal dialog, so it sits above every panel, keeps focus inside, closes on Escape and
 * hands focus back to the button that opened it.
 */
export function SimStage({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const el = ref.current;
    if (el === null || el.open) return;
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
    return () => {
      if (typeof el.close === 'function') el.close();
    };
  }, []);
  return (
    <dialog ref={ref} className="sstage" aria-labelledby={id} onClose={onClose}>
      <header className="sstage__head">
        <h2 id={id} className="sstage__title">
          {title}
        </h2>
        <Button variant="secondary" onClick={onClose}>
          Close simulation
        </Button>
      </header>
      <div className="sstage__body">{children}</div>
    </dialog>
  );
}
