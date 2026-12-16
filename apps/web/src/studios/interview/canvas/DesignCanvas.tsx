import { assumptions, check, evaluationAssumptions, validateDesign, type CheckResult, type Design, type PromptTargets } from '@odyssey/engine-sysdesign';
import { modelled } from '@odyssey/provenance';
import { Button, ProvenanceMark, StateMessage, TaggedValue } from '@odyssey/ui';
import { useMemo, useState } from 'react';
import { Builder } from './Builder.js';
import { Diagram, nodeState } from './Diagram.js';
import { emptyDesign, labelOf, starterDesign } from './edit.js';
import { FailureLab } from './FailureLab.js';
import { StateMark, STATE_WORD, VerdictBadge } from './marks.js';
import { Studio } from './Studio.js';
import type { At } from './parts.js';
import { loadSaved, save, type Saved } from './store.js';
import { EVIDENCE_LABEL, evidenceValue, fmt, ms, nines, pct, summarise, TARGET_NAME, versus } from './verdicts.js';
import './canvas.css';
import './studio.css';

/**
 * S-3 / S-4 / S-4b: the learner builds their own design for one interview prompt and checks it
 * against the prompt's brief. The studio (a board) comes first; every number, field and what-if
 * behind it is one press away under it. A prompt nobody has worked on opens on an empty board. Every number below the brief is computed by the engine's stated
 * model and labelled `modelled`; the assumptions are one button away at the top.
 */

const NOWHERE: Readonly<Record<string, At>> = {};
const WHY = 'the stated queueing model at the brief\'s peak, from the replicas, work times, shares, availabilities and unit costs in your design';

