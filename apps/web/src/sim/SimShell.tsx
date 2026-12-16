import { Button, Icon } from '@odyssey/ui';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { tokenize, type CodeLang } from './highlight.js';
import type { Scene, View } from './view.js';
import './sim.css';

const SPEEDS = [0.5, 1, 1.5, 2, 4] as const;
/** Milliseconds one step stays on screen at 1x: long enough to read its sentence. */
const STEP_MS = 1500;

export interface SimShellProps {
  readonly title: string;
  readonly mode: string;
  readonly studio: 'dsa' | 'sql' | 'sysdesign' | 'lld';
  /** Choices that change the run: approach, language. */
  readonly pick?: ReactNode;
  readonly source: string;
  readonly lang: CodeLang;
  /** The run to show, or null while there is none; `message` then says why. */
  readonly run: View | null;
  readonly message?: ReactNode;
  readonly loading: boolean;
  readonly inputs?: ReactNode;
  readonly about?: ReactNode;
  readonly note?: string | null;
  /** The run did not reach its end: it threw an error, or it was too long and was cut. Said on the last step. */
  readonly end?: { readonly kind: 'error' | 'cut'; readonly text: string } | null;
  /** With no run: the line of the source the compiler or reader rejected. */
  readonly errorLine?: number | null;
  /** Whether `answer` is the right one, when that is known (the learner's own code). */
  readonly verdict?: 'right' | 'wrong' | null;
  /** Said on the last step: what the run gave back. */
  readonly answer?: string | null;
  readonly onClose: () => void;
  /** Shown in place of the code, for the step on screen: the explanation for someone who does not read code. */
  readonly explain?: ((at: number) => ReactNode) | null;
}

/**
 * The frame every simulation shares: status on top, the source on the left with the running line
 * lit, the 3D scene on the right, the timeline below. It takes over the problem's workspace area
 * (the problem bar stays); what is underneath stays mounted, so closing it returns to the work
 * exactly as it was.
 *
 * One recorded run drives everything on screen: `frames[index]` is the only state the code panel,
 * the status bar, the caption and the scene read.
 */
