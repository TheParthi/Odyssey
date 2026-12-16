import type { AlgorithmDef } from '@odyssey/engine-dsa/algo';
import { Button, Icon } from '@odyssey/ui';
import { useContext, useEffect, useState } from 'react';
import { RichText } from '../../../learning/RichText.js';
import { SimOpenContext } from '../../../sim/SimWorkspace.js';
import { tokenize } from '../../../sim/highlight.js';
import { loadRefs, type RefSet } from '../../../sim/refSources.js';
import { CodePanel } from './CodePanel.js';

type SolLang = 'javascript' | 'java' | 'cpp' | 'python';
const LANGS: ReadonlyArray<{ id: SolLang; name: string }> = [
  { id: 'java', name: 'Java' },
  { id: 'cpp', name: 'C++' },
  { id: 'python', name: 'Python' },
  { id: 'javascript', name: 'JavaScript' },
];
const isLang = (v: string | undefined): v is SolLang => LANGS.some((l) => l.id === v);

/**
 * The Solution tab, in reading order: choose an approach, read its name, idea and cost, open its
 * simulation, then read its code line by line. The thinking that applies to every approach (the
 * key idea, the brute-force starting point, what to say in an interview) closes the tab.
 *
 * Nothing runs here. The simulation is the full-screen one (`SimWorkspace`), which has its own
 * input, approach and language controls; this tab leads to it with one action for the chosen
 * approach, so no control is offered twice.
 *
 * Every sentence shown is the problem's own (`def.teaching`, `def.approaches`, `def.complexity`):
 * each one appears once, so the optimal idea is in the Optimal panel and not repeated below it.
 */
