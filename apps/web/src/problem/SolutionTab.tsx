import { useState } from 'react';
import { LeftTabs } from './LeftTabs.js';
import { SimulationFrame } from './SimulationFrame.js';
import { SolutionReveal } from './SolutionReveal.js';
import type { SolutionTabSpec } from './types.js';

/**
 * The Solution tab: approaches (only the ones that exist), each with its simulation and its
 * complexity, behind the attempt gate.
 */
export function SolutionTab({ spec, attempted, onReveal }: { spec: SolutionTabSpec; attempted: boolean; onReveal?: () => void }) {
  const [key, setKey] = useState(spec.approaches[0]?.key ?? '');
  return (
    <SolutionReveal attempted={attempted} {...(onReveal === undefined ? {} : { onReveal })}>
      {() => (
        <div className="psol">
          <LeftTabs
            label="Approaches"
            value={key}
            onChange={setKey}
            tabs={spec.approaches.map((a) => ({
              id: a.key,
              label: a.name,
              render: () => (
                <div className="psol__approach">
                  <SimulationFrame
                    key={a.key}
                    heading={`${a.name}: ${a.complexity.time} time, ${a.complexity.space} space`}
                    listing={a.listing}
                    notes={a.notes}
                    inputs={spec.inputs}
                    simulate={a.simulate}
                    {...(spec.renderPicture === undefined ? {} : { renderPicture: spec.renderPicture })}
                  />
                  <section className="psol__complexity">
                    <h4 className="pprob__h">Complexity</h4>
                    <dl className="pio">
                      <div className="pio__row">
                        <dt>Time</dt>
                        <dd className="u-mono">{a.complexity.time}</dd>
                      </div>
                      <div className="pio__row">
                        <dt>Space</dt>
                        <dd className="u-mono">{a.complexity.space}</dd>
                      </div>
                      <div className="pio__row">
                        <dt>Why</dt>
                        <dd>{a.complexity.reason}</dd>
                      </div>
                    </dl>
                  </section>
                </div>
              ),
            }))}
          />
        </div>
      )}
    </SolutionReveal>
  );
}