export function DesignCanvas({ promptId, starter, brief, big = false }: { promptId: string; starter: Design; brief: PromptTargets; big?: boolean }) {
  const targets = brief.targets;
  const headroom = targets.headroom ?? 0.8;
  const [initial] = useState(() => {
    const r = loadSaved(promptId);
    const fallback: Saved = r.kind === 'none' || r.kind === 'unavailable' ? { v: 1, start: 'empty', design: emptyDesign(starter, targets.peakRps) } : { v: 1, start: 'starter', design: starterDesign(starter, targets.peakRps) };
    return { saved: r.kind === 'ok' ? r.saved : fallback, load: r.kind };
  });
  const [saved, setSaved] = useState<Saved>(initial.saved);
  const [notice, setNotice] = useState<string | null>(
    initial.load === 'unreadable'
      ? 'The design saved for this prompt could not be read (it is not in the shape this version writes), so the starter design is shown. Your next change replaces the saved copy.'
      : initial.load === 'unavailable'
        ? 'This browser is not letting Odyssey save, so your changes last only until you leave the page.'
        : null,
  );
  /** What the board looked like before each change, newest last. */
  const [past, setPast] = useState<ReadonlyArray<Saved>>([]);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const commit = (next: Saved) => {
    setSaved(next);
    if (!save(promptId, next)) setNotice('This browser is not letting Odyssey save, so your changes last only until you leave the page.');
  };
  const change = (next: Saved) => {
    setPast((p) => [...p.slice(-49), saved]);
    commit(next);
  };
  const edit = (design: Design, at: Readonly<Record<string, At>> | undefined = saved.at) => change({ ...saved, design, ...(at === undefined ? {} : { at }) });
  const undo = () => {
    const last = past.at(-1);
    if (last === undefined) return;
    setPast(past.slice(0, -1));
    commit(last);
  };
  const restart = (start: Saved['start']) => {
    change({ v: 1, start, design: start === 'starter' ? starterDesign(starter, targets.peakRps) : emptyDesign(starter, targets.peakRps) });
  };

  const design = saved.design;
  const validation = useMemo(() => validateDesign(design), [design]);
  const outcome = useMemo((): { result: CheckResult } | { fault: string } | null => {
    if (!validation.ok) return null;
    try {
      return { result: check(design, targets) };
    } catch (e) {
      return { fault: e instanceof Error ? e.message : String(e) };
    }
  }, [design, targets, validation.ok]);
  const result = outcome !== null && 'result' in outcome ? outcome.result : null;
  const errors = validation.problems.filter((p) => p.severity === 'error');
  const counts = result === null ? null : summarise(result.verdicts);
  const atPeak = result?.atPeak ?? null;
  const breaksFirst = atPeak?.bottleneck?.id ?? null;

  return (
    <div className="sdc">
      <Studio
        design={design}
        starter={starter}
        targets={targets}
        validation={validation}
        at={saved.at ?? NOWHERE}
        onChange={edit}
        onRestart={restart}
        onUndo={past.length === 0 ? undefined : undo}
        big={big}
      />
      {notice !== null && <p className="sdc-note" role="status">{notice}</p>}

      <details className="sdc-more">
        <summary>All the numbers and settings</summary>
        <div className="sdc-more__in">
      <p className="iprompt__banner u-measure">
        Every figure the check shows is <strong>modelled</strong>: arithmetic from the numbers in your design and the assumptions listed below,
        run in your browser. It predicts nothing about a real system.
      </p>
      <div className="iprompt__actions">
        <Button variant="quiet" aria-expanded={showAssumptions} aria-controls="sdc-assumptions" onClick={() => setShowAssumptions((s) => !s)}>
          {showAssumptions ? 'Hide the assumptions' : `Show the assumptions (${String(evaluationAssumptions().length + assumptions().length)})`}
        </Button>
      </div>
      {showAssumptions && (
        <div id="sdc-assumptions" className="sdc-assumptions" role="region" aria-label="Assumptions behind every modelled figure">
          <p className="sdc-assumptions__h">
            <ProvenanceMark provenance="modelled" /> Every modelled figure on this canvas rests on these:
          </p>
          <ol className="iprompt__list">
            {[...evaluationAssumptions(), ...assumptions()].map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ol>
        </div>
      )}

      <h5 className="sdc-h5">The brief</h5>
      <Brief brief={brief} starter={starter} />

      <h5 className="sdc-h5">Your design</h5>
      <p className="sdc-live" aria-live="polite">
        {errors.length > 0
          ? `${String(errors.length)} problem${errors.length === 1 ? '' : 's'} to fix before the model can check this design; each is marked beside its field.`
          : counts === null
            ? 'The model could not check this design.'
            : `Checked against the brief: ${String(counts.met)} met, ${String(counts.atRisk)} at risk, ${String(counts.notMet)} not met.`}
      </p>

      <div className="sdc-work">
        <div className="sdc-work__build">
          <Builder design={design} problems={validation.problems} onChange={edit} />
        </div>
        <div className="sdc-work__view">
          <Diagram design={design} evals={atPeak?.components ?? null} headroom={headroom} breaksFirst={breaksFirst} caption={`Your design at the peak of ${fmt(targets.peakRps)} req/s (modelled)`} />
          <ul className="sdc-legend" aria-label="What the marks mean">
            {(['ok', 'at-risk', 'saturated', 'idle'] as const).map((s) => (
              <li key={s}>
                <StateMark state={s} /> {STATE_WORD[s]}
                {s === 'at-risk' ? ` (above ${pct(headroom)} busy)` : s === 'saturated' ? ' (100% or more busy)' : ''}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h5 className="sdc-h5">Check against the brief</h5>
      {errors.length > 0 ? (
        <StateMessage kind="blocked" heading="The model cannot check this design yet." next="Fix the problems marked beside the fields in the builder; the check runs again by itself.">
          <ul className="iprompt__list">
            {errors.map((p, i) => (
              <li key={i}>{p.message}</li>
            ))}
          </ul>
        </StateMessage>
      ) : outcome !== null && 'fault' in outcome ? (
        <StateMessage kind="fault" heading="The engine stopped while checking this design." next="Undo your last change or reset to the starter design.">
          {outcome.fault}
        </StateMessage>
      ) : result !== null && atPeak !== null ? (
        <>
          <dl className="iprompt__dl">
            <dt>End-to-end latency</dt>
            <dd>{Number.isFinite(atPeak.latencyMs) ? <TaggedValue compact tagged={modelled(atPeak.latencyMs, WHY)} format={ms} /> : 'unbounded: a component on the path is over capacity'}</dd>
            <dt>Success rate</dt>
            <dd><TaggedValue compact tagged={modelled(atPeak.availability, WHY)} format={nines} /></dd>
            <dt>Monthly cost (illustrative units)</dt>
            <dd><TaggedValue compact tagged={modelled(atPeak.monthlyCost, WHY)} format={fmt} /></dd>
            <dt>Breaks at</dt>
            <dd>{Number.isFinite(atPeak.breakingPointRps) ? <TaggedValue compact tagged={modelled(atPeak.breakingPointRps, WHY)} format={(v) => `${fmt(v)} req/s`} /> : 'no limit in this model'}</dd>
          </dl>
          <ol className="sdc-verdicts" aria-label="Verdicts">
            {result.verdicts.map((v, i) => {
              const vs = versus(v, targets);
              return (
                <li key={`${v.target}-${String(i)}`} className="sdc-verdict" data-status={v.status} data-target={v.target}>
                  <div className="sdc-verdict__head">
                    <VerdictBadge status={v.status} />
                    <span className="sdc-verdict__name">{TARGET_NAME[v.target]}</span>
                  </div>
                  <p className="sdc-verdict__vs">
                    <span><ProvenanceMark provenance="modelled" /> Your design (modelled): <strong>{vs.yours}</strong></span>
                    <span>Target: {vs.target}</span>
                  </p>
                  <p className="sdc-verdict__says">{v.says}</p>
                  {v.component !== undefined && <p className="sdc-verdict__comp">Component: {labelOf(design, v.component)}</p>}
                  <dl className="sdc-evidence">
                    {Object.entries(v.evidence).map(([k, val]) => (
                      <div key={k}>
                        <dt>{EVIDENCE_LABEL[k] ?? k}</dt>
                        <dd className="u-mono">{evidenceValue(k, val)}</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ol>

          <h5 className="sdc-h5">Where it breaks</h5>
          <ul className="iprompt__list u-measure">
            {atPeak.bottleneck !== null && (
              <li>
                As load rises, the first component to reach 100% busy is <strong>{atPeak.bottleneck.label}</strong>, at about{' '}
                {Number.isFinite(atPeak.breakingPointRps) ? `${fmt(atPeak.breakingPointRps)} req/s (${fmt(atPeak.breakingPointRps / targets.peakRps)}× the peak)` : 'no finite rate'}; at the peak it is {pct(atPeak.bottleneck.utilisation)} busy (modelled).
              </li>
            )}
            {atPeak.singlePointsOfFailure.map((id) => (
              <li key={`spof-${id}`}>Single point of failure: {labelOf(design, id)}.</li>
            ))}
            {atPeak.unreachable.map((id) => (
              <li key={`un-${id}`}>Not reached from the entry: {labelOf(design, id)}.</li>
            ))}
            {atPeak.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>

          <h5 className="sdc-h5">Per-component numbers</h5>
          <div className="iprompt__scroll" role="region" aria-label="Per-component modelled numbers" tabIndex={0}>
            <table className="iprompt__table sdc-table">
              <caption className="u-visually-hidden">Per-component numbers at the peak, all modelled</caption>
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  <th scope="col">State</th>
                  {['Requests/s', 'Utilisation', 'Latency', 'Availability', 'Instances', 'Cost a month'].map((h) => (
                    <th scope="col" key={h}>
                      {h} <ProvenanceMark provenance="modelled" /> <span className="sdc-modelled">modelled</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {atPeak.components.map((e) => {
                  const s = nodeState(e, design.entry, headroom);
                  return (
                    <tr key={e.id} data-state={s}>
                      <th scope="row">{e.label}</th>
                      <td><StateMark state={s} /> {STATE_WORD[s]}</td>
                      <td className="u-mono">{fmt(e.rps)}</td>
                      <td className="u-mono">{e.kind === 'client' ? '—' : pct(e.utilisation)}</td>
                      <td className="u-mono">{e.kind === 'client' ? '—' : ms(e.latencyMs)}</td>
                      <td className="u-mono">{nines(e.availability)}</td>
                      <td className="u-mono">{fmt(e.instances)}</td>
                      <td className="u-mono">{fmt(e.monthlyCost)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h5 className="sdc-h5">Failure lab: what if</h5>
          <FailureLab key={JSON.stringify(design)} design={design} targets={targets} before={result} />
        </>
      ) : null}
        </div>
      </details>
    </div>
  );
}

function Brief({ brief, starter }: { brief: PromptTargets; starter: Design }) {
  const t = brief.targets;
  const rows: Array<[string, string, string]> = [
    ['Peak load', `${fmt(t.peakRps)} req/s`, brief.why.peak],
    ['Latency budget (mean, end to end)', ms(t.latencyMs), brief.why.latency],
    ['Availability target', nines(t.availability), brief.why.availability],
  ];
  if (t.monthlyCost !== undefined) rows.push(['Monthly cost ceiling', `${fmt(t.monthlyCost)} illustrative units`, brief.why.cost]);
  rows.push(['Headroom line', pct(t.headroom ?? 0.8), "Odyssey's rule: a met capacity target is reported at risk when the busiest component is busier than this."]);
  for (const b of t.componentBudgets ?? []) rows.push([`Latency budget: ${labelOf(starter, b.component)}`, `${ms(b.ms)} · component id "${b.component}"`, `${b.why} Your design's component needs the id "${b.component}" for this budget to apply.`]);
  for (const c of t.capabilities ?? []) rows.push([`Needs a ${c.kind}`, 'present and receiving traffic', c.why]);
  return (
    <div className="iprompt__scroll" role="region" aria-label="The brief as numbers" tabIndex={0}>
      <table className="iprompt__table">
        <caption className="u-visually-hidden">The brief as numbers, with where each comes from</caption>
        <thead>
          <tr>
            <th scope="col">Target</th>
            <th scope="col">Value</th>
            <th scope="col">Stated or assumed</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([a, b, c]) => (
            <tr key={a}>
              <th scope="row">{a}</th>
              <td className="u-mono">{b}</td>
              <td>{c}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
