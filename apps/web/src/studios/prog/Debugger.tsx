import type { RunResult, Step } from '@odyssey/engine-prog';
import { Button, Select } from '@odyssey/ui';
import { useEffect, useState } from 'react';
import './Debugger.css';

/** Milliseconds between steps while playing. Slow enough to read a line and its variables. */
const SPEEDS: ReadonlyArray<readonly [string, number]> = [
  ['Slow', 1200],
  ['Normal', 600],
  ['Fast', 250],
];

/**
 * The debugger: the program's own execution, walked one statement at a time.
 *
 * This is the Programming Studio's reason to exist as a studio rather than a page of lessons.
 * A beginner's model of a program is a list of instructions; what they cannot see is the
 * *state* between them, and that is where every misconception lives — the variable that was
 * never updated, the function that returned early, the recursion they do not believe in.
 *
 * Every frame below was emitted by the interpreter as it executed. Nothing is interpolated
 * between steps, and nothing is predicted: the stack shown at step 14 is the stack that
 * existed at step 14.
 */
export function Debugger({
  result,
  source,
  index,
  onSeek,
  onNudge,
}: {
  result: RunResult;
  source: string;
  index: number;
  onSeek: (next: number) => void;
  onNudge: (delta: number) => void;
}) {
  const steps = result.steps;
  const [playing, setPlaying] = useState(false);
  // A learner who asked for less motion gets the slowest default; Play is still theirs to press.
  const [delay, setDelay] = useState(() =>
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches ? 1200 : 600,
  );
  const atEnd = index >= steps.length - 1;
  useEffect(() => {
    if (!playing) return undefined;
    if (atEnd) {
      setPlaying(false);
      return undefined;
    }
    const t = setTimeout(() => { onNudge(1); }, delay);
    return () => { clearTimeout(t); };
  }, [playing, atEnd, delay, index, onNudge]);
  // A new run replaces the steps: never keep playing through a program that is no longer there.
  useEffect(() => { setPlaying(false); }, [result]);
  const runState = playing ? 'playing' : result.fault !== null && atEnd ? 'failed' : atEnd ? 'done' : 'paused';
  if (steps.length === 0) {
    return (
      <p className="dbg__none">
        This program produced no steps to walk — it may be empty, or it may have failed before
        anything ran.
      </p>
    );
  }

  const clamped = Math.min(Math.max(0, index), steps.length - 1);
  const step = steps[clamped] as Step;
  const lines = source.split('\n');
  const frames = step.stack;
  const innermost = frames[frames.length - 1];

  return (
    <div className="dbg">
      <div className="dbg__controls">
        <Button onClick={() => { setPlaying(false); onSeek(0); }} disabled={clamped === 0 && !playing}>
          Reset
        </Button>
        <Button onClick={() => { setPlaying(false); onNudge(-1); }} disabled={clamped === 0}>
          Back
        </Button>
        <Button onClick={() => { setPlaying(false); onNudge(1); }} disabled={atEnd}>
          Forward
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            if (atEnd && !playing) onSeek(0);
            setPlaying(!playing);
          }}
          aria-pressed={playing}
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Select
          label="Speed"
          value={String(delay)}
          onChange={(v) => { setDelay(Number(v)); }}
          options={SPEEDS.map(([name, ms]) => ({ value: String(ms), label: name }))}
        />
        <input
          className="dbg__range"
          type="range"
          min={0}
          max={steps.length - 1}
          step={1}
          value={clamped}
          aria-label={`Step ${String(clamped + 1)} of ${String(steps.length)}`}
          onChange={(e) => { setPlaying(false); onSeek(Number(e.currentTarget.value)); }}
        />
      </div>
      <p className="dbg__state" data-state={runState} aria-live="polite">
        {runState === 'playing'
          ? 'Playing: each line below runs in the order the interpreter ran it.'
          : runState === 'failed'
            ? `This run stopped at line ${String(result.fault?.line ?? step.line)}: ${result.fault?.message ?? 'it failed.'}`
            : runState === 'done'
              ? 'The program has finished. Press Play to watch it again, or step back through it.'
              : 'Paused. Step forward, or press Play to watch it run.'}
      </p>
      <p className="dbg__where">
        <span className="dbg__count u-mono">
          step {clamped + 1} / {steps.length}
        </span>
        <span className="dbg__line u-mono">line {step.line}</span>
        <span className="dbg__label">{step.label}</span>
      </p>

      {result.steps.length < result.stepsTaken && (
        <p className="dbg__capped">
          {`This program executed ${result.stepsTaken.toLocaleString()} statements; the first ${String(steps.length)} are recorded here. Recording all of them would cost more memory than a lesson should.`}
        </p>
      )}

      {/*
        `tabIndex={0}` because the listing scrolls horizontally and vertically: a scrollable
        region that cannot be focused cannot be scrolled by keyboard at all (WCAG 2.1.1 and
        2.1.3). Caught by the axe audit, which is the same defect the SQL studio's schema
        panel had — worth noting that it recurred in new code written after that fix.
      */}
      <ol
        className="dbg__code"
        aria-label="Program, with the current line marked"
        tabIndex={0}
      >
        {lines.map((text, i) => (
          <li
            className="dbg__code-line"
            key={i}
            data-current={i + 1 === step.line}
            aria-current={i + 1 === step.line ? 'step' : undefined}
          >
            <span className="dbg__ln u-mono">{i + 1}</span>
            <span className="dbg__src u-mono">{text === '' ? ' ' : text}</span>
          </li>
        ))}
      </ol>

      <section className="dbg__block" aria-labelledby="dbg-out">
        <h3 className="dbg__h" id="dbg-out">
          Printed so far
        </h3>
        {step.outputLines === 0 ? (
          <p className="dbg__empty">Nothing has been printed yet at this point.</p>
        ) : (
          <ol className="dbg__out">
            {result.output.slice(0, step.outputLines).map((line, i) => (
              <li className="u-mono" key={i}>
                {line}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="dbg__block" aria-labelledby="dbg-vars">
        <h3 className="dbg__h" id="dbg-vars">
          Variables in {innermost?.fn ?? 'the program'}
        </h3>
        {innermost === undefined || innermost.vars.length === 0 ? (
          <p className="dbg__empty">Nothing has been given a name yet at this point.</p>
        ) : (
          <dl className="dbg__vars">
            {innermost.vars.map(([name, value]) => (
              <div className="dbg__var" key={name}>
                <dt className="u-mono">{name}</dt>
                <dd className="u-mono">{value.text}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="dbg__block" aria-labelledby="dbg-stack">
        <h3 className="dbg__h" id="dbg-stack">
          Call stack
        </h3>
        <ol className="dbg__stack">
          {[...frames].reverse().map((f, i) => (
            <li className="dbg__frame" key={`${f.fn}-${String(i)}`} data-innermost={i === 0}>
              <span className="u-mono">{f.fn}</span>
              <span className="dbg__frame-line">line {f.line}</span>
            </li>
          ))}
        </ol>
        {frames.length > 1 && (
          <p className="dbg__note">
            The innermost call is at the top. Each entry is a function that has started and not
            yet finished — which is why a recursive function appears more than once.
          </p>
        )}
      </section>
    </div>
  );
}
