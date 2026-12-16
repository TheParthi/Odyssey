import { Icon } from '@odyssey/ui';
import { createElement, useEffect, useMemo, useRef, useState } from 'react';
// One problem's definition, from its own module: the package's index also imports every other
// problem, and the home page should download only the one it plays.
import { bubbleSort } from '../../../../packages/engine-dsa/src/algo/algorithms/sorting/sorts.js';
import { tokenize } from '../sim/highlight.js';
import { deriveRun, type SimFrame } from '../sim/model.js';
import type { StructStep } from '../sim/structure.js';
import { viewOf, type Scene, type View } from '../sim/view.js';
import type { JudgeRequest, JudgeResponse } from '../studios/dsa/bank/judge.worker.js';
import type { GLStage } from './StageGL.js';
import './HomeStage.css';

/**
 * The simulation, playing on the home page.
 *
 * Nothing here is drawn by hand. The reference solution of one real problem is run in the judge's
 * worker on the problem's own first example, exactly as the problem page's Simulate button does
 * it; the recorded steps are turned into frames by the simulation's own model (`sim/view`) and
 * drawn in WebGL (`StageGL`, loaded only where the browser has WebGL) or, failing that, by the
 * simulation's own 2D scene. This file only chooses the problem, steps through the frames on a
 * timer or under the reader's hand on the timeline, and lays the result out.
 *
 * It is loaded after the page has painted (see `StudioIndex`), so home does not wait for it.
 */

const DEF = bubbleSort;
const EXAMPLE = DEF.examples[0];
const RAW: Readonly<Record<string, string>> = EXAMPLE?.raw ?? {};
const PROBLEM_HREF = `#/dsa/problem-${DEF.catalogueIds?.[0] ?? ''}`;

/** How long one step stays up: slow enough to read its sentence without being asked to. */
const STEP_MS = 1300;
/** Whether this browser can give a WebGL context at all; asked before the 3D code is fetched. */
function canGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return c.getContext('webgl2') !== null;
  } catch {
    return false;
  }
}
/** The finished list rests before the run starts again. */
const REST_MS = 3200;
const MOVE_MS = 700;
const TRACE_LIMIT_MS = 8000;

/** `blocks` is the same run as the model's own frames, for the WebGL scene; null when the two do not line up. */
type Recorded = { readonly source: string; readonly view: View; readonly blocks: ReadonlyArray<SimFrame> | null };

/** Runs the reference solution for real, off the page's thread, and returns what it recorded. */
function record(onDone: (r: Recorded | null) => void): () => void {
  let w: Worker;
  try {
    w = new Worker(new URL('../studios/dsa/bank/judge.worker.ts', import.meta.url), { type: 'module', name: 'odyssey-home-trace' });
  } catch {
    onDone(null);
    return () => undefined;
  }
  let over = false;
  const stop = (r: Recorded | null) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    w.terminate();
    onDone(r);
  };
  const timer = setTimeout(() => stop(null), TRACE_LIMIT_MS);
  w.onerror = (e) => {
    e.preventDefault();
    stop(null);
  };
  w.onmessage = (e: MessageEvent<JudgeResponse>) => {
    const r = e.data;
    if (r.op === 'started') return;
    if (r.op !== 'trace' || !r.trace.ok || r.trace.threw !== null || r.trace.trace.truncated) return stop(null);
    const steps: StructStep[] = r.trace.trace.steps.map((s) => ({ line: s.line, vars: s.vars, viz: s.viz, ...(s.stack === undefined ? {} : { stack: s.stack }) }));
    const view = viewOf(r.trace.listing, steps);
    const run = deriveRun(r.trace.listing, steps);
    const blocks = run.refusal === null && run.frames.length === view.frames.length && run.frames.some((f) => f.items.length > 0) ? run.frames : null;
    stop(view.frames.length === 0 ? null : { source: r.trace.listing, view, blocks });
  };
  w.postMessage({ id: 1, op: 'trace', problem: DEF.id, source: DEF.listing, raw: RAW, together: true } satisfies JudgeRequest);
  return () => {
    over = true;
    clearTimeout(timer);
    w.terminate();
  };
}

/** A frame from the middle of the run with something happening in it, for the still picture. */
function midRun(view: View): number {
  const from = Math.floor(view.frames.length * 0.4);
  const hit = view.frames.findIndex((f, i) => i >= from && f.mark === 'swap');
  return hit === -1 ? from : hit;
}

