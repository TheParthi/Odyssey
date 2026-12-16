import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Separator } from './Separator.js';
import { ShowWorkContext } from './TestPanel.js';
import { useBreakpoint } from './useMedia.js';
import './problem.css';

export const SPLIT_DEFAULT = 42;
export const SPLIT_MIN = 28;
export const SPLIT_MAX = 65;
/** 768–1023: the left pane is capped so the editor keeps its width. */
export const SPLIT_MAX_TABLET = 40;
export const SPLIT_KEY_PREFIX = 'odyssey:problem:split:v1';

export type PhonePane = 'problem' | 'code';

function readSplit(studio: string): number {
  try {
    const n = Number(localStorage.getItem(`${SPLIT_KEY_PREFIX}:${studio}`));
    return Number.isFinite(n) && n >= SPLIT_MIN && n <= SPLIT_MAX ? n : SPLIT_DEFAULT;
  } catch {
    return SPLIT_DEFAULT;
  }
}

/**
 * "A desk with two halves": the question on the left, the bench on the right, under one problem
 * bar. ≥1024 a resizable split; 768–1023 the same split with the left pane capped at 40%;
 * below 768 the halves become a Problem | Code switch and the actions dock at the bottom.
 */
export function ProblemLayout({
  studio,
  bar,
  steps,
  left,
  right,
  phoneDock,
  fullscreen = false,
  onExitFullscreen,
  pane: paneProp,
  onPaneChange,
  phoneSingle = false,
  resetKey,
  rightName = 'Code',
}: {
  /** What the right half is called on a phone, where the two halves are switched. */
  rightName?: string;
  /** `data-studio` value: sets the accent and the key the split is remembered under. */
  studio: string;
  /** The problem bar: back, title, difficulty, star, done, prev/next, and the actions at its right end. */
  bar: ReactNode;
  /** The step indicator (section 13). */
  steps?: ReactNode;
  left: ReactNode;
  right: ReactNode;
  /** Phones only: the sticky action bar above the keyboard. */
  phoneDock?: ReactNode;
  /** The right pane fills the page; Escape exits. */
  fullscreen?: boolean;
  onExitFullscreen?: () => void;
  /** Controlled phone pane (optional). */
  pane?: PhonePane;
  onPaneChange?: (p: PhonePane) => void;
  /** Phones: only the left pane, no Problem | Code switch (a problem with no workspace). */
  phoneSingle?: boolean;
  /** Changes when a different problem is shown: scroll goes back to the top of the question. */
  resetKey?: string;
}) {
  const ids = useId();
  const bp = useBreakpoint();
  const body = useRef<HTMLDivElement>(null);
  const [split, setSplitState] = useState(() => readSplit(studio));
  const [paneState, setPaneState] = useState<PhonePane>('problem');
  const pane = paneProp ?? paneState;
  const setPane = (p: PhonePane) => {
    setPaneState(p);
    onPaneChange?.(p);
  };
  const phone = bp === 'phone';
  const latestSetPane = useRef(setPane);
  latestSetPane.current = setPane;
  const [showWork] = useState(() => () => latestSetPane.current('code'));
  const max = bp === 'tablet' ? SPLIT_MAX_TABLET : SPLIT_MAX;
  const shown = Math.min(split, max);

  function setSplit(n: number) {
    setSplitState(n);
    try {
      localStorage.setItem(`${SPLIT_KEY_PREFIX}:${studio}`, String(n));
    } catch {
      /* not remembered; the split still works for this visit */
    }
  }

  // Every problem opens at the top of its question (owner, 2026-12-09): reset the left pane, the
  // shell's main area and the window, on open and whenever the problem changes.
  useEffect(() => {
    const left = body.current?.querySelector<HTMLElement>('.plyt__left');
    if (left) left.scrollTop = 0;
    const main = document.getElementById('workspace');
    if (main) main.scrollTop = 0;
    document.scrollingElement?.scrollTo?.(0, 0);
  }, [resetKey]);

  useEffect(() => {
    if (!fullscreen || onExitFullscreen === undefined) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onExitFullscreen();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreen, onExitFullscreen]);

  // §3.5: on a tablet or desktop the problem row goes into the app header (the shell's slot), so
  // breadcrumb and problem row are one 52px row. Without the shell (tests, harness) it stays here.
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    setSlot(document.getElementById('shell-bar-slot'));
  }, []);
  const inHeader = slot !== null && !phone;

  const leftId = `${ids}-left`;
  const rightId = `${ids}-right`;
  const showLeft = !fullscreen && (!phone || phoneSingle || pane === 'problem');
  const showRight = phone && phoneSingle ? false : !phone || pane === 'code' || fullscreen;

  function switchKeys(e: KeyboardEvent<HTMLButtonElement>) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const next: PhonePane = pane === 'problem' ? 'code' : 'problem';
    setPane(next);
    document.getElementById(`${ids}-sw-${next}`)?.focus();
  }

  return (
    <ShowWorkContext.Provider value={showWork}>
    <div className="plyt" data-studio={studio} data-bp={bp} data-fullscreen={fullscreen || undefined}>
      {inHeader ? createPortal(<div className="plyt__bar plyt__bar--header" tabIndex={-1} data-studio={studio} data-bp={bp}>{bar}</div>, slot) : <div className="plyt__bar">{bar}</div>}
      {steps !== undefined && !fullscreen && <div className="plyt__steps">{steps}</div>}
      {phone && !fullscreen && !phoneSingle && (
        <div className="plyt__switch" role="tablist" aria-label="Show">
          {(['problem', 'code'] as const).map((p) => (
            <button
              key={p}
              id={`${ids}-sw-${p}`}
              type="button"
              role="tab"
              aria-selected={pane === p}
              aria-controls={p === 'problem' ? leftId : rightId}
              tabIndex={pane === p ? 0 : -1}
              className="plyt__switch-btn"
              onClick={() => setPane(p)}
              onKeyDown={switchKeys}
            >
              {p === 'problem' ? 'Problem' : rightName}
            </button>
          ))}
        </div>
      )}
      <div className="plyt__body" ref={body} style={{ ['--plyt-split' as string]: `${String(shown)}%` }}>
        <section id={leftId} className="plyt__left" aria-label="Problem" hidden={!showLeft}>
          {left}
        </section>
        {!phone && !fullscreen && (
          <Separator
            orientation="vertical"
            value={shown}
            min={SPLIT_MIN}
            max={max}
            reset={Math.min(SPLIT_DEFAULT, max)}
            onChange={setSplit}
            controls={leftId}
            label="Resize the problem and code panes"
            container={() => body.current}
          />
        )}
        <section id={rightId} className="plyt__right" aria-label={rightName} hidden={!showRight}>
          {right}
        </section>
      </div>
      {phone && phoneDock !== undefined &&<div className="plyt__dock">{phoneDock}</div>}
    </div>
    </ShowWorkContext.Provider>
  );
}
