import { useRef, type KeyboardEvent, type PointerEvent } from 'react';

/**
 * A focusable splitter (WAI-ARIA window splitter). Value is a percentage of the container.
 * ←/→ (or ↑/↓ for a horizontal bar) move 2, Shift moves 10, Home/End go to the limits, Enter and
 * double-click reset. Dragging uses pointer capture.
 */
export function Separator({
  orientation,
  value,
  min,
  max,
  reset,
  onChange,
  controls,
  label,
  container,
  invert = false,
}: {
  /** 'vertical' = a vertical bar between left and right panes. */
  orientation: 'vertical' | 'horizontal';
  value: number;
  min: number;
  max: number;
  reset: number;
  onChange: (next: number) => void;
  controls: string;
  label: string;
  /** The element the percentage is measured against. */
  container: () => HTMLElement | null;
  /** For a bottom panel, dragging up makes the controlled pane bigger. */
  invert?: boolean;
}) {
  const dragging = useRef(false);
  const clamp = (n: number) => Math.round(Math.min(max, Math.max(min, n)));
  const set = (n: number) => onChange(clamp(n));

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 2;
    const grow = orientation === 'vertical' ? 'ArrowRight' : invert ? 'ArrowUp' : 'ArrowDown';
    const shrink = orientation === 'vertical' ? 'ArrowLeft' : invert ? 'ArrowDown' : 'ArrowUp';
    let handled = true;
    if (e.key === grow) set(value + step);
    else if (e.key === shrink) set(value - step);
    else if (e.key === 'Home') set(min);
    else if (e.key === 'End') set(max);
    else if (e.key === 'Enter') set(reset);
    else handled = false;
    if (handled) e.preventDefault();
  }

  function fromPointer(e: PointerEvent<HTMLDivElement>) {
    const box = container()?.getBoundingClientRect();
    if (box === undefined || box.width === 0 || box.height === 0) return;
    const pct = orientation === 'vertical' ? ((e.clientX - box.left) / box.width) * 100 : ((e.clientY - box.top) / box.height) * 100;
    set(invert ? 100 - pct : pct);
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={orientation}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-controls={controls}
      aria-label={label}
      className="psep"
      data-orientation={orientation}
      onKeyDown={onKeyDown}
      onDoubleClick={() => set(reset)}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        dragging.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        document.body.dataset.resizing = orientation;
      }}
      onPointerMove={(e) => {
        if (dragging.current) fromPointer(e);
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        delete document.body.dataset.resizing;
      }}
      onPointerCancel={() => {
        dragging.current = false;
        delete document.body.dataset.resizing;
      }}
    />
  );
}
