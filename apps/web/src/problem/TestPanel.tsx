import { Button, Icon } from '@odyssey/ui';
import { createContext, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Separator } from './Separator.js';
import type { RunSummary } from './types.js';
import { VERDICT_WORD } from './SubmissionsList.js';

/**
 * A phone shows one half at a time, and the result sheet lives in the right half. The page
 * layout provides this so that opening the sheet brings that half forward: a modal dialog inside
 * a hidden half is drawn nowhere, yet still blocks every tap on the page.
 */
export const ShowWorkContext = createContext<() => void>(() => undefined);

export const PANEL_DEFAULT = 35;
/** The editor's floor in pixels while the panel is open: about twelve lines plus its header row. */
const EDITOR_MIN = 300;
export const PANEL_MIN = 20;
export const PANEL_MAX = 70;

export interface PanelTab {
  readonly id: string;
  readonly label: string;
  readonly render: () => ReactNode;
  /** This tab is the lesson, not a read-out: the panel opens taller for it (the simulation), or at this percentage. */
  readonly tall?: boolean | number;
  /** Stays alive while another tab is shown (a running program). */
  readonly keep?: boolean;
}

/** "Accepted · 38 of 43 tests passed · 120 ms", as one line with an icon and a word. */
export function VerdictLine({ summary, words = VERDICT_WORD, status }: { summary: RunSummary | null; words?: Record<RunSummary['verdict'], string>; /** Shown instead of a verdict when there is none (a plain run, or before the first run). */ status?: string }) {
  if (summary === null) return <p className="pverdict" data-verdict="none">{status ?? 'Not run yet'}</p>;
  const ok = summary.verdict === 'accepted';
  return (
    <p className="pverdict" data-verdict={summary.verdict}>
      <Icon name={ok ? 'check' : 'close'} size={16} />
      <strong>{words[summary.verdict]}</strong>
      <span className="pverdict__meta">
        {summary.passed} of {summary.total} tests passed
        {summary.time !== undefined && `, ${String(Math.round(summary.time))} ms`}
      </span>
    </p>
  );
}

