import { check, describeFailure, inject, type CheckResult, type Design, type Failure, type Targets } from '@odyssey/engine-sysdesign';
import { curated } from '@odyssey/provenance';
import { Button, Select, StateMessage, TaggedValue } from '@odyssey/ui';
import { useState } from 'react';
import { labelOf } from './edit.js';
import { NumField } from './fields.js';
import { VERDICT_WORD, VerdictBadge } from './marks.js';
import { TARGET_NAME, verdictKey } from './verdicts.js';

/**
 * "What if": the engine's failure lab on the learner's own design. `inject()` changes one stated
 * assumption, `check()` runs again, and each verdict is shown beside its status before the
 * failure. A surge goes to check() as `peakScale`.
 */

type Kind = Failure['kind'];
const KIND_WORD: Readonly<Record<Kind, string>> = {
  'lose-instance': 'Lose one instance',
  down: 'Component down',
  'cache-cold': 'Cache goes cold',
  slow: 'Component slows down',
  surge: 'Traffic surge',
};

export interface LabRun {
  readonly failure: Failure;
  readonly result: CheckResult;
  readonly targets: Targets;
}

/** Runs one failure and re-checks; a surge uses check()'s peakScale option. */
export function runFailure(design: Design, targets: Targets, failure: Failure): LabRun {
  // check() runs at the brief's peak; a surge is passed as its peakScale (the engine's own option).
  if (failure.kind === 'surge') return { failure, result: check(design, targets, { peakScale: failure.factor }), targets };
  return { failure, result: check(inject(design, failure), targets), targets };
}

export function FailureLab({ design, targets, before }: { design: Design; targets: Targets; before: CheckResult }) {
  const [kind, setKind] = useState<Kind>('down');
  const [component, setComponent] = useState('');
  const [factor, setFactor] = useState(3);
  const [run, setRun] = useState<LabRun | null>(null);
  const [error, setError] = useState<string | null>(null);

  const candidates = design.components.filter((c) => c.kind !== 'client' && (kind !== 'cache-cold' || c.kind === 'cache'));
  const comp = candidates.some((c) => c.id === component) ? component : (candidates[0]?.id ?? '');
  const needsComponent = kind !== 'surge';
  const needsFactor = kind === 'slow' || kind === 'surge';
  const ready = (!needsComponent || comp !== '') && (!needsFactor || (Number.isFinite(factor) && factor > 0));

  const go = () => {
    const f: Failure = kind === 'surge' ? { kind, factor } : kind === 'slow' ? { kind, component: comp, factor } : { kind, component: comp };
    try {
      setRun(runFailure(design, targets, f));
      setError(null);
    } catch (e) {
      setRun(null);
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const beforeBy = new Map(before.verdicts.map((v) => [verdictKey(v), v]));
  const note = run === null ? null : describeFailure(run.failure);

  return (
    <div className="sdc-lab">
      <div className="sdc-lab__form">
        <Select label="Failure" value={kind} options={(Object.keys(KIND_WORD) as Kind[]).map((k) => ({ value: k, label: KIND_WORD[k] }))} onChange={(k) => { setKind(k); setRun(null); }} />
        {needsComponent && (
          <Select
            label="Component"
            value={comp}
            options={candidates.length === 0 ? [{ value: '', label: kind === 'cache-cold' ? 'No cache in this design' : 'No component yet' }] : candidates.map((c) => ({ value: c.id, label: c.label === '' ? c.id : c.label }))}
            onChange={(id) => { setComponent(id); setRun(null); }}
          />
        )}
        {needsFactor && <NumField name="failure-factor" label={kind === 'surge' ? 'Traffic multiplied by' : 'Work time multiplied by'} value={factor} onChange={setFactor} />}
        <div className="sdc-add__go">
          <Button variant="primary" disabled={!ready} onClick={go}>
            Run this failure
          </Button>
          {run !== null && (
            <Button variant="quiet" onClick={() => setRun(null)}>
              Clear the failure
            </Button>
          )}
        </div>
      </div>
      {error !== null && <StateMessage kind="fault" heading="The engine refused this failure." next="Choose another component, or check the design for problems first.">{error}</StateMessage>}
      {run !== null && note !== null && (
        <div className="sdc-lab__result" aria-live="polite">
          <p className="sdc-lab__what">
            <strong>What if:</strong> {KIND_WORD[run.failure.kind]}
            {run.failure.kind !== 'surge' && <> on {labelOf(design, run.failure.component)}</>}. {note.change}
          </p>
          <ol className="sdc-verdicts">
            {run.result.verdicts.map((v, i) => {
              const was = beforeBy.get(verdictKey(v));
              return (
                <li key={`${verdictKey(v)}-${String(i)}`} className="sdc-verdict" data-status={v.status} data-target={v.target}>
                  <div className="sdc-verdict__head">
                    <VerdictBadge status={v.status} />
                    <span className="sdc-verdict__name">{TARGET_NAME[v.target]}</span>
                    <span className="sdc-verdict__was">{was === undefined ? 'new with this failure' : was.status === v.status ? `unchanged (was ${VERDICT_WORD[was.status]})` : `was ${VERDICT_WORD[was.status]}`}</span>
                  </div>
                  <p className="sdc-verdict__says">{v.says}</p>
                  {v.component !== undefined && <p className="sdc-verdict__comp">Component: {labelOf(design, v.component)}</p>}
                </li>
              );
            })}
          </ol>
          <div className="sdc-lab__recovery">
            <TaggedValue tagged={curated(note.recovery, "Odyssey's teaching note on usual recoveries, written by hand, not computed")} />
          </div>
        </div>
      )}
    </div>
  );
}