export function SolutionPanel({ def, preferred }: { def: AlgorithmDef<never, never>; preferred?: string }) {
  // The language of the listing: the one the learner is writing in, until they choose another here.
  const [lang, setLang] = useState<SolLang>(isLang(preferred) ? preferred : 'javascript');
  // The verified Java, C++ and Python solutions are fetched once, when one of them is first asked for.
  const [refs, setRefs] = useState<RefSet | null>(null);
  useEffect(() => {
    if (lang === 'javascript' || refs !== null) return;
    let live = true;
    void loadRefs(def.id).then((r) => {
      if (live) setRefs(r);
    });
    return () => {
      live = false;
    };
  }, [lang, refs, def.id]);
  const openSim = useContext(SimOpenContext);
  const approaches = def.approaches ?? [];
  // An index into def.approaches (brute, then better), or -1 for the definition itself, which is
  // always the optimal one. Problems without approaches have only -1.
  const [approach, setApproach] = useState(-1);
  const shown = approach >= 0 ? approaches[approach] : undefined;
  const listing = shown?.listing ?? def.listing;
  const notes = shown?.notes ?? def.notes;
  const complexity = shown?.complexity ?? def.complexity;
  const t = def.teaching;
  const options = [...approaches.map((a, i) => ({ index: i, label: a.key === 'brute' ? 'Brute force' : 'Better', name: a.name })), { index: -1, label: 'Optimal', name: def.optimalName ?? '' }];
  const chosen = options.find((o) => o.index === approach) ?? (options[options.length - 1] as (typeof options)[number]);

  // The line whose explanation is open: the first explained line, until the learner picks another.
  const [picked, setPicked] = useState<number | null>(null);
  const firstNoted = notes.reduce<number | null>((min, n) => (min === null || n.line < min ? n.line : min), null);
  const line = picked !== null && notes.some((n) => n.line === picked) ? picked : firstNoted;

  const langName = LANGS.find((l) => l.id === lang)?.name ?? '';
  const refKey = shown === undefined ? 'optimal' : shown.key === 'brute' ? 'brute' : 'better';
  const foreign = lang === 'javascript' ? undefined : refs?.[lang]?.[refKey];

  const choose = (index: number) => {
    setApproach(index);
    setPicked(null);
  };

  return (
    <div className="bsol">
      {options.length > 1 && (
        <fieldset className="bsol__pick">
          <legend className="bsol__legend">Choose an approach</legend>
          <div className="bsol__options">
            {options.map((o) => (
              <label key={o.index} className="bsol__option" data-selected={approach === o.index || undefined}>
                <input type="radio" className="bsol__radio" name={`approach-${def.id}`} checked={approach === o.index} onChange={() => choose(o.index)} />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <section className="bsol__chosen" aria-label={`${chosen.label} approach`}>
        <h3 className="bsol__name">{chosen.name !== '' ? chosen.name : chosen.label}</h3>
        <p className="bsol__idea u-measure">
          <RichText>{shown !== undefined ? shown.idea : t.optimal}</RichText>
        </p>
        <dl className="pio bsol__cost" aria-label="Cost">
          <div className="pio__row">
            <dt>Time</dt>
            <dd className="u-mono">{complexity.time}</dd>
          </div>
          <div className="pio__row">
            <dt>Extra space</dt>
            <dd className="u-mono">{complexity.space}</dd>
          </div>
          <div className="pio__row">
            <dt>Why</dt>
            <dd>
              <RichText>{complexity.reason}</RichText>
            </dd>
          </div>
        </dl>
        {openSim !== null && (
          <div className="bsol__go">
            <Button variant="secondary" onClick={() => openSim({ kind: 'solution', approach })}>
              <Icon name="play" size={18} />
              Simulate {chosen.label.toLowerCase()}
            </Button>
            <p className="bsol__go-note">Opens the full-screen simulation: this code, one step at a time, on an example or your own input.</p>
          </div>
        )}
      </section>

      <section className="bsol__section" aria-labelledby={`bsol-code-${def.id}`}>
        <h3 className="bsol__h" id={`bsol-code-${def.id}`}>
          The code, line by line
        </h3>
        <div className="bsol__lang">
          <label className="bsol__lang-label" htmlFor={`bsol-lang-${def.id}`}>
            Language
          </label>
          <select id={`bsol-lang-${def.id}`} className="bsol__lang-select" value={lang} onChange={(e) => setLang(e.target.value as SolLang)}>
            {LANGS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        {lang === 'javascript' ? (
          <>
            <CodePanel listing={listing} notes={notes} activeLine={line} pinned={null} onPin={(n) => setPicked(n)} />
            <p className="bsol__note u-measure">
              This is the code the run executes, in JavaScript. The tests run this exact text on every example and 150 generated inputs and check it against a brute-force answer. Choose any line to read what it does, why it is there, how
              it changes the state, why it was written this way rather than another, and when you would use the same move.
            </p>
          </>
        ) : refs === null ? (
          <p className="bsol__note" role="status">
            Loading the {langName} solution…
          </p>
        ) : foreign === undefined ? (
          <p className="bsol__note u-measure" role="status">
            There is no {langName} version of this approach yet. Choose JavaScript to read this approach, or choose Optimal.
          </p>
        ) : (
          <>
            <ol className="bsol__listing" aria-label={`Solution listing, ${langName}`}>
              {foreign.replace(/\n+$/, '').split('\n').map((text, i) => (
                <li key={i} className="bsol__listing-line">
                  <span className="bsol__listing-no" aria-hidden="true">
                    {i + 1}
                  </span>
                  <code className="simws__text">
                    {tokenize(text === '' ? ' ' : text, lang).map((tk, k) => (
                      <span key={k} data-tok={tk.kind}>
                        {tk.text}
                      </span>
                    ))}
                  </code>
                </li>
              ))}
            </ol>
            <p className="bsol__note u-measure">
              This is the {langName} solution for this approach, checked against the same tests. The line-by-line explanations are written for the JavaScript listing; the steps are the same in every language. Press Simulate to watch
              this {langName} code run.
            </p>
          </>
        )}
      </section>

      <section className="bsol__section" aria-labelledby={`bsol-think-${def.id}`}>
        <h3 className="bsol__h" id={`bsol-think-${def.id}`}>
          How to think about it
        </h3>
        <ol className="bsol__path">
          <li className="bsol__stop">
            <h4 className="bsol__stop-h">The key idea</h4>
            <p className="u-measure">
              <RichText>{t.intuition}</RichText>
            </p>
          </li>
          <li className="bsol__stop">
            <h4 className="bsol__stop-h">Brute force</h4>
            <p className="u-measure">
              <RichText>{t.bruteForce}</RichText>
            </p>
          </li>
          <li className="bsol__stop">
            <h4 className="bsol__stop-h">In an interview</h4>
            <p className="u-measure">
              <RichText>{t.interview}</RichText>
            </p>
          </li>
        </ol>
      </section>
    </div>
  );
}
