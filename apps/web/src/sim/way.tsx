import { useState, type ReactNode } from 'react';

/** How a solution is watched: told in plain words, or with its code. */
export type Way = 'explain' | 'code';

/** The last choice, kept while the site is open. Nobody has to read code unless they ask for it. */
let last: Way = 'explain';

export function useWay(): readonly [Way, (w: Way) => void] {
  const [way, set] = useState<Way>(last);
  return [
    way,
    (w) => {
      last = w;
      set(w);
    },
  ];
}

/** How long a step stays on screen: long enough to be read aloud at an easy pace. */
export const holdFor = (...texts: ReadonlyArray<string>): number => Math.min(9000, Math.max(2200, texts.join(' ').length * 48));

export function WaySwitch({ way, onChange }: { way: Way; onChange: (w: Way) => void }) {
  return (
    <div className="simws__seg" role="group" aria-label="How to show it">
      {(['explain', 'code'] as const).map((w) => (
        <button key={w} type="button" className="simws__segbtn" aria-pressed={way === w} onClick={() => onChange(w)}>
          {w === 'explain' ? 'Explain simply' : 'Show the code'}
        </button>
      ))}
    </div>
  );
}

/** The side panel of an explained run. `children` is what changes from step to step. */
export function Explained({ goal, idea, words, children }: { goal: string; idea: string; words: ReadonlyArray<readonly [string, string]>; children?: ReactNode }) {
  return (
    <>
      <div className="simx__part">
        <h3 className="simx__head">What we want</h3>
        <p>{goal}</p>
      </div>
      {idea !== '' && (
        <div className="simx__part">
          <h3 className="simx__head">How we do it</h3>
          <p>{idea}</p>
        </div>
      )}
      {children}
      {words.length > 0 && (
        <div className="simx__part">
          <h3 className="simx__head">New words</h3>
          <dl className="simx__words">
            {words.map(([w, m]) => (
              <div key={w}>
                <dt>{w}</dt>
                <dd>{m}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  );
}
