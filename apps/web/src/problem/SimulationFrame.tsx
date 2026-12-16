import type { Viz } from '@odyssey/engine-dsa/algo';
import { StateMessage } from '@odyssey/ui';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodePanel } from '../studios/dsa/bank/CodePanel.js';
import { Player } from '../studios/dsa/bank/Player.js';
import { VizView } from '../studios/dsa/bank/VizView.js';
import '../studios/dsa/bank/bank.css';
import type { LineNoteLike, Raw, SimResult, SimStep } from './types.js';

export const STEP_BUDGET = 20_000;

type Phase = { kind: 'loading' } | { kind: 'done'; result: SimResult } | { kind: 'fault'; message: string };

/**
 * The one bold element of the problem page: code with the current line lit, the picture, and the
 * variables, in one frame driven by one player. It wraps the DSA bank's existing Player, CodePanel
 * and VizView; other studios draw their own picture through `renderPicture`.
 *
 * Every step shown was recorded by the engine. Nothing is interpolated between steps.
 */
export function SimulationFrame({
  listing,
  notes,
  inputs,
  simulate,
  renderPicture,
  heading,
}: {
  listing: string;
  notes: ReadonlyArray<LineNoteLike>;
  /** The inputs the learner can pick. At least one. */
  inputs: ReadonlyArray<{ readonly name: string; readonly raw: Raw }>;
  simulate: (raw: Raw) => SimResult | Promise<SimResult>;
  renderPicture?: (step: SimStep) => ReactNode;
  /** Shown as the frame's title, e.g. "Brute force · O(n²) time · O(1) space". */
  heading?: ReactNode;
}) {
  const ids = useId();
  const [inputIndex, setInputIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' });
  const [step, setStep] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const request = useRef(0);
  const raw = inputs[inputIndex]?.raw;

  useEffect(() => {
    if (raw === undefined) return;
    const mine = ++request.current;
    setPhase({ kind: 'loading' });
    setStep(0);
    setPinned(null);
    Promise.resolve()
      .then(() => simulate(raw))
      .then(
        (result) => {
          if (request.current === mine) setPhase({ kind: 'done', result });
        },
        (e: unknown) => {
          if (request.current === mine) setPhase({ kind: 'fault', message: e instanceof Error ? e.message : String(e) });
        },
      );
  }, [raw, simulate]);

  const steps = phase.kind === 'done' && phase.result.kind === 'steps' ? phase.result.steps : [];
  const current = steps[Math.min(step, steps.length - 1)];
  const previous = step > 0 ? steps[step - 1] : undefined;
  const changed = new Set(current?.vars.filter(([k, v]) => previous !== undefined && previous.vars.find(([pk]) => pk === k)?.[1] !== v).map(([k]) => k) ?? []);

  return (
    <section className="psim" aria-labelledby={`${ids}-h`}>
      <header className="psim__head">
        <h4 id={`${ids}-h`} className="psim__title">
          {heading ?? 'Simulation'}
        </h4>
        {inputs.length > 1 && (
          <label className="psim__picker">
            <span>Input</span>
            <select className="psim__select" value={inputIndex} onChange={(e) => setInputIndex(Number(e.target.value))}>
              {inputs.map((x, i) => (
                <option key={x.name} value={i}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      <div className="psim__body">
        {phase.kind === 'loading' && (
          <div className="psim__state">
            <StateMessage kind="loading" heading="Running on this input…" />
          </div>
        )}
        {phase.kind === 'fault' && (
          <div className="psim__state">
            <StateMessage kind="fault" heading="The simulation could not run" next="Pick another input, or read the solution's line-by-line notes below.">
              <p>{phase.message}</p>
            </StateMessage>
          </div>
        )}
        {phase.kind === 'done' && phase.result.kind === 'refused' && (
          <div className="psim__state">
            <StateMessage kind="refusal" heading="This input is not simulated">
              <p>{phase.result.message}</p>
            </StateMessage>
          </div>
        )}
        {phase.kind === 'done' && phase.result.kind === 'disagree' && (
          <div className="psim__state">
            <StateMessage kind="fault" heading="The recorded run and the reference answer disagree" next="This is a defect in Odyssey, not in your understanding. Pick another input.">
              <p>{phase.result.message}</p>
            </StateMessage>
          </div>
        )}
        {phase.kind === 'done' && phase.result.kind === 'steps' && current === undefined && (
          <div className="psim__state">
            <StateMessage kind="empty" heading="This run recorded no steps" next="Pick another input." />
          </div>
        )}
        {current !== undefined && (
          <>
            <div className="psim__stage">
              <div className="psim__code">
                <CodePanel listing={listing} notes={notes} activeLine={current.line} pinned={pinned} onPin={setPinned} />
              </div>
              <div className="psim__side">
                <div className="psim__picture">{renderPicture !== undefined ? renderPicture(current) : <VizView viz={current.picture as Viz} />}</div>
                {current.vars.length > 0 && (
                  <table className="psim__vars">
                    <caption className="u-visually-hidden">Variables after this step</caption>
                    <tbody>
                      {current.vars.map(([k, v]) => (
                        <tr key={k} data-changed={changed.has(k) || undefined}>
                          <th scope="row">{k}</th>
                          <td className="u-mono">
                            {v}
                            {changed.has(k) && <span className="u-visually-hidden"> (changed)</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {/* The explanation and the controls belong beside the code, not under it: in a
                    bottom panel the learner must see the line, the picture and Next together. */}
                <p className="psim__explain" aria-live="polite">
                  {current.explain}
                </p>
                {phase.kind === 'done' && phase.result.kind === 'steps' && phase.result.truncated && (
                  <p className="psim__banner" role="note">
                    Stopped after {STEP_BUDGET.toLocaleString('en')} steps. No answer is claimed.
                  </p>
                )}
              </div>
            </div>
            {/* The controls run the full width under both columns: they are the frame's, not the
                picture's, and in a narrow column their buttons would wrap into a block. */}
            <Player count={steps.length} index={step} onSeek={setStep} />
          </>
        )}
      </div>
      <p className="psim__foot">Every step was recorded as the code ran on this input. Nothing between two steps is drawn.</p>
    </section>
  );
}