function PanelTabs({ tabs, value, onChange }: { tabs: ReadonlyArray<PanelTab>; value: string; onChange: (id: string) => void }) {
  const ids = useId();
  const list = useRef<HTMLDivElement>(null);
  const current = tabs.find((t) => t.id === value) ?? tabs[0];
  function keys(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const to = ({ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 } as Record<string, number>)[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const t = tabs[(to + tabs.length) % tabs.length];
    if (t === undefined) return;
    onChange(t.id);
    list.current?.querySelector<HTMLButtonElement>(`[data-tab="${t.id}"]`)?.focus();
  }
  if (current === undefined) return null;
  return (
    <>
      <div className="ptest__tabs" role="tablist" aria-label="Test results" ref={list}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            data-tab={t.id}
            id={`${ids}-${t.id}`}
            type="button"
            role="tab"
            className="ptest__tab"
            aria-selected={t.id === current.id}
            aria-controls={`${ids}-panel`}
            tabIndex={t.id === current.id ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => keys(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="ptest__content" role="tabpanel" id={`${ids}-panel`} aria-labelledby={`${ids}-${current.id}`} tabIndex={0}>
        {tabs.some((t) => t.keep === true)
          ? tabs
              .filter((t) => t.id === current.id || t.keep === true)
              .map((t) => (
                <div key={t.id} className="ptest__kept" hidden={t.id !== current.id}>
                  {t.render()}
                </div>
              ))
          : current.render()}
      </div>
    </>
  );
}

/**
 * The bottom test panel inside the right pane. On a desktop or tablet it is a collapsible,
 * resizable panel under the editor; on a phone (`sheet`) it is a summary bar that opens a bottom
 * sheet (modal: focus is held inside, Escape closes, focus returns to the bar).
 *
 * Tabs are supplied by the studio: DSA = Test case | Sample | Hidden results | Console
 * (+ Simulation after Simulate); SQL = Results | Expected | Plan | Console.
 */
export function TestPanel({
  tabs,
  tab,
  onTab,
  summary,
  open,
  onOpenChange,
  sheet = false,
  verdictWords,
  label = 'Tests',
  status,
  slim = false,
}: {
  tabs: ReadonlyArray<PanelTab>;
  tab: string;
  onTab: (id: string) => void;
  summary: RunSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sheet?: boolean;
  verdictWords?: Record<RunSummary['verdict'], string>;
  /** The panel's name in its header, e.g. "Output" for a studio whose runs have no verdict. */
  label?: string;
  /** With no summary: what to say instead of a score ("Ran", "Not run yet"…); pass "" to show nothing. */
  status?: string;
  /** While open, the tabs and the closing arrow share one row (no verdict to make room for). */
  slim?: boolean;
}) {
  const ids = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const showWork = useContext(ShowWorkContext);

  useEffect(() => {
    const d = dialog.current;
    if (!sheet || d === null) return;
    if (open && !d.open) {
      showWork();
      if (typeof d.showModal === 'function') d.showModal();
      else d.setAttribute('open', '');
    }
    if (!open && d.open) {
      if (typeof d.close === 'function') d.close();
      else d.removeAttribute('open');
    }
  }, [open, sheet]);

  const verdict = summary === null && status === '' ? null : <VerdictLine summary={summary} {...(verdictWords === undefined ? {} : { words: verdictWords })} {...(status === undefined ? {} : { status })} />;

  if (sheet) {
    return (
      <div className="ptest" data-sheet>
        <button type="button" className="ptest__summary" aria-haspopup="dialog" aria-expanded={open} onClick={() => onOpenChange(true)}>
          <span className="ptest__summary-label">{label}</span>
          {verdict}
          <Icon name="chevron" size={16} />
        </button>
        <dialog ref={dialog} className="psheet" aria-labelledby={`${ids}-sh`} onClose={() => onOpenChange(false)} onCancel={() => onOpenChange(false)}>
          <div className="psheet__handle" aria-hidden="true" />
          <header className="psheet__head">
            <h2 id={`${ids}-sh`} className="psheet__title">
              {label}
            </h2>
            <Button variant="quiet" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </header>
          {verdict}
          {open && <PanelTabs tabs={tabs} value={tab} onChange={onTab} />}
        </dialog>
      </div>
    );
  }

  return (
    <section className="ptest" aria-labelledby={`${ids}-h`} data-open={open} data-slim={slim || undefined}>
      <div className="ptest__head">
        <button type="button" className="ptest__toggle" aria-expanded={open} aria-controls={`${ids}-body`} onClick={() => onOpenChange(!open)}>
          <span className="ptest__chev" data-open={open}>
            <Icon name="chevron" size={16} />
          </span>
          <span id={`${ids}-h`} className="ptest__title">
            {label}
          </span>
        </button>
        {verdict}
      </div>
      <div id={`${ids}-body`} className="ptest__body" hidden={!open}>
        {open && <PanelTabs tabs={tabs} value={tab} onChange={onTab} />}
      </div>
    </section>
  );
}

/** The right pane: editor on top, test panel below, with a keyboard-operable horizontal splitter. */
export function Workbench({
  editor,
  panel,
  panelOpen,
  sheet = false,
  panelHeight = PANEL_DEFAULT,
}: {
  editor: ReactNode;
  panel: ReactNode;
  panelOpen: boolean;
  sheet?: boolean;
  /**
   * How much of the bench the panel takes when it opens, as a percentage. The default suits a
   * studio whose panel reports a verdict; a studio whose panel IS the lesson (Programming's
   * debugger, where the learner watches state change) passes more. The learner's own drag still
   * wins, and PANEL_MIN/PANEL_MAX are unchanged.
   */
  panelHeight?: number;
}) {
  const ids = useId();
  const box = useRef<HTMLDivElement>(null);
  const [benchHeight, setBenchHeight] = useState(0);
  // The bench's own height, so the editor's floor can be kept in lines rather than percent.
  useEffect(() => {
    const el = box.current;
    if (el === null || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const first = entries[0];
      if (first !== undefined) setBenchHeight(first.contentRect.height);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);
  const asked = Math.min(PANEL_MAX, Math.max(PANEL_MIN, panelHeight));
  // However much a studio asks for, the editor keeps EDITOR_MIN: the learner is writing code in it,
  // and a panel that leaves six lines of their own program on screen is not a workbench. Their own
  // drag is not clamped — this only decides the share the panel opens at.
  const want = benchHeight > 0 ? Math.max(PANEL_MIN, Math.min(asked, ((benchHeight - EDITOR_MIN) / benchHeight) * 100)) : asked;
  const [h, setH] = useState(want);
  // When the studio asks for a different share (the Simulation tab needs room for code, picture
  // and variables at once), take it. The learner's own drag then wins until the share changes again.
  const lastWant = useRef(want);
  if (lastWant.current !== want) {
    lastWant.current = want;
    if (h !== want) setH(want);
  }
  const resizable = panelOpen && !sheet;
  return (
    <div className="pbench" ref={box} data-resizable={resizable || undefined} style={{ ['--pbench-panel' as string]: `${String(h)}%` }}>
      <div className="pbench__editor">{editor}</div>
      {resizable && (
        <Separator
          orientation="horizontal"
          invert
          value={h}
          min={PANEL_MIN}
          max={PANEL_MAX}
          reset={want}
          onChange={setH}
          controls={`${ids}-panel`}
          label="Resize the test panel"
          container={() => box.current}
        />
      )}
      <div className="pbench__panel" id={`${ids}-panel`}>
        {panel}
      </div>
    </div>
  );
}
