import { useId, type ReactElement } from 'react';
import './Tooltip.css';

/**
 * A hover/focus label for a control whose own text is not visible — the collapsed sidebar.
 *
 * The tooltip is NOT the only place the information lives: the trigger always carries an
 * accessible name, because a touch device has no hover and a tooltip there is invisible.
 */
export function Tooltip({ label, children }: { label: string; children: ReactElement }) {
  const id = useId();
  return (
    <span className="tooltip">
      {children}
      <span className="tooltip__bubble" id={id} role="tooltip">
        {label}
      </span>
    </span>
  );
}
