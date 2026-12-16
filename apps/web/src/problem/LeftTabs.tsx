import { Icon } from '@odyssey/ui';
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useBreakpoint } from './useMedia.js';

export interface LeftTab {
  readonly id: string;
  readonly label: string;
  readonly render: () => ReactNode;
}

/**
 * The left pane's tabs: Problem / Solution / Submissions / Notes & revision (+ a studio's extras).
 * Controlled, so the studio can mirror the selection into the URL for deep links.
 * Arrow keys, Home and End move between tabs (automatic activation); only the open tab is mounted.
 */
export function LeftTabs({
  tabs: allTabs,
  value,
  onChange,
  label = 'Problem sections',
  fold,
  hideList = false,
}: {
  tabs: ReadonlyArray<LeftTab>;
  value: string;
  onChange: (id: string) => void;
  label?: string;
  /** Show only this many tabs (plus the open one); the rest go under "More". The 768 layout. */
  fold?: number | undefined;
  /**
   * Steps drive the content: no tab row, only the open panel, named by its label. Use when a
   * StepIndicator already picks the section, so the two never duplicate each other.
   */
  hideList?: boolean;
}) {
  const ids = useId();
  const list = useRef<HTMLDivElement>(null);
  // A phone already has a "Problem" switch directly above this row: the tab is the statement.
  const phone = useBreakpoint() === 'phone';
  const named = (t: LeftTab) => (phone && t.label === 'Problem' ? 'Statement' : t.label);
  const current = allTabs.find((t) => t.id === value) ?? allTabs[0];
  // How many tabs the row really has room for, measured. `fold` is only the most it may show:
  // the pane is resizable and label widths vary, so a fixed count drew tabs over "More".
  const [room, setRoom] = useState(Number.POSITIVE_INFINITY);
  const [width, setWidth] = useState(0);
  const preferred = fold !== undefined && allTabs.length > fold + 1 ? fold : allTabs.length;
  const limit = Math.min(preferred, room);
  const folding = limit < allTabs.length;
  const tabs = folding ? allTabs.filter((t, i) => i < limit || t.id === current?.id) : allTabs;
  const more = folding ? allTabs.filter((t) => !tabs.includes(t)) : [];

  // A new width, tab set or open tab: measure again from the full row.
  useLayoutEffect(() => setRoom(Number.POSITIVE_INFINITY), [width, allTabs.length, current?.id]);
  // Before paint: drop one tab at a time until the row fits. A row that scrolls (phones) is left alone.
  useLayoutEffect(() => {
    const el = list.current;
    if (el === null || el.clientWidth === 0 || el.scrollWidth <= el.clientWidth + 1) return;
    if (getComputedStyle(el).overflowX === 'auto') return;
    const next = Math.min(limit, allTabs.length) - 1;
    if (next >= 0) setRoom(next);
  });
  useEffect(() => {
    const row = list.current?.parentElement;
    if (!row || typeof ResizeObserver !== 'function') return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.round(e?.contentRect.width ?? 0)));
    watch.observe(row);
    return () => watch.disconnect();
  }, [hideList]);

  function go(i: number) {
    const t = tabs[(i + tabs.length) % tabs.length];
    if (t === undefined) return;
    onChange(t.id);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${t.id}"]`)?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const map: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    const to = map[e.key];
    if (to === undefined) return;
    e.preventDefault();
    go(to);
  }

  if (current === undefined) return null;
  if (hideList)
    return (
      <div className="ptabs">
        <section className="ptabs__panel" aria-label={current.label}>
          {current.render()}
        </section>
      </div>
    );
  return (
    <div className="ptabs">
      <div className="ptabs__list">
      {/* Only tabs inside the tablist; "More" is a sibling menu button (a tablist may own only tabs). */}
      <div className="ptabs__tabs" role="tablist" aria-label={label} ref={list}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            data-tab={t.id}
            id={`${ids}-tab-${t.id}`}
            type="button"
            role="tab"
            className="ptabs__tab"
            aria-selected={t.id === current.id}
            aria-controls={`${ids}-panel`}
            tabIndex={t.id === current.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            {...(allTabs.indexOf(t) < 4 ? { 'aria-keyshortcuts': `Alt+${String(allTabs.indexOf(t) + 1)}` } : {})}
          >
            {named(t)}
          </button>
        ))}
      </div>
        {more.length > 0 && <MoreMenu items={more} onPick={onChange} />}
      </div>
      <div className="ptabs__panel" role="tabpanel" id={`${ids}-panel`} aria-labelledby={`${ids}-tab-${current.id}`} tabIndex={0}>
        {current.render()}
      </div>
    </div>
  );
}

/** The overflow for folded tabs: a menu button; Escape closes and returns focus. */
function MoreMenu({ items, onPick }: { items: ReadonlyArray<LeftTab>; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const ids = useId();
  useEffect(() => {
    if (open) menu.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, [open]);
  function close() {
    setOpen(false);
    btn.current?.focus();
  }
  function keys(e: KeyboardEvent<HTMLUListElement>) {
    const all = [...(menu.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = all.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      all[(i + (e.key === 'ArrowDown' ? 1 : all.length - 1)) % all.length]?.focus();
    }
  }
  return (
    <span className="ptabs__more">
      <button
        ref={btn}
        type="button"
        className="ptabs__tab"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${ids}-menu`}
        onClick={() => setOpen((o) => !o)}
      >
        More
        <span className="ptabs__more-chev" aria-hidden="true">
          <Icon name="chevron" size={14} />
        </span>
      </button>
      {open && (
        <ul ref={menu} id={`${ids}-menu`} role="menu" className="ptabs__menu" onKeyDown={keys} onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null) && e.relatedTarget !== btn.current) setOpen(false);
        }}>
          {items.map((t) => (
            <li key={t.id} role="none">
              <button
                type="button"
                role="menuitem"
                className="ptabs__item"
                onClick={() => {
                  onPick(t.id);
                  setOpen(false);
                }}
              >
                {t.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
