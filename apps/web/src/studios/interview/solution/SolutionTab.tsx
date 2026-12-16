import { analyse, type sdInterview } from '@odyssey/engine-sysdesign';
import { Button } from '@odyssey/ui';
import { useMemo, useState } from 'react';
import { useTimedLock } from '../../../practice/index.js';
import { SimShell } from '../../../sim/SimShell.js';
import { PartPicture } from '../canvas/PartPicture.js';
import { PART } from '../canvas/parts.js';
import { FIRST } from './first.js';
import { SECOND } from './second.js';
import { columnsOf, focusOf, kindOf, propFor, solutionView } from './solutionView.js';
import { THIRD } from './third.js';
import type { Solution } from './types.js';
import './solution.css';

type Prompt = sdInterview.InterviewPrompt;

export const SOLUTIONS: Readonly<Record<string, Solution>> = { ...FIRST, ...SECOND, ...THIRD };

const NUM = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });

/** The kind of thing a part is, for someone who has never heard its name. */
function whatItIs(design: Prompt['architecture'], sol: Solution, id: string): string {
  const kind = kindOf(design, sol, id);
  if (kind === null) return 'Someone or something our system talks to. It is not one of our own parts.';
  if (kind === 'client') return id === design.entry ? 'The place where the requests come from.' : PART.client.job;
  // Some fast memory is the only home of what it keeps, so it is not a copy of anything.
  if (kind === 'cache' && design.components.find((c) => c.id === id)?.hitRate === undefined) return 'Shared memory. It is very fast, and all the servers use the same one.';
  return `${PART[kind].name}. ${PART[kind].job}`;
}

/** What a part is, what it does here, and what breaks without it. */
function PartStoryText({ prompt, sol, id }: { prompt: Prompt; sol: Solution; id: string }) {
  const p = sol.parts[id]!;
  return (
    <dl className="isol__facts">
      <div>
        <dt>What it is</dt>
        <dd>{whatItIs(prompt.architecture, sol, id)}</dd>
      </div>
      <div>
        <dt>What it does here</dt>
        <dd>{p.does}</dd>
      </div>
      <div>
        <dt>{p.outsideAfter === undefined ? 'Without it' : 'Why it is in the picture'}</dt>
        <dd>{p.without}</dd>
      </div>
    </dl>
  );
}

/** The finished design, told: two stories to watch, then every part and why it is there. */
export function SolutionTab({ prompt, onWatch }: { prompt: Prompt; onWatch: (run: number) => void }) {
  const { locked } = useTimedLock();
  const sol = SOLUTIONS[prompt.id];
  const loads = useMemo(() => new Map(analyse(prompt.architecture).loads.map((l) => [l.id, l])), [prompt]);
  if (sol === undefined) return null;
  if (locked) return <p className="iprompt__muted">The solution is hidden while a timed session runs.</p>;
  const design = prompt.architecture;
  return (
    <div className="isol">
      <section aria-labelledby="isol-idea">
        <h3 id="isol-idea" className="iprompt__h3">
          The idea
        </h3>
        <p className="u-measure">{sol.goal}</p>
        <p className="u-measure">{sol.idea}</p>
      </section>
      <section aria-labelledby="isol-watch">
        <h3 id="isol-watch" className="iprompt__h3">
          Watch it work
        </h3>
        <ul className="isol__runs">
          {sol.runs.map((r, i) => (
            <li key={r.name} className="isol__run">
              <div>
                <h4 className="isol__name">{r.name}</h4>
                <p>{r.about}</p>
              </div>
              <Button variant={i === 0 ? 'primary' : 'secondary'} onClick={() => onWatch(i)} aria-label={`Watch: ${r.name}`}>
                Watch
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="isol-parts">
        <h3 id="isol-parts" className="iprompt__h3">
          Every part, and why it is there
        </h3>
        <ul className="isol__parts">
          {columnsOf(design, sol)
            .flat()
            .map((id) => {
              const load = loads.get(id);
              const c = design.components.find((x) => x.id === id);
              return (
                <li key={id} className="isol__part">
                  <div className="isol__pic">
                    <PartPicture prop={propFor(design, sol, id)} />
                  </div>
                  <div>
                    <h4 className="isol__name">{sol.parts[id]!.name}</h4>
                    <PartStoryText prompt={prompt} sol={sol} id={id} />
                    {c !== undefined && c.id !== design.entry && load !== undefined && (
                      <p className="iprompt__note">
                        At the busiest time about {NUM.format(load.rps)} requests a second reach it. It runs {NUM.format(c.replicas)} {c.replicas === 1 ? 'copy' : 'copies'}, {NUM.format(load.utilisation * 100)}% busy. Worked out from this design’s numbers, not measured.
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
        </ul>
      </section>
    </div>
  );
}

/** The finished design at work, full screen: the story on the right, the part at work explained on the left. */
export function SolutionSim({ prompt, first, onClose }: { prompt: Prompt; first: number; onClose: () => void }) {
  const [choice, setChoice] = useState(first);
  const sol = SOLUTIONS[prompt.id]!;
  const run = sol.runs[choice]!;
  const view = useMemo(() => solutionView(prompt.architecture, sol, run), [prompt, sol, run]);
  return (
    <SimShell
      title={prompt.source.title}
      mode="The finished design at work"
      studio="sysdesign"
      source=""
      lang="javascript"
      run={view}
      loading={false}
      onClose={onClose}
      explain={(at) => {
        const step = run.steps[at - 1];
        if (step === undefined)
          return (
            <>
              <div className="simx__part">
                <h3 className="simx__head">What we want</h3>
                <p>{sol.goal}</p>
              </div>
              <div className="simx__part">
                <h3 className="simx__head">The idea</h3>
                <p>{sol.idea}</p>
              </div>
            </>
          );
        const id = focusOf(step);
        return (
          <div className="simx__part isol__now">
            <h3 className="simx__head">The part at work</h3>
            <div className="isol__pic">
              <PartPicture key={id} prop={propFor(prompt.architecture, sol, id)} tint={step.bad ? 'bad' : null} />
            </div>
            <p className="isol__name">{sol.parts[id]!.name}</p>
            <PartStoryText prompt={prompt} sol={sol} id={id} />
          </div>
        );
      }}
      inputs={
        <label className="simws__field">
          <span>Story</span>
          <select value={choice} onChange={(e) => setChoice(Number(e.target.value))}>
            {sol.runs.map((r, i) => (
              <option key={r.name} value={i}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      }
    />
  );
}