export default function HomeStage({ heading }: { heading: 'h2' | 'h3' }) {
  const reduced = useMemo(() => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const [rec, setRec] = useState<Recorded | null | 'running'>('running');
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(!reduced);
  const [inView, setInView] = useState(true);
  const [seen, setSeen] = useState(() => typeof document === 'undefined' || !document.hidden);
  // The picture: WebGL where there is WebGL, else the simulation's own 2D scene, else none.
  const [mode, setMode] = useState<'gl' | '2d' | 'none'>(() => (canGL() ? 'gl' : '2d'));

  useEffect(
    () =>
      record((r) => {
        setRec(r);
        if (r !== null && r.blocks === null) setMode((m) => (m === 'gl' ? '2d' : m));
        // Reduced motion: a still from the middle of the run, until Play is pressed.
        if (r !== null && reduced) setAt(midRun(r.view));
      }),
    [reduced],
  );

  const view = rec === 'running' || rec === null ? null : rec.view;
  const blocks = rec === 'running' || rec === null ? null : rec.blocks;
  const last = view === null ? 0 : view.frames.length - 1;
  const frame = view?.frames[Math.min(at, last)];

  // ---- the scene follows the frame
  const root = useRef<HTMLElement | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const scene = useRef<Scene | null>(null);
  const gl = useRef<GLStage | null>(null);
  const shown = useRef(-1);
  const atNow = useRef(0);
  atNow.current = at;

  useEffect(() => {
    if (mode !== 'gl' || blocks === null || canvas.current === null) return;
    const el = canvas.current;
    let off = false;
    let made: GLStage | null = null;
    void import('./StageGL.js')
      .then((m) => {
        if (off) return;
        // The blocks are made from the first frame in which the list exists.
        const seed = blocks.find((f) => f.items.length > 0);
        if (seed === undefined) return setMode('2d');
        made = m.createStage(el, seed, () => setMode('2d'));
        const now = blocks[Math.min(atNow.current, blocks.length - 1)];
        if (now !== undefined) made.show(now, false);
        gl.current = made;
        shown.current = atNow.current;
      })
      .catch(() => {
        // No WebGL after all, or the 3D code did not arrive: the 2D scene draws the same run.
        if (!off) setMode('2d');
      });
    return () => {
      off = true;
      made?.destroy();
      gl.current = null;
    };
  }, [mode, blocks]);

  useEffect(() => {
    if (mode !== '2d' || view === null || canvas.current === null) return;
    let s: Scene;
    try {
      s = view.scene(canvas.current);
    } catch {
      // No picture can be drawn here; the code and the sentences still tell the run.
      setMode('none');
      return;
    }
    scene.current = s;
    shown.current = -1;
    const watch = new MutationObserver(() => s.refreshTheme());
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => {
      watch.disconnect();
      s.destroy();
      scene.current = null;
    };
  }, [mode, view]);

  useEffect(() => {
    if (view === null) return;
    // One step forward is shown as movement; any other jump is shown at once.
    const step = shown.current !== -1 && Math.abs(at - shown.current) === 1;
    if (scene.current !== null) scene.current.show(at, step && at > shown.current ? MOVE_MS : 0);
    const b = blocks?.[at];
    if (gl.current !== null && b !== undefined) gl.current.show(b, step);
    shown.current = at;
  }, [at, view, blocks]);

  // ---- it only runs while it can be seen
  useEffect(() => {
    if (root.current === null || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => setInView(entries.some((e) => e.isIntersecting)));
    io.observe(root.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    const onSeen = () => setSeen(!document.hidden);
    document.addEventListener('visibilitychange', onSeen);
    return () => document.removeEventListener('visibilitychange', onSeen);
  }, []);
  const awake = inView && seen;
  useEffect(() => {
    gl.current?.setAwake(awake);
  }, [awake, mode, blocks]);
  useEffect(() => {
    if (!playing || !awake || view === null) return;
    const done = at >= last;
    const t = setTimeout(() => setAt(done ? 0 : at + 1), done ? REST_MS : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, awake, view, at, last]);

  const title = createElement(heading, { className: 'stage__title', id: 'stage-h' }, DEF.title);
  const lines = useMemo(() => (rec === 'running' || rec === null ? DEF.listing : rec.source).replace(/\n+$/, '').split('\n'), [rec]);
  const drawn = rec !== null && mode !== 'none';
  const stat = (name: string) => frame?.stats.find(([n]) => n === name)?.[1] ?? null;
  const pad = (n: number) => String(n).padStart(2, '0');
  const size = blocks?.find((f) => f.items.length > 0)?.items.length ?? 0;

  return (
    // The stage is a dark screen in both themes: the blocks are lit against it.
    <section className="stage" ref={root} aria-labelledby="stage-h" data-theme="dark" data-state={rec === 'running' ? 'running' : rec === null ? 'failed' : 'ready'} data-view={mode}>
      <header className="stage__head">
        <p className="stage__tag">
          <i aria-hidden="true" />
          {rec === null ? 'Not running' : rec === 'running' ? 'Running the code' : playing && awake ? 'Running' : 'Paused'}
        </p>
        {title}
        <p className="stage__input">nums = [{RAW['nums'] ?? ''}]</p>
        {/* The readouts: where the run is, counted by the simulation's own model. */}
        <dl className="stage__read">
          <div>
            <dt>Step</dt>
            <dd>{view === null ? '--' : pad(Math.min(at, last) + 1)}<span> / {view === null ? '--' : pad(view.frames.length)}</span></dd>
          </div>
          <div>
            <dt>Line</dt>
            <dd>{frame === undefined ? '--' : pad(frame.line)}</dd>
          </div>
          <div>
            <dt>Comparisons</dt>
            <dd>{pad(Number(stat('Comparisons') ?? 0))}</dd>
          </div>
          <div>
            <dt>Swaps</dt>
            <dd>{pad(Number(stat('Swaps') ?? 0))}</dd>
          </div>
        </dl>
      </header>

      <div className="stage__body" data-drawn={drawn ? 'true' : 'false'}>
        {drawn && (
          <div className="stage__scene">
            {frame !== undefined ? (
              <canvas key={mode} ref={canvas} className="stage__canvas" role="img" aria-label={`${frame.caption.what} ${frame.summary}`} />
            ) : (
              <p className="stage__wait">Running the code…</p>
            )}
            {/* The positions of the list, under the blocks: real indices, not ornament. */}
            {mode === 'gl' && size > 0 && (
              <p className="stage__note" aria-hidden="true">
                <span>fig. 1</span> {size} elements, index 0 to {size - 1}, left to right
              </p>
            )}
          </div>
        )}
        <ol className="stage__code" aria-label={`${DEF.title}, the code that is running`}>
          {lines.map((text, i) => {
            const on = frame !== undefined && frame.line === i + 1;
            const indent = /^\s*/.exec(text)?.[0] ?? '';
            return (
              <li key={i} className="stage__line" data-active={on || undefined} aria-current={on ? 'step' : undefined}>
                <span className="stage__no">{i + 1}</span>
                <code className="stage__text">
                  <span className="stage__indent">{indent}</span>
                  {tokenize(text.slice(indent.length), 'javascript').map((t, k) => (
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

      {/* The sentence changes every step, so it is not announced: the canvas carries it as its name. */}
      <p className="stage__say">{rec === null ? 'The run could not be recorded in this browser. The problem page has the same simulation.' : frame === undefined ? '\u00a0' : frame.caption.what}</p>

      {/* The timeline: one tick for each recorded step, a taller one where two numbers were swapped. */}
      <footer className="stage__time">
        {view !== null && (
          <>
            <button type="button" className="stage__play" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause the simulation' : 'Play the simulation'}>
              <Icon name={playing ? 'pause' : 'play'} size={16} />
              {playing ? 'Pause' : 'Play'}
            </button>
            <div className="stage__rule" style={{ ['--n' as string]: String(view.frames.length) }}>
              <div className="stage__ticks" aria-hidden="true">
                {view.frames.map((f, i) => (
                  <i key={i} data-mark={f.mark ?? undefined} data-past={i <= at || undefined} data-now={i === at || undefined} />
                ))}
              </div>
              <input
                className="stage__scrub"
                type="range"
                min={1}
                max={view.frames.length}
                step={1}
                value={Math.min(at, last) + 1}
                aria-label="Step of the run"
                aria-valuetext={`Step ${Math.min(at, last) + 1} of ${view.frames.length}`}
                onChange={(e) => {
                  // Taking the timeline in hand stops the run where the hand leaves it.
                  setPlaying(false);
                  setAt(Number(e.target.value) - 1);
                }}
              />
            </div>
          </>
        )}
        <a className="stage__open" href={PROBLEM_HREF}>
          Open this problem
          <Icon name="chevron" size={16} />
        </a>
      </footer>
    </section>
  );
}
