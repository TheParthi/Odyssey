import { Icon } from '@odyssey/ui';
import { useEffect, useMemo, useState } from 'react';
import { CODE, MAX_NUMBERS, TOP, readNumbers, trace } from './trace.js';
import './Stage.css';

const FIRST = [42, 17, 68, 25, 91, 53];
const STEP_MS = 1100;
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A short program running: the line it is on, the number it is looking at, what it remembers, and
 * one sentence for somebody who has never read code. Plain HTML, so there is nothing to wait for.
 * Pressing a bar makes that number bigger; typing replaces the list. Both run the program again.
 */
export function Stage() {
  const [text, setText] = useState(FIRST.join(', '));
  const [numbers, setNumbers] = useState<ReadonlyArray<number>>(FIRST);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(() => !still());
  const steps = useMemo(() => trace(numbers), [numbers]);
  const step = steps[Math.min(i, steps.length - 1)] ?? steps[0];
  const last = i >= steps.length - 1;
  const bad = readNumbers(text) === null;

  useEffect(() => {
    if (!playing) return;
    // The answer stays up for a while before the program starts again.
    const t = setTimeout(() => setI((n) => (n >= steps.length - 1 ? 0 : n + 1)), last ? STEP_MS * 3 : STEP_MS);
    return () => clearTimeout(t);
  }, [playing, i, steps, last]);

  if (step === undefined) return null;
  const take = (next: ReadonlyArray<number>) => {
    setNumbers(next);
    setI(0);
  };
  const raise = (k: number) => {
    const next = numbers.map((n, j) => (j === k ? (n >= TOP ? 5 : Math.min(TOP, n + 15)) : n));
    setText(next.join(', '));
    take(next);
  };
  const go = (to: number) => {
    setPlaying(false);
    setI(Math.max(0, Math.min(steps.length - 1, to)));
  };
  const top = Math.max(...numbers);

  return (
    <div className="demo">
      <ol className="demo__code" aria-label="The program">
        {CODE.map((c, n) => (
          <li key={n} className="demo__line" data-on={n === step.line || undefined}>
            <code>{c}</code>
          </li>
        ))}
      </ol>

      <div className="demo__show">
        <div className="demo__bars" role="group" aria-label="The numbers. Press one to make it bigger." style={{ ['--n' as string]: String(numbers.length) }}>
          {numbers.map((n, k) => (
            <button
              key={k}
              type="button"
              className="demo__bar"
              data-at={step.at === k || undefined}
              data-best={step.best === k || undefined}
              style={{ ['--h' as string]: String(n / top) }}
              aria-label={`${String(n)}${step.best === k ? ', the biggest so far' : ''}`}
              onClick={() => raise(k)}
            >
              <span className="demo__fill" />
              <span className="demo__n">{n}</span>
            </button>
          ))}
        </div>
        <p className="demo__best">
          <code>biggest</code>
          <span className="demo__best-n">{numbers[step.best]}</span>
        </p>
      </div>

      <p className="demo__say" aria-live={playing ? 'off' : 'polite'}>
        {step.say}
      </p>

      <div className="demo__foot">
        <div className="demo__keys">
          <button type="button" className="demo__key" aria-label="One step back" disabled={i === 0} onClick={() => go(i - 1)}>
            <Icon name="step-back" size={18} />
          </button>
          <button type="button" className="demo__key" aria-label={playing ? 'Pause' : 'Play'} onClick={() => setPlaying((p) => !p)}>
            <Icon name={playing ? 'pause' : 'play'} size={18} />
          </button>
          <button type="button" className="demo__key" aria-label="One step forward" disabled={last} onClick={() => go(i + 1)}>
            <Icon name="step-forward" size={18} />
          </button>
        </div>
          <label className="demo__own">
            <span>Your own numbers</span>
            <input
              value={text}
              inputMode="numeric"
              maxLength={40}
              aria-invalid={bad}
              aria-describedby="demo-own-hint"
              onChange={(e) => {
                setText(e.target.value);
                const next = readNumbers(e.target.value);
                if (next !== null) take(next);
              }}
            />
            <span className="demo__hint" id="demo-own-hint">
              {bad ? `Type 2 to ${String(MAX_NUMBERS)} whole numbers from 1 to ${String(TOP)}, with commas.` : 'Type here, or press a bar.'}
            </span>
          </label>
      </div>
    </div>
  );
}