export function SimShell({ title, mode, studio, pick, source, lang, run, message, loading, inputs, about, note, end = null, errorLine = null, verdict = null, answer, onClose, explain = null }: SimShellProps) {
  const host = typeof document === 'undefined' ? null : document.getElementById('workspace');
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  // A new run starts at its beginning.
  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [run]);
  // Each run gets its own Step slider: one kept across runs can hold the last run's position.
  const runSeq = useRef({ run, n: 0 });
  if (runSeq.current.run !== run) runSeq.current = { run, n: runSeq.current.n + 1 };
  const frames = run?.frames ?? [];
  const last = Math.max(0, frames.length - 1);
  const at = Math.min(index, last);
  const frame = frames[at];
  // On its last step a run that did not finish says so, instead of "Finished".
  const ended = end !== null && frame !== undefined && at === last ? end : null;

  // ---- the scene follows the frame
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const scene = useRef<Scene | null>(null);
  const shownAt = useRef(-1);
  useEffect(() => {
    if (canvas.current === null || run === null) return;
    let s: Scene;
    try {
      s = run.scene(canvas.current);
    } catch {
      // No picture can be drawn here; the code, the variables and the sentences still tell the run.
      return;
    }
    scene.current = s;
    shownAt.current = -1;
    const watch = new MutationObserver(() => s.refreshTheme());
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      watch.disconnect();
      s.destroy();
      scene.current = null;
    };
  }, [run]);
  useEffect(() => {
    if (scene.current === null || frame === undefined || run === null) return;
    // One step forward or back is shown as movement; a jump along the timeline is shown at once.
    const near = shownAt.current === -1 || Math.abs(at - shownAt.current) === 1;
    scene.current.show(at, near ? Math.min(760, (STEP_MS / speed) * 0.62) : 0);
    shownAt.current = at;
  }, [frame, at, run, speed]);

  // ---- playback
  useEffect(() => {
    if (!playing) return;
    if (at >= last) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIndex(at + 1), (frame?.hold ?? STEP_MS) / speed);
    return () => clearTimeout(t);
  }, [playing, at, last, speed, frame?.hold]);
  const go = useCallback(
    (n: number) => {
      setPlaying(false);
      setIndex(Math.min(last, Math.max(0, n)));
    },
    [last],
  );
  const toggle = useCallback(() => {
    if (at >= last) {
      setIndex(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  }, [at, last]);

  // ---- the workspace takes over: what is underneath cannot be tabbed into, and focus comes back
  const root = useRef<HTMLDivElement | null>(null);
  const playButton = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (host === null) return;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const others = [...host.children].filter((c): c is HTMLElement => c instanceof HTMLElement && c !== root.current);
    others.forEach((c) => c.setAttribute('inert', ''));
    root.current?.focus();
    return () => {
      others.forEach((c) => c.removeAttribute('inert'));
      before?.focus();
    };
  }, [host]);

  const activeLine = useRef<HTMLLIElement | null>(null);
  useEffect(() => {
    // Scroll the listing only, never the page: on a phone the page must stay on the animation.
    const li = activeLine.current;
    const box = li?.closest<HTMLElement>('.simws__code');
    if (li == null || box == null) return;
    const top = li.offsetTop - box.offsetTop;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (top + li.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + li.offsetHeight - box.clientHeight;
  }, [frame?.line]);

  if (host === null) return null;

  const loopNames = new Set(frame?.pointers ?? []);
  const vars = [...(frame?.vars ?? [])].sort((a, b) => Number(loopNames.has(b.name)) - Number(loopNames.has(a.name)));
  const marks = frames.flatMap((f, i) => (f.mark === null || frames.length > 400 ? [] : [{ at: i, kind: f.mark }]));

  return createPortal(
    <div
      className="simws"
      ref={root}
      tabIndex={-1}
      role="region"
      aria-label={`Simulation of ${title}`}
      data-studio={studio}
      data-explain={explain !== null || undefined}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !(e.target instanceof HTMLSelectElement)) {
          onClose();
          return;
        }
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          toggle();
        } else if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target instanceof HTMLElement && e.target.scrollWidth > e.target.clientWidth) {
          // The arrows move through the steps; with Shift they bring the end of a long line into view.
          e.preventDefault();
          e.target.scrollLeft += e.key === 'ArrowRight' ? 80 : -80;
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          go(at + 1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          go(at - 1);
        }
      }}
    >
      <header className="simws__top">
        <Button variant="secondary" onClick={onClose}>
          <span className="simws__backicon"><Icon name="chevron" size={16} /></span> Back to the problem
        </Button>
        <div className="simws__what">
          <h2 className="simws__title">{title}</h2>
          <p className="simws__mode">{mode}</p>
        </div>
        {pick}
        <dl className="simws__stats">
          <div className="simws__stat simws__stat--state" data-tone={ended !== null ? (ended.kind === 'error' ? 'danger' : 'warning') : !loading && frame === undefined ? 'danger' : undefined}>
            <dt>Now</dt>
            <dd>{loading ? 'Running the code' : frame === undefined ? 'Did not run' : ended === null ? frame.word : ended.kind === 'error' ? 'Stopped: error' : 'Stopped: too long'}</dd>
          </div>
          {(frame?.stats ?? []).map(([name, value]) => (
            <div key={name} className="simws__stat">
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="simws__main">
        {explain !== null ? (
          <section className="simws__left simws__explain" aria-label="Explanation">
            {frame !== undefined && explain(at)}
          </section>
        ) : (
        <section className="simws__left" aria-label="Source code">
          <div className="simws__code" role="region" aria-label="Code, line by line" tabIndex={0}>
            <ol className="simws__lines">
              {source.replace(/\n+$/, '').split('\n').map((text: string, i: number) => {
                const on = frame !== undefined && (frame.lines?.includes(i + 1) ?? frame.line === i + 1);
                const first = on && frame.line === i + 1;
                const bad = (frame === undefined && errorLine === i + 1) || (first && ended?.kind === 'error');
                return (
                  <li key={i} ref={first ? activeLine : undefined} className="simws__line" data-active={on || undefined} data-error={bad || undefined} aria-current={on ? 'step' : undefined}>
                    {bad && <span className="u-visually-hidden">Error on this line: </span>}
                    <span className="simws__no">{i + 1}</span>
                    <code className="simws__text">
                      {tokenize(text, lang).map((t, k) => (
                        <span key={k} data-tok={t.kind}>
                          {t.text}
                        </span>
                      ))}
                    </code>
                  </li>
                );
              })}
            </ol>
          </div>
          {frames.some((f) => f.vars.length > 0) && (
          <div className="simws__vars" role="region" aria-label="Variables after this line" tabIndex={0}>
            {vars.length === 0 ? (
              <p className="simws__quiet">No variables yet.</p>
            ) : (
              vars.map((v) => (
                <span key={v.name} className="simws__var" data-changed={v.changed || undefined} data-loop={loopNames.has(v.name) || undefined}>
                  <span className="simws__varname">{v.name}</span>
                  <span className="simws__varval">{v.text}</span>
                  {v.changed && <span className="u-visually-hidden"> (changed)</span>}
                </span>
              ))
            )}
          </div>
          )}
          {about}
        </section>
        )}

        <section className="simws__right" aria-label="Animation">
          <div className="simws__row">
            {inputs}
            <ul className="simws__legend" aria-label="What the colours mean">
              {(run?.legend ?? []).map(([role, text]) => (
                <li key={role} data-role={role}>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <div className="simws__stage">
            {message}
            {run !== null && frame !== undefined && <canvas ref={canvas} className="simws__canvas" role="img" aria-label={`${frame.caption.what} ${frame.summary}`} />}
          </div>

          {frame !== undefined && (
            <div className="simws__caption" aria-live="polite">
              {ended === null ? (
                <>
                  <p className="simws__say">{frame.caption.what}</p>
                  {frame.caption.why !== '' && <p className="simws__why">{frame.caption.why}</p>}
                  {frame.caption.next !== '' && <p className="simws__next">{frame.caption.next}</p>}
                  {at === last && answer != null && (
                    <p className="simws__why simws__answer" data-verdict={verdict ?? undefined}>
                      {answer}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="simws__say">{ended.kind === 'error' ? `The code stopped on line ${String(frame.line)} with an error.` : 'The run was stopped here: it went on too long.'}</p>
                  <p className="simws__why simws__end" data-kind={ended.kind}>
                    {ended.text}
                  </p>
                </>
              )}
            </div>
          )}
          {note != null && <p className="simws__note">{note}</p>}
        </section>
      </div>

      <footer className="simws__bar" role="group" aria-label="Playback">
        <div className="simws__buttons">
          <Button variant="quiet" onClick={() => go(0)} disabled={frames.length === 0 || at === 0} aria-label="Reset to the first step">
            <Icon name="reset" size={18} />
          </Button>
          <Button variant="quiet" onClick={() => go(at - 1)} disabled={at === 0} aria-label="Previous step">
            <Icon name="step-back" size={18} />
          </Button>
          <button ref={playButton} type="button" className="simws__play" onClick={toggle} disabled={frames.length === 0} aria-label={playing ? 'Pause' : at >= last ? 'Play again' : 'Play'}>
            <Icon name={playing ? 'pause' : 'play'} size={22} />
          </button>
          <Button variant="quiet" onClick={() => go(at + 1)} disabled={at >= last} aria-label="Next step">
            <Icon name="step-forward" size={18} />
          </Button>
        </div>
        <div className="simws__timeline">
          <div className="simws__marks" aria-hidden="true">
            {marks.map((m) => (
              <span key={m.at} className="simws__mark" data-kind={m.kind} style={{ left: `${String(last === 0 ? 0 : (m.at / last) * 100)}%` }} />
            ))}
          </div>
          <input key={runSeq.current.n} type="range" className="simws__seek" min={0} max={last} value={at} disabled={frames.length === 0} aria-label="Step" aria-valuetext={`Step ${String(at + 1)} of ${String(frames.length)}`} onChange={(e) => go(Number(e.target.value))} />
        </div>
        <p className="simws__count">
          Step <strong>{frames.length === 0 ? 0 : at + 1}</strong> of {frames.length}
        </p>
        <label className="simws__speed">
          <span>Speed</span>
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}×
              </option>
            ))}
          </select>
        </label>
      </footer>
    </div>,
    host,
  );
}
