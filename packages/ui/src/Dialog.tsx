import { useEffect, useRef, type ReactNode } from 'react';
import './Dialog.css';

/**
 * Native <dialog>, so the browser owns the focus trap, the top layer and Escape. The only
 * behaviour added here is closing on a backdrop click, which <dialog> does not do by itself.
 */
export function Dialog({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      className="dialog"
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="dialog__panel">
        <header className="dialog__head">
          <h2 className="dialog__title">{title}</h2>
          <button className="dialog__close" type="button" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" fill="none" />
            </svg>
          </button>
        </header>
        <div className="dialog__body">{children}</div>
        {footer !== undefined && <footer className="dialog__foot">{footer}</footer>}
      </div>
    </dialog>
  );
}
